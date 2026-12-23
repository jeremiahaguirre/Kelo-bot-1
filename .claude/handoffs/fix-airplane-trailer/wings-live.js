// OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs .claude/handoffs/fix-airplane-trailer/wings-live.js 8961 : a wing off by the crane, then on again; pictures
const wait = ms => new Promise(r => setTimeout(r, ms)), log = [], shots = {}, t0 = performance.now();
const drawWorld = renderWorld; renderWorld = () => {};   // (only the pictures are drawn: his clock runs a tenth of a second a frame at most)
readyToOperate = () => true; decideNextAction = async () => {}; checkSnowStuck = () => {}; scheduleReturnHome = () => {};
pilotTrained = () => true; state.knowHow = Object.assign(state.knowHow || {}, { airplane: { at: 1 } }); buildWorkshop3D();
const bom = bomFromTemplate('ultralight'); bom.subs.forEach(s => { s.built = true; (s.steps || []).forEach(q => { q.done = true; }); });
const p = { id: 'plane-live', bom, status: 'complete', progress: {}, fuelGal: 10, createdAt: 1 }; (state.buildProjects = state.buildProjects || []).push(p); siteFor(p); for (let i = 0; i < 150 && !keloIsFree(); i++) await wait(200); for (let i = 0; i < 40 && !planeTripV(); i++) { log.push(String(finishBuild(p.id))); await wait(500); }
const v = planeTripV(); renderVehicles3D(); for (let i = 0; i < 100 && !(planeRoot(v) && planeRoot(v).userData.glbModel); i++) { renderVehicles3D(); await wait(100); }
for (let i = 0; i < 100 && !keloIsFree(); i++) await wait(200);
const root = planeRoot(v); log.push(['plane', v.x, v.z, +(v.rotY || 0).toFixed(2), root && root.userData.glbModel, 'free', keloIsFree()]);
state.isPracticing = true;
const shot = (k, from, to) => { const c = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 400); c.position.set(...from); c.lookAt(...to); const w = renderer.domElement.width, h = renderer.domElement.height; renderer.render(scene, c); shots[k] = renderer.domElement.toDataURL(); };
const bad = []; let last = null, jump = 0;
const watch = setInterval(() => { const w = root.userData.wings.L, q = w.getWorldPosition(new THREE.Vector3()); if (last && planeCrane.wing) jump = Math.max(jump, q.distanceTo(last)); last = q; }, 30);
let n = 0; const film = setInterval(() => { if (planeCrane.wing && n < 7) shot('off' + n++, [v.x + 12, 6, v.z + 15], [v.x + 2, 2.4, v.z]); }, 12000);
log.push(['off', await planeWingOff('ws', 'L'), planeCrane.gaps, state.planeTrip.wings, Math.round((performance.now() - t0) / 1000), state.speechBubble]); clearInterval(film);
shot('stand', [v.x + 13, 4, v.z + 13], [v.x + 4, 1.6, v.z + 1]);
log.push(['on', await planeWingFit('ws', 'L'), planeCrane.gaps, state.planeTrip.wings, Math.round((performance.now() - t0) / 1000), state.speechBubble]);
shot('on', [v.x + 12, 5, v.z + 13], [v.x + 2, 2, v.z]); clearInterval(watch);
state.isPracticing = false; return { log, jump: +jump.toFixed(2), shots };
