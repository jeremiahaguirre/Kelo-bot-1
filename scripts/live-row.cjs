// Live: rowing hands per frame: which oar grip each hand holds, crossed arms, palm-to-grip gap, his facing in the boat,
// which way the boat goes (along its bow), which way the handles go on the drive (blades in), and with EYES=1 where the
// Eyes view looks. node scripts/live-row.cjs _site [runs]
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
    const r = await p.evaluate(async ([run, SWAP, EYES, VEH]) => {
      for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
      // (VEH=Canoe or VEH=Kayak: the same checks on that boat; it is paddled facing the bow)
      let v = state.vehicles.find(x => new RegExp(VEH, 'i').test(x.name)); if (!v) v = registerVehicle(VEH); if (!v) return { err: 'no type' };
      for (let i = 0; i < 600; i++) { const m = vehicleMeshes[v.id]; if (m && keloCabOf(m)) break; await new Promise(r => setTimeout(r, 100)); }
      if (!keloCabOf(vehicleMeshes[v.id])) return { err: 'no cab' };
      // SWAP=1: try the grip and foot marks named the other way round (as if mark_grip_L were in oarR, foot_L at -z)
      const swap = C => { if (!SWAP || !C || C._sw) return; C._sw = true; [C.hand.l, C.hand.r] = [C.hand.r, C.hand.l]; C.grip = { L: C.hand.r, R: C.hand.l }; [C.pad.left, C.pad.right] = [C.pad.right, C.pad.left]; }; swap(keloCabOf(vehicleMeshes[v.id])); let nC = 0, lastC = null;
      const W = o => o.getWorldPosition(new THREE.Vector3());
      const palm = (h, e) => { const w = W(h), el = W(e); return w.clone().add(w.clone().sub(el).normalize().multiplyScalar(KELO_PALM)); };
      const fr = []; let on = true, tp = 0;
      const fc = ts => { if (!on) return; const dt = tp ? ts - tp : 0; tp = ts;
        const cur = keloClip.cur, m = vehicleMeshes[v.id], C = m && keloCabOf(m); swap(C); if (C && C !== lastC) { nC++; lastC = C; }
        if (cur && cur.phase === 'loop' && state.riding === v.id && C) { scene.updateMatrixWorld(true);
          const pl = palm(keloLeftHand, keloLeftElbow), pr = palm(keloRightHand, keloRightElbow);
          const lx = o => +keloGroup.worldToLocal(o.clone()).x.toFixed(3);
          const fwd = new THREE.Vector3(0, 0, 1).transformDirection(keloGroup.matrixWorld), bx = new THREE.Vector3(1, 0, 0).transformDirection(C.wrap.matrixWorld);
          const gL = C.hand.l && W(C.hand.l), gR = C.hand.r && W(C.hand.r);
          fr.push({ dt: Math.round(dt), clip: cur.A.name, faceDotBoatX: +fwd.dot(bx).toFixed(2),
            lArm: [lx(W(keloLeftArm)), lx(pl)], rArm: [lx(W(keloRightArm)), lx(pr)],
            lz: +C.wrap.worldToLocal(pl.clone()).z.toFixed(2), rz: +C.wrap.worldToLocal(pr.clone()).z.toFixed(2),
            lGap: gL ? +(pl.distanceTo(gL) / 1.6 * 100).toFixed(1) : null, rGap: gR ? +(pr.distanceTo(gR) / 1.6 * 100).toFixed(1) : null,
            hl: C.hand.l && C.hand.l.name, hr: C.hand.r && C.hand.r.name, moving: !!(m.userData.pp && m.position.distanceTo(m.userData.pp) > 0.002),
            // the boat's move this frame along its bow (+: bow first); the left oar's dip (+: blade in the water, the drive)
            // and its grip's move along the boat (+: toward the bow, his chest when he faces the stern)
            bow: m.userData.pp ? +m.position.clone().sub(m.userData.pp).dot(bx).toFixed(4) : 0, dip: m.userData.oarL ? +m.userData.oarL.rotation.x.toFixed(3) : 0,
            gx: gL ? +C.wrap.worldToLocal(gL.clone()).x.toFixed(4) : null,
            eye: state.cameraMode === 'eyes' ? +camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize().dot(bx).toFixed(2) : null }); m.userData.pp = m.position.clone();
        }
        requestAnimationFrame(fc); };
      requestAnimationFrame(fc);
      if (EYES) { if (typeof exploreSetMode === 'function') exploreSetMode('eyes'); else state.cameraMode = 'eyes'; }
      const frozen = typeof lakeFrozen === 'function' && lakeFrozen();
      // (winter: the lake is frozen and he will not row; for this measurement only, the ice check is switched off)
      if (frozen) lakeFrozen = () => false;
      // (driven straight out onto the lake, as scripts/live-sled.cjs does: goBoating first asks that he knows how to row)
      let res; try { res = await Promise.race([driveVehicle(v, { x: -6 + run * 4, z: 24 }, 'probe'), new Promise(r => setTimeout(() => r('timeout'), 120000))]); } catch (e) { return { err: 'boat ' + e }; }
      for (let i = 0; i < 100 && keloClip.cur && keloClip.cur.A.name === 'drive'; i++) await new Promise(r => setTimeout(r, 100));
      on = false;
      const S = fr.filter(f => f.lGap !== null);
      const crossed = S.filter(f => Math.sign(f.lArm[0]) !== Math.sign(f.lArm[1]) || Math.sign(f.rArm[0]) !== Math.sign(f.rArm[1])).length;
      const M = S.filter(f => f.moving), q = (k, A = S) => { const a = A.map(f => f[k]).sort((x, y) => x - y); return a.length ? [a[Math.floor(a.length / 2)], a[a.length - 1]] : null; };
      // facing (his forward along the bow: -1 is the stern), the boat's way (frames it went bow first / stern first),
      // the drive (frames with the blade in the water: the grip toward the bow / toward the stern), the Eyes view
      const face = q('faceDotBoatX'), bowFirst = M.filter(f => f.bow > 0).length, sternFirst = M.filter(f => f.bow < 0).length;
      let drTo = 0, drAway = 0; for (let i = 1; i < S.length; i++) if (S[i].dip > 0.05 && S[i - 1].gx !== null) { const d = S[i].gx - S[i - 1].gx; if (d > 1e-4) drTo++; else if (d < -1e-4) drAway++; }
      const eyes = S.filter(f => f.eye !== null).map(f => f.eye).sort((a, b) => a - b);
      return { face, bowFirst, sternFirst, driveGripToBow: drTo, driveGripToStern: drAway, eyeDotBow: eyes.length ? [eyes[0], eyes[Math.floor(eyes.length / 2)], eyes[eyes.length - 1]] : null, cabs: nC, frozen, res, why: state.speechBubble && state.speechBubble.slice(0, 80), n: fr.length, nGrip: S.length, crossed, dtMed: q('dt'), lGap: q('lGap'), rGap: q('rGap'), nMoving: M.length, lGapRow: q('lGap', M), rGapRow: q('rGap', M), sample: JSON.stringify(S[Math.floor(S.length / 2)] || fr[0] || null) };
    }, [run, !!process.env.SWAP, !!process.env.EYES, process.env.VEH || 'Rowboat']);
    console.log('run ' + run + ' ' + JSON.stringify(r));
  }
  console.log('page errors ' + errs.length + (errs.length ? ' ' + errs[0] : ''));
  await b.close(); server.close(); process.exit(0);
});
