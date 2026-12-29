// What was found by looking at the game (.claude/handoffs/fresh-eyes.md): the old mine portal stood before the quarry's wall with one
// leg in the air, and the dust over a running plant was a plain glowing ball
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return src.slice(a, b); };

const world = read('js/nextgen-world.js');
function spotOn(floorAt, reach = 54) {
  const ctx = vm.createContext({ Math, QUARRY_MOUTH: { x: 0, z: 0 }, quarryReach: () => reach, floorAt });
  vm.runInContext(cut(world, '  const ADIT_ANGLES', '\n') + '\n' + cut(world, '  function cavernSpot', '\n  // Looked at again when') + '\nthis.spot = cavernSpot({}, floorAt); this.K = { ADIT_LEVEL, ADIT_BACK, ADIT_ROOF };', ctx);
  return ctx;
}
test('the mine portal stands level on the drawn ground with its back end in the rock', () => {
  // a pit wall 45 u to the west, drawn as the ground's mesh draws it: a slope over 3 u, not a step, and skewed
  const wall = skew => (x, z) => { const d = -x + z * skew - 45; return 0.6 + Math.max(0, Math.min(1, d / 3)) * 9; };
  for (const skew of [0, 0.25, -0.3]) {
    const floor = wall(skew), { spot: s, K } = spotOn(floor); assert.ok(s, 'no place found, skew ' + skew);
    const nx = Math.sin(s.ry), nz = Math.cos(s.ry), h = (side, back) => floor(s.x + nz * side - nx * back, s.z - nx * side - nz * back);
    const foot = [-3, -2, -1, 0, 1, 2, 3].map(q => h(q, 0));
    assert.ok(Math.max(...foot) - Math.min(...foot) <= K.ADIT_LEVEL + 0.2, 'its foot is not level: ' + foot);
    assert.ok(s.y <= Math.min(...foot), 'it hangs over the ground');
    for (const q of [-1.8, 0, 1.8]) assert.ok(h(q, K.ADIT_BACK) - s.y > K.ADIT_ROOF, 'its back end stands in the open');
  }
});
test('no portal where there is no wall for it', () => {
  assert.equal(spotOn(() => 0.6).spot, null);
  assert.equal(spotOn((x, z) => 0.6 + Math.max(0, -x - 45) * 0.4).spot, null, 'a gentle slope');
  // (rock enough in front, but only a narrow rib of it: the back would come out behind)
  assert.equal(spotOn((x, z) => (Math.hypot(x, z) > 45 && Math.hypot(x, z) < 49.5 ? 9 : 0.6)).spot, null, 'a narrow rib');
});
test('its model: real size, and deep enough below the ground that no leg ends in the air', () => {
  const b = fs.readFileSync(path.join(__dirname, '..', 'assets/models/buildings/mine-portal.glb')), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const box = J.meshes.flatMap(m => m.primitives).map(p => ({ name: J.materials[p.material].name, ...J.accessors[p.attributes.POSITION] })), of = n => box.filter(q => q.name === n);
  const wood = of('fin:wood')[0]; assert.ok(wood.min[1] < -0.8, 'the posts go down to ' + wood.min[1]); assert.ok(wood.max[1] > 2.2 && wood.max[1] < 2.8, 'the cap at ' + wood.max[1]);
  const back = Math.min(...box.map(q => q.min[2])); const { K } = spotOn(() => 0); assert.ok(-back * 1.6 > K.ADIT_BACK - 0.1 && -back * 1.6 < K.ADIT_BACK + 1.6, 'how far it goes in: ' + -back * 1.6);
});
test('the dust over a running plant is soft puffs, and none of it is worked on while no plant runs', () => {
  const src = read('js/realism.js'); assert.doesNotMatch(src, /hazeGroup\.add\(hz/); assert.doesNotMatch(src, /SphereGeometry\(2\.8/);
  let puts = 0, seen = true, most = 0; const pos = { x: 0, y: 0, z: 0 };
  const ctx = vm.createContext({ Math, Boolean, camera: { position: { distanceToSquared: () => 400 } }, softDustWind: () => [0.2, 0], plantDustPlaceAt: [] });
  vm.runInContext(cut(src, 'const PLANT_DUST_PUFFS', '\n') + '\n' + cut(src, 'function plantDustFrame', '\n// --- 15.') + '\nfunction plantDustPlace(k, p) { plantDustPlaceAt.push(k); }\nthis.run = plantDustFrame; this.N = PLANT_DUST_PUFFS;', ctx);
  const group = { position: pos, visible: false, updateMatrixWorld() {}, userData: { kind: null, k: 0, own: [], cloud: { held: () => seen, put: (i, x, y, z, size, turn, thin, tone, a) => { puts++; most = Math.max(most, a); assert.ok(Math.hypot(x, z) < 12 && y >= 0 && y < 6, 'a puff far off'); }, sent() {} } } };
  ctx.run(group, 0, null); assert.equal(puts, 0); assert.equal(group.visible, false);
  for (let i = 0; i < 120; i++) ctx.run(group, i / 30, 'batch'); assert.ok(group.visible); assert.ok(puts >= ctx.N * 100); assert.ok(most > 0.15 && most < 0.5, 'how much a puff hides: ' + most);
  ctx.run(group, 5, 'asphalt'); assert.deepEqual([...ctx.plantDustPlaceAt], ['batch', 'asphalt']);
  vm.runInContext('var plantModels = { asphalt: {} }', ctx); const k = group.userData.k; ctx.run(group, 5.1, 'asphalt'); ctx.run(group, 5.2, 'asphalt'); assert.deepEqual([...ctx.plantDustPlaceAt], ['batch', 'asphalt', 'asphalt'], 'its model came: over its bins, once'); assert.ok(group.userData.k >= k, 'and it does not start over');
  for (let i = 0; i < 200; i++) ctx.run(group, 6 + i / 30, null); assert.equal(group.visible, false); const was = puts; ctx.run(group, 20, null); assert.equal(puts, was);
  seen = false; ctx.run(group, 21, 'batch'); ctx.run(group, 21.1, 'batch'); assert.equal(puts, was, 'worked on while the lens does not see it');
});
