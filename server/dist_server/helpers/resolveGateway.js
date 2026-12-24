import database from './database.js';

export async function resolveGatewayUrl(ptbMode = false) {
    try {
        const rows = await database.runQuery(
            `SELECT * FROM gateway_servers WHERE type = 'master' OR updated_at > now() - interval '90 seconds' ORDER BY created_at ASC`,
            []
        );
        if (!rows || rows.length === 0) return null;
        const masters = rows.filter((r) => r.type === 'master' && r.status === 'online');
        const stables = rows.filter((r) => r.type === 'stable' && r.status === 'online');
        const candidates = [...masters, ...stables];
        for (const s of candidates) {
            const gw = s.gateway_url || s.url;
            if (!gw) continue;
            let url = String(gw).trim();
            if (url.startsWith('https://')) url = 'wss://' + url.slice('https://'.length);
            else if (url.startsWith('http://')) url = 'ws://' + url.slice('http://'.length);
            try {
                const u = new URL(url);
                u.pathname = '/';
                u.search = '';
                url = u.origin;
            } catch (e) {}
            if (url.startsWith('wss://') || url.startsWith('ws://')) return url;
            return url;
        }
        return null;
    } catch (e) {
        return null;
    }
}

export async function resolveRtcUrl(ptbMode = false) {
    try {
        const rows = await database.runQuery(
            `SELECT * FROM gateway_servers WHERE type = 'master' OR updated_at > now() - interval '90 seconds' ORDER BY created_at ASC`,
            []
        );
        if (!rows || rows.length === 0) return null;
        const masters = rows.filter((r) => r.type === 'master' && r.status === 'online');
        const stables = rows.filter((r) => r.type === 'stable' && r.status === 'online');
        const candidates = [...masters, ...stables];
        for (const s of candidates) {
            const rtc = s.rtc_url || s.url;
            if (!rtc) continue;
            let url = String(rtc).trim();
            if (url.startsWith('https://')) url = 'wss://' + url.slice('https://'.length);
            else if (url.startsWith('http://')) url = 'ws://' + url.slice('http://'.length);
            return url.replace(/\/$/, '');
        }
        return null;
    } catch (e) {
        return null;
    }
}
