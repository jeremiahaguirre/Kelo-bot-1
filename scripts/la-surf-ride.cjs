// Kelo on the waves (js/lasurfer.js), from the shallows on: a trace of every frame, pictures, a clip. Its own clock, 30 frames a second.
//   npm run build:site && node scripts/la-surf-ride.cjs <siteDir> <outDir>
// START=lineup (he lies at the line-up at once), FORCE=ride|fall, WAVES=1, LEVEL=fast|balanced|high, HOUR=15, DAY=2.3, SKIN=<id>, SEED=5, SECS=<at most>, CLOCK=2000 (seconds on the page's clock as he starts: the same waves every time), SKILL=<level>
// OUTING=1 (or body: bodysurfing): the whole of it, from the shop's rental to the board handed back
// ACT='<words of the card>|<js>': done once, a second after the card says so
// PIC=<seconds between pictures> or PIC=<mood words>: only while the card says that; FROM=<seconds, or words of the card> FOR=<seconds after that>, CLIP=<from>,<to>: every frame between those seconds; SIZE=640x360
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE = '_site', OUT = '/tmp/surf'] = process.argv.slice(2), E = process.env, [w, h] = (E.SIZE || '640x360').split('x').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: E.LEVEL || 'fast', width: w, height: h, settle: 300, nodraw: true, clock: true, seed: +(E.SEED || 5) });
  page.on('console', m => { if (/LA |surf|failed|Error/i.test(m.text())) console.log(m.text().slice(0, 600)); });
  if (E.CLOCK) await page.evaluate(() => { window.__toClock = async sec => { const by = sec * 1000 - performance.now(); if (by < 0) return console.log('LA surf: the clock is past that'); window.__stepMs = by; await __frames(1); window.__stepMs = 0; }; });
  await page.evaluate(async o => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    if (o.skin) { state.keloSkin = o.skin; if (typeof applyKeloSkin === 'function') applyKeloSkin(o.skin); }
    for (let i = 0; i < 900 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    await wait(1500);
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: o.hour, isNight: o.hour < 6 || o.hour > 20, season: 'Summer', dayOfYear: 200 }; };
    laSurfDay = () => o.day; laSurfNow.day = o.day; laSurfNow.heights.clear(); laSurferForce = o.force || '';
    state.cameraMode = 'follow';
    const z = laSheet(0, 1110).z, x = laBeachEdge(z) - 3.3, q = laSurfXZ(LA_SURFER.sWait + 3, laSurferDOf(LA_SURFER.sWait, laSurferOutside()), {}), at = o.start === 'lineup' ? q : { x, z };
    if (o.start === 'lineup') { LA_SURFER.out.length = 0; EXPLORE_BOUNDS.minX -= 170; }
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
      window.__log.push({ T: +T.toFixed(3), m: state.moodTitle, s: +S.s.toFixed(1), d: +S.d.toFixed(1), v: +S.v.toFixed(2), on: S.on, st: st.state, deck: S.on ? +(S.P.y - st.y).toFixed(3) : null, lens: +(camera.position.y - wl.y).toFixed(2), far: +camera.position.distanceTo(g).toFixed(1), step, x: S.ride && +S.ride.x.toFixed(2), a: S.ride && +S.ride.a.toFixed(2), H: S.ride && (laSurferWave(S.ride.n) || {}).H, pit: +S.pitch.toFixed(2), rol: +S.roll.toFixed(2) });
      if (window.__want) { const w = window.__want; window.__want = null; w(renderer.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]); }
      return r;
    };
    (async () => {
      if (o.outing) { walletEarn(100, 'test'); window.__wallet = [walletBalance()]; await (o.outing === 'body' ? laGoSurfing : laRentSurfboard)(laWorld); window.__wallet.push(walletBalance()); window.__tally = { wallet: window.__wallet }; return; }
      setCarriedObject(laSurfboardModel(), 0); await laWait(900);
      const ride = await laBoardOnWater(); window.__board = ride; 
      window.__tally = await laSurfSession(ride, o.waves);
    })().then(() => { window.__done = true; }, e => { window.__done = String(e.stack || e); });
  }, { start: E.START, force: E.FORCE, waves: +(E.WAVES || 1), hour: +(E.HOUR || 15), day: +(E.DAY || 2.3), skin: E.SKIN, skill: +(E.SKILL || 0), outing: E.OUTING });
  await page.evaluate(() => __frames(1));
  if (E.CLOCK) await page.evaluate(async c => { await __toClock(c); window.__t0 = performance.now(); }, +E.CLOCK);
  // (the sky's light is a picture too, and nothing had been drawn of it: the sea was black-green and the foam grey, in this script alone)
  const sky = () => page.evaluate(async () => {
    window.__nodraw = false;
    for (let i = 0; i < 20; i++) { SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); if (SKY_STATE.envKey) break; await __frames(2); }
    await __frames(2); window.__nodraw = true; return Boolean(SKY_STATE.envKey);
  });
  if (!E.NOSKY && !(await sky())) console.log('the sky was not drawn');
  // SKINS=1: each skin lying on the board and standing on it, two pictures a skin, and nothing else
  if (E.SKINS) {
    await page.evaluate(async () => { while (!state.moodTitle.includes('Waiting for a wave')) await __frames(3); laSurferDuck = () => false; const S = laSurfer; S.keys = null; S.step = () => false; });
    for (const id of await page.evaluate(() => KELO_SKINS.map(s => s.id))) for (const how of ['lie', 'stand']) {
      const j = await page.evaluate(async ({ id, how }) => {
        const S = laSurfer; if (state.keloSkin !== id) { state.keloSkin = id; applyKeloSkin(id); for (let i = 0; i < 40; i++) { await __frames(2); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }
        S.step = () => { S.v = 0; S.mode = how === 'lie' ? 'lie' : 'ride'; S.lean = S.tilt = 0; S.pose = laSurfPoseOf(LA_SURF_POSES[how]); return false; };
        await __frames(35); keloGroup.traverse(o => o.layers.enable(LA_LAYER)); window.__nodraw = false; const p = new Promise(r => { window.__want = r; }); await __frames(1); const q = await p; window.__nodraw = true; return q;
      }, { id, how });
      fs.writeFileSync(path.join(OUT, `${id}-${how}.jpg`), Buffer.from(j, 'base64'));
    }
    console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(0);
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
    } else await page.evaluate(k => __frames(k), E.CLIP || pic ? 3 : 15);
  }
  if (E.EVAL) console.log(JSON.stringify(await page.evaluate(E.EVAL)));
  const log = await page.evaluate(() => window.__log); fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify(log));
  let m = ''; for (const r of log) if (r.m !== m) { m = r.m; console.log(r.T, m, `s ${r.s} d ${r.d} v ${r.v} lens ${r.lens} far ${r.far}`); }
  for (const k of ['hd', 'a', 'b', 'fa', 'fb', 'g', 'cam']) { const t = log.filter(r => r.on).map(r => [Math.max(0, r.step[k] - (r.v || 0) / 30), r]).sort((x, y) => y[0] - x[0]).slice(0, 3); console.log('most moved in a frame past the board,', k, t.map(([v, r]) => `${v.toFixed(2)} at ${r.T} (${r.m})`).join('; ')); }
  const on = log.filter(r => r.on && r.deck !== null); console.log('deck over the water', Math.min(...on.map(r => r.deck)), 'to', Math.max(...on.map(r => r.deck)), 'lens over it, least', Math.min(...on.map(r => r.lens)));
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(0);
})();
