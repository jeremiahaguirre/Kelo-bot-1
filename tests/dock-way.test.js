'use strict';
// js/vehicles.js, js/scene.js, js/solid.js: the way from the beach onto the dock, and where he rows.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
// (a day in summer, open water: from 25 December on, by the real date, the lake was frozen here and he walked on it)
run('ensureCalendar(); state.calendar.startDayOfYear = 200; state.calendar.epoch = Date.now();');
describe('the boards from the beach to the dock', () => {
  it('begin on dry ground and rise without a step to the deck, no steeper than 15 degrees', () => {
    const r = JSON.parse(run(`(() => { dockGroup = {}; const W = DOCK_WAY, D = DOCK_DECK, ys = []; for (let z = W.z0; z <= D.z0 + 0.2; z += 0.1) ys.push(dockDeckTopAt(D.x, z));
      return JSON.stringify({ ys, ground: getAnalyticalGroundHeight(D.x, W.z0), before: keloFloorAt(D.x, W.z0 - 0.05), water: WATER_LEVEL, beside: dockDeckTopAt(D.x + W.half + 0.1, 11) }); })()`));
    assert.ok(r.ground > r.water + 0.1, 'its foot is dry: ' + r.ground);
    assert.ok(r.ys[0] - r.before >= 0 && r.ys[0] - r.before < 0.1, 'onto it: ' + (r.ys[0] - r.before));
    for (let i = 1; i < r.ys.length; i++) { const up = (r.ys[i] - r.ys[i - 1]) / 0.1; assert.ok(up >= -1e-9 && up < Math.tan(15 * Math.PI / 180), 'at ' + i + ': ' + up); }
    assert.equal(r.beside, null);
  });
  it('his way onto the dock leads over them, not through the water and up its side', () => {
    const r = JSON.parse(run(`(() => { dockGroup = {}; worldObstacles = []; const to = { x: 2.2, z: DOCK_DECK.z1 - 0.52 }, out = [];
      for (const from of [{ x: 14, z: 4 }, { x: -9, z: 5 }]) { const way = [from, ...findPath(from, to)]; let deep = 0, end = way[way.length - 1];
        for (let i = 1; i < way.length; i++) for (let k = 0; k <= 40; k++) { const x = way[i - 1].x + (way[i].x - way[i - 1].x) * k / 40, z = way[i - 1].z + (way[i].z - way[i - 1].z) * k / 40; if (dockDeckTopAt(x, z) === null) deep = Math.max(deep, WATER_LEVEL - getAnalyticalGroundHeight(x, z)); }
        out.push([deep, Math.hypot(end.x - to.x, end.z - to.z)]); } return JSON.stringify(out); })()`));
    for (const [deep, off] of r) { assert.ok(deep < 0.2, 'wades ' + deep); assert.ok(off < 0.5, 'ends ' + off + ' u short'); }
  });
});
describe('where he rows', () => {
  const next = (from, to, things) => JSON.parse(run(`JSON.stringify(boatRoundPoint(${JSON.stringify(from)}, ${JSON.stringify(to)}, ${JSON.stringify(things)}, () => true))`));
  const buoy = { x0: -14.4, x1: -13.6, z0: 23.6, z1: 24.4 }, wide = { x0: 0, x1: 12, z0: 26, z1: 28 };
  it('straight on with nothing in the way, round a buoy or Ogopogo, and there all the same', () => {
    assert.deepEqual(next({ x: 0, z: 20 }, { x: -20, z: 20 }, [buoy]), { x: -20, z: 20 });
    for (const [from, to, t] of [[{ x: -2, z: 22 }, { x: -22, z: 26 }, buoy], [{ x: -13.9, z: 12 }, { x: -13.9, z: 36 }, buoy], [{ x: 3, z: 19 }, { x: 8, z: 36 }, wide]]) {
      let p = { ...from }, least = 99, n = 0;
      for (; n < 2000 && Math.hypot(p.x - to.x, p.z - to.z) > 0.2; n++) { const q = next(p, to, [t]), L = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = Math.min(0.1, L); p = { x: p.x + (q.x - p.x) / L * d, z: p.z + (q.z - p.z) / L * d }; least = Math.min(least, Math.hypot(Math.max(t.x0 - p.x, 0, p.x - t.x1), Math.max(t.z0 - p.z, 0, p.z - t.z1))); }
      assert.ok(n < 2000, 'there'); assert.ok(least > 3.2, 'clear of it by ' + least);
    }
  });
  it('the dock beside his berth is nothing to go round', () => assert.deepEqual(next({ x: 2.2, z: 16.4 }, { x: -12, z: 23 }, [{ x0: -2.1, x1: 6.3, z0: 13, z1: 14.9 }]), { x: -12, z: 23 }));
});
describe('the berths and the way out of the boat (BUG-348)', () => {
  it('three boats lie at the dock\'s three berths, each within a step of the boards', () => {
    const r = JSON.parse(run(`(() => { const was = state.vehicles; state.vehicles = []; const out = [];
      for (const name of ['A rowboat', 'A canoe', 'A kayak']) { const type = vehicleTypeFor(name), s = pickFreeParkingSlot(parkingSlotsFor(type, name), type, name); state.vehicles.push({ id: name, name, kind: 'boat', x: s[0], z: s[1], rotY: BOAT_ROT_Y }); out.push([s[0], s[1], boardingSpot(state.vehicles[state.vehicles.length - 1]).x]); }
      state.vehicles = was; return JSON.stringify(out); })()`));
    assert.deepEqual(r.map(q => q[0]).sort((a, b) => a - b), [-1, 2.2, 5.4]);
    for (const [x, , at] of r) assert.ok(Math.abs(x - at) < 0.7, `boards at ${at}, boat at ${x}`);
  });
  it('every boat\'s stern lies at the boards, not over them, and he can step off it', () => {
    const r = JSON.parse(run(`JSON.stringify(['A rowboat', 'Cedar-strip canoe', 'A kayak', 'Wooden sea kayak'].map(n => { const s = parkingSlotsFor(vehicleTypeFor(n), n)[0]; return [s[1] - boatHalfLength(n) - DOCK_DECK.z1, s[1] - (DOCK_DECK.z1 - 0.52) - boatHalfLength(n) - 1.1]; }))`));
    for (const [gap, far] of r) { assert.ok(gap > 0.1 && gap < 0.45, 'gap ' + gap); assert.ok(far <= 0, 'too far by ' + far); }
  });
  it('no "I can\'t breathe" half way out of the boat, nor on the boards; in the deep water by himself there is', () => {
    const r = JSON.parse(run(`(() => { dockGroup = {}; const said = [], nd = nearlyDrown, was = { ...state.botPos }; nearlyDrown = () => said.push(1); state.riding = null; state.isSleeping = false; const at = (x, z, climb) => { said.length = 0; lastNearDrowning = 0; state.botPos = { x, z }; vehClimb = climb; checkDeepWater(); vehClimb = null; return said.length; };
      const out = [at(2, 17, { id: 'b' }), at(-1.9, 14.8, null), at(2, 20, null)]; nearlyDrown = nd; state.botPos = was; return JSON.stringify(out); })()`));
    assert.deepEqual(r, [0, 0, 1]);
  });
  it('over the boat\'s side he stays above the water, up to the boards', () => {
    const r = JSON.parse(run(`(() => { dockGroup = {}; const was = state.vehicles; state.vehicles = [{ id: 'b', name: 'A canoe', kind: 'boat', x: 2.2, z: 19 }]; vehClimb = { id: 'b', dir: 'out', from: { x: 2.2, z: 19 }, to: { x: 2.2, z: 14.4 } };
      const ys = []; for (let z = 19; z >= 14.4; z -= 0.1) ys.push(keloFloorAt(2.2, z)); const far = boatClimbFloorAt(8, 17); vehClimb = null; const bed = keloFloorAt(2.2, 17); state.vehicles = was; return JSON.stringify({ ys, far, bed, water: WATER_LEVEL, top: DOCK_DECK.top }); })()`));
    r.ys.forEach((y, i) => { assert.ok(y > r.water, i + ': ' + y); if (i) assert.ok(y - r.ys[i - 1] > -1e-9 && y - r.ys[i - 1] < 0.06, 'step ' + (y - r.ys[i - 1])); });
    assert.equal(r.far, null); assert.ok(r.bed < r.water - 1); assert.ok(Math.abs(r.ys[r.ys.length - 1] - r.top) < 1e-6);
  });
  it('Ogopogo\'s water is where he swims, clear of the boats shoving off', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'scene.js'), 'utf8'), z = +src.match(/ogopogoGroup\.position\.set\(6, -0\.2, ([\d.]+)\)/)[1];
    const [B, off] = JSON.parse(run('JSON.stringify([BOAT_OGOPOGO, boatOffBerth({ x: 2.2, z: 18.2 }).z])'));
    assert.equal((B.z0 + B.z1) / 2, z); assert.ok(B.z0 - off > 3.3 + 0.5);
  });
  it('BUG-382: from out in front of a berth his oars (3 u to each side) go clear of the longest boat beside it; its real length is what he rows round', () => {
    const r = JSON.parse(run(`(() => { const T = { mode: 'water' }, out = []; for (const n of ['A rowboat', 'A canoe', 'A kayak', 'Wooden sea kayak']) { const s = parkingSlotsFor(vehicleTypeFor(n), n)[0]; out.push([n, boatOffBerth({ x: 2.2, z: 18.2 }).z - 2.97 - (s[1] + boatHalfLength(n))]); } return JSON.stringify(out); })()`));
    for (const [n, room] of r) if (n !== 'Wooden sea kayak') assert.ok(room > 0.25, n + ' ' + room);
    assert.match(run('boatThings.toString()'), /boatHalfLength\(v\.name\)/);
  });
  it('BUG-382: the rings his oars leave on the water are no thing that could hold a boat', () => {
    assert.equal(run(`(() => { const ring = { isMesh: true, name: '', parent: null, userData: {}, geometry: { attributes: { position: {} } }, material: { transparent: true, depthWrite: false } }; const was = solidThing(ring); ring.userData.solidPass = true; return was + ' ' + solidThing(ring); })()`), 'true false');
    assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'vehicles.js'), 'utf8'), /ring\.userData\.solidPass = true/);
  });
  it('the place on the lake a boat off its trailer goes to is out of that water (it lay there and he swam into it)', () => {
    assert.equal(run('boatInBox(TRIP_PLACES.lake, BOAT_OGOPOGO, 3.3) || !boatAfloatAt(TRIP_PLACES.lake.x, TRIP_PLACES.lake.z)'), false);
  });
});
describe('trips on wheels (BUG-347)', () => {
  it('an airplane does not go by road', () => {
    const r = JSON.parse(run(`(() => { const sl = snowLies; snowLies = () => false; const p = planTrip({ id: 'v', name: 'Home-built ultralight airplane', x: 60, z: -150, rotY: 0, fuel: 100 }, null); snowLies = sl; return JSON.stringify([p.ok, tripOnWheels({ name: 'Home-built ultralight airplane' }), tripOnWheels({ name: 'A mountain bike' }), tripOnWheels({ name: 'A dump truck' }), tripOnWheels({ name: 'A KX308 excavator' }), tripOnWheels({ name: 'A crawler bulldozer with a six-way blade' })]); })()`));
    assert.deepEqual(r, [false, false, true, true, false, false]);
  });
  it('the bike gets to the mountain from the shore as from the yard; so does the e-scooter', () => {
    const r = JSON.parse(run(`(() => { const out = [], sl = snowLies; currentSeason = () => 'Summer'; snowLies = () => false; state.knowHow = state.knowHow || {}; for (const name of ['A mountain bike', 'Stand-up electric scooter']) for (const [x, z] of [[24.8, -29.8], [10.3, 9.8]]) { const p = planTrip({ id: 'v', name, x, z, rotY: 0, charge: 100 }, 'mountain'); out.push([p.ok, p.mode, p.why, Math.round(p.length || 0)]); } snowLies = sl; return JSON.stringify(out); })()`));
    for (const [ok, mode, why, len] of r) { assert.ok(ok, why); assert.equal(mode, 'direct'); assert.ok(len > 4); }
  });
});
