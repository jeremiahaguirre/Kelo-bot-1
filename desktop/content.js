// Kelo-1 World — game content updates for the Windows app (Electron main process).
//
// The installer ships the game (the built website) next to the app. Most updates only change the game,
// so the app fetches them from the published website instead of needing a new installer:
//   - On start (and when asked from Settings) it reads <site>/content-manifest.json: the build id, the
//     oldest app version that can run it, and every file's SHA-256 and size.
//   - If the build is new, unchanged files are copied from the copy the app runs now, changed ones are
//     downloaded from the website, and every file is checked against its SHA-256. Only a complete,
//     checked copy is kept: <userData>/content/<build>/, recorded in <userData>/content/current.json.
//   - The next start runs it. A copy that fails to load is marked bad and the app falls back to the
//     installed game. Offline, a failed download or a wrong hash: the app keeps what it has.
//   - Content that needs a newer app than this one is not taken; the app shell update is needed instead.
//
// Trust: files come only from https://jeremiahaguirre.github.io/Kelo-bot-1/ (exact origin, https, no
// redirects elsewhere), the same place the web version runs from, and each must match the manifest's
// hash. The pages keep the file:// origin either way (checked: Electron 44 gives every file:// page the
// same localStorage), so settings and saves are the same whichever copy runs.

const { app, net } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SITE_ORIGIN = 'https://jeremiahaguirre.github.io';
const SITE_BASE = `${SITE_ORIGIN}/Kelo-bot-1/`;
const MANIFEST_URL = `${SITE_BASE}content-manifest.json`;
const MAX_FILE_BYTES = 64 * 1024 * 1024;

const CONTENT_DIR = () => path.join(app.getPath('userData'), 'content');
const CURRENT_FILE = () => path.join(CONTENT_DIR(), 'current.json');

// (tests point these elsewhere: KELO_CONTENT_BASE=http://127.0.0.1:PORT/ only when KELO_CONTENT_TEST=1)
function siteBase() {
  if (process.env.KELO_CONTENT_TEST === '1' && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(process.env.KELO_CONTENT_BASE || '')) return process.env.KELO_CONTENT_BASE;
  return SITE_BASE;
}
function allowedUrl(u) {
  try {
    const url = new URL(u), base = new URL(siteBase());
    return url.origin === base.origin && url.pathname.startsWith(base.pathname) && (url.protocol === 'https:' || process.env.KELO_CONTENT_TEST === '1');
  } catch (e) { return false; }
}

const status = { state: 'idle', build: null, source: 'installed', appVersion: null, available: null, needsApp: null, error: null, progress: 0, checkedAt: null };
let listeners = [];
function setStatus(patch) {
  Object.assign(status, patch);
  listeners.forEach(fn => { try { fn({ ...status }); } catch (e) {} });
}
function onStatus(fn) { listeners.push(fn); }

// "1.10.2" vs "1.9.0"
function versionAtLeast(have, need) {
  const a = String(have).split('.').map(n => parseInt(n, 10) || 0), b = String(need).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); }
  return true;
}

