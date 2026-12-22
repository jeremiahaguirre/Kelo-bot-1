// Kelo-1 World — updates of the app itself (Electron and the installer), main process.
//
// Game changes come from the website (desktop/content.js). This is only for the rare app releases: a
// GitHub Release from a v* tag, published by the owner, with the installer and latest.yml
// (.github/workflows/desktop.yml). electron-updater checks on start and every few hours, downloads in
// the background (only the changed blocks, from the installer's .blockmap, where it can) and the game
// shows "Update ready: restart". The portable .exe does the same with its own downloader
// (desktop/portable-updater.js). Nothing here ever opens a web browser. A check or download that fails is
// tried again later (desktop/retry.js).
//
// The local feed override exists only for the Windows validation workflow. It fails closed: the test
// flag alone is not enough; the feed must be plain HTTP on IPv4 loopback. Production stays on GitHub.

const { app, net } = require('electron');
const { versionAtLeast } = require('./content');
const { createPortableUpdater } = require('./portable-updater');
const { makeRetry } = require('./retry');

const EVERY_MS = 4 * 60 * 60 * 1000;

const status = { state: 'idle', version: null, portable: Boolean(process.env.PORTABLE_EXECUTABLE_DIR), error: null, progress: 0 };
let listeners = [];
let checksStarted = false;
const retry = makeRetry(() => checkShell());
function setStatus(patch) {
  Object.assign(status, patch);
  listeners.forEach(fn => { try { fn({ ...status }); } catch (e) {} });
  if (checksStarted) retry.settle(status.state);
}
function onStatus(fn) {
  listeners.push(fn);
  return () => { listeners = listeners.filter(l => l !== fn); };
}

function localTestFeed() {
  if (process.env.KELO_SHELL_UPDATE_TEST !== '1') return null;
  try {
    const raw = process.env.KELO_SHELL_UPDATE_BASE || '';
    const url = new URL(raw);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !/^\d+$/.test(url.port) ||
        url.username || url.password || url.search || url.hash || url.pathname !== '/') return false;
    return url.href;
  } catch (e) {
    return false;
  }
}

let updater = null;
function getUpdater() {
  if (updater !== null) return updater;
  // only a packaged Windows app updates itself (not "npm start", not other systems)
  if (!app.isPackaged || process.platform !== 'win32') { updater = false; return updater; }

  const testFeed = localTestFeed();
  if (process.env.KELO_SHELL_UPDATE_TEST === '1' && !testFeed) {
    updater = false;
    setStatus({ state: 'error', error: 'invalid local updater test feed; expected http://127.0.0.1:<port>/' });
    return updater;
  }

  if (status.portable) {
    updater = createPortableUpdater({ app, net, setStatus, versionAtLeast, testFeed });
    return updater;
  }

  try {
    updater = require('electron-updater').autoUpdater;
    // This branch is reachable only with the explicit test switch and a loopback URL.
    if (testFeed) updater.setFeedURL({ provider: 'generic', url: testFeed });
  } catch (e) {
    updater = false;
    setStatus({ state: 'error', error: testFeed ? String(e && e.message || e) : 'updater not available' });
    return updater;
  }

  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.allowPrerelease = false;
  updater.on('checking-for-update', () => setStatus({ state: 'checking', error: null }));
  updater.on('update-available', info => setStatus({ state: 'downloading', version: info && info.version, progress: 0, error: null }));
  updater.on('update-not-available', () => setStatus({ state: 'up-to-date', progress: 0, error: null }));
  updater.on('download-progress', p => setStatus({ state: 'downloading', progress: p && typeof p.percent === 'number' ? Math.max(0, Math.min(1, p.percent / 100)) : 0 }));
  updater.on('update-downloaded', info => setStatus({ state: 'ready', version: info && info.version, progress: 1, error: null }));
  updater.on('error', e => setStatus({ state: 'error', error: String(e && e.message || e) }));
  return updater;
}

let inFlightCheck = null;
function checkShell() {
  const u = getUpdater();
  if (!u) {
    if (status.state !== 'error') setStatus({ state: 'unsupported' });
    return Promise.resolve({ ...status });
  }
  if (status.state === 'ready') return Promise.resolve({ ...status });
  if (inFlightCheck) return inFlightCheck;
  // (the installed app's check ends before its download does: wait for both, so a second check never starts
  // a second download)
  inFlightCheck = (status.portable ? u.check() : u.checkForUpdates().then(r => r && r.downloadPromise))
    .then(() => ({ ...status }), e => { setStatus({ state: 'error', error: String(e && e.message || e) }); return { ...status }; })
    .finally(() => { inFlightCheck = null; });
  return inFlightCheck;
}

function startShellChecks() {
  if (checksStarted || !getUpdater()) return;
  checksStarted = true;
  setTimeout(checkShell, 20000);
  setInterval(checkShell, EVERY_MS);
}

// Asked before the page saves for a restart: is the download still good? (The installer is checked by
// electron-updater itself.)
async function prepareShellUpdate() {
  if (status.state !== 'ready') return false;
  return status.portable ? getUpdater().prepare() : true;
}

// The game runs: a new portable .exe takes the place of the one it came from
function shellBooted() {
  if (status.portable && getUpdater()) return getUpdater().booted();
  return Promise.resolve(false);
}

// "Restart to update": the downloaded installer runs (or the new portable .exe) and the app starts again.
// The test uses silent NSIS handoff so the CI runner can verify the installed version.
function installShellUpdate() {
  const u = getUpdater();
  if (u && status.state === 'ready') {
    if (status.portable) return u.handOver();
    const silentTestInstall = process.env.KELO_SHELL_UPDATE_TEST === '1';
    setImmediate(() => u.quitAndInstall(silentTestInstall, true));
    return true;
  }
  return false;
}

module.exports = { checkShell, startShellChecks, prepareShellUpdate, installShellUpdate, shellBooted, onStatus, status };
