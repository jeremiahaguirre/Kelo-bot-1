// End to end in the game: LA on, $2000 saved into his wallet (with a ledger entry); his own goal pipeline picks
// the penthouse (no goalStart, no force); he takes the train, walks to Tower B, the lobby, rides the lift and
// pays up there. Samples every 100 ms during the tower part; screenshots of each step.
module.exports = async ({ page, shot, look }) => {
  await page.waitForTimeout(45000);
  await page.evaluate(async () => {
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: true, plant: true });
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true });
    if (typeof ensureLaLoaded === 'function') await ensureLaLoaded();
    walletEarn(2000, 'test', 'savings for the test');
  });
  const r0 = await page.evaluate(() => {
    { const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = 10.0; }
    state.fullness = 90; state.health = 90;
    // (nothing about his goals is touched: his own goal tick picks what he wants)
    // a sampler, every 100 ms: where he is, the cab, the doors
    window.__samp = [];
    setInterval(() => {
      const W = typeof laWorld !== 'undefined' ? laWorld : null, ph = W && W.penthouse, L = ph && ph.lift;
      if (!L || !/lift|penthouse|Tower B|lobby/i.test(state.moodTitle || '')) return;
      const p = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos ? indoorTrip.pos : state.botPos;
      window.__samp.push({ t: performance.now(), mood: state.moodTitle, cy: L.cab.position.y, kx: p.x, kz: p.z, ky: p.y, cab: L.doors ? +L.doors.cab[1].position.x.toFixed(3) : null, land: L.doors ? +(L.doors.landing[1].position.x - L.doors.cx).toFixed(3) : null });
      if (window.__samp.length > 20000) window.__samp.shift();
    }, 100);
    return { balance: keloWalletAmount(), cands: goalCandidates().slice(0, 4).map(c => [c.id, c.score]), open: goalsOpen().map(g => g.template) };
  });
  console.log('start', JSON.stringify(r0));
  let last = '', shots = new Set();
  for (let i = 0; i < 2600; i++) {
    await page.waitForTimeout(2000);
    const s = await page.evaluate(() => {
      const lt = keloLongTermApi.loadLongTerm(localStorage);
      const g = goalsOpen().find(x => x.template === 'la-penthouse') || goalsState().history.find(x => x.template === 'la-penthouse');
      return { owned: lt.laLoftUnlocked, open: goalsOpen().map(x => x.template).join(','), goal: g ? (g.status + (g.blocker ? ' blk:' + g.blocker.label : '')) : null, phase: laTrip.phase,
        mood: state.moodTitle, say: String(state.speechBubble || '').slice(0, 90), bal: keloWalletAmount() };
    });
    const key = JSON.stringify([s.owned, s.open, s.goal, s.phase, s.mood, s.say]);
    if (key !== last) console.log(i * 2, JSON.stringify(s));
    last = key;
    const step = /Riding the lift up/.test(s.mood) ? 'lift-up' : /Looking round/.test(s.mood) ? 'looking-round' : /Bought/.test(s.mood) ? 'bought' : /Going up to see/.test(s.mood) ? 'tower' : null;
    if (step && !shots.has(step)) { shots.add(step); await shot('ph-' + step); }
    if (s.owned && s.phase === 'home') break;
    if (s.goal && /abandoned|done/.test(s.goal) && !s.owned) break;
  }
  // the lift and the doors, from the 100 ms samples
  const st = await page.evaluate(() => {
    const S = window.__samp, out = { n: S.length, rides: [] };
    let v0 = null, maxV = 0, maxA = 0, ride = null;
    for (let i = 1; i < S.length; i++) {
      const dt = (S[i].t - S[i - 1].t) / 1000; if (dt <= 0) continue;
      const v = (S[i].cy - S[i - 1].cy) / LA_U / dt;
      if (Math.abs(v) > 0.05) { if (!ride) ride = { t0: S[i - 1].t, y0: S[i - 1].cy }; maxV = Math.max(maxV, Math.abs(v)); if (v0 !== null) maxA = Math.max(maxA, Math.abs(v - v0) / dt); ride.t1 = S[i].t; ride.y1 = S[i].cy; }
      else if (ride) { out.rides.push({ s: +((ride.t1 - ride.t0) / 1000).toFixed(1), m: +((ride.y1 - ride.y0) / LA_U).toFixed(1) }); ride = null; }
      v0 = v;
    }
    out.maxV = +maxV.toFixed(2); out.maxA = +maxA.toFixed(2);
    out.doorStates = [...new Set(S.map(s => s.cab + '/' + s.land))].slice(0, 12);
    const openX = S.length ? Math.max(...S.map(s => s.cab)) : 0;
    out.movedWithCabOpen = S.filter((s, i) => i && Math.abs(s.cy - S[i - 1].cy) > 0.01 && s.cab > openX * 0.9).length;
    return out;
  });
  console.log('lift', JSON.stringify(st));
  console.log('ledger', JSON.stringify(await page.evaluate(() => (walletState().ledger || []).slice(0, 6))));
  console.log('diary', JSON.stringify(await page.evaluate(() => state.diaryEntries.slice(0, 4).map(d => d.mood + ' | ' + d.text.slice(0, 220)))));
};
