// play-check --do on MAIN, with --keep: an old save with the airplane finished (BAY 1, or 3 when the first line says so), the welding cart, a pickup before the door
const BAY = 1;
const own = (n, c = 'vehicle') => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: c, at: Date.now() }); if (c === 'vehicle' && !state.vehicles.some(v => v.name === n)) registerVehicle(n); };
['A pickup truck', 'A dump truck', 'A rowboat', 'A boat trailer', 'A mountain bike', 'An electric forklift'].forEach(n => own(n));
walletEarn(20000, 'test', 'test'); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D();
state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowsLakeDanger = true;
state.knowHow = Object.assign(state.knowHow || {}, { forklift: { at: Date.now(), from: 'x', how: '' }, airplane: { at: 1, from: 'x', how: '' } });
const w = workshopState(); w.kept = w.kept || {}; for (const key in WORKSHOP_MACHINES) { const def = WORKSHOP_MACHINES[key]; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; try { for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } } } catch (e) {} }
for (const n of ['A gas cylinder cart', 'A hand truck', 'A cylinder of argon shielding gas', 'A cylinder of 75/25 argon CO2 shielding gas']) if (!state.toolInventory.includes(n)) state.toolInventory.push(n);
const plane = id => { const bom = bomFromTemplate('ultralight'); return { id, bom, status: 'building', progress: {}, fuelGal: 10, createdAt: 1 }; };
state.buildProjects = state.buildProjects || []; if (BAY !== 1) { const q = plane('plane-other'); state.buildProjects.push(q); siteFor(q); }
const p = plane('plane-old'); p.bom.subs.forEach(s => { s.built = true; (s.steps || []).forEach(q => { q.done = true; }); }); p.status = 'complete'; state.buildProjects.push(p); siteFor(p); pilotTrained = () => true; finishBuild(p.id);
renderVehicles3D(); await wait(6000);
const pk = state.vehicles.find(v => /pickup/i.test(v.name)); pk.x = 27.5; pk.z = -3.2; pk.rotY = 0; pk.parked = true; renderVehicles3D();
state.pushTools = state.pushTools || {}; if (typeof heavySync === 'function') heavySync(true); await wait(6000);
return JSON.stringify({ site: p.site && [p.site.bay, p.site.x, p.site.z], cart: state.pushTools.cylindercart || 'home', v: state.vehicles.map(v => v.name.slice(0, 14) + ' ' + v.x.toFixed(1) + ',' + v.z.toFixed(1)) });
