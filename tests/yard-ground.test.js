'use strict';
// The vehicle yard's concrete (js/vehicles.js buildVehicleYard3D) on the ground as drawn (groundDrawnAt).
// Measured live before (clip-scan, 2026-12-15): each bay's wheel stop stood at 2.4 past the bay point,
// inside a parked pickup's front tyres (they reach 2.86 past it: x 1.72-2.86, measured with a pickup in
// the bay), 0.155 over the drawn ground and not a floor he stepped onto; the two entry aprons were flat
// boxes on sloping ground, their low edges 0.15 over it. The reference here is a raycast straight down
// on what is drawn.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
const PICKUP_FRONT_TYRE = 2.86;   // (past the bay point, measured live)

function yard() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, CANVAS);
  ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
  const v = fs.readFileSync(path.join(__dirname, '..', 'js/vehicles.js'), 'utf8');
  runInCtx(ctx, `scene = new THREE.Scene();
    terrainGroundMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
    terrainGroundMesh.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
    var inParkingArea = () => false, BALLOON_SLOTS = [], AIR_SLOTS = [], PAD_RADIUS = 3, makeSignMesh = () => new THREE.Group();
    ${v.match(/const VEHICLE_YARD = [^;]*;/)[0]} ${v.match(/const YARD_SLOTS = [^;]*;/)[0]}
    ${v.match(/function buildVehicleYard3D\(\) \{[\s\S]*?\n    \}\n/)[0]}
    buildVehicleYard3D();
    scene.updateMatrixWorld(true);`);
  return ctx;
}

describe('the vehicle yard on the ground as drawn', () => {
  it('each wheel stop is ahead of a parked pickup\'s front tyres, seated on the ground and stood on at its top', () => {
    const ctx = yard();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const stops = [];
      scene.traverse(o => { if (o.isMesh && o.material.color.getHex() === 0xd6d3d1) stops.push(o); });
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      return JSON.stringify(stops.map(o => {
        const b = new THREE.Box3().setFromObject(o), slot = YARD_SLOTS.find(([x, z]) => Math.abs(z - o.position.z) < 0.01 && b.min.x > x && b.min.x < x + 5);
        let gap = 0, under = 1e9, floor = 0;
        for (let x = b.min.x + 0.02; x < b.max.x; x += 0.05) for (let z = b.min.z + 0.02; z < b.max.z; z += 0.1) {
          ray.set(from.set(x, 10, z), down);
          const top = ray.intersectObject(o, false)[0].point.y, g = getIslandGroundHeight(x, z, true);
          floor = Math.max(floor, Math.abs(keloFloorAt(x, z) - top));
          under = Math.min(under, top - g);
          gap = Math.max(gap, g - b.min.y);
        }
        return { slot, x0: b.min.x - (slot ? slot[0] : 0), floor, under, gap };
      }));
    })()`));
    assert.equal(r.length, 2, 'two bays, two stops');
    r.forEach(s => {
      assert.ok(s.slot, 'the stop is in front of its bay');
      assert.ok(s.x0 > PICKUP_FRONT_TYRE, `the stop starts ${s.x0.toFixed(2)} past the bay point, inside the tyres (they reach ${PICKUP_FRONT_TYRE})`);
      assert.ok(s.x0 < 3.52, `the stop starts ${s.x0.toFixed(2)} past the bay point, past the bumper (3.52)`);
      assert.ok(s.floor < 0.001, `Kelo stands ${s.floor.toFixed(3)} off the stop's drawn top`);
      assert.ok(s.under >= 0.139, `the stop is ${s.under.toFixed(3)} over the ground at its lowest (14 cm drawn)`);
      assert.ok(s.gap > 0, 'its foot is in the ground, not over it');
    });
  });

  it('each entry apron lies on the drawn ground, 2 cm up, edge to edge', () => {
    const ctx = yard();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const aprons = [];
      scene.traverse(o => { if (o.isMesh && o.material.color.getHex() === 0x8d877c) aprons.push(o); });
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      let n = 0, lo = 1e9, hi = -1e9, slope = 0;
      aprons.forEach(o => { const b = new THREE.Box3().setFromObject(o);
        let g0 = 1e9, g1 = -1e9;
        for (let x = b.min.x + 0.01; x < b.max.x; x += 0.13) for (let z = b.min.z + 0.01; z < b.max.z; z += 0.17) {
          ray.set(from.set(x, 10, z), down);
          const h = ray.intersectObject(o, false)[0]; if (!h) continue;
          const g = groundDrawnAt(x, z); n++; g0 = Math.min(g0, g); g1 = Math.max(g1, g);
          lo = Math.min(lo, h.point.y - g); hi = Math.max(hi, h.point.y - g);
        }
        slope = Math.max(slope, g1 - g0); });
      return JSON.stringify({ aprons: aprons.length, n, lo, hi, slope });
    })()`));
    assert.equal(r.aprons, 2);
    assert.ok(r.n > 800, `${r.n} samples`);
    assert.ok(r.slope > 0.08, `the ground under an apron falls ${r.slope.toFixed(3)} (the case being tested)`);
    assert.ok(r.lo > 0 && r.hi < 0.03, `the apron is ${r.lo.toFixed(3)} to ${r.hi.toFixed(3)} over the drawn ground`);
  });
});
