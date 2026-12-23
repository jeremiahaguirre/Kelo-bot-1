'use strict';
// The Welding Studio's pillar jib crane (assets/models/workshop/weld_jib.glb, tools/blender/workshop/weld_jib.py;
// js/weldcrane.js): a part over 25 kg (js/workshop.js WELD_HAND_KG) is never carried by hand. Measured: the model
// against its spec and the game's sizes, its room in the hall, its reach, and the parts it has to lift.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { createGameContext, runInCtx } = require('./harness');
const THREE3 = require('../node_modules/three');
const ROOT = path.join(__dirname, '..'), U = 1.6;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/blender/workshop/weld_jib.json'), 'utf8'));

async function model() {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop/weld_jib.glb'));
  const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { box: n => new THREE.Box3().setFromObject(n ? g.scene.getObjectByName(n) : g.scene), find: n => g.scene.getObjectByName(n) };
}

describe('the welding crane model', () => {
  const { run } = loadBundle();
  const G = JSON.parse(run(`JSON.stringify({ C: WELD_CRANE, lim: WELD_CRANE_LIM, foot: WORKSHOP_STATIONS.weld.foot, wing: wsWingBounds(), h: WS_WING.h,
    at: { x: WELD_STUDIO.x - WORKSHOP_SITE.x + WELD_CRANE.x, z: WELD_STUDIO.z - WORKSHOP_SITE.z + WELD_CRANE.z } })`));

  it('its size is the spec\'s, and the game uses the same numbers', async () => {
    for (const k of Object.keys(G.C.m)) assert.deepEqual(G.C.m[k], S[k], k);
    assert.equal(G.C.ratedKg, S.ratedKg);
    const M = await model();
    ['base__pillar_solid', 'jib_arm', 'jib_trolley', 'jib_hook', 'jib_remote'].forEach(n => assert.ok(M.find(n), n));
    const base = M.box('base__pillar_solid'), arm = M.box('jib_arm'), hook = M.box('jib_hook');
    assert.ok(Math.abs(base.min.y) < 0.002, `stands on the floor: ${base.min.y}`);
    assert.ok(Math.abs(base.max.x - base.min.x - S.plate) < 0.005 && Math.abs(base.max.z - base.min.z - S.plate) < 0.005, 'the 0.6 m base plate');
    assert.ok(Math.abs(arm.max.x - S.jib) < 0.005, `jib ${arm.max.x} m`);
    assert.ok(Math.abs(hook.min.y - (S.armBottom - S.hookUnder)) < 0.02, `highest hook ${hook.min.y} m`);
  });

  it('its collider is its base plate, its top is under the roof, and its arm clears the back wall through its whole slew', async () => {
    const M = await model(), strips = G.foot.slice(-3), f = [strips[0][0], strips[0][1], Math.min(...strips.map(q => q[2])), Math.max(...strips.map(q => q[3]))], base = M.box('base__pillar_solid');
    assert.ok(Math.abs(f[0] - (G.C.x + base.min.x * U)) < 0.01 && Math.abs(f[1] - (G.C.x + base.max.x * U)) < 0.01, `foot x ${f}`);
    assert.ok(Math.abs(f[2] - (G.C.z + base.min.z * U)) < 0.01 && Math.abs(f[3] - (G.C.z + base.max.z * U)) < 0.01, `foot z ${f}`);
    assert.ok(G.h - M.box().max.y * U > 0.3, `top ${M.box().max.y * U} u, the hall ${G.h}`);
    for (let a = G.lim.a[0]; a <= G.lim.a[1]; a += 0.02) {
      const z = G.at.z - Math.sin(a) * S.jib * U - S.armFlange / 2 * U;
      assert.ok(z > G.wing.z0 + 0.12, `at ${(a * 57.3).toFixed(0)} degrees its tip is ${(z - G.wing.z0).toFixed(2)} off the wall`);
    }
  });
});

function studio() {
  const ctx = createGameContext(['js/workshop.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js', 'js/weldcrane.js'], { THREE: THREE3, MAP_LAYOUT: { weld: { x: 10, z: 5 } } });
  runInCtx(ctx, `
    var WELD_STUDIO = { x: 10, z: 5 };
    var scene = new THREE.Scene();
    var studioGroup = new THREE.Group(); studioGroup.position.set(10, 0, 5); scene.add(studioGroup);
    var weldStudio = { group: studioGroup, gy: 0 };
    function getAnalyticalGroundHeight() { return 0; }
    var wsGroup = null, FORKLIFT_SCALE = 1.5;
    function palletModel() { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1525, 1.04)); m.position.y = 0.07625; g.add(m); } return g; }
    function buildCreationGroup(c) { const g = new THREE.Group(); c.parts.forEach(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(p.sx, p.sy, p.sz), new THREE.MeshStandardMaterial()); m.position.set(p.x || 0, p.y, p.z || 0); g.add(m); }); return g; }
    weldRig.group = new THREE.Group(); scene.add(weldRig.group); weldRig.built = true; weldRig.active = true;
    buildWeldCrane(weldRig.group);
    weldRig.pallet = weldPalletModel(); weldRig.group.add(weldRig.pallet);
    keloNextFrame = () => new Promise(r => setTimeout(r, 0));
  `);
  return ctx;
}

