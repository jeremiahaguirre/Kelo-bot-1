'use strict';
// BUG-500: the pier's carousel horse (assets/models/la-vehicles/carousel-horse.glb) against the spots he sits on, holds and steps on (js/lacoast.js LA_HORSE).
// (That nothing on it hangs in the air: tests/vehicle-holds.test.js.)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { read, shapes } = require('./machine-attach.js');
const src = fs.readFileSync(path.join(__dirname, '../js/lacoast.js'), 'utf8'), LA_HORSE = new Function('return ' + /const LA_HORSE = (\{.*?\});/.exec(src)[1])();
const file = path.join(__dirname, '../assets/models/la-vehicles/carousel-horse.glb'), S = shapes(read(file)), P = {};
for (const s of S) (P[s.name] = P[s.name] || []).push(...s.T.flat().map(p => p.map(c => c * 1.6)));   // (in the game's units, as LA_HORSE)
const max = (L, k) => Math.max(...L.map(p => p[k])), min = (L, k) => Math.min(...L.map(p => p[k])), near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a.toFixed(3)}, not ${b}`);
const horse = Object.keys(P).filter(n => n !== 'Still').flatMap(n => P[n]);

describe('the carousel horse', () => {
  it('has a surface of its own for coat, hair, cloth, trim, brass and what stands still, and a real size', () => {
    assert.deepEqual(Object.keys(P).sort(), ['Brass', 'Cloth', 'Coat', 'Hair', 'Still', 'Trim']);
    const long = (max(horse, 2) - min(horse, 2)) / 1.6, high = (max(P.Coat, 1) - min(P.Coat, 1)) / 1.6; assert.ok(long > 1.6 && long < 2 && high > 1.4 && high < 1.7, `${long} x ${high} m`);
  });
  it('the treads are where his feet go, on both sides', () => {
    for (const s of [1, -1]) { const T = P.Brass.filter(p => p[0] * s > 0.5 && p[1] < -0.45 && Math.abs(p[2] - LA_HORSE.z) < 0.09); near(max(T, 1), LA_HORSE.y + 0.0175, 0.012, 'its top'); near(Math.max(...T.map(p => p[0] * s)), LA_HORSE.x + 0.11, 0.015, 'its end'); }
  });
  it('the saddle carries him at 0.4, and no wider than his thighs let it', () => {
    const seat = P.Trim.filter(p => Math.abs(p[0]) < 0.02 && p[2] > -0.15 && p[2] < 0.05); near(max(seat, 1), 0.4, 0.012, 'the seat');
    const leg = [...P.Coat, ...P.Cloth].filter(p => p[1] > -0.3 && p[2] > -0.2 && p[2] < 0.2); assert.ok(max(leg, 0) < 0.201 && min(leg, 0) > -0.201, `${min(leg, 0)} to ${max(leg, 0)}`);
  });
  it('his foot goes over the rump', () => { const R = horse.filter(p => p[2] < -0.62 && p[2] > -0.9); assert.ok(max(R, 1) < 0.40, String(max(R, 1))); });
  it('the pole is where his hands hold it, and nothing else is there', () => {
    const L = horse.filter(p => p[1] > 0.62 && p[1] < 0.95 && p[2] < 0.56), R = L.map(p => Math.hypot(p[0], p[2] - 0.46)); assert.ok(L.length > 20); assert.ok(Math.max(...R) < 0.07 && Math.min(...R) > 0.04);
  });
  it('the block is the one the step up is made for', () => {
    const B = P.Still.filter(p => p[0] > 0.3), T = LA_HORSE.step;
    [[0, 'x'], [2, 'z']].forEach(([k, n]) => { near(min(B, k), T[n + '0'], 0.003, n + '0'); near(max(B, k), T[n + '1'], 0.003, n + '1'); }); near(max(B, 1), T.h, 0.003, 'its top'); near(min(B, 1), 0, 0.001, 'its foot');
  });
  it('going up and down it stays on its rod and clear of the platform, and of the horse before it', () => {
    const rod = max(P.Still.filter(p => p[0] < 0.2), 1), foot = min(P.Brass.filter(p => Math.hypot(p[0], p[2] - 0.46) < 0.09), 1);
    assert.ok(rod > LA_HORSE.low + 0.76 + foot, 'the rod ends under the pole'); assert.ok(LA_HORSE.low + min(horse, 1) > 0.05, 'a hoof in the deck');
    const at = (p, a) => [Math.cos(a) * (5.4 + p[0]) - Math.sin(a) * -p[2], Math.sin(a) * (5.4 + p[0]) + Math.cos(a) * -p[2]];   // (along the circle)
    const nose = horse.filter(p => p[2] > 1.2).map(p => at(p, 0)), tail = horse.filter(p => p[2] < -1.1); let best = 9;
    for (const s of [1, -1]) for (const q of tail.filter((_, i) => i % 3 === 0).map(p => at(p, s * Math.PI / 5))) for (const n of nose) best = Math.min(best, Math.hypot(q[0] - n[0], q[1] - n[1])); assert.ok(best > 0.1, 'nose to tail ' + best);
  });
  it('is drawn once for all ten, its plain stand-in only until it is there', () => { assert.match(src, /new THREE\.InstancedMesh\(o\.geometry, o\.material, n\)/); assert.match(src, /drawn\.forEach\(o => \{ if \(o\.parent\) o\.parent\.remove\(o\);/); });
});

test('a part of the carousel with nothing to draw is out of the picture, once its shader is there', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'lacoast.js'), 'utf8'), at = src.match(/const some = (\(m, k\) => \{[^\n]*\});/);
  assert.ok(at); const made = {}, some = new Function('renderer', 'return ' + at[1])({ properties: { get: () => made } }), m = { visible: true };
  some(m, 0); assert.equal(m.visible, true); made.currentProgram = {}; some(m, 0); assert.equal(m.visible, false); some(m, 3); assert.deepEqual([m.visible, m.count], [true, 3]);
  assert.match(src, /L\.drawn\.forEach\(m => some\(m, count\[l\]\)\)/); assert.match(src, /stood\.drawn\.forEach\(m => some\(m, count\[0\]\)\)/);
});
