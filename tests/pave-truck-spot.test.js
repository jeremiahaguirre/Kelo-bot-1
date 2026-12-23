'use strict';
// js/plants.js paveTruckPose (BUG-391): the truck with the hot mix was parked across the road he was to pave, and he gave up.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const play = blocked => JSON.parse(run(`(() => { const was = [null, drvSize, manHardGrid, drvOtherVehicles, manFootprint, manPoseHits]; vehicleMeshes.t = {}; drvSize = () => ({ len: 12.8, half: 2.1, cx: 0.4 }); manHardGrid = () => ({}); drvOtherVehicles = () => []; manFootprint = () => ({});
  manPoseHits = (x, z, h) => (${blocked})(x, z, h) ? 1 : 0; const out = [];
  try { for (const road of [{ x: -46, z: -30, toX: -32, toZ: -30 }, { x: 0, z: -75, toX: 0, toZ: -89 }, { x: 10, z: -50, toX: 0, toZ: -40 }]) { const p = paveTruckPose({ id: 't', x: road.x - 40, z: road.z - 20 }, road); if (!p) { out.push(null); continue; }
    let least = 99; const fx = Math.sin(p.h), fz = Math.cos(p.h); for (let k = 0; k <= 40; k++) { const dx = road.x + (road.toX - road.x) * k / 40 - p.x, dz = road.z + (road.toZ - road.z) * k / 40 - p.z, a = Math.abs(dx * fx + dz * fz - 0.4) - 6.4, b = Math.abs(dx * fz - dz * fx) - 2.1; least = Math.min(least, Math.hypot(Math.max(a, 0), Math.max(b, 0))); }
    out.push([least, Math.hypot(p.x - road.x, p.z - road.z), (road.x - p.x) * fx + (road.z - p.z) * fz]); } }
  finally { delete vehicleMeshes.t; [, drvSize, manHardGrid, drvOtherVehicles, manFootprint, manPoseHits] = was; } return JSON.stringify(out); })()`));
it('it stands by the road\'s start with its tailgate to it, clear of the whole road', () => {
  for (const q of play('() => false')) { assert.ok(q[0] >= 1.5, 'only ' + q[0] + ' from the road'); assert.ok(q[1] < 13, 'far off: ' + q[1]); assert.ok(q[2] < 0, 'nose to the road'); }
});
it('with no room there it stands beside the road, still clear of it; with none at all he is told so', () => {
  for (const q of play('(x, z, h) => Math.abs(Math.sin(h * 2)) > 0.9 || x < -46 || z > -75 && z < -60')) if (q) assert.ok(q[0] >= 1.5, String(q[0]));
  assert.deepEqual(play('() => true'), [null, null, null]);
});
