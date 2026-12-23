'use strict';
// The big machines' real looks (js/machinelooks.js, tools/blender/workshop/machines/): over the working machine, at its real size, nothing in the
// air at rest or with its door open (BUG-254), the handle where his hand goes. And the woodshop's and hall's files the same.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { FN, machineContext, stand, marksOf, sizes, THREE } = require('../scripts/machine-marks.cjs'), { runInCtx, loadScript } = require('./harness');
const { read, shapes, loose } = require('./machine-attach');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'assets/models/workshop'), MARKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/blender/workshop/machines/marks.json')));
const file = k => path.join(DIR, 'machines', k + '.glb');
const ctx = machineContext(); ctx.console = console;
loadScript(ctx, 'js/machinelooks.js');
runInCtx(ctx, 'ML_NEXT.forEach(k => ML_KEYS.add(k))');
// (the Workshop's own floors: they stand where the drawn ones do, js/machinemodels.js; the model and its place on the bench or floor)
const ADD = fs.readFileSync(path.join(ROOT, 'js/additive.js'), 'utf8'), BENCH = `(() => { const WS_REAL = 1.6; ${ADD.slice(ADD.indexOf('const DESK = {'), ADD.indexOf("registerWorkshopMachine({\n  key: 'printbench'"))}; return deskBenchModel(); })()`;
const SHOP = { printbench: BENCH, fdm: 'fdmPrinterModel()', sla: 'slaPrinterModel()', dlp: 'dlpPrinterModel()', msla: 'msslaPrinterModel()', wash: 'washStationModel()', cure: 'cureStationModel()',
  waterjet: 'waterjetBoothModel()', ded: 'dedCellModel()', bandsaw: 'bandsawModel()', laser: 'laserCutterModel()', lom: '(() => { const m = lomPrinterModel(), g = new THREE.Group(); mmBox(g, 0.9, 0.6, 0.65, "dark"); m.position.y = 0.6; g.add(m); g.userData = m.userData; return g; })()' };
// (floor 3's glass studio, js/glassstudio.js)
runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/glassstudio.js'), 'utf8'));
const GLASS = { glassfurnace: 'glassFurnaceModel()', gloryhole: 'gloryHoleModel()', annealer: 'annealerModel()', marver: 'marverModel()', glassbench: 'glassBenchModel()', pipewarmer: 'pipeWarmerModel()', glasstools: 'glassToolRackModel()', glassbins: 'glassBinsModel()', glasssafety: 'glassSafetyModel()', fumehood: 'glassFumeHoodModel()' };
Object.assign(SHOP, GLASS);
const KEYS = JSON.parse(runInCtx(ctx, 'JSON.stringify([...ML_KEYS])')).filter(k => !SHOP[k] && k !== 'partswasher' && k !== 'hallmig');

