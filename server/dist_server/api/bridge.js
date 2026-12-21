// Bridge pairing API used by the Python bridge on paired server machines.
import crypto from 'crypto';
import { Router } from 'express';
import bridgeBus from '../helpers/bridgeBus.js';
import globalUtils from '../helpers/utils/globalutils.js';

const router = Router({ mergeParams: true });

function expectedPairCode() {
    return process.env.HICORD_BRIDGE_PAIR_CODE || globalUtils.config.bridge_pair_code || '';
}

function databaseUrlForBridge() {
    if (process.env.HICORD_DATABASE_URL) return process.env.HICORD_DATABASE_URL;
    if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
    if (process.env.POSTGRES_URL) return process.env.POSTGRES_URL;
    const cfg = globalUtils.config.db_config || {};
    return `postgres://${encodeURIComponent(cfg.user || 'postgres')}:${encodeURIComponent(cfg.password || '')}@${cfg.host || '127.0.0.1'}:${cfg.port || 5432}/${cfg.database || 'hicord'}`;
}

function authNode(req, res, next) {
    const header = req.headers['authorization'] || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : header.trim();
    if (!token) {
        return res.status(401).json({ code: 401, message: 'Missing bridge token' });
    }
    bridgeBus
        .getNodeByToken(token)
        .then((node) => {
            if (!node) {
                return res.status(401).json({ code: 401, message: 'Invalid bridge token' });
            }
            req.bridgeNode = node;
            next();
        })
        .catch(() => res.status(500).json({ code: 500, message: 'Bridge auth failed' }));
}

router.post('/pair', async (req, res) => {
    try {
        const expected = expectedPairCode();
        if (!expected) {
            return res.status(403).json({
                code: 403,
                message: 'Bridge pairing is disabled. Set HICORD_BRIDGE_PAIR_CODE on the backend first.',
            });
        }
        const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
        if (!code || code !== expected) {
            return res.status(401).json({ code: 401, message: 'Invalid pairing code' });
        }
        const nodeId = crypto.randomBytes(8).toString('hex');
        const token = crypto.randomBytes(24).toString('base64url');
        const name = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim().slice(0, 60) : 'bridge';
        await bridgeBus.registerNode({ id: nodeId, name, token });
        return res.status(200).json({
            node_id: nodeId,
            token,
            name,
            database_url: databaseUrlForBridge(),
            config: {
                token_secret: process.env.HICORD_TOKEN_SECRET || globalUtils.config.token_secret,
                ack_secret: process.env.HICORD_ACK_SECRET || globalUtils.config.ack_secret,
                default_client_build: globalUtils.config.default_client_build,
                email_config: globalUtils.config.email_config,
            },
            paths: {
                gateway: '/gateway',
                rtc: '/rtc/',
            },
        });
    }
    catch (error) {
        return res.status(500).json({ code: 500, message: `Pairing failed: ${error.message}` });
    }
});

router.post('/heartbeat', authNode, async (req, res) => {
    try {
        const gatewayUrl = typeof req.body?.gateway_url === 'string' ? req.body.gateway_url : null;
        const rtcUrl = typeof req.body?.rtc_url === 'string' ? req.body.rtc_url : null;
        const name = typeof req.body?.name === 'string' ? req.body.name : null;
        await bridgeBus.heartbeatNode(req.bridgeNode.id, { name, gateway_url: gatewayUrl, rtc_url: rtcUrl });
        return res.status(200).json({
            ok: true,
            node_id: req.bridgeNode.id,
            token_secret: process.env.HICORD_TOKEN_SECRET || globalUtils.config.token_secret,
            ack_secret: process.env.HICORD_ACK_SECRET || globalUtils.config.ack_secret,
        });
    }
    catch (error) {
        return res.status(500).json({ code: 500, message: `Heartbeat failed: ${error.message}` });
    }
});

router.get('/status', async (_req, res) => {
    try {
        const node = await bridgeBus.getActiveNode();
        return res.status(200).json({
            online: Boolean(node),
            name: node?.name || null,
            gateway_url: node?.gateway_url || null,
        });
    }
    catch (error) {
        return res.status(500).json({ code: 500, message: 'Status failed' });
    }
});

export default router;
