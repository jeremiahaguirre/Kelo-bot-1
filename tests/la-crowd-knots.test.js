'use strict';
// LA's people do not block each other for good (js/lacrowd.js): two who meet head on, each in the other's way, waited for each other all day, and all who came after stood there too.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'lacrowd.js'), 'utf8');
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500), trip = { pos: { x: 500, y: 0, z: 0 } };
const X = new Function('THREE', 'camera', 'LA_ORIGIN', 'indoorTrip', 'LA_BUILDERS', 'laTrip', 'window', `${SRC}; return { laCrowdTick, LA_PERSON_GAP };`)(THREE, camera, { x: 0, z: 0 }, trip, [], { inLA: true }, {});
const N = (x, z) => ({ x, y: 0, z });
const walker = (a, b) => { const root = new THREE.Group(); root.position.set(a.x, 0, a.z); return { root, pos: { ...a }, yaw: Math.atan2(b.x - a.x, b.z - a.z), path: [b], legFrom: a, node: b, wait: 0, w: 0, speed: 1.4, mixer: { update() {} } }; };
const world = people => ({ crowd: { ready: true, people }, group: new THREE.Group(), nav: { nodes: [N(0, 0), N(900, 900)], adj: new Map() } });
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

describe("LA's people make way", () => {
  it('two who meet head on in each other\'s way pass, and not through each other', () => {
    const a = walker(N(-6, 0), N(12, 0)), b = walker(N(6, 0.9), N(-12, 0.9)), a2 = walker(N(6, -0.9), N(-12, -0.9)), W = world([a, b, a2]); let near = 9;
    for (let i = 0; i < 60 * 30; i++) { X.laCrowdTick(W, 1 / 60); near = Math.min(near, flat(a.root.position, b.root.position), flat(a.root.position, a2.root.position)); }
    assert.equal(a.path.length + b.path.length + a2.path.length, 0, 'all three are where they were going');
    assert.ok(near > 0.6, `nearest ${near.toFixed(2)}`);
  });
  it('one who comes upon him standing goes round him', () => {
    trip.pos = { x: 0, y: 0, z: 0.6 }; const a = walker(N(-6, 0), N(8, 0)), W = world([a]); let near = 9;
    for (let i = 0; i < 60 * 25; i++) { X.laCrowdTick(W, 1 / 60); near = Math.min(near, flat(a.root.position, trip.pos)); }
    trip.pos = { x: 500, y: 0, z: 0 }; assert.equal(a.path.length, 0); assert.ok(near > 1.1, `nearest ${near.toFixed(2)}`);
  });
  it('behind one who waits for the light they queue', () => {
    const a = walker(N(0, 0), N(8, 0)), b = walker(N(-5, 0), N(8, 0)), W = world([a, b]); a.letT = 1e9; for (let i = 0; i < 60 * 20; i++) X.laCrowdTick(W, 1 / 60);
    assert.ok(b.path.length === 1 && b.held && b.root.position.x < a.root.position.x - X.LA_PERSON_GAP, `b at ${b.root.position.x.toFixed(2)}`);
  });
});
