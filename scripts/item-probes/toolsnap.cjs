// Every long tool from work to walk and back at ever other moments of the stroke, at real speed: how far its two ends move from one frame to the next, against his palms.
// NODE_PATH=$(npm root -g) node scripts/item-probes/toolsnap.cjs _site 8990 "A sturdy shovel|A landscape rake"
const { boot } = require('./boot.cjs');
const [, , ROOT, PORT, NAMES] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 160, h: 100 });
  const r = await g.page.evaluate(async NAMES => {
    window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
    const next = () => new Promise(r => requestAnimationFrame(r)), t0 = performance.now(); __warp(14);
    while ((!keloIsFree() || state.isBrowsing) && performance.now() - t0 < 900000) await sleep(200);
    window.doWhenFree = () => true; state.isPracticing = true; state.currentLocKey = 'custom';
    for (let i = 0; i < 40 && (indoorTrip.active || i < 3); i++) { state.botPos = { x: 30, z: -34 }; state.targetPos = { ...state.botPos }; await sleep(2500); }
    __warp(1); const out = [];
    for (const name of NAMES.split('|')) {
      await preloadRealModel(name); const o = buildItemModel3D(name, { label: false }); setCarriedObject(o); await keloHandoffSettled(); await sleep(900);
      if (!keloLongKind(o)) { out.push(name + ': not a long tool'); setCarriedObject(null, 0, { stow: true }); continue; }
      let done = false; (async () => { for (let k = 0; k < 9; k++) { state.microPose = 'digging'; await sleep(700 + (k * 370) % 1300); if (k % 3 === 2) { state.microPose = 'normal'; await sleep(300); } state.targetPos = { x: 30 + (k % 2 ? 0 : 1.8), z: -34 }; await sleep(1200); } done = true; })();
      const pts = [0, 1, 2, 3].map(() => new THREE.Vector3()); let was = null, n = 0, top = { m: 0 }, extra = 0, over = 0, last = performance.now(), dtWas = 0, off = 0;
      while (!done) {
        await next(); n++; const t = performance.now(), dt = t - last; last = t; if (o.parent !== keloGroup) { was = null; continue; }
        const S = keloLongShape(o); keloGroup.updateMatrixWorld(true);
        const now = [o.localToWorld(S.pt(0)), o.localToWorld(S.pt(S.len)), keloGroup.localToWorld(keloPalmLocal(keloLeftHand, new THREE.Vector3())), keloGroup.localToWorld(keloPalmLocal(keloRightHand, new THREE.Vector3()))].map(p => keloGroup.worldToLocal(p));
        const L = new THREE.Line3(now[0], now[1]); for (const h of [now[2], now[3]]) off = Math.max(off, L.closestPointToPoint(h, true, pts[0]).distanceTo(h) / 1.6 * 100);
        if (was) { const d = now.map((p, i) => p.distanceTo(was[i]) / 1.6 * 100), m = Math.max(d[0], d[1]), h = Math.max(d[2], d[3]), slow = Math.max(1, Math.max(dt, dtWas) / 16.7);
          if (m / slow > top.m) top = { m: m / slow, raw: m, h, dt, st: keloLong.state + ' fade ' + keloLong.fade.toFixed(2) + (state.isWalking ? ' walking' : '') };
          if (m / slow > 25) over++; }
        was = now; dtWas = dt;
      }
      out.push(`${name} (${keloLongKind(o)}): ${n} frames, end moves at most ${top.m.toFixed(0)} cm a 60th s (${top.raw.toFixed(0)} cm in ${top.dt.toFixed(0)} ms, palms ${top.h.toFixed(0)} cm, ${top.st}); over 25: ${over}; palms off its middle line at most ${off.toFixed(0)} cm`);
      state.microPose = 'normal'; state.targetPos = { ...state.botPos }; await sleep(400); setCarriedObject(null, 0, { stow: true }); await sleep(700);
    }
    return out.join('\n');
  }, NAMES);
  console.log(r + '\nerrors', g.errors.length); await g.close();
})().catch(e => { console.log(e.message); process.exit(1); });
