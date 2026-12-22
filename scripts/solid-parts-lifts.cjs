// Everything that lifts and carries, for scripts/solid-check.cjs: each step is one job run to its own end by the game's own
// functions. play runs in the page: { wait, free, step(what, fn, longest ms), arg }. A step says how the job ended: true = done.
const play = async ({ step, arg, wait, free, S: S0 }) => {
  inSnow = () => false; getStuckInSnow = async () => {}; readyToOperate = () => true; scheduleReturnHome = () => {}; weldingReady = () => true;
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = state.knowHow || {}; state.knowHow.forklift = { at: Date.now(), from: 'probe', how: '' };
  buildWorkshop3D(); await free();
  if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); }
  const v = theForklift(); v.charge = 95; renderVehicles3D(); flRackDraw(); await wait(2500);
  const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
  const seat = t => { const b = boardingSpot(t); put(b.x, b.z); };
  const idle = async () => { for (let i = 0; i < 900 && !(keloIsFree() && !indoorTrip.active && !forkliftBusy); i++) await wait(200); v.charge = Math.max(60, v.charge); await wait(300); };
  const own = n => { if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'material', at: Date.now() }); };
  const S = WORKSHOP_SITE, J = {
    store: () => forkliftMovePallet(), up3: async () => { await forkliftMovePallet('glass batch'); await idle(); return forkliftDeliverUpstairs(); },
    pd: (key, what = 'machine parts') => forkliftSupplyDelivery(key, what, null), down: (key, what = 'machine parts') => forkliftNorthPartDown(key, what),
    casting: () => forkliftSupplyDelivery('A1', 'big casting for the gantry mill', null),
    sheet: () => forkliftSupplyDelivery('R1', 'plywood sheet stock', null, { sheet: {} }), bed: () => forkliftSheetToBed('R1'),
    crate: async () => { poCratePadPut('machine parts'); await wait(500); await idle(); return forkliftFetchPoCrate(); },
    haul: () => { const b = workshopAssemblyBay(3); return forkliftCarryBuildParts({ id: 'hv', bom: { name: 'Test plane' }, site: { x: b.x, z: b.z, inWorkshop: true, bay: 3 } }, { name: 'Engine' }, forkliftHaulPlan); },
    bay: () => { const b = workshopAssemblyBay(1); return forkliftCarryBuildParts({ id: 'hv1', bom: { name: 'Test plane' }, site: { x: b.x, z: b.z, inWorkshop: true, bay: 1 } }, { name: 'Engine' }); },
    north: async () => { registerVehicle(FORKLIFT_NORTH_NAME); const n = theNorthForklift(), C = forkliftNorthCharger(); Object.assign(n, { x: C.park.x, z: C.park.z, rotY: C.park.rotY, setUp: 1, plugged: true, charge: 90 }); buildForkliftNorthCharger3D(); renderVehicles3D(); await wait(2500); seat(n); const b = workshopAssemblyBay(3); return forkliftNorthCarry({ id: 'hv', bom: { name: 'Test plane' }, site: { x: b.x, z: b.z, inWorkshop: true, bay: 3 } }, { name: 'Engine' }); },
    weldpallet: () => { const s = weldSetupState(); s.palletGone = true; if (weldRig.pallet) { weldRig.group.remove(weldRig.pallet); weldRig.pallet = null; } return weldPalletReady(); },
    weld: async () => { const c = { title: 'Heavy test', emoji: '', x: 0, z: 0, parts: [{ type: 'box', color: 0x888888, sx: 3.6, sy: 0.3, sz: 3.6, x: 0, y: 0.15, z: 0 }, { type: 'box', color: 0x666666, sx: 0.5, sy: 1.0, sz: 0.5, x: 1.1, y: 0.8, z: 0 }, { type: 'box', color: 0x777777, sx: 1.2, sy: 0.9, sz: 1.2, x: -0.8, y: 0.75, z: 0.4 }] };
      weldAndPlace(c, 'x'); await wait(3000); for (let i = 0; i < 4000 && !(c.pallet || (!workshopRunning && !buildQueue.length)); i++) await wait(500); return c.pallet ? true : 'no piece on the pallet: ' + state.moodTitle; },
    // a pallet truck, hand truck or cylinder cart trip: from the Post Office to its place, out to a spot, home again
    home: async name => { own(name); receiveHeavyGoods(name); heavySync(true); const H = () => heavyThings.find(q => q.rec.name === name && q.group.parent); for (let i = 0; i < 300 && !H(); i++) await wait(100); if (!H()) return 'nothing came'; put(H().rec.x - 3, H().rec.z - 2); await idle(); for (let i = 0; i < 3 && H().rec.at !== 'home'; i++) { await heavyHome(); await idle(); } return H().rec.at === 'home' || 'still at ' + H().rec.at; },
    bring: async (name, x, z) => { state.isBusy = true; try { const H = await heavyBring(name, x, z); return H ? true : 'not brought'; } finally { state.isBusy = false; } },
    mega: async (id, n = 112) => { megaWhyNotNow = () => null; const p = { key: 'x', status: 'gathering', work: { hauled: {} } }; state.isPracticing = true; try { const r = await megaHaulLoads(p, { title: 'probe' }, { m: { ask: '56 bags of concrete mix (80 lb)', haul: { n, unit: 'bags', pallet: 56, barrow: 2, hand: 1 } }, item: null }, 0, megaWorkSpot(MEGA_BUILDS.find(b => b.id === id))); return JSON.stringify([r, p.work.hauled, megaSetDown.filter(o => o.parent).length]); } finally { state.isPracticing = false; } },
    job: key => { const w = workshopState(), def = WORKSHOP_MACHINES[key]; w.kept = w.kept || {}; w.known[def.learnAs || key] = w.known[key] = { at: Date.now(), from: [] }; for (const k of jobNeeds(def, {})) { const q = WORKSHOP_SUPPLIES[k]; if (q && !supplyOwned(k)) { state.toolInventory.push(q.ask); w.kept[q.ask.toLowerCase()] = 1; } } return runMachineJob(key, {}); },
  };
  if (!indoorTrip.active) seat(v);
  const lost = [];
  const legs = []; { const l0 = forkliftLeg, b0 = forkliftBackOut, n = q => [q.x, q.z, q.ry].map(v => v.toFixed(2)).join(' '); forkliftLeg = async (s, a, b, ...q) => { const r = await l0(s, a, b, ...q); if (r.fail) legs.push(`leg ${n(a)} > ${n(b)}: ${r.fail}`); return r; }; forkliftBackOut = (a, ...q) => { const r = b0(a, ...q); if (r.fail) legs.push(`back ${n(a)}: ${r.fail}`); return r; }; }
  if (typeof forkliftRunPlan === 'function') { const c0 = forkliftCarryBuildParts; forkliftCarryBuildParts = (p, sub, plan = forkliftPartsPlan, opts) => c0(p, sub, async (...q) => { const r = await plan(...q); if (r.fail) lost.push('NO PLAN ' + r.fail + ' (' + legs.slice(-6).join(' | ') + ')'); legs.length = 0; return r; }, opts); }
  // (a way he did not find: from where to where, and what is drawn between; for the log)
 if (typeof wsRouteInside === 'function') { const w0 = wsRouteInside; wsRouteInside = async (site, a, b) => { const r = await w0(site, a, b); if (!r) { const ex = typeof solidExtras === 'function' ? solidExtras(site, site.obstacles()) : [], n = q => ex.filter(c => Math.hypot(c.x - q.x, c.z - q.z) < 1.2).map(c => c.x.toFixed(1) + ',' + c.z.toFixed(1)).slice(0, 8).join(' '); lost.push('NO WAY ' + [a.x, a.z, b.x, b.z].map(v => v.toFixed(2)).join(' ') + ' drawn at start: ' + n(a) + ' at end: ' + n(b)); } return r; }; }
  if (typeof solidTripWatch === 'function') { const t0 = solidTripWatch; solidTripWatch = (trip, hit) => { const was = trip.path && trip.path.length, way = was && was < 40 && trip.path.map(q => q.x.toFixed(2) + ' ' + q.z.toFixed(2)).join(' > '); const r = t0(trip, hit); if (hit && was && !(trip.path && trip.path.length)) lost.push('STOPPED at ' + trip.pos.x.toFixed(2) + ' ' + trip.pos.z.toFixed(2) + ' by ' + S0.path(hit.o) + ' ' + hit.b.map(v => v.toFixed(1)).join(' ') + ' on the way ' + way); return r; }; }
  for (const [k, ...a] of arg.jobs) { await idle(); const says = [], cw = console.warn; console.warn = (...q) => { says.push('WARN ' + q.map(String).join(' ').slice(0, 160)); cw(...q); }; const h = { fn: () => { const t = state.moodTitle + ' | ' + String(state.speechBubble || '').slice(0, 220); if (says[says.length - 1] !== t) says.push(t); } }; keloFrameHooks.push(h);
    await step([k, ...a].join(' '), async () => { let r; for (let n = 0; n < 4; n++) { r = await Promise.race([J[k](...a), wait(1000000).then(() => 'TIME')]); if (r !== false) break; says.push('REFUSED ' + [state.isBusy, state.isPracticing, state.isBuilding, forkliftBusy].map(Number).join('')); await idle(); } const H = typeof lsHeld !== 'undefined' && lsHeld.n ? ' HELD ' + lsHeld.log.splice(0).join(' ; ') : ''; if (H) lsHeld.n = 0; return r === true ? (H ? 'true' + H : true) : r + H + ' <- ' + lost.splice(0).slice(-3).join(' ; ') + ' :: ' + says.slice(-(arg.says || 6)).join(' / '); }, 1500000); keloFrameHooks.splice(keloFrameHooks.indexOf(h), 1); console.warn = cw; }
  void S;
};
const HYD = 'A cast iron fire hydrant', GAS = 'A cylinder of argon gas', STOCK = 'A bundle of steel bar stock', WRAP = 'A roll of bale net wrap';
const P = {
  l1: [['store'], ['store']], l2: [['up3']], l3: [['pd', 'E3'], ['down', 'E3']], l4: [['casting'], ['job', 'taurus']], l5: [['sheet'], ['bed']], l6: [['crate']], l7: [['haul']], l8: [['north']], l9: [['bay']],
  l10: [['weldpallet'], ['weld']], l16: [['weld']], l17: [['job', 'taurus']], l11: [['home', HYD], ['bring', HYD, 34, 2], ['home', WRAP]], l12: [['home', GAS], ['bring', GAS, 6, -14], ['home', STOCK]], l13: [['mega', 'observatory']], l14: [['mega', 'lighthouse']], l15: [['pd', 'A1'], ['pd', 'R1']]
};
module.exports = Object.fromEntries(Object.entries(P).map(([k, jobs]) => [k, { play, arg: { jobs }, extra: true, game: 4000 }]));
