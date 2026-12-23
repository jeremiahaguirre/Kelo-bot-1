'use strict';
// The big machines' real looks (js/machinelooks.js, tools/blender/workshop/machines/): over the working machine, at its real size, nothing in the
// air at rest or with its door open (BUG-254), the handle where his hand goes. And the woodshop's and hall's files: no more loose parts than listed.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { FN, machineContext, stand, marksOf, sizes, THREE } = require('../scripts/machine-marks.cjs'), { runInCtx, loadScript } = require('./harness');
const { read, shapes, loose } = require('./machine-attach');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'assets/models/workshop'), MARKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/blender/workshop/machines/marks.json')));
const file = k => path.join(DIR, 'machines', k + '.glb');
const ctx = machineContext(); ctx.console = console;
loadScript(ctx, 'js/machinelooks.js');
const KEYS = JSON.parse(runInCtx(ctx, 'JSON.stringify([...ML_KEYS])'));

describe('the big machines\' looks', () => {
  it('the marks the Blender scripts build to are those of the machines in the code', () => {
    const now = {}; Object.keys(FN).forEach(k => { now[k] = { size: sizes()[k], ...marksOf(stand(ctx, k)) }; });
    assert.deepEqual(MARKS, JSON.parse(JSON.stringify(now)), 'run node scripts/machine-marks.cjs and rebuild the machines');
  });
  for (const k of KEYS) it(k + ': its size, its parts, its handle, all of it held at rest and with the door open', () => {
    const M = MARKS[k], R = read(file(k)), S = shapes(R), lo = [0, 1, 2].map(i => Math.min(...S.map(s => s.lo[i]))), hi = [0, 1, 2].map(i => Math.max(...S.map(s => s.hi[i])));
    assert.ok(Math.abs(hi[1] - M.size.h) < 0.01 && lo[1] > -0.002, `height ${hi[1]}`);
    [[0, 'w'], [2, 'd']].forEach(([i, n]) => { assert.ok(hi[i] <= M.size[n] / 2 + 0.03 && lo[i] >= -M.size[n] / 2 - 0.03, `${n} ${lo[i]}..${hi[i]}`); assert.ok(hi[i] - lo[i] > M.size[n] * 0.95, `${n} ${hi[i] - lo[i]}`); });
    const names = new Set(Object.keys(M)); R.traverse(o => { if (o.prims && o.prims.length) { const [p, m] = o.name.split('__'); assert.ok(p === 'body' || /^tower[012]$/.test(p) || names.has(p), o.name); assert.ok(o.prims[0].mat === 'glow' || o.prims[0].mat === 'hmi' || /^label:/.test(o.prims[0].mat) && runInCtx(ctx, `Boolean(ML_CELLS['${o.prims[0].mat.slice(6)}'])`) || runInCtx(ctx, `Boolean(MM_MAT_DEFS['${m}'])`), o.prims[0].mat); } });
    assert.deepEqual(loose(S), []);
    if (!M.grip) return;
    let d = 9; S.filter(s => /^doorLeaf/.test(s.name)).forEach(s => s.T.forEach(t => t.forEach(p => { d = Math.min(d, Math.hypot(...p.map((c, i) => c - M.grip.at[i]))); })));
    R.traverse(o => { if (/^doorLeaf/.test(o.name)) (o.prims || []).forEach(q => { for (let i = 0; i < q.P.length; i += 3) d = Math.min(d, Math.hypot(q.P[i] - M.grip.at[0], q.P[i + 1] - M.grip.at[1], q.P[i + 2] - M.grip.at[2])); }); });
    assert.ok(d < 0.06, `handle ${d} m from his grip`);
    const h = M.doorHinge.at, a = -1.8;
    assert.deepEqual(loose(shapes(R, (n, v) => { if (!/^(doorLeaf|window)/.test(n)) return; const x = v.x - h[0], z = v.z - h[2]; v.x = h[0] + x * Math.cos(a) + z * Math.sin(a); v.z = h[2] - x * Math.sin(a) + z * Math.cos(a); })), [], 'open');
  });
  it('laid over a machine stretched to its size it is as built, and the parts he works stay the machine\'s own', () => {
    for (const k of KEYS) {
      const R = read(file(k)), scene = new THREE.Group();
      R.traverse(o => (o.prims || []).forEach(q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.P.length / 3 * 2), 2)); g.setIndex(new THREE.BufferAttribute(q.I, 1)); g.computeVertexNormals(); const x = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); x.material.name = q.mat; x.name = o.name; scene.add(x); }));
      const m = stand(ctx, k), u = { ...m.userData }, def = { at: { x: 0, z: 0, ry: 0 } };
      Object.assign(ctx, { __m: m, __d: def, __s: scene });
      runInCtx(ctx, `mlMat = () => new THREE.MeshBasicMaterial(); ML_FILES['${k}'] = { scene: __s }`);
      assert.equal(runInCtx(ctx, `machineLook(__m, '${k}', __d)`), true, k);
      m.updateMatrixWorld(true);
      Object.keys(u).forEach(n => assert.equal(m.userData[n], u[n], k + ' ' + n));
      const box = o => new THREE.Box3().setFromObject(o, true), A = box(m), B = box(scene);
      ['x', 'y', 'z'].forEach(q => { assert.ok(Math.abs(A.min[q] - B.min[q] * 1.6) < 0.004, `${k} ${q} ${A.min[q]} ${B.min[q] * 1.6}`); assert.ok(Math.abs(A.max[q] - B.max[q] * 1.6) < 0.004, `${k} ${q}`); });
    }
  });
});

// (files whose parts still hang loose, LOOK-7: how many groups. The number only goes down)
const STILL = { 'wood-bandsaw': 2, 'wood-bench': 2, 'wood-clamprack': 19, 'wood-drillpress': 1, 'wood-dust': 1, 'wood-lathe': 1, 'wood-lumberrack': 7, 'wood-routertable': 1, 'wood-sanders': 3, 'wood-spraybooth': 2,
  'garage-airtools': 2, 'garage-compressor': 3, 'garage-hallmig': 1, 'garage-hoist': 1, 'garage-lift2': 2, 'garage-lift4': 2, 'garage-partswasher': 2, 'garage-press': 2, 'garage-tirechanger': 1 };
describe('the woodshop and the garage hall: every part holds on to the next (BUG-254)', () => {
  const files = ['jointer', 'planer', 'table-saw', 'mitre-saw', ...fs.readdirSync(DIR).filter(f => /^(wood|garage)-.*\.glb$/.test(f)).map(f => f.slice(0, -4))].filter(f => !['wood-board', 'wood-hand-tools'].includes(f));
  for (const f of files) it(f, () => { const L = loose(shapes(read(path.join(DIR, f + '.glb')))); assert.ok(L.length <= (STILL[f] || 0), JSON.stringify(L)); });
  it('the mitre saw with its head up, down and between', () => {
    for (const a of [-0.55, -0.4, 0, 0.1]) { const R = read(path.join(DIR, 'mitre-saw.glb')); R.traverse(o => { if (o.name === 'arm') o.rotation.x = a; }); assert.deepEqual(loose(shapes(R)), [], 'arm ' + a); }
  });
});
