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
it('the tow to a machine never aims at ground a drive is turned away from, and leaves him room to walk between', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/fueldepot.js'), 'utf8'), A = src.indexOf('function fuelMayStop'), B = src.indexOf('// --- Filling up ---');
  const make = v => new Function('boardingSpot', 'vehicleMeshes', 'parkBody', 'drvSize', 'FUEL_BOWSER', 'WORLD_MIN_X', 'WORLD_MAX_X', 'WORLD_MIN_Z', 'WORLD_MAX_Z', 'SITE', 'runwayKeepOff', src.slice(A, B) + '\nreturn { fuelTowLineBeside, fuelMayStop, FUEL_TOW_ROOM };')(
    q => ({ x: q.x + 3.5, z: q.z }), { m: {}, t: {} }, q => (q.id === 'm' ? { len: 10, cx: 0 } : { len: 8, cx: 0 }), () => ({ wid: 4 }), { hitchM: 1.975, hoseM: 8 }, -60, 86, -172, 10, { plants: { minX: 128, maxX: 304, minZ: -124, maxZ: -12 } }, p => (p.x > 13 && p.x < 51 && p.z < -149 ? { ...p, z: -147 } : p));
  for (const at of [{ x: 8, z: -161 }, { x: 52.4, z: -161 }, { x: 135, z: -95 }, { x: 160, z: -80 }]) {
    const v = { id: 'm', rotY: -Math.PI / 2, ...at }, F = make(v), L = F.fuelTowLineBeside(v, { id: 't', x: 0, z: -120 });
    if (!L) { assert.equal(at.x, 8, 'a line at ' + at.x); continue; }   // (between the depot and the taxiway there may be none: then a stop beside it)
    for (const p of [L.via, L.goal, L.bowser]) assert.ok(F.fuelMayStop(p.x, p.z), JSON.stringify([at, p]));
    for (const p of [L.goal, L.bowser]) assert.ok(Math.abs(p.x - v.x) - 2 > F.FUEL_TOW_ROOM - 1e-6 || Math.abs(p.z - v.z) - 5 > F.FUEL_TOW_ROOM - 1e-6, 'room beside it ' + JSON.stringify([at, p]));
  }
});
