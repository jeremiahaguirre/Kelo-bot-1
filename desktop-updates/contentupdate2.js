// Review fixes, in real Electron (xvfb), a local server playing the website:
// A restart after an update saves first (a change made just before Restart is still there after it)
// B a build whose game throws at boot: falls back, goes on the bad list, isn't downloaded again,
//   and the next start stays on the installed game
// C a malformed update list: "error", not "offline"     D unpackaged without the test switch: no updates
const { _electron: electron } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const S = process.env.S, APPDIR = path.join(S, 'eapp'), SITE3 = path.join(S, 'esite3'), PORT = 8978;
const HOME = path.join(S, 'ehome2'); fs.rmSync(HOME, { recursive: true, force: true }); fs.mkdirSync(HOME, { recursive: true });
const BUNDLE = fs.readdirSync(path.join(SITE3, 'js')).find(f => /^kelo\.[0-9a-f]+\.js$/.test(f));
let mode = 'good', served = [];
// the manifest is made from the files served in each mode (good: build 3 with a page marker; broken: its game script throws)
function fileFor(rel) {
  if (mode === 'broken' && rel === `js/${BUNDLE}`) return path.join(SITE3, 'broken-bundle.js');
  return path.join(SITE3, rel);
}
function manifest() {
  const base = JSON.parse(fs.readFileSync(path.join(SITE3, 'content-manifest.json'), 'utf8'));
  const files = {};
  for (const rel of Object.keys(base.files)) { const d = fs.readFileSync(fileFor(rel)); files[rel] = { sha256: crypto.createHash('sha256').update(d).digest('hex'), size: d.length }; }
  const tag = mode === 'broken' ? 'bb' : 'c3';
  return { ...base, files, build: tag + base.build.slice(2), builtAt: new Date(Date.now() + (mode === 'broken' ? 300000 : 60000)).toISOString() };
}
const srv = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  served.push(rel);
  if (rel === 'content-manifest.json') {
    if (mode === 'malformed') { res.writeHead(200); return res.end('{"format":"kelo1-content","build":"ab'); }
    res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(manifest()));
  }
  fs.readFile(fileFor(rel), (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200); res.end(data); });
});
const ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', APPDIR];
async function launch(extraEnv = {}, waitGame = true) {
  const app = await electron.launch({ executablePath: path.join(process.env.ELECTRON_DIST, 'electron'), args: ARGS,
    env: { ...process.env, XDG_CONFIG_HOME: HOME, KELO_CONTENT_TEST: '1', KELO_NO_RELAUNCH: '1', KELO_CONTENT_BASE: `http://127.0.0.1:${PORT}/`, NODE_OPTIONS: '', ...extraEnv }, timeout: 300000 });
  const win = await app.firstWindow({ timeout: 300000 });
  win.setDefaultTimeout(600000);
  if (waitGame) await win.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof state !== 'undefined' && state && window.keloDesktop && renderer.info.render.frame > 2, null, { timeout: 600000 });
  return { app, win };
}
const where = win => win.evaluate(() => location.href.replace(/.*\/(eapp|content)\//, '$1/'));
const userData = path.join(HOME, 'Kelo-1 World');
(async () => {
  await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
  // A
  let { app, win } = await launch();
  let c = await win.evaluate(() => window.keloDesktop.updates.check());
  console.log('A-check', JSON.stringify({ state: c.content.state, available: c.content.available }));
  const marker = 'restart-test-' + Date.now();
  await win.evaluate(m => { state.diaryEntries.unshift({ time: 'test', location: 'test', mood: 'test', vitals: '', text: m, at: Date.now() }); }, marker);
  const closed = new Promise(r => app.on('close', r));
  await win.evaluate(() => window.keloDesktop.updates.restart()).catch(() => {});
  await Promise.race([closed, new Promise(r => setTimeout(r, 60000))]);
  ({ app, win } = await launch());
  const a = await win.evaluate(m => ({ kept: state.diaryEntries.some(d => d.text === m), testBuild: Boolean(document.querySelector('meta[name="kelo-test-build"]')) }), marker);
  console.log('A-restart', JSON.stringify({ ...a, at: await where(win) }));
  // B
  mode = 'broken';
  c = await win.evaluate(() => window.keloDesktop.updates.check());
  console.log('B-check', JSON.stringify({ state: c.content.state, available: c.content.available }));
  await win.evaluate(() => window.keloDesktop.updates.restart()).catch(() => {});
  await new Promise(r => setTimeout(r, 15000));
  try { await app.close(); } catch (e) {}
  ({ app, win } = await launch({}, false));
  // the broken build throws; the app should land on the installed game
  await win.waitForFunction(() => location.href.includes('/eapp/') && typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 2, null, { timeout: 600000 }).catch(() => {});
  const bad = JSON.parse(fs.readFileSync(path.join(userData, 'content', 'bad-builds.json'), 'utf8'));
  const info = await win.evaluate(() => window.keloDesktop.updates.info());
  console.log('B-fallback', JSON.stringify({ at: await where(win), bad, source: info.content.source, build: info.content.build }));
  served = [];
  c = await win.evaluate(() => window.keloDesktop.updates.check());
  console.log('B-recheck', JSON.stringify({ state: c.content.state, note: c.content.error, downloaded: served.filter(f => f !== 'content-manifest.json').length }));
  await app.close();
  ({ app, win } = await launch({}, false));
  await win.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 2, null, { timeout: 600000 }).catch(() => {});
  console.log('B-nextstart', JSON.stringify({ at: await where(win) }));
  // C
  mode = 'malformed';
  c = await win.evaluate(() => window.keloDesktop.updates.check());
  console.log('C-malformed', JSON.stringify({ state: c.content.state, error: c.content.error }));
  await app.close();
  // D
  ({ app, win } = await launch({ KELO_CONTENT_TEST: '' }, true));
  c = await win.evaluate(() => window.keloDesktop.updates.check());
  console.log('D-unpackaged', JSON.stringify({ at: await where(win), state: c.content.state }));
  await app.close(); srv.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
