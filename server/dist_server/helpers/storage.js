// Storage helper for dynamic uploads.
// When BLOB_READ_WRITE_TOKEN is set (Vercel), files go to Vercel Blob under the
// "hicord/" prefix. Otherwise files stay on local disk under www_dynamic/.
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'fs';
import path from 'path';

const MIME_TYPES = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.bmp': 'image/bmp',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.txt': 'text/plain; charset=utf-8',
    '.json': 'application/json',
    '.pdf': 'application/pdf',
    '.zip': 'application/zip',
    '.html': 'application/octet-stream',
    '.js': 'application/octet-stream',
};

function workerBaseUrl() {
    // Accept both "https://host" and "https://host/attachments" forms and
    // always build one /attachments segment in the public URL.
    return (process.env.HICORD_CF_WORKER_URL || '').replace(/\/$/, '').replace(/\/attachments$/, '');
}

function workerSecret() {
    return process.env.HICORD_CF_UPLOAD_SECRET || '';
}

export function workerRemote() {
    return Boolean(workerBaseUrl());
}

export function storageRemote() {
    return Boolean(process.env.BLOB_READ_WRITE_TOKEN || workerBaseUrl());
}

export function mimeForKey(key) {
    return MIME_TYPES[path.extname(key).toLowerCase()] || 'application/octet-stream';
}

export function publicBaseUrl() {
    const worker = workerBaseUrl();
    if (worker) {
        return worker;
    }
    const envUrl =
        process.env.HICORD_PUBLIC_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
    if (envUrl) {
        try {
            return new URL(envUrl).origin;
        } catch { }
    }
    return global.protocol_url || 'http://127.0.0.1:1337';
}

function localPath(key) {
    return path.join(process.cwd(), 'www_dynamic', ...key.split('/'));
}

function blobStoreId() {
    const token = process.env.BLOB_READ_WRITE_TOKEN || '';
    const match = /^vercel_blob_rw_([a-z0-9]+)_/i.exec(token);
    return match ? match[1].toLowerCase() : null;
}

export function blobUrlForKey(key) {
    const storeId = blobStoreId();
    if (!storeId) {
        return null;
    }
    const encoded = key.split('/').map(encodeURIComponent).join('/');
    return `https://${storeId}.public.blob.vercel-storage.com/hicord/${encoded}`;
}

async function blobSdk() {
    const mod = await import('@vercel/blob');
    return mod.default || mod;
}

// Save a file. Returns { key, url } where url is the public Blob URL (or null on disk).
export async function save(key, buffer) {
    const worker = workerBaseUrl();
    if (worker) {
        const encoded = key.split('/').map(encodeURIComponent).join('/');
        const response = await fetch(`${worker}/upload/${encoded}`, {
            method: 'PUT',
            headers: {
                'x-upload-secret': workerSecret(),
                'content-type': mimeForKey(key),
            },
            body: buffer,
        });
        if (!response.ok) {
            throw new Error(`Cloudflare upload failed (${response.status})`);
        }
        return { key, url: `${worker}/${encoded}` };
    }
    if (!storageRemote()) {
        const filePath = localPath(key);
        mkdirSync(path.dirname(filePath), { recursive: true });
        writeFileSync(filePath, buffer);
        return { key, url: null };
    }
    const blob = await blobSdk();
    const result = await blob.put(`hicord/${key}`, buffer, {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: mimeForKey(key),
        token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return { key, url: result.url };
}

// Resolve a key or key prefix to a readable source.
// Returns { local: absolutePath } or { url } or null.
export async function resolve(keyOrPrefix, exact = false) {
    const worker = workerBaseUrl();
    if (worker) {
        const encoded = keyOrPrefix.split('/').map(encodeURIComponent).join('/');
        const url = `${worker}/${encoded}`;
        const response = await fetch(url, { method: 'HEAD' });
        return response.ok ? { url } : null;
    }
    if (!storageRemote()) {
        const fullPath = localPath(keyOrPrefix);
        if (exact) {
            return existsSync(fullPath) ? { local: fullPath } : null;
        }
        const dir = path.dirname(fullPath);
        const base = path.basename(fullPath);
        if (!existsSync(dir)) {
            return null;
        }
        const match = readdirSync(dir).find((file) => file.startsWith(base));
        return match ? { local: path.join(dir, match) } : null;
    }
    if (exact) {
        const direct = blobUrlForKey(keyOrPrefix);
        if (direct) {
            const head = await fetch(direct, { method: 'HEAD' });
            if (head.ok) {
                return { url: direct };
            }
        }
    }
    try {
        const blob = await blobSdk();
        const result = await blob.list({
            prefix: `hicord/${keyOrPrefix}`,
            token: process.env.BLOB_READ_WRITE_TOKEN,
        });
        const found = result.blobs.find((b) => b.pathname.startsWith(`hicord/${keyOrPrefix}`));
        if (found) {
            return { url: found.url };
        }
    } catch { }
    return null;
}

// Read a file as a Buffer. Returns null when missing.
export async function read(keyOrPrefix, exact = true) {
    const source = await resolve(keyOrPrefix, exact);
    if (!source) {
        return null;
    }
    if (source.local) {
        return readFileSync(source.local);
    }
    const response = await fetch(source.url);
    if (!response.ok) {
        return null;
    }
    return Buffer.from(await response.arrayBuffer());
}

export async function remove(keyOrPrefix, exact = false) {
    const worker = workerBaseUrl();
    if (worker) {
        const encoded = keyOrPrefix.split('/').map(encodeURIComponent).join('/');
        await fetch(`${worker}/upload/${encoded}${exact ? '' : '?prefix=1'}`, {
            method: 'DELETE',
            headers: { 'x-upload-secret': workerSecret() },
        });
        return;
    }
    if (!storageRemote()) {
        try {
            const source = await resolve(keyOrPrefix, exact);
            if (source?.local) {
                unlinkSync(source.local);
            }
        } catch { }
        return;
    }
    const matches = [];
    const dirPrefix = exact ? `hicord/${keyOrPrefix}` : `hicord/${keyOrPrefix}`;
    try {
        const blob = await blobSdk();
        const result = await blob.list({ prefix: dirPrefix, token: process.env.BLOB_READ_WRITE_TOKEN });
        for (const item of result.blobs) {
            matches.push(item.url);
        }
        if (matches.length > 0) {
            await blob.del(matches, { token: process.env.BLOB_READ_WRITE_TOKEN });
        }
    } catch { }
}
