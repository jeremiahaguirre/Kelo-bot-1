// Measures how far Kelo-1 is inside the seat of everything he drives (BUG-91): vertical rays over the seat, the length
// each limb and the seat's cushion share. Pictures with SHOTS=1.
//   ROOT=<_site> OUT=<dir> [ADULT=1] [ONLY="Forklift,..."] node .claude/handoffs/fix-driving-next-seats.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.ROOT || '_site'), OUT = process.env.OUT || '/tmp/seats'; fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const NAMES = (process.env.ONLY || 'Forklift,Pickup Truck,Dump Truck,Combine Harvester,Grain Truck,Four-Wheel-Drive Articulated Tractor,Row-Crop Tractor,Excavator,Crawler bulldozer,Motor grader,Concrete mixer truck,Asphalt paver,Single-Drum Soil Compactor,Tandem Vibratory Roller,Low-loader truck,Helicopter,Snowmobile,Home-built ultralight airplane,A small rowboat,Bicycle').split(',');
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${srv.address().port}/?keloadult=${process.env.ADULT ? 1 : 0}`, { waitUntil: 'load' }); await p.waitForTimeout(12000);
  await p.evaluate(() => {
    decideNextAction = async () => {}; isBrainPaused = true; scheduleReturnHome = () => {};
    window.__render = renderer.render.bind(renderer); renderer.render = s => { scene.updateMatrixWorld(); };
    window.__seatScan = m => {
      m.updateMatrixWorld(true); keloGroup.updateMatrixWorld(true);
      const seats = [], tyres = []; m.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const n = [].concat(o.material)[0].name || ''; if (/^(seat|seat_cloth|saddle|thwart)$/.test(n) || /seat|thwart|saddle/.test(o.name)) seats.push(o); });
      if (!seats.length) return { err: 'no seat mesh' };
      const parts = new Map([[keloLeftKnee, 'shin'], [keloRightKnee, 'shin'], [keloLeftLeg, 'thigh'], [keloRightLeg, 'thigh'], [keloLeftArm, 'arm'], [keloRightArm, 'arm'], [keloHead, 'head']]);
      const body = []; keloGroup.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let part = null; for (let q = o; q; q = q.parent) { if (!q.visible) return; if (!part && parts.has(q)) part = parts.get(q); } const mt = [].concat(o.material)[0]; if (mt.transparent || mt.visible === false) return; body.push({ o, part: part || 'body' }); });
      const inv = m.matrixWorld.clone().invert(), c = 0.04, v = new THREE.Vector3();
      const tris = o => { const g = o.geometry, P = g.attributes.position, I = g.index, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), A = []; for (let i = 0; i < P.count; i++) { if (o.isSkinnedMesh) { o.getVertexPosition(i, v); } else v.fromBufferAttribute(P, i); v.applyMatrix4(M); A.push(v.x, v.y, v.z); } return { A, I: I ? I.array : null, n: I ? I.count : P.count, flip: M.determinant() < 0 }; };
      const cells = (list, box) => { const G = new Map(); for (const { A, I, n, flip } of list) for (let t = 0; t < n; t += 3) { const [a, b, d] = [0, 1, 2].map(k => (I ? I[t + k] : t + k) * 3);
        const x0 = A[a], z0 = A[a + 2], x1 = A[b], z1 = A[b + 2], x2 = A[d], z2 = A[d + 2], D = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0); if (Math.abs(D) < 1e-10) continue;
        const lox = Math.max(Math.min(x0, x1, x2), box.min.x), hix = Math.min(Math.max(x0, x1, x2), box.max.x), loz = Math.max(Math.min(z0, z1, z2), box.min.z), hiz = Math.min(Math.max(z0, z1, z2), box.max.z);
        for (let i = Math.ceil(lox / c - 0.37); (i + 0.37) * c <= hix; i++) for (let j = Math.ceil(loz / c - 0.41); (j + 0.41) * c <= hiz; j++) { const x = (i + 0.37) * c, z = (j + 0.41) * c, u = ((x - x0) * (z2 - z0) - (x2 - x0) * (z - z0)) / D, w = ((x1 - x0) * (z - z0) - (x - x0) * (z1 - z0)) / D; if (u < 0 || w < 0 || u + w > 1) continue;
          const y = A[a + 1] + u * (A[b + 1] - A[a + 1]) + w * (A[d + 1] - A[a + 1]), k = i + ',' + j; if (!G.has(k)) G.set(k, []); G.get(k).push([y, (D < 0) !== flip ? -1 : 1]); } } // D<0 faces up
        const R = new Map(); for (const [k, h] of G) { h.sort((p, q) => p[0] - q[0]); const iv = []; let w = 0, from = 0; for (const [y, s] of h) { if (w === 0) from = y; w += s; if (w === 0 && y - from > 1e-4) iv.push([from, y]); } R.set(k, iv); } return R; };
      const st = seats.map(tris), box = new THREE.Box3(); st.forEach(s => { for (let i = 0; i < s.A.length; i += 3) box.expandByPoint(v.set(s.A[i], s.A[i + 1], s.A[i + 2])); });
      const S = cells(st, box), out = { seat: seats.map(o => o.name + ':' + [].concat(o.material)[0].name).join(' '), parts: {} }, hip = m.worldToLocal(keloLeftLeg.getWorldPosition(new THREE.Vector3()).add(keloRightLeg.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5));
      let cush = -1e9; for (const [k, iv] of S) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i * c - hip.x - 0.1, j * c - hip.z) < 0.15) for (const q of iv) if (q[1] < hip.y + 0.05) cush = Math.max(cush, q[1]); }
      out.hipOverCushionCm = +((hip.y - cush) / 1.6 * 100).toFixed(1);
      for (const part of ['body', 'thigh', 'shin', 'arm', 'head']) { const B = cells(body.filter(q => q.part === part).map(q => tris(q.o)), box); let max = 0, n = 0, thru = 0, at = null, low = 1e9;
        for (const [k, iv] of B) for (const s of S.get(k) || []) for (const q of iv) { const d = Math.min(s[1], q[1]) - Math.max(s[0], q[0]); if (d <= 0.004) continue; n++; if (q[0] < s[0] && q[1] > s[1]) thru++; if (d > max) { max = d; const [i, j] = k.split(',').map(Number); at = [i * c - hip.x, Math.max(s[0], q[0]) - cush, j * c - hip.z].map(x => +(x / 1.6 * 100).toFixed(0)); } }
        if (n) out.parts[part] = { maxCm: +(max / 1.6 * 100).toFixed(1), cm2: Math.round(n * (c / 1.6 * 100) ** 2), throughCells: thru, atCm: at }; }
      // (his legs in the rest of the cab: the console, the dash, the wheel; compare with another build)
      const rest = []; m.traverse(o => { if (!o.isMesh || !o.visible || seats.includes(o) || !o.geometry.attributes.position || /pedal/.test(o.name)) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const mt = [].concat(o.material)[0]; if (mt.transparent || mt.visible === false) return; rest.push(o); });
      const bb = new THREE.Box3(); body.filter(q => /thigh|shin|body/.test(q.part)).forEach(q => { const t = tris(q.o).A; for (let i = 0; i < t.length; i += 3) bb.expandByPoint(v.set(t[i], t[i + 1], t[i + 2])); }); out.cab = {};
      const legs = {}; for (const part of ['thigh', 'shin', 'body']) legs[part] = cells(body.filter(q => q.part === part).map(q => tris(q.o)), bb);
      for (const o of rest) { const R = cells([tris(o)], bb); if (!R.size) continue; for (const part in legs) { let max = 0, n = 0; for (const [k, iv] of legs[part]) for (const s of R.get(k) || []) for (const q of iv) { const d = Math.min(s[1], q[1]) - Math.max(s[0], q[0]); if (d > 0.01) { n++; max = Math.max(max, d); } } if (n > 3) out.cab[part + ' in ' + o.name] = [+(max / 1.6 * 100).toFixed(1), Math.round(n * (c / 1.6 * 100) ** 2)]; } }
      return out; };
  });
  for (const name of NAMES) {
    const r = await p.evaluate(async ([name, shots]) => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      state.riding = null; state.ridingMode = null; await wait(600); for (let i = 0; i < 80 && keloClip.cur && keloClip.cur.A.name === 'drive'; i++) await wait(100);
      const v = registerVehicle(name); if (!v) return { err: 'no vehicle' }; v.fuel = 100;
      let m; for (let i = 0; i < 300; i++) { m = vehicleMeshes[v.id]; if (m && (keloCabOf(m) || (i > 60 && !/glb/.test(m.userData.glbModel || '')))) break; await wait(100); }
      if (!m) return { err: 'no mesh' };
      state.botPos = { x: v.x, z: v.z }; state.targetPos = { x: v.x, z: v.z }; state.riding = v.id; state.ridingSpeed = 0; state.ridingMode = vehicleTypeFor(v.name).mode; state.speechBubble = ''; state.isWalking = false;
      for (let i = 0; i < 120; i++) { await wait(100); state.targetPos = { ...state.botPos }; if (keloClip.cur && keloClip.cur.A.name === 'drive' && keloClip.cur.phase === 'loop') break; } await wait(2500);
      const C = keloCabOf(m), out = { glb: m.userData.glbModel, clip: keloClip.cur ? keloClip.cur.A.name + ':' + keloClip.cur.phase : 'none', riding: state.riding === v.id, slide: C ? +(C.slide / 1.6 * 100).toFixed(1) : null, seatBy: C && Number.isFinite(C.seatBy) ? +(C.seatBy / 1.6 * 100).toFixed(1) : null, ...__seatScan(m) };
      if (C && typeof keloCabAnkleTargets === 'function' && !C.stand) { const T = keloCabAnkleTargets(C, {}), cm = x => +(x / 1.6 * 100).toFixed(1), leg = (h, k, f, t) => { const L = o => C.wrap.worldToLocal(o.getWorldPosition(new THREE.Vector3())), q = L(h), rel = p => [cm(p.clone().sub(q).dot(C.fwd)), cm(p.y - q.y)]; return { knee: rel(L(k)), ankle: rel(L(f)), want: t ? rel(t) : null }; }; out.legs = [leg(keloLeftLeg, keloLeftKnee, keloLeftFoot, T.l), leg(keloRightLeg, keloRightKnee, keloRightFoot, T.r)]; }
      if (shots) { const cam = new THREE.PerspectiveCamera(32, 1.5, 0.05, 500), h = keloLeftLeg.getWorldPosition(new THREE.Vector3()), a = m.rotation.y; out.shots = [];
        for (const [f, s, u] of [[1.2, 2.6, 0.5], [-0.2, 2.8, 0.1], [1.2, -2.6, 0.5]]) { cam.position.set(h.x + Math.cos(a) * f + Math.sin(a) * s, h.y + u, h.z - Math.sin(a) * f + Math.cos(a) * s); cam.lookAt(h.x + Math.cos(a) * 0.25, h.y - 0.1, h.z - Math.sin(a) * 0.25); cam.updateMatrixWorld();
          const L = scene.getObjectByName('__fill') || (() => { const l = new THREE.PointLight(0xffffff, 30); l.name = '__fill'; scene.add(l); return l; })(); L.position.copy(cam.position); renderer.setPixelRatio(1); renderer.setSize(750, 500, false); renderer.setRenderTarget(null); __render(scene, cam);
          const q = document.createElement('canvas'); q.width = 750; q.height = 500; q.getContext('2d').drawImage(renderer.domElement, 0, 0); out.shots.push(q.toDataURL('image/png')); } }
      return out;
    }, [name, Boolean(process.env.SHOTS)]).catch(e => ({ err: String(e).slice(0, 300) }));
    (r.shots || []).forEach((s, i) => fs.writeFileSync(path.join(OUT, name.replace(/\W+/g, '-') + '-' + i + '.png'), Buffer.from(s.split(',')[1], 'base64'))); delete r.shots;
    console.log(name + ': ' + JSON.stringify(r));
  }
  console.log('page errors ' + errs.length + ' ' + errs.slice(0, 3).join(' | ')); await b.close(); srv.close(); process.exit(0);
});
