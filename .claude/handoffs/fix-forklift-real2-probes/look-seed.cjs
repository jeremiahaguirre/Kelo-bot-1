// fix-ws-plasma-probes/look.cjs with SEED=<js>: run on a first load, then the page is really reloaded from that save
// node look-seed.cjs <snippet.js> <shots dir>   env: SEED SITE SITE2 PORT Q MODE
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
let ROOT = process.env.SITE || '/home/user/Kelo-bot-1/_site', PORT = +(process.env.PORT || 8961), SHOTS = process.argv[3] || '/tmp/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(PORT, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 240, height: 160 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); const T0 = Date.now();
  p.on('console', m => { if (/^GL /.test(m.text())) console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', m.text()); });
  const c = await ctx.newCDPSession(p); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await p.exposeFunction('__shot', (n, u) => fs.writeFileSync(path.join(SHOTS, n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')));
  await p.goto(`http://localhost:${PORT}/${process.env.Q || ''}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (process.env.SEED) {
    await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof savePersistentBrainState === 'function', null, { timeout: 60000 }); await p.waitForTimeout(2500);
    console.log('seed', JSON.stringify(await p.evaluate(`(async () => { ${fs.readFileSync(process.env.SEED, 'utf8')} })()`)));
    if (process.env.SITE2) ROOT = process.env.SITE2;   // (the save made on one build, loaded on another)
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  }
  await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; if (typeof practiseSkill === 'function') practiseSkill = async () => false; return true; }, null, { timeout: 60000, polling: 20 });
  await p.waitForFunction(() => { if (typeof renderer === 'undefined' || !renderer) return false; renderer.shadowMap.enabled = false; window.__RR = renderer.render.bind(renderer); renderer.render = () => {}; return true; }, null, { timeout: 60000, polling: 20 });
  await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof buildWorkshop3D === 'function', null, { timeout: 60000 }); await p.waitForTimeout(+(process.env.SETTLE_MS || 1200));
  const src = (process.env.MODE ? `window.MODE = ${JSON.stringify(process.env.MODE)};\n` : '') + fs.readFileSync(process.argv[2], 'utf8');
  try {
    const out = await p.evaluate(`(async () => {
      if (!wsGroup) buildWorkshop3D();
      const wait = ms => new Promise(r => setTimeout(r, ms)), S = WORKSHOP_SITE, V = (x, y, z) => new THREE.Vector3(x, y, z), r2 = v => Math.round(v * 100) / 100;
      const W = (x, y, z) => V(S.x + x, WORKSHOP_PAD_Y + WS_F1 + y, S.z + z);
      const lamp = new THREE.HemisphereLight(0xffffff, 0x999999, 1.6);
      // camera and target in world Vector3
      const shootW = async (name, from, at, fov = 55, w = 900, h = 600) => { scene.add(lamp); scene.updateMatrixWorld(true); const c = new THREE.PerspectiveCamera(fov, w / h, 0.02, 300); c.position.copy(from); c.lookAt(at); const q = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()), tm = renderer.toneMapping; renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setRenderTarget(null); __RR(scene, c); const u = renderer.domElement.toDataURL('image/jpeg', 0.85); renderer.setPixelRatio(q); renderer.setSize(sz.x, sz.y, false); scene.remove(lamp); await __shot(name, u); };
      const shoot = (name, f, a, fov) => shootW(name, W(...f), W(...a), fov);
      const log = (...a) => console.warn('GL ' + a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
      ${src}
    })()`);
    console.log(JSON.stringify(out, null, 1));
  } catch (e) { console.log('ERR', e.message.slice(0, 800)); }
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close(); srv.close();
});
