#!/bin/bash
export J=rig PREP=quarry JMAX=${JMAX:-260}
export RUN='await (async () => { state.isPracticing = true; try { const ex = state.vehicles.find(v => /KX308/.test(v.name)), ll = state.vehicles.find(v => v.kind === "lowloader"); Object.assign(ll, { x: -217.4, z: -244.8, rotY: 0, trailerYaw: 0 }); Object.assign(ex, { x: -244.7, z: -244.5, rotY: 0 }); const u = vehicleMeshes[ll.id].userData; u.llAxle = null; u.llArtic = 0; renderVehicles3D(); await wait(1500); __put(-216, -249); return await llRigHome(ll); } finally { state.isPracticing = false; } })()'
exec /tmp/claude-0/s/762956306477/scratchpad/t/q.sh $1 ${P:-2}
