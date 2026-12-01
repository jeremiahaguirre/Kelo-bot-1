// Showcase + metrics for the four heavy machines. TAG=before|after ONLY=dozer,grader,... CAB=1 OUTSIDE=1
const KINDS = [
  { k: 'dozer', name: 'A crawler bulldozer with a six-way blade', at: [42, 4] },
  { k: 'grader', name: 'A motor grader with a 14 ft moldboard', at: [42, 4] },
  { k: 'excavator', name: 'An excavator', at: [42, 4] },
  { k: 'truck', name: 'A dump truck', at: [42, 4] }
];
module.exports = async (page, h) => {
  const tag = process.env.TAG || 'shot', only = (process.env.ONLY || '').split(',').filter(Boolean);
  await h.ev(() => { trySetHour(11.2); state.isPracticing = true; });
  await h.ev(l => setGraphicsLevel(l, true), process.env.LEVEL || 'balanced');
  if (process.env.HIDEUI) await h.ev(() => { const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(st); });
  for (const K of KINDS) {
    if (only.length && !only.includes(K.k)) continue;
    const info = await h.ev(K => {
      // clear everything else away
      state.riding = null; state.vehicles.slice().forEach(v => { state.vehicles.splice(state.vehicles.indexOf(v), 1); }); renderVehicles3D();
      state.toolInventory.push(K.name);
      const v = registerVehicle(K.name); v.fuel = 80; v.x = K.at[0]; v.z = K.at[1]; v.rotY = 0;
      valleyTrees.filter(t => !t.removed && Math.hypot(t.x - v.x, t.z - v.z) < 16).forEach(t => removeValleyTree(t.id, t.x, t.z));
      renderVehicles3D();
      const m = vehicleMeshes[v.id]; m.updateMatrixWorld(true);
      // metrics: the machine alone (a clone sharing geometry and materials), whole thing in view
      const s2 = new THREE.Scene(); const c = m.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); s2.add(c); s2.add(new THREE.AmbientLight(0xffffff, 1));
      const box = new THREE.Box3().setFromObject(c), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
      const cam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500); cam.position.copy(ctr).add(new THREE.Vector3(1, 0.6, 1).multiplyScalar(Math.max(size.x, size.y, size.z) * 1.4)); cam.lookAt(ctr);
      const ar = renderer.info.autoReset; renderer.info.autoReset = false; renderer.info.reset(); renderer.render(s2, cam);
      const r = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; renderer.info.autoReset = ar;
      let meshes = 0; c.traverse(o => { if (o.isMesh) meshes++; });
      window.__qv = v;
      return { kind: K.k, id: v.id, size: size.toArray().map(n => +(n / 1.6).toFixed(2)), sizeUnits: size.toArray().map(n => +n.toFixed(2)), ...r, meshes };
    }, K);
    console.log('METRIC', JSON.stringify(info));
    if (process.env.OUTSIDE !== '0') {
      await h.ev(([x, z, s]) => { state.cameraMode = 'none'; const L = Math.max(s[0], s[2]) * 1.6; const y = getAnalyticalGroundHeight(x, z); camera.position.set(x + L * 0.95, y + L * 0.5, z + L * 0.85); controls.target.set(x, y + s[1] * 0.45 * 1.6 * 0.6, z); controls.update(); }, [K.at[0], K.at[1], info.size]);
      await h.wait(3500);
      console.log('WHEELS', K.k, JSON.stringify(await h.ev(() => { const m = vehicleMeshes[window.__qv.id], out = []; m.updateMatrixWorld(true); m.traverse(o => { if (o.userData && o.userData.wheelRadius) { const p = o.getWorldPosition(new THREE.Vector3()); out.push([+p.x.toFixed(2), +(p.y - o.userData.wheelRadius - getIslandGroundHeight(p.x, p.z)).toFixed(2)]); } }); return { rot: [m.rotation.x, m.rotation.z].map(n => +n.toFixed(3)), y: +m.position.y.toFixed(2), out }; })));
      await h.shot(`${tag}-${K.k}-outside`);
    }
    if (process.env.CAB !== '0') {
      await h.ev(() => { const v = window.__qv; state.riding = v.id; state.ridingSpeed = 1; state.ridingMode = 'land'; state.botPos = { x: v.x, z: v.z }; state.targetPos = { x: v.x, z: v.z }; state.botRotY = 0; state.cameraMode = 'eyes'; });
      await h.wait(5000);
      for (let i = 0; i < 12; i++) {
        const d = await h.ev(() => { const m = vehicleMeshes[state.riding]; m.updateMatrixWorld(true); const inv = m.matrixWorld.clone().invert(); const cl = camera.position.clone().applyMatrix4(inv); const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).transformDirection(inv); const s = m.userData.seat; return { cl: cl.toArray().map(n => +n.toFixed(2)), dir: dir.toArray().map(n => +n.toFixed(2)), seat: s && [s.x, s.y, s.z].map(n => +n.toFixed(2)), keloY: +keloGroup.position.y.toFixed(2), mY: +m.position.y.toFixed(2) }; });
        console.log('EYE', K.k, JSON.stringify(d));
        if (d.dir[0] > 0.85) break;
        await h.wait(1500);
      }
      const c = await h.ev(() => { const m = vehicleMeshes[state.riding]; const cab = m.userData.cab; let n = 0; if (cab && cab.root) cab.root.traverse(o => { if (o.isMesh) n++; }); return { cabMeshes: n, ctrls: cab && cab.ctrls.length }; });
      console.log('CAB', K.k, JSON.stringify(c));
      await h.shot(`${tag}-${K.k}-cab`);
      await h.ev(() => { state.riding = null; state.cameraMode = 'none'; });
    }
  }
};
