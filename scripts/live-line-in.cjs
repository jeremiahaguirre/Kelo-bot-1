// A machine of floor 2's line brought in by Kelo himself, live, from the order to its place; pictures at each step. Nothing is staged but the start:
// a game with the forklift and the machines before it in their places, his own choices switched off, waits for the post cut short.
//   node scripts/live-line-in.cjs [picture dir]     env: KEY (pcbmill, aoi, laser), SITE, FROM (a save to go on from), SAVES (dir: the save at every step), UNTIL (a step to stop at), SECS,
//          START=lift, up or home (staged, as after a reload there: both on the elevator, both half way on floor 2, the truck half way home)
const path = require('path'), fs = require('fs'), R = path.resolve(__dirname, '..'), { chromium } = require('playwright'), { serve } = require(R + '/scripts/perf-lib.cjs');
const out = process.argv[2], key = process.env.KEY || 'pcbmill', E = process.env;
process.on('unhandledRejection', e => { console.log('FATAL', e.message.slice(0, 600)); process.exit(1); });
(async () => {
  const srv = await serve(path.resolve(E.SITE || R + '/_site')), br = await chromium.launch(), errs = [], url = `http://127.0.0.1:${srv.address().port}/`;
  const ctx = await br.newContext({ viewport: { width: 640, height: 420 } }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/line|workshop|forklift|no clear/i.test(m.text()) && m.type() !== 'log' && !/404|deprecat/i.test(m.text())) console.log('  [page]', m.text().slice(0, 220)); });
  await p.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const o = pr[m]; pr[m] = function (...a) { if (window.__draw) return o.apply(this, a); }; } });
  if (E.FROM) { const save = JSON.parse(fs.readFileSync(E.FROM, 'utf8')); await p.addInitScript(s => { if (sessionStorage.__in) return; sessionStorage.__in = 1; for (const k in s) localStorage.setItem(k, s[k]); }, save); }
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; runAutonomousLifeTick = () => false; runFamiliarRoutineTick = () => false; noticeNewPlaces = async () => false; return typeof keloGroup !== 'undefined' && keloGroup && typeof wsGroup !== 'undefined' && wsGroup && typeof poCratePadGroup !== 'undefined' && poCratePadGroup; }, null, { timeout: 60000, polling: 200 });
  await p.evaluate(({ key, from, start }) => {
    // (only his work on this)
    const dwf = doWhenFree; doWhenFree = (fn, o = {}) => /^(line|po-crate)/.test(o.key || '') ? dwf(fn, o) : false;
    (state.knowHow = state.knowHow || {})[knowHowRule('an electric forklift').key] = true;
    if (from) return;
    if (!theForklift()) { const C = FORKLIFT_CHARGER.park; state.vehicles.push({ id: 'fl-live', name: 'an electric forklift', type: 'forklift', kind: 'forklift', x: C.x, z: C.z, rotY: C.rotY, charge: 100, plugged: true }); }
    const v = theForklift(); v.charge = 100;
    renderVehicles3D();
    lineNewGame(); LINE_ORDER.forEach(k => { if (k !== key) lineRecord()[k] = { at: 'placed' }; }); wsDropModel(key);
    if (start) { lineRecord()[key] = { at: start === 'home' ? 'placed' : start }; lineRecord().truck = { at: start, key, leg: start === 'lift' ? 0 : 2 }; const o = workshopSite().outside, S = WORKSHOP_SITE; state.botPos = { x: S.x + o.x, z: S.z + o.z }; state.targetPos = { ...state.botPos }; }
    lineShow();
  }, { key, from: Boolean(E.FROM), start: E.START });
  await p.evaluate(key => {
    window.__m = { hand: 0, at: '', kelo: 0, keloAt: '', load: 0, loadAt: '' }; const A = new THREE.Vector3(), Q = new THREE.Vector3(); let kl = null, ll = null, t0 = performance.now(), g0 = 0;
    keloEveryFrame(() => {
      const t = performance.now(), dt = Math.min(0.1, (t - t0) / 1000) + 1e-3; t0 = t; if (!lineBusy) { kl = ll = null; return; }
      const say = state.moodTitle;
      A.copy(keloGroup.position); if (kl) { const s = A.distanceTo(kl) / 1.6; if (s > 0.25 && s / dt > __m.kelo) { __m.kelo = s / dt; __m.keloAt = say + ' ' + s.toFixed(2) + ' m'; } } kl = A.clone();
      const o = lineOnForksObj || lineStandObj || (window.lineRt && lineRt.load); if (o && o.parent) { o.getWorldPosition(A); if (ll && ll.o === o) { const s = A.distanceTo(ll.p) / 1.6; if (s > 0.15 && s / dt > __m.load) { __m.load = s / dt; __m.loadAt = say + ' ' + s.toFixed(2) + ' m'; } } ll = { o, p: A.clone() }; }
      // hands: what they are given to hold, and how far off they are once there
      const fn = keloReach.fn, w = fn && keloIK && Math.min(keloIK.reachWL, keloIK.reachWR); if (fn && w > 0.98 && !state.riding) { g0 += dt; if (g0 > 0.4) { const T = fn(); if (T && T.l && T.r) { const hs = [keloLeftHand, keloRightHand], d = (h, q) => { h.updateWorldMatrix(true, false); return h.localToWorld(Q.set(0, -0.1, 0)).distanceTo(q) / 1.6; }; const g = Math.min(Math.max(d(hs[0], T.l), d(hs[1], T.r)), Math.max(d(hs[0], T.r), d(hs[1], T.l))); if (g > __m.hand) { __m.hand = g; __m.at = say; } const k = say.slice(0, 40); (__m.by = __m.by || {})[k] = Math.max(__m.by[k] || 0, +g.toFixed(2)); } } } else g0 = 0;
    });
    // the waits cut short: the post, the way to the box
    setInterval(() => { const l = lineRecord(), q0 = l && lineRequest(key); if (q0) postMail({ kind: 'request', from: '', name: q0.requestedGear }); const r = l && l[key]; if (r && r.at === 'asked') { r.due = 0; const q = state.mailbox.find(m => m.id === r.mail); if (q && lineFree()) openParcel(q); } }, 1500);
    lineTick();
  }, key);
  let n = 0, prev = '', last = ''; const t0 = Date.now(), secs = +(E.SECS || 540), dir = E.SAVES;
  if (dir) fs.mkdirSync(dir, { recursive: true });
  const shot = async tag => { if (!out) return; fs.mkdirSync(out, { recursive: true });
    const u = await p.evaluate(() => { const c = new THREE.PerspectiveCamera(50, 640 / 420, 0.05, 400), k = keloGroup.position, up = indoorTrip.active, out = !up, a = window.__cam || (up ? { x: -2.6, y: 2.6, z: 3.2 } : { x: 5, y: 3.4, z: 5 }); c.position.set(k.x + a.x, k.y + a.y, k.z + a.z); c.lookAt(k.x + (a.lx || 0), k.y + 1, k.z + (a.lz || 0)); c.updateMatrixWorld(true); const sun = new THREE.HemisphereLight(0xffffff, 0x999999, 1.6); scene.add(sun); window.__draw = true; try { renderer.render(scene, c); return renderer.domElement.toDataURL('image/jpeg', 0.8); } finally { window.__draw = false; scene.remove(sun); } });
    fs.writeFileSync(path.join(out, String(n++).padStart(2, '0') + '-' + tag.replace(/[^a-z0-9]+/gi, '-').slice(0, 44) + '.jpg'), Buffer.from(u.split(',')[1], 'base64')); };
  while (Date.now() - t0 < secs * 1000) {
    const s = await p.evaluate(key => ({ say: state.moodTitle, step: lineStep(key), truck: JSON.stringify(lineRecord().truck || 0), busy: lineBusy, open: state.poCrate && state.poCrate.open, bot: [state.botPos.x.toFixed(1), state.botPos.z.toFixed(1)].join(',') }), key);
    const now = `${s.step} ${s.truck} ${s.open ?? ''}`;
    if (now !== last && dir) { const d = await p.evaluate(() => { savePersistentBrainState(); return { ...localStorage }; }); fs.writeFileSync(path.join(dir, now.replace(/[^a-z0-9]+/gi, '-') + '.json'), JSON.stringify(d)); }
    if (s.say !== prev || now !== last) { console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', s.say, '|', now, '|', s.bot, s.busy ? '' : 'idle'); }
    if (s.say !== prev) { await p.waitForTimeout(1200); await shot(s.say); }
    prev = s.say; last = now;
    if ((E.UNTIL && s.step === E.UNTIL) || (s.step === 'placed' && /park/.test(s.truck) && !s.busy)) break;
    await p.waitForTimeout(400);
  }
  console.log(await p.evaluate(key => JSON.stringify({ step: lineStep(key), truck: lineTruckAt(), m: __m, built: Boolean(wsModels[key]), bot: state.botPos, wallet: walletBalance() }), key));
  console.log('page errors', errs.length, [...new Set(errs)].slice(0, 4)); await br.close(); srv.close(); process.exit(0);
})();
