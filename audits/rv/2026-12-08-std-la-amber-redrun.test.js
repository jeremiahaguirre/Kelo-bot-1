'use strict';
const { it } = require('node:test');
const R = '/tmp/claude-0/-home-user-kelo-bot-1/11ef1b8d-4709-5592-8d3c-d96184b34ee6/scratchpad/stdla-review/';
process.chdir(R);
const { createGameContext, loadScript, runInCtx } = require(R + 'tests/harness');
const setup = () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `
      var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [];
      var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
      function laOnReady() {}
    `);
    loadScript(ctx, 'js/latrain.js'); loadScript(ctx, 'js/lalife.js'); loadScript(ctx, 'js/latraffic.js');
    runInCtx(ctx, `
      var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings, others: [] }, crowd: { people: [] } };
      var car = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 },
        userData: { kuber: { steer: [], wheels: [], brakeMat: {}, sigL: [], sigR: [] } } };
    `);
    return ctx;
};
for (const L0 of [20, 25, 28, 30, 33]) it('amber commit then box hold, L0=' + L0, () => {
  const ctx = setup();
  const r = runInCtx(ctx, `(() => {
    const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
    const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), cx = route.cross[0];
    const v0 = LA_KUBER.vMax;
    const d = { car, route, s: cx.s - 1.0 - LA_KUBER.len / 2 - ${L0}, v: v0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
    W.signalNs = cx.ns ? 'amber' : 'red'; W.signalEw = cx.ns ? 'red' : 'amber';
    laDrive(W, d, 1/60);
    const committed = cx.committed;
    const lanePt = laPathAt(route.path, cx.s + 3, {});
    const other = { pos: { x: lanePt.x, z: lanePt.z }, v: 0, len: 7.68, car: { rotation: { y: Math.PI / 2 } } };
    W.traffic.cars.push(other);
    W.signalNs = cx.ns ? 'red' : 'green'; W.signalEw = cx.ns ? 'green' : 'red';
    if (cx.ns) W.signalNs='red'; else W.signalEw='red';
    let k=0; for (; k < 600 && d.v > 0; k++) laDrive(W, d, 1 / 60);
    const restLine = cx.s - 1.0 - (d.s + LA_KUBER.len / 2), comm2 = cx.committed;
    for (let j = 0; j < 30; j++) laDrive(W, d, 1 / 60);
    W.traffic.cars.length = 0;
    let minLine = 1e9;
    for (let j = 0; j < 600; j++) { laDrive(W, d, 1 / 60); minLine = Math.min(minLine, cx.s - 1.0 - (d.s + LA_KUBER.len / 2)); }
    return { ns: cx.ns, committed, restLine, comm2, comm3: cx.committed, minLine, v: d.v, sig: [W.signalNs, W.signalEw] };
  })()`);
  console.log(L0, JSON.stringify(r));
});
