// his hands and his room at the pins from spots on the step stool; OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs <this file, HALL and SIDE replaced by ws|north and L|R> 8961 : a wing off by the crane, then on again; pictures
const H = 'HALL', S = 'SIDE', wait = ms => new Promise(r => setTimeout(r, ms)), log = [], shots = {}, t0 = performance.now(), sec = () => Math.round((performance.now() - t0) / 1000);
renderWorld = () => {};   // (only the pictures are drawn: his clock runs a tenth of a second a frame at most)
readyToOperate = () => true; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; noticeNewPlaces = async () => {}; browseInternet = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
pilotTrained = () => true; state.knowHow = Object.assign(state.knowHow || {}, { airplane: { at: 1 } }); buildWorkshop3D();
const bom = bomFromTemplate('ultralight'); bom.subs.forEach(s => { s.built = true; (s.steps || []).forEach(q => { q.done = true; }); });
const p = { id: 'plane-live', bom, status: 'complete', progress: {}, fuelGal: 10, createdAt: 1 }; (state.buildProjects = state.buildProjects || []).push(p); siteFor(p);
const free = () => keloIsFree() && !keloHolds.size && !state.isWalking; for (let i = 0; i < 400 && !free(); i++) await wait(200); for (let i = 0; i < 40 && !planeTripV(); i++) { finishBuild(p.id); await wait(500); }
const v = planeTripV(); if (H === 'north') { v.x = PLANE_HALLS.north.lane(); v.z = -129; v.rotY = Math.PI / 2; state.botPos = { x: v.x, z: -150 }; state.targetPos = { ...state.botPos }; }
for (let i = 0; i < 100 && !(planeRoot(v) && planeRoot(v).userData.glbModel); i++) { renderVehicles3D(); await wait(100); }
for (let i = 0; i < 200 && !free(); i++) await wait(200);
if (!free()) return { log: ['NOT FREE', state.moodTitle, state.speechBubble, [...keloHolds].map(h => h.name)] };
const root = planeRoot(v), sgn = (S === 'L' ? 1 : -1) * (H === 'ws' ? 1 : -1), o = PLANE_HALLS[H].out; log.push(['plane', v.x, v.z, +(v.rotY || 0).toFixed(2), Boolean(root && root.userData.glbModel), 'free', free(), sec()]);

const whoCarries = setCarriedObject; setCarriedObject = function (o, ...a) { if (o) log.push(['CARRY', sec(), o.userData.itemName || o.name, new Error().stack.split('\n').slice(2, 6).map(l => l.trim().split(' ')[1]).join(' < ')]); return whoCarries(o, ...a); };
const holder = keloHeldRun('live run', async () => {
  state.isPracticing = true; const s = planeStool(H), z = S === 'L' ? -1 : 1, rc = new THREE.Raycaster(), T = [];
  const meshes = []; root.traverse(m => { if (m.isMesh && m.visible) meshes.push(m); });
  for (const i of [1, 2, 3, 4]) log.push(['pin', i, root.worldToLocal(planePinAt(planePin(root, S, i))).toArray().map(v => +v.toFixed(3))]);
  const room = () => { const p = keloGroup.position, o = {}; for (const [k, h] of [['shin', 0.35], ['hip', 0.9], ['chest', 1.2], ['head', 1.5]]) { let m = 9; for (let a = 0; a < 16; a++) { rc.set(new THREE.Vector3(p.x, p.y + h * 1.6, p.z), new THREE.Vector3(Math.cos(a * Math.PI / 8), 0, Math.sin(a * Math.PI / 8))); rc.far = 1; const q = rc.intersectObjects(meshes, false)[0]; if (q) m = Math.min(m, q.distance / 1.6); } o[k] = +m.toFixed(2); } rc.set(new THREE.Vector3(p.x, p.y + 1.45 * 1.6, p.z), new THREE.Vector3(0, 1, 0)); rc.far = 2; const u = rc.intersectObjects(meshes, false)[0]; o.over = u ? +(u.distance / 1.6 + 1.45).toFixed(2) : null; return o; };
  const see = k => { const e = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400), g = keloGroup.position, sd = (S === 'L' ? 1 : -1) * (H === 'ws' ? 1 : -1); e.position.set(g.x + sd * 3.6, g.y + 2.2, g.z + PLANE_HALLS[H].out * (k === 'front' ? 2.6 : -2.8)); e.lookAt(g.x, g.y + 1.5, g.z); renderer.render(scene, e); shots['spot-' + k] = renderer.domElement.toDataURL(); };
  const was = planeWorkAt; let k = 0; planeWorkAt = async function (spot, at, ms, say, low, during) { const n = ++k; setTimeout(() => {}, 0); const ok = await was(spot, at, ms, say, low, q => { if (q > 0.6 && !shots['spot-' + n + 'x']) { shots['spot-' + n + 'x'] = 1; see(say && /Front spar/.test(say) ? 'front' : String(n)); } if (during) during(q); }); T.push([say, 'off spot', +(Math.hypot(keloGroup.position.x - spot.x, keloGroup.position.z - spot.z) / 1.6).toFixed(2), planeCrane.gap && +planeCrane.gap.toFixed(3), 'root', +((keloGroup.position.y - s.home.y) / 1.6).toFixed(3), JSON.stringify(room()), 'holds', [...keloHolds].map(h => h.name).join(), carriedObject ? carriedObject.userData.itemName || carriedObject.name || 'thing' : '-', state.moodTitle, 'ry', +keloGroup.rotation.y.toFixed(2), +state.botRotY.toFixed(2), planeCrane.turned, state.isWalking, 'W', keloIK.reachWL, keloIK.reachWR, state.microPose, keloAnim.mode]); planeCrane.turned = null; return ok; };
  const headTop = () => +((new THREE.Box3().setFromObject(keloHead).max.y - s.home.y) / 1.6).toFixed(3); T.push(['head', headTop(), 'airplane y', +root.getWorldPosition(new THREE.Vector3()).y.toFixed(3), 'floor', +keloFloorAt(v.x + 3, v.z).toFixed(3), 'stool', s.home.y]);
  const ok = await planePins(root, S, false, H); T.push([ok, planeCrane.gaps, sec()]); await planeStoolHome(H); T.push(['stool home', Math.hypot(s.g.position.x - s.home.x, s.g.position.z - s.home.z).toFixed(2), s.held]);
  for (const q in shots) if (shots[q] === 1) delete shots[q];
  log.push(...T); state.isPracticing = false;
});
await holder(); return { log, shots };
