// Cab shots: per machine, looking ahead (hands on the controls), during an action (hand on the lever),
// and a close-up of the console/screen. TAG, ONLY as in machines.js
const KINDS = [
  { k: 'truck', name: 'A dump truck', act: m => { m.userData.bed.rotation.z = 0.9; } },
  { k: 'excavator', name: 'An excavator', act: m => { m.userData.boom.rotation.z = 0.25; } },
  { k: 'dozer', name: 'A crawler bulldozer with a six-way blade', act: m => { let t = 0; const b = m.userData.blade; window.__tw = setInterval(() => { t += 0.05; b.rotation.z = Math.min(0.2, t * 0.03); if (t > 8) clearInterval(window.__tw); }, 50); } },
  { k: 'grader', name: 'A motor grader with a 14 ft moldboard', act: m => { m.userData.grd.demo = 'cut'; } }
];
module.exports = async (page, h) => {
  const tag = process.env.TAG || 'cab', only = (process.env.ONLY || '').split(',').filter(Boolean);
  await h.ev(l => { trySetHour(11.2); state.isPracticing = true; setGraphicsLevel(l, true); }, process.env.LEVEL || 'balanced');
  await h.ev(() => { const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st); });
  for (const K of KINDS) {
    if (only.length && !only.includes(K.k)) continue;
    await h.ev(K => {
      state.riding = null; state.vehicles.splice(0); renderVehicles3D();
      state.toolInventory.push(K.name);
      const v = registerVehicle(K.name); v.fuel = 72; v.x = 42; v.z = 4; v.rotY = -0.35;
      valleyTrees.filter(t => !t.removed && Math.hypot(t.x - v.x, t.z - v.z) < 16).forEach(t => removeValleyTree(t.id, t.x, t.z));
      renderVehicles3D();
      state.riding = v.id; state.ridingSpeed = 1; state.ridingMode = 'land'; state.botPos = { x: v.x, z: v.z }; state.targetPos = { x: v.x, z: v.z }; state.botRotY = -0.35; state.cameraMode = 'eyes';
    }, { k: K.k, name: K.name });
    await h.wait(9000);
    let ok = false;
    for (let i = 0; i < 20 && !ok; i++) {
      const d = await h.ev(() => { const m = vehicleMeshes[state.riding]; const inv = m.matrixWorld.clone().invert(); const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).transformDirection(inv); const c = m.userData.cab; return { dir: dir.toArray().map(n => +n.toFixed(2)), hands: c && c.hand ? [!!c.hand.l, !!c.hand.r] : null }; });
      ok = d.dir[0] > 0.93;
      if (!ok) await h.wait(1000); else console.log('AHEAD', K.k, JSON.stringify(d));
    }
    await h.ev(() => { eyeCam.lookPitch = 0.18; }); await h.wait(1500);
    await h.shot(`${tag}-${K.k}-ahead`);
    await h.ev(i => { const K = [ (m) => { m.userData.bed.rotation.z = 0.9; }, (m) => { m.userData.boom.rotation.z = 0.25; }, (m) => { let t = 0; const b = m.userData.blade; window.__tw = setInterval(() => { t += 0.05; b.rotation.z = Math.min(0.25, t * 0.03); if (t > 10) clearInterval(window.__tw); }, 50); }, (m) => { m.userData.grd.demo = 'cut'; } ][i]; K(vehicleMeshes[state.riding]); }, KINDS.indexOf(K));
    await h.ev(() => { eyeCam.lookPitch = 0.3; });
    await h.wait(1500);
    console.log('GRD', JSON.stringify(await h.ev(() => { const d = vehicleMeshes[state.riding].userData.grd; return d ? { mode: d.mode, lift: d.lift, demo: d.demo } : null; })));
    console.log('ACTION', K.k, JSON.stringify(await h.ev(() => { const c = vehicleMeshes[state.riding].userData.cab; return { hands: [!!c.hand.l, !!c.hand.r], active: c.ctrls.filter(x => x.active && performance.now() - x.active < 450).map(x => x.id) }; })));
    await h.shot(`${tag}-${K.k}-action`);
    // close-up of the console and screen: a free camera just ahead of his face
    await h.ev(k => {
      const m = vehicleMeshes[state.riding], root = m.userData.cab.root; root.updateMatrixWorld(true);
      const wheel = k === 'truck' || k === 'grader';
      state.cameraMode = 'none'; controls.minDistance = 0.05; controls.maxPolarAngle = Math.PI; camera.near = 0.03; camera.fov = 60; camera.updateProjectionMatrix();
      const from = root.localToWorld(new THREE.Vector3(...(wheel ? [0.3, 1.18, -0.05] : [0.25, 1.15, 0.05])));
      const to = root.localToWorld(new THREE.Vector3(...(wheel ? [0.9, 0.86, -0.05] : [0.75, 0.75, 0.4])));
      window.__lock = { root, a: root.worldToLocal(from.clone()), b: root.worldToLocal(to.clone()) }; console.error('LOCK', JSON.stringify([from, to, m.position, root.position].map(p => p.toArray().map(n => +n.toFixed(2)))));
      if (!window.__lockHook) { window.__lockHook = true; keloEveryFrame(() => { const L = window.__lock; if (!L) return; controls.minDistance = 0.05; camera.near = 0.03; camera.fov = 60; camera.updateProjectionMatrix(); L.root.updateMatrixWorld(true); const f = L.root.localToWorld(L.a.clone()), t = L.root.localToWorld(L.b.clone()); camera.position.copy(f); controls.target.copy(t); camera.lookAt(t); }); }
    }, K.k);
    await h.wait(2500);
    await h.shot(`${tag}-${K.k}-console`);
    await h.ev(() => { window.__lock = null; eyeCam.lookPitch = 0; if (window.__tw) clearInterval(window.__tw); state.riding = null; state.cameraMode = 'none'; });
  }
};
