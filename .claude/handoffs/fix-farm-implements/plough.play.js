// OUT=<pics> S=<folder with farm.json> LEVEL=high STEP=50 node .claude/handoffs/fix-farm-sheds3/play.cjs _site <this>   parked, on the hitch, at work; {"w":960,"h":540} the picture's size
H.hold(); H.free = false; SKY_STATE.envKey = ''; farmFieldWorkable = () => ({ ok: true });
let n = 0; const F = farmState(), log = {}, shot = async (name, c, t) => {
  window.__draw = true; SKY_STATE.envKey = ''; updateEnvironment(); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
  const old = [camera.position.clone(), camera.quaternion.clone()], set = () => { camera.position.set(...c); camera.lookAt(...t); camera.updateMatrixWorld(true); }; set();
  for (let i = 0; i < 3; i++) { set(); renderer.render(scene, camera); await C.go(40); } set(); renderer.render(scene, camera); await __save(String(++n).padStart(2, '0') + name + '.jpg', renderer.domElement.toDataURL('image/jpeg', 0.9)); window.__draw = false; camera.position.copy(old[0]); camera.quaternion.copy(old[1]); };
const near = async (name, o, a, b) => { const p = m => { const q = o.localToWorld(new THREE.Vector3(...m).multiplyScalar(1.6)); return [q.x, q.y, q.z]; }; o.updateMatrixWorld(true); await shot(name, p(a), p(b)); };
{ const cal = ensureCalendar(); cal.startDayOfYear = 172; cal.epoch = Date.now() - ((11 - cal.startHour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }
const m = () => farmImplMeshes.plough, v = farmMachineOf('bigtractor') || farmMachineOf('tractor'); log.kind = v.kind;
await H.until(() => m() && m().userData.nodes && farmLinkParts(vehicleMeshes[v.id]), 60000); log.nodes = Object.keys(m().userData.nodes || {}).length; log.controls = Object.keys(farmLinkParts(vehicleMeshes[v.id]) || {}).filter(k => /link/.test(k));
state.botPos = { x: m().position.x + 14, z: m().position.z + 9 }; state.targetPos = { ...state.botPos }; await H.go(2500);
await near('parked', m(), [3.6, 2.3, 4.6], [-2, .4, 0]);
const f = F.fields.find(q => q.use !== 'orchard'); f.soil = 'stubble'; f.crop = null; f.op = null; F.hitch = { vid: v.id, impl: 'plough' };
const z = farmStripZ(f, farmStrips(f, 'plough'), 0), dir = farmSite().id === 'west' ? -1 : 1, x = dir > 0 ? f.x0 + 2 : f.x1 - 2; v.x = x; v.z = z; v.rotY = dir > 0 ? 0 : Math.PI; const type = vehicleTypeFor(v.name); state.riding = v.id; state.ridingSpeed = type.speed; state.ridingMode = type.mode; state.botPos = { x, z }; state.targetPos = { x, z }; state.botRotY = dir * Math.PI / 2; renderVehicles3D(); await H.go(1500);
await near('hitched', m(), [-1.6, 2.1, -2.3], [.2, .75, 0]); { const C = farmLinkParts(vehicleMeshes[v.id]), L = FARM_LINKS[v.kind], end = (o, l) => o.localToWorld(new THREE.Vector3(-l, 0, 0)), pin = y => m().localToWorld(new THREE.Vector3(0, y * 1.6, 0)); vehicleMeshes[v.id].updateMatrixWorld(true); log.gapLowCm = +(end(C.link_low, L.long).distanceTo(pin(.62)) / .016).toFixed(1); log.gapTopCm = +(end(C.link_top, L.top).distanceTo(pin(1.305)) / .016).toFixed(1); }
state.riding = null; state.riding = v.id; H.start(() => farmWorkField(f, 'plough'));
await H.until(() => farmImplState.working && f.op && f.op.prog > 0.25 || !H.running(), 400000); log.prog = f.op && f.op.prog; log.rise = m().userData.rise; log.result = H.result(); log.said = state.moodTitle;
await near('work3q', m(), [-8.5, 3.0, 5.5], [-1.5, .4, 0]); await near('boards', m(), [-2.4, 1.3, 3.2], [-2.2, .1, .4]); await near('behind', m(), [-10, 2.6, -.5], [0, .6, 0]);
return log;
