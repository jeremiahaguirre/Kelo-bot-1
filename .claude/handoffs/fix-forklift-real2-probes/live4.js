// Forklift #4: four runs only tested before, live. MODE plane | crate | gates | trigger. Every frame: his, the truck's and the pallets' steps
inSnow = () => false; for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(100); readyToOperate = () => true;
const R = { MODE, says: [], jumps: [], new: [], gone: [], warn: [], big: { him: 0, truck: 0, pallet: 0 } }, U = 1.6;
{ const cw = console.warn; console.warn = (...a) => { if (!String(a[0]).startsWith('GL')) R.warn.push(a.map(String).join(' ').slice(0, 160)); cw(...a); }; }
if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); }
const v = theForklift(); v.charge = 95; renderVehicles3D(); flRackDraw(); await wait(2500);
let stop = false, mood = '', ft = 0; const last = new Map(), T0 = performance.now(), sec = () => Math.round((performance.now() - T0) / 1000);
const pals = () => { const o = []; scene.traverse(q => { if (q.userData && q.userData.isPallet && q.name !== 'weldPallet') o.push(q); }); return o; };
const mon = (async () => { while (!stop) { await keloNextFrame(); const now = performance.now(), dt = ft ? now - ft : 16; ft = now;
  if (state.moodTitle !== mood) { mood = state.moodTitle; R.says.push(sec() + 's ' + mood); log(R.says[R.says.length - 1], '|', String(state.speechBubble).slice(0, 120)); }
  const m = vehicleMeshes[v.id], seen = new Set();
  for (const [k, o] of [['him', keloGroup], ['truck', m], ...pals().map(o => ['pallet', o])]) { o.updateWorldMatrix(true, false); const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), was = last.get(o); seen.add(o);
    if (!was) { if (k === 'pallet' && last.size > 2) { R.new.push([mood, 'in view', flSeen(o)]); log('NEW pallet', mood, flSeen(o)); } }
    else { const d = p.distanceTo(was) / U * 100; if (d > R.big[k]) R.big[k] = r2(d); if (d > Math.max(20, dt * 0.6)) { R.jumps.push([k, r2(d), Math.round(dt), mood]); log('JUMP', k, r2(d), Math.round(dt)); } } last.set(o, p); }
  for (const o of [...last.keys()]) if (!seen.has(o)) { last.delete(o); R.gone.push(mood); log('GONE', mood); } } })();
const free = async () => { for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(100); };
const at = () => ({ stack: weldSparesNow().length, out: flOwnPallets().map(o => [o.userData.rec.what, o.userData.rec.pd || o.userData.rec.build || '', r2(o.position.x - S.x), r2(o.position.z - S.z)].join(' ')), pallets: (state.workshop.pallets || []).map(q => [q.what, q.crate ? 'crate' : '', r2(q.x - S.x), r2(q.z - S.z)].join(' ')), rack: flRackState().map(q => q && q.what), drawn: pals().length });
const lim = (p, s) => Promise.race([p, wait(s * 1000).then(() => 'TIME ' + state.moodTitle)]);
R.s0 = at();
if (MODE === 'plane') { const bom = bomFromTemplate('ultralight'), p = { id: 'build-probe', target: 'plane', status: 'gathering', startedAt: Date.now(), bom, tests: {}, parcels: 0, site: null }; state.buildProjects = [p]; { const b = workshopAssemblyBay(1); p.site = { ...siteFor(p), x: b.x, z: b.z, inWorkshop: true, bay: 1 }; } const site = siteFor(p); R.site = [site.bay, site.inWorkshop]; placeAssemblyMesh(p); await wait(500);
  const sub = bom.subs.find(s => (s.weight || 0) >= FORKLIFT_PART_LB); R.sub = [sub.name, sub.weight]; R.r1 = await lim(forkliftCarryBuildParts(p, sub, (site.bay || 1) >= 3 ? forkliftHaulPlan : undefined), 600); sub.forked = true; R.s1 = at(); }
if (MODE === 'crate') { const T = WORKSHOP_SUPPLIES.tiPowder.ask, what = poCrateLabel(T); state.belongings.push({ name: T, category: 'material', at: Date.now() }); state.workshop.kept = { ...(state.workshop.kept || {}), [T.toLowerCase()]: 1 };
  flRackPallets.forEach((o, i) => { if (o && o.parent) o.parent.remove(o); flRackPallets[i] = null; }); state.workshop.rack = [{ what, name: T, crate: true, at: Date.now() }, null]; flRackDraw(); await wait(1500); for (let i = 0; i < 1500 && !(keloIsFree() && !state.isBusy && !indoorTrip.active); i++) await wait(100); R.s0 = at();
  const pd = wsHeavyPD('ebm').key; R.pd = pd; R.r0 = await lim(forkliftEmptyReady(what, pd), 300); R.s1 = at(); await free(); R.r1 = await lim(forkliftSupplyDelivery(pd, what, null), 500); R.s2 = at(); }
if (MODE === 'trigger') { const s = weldSetupState(); await wait(500); R.r0 = await lim(forkliftEmptyReady('machine parts', 'A1'), 300); await free(); R.r1 = await lim(forkliftSupplyDelivery('A1', 'machine parts', () => {}), 500); await free();
  while (weldSparesNow().length > 1) { const o = flStackTop(); weldRig.spares = weldSparesNow().filter(q => q !== o); o.parent.remove(o); s.pallets--; } await wait(300);   // (the stack made low)
  workshopState().log.unshift({ key: northBuildingPD().find(q => q.key === 'A1').machine, at: Date.now() + 5, ok: true }); R.s1 = at(); R.next = Boolean(flBackNext()); const t = sec(); for (let i = 0; i < 900 && !forkliftBusy; i++) await wait(100); R.waited = sec() - t; for (let i = 0; i < 5000 && (forkliftBusy || state.isPracticing); i++) await wait(100); R.s2 = at(); }
if (MODE === 'gates') { R.gate = []; let on = true; const L = NORTH_BUILDING.lift, G = wnBuilt.north;
  const g = (async () => { while (on) { await keloNextFrame(); G.updateMatrixWorld(true); const k = keloGroup.getWorldPosition(V()), y = k.y - G.position.y, x = k.x - G.position.x, z = k.z - G.position.z, gx = L.x + L.w / 2 + 0.1; if (Math.abs(x - gx) < 0.6 && Math.abs(z - L.z) < L.d / 2) { NORTH_BUILDING.floors.forEach((f, i) => { if (i && Math.abs(y - f) < 0.6) { const b = new THREE.Box3().setFromObject(G.userData.liftGates[i + 1].gate); R.gate.push([i + 1, r2(b.min.y - G.position.y - f), r2(x - gx)]); } }); } } })();
  const site = northBuildingSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z; await wait(500);
  R.r1 = await lim(runNorthBuildingVisit({ stops: [{ floor: 3, act: async () => { await wait(800); return true; } }, { floor: 1, act: async () => true }] }), 400); on = false; await g; const by = {}; R.gate.forEach(([f, y]) => { const q = by[f] = by[f] || [1e9, -1e9, 0]; q[0] = Math.min(q[0], y); q[1] = Math.max(q[1], y); q[2]++; }); R.gate = by; }
stop = true; await mon; R.jumps = R.jumps.slice(0, 12); R.battery = r2(v.charge); return R;