// (the plain stand-ins for a camera far off, js/machinelooks.js mlFarStand, have a test of their own)
const noFar = m => m.children.filter(o => o.userData.mlFar).forEach(o => m.remove(o));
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
    if (M.lid) {   // (a lid on hinges along its back edge)
      const b = -0.4;
      assert.deepEqual(loose(shapes(R, (n, v) => { if (!/^(doorLeaf|lid)/.test(n)) return; const y = v.y - h[1], z = v.z - h[2]; v.y = h[1] + y * Math.cos(b) - z * Math.sin(b); v.z = h[2] + y * Math.sin(b) + z * Math.cos(b); })), []);
      return;
    }
    assert.deepEqual(loose(shapes(R, (n, v) => { if (!/^(doorLeaf|window)/.test(n)) return; const x = v.x - h[0], z = v.z - h[2]; v.x = h[0] + x * Math.cos(a) + z * Math.sin(a); v.z = h[2] - x * Math.sin(a) + z * Math.cos(a); })), [], 'open');
  });
  it('laid over a machine stretched to its size it is as built, and the parts he works stay the machine\'s own', () => {
    for (const k of KEYS) {
      const R = read(file(k)), scene = new THREE.Group();
      R.traverse(o => (o.prims || []).forEach(q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.P.length / 3 * 2), 2)); g.setIndex(new THREE.BufferAttribute(q.I, 1)); g.computeVertexNormals(); const x = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); x.material.name = q.mat; x.name = o.name; scene.add(x); }));
      const m = stand(ctx, k), u = { ...m.userData }, def = { at: { x: 0, z: 0, ry: 0 } };
      Object.assign(ctx, { __m: m, __d: def, __s: scene });
      runInCtx(ctx, `mlMat = () => new THREE.MeshBasicMaterial(); ML_FILES['${k}'] = { scene: __s }`);
      assert.equal(runInCtx(ctx, `machineLook(__m, '${k}', __d)`), true, k); noFar(m);
      m.updateMatrixWorld(true);
      Object.keys(u).forEach(n => assert.equal(m.userData[n], u[n], k + ' ' + n));
      const box = o => new THREE.Box3().setFromObject(o, true), A = box(m), B = box(scene);
      ['x', 'y', 'z'].forEach(q => { assert.ok(Math.abs(A.min[q] - B.min[q] * 1.6) < 0.004, `${k} ${q} ${A.min[q]} ${B.min[q] * 1.6}`); assert.ok(Math.abs(A.max[q] - B.max[q] * 1.6) < 0.004, `${k} ${q}`); });
    }
  });
  it('costs little: one shape per part and material, a part\'s labels one that casts no shadow, and what is hidden is not drawn', () => {
    runInCtx(ctx, `{ const q = {}; mlMat = n => { n = n.startsWith('label:') ? 'labels' : n; return q[n] || (q[n] = Object.assign(new THREE.MeshStandardMaterial(), { name: n })); }; Object.keys(MM_MAT_DEFS).forEach(n => { if (MM_SURFACE[n]) mmMat(n).userData.surfaceKey = MM_SURFACE[n]; }); }`);
    for (const k of KEYS) {
      const m = stand(ctx, k), seen = new Set(); m.traverse(o => { if (o.isMesh) o.castShadow = true; });
      Object.assign(ctx, { __m: m, __d: { at: { x: 0, z: 0, ry: 0 } } }); runInCtx(ctx, `machineLook(__m, '${k}', __d)`); noFar(m);
      m.traverse(o => {
        if (!o.isMesh) return;
        if (!o.geometry.attributes.position.count) { assert.equal(o.material.visible, false, k + ': an empty shape sent to be drawn'); return; }
        if (o.material.name === 'labels') assert.equal(o.castShadow, false, k + ' label shadow');
        if (o.userData.mlLook && o.parent) { const id = o.parent.uuid + o.material.uuid; assert.ok(!seen.has(id), `${k}: ${o.name} twice`); seen.add(id); }
      });
      const paints = []; m.traverse(o => { if (o.isMesh && o.geometry.attributes.color) paints.push(o); });
      assert.ok(paints.length && new Set(paints.map(o => o.material)).size <= 2, k + ': the paints share two materials');
    }
  });
});

