'use strict';

// PLANE-1: his airplane comes out of the hangar's bay 1 by hand and touches nothing (live: scripts/solid-check.cjs planebay, planebayfull)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const get = x => JSON.parse(run(`JSON.stringify(${x})`));
// (units, measured on the drawn model: js/assembly.js, fix-airplane-north-plan.md)
const TAIL = { end: 6.27, front: 4.24, half: 2.10 }, STRUT = 4.7, SPAN = 7.9, HIM = 0.35;

describe('the airplane out of bay 1', () => {
  it('he holds it from outside its tail, never standing in it', () => {
    for (const [back, side] of get('PLANE_HOLDS')) {
      const inTailplane = back - HIM < TAIL.end && back + HIM > TAIL.front && Math.abs(side) - HIM < TAIL.half;
      const inBody = back - HIM < TAIL.front && Math.abs(side) - HIM < 0.45;
      const behind = back - HIM >= TAIL.end;
      assert.ok(behind || (!inTailplane && !inBody), `hold ${back}, ${side}`);
    }
  });
  it('nothing loose in the hangar stands where its wheels, struts and tail go out', () => {
    const bay = get('workshopAssemblyBay(1)'), H = get('WORKSHOP_HANGAR');
    for (const t of get('wsHangarThings()')) assert.ok(Math.abs(H.x + t.x - bay.x) - t.w / 2 > STRUT, `${t.what} at ${H.x + t.x}, ${H.z + t.z}`);
    // (the cylinder cart is higher than the struts' outer ends: outside the strip the wings sweep, z from the back of the wing out to the door)
    for (const list of ['PUSH_HOME', 'PUSH_POST']) { const c = get(list).cylindercart; assert.ok(Math.abs(c.x - bay.x) - 0.4 > SPAN || c.z + 0.6 < -18.25, `${list} cylinder cart at ${c.x}, ${c.z}`); }
  });
  it('the trestles in the north yard\'s bays leave the struts, the trailer and the wing stands their room', () => {
    const T = get('NORTH_TRESTLE'), b = get('NORTH_HANGAR_BAYS').find(q => q.key === 'build3'), S = get('PLANE_STAND');
    assert.ok(T.x - 0.6 > STRUT, 'clear of the struts, and of the trailer between them');
    assert.ok(Math.abs(T.z) - 0.2 > 1.75 * 1.6 || T.x - 0.6 > S.side + 0.48 * 1.6, 'clear of the wings on their stands');
    assert.ok(T.x + 0.6 < b.w / 2 && Math.abs(T.z) + 0.2 < b.d / 2, 'in the bay');
  });
  it('what stands loose there is in his way from outside too', () => {
    assert.match(run('buildWorkshopHangar3D.toString()'), /addObstacle\(wsHangarThings\(\)\.map/);
  });
  it('the lakeside reeds stand where the lake begins now, none on the gravel', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../js/realism.js'), 'utf8');
    assert.match(src, /rz = offShorePaving\(rx, siteShoreZ\(rx\) \+ 0\.1[\s\S]{0,140}shoreGroundEdge\(rx, rz\) < 0\.8/);
  });
  it('no wild flowers on the hangar\'s concrete, and none of them solid', () => {
    const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
    assert.notEqual(run('workshopSlabTopAt(24.7, -7.2)'), null);
    assert.match(src('scene.js'), /clearOf\(x, z, 0\.4\) \|\| \(typeof workshopSlabTopAt/);
    assert.match(src('scatter.js'), /solidPass = 'wild flowers/);
  });
});

describe('the airplane as js/vehiclesolid.js sees it', () => {
  it('a build piece\'s holder can be worked out from its position, turn and scale (it was taken for twice its size)', () => {
    const THREE = require('three'), src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/vehicleglb.js'), 'utf8');
    assert.match(src, /holder\.matrix\.copy\(piece\.matrix\)\.invert\(\);[^\n]*\n\s*holder\.matrix\.decompose\(holder\.position, holder\.quaternion, holder\.scale\)/);
    const p = new THREE.Object3D(), h = new THREE.Object3D(), m = new THREE.Matrix4();
    p.position.set(1, 2, 3); p.rotation.set(0.4, 0.2, 1.1); p.updateMatrix();
    h.matrix.copy(p.matrix).invert(); h.matrix.decompose(h.position, h.quaternion, h.scale);
    m.compose(h.position, h.quaternion, h.scale).premultiply(p.matrix);
    m.elements.forEach((e, i) => assert.ok(Math.abs(e - (i % 5 === 0 ? 1 : 0)) < 1e-9));
  });
});
