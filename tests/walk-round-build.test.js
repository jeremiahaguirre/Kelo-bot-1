'use strict';
// BUG-531: he was to stand on the far side of the airplane he was building. The rough circles of the build reach over both spots, so they
// were left out, and the drawn fuselage with them: he took the straight line through it, was stopped, and set out again, 48 times.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const route = (circle, from = { x: 3, z: 0 }) => JSON.parse(run(`JSON.stringify((() => { const nodes = []; for (let x = -8; x <= 8; x += 1.5) for (let z = -8; z <= 8; z += 1.5) nodes.push({ x, z });
  const site = { key: 'hall', w: 20, d: 20, nodes, group: { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, obstacles: () => ${JSON.stringify(circle)} }, C = SOLID.PLAN_CELL, full = new Set();
  Object.assign(indoorTrip, { active: true, site, pos: { x: ${from.x}, y: 0, z: ${from.z} } });
  for (let z = -4; z <= 4; z += C) for (const x of [-0.5, 0.5]) full.add(Math.floor(x / C) * 100003 + Math.floor(z / C));
  solid.plans.set(solidPlanKey(site, 0), { full, at: 0, k: 1, o: { x: 0, z: 0 }, circles: null, from: null });
  const r = routeInsideOrNull(site, { x: ${from.x}, z: ${from.z} }, { x: -3, z: 0 }); indoorTrip.active = false; solid.plans.clear(); return r; })())`));
const through = (r, a) => { let p = a; for (const q of r) { if (p.x * q.x < 0) { const z = p.z + (q.z - p.z) * p.x / (p.x - q.x); if (Math.abs(z) < 4) return true; } p = q; } return false; };
test('to the far side of what he builds he goes round it, though its rough circle reaches over both spots', () => {
  const r = route([{ x: 0, z: 0, r: 5.7 }]);
  assert.ok(r && r.length > 1 && !through(r, { x: 3, z: 0 }), JSON.stringify(r));
  assert.deepEqual(r[r.length - 1], { x: -3, z: 0 });
});
test('with no rough circle, or one that is in nobody\'s way, as before', () => {
  assert.ok(!through(route([]), { x: 3, z: 0 }));
  assert.ok(!through(route([{ x: 0, z: 0, r: 1 }]), { x: 3, z: 0 }));
});
