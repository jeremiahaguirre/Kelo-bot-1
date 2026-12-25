// The farm's SECOND year: the first is taken as done (stubble on every field, its crop in the history, grain in the bins, the next spring), then as season.play.js.
// SAVE = a farm he built himself (its plan just over). The whole first season as he does it himself: farmRunSeason over and over, waits for weather, spring and
// ripening passed over by the calendar, supplies given at once. FAST: every so-many-th strip is driven, the ways are real. One line a step. (FAST must be odd: with an even number he starts every driven strip on the same side.)
const FAST = 5, F = farmState(), t0 = Date.now(), T = () => ((performance.now() - p0) / 60000).toFixed(1), p0 = performance.now(), tell = s => console.log('~' + T() + ' min ' + s);
window.farmFastFactor = FAST; farmWeatherWait = () => null; farmFieldWorkable = () => ({ ok: true });
for (const k in state.vehicles) { const v = state.vehicles[k], r = knowHowRule(v.name); if (r) state.knowHow[r.key] = state.knowHow[r.key] || { at: Date.now(), done: true, learned: true }; v.wear = 0; tell('vehicle ' + v.name.slice(0, 34) + ' ' + v.x.toFixed(1) + ',' + v.z.toFixed(1) + ' fuel ' + (v.fuel ?? '')); }
{ const first = ['wheat', 'canola', 'corn']; F.fields.forEach((f, i) => { const c = f.crop || f.planned || first[i % 3]; f.history = [...(f.history || []), c]; Object.assign(f, { lastCrop: c, crop: null, planned: null, soil: 'stubble', g: 0, w: 0.3, fed: false, op: null, harvestedT: 0 }); F.harvests.unshift({ field: f.name, crop: c, t: 8, ha: 1, tPerHa: 5, moisture: 14, day: Math.floor(farmDayNow()), year: worldNow().year }); }); for (const c of first) F.bins[c] = { ...(F.bins[c] || {}), t: 4, m: 13 };
  F.combineT = F.cartT = F.truckT = 0; const y = worldNow().year; for (let i = 0; i < 80 && !(worldNow().year > y && worldNow().dayOfYear > 85); i++) farmFastForward(5); tell('year ' + worldNow().year + ' day ' + worldNow().dayOfYear); farmRefreshFieldLook(F.fields[0]); }
const jk = jobKnown; jobKnown = k => k === 'farming' || jk(k);
let on = true, last = ''; const got = {};
(async () => { while (on) { await wait(60000); const q = state.botPos; tell('  he ' + q.x.toFixed(0) + ',' + q.z.toFixed(0) + ' > ' + state.targetPos.x.toFixed(0) + ',' + state.targetPos.z.toFixed(0) + ' ' + (state.riding ? (state.vehicles.find(v => v.id === state.riding) || {}).name.slice(0, 22) : 'foot') + ' ' + state.moodTitle); } })();
await step('the second year', () => own(async () => {
  let t = agendaOpenTasks().find(q => q.kind === 'farmseason') || farmStartSeason('test'), tries = 0, bad = [];
  for (let i = 0; i < 400; i++) { t = agendaGet(t.ref) || t; if (agendaClosed(t)) break;
    const key = FARM_SEASON_STEPS[t.step][0]; if (key !== last) { last = key; tries = 0; tell('> ' + key + ' soils ' + F.fields.map(f => f.soil + '/' + (f.planned || f.crop) + '/' + (f.g || 0).toFixed(2)).join(' ')); }
    state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; state.health = state.fullness = 100; if (state.energy !== undefined) state.energy = 100;
    for (let q = 0; q < 900 && farmBusy; q++) await wait(1000);
    farmSendAllLists && farmSendAllLists('test'); if (typeof farmToHaul === 'function') { const H = farmToHaul(); for (const k in H) { farmAdd(k, H[k]); delete H[k]; } } for (const k of ['urea', 'map', 'herbicide', 'diesel', 'propane', 'sacks']) if (farmStock(k) < 500) farmAdd(k, 2000);
    const a = performance.now(), b4 = F.fields.map(f => f.soil + (f.op ? f.op.key : '')).join(); let r; try { r = await farmRunSeason(t); } catch (e) { r = 'ERR ' + String(e.stack).slice(0, 300); }
    t = agendaGet(t.ref) || t; const w = t.waitingFor || t.wait, s = ((performance.now() - a) / 1000).toFixed(0), p = state.botPos;
    if ((w && w.type !== 'season') || s > 5 || r === false) tell(key + ' ' + JSON.stringify(r) + ' ' + s + ' s ' + b4 + ' -> ' + F.fields.map(f => f.soil + (f.op ? f.op.key : '')).join() + ' at ' + p.x.toFixed(1) + ',' + p.z.toFixed(1) + (w ? ' WAIT ' + w.type + ': ' + w.label : ''));
    if (w && w.retry) { bad.push(key + ': ' + w.label + ' ' + p.x.toFixed(0) + ',' + p.z.toFixed(0)); if (++tries > 6) { on = false; return 'STUCK ' + bad.join(' | '); } }
    if (w && ['season', 'plant'].includes(w.type)) { farmFastForward(w.type === 'season' ? 5 : 4); }
    if (w && w.type === 'time' && !w.retry) for (const c in F.wet) if (F.wet[c].run) F.wet[c].run.readyAt = Date.now(); if (F.work && F.work.readyAt) F.work.readyAt = Date.now();
    if (t.status === 'waiting') { t.status = 'active'; t.waitingFor = null; } await wait(300); }
  on = false; return 'season over: ' + t.status + ', harvests ' + JSON.stringify(F.harvests) + ', gave up on the way ' + bad.join(' | '); }), 60000000);
