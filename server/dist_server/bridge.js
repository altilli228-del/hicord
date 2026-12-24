// Project Plaza gateway + voice bridge worker.
//
// This process runs on the paired machine (started by the Python bridge).
// It serves the WebSocket gateway at /gateway and the voice/RTC signaling
// WebSocket at /rtc/ on one port. The Python bridge puts a Cloudflare tunnel in
// front of that port and registers the public URL with the Vercel backend.
//
// REST state lives in the shared PostgreSQL database. Gateway events created by
// REST calls on Vercel arrive through the bridge_outbox table and are replayed
// here with the normal dispatcher.
import { createServer } from 'http';
import os from 'os';
import gateway from './gateway.js';
import dispatcher from './helpers/dispatcher.js';
import database from './helpers/database.js';
import bridgeBus from './helpers/bridgeBus.js';
import permissions from './helpers/utils/permissions.js';
import globalUtils from './helpers/utils/globalutils.js';
import { logText } from './helpers/utils/logger.js';
import MediasoupSignalingDelegate from './helpers/webrtc/MediasoupSignalingDelegate.js';
import mrServer from './protocol/mrserver.js';
import rtcServer from './protocol/rtcserver.js';
import udpServer from './protocol/udpserver.js';

const config = globalUtils.config;
const backendUrl = (process.env.HICORD_BACKEND_URL || '').replace(/\/+$/, '');
const bridgeToken = process.env.HICORD_BRIDGE_TOKEN || '';
const bridgeName = process.env.HICORD_BRIDGE_NAME || os.hostname();
// RENDER_EXTERNAL_URL and PORT are set automatically by Render.
const publicUrl = process.env.HICORD_PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '';
const bridgePort = Number(process.env.HICORD_BRIDGE_PORT || process.env.PORT || config.port || 1337);

if (process.env.HICORD_TOKEN_SECRET) {
    config.token_secret = process.env.HICORD_TOKEN_SECRET;
}
if (process.env.HICORD_ACK_SECRET) {
    config.ack_secret = process.env.HICORD_ACK_SECRET;
}

let gatewayUrl = '';
let rtcUrl = '';
if (publicUrl) {
    const parsed = new URL(publicUrl);
    const wsProtocol = parsed.protocol === 'https:' ? 'wss' : 'ws';
    config.secure = parsed.protocol === 'https:';
    config.base_url = parsed.host;
    config.gateway_url = '';
    config.signaling_server_url = `${parsed.host}/rtc`;
    config.media_server_public_ip = true;
    config.includePortInUrl = false;
    config.includePortInWsUrl = false;
    config.port = bridgePort;
    config.ws_port = bridgePort;
    global.full_url = parsed.host;
    global.protocol_url = parsed.origin;
    global.public_secure = config.secure;
    gatewayUrl = `${wsProtocol}://${parsed.host}/gateway`;
    rtcUrl = `${wsProtocol}://${parsed.host}/rtc`;
}
else {
    global.full_url = `127.0.0.1:${bridgePort}`;
    global.protocol_url = `http://127.0.0.1:${bridgePort}`;
    global.public_secure = false;
    config.signaling_server_url = `127.0.0.1:${bridgePort}/rtc`;
    gatewayUrl = `ws://127.0.0.1:${bridgePort}/gateway`;
    rtcUrl = `ws://127.0.0.1:${bridgePort}/rtc`;
}

global.gateway = gateway;
global.slowmodeCache = new Map();
global.gatewayIntentMap = new Map();
global.udpServer = udpServer;
global.rtcServer = rtcServer;
global.using_media_relay = config?.mr_server?.enabled ?? false;
if (!global.using_media_relay) {
    global.mediaserver = new MediasoupSignalingDelegate();
}
global.sessions = new Map();
global.userSessions = new Map();
global.database = database;
global.permissions = permissions;
global.config = config;
global.rooms = [];
global.guild_voice_states = new Map();
global.MEDIA_CODECS = [
    {
        kind: 'audio',
        mimeType: 'audio/opus',
        clockRate: 48000,
        channels: 2,
        parameters: { minptime: 10, useinbandfec: 1, usedtx: 1 },
        preferredPayloadType: 111,
    },
    {
        kind: 'video',
        mimeType: 'video/VP8',
        clockRate: 90000,
        rtcpFeedback: [
            { type: 'ccm', parameter: 'fir' },
            { type: 'nack' },
            { type: 'nack', parameter: 'pli' },
            { type: 'goog-remb' },
        ],
        preferredPayloadType: 101,
    },
];

function getLocalIPAddress() {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        if (!iface) {
            continue;
        }
        for (const alias of iface) {
            if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
                return alias.address;
            }
        }
    }
    return '127.0.0.1';
}

