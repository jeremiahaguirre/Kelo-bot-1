// Kelo on the waves (js/lasurfer.js), from the shallows on: a trace of every frame, pictures, a clip. Its own clock, 30 frames a second.
//   npm run build:site && node scripts/la-surf-ride.cjs <siteDir> <outDir>
// START=lineup (he lies at the line-up at once), FORCE=ride|fall, WAVES=1, LEVEL=fast|balanced|high, HOUR=15, DAY=2.3, SKIN=<id>, SEED=5, SECS=<at most>, CLOCK=2000 (seconds on the page's clock as he starts: the same waves every time), SKILL=<level>
// OUTING=1 (or body: bodysurfing): the whole of it, from the shop's rental to the board handed back
// ACT='<words of the card>|<js>': done once, a second after the card says so
// COST=<seconds>,<seconds>..: at each of these moments the same picture drawn over and over (PARTS=last: and with the water drawn after all else): with him and all his marks, with him alone in the sea, and with all but
// one part (PARTS=mesh,marks,fan,board,leash), in turns with the picture without any of it, TURNS (40) rounds; the middle half of what each round says. Software GL. Nothing else may run beside it
//   VIEW=his,side,sea,shore: COST from these places, one after the other: his own view; from the side, as far from him on the sand as from him on the wave; from the sea with him near; from the beach with the one on the sand near
// LATE=1: he goes on whatever the hour (in the game he takes no wave after half past six)
// EACH=<js>: after every picture, its answer printed
// PIC=<seconds between pictures> or PIC=<mood words>: only while the card says that; FROM=<seconds, or words of the card> FOR=<seconds after that>, CLIP=<from>,<to>: every frame between those seconds; SIZE=640x360
const path = require('path'), fs = require('fs'), { serve, boot, skinId } = require('./perf-lib.cjs');
const [SITE = '_site', OUT = '/tmp/surf'] = process.argv.slice(2), E = process.env, [w, h] = (E.SIZE || '640x360').split('x').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: E.LEVEL || 'fast', width: w, height: h, settle: 300, nodraw: true, clock: true, seed: +(E.SEED || 5) });
  page.on('console', m => { if (/LA |surf|failed|Error/i.test(m.text())) console.log(m.text().slice(0, 600)); });
  if (E.CLOCK) await page.evaluate(() => { window.__toClock = async sec => { const by = sec * 1000 - performance.now(); if (by < 0) return console.log('LA surf: the clock is past that'); window.__stepMs = by; await __frames(1); window.__stepMs = 0; }; });
  await page.evaluate(async o => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    if (o.skin) equipKeloSkinLook(o.skin);
    for (let i = 0; i < 9000 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    await wait(1500);
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: o.hour, isNight: o.hour < 6 || o.hour > 20, season: 'Summer', dayOfYear: 200 }; };
    laSurfDay = () => o.day; laSurfNow.day = o.day; laSurfNow.heights.clear(); laSurferForce = o.force || ''; if (o.late) laSurferNo = () => '';
    state.cameraMode = 'follow';
    const z = laSheet(0, 1110).z, x = laBeachEdge(z) - 3.3, q = laSurfXZ(LA_SURFER.sWait + 3, laSurferDOf(LA_SURFER.sWait, laSurferOutside()), {}), at = o.start === 'lineup' ? q : { x, z };
    if (o.start === 'lineup') { LA_SURFER.out.length = 0; if (typeof LA_SURF_INSIDE !== 'undefined') LA_SURF_INSIDE.out.length = 0; EXPLORE_BOUNDS.minX -= 170; }
    Object.assign(indoorTrip.pos, { x: at.x + LA_ORIGIN.x, y: LA_SEA_Y - 0.06, z: at.z + LA_ORIGIN.z }); laFace(Math.PI);
    await wait(300); fcamView.trail.length = 0; fcamSnapToTarget(at.x + LA_ORIGIN.x, LA_SEA_Y + 1.6, at.z + LA_ORIGIN.z, 7, 0.24);
    await wait(2500);
    if (o.skill) { const k = skillOf; skillOf = n => n === 'surfing' ? { ...k(n), level: o.skill } : k(n); }
    addEventListener('unhandledrejection', e => console.log('surf: Error not caught', String(e.reason && e.reason.stack || e.reason)));
    window.__log = []; window.__t0 = performance.now(); const L = {};
    const up = renderWorld; renderWorld = function () {
      const S = laSurfer, g = keloGroup.position, r = up.apply(this, arguments), T = (performance.now() - window.__t0) / 1000;
      keloGroup.updateMatrixWorld(true);
      const pt = (o, y = 0) => o.localToWorld(new THREE.Vector3(0, y, 0)), hd = pt(keloHead), a = pt(keloLeftHand), b = pt(keloRightHand), fa = pt(keloLeftFoot), fb = pt(keloRightFoot), wl = laSurfAt(camera.position.x - LA_ORIGIN.x, camera.position.z - LA_ORIGIN.z, {});
      const st = S.on ? laSurfAt(S.P.x - LA_ORIGIN.x, S.P.z - LA_ORIGIN.z, {}) : { y: 0, state: '' }, now = { hd, a, b, fa, fb, g: g.clone(), cam: camera.position.clone() }, step = {};
      for (const k in now) step[k] = L[k] ? +now[k].distanceTo(L[k]).toFixed(3) : 0; Object.assign(L, now);
      window.__log.push({ T: +T.toFixed(3), m: state.moodTitle, s: +S.s.toFixed(1), d: +S.d.toFixed(1), v: +S.v.toFixed(2), on: S.on, st: st.state, deck: S.on ? +(S.P.y - st.y).toFixed(3) : null, lens: +(camera.position.y - wl.y).toFixed(2), far: +camera.position.distanceTo(g).toFixed(1), step, x: S.ride && +(S.ride.x || 0).toFixed(2), a: S.ride && +(S.ride.a || 0).toFixed(2), H: S.ride && (laSurferWave(S.ride.n) || {}).H, pit: +S.pitch.toFixed(2), rol: +S.roll.toFixed(2) });
      if (window.__want) { const w = window.__want; window.__want = null; w(renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]); }
      return r;
    };
    (async () => {
      if (o.outing) { if (o.waves < 2) laJobLeft = () => 0; walletEarn(100, 'test'); window.__wallet = [walletBalance()]; await (o.outing === 'body' ? laGoSurfing : laRentSurfboard)(laWorld); window.__wallet.push(walletBalance()); window.__tally = { wallet: window.__wallet }; return; }
      setCarriedObject(laSurfboardModel(), 0); await laWait(900);
      const ride = await laBoardOnWater(); window.__board = ride; 
      window.__tally = await laSurfSession(ride, o.waves);
    })().then(() => { window.__done = true; }, e => { window.__done = String(e.stack || e); });
  }, { start: E.START, force: E.FORCE, late: Boolean(E.LATE), waves: +(E.WAVES || 1), hour: +(E.HOUR || 15), day: +(E.DAY || 2.3), skin: await skinId(page, E.SKIN), skill: +(E.SKILL || 0), outing: E.OUTING });
  await page.evaluate(() => __frames(1));
  if (E.CLOCK) await page.evaluate(async c => { await __toClock(c); window.__t0 = performance.now(); }, +E.CLOCK);
  // (the sky's light is a picture too, and nothing had been drawn of it: the sea was black-green and the foam grey, in this script alone)
  const sky = () => page.evaluate(async () => {
    window.__nodraw = false;
    for (let i = 0; i < 60; i++) { SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); if (SKY_STATE.envKey) break; await __frames(2); for (const t0 = __realNow(); __realNow() - t0 < 400;) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }   // (its shaders are made meanwhile: with other browsers beside it that takes seconds)
    await __frames(2); window.__nodraw = true; return Boolean(SKY_STATE.envKey);
  });
  // (and made anew as the hour goes on: with nothing drawn just then all shade was black)
  await page.evaluate(() => { const env = updateEnvironment; updateEnvironment = function () { const was = window.__nodraw; window.__nodraw = false; try { return env.apply(this, arguments); } finally { window.__nodraw = was; } }; });
  if (!E.NOSKY && !(await sky())) console.log('the sky was not drawn');
  // SKINS=1 (or their ids, a comma between): each skin lying on the board and standing on it, two pictures a skin, and nothing else
  if (E.SKINS) {
    await page.evaluate(async () => { while (!state.moodTitle.includes('Waiting for a wave')) await __frames(3); laSurferDuck = () => false; const S = laSurfer; S.keys = null; S.step = () => false; });
    for (const id of E.SKINS === '1' ? await page.evaluate(() => KELO_SKINS.map(s => s.id)) : await Promise.all(E.SKINS.split(',').map(w => skinId(page, w)))) for (const how of ['lie', 'stand']) {
      const j = await page.evaluate(async ({ id, how }) => {
        const S = laSurfer; if (window.__skin !== id) { window.__skin = id; equipKeloSkinLook(id); for (const t0 = __realNow(); __realNow() - t0 < 2500;) { await __frames(1); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }
        S.step = () => { S.v = 0; S.mode = how === 'lie' ? 'lie' : 'ride'; S.lean = S.tilt = 0; S.pose = laSurfPoseOf(LA_SURF_POSES[how]); return false; };
        await __frames(35); keloGroup.traverse(o => o.layers.enable(LA_LAYER)); window.__nodraw = false; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; return q;
      }, { id, how });
      fs.writeFileSync(path.join(OUT, `${id}-${how}.jpg`), Buffer.from(j, 'base64'));
    }
    console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(0);
  }
  if (E.COST) {
    const all = {}, ats = E.COST.split(',').map(Number);
    const views = (E.VIEW || 'his').split(',');
    for (const at of ats) for (const view of views) {
      for (;;) { const T = await page.evaluate(() => (performance.now() - __t0) / 1000); if (T >= at) break; await page.evaluate(k => __frames(k), Math.max(1, Math.min(15, Math.round((at - T) * 30)))); }
      const names = await page.evaluate(({ only, view }) => {
        const W = laWorld, S = W.surf, U = S.U, gl = renderer.getContext(), px = new Uint8Array(4), old = typeof laSurfPiece === 'undefined', G = S.patch.geometry, fan = laSurfFan.mesh, board = laSurfer.board && laSurfer.board.userData.board, leash = laSurfLeash.mesh, n = U.markN.value;
        let fine = true; const sea = keloGroup.position.clone(), lies = keloGroup.quaternion.clone(), up = new THREE.Quaternion(), q = laSurfXZ(laSurfer.s, -8, {}), sand = { x: q.x + LA_ORIGIN.x, y: laGroundLocal(q.x, q.z), z: q.z + LA_ORIGIN.z };
        if (view !== 'his') {
          const cam = window.__hisCam = window.__hisCam || { p: camera.position.clone(), q: camera.quaternion.clone() }, d0 = laSurfer.d, s0 = laSurfer.s, at = (s, d, up) => { const c = laSurfXZ(s, d, {}); return new THREE.Vector3(c.x + LA_ORIGIN.x, up, c.z + LA_ORIGIN.z); };
          const [eye, to] = view === 'side' ? [at(s0 + (d0 + 8) * 0.8, (d0 - 8) / 2, LA_SEA_Y + 6), at(s0, (d0 - 8) / 2, LA_SEA_Y + 1)] : view === 'sea' ? [at(s0 + 3, d0 + 7, LA_SEA_Y + 4), at(s0, d0 - 4, LA_SEA_Y + 1)] : [at(s0 + 3, -15, LA_SEA_Y + 4), at(s0, 10, LA_SEA_Y + 1.5)];
          camera.position.copy(eye); camera.lookAt(to); camera.updateMatrixWorld(true);
        }
        const parts = {
          mesh: on => { fine = on; if (old) { S.patch.geometry = on ? G : S.plain; laSurfLines(S, on); } else laSurfPiece(S, on); }, marks: on => { U.markN.value = on ? n : 0; }, fan: on => { if (fan) fan.visible = on; },
          board: on => { if (board) board.visible = on; }, leash: on => { if (leash) leash.visible = on; }, him: on => { keloGroup.visible = on; },
          // (he stands on the sand, straight in from where he is, and the picture is the same one)
          sand: on => { const p = on ? sand : sea; keloGroup.position.set(p.x, p.y, p.z); keloGroup.quaternion.copy(on ? up : lies); keloGroup.updateMatrixWorld(true); }
        }, set = on => { for (const k in parts) parts[k](on.includes(k)); U.markHim.value.z = on.includes('marks') ? 1 : 0; };
        // (the water after all else that is solid: what stands before it has it not reckoned there)
        parts.last = on => { S.patch.renderOrder = S.sea.renderOrder = on ? 1 : 0; };
        const every = Object.keys(parts).filter(k => k !== 'sand' && k !== 'last'), kinds = { bare: [], 'all of it': every, 'he alone': ['him'], 'he on the sand': ['him', 'sand'] }; if ((only || '').includes('last')) kinds['but the water last'] = [...every, 'last'];
        for (const k of (only || '').split(',')) if (every.includes(k)) kinds['all but ' + k] = every.filter(x => x !== k);
        const draw = () => { const t = __realNow(); if (fine && !old) laSurfPiece(S, true); if (!old && laSurfMark.on && U.markN.value) laSurfPaintDraw(U); renderWorld(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return __realNow() - t; };
        // (what changes from kind to kind goes to the graphics card with a first drawing, which does not count: in the game nothing is switched.
        // One drawing of each kind a round, in a new order each round, each set against its own round: what else the machine does falls on all alike)
        window.__cost = rounds => {
          window.__nodraw = false; const names = Object.keys(kinds), R = names.map(() => []); for (let i = 0; i < 3; i++) draw();
          for (let k = 0; k < rounds; k++) { const at = k % names.length, v = []; for (let i = 0; i < names.length; i++) { const j = k & 1 ? (at + names.length - i) % names.length : (at + i) % names.length; set(kinds[names[j]]); draw(); v[j] = draw(); } v.forEach((x, j) => R[j].push(x)); }
          set(every); window.__nodraw = true; return R;
        };
        // (what is drawn of each: calls, thousand triangles; and is he in the picture on the sand)
        window.__drawn = {}; const was = window.__draw; for (const k in kinds) { let D = 0, T = 0; window.__draw = t => { D++; T += t; }; set(kinds[k]); draw(); window.__drawn[k] = [D, Math.round(T / 1000)]; } window.__draw = was;
        const v = new THREE.Vector3(sand.x, sand.y + 1, sand.z).project(camera); window.__drawn.sandSeen = Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1; v.copy(sea).project(camera); window.__drawn.waveSeen = Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1; window.__drawn.view = view; set(every);
        return Object.keys(kinds);
      }, { only: E.PARTS, view });
      console.log(JSON.stringify(await page.evaluate(() => __drawn)));
      const R = await page.evaluate(n => __cost(n), +(E.TURNS || 40)); names.forEach((k, j) => { all[k] = (all[k] || []).concat(R[j]); });
      { const q = j => { const v = R[j].slice().sort((a, b) => a - b).slice(0, Math.max(3, Math.ceil(R[j].length / 4))); return v.reduce((a, b) => a + b, 0) / v.length; }, i = k => names.indexOf(k), rel = (a, b) => ((q(i(a)) / q(i(b)) - 1) * 100).toFixed(1) + ' %'; console.log(E.LEVEL || 'fast', view, `surfing ${q(i('all of it')).toFixed(1)} ms, he on the sand ${q(i('he on the sand')).toFixed(1)}: ${rel('all of it', 'he on the sand')}; over him alone in the sea ${rel('all of it', 'he alone')}`); }
    }
    const against = (a, b) => { const v = all[a].map((x, i) => (x / all[b][i] - 1) * 100).sort((x, y) => x - y), n = v.length, cut = v.slice(n >> 2, n - (n >> 2)), m = cut.reduce((x, y) => x + y, 0) / cut.length; return `${m < 0 ? '' : '+'}${m.toFixed(1)} % (give or take ${(1.4 * (v[(3 * n) >> 2] - v[n >> 2]) / Math.sqrt(n)).toFixed(1)})`; };
    // (what else the machine does only ever adds: the quickest fifth of each kind's drawings says it best)
    const quick = k => { const v = all[k].slice().sort((a, b) => a - b).slice(0, Math.max(3, Math.ceil(all[k].length / 5))); return v.reduce((a, b) => a + b, 0) / v.length; };
    console.log(E.LEVEL || 'fast', 'the quickest fifth, ms:', Object.keys(all).map(k => `${k} ${quick(k).toFixed(1)} (${((quick(k) / quick('bare') - 1) * 100).toFixed(1)} %)`).join(', '));
    const names = Object.keys(all), bare = all.bare.slice().sort((a, b) => a - b); console.log(E.LEVEL || 'fast', `without any of it ${bare[bare.length >> 1].toFixed(1)} ms;`, names.slice(1).map(k => `${k} ${against(k, 'bare')}`).join(', '), '; what he does to the sea', against('all of it', 'he alone'), '; all of it over him on the sand', against('all of it', 'he on the sand'), names.slice(4).map(k => `${k.slice(8)} ${against('all of it', k)}`).join(', '), '; page errors', errors.length, errors.slice(0, 2)); await browser.close(); process.exit(0);
  }
  // SCRIPTS=1: what the scripts of a frame take, ms, him riding against him standing on the sand: one part after the other, nothing drawn
  if (E.SCRIPTS) {
    await page.evaluate(() => { window.__sc = {}; for (const n of ['laSurferFrame', 'laSurfFrame', 'finishKeloPose', 'laSurferBoard', 'laSurferBody', 'laSurferMarks', 'keloApplyIK', 'renderWorld']) { let f; try { f = eval(n); } catch (e) { continue; } const g = function () { const t = __realNow(), r = f.apply(this, arguments), c = __sc[n] = __sc[n] || {}, m = laSurfer.on ? laSurfer.mode : 'sand', v = c[m] = c[m] || []; v.push(__realNow() - t); return r; }; eval(n + ' = g'); } });
  }
  const SECS = +(E.SECS || 200), clip = (E.CLIP || '').split(',').map(Number), pic = E.PIC, every = +pic || 0.5; let last = -9, n = 0, from = null, acted = 0;
  for (;;) {
    const at = await page.evaluate(() => ({ T: (performance.now() - __t0) / 1000, m: state.moodTitle, done: window.__done }));
    if (E.ACT && !acted && at.m.includes(E.ACT.split('|')[0])) { acted = at.T; await page.evaluate(k => __frames(k), 30); console.log('act', at.T, JSON.stringify(await page.evaluate(E.ACT.split('|')[1]))); }
    if (E.FROM && !(+E.FROM) && from === null) { if (at.m.includes(E.FROM)) from = at.T; else if (at.T <= SECS && !at.done) { await page.evaluate(k => __frames(k), 3); continue; } }
    if (from !== null && E.FOR && at.T > from + +E.FOR) { console.log('from', from); break; }
    if (+E.FROM && at.T < +E.FROM) { await page.evaluate(k => __frames(k), 15); continue; }
    if (at.done || at.T > SECS) { console.log('ends', at.T.toFixed(1), at.done, JSON.stringify(await page.evaluate(() => window.__tally || null))); break; }
    const inClip = E.CLIP && at.T >= clip[0] && at.T < clip[1], want = inClip || (pic && at.T - last >= every && (+pic || at.m.includes(pic)));
    if (want) {
      last = at.T;
      const j = await page.evaluate(async () => { window.__nodraw = false; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; return q; });
      fs.writeFileSync(path.join(OUT, inClip ? `c${String(n++).padStart(5, '0')}.jpg` : `${at.T.toFixed(1).padStart(6, '0')}.jpg`), Buffer.from(j, 'base64'));
      if (E.EACH) console.log(at.T.toFixed(2), JSON.stringify(await page.evaluate(E.EACH)));
    } else await page.evaluate(k => __frames(k), E.CLIP || pic ? 3 : 15);
  }
  if (E.SCRIPTS) console.log('scripts, ms a frame (middle one)', JSON.stringify(await page.evaluate(() => Object.fromEntries(Object.entries(__sc).map(([n, c]) => [n, Object.fromEntries(Object.entries(c).map(([m, v]) => [m, +v.sort((a, b) => a - b)[v.length >> 1].toFixed(3)]))])))));
  if (E.EVAL) console.log(JSON.stringify(await page.evaluate(E.EVAL)));
  const log = await page.evaluate(() => window.__log); fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify(log));
  let m = ''; for (const r of log) if (r.m !== m) { m = r.m; console.log(r.T, m, `s ${r.s} d ${r.d} v ${r.v} lens ${r.lens} far ${r.far}`); }
  { const by = {}; for (const r of log) if (r.on) for (const k of ['hd', 'a', 'b', 'fa', 'fb']) { const v = Math.max(0, r.step[k] - (r.v || 0) / 30) * 62.5, b = by[r.m] = by[r.m] || {}; if (!(b[k] && b[k][0] > v)) b[k] = [v, r.T]; } console.log('cm a frame past the board, at the most (head, hands, feet):'); for (const m in by) console.log('  ', m, ['hd', 'a', 'b', 'fa', 'fb'].map(k => `${by[m][k][0].toFixed(0)} (${by[m][k][1]})`).join('  ')); }
  for (const k of ['hd', 'a', 'b', 'fa', 'fb', 'g', 'cam']) { const t = log.filter(r => r.on).map(r => [Math.max(0, r.step[k] - (r.v || 0) / 30), r]).sort((x, y) => y[0] - x[0]).slice(0, 3); console.log('most moved in a frame past the board,', k, t.map(([v, r]) => `${v.toFixed(2)} at ${r.T} (${r.m})`).join('; ')); }
  const on = log.filter(r => r.on && r.deck !== null); console.log('deck over the water', Math.min(...on.map(r => r.deck)), 'to', Math.max(...on.map(r => r.deck)), 'lens over it, least', Math.min(...on.map(r => r.lens)));
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(0);
})();
