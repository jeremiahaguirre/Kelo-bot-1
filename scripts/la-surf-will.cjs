// Kelo surfs in LA by his own will (js/lacoast.js laRentSurfboard, js/lalife.js laLife): his LA day runs as in the game, nothing calls the surf. Its own clock.
//   npm run build:site && node scripts/la-surf-will.cjs <siteDir>
// DAYS=1: only how often he chooses it, 400 days of his own picking (js/lalife.js laPickActivity), nothing walked
// WILL=1: chance is thrown (a seed looked for, SEED=<from>) so that his own first or later pick (PICK=1) of the day is the surf; every place is known to him, as in a save that has been to LA a while
// SEED=5 MINS=60: he lives his day till he has given the board back, or so many minutes of the game are over; each thing he does and each stage told
// STOP='<words of the card>|home' (the train home is called for as the card says so), '..|off' (LA switched off), '..|reload' (the page loaded anew): the surf is asked for first (WANT=1 does that alone)
// '..|night': it is night at once. '..|flat', '..|rain': the sea goes flat or a storm comes up as the card says so: he comes in by himself and brings the board back. SKY=flat|rain: so all day: he does not go (nothing asked for)
// told at the end: dollars, the longest he stood in the water with nothing to do, what is in his hand, boards left in the world, page errors
const path = require('path'), { serve, boot } = require('./perf-lib.cjs'), E = process.env;
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), { browser, page, errors } = await boot(srv, { level: 'fast', width: 320, height: 240, settle: 300, nodraw: true, clock: true, seed: +(E.SEED || 5) }), t0 = Date.now();
  page.on('console', m => { if (/LA (activity|trip|hooks|tick)/i.test(m.text())) console.log('  page:', m.text().slice(0, 300)); });
  const watch = () => page.evaluate(hour => {
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: false, season: 'Summer' }; };
    window.__log = []; window.__idle = { now: 0, most: 0, at: '' }; let m = '', last = performance.now(), was = null;
    keloEveryFrame(() => {
      const t = performance.now(), dt = (t - last) / 1000, g = keloGroup.position, moved = was ? g.distanceTo(was) : 1; last = t; was = g.clone();
      const wet = laTrip.phase === 'la' && laWorld && indoorTrip.pos && indoorTrip.pos.x - LA_ORIGIN.x < laBeachEdge(indoorTrip.pos.z - LA_ORIGIN.z) - 1 && g.y < LA_SEA_Y + 0.5;
      const I = window.__idle; I.now = wet && !laSurfer.on && moved < 0.004 && !keloHandoffBusy() ? I.now + dt : 0; if (I.now > I.most) { I.most = I.now; I.at = state.moodTitle; }
      if (state.moodTitle !== m) { m = state.moodTitle; __log.push([Math.round(t / 1000), m, walletBalance(), carriedObject ? carriedObject.userData.itemName || carriedObject.name || 'something' : '', laLifeNow.at]); }
    });
  }, +(E.HOUR || 11));
  const boards = () => page.evaluate(() => { let n = 0; const seen = []; scene.traverse(o => { if (o.name === 'la-garment-surfboard' || (o.userData.itemName && /surfboard/i.test(o.userData.itemName))) { let p = o, him = false; for (; p; p = p.parent) if (p === keloGroup) him = true; n++; seen.push(him ? 'his hands' : (o.parent && (o.parent.name || o.parent.type))); } }); return { boards: n, seen, carried: carriedObject ? carriedObject.userData.itemName || carriedObject.name : null, surfer: laSurfer.on, marks: laSurfMark.on, phase: laTrip.phase, wallet: walletBalance(), paid: Boolean(laState().surfPaid), resume: laState().resume && laState().resume.wantActivity, idle: +__idle.most.toFixed(1), idleAt: __idle.at, pose: Boolean(indoorTrip.pose) }; });
  let told = 0; const tell = async () => { for (; told < errors.length; told++) console.log('PAGE ERROR', String(errors[told]).slice(0, 300)); for (const r of await page.evaluate(() => __log.splice(0))) if (!E.QUIET) console.log('  ', r[0], r[1], '$' + r[2], r[3] ? 'carrying ' + r[3] : '', r[4] || ''); };
  await page.evaluate(async o => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); if (o.held) laLife = async () => {}; laSetUnlocked(true, 'test'); walletEarn(100, 'test'); if (o.want) window._laWantActivity = 'coast:pacificSurf';
    if (o.will) {
      keloHasDiscovered = () => true;
      const rnd = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const life = laLife, wn = worldNow; laLife = async function (...a) {   // (once, as he comes out of the station: only what chance says is settled, he picks by himself)
        laLife = life; const was = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false, season: 'Summer' }; };
        for (let n = o.seed; ; n++) { Math.random = rnd(n); Math.random(); if (laPickActivity(laWorld).key === 'coast:pacificSurf') { Math.random = rnd(n); window.__seed = n; break; } } worldNow = was;
        return life.apply(this, a);
      };
    }
    for (let i = 0; i < 9000 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await wait(100); }
    if (carriedObject) setCarriedObject(null, 0, { stow: true });   // (a gift from home still in his arms)
  }, { will: Boolean(E.WILL), seed: +(E.SEED || 5), held: Boolean(E.DAYS), want: Boolean(E.WANT || E.STOP) });
  await watch(); const sky = how => { if (how === 'flat') laSurfDay = () => 0; else if (how === 'night') { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 21, isNight: true }; }; } else { rainShown = 1; keloEveryFrame(() => { rainShown = 1; }); } window.__sky = how; };
  if (E.SKY) { await page.evaluate(sky, E.SKY); console.log('all day:', E.SKY, '| he says:', await page.evaluate(() => laSurferNo())); }
  if (E.DAYS) {
    console.log(JSON.stringify(await page.evaluate(() => {
      const one = n => { let surf = 0, body = 0, twice = 0, runs = []; for (let d = 0; d < n; d++) { laLifeNow.did.length = 0; let s = 0, b = 0; for (let k = 6 + Math.floor(Math.random() * 4); k > 0; k--) { const a = laPickActivity(laWorld).key; laLifeNow.did.unshift(a); laLifeNow.did.length = Math.min(12, laLifeNow.did.length); if (a === 'coast:pacificSurf') s++; if (a === 'coast:beach') b++; } if (s) surf++; if (b) body++; if (s > 1) twice++; if (d % 10 === 0) runs.push(0); if (s) runs[runs.length - 1]++; } return { days: n, 'with a rented board': surf, 'twice in a day': twice, 'bodysurfing': body, 'of every ten days': [Math.min(...runs), Math.max(...runs)], none: runs.filter(r => !r).length, tens: runs.length }; };
      const all = LA_ACTIVITIES.map(a => [a.key, a.weight ? a.weight(laWorld) : 1]), known = one(400); let h = keloHasDiscovered; keloHasDiscovered = () => true; const every = one(400); keloHasDiscovered = h;
      laSurferNo = () => 'dark'; const dark = one(100)['with a rented board'];
      return { things: all.length, sum: +all.reduce((s, x) => s + x[1], 0).toFixed(1), 'places as in this save': known, 'every place known': every, 'in the dark': dark };
    }), null, 1)); console.log('page errors', errors.length); await browser.close(); process.exit(0);
  }
  const [word, how] = (E.STOP || '').split('|'), most = +(E.MINS || 60) * 60; let stopped = false, back = 0;
  for (;;) {
    const s = await page.evaluate(async () => { await __frames(20); return { t: performance.now() / 1000, m: state.moodTitle, did: laLifeNow.did.slice(), phase: laTrip.phase, on: laLifeNow.running, busy: laTrip.busy }; }); window0 = window0 || s.t; await tell();
    if (how && !stopped && new RegExp(word).test(s.m)) {
      stopped = true; await page.evaluate(() => __frames(25)); console.log('=>', how, 'at', s.m, JSON.stringify(await boards()));
      if (how === 'flat' || how === 'rain' || how === 'night') await page.evaluate(sky, how); else if (how === 'home') await page.evaluate(() => { laTripReturn(); }); else if (how === 'off') { await page.evaluate(async () => { laTripAbortHome(); await __frames(200); }); await tell(); break; }
      else { await page.evaluate(() => savePersistentBrainState()); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => typeof laTrip !== 'undefined' && typeof keloGroup !== 'undefined' && keloGroup && window.__frames, null, { timeout: 90000 }); await page.evaluate(async () => { window.__warp = true; decideNextAction = async () => {}; await ensureLaLoaded(); await __frames(30); }); await watch(); window0 = 0; console.log('after it', JSON.stringify(await boards())); if (E.SHORT) break; }
      continue;
    }
    if (s.did.includes('coast:pacificSurf') && !back) { back = s.t; console.log('the board is back, done', s.did.length, 'things today:', s.did.slice().reverse().join(', ')); if (how !== 'home' && !E.WILL) break; }
    if (E.WILL && back && s.did.length > 1) break;   // (and he went on with his day)
    if (how === 'home' && stopped && s.phase === 'home' && !s.busy) break;
    if (s.t - window0 > most) { console.log('time is up; done:', s.did.slice().reverse().join(', ')); break; }
  }
  await page.evaluate(() => __frames(60)); console.log('END', JSON.stringify(await boards()), 'page errors', errors.length, errors.slice(0, 3), 'real s', Math.round((Date.now() - t0) / 1000)); await browser.close(); process.exit(0);
})();
let window0 = 0;
