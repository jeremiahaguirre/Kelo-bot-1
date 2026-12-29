const v = state.vehicles.find(q => /helicopter/i.test(q.name)); state.isPracticing = true; __notes.push('heli at ' + v.x + ',' + v.z + ' r ' + (v.rotY || 0));
put(v.x, v.z); state.botRotY = (v.rotY || 0) + Math.PI / 2; state.riding = v.id; await wait(3000); state.riding = null; state.ridingMode = null; state.ridingSpeed = 1; await vehClimbOut(v); state.targetPos = { ...state.botPos };
{ const p = state.botPos, y = keloFloorAt(p.x, p.z); __notes.push('out at ' + p.x.toFixed(2) + ',' + p.z.toFixed(2) + ' room ' + solidRoom(solidAround(p.x, p.z, y, 1), p.x, p.z, y, 0.6).d.toFixed(2)); }
state.isPracticing = false; setInterval(() => { if (wayOut.on) __notes.push('WAITS ' + state.moodTitle + ' n ' + wayOut.n + ' outs ' + (wayOut.outs || 0)); }, 10000); return 'out';
