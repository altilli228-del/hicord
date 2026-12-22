// Start script for the Project Plaza gateway/voice bridge on Render (or any free
// Node host). It pairs with the Vercel backend using HICORD_BRIDGE_PAIR_CODE,
// copies the returned database URL and secrets into the environment, then
// starts dist_server/bridge.js.
//
// Required env:
//   HICORD_BACKEND_URL       - public URL of the Vercel backend
//   HICORD_BRIDGE_PAIR_CODE  - same value as on the backend
// Optional env:
//   HICORD_BRIDGE_NAME       - name shown in /api/bridge/status
//   PORT                     - port to listen on (default 10000, Render sets it)
//   HICORD_PUBLIC_URL        - public URL of this bridge (Render sets RENDER_EXTERNAL_URL)
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const backend = (process.env.HICORD_BACKEND_URL || '').replace(/\/+$/, '');
const pairCode = process.env.HICORD_BRIDGE_PAIR_CODE || '';
const name = process.env.HICORD_BRIDGE_NAME || 'render-bridge';
const port = String(process.env.PORT || process.env.HICORD_BRIDGE_PORT || '10000');
const publicUrl =
    process.env.HICORD_PUBLIC_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    `http://127.0.0.1:${port}`;

if (!backend) {
    console.error('[render-bridge] HICORD_BACKEND_URL is not set.');
    process.exit(1);
}

const env = {
    ...process.env,
    NODE_ENV: 'production',
    HICORD_BRIDGE_NAME: name,
    HICORD_BRIDGE_PORT: port,
    HICORD_PUBLIC_URL: publicUrl,
};

if (!env.HICORD_BRIDGE_TOKEN) {
    if (!pairCode) {
        console.error('[render-bridge] HICORD_BRIDGE_PAIR_CODE (or HICORD_BRIDGE_TOKEN) is not set.');
        process.exit(1);
    }
    console.log(`[render-bridge] Pairing with ${backend} as "${name}"...`);
    let response;
    let payload = {};
    try {
        response = await fetch(`${backend}/api/bridge/pair`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ code: pairCode, name }),
        });
        payload = await response.json().catch(() => ({}));
    } catch (error) {
        console.error(`[render-bridge] Could not reach the backend: ${error.message}`);
        process.exit(1);
    }
    if (!response.ok) {
        console.error(`[render-bridge] Pairing failed (${response.status}): ${payload.message || 'unknown error'}`);
        process.exit(1);
    }
    env.HICORD_BRIDGE_TOKEN = payload.token;
    if (payload.database_url) env.HICORD_DATABASE_URL = payload.database_url;
    if (payload.config?.token_secret && !env.HICORD_TOKEN_SECRET) env.HICORD_TOKEN_SECRET = payload.config.token_secret;
    if (payload.config?.ack_secret && !env.HICORD_ACK_SECRET) env.HICORD_ACK_SECRET = payload.config.ack_secret;
    console.log(`[render-bridge] Paired. Node id: ${payload.node_id}`);
}

const serverDir = path.dirname(fileURLToPath(import.meta.url));
const child = spawn(process.execPath, ['dist_server/bridge.js'], {
    cwd: serverDir,
    env,
    stdio: 'inherit',
});

child.on('exit', (code, signal) => {
    process.exit(code ?? (signal ? 1 : 0));
});

for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
        try {
            child.kill(sig);
        } catch { }
    });
}
