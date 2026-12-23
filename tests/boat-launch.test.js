'use strict';
// js/trips.js: backing the boat trailer down the beach (BUG-310), and the trailer on the ball of its truck.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
const back = (fold, aside, d) => JSON.parse(run(`(() => { const B = { hitch: -3.86, tongue: 4.1, axle: -1.9, R: 4.62 }, a = Math.PI / 2, b = a + ${fold}, x = 27 + ${aside}, z = 1.7, f = tripFwd(a), q = tripFwd(b);
  const tx = x + f.x * B.hitch - q.x * B.tongue, tz = z + f.z * B.hitch - q.z * B.tongue, way = tripBackPath({ x, z, h: Math.PI, tx, tz, b }, B, 27, tz + ${d}), e = way[way.length - 1];
  let bend = 0; for (let i = 1; i < way.length; i++) bend = Math.max(bend, Math.abs(way[i].h - way[i - 1].h) / TRIP_BACK.STEP);
  return JSON.stringify({ off: Math.abs(e.b - Math.PI / 2), fold: Math.abs(e.fold), most: Math.max(...way.map(p => Math.abs(p.fold))), bend, n: way.length }); })()`));

describe('backing a trailer', () => {
  it('a little crooked at first it comes straight, no tighter than the truck can steer', () => {
    for (const [fold, aside] of [[0.1, 0], [-0.1, 0], [0.2, 0], [-0.2, 0.3], [0.1, -0.4]]) {
      const r = back(fold, aside, 16);
      assert.ok(r.off < 0.08 && r.fold < 0.1, JSON.stringify([fold, aside, r]));
      assert.ok(r.most < 0.6 && r.bend <= 1 / 4.62 + 1e-6, JSON.stringify([fold, aside, r]));
    }
  });
  it('the plan has an end also when the trailer stands far too crooked', () => { const r = back(1.4, 0, 16); assert.ok(r.n <= 401); });
});
describe('a trailer on its hitch', () => {
  it('coupler on the ball and wheels on the ground, on the flat and on a slope', () => {
    for (const slope of [0, -0.1, -0.25, 0.1]) {
      const r = JSON.parse(run(`(() => { getIslandGroundHeight = (x, z) => z * ${slope}; const m = new THREE.Group(); m.userData = { tongue: 4.1, axleX: -0.35 }; const tr = {}, ball = { x: 3, y: 10 * ${slope} + 0.74, z: 10 };
        tripHangTrailer(tr, m, ball, Math.PI / 2); const c = Math.cos(m.rotation.z), s = Math.sin(m.rotation.z), at = (lx, ly) => ({ z: m.position.z - (lx * c - ly * s), y: m.position.y + lx * s + ly * c });
        const k = at(4.1, 0.74), w = at(-0.35, 0); return JSON.stringify([Math.hypot(k.z - ball.z, k.y - ball.y), Math.abs(w.y - w.z * ${slope})]); })()`));
      assert.ok(r[0] < 0.02 && r[1] < 0.02, JSON.stringify([slope, r]));
    }
  });
});
