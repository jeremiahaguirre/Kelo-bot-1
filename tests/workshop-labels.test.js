'use strict';

// Station and door labels (mmLabel) showed as blank bars: dressBuilding gave real-size texture coordinates to every
// mesh of a dressed material, and mmBox parts share MM_GEO's unit box, the same geometry every mmLabel sign is drawn
// on. The first such part rewrote the shared box's UVs to -0.25..0.25, so each sign showed a clamped strip at the
// edge of its canvas (its background colour) instead of its text. Measured after the five workshop buildings are built.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('labels keep their text (shared geometry is never re-mapped)', () => {
  it("MM_GEO's shared geometries keep their own UVs and every label samples its whole canvas", () => {
    const { run } = loadReal();
    run(`buildGarageHall3D(); buildNorthHangar3D();`);
    const r = JSON.parse(run(`JSON.stringify((() => {
      const fresh = { box: new THREE.BoxGeometry(1, 1, 1) }, a = MM_GEO.box.attributes.uv.array, b = fresh.box.attributes.uv.array;
      let off = 0; for (let i = 0; i < a.length; i++) off = Math.max(off, Math.abs(a[i] - b[i]));
      // (since 2026-12-22 each sign has its own board and its own place on a shared sheet: js/signs.js; its words' plate is the first face)
      let labels = 0, bad = 0;
      signList.forEach(q => { labels++; const uv = q.mesh.geometry.attributes.uv.array, c = q.cell; let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (let i = 0; i < 8; i += 2) { u0 = Math.min(u0, uv[i]); u1 = Math.max(u1, uv[i]); v0 = Math.min(v0, uv[i + 1]); v1 = Math.max(v1, uv[i + 1]); }
        if (u0 < c.u0 - 1e-6 || u1 > c.u1 + 1e-6 || v0 < c.v0 - 1e-6 || v1 > c.v1 + 1e-6 || (u1 - u0) < (c.u1 - c.u0) * 0.8 || (v1 - v0) < (c.v1 - c.v0) * 0.75) bad++; });
      return { off, labels, bad };
    })())`));
    assert.equal(r.off, 0, 'the shared unit box keeps a whole texture per face');
    assert.ok(r.labels > 20, 'labels measured: ' + r.labels);
    assert.equal(r.bad, 0, r.bad + ' of ' + r.labels + ' labels sample a strip of their canvas');
  });
});
