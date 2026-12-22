// Starts Project Plaza in public mode:
//   1. local PostgreSQL (port 5433, same database as the desktop app)
//   2. local revival server on 127.0.0.1:1337 with the public URL configured
//   3. a Cloudflare quick tunnel (HTTPS) that exposes the server to the internet
//
// The public URL is printed to the console and written to logs/public-url.txt.
// The quick tunnel URL changes every time this script is started.
//
// Close this window (or press Ctrl+C) to stop the tunnel and the server.

const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const { spawn, spawnSync } = require('child_process');

const exeDir = __dirname;
const serverDir = path.join(exeDir, 'server');
const pgBin = path.join(exeDir, 'pgsql', 'bin');
const pgData = path.join(exeDir, 'pgdata');
const logsDir = path.join(exeDir, 'logs');
const nodeExe = fs.existsSync(path.join(exeDir, 'node.exe')) ? path.join(exeDir, 'node.exe') : process.execPath;
const cloudflaredExe = path.join(exeDir, 'cloudflared.exe');
const HTTP_PORT = 1337;
const PG_PORT = 5433;
const DB_NAME = 'hicord';
const LOCAL_URL = `http://127.0.0.1:${HTTP_PORT}`;

fs.mkdirSync(logsDir, { recursive: true });

let tunnelProc = null;
let serverProc = null;
let startedPostgres = false;
let stopping = false;

function logLine(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  console.log(line);
  try {
    fs.appendFileSync(path.join(logsDir, 'public.log'), line + '\n');
  } catch { }
}

function runQuiet(exe, args) {
  return spawnSync(exe, args, { windowsHide: true, stdio: 'ignore' });
}

function checkServer(timeoutMs = 1200) {
  return new Promise((resolve) => {
    const req = http.get(`${LOCAL_URL}/instance`, { timeout: timeoutMs }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });
}

function setupPostgres() {
  if (!fs.existsSync(path.join(pgData, 'PG_VERSION'))) {
    throw new Error('No Project Plaza database found. Start Project Plaza.exe once first so it creates pgdata/.');
  }
  const confPath = path.join(pgData, 'postgresql.conf');
  let pgConf = fs.readFileSync(confPath, 'utf8');
  let changed = false;
  if (!/^port\s*=/m.test(pgConf)) { pgConf += `\nport = ${PG_PORT}\n`; changed = true; }
  if (!/^listen_addresses\s*=/m.test(pgConf)) { pgConf += "listen_addresses = '127.0.0.1'\n"; changed = true; }
  if (changed) fs.writeFileSync(confPath, pgConf);

  const ready = runQuiet(path.join(pgBin, 'pg_isready.exe'), ['-h', '127.0.0.1', '-p', String(PG_PORT)]);
  if (ready.status !== 0) {
    logLine('Starting PostgreSQL...');
    const start = runQuiet(path.join(pgBin, 'pg_ctl.exe'), [
      'start', '-D', pgData, '-l', path.join(logsDir, 'postgres.log'), '-w',
    ]);
    if (start.status !== 0) throw new Error('Could not start PostgreSQL. See logs/postgres.log.');
    startedPostgres = true;
  }
  const createdb = spawnSync(path.join(pgBin, 'createdb.exe'), [
    '-h', '127.0.0.1', '-p', String(PG_PORT), '-U', 'postgres', DB_NAME,
  ], { windowsHide: true, encoding: 'utf8', stdio: 'ignore' });
  if (createdb.status !== 0) {
    // "already exists" is fine; real failures surface when the server starts.
  }
}

function startTunnel() {
  if (!fs.existsSync(cloudflaredExe)) {
    return Promise.reject(new Error('cloudflared.exe is missing from the Project Plaza folder.'));
  }
  if (fs.existsSync(path.join(logsDir, 'tunnel.log'))) {
    fs.writeFileSync(path.join(logsDir, 'tunnel.log'), '');
  }
  return new Promise((resolve, reject) => {
    logLine('Opening public tunnel (cloudflared)...');
    tunnelProc = spawn(cloudflaredExe, ['tunnel', '--url', LOCAL_URL, '--no-autoupdate'], {
      cwd: exeDir,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let found = false;
    const timer = setTimeout(() => {
      if (!found) {
        try { tunnelProc.kill(); } catch { }
        reject(new Error('cloudflared did not give a public URL in time. See logs/tunnel.log.'));
      }
    }, 60000);
    const onData = (chunk) => {
      const text = chunk.toString();
      try {
        fs.appendFileSync(path.join(logsDir, 'tunnel.log'), text);
      } catch { }
      if (found) return;
      const match = text.match(/https:\/\/[a-z0-9.-]+\.trycloudflare\.com/i);
      if (match) {
        found = true;
        clearTimeout(timer);
        resolve(match[0]);
      }
    };
    tunnelProc.stdout.on('data', onData);
    tunnelProc.stderr.on('data', onData);
    tunnelProc.on('exit', (code) => {
      if (!found) {
        clearTimeout(timer);
        reject(new Error(`cloudflared exited (${code}) before giving a public URL. See logs/tunnel.log.`));
      }
    });
  });
}

// Cloudflare sometimes takes a moment (or a second try) to publish the DNS
// record for a quick tunnel. Wait until public DNS resolvers see the hostname.
function lookupPublicHost(host) {
  return new Promise((resolve) => {
    const req = https.get(`https://dns.google/resolve?name=${encodeURIComponent(host)}&type=A`, { timeout: 8000 }, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve(json.Status === 0 && Array.isArray(json.Answer) && json.Answer.length > 0);
        }
        catch { resolve(false); }
      });
    });
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });
}

