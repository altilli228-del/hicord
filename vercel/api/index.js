// Vercel Function entry. All routes are rewritten to this function.
// The runtime folder is prepared by `node prepare.mjs` from ../server.
import fs from 'fs';
import path from 'path';

let appPromise = null;

async function getApp() {
    if (!appPromise) {
        appPromise = (async () => {
            const runtimeDir = path.join(process.cwd(), 'runtime');
            if (fs.existsSync(runtimeDir)) {
                process.chdir(runtimeDir);
            }
            process.env.HICORD_SERVERLESS = '1';
            const mod = await import('../runtime/dist_server/serverless.js');
            return mod.default();
        })().catch((error) => {
            appPromise = null;
            throw error;
        });
    }
    return appPromise;
}

export default async function handler(req, res) {
    try {
        const app = await getApp();
        app(req, res);
    }
    catch (error) {
        console.error('[PROJECT PLAZA] Serverless init failed:', error);
        res.statusCode = 500;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ code: 500, message: 'Server failed to start' }));
    }
}
