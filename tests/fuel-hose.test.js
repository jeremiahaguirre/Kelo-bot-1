const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
// He fills up by hand (js/fuelhose.js, BUG-342). The live proof is scripts/hands-check.cjs fuel
const THREE = require('three');
const load = () => { const s = fs.readFileSync(path.join(ROOT, 'js/fuelhose.js'), 'utf8'); return new Function('THREE', 'choreFloor', 'keloEveryFrame', s + '\nreturn { fuelRig, fuelHoseShape, fuelHoseWay, FUEL_FILLERS, fuelByNozzle, fuelRigs };')(THREE, () => 0, undefined); };
test('the hose runs from the reel to the nozzle wherever that is, never under the ground', () => {
  const F = load(), home = new THREE.Group(), R = F.fuelRig('x', home, new THREE.Vector3(0, 1.15, 0), new THREE.Vector3(-0.3, 1.6, -0.4), new THREE.Vector3(0, 0, -1), 0x15803d);
  for (const [x, z] of [[-0.3, -0.4], [1, -2], [4, -6], [-9, 5]]) {
    R.nozzle.position.set(x, 1.6, z); R.nozzle.updateMatrixWorld(true); F.fuelHoseShape(R);
    const end = R.nozzle.localToWorld(new THREE.Vector3(0, 0, -0.192));
    assert.ok(R.pts[0].distanceTo(R.reel) < 0.02 && R.pts.at(-1).distanceTo(end) < 0.02, `${x},${z}: ${R.pts[0].distanceTo(R.reel)} ${R.pts.at(-1).distanceTo(end)}`);
    assert.ok(Math.min(...R.pts.map(p => p.y)) > 0.02);
    for (let i = 1; i < R.pts.length; i++) assert.ok(R.pts[i].distanceTo(R.pts[i - 1]) < 1.2);
    assert.ok([...R.hose.geometry.attributes.position.array].every(Number.isFinite));
  }
});
test('the hose goes round the vehicle, not through it', () => {
  const F = load(), a = new THREE.Vector3(0, 0, 0), b = new THREE.Vector3(10, 0, 0), box = { x: 5, z: 0.5, c: 1, s: 0, hl: 2, hw: 1.5 };
  assert.equal(F.fuelHoseWay(a, b, null).length, 2);
  const w = F.fuelHoseWay(a, b, box); assert.ok(w.length === 4, 'two corners');
  assert.ok(w.slice(1, 3).every(p => p.z === -1), 'the nearer way round');
});
test('every vehicle that drives to a pump, and every one the trailer goes to, has a filler', () => {
  const F = load();
  for (const k of ['truck', 'mixer', 'graintruck', 'wrecker', 'lowloader', 'pickup', 'grader', 'soilroller', 'tandemroller', 'farmtractor', 'farmbigtractor', 'combine', 'excavator', 'dozer', 'paver', 'crusher', 'screenplant', 'bowser']) assert.ok(F.FUEL_FILLERS[k] && F.FUEL_FILLERS[k].length, k);
});
test('the filler is found on a truck seen through for the camera too, and one not found is looked for again', () => {
  const scene = new THREE.Scene(), src = fs.readFileSync(path.join(ROOT, 'js/fuelhose.js'), 'utf8');
  const { fuelFillers } = new Function('THREE', 'choreFloor', 'keloEveryFrame', 'scene', 'vehicleTypeFor', src + '\nreturn { fuelFillers };')(THREE, () => 0, () => {}, scene, () => ({ kind: 'truck' }));
  const truck = material => { const mesh = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 4), material); body.position.y = 2; mesh.add(body); scene.add(mesh); return { name: 'A dump truck', mesh, body, kind: 'truck' }; };
  const faded = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.2 }); faded.userData.fcamFade = true;   // (js/followcam.js fcamFadeCopy)
  assert.equal(fuelFillers(truck(faded), { x: 0, z: -9 }).length, 1);
  const v = truck(new THREE.MeshStandardMaterial({ transparent: true })); assert.equal(fuelFillers(v, { x: 0, z: -9 }).length, 0, 'glass is no place for it');
  v.body.material = new THREE.MeshStandardMaterial(); assert.equal(fuelFillers(v, { x: 0, z: -9 }).length, 1, 'looked for again');
});
