'use strict';
// Cheaper, and the same answers: what a line touches (js/scene.js segmentTouches, a box's real reach) and the steep ground beside a way, kept while the
// ground stays as it is (js/driving.js drvSteepRounds)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('a line and 6000 boxes and rounds, turned any way: touched exactly where one of its points, 0.3 u apart, is', () => {
  const r = JSON.parse(loadBundle().run(`(() => { let s = 5; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; let bad = 0, hit = 0;
    for (let n = 0; n < 6000; n++) { const o = n % 4 ? obstacleBox(rnd() * 60, rnd() * 60, 0.05 + rnd() * (n % 3 ? 3 : 40), 0.05 + rnd() * 3, { rot: n % 5 ? rnd() * 7 - 3 : 0 }) : { x: rnd() * 60, z: rnd() * 60, r: rnd() * 5 };
      const ax = rnd() * 60, az = rnd() * 60, bx = n % 7 ? rnd() * 60 : ax, bz = rnd() * 60, steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3); if (steps < 1) continue;
      let want = false; for (let i = 1; i <= steps && !want; i++) want = obstacleProbe(o, ax + (bx - ax) * i / steps, az + (bz - az) * i / steps).d < KELO_RADIUS;
      if (segmentTouches(o, ax, az, bx, bz, steps, 1) !== want) bad++; if (want) hit++; }
    return JSON.stringify([bad, hit]); })()`));
  assert.equal(r[0], 0); assert.ok(r[1] > 500, String(r[1]));
});
it('the steep ground of a tile is told once, and anew when the ground there changes, not when it changes elsewhere', () => {
  const r = JSON.parse(loadBundle().run(`(() => { state.riding = null; let n = 0; const g = drvOffGridGrade; drvOffGridGrade = (x, z) => { n++; return g(x, z); }; state.digSites = []; state.worldEdits = [];
    let i = 0, j = 0; const B = 330 / VS_TILE | 0; for (let k = -B; k < B && !i; k++) for (let q = -B; q < 0 && !i; q++) if (pathOffGrid({ x: k * VS_TILE + 1, z: q * VS_TILE + 1 }) && drvSteepRounds(k, q).length) { i = k; j = q; }
    const ask = () => { const at = n, plain = JSON.stringify(drvSteepRounds(i, j)); n = at; const kept = JSON.stringify(drvSteepRounds(i, j, drvGroundParts())); const c = n - at; return [c > 0, kept === plain]; }, out = [ask(), ask()];
    state.digSites = [{ id: 'far', x: i * VS_TILE + 90, z: j * VS_TILE, depth: 2, dirt: 0 }]; out.push(ask()); state.digSites.push({ id: 'here', x: i * VS_TILE + 2, z: j * VS_TILE + 2, depth: 3, dirt: 0 }); out.push(ask()); return JSON.stringify([i, out]); })()`));
  assert.ok(r[0]); assert.deepEqual(r[1], [[true, true], [false, true], [false, true], [true, true]]);
});
