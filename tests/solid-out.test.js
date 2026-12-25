// What is solid where there is no floor plan (LA, the farm): people and animals as round bodies, a way round what stands in his
// walk (js/solid.js), what carries him, and LA's cars and people looking out for each other (js/latraffic.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
function world() {
  let now = 0;
  const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => now }, document: { hidden: false }, setTimeout, clearTimeout, Date });
  ctx.window = ctx;
  vm.runInContext(`var scene = new THREE.Scene(), keloGroup = new THREE.Group(), state = { botPos: { x: 0, z: 0 }, targetPos: { x: 0, z: 0 }, speechBubble: '' }, worldObstacles = [], obstacleVersion = 0, keloSim = { walking: false }, vehicleMeshes = {};
    scene.add(keloGroup); function keloFloorAt() { return 0; } function keloEveryFrame() {} var MUSEUM_HATCH_LOCAL = { x: 0, z: 0 }, keloAnim = { yaw: NaN }, dampTo = a => a, keloDrillToolGroup = null, keloWeldTorchGroup = null;`, ctx);
  vm.runInContext(JS('rayfast.js') + '\n' + JS('basements.js') + '\n' + JS('solid.js') + '\nthis.solid = solid; this.SOLID = SOLID; this.solidFrame = solidFrame; this.scan = solidScanFrame; this.trip = indoorTrip;', ctx);
  const add = (w, h, d, x, z) => { const m = new ctx.THREE.Mesh(new ctx.THREE.BoxGeometry(w, h, d), new ctx.THREE.MeshStandardMaterial()); m.position.set(x, h / 2, z); ctx.scene.add(m); return m; };
  const look = () => { ctx.scene.updateMatrixWorld(true); for (let i = 0; i < 2; i++) while (!ctx.scan(1e9)); };
  // a walk along points, as LA's walks are (a trip with no floor plan), frame by frame
  const walk = (points, each, most = 1500, speed = 3) => {
    const T = ctx.trip; let end = null;
    Object.assign(T, { active: true, site: { key: 'la' }, pos: T.pos || { x: 0, y: 0, z: 0 }, path: points.map(p => ({ y: 0, ...p })), resolve: () => { end = 'there'; }, reject: () => { end = 'given up'; } });
    for (let i = 0; i < most && !end; i++) {
      now += 33; let go = speed * 0.033;
      while (go > 0 && T.path && T.path.length) { const p = T.path[0], h = Math.hypot(p.x - T.pos.x, p.z - T.pos.z); if (h <= go) { T.pos.x = p.x; T.pos.z = p.z; go -= h; T.path.shift(); } else { T.pos.x += (p.x - T.pos.x) / h * go; T.pos.z += (p.z - T.pos.z) / h * go; go = 0; } }
      if (T.path && !T.path.length) { T.path = null; const f = T.resolve; T.resolve = T.reject = null; f(); }
      ctx.keloGroup.position.set(T.pos.x, 0, T.pos.z); ctx.solidFrame(); if (each) each(T.pos);
    }
    return end;
  };
  return { ctx, add, look, walk };
}
const gap = (p, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));

