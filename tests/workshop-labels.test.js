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
      let labels = 0, bad = 0;
      [wsGroup, wsHangar, wnBuilt.north, wnBuilt.hall, wnBuilt.hangar].forEach(g => g && g.traverse(o => {
        if (!o.isMesh || o.geometry !== MM_GEO.box || !o.material || !o.material.userData || !o.material.userData.keepMap || !o.material.map) return;   // an mmLabel sign
        labels++;
        const uv = o.geometry.attributes.uv.array; let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < uv.length; i++) { lo = Math.min(lo, uv[i]); hi = Math.max(hi, uv[i]); }
        if (lo < -1e-6 || hi > 1 + 1e-6 || hi - lo < 0.99) bad++;
      }));
      return { off, labels, bad };
    })())`));
    assert.equal(r.off, 0, 'the shared unit box keeps a whole texture per face');
    assert.ok(r.labels > 20, 'labels measured: ' + r.labels);
    assert.equal(r.bad, 0, r.bad + ' of ' + r.labels + ' labels sample a strip of their canvas');
  });
});
