// The Windows app's game updates, in real Electron (xvfb): a local server plays the website.
// 1 first start (installed game) and a check: the newer build downloads (changed files only)
// 2 restart: it runs the downloaded build; localStorage and the old save are still there
// 3 a wrong checksum: rejected, nothing changes   4 offline: keeps running   5 needs a newer app: not taken
const { _electron: electron } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const S = process.env.S, APPDIR = path.join(S, 'eapp'), SITE2 = path.join(S, 'esite2'), PORT = 8977;
const HOME = path.join(S, 'ehome'); fs.rmSync(HOME, { recursive: true, force: true }); fs.mkdirSync(HOME, { recursive: true });
let mode = 'good', up = true, served = [];
const srv = http.createServer((req, res) => {
  if (!up) { res.destroy(); return; }
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  served.push(rel);
  if (rel === 'content-manifest.json') {
    const m = JSON.parse(fs.readFileSync(path.join(SITE2, rel), 'utf8'));
    if (mode === 'badhash') { m.build = 'b3' + m.build.slice(2); m.builtAt = new Date(Date.now() + 60000).toISOString(); m.files['index.html'].sha256 = '0'.repeat(64); }
    if (mode === 'newapp') { m.build = 'b4' + m.build.slice(2); m.builtAt = new Date(Date.now() + 120000).toISOString(); m.minShell = '9.9.9'; }
    res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(m));
  }
  fs.readFile(path.join(SITE2, rel), (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200); res.end(data); });
});
// an old save (from a pre-update build) in the app's memory folder: the late Map 2026 test save
function seedSave(userData) {
  const dump = JSON.parse(fs.readFileSync(path.join(S, 'migrate4', 'save-late.json'), 'utf8'));
  const dir = path.join(userData, 'kelo-memory'); fs.mkdirSync(dir, { recursive: true });
  let n = 0; for (const [k, v] of Object.entries(dump)) if (/^kelo1_[a-z0-9_]{1,80}$/i.test(k) && !/api_key/i.test(k)) { fs.writeFileSync(path.join(dir, `${k}.json`), v); n++; }
  return n;
}
async function launch() {
  const app = await electron.launch({ executablePath: path.join(process.env.ELECTRON_DIST, 'electron'), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', APPDIR],
    env: { ...process.env, XDG_CONFIG_HOME: HOME, KELO_CONTENT_TEST: '1', KELO_CONTENT_BASE: `http://127.0.0.1:${PORT}/`, NODE_OPTIONS: '' }, timeout: 300000 });
  const win = await app.firstWindow({ timeout: 300000 });
  win.setDefaultTimeout(600000);
  await win.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof state !== 'undefined' && state && window.keloDesktop, null, { timeout: 600000 });
  return { app, win };
}
const info = win => win.evaluate(() => window.keloDesktop.updates.info());
const check = win => win.evaluate(() => window.keloDesktop.updates.check());
(async () => {
  await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
  const userData = path.join(HOME, 'Kelo-1 World');
  const seeded = seedSave(userData);
  // 1
  let { app, win } = await launch();
  const ud = await app.evaluate(({ app }) => app.getPath('userData'));
  const s1 = await win.evaluate(() => ({ href: location.href.replace(/.*\/(eapp|content)\//, '$1/'), farm: state.farm && state.farm.site && state.farm.site.id, cows: state.farm && state.farm.animals && state.farm.animals.cows, marker: Boolean(document.querySelector('meta[name="kelo-test-build"]')) }));
  await win.evaluate(() => localStorage.setItem('kelo1_menu_tab', 'test-tab-from-run-1'));
  served = [];
  const c1 = await check(win);
  console.log('RUN1', JSON.stringify({ seeded, userDataOk: ud === userData, ...s1, check: c1.content.state, available: c1.content.available, error: c1.content.error, downloaded: served.filter(f => f !== 'content-manifest.json') }));
  console.log('CURRENT', fs.readFileSync(path.join(userData, 'content', 'current.json'), 'utf8'));
  await app.close();
  // 2
  ({ app, win } = await launch());
  const s2 = await win.evaluate(() => ({ href: location.href.replace(/.*\/(eapp|content)\//, '$1/'), marker: Boolean(document.querySelector('meta[name="kelo-test-build"]')), tab: localStorage.getItem('kelo1_menu_tab'), farm: state.farm && state.farm.site && state.farm.site.id, cows: state.farm && state.farm.animals && state.farm.animals.cows, desktop: keloStore.isDesktop }));
  const i2 = await info(win);
  console.log('RUN2', JSON.stringify({ ...s2, source: i2.content.source, build: i2.content.build, app: i2.appVersion }));
  // 3 a wrong checksum
  mode = 'badhash';
  const c3 = await check(win);
  console.log('BADHASH', JSON.stringify({ state: c3.content.state, error: c3.content.error, current: JSON.parse(fs.readFileSync(path.join(userData, 'content', 'current.json'), 'utf8')).build, staging: fs.readdirSync(path.join(userData, 'content')) }));
  // 4 offline
  up = false;
  const c4 = await check(win);
  const alive = await win.evaluate(() => renderer.info.render.frame);
  console.log('OFFLINE', JSON.stringify({ state: c4.content.state, rendering: alive > 0 }));
  up = true;
  // 5 content that needs a newer app
  mode = 'newapp';
  const c5 = await check(win);
  console.log('NEWAPP', JSON.stringify({ state: c5.content.state, needsApp: c5.content.needsApp, shell: c5.shell.state }));
  // the Settings section (desktop only)
  const ui = await win.evaluate(() => ({ shown: !document.getElementById('desktopUpdateSection').classList.contains('hidden'), line: document.getElementById('desktopVersionLine').textContent, status: document.getElementById('desktopUpdateStatus').textContent }));
  console.log('SETTINGS', JSON.stringify(ui));
  await app.close(); srv.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
