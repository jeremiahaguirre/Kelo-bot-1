'use strict';
// Kelo-1's Blender model (assets/models/kelo/kelo.glb, tools/blender/kelo/build_kelo.py, js/kelo-model.js):
// the file is valid glTF, he is his real size, every joint and part the game drives is in it at the
// game's own pivots, and the game puts it on his joints (off by default) without touching his rig.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'assets/models/kelo/kelo.glb');
const U = 1.6;   // game units per metre

// --- A small glTF-Binary reader (no loader needed) ----------------------------------------------------
function readGlb(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.readUInt32LE(0), 0x46546c67, 'magic "glTF"');
  assert.equal(b.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(b.readUInt32LE(8), b.length, 'length in the header matches the file');
  const jsonLen = b.readUInt32LE(12);
  assert.equal(b.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  const json = JSON.parse(b.slice(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen;
  assert.equal(b.readUInt32LE(binStart + 4), 0x004e4942, 'second chunk is BIN');
  const bin = b.slice(binStart + 8, binStart + 8 + b.readUInt32LE(binStart));
  return { json, bin, bytes: b.length };
}
const COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function accessor(g, i) {
  const a = g.json.accessors[i], v = g.json.bufferViews[a.bufferView];
  const T = COMP[a.componentType], n = a.count * NUM[a.type];
  const off = (v.byteOffset || 0) + (a.byteOffset || 0);
  assert.ok(!v.byteStride || v.byteStride === NUM[a.type] * T.BYTES_PER_ELEMENT, 'tightly packed');
  return new T(g.bin.buffer.slice(g.bin.byteOffset + off, g.bin.byteOffset + off + n * T.BYTES_PER_ELEMENT));
}
// Turn the file into three.js objects, the way GLTFLoader would for this simple file
function toThree(THREE, g) {
  const objs = g.json.nodes.map(n => {
    let o;
    if (n.mesh !== undefined) {
      const prim = g.json.meshes[n.mesh].primitives;
      assert.equal(prim.length, 1, `${n.name} has one material`);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(accessor(g, prim[0].attributes.POSITION), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(accessor(g, prim[0].attributes.NORMAL), 3));
      geo.setIndex(new THREE.BufferAttribute(accessor(g, prim[0].indices), 1));
      const m = new THREE.MeshStandardMaterial();
      m.name = g.json.materials[prim[0].material].name;
      o = new THREE.Mesh(geo, m);
    } else o = new THREE.Group();
    o.name = n.name || '';
    o.userData = Object.assign({}, n.extras || {});
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    return o;
  });
  g.json.nodes.forEach((n, i) => (n.children || []).forEach(c => objs[i].add(objs[c])));
  const root = new THREE.Group();
  g.json.scenes[g.json.scene || 0].nodes.forEach(i => root.add(objs[i]));
  return root;
}
// a joint's position from the root, in metres
function jointWorld(g, name) {
  const nodes = g.json.nodes, parent = {};
  nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
  let i = nodes.findIndex(n => n.name === name);
  assert.ok(i >= 0, `joint ${name} is in the file`);
  const p = [0, 0, 0];
  while (i !== undefined) {
    const n = nodes[i];
    assert.ok(!n.rotation || Math.abs(n.rotation[3]) > 0.999999, `${n.name} is not turned`);
    (n.translation || [0, 0, 0]).forEach((v, k) => { p[k] += v; });
    i = parent[i];
  }
  return p;
}

const JOINTS = ['body', 'pack', 'head', 'lArm', 'rArm', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot'];

describe('Kelo-1 Blender model: the file', () => {
  const g = readGlb(FILE);

  it('is a small, valid glTF-Binary file with no textures and no animation', () => {
    assert.ok(g.bytes < 450 * 1024, `kelo.glb is ${Math.round(g.bytes / 1024)} KB (at most 450 KB)`);
    assert.ok(!g.json.images && !g.json.textures, 'no textures: the game colours him from his skin palette');
    assert.ok(!g.json.animations, 'no animation: the game animates his joints');
    let tris = 0;
    g.json.meshes.forEach(m => m.primitives.forEach(p => {
      assert.ok(p.attributes.POSITION !== undefined && p.attributes.NORMAL !== undefined && p.indices !== undefined);
      tris += g.json.accessors[p.indices].count / 3;
    }));
    assert.ok(tris > 5000 && tris < 25000, `${tris} triangles in its meshes`);
  });

  it('has every joint the game drives, at the pivots of js/kelo-body.js (1.6 units per metre)', () => {
    // KELO_HIP_Y 1.06, KELO_LEG_Y 1.04, KELO_SHOULDER { x 0.33, y 1.66 }, bones 0.36 / 0.32 / 0.44 / 0.45, head at 0.71 on the body
    const want = {
      body: [0, 1.06, 0], head: [0, 1.77, 0],
      lArm: [-0.33, 1.66, 0], rArm: [0.33, 1.66, 0], lElbow: [-0.33, 1.30, 0], rElbow: [0.33, 1.30, 0], lHand: [-0.33, 0.98, 0], rHand: [0.33, 0.98, 0],
      lLeg: [-0.12, 1.04, 0], rLeg: [0.12, 1.04, 0], lKnee: [-0.12, 0.60, 0], rKnee: [0.12, 0.60, 0], lFoot: [-0.12, 0.15, 0], rFoot: [0.12, 0.15, 0]
    };
    Object.keys(want).forEach(j => {
      const p = jointWorld(g, j).map(v => v * U);
      want[j].forEach((v, k) => assert.ok(Math.abs(p[k] - v) < 1e-4, `${j}[${k}] is ${p[k].toFixed(4)}, want ${v}`));
    });
    // the pack sits on his back (z < 0) at 0.34 above the hips
    const pk = jointWorld(g, 'pack').map(v => v * U);
    assert.ok(Math.abs(pk[1] - 1.40) < 1e-4 && pk[2] < -0.15 && pk[2] > -0.25, `pack at ${pk}`);
  });

  it('is his real size: soles on the ground, head top 1.49 m (2.385 units), as wide as the drawn body', () => {
    const THREE = require('../node_modules/three');
    const root = toThree(THREE, g);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    // soles at y = 0; the top is the headphone band, a hair above the head shell (2.385 units)
    assert.ok(Math.abs(box.min.y) < 0.002, `lowest point ${box.min.y} m`);
    assert.ok(box.max.y * U > 2.38 && box.max.y * U < 2.43, `top ${(box.max.y * U).toFixed(3)} units`);
    // shoulder to shoulder: the arm joints are 0.66 apart and the shoulder balls 0.088 round, ears 0.34 + 0.06 out
    const w = (box.max.x - box.min.x) * U;
    assert.ok(w > 0.8 && w < 0.9, `width ${w.toFixed(3)} units`);
    // facing +z: the face is in front of the back pack
    assert.ok(box.max.z * U > 0.3 && box.min.z * U < -0.25, `front ${box.max.z * U} back ${box.min.z * U}`);
  });

  it('carries every part with its material slot, on the right joints', () => {
    const parts = new Map();
    const parent = {};
    g.json.nodes.forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
    g.json.nodes.forEach((n, i) => {
      if (n.mesh === undefined) return;
      assert.ok(n.extras && n.extras.kelo_part && n.extras.kelo_mat, `${n.name} has kelo_part and kelo_mat`);
      const joint = g.json.nodes[parent[i]].name;
      assert.ok(JOINTS.includes(joint), `${n.name} hangs on a joint (${joint})`);
      const k = joint + ':' + n.extras.kelo_part;
      parts.set(k, (parts.get(k) || 0) + 1);
    });
    const need = ['body:torso', 'body:neck', 'pack:pack', 'head:head', 'head:face', 'head:ears', 'head:antenna'];
    ['l', 'r'].forEach(s => need.push(`${s}Arm:arm`, `${s}Elbow:arm`, `${s}Hand:arm`, `${s}Hand:palm`, `${s}Leg:leg`, `${s}Knee:leg`, `${s}Foot:leg`, `${s}Foot:boot`));
    need.forEach(k => assert.ok(parts.has(k), `part ${k}`));
    const slots = new Set(g.json.nodes.filter(n => n.extras && n.extras.kelo_mat).map(n => n.extras.kelo_mat));
    ['shell', 'torso', 'pelvis', 'cream', 'faceFrame', 'glass', 'visor', 'cover', 'joint', 'rubber', 'seam', 'frame', 'amber', 'led',
      'limbUpper', 'limbFore', 'limbThigh', 'limbShin', 'boot'].forEach(s => assert.ok(slots.has(s), `slot ${s}`));
  });
});

describe('Kelo-1 Blender model: in the game', () => {
  function game() {
    const THREE = require('../node_modules/three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/kelo-body.js', 'js/skins.js', 'js/kelo-model.js'], { THREE });
    // the test document's canvas has no 2D drawing; his ID badge only needs something to draw on
    runInCtx(ctx, `(() => { const ce = document.createElement.bind(document);
      document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`);
    ctx.__root = toThree(THREE, readGlb(FILE));
    return ctx;
  }
  const count = ctx => runInCtx(ctx, `(() => { let n = 0, model = 0, tagged = {}; keloGroup.traverse(o => { if (!o.isMesh) return; n++; const t = keloPartTags.get(o); if (t) tagged[t] = (tagged[t] || 0) + 1; }); return { n, tagged }; })()`);

  it('is off by default: nothing is fetched and the drawn body is built as before', () => {
    const ctx = game();
    assert.equal(runInCtx(ctx, 'keloModelWanted()'), false);
    assert.equal(runInCtx(ctx, 'keloModel.status'), 'off');
    runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true })`);
    assert.equal(runInCtx(ctx, 'keloModel.dressed'), 0);
  });

  it('switched on and loaded, it replaces the classic parts on the same joints and keeps the rig', () => {
    const ctx = game();
    ctx.__root.name = 'gltf';
    runInCtx(ctx, `localStorage.setItem(KELO_MODEL_KEY, 'on')`);
    ctx.root = ctx.__root;
    runInCtx(ctx, `keloModel.parts = keloModelReadParts(root); keloModel.status = 'ready';`);
    runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true })`);
    const dressed = runInCtx(ctx, 'keloModel.dressed');
    assert.ok(dressed >= 60, `${dressed} model meshes put on`);
    // the joints keep their places
    const j = runInCtx(ctx, `[keloBody.position.y, keloHead.position.y, keloLeftArm.position.x, keloLeftElbow.position.y, keloLeftHand.position.y, keloRightLeg.position.x, keloRightKnee.position.y, keloRightFoot.position.y]`);
    assert.deepEqual(JSON.parse(JSON.stringify(j.map(v => +v.toFixed(4)))), [1.06, 0.71, -0.33, -0.36, -0.32, 0.12, -0.44, -0.45]);
    // fingers, eyes, mouth, cheeks, antenna, tools and skates are still the game's own
    const kept = runInCtx(ctx, `[keloLeftHand.userData.fingers.length, keloRightHand.userData.fingers.length, !!keloLeftEye.userData.open, !!keloMouth.parent, keloCheeks.length, !!keloAntenna.parent, !!keloDrillToolGroup.parent, !!keloWeldTorchGroup.parent, !!keloLeftSkate.parent]`);
    assert.deepEqual(JSON.parse(JSON.stringify(kept)), [3, 3, true, true, 2, true, true, true, true]);
    // none of the drawn parts the model replaces is left on him (the hand palms included)
    const c = count(ctx);
    ['torso', 'neck', 'pack', 'head', 'face', 'ears', 'arm', 'palm', 'leg', 'boot'].forEach(p => {
      const drawnLeft = runInCtx(ctx, `(() => { let n = 0; keloGroup.traverse(o => { if (o.isMesh && keloPartTags.get(o) === ${JSON.stringify(p)} && o.name !== 'keloModel') n++; }); return n; })()`);
      assert.equal(drawnLeft, 0, `no drawn ${p} parts left`);
    });
    assert.ok(c.n > 0);
    // his palm is still where carried things are put (wrist at x 0.33, y 0.98; palm centre 0.024 in and 0.055 down)
    const palm = runInCtx(ctx, `(() => { keloGroup.updateMatrixWorld(true); const v = keloPalmLocal(keloRightHand, new THREE.Vector3()); return [v.x, v.y, v.z]; })()`);
    assert.ok(Math.abs(palm[0] - 0.306) < 0.001 && Math.abs(palm[1] - 0.925) < 0.001, `right palm at ${palm}`);
  });

  it('every skin still builds; skins with their own shapes keep those parts drawn, and colours come from the skin', () => {
    const ctx = game();
    runInCtx(ctx, `localStorage.setItem(KELO_MODEL_KEY, 'on')`);
    ctx.root = ctx.__root;
    runInCtx(ctx, `keloModel.parts = keloModelReadParts(root); keloModel.status = 'ready';`);
    const ids = runInCtx(ctx, 'KELO_SKINS.map(s => s.id)');
    assert.ok(ids.length >= 20);
    ids.forEach(id => {
      runInCtx(ctx, `buildKelo1Character3D({ skin: ${JSON.stringify(id)}, detached: true })`);
      const S = runInCtx(ctx, `keloSkinShape(${JSON.stringify(id)})`);
      const classicHead = runInCtx(ctx, `keloSkinShape(${JSON.stringify(id)}).head === KELO_SHAPE_CLASSIC.head`);
      // the model's head is on him only when the skin keeps the classic head
      const headModel = runInCtx(ctx, `keloHead.children.some(o => o.isMesh && o.material === keloSkinBuilt.M.shell && o.geometry.attributes.position && !o.geometry.attributes.uv)`);
      assert.equal(headModel, classicHead, `${id}: model head ${headModel}, classic head ${classicHead}`);
      assert.ok(S && runInCtx(ctx, 'keloModel.dressed') > 0, `${id} dressed`);
    });
    // a palette colour reaches the model's shell
    runInCtx(ctx, `buildKelo1Character3D({ skin: 'okanagan_pine', detached: true })`);
    const want = runInCtx(ctx, `(KELO_SKIN_BY_ID.okanagan_pine.palette.shell || {}).color`);
    if (want !== undefined) assert.equal(runInCtx(ctx, `keloSkinBuilt.M.shell.color.getHex()`), want);
  });
});

