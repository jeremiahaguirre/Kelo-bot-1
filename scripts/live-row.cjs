// Live: rowing hands per frame: which oar grip each hand holds, crossed arms, palm-to-grip gap, his facing in the boat. node scripts/live-row.cjs _site [runs]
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
      let v = state.vehicles.find(x => /rowboat/i.test(x.name)); if (!v) v = registerVehicle('Rowboat'); if (!v) return { err: 'no type' };
      for (let i = 0; i < 600; i++) { const m = vehicleMeshes[v.id]; if (m && keloCabOf(m)) break; await new Promise(r => setTimeout(r, 100)); }
      if (!keloCabOf(vehicleMeshes[v.id])) return { err: 'no cab' };
      const W = o => o.getWorldPosition(new THREE.Vector3());
      const palm = (h, e) => { const w = W(h), el = W(e); return w.clone().add(w.clone().sub(el).normalize().multiplyScalar(KELO_PALM)); };
      const fr = []; let on = true, tp = 0;
      const fc = ts => { if (!on) return; const dt = tp ? ts - tp : 0; tp = ts;
        const cur = keloClip.cur, m = vehicleMeshes[v.id], C = m && keloCabOf(m);
        if (cur && cur.phase === 'loop' && state.riding === v.id && C) { scene.updateMatrixWorld(true);
          const pl = palm(keloLeftHand, keloLeftElbow), pr = palm(keloRightHand, keloRightElbow);
          const lx = o => +keloGroup.worldToLocal(o.clone()).x.toFixed(3);
          const fwd = new THREE.Vector3(0, 0, 1).transformDirection(keloGroup.matrixWorld), bx = new THREE.Vector3(1, 0, 0).transformDirection(C.wrap.matrixWorld);
          const gL = C.hand.l && W(C.hand.l), gR = C.hand.r && W(C.hand.r);
          fr.push({ dt: Math.round(dt), clip: cur.A.name, faceDotBoatX: +fwd.dot(bx).toFixed(2),
            lArm: [lx(W(keloLeftArm)), lx(pl)], rArm: [lx(W(keloRightArm)), lx(pr)],
            lz: +C.wrap.worldToLocal(pl.clone()).z.toFixed(2), rz: +C.wrap.worldToLocal(pr.clone()).z.toFixed(2),
            lGap: gL ? +(pl.distanceTo(gL) / 1.6 * 100).toFixed(1) : null, rGap: gR ? +(pr.distanceTo(gR) / 1.6 * 100).toFixed(1) : null,
            hl: C.hand.l && C.hand.l.name, hr: C.hand.r && C.hand.r.name, moving: Math.abs(state.vehicleSpeed || 0) > 0.05 });
        }
        requestAnimationFrame(fc); };
      requestAnimationFrame(fc);
      try { await Promise.race([goBoating('probe'), new Promise(r => setTimeout(r, 90000))]); } catch (e) { return { err: 'boat ' + e }; }
      on = false;
      const S = fr.filter(f => f.lGap !== null);
      const crossed = S.filter(f => Math.sign(f.lArm[0]) !== Math.sign(f.lArm[1]) || Math.sign(f.rArm[0]) !== Math.sign(f.rArm[1])).length;
      const q = (k) => { const a = S.map(f => f[k]).sort((x, y) => x - y); return a.length ? [a[Math.floor(a.length / 2)], a[a.length - 1]] : null; };
      return { n: fr.length, nGrip: S.length, crossed, dtMed: q('dt'), lGap: q('lGap'), rGap: q('rGap'), sample: JSON.stringify(S[Math.floor(S.length / 2)] || fr[0] || null) };
    }, run);
    console.log('run ' + run + ' ' + JSON.stringify(r));
  }
  console.log('page errors ' + errs.length + (errs.length ? ' ' + errs[0] : ''));
  await b.close(); server.close(); process.exit(0);
});
