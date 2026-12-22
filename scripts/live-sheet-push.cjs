// Live check, his hands on the sheet he walks off the forks (js/forklift.js flSlideSheet), in the built game (_site/),
// about a minute: a pallet with the real sheet at bed height in the open parking bay 1, no truck and no machine drawn;
// he pushes it across from each side. Measured at render time: each hand to the point it reaches for.
//   npm run build:site && node scripts/live-sheet-push.cjs   (nothing drawn; DRAW=1 to draw)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = +(process.env.PORT || 8961);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  // (free will off at once, before he starts a look-up that takes minutes)
  await p.evaluate(draw => { decideNextAction = async () => {}; window.__RR = window.__RR; if (!draw) renderer.render = sc => sc.updateMatrixWorld(); }, process.env.DRAW === '1'); await p.waitForTimeout(6000);
  for (let i = 0; i < 30 && !await p.evaluate(() => keloIsFree() && !state.isWalking && !state.isBusy && !state.isPracticing && !state.isBuilding && !vehDriveRunning && !state.riding); i++) await p.waitForTimeout(1000);
  console.log('before', await p.evaluate(() => JSON.stringify([state.moodTitle, keloIsFree(), state.isWalking, state.isBusy, state.isPracticing, state.isBuilding, vehDriveRunning, state.riding])));
  await p.evaluate(process_draw => {
    decideNextAction = async () => {}; state.isBusy = state.isPracticing = state.isBuilding = false;
    const B0 = projectBenchFor(planFor('picnic')); state.botPos = { x: B0.x, z: B0.z }; state.targetPos = { x: B0.x, z: B0.z }; keloGroup.position.x = B0.x; keloGroup.position.z = B0.z;   // (set at the Workshop's bench)
    window.__rows = []; window.__res = null; let side = 0, on = false;
    const W = o => o.getWorldPosition(new THREE.Vector3()), RR = renderer.render.bind(renderer);
    renderer.render = (sc, cam) => { try { const t = on && keloReachTargets(); if (t && t.l && t.r) { const a = keloGroup.worldToLocal(W(keloLeftHand)).x, c = keloGroup.worldToLocal(W(keloRightHand)).x;
      window.__rows.push({ side, walk: state.isWalking, w: +Math.min(keloIK.reachWL, keloIK.reachWR).toFixed(2), cm: Math.max(t.l.distanceTo(W(keloLeftHand)), t.r.distanceTo(W(keloRightHand))) / 1.6 * 100, crossed: a > c }); } } catch (e) {} if (process_draw) return RR(sc, cam); sc.updateMatrixWorld(); };
    const S = WORKSHOP_SITE, bay = workshopHangarBays('parking')[0], z = bay.z - S.z - 3;
    goIntoWorkshop({ title: 'Sheet push check', stops: [{ stand: { x: bay.x - S.x, z }, act: async ctx => {
      for (side of [1, -1]) {
        const y = indoorTrip.pos.y, spec = flSheetSpec(), pose = { x: bay.x - S.x - FL_SIZE.load, z, ry: 0 }, c = flLoadAt(pose);
        const pal = palletModel('plywood sheet stock', { sheet: {} }); pal.scale.setScalar(FORKLIFT_SCALE); pal.position.set(S.x + c.x, y + 0.88 * 1.6 - FL_PALLET_DECK * FORKLIFT_SCALE, S.z + c.z); scene.add(pal); pal.updateMatrixWorld(true);
        on = true;
        await flSlideSheet({}, { bed: { pose, side, y: y + 1.4, machine: 'check' }, floorY: y, sheet: spec, onBed: s => { if (s) scene.remove(s); } }, pal, () => {});
        on = false; scene.remove(pal);
      }
      return true;
    } }] }).then(r => { window.__res = JSON.stringify(r) + " " + state.moodTitle; }, e => { window.__res = 'error ' + e.message; });
  }, process.env.DRAW === '1');
  for (let i = 0; i < 60 && await p.evaluate(() => window.__res === null); i++) await p.waitForTimeout(1000);
  const rows = await p.evaluate(() => window.__rows);
  for (const s of [1, -1]) for (const walk of [false, true]) { const a = rows.filter(r => r.side === s && r.walk === walk && r.w > 0.95).map(r => r.cm).sort((x, y) => x - y);
    console.log(`side ${s} ${walk ? 'pushing' : 'standing'}: frames ${a.length}, hand to its grip cm median ${a.length ? a[a.length >> 1].toFixed(1) : '-'} max ${a.length ? a[a.length - 1].toFixed(1) : '-'}`); }
  console.log('now', await p.evaluate(() => JSON.stringify([state.moodTitle, keloGroup.position.toArray().map(v => +v.toFixed(1)), indoorTrip.active])));
  console.log('frames on their way', rows.filter(r => r.w <= 0.95).length, '| crossed frames', rows.filter(r => r.crossed && r.w > 0.95).length, '| result', await p.evaluate(() => window.__res), '| page errors', errs.length, errs.slice(0, 2).join(' | '));
  await b.close(); server.close();
});
