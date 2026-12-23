'use strict';
// js/vehiclesolid.js (Driving #30): the cheap looks of a drive say the same as the close ones.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
describe('cheap looks', () => {
  it('a pose the grid of distances calls clear touches no drawn square, at 3,000 poses', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { solid.pass = 3; if (typeof rayFastBuild !== 'function') rayFastBuild = () => {}; getIslandGroundHeight = () => 0; vsPlanBoxes = () => null; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, size = { len: 7.4, half: 1.6, cx: 0.4 };
      for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { const cells = new Uint8Array(VS_N * VS_N); for (let k = 0; k < 3; k++) cells[Math.floor(rnd() * cells.length)] = 255; vsMap.tiles.set(vsKey(i, j - 8), { i, j: j - 8, sign: 1, cells, at: 0 }); }
      let clear = 0, bad = 0; for (let n = 0; n < 3000; n++) { const x = rnd() * 28, z = -64 + rnd() * 28, h = rnd() * 6.28; if (!vsPoseClear(null, x, z, h, size, 0)) continue; clear++;
        if (vsInDrawn(vsPlace([{ x: size.cx, z: 0, ux: 1, uz: 0, hl: size.len / 2, hw: size.half, y0: 0, y1: 2.5 }], x, 0, z, h - Math.PI / 2)).max > 0) bad++; } return JSON.stringify({ clear, bad }); })()`));
    assert.ok(r.clear > 100, `${r.clear} clear`); assert.equal(r.bad, 0);
  });
  it('its outline is made anew when a part of it has moved, however slowly, and not before', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { const N = () => ({ rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 1, z: 0 }, quaternion: {}, scale: { x: 1 } }), bed = N(), m = { ...N(), userData: { bed } }; let made = 0; vsRel = (o, root, out) => { made++; return { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }; };
      vsMeshCount = () => 1; vsMeasure = () => [{ node: bed, boxes: [[-1, 1, 0, 1, -1, 1]] }]; const out = [];
      vsBoxes('q', m); out.push(made); vsBoxes('q', m); out.push(made); for (let i = 0; i < 100; i++) { bed.rotation.z += 1e-4; vsBoxes('q', m); } out.push(made); return JSON.stringify(out); })()`));
    assert.equal(r[0], 1); assert.equal(r[1], 1); assert.ok(r[2] >= 15 && r[2] <= 25, `${r[2]}`);
  });
  it('what stands over a square: the same things as asking each up to the top whether it is shown and no vehicle, in 200 worlds', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { let s = 5, bad = 0, some = 0, left = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const vehicle = o => { while (o) { if (o.userData && o.userData.vsVehicle) return true; o = o.parent; } return false; };
      for (let w = 0; w < 200; w++) { solid.grid.clear(); const all = [], hang = [null];
        for (let i = 0; i < 12; i++) hang.push({ parent: hang[Math.floor(rnd() * hang.length)], visible: rnd() > 0.15, userData: rnd() < 0.08 ? { vsVehicle: true } : rnd() < 0.1 ? { solidKept: true } : {} });
        for (let i = 0; i < 30; i++) { const x = rnd() * 8, z = rnd() * 8, o = { parent: hang[Math.floor(rnd() * hang.length)], visible: rnd() > 0.1, userData: {} }, r = { o, b: [x, 0, z, x + 1, 2, z + 1] }; all.push(r); solidCells(r, k => { let q = solid.grid.get(k); if (!q) solid.grid.set(k, q = new Set()); q.add(r); }); }
        const got = vsRecsOver(0, 0, 8, 8, 0); for (const r of all) { const want = solidShown(r.o) && !vehicle(r.o); if (want) some++; else left++; if (got.has(r) !== want) bad++; } }
      return JSON.stringify({ bad, some, left }); })()`));
    assert.equal(r.bad, 0); assert.ok(r.some > 500 && r.left > 500, JSON.stringify(r));
  });
});
