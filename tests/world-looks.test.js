'use strict';
// The winter ground, the station's stairs and the lamps of fix/world-looks.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { ctx, run } = loadBundle();
const ask = code => { run(`globalThis.__o = JSON.stringify((() => { ${code} })())`); return JSON.parse(ctx.__o); };

test('BUG-404: the ground tile is level with the island at its edge, on every graphics level', () => {
  for (const cell of [3, 4, 6]) {
    const off = ask(`const c = ${cell}, out = []; for (let z = -44; z < -14; z += 5) { const a = Math.floor(90 / c) * c, b = a + c, t = (90 - a) / c, y = siteTileGround(a, z, c) * (1 - t) + siteTileGround(b, z, c) * t;
      out.push(y - getAnalyticalGroundHeight(90, z)); } return Math.min(...out);`);
    assert.ok(off > -0.06, `cell ${cell}: ${off} u under the edge`);
  }
});
test('BUG-403 and 453: he sinks into the snow past the home map at his own pace, and not into the trodden rim by the lake', () => {
  const r = ask(`const was = [currentSeason]; currentSeason = () => 'Winter'; state.riding = null;
    const at = (x, z) => ({ d: snowDepthFor({ x, z }), k: snowWalkFactor({ x, z }) });
    const o = { west: at(-130, -100), east: at(200, -300), rim: at(0, 8.1), meadow: at(-50, -14), la: at(11721, 0) }; currentSeason = was[0]; return o;`);
  assert.deepEqual(r.west, { d: 0.45, k: 1 }); assert.deepEqual(r.east, { d: 0.45, k: 1 });
  assert.equal(r.rim.d, 0); assert.equal(r.la.d, 0); assert.equal(r.meadow.d, 0.45);
});
test('BUG-353: the stairs\' handrail is made for these stairs', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/buildings/station-stair-rail.glb')), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  let lo = Infinity, hi = -Infinity; j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); }));
  assert.ok(Math.abs(hi - 0.9) < 0.005, `its top ${hi} m over the platform`);
  const S = ask(`laExpansionOn = () => true; railBuildProfile(); const I = railHomeStationInfo(true); return { n: I.stairs.n, rise: I.stairs.rise, h: I.platformY - I.stairs.g };`);
  assert.ok(Math.abs(-lo * 1.6 - S.h) < 0.01, `its foot ${lo} m, the stairs ${S.h / 1.6} m`); assert.equal(S.n, 10);
});
test('LOOK-4: the mirror by the door is drawn only from in front of it, near, and in view', () => {
  ctx.__three = require('three');
  const r = ask(`const old = THREE; THREE = __three; Object.assign(houseMirror, { at: new THREE.Vector3(), m: new THREE.Matrix4(), view: new THREE.Frustum(), ball: new THREE.Sphere() });
    houseMirror.mesh = { getWorldPosition: v => v.set(HOUSE.x + HOUSE_MIRROR.x, 2.38, HOUSE.z + 2.93) };
    const V = (x, y, z) => new THREE.Vector3(x, y, z), was = [camera, scene], at = V(0, 0, 0); scene = scene || {};
    const seen = (p, l) => { camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500); camera.position.copy(p); camera.lookAt(l); return houseMirrorSeen(); };
    const X = HOUSE.x + HOUSE_MIRROR.x, Z = HOUSE.z + 2.93, M = V(X, 2.38, Z);
    laIsAway = () => false; const o = { front: seen(V(X + 1, 2.9, Z - 3), M), away: seen(V(X + 1, 2.9, Z - 3), V(X, 2.4, Z - 20)), outside: seen(V(X, 2.9, Z + 4), M), far: seen(V(X, 2.9, Z - 12), M) };
    [camera, scene] = was; houseMirror.mesh = null; THREE = old; return o;`);
  assert.deepEqual(r, { front: true, away: false, outside: false, far: false });
});