function readJson(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

// The copy to run: the last complete, checked download (if this app can run it and it has not failed),
// otherwise the installed game
function chooseContentDir(installedDir) {
  status.appVersion = app.getVersion();
  const installed = readJson(path.join(installedDir, 'content-manifest.json'));
  const cur = readJson(CURRENT_FILE());
  if (cur && cur.build && !cur.bad && cur.complete) {
    const dir = path.join(CONTENT_DIR(), cur.build);
    const m = readJson(path.join(dir, 'content-manifest.json'));
    const newer = !installed || !installed.builtAt || (m && m.builtAt && m.builtAt > installed.builtAt);
    if (m && m.build === cur.build && fs.existsSync(path.join(dir, 'index.html')) && versionAtLeast(status.appVersion, m.minShell || '0') && newer) {
      status.build = cur.build; status.source = 'downloaded';
      return dir;
    }
  }
  status.build = installed ? installed.build : null; status.source = 'installed';
  return installedDir;
}

// The copy that is running failed to load: don't use it again
function markBad(build) {
  const cur = readJson(CURRENT_FILE());
  if (cur && cur.build === build) { cur.bad = true; fs.writeFileSync(CURRENT_FILE(), JSON.stringify(cur)); }
}

async function fetchChecked(url, { json = false } = {}) {
  if (!allowedUrl(url)) throw new Error(`not the game's website: ${url}`);
  const res = await net.fetch(url, { redirect: 'error', cache: 'no-store' });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  if (!allowedUrl(res.url || url)) throw new Error(`moved off the game's website: ${res.url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_FILE_BYTES) throw new Error(`too large: ${url}`);
  return json ? JSON.parse(buf.toString('utf8')) : buf;
}

// Check the website; download a newer build into its own folder (nothing changes until the next start)
let running = null;
function checkForContentUpdate(runningDir) {
  if (running) return running;
  running = (async () => {
    setStatus({ state: 'checking', error: null, checkedAt: new Date().toISOString() });
    let m;
    try { m = await fetchChecked(siteBase() + 'content-manifest.json', { json: true }); }
    catch (e) { setStatus({ state: 'offline', error: String(e.message || e) }); return { ...status }; }
    if (!m || m.format !== 'kelo1-content' || !/^[0-9a-f]{8,64}$/.test(m.build || '') || !m.files || typeof m.files !== 'object') { setStatus({ state: 'error', error: 'the update list is not valid' }); return { ...status }; }
    const runningManifest = readJson(path.join(runningDir, 'content-manifest.json')) || { files: {} };
    if (m.build === status.build || (runningManifest.builtAt && m.builtAt && m.builtAt <= runningManifest.builtAt)) { setStatus({ state: 'up-to-date', available: null }); return { ...status }; }
    if (!versionAtLeast(app.getVersion(), m.minShell || '0')) { setStatus({ state: 'needs-app-update', needsApp: m.minShell, available: m.build }); return { ...status }; }
    const done = readJson(CURRENT_FILE());
    if (done && done.build === m.build && done.complete && !done.bad) { setStatus({ state: 'ready', available: m.build }); return { ...status }; }
    // download into a staging folder; it becomes the build's folder only when every file checks out
    const stage = path.join(CONTENT_DIR(), `.staging-${m.build}`), final = path.join(CONTENT_DIR(), m.build);
    try {
      fs.rmSync(stage, { recursive: true, force: true });
      fs.mkdirSync(stage, { recursive: true });
      const names = Object.keys(m.files);
      let n = 0, downloaded = 0;
      for (const rel of names) {
        const want = m.files[rel];
        if (!want || !/^[0-9a-f]{64}$/.test(want.sha256 || '') || rel.includes('..') || path.isAbsolute(rel) || rel.startsWith('/')) throw new Error(`bad entry: ${rel}`);
        const out = path.join(stage, ...rel.split('/'));
        if (!out.startsWith(stage + path.sep)) throw new Error(`bad path: ${rel}`);
        fs.mkdirSync(path.dirname(out), { recursive: true });
        // unchanged: copy it from the copy running now (and still check it)
        const have = runningManifest.files && runningManifest.files[rel];
        let data = null;
        if (have && have.sha256 === want.sha256) { try { data = fs.readFileSync(path.join(runningDir, ...rel.split('/'))); } catch (e) { data = null; } if (data && sha256(data) !== want.sha256) data = null; }
        if (!data) { data = await fetchChecked(siteBase() + rel.split('/').map(encodeURIComponent).join('/')); downloaded++; }
        if (sha256(data) !== want.sha256) throw new Error(`${rel} did not match its checksum`);
        fs.writeFileSync(out, data);
        n++;
        if (n % 10 === 0) setStatus({ state: 'downloading', progress: n / names.length });
      }
      fs.writeFileSync(path.join(stage, 'content-manifest.json'), JSON.stringify(m));
      fs.rmSync(final, { recursive: true, force: true });
      fs.renameSync(stage, final);
      fs.writeFileSync(CURRENT_FILE(), JSON.stringify({ build: m.build, builtAt: m.builtAt, complete: true, at: new Date().toISOString(), downloaded }));
      // keep the running copy and this one; drop older downloads
      for (const d of fs.readdirSync(CONTENT_DIR())) {
        if (d === m.build || d === status.build || d === 'current.json') continue;
        fs.rmSync(path.join(CONTENT_DIR(), d), { recursive: true, force: true });
      }
      setStatus({ state: 'ready', available: m.build, progress: 1 });
    } catch (e) {
      fs.rmSync(stage, { recursive: true, force: true });
      setStatus({ state: 'error', error: String(e.message || e) });
    }
    return { ...status };
  })().finally(() => { running = null; });
  return running;
}

module.exports = { chooseContentDir, checkForContentUpdate, markBad, onStatus, status, versionAtLeast, SITE_BASE };
