'use strict';
// PLANE-1: the airplane's trip on its trailer (js/planehaul.js). Seen live: .claude/handoffs/fix-airplane-trailer/haul.cjs
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), get = x => JSON.parse(run(`JSON.stringify(${x})`));

describe('the airplane\'s trip on its trailer', () => {
  it('backs from its parking place onto each hangar\'s lane: a smooth way, the pickup never folds against it, straight at the end', () => {
    for (const H of ['ws', 'north']) {
      const W = get(`planeYardWay('${H}')`), P = W.pts, X = run(`PLANE_HALLS.${H}.lane()`), out = run(`PLANE_HALLS.${H}.out`);
      let fold = 0; const ang = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      for (let i = 1; i < P.length; i++) {
        assert.ok(Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) < 0.11, H + ' step'); assert.ok(ang(P[i].b, P[i - 1].b) < 0.012, H + ' turn');
        fold = Math.max(fold, ang(P[i].th, P[i].b + Math.PI / 2));
      }
      assert.ok(fold < 0.9, `${H}: the pickup folds ${fold}`);
      const e = P[P.length - 1]; assert.ok(Math.abs(e.x - X) < 1e-6 && ang(e.b, -out * Math.PI / 2) < 1e-6 && ang(e.th, e.b + Math.PI / 2) < 0.01, H + ' straight in the bay');
      assert.ok(W.line > 0 && W.line < W.bay);
    }
  });
  it('and from where the road brought it, a little askew', () => {
    const W = get('planeWayFrom("north", { x: 34.2, z: -169.8, b: -2.91 }, -2.91 + Math.PI / 2)'), P = W.pts, e = P[P.length - 1];
    assert.ok(Math.abs(P[0].x - 34.2) < 1e-6 && Math.abs(e.x - run('PLANE_HALLS.north.lane()')) < 1e-6);
    for (let i = 1; i < P.length; i++) assert.ok(Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) < 0.12);
    assert.equal(run('planeWayFrom("ws", { x: 20, z: 10, b: 0 }, null)'), null, 'its back away from the lane');
  });
  it('the body goes up the ramp without a step: its wheels on ground, ramp and deck', () => {
    const at = x => get(`planeBodyOn(${x})`), a = run('PLANE_HAUL.start'), b = run('PLANE_HAUL.on'); let was = at(a);
    assert.ok(Math.abs(was.y) < 1e-9 && Math.abs(was.pitch) < 1e-9); for (let x = a; x <= b; x += 0.01) { const q = at(x); assert.ok(Math.abs(q.y - was.y) < 0.012 && Math.abs(q.pitch - was.pitch) < 0.012); was = q; }
    assert.ok(Math.abs(at(b).y - run('PLANE_TRAILER.deck')) < 1e-9 && Math.abs(at(b).pitch) < 1e-9);
  });
  it('a save in the middle keeps it: the state has a place for the trip, and airplane, trailer and pickup stay where they stand on the road', () => {
    assert.ok(run("Object.prototype.hasOwnProperty.call(state, 'planeTrip')"), 'only what state has is read back from a save');
    const at = trip => get(`(() => { const keep = [state.vehicles, state.planeTrip, builtAirplane]; try {
      const v = { id: 'p', name: 'An ultralight airplane', x: 62, z: -60 }; builtAirplane = () => ({ v, p: {} });
      state.vehicles = [v, { id: 't', name: 'An aircraft trailer with a winch and wing racks', kind: 'trailer', x: 62, z: -60 }, { id: 'w', name: 'A pickup truck with a tow hitch', kind: 'pickup', x: 62, z: -72 }];
      state.planeTrip = ${trip}; reparkOldVehicles(); return state.vehicles.map(o => [o.x, o.z]); } finally { [state.vehicles, state.planeTrip, builtAirplane] = keep; } })()`);
    assert.deepEqual(at("{ to: 'north', body: 'trailer', wings: { L: 'trailer', R: 'trailer' } }"), [[62, -60], [62, -60], [62, -72]]);
    assert.notDeepEqual(at('{}')[2], [62, -72], 'a pickup left on the road for nothing goes to its bay');
  });
  it('flies out from the hangar it stands in, up and down on the strip clear of the north hangars', () => {
    const site = n => `{ inWorkshop: true, door: workshopAssemblyBay(${n}).door }`; assert.deepEqual(get(`planeRunwayDir(${site(3)})`), { x: 0, z: -1 }); assert.deepEqual(get(`planeRunwayDir(${site(1)})`), { x: 0, z: 1 });
    const s = { x: run('PLANE_HALLS.north.lane()') }, P = JSON.parse(require('./north-real').loadReal().run(`JSON.stringify(planeCircuitFor({ x: ${s.x}, z: -147.2 }, { x: 0, z: -1 }))`));
    // (js/planefield.js: up and down on the open field, straight for 37 m after the wheels leave it and 70 m before they touch it)
    P.Z.forEach((z, i) => { const at = i * P.STEP; if ((at > P.sRoll && at < P.sLift + 60) || (at > P.sTouch - 110 && at < P.sStop)) assert.ok(Math.abs(P.X[i] - 10) < 0.2 && z < -200, `${at}: at ${P.X[i]}, ${z}`); });
  });
  it('over its empty wing stands only what is lower than they are high counts: its body and struts, not the wings outside them', () => {
    const r = get(`(() => { planeCrane.stands.x = { position: { x: 0, z: 5.7 } }; const wing = { x: 0, z: 0, ux: 1, uz: 0, hl: 1.2, hw: 7.9, y0: 1.67, y1: 2.94 }, body = { ...wing, hw: 1 }, q = planeOverStands([wing, body]); delete planeCrane.stands.x; return { q, none: planeOverStands([wing]).length }; })()`);
    assert.equal(r.none, 1); assert.equal(r.q.length, 4); assert.ok(r.q[0].hw < 5.7 - 0.84 && r.q[0].y0 === 1.67); assert.ok(r.q[1].y0 > 3 && r.q[2].y0 > 3);
    assert.ok(Math.abs(Math.abs(r.q[1].z) + r.q[1].hw - 7.9) < 1e-9, 'out to the wing tip'); assert.equal(r.q[3].hw, 1);
  });
  it('a visitor may say where he keeps it', () => {
    run('state.buildProjects = [{ bom: { vehicle: "plane" }, status: "finished", vehicleId: "p1" }]; state.vehicles = [{ id: "p1", name: "An ultralight airplane", x: 30.4, z: -16.9 }]');
    assert.equal(run('planeParkAsk("please keep your airplane in the north yard")'), 'north'); assert.equal(run('planeParkAsk("bring the plane back to the workshop")'), 'ws'); assert.equal(run('planeParkAsk("fly your plane")'), null);
    assert.equal(run('planeApart()'), false);
  });
  it('BUG-780: in the north yard it goes through the gap in the row of machines and round behind it, both ways, and backs in from where it stops', async () => {
    const W = get('planeWayFrom("north", { x: 34.4, z: -175.8, b: -Math.PI + 0.02 }, -Math.PI / 2)'); assert.ok(W && W.line >= W.turned, 'no way back onto the lane from there');
    const ways = JSON.parse(await run(`(async () => { const K = { planeTow, planeHitched, rigTow, tripHitchX, renderAllUI }, was = state.riding, at = state.botPos, out = {};
      const tow = { id: 'tow', name: 'A pickup truck' }; planeTow = () => tow; planeHitched = async () => true; tripHitchX = () => -2.6; renderAllUI = () => {};
      try { for (const [H, x, z] of [['north', 54, 23], ['ws', 22, -176]]) { state.riding = 'tow'; state.botPos = { x, z }; const L = out[H] = []; rigTow = async (v, goals) => { L.push([goals[0].x, goals[0].z]); state.botPos = { x: goals[0].x, z: goals[0].z }; return true; }; out[H + 'ok'] = await planeRoad(H); } return JSON.stringify(out); }
      finally { planeTow = K.planeTow; planeHitched = K.planeHitched; rigTow = K.rigTow; tripHitchX = K.tripHitchX; renderAllUI = K.renderAllUI; state.riding = was; state.botPos = at; } })()`));
    assert.ok(ways.northok && ways.wsok);
    const own = get('MACHINE_PARK_OWN'), between = x => x > own.dozer + 4 && x < own.truck - 4;
    for (const H of ['north', 'ws']) { const gap = ways[H].filter(([, z]) => z < -155 && z > -170); assert.equal(gap.length, 1, H + ' ' + JSON.stringify(ways[H])); assert.ok(between(gap[0][0]), `${H}: at ${gap[0]}`); }
    assert.ok(ways.north[ways.north.length - 1][1] < -172, 'along behind the grader\'s tail'); assert.ok(ways.ws.findIndex(q => q[1] < -180) < ways.ws.findIndex(q => q[1] > -140), 'home: round behind the row first');
  });
  it('what he drives off the hangar\'s lane is not put down in that gap or behind the row while there is another place', async () => {
    const r = JSON.parse(await run(`(async () => { const K = [smMakeWay, planeTrailer, planeTow, planeTripV], asked = []; smMakeWay = async (i, clear) => { asked.push(clear); return asked.length > 1; }; planeTrailer = () => null; planeTow = () => null; planeTripV = () => null;
      try { const ok = await planeLaneFree('north'), X = PLANE_HALLS.north.lane(); return JSON.stringify([ok, asked.length, ...asked.map(f => [f(66, -166, 8), f(22, -180, 8), f(83, -178, 8), f(X, -150, 8)])]); } finally { [smMakeWay, planeTrailer, planeTow, planeTripV] = K; } })()`));
    assert.deepEqual(r, [true, 2, [false, false, true, false], [true, true, true, false]]);
  });
  it('still in the pickup from the road he gets out before he drives something off the lane; with the lane free he stays in', async () => {
    const r = JSON.parse(await run(`(async () => { const K = [smMakeWay, planeTrailer, planeTow, planeTripV, vsVehiclesNear, vsTouches, tripExitVehicle, renderVehicles3D], v = { id: 'grader-t', name: 'A motor grader', x: 0, z: 0 }, was = state.riding, tow = { id: 'tow-t', name: 'A pickup truck' }; let there = true; const said = [];
      smMakeWay = async i => { said.push('drives, sits in ' + state.riding); there = false; return true; }; planeTrailer = () => null; planeTow = () => tow; planeTripV = () => null; vsVehiclesNear = () => {}; vsTouches = () => new Map(there ? [[v, 1]] : []); renderVehicles3D = () => {}; tripExitVehicle = async () => { said.push('out'); state.riding = null; }; state.vehicles.push(v);
      try { state.riding = tow.id; await planeLaneFree('north'); state.riding = tow.id; await planeLaneFree('north'); said.push('sits in ' + state.riding); return JSON.stringify(said); }
      finally { [smMakeWay, planeTrailer, planeTow, planeTripV, vsVehiclesNear, vsTouches, tripExitVehicle, renderVehicles3D] = K; state.vehicles = state.vehicles.filter(q => q !== v); state.riding = was; } })()`));
    assert.deepEqual(r, ['out', 'drives, sits in null', 'drives, sits in tow-t', 'sits in tow-t']);
  });
});
