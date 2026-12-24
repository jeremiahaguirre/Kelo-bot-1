// KEY on the VEH, from (XM, DM) facing HH back to its place, then parked. DAY=140
const F = farmState(), key = 'KEY', v = farmMachineOf('VEH'), out = [];
const put = (x, z, h) => { state.riding = v.id; state.ridingMode = 'land'; state.botPos = { x, z }; state.targetPos = { x, z }; state.botRotY = h; keloGroup.position.x = x; keloGroup.position.z = z; v.x = x; v.z = z; v.rotY = h - Math.PI / 2; };
state.isPracticing = true; F.hitch = { vid: v.id, impl: key }; { const p = farmWorld(XM, DM); put(p.x, p.z, HH); } renderVehicles3D(); farmRenderImplements(); await wait(30000);
const r = await farmUnhitch(); out.push(r === undefined ? 'down' : r); out.push(await farmPark(v)); state.isPracticing = false; return out.join();
