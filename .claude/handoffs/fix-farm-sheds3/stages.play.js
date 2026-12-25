// the shed going up in a new farm: frame, walls and roof at half and whole, done, and the hall; pictures and what of it is drawn
H.hold(); H.farm(); const b = farmState().buildings.shed, w = farmState().buildings.workshop; let V = null; const E = new THREE.Vector3(), T = new THREE.Vector3(); await H.go(2000); w.stage = 'staked'; w.prog = 0; { const q = farmInAt('shed', 2.1, 14); state.botPos = { ...q }; state.targetPos = { ...q }; }
exploreCameraUpdate = () => { if (!V || !farmBuildingMeshes.shed) return false; const y = farmBuildingMeshes.shed.position.y, a = farmInAt('shed', V[0][0], V[0][2]), c = farmInAt('shed', V[1][0], V[1][2]); camera.position.set(a.x, y + V[0][1] * FARM_U, a.z); T.set(c.x, y + V[1][1] * FARM_U, c.z); camera.lookAt(T); controls.target.copy(T); camera.updateMatrixWorld(true); return true; };
H.free = false; const L = []; let i = 0;
for (const [stage, prog, inside] of [['frame', 0.5], ['frame', 1], ['walls', 0.5], ['walls', 1], ['roof', 0.5], ['roof', 1], ['done', 1], ['done', 1, true]]) {
  Object.assign(b, { stage, prog }); V = inside ? [[-13, 2, 5.5], [8, 1.5, -3]] : [[-20, 6, 26], [0, 3, 0]]; farmRenderBuildings(); window.__draw = false; await H.go(3000); farmRenderBuildings(); await H.go(500); window.__draw = true; SKY_STATE.envKey = ''; updateEnvironment(); H.rw(); H.rw(); await __save(++i + stage + prog + (inside ? 'in' : '') + '.jpg', renderer.domElement.toDataURL('image/jpeg', 0.9));
  let n = 0, all = 0; farmBuildingMeshes.shed.traverse(o => { if (o.isMesh) { all++; let v = true; for (let q = o; q && q !== scene; q = q.parent) v = v && q.visible; if (v) n++; } }); L.push(`${stage} ${prog}: ${n} of ${all} drawn, room ${sight.on && sight.room.key}, open ${farmShedOpen()}`);
}
return L.join('\n');
