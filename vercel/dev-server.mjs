// Local test server for the Vercel entry (uses the same handler as Vercel).
// Usage: node dev-server.mjs   (listens on http://127.0.0.1:3000)
import http from 'http';
import handler from './api/index.js';

const port = Number(process.env.HICORD_DEV_PORT || 3000);
if (!process.env.HICORD_PUBLIC_URL) {
    process.env.HICORD_PUBLIC_URL = `http://127.0.0.1:${port}`;
}
const server = http.createServer((req, res) => {
    handler(req, res).catch((error) => {
        console.error(error);
        res.statusCode = 500;
        res.end('Server error');
    });
});
server.listen(port, '127.0.0.1', () => {
    console.log(`[Project Plaza Vercel dev] http://127.0.0.1:${port}`);
});
