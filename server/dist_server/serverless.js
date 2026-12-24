// Vercel serverless entry for the Project Plaza REST backend, website and client shell.
// Long-lived gateway/voice connections run on paired bridge workers (see bridge.js).
import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { Jimp } from 'jimp';
import router from './api/index.js';
import bridgeApi from './api/bridge.js';
import errors from './helpers/consts/errors.js';
import database from './helpers/database.js';
import bridgeBus from './helpers/bridgeBus.js';
import { resolveGatewayUrl } from './helpers/resolveGateway.js';
import * as storage from './helpers/storage.js';
import { apiVersionMiddleware, assetsMiddleware, clientMiddleware, corsMiddleware } from './helpers/middlewares.js';
import globalUtils from './helpers/utils/globalutils.js';
import { logText } from './helpers/utils/logger.js';
import permissions from './helpers/utils/permissions.js';
import emailer from './helpers/emailer.js';

const config = globalUtils.config;

function setupGlobals() {
    if (process.env.HICORD_TOKEN_SECRET) {
        config.token_secret = process.env.HICORD_TOKEN_SECRET;
    }
    if (process.env.HICORD_ACK_SECRET) {
        config.ack_secret = process.env.HICORD_ACK_SECRET;
    }
    const publicUrl =
        process.env.HICORD_PUBLIC_URL ||
        (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');
    if (publicUrl) {
        try {
            const parsed = new URL(publicUrl);
            config.secure = parsed.protocol === 'https:';
            config.base_url = parsed.host;
            config.includePortInUrl = false;
            config.includePortInWsUrl = false;
            config.port = config.secure ? 443 : 80;
            config.ws_port = config.port;
            global.full_url = parsed.host;
            global.protocol_url = parsed.origin;
            global.public_secure = config.secure;
            if (!config.custom_invite_url || config.custom_invite_url.includes('127.0.0.1')) {
                config.custom_invite_url = `${parsed.origin}/invite`;
            }
        }
        catch (error) {
            logText(`Invalid public URL: ${publicUrl}`, 'error');
        }
    }
    else {
        const portAppend = globalUtils.nonStandardPort ? ':' + config.port : '';
        global.full_url = config.base_url + portAppend;
        global.protocol_url = (config.secure ? 'https://' : 'http://') + config.base_url;
        global.public_secure = config.secure;
        if (!config.custom_invite_url || config.custom_invite_url.includes('127.0.0.1')) {
            config.custom_invite_url = `${global.protocol_url}${globalUtils.nonStandardPort ? ':' + config.port : ''}/invite`;
        }
    }
    global.config = config;
    global.database = database;
    global.permissions = permissions;
    global.sessions = new Map();
    global.userSessions = new Map();
    global.slowmodeCache = new Map();
    global.gatewayIntentMap = new Map();
    global.rooms = [];
    global.guild_voice_states = new Map();
    global.using_media_relay = true;
    global.gateway = {
        debug() { },
        syncPresence: async () => { },
    };
    // Email configuration from environment (recommended on Vercel).
    if (process.env.HICORD_EMAIL_CONFIG_JSON) {
        try {
            config.email_config = JSON.parse(process.env.HICORD_EMAIL_CONFIG_JSON);
        }
        catch (error) {
            logText(`Invalid HICORD_EMAIL_CONFIG_JSON: ${error.message}`, 'error');
        }
    }
    else if (process.env.BREVO_API_KEY && process.env.HICORD_EMAIL_FROM) {
        config.email_config = {
            fromAddress: process.env.HICORD_EMAIL_FROM,
            'api-key': process.env.BREVO_API_KEY,
            platform: 'brevo',
            enabled: true,
        };
    }
    else if (process.env.HICORD_DISABLE_EMAIL === '1') {
        config.email_config = { ...(config.email_config || {}), enabled: false };
    }
    else if (process.env.VERCEL && config.email_config?.platform === 'smtp' && /^(127\.0\.0\.1|localhost)$/.test(config.email_config.host || '')) {
        // The local test mail sink does not exist on Vercel.
        logText('Email is disabled: set BREVO_API_KEY and HICORD_EMAIL_FROM (or HICORD_EMAIL_CONFIG_JSON).', 'warning');
        config.email_config = { ...config.email_config, enabled: false };
    }
    if (config.email_config?.enabled) {
        global.emailer = new emailer(
            config.email_config,
            config.max_per_timeframe_ms,
            config.timeframe_ms,
            config.ratelimit_modifier,
        );
    }
}

function serveStored(req, res, keyPrefix) {
    storage
        .resolve(keyPrefix, false)
        .then((source) => {
            if (!source) {
                return res.status(404).send('File not found');
            }
            if (source.url) {
                return res.redirect(302, source.url);
            }
            return res.status(200).sendFile(source.local, { dotfiles: 'allow' });
        })
        .catch((error) => {
            logText(error, 'error');
            return res.status(500).json(errors.response_500.INTERNAL_SERVER_ERROR);
        });
}

export function createServerlessApp() {
    process.env.HICORD_SERVERLESS = '1';
    setupGlobals();

    const app = express();
    app.set('trust proxy', 1);

    const websiteDir = path.join(process.cwd(), 'website');
    const sendWebsitePage = (res, name) => res.sendFile(path.join(websiteDir, name), { dotfiles: 'allow' });
    const setClientCookie = (res) => {
        res.cookie('release_date', config.default_client_build || 'december_22_2016', {
            maxAge: 100 * 365 * 24 * 60 * 60 * 1000,
        });
        res.cookie('default_client_build', config.default_client_build || 'december_22_2016', {
            maxAge: 100 * 365 * 24 * 60 * 60 * 1000,
        });
    };

    // Make sure the schema exists before the first API request (cold starts).
    let databaseReady = null;
    const ensureDatabase = async (_req, _res, next) => {
        if (!databaseReady) {
            databaseReady = database.setupDatabase().catch((error) => {
                logText(`Database setup failed: ${error}`, 'error');
                databaseReady = null;
            });
        }
        await databaseReady;
        next();
    };
    app.use(ensureDatabase);

    app.put(/^\/upload\/(.*)$/, async (req, res) => {
        try {
            const secret = process.env.HICORD_CF_UPLOAD_SECRET || '';
            if (secret && req.headers['x-upload-secret'] !== secret) {
                return res.status(403).send('Forbidden');
            }
            const encodedPath = req.params[0] || '';
            const key = encodedPath.split('/').map((p) => { try { return decodeURIComponent(p); } catch { return p; } }).join('/');
            if (!key || key.includes('..')) {
                return res.status(400).send('Bad key');
            }
            const parts = key.split('/');
            const filePath = path.join(process.cwd(), 'www_dynamic', ...parts);
            fs.mkdirSync(path.dirname(filePath), { recursive: true });
            const chunks = [];
            req.on('data', (c) => chunks.push(c));
            req.on('end', () => {
                try {
                    fs.writeFileSync(filePath, Buffer.concat(chunks));
                    res.status(200).send('OK');
                } catch (e) {
                    res.status(500).send('Write failed');
                }
            });
            req.on('error', () => res.status(500).send('Read failed'));
        } catch (e) {
            res.status(500).send('Internal error');
        }
    });
    app.use(express.json({ limit: '10mb' }));
    app.use(express.text({ limit: '10mb' }));
    app.use(express.urlencoded({ limit: '10mb', extended: true }));
    app.use(cookieParser());
    app.use((err, _req, res, _next) => {
        if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
            logText(`Body Parsing Error: ${err.message}`, 'error');
            return res.status(400).json({ code: 400, message: 'Malformed JSON body' });
        }
        logText(`Unhandled Error: ${err.stack}`, 'error');
        return res.status(500).json(errors.response_500.INTERNAL_SERVER_ERROR);
    });
    app.use(corsMiddleware);

    app.get('/proxy/:url', async (req, res) => {
        let requestUrl;
        let width = parseInt(req.query.width);
        let height = parseInt(req.query.height);
        if (width > 800) width = 800;
        if (height > 800) height = 800;
        let shouldResize = !isNaN(width) && width > 0 && !isNaN(height) && height > 0;
        try {
            requestUrl = decodeURIComponent(req.params.url);
        }
        catch {
            res.status(400).send('Invalid URL encoding.');
            return;
        }
        if (!requestUrl) {
            requestUrl = 'https://i.imgur.com/ezXZJ0h.png';
        }
        if (!requestUrl.startsWith('http://') && !requestUrl.startsWith('https://')) {
            res.status(400).send('Invalid URL format.');
            return;
        }
        try {
            const response = await fetch(requestUrl);
            if (!response.ok) {
                res.status(400).send('Invalid URL.');
                return;
            }
            const contentType = response.headers.get('content-type')?.toLowerCase() || 'image/jpeg';
            if (!contentType.startsWith('image/')) {
                res.status(400).send('Only images are supported via this route. Try harder.');
                return;
            }
            const isAnimatedGif = contentType === 'image/gif';
            if (isAnimatedGif) shouldResize = false;
            if (shouldResize) {
                const imageBuffer = await response.arrayBuffer();
                let image;
                try {
                    image = await Jimp.read(imageBuffer);
                }
                catch {
                    res.status(400).send('Only images are supported via this route. Try harder.');
                    return;
                }
                image.resize({ w: width, h: height });
                const finalBuffer = await image.getBuffer(contentType);
                res.setHeader('Content-Type', contentType);
                res.setHeader('Content-Length', finalBuffer.length);
                res.status(200).send(finalBuffer);
            }
            else {
                res.setHeader('Content-Type', contentType);
                const contentLength = response.headers.get('content-length');
                if (contentLength) res.setHeader('Content-Length', contentLength);
                Readable.fromWeb(response.body).pipe(res);
            }
        }
        catch (error) {
            logText(error, 'error');
            res.status(500).send('Internal server error.');
        }
    });

    // Attachments: stored in Vercel Blob (or local disk in dev).
    // Older rows may contain an extra /attachments prefix.
    app.use((req, _res, next) => {
        if (req.url.startsWith('/attachments/attachments/')) {
            req.url = req.url.replace('/attachments/attachments/', '/attachments/');
        }
        next();
    });
    app.get('/attachments/:guildid/:channelid/:filename', async (req, res) => {
        const first = path.basename(req.params.guildid);
        const second = path.basename(req.params.channelid);
        const fileName = path.basename(req.params.filename);
        const key = `attachments/${first}/${second}/${fileName}`;
        const ext = path.extname(fileName).toLowerCase();
        const imageExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
        const videoExts = ['.mp4', '.mov', '.webm'];
        res.setHeader('X-Content-Type-Options', 'nosniff');
        try {
            const { format, width, height } = req.query;
            if (format === 'jpeg' && videoExts.includes(ext)) {
                const thumbnail = await storage.read(`attachments/${first}/${second}/thumbnail.png`);
                if (thumbnail) {
                    res.status(200).type('image/png').send(thumbnail);
                    return;
                }
            }
            const buffer = await storage.read(key);
            if (!buffer) {
                return res.status(404).send('File not found');
            }
            const isImage = imageExts.includes(ext);
            const isVideo = videoExts.includes(ext);
            if (!isImage && !isVideo) {
                res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
                res.setHeader('Content-Type', 'application/octet-stream');
                return res.status(200).send(buffer);
            }
            if (!width || !height || ext === '.gif' || isVideo) {
                res.setHeader('Content-Type', storage.mimeForKey(key));
                return res.status(200).send(buffer);
            }
            const image = await Jimp.read(buffer);
            let w = parseInt(width);
            let h = parseInt(height);
            if (isNaN(w) || w > 2560 || w < 0) {
                w = 800;
                h = Math.round(image.bitmap.height * (800 / image.bitmap.width));
            }
            if (isNaN(h) || h > 1440 || h < 0) {
                h = 800;
                w = Math.round(image.bitmap.width * (800 / image.bitmap.height));
            }
            image.resize({ w, h });
            const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
            const resized = await image.getBuffer(mime);
            res.setHeader('Content-Type', mime);
            return res.status(200).send(resized);
        }
        catch (error) {
            logText(error, 'error');
            return res.status(404).send('File not found');
        }
    });

    // Dynamic upload routes served from Vercel Blob (local disk fallback in dev).
    app.get('/icons/:serverid/:file', (req, res) =>
        serveStored(req, res, `icons/${path.basename(req.params.serverid)}/${path.basename(req.params.file).split('.')[0]}`));
    app.get('/channel-icons/:channelid/:file', (req, res) =>
        serveStored(req, res, `group_icons/${path.basename(req.params.channelid)}/${path.basename(req.params.file).split('.')[0]}`));
    app.get('/app-icons/:applicationid/:file', (req, res) =>
        serveStored(req, res, `applications_icons/${path.basename(req.params.applicationid)}/${path.basename(req.params.file).split('.')[0]}`));
    app.get('/splashes/:serverid/:file', (req, res) =>
        serveStored(req, res, `splashes/${path.basename(req.params.serverid)}/${path.basename(req.params.file).split('.')[0]}`));
    app.get('/banners/:serverid/:file', (req, res) =>
        serveStored(req, res, `banners/${path.basename(req.params.serverid)}/${path.basename(req.params.file).split('.')[0]}`));
    app.get('/emojis/:file', (req, res) =>
        serveStored(req, res, `emojis/${path.basename(req.params.file).split('.')[0]}`));
    app.get('/avatars/:userid/:file', (req, res) => {
        let userid = req.params.userid;
        if (userid.includes('WEBHOOK_')) {
            userid = userid.split('_')[1];
        }
        return serveStored(req, res, `avatars/${path.basename(userid)}/${path.basename(req.params.file).split('.')[0]}`);
    });
    app.get('/app-assets/:applicationid/store/:file', (_req, res) => res.status(404).send('File not found'));
    app.get('/store-directory-assets/applications/:applicationId/:file', (_req, res) => res.status(404).send('File not found'));

    // Proxy archived client bundles through this origin.
    app.get(/^\/assets\/clients\/.+/, async (req, res) => {
        try {
            const localPath = path.join(process.cwd(), 'www_dynamic', req.path);
            if (fs.existsSync(localPath)) {
                return res.sendFile(localPath, { dotfiles: 'allow' });
            }
            const upstream = await fetch('https://cdn.oldcordapp.com' + req.path, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' } });
            const upstreamType = (upstream.headers.get('content-type') || '').toLowerCase();
            if (!upstream.ok || (upstreamType.includes('text/html') && !/\.html?$/i.test(req.path))) {
                return res.status(404).send('File not found');
            }
            const buffer = Buffer.from(await upstream.arrayBuffer());
            res.set('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
            return res.send(buffer);
        }
        catch (error) {
            logText(error, 'error');
            return res.status(404).send('File not found');
        }
    });

    app.use('/assets', express.static(path.join(process.cwd(), 'www_static', 'assets')));
    app.use('/assets', express.static(path.join(process.cwd(), 'www_dynamic', 'assets')));
    app.use('/assets/:asset', assetsMiddleware);

    // Public Project Plaza website.
    app.use('/website-assets', express.static(path.join(websiteDir, 'assets')));
    app.get('/flags/:file', (req, res) => {
        const file = path.basename(req.params.file);
        const filePath = path.join(process.cwd(), 'www_static', 'assets', 'flags', file);
        if (!fs.existsSync(filePath)) {
            return res.status(404).send('File not found');
        }
        return res.sendFile(filePath, { dotfiles: 'allow' });
    });
    app.get('/favicon.ico', (_req, res) => res.sendFile(path.join(websiteDir, 'assets', 'favicon.ico'), { dotfiles: 'allow' }));
    app.get('/', (_req, res) => sendWebsitePage(res, 'index.html'));
    app.get('/register', (_req, res) => {
        setClientCookie(res);
        sendWebsitePage(res, 'register.html');
    });
    app.get('/verify', async (req, res) => {
        const token = typeof req.query.token === 'string' ? req.query.token : '';
        let verified = false;
        try {
            if (token) {
                const account = await database.checkEmailToken(token);
                if (account) {
                    verified = await database.useEmailToken(account.id, token);
                }
            }
        }
        catch (error) {
            logText(error, 'error');
        }
        sendWebsitePage(res, verified ? 'verify-ok.html' : 'verify-fail.html');
    });

    app.use(clientMiddleware);

    app.get('/api/users/:userid/avatars/:file', (req, res) => {
        const key = `avatars/${path.basename(req.params.userid)}/${path.basename(req.params.file)}`;
        storage
            .resolve(key, true)
            .then((source) => {
                if (!source) return res.status(404).send('File not found');
                if (source.url) return res.redirect(302, source.url);
                return res.status(200).sendFile(source.local, { dotfiles: 'allow' });
            })
            .catch(() => res.status(404).send('File not found'));
    });

    // Large attachment uploads are relayed by the Cloudflare worker, which
    // forwards small or already-stored requests to this internal path.
    app.use((req, _res, next) => {
        const relayMatch = /^\/api\/v6\/_relay\/channels\/([^/]+)\/messages(\/.*)?(\?.*)?$/.exec(req.url);
        if (relayMatch) {
            req.url = `/api/v6/channels/${relayMatch[1]}/messages${relayMatch[2] || ''}`;
        }
        next();
    });

    // Bridge pairing API (no client cookie / release_date requirements).
    app.use('/api/bridge', bridgeApi);
    app.use('/api', apiVersionMiddleware, router);
    app.get('/.well-known/spacebar', (req, res) => {
        res.json({ api: `${req.protocol}://${req.get('host')}/api` });
    });
    if (!config.serve_selector) {
        app.get('/selector', (_req, res) => {
            setClientCookie(res);
            return res.redirect('/login?redirect_to=%2Fchannels%2F%40me');
        });
    }
    if (config.serve_selector) {
        app.get('/selector', (req, res) => {
            res.cookie('default_client_build', config.default_client_build || 'december_22_2016', {
                maxAge: 100 * 365 * 24 * 60 * 60 * 1000,
            });
            return res.send(fs.readFileSync('./www_static/assets/selector/index.html', 'utf8'));
        });
    }
    app.get('/launch', (req, res) => {
        if (!req.query.release_date && config.require_release_date_cookie) {
            res.redirect('/selector');
            return;
        }
        if (!req.query.release_date) {
            req.query.release_date = config.default_client_build || 'december_22_2016';
        }
        res.cookie('release_date', req.query.release_date, {
            maxAge: 100 * 365 * 24 * 60 * 60 * 1000,
        });
        res.cookie('default_client_build', config.default_client_build || 'december_22_2016', {
            maxAge: 100 * 365 * 24 * 60 * 60 * 1000,
        });
        res.redirect('/login?redirect_to=%2Fchannels%2F%40me');
    });
    app.get('/app', (_req, res) => {
        return res.redirect('/login?redirect_to=%2Fchannels%2F%40me');
    });
    app.get('/channels/:guildid/:channelid', (_req, res) => res.sendFile(path.join(process.cwd(), 'www_static', 'assets', 'bootloader', 'index.html'), { dotfiles: 'allow' }));
    app.get('/instance', async (req, res) => {
        let gatewayUrl = await resolveGatewayUrl();
        if (!gatewayUrl) {
            try {
                const node = await bridgeBus.getActiveNode();
                if (node?.gateway_url) {
                    gatewayUrl = node.gateway_url;
                }
            }
            catch { }
        }
        res.json({
            instance: config.instance,
            custom_invite_url: config.custom_invite_url == '' ? global.full_url + '/invite' : config.custom_invite_url,
            gateway: gatewayUrl || globalUtils.generateGatewayURL(req),
            captcha_options: config.captcha_config ? { ...config.captcha_config, secret_key: undefined } : {},
            assets_cdn_url: (config.assets_cdn_url === '' || config.assets_cdn_url == null)
                ? (global.public_secure === true ? 'https://' : 'http://') + global.full_url
                : config.assets_cdn_url,
        });
    });
    app.get(/.*/, (req, res) => {
        try {
            if (!config.require_release_date_cookie && !req.client_build) {
                req.client_build = config.default_client_build || 'december_22_2016';
            }
            res.sendFile(path.join(process.cwd(), 'www_static', 'assets', 'bootloader', 'index.html'), { dotfiles: 'allow' });
        }
        catch (error) {
            logText(error, 'error');
            res.redirect('/selector');
        }
    });

    return app;
}

export default createServerlessApp;
