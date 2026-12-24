import { Router } from 'express';
import globalUtils from '../helpers/utils/globalutils.js';
import { logText } from '../helpers/utils/logger.js';

const router = Router();
const ADMIN_PASSWORD = 'plazaadmin10';

function checkPassword(req) {
    const fromHeader = req.headers['x-admin-password'];
    const fromQuery = req.query && req.query.password;
    const fromBody = req.body && req.body.password;
    const supplied = fromHeader || fromQuery || fromBody;
    return supplied === ADMIN_PASSWORD;
}

function requirePassword(req, res, next) {
    if (!checkPassword(req)) {
        return res.status(401).json({ code: 401, message: 'Invalid admin password.' });
    }
    next();
}

// Public read access: the bootloader fetches the download-server list without
// admin credentials. Mutating routes still require the admin password.
router.use((req, res, next) => {
    if (req.method === 'GET') return next();
    return requirePassword(req, res, next);
});

let tableReady = false;
async function ensureTable() {
    if (tableReady) return;
    try {
        await global.database.runQuery(
            `CREATE TABLE IF NOT EXISTS download_servers (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                region TEXT NOT NULL DEFAULT '',
                url TEXT NOT NULL DEFAULT '',
                gateway_url TEXT NOT NULL DEFAULT '',
                rtc_url TEXT NOT NULL DEFAULT '',
                type TEXT NOT NULL DEFAULT 'stable',
                status TEXT NOT NULL DEFAULT 'online',
                ping INTEGER NOT NULL DEFAULT 0,
                lat DOUBLE PRECISION NOT NULL DEFAULT 0,
                lng DOUBLE PRECISION NOT NULL DEFAULT 0,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )`,
            []
        );
        // Migrate older schemas: add gateway/rtc columns if missing.
        try {
            await global.database.runQuery(`ALTER TABLE download_servers ADD COLUMN IF NOT EXISTS gateway_url TEXT NOT NULL DEFAULT ''`, []);
            await global.database.runQuery(`ALTER TABLE download_servers ADD COLUMN IF NOT EXISTS rtc_url TEXT NOT NULL DEFAULT ''`, []);
        } catch (e) { }
        tableReady = true;
    } catch (error) {
        logText(error, 'error');
    }
}

function normalize(row) {
    return {
        id: row.id,
        name: row.name,
        region: row.region,
        url: row.url,
        gateway_url: row.gateway_url,
        rtc_url: row.rtc_url,
        type: row.type,
        status: row.status,
        ping: row.ping,
        lat: row.lat,
        lng: row.lng,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

router.get('/', async (req, res) => {
    try {
        await ensureTable();
        const rows = await global.database.runQuery(
            `SELECT * FROM download_servers ORDER BY created_at ASC`,
            []
        );
        return res.status(200).json((rows || []).map(normalize));
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.post('/', async (req, res) => {
    try {
        await ensureTable();
        const body = req.body || {};
        const id = body.id || globalUtils.generateString(18);
        const name = body.name || 'Unnamed server';
        const region = body.region || '';
        const url = body.url || '';
        const gateway_url = body.gateway_url || '';
        const rtc_url = body.rtc_url || '';
        const type = body.type || 'stable';
        const status = body.status || 'online';
        const ping = Number.isFinite(body.ping) ? body.ping : 0;
        const lat = Number.isFinite(body.lat) ? body.lat : 0;
        const lng = Number.isFinite(body.lng) ? body.lng : 0;
        await global.database.runQuery(
            `INSERT INTO download_servers (id, name, region, url, gateway_url, rtc_url, type, status, ping, lat, lng)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
             ON CONFLICT (id) DO UPDATE SET
                name=$2, region=$3, url=$4, gateway_url=$5, rtc_url=$6, type=$7, status=$8, ping=$9, lat=$10, lng=$11, updated_at=NOW()`,
            [id, name, region, url, gateway_url, rtc_url, type, status, ping, lat, lng]
        );
        return res.status(200).json({ ok: true, id });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        await ensureTable();
        const id = req.params.id;
        const body = req.body || {};
        const fields = [];
        const values = [];
        let i = 1;
        for (const key of ['name', 'region', 'url', 'gateway_url', 'rtc_url', 'type', 'status']) {
            if (body[key] !== undefined) {
                fields.push(`${key} = $${i++}`);
                values.push(body[key]);
            }
        }
        for (const key of ['ping', 'lat', 'lng']) {
            if (body[key] !== undefined) {
                fields.push(`${key} = $${i++}`);
                values.push(body[key]);
            }
        }
        if (fields.length === 0) {
            return res.status(400).json({ code: 400, message: 'No fields to update.' });
        }
        fields.push(`updated_at = NOW()`);
        values.push(id);
        await global.database.runQuery(
            `UPDATE download_servers SET ${fields.join(', ')} WHERE id = $${i}`,
            values
        );
        return res.status(200).json({ ok: true });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        await ensureTable();
        const id = req.params.id;
        await global.database.runQuery(`DELETE FROM download_servers WHERE id = $1`, [id]);
        return res.status(200).json({ ok: true });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.post('/:id/ping', async (req, res) => {
    try {
        await ensureTable();
        const id = req.params.id;
        const body = req.body || {};
        const ping = Number.isFinite(body.ping) ? body.ping : 0;
        const status = body.status || 'online';
        await global.database.runQuery(
            `UPDATE download_servers SET ping = $1, status = $2, updated_at = NOW() WHERE id = $3`,
            [ping, status, id]
        );
        return res.status(200).json({ ok: true });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

export default router;
//# sourceMappingURL=downloadServers.js.map
