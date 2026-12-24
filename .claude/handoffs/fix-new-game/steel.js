// A bundle of mild steel waits at the Post Office: he fetches it home with the hand truck. Every stage and every call that says no is logged. For long.cjs, DAY=10 (winter)
(async () => {
  const JAM = 0;
  const C = window.__clock, say = window.__say, NAME = 'A bundle of mild steel stock (square tube, angle, flat bar and plate)';
  for (const n of ['pushToolTake', 'choreGo', 'choreStand', 'pushParkAt', 'pushStraight', 'pushLean', 'heavyPick', 'heavySetDown', 'heavyHome', 'pushToolsHome']) { const f = window[n]; window[n] = async function (...a) { const t = C.now, r = await f.apply(this, a); if (n === 'pushParkAt' && !r) window.__R.stop = { why: 'pushParkAt', at: { ...state.botPos } }; if (!r || /^heavy/.test(n)) say(`${n}(${a.map(q => typeof q === 'number' ? q.toFixed(2) : typeof q === 'object' && q ? (q.x !== undefined ? `{${q.x.toFixed(2)},${q.z.toFixed(2)}}` : '..') : String(q)).join(' ')}) -> ${r} in ${Math.round((C.now - t) / 1000)} s`); return r; }; }
  let held = 0; keloEveryFrame(() => { const M = pushHeld; if (!M) return; held++; if (held % 900 === 0) say(`holds ${M.key} ry ${M.ry.toFixed(2)} goods ${Boolean(M.goods)} aim ${state.targetPos.x.toFixed(2)},${state.targetPos.z.toFixed(2)} snow ${inDeepSnow(state.botPos)} f ${typeof snowWalkFactor === 'function' ? snowWalkFactor(state.botPos).toFixed(2) : ''} by ${solid.hit && solid.hit.o && solid.hit.o.name} wp ${JSON.stringify((currentPath || []).slice(0, 2))}`); });
  say('season ' + currentSeason() + ' day ' + JSON.stringify(worldNow()) + ' snow ' + inDeepSnow({ x: 0, z: -30 }));
  // (as in the real game: his snowmobile where he parks it in winter)
  // (his snowmobile where he parks it in winter; window.__jam: the hand truck left beside it as in the long run, and nothing else there)
  { const v = state.vehicles.find(q => q.kind === 'snowmobile'); state.vehicles = state.vehicles.filter(q => q === v || Math.hypot(q.x - 24.2, q.z + 4.6) > 6); Object.assign(v, { x: 24.2, z: -4.6, rotY: 0 }); renderVehicles3D(); vehicleMeshes[v.id].position.set(24.2, vehicleMeshes[v.id].position.y, -4.6); __put(18.5, -4.3); await wait(9000);
    if (JAM) { const M = pushTools.handtruck; pushState().handtruck = { at: 'yard', x: 21.66, z: -3.85, ry: JAM === 1 ? 0.39 : -2.76 }; pushSync('handtruck'); pushStandAt(M, pushState().handtruck); pushObstacle(M, true); await wait(1000); say('truck stands ' + JSON.stringify(pushSpotOf(M))); } }
  state.fullness = state.hydration = state.energy = 100; receiveItem(NAME); await wait(5000);
  say('goods ' + JSON.stringify(state.heavyGoods) + ' tools ' + JSON.stringify(pushState()));
  heavySoon(1000); const t0 = C.now;
  for (let i = 0; i < 5400; i++) { await wait(1000); const r = state.heavyGoods.find(q => /mild steel/.test(q.name)); if (r && r.at === 'home' && pushState().handtruck.at === 'home') return `HOME after ${Math.round((C.now - t0) / 1000)} s, fails ${heavyFails}`; }
  return 'NOT HOME ' + JSON.stringify(state.heavyGoods) + ' fails ' + heavyFails;
})()
