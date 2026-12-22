// LA live proofs of coming home, in the built site: npm run build:site && node scripts/la-home-proof.cjs <case,case|activity keys>
//   reload-ride    a reload while the train takes him home: he stays home (BUG-61)
//   reload-visit   a reload in the middle of a visit: he goes back to LA when he is free (BUG-67)
//   pickup         Pacific Motors, asked twice for the pickup: one is bought, the second is not (BUG-63)
//   coast:wheel    (any activity key) "Come home" during it: how long until he is done with it, and that he gets home and his next visit works (BUG-60)
//   trip           a whole trip at its own pace, nothing speeded up or skipped: from home by train, the arcade, called home, home
//                  again; every phase with its seconds, and each move of his over 2 units in one frame (own check: the
//                  game's jump guard leaves the LA trip out)
// Drawing is off (his day runs at a real frame rate). He is put at the activity's place and, once it has ended, at
// the station's door: the walks between are not what is measured. The activity and its end run at their own pace; the
// rest of the way home, and the shop visits of 'pickup', are speeded up (LA_TIME_SCALE).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site')), CASES = (process.argv[2] || 'coast:wheel').split(',');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const sleep = ms => new Promise(r => setTimeout(r, ms)), secs = t => Math.round((Date.now() - t) / 100) / 10;
/* global THREE, keloGroup, state, renderer, laTrip, laLifeNow:writable, laWorld, laState, laUnlocked, laSetUnlocked, ensureLaLoaded, laTripTeleport, laTripReturn, keloIsFree, indoorTrip, LA_ORIGIN, LA_ACTIVITIES, laGoTo:writable, savePersistentBrainState, laLife, laTripStart, laHomeStation, walletBalance, walletEarn, laShopVisit, laPickActivity:writable, laWalk:writable, LA_TIME_SCALE:writable, tripWalk:writable */
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 240, height: 160 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^LA /.test(m.text())) errs.push(m.text()); });
  const until = async (fn, ms, arg) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await p.evaluate(fn, arg).catch(() => null); if (v) return v; await sleep(200); } return null; };
  // (held off everything from the first frame until a trip starts: nothing of his at home is under way to interrupt)
  await p.addInitScript(() => { window._hold = true; const f = () => { try { if (window._hold && laTrip.phase === 'home' && !laTrip.busy) state.isBusy = true; } catch (e) { try { if (window._hold) state.isBusy = true; } catch (e2) {} } requestAnimationFrame(f); }; f(); });
  const boot = async () => {
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' });
    await until(() => typeof keloGroup !== 'undefined' && keloGroup && typeof ensureLaLoaded === 'function', 60000);
    await p.evaluate(async () => {
      renderer.render = (s, c) => { s.updateMatrixWorld(); if (c.updateMatrixWorld) c.updateMatrixWorld(); };
      if (!laUnlocked || !laUnlocked()) { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; }
      await ensureLaLoaded();
    });
  };
  const toLa = async want => {
    await p.evaluate(w => { window._laWantActivity = w; const pick = window._pick || (window._pick = laPickActivity); window._inLaAt = 0; const held = !/stroll/.test(w); window._wantHeld = held ? 1 : undefined;
      // (an activity waits 20 s for LA's own models, the bikes on the rack for one, to be in)
      laPickActivity = W => { window._inLaAt = window._inLaAt || Date.now(); if (window._wantHeld && Date.now() - window._inLaAt < 20000) return null; window._wantHeld = undefined; return window._laWantActivity ? pick(W) : LA_ACTIVITIES.find(a => a.key === 'stroll'); }; }, want);
    return until(() => { state.isBusy = false; return laTripTeleport(); }, 30000);
  };
  // put at a place's door, as if he had just walked there
  const near = place => p.evaluate(q => { const go = window._go || (window._go = laGoTo); laGoTo = async (id, W, o) => { if (id === q && laWorld.places[q]) { const d = laWorld.places[q].door; indoorTrip.path = null; Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, y: d.y || 0.15, z: d.z + LA_ORIGIN.z }); } return go(id, W, o); }; }, place);
  // from the station's door on: no walking, short waits (fast), and back to normal
  const FAST = `window._tw = window._tw || tripWalk; tripWalk = async pts => { const q = pts[pts.length - 1]; if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: q.x, y: q.y, z: q.z }); }; LA_TIME_SCALE = 0.1;`, SLOW = `if (window._tw) tripWalk = window._tw; LA_TIME_SCALE = 1;`;
  const phase = () => p.evaluate(() => ({ phase: laTrip.phase, busy: laTrip.busy, title: state.moodTitle, says: state.speechBubble, resume: laState().resume, indoor: indoorTrip.active, running: laLifeNow.running, at: laLifeNow.at }));
  await boot(); await sleep(3000); const t9 = Date.now(), say = m => process.env.VERBOSE && console.log(secs(t9), m);
  await p.evaluate(() => { if (walletBalance() < 90000) walletEarn(90000, 'office', 'test'); });
  for (const c of CASES) {
    const t0 = Date.now(), e0 = errs.length, out = { case: c };
    if (c === 'reload-ride' || c === 'reload-visit') {
      out.there = Boolean(await toLa('stroll')); say('in LA');
      await until(() => laLifeNow.inAct, 20000); await sleep(2000);
      out.noteInVisit = await p.evaluate(() => Boolean(laState().resume));
      if (c === 'reload-ride') { await near('station'); await p.evaluate(FAST); await p.evaluate(() => { laTripReturn(); }); out.riding = Boolean(await until(() => { if (laTrip.phase === 'riding-back') { LA_TIME_SCALE = 1; return true; } return false; }, 90000)); await sleep(300); }
      say('reloading'); out.before = await phase();
      await p.evaluate(() => savePersistentBrainState()); await boot(); say('booted');
      out.after = await phase();
      await p.evaluate(() => { window._hold = false; state.isBusy = false; });
      const went = await until(() => laTrip.phase !== 'home', c === 'reload-ride' ? 40000 : 90000);
      out.wentBack = Boolean(went); out.final = await phase();
    } else if (c === 'trip') {
      await p.evaluate(() => { window._jumps = []; window._frames = 0; let L = null; const v = new THREE.Vector3();
        const step = () => { const ph = laTrip.phase, now = performance.now(); keloGroup.getWorldPosition(v); const c = { x: v.x, y: v.y, z: v.z, t: now, ph, k: laLifeNow.kuberRiding }; window._frames++;
          // (riding a train or the Kuber he moves with it: counted apart by its speed, over 60 units a second)
          if (L) { const d = Math.hypot(c.x - L.x, c.y - L.y, c.z - L.z), dt = c.t - L.t, ride = /riding|tunnel|arriving|boarding/.test(ph) || c.k || L.k; if (d > 2 && (!ride || d / dt * 1000 > 60)) window._jumps.push({ d: +d.toFixed(1), dt: Math.round(dt), from: L.ph, to: ph, kuber: Boolean(c.k || L.k), title: state.moodTitle, at: Math.round(now / 1000) }); }
          L = c; requestAnimationFrame(step); }; step(); const pick = laPickActivity; laPickActivity = W => LA_ACTIVITIES.find(a => a.key === 'coast:arcade') || pick(W);
        window._ph = []; let was = ''; setInterval(() => { const now = laTrip.phase + (laLifeNow.inAct ? ' / ' + (laLifeNow.at || '') + ': ' + state.moodTitle.replace(/ \(about.*/, '') : ''); if (now !== was) { was = now; window._ph.push([Math.round(performance.now() / 1000), now]); } }, 100); });
      out.started = Boolean(await until(() => { state.isBusy = false; window._hold = false; if (laTrip.phase !== 'home' || laTrip.busy) return true; laTripStart(); return laTrip.busy || laTrip.phase !== 'home'; }, 40000));
      out.playing = Boolean(await until(() => state.moodTitle === 'Playing an arcade game', 1500000)); say('playing'); await sleep(4000);
      out.wallet = await p.evaluate(() => walletBalance());
      await p.evaluate(() => { laTripReturn(); }); out.home = Boolean(await until(() => laTrip.phase === 'home' && !laTrip.busy, 1500000));
      Object.assign(out, await p.evaluate(() => ({ phases: window._ph, frames: window._frames, jumps: window._jumps.length, firstJumps: window._jumps.slice(0, 12), carried: Boolean(carriedObject), indoor: indoorTrip.active, resume: laState().resume }))); // eslint-disable-line no-undef
    } else if (c === 'pickup') {
      out.there = Boolean(await toLa('stroll'));
      await near('motors');
      await p.evaluate(FAST); say('to the showroom'); out.r = await p.evaluate(async () => {
        const buy = LA_ACTIVITIES.filter(a => /motors/.test(a.key)).map(a => a.key), shop = laWorld.shops.motors, cat = shop.catalog.map(i => [i.id, i.name, i.price]);
        return { buy, cat };
      });
      Object.assign(out, await p.evaluate(async () => {
        const pick = laWorld.shops.motors.catalog.find(i => /pickup/i.test(i.name)); laLifeNow.stop = true; LA_TIME_SCALE = 0.01;
        while (laLifeNow.running) await new Promise(r => setTimeout(r, 200));
        const owned = () => state.vehicles.filter(v => /pickup/i.test(v.name)).length + laState().bag.filter(i => /pickup/i.test(i.name)).length;
        const log = [[owned(), walletBalance()]];
        // (asked for by name, then twice left to choose with only the pickup on sale)
        laWorld.shops.motors.catalog = [pick];
        for (let i = 0; i < 3; i++) { await laGoTo('motors'); await laShopVisit('motors', i === 1 ? pick.id : null); log.push([owned(), walletBalance(), state.speechBubble]); }
        return { pick: pick.name, price: pick.price, log };
      }));
    } else {
      const place = await p.evaluate(async k => { await ensureLaLoaded(); return (LA_ACTIVITIES.find(a => a.key === k) || {}).place; }, c) || c.replace(/^.*:/, '');
      await near(place);
      out.there = Boolean(await toLa(c));
      await until(() => window._wantHeld === undefined, 45000);
      const delay = Number(process.env.DELAY || 20) * 1000;
      out.inAct = Boolean(await until(() => laLifeNow.inAct && laLifeNow.arrivedInAct, 60000)); await sleep(delay);
      out.at = await phase();
      await p.evaluate(`window._fast = () => { ${FAST} }`); say('come home'); const t = Date.now(); await p.evaluate(q => { const go = laGoTo; laGoTo = async (id, W, o) => { if (id === 'station') { window._done = Date.now(); window._fast(); const d = laWorld.places.station.door; Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, y: d.y || 0.15, z: d.z + LA_ORIGIN.z }); } return go(id, W, o); }; window._done = 0; laTripReturn(); }, place);
      const done = await until(() => window._done, 400000); out.endedAfterS = done ? Math.round((done - t) / 100) / 10 : null;
      say('done with it after ' + out.endedAfterS + ' s'); out.home = Boolean(await until(() => laTrip.phase === 'home' && !laTrip.busy, 200000));
      const held = await p.evaluate(() => ({ carried: Boolean(carriedObject), pose: Boolean(indoorTrip.pose), indoor: indoorTrip.active })); out.held = held; // eslint-disable-line no-undef
      out.nextVisit = Boolean(await p.evaluate(SLOW), say('home ' + out.home), await toLa('stroll')) && Boolean(await until(() => laLifeNow.inAct, 30000));
      if (CASES.indexOf(c) < CASES.length - 1) { await near('station'); await p.evaluate(FAST); await p.evaluate(() => { laTripReturn(); }); await until(() => laTrip.phase === 'home' && !laTrip.busy, 200000); }
    }
    out.errors = errs.slice(e0, e0 + 4); out.tookS = secs(t0); console.log(JSON.stringify(out));
  }
  say('end'); await b.close(); process.exit(0);
});
