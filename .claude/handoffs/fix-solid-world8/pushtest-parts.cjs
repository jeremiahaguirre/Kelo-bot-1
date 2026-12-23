const play = async ({ step, wait }) => { state.botPos = { x: 30, z: 4 }; state.targetPos = { ...state.botPos }; await wait(3000);
  const box = (w, h, d, x, z, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial()), f = keloFloorAt(x, z); m.position.set(x, f + y + h / 2, z); scene.add(m); return m; };
  const tug = new THREE.Group(), b = box(0.6, 0.16, 1.9, 31, 4, 0.0); b.position.set(0, 0.1, 0); scene.remove(b); tug.add(b); tug.position.set(31, keloFloorAt(31, 4), 4); tug.userData.solidPushed = 'a skate'; scene.add(tug); const wall = box(0.2, 0.5, 2, 33, 4, 0); wall.name = 'a wall';
  await wait(1500); await step('pushed through a wall', async () => { for (let i = 0; i < 90; i++) { tug.position.x = 31 + i * 0.045; await wait(33); } return true; }, 20000); };
module.exports = { pushtest: { play, game: 60 } };
