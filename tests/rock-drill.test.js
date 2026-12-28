'use strict';
// BUG-589, BUG-590: the quarry's rock drill (assets/models/vehicles/rockdrill.glb, js/quarrydrill.js), the holes it drills and the road up to them.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { read, shapes, THREE } = require('./machine-attach.js'), { loadBundle } = require('./bundle-sandbox');
const FILE = path.join(__dirname, '../assets/models/vehicles/rockdrill.glb'), { run } = loadBundle(), J = s => JSON.parse(run(`JSON.stringify(${s})`)), QD = J('QD');
const box = (S, re) => S.filter(s => re.test(s.name)).reduce((b, s) => ({ lo: b.lo.map((q, k) => Math.min(q, s.lo[k])), hi: b.hi.map((q, k) => Math.max(q, s.hi[k])) }), { lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] });
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a.toFixed(3)}, wanted ${b} within ${d}`);
run(`state.quarry = { ...quarryDefaultState(), stage: 5, face: 4 }`);

describe('the rock drill', () => {
  it('is an AirROC T35 on the move: 5.75 m long, 2.48 m wide, 2.43 m high, its tracks on the ground', () => {
    const root = read(FILE); root.getObjectByName('feed').rotation.z = Math.PI / 2; root.updateMatrixWorld(true);
    const all = box(shapes(root), /./); near(all.hi[0] - all.lo[0], 5.75, 0.15, 'long'); near(all.hi[2] - all.lo[2], 2.48, 0.05, 'wide'); near(all.hi[1], 2.43, 0.05, 'high'); near(all.lo[1], 0, 0.01, 'ground');
  });
  it('what the game takes for its measures is what is drawn: the levers, the steels, the box it stands in', () => {
    const root = read(FILE), at = n => root.getObjectByName(n).getWorldPosition(new THREE.Vector3()), S = shapes(root); root.updateMatrixWorld(true);
    for (const [n, s] of [['L', -1], ['R', 1]]) { near(at('mark_hand_' + n).x, QD.lever[0] + QD.grip[0], 0.002, 'grip x'); near(at('mark_hand_' + n).y, QD.lever[1] + QD.grip[1], 0.002, 'grip y'); near(at('mark_hand_' + n).z, QD.stand[1] + s * QD.lever[2], 0.002, 'grip z'); }
    const rod = box(S, /^rod1/); near(rod.hi[1] - rod.lo[1], QD.rod + 0.06, 0.02, 'steel'); near((rod.lo[0] + rod.hi[0]) / 2, QD.feed[0] + QD.steel, 0.005, 'steel x');
    const body = box(S, /^(body|lever)/); assert.ok(body.lo[0] >= QD.box[0] - QD.box[1] - 0.001 && body.hi[0] <= QD.box[0] + QD.box[1] && body.hi[2] <= QD.box[2] + 0.04, JSON.stringify([body, QD.box]));
    assert.ok(QD.lever[1] + QD.grip[1] > 0.9 && QD.lever[1] + QD.grip[1] < 1.15, 'its levers are at his chest, not his face');
  });
});
describe('a hole', () => {
  it('goes 7.3 m down with two steels, the hammer never through a steel nor off one it drives, and nothing jumps', () => {
    let was = null, most = 0;
    for (let i = 0; i <= 2000; i++) {
      const h = J(`quarryHoleAt(${i / 2000})`); most = Math.max(most, h.deep);
      if (h.at === 'down1' || h.at === 'pull1') near(h.hammer, h.rod1, 1e-6, h.at); if (h.at === 'down2' || h.at === 'pull2') { near(h.hammer, h.rod2, 1e-6, h.at); near(h.rod1, h.rod2 - QD.rod, 1e-6, 'steel on steel'); assert.ok(h.rack < 1e-6); }
      if (was) for (const k of ['rod1', 'rod2', 'rack', 'hammer', 'foot', 'deep']) assert.ok(Math.abs(h[k] - was[k]) < 0.1, `${k} jumps at ${i}`);
      was = h;
    }
    near(most, 7.32, 0.03, 'deep');
  });
  it('four of them take the 5 game minutes of before', () => { assert.equal(run('QUARRY_DRILL_MIN'), 5); assert.equal(run('QUARRY_ROW'), 4); assert.match(run('quarryDrillRow.toString()'), /ms = jobMinutesMs\(QUARRY_DRILL_MIN\)/); });
});
describe('the bench road', () => {
  for (const face of [0, 1, 4, 8, 12]) it(`face ${face}: 25 % at most, level across, and the way up to the holes and back goes over no sheer front`, () => {
    run(`state.quarry.face = ${face}`);
    const R = J('quarryBenchRoad()');
    for (let i = 1; i < R.h.length; i++) assert.ok(Math.abs(R.h[i] - R.h[i - 1]) <= 0.2501 * R.da * R.r, 'grade');
    const ys = J(`[0.35, 0.6, 0.785].map(a => [1, 3, 5, 8].map(d => { const R = quarryBenchRoad(), p = quarryRoadPoint(R, a, R.r0 + d); return getAnalyticalGroundHeight(p.x, p.z); }))`);
    for (const y of ys) assert.ok(Math.max(...y) - Math.min(...y) < 0.3, 'level across: ' + y);
    const plan = J('quarryRowPlan(state.quarry)'), h = plan[1].hole;
    assert.ok(run(`quarrySheer({ x: -190, z: -200 }, { x: ${h.x}, z: ${h.z} })`), 'straight there he goes up the front');
    for (const [a, b] of [['{ x: -160, z: -172 }', JSON.stringify(h)], [JSON.stringify(h), '{ x: -70, z: -93 }']]) {
      const way = J(`(quarryWayKept = null, quarryFootWay(${a}, ${b}))`), all = [JSON.parse(a.replace(/(\w):/g, '"$1":').replace(/""/g, '"')), ...way, JSON.parse(b.replace(/(\w):/g, '"$1":').replace(/""/g, '"'))];
      for (let i = 1; i < all.length; i++) assert.equal(run(`quarrySheer(${JSON.stringify(all[i - 1])}, ${JSON.stringify(all[i])})`), false, `leg ${i} of ${all.length}`);
    }
    assert.equal(run('quarryWayKept = null, quarryFootWay({ x: -180, z: -200 }, { x: -200, z: -190 })'), null, 'on the floor he goes straight');
  });
  it('the holes stand 3 m in from the road\'s edge and 2.5 m apart, under the drill\'s steel, on the lowest bench however far the pit has grown (BUG-601)', () => {
    run('state.quarry.face = 4'); const P = J('quarryRowPlan(state.quarry)'), reach = run('quarryShotReach(state.quarry)'); assert.equal(reach, 40);
    P.forEach((p, i) => { near(Math.hypot(p.hole.x + 212, p.hole.z + 212) - reach, 4.9, 0.01, 'crest'); if (i) near(Math.hypot(p.hole.x - P[i - 1].hole.x, p.hole.z - P[i - 1].hole.z), 4, 0.05, 'gap');
      const at = J(`quarryDrillAt(${QD.feed[0] + QD.steel}, ${QD.feed[2]}, ${JSON.stringify(p)})`); near(Math.hypot(at.x - p.hole.x, at.z - p.hole.z), 0, 0.01, 'steel over hole'); });
  });
  it('it is parked 35 m and more from every shot, out at the foot of the road', () => { for (let f = 0; f < 14; f++) { run(`state.quarry.face = ${f}`); const d = J('quarryShotFace(state.quarry)'), P = J('QD_PARK'); assert.ok(Math.hypot(P.x - d.x, P.z - d.z) > 55, 'face ' + f); } });
  it('the rock comes down at the foot of the face that was shot, on the yard\'s floor, and stays there with the notch cut (BUG-601)', () => {
    for (const f of [2, 4, 8, 16, 30]) {
      run(`state.quarry.face = ${f}; state.worldEdits = []; earthVersion++`); const face = J('quarryShotFace(state.quarry)'), at = J(`quarryMuckAt(${JSON.stringify(face)})`), y = q => run(`getAnalyticalGroundHeight(${q.x}, ${q.z})`), crest = J('quarryRowPlan(state.quarry)').map(p => p.hole);
      assert.ok(y(at) < run('SITE.quarry.floorY') + 0.5, `face ${f}: on the floor`); assert.ok(Math.hypot(face.x - at.x, face.z - at.z) < 6, `face ${f}: ${Math.hypot(face.x - at.x, face.z - at.z)} u from the shot`);
      for (const h of crest) { assert.ok(y(h) > 11, `face ${f}: the holes stand on the bench over it`); assert.ok(Math.hypot(h.x - at.x, h.z - at.z) < 12); }
      run(`(() => { for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.hypot(x, z) < 9) earthSet(Math.floor(${face.x} / EARTH_CELL) + x, Math.floor(${face.z} / EARTH_CELL) + z, -11); earthVersion++; })()`);
      assert.ok(y(face) < 3, 'the shot has cut its notch'); assert.deepEqual(J(`quarryMuckAt(${JSON.stringify(face)})`), at);
      run(`quarryFaceWhole(${JSON.stringify(face)})`); assert.ok(y(face) > 11, 'whole again for the next one'); assert.equal(run("state.worldEdits.filter(e => e.type === 'earth').length"), 0);
    }
    run('state.quarry.face = 4');
  });
  it('the notch closes only between shifts, with him and the camera far off and not looking', () => {
    const seen = (bot, cam, at) => run(`(() => { const F = quarryShotFace(state.quarry), k = camera, d = Math.SQRT1_2 * Math.sign(${at} - ${cam}); camera = { position: { x: ${cam}, y: 6, z: ${cam} }, updateMatrixWorld() {}, matrixWorld: { elements: [0, 0, 0, 0, 0, 0, 0, 0, -d, 0, -d, 0, 0, 0, 0, 1] } }; state.botPos = { x: ${bot}, z: ${bot} }; const r = quarryFaceSeen(F); camera = k; return r; })()`);
    assert.equal(seen(0, 5, 100), false, 'at home, looking away'); assert.equal(seen(0, 5, -100), true, 'at home, looking there'); assert.equal(seen(-200, 5, 100), true, 'he is there'); assert.equal(seen(0, -180, 100), true, 'the camera is there');
  });
  it('with the last notch still open the drill, its tracks and its holes keep clear of it, on the road, and his walk behind it is never shut', () => {
    const r = J(`(() => { const Q = state.quarry, F = quarryShotFace(Q), R = quarryBenchRoad(Q), set = h => { for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.hypot(x, z) <= 9) earthSet(Math.floor(F.x / EARTH_CELL) + x, Math.floor(F.z / EARTH_CELL) + z, h); earthVersion++; };
      set(-11); const way = quarryDrillWay(Q, { x: -178, z: -252 }).concat(quarryRowPlan(Q).map(p => p.hole)), d = p => Math.hypot(p.x + 212, p.z + 212), on = quarryRowPlan(Q).map(p => p.hole).map(d); Object.assign(quarryDrill, { x: quarryRowPlan(Q)[3].x, z: quarryRowPlan(Q)[3].z }); const back = quarryDrillWay(Q, QD_PARK).slice(0, -1);
      quarryDrill.held = true; quarryWayKept = null; const shut = quarryFootWay({ x: -245, z: -244 }, { x: -230, z: -232 }); quarryDrill.held = false; const o = { near: Math.min(...back.map(p => Math.hypot(p.x - F.x, p.z - F.z))), far: Math.max(...on), r1: R.r1, shut }; set(0); return o; })()`);
    assert.ok(r.near > 4.5 + 2, 'tracks ' + r.near + ' u from the middle of the notch'); assert.ok(r.far + 2 <= r.r1, 'on the road'); assert.equal(r.shut, null);
  });
  it('its place in the save follows it along the row, not only as he lets go of it', () => {
    const r = J(`(() => { quarryDrillPose = () => {}; quarryDrillLevers = () => {}; const D = quarryDrill, was = { ...D }, P = quarryRowPlan(state.quarry); Object.assign(D, { x: P[0].x, z: P[0].z, b: P[0].b, lay: 1, keepIn: 0, turn: 0, v: 0, job: { way: [{ x: P[0].x, z: P[0].z }, { x: P[2].x, z: P[2].z }], i: 0 } }); let far = 0; for (let i = 0; i < 300; i++) { quarryDrillGo(1 / 30); far = Math.max(far, Math.hypot(state.quarry.drill.x - D.x, state.quarry.drill.z - D.z)); } const o = { far, gone: Math.hypot(D.x - P[0].x, D.z - P[0].z) }; Object.assign(D, was); return o; })()`);
    assert.ok(r.gone > 5, 'it went ' + r.gone); assert.ok(r.far < 1.4, 'off by ' + r.far);
  });
  it('no road before the benches are cut', () => { run('state.quarry.stage = 4'); assert.equal(run('quarryBenchRoad()'), null); run('state.quarry.stage = 5'); });
});
