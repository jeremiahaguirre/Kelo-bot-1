'use strict';
// LA's people do not block each other for good (js/lacrowd.js): two who meet head on, each in the other's way, waited for each other all day, and all who came after stood there too.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'lacrowd.js'), 'utf8');
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 500), trip = { pos: { x: 500, y: 0, z: 0 } };
const X = new Function('THREE', 'camera', 'LA_ORIGIN', 'indoorTrip', 'LA_BUILDERS', 'laTrip', 'window', `${SRC}; return { laCrowdTick, LA_PERSON_GAP, laSellerSeen, laUnderTop };`)(THREE, camera, { x: 0, z: 0 }, trip, [], { inLA: true }, {});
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
  it('a shop\'s seller is there for whoever looks in by its front or is inside, and not behind its walls', () => {
    // (front at z 0, 20 wide, 14 deep, turned half round and standing at 100, 50; the seller 11 deep in it)
    const p = { inX: 3, inZ: -11, shell: { half: 10, D: 14, roof: { visible: true }, gx: 100, gz: 50, c: -1, s: 0 } }, see = (x, z) => X.laSellerSeen(p, 100 - x, 50 - z);
    assert.ok(see(0, 20) && see(8, 4) && see(-20, 25), 'from the street, through the front'); assert.ok(see(0, -5) && see(9, 0.2), 'inside and in the door');
    assert.ok(!see(0, -20) && !see(14, -6) && !see(30, 3), 'from behind, from the side, past the corner'); p.shell.roof.visible = false; assert.ok(see(0, -20), 'its roof off');
  });
  it('the hollow inside of a counter is no floor to stand on; beside it is', () => {
    // (a counter 4 x 1.6, its top 1.6 up, as the two triangles of that top; and a ceiling over all)
    const quad = (x0, x1, z0, z1, y) => [[x0, y, z0, x1, y, z0, x1, y, z1], [x0, y, z0, x1, y, z1, x0, y, z1]], T = [...quad(-2, 2, -0.8, 0.8, 1.6), ...quad(-9, 9, -9, 9, 5)];
    globalThis.solidTriangles = (r, x0, y0, z0, x1, y1, z1, fn) => T.forEach(t => { if (t[1] >= y0 && t[1] <= y1) fn(t); });
    try { assert.equal(X.laUnderTop([{}], 0.3, 0.1, 0), true); assert.equal(X.laUnderTop([{}], 0.3, 1.3, 0), false); assert.equal(X.laUnderTop([{}], 2.6, 0, 0), false); } finally { delete globalThis.solidTriangles; }
  });
});
