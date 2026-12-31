'use strict';

// The oil change with the real tools (js/oilchange.js): which machine goes where, the pan and what lies on it, how it rolls, the
// wrenches on the bolt and in his reach, old saves.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const DIR = path.join(__dirname, '..', 'assets/models/items');
let run;
before(async () => {
  ({ run } = loadReal());
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), scenes = {};
  for (const [name, f] of Object.entries({ 'oil drain pan': 'oil-drain-pan', 'combination wrench': 'combination-wrench', 'oil filter wrench': 'filter-wrench', 'heavy-duty oil filter': 'hd-oil-filter', 'jug of engine oil': 'oil-jug', funnel: 'oil-funnel', dipstick: 'engine-dipstick', 'waste oil drum': 'oil-drum' })) {
    const b = fs.readFileSync(path.join(DIR, `${f}.glb`));
    scenes[name] = (await new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j))).scene;
  }
  run('(s => { globalThis.__oil = s; })')(scenes);
  await run(`(async () => { oilModel = async n => __oil[n].clone(true); realModelEntry = () => ({}); buildGarageHall3D(); oilKit = null; await (oilKitLoading || 0); oilKit = await oilKitMake(); })()`);
  assert.ok(run('Boolean(oilKit)'), 'the things for an oil change are made');
});
const J = s => JSON.parse(run(`JSON.stringify(${s})`));

