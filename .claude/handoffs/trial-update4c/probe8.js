// the big tractor and the small one home from the valley's side of the gate, alone: short plays
const home = k => ({ prep: 'farm', run: `(async () => { const v = state.vehicles.find(q=>q.kind==='${k}'); v.x=280; v.z=-24; v.rotY=0; renderVehicles3D(); __put(284,-30); await wait(500); const r = await returnVehicleHome(v); return r + ' at ' + v.x.toFixed(1)+','+v.z.toFixed(1); })()` });
module.exports = { 'probe8 big': home('farmbigtractor'), 'probe8 small': home('farmcompact') };
