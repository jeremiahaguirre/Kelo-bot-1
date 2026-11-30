module.exports = async (page, h) => {
  await h.ev(() => {
    trySetHour(12.5); state.isPracticing = true;
    const name = 'A motor grader with a 14 ft moldboard'; state.toolInventory.push(name);
    const v = registerVehicle(name); v.fuel = 80; v.x = 40; v.z = 6; renderVehicles3D();
    state.riding = v.id; state.ridingSpeed = 1.2; state.ridingMode = 'land'; state.botPos = { x: 40, z: 6 }; state.targetPos = { x: 40, z: 6 }; state.botRotY = Math.PI / 2;
    state.cameraMode = 'eyes';
  });
  await h.wait(5000);
  console.log(JSON.stringify(await h.ev(() => ({ cam: camera.position.toArray().map(n => +n.toFixed(2)), dir: new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).toArray().map(n => +n.toFixed(2)), w: renderer.domElement.clientWidth, h: renderer.domElement.clientHeight }))));
  await h.shot('cab-parked');
};
const prev = module.exports;
module.exports = async (page, h) => {
  await prev(page, h);
  console.log(JSON.stringify(await h.ev(() => {
    const m = vehicleMeshes[state.riding], cab = m.userData.cab; m.updateMatrixWorld(true);
    const L = o => m.worldToLocal(o.getWorldPosition(new THREE.Vector3())).toArray().map(n => +n.toFixed(2));
    return { camL: m.worldToLocal(camera.position.clone()).toArray().map(n => +n.toFixed(2)), root: L(cab.root), wheel: cab.wheel && L(cab.wheel), wheelIsCab: cab.wheel && cab.wheel.parent === cab.root, dials: cab.dials.map(d => L(d.needle)), screen: !!cab.screen, ctrls: cab.ctrls.map(c => c.id + L(c.knob).join(',')), rootVis: cab.root.visible, children: cab.root.children.length, rotY: m.rotation.y, botRotY: state.botRotY, kelo: keloGroup.rotation.y };
  })));
  for (let i = 0; i < 3; i++) { await h.wait(2500); console.log(JSON.stringify(await h.ev(() => new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).toArray().map(n => +n.toFixed(2))))); }
};
const prev2 = module.exports;
module.exports = async (page, h) => {
  await prev2(page, h);
  console.log(JSON.stringify(await h.ev(() => { const r = keloClipRideReach(); const W = p => p && p.toArray().map(n => +n.toFixed(2)); return { cur: keloClip.cur && [keloClip.cur.A.name, keloClip.cur.phase], tl: W(r && r.l), tr: W(r && r.r), hl: W(keloLeftHand.getWorldPosition(new THREE.Vector3())), hr: W(keloRightHand.getWorldPosition(new THREE.Vector3())), w: W(keloIK.reachW !== undefined ? new THREE.Vector3(keloIK.reachW, 0, 0) : null) }; })));
};
