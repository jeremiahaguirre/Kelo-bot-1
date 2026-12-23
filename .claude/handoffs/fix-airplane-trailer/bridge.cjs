// Motor vehicles over and under the rail bridge, played: LA=1 (with the expansion) CARS='A pickup truck,A dump truck' SITE=<_site> node bridge.cjs <port>
// Each drive: how near it came to its goal, whether it took the deck or the ground under it, what it touched there (m), the largest step in height.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.SITE || path.join(__dirname, '../../../_site'), PORT = Number(process.argv[2] || 8981), E = process.env, OUT = E.OUT || '.';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const page = `(async () => { if (window.vc) vc.on(true); const LA = ${E.LA ? 1 : 0}, NAMES = ${JSON.stringify((E.CARS || 'A pickup truck,A dump truck').split(','))}, wait = ms => new Promise(r => setTimeout(r, ms)), say = (...a) => console.log('HAUL', ...a.map(x => typeof x === 'string' ? x : JSON.stringify(x)));
renderWorld = () => {}; readyToOperate = () => true; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
if (LA) state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: { at: 1 } }); await wait(3000); say('bridge built', Boolean(railBridgeGroup)); ${E.DBG ? fs.readFileSync(E.DBG, 'utf8') : ''}
const free = () => keloIsFree() && (typeof keloHolds === 'undefined' || !keloHolds.size) && !state.isWalking; for (let i = 0; i < 3000 && !free(); i++) await wait(100);
// name, from [x, z, heading], to, must it take the deck (true), stay on the ground (false), or either (null)
const T = LA ? [['Pass Road north', [66, -32, Math.PI], [90, -106], false], ['Pass Road south', [90, -106, -Math.PI / 2], [66, -32], false], ['Bridge Lane east', [-60, -94, Math.PI / 2], [170, -94], true], ['Bridge Lane west', [170, -94, -Math.PI / 2], [-60, -94], true],
  ['Pass Road to the helipad', [66, -30, Math.PI], [205, -170], true], ['helipad to Pass Road', [205, -170, 0], [66, -30], true], ['north yard to the deck', [90, -106, -Math.PI / 2], [116, -94], true]] : [['Pass Road north', [66, -32, Math.PI], [90, -106], false], ['Pass Road south', [90, -106, -Math.PI / 2], [66, -32], false], ['Pass Road to the helipad', [66, -30, Math.PI], [205, -170], null], ['helipad to Pass Road', [205, -170, 0], [66, -30], null], ['Bridge Lane east', [-60, -94, Math.PI / 2], [170, -94], null], ['Bridge Lane west', [170, -94, -Math.PI / 2], [-60, -94], null]];
if (typeof vsPieces === 'function') say('drawn touch measured'); else say('no drawn-touch measure in this build');
for (const name of NAMES) {
  const v = { id: 'br-' + NAMES.indexOf(name), name, kind: vehicleTypeFor(name).kind, load: 0, fuel: 100, wear: 0, x: 66, z: -30 }; state.vehicles.push(v); renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); await wait(2500);
  for (const [k, a, b, deck] of T.filter(t => (!${JSON.stringify(E.ONLY || '')} || ${JSON.stringify(E.ONLY || '')}.split(',').includes(t[0])) && (!${JSON.stringify(E.SKIP || '')} || !t[0].includes(${JSON.stringify(E.SKIP || '')})))) {
    const run = (typeof keloHeldRun === 'function' ? keloHeldRun : (n, f) => f)('bridge check', async () => { say('go', name, k);
      state.isPracticing = true; Object.assign(v, { x: a[0], z: a[1], rotY: a[2] - Math.PI / 2 }); const y0 = getIslandGroundHeight(a[0], a[1], 50); state.botPos = { x: a[0], z: a[1] }; state.targetPos = { x: a[0], z: a[1] }; state.botRotY = a[2]; railBridgeBot = { x: a[0], z: a[1], y: deck && Math.abs(a[1] + 94) < 6 ? y0 : getAnalyticalGroundHeight(a[0], a[1]) };
      tripSetRiding(v, 1); renderVehicles3D(); await wait(300);
      const seen = { deck: 0, under: 0, touch: 0, at: null, jump: 0 }; let last = null, on = true, t0 = performance.now();
      const look = setInterval(() => { if (!on) return clearInterval(look); const m = vehicleMeshes[v.id], q = m.position, x = q.x, z = q.z; if (railBridgeRawSurfaceAt(x, z) !== null) { const s = railBridgeRawSurfaceAt(x, z); if (Math.abs(q.y - s) < 1) seen.deck++; else if (railBridgeInOpening(x, z)) seen.under++; else seen.inside = (seen.inside || 0) + 1; }
        if (last) seen.jump = Math.max(seen.jump, Math.abs(q.y - last.y)); last = q.clone();
        if (typeof vsPieces === 'function' && (Math.abs(z + 94) < 14 || z < -90)) { const B = vsPieces({ id: v.id }, { x, z, h: m.rotation.y + Math.PI / 2 }).map(p => p.boxes).flat(), R = vsInDrawn(B); if (R.max > seen.touch) { seen.touch = +R.max.toFixed(3); seen.at = R.at && R.at.map(n => +n.toFixed(1)); } } }, 100);
      const got = await tripGoTo({ x: b[0], z: b[1] }, 240000); on = false; const d = Math.hypot(state.botPos.x - b[0], state.botPos.z - b[1]), way = seen.deck > 3;
      say(d < 6 && (deck === null || way === deck) && seen.touch < 0.05 && !seen.inside ? 'ok  ' : 'BAD ', name, k, 'left', +d.toFixed(1), 's', +((performance.now() - t0) / 1000).toFixed(0), seen, 'at', [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)]);
    }); try { await run(); } catch (e) { say('ERR', k, e.message); }
  }
  state.riding = null; state.vehicles.splice(state.vehicles.indexOf(v), 1); renderVehicles3D();
} say('END'); })()`;
srv.listen(PORT, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 405 } }), stop = c => { b.close().catch(() => {}); srv.close(); process.exit(c); };
  if (!E.REAL) await p.addInitScript({ path: path.join(__dirname, 'clock.js') });
  p.on('pageerror', e => console.log('PAGE ERROR', e.message.slice(0, 300))); p.on('console', m => { const s = m.text(); if (s.startsWith('SHOT ')) { const [, k, u] = s.split(' '); fs.writeFileSync(path.join(OUT, k + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); } else if (s.startsWith('HAUL')) console.log(s.slice(5)); });
  setTimeout(() => { console.log('TIME'); stop(2); }, Number(E.MAX || 1500) * 1000);
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 180000 }); await p.waitForFunction('typeof scene!=="undefined"&&scene&&typeof wsCraneRigs!=="undefined"&&wsCraneRigs.hangar20T&&wsCraneRigs.north20T', null, { timeout: 240000, polling: 250 }); await p.waitForTimeout(2500);
  try { await p.evaluate(page); } catch (e) { console.log('ERR', e.message.slice(0, 700)); } stop(0);
});
