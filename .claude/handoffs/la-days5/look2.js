// The two from far (the light model), just before and after they change, and sitting
if (!await enter(false)) return 'never in LA'; await until(() => laWorld.crowd && laWorld.crowd.ready, 120); const W = laWorld; await wait(6000); let v9 = null, n9 = 0; const RW9 = renderWorld;
renderWorld = () => { if (!window.__pic || !v9) return RW9(); n9++; const p = camera.position.clone(), q = camera.quaternion.clone(), f = camera.fov; camera.fov = v9[6] || 40; camera.updateProjectionMatrix(); camera.position.set(v9[0] + LA_ORIGIN.x, v9[1], v9[2] + LA_ORIGIN.z); camera.lookAt(v9[3] + LA_ORIGIN.x, v9[4], v9[5] + LA_ORIGIN.z); camera.updateMatrixWorld(true); RW9(); camera.position.copy(p); camera.quaternion.copy(q); camera.fov = f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
const shoot = async (name, w) => { v9 = w; state.moodTitle = name; const n = n9; for (let i = 0; i < 80 && n9 < n + 1; i++) await wait(100); await wait(150); };
const d = W.places.foodStalls ? W.places.foodStalls.door : Object.values(W.places)[3].door, y = d.y || LA_CURB, at = { x: d.x + 9, z: d.z + 4 }; Object.assign(indoorTrip.pos, { x: at.x + LA_ORIGIN.x + 3.5, z: at.z + LA_ORIGIN.z - 3, y });
const P = [W.crowd.people.find(p => p.src ? p.src.file === 'woman-a' : false) || W.crowd.people[0], W.crowd.people.find(p => p.src ? p.src.file === 'man-a' : false) || W.crowd.people[1]];
N('SUM people', P.map(p => p.root.children[0].name).join(' '), 'close at once', typeof LA_PEOPLE_CLOSE === 'undefined' ? 'today' : LA_PEOPLE_CLOSE.now); let walk = false;
const T0 = laCrowdTick; laCrowdTick = (w, dt) => { P.forEach((p, i) => { p.idleOnly = true; p.fixed = true; p.pos = { x: at.x + (i ? 1.0 : -1.0), y, z: at.z }; p.root.position.set(p.pos.x, y, p.pos.z); p.root.rotation.y = walk ? 0.9 : i ? -0.12 : 0.12; p.walking = false; p.walk.weight = walk ? 1 : 0; p.idle.weight = walk ? 0 : 1; p.w = walk ? 1 : 0; }); T0(w, dt); };
await wait(1500); const c = [at.x, y, at.z];
for (const d of [15, 19, 30]) await shoot('from ' + d + ' u', [c[0] + 0.4, y + 2.1, c[2] + d, c[0], y + 1.45, c[2], 220 / d]);
const T1 = laCrowdTick; laCrowdTick = (w, dt) => { P.forEach(p => { p.sit.play(); }); T1(w, dt); P.forEach(p => { p.root.rotation.y = 0.5; p.sit.weight = 1; p.idle.weight = p.walk.weight = 0; }); }; await wait(1200);
await shoot('sitting', [c[0] + 0.4, y + 2.1, c[2] + 6.2, c[0], y + 1.2, c[2], 34]); await shoot('sitting, from the side', [c[0] + 5, y + 2.1, c[2] + 3.2, c[0], y + 1.0, c[2], 30]);
await wait(1000); window.__over = true; return 'done';
