// Kelo uses the tower rooms, in the game: LA on, the penthouse his (long-term plan), and the trip to LA asked
// for the way the chat asks (window._laWantActivity: the penthouse, then the Sky Lounge). Samples every 100 ms:
// his position, both lifts' cabs and every door leaf. At the end: the lifts' motion and doors, and a check that
// he never passed through anything (a horizontal ray along each step at 0.3 m and 1.0 m against the rooms).
module.exports = async ({ page, shot }) => {
  const TAG = process.env.TAG || 'visit';
  await page.waitForTimeout(42000);
  await page.evaluate(async () => {
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: true, plant: true });
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true });
    if (typeof ensureLaLoaded === 'function') await ensureLaLoaded();
    const api = keloLongTermApi, lt = api.loadLongTerm(localStorage); lt.laLoftUnlocked = true; api.saveLongTerm(lt, localStorage);
    { const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = 17.5; }
    state.fullness = 95; state.health = 95; state.energy = 95;
    window.__s = [];
    setInterval(() => {
      const W = typeof laWorld !== 'undefined' ? laWorld : null; if (!W || !W.penthouse) return;
      const lifts = [W.penthouse.lift, W.skyLift].map(L => ({ cy: L.cab.position.y, cab: +L.doors.cab[1].position.x.toFixed(3), lob: +(L.doors.landing[1].position.x - L.doors.cx).toFixed(3), top: +(L.doors.top[1].position.x - L.doors.cx).toFixed(3) }));
      const p = indoorTrip && indoorTrip.pos;
      window.__s.push({ t: performance.now(), mood: state.moodTitle, x: p ? p.x : 0, y: p ? p.y : 0, z: p ? p.z : 0, pose: Boolean(indoorTrip && indoorTrip.pose), lifts });
      if (window.__s.length > 40000) window.__s.shift();
    }, 100);
    // per frame: whenever a cab moves, are its doors and every landing door shut? (a setter on its height)
    window.__lift = { moves: 0, bad: 0, ex: [] };
    const hookLift = L => {
      const pos = L.cab.position; let y = pos.y;
      Object.defineProperty(pos, 'y', { get: () => y, set: v => {
        if (v !== y) {
          window.__lift.moves++;
          const D = L.doors, shut = D.leafW / 2 + 0.01;
          const open = { cab: D.cab[1].position.x > shut, lobby: D.landing[1].position.x - D.cx > shut, top: D.top[1].position.x - D.cx > shut };
          if (open.cab || open.lobby || open.top) { window.__lift.bad++; if (window.__lift.ex.length < 5) window.__lift.ex.push({ y: v, ...open }); }
        }
        y = v;
      }, configurable: true });
    };
    const waitW = setInterval(() => { if (typeof laWorld !== 'undefined' && laWorld && laWorld.penthouse && laWorld.skyLift) { clearInterval(waitW); hookLift(laWorld.penthouse.lift); hookLift(laWorld.skyLift); } }, 500);
    laTripStart('Going to see his penthouse');
    window._laWantActivity = 'downtown:penthouse';
  });
  let last = '', shots = new Set(), stage = 0;
  const wantShot = [[/Riding the lift up Tower B/, 'lift-ride'], [/^In his penthouse/, 'ph-arrive'], [/Making a coffee/, 'ph-coffee'], [/Relaxing in his penthouse/, 'ph-sofa'], [/At the Tower A Sky Lounge/, 'sky-arrive'], [/Taking in the view/, 'sky-seat']];
  for (let i = 0; i < 1800; i++) {
    await page.waitForTimeout(1000);
    const s = await page.evaluate(() => ({ mood: state.moodTitle, say: String(state.speechBubble || '').slice(0, 70), phase: laTrip.phase, want: window._laWantActivity || null }));
    if (s.mood !== last) { console.log(i, JSON.stringify(s)); last = s.mood; }
    if (stage === 0 && /In his penthouse|Making a coffee/.test(s.mood)) { stage = 1; await page.evaluate(() => { window._laWantActivity = 'downtown:skyLounge'; }); }
    for (const [re, name] of wantShot) if (re.test(s.mood) && !shots.has(name)) { shots.add(name); await page.waitForTimeout(name === 'lift-ride' ? 4000 : 1500); await shot(`${TAG}-${name}`); }
    if (stage === 1 && /Taking the lift down/.test(s.mood)) stage = 2;
    if (stage === 2 && !/lift|Lift|Sky Lounge/.test(s.mood)) break;
  }
  const out = await page.evaluate(() => {
    const W = laWorld, S = window.__s, res = { n: S.length, lifts: [] };
    [W.penthouse.lift, W.skyLift].forEach((L, li) => {
      let maxV = 0, maxA = 0, v0 = null, rides = [], ride = null, bad = { movedOpen: 0, topOpenAway: 0, lobOpenAway: 0 };
      const openX = Math.max(...S.map(s => s.lifts[li].cab)), shut = L.doors.leafW / 2 + 0.02;
      for (let i = 1; i < S.length; i++) {
        const a = S[i - 1].lifts[li], b = S[i].lifts[li], dt = (S[i].t - S[i - 1].t) / 1000; if (dt <= 0) continue;
        const v = (b.cy - a.cy) / LA_U / dt;
        if (Math.abs(v) > 0.05) {
          if (!ride) ride = { t0: S[i - 1].t, y0: a.cy }; ride.t1 = S[i].t; ride.y1 = b.cy;
          maxV = Math.max(maxV, Math.abs(v)); if (v0 !== null) maxA = Math.max(maxA, Math.abs(v - v0) / dt);
          if (b.cab > shut || a.cab > shut || b.lob > shut || b.top > shut) bad.movedOpen++;
        } else if (ride) { rides.push({ s: +((ride.t1 - ride.t0) / 1000).toFixed(1), m: +((ride.y1 - ride.y0) / LA_U).toFixed(1) }); ride = null; }
        v0 = v;
        if (b.top > shut && Math.abs(b.cy - L.y1) > 0.1) bad.topOpenAway++;
        if (b.lob > shut && Math.abs(b.cy - L.y0) > 0.1) bad.lobOpenAway++;
      }
      res.lifts.push({ rides, maxV: +maxV.toFixed(2), maxA: +maxA.toFixed(2), open: openX, shut, bad, topStates: [...new Set(S.map(s => s.lifts[li].top))].slice(0, 6), lobStates: [...new Set(S.map(s => s.lifts[li].lob))].slice(0, 6) });
    });
    // passed through anything? rays along each step at 0.3 and 1.0 m above the floor he stands on, inside the rooms
    const rc = new THREE.Raycaster(); rc.layers.enableAll();
    const targets = [W.penthouse.g, W.skyLounge.g];
    const floors = [W.penthouse.g.position.y, W.skyLounge.g.position.y];
    let segs = 0, hits = [];
    for (let i = 1; i < S.length; i++) {
      const a = S[i - 1], b = S[i];
      const fy = floors.find(f => Math.abs(a.y - f) < 0.05 && Math.abs(b.y - f) < 0.05);
      if (fy === undefined || a.pose || b.pose) continue;
      const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < 1e-4) continue;
      segs++;
      for (const h of [0.3, 1.0]) {
        const o = new THREE.Vector3(a.x, fy + h * LA_U, a.z), dir = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
        rc.set(o, dir); rc.far = d + 0.25 * LA_U;     // (and his own half width ahead)
        const hit = rc.intersectObjects(targets, true).find(x => x.object.visible !== false);
        if (hit) hits.push({ i, mood: b.mood, h, d: +hit.distance.toFixed(2), name: hit.object.name || '', col: hit.object.material && hit.object.material.color ? hit.object.material.color.getHexString() : '' });
      }
    }
    res.walk = { segs, hits: hits.length, first: hits.slice(0, 8) };
    return res;
  });
  console.log('result', JSON.stringify(out));
  console.log('perframe', JSON.stringify(await page.evaluate(() => window.__lift)));
};
