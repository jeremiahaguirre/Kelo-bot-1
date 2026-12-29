// His helmet at the robot cell and his face shield at the lathe (js/facegear.js) in the built game, on every head: he goes in by the game's own trip, and at the
// post he puts it on, lowers it, and hangs it up again by the game's own code, once in each skin.
//   SITE=_site node scripts/face-gear.cjs <out dir> <hood|shield> [skin ids, or all]      PICS=0: only the numbers
// A line per skin: how far each palm is at most from the thing itself and from the very spot it holds (cm), the fastest it moves (m/s), how deep it is at most in his head on the way (cm,
// at step), what is open between it and the head it hangs on. Pictures: on the way, down from the front and the side, up from the side, on its hook.
// Setup (said in every report): free will off, everything owned (prepare of scripts/all-jobs-list.cjs); the machine's own work is left out.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [OUT = 'face-gear', KIND = 'shield', WHO = 'classic'] = process.argv.slice(2), PICS = process.env.PICS !== '0';
const src = fs.readFileSync(path.join(__dirname, 'all-jobs-list.cjs'), 'utf8'), i0 = src.indexOf('async function prepare('), PREP = src.slice(i0, src.indexOf('\n}', i0) + 2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(process.env.SITE || '_site')), t0 = Date.now(), b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 440, height: 440 }, serviceWorkers: 'block' })).newPage(), errors = [];
  const base = `http://127.0.0.1:${srv.address().port}`; page.on('pageerror', e => errors.push(String(e.stack || e).slice(0, 300))); await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7); await page.addInitScript(() => { localStorage.setItem('kelo-graphics', 'balanced'); localStorage.setItem('kelo1_fps_cap', '0'); }); await page.goto(base + '/index.html', { waitUntil: 'load', timeout: 120000 });
  await page.evaluate('0; ' + PREP + '; window.__prepare = prepare; 0');
  await page.evaluate(async ({ KIND, WHO, PICS }) => {
    const C = window.__clock, wait = ms => new Promise(r => setTimeout(r, ms)), put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    window.alert = () => {}; window.__out = []; window.__pics = []; window.__done = null; renderWorld = () => { renderer.info.render.frame++; }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 200 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; while (C.now < 30000) await C.go(50);
    const cal = ensureCalendar(); cal.epoch -= ((11 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; const V = THREE.Vector3;
    const shot = (name, o, a, up, R) => { if (!PICS) return; const p = o.isVector3 ? o : o.getWorldPosition(new V()), q = keloGroup.rotation.y + a, c = new THREE.PerspectiveCamera(40, 1, 0.02, 200); c.position.set(p.x + Math.sin(q) * R, p.y + 0.3 + up, p.z + Math.cos(q) * R); c.lookAt(p.x, p.y + 0.3, p.z); c.updateMatrixWorld(); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; renderer.render(scene, c); __pics.push([name, renderer.domElement.toDataURL('image/jpeg', 0.9)]); };
    const act = async ctx => {
      window.__ran = true;
      const ids = WHO === 'all' ? KELO_SKINS.map(s => s.id) : WHO.split(','), step = weldHoodFrame, key = KIND === 'hood' ? 'ded' : 'woodlathe';
      for (const id of ids) {
        state.skins = { owned: [id], equipped: id, purchases: [] }; await keloWearSoon(id); await wait(2500);
        // his head's skin, by direction from the knobs' axis, as skin-hood.cjs and weld-hood.cjs look at it
        const far = new Map(), dir = (d, r) => Math.round(Math.atan2(d.x, d.z) * 12) + ',' + Math.round(Math.asin(d.y / r) * 12), under = new Set((SKIN_UNDER_HOOD[id] || []).map(n => (keloSkinRig.parts || {})[n]).filter(Boolean)), v = new V();
        const skin = () => { far.clear(); keloHead.updateWorldMatrix(true, true); const inv = keloHead.matrixWorld.clone().invert(); keloHead.traverse(o => { if (!o.isMesh || !o.visible) return; for (let p = o; p && p !== keloHead; p = p.parent) if ((p.name === 'weldHood') || p === keloAntenna || under.has(p) || !p.visible) return; const P = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); v.y -= WELD_HOOD.ear; const r = v.length(), k = dir(v, r); far.set(k, Math.max(far.get(k) || 0, r)); } }); };
        const deep = g => { const inv = keloHead.matrixWorld.clone().invert(); let most = 0; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh || !o.visible) return; const P = o.geometry.attributes.position, m = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < P.count; i += 5) { v.fromBufferAttribute(P, i).applyMatrix4(m); v.y -= WELD_HOOD.ear; const r = v.length(); if (r < 1.2) most = Math.max(most, (far.get(dir(v, r)) || 0) - r); } }); return most / 1.6 * 100; };
        const near = (g, hand) => { const p = weldPalmWorld(new V(), hand), q = new V(); let m = 9; g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh || !o.visible) return; const P = o.geometry.attributes.position, i = o.matrixWorld.clone().invert(), l = p.clone().applyMatrix4(i), s = o.matrixWorld.getMaxScaleOnAxis(); for (let k = 0; k < P.count; k++) m = Math.min(m, q.fromBufferAttribute(P, k).distanceTo(l) * s); }); return m / 1.6 * 100; };
        const L = { id }; let D = null, was = null, n = 0, want = [];
        weldHoodFrame = dt => { step(dt); const M = weldHoodMove, P = weldRig.pose, g = weldRig.parts.hoodOnHook; if (!D || !M.on || !P || !P.go) { was = null; return; }
          if ((P.gap || 0) > D.r) { D.r = P.gap; D.rs = M.s; } if (P.thereL && (P.gapL || 0) > D.l) { D.l = P.gapL; D.ls = M.s; } if (was && dt > 0) D.fast = Math.max(D.fast, g.position.distanceTo(was) / 1.6 / dt); was = (was || new V()).copy(g.position);
          if (n++ % 4 === 0) { const d = deep(g); if (d > D.deep) { D.deep = d; D.ds = M.s; } D.nr = Math.max(D.nr, near(g, keloRightHand)); if (P.thereL && M.s > 3) D.nl = Math.max(D.nl, near(g, keloLeftHand)); } if (want.length && M.s >= want[0]) shot(`${id}-way${want.shift()}`, keloHead, 0.9, 0.1, 2.1); };
        const go = async f => { D = { r: 0, l: 0, fast: 0, deep: 0, nr: 0, nl: 0 }; skin(); await f(); const q = D; D = null; return `palms off it ${q.nr.toFixed(1)} ${q.nl.toFixed(1)} off their grips ${(q.r * 100).toFixed(1)}@${(q.rs || 0).toFixed(1)} ${(q.l * 100).toFixed(1)}@${(q.ls || 0).toFixed(1)} fastest ${q.fast.toFixed(1)} in his head ${q.deep.toFixed(1)}@${(q.ds || 0).toFixed(1)}`; };
        want = [1.4, 4.4]; let ok = false; L.on = await go(async () => { ok = await faceGearOn(ctx, KIND, null); }); L.worn = ok && faceGearWorn() === KIND && weldRig.hood.visible && weldRig.hood.parent === keloHead; await wait(400); shot(id + '-up', keloHead, 1.4, 0, 1.75);
        const strap = weldRig.hood.userData.marks.strap.getWorldPosition(new V()); L.kept = +weldRig.hood.position.y.toFixed(2) + ' fit ' + weldRig.hood.userData.fit.join('/');
        if (KIND === 'hood') faceGear.dark = true; await faceGearDown(true); await wait(700); shot(id + '-front', keloHead, 0.25, 0, 1.75); shot(id + '-side', keloHead, 1.5, 0, 1.75);
        want = [2]; L.off = await go(() => faceGearOff(ctx)); await wait(400); const st = faceGearStation(KIND, ctx), m = workshopModel(st.key), h = m.userData.hang; m.updateWorldMatrix(true, true);
        const s = h.userData.marks.strap.getWorldPosition(new V()), t = m.localToWorld(new V(0, GEAR_POST.hook.y, GEAR_POST.hook.z + 0.335 * WELD_U)); L.hook = `off its hook ${(s.distanceTo(t) / 1.6 * 100).toFixed(1)} cm, shown ${h.visible}, his own hood back ${weldRig.hood !== faceGear.worn[KIND]}`; shot(id + '-hung', h, 0.7 + Math.PI, 0, 2.2);
        weldHoodFrame = step; __out.push(L);
      }
      return true;
    };
    (async () => { for (let i = 0; i < 600 && !keloIsFree(); i++) await wait(200); await __prepare('', wait, put, {}); for (let i = 0; i < 600 && !keloIsFree(); i++) await wait(200); const o = KIND === 'hood' ? { x: 54, z: 5 } : { x: 42, z: -30 }; put(o.x, o.z); if (typeof keloSimSnap === 'function') keloSimSnap();
      const def = WORKSHOP_MACHINES[KIND === 'hood' ? 'ded' : 'woodturning'], rec = def.plan; if (KIND === 'shield') woodTurnBowl = act; else def.plan = function (...a) { const r = rec.apply(this, a); r.stops = [{ ...r.stops[0], act }]; r.unattended = false; return r; };
      try { const r = await runMachineJob(KIND === 'hood' ? 'ded' : 'woodturning', {}); if (!KIND || !window.__ran) __out.push({ job: String(r), card: state.moodTitle, says: state.speechBubble }); } catch (e) { __out.push({ error: String(e.stack || e) }); } window.__done = true; })();
  }, { KIND, WHO, PICS });
  for (let last = ''; ;) { const r = await page.evaluate(async () => { const C = window.__clock, t = C.real(); while (C.real() - t < 4000 && !window.__done && window.__out.length < 1 && !window.__pics.length) await C.go(1000 / 30); return { done: __done, out: __out.splice(0), pics: __pics.splice(0), card: state.moodTitle, t: C.now }; });
    r.pics.forEach(([n, u]) => fs.writeFileSync(path.join(OUT, n + '.jpg'), Buffer.from(u.split(',')[1], 'base64'))); r.out.forEach(o => console.log(JSON.stringify(o))); if (r.done || r.t > 3e6) break; if (process.env.SAY && r.card !== last) console.log((r.t / 1000).toFixed(0), last = r.card); }
  console.log('page errors', errors.length, errors.slice(0, 2).join(' | '), 's', Math.round((Date.now() - t0) / 1000)); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