describe('the Workshop floors\' looks', () => {
  const FIT = JSON.parse(runInCtx(ctx, 'JSON.stringify(ML_FIT)'));
  for (const k of Object.keys(SHOP)) it(k + ': held together, over the drawn machine and no wider, its working parts the machine\'s own', () => {
    const R = read(file(k)); assert.deepEqual(loose(shapes(R), s => k === 'fumehood' && s.hi[1] > 3.99), []);   // (the hood hangs from the roof)
    const inner = runInCtx(ctx, SHOP[k]), m = new THREE.Group(), f = FIT[k] || { s: 1.6, y: 0 }; if (k !== 'printbench' && k !== 'laser') inner.scale.setScalar(1.6);
    const box = o => new THREE.Box3().setFromObject(o, true), old = box(inner), scene = new THREE.Group();
    inner.position.y = f.y; m.add(inner); m.userData = { ...inner.userData, inner }; m.updateMatrixWorld(true);
    const tool = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01)); m.add(tool); m.userData.wshTools = { tool };
    R.traverse(o => (o.prims || []).forEach(q => { const [p, n] = o.name.split('__'); assert.ok(p === 'body' || /^tower[012]$/.test(p) || (inner.userData[p] && inner.userData[p].isObject3D), o.name); assert.ok(n === 'glow' || n === 'hmi' || q.mat.startsWith('label:') || runInCtx(ctx, `Boolean(MM_MAT_DEFS['${n}'])`), 'no material ' + n);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(q.P.length), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.P.length / 3 * 2), 2)); g.setIndex(new THREE.BufferAttribute(q.I, 1));
      const x = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); x.name = o.name; x.material.name = q.mat; o.updateMatrixWorld(true); g.applyMatrix4(o.matrixWorld); scene.add(x); }));
    Object.assign(ctx, { __m: m, __s: scene }); assert.equal(runInCtx(ctx, `mlMat = () => new THREE.MeshBasicMaterial(); ML_FILES['${k}'] = { scene: __s }; machineLook(__m, '${k}', { at: { x: 0, z: 0, ry: 0 } })`), true);
    noFar(m); assert.equal(tool.parent, m, 'the tools that lie on it stay'); m.remove(tool); m.updateMatrixWorld(true);
    const A = box(m), B = box(scene);
    ['x', 'y', 'z'].forEach(q => ['min', 'max'].forEach(e => assert.ok(Math.abs(A[e][q] - (B[e][q] * f.s + (q === 'y' ? f.y : 0))) < 0.004, `${k} ${e} ${q} ${A[e][q]} ${B[e][q]}`)));
    ['x', 'z'].forEach(q => assert.ok(A.max[q] < old.max[q] + 0.09 && A.min[q] > old.min[q] - 0.09, `${k} ${q} ${A.min[q]}..${A.max[q]}, drawn ${old.min[q]}..${old.max[q]}`));
  });
  it('the glass studio: the furnace\'s door held raised, the annealer\'s lid held open, clear of the wall behind and over a vase', () => {
    const lift = runInCtx(ctx, 'GLASS_DOOR_LIFT'), Sf = shapes(read(file('glassfurnace')), (n, v) => { if (/^door__/.test(n)) v.y += lift; }); assert.deepEqual(loose(Sf), [], 'raised');
    const low = Math.min(...Sf.filter(s => /^door__/.test(s.name)).map(s => s.lo[1])); assert.ok(low > 1.21, `the port is free under the door (${low})`);
    const u = runInCtx(ctx, 'annealerModel()').userData, h = u.lid.position, b = -0.4, turn = (n, v) => { if (!/^lid__/.test(n)) return; const y = v.y - h.y, z = v.z - h.z; v.y = h.y + y * Math.cos(b) - z * Math.sin(b); v.z = h.z + y * Math.sin(b) + z * Math.cos(b); };
    const Sa = shapes(read(file('annealer')), turn); assert.deepEqual(loose(Sa), [], 'open');
    const at = JSON.parse(runInCtx(ctx, 'JSON.stringify(WORKSHOP_MACHINES.annealer.at)')).z, wall = -7.35, back = Math.min(...Sa.map(s => s.lo[2])) * 1.6 + at; assert.ok(back > wall, `the open lid ${back} before the wall ${wall}`);
    // (the tallest piece on the shelf under the shut lid)
    const S = shapes(read(file('annealer'))), roof = Math.min(...S.filter(s => /^lid__copper/.test(s.name)).map(s => s.lo[1])), vase = runInCtx(ctx, 'GLASS_SHAPES.vase.h'); assert.ok(0.95 - 0.1 / 1.6 + vase < roof - 0.02, `${0.95 - 0.1 / 1.6 + vase} under ${roof}`);
  });
  it('from far off the plain machine stands for the look: never both, never none, with far fewer triangles', () => {
    const K = 'haasvs3', m = stand(ctx, K); m.updateMatrixWorld(true); const was = new THREE.Box3().setFromObject(m, true);
    Object.assign(ctx, { __m: m, __d: { at: { x: 0, z: 0, ry: 0 } }, wsSetModelLayer: (q, hide) => q.traverse(o => o.layers.set(hide || runInCtx(ctx, 'mlOther')(o, q) ? 1 : 0)) });
    runInCtx(ctx, `machineLook(__m, '${K}', __d)`);
    const tris = far => { m.userData.mlFar = far; ctx.wsSetModelLayer(m, false); const n = { near: 0, far: 0 }; m.traverse(o => { if (!o.isMesh || !(o.layers.mask & 1)) return; const t = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; if (o.userData.mlFar) n.far += t; else if (o.userData.mlNear) n.near += t; }); return n; };
    const near = tris(false), far = tris(true); assert.ok(near.near > 30000 && near.far === 0, JSON.stringify(near)); assert.ok(far.near === 0 && far.far > 500 && far.far < near.near / 5, JSON.stringify(far));
    const stands = m.children.filter(o => o.userData.mlFar); assert.ok(stands.length <= 2, `the stand-in is ${stands.length} shapes, one draw each`);
    m.traverse(o => { if (o.isMesh && (o.userData.mlFar || o.userData.mlNear)) assert.ok(o.userData.still && !o.matrixAutoUpdate, o.name); });
    const F = new THREE.Box3(); m.children.filter(o => o.userData.mlFar).forEach(o => { F.expandByObject(o, true); assert.equal(o.castShadow, false); assert.ok(o.userData.solidPass); }); ['x', 'y', 'z'].forEach(q => assert.ok(Math.abs(F.max[q] - was.max[q]) < 0.2 && Math.abs(F.min[q] - was.min[q]) < 0.2, `${q} ${F.min[q]}..${F.max[q]}, was ${was.min[q]}..${was.max[q]}`));
  });
  // (the hall's two: over tools/blender/workshop/garage.py's machines, js/garagehall.js)
  for (const [k, w, h, d] of [['partswasher', 1.118, 1.676, 0.914], ['hallmig', 0.457, 0.947, 1.026]]) it(k + ': as big as the machine it is laid over, held together at rest and at work, its working parts where that one has them', () => {
    const R = read(file(k)), S = shapes(R), box = i => [Math.min(...S.map(s => s.lo[i])), Math.max(...S.map(s => s.hi[i]))]; assert.deepEqual(loose(S), []);
    [w, h, d].forEach((v, i) => { const [a, b] = box(i); assert.ok(Math.abs(b - a - v) < 0.035, `${'xyz'[i]} ${b - a} for ${v}`); }); assert.ok(Math.abs(box(1)[0]) < 0.002, 'on the floor');
    const old = read(path.join(DIR, `garage-${k}.glb`)), nodes = new Set(); old.traverse(o => nodes.add(o.name)); R.traverse(o => { if (o.prims && o.prims.length) { const p = o.name.split('__')[0]; assert.ok(p === 'body' || nodes.has(p), p); } });
    if (k !== 'partswasher') return;
    const hx = -0.539, hz = 0.417, c = Math.cos(-1.9), q = Math.sin(-1.9), open = shapes(R, (n, v) => { if (!/^door__/.test(n)) return; const x = v.x - hx, z = v.z - hz; v.x = hx + x * c + z * q; v.z = hz - x * q + z * c; });
    assert.deepEqual(loose(open), [], 'open'); assert.ok(Math.max(...open.filter(s => /^door__/.test(s.name)).map(s => s.hi[2])) > 1.2, 'it swings out to his side');
  });
  for (const k of ['waterjet', 'lom']) it(k + ': its lid is held shut and open, and the handle is where his hand goes', () => {
    const inner = runInCtx(ctx, SHOP[k]), u = inner.userData, base = new THREE.Group(); base.add(inner); base.updateMatrixWorld(true);
    const h = u.doorHinge.getWorldPosition(new THREE.Vector3()), g = u.doorLeaf.localToWorld(new THREE.Vector3(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z)); let d = 9;
    read(file(k)).traverse(o => { if (/^doorLeaf/.test(o.name)) (o.prims || []).forEach(q => { for (let i = 0; i < q.P.length; i += 3) d = Math.min(d, Math.hypot(q.P[i] - g.x, q.P[i + 1] - g.y, q.P[i + 2] - g.z)); }); });
    assert.ok(d < 0.06, `handle ${d} m from his grip`);
    const b = u.doorGrip.open; assert.ok(b < -0.5 && b > -1.2, 'open far enough to lift the work in');
    assert.deepEqual(loose(shapes(read(file(k)), (n, v) => { if (!/^doorLeaf/.test(n)) return; const y = v.y - h.y, z = v.z - h.z; v.y = h.y + y * Math.cos(b) - z * Math.sin(b); v.z = h.z + y * Math.sin(b) + z * Math.cos(b); })), [], 'open');
  });
  it('the laser\'s exhaust starts in its hose and ends in the back wall (it ended in the air 1.6 m up)', () => {
    const at = { x: 0.15, z: -4.3, ry: 0 }, m = new THREE.Group(), W = new THREE.Group(); m.position.set(at.x, 0, at.z); W.add(m);
    Object.assign(ctx, { wsGroup: W, WS_IN: { x: 7.85, z: 7.35 }, wsFloorY: () => 0, __m: m, __at: at }); runInCtx(ctx, 'mlLaserDuct(__m, { at: __at, floor: 2 })'); W.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m.getObjectByName('laser duct')), H = new THREE.Box3().setFromObject(W.getObjectByName('laser duct hood')), hose = Math.max(...shapes(read(file('laser'))).filter(s => /duct/.test(s.name)).map(s => s.hi[1]));
    assert.ok(b.min.y < hose && b.min.y > 1.4, `starts at ${b.min.y}, hose to ${hose}`); assert.ok(Math.abs(b.min.z + 7.42) < 0.01, 'to the wall ' + b.min.z); assert.ok(H.max.z > -7.52 && H.min.z < -7.6, 'the hood on its outside'); assert.ok(Math.abs(b.max.y - 7.3) < 0.01, 'its rods to the ceiling');
    delete ctx.wsGroup; delete ctx.WS_IN; delete ctx.wsFloorY;
  });
  it('the filament printer: the nozzle is on the print as it grows, the print on its sheet', () => {
    const S = shapes(read(file('fdm'))), top = Math.max(...S.filter(s => s.name.startsWith('bed__bronzeCast')).map(s => s.hi[1])), tip = Math.min(...S.filter(s => s.name.startsWith('head__brass')).map(s => s.lo[1]));
    const add = fs.readFileSync(path.join(ROOT, 'js/additive.js'), 'utf8'), rest = Number(/const AM_NOZZLE = ([\d.]+)/.exec(add)[1]);
    assert.ok(Math.abs(tip + rest - 0.32 - top) < 0.002, `nozzle ${tip + rest - 0.32}, sheet ${top}`); assert.equal((add.match(/amOnSheet\(wsPartOn\(inner, name, 0.14, \{ y: 0.0072 \}\)\)/g) || []).length, 2); assert.ok(Math.abs(0.09 + 0.0072 - top) < 0.001);
  });
});

// (the clamp rack hangs on its wall by its board)
const HELD = { 'wood-clamprack': s => s.name === 'board' };
describe('the woodshop and the garage hall: every part holds on to the next (BUG-254)', () => {
  const files = ['jointer', 'planer', 'table-saw', 'mitre-saw', ...fs.readdirSync(DIR).filter(f => /^(wood|garage)-.*\.glb$/.test(f)).map(f => f.slice(0, -4))].filter(f => !['wood-board', 'wood-hand-tools'].includes(f));
  for (const f of files) it(f, () => { assert.deepEqual(loose(shapes(read(path.join(DIR, f + '.glb'))), HELD[f]), []); });
  it('the mitre saw with its head up, down and between', () => {
    for (const a of [-0.55, -0.4, 0, 0.1]) { const R = read(path.join(DIR, 'mitre-saw.glb')); R.traverse(o => { if (o.name === 'arm') o.rotation.x = a; }); assert.deepEqual(loose(shapes(R)), [], 'arm ' + a); }
  });
});
