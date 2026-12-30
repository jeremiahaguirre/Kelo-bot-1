'use strict';
// Behind the car showroom, off the pavements, his way to its front door was one straight line through the building: he went to and fro along the wall for good (js/lacity.js laWalkOffStreet)
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const B = loadBundle(), src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/lacity.js'), 'utf8'), a = src.indexOf('const LA_OFF_STREET'), run = B.run;
run(`globalThis.LA_ORIGIN = { x: 12000, z: 0 }; globalThis.LA_CURB = 0.15; ${src.slice(a, src.indexOf('function* laWalkWayGen(')).replace('const LA_OFF_STREET', 'globalThis.LA_OFF_STREET')}; globalThis.laWalkOffStreet = laWalkOffStreet;`);
// a wall 20 u long between him (0,10) and the pavement (z < 0); his body is measured against it, the pavement's map is made up
const ask = (here, to, wall = 'true', nodes = []) => JSON.parse(run(`(() => { const O = LA_ORIGIN, d = (x, z) => (${wall}) ? Math.hypot(Math.max(0, Math.abs(x - O.x) - 10), z - O.z - 5) : 9;
  solid.pass = 9; globalThis.laWalkKind = (W, x, z) => (z < 0 ? 1 : 0); globalThis.laNavPath = (W, a, b) => (a.lost ? null : [a, b]); globalThis.laWalkFree = () => true; globalThis.laWalkCellAt = () => 1; solidStill = solidAround = () => [{ o: {}, b: [] }]; solidDoor = () => false; solidWithin = () => false; solidRoom = (l, x, z, y, most) => ({ d: Math.min(most, d(x, z)) });
  const g = laWalkOffStreet({ walkMap: {}, solidFrom: 1, nav: { nodes: ${JSON.stringify(nodes)} } }, ${JSON.stringify(here)}, [${JSON.stringify(to)}]); let r; do r = g.next(); while (!r.done);
  if (!r.value) return 'null'; let least = 9, p = ${JSON.stringify(here)}; for (const q of r.value.way) { for (let k = 0; k <= 50; k++) least = Math.min(least, d(O.x + p.x + (q.x - p.x) * k / 50, O.z + p.z + (q.z - p.z) * k / 50)); p = q; }
  return JSON.stringify({ way: r.value.way, path: r.value.path, least, R: SOLID.R }); })()`));
it('a building between: round it to the nearest pavement, never nearer to it than his body is thick', () => {
  const r = ask({ x: 0, z: 10, y: 0.05 }, { x: 0, z: -1 }); assert.ok(r, 'a way'); const e = r.way[r.way.length - 1]; assert.ok(e.z < 0, 'it ends on the pavement'); assert.ok(r.way.some(p => Math.abs(p.x) > 10), 'round its end'); assert.ok(r.least >= r.R, `${r.least} of ${r.R}`);
});
it('in plain view, or on another level (the pier, a stair): as ever', () => {
  assert.equal(ask({ x: 0, z: 10, y: 0.05 }, { x: 0, z: -1 }, 'false'), null); assert.equal(ask({ x: 0, z: 10, y: 4 }, { x: 0, z: -1 }), null); assert.equal(ask({ x: 0, z: 10, y: 0.05 }, { x: 0, z: -1, y: 5 }), null);
});
it('a point of the walking network nearer than any pavement (inside the studio wall): to it, and the way is planned on from there; not to one that leads nowhere', () => {
  const r = ask({ x: 0, z: 10, y: 0.05 }, { x: 0, z: -1 }, 'true', [{ x: 1, z: 11, lost: true }, { x: 4, z: 12 }]), e = r.way[r.way.length - 1]; assert.ok(Math.hypot(e.x - 4, e.z - 12) < 0.6, JSON.stringify(e)); assert.deepEqual(r.path, [{ x: 4, z: 12 }, { x: 0, z: -1 }]);
});
