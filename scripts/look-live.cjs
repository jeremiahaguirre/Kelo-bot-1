// The machines as a player sees them: the running game on the even clock of scripts/solid-check.cjs, the game's own follow camera, a picture drawn only
// where one is asked for.
//   npm run build:site && NODE_PATH=$(npm root -g) node scripts/look-live.cjs <siteDir> <outDir> round|door|whole <key,key...>
// round: he walks to each machine and stands at it. door: opens and shuts its door there, and says how near his hand was. whole: its job to the end (each machine left running is done at once), a picture at every new
// title, at the door half way and at the build unit under way. HOUR=22 the hour, LEVEL=fast|balanced|high, SIZE=960x540, SAY=<regex> only these titles,
// SIDE=1 also from the side at his hands, MAX=<s> real time, FROM=<regex> no picture before this title,
// STOP=<regex> ends there (after FROM).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'); const { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), PARTS = require('./solid-parts.cjs');
const [SITE, OUT, MODE, KEYS] = process.argv.slice(2), E = process.env, [W, H] = (E.SIZE || '960x540').split('x').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), t0 = Date.now(), errors = [];
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  page.on('console', m => { if (m.text().startsWith('LL ')) console.log(m.text().slice(3)); });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); }, E.LEVEL || 'high');
  let n = 0; await page.exposeFunction('__save', (name, d) => { fs.writeFileSync(path.join(OUT, String(n++).padStart(2, '0') + '-' + name.replace(/[^a-z0-9]+/gi, '-').slice(0, 50) + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); });
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate('window.__job = ' + PARTS.jobs1.play.toString() + '; 0');
  const r = await page.evaluate(async ({ MODE, KEYS, hour, W, H, say, from, side, max, stop }) => {
    const C = window.__clock, real = C.real, r0 = real(); window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; const world = renderWorld; renderWorld = () => { renderer.info.render.frame++; }; decideNextAction = async () => {}; getStuckInSnow = () => {};
    let draw = null; await C.idle();
    while (C.now < 60000) { if (typeof state !== 'undefined') { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; } await C.go(50); if (typeof renderer !== 'undefined' && renderer && !draw) { draw = renderer.render.bind(renderer); renderer.compile = () => new Set(); renderer.compileAsync = async () => {}; } }
    keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour < 6 || hour > 20 }; }; if (typeof applyTimeOfDay === 'function') applyTimeOfDay();
    await Promise.all(Object.values(ML_FILES).map(q => q.promise)); state.followCam = true; state.cameraMode = 'follow';
    const shots = []; let busy = null, on = !from, late = 0;
    const cam2 = new THREE.PerspectiveCamera(45, W / H, .05, 300), V = () => new THREE.Vector3();
    const snap = name => { if (on) shots.push(name); };
    const take = async () => { const names = shots.splice(0); renderer.setRenderTarget(null); const a = camera.aspect; camera.aspect = W / H; camera.updateProjectionMatrix();
      const views = [['', camera]]; if (side && keloReach) { const p = keloGroup.localToWorld(V().set(1.5, 2.1, .5)), t = keloGroup.localToWorld(V().set(0, 1.35, .5)); cam2.position.copy(p); cam2.lookAt(t); cam2.updateMatrixWorld(true); views.push([' side', cam2]); }
      for (const [s, c] of views) { for (let i = 0; i < 2; i++) if (c === camera) world(); else draw(scene, c); const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d').drawImage(renderer.domElement, 0, 0); await window.__save(names[0] + s, q.toDataURL('image/jpeg', .88)); }
      camera.aspect = a; camera.updateProjectionMatrix(); };
    // measured: his nearer palm to the handle the door swings by (as long as he reaches for it), cm; and how far the door was when he let go
    const K = V(), P = V(), palm = h => keloGroup.localToWorld(keloPalmLocal(h, P)), near = q => Math.round(Math.min(palm(keloLeftHand).distanceTo(q), palm(keloRightHand).distanceTo(q)) / 1.6 * 100), door = [], swings = [];
    // (once a frame, after it: the door that moved last)
    const set = amDoorSet; let moved = null, last = 0; amDoorSet = (u, a) => { moved = u; return set(u, a); };
    const look = () => { const u = moved, a = u ? u.doorTurn.userData.at || 0 : 0; if (!u || a === last) return; const jump = Math.abs(a - last) > .5; if (keloReach.fn && !jump) { keloGroup.updateMatrixWorld(true); const g = u.doorGrip, q = u.doorLeaf.localToWorld(K.set(g.x, g.y, g.z)), r = keloReach.fn(), k = Math.min(...[r && r.isVector3 && r, r && r.r, r && r.l].filter(Boolean).map(t => t.distanceTo(q)).concat(99)) < .05; door.push([+a.toFixed(2), near(q), k ? 1 : 0]); if ((Math.abs(a) > .75) !== (Math.abs(last) > .75)) snap('door ' + (k ? 'in hand' : 'let go')); } last = a; };
    const slide = amSlideUnit; amSlideUnit = async (...q) => { setTimeout(() => snap('unit ' + q[3]), 1500); return slide(...q); };
    let title = '', over = false; const watch = () => { const t = String(state.moodTitle || ''); if (t !== title) { title = t; if (on && stop && new RegExp(stop, 'i').test(t)) over = true; if (from && new RegExp(from, 'i').test(t)) on = true; if (on) console.log('LL ' + Math.round(C.now / 1000) + ' s  ' + t); if (!say || new RegExp(say, 'i').test(t)) setTimeout(() => { if (title === t) snap(t); }, 1300); } };
    const wait = ms => new Promise(q => setTimeout(q, ms)); let held = true, done = false, fail = null, res = [];
    const own = async f => { state.isBusy = false; held = false; state.isPracticing = false; try { return await f(); } finally { for (let i = 0; i < 300 && state.isPracticing; i++) await wait(33); held = state.isPracticing = true; } };
    const step = async (w, f) => { const e = await f(); res.push(w + ': ' + JSON.stringify(e)); return e; };
    const play = MODE === 'door' ? async () => { buildWorkshop3D(); const stops = KEYS.map(key => ({ key, floor: WORKSHOP_MACHINES[key].floor || 1, act: async ctx => { const u = (ctx.model.userData.inner || ctx.model).userData, from = door.length; for (const open of [true, false]) { const t = C.now, iv = setInterval(() => { const h = indoorTrip.path && indoorTrip.held, q = solid && solid.hit; const w = q && (q.o || q.mesh || q); if (h && performance.now() - h.since > 500) console.log('LL held up by ' + (w && (w.name || w.flWhat || Object.keys(w).join()) || '-').slice(0, 90) + ' at ' + keloGroup.position.x.toFixed(2) + ',' + keloGroup.position.z.toFixed(2) + ' angle ' + (u.doorTurn.userData.at || 0).toFixed(2)); }, 400); try { await amDoor(ctx, u, open); } catch (e) { console.log('LL ' + (e && e.message || e)); } clearInterval(iv); const D = door.slice(from).filter(q => q[2]).map(q => q[1]).sort((a, b) => a - b); console.log('LL ' + key + (open ? ' open ' : ' both ') + 'at ' + (u.doorTurn.userData.at || 0).toFixed(2) + ' after ' + ((C.now - t) / 1000).toFixed(1) + ' s, in hand ' + D[D.length >> 1] + ' median ' + D.at(-1) + ' worst of ' + D.length); snap(key + (open ? ' open' : ' shut')); await wait(500); } return true; } })); await step('door', () => goIntoWorkshop({ title: 'A look round', stops: [...stops, { key: KEYS[0], floor: stops[0].floor, act: async () => { over = true; await wait(5000); return true; } }] })); } : MODE === 'round' ? async () => { buildWorkshop3D(); const stops = KEYS.map(key => ({ key, floor: WORKSHOP_MACHINES[key].floor || 1, act: async () => { await wait(2500); snap('at ' + key); await wait(400); return true; } })); await step('round', () => goIntoWorkshop({ title: 'A look round', stops })); }
      : async () => { for (const key of KEYS) { await window.__job({ step, own, wait, arg: { jobs: [key] } }); const w = workshopState(); for (let i = 0; i < 9; i++) { const rec = (w.cycles || []).find(c => c.key === key); if (!rec) break; await wait(3000); rec.doneMs = rec.durMs; if (rec.alone) rec.startAt = Date.now() - rec.durMs - 1000; await step('back to ' + (rec.stopKey || key), () => own(() => wsCollectCycle(rec))); } } };
    if (MODE !== 'whole') { buildWorkshop3D(); const N = northBuildingSite(), o = N && siteToWorld(N, N.outside.x, N.outside.z, 0); if (o) { state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; } }
    play().then(() => { done = true; }, e => { done = true; fail = String(e && e.stack || e).slice(0, 400); });
    while (!done && !over && real() - r0 < max * 1000) { if (held) _busyStuckSince = 0; await C.go(1000 / 30); if (held) state.isPracticing = true; look(); watch(); if (shots.length) await take(); }
    const hand = door.filter(q => q[2]).map(q => q[1]).sort((a, b) => a - b), all = door.map(q => q[1]).sort((a, b) => a - b), say2 = l => l.length ? `${l[l.length >> 1]} median ${l.at(-1)} worst of ${l.length}` : 'none';
    return { done, fail, res, door: 'in hand ' + say2(hand) + ' | whole swing ' + say2(all), swing: door.filter((q, i) => i % 6 === 0).map(q => q.join(':')).join(' '), game: Math.round(C.now / 1000) };
  }, { MODE, KEYS: KEYS.split(','), hour: +(E.HOUR || 13), W, H, say: E.SAY || '', from: E.FROM || '', side: E.SIDE === '1', max: +(E.MAX || 540), stop: E.STOP || '' });
  console.log(JSON.stringify(r, null, 1)); console.log('page errors', errors.length, errors.slice(0, 3).join(' | '), Math.round((Date.now() - t0) / 1000) + ' s, pictures ' + n); await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 800)); process.exit(1); });