test('a walk with no floor plan goes round a wall that stands across it, never touching it, and gets there', () => {
  const w = world(); w.add(5, 3, 0.2, 0, 4); w.look(); w.walk([{ x: 0, z: 0.01 }]);
  let least = 9; const end = w.walk([{ x: 0, z: 9 }], p => { least = Math.min(least, gap(p, -2.5, 2.5, 3.9, 4.1)); });
  assert.strictEqual(end, 'there'); assert.ok(Math.hypot(w.ctx.trip.pos.x, w.ctx.trip.pos.z - 9) < 0.5);
  assert.ok(least >= w.ctx.SOLID.R - 0.002, `came to ${least}`);
});
test('a shop aisle with a corner is found, though the straight line runs through the racks', () => {
  const w = world(); w.add(0.5, 2, 6, -1, 3); w.add(4, 2, 0.5, 1.25, 6.2); w.look(); w.walk([{ x: 0, z: 0.01 }]);
  assert.strictEqual(w.walk([{ x: -2, z: 9 }]), 'there'); assert.ok(Math.hypot(w.ctx.trip.pos.x + 2, w.ctx.trip.pos.z - 9) < 0.5);
});
test('closed in on all sides he says so in the end, and stays inside', () => {
  const w = world(); w.add(4, 3, 0.2, 0, 2); w.add(4, 3, 0.2, 0, -2); w.add(0.2, 3, 4, 2, 0); w.add(0.2, 3, 4, -2, 0); w.look(); w.walk([{ x: 0, z: 0.01 }]);
  assert.strictEqual(w.walk([{ x: 0, z: 8 }], null, 3000), 'given up'); assert.ok(Math.abs(w.ctx.trip.pos.z) < 2);
});
test('a person or an animal is solid to him, and he walks round one who stands there', () => {
  const w = world(); w.look(); w.ctx.solid.living.push((x, z, reach, put) => put({}, 0, 3, 0.22, 0, 2.7)); w.walk([{ x: 0, z: 0.01 }]);
  let least = 9; assert.strictEqual(w.walk([{ x: 0, z: 6 }], p => { least = Math.min(least, Math.hypot(p.x, p.z - 3)); }), 'there');
  assert.ok(least >= 0.22 + w.ctx.SOLID.R - 0.002, `came to ${least}`);
});
test('his pet and his robot friend are no furniture: lying still they are in no list of what stands there, whatever their parts (BUG-512)', () => {
  const w = world(), pet = new w.ctx.THREE.Group(), body = new w.ctx.THREE.Group(), it = w.add(1, 1, 1, 0, 3), chair = w.add(1, 1, 1, 5, 3); pet.userData.solidLiving = true; w.ctx.scene.add(pet); pet.add(body); body.add(it); w.look();
  assert.deepStrictEqual([w.ctx.solid.recs.has(chair), w.ctx.solid.recs.has(it)], [true, false]);
});
test('what carries him (a gondola, a cab) does not hold him, and is solid again once he is out', () => {
  const w = world(), cab = w.add(1, 2, 1, 0, 0); w.look(); const T = w.ctx.trip; w.walk([{ x: 0, z: 3 }]);
  T.into = cab; T.path = null; T.pos.x = 0; T.pos.z = 2.9; w.ctx.keloGroup.position.set(0, 0, 2.9); w.ctx.solidFrame();
  for (let i = 0; i < 40; i++) { T.pos.z -= 0.07; w.ctx.keloGroup.position.set(0, 0, T.pos.z); w.ctx.solidFrame(); }
  assert.ok(T.pos.z < 0.2, 'he is in it');
  T.into = null; T.pos.z = 3; w.ctx.keloGroup.position.set(0, 0, 3); w.ctx.solidFrame();
  for (let i = 0; i < 40; i++) { T.pos.z -= 0.07; w.ctx.keloGroup.position.set(0, 0, T.pos.z); w.ctx.solidFrame(); T.pos.z = w.ctx.keloGroup.position.z; }
  assert.ok(T.pos.z >= 0.5 + w.ctx.SOLID.R - 0.002, `came to ${T.pos.z}`);
});
test('LA cars hold for somebody walking into their line; people do not step into the side of a car', () => {
  const ctx = vm.createContext({ Math, LA_BUILDERS: [], LA_CURB: 0.15, console }); vm.runInContext(JS('latraffic.js') + '\nthis.inWay = laDriveInWay; this.carAt = laCarAtStep;', ctx);
  assert.ok(ctx.inWay(2, 0, 2.6, 3)); assert.ok(!ctx.inWay(5, 0, 2.6, 3), 'one who waits at the kerb'); assert.ok(ctx.inWay(5, -1.5, 2.6, 3), 'one on the way in'); assert.ok(!ctx.inWay(5, 1.5, 2.6, 3), 'one on the way out');
  const car = { pos: { x: 10, z: 0 }, len: 7.68, car: { rotation: { y: Math.PI / 2 } } }, W = { traffic: { cars: [car], others: [] } };
  assert.strictEqual(ctx.carAt(W, 11.5, 3), car); assert.strictEqual(ctx.carAt(W, 13, 0), null); assert.strictEqual(ctx.carAt(W, 10, 5), null);
});
test('set down between the posts and rails of something (an old save), he walks out of it, and it is solid again after', () => {
  const w = world(), g = new w.ctx.THREE.Group(); w.ctx.scene.add(g);
  g.add(w.add(6, 0.5, 4, 0, 0)); for (const z of [-2, 2]) g.add(w.add(6, 1.4, 0.1, 0, z));  w.add(6, 3, 0.2, 0, 4); w.look();
  w.ctx.trip.active = false; const put = (x, z) => { w.ctx.state.botPos = { x, z }; w.ctx.keloGroup.position.set(x, 0, z); w.ctx.solidFrame(); return w.ctx.keloGroup.position; };
  put(0, 40); put(0, 0); let p; for (let i = 0; i < 90; i++) p = put(0, w.ctx.keloGroup.position.z + 0.05);
  assert.ok(p.z > 2.3, `held at ${p.z}`); assert.ok(p.z <= 3.9 - w.ctx.SOLID.R + 0.002, 'the wall behind it is as solid as ever');
  for (let i = 0; i < 90; i++) p = put(0, w.ctx.keloGroup.position.z - 0.05);
  assert.ok(p.z >= 2.05 + w.ctx.SOLID.R - 0.002, `went back in, ${p.z}`);
});
test('the doors of the LA shops and the office tower open for him on his way through, not as he walks past, and shut behind him', () => {
  const src = JS('lashops.js'), a = src.indexOf('const LA_DOOR ='), b = src.indexOf('LA_BUILDERS.push(function laDoorTicks'); assert.ok(a > 0 && b > a);
  let now = 0; const trip = { active: true, pos: { x: 0, y: 0, z: 0 }, path: null }, ctx = vm.createContext({ THREE, Math, performance: { now: () => now }, indoorTrip: trip }); vm.runInContext(src.slice(a, b) + '\nthis.tick = laDoorsTick;', ctx);
  const group = new THREE.Group(); group.position.set(100, 0, 50); group.rotation.y = Math.PI / 2;   // (outside is +x)
  let open = 0; const D = { group, w: 5.8, leafW: 2.8, slide: true, getOpen: () => open, setOpen: t => { open = Math.max(0, Math.min(1, t)); } }, W = { polDoors: [D] };
  const go = (from, to) => { trip.pos = { x: from[0], y: 0, z: from[1] }; const L = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.ceil(L / 0.063); let most = 0, at = 0; for (let i = 1; i <= n; i++) { now += 33; trip.pos.x = from[0] + (to[0] - from[0]) * i / n; trip.pos.z = from[1] + (to[1] - from[1]) * i / n; trip.path = [{ x: to[0], z: to[1] }]; ctx.tick(W, 0.033); most = Math.max(most, open); if (Math.abs(trip.pos.x - 100) < 0.4 + 0.063) at = at ? Math.min(at, open) : open; } trip.path = null; return [most, at]; };
  assert.strictEqual(go([101.8, 40], [101.8, 60])[0], 0, 'walking past');
  assert.deepStrictEqual(go([106, 50], [96, 50]), [1, 1], 'open before he is in it'); for (let i = 0; i < 60; i++) { now += 33; ctx.tick(W, 0.033); } assert.strictEqual(open, 0, 'shut behind him');
  assert.deepStrictEqual(go([96, 50], [106, 50]), [1, 1], 'and out again'); D.hand = 1; open = 0; assert.strictEqual(go([106, 50], [96, 50])[0], 0, 'worked by the shop visit'); D.hand = 0;
  // every door made by laPolDoor is in that list, its leaves are doors for js/solid.js
  assert.match(src, /W\.polDoors = W\.polDoors \|\| \[\]\)\.push\(ctrl\)/); assert.match(src, /pivot\.userData\.laKeep = pivot\.userData\.solidDoor = true/);
});
test('the bar of his gondola is his with it: a thing named in solidWith does not send him round it', () => {
  const w = world(), cab = w.add(1, 2, 1, 5, 0), bar = w.add(3, 2, 0.1, 0, 2); w.look(); const T = w.ctx.trip; w.walk([{ x: 0, z: 0.01 }]);
  cab.userData.solidWith = [bar]; T.into = cab; let wide = 0;
  assert.strictEqual(w.walk([{ x: 0, z: 4 }], p => { wide = Math.max(wide, Math.abs(p.x)); }), 'there'); assert.ok(wide < 0.05, `went ${wide} aside`);
});
test('the Ferris wheel: he stands outside the swing of the bar, his way out keeps clear of the cab, and the rides have floors under his feet', () => {
  const src = JS('lacoast.js'), m = src.match(/LA_WHEEL_SWING = ([\d.]+), LA_WHEEL_STAND = \{ x: ([\d.]+), z: ([\d.]+) \}/).slice(1).map(Number), [swing, x, z] = m;
  assert.ok(Math.hypot(x + 1.3, z - 0.95) > 2.6 + 0.3, 'the bar, 2.6 long on its hinge at -1.3, does not reach him');
  const at = x * (0.95 + 0.3) / (z + 0.3); assert.ok(1.2 - at > 0.3, `at the opening he is ${at} from the middle, its post at 1.2`);
  const end = [-1.3 + Math.cos(swing) * 2.5, 0.95 + Math.sin(swing) * 2.5]; assert.ok(Math.hypot(end[0] - x, end[1] - z) < 1.5, 'his hand stays on it to the end of the swing');
  assert.match(src, /laCyl\(PF, 7\.2, 7\.2, 0\.4, M\.proxy, cc\.x/); assert.match(src, /laBox\(PF, 6\.0, 0\.1, 4\.4, M\.proxy, wc\.x/);
});
