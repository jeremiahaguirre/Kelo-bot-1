'use strict';

// The Follow camera's own rays (js/followcam.js fcamMeshHit): three's raycaster took 8 ms a frame for them in the
// north building. On real three.js meshes, turned, moved and stretched, indexed or not, they meet what three's
// raycaster meets (both sides of a face), at the same distance, and look at far fewer triangles.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');

const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8');
const part = src.slice(src.indexOf('// --- Rays for the lens.'), src.indexOf('// A door that shut again behind him'));
const api = part ? new Function('THREE', 'camera', 'fcamSolid', `const fcamOpened = new Map(), fcamBoxes = [], fcamBoxCast = () => Infinity, fcamRay = new THREE.Raycaster(), fcamRayO = new THREE.Vector3(), fcamRayD = new THREE.Vector3(), fcamHits = [];
  ${part}; return { look: fcamLook, cast: fcamCast };`)(THREE, new THREE.PerspectiveCamera(), o => !o.userData.seeThrough) : null;

describe('follow camera: its own rays', () => {
  it("meet what three's raycaster meets, at the same distance", () => {
    assert.ok(api, 'js/followcam.js has them');
    let seed = 3;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), meshes = [];
    for (let i = 0; i < 40; i++) {
      let g = [new THREE.BoxGeometry(1 + rnd() * 5, 1 + rnd() * 5, 0.1 + rnd()), new THREE.SphereGeometry(0.5 + rnd() * 2, 24, 16), new THREE.CylinderGeometry(0.2, 0.6, 3, 20), new THREE.TorusKnotGeometry(1, 0.3, 80, 8), new THREE.PlaneGeometry(4, 4)][i % 5];
      if (i % 2) g = g.toNonIndexed();
      const m = i === 7 ? new THREE.InstancedMesh(g, mat, 3) : new THREE.Mesh(g, mat);
      if (m.isInstancedMesh) for (let k = 0; k < 3; k++) m.setMatrixAt(k, new THREE.Matrix4().makeTranslation(k * 3, 0, 0));
      m.position.set(rnd() * 20 - 10, rnd() * 6, rnd() * 20 - 10); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m.scale.set(0.5 + rnd(), 0.5 + rnd(), 0.5 + rnd());
      m.userData.seeThrough = i % 9 === 0;
      m.updateMatrixWorld(true); meshes.push(m);
    }
    const ray = new THREE.Raycaster(), solid = meshes.filter(m => !m.userData.seeThrough);
    let hits = 0, off = 0;
    for (let f = 0; f < 3; f++) {
      if (f) { meshes[f].position.x += 2; meshes[f].updateMatrixWorld(true); }   // (a machine that moved is looked at anew)
      api.look(meshes);
      for (let i = 0; i < 1500; i++) {
        const o = new THREE.Vector3(rnd() * 24 - 12, rnd() * 7, rnd() * 24 - 12), d = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), far = 1 + rnd() * 15;
        ray.set(o, d); ray.near = 0; ray.far = far;
        const a = ray.intersectObjects(solid, false)[0], b = api.cast(o, d, 0, far);
        if (a) hits++;
        if (a ? Math.abs(a.distance - b) > 1e-3 : b < Infinity) off++;
      }
    }
    assert.ok(hits > 1000, `rays that meet something: ${hits}`);
    assert.ok(off <= 3, `${off} of 4500 differ (a ray along an edge may)`);
  });
});
