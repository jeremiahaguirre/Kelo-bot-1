// Live: the shop forklift takes a pallet from parking bay 1 in the hangar, out of the rear door, across the road,
// in at the north building's south door, into the 20 t freight lift, up to floor 4, sets it at router P/D R5
// (or argv[3]), back down and home (forkliftNorthBuildingDelivery: no game routine calls it yet, so it is
// started here, as in fltrace.js). Every drawn frame's pose is checked with the 0.5 margin against floor 1's
// world (or the Workshop's own walls inside it) or, on floor 4, against that floor's obstacles; frame-to-frame
// jumps are measured (no snaps), and the truck's height against the cab's while it rides.
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/217576454018/scratchpad/flrun4';
const PD = process.argv[3] || 'R5';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const say = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors, consoleErr } = await open({ w: 900, h: 560 });
  await page.waitForTimeout(18000);
  const pre = await page.evaluate(PD => {
    if (!wsGroup) buildWorkshop3D();
    if (!wnBuilt.north) buildNorthBuilding3D();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const fk = registerVehicle('An electric forklift'); fk.charge = 80; fk.plugged = true; renderVehicles3D(); }
    const v = theForklift();
    window.__F = [];
    keloEveryFrame(() => {
      const q = workshopTrip.forkliftPose, m = vehicleMeshes[v.id], g = wnBuilt.north;
      if (!q || !m) return;
      const pl = workshopTrip.forkliftPallet, leg = workshopTrip.forkliftLeg;
      window.__F.push({ t: performance.now(), x: q.x, z: q.z, ry: q.ry, y: m.position.y, cab: g.position.y + g.userData.liftCab.position.y,
        loaded: Boolean(pl && pl.parent && pl.parent !== scene), legY: leg && Number.isFinite(leg.y) ? leg.y : null, leg: leg && leg.say, mood: state.moodTitle });
    });
    window.__qa = { done: false };
    const ready = typeof readyToOperate === 'function' ? readyToOperate(v.name, v) : 'n/a';
    doWhenFree(async () => {
      workshopJobRunning = { key: 'qa-forklift', at: Date.now(), title: 'QA forklift', product: '' };
      state.isPracticing = true;
      // (a first try sends him to learn the forklift if he hasn't yet: the game's readyToOperate; then again)
      try {
        for (let k = 0; k < 2 && !window.__qa.ok; k++) {
          { const v = theForklift(); window.__qa['why' + k] = { busy: forkliftBusy, mesh: Boolean(vehicleMeshes[v.id]), charge: forkliftCharge(v), giw: typeof goIntoWorkshop, ready: readyToOperate(v.name, v), riding: state.riding, wsBusy: typeof workshopTrip !== 'undefined' && workshopTrip.active }; }
          { const o = goIntoWorkshop; goIntoWorkshop = async p => { const x = await o(p); window.__qa.giwRes = JSON.stringify(x); window.__qa.giwSay = state.speechBubble; goIntoWorkshop = o; return x; }; }
          window.__qa.ok = await forkliftNorthBuildingDelivery(PD, 'Router sheets');
          window.__qa['try' + k] = { ok: window.__qa.ok, say: state.speechBubble };
        }
      }
      catch (e) { window.__qa.err = String(e && e.stack || e); }
      finally { workshopJobRunning = null; state.isPracticing = false; window.__qa.done = true; window.__qa.plan = workshopTrip.forkliftPlan ? { fail: workshopTrip.forkliftPlan.fail, legs: (workshopTrip.forkliftPlan.legs || []).map(l => l.kind + ':' + (l.say || '')), driveS: workshopTrip.forkliftPlan.driveS } : null; }
    }, { key: 'qa-forklift' });
    return { ready, charge: forkliftCharge(v), at: [v.x, v.z] };
  }, PD);
  say('pre', JSON.stringify(pre));
  let shot = 0, last = '';
  const t = Date.now();
  while (Date.now() - t < 3000000) {
    await page.waitForTimeout(1500);
    const s = await page.evaluate(() => ({ done: window.__qa.done, mood: state.moodTitle, say: state.speechBubble, n: window.__F.length, leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }));
    const k = s.mood + '|' + s.leg;
    if (k !== last) { last = k; say(JSON.stringify(s).slice(0, 300)); }
    if (shot === 0 && /floor 4 to P\/D/.test(s.leg || '')) {
      shot = 1;
      await page.evaluate(() => { state.cameraMode = 'none'; const m = vehicleMeshes[theForklift().id]; camera.position.set(m.position.x + 9, m.position.y + 7, m.position.z + 9); controls.target.set(m.position.x, m.position.y + 1, m.position.z); controls.update(); });
      const st = await page.addStyleTag({ content: FULL }); await page.waitForTimeout(900);
      await page.screenshot({ path: OUT + '/forklift-floor4.png' }).catch(() => {}); await st.evaluate(n => n.remove());
      say('shot floor 4');
    }
    if (s.done) break;
  }
  const r = await page.evaluate(() => {
    const v = theForklift(), S = WORKSHOP_SITE;
    workshopTrip.floor = 1; workshopTrip.vehicle = v; wsContentsCache.t = -1e9;
    const base = flPrep(wsObstacles(1).filter(c => !c.lift && !c.wall4));
    workshopTrip.vehicle = null;
    const pal = (state.workshop.pallets || [])[0];
    const set = pal ? [{ x: pal.x, z: pal.z, r: FL_SIZE.loadHalf.x, flWhat: 'the set-down pallet' }] : [];
    const world1 = flWorldPrep([...flWorldObstacles(v), northLiftCounterweight()]);
    const prep4 = flWorldPrep([...northFloorObstacles(4), ...set]), prep4b = flWorldPrep(northFloorObstacles(4)), on4 = northFloorOn(4);
    const F = window.__F, hits = [];
    let setDownAt = F.findIndex((p, i) => i && F[i - 1].loaded && !p.loaded && p.legY !== null);
    F.forEach((p, i) => {
      const q = { x: p.x, z: p.z, ry: p.ry };
      let h;
      if (p.legY !== null) h = forkliftWorldHit(q, setDownAt >= 0 && i > setDownAt ? prep4 : prep4b, p.loaded, on4);
      else if (workshopAreaAt(S.x + q.x, S.z + q.z)) h = forkliftPoseHit(q, base, p.loaded);
      else h = forkliftWorldHit(q, world1, p.loaded);
      if (h) hits.push({ i, leg: p.leg, h, loaded: p.loaded });
    });
    // jumps: frame-to-frame move against the time between frames (1 unit/s plus a 0.05 slack), and
    // the truck's height on the cab while it rides
    let maxJump = 0, snaps = [], rideOff = 0, rideN = 0;
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1], b = F[i], dt = (b.t - a.t) / 1000, d = Math.hypot(b.x - a.x, b.z - a.z);
      const allow = FL_SPEED * dt * 1.25 + 0.05;
      maxJump = Math.max(maxJump, d);
      if (d > allow) snaps.push({ i, d: +d.toFixed(2), allow: +allow.toFixed(2), leg: b.leg });
      if (Math.abs(b.y - a.y) > 0.01 && b.legY === null && !(Math.abs(b.y - b.cab) < 0.02)) snaps.push({ i, dy: +(b.y - a.y).toFixed(2), leg: b.leg });
      if (/freight lift/.test(b.mood || '') && Math.abs(b.y - a.y) > 0.001) { rideN++; if (Math.abs(b.y - b.cab) > 0.02) rideOff++; }
    }
    const maxY = Math.max(...F.map(p => p.y));
    const legs = []; F.forEach(p => { if (!legs.length || legs[legs.length - 1] !== p.leg) legs.push(p.leg); });
    return { frames: F.length, hits: hits.length, hitList: hits.slice(0, 8), snaps: snaps.length, snapList: snaps.slice(0, 8), maxJump: +maxJump.toFixed(2), rideFrames: rideN, rideOffCab: rideOff, maxY: +maxY.toFixed(2), floor4Y: WORKSHOP_PAD_Y + NORTH_BUILDING.floors[3], pallet: pal, cabEnd: wnBuilt.north.userData.liftCab.position.y, legs, end: [v.x, v.z, v.charge], diary: state.diaryEntries[0] && state.diaryEntries[0].text, qa: window.__qa };
  });
  fs.writeFileSync(OUT + '/summary.json', JSON.stringify({ pre, ...r, pageErrors: errors, consoleErr: consoleErr.filter(e => !/Failed to load resource/.test(e)).slice(0, 5) }, null, 1));
  say('RESULT', JSON.stringify(r).slice(0, 3000));
  say('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { say('FATAL', e.stack); process.exit(1); });
