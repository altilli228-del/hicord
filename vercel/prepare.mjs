// Copies the Project Plaza server runtime into this Vercel project.
// Run from hicord/vercel:  node prepare.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.join(here, '..', 'server');
const runtimeDir = path.join(here, 'runtime');

fs.rmSync(runtimeDir, { recursive: true, force: true });
fs.mkdirSync(runtimeDir, { recursive: true });

const items = ['dist_server', 'website', 'www_static', 'www_dynamic', 'config.json'];
for (const item of items) {
    const source = path.join(serverDir, item);
    const target = path.join(runtimeDir, item);
    if (!fs.existsSync(source)) {
        console.warn(`[prepare] missing ${source}, skipping`);
        continue;
    }
    fs.cpSync(source, target, { recursive: true });
}

// Keep the bootloader chunk manifest in sync with the cached client chunks.
const assetsDir = path.join(runtimeDir, 'www_dynamic', 'assets');
const manifestPath = path.join(runtimeDir, 'www_static', 'assets', 'chunk-manifest.json');
const chunkNames = fs
    .readdirSync(assetsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:js|css)$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
fs.writeFileSync(manifestPath, `${JSON.stringify(chunkNames, null, 2)}\n`);
console.log(`[prepare] chunk manifest: ${chunkNames.length} files`);
console.log('[prepare] runtime ready at', runtimeDir);