describe('the oil change', () => {
  it('cars go on the four-post lift, big machines on wheels on the column lifts, tracked and drum ones stay on the floor', () => {
    const r = J(`(() => { const f = vehicleSizeOf; vehicleSizeOf = v => (v.kind === 'truck' ? { x: 12.8, y: 5, z: 5.5 } : null); const o = {}; ['pickup', 'truck', 'mixer', 'wrecker', 'graintruck', 'grader', 'combine', 'dozer', 'excavator', 'paver', 'soilroller', 'tandemroller'].forEach(kind => { o[kind] = garageLiftFor({ kind }, 'oil'); }); o.tires = garageLiftFor({ kind: 'dozer' }, 'tires'); vehicleSizeOf = f; return o; })()`);
    assert.equal(r.pickup, 'lift4');
    for (const k of ['truck', 'mixer', 'wrecker', 'graintruck', 'grader', 'combine']) assert.equal(r[k], 'columns', k);
    for (const k of ['dozer', 'excavator', 'paver', 'soilroller', 'tandemroller']) assert.equal(r[k], 'floor', k);
    assert.equal(r.tires, 'floor', 'no lift for a machine without wheels, whatever the job (BUG-186)');
    assert.equal(run(`garageHallWanted({ kind: 'dozer' }, { service: 'oil' })`), false);
  });
  it('beside a machine on the floor his feet are far enough out for what comes over his head, his hands still in reach (BUG-407)', () => {
    const r = J(`(() => { const G = wnBuilt.hall.position, F = G.y + HALL_FLOOR_Y, spot = hallLiftSpot('floor'), out = {}, was = oilJob;
      for (const [name, over] of [['flat', 0], ['cab over it', 0.14], ['far over it', 1.4]]) {
        const v = { id: 'side-' + name, kind: 'excavator', name: 'Excavator' }, m = new THREE.Group(), box = (w, h, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), new THREE.MeshBasicMaterial()); b.position.y = y; m.add(b); };
        box(3, 1.2, 0.6); box(3 + 2 * over, 1.6, 2.2); m.position.set(G.x + spot.x, F, G.z + spot.z); scene.add(m); vehicleMeshes[v.id] = m; oilJob = { v, hyd: true, done: {} };
        try { const S = oilSpec(v); out[name] = { hand: S.plug.x - S.stand.x, head: spot.x - 1.5 - over - S.stand.x, arm: Math.hypot(S.plug.x - S.stand.x - KELO_SHOULDER.x * Math.cos(OIL_SIDE_ON), S.plug.z - S.stand.z + KELO_SHOULDER.x * Math.sin(OIL_SIDE_ON)) }; } finally { oilJob = was; scene.remove(m); delete vehicleMeshes[v.id]; }
      } return out; })()`);
    assert.ok(Math.abs(r.flat.hand - 0.55) < 0.06, JSON.stringify(r)); assert.ok(r['cab over it'].head > 0.58 && r['cab over it'].arm < 0.62, JSON.stringify(r));   // (0.54 and 0.75 while he leaned over it; he bends his knees now and his head stays back, tests/oil-head-room.test.js, BUG-467; and he is half side-on, that shoulder toward it, OIL_SIDE_ON: arm, from there to the plug, over the floor)
    assert.ok(r['far over it'].hand < 0.91, 'never out of reach: ' + JSON.stringify(r));
  });
  it('the column lifts go to the wheels and back by his hands, one at a time, his side first (BUG-406)', async () => {
    const r = JSON.parse(await run(`(async () => { const U = wnBuilt.hall.userData.parts, L = HALL_LIFT_BAY.x, was = [oilRoll, indoorTrip.active, indoorTrip.pos], G = wnBuilt.hall.position, log = [], walks = []; let near = 9, step = 0, bar = 0;
      indoorTrip.active = true; indoorTrip.pos = { x: G.x + L - 4.5, y: 0, z: G.z + 1.4 };
      const site = { group: wnBuilt.hall }, ctx = { site, walk: async (x, z) => { walks.push([x, z]); } }, round = garageHallMachineKeys().flatMap(hallMachineCircles).concat(hallBenchCircles(), oilCircles()), at = () => U.stands.map(c => [c.position.x - L, c.position.z]);
      oilRoll = async (c, R, P) => { log.push(R.column); hallRolling = R; const others = hallFixedCircles().length; hallRolling = null; P.forEach((p, i) => { oilPut(R, p); const h = oilHimAt(R, p), b = R.g.localToWorld(new THREE.Vector3(-R.len, R.gy, 0)); near = Math.min(near, ...round.map(o => Math.hypot(o.x - h.x, o.z - h.z) - o.r)); if (i) step = Math.max(step, Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z)); bar = Math.max(bar, Math.abs(Math.hypot(b.x - G.x - h.x, b.z - G.z - h.z) - OIL_HIM)); }); return log.length !== 6; };
      try { hallColumnsRoll(0); const ok = await hallColumnsPush(ctx, true), inn = at(), r1 = U.rolled, n = hallFixedCircles().length; const half = await hallColumnsPush(ctx, false), r2 = hallColumnsIn(), first = log.slice(); const back = await hallColumnsPush(ctx, false);
        return JSON.stringify({ ok, inn, r1, half, r2, first, all: log, back, out: at(), r3: U.rolled, near, step, bar, home: walks[4], last: walks[walks.length - 1], start: [L - 4.5, 1.4] }); }
      finally { [oilRoll, indoorTrip.active, indoorTrip.pos] = was; hallColumnsRoll(0); } })()`)), C = J('HALL_COLUMNS'), O = J('HALL_COLUMNS_OUT'), same = (a, b) => a.every((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) < 1e-6);
    assert.ok(r.ok && r.r1 === 1 && same(r.inn, C), 'all four at the wheels: ' + JSON.stringify(r)); assert.deepEqual(r.first.slice(0, 2).sort(), [0, 2], 'the two on his side first');
    assert.ok(!r.half && r.r2, 'called away at the second: the others still count as in'); assert.equal(r.all.length, 4 + 2 + 2, 'gone on with, only the two that are not out yet');
    assert.ok(r.back && r.r3 === 0 && same(r.out, O), 'and all out again'); assert.ok(r.near > 0.4, 'he has room beside what stands there: ' + r.near); assert.ok(r.step < 0.09 && r.bar < 1e-6, JSON.stringify([r.step, r.bar])); assert.ok(Math.abs(r.home[0] + 8.5) < 1e-6);
    assert.ok(Math.hypot(r.last[0] - r.start[0], r.last[1] - r.start[1]) > 1, 'drawn back, he does not go to where he stood, one of them may stand there: ' + r.last);
  });
  it('from a spot that a column has rolled over meanwhile he goes back beside its handle, not into it', async () => {
    const r = JSON.parse(await run(`(async () => { const L = HALL_LIFT_BAY.x, was = [oilRoll, indoorTrip.active, indoorTrip.pos], G = wnBuilt.hall.position, out = [];
      indoorTrip.active = true; oilRoll = async (c, R, P) => { P.forEach(p => oilPut(R, p)); return true; };
      try { for (const x of [-3.1, 3.1, -4.5]) { hallColumnsRoll(0); indoorTrip.pos = { x: G.x + L + x, y: 0, z: G.z + 3.6 }; const walks = []; await hallColumnsPush({ site: { group: wnBuilt.hall }, walk: async (a, b) => { walks.push([a - L, b]); } }, true); out.push(walks[walks.length - 1]); } return JSON.stringify(out); }
      finally { [oilRoll, indoorTrip.active, indoorTrip.pos] = was; hallColumnsRoll(0); } })()`)), C = J('HALL_COLUMNS'), bar = J('HALL_COLUMN_BAR');
    r.forEach(([x, z], i) => { assert.ok(Math.abs(x) > Math.abs(C[0][0]) + bar + 0.4, 'he ends ' + x + ' from the lane'); assert.equal(Math.sign(x), [-1, 1, -1][i]); assert.ok(Math.abs(z - 3.6) < 1e-6); });
  });
  it('drawn back out, he does not walk back to where he stood: one of them stands there (BUG-556)', async () => {
    const r = JSON.parse(await run(`(async () => { const L = HALL_LIFT_BAY.x, was = [oilRoll, indoorTrip.active, indoorTrip.pos], G = wnBuilt.hall.position, last = [];
      indoorTrip.active = true; const ends = []; oilRoll = async (c, R, P) => { P.forEach(p => oilPut(R, p)); ends.push(R.column); return true; };
      try { hallColumnsRoll(1); indoorTrip.pos = { x: G.x + L - 3, y: 0, z: G.z + 3.6 }; const walks = []; const ok = await hallColumnsPush({ site: { group: wnBuilt.hall }, walk: async (a, b) => { walks.push([a, b]); } }, false); return JSON.stringify({ ok, rolled: ends.length, walks: walks.length }); }
      finally { [oilRoll, indoorTrip.active, indoorTrip.pos] = was; hallColumnsRoll(0); } })()`));
    assert.ok(r.ok); assert.equal(r.rolled, 4); assert.equal(r.walks, 4, 'one walk to each of the four, none after the last');
  });
  it('at the wheels of a truck on the column lifts he stands between two of them, never where one stands (BUG-557)', () => {
    const r = J(`(() => { const out = {}, w = vehicleSizeOf, l = garageLiftFor; vehicleSizeOf = () => ({ x: 12, y: 5, z: 4 }); garageLiftFor = () => 'columns';
      try { for (const s of ['tires', 'brakes', 'oil', 'battery']) { const v = { id: 'q1', name: 'Dump Truck', kind: 'truck', x: 0, z: 0 }, P = WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: s }); out[s] = P.stops.map(q => q.stand).filter(Boolean).map(q => [q.x - HALL_LIFT_BAY.x, q.z]); } } finally { vehicleSizeOf = w; garageLiftFor = l; } return out; })()`), C = J('HALL_COLUMNS'), bar = J('HALL_COLUMN_BAR');
    let n = 0; for (const s in r) for (const [x, z] of r[s]) { n++; for (const [cx, cz] of C) assert.ok(Math.abs(z - cz) > 0.6 + 0.4 || Math.abs(x) > Math.abs(cx) + bar + 0.4 || Math.sign(x) !== Math.sign(cx), `${s}: he stands at ${x}, ${z}, a column at ${cx}, ${cz}`); }
    assert.ok(n >= 8, n + ' places');
  });
  it('the pan is its real size on the floor, and the wrenches and filters lie on it, clear of each other', () => {
    const r = J(`(() => { const K = oilKit, P = K.pan, box = o => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o, true); }, q = b => [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z];
      oilPut(P, { x: 0, z: 0, h: -Math.PI / 2 }); const o = { pan: q(box(K.M.pan)), fl: wnBuilt.hall.position.y + HALL_FLOOR_Y, on: {} };
      ['filterNew', 'filterOld', 'airNew', 'airOld'].forEach(k => { K[k].visible = true; o.on[k] = q(box(K[k])); K[k].visible = false; }); o.on.rings = q(box(K.ringNew)); ['wrench', 'filterWrench'].forEach(k => { o.on[k] = q(box(K.tools[k].g)); }); oilPut(P, OIL_HOME.pan); return o; })()`);
    const [x0, x1, y0, y1, z0, z1] = r.pan;
    assert.ok(Math.abs((x1 - x0) / 1.6 - 0.876) < 0.01 && Math.abs((z1 - z0) / 1.6 - 0.527) < 0.01 && Math.abs(y0 - r.fl) < 0.01, 'pan ' + r.pan);
    const L = Object.entries(r.on);
    for (const [k, b] of L) {
      assert.ok(b[0] > x0 - 0.02 && b[1] < x1 + 0.02 && b[4] > z0 - 0.02 && b[5] < z1 + 0.02, `${k} on the pan: ${b} in ${r.pan}`);
      assert.ok(Math.abs(b[2] - y1) < 0.03, `${k} lies on the grate: ${b[2]} ${y1}`);
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i][1], b = L[j][1], over = Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[5], b[5]) - Math.max(a[4], b[4]) > 0.01;
      assert.ok(!over, `${L[i][0]} and ${L[j][0]} lie in each other`);
    }
  });
  it('pushed, it goes down the line ahead of him, he behind its handle at one distance, no step over 10 cm', () => {
    const r = J(`(() => { const R = OIL_ROLL.pan, P = oilPushPoses(R, { x: -11.4, z: 10.9, h: -Math.PI / 2 }, [{ x: -2, z: 10.9 }, { x: 2, z: 3 }, { x: 8.3, z: -6.4 }]), H = P.map(p => oilHimAt(R, p)); let pan = 0, him = 0, turn = 0;
      for (let i = 1; i < P.length; i++) { pan = Math.max(pan, Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); him = Math.max(him, Math.hypot(H[i].x - H[i - 1].x, H[i].z - H[i - 1].z)); turn = Math.max(turn, Math.abs(oilTurn(P[i - 1].h, P[i].h))); } return { pan, him, turn, end: P[P.length - 1] }; })()`);
    assert.ok(r.pan <= 0.081 && r.him <= 0.1 && r.turn < 0.08, JSON.stringify(r));
    assert.ok(Math.abs(r.end.x - 8.3) < 1e-6 && Math.abs(r.end.z + 6.4) < 1e-6);
  });
  it('standing still it is not in its own way, and he walks round it only where there is room (BUG-303)', () => {
    const r = J(`(() => { const R = oilKit.pan, was = [solidExtras, routeInsideWith, oilJob], post = { x: 7.64, z: -7.4, r: 0.62 }, box = { x: 8.1, z: -3.9, r: 0.42 }; let seen = null;
      oilPut(R, { x: 8.3, z: -6.09, h: -Math.PI / 2 }); oilJob = {};
      solidExtras = () => [[-1.4, 0.2], [-1, 0], [0.4, 0], [0.6, -0.2]].map(([x, z]) => ({ x: 8.3 + x, z: -6.09 + z, r: 0.42, drawn: true })).concat({ ...box, drawn: true });
      routeInsideWith = (site, a, b, room, steps, bare) => { seen = { n: site.obstacles().length, bare }; return [{ x: a.x - 0.7, z: a.z + 0.7 }, b]; };
      try { const P = oilWay({ site: { obstacles: () => [post] } }, R, { x: -11.85, z: 10.9 }); let near = 9, step = 0;
        P.forEach((p, i) => { const h = oilHimAt(R, p); [post, box].forEach(o => { near = Math.min(near, Math.hypot(h.x - o.x, h.z - o.z) - o.r); }); if (i) step = Math.max(step, Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z)); }); return { seen, near, step, end: P[P.length - 1] }; }
      finally { [solidExtras, routeInsideWith, oilJob] = was; oilPut(R, OIL_HOME.pan); } })()`);
    assert.deepEqual(r.seen, { n: 2, bare: true }, 'the post and the box in its way, the pan itself not');
    assert.ok(r.near > 0.3, 'he comes round clear of both: ' + r.near); assert.ok(r.step < 0.09, 'step ' + r.step);
    assert.ok(Math.abs(r.end.x + 11.85) < 1e-6 && Math.abs(r.end.z - 10.9) < 1e-6);
  });
  it('its place by the drums and the way out of it are clear of the drums, the shelf, the dolly and the walls', () => {
    const r = J(`(() => { const R = OIL_ROLL.pan, out = [], others = [...OIL_HOME.drums.map(d => ({ ...d, r: 0.467 })), { ...OIL_HOME.dolly, r: 0.36 }, { ...OIL_HOME.hyd, r: 0.36 }]; let near = 9, wall = 9, himNear = 9;
      for (const p of [...oilEasePoses(OIL_HOME.pan, { x: OIL_HOME.pan.x + 3.1, z: 10.9, h: -Math.PI / 2 }), ...oilEasePoses({ x: OIL_HOME.pan.x + 3.1, z: 10.9, h: Math.PI / 2 }, OIL_HOME.pan)]) { const c = Math.sin(p.h), s = Math.cos(p.h), h = oilHimAt(R, p);
        others.forEach(o => { const dx = o.x - p.x, dz = o.z - p.z, a = Math.max(0, Math.abs(dx * c + dz * s) - 0.7), b = Math.max(0, Math.abs(dx * s - dz * c) - 0.42); near = Math.min(near, Math.hypot(a, b) - o.r); himNear = Math.min(himNear, Math.hypot(h.x - o.x, h.z - o.z) - o.r - 0.3); });
        [[0.7, 0.42], [0.7, -0.42], [-0.7, 0.42], [-0.7, -0.42]].forEach(([u, v]) => { const x = p.x + c * u + s * v, z = p.z + s * u - c * v; wall = Math.min(wall, 16 - Math.abs(x), 13 - Math.abs(z)); }); wall = Math.min(wall, 13 - Math.abs(h.z) - 0.3, 16 - Math.abs(h.x) - 0.3); }
      return { near, wall, himNear }; })()`);
    assert.ok(r.near > 0.01 && r.wall > 0.1 && r.himNear > 0.1, JSON.stringify(r));
  });
  it('the wrench\'s jaw stays on the plug through every stroke and his hand on it in reach of his shoulder', () => {
    const r = J(`(() => { const keep = { ...indoorTrip }; Object.assign(indoorTrip, { rotY: Math.PI }); const C = new THREE.Vector3(0, OIL_PLUG_Y, -0.5), S = new THREE.Vector3(-KELO_SHOULDER.x, KELO_SHOULDER.y, 0); let off = 0, far = 0, step = 0, was = null;
      for (let i = 0; i <= 600; i++) { const T = oilWrenchAt(i / 600 * 0.999, 6, false, C, 0.30 * OIL_U, 0.5), at = y => new THREE.Vector3(0, y * OIL_U, 0).applyQuaternion(T.q).add(T.p), jaw = at(0.30), hand = at(0.05);
        off = Math.max(off, Math.hypot(jaw.x - C.x, jaw.z - C.z)); far = Math.max(far, hand.distanceTo(S)); if (was) step = Math.max(step, was.distanceTo(hand)); was = hand; }
      Object.assign(indoorTrip, keep); return { off, far, step, reach: KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM }; })()`);
    assert.ok(r.off < 1e-6 && r.step < 0.05, JSON.stringify(r));
    assert.ok(r.far < r.reach + 0.15, 'in reach with a lean: ' + JSON.stringify(r));
  });
  it('an old save half way through the pit\'s three steps goes on where it was', () => {
    const r = J(`(() => [0, 1, 2, 3].map(n => { const v = { hallWork: { oil: n, tires: 2 } }; oilDone(v); return [v.oilDone, v.hallWork]; }))()`);
    assert.deepEqual(r.map(q => Object.keys(q[0]).sort().join()), ['', 'drained,plug', 'air,drained,emptied,filled,filter,plug', 'air,drained,emptied,filled,filter,plug']);
    for (const q of r) assert.deepEqual(q[1], { tires: 2 });
  });
  it('its stop is carried on after a reload whether or not the draining had run out: the filter and the fresh oil come after it', () => {
    const r = J(`(() => { const f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 9.4, y: 2.9, z: 2.8 }); const p = WORKSHOP_MACHINES.garage.plan({ vehicle: { id: 't', kind: 'pickup', name: 'A pickup' }, service: 'oil' }); vehicleSizeOf = f; return p.stops.map(q => [Boolean(q.resumable), Boolean(q.rest)]); })()`);
    assert.deepEqual(r, [[false, false], [true, true], [false, false]]);
    assert.match(fs.readFileSync(path.join(__dirname, '../js/machines.js'), 'utf8'), /own\.resumable && \(own\.rest \|\| wsCycleLeft\(rec\) > 0\)\) \{ [^\n]*return own\.act\(ctx\)/);
  });
  it('a job that comes back from a save works on his own vehicle, not on the copy saved with the job', () => {
    const r = J(`(() => { const keep = state.vehicles, f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 9.4, y: 2.9, z: 2.8 }); const own = { id: 'q', kind: 'pickup', name: 'A pickup' }, job = { vehicle: { ...own }, service: 'oil' }; state.vehicles = [own];
      WORKSHOP_MACHINES.garage.plan(job); const o = job.vehicle === own; state.vehicles = keep; vehicleSizeOf = f; return o; })()`);
    assert.equal(r, true);
  });
  it('after a reload in the middle of it the pan stands beside the machine as he left it, the new air filter still to come on it', () => {
    const r = J(`(() => { const keep = state.vehicles, K = oilKit, see = () => [K.pan.x, K.pan.z, K.pan.level, ...['filterNew', 'filterOld', 'airNew', 'airOld'].map(k => K[k].visible)];
      state.vehicles = [{ id: 'a', kind: 'pickup', name: 'A pickup', oilDone: { pan: [3, 4, 1, 0], lv: 0.15, drained: 1 }, hallStay: { x: 0, z: 0 } }]; oilPanAsLeft(); const o = [see()];
      Object.assign(state.vehicles[0].oilDone, { filter: 1 }); oilPanAsLeft(); o.push(see());
      oilPut(K.pan, OIL_HOME.pan); oilPanLevel(0); ['filterNew', 'filterOld', 'airNew', 'airOld'].forEach(k => { K[k].visible = false; }); delete state.vehicles[0].hallStay; oilPanAsLeft(); o.push(see()); state.vehicles = keep; return o; })()`);
    assert.deepEqual(r[0], [3, 4, 0.15, true, false, true, false]);
    assert.deepEqual(r[1], [3, 4, 0.15, false, true, true, false]);
    assert.deepEqual(r[2].slice(2), [0, false, false, false, false]);
  });
  it('done to the end but not booked yet: nothing is done again, he drives it home, or it is only booked; a hydraulic repair goes on with its refill', async () => {
    const r = JSON.parse(await run(`(async () => { const keep = state.vehicles, f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 9.4, y: 2.9, z: 2.8 }); const v = { id: 'q', kind: 'pickup', name: 'A pickup' }; state.vehicles = [v]; const plan = s => WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: s }), o = [];
      o.push(plan('oil').over()); v.hallDone = 'oil'; v.oilDone = { all: 1 }; o.push(plan('oil').over(), plan('tires').over()); v.hallStay = { x: 0, z: 0 }; o.push(plan('oil').over());
      const had = oilJob; oilJob = { v, done: v.oilDone, S: {} }; o.push(await oilChange({}, {})); oilJob = had;
      v.hallWork = { hydraulics: 2, tires: 1 }; o.push(oilDone(v, true)); o.push(plan('hydraulics').stops.map(q => Boolean(q.resumable && q.rest))); plan('oil').finish(); plan('hydraulics').finish(); o.push([v.oilDone || null, v.hydDone || null, v.hallDone || null, v.hallWork]); state.vehicles = keep; vehicleSizeOf = f; return JSON.stringify(o); })()`));
    assert.deepEqual(r, ['', 'book', '', 'drive', true, { drained: 1, plug: 1, filter: 1, seals: 1 }, [false, true, false], [null, null, null, { tires: 1 }]]);
  });
  it('a hydraulic repair: an old save\'s three steps go on where they were, and the lift goes up again only while there is work from below', () => {
    const r = J(`[0, 1, 2, 3].map(n => { const v = { hallWork: { hydraulics: n, tires: 2 } }, d = oilDone(v, true); return [Object.keys(d).sort().join(), v.hallWork, oilUnderDone({ hyd: true, done: d })]; })`);
    assert.deepEqual(r.map(q => q[0]), ['', 'drained,plug', 'drained,filter,plug,seals', 'drained,filled,filter,plug,seals']);
    assert.deepEqual(r.map(q => q[2]), [false, false, true, true]);
    for (const q of r) assert.deepEqual(q[1], { tires: 2 });
    assert.deepEqual(J(`[oilUnderDone({ hyd: true, done: { filter: 1 } }), oilUnderDone({ done: { filter: 1 } })]`), [false, true]);
  });
  it('its things come from the step: the same sequence for trucks and tracked machines, any machine asked for has an oil to go in', () => {
    const r = J(`(() => { const o = {}; for (const kind of ['truck', 'wrecker', 'grader', 'mixer', 'excavator', 'pickup']) { const P = oilJobParts({ v: { id: 'x', kind, name: 'A ' + kind }, hyd: true }), f = vehicleSizeOf; vehicleSizeOf = () => null; const p = WORKSHOP_MACHINES.garage.plan({ vehicle: { id: 'x', kind, name: 'A ' + kind }, service: 'hydraulics' }); vehicleSizeOf = f; o[kind] = [P.oil, P.oilLitres, p.stops.length, /oilChange/.test(String(p.stops[1].act))]; } return o; })()`);
    for (const [k, q] of Object.entries(r)) assert.deepEqual(q, ['A 20 L pail of ISO 46 hydraulic oil', 20, 3, true], k);
  });
  it('the new O-ring lies in its tin and the worn one goes with the old filter; the wrench\'s hand reaches the fitting', () => {
    const r = J(`(() => { const K = oilKit, W = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new THREE.Vector3()); }, keep = { ...indoorTrip }; Object.assign(indoorTrip, { rotY: Math.PI });
      const C = new THREE.Vector3(0.42, OIL_PLUG_Y, -0.5); let far = 0;
      for (let i = 0; i <= 200; i++) { const T = oilWrenchAt(i / 200 * 0.999, 5, false, C, 0.30 * OIL_U, -0.5); far = Math.max(far, new THREE.Vector3(0, 0.05 * OIL_U, 0).applyQuaternion(T.q).add(T.p).distanceTo(new THREE.Vector3(KELO_SHOULDER.x, KELO_SHOULDER.y, 0))); }
      Object.assign(indoorTrip, keep); return { with: K.ringOld.parent === K.filterOld, seen: K.ringOld.visible, up: W(K.ringNew).y - W(K.pan.g).y, far, reach: KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM }; })()`);
    assert.ok(r.with && !r.seen && Math.abs(r.up - (0.142 + 0.018) * 1.6) < 0.01, JSON.stringify(r));
    assert.ok(r.far < r.reach + 0.15, JSON.stringify(r));
  });
  it('drawn after him the dolly trails his hands, and he never turns it where he has no room beside the waste drum (BUG-683)', () => {
    const r = J(`(() => { const R = { ...OIL_ROLL.dolly }, D = oilHimOff(R), P = oilPullPoses(R, { x: 0, z: 0, h: Math.PI / 2 }, [{ x: D + 1, z: 1 }]), him = P.map(p => oilHimAt(R, p)), e = him[him.length - 1];
      return { d: Math.max(...P.map((p, i) => Math.abs(Math.hypot(him[i].x - p.x, him[i].z - p.z) - D))), end: [e.x - D - 1, e.z - 1], step: Math.max(...P.slice(1).map((p, i) => Math.hypot(p.x - P[i].x, p.z - P[i].z))) }; })()`);
    assert.ok(r.d < 1e-6 && Math.hypot(...r.end) < 1e-6 && r.step < 0.09, JSON.stringify(r));
    const w = J(`(() => { const was = [oilJob, oilKit]; oilJob = { rolling: null }; const R = { ...OIL_ROLL.dolly, ...OIL_HOME.dolly }, walls = [...OIL_HOME.drums.map(d => ({ ...d, r: 0.47 })), { x: -15.62, z: 4.4, r: 0.36 }, { x: -15.62, z: 5.4, r: 0.36 }, { x: -13.3, z: 7.3, r: 0.12 }, { x: -12.5, z: 7.1, r: 0.12 }], keep = routeInsideWith; routeInsideWith = (s, a, b) => [{ x: b.x, z: b.z }];
      try { const P = oilWay({ site: { ...wnBuilt, group: wnBuilt.hall, obstacles: () => walls, key: 'none' } }, R, { x: -8.3, z: 0.08, h: -Math.PI / 2 }); return Math.min(...P.map(p => { const h = oilHimAt(R, p); return Math.min(...walls.map(o => Math.hypot(o.x - h.x, o.z - h.z) - o.r)); })); } finally { [oilJob, oilKit] = was; routeInsideWith = keep; } })()`);
    assert.ok(w >= 0.33, 'his middle ' + w + ' from what stands there');
  });
  it('under a lift what is beside his head is before that shoulder: near enough for the arm on that side, never across his face; and his palm lies on the filter\'s side', () => {
    const r = J(`(() => { const G = wnBuilt.hall.position, spot = hallLiftSpot('lift4'), keep = { ...indoorTrip }, was = oilJob, v = { id: 'up', kind: 'pickup', name: 'Pickup' }, m = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 8), new THREE.MeshBasicMaterial()); b.position.y = 1.2; m.add(b); m.position.set(G.x + spot.x, G.y + HALL_FLOOR_Y, G.z + spot.z); scene.add(m); vehicleMeshes[v.id] = m; oilJob = { v, done: {} };
      try { const S = oilSpec(v), T = oilAhead(S), rot = Math.atan2(T.x - G.x - S.stand.x, T.z - G.z - S.stand.z), own = q => { const dx = q.x - S.stand.x, dz = q.z - S.stand.z; return [dx * Math.cos(rot) - dz * Math.sin(rot), dx * Math.sin(rot) + dz * Math.cos(rot)]; };
        Object.assign(indoorTrip, { active: true, pos: { x: G.x + S.stand.x, y: 0, z: G.z + S.stand.z }, rotY: rot }); const o = new THREE.Group(); o.position.set(0, 2, 0); o.scale.setScalar(OIL_U); const p = oilCanHold(o, 0.25, OIL_CAN_R)();
        return { filter: own(S.filter), line: own(S.line), sh: KELO_SHOULDER.x, palm: Math.hypot(p.x, p.z), rad: OIL_CAN_R * OIL_U }; } finally { Object.assign(indoorTrip, keep); oilJob = was; scene.remove(m); delete vehicleMeshes[v.id]; } })()`);
    assert.ok(Math.abs(r.filter[0] - r.sh) < 0.1 && r.filter[1] < 0.55, JSON.stringify(r)); assert.ok(Math.abs(r.line[0] + r.sh) < 0.12 && r.line[1] < 0.55, JSON.stringify(r)); assert.ok(Math.abs(r.palm - r.rad) < 1e-6, JSON.stringify(r));
  });
});
