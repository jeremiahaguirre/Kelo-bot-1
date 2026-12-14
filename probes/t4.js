const { createGameContext, loadScript, runInCtx } = require('/home/user/Kelo-bot-1/tests/harness');
const ctx = createGameContext([]);
runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = []; var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1; function laOnReady() {}`);
loadScript(ctx, 'js/latrain.js'); loadScript(ctx, 'js/lalife.js');
runInCtx(ctx, `var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings }, crowd: { people: [] } };
      var car = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 }, userData: { kuber: { steer: [], wheels: [], brakeMat: {} } } };`);
console.log(runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laKuberLane(W, laKuberRoute(W, P, E), true, true);
      const d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNsGo = false; let k=0;
      while (d.v < 20.7 && k++ < 5000) laKuberDrive(W, d, 1 / 60);
      const o = laPathAt(route.path, d.s + LA_KUBER.len / 2 + 6, {}); W.crowd.people.push({ root: { position: { x: o.x, z: o.z }, visible: true } }); const p = laPathAt(route.path, d.s, {}); laKuberDrive(W, d, 1/60); return JSON.stringify({ o, p, v: d.v, why: d.why, a: d.aReq, n: W.crowd.people.length });
    })()`));
