'use strict';
// Colliders from an object's own bounds (js/buildingmodels.js modelFootprintBoxes / modelFootprintObstacles), in
// BUILDING_FOOTPRINTS's format, for props and structures that are not building models: each mesh reaching between
// step height (0.35 m) and head height (2.0 m) over the ground is a box; low things he steps on and things over his
// head are left out; a box inside another is dropped. The café's street umbrellas first used it; since the buildings merge
// they take the patio set's own footprint instead (buildingPropObstacles, one collider per table).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const THREE = require('three');
const { loadBundle } = require('./bundle-sandbox');

describe('colliders from model bounds', () => {
  const { ctx, run } = loadBundle();
  ctx.THREE = THREE; ctx.__T = THREE;
  it('keeps what stands between step and head height, drops the rest and boxes inside boxes', () => {
    const r = JSON.parse(run(`(() => {
      getAnalyticalGroundHeight = () => 0;
      const T = __T, g = new T.Group();
      const m = (w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d)); o.position.set(x, y, z); g.add(o); return o; };
      m(2, 1, 1, 10, 0.5, 20);        // a 1-unit-high bench: kept
      m(0.2, 0.2, 0.2, 10, 0.6, 20);  // inside the bench's box: dropped
      m(3, 0.2, 3, 0, 0.1, 0);        // a 0.2-unit mat he steps on: left out
      m(2, 0.2, 2, 0, 4.0, 0);        // over his head (3.2 units is 2 m): left out
      const o = modelFootprintObstacles(g, { prop: 't' });
      return JSON.stringify({ boxes: modelFootprintBoxes(g), n: o.length, o: o.map(q => [q.x, q.z, q.hw, q.hd, q.prop]) });
    })()`));
    assert.equal(r.boxes.length, 1);
    assert.deepEqual(r.boxes[0].map(v => +v.toFixed(3)), [9, 19.5, 11, 20.5]);
    assert.deepEqual(r.o, [[10, 20, 1, 0.5, 't']]);
  });
  it('the café street umbrellas: one collider per table, from the patio set footprint (js/scene.js)', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
    assert.match(src, /buildingPropObstacles\('cafe-patio-set\.glb', ux, uz\)/);
    assert.doesNotMatch(src, /modelFootprintObstacles\(\[pole, tbl\]/, 'not a second collider from the drawn table');
  });
});
