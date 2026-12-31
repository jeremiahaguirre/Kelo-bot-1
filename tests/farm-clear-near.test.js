'use strict';
// js/farm.js farmClearNear: what stands near a piece of a way is looked up by squares, not asked of everything round him anew: never one too few, and in the same order
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('for 20,000 random places and reaches: the very things all of them asked would give, for far fewer asked', () => {
  const r = JSON.parse(loadBundle().run(`(() => { let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; state.riding = 't';
    const near = Array.from({ length: 220 }, (_, i) => (i % 3 ? { x: R() * 300, z: R() * 300, hw: 0.1 + R() * R() * 14, hd: 0.1 + R() * 5, rot: i % 2 ? R() * 6 : 0 } : { x: R() * 300, z: R() * 300, r: 0.1 + R() * 3 })), C = { near, cells: new Map() };
    let bad = 0, asked = 0, found = 0; for (let n = 0; n < 20000; n++) { const p = { x: 100 + R() * 60, z: 100 + R() * 60 }, reach = n % 10 ? 5 + R() * 9 : R() * 90, L = farmClearNear(C, p, reach), a = L.filter(o => obstacleProbe(o, p.x, p.z).d < reach), b = near.filter(o => obstacleProbe(o, p.x, p.z).d < reach);
      asked += L.length; found += b.length; if (a.length !== b.length || a.some((o, i) => o !== b[i])) bad++; }
    return JSON.stringify({ bad, asked, found, all: 20000 * near.length, far: farmClearNear(C, { x: 1, z: 1 }, 600) === near }); })()`));
  assert.equal(r.bad, 0); assert.ok(r.found > 20000, JSON.stringify(r)); assert.ok(r.asked < r.all * 0.35, JSON.stringify(r)); assert.equal(r.far, true);
});
