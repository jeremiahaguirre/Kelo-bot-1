'use strict';
// Nothing on a vehicle hangs in the air (LOOK-6, BUG-254): every shape in the files holds on to the next one, down to the ground (tests/machine-attach.js).
// DONE are the files that have been gone through; the others may not get worse than they were when this test was written.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { read, shapes, loose, THREE } = require('./machine-attach.js'), DIR = path.join(__dirname, '../assets/models');
const DONE = ['la-vehicles/coaster-car', 'la-vehicles/carousel-horse', 'la-vehicles/carousel-horse-far', 'vehicles/ultralight', 'vehicles/quarryramp', 'vehicles/planetrailer', 'vehicles/stepstool', 'vehicles/wingstand', 'la-vehicles/sedan', 'la-vehicles/coupe', 'vehicles/scooter', 'la-vehicles/parked-sedan', 'la-vehicles/pickup', 'la-vehicles/city-bus', 'la-vehicles/food-truck', 'la-vehicles/car-carrier', 'la-vehicles/ebike', 'la-vehicles/escooter', 'buildings/chore-mower', 'buildings/chore-snowblower', 'vehicles/wrecker', 'vehicles/paver', 'vehicles/crusher', 'vehicles/screenplant', 'vehicles/rockdrill', 'vehicles/canoe', 'vehicles/kayak', 'vehicles/balloon', 'vehicles/lowloader', 'vehicles/roller', 'vehicles/tandemroller', 'vehicles/helicopter', 'vehicles/pickup', 'vehicles/dumptruck', 'vehicles/graintruck', 'vehicles/mixer', 'vehicles/combine', 'vehicles/snowmobile', 'vehicles/bike', 'vehicles/dozer', 'vehicles/excavator', 'vehicles/grader', 'vehicles/rowboat', 'vehicles/tractor', 'vehicles/tractor4wd', 'vehicles/forklift', 'vehicles/compact'];
const HELD = { 'vehicles/kayak': /^paddle/ };   // (in his hands; js/gearmodels.js lays it on the deck when the boat is tied up)
// (letters on a round tube follow it, look.py text(r=): a picture like the flat ones, a few millimetres outside, not a body. An open sheet whose faces all look one way)
const sheet = s => /_bits$/.test(s.name) && (() => { const N = s.T.map(t => new THREE.Triangle(...t.map(p => new THREE.Vector3(...p))).getNormal(new THREE.Vector3())), m = N.reduce((a, n) => a.add(n), new THREE.Vector3()).normalize(); return N.every(n => n.dot(m) > .5); })();
// how far a group is from everything else, in metres: corners against faces, both ways
function gap(group, S) {
  const mine = new Set(group), tri = new THREE.Triangle(), q = new THREE.Vector3(), p = new THREE.Vector3(), off = (a, b) => Math.hypot(...[0, 1, 2].map(k => Math.max(0, a.lo[k] - b.hi[k], b.lo[k] - a.hi[k]))); let best = 1;
  const go = (X, Y) => { for (const t of Y.T) { if (off(X, t) >= best) continue; tri.set(...t.map(c => new THREE.Vector3(...c))); for (const u of X.T) if (off(u, t) < best) for (const c of u) { tri.closestPointToPoint(p.set(...c), q); best = Math.min(best, q.distanceTo(p)); } } };
  for (const [d, a, b] of group.flatMap(a => S.filter(b => !mine.has(b)).map(b => [off(a, b), a, b])).sort((x, y) => x[0] - y[0])) { if (d >= best) break; go(a, b); go(b, a); }
  return best;
}
// (the pier's carousel, with its painted pictures: tests/carousel.test.js; the train's inside hangs on the car js/latrain.js draws: tests/train-inside.test.js)
const YET = require('./vehicle-holds.json');
for (const d of ['vehicles', 'la-vehicles', 'buildings']) for (const f of fs.readdirSync(path.join(DIR, d)).filter(f => f.endsWith('.glb') && f !== 'carousel.glb' && f !== 'train-inside.glb' && (d !== 'buildings' || /^chore-(mower|snowblower)/.test(f)))) {
  const n = d + '/' + f.slice(0, -4);
  it(`${n}: every part holds on to the next`, () => {
    const L = loose(shapes(read(path.join(DIR, d, f))), s => (HELD[n] !== undefined && HELD[n].test(s.name)) || sheet(s)), say = L.map(l => `${l.name} x${l.n} at ${l.at} cm`).join('; ');
    if (DONE.includes(n)) assert.equal(L.length, 0, say); else { assert.ok(n in YET, n + ' is on no list'); assert.ok(L.length <= YET[n], `${L.length} loose, it was ${YET[n]}: ${say.slice(0, 600)}`); }
  });
}
// BUG-346: signs and letters are pictures and need not touch, but nothing at all stands 8 mm or more off what it belongs to
for (const n of DONE) it(`${n}: no sign, letter or part stands 8 mm off`, () => {
  const root = read(path.join(DIR, n + '.glb')); root.traverse(o => (o.prims || []).forEach(p => { if (p.mat === 'bits') p.mat = 'sign'; }));
  const S = shapes(root), L = loose(S, s => HELD[n] !== undefined && HELD[n].test(s.name)), bad = L.map(l => [gap(S.filter(s => l.names.has(s)), S), l]).filter(([d]) => d >= .008);
  assert.equal(bad.length, 0, bad.map(([d, l]) => `${(d * 1000).toFixed(0)} mm ${l.name} at ${l.at} cm`).join('; '));
});
it('the forklift: its beacon (drawn by js/forklift.js) stands on a foot on the roof', () => {
  const K = 1.5 / 1.6, src = fs.readFileSync(path.join(__dirname, '../js/forklift.js'), 'utf8'), m = /beacon, (-?[\d.]+), ([\d.]+), 0\)/.exec(src), low = (+m[2] - .06) * K, S = shapes(read(path.join(DIR, 'vehicles/forklift.glb')));
  assert.ok(S.some(s => s.lo[0] < m[1] * K && s.hi[0] > m[1] * K && s.lo[2] < 0 && s.hi[2] > 0 && Math.abs(s.hi[1] - low) < .006 && s.lo[1] < 2.12), 'nothing under the beacon at ' + low.toFixed(3));
});
