'use strict';
// BUG-752: who stands out of the picture in LA is moved six times as seldom, and at once when the lens comes to him; who walks, or is in the picture, as ever.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'lacrowd.js'), 'utf8');
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500);
const X = new Function('THREE', 'camera', 'LA_ORIGIN', 'indoorTrip', 'LA_BUILDERS', `${SRC}; return { laCrowdTick, laCrowdOff };`)(THREE, camera, { x: 0, z: 0 }, {}, []);
const person = (x, z, more) => { const root = new THREE.Group(), p = { root, pos: { x, y: 0, z }, yaw: 0, path: [], wait: 1e9, w: 0, n: 0, s: 0, ...more }; root.position.set(x, 0, z); p.mixer = { update: d => { p.n++; p.s += d; } }; return p; };
const look = (x, z) => { camera.position.set(0, 2, 0); camera.lookAt(x, 2, z); camera.updateMatrixWorld(); };
const run = (W, n) => { for (let i = 0; i < n; i++) X.laCrowdTick(W, 1 / 60); };

describe('who stands in LA rests while nobody sees it (BUG-752)', () => {
  it('behind the lens every sixth frame, before it every frame, and no time is lost', () => {
    look(0, -10);
    const seen = person(0, -10, { fixed: true, idleOnly: true }), behind = person(0, 20, { fixed: true, idleOnly: true }), W = { crowd: { ready: true, people: [seen, behind] }, group: new THREE.Group() };
    run(W, 60);
    assert.equal(seen.n, 60); assert.equal(behind.n, 10); assert.ok(Math.abs(behind.s - 1) < 1e-9);
  });
  it('the lens comes to him: moved in that very frame', () => {
    look(0, -10);
    const p = person(0, 20, { fixed: true, idleOnly: true }), W = { crowd: { ready: true, people: [p] }, group: new THREE.Group() };
    run(W, 1); for (let n = p.n; p.n === n;) run(W, 1);
    look(0, 20); const n = p.n; run(W, 1); assert.equal(p.n, n + 1); assert.equal(p.now, true); run(W, 1); assert.equal(p.now, false);
  });
  it('who walks behind the lens is moved as ever', () => {
    look(0, -10);
    const slate = person(0, 20, { fixed: true, idleOnly: true, w: 1 }), W = { crowd: { ready: true, people: [slate] }, group: new THREE.Group() };
    run(W, 30); assert.equal(slate.n, 30);
  });
});
