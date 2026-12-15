// Live proof, every Blender cab (js/kelo-cab.js): adult Kelo boards, drives and gets out of each vehicle in the built
// game (_site/, cache off, free will paused, render replaced by a matrix update for ~50 fps). Per vehicle: seat slide,
// hip to H-point, hands to grips, feet to targets (median/max cm, once per frame), steps (across/sole cm), page errors.
//   npm run build:site && node scripts/live-cabs.cjs ["Dump Truck,Excavator"]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '_site'), PORT = 8937;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const NAMES = (process.argv[2] || 'Dump Truck,Combine Harvester,Grain Truck,Four-Wheel-Drive Articulated Tractor,Row-Crop Tractor,Excavator,Single-Drum Soil Compactor,Tandem Vibratory Roller,Forklift,Pickup Truck,Helicopter,Snowmobile').split(',');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 240, height: 160 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/vglb|GLB|glb/.test(m.text())) console.log('  console: ' + m.text().slice(0, 200)); });
  await p.goto(`http://localhost:${PORT}/?keloadult=1`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  await p.evaluate(() => {
    decideNextAction = async () => {};
    const U = 1.6, W = o => o.getWorldPosition(new THREE.Vector3());
    window.REC = null;
    const base = renderer.render.bind(renderer);
    renderer.render = function (s, c) {
      try { if (window.REC && state.riding === REC.id) {
        const m = vehicleMeshes[state.riding], C = keloCabOf(m), cur = keloClip.cur;
        if (C && cur && cur.A.name === 'drive') {
          scene.updateMatrixWorld();
          if (cur.phase === 'loop') {
            const hip = W(keloLeftLeg).add(W(keloRightLeg)).multiplyScalar(0.5), F = keloCabFeetTargets();
            const palm = (h, e) => { const w = W(h); return w.add(w.clone().sub(W(e)).normalize().multiplyScalar(KELO_PALM)); };
            REC.pend = ([hip.distanceTo(W(C.hp)), C.hand.l ? palm(keloLeftHand, keloLeftElbow).distanceTo(W(C.hand.l)) : 0, C.hand.r ? palm(keloRightHand, keloRightElbow).distanceTo(W(C.hand.r)) : 0,
              F ? W(keloLeftFoot).distanceTo(F.L) : -1, F ? W(keloRightFoot).distanceTo(F.R) : -1].map(v => v / U * 100));
          } else if (cur.phase === 'in') {
            const sole = Math.min(W(keloLeftFoot).y, W(keloRightFoot).y) - KELO_IK.ankle, P = keloGroup.position;
            C.steps.forEach((n, i) => { const S = C.wrap.localToWorld(keloCabStepRoot(C, n, new THREE.Vector3())), y = C.wrap.localToWorld(C.A[n].clone()).y, d = P.distanceTo(S);
              if (!REC.steps[i] || d < REC.steps[i].d) REC.steps[i] = { d, across: Math.hypot(P.x - S.x, P.z - S.z) / U * 100, sole: (sole - y) / U * 100 }; });
          }
          REC.slide = C.slide / U * 100;
        }
      } } catch (e) { window.RECERR = String(e); }
      if (window.NORENDER) { scene.updateMatrixWorld(); return; }
      return base(s, c);
    };
    window.NORENDER = true;
  });
  const rows = [];
  for (const name of NAMES) {
    const t0 = Date.now();
    const info = await p.evaluate(async (name) => {
      for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
      const v = registerVehicle(name); if (!v) return { err: 'no vehicle type for ' + name };
      v.fuel = 100;
      for (let i = 0; i < 300; i++) { const m = vehicleMeshes[v.id]; if (m && (m.userData.anchors || (m.children || []).some(c => c.userData && c.userData.anchors))) break; await new Promise(r => setTimeout(r, 100)); }
      const m = vehicleMeshes[v.id]; if (!keloCabOf(m)) return { err: 'no GLB anchors on ' + name + ' (' + (m && m.userData.glbModel) + ')' };
      window.REC = { id: v.id, loop: [], steps: [] };
      const start = performance.now(); let frames = 0; const fc = () => { frames++; if (window.REC) { if (REC.pend) { REC.loop.push(REC.pend); REC.pend = null; } requestAnimationFrame(fc); } }; requestAnimationFrame(fc);
      let dr; try { dr = await driveVehicle(v, { x: v.x + 30, z: v.z + 6 }, 'live check'); } catch (e) { return { err: 'drive: ' + e }; } window.DR = JSON.stringify(dr) + ' ' + (state.lastDriveFail || '') + ' mood ' + state.moodTitle;
      const R = window.REC; window.REC = null;
      const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
      const col = k => R.loop.map(r => r[k]);
      return { n: R.loop.length, fps: frames / ((performance.now() - start) / 1000), slide: R.slide,
        hip: [med(col(0)), Math.max(...col(0))], hands: [Math.max(med(col(1)), med(col(2))), Math.max(...col(1), ...col(2))], feet: [Math.max(med(col(3)), med(col(4))), Math.max(...col(3), ...col(4))],
        steps: R.steps.map(s => s.across.toFixed(1) + '/' + s.sole.toFixed(1)).join(' '), recErr: (window.RECERR || '') + (R.loop.length ? '' : ' drive returned ' + window.DR), gone: state.riding };
    }, name);
    const f = a => a.map(x => x.toFixed(1)).join('/');
    rows.push(info.err ? `${name}: ${info.err}` : `${name}: slide ${info.slide.toFixed(1)}; hip med/max ${f(info.hip)}; hands ${f(info.hands)}; feet ${f(info.feet)} cm (${info.n} fr, ${info.fps.toFixed(0)} fps); steps across/sole ${info.steps || '-'}${info.recErr ? ' ERR ' + info.recErr : ''} [${((Date.now() - t0) / 1000).toFixed(0)} s]`);
    console.log(rows[rows.length - 1]);
  }
  console.log('page errors ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  await b.close(); server.close(); process.exit(0);
});
