'use strict';
// js/driving.js drvOverGrid: turned round at the meadow the mixer stood a unit past the grid's west edge, its next stop past the east one, and it drove home
// round the north, 356 u for 215: with both ends out there, on different sides, no way over the grid was ever asked for
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const ask = (from, to, o = {}) => JSON.parse(run(`(() => { let asked = 0; globalThis.laTrip = { inLA: ${Boolean(o.la)} };
  drvOffGridPath = (base, a, b) => { currentPathPartial = ${Boolean(o.lead)}; return [{ x: b.x, z: b.z }]; };
  drvEdgeRoute = (a, b) => { asked++; currentPathPartial = false; return ${o.none ? 'null' : '[{ x: PATH_MAX_X - 1.2, z: -10 }, { x: b.x, z: b.z }]'}; };
  currentPathPartial = true; const way = drvOverGrid(${JSON.stringify(from)}, ${JSON.stringify(to)}, { v: { id: 'm' }, kind: '${o.kind || 'mixer'}', artic: ${Boolean(o.artic)}, half: 2, len: 14 }, ${o.out === undefined ? 356 : o.out});
  return JSON.stringify({ way, asked, partial: currentPathPartial }); })()`));
const west = { x: -64, z: -10 }, east = { x: 132, z: -22 };
it('over the grid where the way out there is a detour, or there is none out there', () => {
  for (const out of [356, 'Infinity']) { const r = ask(west, east, { out }); assert.ok(r.way, String(out)); assert.ok(r.way[0].x > -62 && r.way[0].x < -60, JSON.stringify(r)); assert.deepEqual(r.way[r.way.length - 1], east); assert.equal(r.partial, false); }
  assert.ok(ask(east, west).way === null, 'further off the edge than he would drive back on to it');
  assert.ok(ask({ x: 100, z: -22 }, { x: -90, z: -10 }).way, 'the other way about');
});
it('the way out there stays where it is no detour, and nothing else is looked for', () => { const r = ask(west, east, { out: 240 }); assert.equal(r.way, null); assert.equal(r.asked, 0); });
it('not with no way over it, nor by a longer one, nor shut off from it, nor for a rig, a boat or in LA, nor along one side', () => {
  assert.equal(ask(west, east, { none: true }).way, null); assert.equal(ask({ x: -64, z: -160 }, { x: 132, z: -22 }, { out: 290 }).way, null, 'longer'); assert.equal(ask(west, east, { lead: true }).way, null);
  for (const o of [{ artic: true }, { kind: 'boat' }, { la: true }]) assert.equal(ask(west, east, o).asked, 0, JSON.stringify(o));
  assert.equal(ask(west, { x: -80, z: -160 }).asked, 0);
});
