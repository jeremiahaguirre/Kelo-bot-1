// OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs <this file, HALL and SIDE replaced by ws|north and L|R> 8961 : a wing off by the crane, then on again; pictures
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
  state.isPracticing = true;
  const shot = (k, from, to) => { const c = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 400); c.position.set(...from); c.lookAt(...to); renderer.render(scene, c); shots[`${H}-${S}-${k}`] = renderer.domElement.toDataURL(); };
  const at = k => shot(k, [v.x + sgn * 9.5, 4.6, v.z + o * 6.5], [v.x + sgn * 2.5, 2.2, v.z]);
  let last = null, jump = [0], him = [0], hl = null;
  const each = () => { const w = root.userData.wings[S].getWorldPosition(new THREE.Vector3()); if (last && planeCrane.wing) { const d = w.distanceTo(last); if (d > jump[0]) jump = [+d.toFixed(2), sec(), state.speechBubble]; } last = w; const b = { ...state.botPos }; if (hl) { const d = Math.hypot(b.x - hl.x, b.z - hl.z); if (d > him[0]) him = [+d.toFixed(2), sec(), state.speechBubble]; } hl = b; if (!done) requestAnimationFrame(each); };
  let done = false, n = 0, was = ''; each();
  const film = setInterval(() => { const k = state.speechBubble; if (planeCrane.wing && n < 16 && k !== was) { was = k; setTimeout(() => at('s' + String(n++).padStart(2, '0')), 2600); } else if (planeCrane.wing && n < 16 && /Up she|Slings round/.test(k) && Math.random() < 0.12) at('s' + String(n++).padStart(2, '0')); }, 1000);
  log.push(['off', await planeWingOff(H, S), planeCrane.gaps, { ...state.planeTrip.wings }, sec(), state.speechBubble]); at('stand');
  log.push(['on', await planeWingFit(H, S), planeCrane.gaps, { ...state.planeTrip.wings }, sec(), state.speechBubble]); at('zz-on'); clearInterval(film); done = true; await planeReturnCrane();
  log.push({ jump, him, others: (state.vehicles || []).filter(q => vehicleMeshes[q.id]).map(q => [q.name.slice(0, 18), +q.x.toFixed(1), +q.z.toFixed(1), +vehicleMeshes[q.id].getWorldPosition(new THREE.Vector3()).y.toFixed(3), +keloFloorAt(q.x, q.z).toFixed(3)]), busy: state.isPracticing, holds: keloHolds.size }); state.isPracticing = false;
});
await holder(); return { log, shots };
