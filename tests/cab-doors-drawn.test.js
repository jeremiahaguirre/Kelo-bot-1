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

// The marks of the cab drawn in code stayed on when the file came: his left forearm lay in the file's gear lever and rim for as long as he sat (3.30 s of a short drive), 0.47 s of the way out
it('the low-loader: once its file is on, the file\'s own wheel, seat and marks count, not those of the drawn cab', async () => {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), b = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles/lowloader.glb'));
  const g = await new Promise((ok, no) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no)), ctx = world(); loadScript(ctx, 'js/vehicleglb.js'); ctx.__g = g.scene;
  const r = JSON.parse(await runInCtx(ctx, `(async () => { miniature = (g, d) => { const mini = new THREE.Group(), w = new THREE.Group(); mini.add(g); w.add(mini); Object.assign(w.userData, { fullSize: true, mini }, d); return w; };
    const w = lowloaderModel(), m = new THREE.Group(); m.add(w); Object.assign(m.userData, { cabDrawn: w.userData.cabDrawn, anchors: w.userData.anchors, keloCab: {} });
    const was = m.userData.cabDrawn; await vglbApply(w, 'lowloader.glb', __g); return JSON.stringify({ was, now: m.userData.cabDrawn || null, own: w.userData.cabDrawn || null, kept: Boolean(m.userData.keloCab), wheel: Boolean(m.userData.controls && m.userData.controls.steering), file: m.userData.glbModel || null }); })()`));
  assert.deepEqual(r, { was: 'lowloader', now: null, own: null, kept: false, wheel: true, file: 'lowloader.glb' });
});

// The doors hinged behind him: what his palm takes is there in the file, on the door, outside and inside, all along the rail
const BACK = ['excavator', 'roller', 'tractor', 'helicopter'];
for (const name of BACK) it(`the ${name}'s own file: the door has the pull outside and the rail inside where his palm goes`, async () => {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), b = fs.readFileSync(path.join(__dirname, `../assets/models/vehicles/${name}.glb`));
  const g = await new Promise((ok, no) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, no)), K = new Function(doors + ' return KELO_DOORS;')()[name], T3 = require('../node_modules/three');
  g.scene.updateMatrixWorld(true); const D = g.scene.getObjectByName('door'), T = new T3.Triangle(), q = new T3.Vector3(), at = { out: K.out, in: K.in }; for (let i = 0; i < 5; i++) at['rail' + i] = [K.rail[0] + (K.rail[1] - K.rail[0]) * i / 4, K.in[1], K.in[2]];
  if (K.perch) { const st = g.scene.getObjectByName('mark_step_1').getWorldPosition(new T3.Vector3()); assert.ok(Math.abs(st.y - K.step) < 0.01, 'the step he works it from: ' + st.y); }
  const far = {}; D.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : a.count, v = i => new T3.Vector3().fromBufferAttribute(a, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
    for (let i = 0; i < n; i += 3) { T.set(v(i), v(i + 1), v(i + 2)); for (const k in at) { const p = new T3.Vector3(...at[k]); T.closestPointToPoint(p, q); far[k] = Math.min(far[k] ?? 9, q.distanceTo(p)); } } });
  for (const k in at) assert.ok(far[k] < 0.03, `${name} ${k}: the nearest part of the door is ${(far[k] * 100).toFixed(1)} cm from his palm`);
});
