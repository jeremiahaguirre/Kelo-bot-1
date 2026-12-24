// He rides the e-scooter to the Workshop (w) or the north building (n), goes in, a moment's work, out again and 6 u away: d0 to d3, three starts each
const play = async ({ step, arg, wait, free, S }) => {
  readyToOperate = () => true; getStuckInSnow = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {};
  state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() }); state.knowHow = Object.assign(state.knowHow || {}, { scooter: { at: 1 } });
  const f2 = n => +n.toFixed(2), sc = findScooter() || ensureKeloScooter(); renderVehicles3D(); scooterPushTriedAt = Date.now() + 1e9; await wait(20000); await free();
  if (!wsGroup) buildWorkshop3D(); await wait(1000);
  for (const [w, x, z, r] of arg.from) { await free(); S.step = 'setup'; Object.assign(sc, { x, z, rotY: r, plugged: false, charge: 95, fuel: 95, wear: 0, broken: null }); renderVehicles3D(); const m = vehicleMeshes[sc.id]; m.position.x = x; m.position.z = z; m.rotation.y = r; { const b = boardingSpot(sc); state.botPos = { ...b }; state.targetPos = { ...b }; } await wait(1500); solid.gave = null; const h0 = solid.held;
    await step(`${w} from ${x},${z}`, async () => { const t = performance.now(); let in1 = 0; const r = await (w === 'w' ? runWorkshopVisit : runNorthBuildingVisit)({ stops: [{ act: async ctx => { in1 = performance.now(); await ctx.wait(1500); return true; } }] });
      const B = w === 'w' ? WORKSHOP_SITE : NORTH_BUILDING, out = { ...state.botPos }; const away = { x: out.x + (arg.away || 0), z: out.z + 7 }; state.targetPos = away; const ok = await waitForArrival(40000);
      return `${r && r[0] === true && !solid.gave ? 'in and out' : 'false:'} ${JSON.stringify(r)} ${((performance.now() - t) / 1000).toFixed(1)} s, scooter at ${f2(sc.x - B.x)},${f2(sc.z - B.z)},${f2(sc.rotY)} from the middle, out at ${f2(out.x - B.x)},${f2(out.z - B.z)}, held ${solid.held - h0} frames, gave ${JSON.stringify(solid.gave)}, walked off ${ok}`; }, 400000); }
};
const F = [['w', 21.4, 8.6, 0], ['w', 30, -30, 1], ['w', 90, 10, 3], ['w', 62, 22, 2], ['w', 20, -5, 0.5], ['w', 100, -20, 3], ['w', 45, 18, 1.5], ['w', 75, 14, 3], ['n', 21.4, 8.6, 0], ['n', 90, 10, 3], ['n', 30, -30, 1], ['n', 62, 22, 2]];
for (let k = 0; k < 4; k++) module.exports['d' + k] = { play, arg: { from: F.slice(k * 3, k * 3 + 3) }, extra: true, max: 900, game: 1500 };
