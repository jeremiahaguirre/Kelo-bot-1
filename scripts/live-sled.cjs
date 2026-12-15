// Live: snowmobile legs inside saddle/tunnel per frame (in, seated, out), sled pitch, hip-to-H-point. node scripts/live-sled.cjs _site [runs]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]), PORT = 8990 + Math.floor(Math.random() * 9), RUNS = +(process.argv[3] || 2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 240, height: 160 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/?keloadult=1`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  await p.evaluate(() => { decideNextAction = async () => {}; scheduleReturnHome = () => {}; renderer.render = function () { scene.updateMatrixWorld(); }; const bu = updateVehicles; updateVehicles = function (t) { bu(t); window.KP = keloGroup.position.clone(); window.KPC = state.riding && keloCabOf(vehicleMeshes[state.riding]) ? 1 : 0; }; });
  for (let run = 0; run < RUNS; run++) {
    const r = await p.evaluate(async (run) => {
      for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
      let v = state.vehicles.find(x => /snowmobile/i.test(x.name)); if (!v) v = registerVehicle('Snowmobile'); if (!v) return { err: 'no type' }; v.fuel = 100;
      for (let i = 0; i < 600; i++) { const m = vehicleMeshes[v.id]; if (m && keloCabOf(m)) break; await new Promise(r => setTimeout(r, 100)); }
      for (let k = 0; k < 8; k++) { const sp = boardingSpot(v); if (Math.hypot(state.botPos.x - sp.x, state.botPos.z - sp.z) < 0.8) break; state.targetPos = { ...sp }; await waitForArrival(30000); }
      const BOX = [{ min: [-1.005, 0.54, -0.23], max: [0.045, 0.69, 0.23] }, { min: [-1.445, 0.18, -0.28], max: [0.405, 0.55, 0.28] }];
      const depth = q => { let d = 0, bi = -1; BOX.forEach((b, j) => { let m = Infinity; for (let k = 0; k < 3; k++) { const x = q.getComponent(k); if (x < b.min[k] || x > b.max[k]) { m = 0; break; } m = Math.min(m, x - b.min[k], b.max[k] - x); } if (m > d) { d = m; bi = j; } }); return [d, bi]; };
      const W = o => o.getWorldPosition(new THREE.Vector3());
      const legs = { over: [['thigh', keloLeftLeg, keloLeftKnee], ['shin', keloLeftKnee, keloLeftFoot]], near: [['thigh', keloRightLeg, keloRightKnee], ['shin', keloRightKnee, keloRightFoot]] };
      const fr = []; let on = true, n = 0, tp = 0, wrap = null, lastPh = null, hpPrev = null;
      const fc = ts => { if (!on) return; n++; const dt = tp ? ts - tp : 0; tp = ts;
        const cur = keloClip.cur, ph = cur && cur.A.name === 'drive' ? cur.phase : null;
        const m = vehicleMeshes[v.id], C = m && keloCabOf(m); if (C) wrap = C.wrap;
        if (ph && wrap) { scene.updateMatrixWorld(true);
          const row = { n, ph, dt: Math.round(dt), u: ph === 'in' ? +(C && C.climbU || 0).toFixed(2) : +(keloCab.out && keloCab.out.u || 0).toFixed(2), rid: state.riding ? 1 : 0, kr: [keloGroup.rotation.x, keloGroup.rotation.y, keloGroup.rotation.z].map(x => +x.toFixed(3)), mr: m ? [m.rotation.x, m.rotation.y, m.rotation.z, m.rotation.order].map(x => typeof x === 'number' ? +x.toFixed(3) : x) : null, drift: window.KP ? +(keloGroup.position.distanceTo(window.KP) / 1.6 * 100).toFixed(1) : null, kpc: window.KPC, mvc: typeof keloMotion !== 'undefined' && keloMotion.root && keloMotion.root.corr ? +(keloMotion.root.corr.length() / 1.6 * 100).toFixed(1) : null, rk: +(keloClip.root.k || 0).toFixed(2), hipD: C ? +(keloLeftLeg.getWorldPosition(new THREE.Vector3()).add(keloRightLeg.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5).distanceTo(C.hp.getWorldPosition(new THREE.Vector3())) / 1.6 * 100).toFixed(1) : null, pitch: +(new THREE.Vector3(0, 1, 0).transformDirection(wrap.matrixWorld).angleTo(new THREE.Vector3(0, 1, 0))).toFixed(3) };
          for (const k in legs) { let w = [0, -1, '']; for (const [nm, a, bb] of legs[k]) { const A = W(a), B = W(bb); for (let i = 0; i <= 8; i++) { const [d, bi] = depth(wrap.worldToLocal(A.clone().lerp(B, i / 8)).divideScalar(1.6)); if (d > w[0]) w = [d, bi, nm + i]; } } row[k] = +(w[0] * 100).toFixed(1); row[k + 'At'] = w[2] + (w[1] === 0 ? ':pad' : w[1] === 1 ? ':tunnel' : ''); }
          const hpw = C ? C.hp.getWorldPosition(new THREE.Vector3()) : null; row.seatMove = hpw && hpPrev ? +(hpw.distanceTo(hpPrev) / 1.6 * 100).toFixed(1) : 0; hpPrev = hpw;
          fr.push(row); }
        requestAnimationFrame(fc); };
      requestAnimationFrame(fc);
      const hp = vehicleMeshes[v.id] && keloCabOf(vehicleMeshes[v.id]).A.hpoint.clone().divideScalar(1.6);
      try { await driveVehicle(v, { x: v.x + 20 + run * 3, z: v.z + 4 }, 'probe'); } catch (e) { return { err: 'drive ' + e }; }
      for (let i = 0; i < 100 && keloClip.cur && keloClip.cur.A.name === 'drive'; i++) await new Promise(r => setTimeout(r, 100));
      on = false;
      const top = (ph, k) => fr.filter(f => f.ph === ph && f[k] > 0.3).sort((a, b) => b[k] - a[k]).slice(0, 2).map(f => `${f[k]}@u${f.u} ${f[k + 'At']} p${f.pitch} n${f.n} kr${f.kr} mr${f.mr} hip${f.hipD} drift${f.drift} kpc${f.kpc} corr${f.mvc} rk${f.rk}`).join(' | ');
      const mx = (ph, k) => Math.max(0, ...fr.filter(f => f.ph === ph).map(f => f[k]));
      const offs = fr.filter(f => f.ph === 'loop' && f.hipD >= 2), pick = f => f && JSON.stringify(f);
      const jumps = fr.filter(f => f.ph === 'loop' && f.seatMove > 50);
      return { seatJumps: jumps.length, seatJumpMax: Math.max(0, ...jumps.map(f => f.seatMove)), hipAtJumps: Math.max(0, ...jumps.map(f => f.hipD)), offFirst: pick(offs[0]), offWorst: pick(offs.slice().sort((a, b) => b.hipD - a.hipD)[0]), offLast: pick(offs[offs.length - 1]), offBefore: offs[0] ? pick(fr[fr.indexOf(offs[0]) - 1]) : null, hp: hp && hp.toArray().map(x => +x.toFixed(3)), nIn: fr.filter(f => f.ph === 'in').length, nOut: fr.filter(f => f.ph === 'out').length,
        loopNear: top('loop', 'near'), seated: (() => { const L = fr.filter(f => f.ph === 'loop'), S = L.filter(f => f.hipD < 2); return { n: L.length, off: L.filter(f => f.hipD >= 2).length, hipMax: Math.max(0, ...L.map(f => f.hipD)), legMaxSeated: Math.max(0, ...S.map(f => Math.max(f.near, f.over))), pMax: Math.max(0, ...L.map(f => f.pitch)) }; })(), lastLoop: fr.filter(f => f.ph === 'loop').slice(-1).map(f => f.near + '/' + f.over + ' p' + f.pitch).join(), max: { inOver: mx('in', 'over'), inNear: mx('in', 'near'), outOver: mx('out', 'over'), outNear: mx('out', 'near') },
        outOver: top('out', 'over'), outNear: top('out', 'near'), inOver: top('in', 'over'), inNear: top('in', 'near') };
    }, run);
    console.log('run ' + run + ' ' + JSON.stringify(r));
  }
  console.log('page errors ' + errs.length + (errs.length ? ' ' + errs[0] : ''));
  await b.close(); server.close(); process.exit(0);
});
