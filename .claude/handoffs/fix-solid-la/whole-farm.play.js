// (no place; SAVE=<saves>/none.json) A whole new farm from the empty meadow to the first crop in the ground: every step of FARM_PLAN as he does it himself, each list answered at once (as if Jeremiah had
// sent everything), waits for concrete skipped. Fixed steps run FAST times as fast; the ways he walks and drives do not. One line a step: what came of it, how long, how often tried
const FAST = 10, F = farmState(), t0 = Date.now(), tell = s => console.log('~' + ((Date.now() - t0) / 60000).toFixed(1) + ' min ' + s); window.farmFastFactor = FAST; farmWeatherWait = () => null; state.health = state.fullness = 100;
state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now(), netnode: Date.now() }); if (state.knowHow) for (const k of ['farming', 'farmtractor', 'farmbigtractor', 'combine', 'graintruck']) state.knowHow[k] = state.knowHow[k] || { at: Date.now(), done: true, learned: true };
const know = () => { for (const v of state.vehicles) { const k = (knowHowRule(v.name) || {}).key; if (k && !state.knowHow[k]) state.knowHow[k] = { at: Date.now(), done: true, learned: true }; v.fuel = 95; v.wear = 0; } }, jk = jobKnown; jobKnown = k => k === 'farming' || jk(k);
const answer = async () => { let n = 0; for (const r of (state.requestsToUser || []).filter(q => q.category === 'joblist' && !q.declined)) { const L = r.lines.filter(l => (r.farm ? farmLineGot(l) : rwLineGot(l)) < l.qty); if (!L.length || !r.farm) continue; n += L.length; await farmOpenKit({ jobKit: { reqId: r.id, lines: L.map(l => [l.id, l.qty - farmLineGot(l)]) }, from: 'curiousWanderer', name: r.title, note: '', emoji: '📦', time: 'now' }, r); }
  if (typeof farmToHaul === 'function') { const H = farmToHaul(); for (const k in H) { farmAdd(k, H[k]); delete H[k]; } } know(); return n; };
let t = farmStartGoal('test'); let last = ''; const miss = [];
await step('the whole farm', () => own(async () => {
  for (let tries = 0, i = 0; i < 900; i++) { t = agendaGet('farm:main') || t; if (agendaClosed(t)) break; const key = FARM_PLAN[t.step][0]; if (key !== last) { tries = 0; last = key; tell('> ' + key); }
    state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; state.health = state.fullness = 100; if (state.energy !== undefined) state.energy = 100; for (const b of Object.values(F.buildings || {})) if (b.stage === 'curing' && b.pouredAt) b.pouredAt -= 40 * 86400000;
    for (const p of state.concretePours || []) if (p.pouredAt) p.pouredAt -= 40 * 86400000;
    const a = Date.now(); let r; try { r = await farmRunPlan(t); } catch (e) { r = 'ERR ' + String(e.stack).slice(0, 300); } const w = t.wait || t.waiting, s = JSON.stringify(r) + (w ? ' ' + JSON.stringify(w).slice(0, 140) : ''); const got = await answer();
    const done = FARM_PLAN[t.step] && FARM_PLAN[t.step][0] !== key; tries++; if (!done || tries > 1 || Date.now() - a > 60000) tell(key + ' ' + s + ' ' + ((Date.now() - a) / 1000).toFixed(0) + ' s' + (got ? ', kit ' + got : ''));
    if (r === false) { for (let q = 0; q < 200 && (farmStrayVehicle() || state.riding || state.isBusy); q++) await wait(1000); await wait(3000); }
    if (!done && tries > 25) { miss.push(key); tell('GIVEN UP ' + key); return 'stuck at ' + key; }
    if (t.status === 'waiting') t.status = 'active'; if (w) { t.wait = t.waiting = null; } await wait(300); }
  return 'plan over, step ' + t.step + '/' + FARM_PLAN.length + ' ' + t.status + ', buildings ' + Object.values(F.buildings).filter(b => b.stage === 'done').length + ', vehicles ' + state.vehicles.length; }), 60000000);
