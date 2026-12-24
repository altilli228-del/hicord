import { Router } from 'express';
import dispatcher from '../helpers/dispatcher.js';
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

router.use(requirePassword);

router.get('/users', async (req, res) => {
    try {
        const rows = await global.database.runQuery(
            `SELECT id, username, discriminator, premium, disabled_until, disabled_reason, email, bot FROM users WHERE bot = false ORDER BY username ASC`,
            []
        );
        const users = (rows || []).map((r) => ({
            id: r.id,
            username: r.username,
            discriminator: r.discriminator,
            premium: r.premium === true || r.premium === 't' || r.premium === 1,
            disabled_until: r.disabled_until,
            disabled_reason: r.disabled_reason,
            email: r.email,
        }));
        return res.status(200).json(users);
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.post('/users/:id/ban', async (req, res) => {
    try {
        const id = req.params.id;
        await global.database.runQuery(
            `UPDATE users SET disabled_until = $1, disabled_reason = $2 WHERE id = $3`,
            ['FOREVER', 'Banned by admin dashboard', id]
        );
        try { await dispatcher.dispatchLogoutTo(id); } catch (e) { logText(e, 'error'); }
        return res.status(200).json({ ok: true });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.post('/users/:id/revoke', async (req, res) => {
    try {
        const id = req.params.id;
        try { await dispatcher.dispatchLogoutTo(id); } catch (e) { logText(e, 'error'); }
        return res.status(200).json({ ok: true });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.post('/users/:id/reset-link', async (req, res) => {
    try {
        const id = req.params.id;
        const rows = await global.database.runQuery(`SELECT id, email FROM users WHERE id = $1`, [id]);
        if (!rows || rows.length === 0) {
            return res.status(404).json({ code: 404, message: 'Unknown user.' });
        }
        const token = globalUtils.generateString(60);
        const ok = await global.database.updateEmailToken(id, token);
        if (!ok) {
            return res.status(500).json({ code: 500, message: 'Internal server error.' });
        }
        const origin = `${req.protocol}://${req.get('host')}`;
        const link = `${origin}/reset-password?token=${encodeURIComponent(token)}`;
        return res.status(200).json({ link, token });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

router.post('/users/:id/nitro', async (req, res) => {
    try {
        const id = req.params.id;
        await global.database.runQuery(`UPDATE users SET premium = true WHERE id = $1`, [id]);
        return res.status(200).json({ ok: true });
    } catch (error) {
        logText(error, 'error');
        return res.status(500).json({ code: 500, message: 'Internal server error.' });
    }
});

export default router;
//# sourceMappingURL=plazaAdmin.js.map