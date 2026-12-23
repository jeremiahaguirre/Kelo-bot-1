'use strict';
// PLANE-1: the trailer his airplane travels on (assets/models/vehicles/planetrailer.glb, js/planetrailer.js)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { read, shapes, loose, THREE } = require('./machine-attach.js'), { loadBundle } = require('./bundle-sandbox');
const FILE = path.join(__dirname, '../assets/models/vehicles/planetrailer.glb'), { run } = loadBundle(), T = JSON.parse(run('JSON.stringify(PLANE_TRAILER)'));
const node = (root, n) => root.getObjectByName(n), where = (root, n) => { root.updateMatrixWorld(true); return node(root, n).getWorldPosition(new THREE.Vector3()); };
const box = (S, re) => S.filter(s => re.test(s.name)).reduce((b, s) => ({ lo: b.lo.map((q, k) => Math.min(q, s.lo[k])), hi: b.hi.map((q, k) => Math.max(q, s.hi[k])) }), { lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] });
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a.toFixed(3)}, wanted ${b} within ${d}`);
// The airplane's body as drawn (metres, its own frame: .claude/handoffs/fix-airplane-north-plan.md): wheels, tail, nose
const PLANE = { wheelX: 0.55, wheelIn: 0.775, wheelOut: 0.965, tailEnd: -3.92, nose: 2.07, cabin: 0.38, tailHalf: 1.31, height: 1.73 };
// (as js/planetrailer.js planeTrailerSet sets it, from the pose the file is drawn in)
const pose = (root, { ramp = -1.5, racks = 1 } = {}) => { node(root, 'ramp').rotation.z = ramp; for (const [n, k] of [['L', 0], ['R', 1]]) for (const i of [1, 2]) node(root, `rack_${n}${i}`).rotation.y = (1 - racks) * (k ? 1 : -1) * (i === 1 ? 1 : -1) * Math.PI / 2; return root; };

describe('the airplane\'s trailer', () => {
  it('every part holds on to the next one, down to the ground', () => { const L = loose(shapes(read(FILE))); assert.equal(L.length, 0, L.map(l => `${l.name} at ${l.at} cm`).join('; ')); });
  it('is a 7.0 m deck on a 1.6 m tongue, 2.55 m wide, standing on the ground', () => {
    const S = shapes(pose(read(FILE))), all = box(S, /./), deck = box(S, /floorboards/), wheels = box(S, /wheel_/);
    near(deck.hi[0] - deck.lo[0], 6.9, 0.06, 'boards'); near(all.hi[2] - all.lo[2], 2.55, 0.02, 'width'); near(where(read(FILE), 'mark_coupler').x - 3.5, 1.6, 0.01, 'tongue');
    near(deck.hi[1], T.deck, 0.005, 'deck'); near(wheels.lo[1], 0, 0.004, 'wheels'); assert.ok(fs.statSync(FILE).size < 420 * 1024);
  });
  it('its pivots are where js/planetrailer.js has them, and its ball is as high as the pickup\'s', () => {
    const r = read(FILE), at = (n, x, y, z) => { const p = where(r, n); near(Math.hypot(p.x - x, p.y - y, p.z - z), 0, 0.003, n); };
    at('ramp', ...T.hinge, 0); at('winch_drum', ...T.winch, 0); at('winch_hook', ...T.hook, 0); at('jack', ...T.jack); at('toolbox_lid', ...T.lid, 0);
    ['L', 'R'].forEach((n, k) => T.posts.forEach((x, i) => at(`rack_${n}${i + 1}`, x, T.deck, (k ? 1 : -1) * T.postZ)));
    T.chocks.forEach(([x, z], i) => at(`chock_${i + 1}`, x, T.deck + 0.004, z)); at('mark_hawse', ...T.hawse, 0); at('mark_plane', T.at, T.deck, 0);
    near(where(r, 'mark_coupler').y * 1.6, 0.74, 0.005, 'the ball');
  });
  it('the ramp reaches the ground lowered, and stood up it is clear of the airplane\'s tail', () => {
    const down = Math.asin((T.hinge[1] - 0.012) / T.ramp), S = shapes(pose(read(FILE), { ramp: down }));
    near(box(S, /^ramp/).lo[1], 0, 0.03, 'its end'); assert.ok(down < 0.32, 'not steeper than 18 degrees');
    const up = box(shapes(pose(read(FILE))), /^ramp/); assert.ok(up.hi[0] < T.at + PLANE.tailEnd + 0.03, `ramp at ${up.hi[0]}, tail at ${T.at + PLANE.tailEnd}`);
  });
  it('the posts folded away leave the way free for wheels, cabin and tail; swung in they stand clear of the wheels and carry the wings beside the cabin', () => {
    const away = shapes(pose(read(FILE), { racks: 0 })).filter(s => /^rack/.test(s.name)), wx = T.at + PLANE.wheelX;
    for (const s of away) assert.ok(Math.min(Math.abs(s.lo[2]), Math.abs(s.hi[2])) > PLANE.wheelOut + 0.02, `${s.name} at ${s.lo[2].toFixed(2)}..${s.hi[2].toFixed(2)}`);
    for (const s of shapes(pose(read(FILE))).filter(q => /^rack/.test(q.name))) {
      assert.ok(Math.min(Math.abs(s.lo[2]), Math.abs(s.hi[2])) > PLANE.cabin + 0.03, s.name + ' against the cabin');
      assert.ok(s.lo[1] > T.deck + 0.57 || s.lo[0] > wx + 0.2 || s.hi[0] < wx - 0.2 || Math.min(Math.abs(s.lo[2]), Math.abs(s.hi[2])) > PLANE.wheelOut, s.name + ' in the landing gear');
    }
  });
  it('a strap that holds nothing hangs rolled up on its post, one that is on goes round what it holds, one he carries is neither', () => {
    const seen = how => JSON.parse(run(`(() => { const m = planeTrailerModel(), H = planeTrailerSet(m, ${how}); return JSON.stringify(Object.keys(PLANE_TRAILER.rolls).map(n => [n, m.userData['strap_' + n].visible, m.userData['roll_' + n].visible])); })()`));
    for (const [n, on, rolled] of seen('{}')) assert.deepEqual([on, rolled], [false, true], n);
    for (const [n, on, rolled] of seen("{ straps: { gear: true, tail: true, wingL: true, wing_R1: 'hand' } }")) assert.deepEqual([on, rolled], n === 'wing_R1' ? [false, false] : n === 'wing_R2' ? [false, true] : [true, false], n);
    const r = read(FILE); for (const [n, [post, y]] of Object.entries(T.rolls)) { const g = node(r, 'roll_' + n); assert.equal(g.parent.name, 'rack_' + post); near(where(r, 'roll_' + n).y, T.deck + y, 0.003, n); }
  });
  it('loaded it is under 3.0 m high and 2.63 m wide: under Pass Road\'s bridge (8.0 u) and through every hangar door', () => {
    const top = T.wingY + 1.66, wide = Math.max(2.55, 2 * PLANE.tailHalf); assert.ok(top < 3.0 && T.deck + PLANE.height < top); assert.ok(wide <= 2.63); assert.ok(top * 1.6 < 8.0 - 3.0);
  });
  it('an aircraft trailer is his trailer by name; other trailers stay what they were', () => {
    assert.equal(run("(trailerKindOf('An aircraft trailer with a winch and wing racks') || {}).key"), 'aircraft trailer'); assert.equal(run("(trailerKindOf('A boat trailer') || {}).key"), 'boat trailer');
    assert.equal(run("(trailerKindOf('A lowboy trailer for hauling the excavator') || {}).key"), 'lowboy'); assert.equal(run("(trailerKindOf('A snowmobile trailer with a tilt deck') || {}).key"), 'snowmobile trailer');
  });
});
