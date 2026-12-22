// Run in the page by scripts/item-probes/grip.cjs: how far each palm is from the SURFACE of what he holds (nearest point on any triangle,
// not the nearest corner as in hold.cjs), standing, setting off, walking, turning and stopping. NAMES: the items; SHOTS: pictures from both sides.
const U = 1.6, tri = new THREE.Triangle(), P = new THREE.Vector3(), Q = new THREE.Vector3(), out = [], shots = [];
const spot = { x: -14, z: -50 };
for (const name of NAMES) {
  await preloadRealModel(name);
  if (!state.belongings.some(b => b.name === name)) state.belongings.push({ name, at: Date.now() });   // (what is not his is tidied away as soon as it lies there)
  const m = buildItemModel3D(name, { label: false }), pd = realModelsPending(m); if (pd) await pd;
  setCarriedObject(null, 0, { stow: true });
  state.botPos = { ...spot }; state.targetPos = { ...spot }; state.botRotY = 0; state.isBusy = true; state.microPose = 'normal';
  for (let i = 0; i < 15; i++) await __f();
  setCarriedObject(m, 0, { inHand: true });
  for (let i = 0; i < 45; i++) await __f();
  m.updateWorldMatrix(true, true);
  const inv = m.matrixWorld.clone().invert(), T = [], v = new THREE.Vector3(), M = new THREE.Matrix4();
  m.traverse(o => {
    if (!o.isMesh || !o.visible || o.userData.isLabel) return;
    const g = o.geometry, a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count;
    for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
      M.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { const q = new THREE.Matrix4(); o.getMatrixAt(c, q); M.multiply(q); }
      for (let i = 0; i + 2 < n; i += 3) { const t = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(M); t.push(v.clone()); } T.push(t); }
    }
  });
  const sc = m.getWorldScale(new THREE.Vector3()).x, far = h => {
    keloGroup.localToWorld(P.copy(keloPalmLocal(h, new THREE.Vector3()))); m.worldToLocal(P);
    let d = Infinity; for (const [a, b, c] of T) { tri.set(a, b, c); tri.closestPointToPoint(P, Q); d = Math.min(d, Q.distanceToSquared(P)); }
    return Math.sqrt(d) * sc / U * 100;
  };
  const r = { name, tris: T.length, phases: {} }, run = async (what, n, every) => {
    let L = 0, R = 0, near = 1e9, worst = -1;
    for (let i = 0; i < n; i++) { await __f(); if (i % every) continue; keloGroup.updateMatrixWorld(true); const l = far(keloLeftHand), q = far(keloRightHand); if (Math.max(l, q) > worst) { worst = Math.max(l, q); r.phases[what + ' worst at'] = i; } L = Math.max(L, l); R = Math.max(R, q); near = Math.min(near, Math.max(l, q)); }
    r.phases[what] = `L ${L.toFixed(1)} R ${R.toFixed(1)} cm`;
  };
  await run('standing', 6, 3);
  if (SHOTS) {
    const q = keloGroup.position, f = new THREE.Vector3(Math.sin(keloGroup.rotation.y), 0, Math.cos(keloGroup.rotation.y)), s = new THREE.Vector3(f.z, 0, -f.x);
    for (const [a, b] of [[4.6, 2.6], [3.4, -4.2]]) shots.push(__shot([q.x + f.x * a + s.x * b, q.y + 2.2, q.z + f.z * a + s.z * b], [q.x, q.y + 1.3, q.z], 420, 420, 34));
  }
  const every = T.length > 9000 ? 4 : 2;
  state.targetPos = { x: spot.x, z: spot.z + 5 }; await run('setting off', 24, every); await run('walking', 50, every);
  state.targetPos = { x: spot.x - 4, z: spot.z + 1 }; await run('turning', 50, every);
  state.targetPos = { ...state.botPos }; await run('stopping', 24, every);
  // set down on the ground, taken up again, and off with it: measured while it moves with him
  for (let i = 0; i < 20 && state.isWalking; i++) await __f();
  const moved = async (what, most, end) => {
    let L = 0, R = 0, at = -1, was = m.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i < most; i++) {
      await __f(); keloGroup.updateMatrixWorld(true);
      const now = m.getWorldPosition(new THREE.Vector3()), step = now.distanceTo(was); was = now;
      if (step > 0.004 && m.parent === keloGroup) { const l = far(keloLeftHand), q = far(keloRightHand); if (Math.max(l, q) > Math.max(L, R)) at = i; L = Math.max(L, l); R = Math.max(R, q); }
      if (end()) break;
    }
    r.phases[what] = `L ${L.toFixed(1)} R ${R.toFixed(1)} cm at frame ${at}`;
  };
  m.userData.jobTool = true;
  setCarriedObject(null); await moved('setting down', 90, () => !keloHand.down);
  for (let i = 0; i < 15; i++) await __f();
  if (m.parent) {
    for (let i = 0; i < 40 && state.isWalking; i++) await __f();
    if (state.isWalking) r.phases.note = 'still walking';
    setCarriedObject(m, 0, { lies: true }); await moved('taking up', 120, () => !keloHand.up); state.targetPos = { x: state.botPos.x + 4, z: state.botPos.z }; await moved('off with it', 40, () => false);
  } else r.phases.note = 'gone from the ground';
  state.targetPos = { ...state.botPos };
  out.push(r);
}
return { out, shots };
