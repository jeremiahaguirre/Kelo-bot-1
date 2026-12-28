'use strict';
// The balloon comes home (BUG-649). The wind of the valley is nearly always a west wind; his field lies in the west. From the lake, hour after
// hour of the real wind, the real flight code (js/flight.js flyBalloonFrame) flies it over open ground: it must come down on its field.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('the balloon comes home', () => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/items3d.js', 'js/wind.js', 'js/vehicles.js', 'js/flight.js']);
  const R = JSON.parse(runInCtx(ctx, `(() => {
    renderAllUI = () => {}; getAnalyticalGroundHeight = (x, z) => (z > 22 ? -3 : 0); obstacleClearAt = () => true; groundTooSteep = () => false; runwayKeepOff = p => p;
    flyWet = (x, z) => z > 22; flyTopAt = () => 0; flyTopDisc = (x, z) => (x > 58 && x < 100 && z > -40 && z < 12 ? 20 : x > -20 && x < 30 && z > -30 && z < 12 ? 11 : 0);   // (the Workshop's and the town's roofs)
    flyTopFootprint = () => 0; flyPeople = () => []; vehicleLocationLabel = () => 'near the lake';
    let T = 1000, H = 0; performance = { now: () => T * 1000 };
    windNow = () => { const w = windForHour(H, 'Summer'); return { ...w, dx: Math.cos(w.angle), dz: Math.sin(w.angle) }; };
    const v = { id: 'b', name: 'A hot air balloon', x: 0, z: 0 }, u = {}; state.vehicles = [v]; flyRadii.b = 13; vehicleMeshes.b = { userData: u, position: { x: 0, z: 0 } };
    const R0 = []; const fly = (a, b) => { let way = 0; state.riding = 'b'; state.ridingMode = 'air'; state.ridingSpeed = 2.8; state.botPos = { ...a }; state.targetPos = { ...b }; state.moodTitle = 'Parking'; Object.assign(u, { alt: 0, landing: false, balloon: null, balloonWant: 0 });
      for (let i = 0; i < 4000; i++) { T += 1 / 20; u.alt += Math.max(-1.28 / 20, Math.min(3.2 / 20, Math.max(u.balloonWant || 16, 10) - u.alt));
        flyBalloonFrame(); if (u.alt < 2) continue; const P = state.botPos, q = state.targetPos, d = Math.hypot(q.x - P.x, q.z - P.z), s = Math.min(d, 4.8 * state.ridingSpeed / 20); if (d > 1e-6) { way += s; P.x += (q.x - P.x) / d * s; P.z += (q.z - P.z) / d * s; }
        if (u.balloon && u.balloon.landingAt && d < 0.1) break; }
      R0.push(way / Math.max(1, Math.hypot(state.botPos.x - a.x, state.botPos.z - a.z))); return { at: { ...state.botPos }, off: Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z), title: state.moodTitle }; };
    const F = SITE.balloonField, R = { long: [],  n: 0, home: 0, second: 0, out: 0, where: [], titles: [] };
    for (H = 0; H < 240; H += 3) { if (windNow().strength > 0.62) continue; R.n++;
      const a = fly({ x: 54, z: 17 }, F); if (a.off < 1.5) R.home++; const o = fly(F, { x: 28, z: 18 }); if (o.off < 1.5) R.out++; else R.where.push([H, o.off.toFixed(0), windNow().strength.toFixed(2), o.at.x.toFixed(0), o.at.z.toFixed(0)].join(" "));
      if (a.off >= 1.5) { R.titles.push(a.title); const b = fly(a.at, F); if (b.off < 1.5) R.second++; } }
    R.long = R0.sort((p, q) => p - q); return JSON.stringify(R); })()`));
  it('from the lake to its field, nine times in ten at the first flight', () => assert.ok(R.n > 40 && R.home >= R.n * 0.9, `${R.home} of ${R.n}`));
  it('from his field over the town as well, where he wanted to go', () => assert.ok(R.out >= R.n * 0.9, `${R.out} of ${R.n}: ${R.where}`));
  it('and straight enough: no circles, no more than one flight in twenty goes half as far again', () => assert.ok(R.long[Math.floor(R.long.length * 0.95)] < 1.5, `${R.home} home, ${R.out} out; ways ${[0.5, 0.8, 0.9, 0.95].map(k => R.long[Math.floor(R.long.length * k)].toFixed(2))}`));
  it('and the card says where it lands when it is not there', () => R.titles.forEach(t => assert.equal(t, 'Landing the hot air balloon near the lake')));
  it('over the edge of a floor it does not hop', () => {
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { const u = {}, y = []; for (let i = 0; i < 20; i++) y.push(airFloor(u, i < 5 ? 0 : 0.8, 12, i / 30)); return { most: Math.max(...y.map((v, i) => (i ? v - y[i - 1] : 0))), end: y[19], down: airFloor(u, 0.2, 0, 0.7) }; })())`));
    assert.ok(r.most < 0.2, String(r.most)); assert.ok(Math.abs(r.end - 0.8) < 1e-9); assert.equal(r.down, 0.2);
  });
  it('low down it still flies with the wind the wind sock shows', () => {
    const d = runInCtx(ctx, `Math.max(...[10, 12, 14, 16].map(h => Math.abs(flyWindAt(h).a - windNow().angle)))`);
    assert.ok(d < 0.3, String(d));
  });
});
