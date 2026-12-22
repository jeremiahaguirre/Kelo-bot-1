// After the reload: do the books count them, and does a job that needs the powder run? Every frame: his and the pallets' steps
inSnow = () => false; for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(100);
readyToOperate = () => true;
const T = WORKSHOP_SUPPLIES.tiPowder.ask, G = WORKSHOP_SUPPLIES.glassBatch.ask, R = { says: [], new: [], gone: [], jumps: [] };
const books = () => ({ kept: { ...workshopState().kept }, owned: [wsOwnedCount(T), wsOwnedCount(G)], up: { ...wsUpstairs() }, shelf: storedItems().filter(i => i.name === T || i.name === G).length, asks: (state.itemRequests || state.requests || []).map(q => q.name || q.item).slice(0, 4), crates: [flRackState(), (state.workshop.pallets || []).map(p => p.what)] });
if (theForklift()) theForklift().charge = 95; renderVehicles3D(); flRackDraw(); await wait(1500);
R.free = keloIsFree(); R.before = books(); R.ready = machineReady('ebm', {}, { context: 'probe' }); R.missing = typeof missingSupplies === 'function' ? missingSupplies(WORKSHOP_MACHINES.ebm) : null;
let stop = false, mood = '', say = '', ft = 0; const last = new Map(), T0 = performance.now(), pals = () => { const o = []; scene.traverse(q => { if (q.userData && q.userData.isPallet && q.name !== 'weldPallet') o.push(q); }); return o; };
const mon = (async () => { while (!stop) { await keloNextFrame(); const now = performance.now(), dt = now - ft; ft = now;
  if (state.moodTitle !== mood) { mood = state.moodTitle; const l = Math.round((now - T0) / 1000) + 's ' + mood; R.says.push(l); log(l, '|', String(state.speechBubble).slice(0, 110)); }
  const seen = new Set(); for (const o of [keloGroup, ...pals()]) { const p = o.getWorldPosition(V()), was = last.get(o); seen.add(o); if (!was) { if (o !== keloGroup) { R.new.push(mood); log('NEW pallet', mood); } } else { const d = p.distanceTo(was) / 1.6 * 100; if (d > 20 + (o === keloGroup ? dt * 0.6 : 0)) { R.jumps.push([o === keloGroup ? 'him' : 'pallet', r2(d), Math.round(dt), mood]); log('JUMP', o === keloGroup ? 'him' : 'pallet', r2(d), Math.round(dt)); } } last.set(o, p); }
  for (const o of [...last.keys()]) if (!seen.has(o)) { last.delete(o); R.gone.push(mood); log('GONE pallet', mood); } } })();
const r = runMachineJob('ebm', {}, 'probe'); R.job = await Promise.race([r, wait(1000 * (+window.SECS || 540)).then(() => 'TIME: ' + state.moodTitle)]);
stop = true; await mon; R.after = books(); R.say = state.speechBubble; R.jumps = R.jumps.slice(0, 12); return R;
