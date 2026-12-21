// Bridge bus: connects the Vercel backend with paired gateway/voice machines.
//
// - bridge_nodes: machines that paired with the backend (Python bridge).
// - bridge_outbox: gateway events created by REST calls on Vercel. A paired
//   gateway worker polls the table and replays the dispatcher call locally.
import database from './database.js';

const NODE_TTL_SECONDS = 90;

export async function getActiveNode() {
    const rows = await database.runQuery(
        `SELECT * FROM bridge_nodes WHERE last_seen > now() - ($1 * interval '1 second') ORDER BY last_seen DESC LIMIT 1;`,
        [NODE_TTL_SECONDS],
    );
    return rows && rows[0] ? rows[0] : null;
}

export async function getNodeByToken(token) {
    const rows = await database.runQuery(`SELECT * FROM bridge_nodes WHERE token = $1 LIMIT 1;`, [token]);
    return rows && rows[0] ? rows[0] : null;
}

export async function registerNode({ id, name, token }) {
    await database.runQuery(
        `INSERT INTO bridge_nodes (id, name, token, last_seen) VALUES ($1, $2, $3, now())
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, token = EXCLUDED.token, last_seen = now();`,
        [id, name, token],
    );
}

export async function heartbeatNode(id, { name, gateway_url, rtc_url }) {
    await database.runQuery(
        `UPDATE bridge_nodes SET name = COALESCE($2, name), gateway_url = $3, rtc_url = $4, last_seen = now() WHERE id = $1;`,
        [id, name || null, gateway_url || null, rtc_url || null],
    );
}

// Replace big guild/channel objects with references so the outbox row stays small.
function sanitizeArg(arg) {
    if (arg === null || typeof arg !== 'object') {
        return arg;
    }
    if (Array.isArray(arg)) {
        return arg.map(sanitizeArg);
    }
    if (typeof arg === 'function') {
        return undefined;
    }
    if (typeof arg.id === 'string' && Array.isArray(arg.channels) && Array.isArray(arg.members)) {
        return { __guildRef: arg.id };
    }
    if (typeof arg.id === 'string' && Array.isArray(arg.recipients)) {
        return { __channelRef: arg.id };
    }
    return arg;
}

export async function enqueueEvent(method, args) {
    try {
        const cleanArgs = [];
        for (const arg of args) {
            if (typeof arg === 'function') {
                // Dynamic payload functions cannot cross the process boundary.
                return false;
            }
            cleanArgs.push(sanitizeArg(arg));
        }
        await database.runQuery(
            `INSERT INTO bridge_outbox (method, args) VALUES ($1, $2::jsonb);`,
            [method, JSON.stringify(cleanArgs)],
        );
        return true;
    } catch (error) {
        console.error('[HICORD] bridge outbox enqueue failed:', error);
        return false;
    }
}

export async function resolveArg(arg, databaseRef) {
    if (arg && typeof arg === 'object' && !Array.isArray(arg)) {
        if (typeof arg.__guildRef === 'string') {
            return await databaseRef.getGuildById(arg.__guildRef);
        }
        if (typeof arg.__channelRef === 'string') {
            return await databaseRef.getChannelById(arg.__channelRef);
        }
    }
    return arg;
}

export async function getOutboxCursor() {
    const rows = await database.runQuery(`SELECT COALESCE(MAX(id), 0) AS max_id FROM bridge_outbox;`, []);
    return rows && rows[0] ? Number(rows[0].max_id) : 0;
}

export async function pollEvents(afterId, limit = 100) {
    const rows = await database.runQuery(
        `SELECT id, method, args FROM bridge_outbox WHERE id > $1 ORDER BY id ASC LIMIT $2;`,
        [afterId, limit],
    );
    if (!rows) {
        return [];
    }
    return rows.map((row) => ({
        id: Number(row.id),
        method: row.method,
        args: typeof row.args === 'string' ? JSON.parse(row.args) : row.args,
    }));
}

export async function cleanupOutbox() {
    try {
        await database.runQuery(
            `DELETE FROM bridge_outbox WHERE created_at < now() - interval '10 minutes' AND id < (SELECT COALESCE(MAX(id), 0) - 500 FROM bridge_outbox);`,
            [],
        );
    } catch { }
}

export default {
    getActiveNode,
    getNodeByToken,
    registerNode,
    heartbeatNode,
    enqueueEvent,
    resolveArg,
    getOutboxCursor,
    pollEvents,
    cleanupOutbox,
};
