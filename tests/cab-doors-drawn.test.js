'use strict';
// The two trucks whose cab is drawn in code with a door he works himself (js/cabdoors.js): the wrecker always, the low-loader until its file is
// loaded. His palm went to a handle the low-loader's drawn door did not have: he opened it by nothing.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness'), THREE = require('../node_modules/three');
const doors = fs.readFileSync(path.join(__dirname, '../js/cabdoors.js'), 'utf8').match(/const KELO_DOORS = \{[\s\S]*?\n\};/)[0];
const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
const world = () => { const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js'], { THREE });
  runInCtx(ctx, CANVAS + `; var KELO_SIT_OFFSET = 0, vehicleGraphicsLow = () => true, miniature = (g, d) => { Object.assign(g.userData, d); return g; };`);
  for (const f of ['js/heavykit.js', 'js/heavymodels.js', 'js/towtruck.js', 'js/lowloader.js']) loadScript(ctx, f); return ctx; };

describe('cabs drawn in code: the door has what his hand takes', () => {
  for (const [name, make] of [['wrecker', 'wreckerModel()'], ['lowloader', 'lowloaderModel()']]) it(name + ': a handle on the outside and a pull inside where the marks are, and nothing of the door in his palm\'s way', async () => {
    const r = JSON.parse(await runInCtx(world(), `(async () => { ${doors} const K = KELO_DOORS['${name}'], m = ${make}, D = m.userData.door, U = HV_U, p = new THREE.Vector3(), T = new THREE.Triangle(), q = new THREE.Vector3(); m.updateMatrixWorld(true);
      const far = { out: 9, in: 9, rail0: 9, rail1: 9 }, at = { out: K.out, in: K.in, rail0: [K.rail[0], K.in[1], K.in[2]], rail1: [K.rail[1], K.in[1], K.in[2]] };
      D.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : a.count, g = i => new THREE.Vector3().fromBufferAttribute(a, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
        for (let i = 0; i < n; i += 3) { T.set(g(i), g(i + 1), g(i + 2)); for (const k in at) { p.set(at[k][0], at[k][1], at[k][2]).multiplyScalar(U); T.closestPointToPoint(p, q); far[k] = Math.min(far[k], q.distanceTo(p) / U); } } });
      return JSON.stringify(far); })()`));
    for (const k in r) assert.ok(r[k] < 0.03, `${name} ${k}: the nearest part of the door is ${(r[k] * 100).toFixed(1)} cm from his palm`);
  });
});

// The peak of the sun's highlight on a rough metal is 1 / (pi * roughness^4): at 0.32 it was 30, and the tank glowed over the ground on High.
it('the tanks\' aluminium stays satin aluminium when the truck gets its look (js/materials.js guessed bright steel); other metal is guessed as before', () => {
  const ctx = world(), src = fs.readFileSync(path.join(__dirname, '../js/materials.js'), 'utf8'), fn = n => src.match(new RegExp('\\nfunction ' + n + '\\([\\s\\S]*?\\n    \\}'))[0], tab = src.match(/const MATERIALS = \{[\s\S]*?\n\};/)[0];
  const r = JSON.parse(runInCtx(ctx, `{ ${tab.replace('const MATERIALS', 'var MATERIALS')}; var inferMaterials = () => [], namedMaterials = () => [], MATERIAL_WORDS = [], materialTexture = () => null, materialReflections = () => null; ${fn('guessPartMaterial')} ${fn('applyMaterialLook')}
    const g = new THREE.Group(), a = hvMat('alu'), b = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.9 }); [a, b].forEach(m => g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m))); applyMaterialLook(g, 'A heavy wrecker tow truck'); JSON.stringify([a.userData.material, a.roughness, b.userData.material, b.roughness]); }`));
  assert.equal(r[0], 'aluminium'); assert.ok(1 / (Math.PI * r[1] ** 4) < 3.2, 'roughness ' + r[1]); assert.deepEqual(r.slice(2), ['steel', 0.32]);
});
