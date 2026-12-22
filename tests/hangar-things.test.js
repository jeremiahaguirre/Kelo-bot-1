'use strict';
// BUG-215: the forklift drove through a sawhorse in hangar bay 2; bay 1's trestles and parts cart were no obstacle either.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('what stands loose in the hangar bays is solid for the forklift (BUG-215)', () => {
  let run;
  before(() => { run = loadReal().run; run(`setTimeout = f => { Promise.resolve().then(f); return 0; }; state.workshop = { rack: [null, null], pallets: [] }; var S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, M = forkliftModel(), v = { id: 'f1', name: 'An electric forklift', charge: 90 };
    scene.add(M); vehicleMeshes.f1 = M; state.vehicles = [v]; M.position.set(C.x, wsGroup.position.y + WS_F1, C.z); M.rotation.y = C.rotY; M.updateMatrixWorld(true);
    var clear = p => { const T = flHangarThings(); return p.legs.filter(l => l.poses).every(l => l.poses.every((q, i) => !i || !/cart|trestle|sawhorse/.test(forkliftPoseHit(q, T, l.loaded) || ''))); };`); });

  it('each is covered to its corners, and in the planner\'s list on floor 1 only', () => {
    const r = JSON.parse(run(`wsContentsCache.t = -1e9; const T = flHangarThings(), H = WORKSHOP_HANGAR; JSON.stringify({ n: wsHangarThings().map(t => t.what), open: wsHangarThings().filter(t => [-1, 1].some(a => [-1, 1].some(b => !T.some(c => Math.hypot(c.x - (H.x + t.x + a * t.w / 2 - S.x), c.z - (H.z + t.z + b * t.d / 2 - S.z)) <= c.r + 1e-6)))).length, in1: T.every(c => wsObstacles(1).includes(c)), in2: T.some(c => wsObstacles(2).includes(c)) })`));
    assert.deepEqual(r, { n: ['the parts cart', 'a trestle', 'a trestle', 'a sawhorse', 'a sawhorse'], open: 0, in1: true, in2: false });
  });

  it('the ways stay open round them: to the north building, and with parts to a build in bay 1 and in bay 2', async () => {
    const r = JSON.parse(await run(`(async () => { const out = {}; const a = await forkliftNorthBuildingPlan(workshopSite(), v, 'A1', 'machine parts'); out.A1 = a.fail || clear(a);
      for (const n of [1, 2]) { const b = workshopAssemblyBay(n), m = new THREE.Mesh(new THREE.BoxGeometry(6, 2, 4)); m.position.set(b.x, b.y + 1, b.z); m.updateMatrixWorld(true); assemblyMeshes.q = m; const p = await forkliftPartsPlan(workshopSite(), v, { id: 'q', site: { x: b.x, z: b.z } }); delete assemblyMeshes.q; out['bay' + n] = p.fail || clear(p); }
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, { A1: true, bay1: true, bay2: true });
  });
});
