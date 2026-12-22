// Project Plaza desktop launcher.
// Starts the local revival server (portable PostgreSQL + Oldcord server),
// then opens the original 2016 Discord client build (december_22_2016),
// patched at load time to talk to this local server instead of Discord.
//
// Everything lives inside the Project Plaza folder: no files, registry keys or
// user data are shared with an installed Discord client.

const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { spawn, spawnSync } = require('child_process');

const CLIENT_BUILD = 'december_22_2016';
const HTTP_PORT = 1337;
const PG_PORT = 5433;
const DB_NAME = 'hicord';

const exeDir = path.dirname(app.getPath('exe'));

// Remote mode: connect to a hosted Project Plaza server instead of starting the local
// one. Set PROJECT_PLAZA_SERVER_URL (or HICORD_SERVER_URL) or put the URL in server-url.txt next to Project Plaza.exe.
function readRemoteServerUrl() {
  let raw = (process.env.PROJECT_PLAZA_SERVER_URL || process.env.HICORD_SERVER_URL || '').trim();
  if (!raw) {
    try {
      raw = fs.readFileSync(path.join(exeDir, 'server-url.txt'), 'utf8').trim().split(/\r?\n/)[0].trim();
    } catch {}
  }
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

const REMOTE_URL = readRemoteServerUrl();
const SERVER_URL = REMOTE_URL || `http://127.0.0.1:${HTTP_PORT}`;
const serverDir = path.join(exeDir, 'server');
const pgBin = path.join(exeDir, 'pgsql', 'bin');
const pgData = path.join(exeDir, 'pgdata');
const logsDir = path.join(exeDir, 'logs');
const userDataDir = path.join(exeDir, 'user-data');

app.setName('Project Plaza');
app.setPath('userData', userDataDir);

fs.mkdirSync(logsDir, { recursive: true });

let mainWindow = null;
let serverProc = null;
let startedPostgres = false;
let spawnedServer = false;

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    fs.appendFileSync(path.join(logsDir, 'project-plaza.log'), line);
  } catch {}
}

function run(exe, args, options = {}) {
  const result = spawnSync(exe, args, { windowsHide: true, encoding: 'utf8', ...options });
  if (result.error) log(`${path.basename(exe)} error: ${result.error.message}`);
  if (result.status !== 0) {
    log(`${path.basename(exe)} ${args.join(' ')} exited ${result.status}: ${(result.stderr || '').trim()}`);
  }
  return result;
}

// pg_ctl starts postgres as a background process. On Windows the child keeps
// inherited pipes open, so run it with no pipes and wait for it to finish.
const QUIET = { stdio: 'ignore' };

function findNode() {
  const bundled = path.join(exeDir, 'node.exe');
  if (fs.existsSync(bundled)) return bundled;
  return 'node.exe';
}

