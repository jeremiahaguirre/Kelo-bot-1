// Pictures for Jeremiah's sheet of the backlot: for each of SHOW ([role, 'water1', from which side close]) the front from the street with him at work, then close by. OLD = true: an older build, the front alone, twice
if (!await enter(false)) return 'never in LA'; await wait(500); await near('backlot'); const W = laWorld, RW9 = renderWorld, h = indoorTrip.pos, k9 = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; let view = null, n9 = 0;
renderWorld = () => { if (!window.__pic) return RW9(); if (!view) return; n9++; const [a, b, f9] = view; k9.p.copy(camera.position); k9.q.copy(camera.quaternion); const f = camera.fov; camera.fov = f9; camera.updateProjectionMatrix(); camera.position.copy(a); camera.lookAt(b); camera.updateMatrixWorld(true); RW9(); camera.position.copy(k9.p); camera.quaternion.copy(k9.q); camera.fov = f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
const taken = async v => { view = v; await wait(200); const n = n9; for (let i = 0; i < 100 && n9 === n; i++) await wait(100); view = null; };
for (const [id, k, side = 1] of SHOW) {
  const role = LA_ROLES.find(r => r.id === id), F = W.studio.backlot.fronts[role.backdrop], D = F.dir, at = (x, y, z) => new THREE.Vector3(F.x + x * D + LA_ORIGIN.x, y, F.z + z * D + LA_ORIGIN.z), wide = [at(-1.5, 5.4, 20), at(0, 4.4, 0), 52], mark = +k.slice(-1), act = k.slice(0, -1);
  laTrip.shot = { pos: wide[0], look: wide[1] };
  if (typeof OLD !== 'undefined') { await wait(700); await taken(wide); N(' SUM', id, n9); continue; }
  await laSetAsk(role.set); const st = laStreetStage(W, role.backdrop), set = laStreetFront(W, role.backdrop), M = st.marks[mark], p = laShopToLocal(st, M.x, M.z); laSetStageCostume(role.costumes[0].wear); h.x = p.x + LA_ORIGIN.x; h.z = p.z + LA_ORIGIN.z; h.y = 0.1; indoorTrip.path = []; laFace(laShopYaw(st, 0)); await wait(700);
  const tick = (t, dt) => laSetTick(set, dt); W.ticks.push(tick); const put = await laSetTake(set, act, mark); if (put && put.face) put.face(); indoorTrip.pose = put && put.pose || (() => keloAction(act)); await wait(2300); await taken(wide); await taken([at(M.x + 2.9 * side, 3.1, M.z + 17.5 + 3.3), at(M.x, 1.75, M.z + 17.5), 45]); indoorTrip.pose = null; if (put) await put(); N(' SUM', id, n9);
}
await wait(300); window.__over = true; return 'over';
