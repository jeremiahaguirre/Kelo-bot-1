// The one measure of getting in and out, every vehicle (scripts/solid-page.js cabStart / cabFrame / cabEnd: every touch counts, what is allowed is named there).
//   EXTRA=scripts/solid-cabs.cjs node <solid-high.cjs> cab0,...,cab7 out.json     ONLY='name|name' ... one    SKIN=<id>    then scripts/solid-cabs-table.cjs
const NAMES = ['A pickup truck', 'A combine harvester', 'A 180 hp row-crop tractor with 3-point hitch and PTO', 'A 450 hp four-wheel-drive articulated tractor', 'A 55 hp compact utility tractor with front loader and 3-point hitch', 'A grain truck', 'A dump truck', 'A concrete mixer truck', 'A heavy wrecker tow truck', 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer', 'A KX308 excavator', 'A bulldozer', 'A motor grader with a 14 ft moldboard', 'A tracked asphalt paver with a heated screed', 'A single-drum vibratory soil compactor', 'A tandem vibratory asphalt roller', 'A helicopter', 'A snowmobile', 'A mountain bike', 'An electric scooter', 'A go-kart', 'A tracked jaw crusher', 'A tracked screening plant', 'A forklift'];
const play = async ({ step, arg, wait, free, own, S }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {};
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = state.knowHow || {};
  const REG = async n => { let v = state.vehicles.find(o => o.name === n); if (!v) { state.toolInventory.push(n); v = registerVehicle(n); } const r = knowHowRule(n); if (r) state.knowHow[r.key] = { at: 1 }; renderVehicles3D(); for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100); v.fuel = 100; return v; };
  await free(); if (arg.skin && typeof wearSkin === 'function') { await wearSkin(arg.skin); await wait(3000); }
  for (const name of arg.names) { await step(name, () => own(async () => {
    const v = await REG(name); await wait(1500); Object.assign(v, { x: arg.at[0], z: arg.at[1], rotY: arg.at[2] }); renderVehicles3D(); for (let i = 0; i < 60; i++) { let ok = 0; vehicleMeshes[v.id].traverse(o => { if (o.userData.vglb) ok = 1; }); if (ok) break; await wait(200); } await wait(800);
    state.riding = null; const b0 = boardingSpot(v); for (let i = 0; i < 4; i++) { state.botPos = { ...b0 }; state.targetPos = { ...b0 }; keloGroup.position.x = b0.x; keloGroup.position.z = b0.z; await wait(600); if (Math.hypot(state.botPos.x - b0.x, state.botPos.z - b0.z) < 0.5) break; }
    const a = Math.atan2(b0.x - v.x, b0.z - v.z); await wnWalk({ x: b0.x + Math.sin(a) * 3.5, z: b0.z + Math.cos(a) * 3.5 }); await wait(500);
    S.cabStart(v); await wnWalk({ ...boardingSpot(v) }); const t0 = S.cab.t, w = await wnBoard(v); const t1 = S.cab.t; await wait(3500); const t2 = S.cab.t; await wnPark(v); const t3 = S.cab.t; await wait(3000); const r = S.cabEnd(); r.ok = w; r.sIn = t1 - t0; r.sOut = t3 - t2;
    state.vehicles = state.vehicles.filter(q => q !== v); renderVehicles3D(); await wait(300); return 'CAB' + JSON.stringify(r) + 'BAC'; }), 90000); await free(); }
};
const at = (process.env.AT || '63.5,-44,1.776').split(',').map(Number), make = names => ({ game: 900, arg: { names, at, skin: process.env.SKIN || '' }, play });
const G = []; NAMES.forEach((n, i) => (G[i % 8] = G[i % 8] || []).push(n)); G.forEach((g, i) => { exports['cab' + i] = make(g); });
if (process.env.ONLY) exports.one = make(process.env.ONLY.split('|'));
exports.NAMES = NAMES;
