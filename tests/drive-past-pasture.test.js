'use strict';
// js/driving.js drvMeadow, js/meadowlife.js meadowSolids: the pastures' rails and the boulders are solid, and every way a vehicle is given over open
// ground keeps its own width off them; to a place inside there is a way only by a gate it fits through.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle(), T = require('three');
// (the real vectors and matrices: the sandbox's are stand-ins that hold nothing)
run('(o => { globalThis.__T = o; })').call(null, T);
// (a boulder as the game makes one: a mesh of copies, here one of 1.5 u to the side, and a flat stone)
run(`{ THREE = new Proxy(THREE, { get: (t, k) => (/^(Matrix4|Vector3|BufferAttribute)$/.test(String(k)) ? __T[k] : t[k]) }); } meadowLife.la = false; meadowLife.cells = [{ pasture: 'east' }, { mesh: { name: 'meadowRocks', count: 2, geometry: { uuid: 'g', attributes: { position: new THREE.BufferAttribute(new Float32Array([1.5, 0, 0, -1.5, 0, 0, 0, 1, 0]), 3) } },
  getMatrixAt(i, m) { m.makeTranslation(i ? 200 : 170, getAnalyticalGroundHeight(i ? 200 : 170, -260) - (i ? 0.9 : 0), -260); } } }]; drvOtherVehicles = () => []; worldObstacles = [];`);
const way = (from, to, half, len) => JSON.parse(run(`(() => { currentPathPartial = false; drvWideOn = null; const me = { half: ${half}, len: ${len}, kind: 'x', v: { id: 'x' } }, from = ${JSON.stringify(from)}, to = ${JSON.stringify(to)};
  const w = drvOffGridPath(pathOffGridLeg, from, to, me), partial = currentPathPartial; let least = 99, a = from;
  for (const q of w || []) { for (let k = 0; k <= 200; k++) for (const o of meadowSolids()) least = Math.min(least, obstacleProbe(o, a.x + (q.x - a.x) * k / 200, a.z + (q.z - a.z) * k / 200).d); a = q; }
  return JSON.stringify({ n: w && w.length, least, partial, left: worldObstacles.length }); })()`));

describe('ways past the pastures and the boulders', () => {
  it('knows every side of the fences with their gaps, the boulder, and not the flat stone', () => {
    const r = JSON.parse(run('JSON.stringify(meadowSolids().map(o => [o.meadow, o.x, o.r]))'));
    assert.equal(r.filter(q => q[0] === 'rock').length, 1); assert.ok(Math.abs(r.find(q => q[0] === 'rock')[2] - 1.5) < 1e-6);
    assert.ok(r.filter(q => q[0] === 'fence').length >= 5, 'the east one alone is five boxes, its gate between two of them');
  });
  for (const [name, half, len] of [['pickup', 1.68, 7.5], ['grader', 2.81, 16.1], ['combine', 3.19, 14.5], ['big tractor', 3.52, 13.5]]) {
    it(name + ': from one side of the east pasture to the other round it', () => { const r = way({ x: 165, z: -350 }, { x: 325, z: -350 }, half, len); assert.ok(r.n && !r.partial && r.least > half && r.left === 0, JSON.stringify(r)); });
    it(name + ': past a boulder', () => { const r = way({ x: 170, z: -285 }, { x: 170, z: -235 }, half, len); assert.ok(r.n && !r.partial && r.least > half, JSON.stringify(r)); });
    it(name + ': no way inside by a gate too narrow for it, and never through the rails', () => { const r = way({ x: 240, z: -280 }, { x: 240, z: -350 }, half, len); assert.ok(r.partial, JSON.stringify(r)); });
  }
  it('by a gate wide enough it goes in', () => { const r = way({ x: 245, z: -280 }, { x: 240, z: -350 }, 1, 4); assert.ok(r.n && !r.partial && r.least > 1, JSON.stringify(r)); });
});
