const { createGameContext, loadScript, runInCtx } = require('/home/user/Kelo-bot-1/tests/harness');
for (const step of [1/60, 0.25]) {
const ctx = createGameContext([]);
runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = []; var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1; function laOnReady() {}`);
loadScript(ctx, 'js/latrain.js'); loadScript(ctx, 'js/lalife.js'); loadScript(ctx, 'js/latraffic.js');
runInCtx(ctx, `var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings, others: [] }, crowd: { people: [] } };
      var car = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 }, userData: { kuber: { steer: [], wheels: [], brakeMat: {}, sigL: [], sigR: [] } } };`);
console.log(step, runInCtx(ctx, `(() => { const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
 const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
 W.signalNs = 'green'; W.signalEw = 'red'; const out = [];
 for (let k = 0; k < 100 / ${step} && !d.done; k++) { if (k * ${step} > 40) { W.signalNs = 'red'; W.signalEw = 'green'; } const v0 = d.v; laDrive(W, d, ${step}); const b = (v0 - d.v) / ${step}; if (b > 5.3) out.push([k, v0.toFixed(3), d.v.toFixed(3), d.s.toFixed(2), d.aReq.toFixed(2), d.why, route.path.len.toFixed(1)].join(' ')); }
 return out.slice(0, 8).join('\\n'); })()`));
}
