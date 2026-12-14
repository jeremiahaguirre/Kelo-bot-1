const { createGameContext, loadScript, runInCtx } = require('/home/user/Kelo-bot-1/tests/harness');
const ctx = createGameContext([]);
runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = []; var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1; function laOnReady() {}`);
loadScript(ctx, 'js/latrain.js'); loadScript(ctx, 'js/lalife.js');
runInCtx(ctx, `var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings }, crowd: { people: [] } };`);
console.log(runInCtx(ctx, `(() => { const out = []; const len = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i-1].x, p[i].z - p[i-1].z); return Math.round(l); };
 for (let x = -250; x < 400; x += 60) for (let z = -170; z < 300; z += 60) { const P = laKuberStreetSpot(W, { x, z }); const a = laKuberFar(W, P, true), b = laKuberFar(W, P, false); out.push(x + ',' + z + ' in ' + (a ? len(a) + '/' + (a.length - 2) : '-') + ' out ' + (b ? len(b) + '/' + (b.length - 2) : '-')); }
 return out.join('\\n'); })()`));