async function waitForPublicDns(publicUrl, timeoutMs = 25000) {
  const host = new URL(publicUrl).host;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await lookupPublicHost(host)) return true;
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

function startServer(publicUrl) {
  const logPath = path.join(logsDir, 'public-server.log');
  const out = fs.openSync(logPath, 'a');
  logLine('Starting Project Plaza server in public mode...');
  fs.appendFileSync(logPath, `\n===== public start ${new Date().toISOString()} (${publicUrl}) =====\n`);
  serverProc = spawn(nodeExe, ['dist_server/index.js'], {
    cwd: serverDir,
    windowsHide: true,
    stdio: ['ignore', out, out],
    env: { ...process.env, NODE_ENV: 'production', HICORD_PUBLIC_URL: publicUrl },
  });
  serverProc.on('exit', (code) => logLine(`Server exited with code ${code}`));
}

async function waitForServer(timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await checkServer()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function killTree(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    runQuiet('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  }
  else {
    try { child.kill(); } catch { }
  }
}

function stopEverything() {
  if (stopping) return;
  stopping = true;
  if (serverProc) {
    logLine('Stopping server...');
    killTree(serverProc);
    serverProc = null;
  }
  if (tunnelProc) {
    logLine('Closing tunnel...');
    killTree(tunnelProc);
    tunnelProc = null;
  }
  if (startedPostgres) {
    logLine('Stopping PostgreSQL...');
    runQuiet(path.join(pgBin, 'pg_ctl.exe'), ['stop', '-D', pgData, '-m', 'fast', '-w']);
    startedPostgres = false;
  }
  logLine('Project Plaza public mode stopped.');
}

async function main() {
  logLine('Project Plaza public mode');
  if (await checkServer()) {
    throw new Error('A server is already running on port 1337 (for example Project Plaza.exe). Close it first, then start public mode again.');
  }
  setupPostgres();
  let publicUrl = null;
  const maxAttempts = 10;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    publicUrl = await startTunnel();
    const dnsOk = await waitForPublicDns(publicUrl);
    if (dnsOk) break;
    logLine(`Cloudflare did not publish ${publicUrl} in DNS, opening a new tunnel (attempt ${attempt}/${maxAttempts})...`);
    killTree(tunnelProc);
    tunnelProc = null;
    publicUrl = null;
  }
  if (!publicUrl) throw new Error('Cloudflare did not publish a working tunnel URL. Check your internet connection and try again.');
  try {
    fs.writeFileSync(path.join(logsDir, 'public-url.txt'), publicUrl + '\n');
  } catch { }
  startServer(publicUrl);
  const ready = await waitForServer();
  if (!ready) throw new Error('The Project Plaza server did not start in time. See logs/public-server.log.');
  logLine('Project Plaza is now public at: ' + publicUrl);
  logLine('Keep this window open while Project Plaza is public. Press Ctrl+C to stop.');
}

process.on('SIGINT', () => { stopEverything(); process.exit(0); });
process.on('SIGTERM', () => { stopEverything(); process.exit(0); });
process.on('exit', () => { if (!stopping) stopEverything(); });

main().catch((error) => {
  console.error('[Project Plaza] ' + error.message);
  try {
    fs.appendFileSync(path.join(logsDir, 'public.log'), `[${new Date().toISOString()}] ERROR: ${error.message}\n`);
  } catch { }
  stopEverything();
  process.exit(1);
});
