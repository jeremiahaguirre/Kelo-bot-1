const say2 = s => console.log('~' + (performance.now() / 1000).toFixed(0) + ' ' + s);
state.health = state.fullness = 100; for (const k of ['layerfeed', 'premix', 'oyster', 'mineral', 'diesel', 'bottles', 'cartons', 'vetkit', 'bedding']) F.stock[k] = 2000; F.owned.mixer = true; F.bins = { corn: { t: 8, m: 14 }, wheat: { t: 8, m: 14 } };
for (const v of state.vehicles) { const r = knowHowRule(v.name); if (r) state.knowHow[r.key] = { at: Date.now(), done: true, learned: true }; v.fuel = 95; v.wear = 0; }
state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now(), netnode: Date.now() }); { const jk = jobKnown; jobKnown = k => k === 'farming' || jk(k); } await wait(3000);
for (const n of ['farmRouteWait']) { const f = window[n]; window[n] = (...a) => { say2(n + ' ' + a.join() + ' at ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1)); return f(...a); }; }
const i0 = farmDayInfo(farmDayNow()); say2('day ' + i0.doy.toFixed(1) + ' frozen ' + i0.frozen + ' snow ' + (typeof snowDepthNow === 'function' ? snowDepthNow() : '') + ' chores ' + farm2Chores().map(c => c.key + c.score.toFixed(0)).join());
// two weeks of winter, each day the chores the farm itself lists, best first, that are about the animals
let n = 0; const got = {};
for (let day = 0; day < 40 && n < 14; day++) { farmFastForward(1); X.births && 0;
  const c = farm2Chores().filter(q => /feed|hens|eggs|health|milk|moveherd|sick|calv|newborn|deadhens/.test(q.key)).sort((a, b) => b.score - a.score).find(q => (got[q.key] || 0) < 2); if (!c) continue;
  got[c.key] = (got[c.key] || 0) + 1; n++;
  await step('day ' + day + ' ' + c.label, () => own(() => farm2Locked(async () => { const a = Date.now(); let r; try { r = await c.run(); } catch (e) { r = 'ERR ' + e.stack.slice(0, 200); } const s = JSON.stringify(r) + ' ' + ((Date.now() - a) / 1000).toFixed(0) + ' s bunk ' + X.bunk.toFixed(0) + ' feeder ' + X.feeder.toFixed(0) + ' at ' + state.botPos.x.toFixed(0) + ',' + state.botPos.z.toFixed(0); say2(c.key + ' ' + s); return s; })), 1500000); }