describe('a part over 25 kg goes by the crane', () => {
  // (a 28 kg box on a 19 kg plate; and a design as big as an AI may send, sanitizeParts: 5 units across, 63 kg)
  const BOX = [{ sx: 2, sy: 0.12, sz: 2, y: 0.06 }, { sx: 2.4, sy: 1.4, sz: 2.4, y: 0.82 }], HUGE = [{ sx: 5, sy: 1.8, sz: 5, y: 0.9 }];
  it('it stands on the floor by the crane, inside the hall; the light parts on the stock; hook and pallet within reach, even at the size limit', () => {
    for (const parts of [BOX, HUGE]) {
      const ctx = studio();
      const r = JSON.parse(runInCtx(ctx, `
        showBenchWorkpiece({ title: 'Big', parts: ${JSON.stringify(parts)} });
        scene.updateMatrixWorld(true);
        const p = benchWorkpiece, out = [];
        p.userData.weldParts.forEach((m, i) => {
          const b = new THREE.Box3().setFromObject(m), at = m.getWorldPosition(new THREE.Vector3()), top = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2);
          const home = p.localToWorld(m.userData.home.p.clone()), off = top.clone().sub(at);
          out.push({ kg: p.userData.kgEach[i], b: [b.min.x - 10, b.max.x - 10, b.min.y, b.min.z - 5, b.max.z - 5], over: Boolean(weldCranePoseAt(top, WELD_SLING_H * 1.6)), down: Boolean(weldCranePoseAt(home.add(off), WELD_SLING_H * 1.6)) });
        });
        JSON.stringify({ onPallet: p.userData.onPallet, out })`));
      assert.equal(r.onPallet, true);
      const heavy = r.out.filter(o => o.kg > 25);
      assert.ok(heavy.length >= 1, JSON.stringify(r.out.map(o => o.kg)));
      heavy.forEach(o => {
        assert.ok(o.kg <= 80, `${o.kg} kg: no piece is wider than the pallet's deck`);
        assert.ok(Math.abs(o.b[2]) < 0.001, `on the floor: ${o.b[2]}`);
        assert.ok(o.b[3] > -1.95 && o.b[4] < -0.4 && o.b[0] > 1.3 && o.b[1] < 3.5, `clear of the wall, the table and the pillar: ${o.b}`);
        assert.ok(o.over && o.down, 'the hook reaches it, and its place on the pallet');
      });
      r.out.filter(o => o.kg <= 25).forEach(o => assert.ok(o.b[2] > 1.4, 'a light one on the stock on the table'));
    }
  });

  it('nothing moves without the remote in his hand; with it the part goes to its place, his hands never carrying it', async () => {
    const ctx = studio();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      showBenchWorkpiece({ title: 'Big', parts: ${JSON.stringify(BOX)} });
      scene.updateMatrixWorld(true);
      const before = { ...weldCrane.pose }, refused = await weldCraneMove({ a: 4 }), still = JSON.stringify(before) === JSON.stringify(weldCrane.pose);
      const said = [], grabbed = [], spots = [];
      weldSay = (t) => said.push(t); weldWalkTo = async s => { spots.push(s.key); };
      weldReach = async (t, ms, o = {}) => (weldRig.pose = { kind: 'reach', target: t });
      weldGrab = (o, side) => { grabbed.push([o === weldCrane.remote ? 'remote' : 'part', side]); const h = { obj: o, side, off: new THREE.Vector3() }; weldRig.held.push(h); return h; };
      weldSetDown = async h => { weldLetGo(h.obj); };
      let now = 0; performance.now = () => (now += 50);
      const p = benchWorkpiece, m = p.userData.weldParts[1], home = p.localToWorld(m.userData.home.p.clone());
      let last = m.getWorldPosition(new THREE.Vector3()), step = 0, minY = 9; const a0 = weldCraneApply;
      weldCraneApply = rig => { a0(rig); rig.root.updateMatrixWorld(true); if (!rig.load) return; const w = m.getWorldPosition(new THREE.Vector3()); step = Math.max(step, w.distanceTo(last)); last = w; };
      const ok = await weldCraneBringPart(m, home, 'The box', p.userData.kgEach[1]);
      scene.updateMatrixWorld(true);
      return JSON.stringify({ refused, still, ok, off: m.getWorldPosition(new THREE.Vector3()).distanceTo(home), turn: m.getWorldQuaternion(new THREE.Quaternion()).angleTo(p.getWorldQuaternion(new THREE.Quaternion()).multiply(m.userData.home.q)),
        step, grabbed, spots, parent: m.parent === p, load: weldCrane.load, pose: weldCrane.pose, park: WELD_CRANE_PARK, held: weldRig.held.length, legs: weldCrane.hook.children.length });
    })()`));
    assert.equal(r.refused, false); assert.equal(r.still, true);
    assert.equal(r.ok, true);
    assert.ok(r.off < 1e-6, `off its place by ${r.off}`);
    assert.ok(r.turn < 1e-3, `turned ${r.turn}`);
    assert.ok(r.step < 0.05, `no jump: ${r.step} units in one step`);
    assert.deepEqual(r.grabbed, [['remote', 'left']], 'he carries only the remote');
    assert.deepEqual(r.spots, ['crane', 'stage', 'clear', 'pallet', 'crane'], 'round to the pallet before the load swings, by the welder side: never under the load (BUG-319)');
    assert.equal(r.parent, true); assert.equal(r.load, null); assert.equal(r.held, 0);
    assert.deepEqual(r.pose, r.park, 'parked again');
  });
});
