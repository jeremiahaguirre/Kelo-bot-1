// The orchard sprayed, LEFT alleys to go, the sprayer on the tractor already. DAY=130
const F = farmState(), v = farmMachineOf('compact'), f = farm2OrchardField(), n = farmStrips(f, 'orchardspray'), order = [...Array(n).keys()].sort((p, q) => (p % 2) - (q % 2) || (p % 2 ? q - p : p - q)), skip = order.slice(FROM, TO);
f.op = { key: 'orchardspray', at: Date.now(), n, done: Array.from({ length: n }, (_, i) => (skip.includes(i) ? 0 : 1)) };
const put = (xm, dm, h) => { const p = farmWorld(xm, dm); state.riding = v.id; state.ridingMode = 'land'; state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos }; state.botRotY = h; keloGroup.position.x = p.x; keloGroup.position.z = p.z; v.x = p.x; v.z = p.z; v.rotY = h - Math.PI / 2; };
state.isPracticing = true; F.hitch = { vid: v.id, impl: 'airblast' }; put(START); renderVehicles3D(); farmRenderImplements(); await wait(25000);
let most = 0; const on = setInterval(() => { const m = farmImplMeshes.airblast, o = Math.abs(manWrap(m.rotation.y + Math.PI / 2 - (state.botRotY || 0))); most = Math.max(most, o); }, 100);
const r = await farm2Pass(f, 'orchardspray'); clearInterval(on); state.isPracticing = false; return JSON.stringify(r) + ' most folded ' + most.toFixed(2) + ' rad, ' + (F.hitch ? 'still on' : 'set down');
