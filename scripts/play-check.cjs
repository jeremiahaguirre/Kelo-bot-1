// Plays the built game as Jeremiah sees it and makes contact sheets of it, to be looked at before every update:
//   npm run build:site && node scripts/play-check.cjs --out <dir> [--site _site] [--game 600] [--every 6] [--size 640x400] [--level fast|balanced|high]
//     [--hour 8] [--day 200] [--mode follow|explore|eyes] [--seed 7] [--save save.json] [--keep save.json] [--do "<js>"] [--part <name>] [--from s --to s] [--big] [--ui] [--cam ...]
// The game runs by itself on a clock of its own (scripts/solid-check.cjs), so the same call plays the same again: a find is seen from close by with
// the same call and --from 312 --to 330 --every 0.5 (pictures only there). --game: seconds of the game's clock (a world day is 12 hours of it).
// --do: what a player would ask for, run once he is free (his own decisions are off until it ends, then on again); it may use wait(ms) and put(x, z).
// --catch (with --sight): a picture of its own whenever his head has been hidden, the picture more than half filled by something near, or the lens under 1.6 u from him,
// for 0.7 s; with a long --every the sheets then show only the faults.
// --part: a part of scripts/solid-check.cjs (solid-parts*.cjs: shop1mix, north12, jobs1, boattrip, farmspring, latown1...) seen by the game's own camera.
// --save / --keep: all of localStorage from / to a file (so a save from main plays on here). --big: every picture as a file of its own too.
// --cam x,y,z: to look closer, from there off him; --cam x,y,z,tx,ty,tz: from a fixed place (the game's own camera goes on underneath).
// --ui: with the cards and buttons over the picture (else only the world is shown: on a small picture they hide him).
// --sight: ten times a second it is looked at whether his head and his working hands can be seen from where the lens is (rays against everything drawn
// and not see-through), and whether what he works at or sits on has faded (hisThingGone); sight.json and a last line: seconds hidden, by what, jumps of the lens, in and out. Counted from --from on.
// --watch "<js expression>" --watch-at 70-82[,200-210]: what it is worth ten times a second between those seconds, in log.txt (WATCH), to see how a fault came about; --watch-every 1: every frame; null is not written.
// --diary: his day in lines (cards, what he picked and how it ended, minutes standing and walking: scripts/day-page.js); node scripts/day-table.mjs <dir> makes the table.
// --answer 1 (with --diary): each letter of his is answered an hour of the game's day after he wrote it, by the game's own Send buttons.
// --every as long as --game: no pictures but the first and the last, the fastest way to see a day.
// --touch: the checker (scripts/solid-page.js) looks ten times a second whether he or a vehicle stands in something drawn: touch.json and TOUCH lines at the end.
// --later s: the clock begins so much later, to go on from a save made with --keep (60 s of loading and the seconds played). --raw (with --big): the pictures only, no sheets.
// Always: held.json and a HELD line for everything in his hands over 20 s that no running step wants (scripts/held-page.js, BUG-699).
// Writes sheet-01.jpg... (each picture with its second, hour, place and what his card says) and log.txt: per picture and every jump of his body (over
// 0.3 u in a frame and twice the frame before), standing still over 40 s, page errors. LOOK AT EVERY SHEET: the log finds only what it was told to look for.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const A = { site: '_site', game: '600', every: '6', size: '640x400', level: 'balanced', seed: '7', from: '0' };
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i].slice(2), v = process.argv[i + 1]; if (v === undefined || v.startsWith('--')) A[k] = true; else { A[k] = v; i++; } }
require('./perf-lib.cjs').levelOf(A.level);   // (an unknown name is refused, not played as balanced)
if (A.do && A.do !== true && fs.existsSync(A.do)) A.do = fs.readFileSync(A.do, 'utf8');   // (--do may also name a file)
if (!A.out) { console.error('--out <dir> is missing'); process.exit(2); }
// (in the page) what stands between the lens and him, asked of the whole scene and not of the camera's own list
const SIGHT = `(from) => {
  const S = window.__sight = { from, n: 0, t: 0, head: 0, hands: 0, work: 0, back: 0, off: 0, gone: 0, goneBy: {}, full: 0, near: 0, out: 0, jumps: 0, pumps: 0, by: {}, spells: [] }, near = []; let list = [], at = -1, frame = 0, was = null, turn = null, open = {};
  const v = () => new THREE.Vector3(), H = v(), A = v(), B = v(), P = v(), D = v(), Q = v(), box = new THREE.Box3();
  const mine = o => { const c = typeof carriedObject !== 'undefined' ? carriedObject : null, r = state.riding && vehicleMeshes[state.riding]; for (let p = o; p; p = p.parent) if (p === keloGroup || (c && p === c) || (r && p === r)) return true; return false; };
  const shows = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && m.visible !== false && m.colorWrite !== false && !(m.transparent && m.blending === THREE.AdditiveBlending) && !(m.transparent && m.opacity < 0.5) && !(m.alphaTest > 0) && !(m.transmission > 0.3); };
  const gather = () => { list = []; const c = camera.position, R = 26; const go = o => { if (!o.visible || o === keloGroup || (typeof EXPLORE_ARM_JOINED !== 'undefined' && EXPLORE_ARM_JOINED.has(o.name))) return;
    if (o.isMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && o !== terrainGroundMesh && !mine(o)) { const b = o.isInstancedMesh ? null : perfBallOf(o); if (b) { Q.copy(b.center).applyMatrix4(o.matrixWorld); const r = b.radius * o.matrixWorld.getMaxScaleOnAxis(); if (Q.distanceTo(c) < r + R && r < 90) list.push(o); } else if (o.isInstancedMesh && o.count) list.push(o); }
    for (const k of o.children) go(k); }; scene.children.forEach(go); };
  const name = o => { const a = []; for (let p = o; p && p !== scene; p = p.parent) { const n = p.userData && (p.userData.machineKey || p.userData.piece) || p.name; if (n) a.unshift(n); } return a.slice(-3).join('/') || o.type; };
  const lotSkip = typeof fcamLotSkip !== 'undefined' ? fcamLotSkip : {}, seen = w => { lotSkip.on = true; try { return seen0(w); } finally { lotSkip.on = false; } }, seen0 = w => { P.copy(camera.position); D.copy(w).sub(P); const L = D.length(); D.divideScalar(L); for (const c of near) { if (!shows(c.o)) continue; let q = true; for (let p = c.o; p && p !== scene; p = p.parent) if (!p.visible) { q = false; break; } if (q && fcamMeshHit(c, P, D, camera.near, L - 0.3) < Infinity) return c.o; } return folk(w); };
  // (LA's people are bent meshes, no ray asks for them: each a post 0.25 thick. One that is see-through hides nothing)
  const folk = w => { const C = typeof laWorld !== 'undefined' && laWorld && laWorld.crowd, g = C && C.ready && laWorld.group; if (!g) return null; const c = camera.position, dx = w.x - c.x, dz = w.z - c.z, L = Math.hypot(dx, dz) || 1; for (const p of C.people) { const q = p.root.position, x = q.x + g.position.x - c.x, z = q.z + g.position.z - c.z, t = (x * dx + z * dz) / L; if (!p.root.visible || t < 0.1 || t > L - 0.4 || Math.abs(x * dz - z * dx) / L > 0.25) continue; const y = c.y + (w.y - c.y) * t / L - q.y - g.position.y; if (y < 0 || y > 2) continue; let f = false; p.root.traverse(o => { if (fcamFades.has(o) && fcamFades.get(o).k > 0.5) f = true; }); if (!f) return { name: 'a passer-by', parent: null, userData: {}, type: 'a passer-by' }; } return null; };
  const own = w => { P.copy(camera.position); D.copy(w).sub(P); const L = D.length(); D.divideScalar(L); keloHead.getWorldPosition(Q); const x = Q.x - P.x, z = Q.z - P.z, a = Math.hypot(D.x, D.z), t = (x * D.x + z * D.z) / (a * a); if (t > L - 0.15) return false; const d = Math.abs(x * D.z - z * D.x) / a, y = P.y + D.y * t; return d < 0.3 && y < Q.y + 0.3 && y > Q.y - 1.6; };
  let hidBy = null, handBy = null; const why = o => { if (!o) return null; const c = fcamNear.find(q => q.o === o), f = fcamFades.get(o), n = p => [p.x, p.y, p.z].map(v => +v.toFixed(2)), V = fcamView; return { at: +S.t.toFixed(1), near: Boolean(c), works: Boolean(c && fcamWorksWith(c)), his: fcamHisMachine(o), faded: f ? +f.k.toFixed(2) : null, ready: f && f.ready, kin: (k => k && k.length)(fcamFadeKin(o)), keep: Boolean(o.userData.fcamKeep), box: c && c.box.map(v => +v.toFixed(2)), lens: n(camera.position), he: n(keloGroup.position), turn: +keloGroup.rotation.y.toFixed(2), boxed: Boolean(V.boxed), inside: V.inside, bias: V.bias, lift: V.lift, busy: [state.isBusy, state.isPracticing, state.isBuilding, state.isWalking].map(Number).join('') }; };
  const mark = (k, on, by, t) => { if (on) { if (!open[k]) open[k] = { k, from: t, by: {} }; if ((k === 'head' || k === 'full' || k === 'near') && !open[k].shot && t - open[k].from > 0.7) { open[k].shot = true; window.__caught = k + (by ? ' ' + by : ''); } open[k].to = t; if (by && k !== 'off' && !open[k].why && t - open[k].from > 1.5) open[k].why = why(k === 'head' ? hidBy : handBy); if (by) open[k].by[by] = (open[k].by[by] || 0) + 1; } else if (open[k]) { if (open[k].to - open[k].from > 0.7) S.spells.push({ ...open[k], card: state.moodTitle }); delete open[k]; } };
  S.step = t => {
    if (state.cameraMode !== 'follow') return; const c = camera.position, k = keloGroup.position; camera.updateMatrixWorld();
    camera.getWorldDirection(Q); const now = { x: c.x - k.x, y: c.y - k.y, z: c.z - k.z, dx: Q.x, dy: Q.y, dz: Q.z };
    if (was) { const m = Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z), a = Math.acos(Math.min(1, now.dx * was.dx + now.dy * was.dy + now.dz * was.dz)); if (m > 0.75 || a > 0.2) { S.jumps++; S.spells.push({ k: 'jump', from: t, m: +m.toFixed(2), a: +a.toFixed(2), card: state.moodTitle }); } } was = now;
    const d = Math.hypot(now.x, now.y, now.z); if (!turn) turn = { hi: d, lo: d, dir: 0, t }; turn.hi = Math.max(turn.hi, d); turn.lo = Math.min(turn.lo, d);
    if (turn.dir >= 0 && d < turn.hi - 0.8) { if (turn.dir > 0 && t - turn.t < 4) S.pumps++; turn = { hi: d, lo: d, dir: -1, t }; } else if (turn.dir <= 0 && d > turn.lo + 0.8) { if (turn.dir < 0 && t - turn.t < 4) S.pumps++; turn = { hi: d, lo: d, dir: 1, t }; }
    if (frame++ % 3) return; if (t - at > 0.45) { at = t; gather(); } near.length = 0; const keep = list.map(o => fcamMeshes.get(o)).filter(Boolean).map(c => [c, c.solid]); fcamLook(list, near); keep.forEach(([c, s]) => { c.solid = s; });
    S.n++; keloHead.getWorldPosition(H); const side = 0.13, rx = -now.dz, rz = now.dx, l = Math.hypot(rx, rz) || 1; let hid = 0, by = null; for (const s of [-side, 0, side]) { A.set(H.x + rx / l * s, H.y + 0.1, H.z + rz / l * s); const o = seen(A); if (o) { hid++; by = o; } }
    B.copy(H).project(camera); const off = Math.abs(B.x) > 1 || Math.abs(B.y) > 1 || B.z > 1; if (off) S.off += 0.1; mark('off', off, null, t);
    const head = hid >= 2; hidBy = by; if (head) { S.head += 0.1; const n = name(by); S.by[n] = +((S.by[n] || 0) + 0.1).toFixed(1); } mark('head', head, head && name(by), t);
    // (out of doors and on foot: what is nearer than he fills over half the picture, the ground not counted; the lens under 1.6 u from his head)
    if (!state.riding && !vehClimb && !(typeof indoorTrip !== 'undefined' && indoorTrip.active)) {
      P.copy(c); const L0 = P.distanceTo(H), th = Math.tan(camera.fov * Math.PI / 360), R1 = v().set(1, 0, 0).applyQuaternion(camera.quaternion), U1 = v().set(0, 1, 0).applyQuaternion(camera.quaternion), F1 = v(), N = {}, L1 = near.filter(q => shows(q.o)); camera.getWorldDirection(F1); let n = 0; lotSkip.on = true;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { D.copy(F1).addScaledVector(R1, ((i + 0.5) / 4.5 - 1) * th * camera.aspect).addScaledVector(U1, ((j + 0.5) / 3.5 - 1) * th).normalize(); let b = Math.max(0.6, L0 - 0.4), o = null; for (const q of L1) { const h2 = fcamMeshHit(q, P, D, camera.near, b); if (h2 < b) { b = h2; o = q.o; } } if (o) { const m = name(o); if (!/terrain|road|ground|slab|pad|floor|apron|water|lake|lawn|grass|paving|yard/i.test(m)) { n++; N[m] = (N[m] || 0) + 1; } } }
      lotSkip.on = false; const full = n > 31, close = L0 < 1.6; if (full) S.full += 0.1; if (close) S.near += 0.1; mark('full', full, full && Object.entries(N).sort((x, y) => y[1] - x[1])[0][0], t); { const V = fcamView, z = q => (typeof q === 'number' ? +q.toFixed(1) : q); mark('near', close, close && ['in', V.inside, 'room', Boolean(V.box), 'wall', z(V.wall), 'wallAt', z(V.wallAt), 'reach', z(V.reach), 'short', V.short, 'tight', z(V.tight), 'bias', z(V.bias), 'leave', V.leave ? JSON.stringify(V.leave).slice(0, 80) : null, 'still', z(V.still), 'stuck', z(V.stuckT), 'round', V.round, 'lens', z(c.x), z(c.y), z(c.z), 'dist', z(exploreCam.cur.dist)].join(' '), t); }
    } else { mark('full', false, null, t); mark('near', false, null, t); }
    const work = !state.isWalking && !state.riding && (state.isPracticing || state.isBusy || (typeof weldRig !== 'undefined' && weldRig.active)); let hands = false, back = false, hb = null;
    if (work) { S.work += 0.1; const h = [keloRightHand, keloLeftHand].map(x => { const w = x.getWorldPosition(v()); return { o: seen(w), b: own(w) }; }); hands = h.every(x => x.o); hb = handBy = h[0].o; back = !hands && h.every(x => x.o || x.b); if (hands) S.hands += 0.1; if (back) S.back += 0.1; if (hands && !head) { const n = 'hands: ' + name(hb); S.by[n] = +((S.by[n] || 0) + 0.1).toFixed(1); } }
    // (what his hands or his chest are at, within 1.2 u, or his hips rest on, is see-through: asked of the drawn material and not of the camera's own rule. And both hands off the picture)
    const seat = !state.isWalking && !state.riding && typeof keloClip !== 'undefined' && keloClip.cur && /^(sit|sleep)/.test(keloClip.cur.A.name) || typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.into; let gone = null;
    if (work || seat) { const y = k.y, a = keloGroup.rotation.y, first = (o, dx, dy, dz, far) => { D.set(dx, dy, dz).normalize(); let b = far, hit = null; for (const c of near) { const h = fcamMeshHit(c, o, D, 0, b); if (h < b) { b = h; hit = c.o; } } return hit; };
      const thin = o => { if (!o || !fcamFades.has(o)) return false; const m = Array.isArray(o.material) ? o.material[0] : o.material; return m.transparent && m.opacity < 0.5; };
      for (const up of work ? [0.6, 1.1, 1.5] : []) { P.set(k.x, y + up, k.z); const o = first(P, Math.sin(a), 0, Math.cos(a), 1.2); if (thin(o)) gone = o; }
      if (seat) for (const [x, u, z] of [[0, -1, 0], [-Math.sin(a), 0, -Math.cos(a)]]) { keloHead.getWorldPosition(P); P.y -= 0.75; const o = first(P, x, u, z, 0.8); if (thin(o)) gone = o; } }
    if (gone) { S.gone += 0.1; const n = name(gone); S.goneBy[n] = +((S.goneBy[n] || 0) + 0.1).toFixed(1); } mark('gone', Boolean(gone), gone && name(gone), t);
    if (work && [keloRightHand, keloLeftHand].every(x => { x.getWorldPosition(B).project(camera); return Math.abs(B.x) > 1 || Math.abs(B.y) > 1 || B.z > 1; })) S.out += 0.1;
    mark('hands', hands, hb && name(hb), t); mark('back', back, null, t); S.t = t;
  };
  S.sum = () => { for (const k in open) mark(k, false); const f = x => +x.toFixed(1), top = Object.entries(S.by).sort((a, b) => b[1] - a[1]).slice(0, 8); return { seconds: f(S.n / 10), head: f(S.head), hands: f(S.hands), atWork: f(S.work), behindHisBack: f(S.back), offPicture: f(S.off), handsOffPicture: f(S.out), hisThingGone: f(S.gone), halfFilled: f(S.full), lensNear: f(S.near), goneBy: S.goneBy, jumps: S.jumps, pumps: S.pumps, by: Object.fromEntries(top), spells: S.spells }; };
}`;
(async () => {
  const [W, H] = A.size.split('x').map(Number), srv = await serve(path.resolve(A.site)), base = `http://127.0.0.1:${srv.address().port}`, t0 = Date.now();
  fs.mkdirSync(A.out, { recursive: true });
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block', hasTouch: W < 500 })).newPage();
  const log = [], say = s => { log.push(s); fs.appendFileSync(path.join(A.out, 'log.txt'), s + '\n'); };
  fs.writeFileSync(path.join(A.out, 'log.txt'), process.argv.slice(2).join(' ') + '\n');
  page.on('pageerror', e => say('PAGE ERROR ' + String(e.stack || e).slice(0, 400)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  if (A.later) { const src = CLOCK.toString(), was = "D0 = RD.UTC(2026, 11, 22, 17, 0)"; if (!src.includes(was)) throw new Error('clock changed'); await page.addInitScript('(' + src.replace(was, was + ' + ' + (+A.later * 1000)) + ')(' + (+A.seed) + ')'); } else await page.addInitScript(CLOCK, +A.seed);
  await page.addInitScript(({ level, store }) => {
    if (store) for (const k in store) localStorage.setItem(k, store[k]);
    localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_fps_cap', '0');
  }, { level: A.level, store: A.save ? JSON.parse(fs.readFileSync(A.save)) : null });
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  const part = A.part ? require('./solid-parts.cjs')[A.part] || require('./solid-parts-out.cjs')[A.part] || require('./solid-parts-lifts.cjs')[A.part] : null;
  if (A.part && !part) throw new Error('no part ' + A.part); if (part) { A.do = 'part'; await page.evaluate('window.__play = ' + part.play.toString() + '; 0'); }
  else if (A.do) await page.evaluate('window.__act = async (wait, put) => {' + A.do + '\n}; 0');
  await page.evaluate(async ({ hour, day, mode, act, arg, cam }) => {
    const C = window.__clock; window.alert = () => {}; window.__notes = []; window.__ms = [0, 0, 0]; window.__pic = false;
    // Only the pictures are drawn. The light of the sky is a picture of its own (PMREM) and is always made: without it every shade was black.
    // Shaders are got ready on the first draw, not ahead of it.
    const RW = renderWorld; renderWorld = () => {
      // (what drawing would have done: without it a door he opened stood shut for the solid check until the next picture, BUG-650)
      if (!window.__pic) { renderer.info.render.frame++; scene.updateMatrixWorld(); return; } if (!cam) return RW();
      const p = camera.position.clone(), r = camera.quaternion.clone(), q = cam.length > 3 ? { x: 0, y: 0, z: 0 } : keloGroup.position, t = cam.length > 3 ? cam.slice(3) : [0, 1, 0];
      camera.position.set(q.x + cam[0], q.y + cam[1], q.z + cam[2]); camera.lookAt(q.x + t[0], q.y + t[1], q.z + t[2]); camera.updateMatrixWorld(true); RW(); camera.position.copy(p); camera.quaternion.copy(r); camera.updateMatrixWorld(true);
    };
    shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle();
    const free = decideNextAction, tick = runAutonomousLifeTick; window.__free0 = free; window.__tick0 = tick; const will = Boolean(arg && arg.freeWill); if (act && !will) { decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; }
    // (the season from the first frame on, or the snow would still be melting in the pictures)
    if (day) ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + +day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR;
    while (C.now < 60000) await C.go(50);
    const cal = ensureCalendar(); if (hour) cal.epoch -= ((+hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    if (mode) { state.cameraMode = mode; state.followCam = mode === 'follow'; updateCameraButtonsUI(); }
    if (act) {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
      (async () => { for (let i = 0; i < 600 && !keloIsFree(); i++) await wait(200); let r; if (act === 'part') {
          // (as scripts/solid-check.cjs plays it: marked as at work between the steps, the mark off while a routine of the game's own runs)
          let held = !will; const hold = setInterval(() => { if (held) { state.isPracticing = true; _busyStuckSince = 0; } }, 33), said = [];
          const free = async () => { state.isBusy = false; for (let i = 0; i < 600; i++) { const m = state.isPracticing; state.isPracticing = false; const f = keloIsFree(); state.isPracticing = m; if (f) return; await wait(200); } };
          const own = async f => { await free(); held = false; state.isPracticing = false; try { return await f(); } finally { if (!will) { for (let i = 0; i < 300 && state.isPracticing; i++) await wait(33); held = state.isPracticing = true; } } };
          const step = async (what, f, max) => { window.__step = what; let e; try { e = await Promise.race([f(), wait(max).then(() => 'time up')]); } catch (x) { e = 'error ' + (x && x.message); } window.__notes.push('STEP ' + what + ': ' + (typeof e === 'object' ? JSON.stringify(e) : e)); return e; };
          try { const S = window.__solid = new Proxy({ step: '' }, { get: (o, k) => (k in o || typeof k === 'symbol' || k === 'then' ? o[k] : () => {}) }); await window.__play({ wait, free, step, own, arg, S }); r = 'the part is over'; } catch (e) { r = 'error ' + (e && e.stack); } clearInterval(hold); held = state.isPracticing = false; window.__over = true;
        } else try { r = await window.__act(wait, put); } catch (e) { r = 'error ' + (e && e.stack); }
        window.__did = String(typeof r === 'object' ? JSON.stringify(r) : r).slice(0, 300); decideNextAction = free; runAutonomousLifeTick = tick; })();
    }
    window.__from = C.now; window.__last = null; window.__still = 0;
  }, { hour: A.hour, day: A.day, mode: A.mode, act: A.do, arg: part && part.arg || {}, cam: A.cam ? A.cam.split(',').map(Number) : null });
  if (!A.ui) await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas.the-game{visibility:visible!important}' });
  await page.evaluate(() => { renderer.domElement.classList.add('the-game'); });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'held-page.js'), 'utf8')); if (A.blind) await page.evaluate(() => { window.__heldBlind = true; }); say(await page.evaluate(() => window.__held.prove()));   // (--blind: the proof has to stop the run)
  await page.evaluate(() => { window.__from = window.__clock.now; });
  if (A.touch) { for (const f of ['solid-page.js', 'solid-page-out.js']) await page.evaluate(fs.readFileSync(path.join(__dirname, f), 'utf8')); await page.evaluate(() => { const C = window.__clock, S = window.__solid, go = C.go; S.real = C.real; C.go = async ms => { S.step = Math.round((C.now - window.__from) / 1000) + 's ' + String(state.moodTitle || '').slice(0, 50); await go(ms); if (++S.nth % 3 === 0) S.frame(ms * 3); }; S.nth = 0; }); }
  if (A.answer) await page.evaluate(h => { window.__answer = h; }, A.answer === true ? 1 : +A.answer);
  if (A.diary) await page.evaluate(fs.readFileSync(path.join(__dirname, 'day-page.js'), 'utf8'));
  if (A.sight) await page.evaluate('(' + SIGHT + ')(' + (+A.from) + ')');
  if (A.watch) await page.evaluate(`{ const at = '${A['watch-at'] || '0-1e9'}'.split(',').map(q => q.split('-').map(Number)); let n = 0; window.__watch = t => { if (n++ % ${+(A['watch-every'] || 3)} || !at.some(([a, b]) => t >= a && t <= b)) return; let r; try { r = (${A.watch}); } catch (e) { r = 'error ' + e.message; } if (r !== null && r !== undefined) window.__notes.push('WATCH ' + (typeof r === 'string' ? r : JSON.stringify(r))); }; 0 }`);
  const booted = Date.now(), end = Math.min(+A.game, A.to ? +A.to : 1e9), pics = []; let next = +A.from, sheet = 0;
  const flush = () => {
    if (!pics.length) return; const cols = W > H ? 4 : 7, w = Math.floor(1600 / cols) - 4, f = path.join(A.out, `sheet-${String(++sheet).padStart(2, '0')}.jpg`);
    const arg = []; for (const p of pics) arg.push('(', p.file, '-gravity', 'north', '-resize', w + 'x', '-background', 'white', '-gravity', 'north', '-font', 'DejaVu-Sans', '-pointsize', '12', '-size', w + 'x30', 'caption:' + p.text.replace(/[\\%@]/g, ' '), '-append', ')');
    execFileSync('montage', ['-', '-tile', cols + 'x', '-geometry', '+2+2', '-quality', '82', f], { input: execFileSync('convert', [...arg, 'miff:-'], { maxBuffer: 1 << 28 }) }); if (!A.big) pics.forEach(p => fs.unlinkSync(p.file)); pics.length = 0; console.log(f);
  };
  for (let n = 0; ;) {
    const r = await page.evaluate(async ({ to, stop }) => {
      const C = window.__clock, notes = [], sec = () => ((C.now - window.__from) / 1000), r0 = C.real(), look = window.__sight && sec() >= window.__sight.from;
      window.__caught = stop ? window.__caught : null; while (sec() < to && !window.__caught && C.real() - r0 < 20000) {
        await C.go(1000 / 30); const q = keloGroup.position, l = window.__last; if (look) window.__sight.step(sec()); if (window.__watch) window.__watch(sec());
        if (l) { const d = Math.hypot(q.x - l.x, q.z - l.z), dy = Math.abs(q.y - l.y); if ((d > 0.3 && d > 2 * (l.d || 0) + 0.15) || dy > 0.4) notes.push(`${sec().toFixed(1)} JUMP ${d.toFixed(2)} flat ${dy.toFixed(2)} high, from ${l.x.toFixed(1)},${l.z.toFixed(1)} to ${q.x.toFixed(1)},${q.z.toFixed(1)} riding ${state.riding ? state.riding.name || 1 : '-'} | ${state.moodTitle}`);
          if (d > 0.003) { if (window.__still > 40) notes.push(`${sec().toFixed(1)} STOOD ${window.__still.toFixed(0)} s at ${q.x.toFixed(1)},${q.z.toFixed(1)} | ${state.moodTitle}`); window.__still = 0; } else window.__still += 1 / 30; }
        window.__last = { x: q.x, y: q.y, z: q.z, d: l ? Math.hypot(q.x - l.x, q.z - l.z) : 0 };
        if (typeof solidShut !== 'undefined' && solidShut.through > (window.__thru || 0)) { window.__thru = solidShut.through; window.__notes.push('LET THROUGH ' + JSON.stringify(solidShut.log[solidShut.log.length - 1])); }
        while (window.__notes.length) notes.push(sec().toFixed(1) + ' ' + window.__notes.shift().slice(0, 6000));
        if (window.__did) { notes.push(`${sec().toFixed(1)} DONE ${window.__did}`); window.__did = ''; }
      }
      window.__ms[0] += C.real() - r0; const caught = window.__caught; window.__caught = null; if (sec() < to && !caught) return { notes, more: true }; const r1 = C.real();
      window.__pic = true; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; await C.go(1000 / 30); window.__pic = false; if (window.__sight && sec() >= window.__sight.from) window.__sight.step(sec());   // (the picture's own frame counts too: left out, the lens's way in two frames was taken for one, a jump of 0.8 u that nobody saw)
      window.__ms[1] += C.real() - r1; window.__ms[2]++;
      const w = worldNow(), q = keloGroup.position; window.__last = { x: q.x, y: q.y, z: q.z, d: window.__last ? Math.max(window.__last.d, Math.hypot(q.x - window.__last.x, q.z - window.__last.z)) : 0 };
      return { notes, over: Boolean(window.__over), t: sec(), caught, text: `${caught ? 'CAUGHT ' + caught + ' ' : ''}${sec().toFixed(1)}s ${Math.floor(w.hour)}:${String(Math.floor(w.hour % 1 * 60)).padStart(2, '0')} ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}${state.riding ? ' [' + (state.riding.name || 'ride') + ']' : ''} ${String(state.moodTitle || '')}` };
    }, { to: next, stop: Boolean(A.catch) });
    r.notes.forEach(say); if (r.more) continue;
    const file = path.join(A.out, `p-${String(++n).padStart(4, '0')}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 88 }); say(r.text); pics.push({ file, text: r.text });
    if (A.raw && A.touch && n % 60 === 0) fs.writeFileSync(path.join(A.out, 'touch.json'), JSON.stringify(await page.evaluate(() => window.__solid.report())));
    if (A.raw) pics.length = 0; if (pics.length >= (W > H ? 16 : 14)) flush();
    if (!r.caught) next = Math.max(next + +A.every, r.t); if (next > end || r.over) break;
  }
  flush(); if (A.sight) { const r = await page.evaluate(() => window.__sight.sum()); fs.writeFileSync(path.join(A.out, 'sight.json'), JSON.stringify(r)); const { spells, ...short } = r; say('SIGHT ' + JSON.stringify(short)); console.log('SIGHT ' + JSON.stringify(short)); }
  { const H = await page.evaluate(() => ({ stray: window.__held.sum(), off: window.__held.sum('off'), vanished: window.__held.vanished, pops: window.__held.pops })); fs.writeFileSync(path.join(A.out, 'held.json'), JSON.stringify(H, null, 1)); for (const h of H.stray) { const l = `HELD ${h.name}: ${h.stray} s with no step that wants it, from ${h.since} on | ${h.cards.join(' | ')}`; say(l); console.log(l); } for (const v of H.vanished) { const l = `VANISHED ${v.name}${v.his ? ' (his own)' : ''} at ${v.at} s, ${v.hour}: ${v.how} | ${v.card}`; say(l); console.log(l); } for (const v of H.pops) say(`IN HIS HAND ${v.how} ${v.name} x${v.n} at ${v.at} s, ${v.hour} | ${v.card} | ${v.by}`); console.log(`${H.pops.length} kinds of thing gone from or there at his palm (held.json, pops)`); console.log(`${H.vanished.length} things vanished out of his hands`); console.log(`${H.stray.length} things held over 20 s that no running step names (held.json; ${H.off.length} held under a card that does not name them)`); }
  if (A.touch) { const q = await page.evaluate(() => window.__solid.report()); fs.writeFileSync(path.join(A.out, 'touch.json'), JSON.stringify(q)); const sum = f => q.events.filter(f).reduce((n, e) => n + e.s, 0).toFixed(2); say(`TOUCH he ${sum(e => e.who === 'he')} s, vehicles ${sum(e => /^vehicle/.test(e.who))} s, walked ${q.walked} m`); q.events.filter(e => e.s > 0.05).sort((a, b) => b.s - a.s).slice(0, 40).forEach(e => say('TOUCH ' + [e.who, e.at.join(), e.s + ' s', e.cm + ' cm', e.step].join(' | '))); }
  if (A.keep) fs.writeFileSync(A.keep, JSON.stringify(await page.evaluate(() => { savePersistentBrainStateNow(); return { ...localStorage }; })));
  console.log(`${end - +A.from} s of the game's clock watched; loading ${Math.round((booted - t0) / 1000)} s, playing ${Math.round((Date.now() - booted) / 1000)} s; ${log.filter(l => /JUMP/.test(l)).length} jumps, ${log.filter(l => /STOOD/.test(l)).length} long stands, ${log.filter(l => /LET THROUGH/.test(l)).length} let through, ${log.filter(l => /PAGE ERROR/.test(l)).length} page errors`);
  console.log('real ms: game', ...(await page.evaluate(() => window.__ms.map(Math.round))).map((v, i) => ['', 'pictures ', 'n '][i] + v));
  await b.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