async function sendHeartbeat() {
    if (!backendUrl || !bridgeToken) {
        return;
    }
    try {
        const response = await fetch(`${backendUrl}/api/bridge/heartbeat`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                authorization: `Bearer ${bridgeToken}`,
            },
            body: JSON.stringify({ name: bridgeName, gateway_url: gatewayUrl, rtc_url: rtcUrl }),
        });
        if (!response.ok && response.status !== 404) {
            logText(`Bridge heartbeat failed with status ${response.status}`, 'warning');
        }
    }
    catch (error) {
        logText(`Bridge heartbeat failed: ${error.message}`, 'warning');
    }
}

let outboxCursor = 0;
let lastCleanup = 0;

async function pollOutbox() {
    try {
        const events = await bridgeBus.pollEvents(outboxCursor);
        for (const event of events) {
            outboxCursor = Math.max(outboxCursor, event.id);
            const handler = dispatcher[event.method];
            if (typeof handler !== 'function') {
                logText(`Unknown bridge outbox method: ${event.method}`, 'warning');
                continue;
            }
            try {
                const args = [];
                for (const arg of event.args || []) {
                    args.push(await bridgeBus.resolveArg(arg, database));
                }
                await handler.apply(dispatcher, args);
            }
            catch (error) {
                logText(`Bridge outbox replay failed for ${event.method}: ${error}`, 'error');
            }
        }
        if (Date.now() - lastCleanup > 60000) {
            lastCleanup = Date.now();
            await bridgeBus.cleanupOutbox();
        }
    }
    catch (error) {
        if (!pollOutbox.warned) {
            pollOutbox.warned = true;
            logText(`Bridge outbox poll failed: ${error.message}`, 'error');
        }
    }
}

async function main() {
    logText(`Bridge worker starting (backend: ${backendUrl || 'not set'}, port: ${bridgePort})`);
    await database.setupDatabase();

    let publicIP = getLocalIPAddress();
    if (config.media_server_public_ip) {
        try {
            const response = await fetch('https://checkip.amazonaws.com');
            publicIP = (await response.text()).trim();
        }
        catch (error) {
            logText(`Failed to fetch public IP: ${error}`, 'error');
        }
    }

    const httpServer = createServer((req, res) => {
        // Health check and simple status page (Render checks GET /).
        if (req.method === 'GET' || req.method === 'HEAD') {
            res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
            res.end(req.method === 'HEAD' ? undefined : `Project Plaza bridge is running. Gateway: ${gatewayUrl}`);
            return;
        }
        res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('Method not allowed');
    });
    global.udpServer.start(config.udp_server_port, config.debug_logs.udp ?? true);
    if (global.using_media_relay) {
        global.mrServer = mrServer;
        global.mrServer.start(config.debug_logs.mr ?? true);
    }
    else {
        try {
            await global.mediaserver.start(publicIP, 5000, 6000, config.debug_logs.media ?? true);
        }
        catch (error) {
            // Text gateway must still start if voice media cannot start.
            logText(`Media server failed to start, voice disabled: ${error.message}`, 'error');
            global.mediaserver = null;
        }
    }
    gateway.ready(httpServer, config.debug_logs.gateway ?? true, null);
    rtcServer.start(httpServer, bridgePort, config.debug_logs.rtc ?? true, null);
    httpServer.on('upgrade', (req, socket, head) => {
        let pathname = '/';
        try {
            pathname = new URL(req.url, 'http://bridge').pathname;
        }
        catch { }
        if (pathname === '/gateway' || pathname.startsWith('/gateway/')) {
            gateway.server.handleUpgrade(req, socket, head, (ws) => gateway.server.emit('connection', ws, req));
        }
        else if (pathname === '/rtc' || pathname.startsWith('/rtc/')) {
            rtcServer.signalingServer.handleUpgrade(req, socket, head, (ws) => rtcServer.signalingServer.emit('connection', ws, req));
        }
        else {
            socket.destroy();
        }
    });
    await new Promise((resolve) => httpServer.listen(bridgePort, resolve));

    outboxCursor = await bridgeBus.getOutboxCursor();
    logText(`Bridge worker ready. Gateway: ${gatewayUrl} RTC: ${rtcUrl}`);
    logText(`Media IP announced to clients: ${publicIP}`);

    await sendHeartbeat();
    setInterval(sendHeartbeat, 15000);
    setInterval(pollOutbox, 300);
}

process.on('uncaughtException', (error) => {
    logText(error, 'error');
});

main().catch((error) => {
    logText(`Bridge worker failed to start: ${error.stack || error}`, 'error');
    process.exit(1);
});
