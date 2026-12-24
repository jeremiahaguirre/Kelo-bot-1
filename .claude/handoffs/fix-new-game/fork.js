// The big build's forklift: out of its charger to the pallet by the lane, on to the lighthouse, home again, over and over. For long.cjs, DAY=357
(async () => { const say = window.__say, out = [], pose = v => `${v.x.toFixed(2)},${v.z.toFixed(2)},${v.rotY.toFixed(2)} drawn ${vehicleMeshes[v.id].rotation.y.toFixed(2)}`; startProject = async () => false; await free(900);
  for (let i = 0; i < 4; i++) { const v = theForklift(); state.fullness = state.hydration = state.energy = 95; state.isPracticing = true; const n = drvLog.length;
    say(`ROUND ${i} from ${pose(v)}`); const a = await driveVehicle(v, { x: 10, z: -26.9 }, 'Driving the forklift to the pallet by the lane', { rotY: MEGA_PALLET.ry, stayIn: true }); say(`to the lane ${a} ${pose(v)} notes ${a === false ? JSON.stringify(drvLog.slice(-14)).slice(0, 900) : ''}`);
    if (a === false) { out.push('no way out'); break; }
    const b = await driveVehicle(v, { x: -44.4, z: -6.6 }, 'Carrying', { stayIn: true }); say(`to the site ${b} ${pose(v)}`); await forkliftGetOff(v); state.isPracticing = false; await free(60);
    const c = await forkliftBringHome(v); say(`home ${c} ${pose(v)} plugged ${v.plugged}`); out.push([a, b, c]); await free(60); }
  return out; })()