// Adult proportions (Jeremiah, 2026-12-14: "make kelo the right proportion too"), behind ?keloadult=1.
// Each proportion is measured on the built body, in metres at 1.6 units per metre.
describe('Kelo-1 adult proportions (off by default)', () => {
  const THREE = require('../node_modules/three');
  function game(search, withModel) {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
    runInCtx(ctx, `(() => { const ce = document.createElement.bind(document);
      document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`);
    ['js/kelo-body.js', 'js/skins.js', 'js/kelo-model.js'].forEach(f => loadScript(ctx, f));
    if (withModel) {
      ctx.root = toThree(THREE, readGlb(path.join(ROOT, 'assets/models/kelo/kelo-adult.glb')));
      runInCtx(ctx, `localStorage.setItem(KELO_MODEL_KEY, 'on'); keloModel.parts = keloModelReadParts(root); keloModel.status = 'ready';`);
    }
    runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true }); keloGroup.updateMatrixWorld(true);`);
    return ctx;
  }
  const measure = ctx => JSON.parse(JSON.stringify(runInCtx(ctx, `(() => {
    const w = o => o.getWorldPosition(new THREE.Vector3());
    const box = new THREE.Box3();
    keloHead.traverse(o => { if (o.isMesh && o.visible && o !== keloAntenna && !keloAntenna.children.includes(o)) box.expandByObject(o); });
    const palm = keloPalmLocal(keloRightHand, new THREE.Vector3());
    const sh = w(keloRightArm);
    // only what is on show (the skates and tools hang on him hidden)
    const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const all = new THREE.Box3();
    keloGroup.traverse(o => { if (o.isMesh && shown(o)) all.expandByObject(o); });
    return { adult: KELO_ADULT, hip: w(keloRightLeg).y, knee: w(keloRightKnee).y, ankle: w(keloRightFoot).y, shoulder: sh.y, elbow: w(keloRightElbow).y,
      reach: sh.distanceTo(palm), headTop: box.max.y, sole: all.min.y, width: all.max.x - all.min.x,
      shoulders: w(keloRightArm).x - w(keloLeftArm).x,
      // across his torso at the chest (0.42 up the classic torso) and the waist (0.12), and the pelvis
      chest: 2 * keloProfileR(KELO_SHAPE_CLASSIC.torso.profile, 0.42) * keloTorsoK(0.42),
      waist: 2 * keloProfileR(KELO_SHAPE_CLASSIC.torso.profile, 0.12) * keloTorsoK(0.12),
      pelvis: 2 * 0.21 * KELO_SHAPE_CLASSIC.pelvis.sx * keloTorsoK(0.0) };
  })()`)));
  const m = v => v / 1.6;

  it('is off unless switched on: the classic Kelo is unchanged', () => {
    const c = measure(game('', false));
    assert.equal(c.adult, false);
    assert.ok(Math.abs(c.hip - 1.04) < 1e-6 && Math.abs(c.shoulder - 1.66) < 1e-6 && Math.abs(c.headTop - 2.385) < 0.05, JSON.stringify(c));
  });

  [false, true].forEach(withModel => it(`with ?keloadult=1 (${withModel ? 'Blender model' : 'drawn body'}) he has adult proportions`, () => {
    const a = measure(game('?keloadult=1', withModel));
    if (process.env.KELO_PRINT) console.log('ADULT', withModel, JSON.stringify(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'number' ? +(v / 1.6).toFixed(3) : v]))));
    assert.equal(a.adult, true);
    const within = (v, want, tol, what) => assert.ok(Math.abs(m(v) - want) <= tol, `${what} ${m(v).toFixed(3)} m, want ${want} m`);
    // head top with the default head (0.9 of today's, Jeremiah's choice), headphone band included: about 1.855 m
    within(a.headTop, 1.855, 0.01, 'head top');
    within(a.shoulder, 1.43, 0.01, 'shoulder joint');
    assert.ok(m(a.shoulder - a.hip) >= 0.50 && m(a.shoulder - a.hip) <= 0.52, `shoulder to hip ${m(a.shoulder - a.hip).toFixed(3)} m`);
    assert.ok(m(a.shoulders) >= 0.40 && m(a.shoulders) <= 0.45, `shoulder joints ${m(a.shoulders).toFixed(3)} m apart`);
    assert.ok(a.chest > a.waist * 1.15, `chest ${m(a.chest).toFixed(3)} m wider than waist ${m(a.waist).toFixed(3)} m`);
    assert.ok(m(a.pelvis) >= 0.32 && m(a.pelvis) <= 0.36, `pelvis ${m(a.pelvis).toFixed(3)} m wide`);
    within(a.hip, 0.92, 0.01, 'hip joint');
    within(a.knee, 0.50, 0.01, 'knee');
    within(a.elbow, 1.08, 0.01, 'elbow, arm down');     // a real 0.9 m bench is just below it
    assert.ok(m(a.reach) >= 0.70 && m(a.reach) <= 0.75, `shoulder to palm ${m(a.reach).toFixed(3)} m`);
    within(a.shoulder + a.reach, 2.15, 0.06, 'overhead reach');
    within(a.ankle, 0.094, 0.002, 'ankle');
    assert.ok(Math.abs(a.sole) < 0.004, `soles on the ground (${a.sole})`);
    // a 0.9 x 2.1 m door: he fits through it with at least 20 cm over his head (24 cm at head 0.9), and is narrower than it
    assert.ok(m(a.headTop) < 2.1 - 0.2 && m(a.width) < 0.75, `head ${m(a.headTop)} m, width ${m(a.width)} m`);
  }));

  it('the adult file has its joints at the adult pivots', () => {
    const g = readGlb(path.join(ROOT, 'assets/models/kelo/kelo-adult.glb'));
    assert.ok(g.bytes < 450 * 1024);
    const want = { lLeg: [-0.134, 1.472, 0], lKnee: [-0.134, 0.80, 0], lFoot: [-0.134, 0.15, 0], rArm: [0.34, 2.288, 0], rElbow: [0.34, 1.728, 0], rHand: [0.34, 1.208, 0] };
    Object.keys(want).forEach(j => {
      const p = jointWorld(g, j).map(v => v * U);
      want[j].forEach((v, k) => assert.ok(Math.abs(p[k] - v) < 1e-4, `${j}[${k}] is ${p[k].toFixed(4)}, want ${v}`));
    });
  });
});

// Seated on a real 0.43 m seat (0.69 u, the LA train's LA_SEAT_H): his soles stay above the floor in his
// chair pose and through the foot swing of his seated idle, in both proportions (measured on the built body).
describe('Kelo-1 seated on a real-height seat', () => {
  const THREE = require('../node_modules/three');
  [['', 'classic'], ['?keloadult=1', 'adult']].forEach(([search, name]) => it(`${name}: soles above the floor`, () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
    runInCtx(ctx, `(() => { const ce = document.createElement.bind(document);
      document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`);
    ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-clips.js'].forEach(f => loadScript(ctx, f));
    runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true })`);
    const lows = JSON.parse(JSON.stringify(runInCtx(ctx, `[KP.chair.lKneeX, 1.0, 1.6].map(knee => {
      [keloLeftLeg, keloRightLeg].forEach(l => { l.rotation.x = KP.chair.lLegX; });
      [keloLeftKnee, keloRightKnee].forEach(k => { k.rotation.x = knee; });
      keloGroup.updateMatrixWorld(true);
      const floor = keloLeftLeg.getWorldPosition(new THREE.Vector3()).y - KELO_THIGH_R - 0.69;
      const b = new THREE.Box3(); keloLeftFoot.traverse(o => { if (o.isMesh && o.visible && o.parent.visible) b.expandByObject(o); });
      return (b.min.y - floor) / 1.6;
    })`)));
    lows.forEach((v, i) => assert.ok(v >= 0, `${name}: lowest sole ${(v * 100).toFixed(1)} cm above the floor (pose ${i})`));
  }));
});
