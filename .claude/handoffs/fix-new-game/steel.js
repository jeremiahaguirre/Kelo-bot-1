// A bundle of mild steel waits at the Post Office: he fetches it home with the hand truck. Every stage and every call that says no is logged. For long.cjs, DAY=10 (winter)
(async () => {
  const C = window.__clock, say = window.__say, NAME = 'A bundle of mild steel stock (square tube, angle, flat bar and plate)';
  for (const n of ['pushToolTake', 'choreGo', 'choreStand', 'pushParkAt', 'pushStraight', 'pushLean', 'heavyPick', 'heavySetDown', 'heavyHome', 'pushToolsHome']) { const f = window[n]; window[n] = async function (...a) { const t = C.now, r = await f.apply(this, a); if (!r || /^heavy/.test(n)) say(`${n}(${a.map(q => typeof q === 'number' ? q.toFixed(2) : typeof q === 'object' && q ? (q.x !== undefined ? `{${q.x.toFixed(2)},${q.z.toFixed(2)}}` : '..') : String(q)).join(' ')}) -> ${r} in ${Math.round((C.now - t) / 1000)} s`); return r; }; }
  let held = 0; keloEveryFrame(() => { const M = pushHeld; if (!M) return; held++; if (held % 900 === 0) say(`holds ${M.key} ry ${M.ry.toFixed(2)} goods ${Boolean(M.goods)} aim ${state.targetPos.x.toFixed(2)},${state.targetPos.z.toFixed(2)} snow ${inDeepSnow(state.botPos)} f ${typeof snowWalkFactor === 'function' ? snowWalkFactor(state.botPos).toFixed(2) : ''} by ${solid.hit && solid.hit.o && solid.hit.o.name} wp ${JSON.stringify((currentPath || []).slice(0, 2))}`); });
  say('season ' + currentSeason() + ' day ' + JSON.stringify(worldNow()) + ' snow ' + inDeepSnow({ x: 0, z: -30 }));
  state.fullness = state.hydration = state.energy = 100; receiveItem(NAME); await wait(5000);
  say('goods ' + JSON.stringify(state.heavyGoods) + ' tools ' + JSON.stringify(pushState()));
  heavySoon(1000); const t0 = C.now;
  for (let i = 0; i < 5400; i++) { await wait(1000); const r = state.heavyGoods.find(q => /mild steel/.test(q.name)); if (r && r.at === 'home' && pushState().handtruck.at === 'home') return `HOME after ${Math.round((C.now - t0) / 1000)} s, fails ${heavyFails}`; }
  return 'NOT HOME ' + JSON.stringify(state.heavyGoods) + ' fails ' + heavyFails;
})()
