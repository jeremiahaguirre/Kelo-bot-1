// The orchard's ends for the compact tractor alone and for a trailed sprayer 3.4 u wide: '.' clear, '#' not. DAY=130
const F = farmState(), v = farmMachineOf('compact'), L = FARM2_LAYOUT.orchard, say = s => console.log('~' + s);
const put = (xm, dm, h) => { const p = farmWorld(xm, dm); state.riding = v.id; state.ridingMode = 'land'; state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos }; state.botRotY = h; keloGroup.position.x = p.x; keloGroup.position.z = p.z; v.x = p.x; v.z = p.z; v.rotY = h - Math.PI / 2; };
state.isPracticing = true; F.hitch = { vid: v.id, impl: 'airblast' }; put(4.5, 98, Math.PI); renderVehicles3D(); farmRenderImplements(); await wait(20000);
const me = drvRiding(), T = farmTurnTool(me); say('me len ' + me.len.toFixed(2) + ' half ' + me.half.toFixed(2) + ' cx ' + (me.cx || 0).toFixed(2) + ' R ' + me.turnR.toFixed(2) + ' tool ' + JSON.stringify(T));
const orig = farmTurnTool; farmTurnTool = window.farmTurnTool = () => null; vsLookAt([farmWorld(5, 105), farmWorld(5, 130), farmWorld(5, 150), farmWorld(38, 105), farmWorld(38, 130), farmWorld(38, 150)], 24);
for (const [n, xs] of [['west', [1.5, 9]], ['east', [33, 42]]]) for (const h of [Math.PI, Math.PI / 2]) { say(n + ' heading ' + h.toFixed(1)); for (let dm = 97; dm < 162; dm += 0.875) { let r = dm.toFixed(1).padStart(6) + ' '; for (let xm = xs[0]; xm <= xs[1]; xm += 0.25) { farmClearCtx = null; const p = farmWorld(xm, dm); r += farmPathClear(me, [{ x: p.x, z: p.z, h }, { x: p.x, z: p.z, h }]) ? '.' : '#'; } say(r); } }
farmTurnTool = window.farmTurnTool = orig; return true;
