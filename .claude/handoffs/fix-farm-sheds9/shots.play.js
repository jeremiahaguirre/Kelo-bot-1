// {"key":"shed","shots":[["name",hour,[x,y,z],[tx,ty,tz],fov]],"him":[x,z],PREJS in the environment: js before the first}: still pictures, metres in the building's own frame (OUT, W, HH, LEVEL)
H.hold(); const hourTo = h => { const cal = ensureCalendar(); cal.startDayOfYear = arg.doy || 172; cal.epoch = Date.now() - ((h - cal.startHour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }; hourTo(arg.shots[0][1]);
{ const F = farmState(); F.owned.mill = F.owned.rollermill = true; } H.farm(); state.isPracticing = state.isBusy = false; const at = (x, z) => farmInAt(arg.key, x, z), him = arg.him || [0, 12]; { const q = at(...him); state.botPos = { ...q }; state.targetPos = { ...q }; if (arg.face !== undefined) state.botRotY = arg.face; }
await H.go(4000); await H.until(() => !farmGateRt.busy, 90000); if (arg.store) { for (const k in arg.store) farm2StoreAdd(k, arg.store[k]); }
/*PRE*/
let s = null; const E = new THREE.Vector3(), T = new THREE.Vector3(), V = (p, o) => { const q = at(p[0], p[2]); return o.set(q.x, farmBuildingMeshes[arg.key].position.y + 0.25 + p[1] * FARM_U, q.z); };
exploreCameraUpdate = () => { if (!s) return false; V(s[2], E); V(s[3], T); camera.position.copy(E); camera.fov = s[4] || 60; camera.near = 0.25; camera.updateProjectionMatrix(); controls.target.copy(T); camera.lookAt(T); camera.updateMatrixWorld(true); return true; };
H.free = false; const out = []; let hour = null;
const all = async shots => { out.length = 0; for (s of shots) { if (hour !== s[1]) { hour = s[1]; hourTo(hour); } window.__draw = false; await H.go(arg.settle || 2500); window.__draw = true; if (typeof SKY_STATE !== 'undefined') SKY_STATE.envKey = ''; updateEnvironment(); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; H.rw(); await H.go(42); H.rw(); await __save(s[0] + '.jpg', renderer.domElement.toDataURL('image/jpeg', 0.92)); const i = renderer.info.render; out.push(s[0] + ' calls ' + i.calls + ' tris ' + i.triangles); } return out.join('\n'); };
window.SHOTS = all;   // (for the REPL of play.cjs)
return await all(arg.shots);