function checkServer(timeoutMs = 1200) {
  return new Promise((resolve) => {
    const req = http.get(`${SERVER_URL}/instance`, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

function setupPostgres() {
  if (!fs.existsSync(path.join(pgBin, 'pg_ctl.exe'))) {
    throw new Error(`Portable PostgreSQL not found in ${pgBin}`);
  }

  if (!fs.existsSync(path.join(pgData, 'PG_VERSION'))) {
    log('Initializing PostgreSQL cluster...');
    const init = run(path.join(pgBin, 'initdb.exe'), [
      '-D', pgData,
      '-U', 'postgres',
      '-A', 'trust',
      '-E', 'UTF8',
      '--locale=C',
    ]);
    if (init.status !== 0) throw new Error('initdb failed. See logs/postgres.log and logs/project-plaza.log.');
    startedPostgres = true;
  }

  // Make sure the private cluster always uses the Project Plaza port and loopback only.
  const confPath = path.join(pgData, 'postgresql.conf');
  let pgConf = fs.readFileSync(confPath, 'utf8');
  let confChanged = false;
  if (!/^port\s*=/m.test(pgConf)) {
    pgConf += `\nport = ${PG_PORT}\n`;
    confChanged = true;
  }
  if (!/^listen_addresses\s*=/m.test(pgConf)) {
    pgConf += "listen_addresses = '127.0.0.1'\n";
    confChanged = true;
  }
  if (confChanged) fs.writeFileSync(confPath, pgConf);

  const ready = run(path.join(pgBin, 'pg_isready.exe'), [
    '-h', '127.0.0.1',
    '-p', String(PG_PORT),
  ]);
  if (ready.status !== 0) {
    log('Starting PostgreSQL...');
    // Port and listen address are set in pgdata/postgresql.conf.
    const start = run(path.join(pgBin, 'pg_ctl.exe'), [
      'start',
      '-D', pgData,
      '-l', path.join(logsDir, 'postgres.log'),
      '-w',
    ], QUIET);
    if (start.status !== 0) throw new Error('Could not start PostgreSQL. See logs/postgres.log.');
    startedPostgres = true;
  }

  const createdb = run(path.join(pgBin, 'createdb.exe'), [
    '-h', '127.0.0.1',
    '-p', String(PG_PORT),
    '-U', 'postgres',
    DB_NAME,
  ]);
  if (createdb.status !== 0 && !/already exists/i.test(createdb.stderr || '')) {
    throw new Error('Could not create the Project Plaza database. See logs/project-plaza.log.');
  }
}

function startServer() {
  const logPath = path.join(logsDir, 'server.log');
  const out = fs.openSync(logPath, 'a');
  log('Starting Project Plaza revival server...');
  serverProc = spawn(findNode(), ['dist_server/index.js'], {
    cwd: serverDir,
    windowsHide: true,
    stdio: ['ignore', out, out],
    env: { ...process.env, NODE_ENV: 'production' },
  });
  spawnedServer = true;
  serverProc.on('exit', (code) => log(`Server exited with code ${code}`));
}

async function waitForServer(timeoutMs = 90000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await checkServer()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function ensureRevivalServer() {
  if (await checkServer()) {
    log('A server is already running on port 1337, reusing it.');
    return;
  }
  setupPostgres();
  startServer();
  const ready = await waitForServer();
  if (!ready) throw new Error('The Project Plaza server did not start in time. See logs/server.log.');
  log('Project Plaza server is ready.');
}

function stopEverything() {
  if (spawnedServer && serverProc && !serverProc.killed) {
    log('Stopping server...');
    run('taskkill', ['/pid', String(serverProc.pid), '/T', '/F'], QUIET);
    serverProc = null;
  }
  if (startedPostgres) {
    log('Stopping PostgreSQL...');
    run(path.join(pgBin, 'pg_ctl.exe'), ['stop', '-D', pgData, '-m', 'fast', '-w'], QUIET);
    startedPostgres = false;
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 500,
    title: 'Project Plaza',
    backgroundColor: '#2f3136',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      partition: 'persist:hicord',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.on('page-title-updated', (event) => {
    event.preventDefault();
    mainWindow.setTitle('Project Plaza');
  });

  // External links open in the normal browser, never inside Project Plaza.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(SERVER_URL)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // Keep the window on the local revival server only.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(SERVER_URL)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  // /launch sets the release_date cookie, then redirects to the bootloader.
  mainWindow.loadURL(`${SERVER_URL}/launch?release_date=${CLIENT_BUILD}`);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    if (REMOTE_URL) {
      log(`Remote mode: using hosted server ${SERVER_URL}`);
    } else {
      try {
        await ensureRevivalServer();
      } catch (error) {
        log(`Startup failed: ${error.message}`);
        dialog.showErrorBox(
          'Project Plaza could not start',
          `${error.message}\n\nCheck the folder:\n${logsDir}`,
        );
        app.quit();
        return;
      }
    }
    createWindow();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });

  let cleanedUp = false;
  app.on('will-quit', (event) => {
    if (cleanedUp) return;
    cleanedUp = true;
    event.preventDefault();
    stopEverything();
    app.exit(0);
  });
}
