const base = (rx, rz, rr, ex, ez, er, load) => `const ex = state.vehicles.find(q => q.kind === 'excavator'), ll = state.vehicles.find(q => q.kind === 'lowloader'); Object.assign(ll, { x: ${rx}, z: ${rz}, rotY: ${rr}, load: null }); delete vehicleMeshes[ll.id].userData.llAxle; delete ex.llHaul; Object.assign(ex, { x: ${ex}, z: ${ez}, rotY: ${er} }); renderVehicles3D(); await wait(1500);`;
module.exports = {
  // the excavator from where the low-loader let it down to its bay in the row, on its own tracks
  'ex:park': { run: `(async () => { ${base(73.2, -148, 0, 44.71, -150.31, 0)} __put(54, -153); await wait(2500); const r = await driveVehicle(ex, { x: 80.65, z: -164 }, 'Parking the excavator', { ownPower: true }); return r + ' ' + ex.x.toFixed(1) + ',' + ex.z.toFixed(1); })()` },
};
