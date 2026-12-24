// A heavy machine of floor 2's line put on its skates and off them again by Kelo, live. STAGED: the machine stands between door 4 and the elevator (HVY_DOWN), the kit
// appears at its side (its place and the trip are not written yet); his own choices are switched off.
//   node scripts/live-line-heavy.cjs [picture dir]     env: KEY (reflow, pnp, paste), SITE, SECS
const path = require('path'), fs = require('fs'), R = path.resolve(__dirname, '..'), { chromium } = require('playwright'), { serve } = require(R + '/scripts/perf-lib.cjs');
const out = process.argv[2], key = process.env.KEY || 'reflow', E = process.env;
process.on('unhandledRejection', e => { console.log('FATAL', e.message.slice(0, 600)); process.exit(1); });
(async () => {
  const srv = await serve(path.resolve(E.SITE || R + '/_site')), br = await chromium.launch(), errs = [];
  const p = await (await br.newContext({ viewport: { width: 640, height: 420 } })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/warn|error/.test(m.type()) && !/404|deprecat|GPU|GL /i.test(m.text())) console.log('  [page]', m.text().slice(0, 200)); });
  await p.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const o = pr[m]; pr[m] = function (...a) { if (window.__draw) return o.apply(this, a); }; } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; runAutonomousLifeTick = () => false; runFamiliarRoutineTick = () => false; noticeNewPlaces = async () => false; return typeof wsGroup !== 'undefined' && wsGroup && keloGroup && typeof hvySide === 'function' && keloIsFree(); }, null, { timeout: 240000 });
  await p.evaluate(key => {
    const S = WORKSHOP_SITE; state.botPos = { x: S.x + 2.6, z: S.z - 3.4 }; state.isPracticing = true;
    const st = window.__h = { step: 'start', hand: 0, at: '', top: {}, done: null }; let g0 = 0, t0 = performance.now();
    keloEveryFrame(() => { const t = performance.now(), dt = Math.min(0.1, (t - t0) / 1000); t0 = t; const fn = keloReach.fn, w = fn && keloIK ? Math.min(keloIK.reachWL, keloIK.reachWR) : 0; if (!(w > 0.98)) { g0 = 0; return; } g0 += dt; if (g0 < 0.4) return;
      const T = fn(); if (!T) return; const L = T.isVector3 ? T : T.l, Q = T.isVector3 ? T : T.r, a = new THREE.Vector3(), d = Math.max(...[[keloLeftHand, L], [keloRightHand, Q]].map(([h, v]) => h.getWorldPosition(a).distanceTo(v) / 1.6 - (T.isVector3 ? 0.056 : 0)));
      st.top[st.step] = Math.max(st.top[st.step] || 0, +d.toFixed(3)); if (d > st.hand) { st.hand = d; st.at = st.step; } });
    (async () => {
      await wshGlb('machine-mover').promise;
      st.done = await goIntoWorkshop({ title: 'Skates', stops: [{ floor: 1, stand: null, act: async ctx => {
        const rig = window.__rig = hvyRig(key, { ...HVY_DOWN }, { l: 'feet', r: 'feet' });
        for (const [s, into] of [['l', true], ['r', true], ['r', false], ['l', false]]) { st.step = s + (into ? ' in' : ' out'); await hvySide(ctx, rig, s, into); }
        return true; } }] });
      st.step = 'end';
    })().catch(e => { st.step = 'end'; st.done = 'ERR ' + e.message; });
  }, key);
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < +(E.SECS || 150) * 1000) {
    const s = await p.evaluate(() => ({ step: __h.step, jack: window.__rig && __rig.jackAt, toe: window.__rig && __rig.toe }));
    if (out && s.step !== 'start' && s.step !== 'end') { fs.mkdirSync(out, { recursive: true });
      const u = await p.evaluate(() => { const c = new THREE.PerspectiveCamera(50, 640 / 420, 0.05, 400), k = keloGroup.position, m = __rig.machine.getWorldPosition(new THREE.Vector3()), l = new THREE.HemisphereLight(0xffffff, 0x999999, 1.2);
        c.position.set(m.x - 4.6, k.y + 2.5, m.z + 4.2); c.lookAt((k.x + m.x) / 2, k.y + 0.6, (k.z + m.z) / 2 + 0.4); c.updateMatrixWorld(); scene.add(l); window.__draw = true; try { renderer.render(scene, c); return renderer.domElement.toDataURL('image/jpeg', 0.8); } finally { window.__draw = false; scene.remove(l); } });
      fs.writeFileSync(path.join(out, `${String(n++).padStart(3, '0')}-${s.step.replace(' ', '-')}-${s.jack || 'x'}.jpg`), Buffer.from(u.split(',')[1], 'base64')); }
    if (s.step === 'end') break; await p.waitForTimeout(1500);
  }
  console.log(key, ((Date.now() - t0) / 1000).toFixed(0) + ' s', await p.evaluate(() => JSON.stringify(__h)), 'page errors', errs.length, errs.slice(0, 3)); await br.close(); srv.close(); process.exit(0);
})();
