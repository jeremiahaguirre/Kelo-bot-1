'use strict';
// One answer for "where is the drawn ground" (js/scene.js groundDrawnAt): Kelo, wheels and bases stand on
// what is seen (Jeremiah, 2026-12-15; GEMINI.md Blender rule 3). Measured live before this: the Workshop's
// pass and north yard are drawn as 1.5-unit straight cells (the north patch), but everything stood on
// getAnalyticalGroundHeight's curve there, up to 10.5 cm off; inside the north sheds he stood on the ground
// 12 cm under their concrete floor. The reference here is independent: a raycast straight down.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function game() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, CANVAS);
  ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `scene = new THREE.Scene();`);
  return ctx;
}

describe('groundDrawnAt: the ground as drawn', () => {
  it('on a coarse ground grid (the north patch): the drawn cell, within 1 mm, not the curve under it', () => {
    const ctx = game();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // 1.5-unit cells with a short last row and column, on a bumpy surface (the curve bulges between vertices)
      const h = (x, z) => 1 + 0.6 * Math.sin(x * 0.9) * Math.cos(z * 0.7);
      northPatchMesh = groundGridMesh(rangeSteps(200, 230.7, 1.5), rangeSteps(300, 321.2, 1.5), h, c => c, new THREE.MeshBasicMaterial());
      northPatchMesh.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      let n = 0, worst = 0, curve = 0;
      for (let x = 200.13; x < 230.7; x += 0.71) for (let z = 300.17; z < 321.2; z += 0.67) {
        ray.set(from.set(x, 50, z), down);
        const hit = ray.intersectObject(northPatchMesh, false)[0];
        if (!hit) continue;
        n++;
        worst = Math.max(worst, Math.abs(groundDrawnAt(x, z) - hit.point.y));
        curve = Math.max(curve, Math.abs(h(x, z) - hit.point.y));
      }
      return JSON.stringify({ n, worst, curve, off: groundGridHeightAt(northPatchMesh, 199, 310) });
    })()`));
    assert.ok(r.n > 1000, `${r.n} samples`);
    assert.ok(r.curve > 0.05, `the curve is off the drawn cells by ${r.curve} (the case being tested)`);
    assert.ok(r.worst < 0.001, `groundDrawnAt is ${r.worst} units off the drawn cells`);
    assert.equal(r.off, null);
  });

  it('on a floor laid on the ground (a shed\'s floor, turned and placed after it was registered): its top, within 1 mm', () => {
    const ctx = game();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const g = new THREE.Group(), w = 26.5, d = 40;
      const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.04, d - 0.2), new THREE.MeshBasicMaterial());
      floor.position.y = 0.1; g.add(floor);
      addWalkSurface(g, w - 0.2, d - 0.2, 0.12);
      g.position.set(37, getAnalyticalGroundHeight(37, -53), -53); g.rotation.y = 0.6; scene.add(g); g.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      let n = 0, worst = 0, outside = 0, under = 0;
      for (let x = 7.3; x < 67; x += 0.9) for (let z = -83.1; z < -23; z += 0.9) {
        ray.set(from.set(x, 50, z), down);
        const hit = ray.intersectObject(floor, false)[0];
        const y = groundDrawnAt(x, z);
        if (!hit) { if (y > getIslandGroundHeight(x, z) + 1e-6) outside++; continue; }
        n++; worst = Math.max(worst, Math.abs(y - Math.max(hit.point.y, getIslandGroundHeight(x, z))));   // (where the ground rises over the floor, the ground is what is seen)
        if (getIslandGroundHeight(x, z) < hit.point.y - 0.05) under++;
      }
      scene.remove(g);
      const after = groundDrawnAt(37, -53) - getIslandGroundHeight(37, -53);
      return JSON.stringify({ n, worst, outside, under, after, left: walkSurfaces.length });
    })()`));
    assert.ok(r.n > 500, `${r.n} samples on the floor`);
    assert.ok(r.under > 500, `the bare ground is under the floor (the case being tested): ${r.under}`);
    assert.ok(r.worst < 0.001, `groundDrawnAt is ${r.worst} units off the floor's top`);
    assert.equal(r.outside, 0, 'raised where no floor is drawn');
    assert.ok(Math.abs(r.after) < 1e-9, 'a floor that left the scene still counts');
    assert.equal(r.left, 0);
  });

  it('at a hole\'s rim (the Disposal Pit): the drawn mesh cell, within 1 mm, not the curve over it', () => {
    // Measured live before: the rim is sharper than the island mesh's 0.6-unit cells, so the cell runs
    // straight under the curve and he stood up to 35 cm over the drawn ground there.
    const ctx = game();
    loadScript(ctx, 'js/disposal.js');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // the island mesh's own cells (0.598 x 0.6, js/scene.js buildAlpineTerrainAndMountains3D) round the pit
      const geo = new THREE.PlaneGeometry(0.598 * 20, 0.6 * 20, 20, 20);
      geo.rotateX(-Math.PI / 2); geo.translate(DISPOSAL_PIT.x + 0.13, 0, DISPOSAL_PIT.z - 0.07);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, getAnalyticalGroundHeight(pos.getX(i), pos.getZ(i)));
      terrainGroundMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
      terrainGroundMesh.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      let n = 0, worst = 0, curve = 0, far = 0;
      for (let x = DISPOSAL_PIT.x - 5.1; x < DISPOSAL_PIT.x + 5; x += 0.07) for (let z = DISPOSAL_PIT.z - 5.1; z < DISPOSAL_PIT.z + 5; z += 0.07) {
        ray.set(from.set(x, 50, z), down);
        const hit = ray.intersectObject(terrainGroundMesh, false)[0];
        if (!hit) continue;
        // (the pit and one cell round it; further out the natural ground is read as before)
        if (Math.hypot(x - DISPOSAL_PIT.x, z - DISPOSAL_PIT.z) > DISPOSAL_PIT.r + 0.9) { if (groundDrawnAt(x, z) !== getIslandGroundHeight(x, z)) far++; continue; }
        n++;
        worst = Math.max(worst, Math.abs(groundDrawnAt(x, z) - hit.point.y));
        curve = Math.max(curve, getAnalyticalGroundHeight(x, z) - hit.point.y);
      }
      return JSON.stringify({ n, worst, curve, far });
    })()`));
    assert.ok(r.n > 3000, `${r.n} samples`);
    assert.ok(r.curve > 0.2, `the curve is over the drawn rim by ${r.curve} (the case being tested)`);
    assert.ok(r.worst < 0.001, `groundDrawnAt is ${r.worst} units off the drawn mesh`);
    assert.equal(r.far, 0, 'away from the hole the ground is read as before');
  });

  it('the Disposal Pit\'s rim stones: each sits at least 3 cm into the drawn ground at its lowest corner', () => {
    // Measured live before: one of the 16 stones stood 0.8 cm clear of the drawn rim (placed on the curve).
    const ctx = game();
    loadScript(ctx, 'js/disposal.js');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // a patch of the island mesh on its exact cells (js/scene.js buildAlpineTerrainAndMountains3D)
      const cw = (ISLAND_MAX_X - ISLAND_MIN_X) / Math.round((ISLAND_MAX_X - ISLAND_MIN_X) / 0.598), ch = ISLAND_HALF_Z * 2 / 160;
      const i0 = Math.round((DISPOSAL_PIT.x - ISLAND_MIN_X) / cw) - 10, j0 = Math.round((DISPOSAL_PIT.z + ISLAND_HALF_Z) / ch) - 10;
      const geo = new THREE.PlaneGeometry(cw * 20, ch * 20, 20, 20);
      geo.rotateX(-Math.PI / 2); geo.translate(ISLAND_MIN_X + (i0 + 10) * cw, 0, -ISLAND_HALF_Z + (j0 + 10) * ch);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, getAnalyticalGroundHeight(pos.getX(i), pos.getZ(i)));
      terrainGroundMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
      terrainGroundMesh.updateMatrixWorld(true);
      refreshTerrainAround = () => {};
      makeSignMesh = () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
      buildDisposalPit3D();
      pitGroup.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), v = new THREE.Vector3();
      const gaps = [];
      pitGroup.children.filter(c => c.geometry.type === 'DodecahedronGeometry').forEach(s => {
        const p = s.geometry.attributes.position; let lo = Infinity;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(s.matrixWorld);
          ray.set(from.set(v.x, 50, v.z), down);
          const hit = ray.intersectObject(terrainGroundMesh, false)[0];
          lo = Math.min(lo, v.y - hit.point.y);
        }
        gaps.push(lo);
      });
      return JSON.stringify(gaps);
    })()`));
    assert.equal(r.length, 16);
    assert.ok(Math.max(...r) <= -0.029, `rim stones' lowest corners vs the drawn ground: ${r.map(g => g.toFixed(3)).join(', ')}`);
  });

  it('on a building model\'s low concrete step (the NetNode\'s front step): its top, from the model\'s own bounds', () => {
    // Measured live before: the NetNode model's front step (6 m x 0.51 m, 15 cm) is laid over the road at
    // (-1.8, 5.61) and he stood on the road 19 cm down in it.
    const ctx = game();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // a placed model part, as js/buildingmodels.js puts it in: metres, scaled 1.6 per metre in a 2.4x group
      const root = new THREE.Group(); root.position.set(-1.8, -0.062, 1.6); root.scale.setScalar(2.4); scene.add(root);
      const part = new THREE.Group(); part.name = 'front'; part.scale.setScalar(1.6 / 2.4); root.add(part);
      const box = (name, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.name = name; part.add(m); return m; };
      const step = box('front__bld_concrete', 6, 0.15, 0.51, 0, 0.075, 2.505);
      box('front__bld_concrete_wall', 0.3, 2.4, 0.3, 4, 1.2, 1);      // a concrete wall: not a step
      box('front__bld_wood', 1, 0.1, 1, -4, 0.05, 1);                 // not concrete
      const two = new THREE.BufferGeometry().copy(new THREE.BoxGeometry(1, 0.1, 1).translate(5, 0.05, 3));
      const merged = new THREE.BoxGeometry(1, 0.1, 1).translate(8, 0.05, 3);
      const pos = new Float32Array([...two.attributes.position.array, ...merged.attributes.position.array]);
      const pair = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.MeshBasicMaterial());
      pair.name = 'front__bld_concrete_pair'; part.add(pair);              // two slabs in one mesh: its bounds would bridge the gap
      const before = groundDrawnAt(-1.8, 5.61);
      const n = addModelStepSurfaces(part), again = addModelStepSurfaces(part);
      root.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      let on = 0, worst = 0, off = 0;
      for (let x = -12; x < 9; x += 0.11) for (let z = 0; z < 9; z += 0.09) {
        ray.set(from.set(x, 50, z), down);
        const hit = ray.intersectObject(step, false)[0], y = groundDrawnAt(x, z), bare = getIslandGroundHeight(x, z);
        if (hit) { on++; worst = Math.max(worst, Math.abs(y - Math.max(hit.point.y, bare))); }
        else if (y > Math.max(bare, typeof roadSurfaceTopAt === 'function' ? (roadSurfaceTopAt(x, z) ?? -1e9) : -1e9) + 1e-9) off++;
      }
      return JSON.stringify({ n, again, on, worst, off, before, after: groundDrawnAt(-1.8, 5.61), top: new THREE.Box3().setFromObject(step).max.y });
    })()`));
    assert.equal(r.n, 1, 'only the low one-box concrete step becomes a floor');
    assert.equal(r.again, 0, 'registered once');
    assert.ok(r.on > 500, `${r.on} samples on the step`);
    assert.ok(r.worst < 0.001, `groundDrawnAt is ${r.worst} units off the step's top`);
    assert.equal(r.off, 0, 'raised where no step is drawn');
    assert.ok(r.before < r.top - 0.05, `the case being tested: the ground (${r.before}) under the step's top (${r.top})`);
    assert.ok(Math.abs(r.after - r.top) < 0.001, `at (-1.8, 5.61): ${r.after}, step top ${r.top}`);
  });

  it('the real NetNode model has that step: a concrete box in its front, 15 cm high', () => {
    const buf = require('fs').readFileSync(require('path').join(__dirname, '../assets/models/buildings/netnode.glb'));
    const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
    const front = json.nodes.find(n => n.name === 'front');
    const kids = (front.children || []).map(i => json.nodes[i]).filter(n => /concrete/i.test(n.name) && n.mesh !== undefined);
    const steps = kids.map(n => json.meshes[n.mesh].primitives.map(p => json.accessors[p.attributes.POSITION])).flat()
      .filter(a => a.max[1] - a.min[1] < 0.35);
    assert.ok(steps.some(a => Math.abs(a.max[1] - a.min[1] - 0.15) < 0.005 && a.max[0] - a.min[0] > 5.9), JSON.stringify(steps.map(a => [a.min, a.max])));
  });

  it('Kelo\'s floor is the drawn ground (ice aside), and wheels use the same', () => {
    const ctx = game();
    const same = runInCtx(ctx, `(() => { let bad = 0; for (let x = -40; x < 120; x += 3.1) for (let z = -170; z < 30; z += 2.9) if (keloFloorAt(x, z) !== groundDrawnAt(x, z)) bad++; return bad; })()`);
    assert.equal(same, 0);
    const src = require('fs').readFileSync(require('path').join(__dirname, '../js/vehicles.js'), 'utf8');
    const fn = src.slice(src.indexOf('function vehicleGroundY'), src.indexOf('function buildVehicleMesh'));
    assert.match(fn, /groundDrawnAt\(v\.x, v\.z\)/);
  });
});
