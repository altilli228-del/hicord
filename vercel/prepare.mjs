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
console.log('[prepare] runtime ready at', runtimeDir);
