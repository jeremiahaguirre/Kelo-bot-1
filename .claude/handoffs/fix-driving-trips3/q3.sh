#!/bin/bash
# q3.sh <list>: the quarry haul from the rig loaded
export J=quarry:shift PREP=quarry JMAX=${JMAX:-600}
export RUN='await (async () => { state.isPracticing = true; try { const ex = state.vehicles.find(v => /KX308/.test(v.name)), ll = state.vehicles.find(v => v.kind === "lowloader"); Object.assign(ll, { x: 103.2, z: -76.3, rotY: -Math.PI / 2, trailerYaw: 0, load: ex.id }); Object.assign(ex, { x: 103.2, z: -86, rotY: -Math.PI / 2, llHaul: { onLowloader: ll.id, tied: true } }); renderVehicles3D(); await wait(1500); __put(106, -72); quarryState().shiftWork = { blasted: true }; return await quarryShift(); } finally { state.isPracticing = false; } })()'
exec /tmp/claude-0/s/762956306477/scratchpad/t/q.sh $1 ${P:-2}
