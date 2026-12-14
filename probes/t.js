const { createGameContext, loadScript, runInCtx } = require('/home/user/Kelo-bot-1/tests/harness');
const ctx = createGameContext([]);
runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = []; var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1; function laOnReady() {}`);
loadScript(ctx, 'js/latrain.js'); loadScript(ctx, 'js/lalife.js');
runInCtx(ctx, `var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings }, crowd: { people: [] } };`);
console.log(runInCtx(ctx, `(() => { const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 }); const poly = laKuberRoute(W, P, E); const R = laKuberLane(W, poly, true, true); return JSON.stringify({P, E, poly, cross: R.cross.map(c => [c.c.x, c.c.z, c.s, c.ns]), len: R.path.len, pts: R.path.pts.slice(0, 12).map(p => [p.x.toFixed(1), p.z.toFixed(1)])}); })()`));
