'use strict';

// The Follow camera's own rays (js/followcam.js fcamMeshHit): three's raycaster took 8 ms a frame for them in the
// north building. On real three.js meshes, turned, moved and stretched, indexed or not, they meet what three's
// raycaster meets (both sides of a face), at the same distance, and look at far fewer triangles.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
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
      api.look(meshes.slice());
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
  it('a list it has looked at before: what moves is found within twelve looks (0.2 to 0.4 s), and then in every one; the short rays meet the same as the long', () => {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), list = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); m.position.set(i * 3, 0, 0); m.updateMatrixWorld(true); return m; });
    const at = i => api.cast({ x: list[i].position.x, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }, 0, 1.1); api.look(list); for (let i = 0; i < 9; i++) assert.ok(Math.abs(at(i) - 0.5) < 1e-6);
    list[4].position.z = -0.3; list[4].updateMatrixWorld(true); let n = 0; do { api.look(list); n++; } while (n < 20 && Math.abs(at(4) - 0.8) > 1e-6); assert.ok(n <= 12, n + ' looks');
    for (let k = 0; k < 6; k++) { list[4].position.z -= 0.02; list[4].updateMatrixWorld(true); api.look(list); assert.ok(Math.abs(at(4) - (0.5 - list[4].position.z)) < 1e-5); }
    list[2].userData.seeThrough = true; api.look(list); assert.equal(at(2), Infinity, 'see-through: at once');
  });
  it('a big mesh, a house in one piece, is met where three meets it', () => {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), m = new THREE.Mesh(new THREE.TorusKnotGeometry(4, 1, 400, 16), mat), ray = new THREE.Raycaster(); m.updateMatrixWorld(true); api.look([m]); let seed = 5, hits = 0, off = 0; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 1500; i++) { const o = new THREE.Vector3(rnd() * 16 - 8, rnd() * 16 - 8, rnd() * 8 - 4), d = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); ray.set(o, d); ray.far = 1 + rnd() * 9; const a = ray.intersectObject(m, false)[0], b = api.cast(o, d, 0, ray.far); if (a) hits++; if (a ? Math.abs(a.distance - b) > 1e-3 : b < Infinity) off++; }
    assert.ok(hits > 200, String(hits)); assert.ok(off <= 2, String(off));
  });
  it('in none of the rooms: asked again as soon as he may have come into one', () => {
    const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), ctx = { performance: { now: () => ctx.t }, t: 5000, Infinity, Math, Set, asked: 0, FCAM_ROOMS: ['house'], fcamRoomKnown: () => ({ x0: 0, x1: 4, z0: 0, z1: 4, y0: 0, y1: 3 }), FARM_BY: 5,
      farmPlacesNow: () => [{ key: 'coop', x: 40, z: 0, hw: 8, hd: 8 }, { key: 'field', x: 20, z: 0, hw: 90, hd: 90 }], farmCoopViewBox: p => { ctx.asked++; return Math.abs(p.x - 40) < 3 && Math.abs(p.z) < 3 ? { coop: 1 } : null; } };
    vm.createContext(ctx); vm.runInContext(cut('const FCAM_FARM_ROOMS', 'function fcamRoomAt(p)') + cut('function fcamInBox', '// (the farm\'s big barn') .split('\n')[0] + '\n' + cut('function fcamTownRoom', '// How far from S that way') + '\nthis.room = fcamTownRoom;', ctx);
    // (he walks from the house to the hen house, a step at a time: what he is in is told in that very step)
    let n = 0; for (let x = -6; x < 50; x += 0.1) { ctx.t += 33; const r = ctx.room({ x, y: 1, z: 1 }); assert.equal(Boolean(r && !r.coop), x >= 0 && x <= 4, 'house ' + x); assert.equal(Boolean(r && r.coop), Math.abs(x - 40) < 3, 'coop ' + x); n++; }
    assert.ok(ctx.asked < n / 5, ctx.asked + ' of ' + n);
  });
});
