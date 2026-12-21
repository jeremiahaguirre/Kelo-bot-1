'use strict';

// The hangar apron and its edge beam are walked on (js/workshopbuilding.js wsBuildApron): both are registered as
// walk surfaces, and each registered top is where the drawn top is. Measured live before (world-integrity
// machine, 2026-12-15): the beam's top 9.9 cm and the apron 3 cm above Kelo's feet, because neither was a walk
// surface. addWalkSurface comes from js/scene.js (fix/world-integrity); here the calls are recorded with a
// stand-in of the same signature. References: the apron's top is the game's own workshopSlabTopAt (the slab
// the forklift drives on); the beam's top is its box's top (position + half its height).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('Workshop hangar apron: walked on, its top and the edge beam\'s', async () => {
  const THREE = await import('three');
  const { run } = loadBundle();
  const v = o => ({ x: o.x, y: o.y, z: o.z });
  const r = JSON.parse(run(`(() => {
    const calls = [];
    addWalkSurface = (obj, w, d, top, cx = 0, cz = 0) => calls.push({ obj, w, d, top, cx, cz });
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial();
    const { apron, beam } = wsBuildApron(g, mat, mat);
    const one = (o, name) => { const c = calls.find(k => k.obj === o); return c ? { name, w: c.w, d: c.d, top: c.top, cx: c.cx, cz: c.cz,
      pos: (${v})(o.position), rot: (${v})(o.rotation), scale: (${v})(o.scale) } : { name }; };
    const H = WORKSHOP_HANGAR, A = WORKSHOP_LAND.apron, slab = [];
    for (let x = A.minX + 0.3; x < A.maxX; x += 1.7) for (let z = H.z + H.d / 2 + 1.3; z < A.maxZ - 0.1; z += 0.5) {
      const t = workshopSlabTopAt(x, z); if (t !== null) slab.push([x, z, t]);
    }
    return JSON.stringify({ apron: one(apron, 'apron'), beam: one(beam, 'edge beam'), H: { x: H.x, z: H.z }, padY: WORKSHOP_PAD_Y, slab });
  })()`));
  // the registered top in world space at a world (x, z): the surface's plane, from its object's transform
  const surfaceTop = (s, x, z) => {
    const g = new THREE.Group(); g.position.set(r.H.x, r.padY, r.H.z);
    const o = new THREE.Object3D(); o.position.set(s.pos.x, s.pos.y, s.pos.z); o.rotation.set(s.rot.x, s.rot.y, s.rot.z); o.scale.set(s.scale.x, s.scale.y, s.scale.z);
    g.add(o); g.updateMatrixWorld(true);
    const inv = o.matrixWorld.clone().invert(), m = o.matrixWorld;
    // (a vertical line through (x, z) met with the local plane y = top)
    const a = new THREE.Vector3(x, 0, z).applyMatrix4(inv), b = new THREE.Vector3(x, 1, z).applyMatrix4(inv);
    const k = (s.top - a.y) / (b.y - a.y), p = a.clone().lerp(b, k);
    if (Math.abs(p.x - s.cx) > s.w / 2 || Math.abs(p.z - s.cz) > s.d / 2) return null;
    return p.applyMatrix4(m).y;
  };

  it('the apron is a walk surface whose top is the slab top the game uses (within 1 mm)', () => {
    assert.ok(r.apron.w, 'the apron is not registered as a walk surface: Kelo stands on the ground under it');
    assert.ok(r.slab.length > 100, `${r.slab.length} slab points`);
    let n = 0, worst = 0;
    r.slab.forEach(([x, z, t]) => { const y = surfaceTop(r.apron, x, z); if (y === null) return; n++; worst = Math.max(worst, Math.abs(y - t)); });
    assert.ok(n >= r.slab.length * 0.9, `${n} of ${r.slab.length} slab points on the registered apron`);
    assert.ok(worst < 0.001, `registered apron top ${worst.toFixed(4)} units off the slab top`);
  });

  it('the edge beam is a walk surface at its box top (within 1 mm)', () => {
    const b = r.beam;
    assert.ok(b.w, 'the edge beam is not registered as a walk surface: Kelo stands on the ground under it');
    const top = r.padY + b.pos.y + b.scale.y / 2, wx = r.H.x + b.pos.x, wz = r.H.z + b.pos.z;
    let n = 0, worst = 0;
    for (let i = -0.45; i <= 0.45; i += 0.05) for (const j of [-0.4, 0, 0.4]) {
      const y = surfaceTop(b, wx + i * b.scale.x, wz + j * b.scale.z);
      if (y === null) continue;
      n++; worst = Math.max(worst, Math.abs(y - top));
    }
    assert.ok(n >= 50, `${n} points on the beam`);
    assert.ok(worst < 0.001, `registered beam top ${worst.toFixed(4)} units off its drawn top`);
  });
});
