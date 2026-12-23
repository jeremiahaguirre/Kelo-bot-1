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

const top = o => { const b = new THREE.Box3().setFromObject(o); return +((b.max.y - keloGroup.position.y) / 1.6).toFixed(3); };
const parts = []; keloGroup.traverse(o => { if (o.isMesh && o.visible) { const b = new THREE.Box3().setFromObject(o); parts.push([+((b.max.y - keloGroup.position.y) / 1.6).toFixed(2), o.name || (o.parent && o.parent.name)]); } });
log.push(parts.sort((a, b) => b[0] - a[0]).slice(0, 8));
const pinP = i => planePinAt(planePin(root, 'L', i));
for (const [i, x, z, low] of [[2, -0.70, 0.62], [2, -0.45, 0.75], [2, -0.25, 0.80], [2, -0.45, 0.60], [1, 0.98, 0.60], [1, 0.25, 0.75], [1, 0.95, 0.52], [3, -0.40, 0.74, 1], [3, -0.45, 0.66, 1]]) { const ok = await planeWorkAt(planeSpot(root, x, -z), () => pinP(i), 500, null, Boolean(low)); log.push([i, x, z, ok, planeCrane.gap && +planeCrane.gap.toFixed(3)]); }
state.isPracticing = false; return { log };
