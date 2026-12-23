'use strict';
// The Blender cabs applied to the drawn models, as the game does it (js/vehicleglb.js), with the real GLB files:
// every cab GLB must hang on its drawn model and bring its anchors (mark_*: H-point, grips, pedals, steps) with it,
// also when the cab (js/cabs.js) was built before the file arrived and has retired the drawn steering wheel.

const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const FILES = ['js/sitedata.js', 'js/agent.js', 'js/items3d.js', 'js/gearmodels.js', 'js/farmdata.js', 'js/farmmodels.js', 'js/vehicleglb.js'];
// [builder call, GLB file] for the cabs Kelo-1 drives whose drawn model this context builds
const CABS = [
  ['farmTractorModel(false)', 'tractor.glb'], ['farmTractorModel(true)', 'tractor4wd.glb'], ['farmCombineModel()', 'combine.glb'],
  ['farmGrainTruckModel()', 'graintruck.glb'], ['helicopterModel()', 'helicopter.glb'], ['snowmobileModel()', 'snowmobile.glb'],
  ['bicycleModel()', 'bike.glb'], ['hotAirBalloonModel()', 'balloon.glb'], ['rowboatModel()', 'rowboat.glb'],
  ['canoeBoatModel()', 'canoe.glb'], ['kayakBoatModel()', 'kayak.glb']
];

let THREE, scenes = {};
before(async () => {
  THREE = await import('three');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  for (const [, file] of CABS) {
    const buf = fs.readFileSync(path.join(ROOT, 'assets/models/vehicles', file));
    scenes[file] = await new Promise((ok, no) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => ok(g.scene), no));
  }
});

function context() {
  const warnings = [];
  const ctx = createGameContext(FILES, { THREE: { ...THREE }, setInterval: () => 0, clearInterval: () => {}, console: { ...console, warn: m => warnings.push(String(m)) } });
  ctx.__scenes = scenes;
  return { ctx, warnings };
}

// Build the drawn model (it asks for its GLB), optionally retire its steering wheel as js/cabs.js does,
// then let the file arrive
function applyCab(ctx, call, file, cabFirst) {
  return runInCtx(ctx, `(() => {
    const m = ${call};
    if (${cabFirst}) m.traverse(o => { if (o.userData.steeringWheel) { o.userData.steeringWheel = false; o.visible = false; } });
    vglbFiles.set(${JSON.stringify(file)}, { scene: __scenes[${JSON.stringify(file)}], failed: false });
    vglbTick();
    const A = m.userData.anchors || {};
    return { glb: m.userData.glbModel || null, anchors: Object.keys(A).length, hpoint: Boolean(A.hpoint) };
  })()`);
}

describe('vehicle GLB cabs apply with their anchors', () => {
  for (const [call, file] of CABS) {
    it(`${file} applies on ${call} with its mark_* anchors and no warning`, () => {
      const { ctx, warnings } = context();
      const r = applyCab(ctx, call, file, false);
      assert.deepEqual(warnings, []);
      assert.equal(r.glb, file, 'the GLB did not apply');
      assert.ok(r.anchors > 0, 'a cab GLB applied with zero anchors');
      if (file !== 'balloon.glb') assert.ok(r.hpoint, 'no seat H-point anchor');
    });
  }
  it('the row-crop tractor GLB applies when the cab retired the drawn steering wheel first (the GLB wheel hides with it)', () => {
    const { ctx, warnings } = context();
    const r = applyCab(ctx, 'farmTractorModel(false)', 'tractor.glb', true);
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'tractor.glb');
    assert.ok(r.hpoint);
    // (built again here: applyCab returns plain values) the GLB wheel hangs on the retired drawn wheel, which is hidden
    const wheel = runInCtx(ctx, `(() => {
      const m = farmTractorModel(false);
      m.traverse(o => { if (o.userData.steeringWheel) { o.userData.steeringWheel = false; o.visible = false; } });
      vglbTick();
      let h = null; m.traverse(o => { if (o.name === 'vglb:steeringWheel') h = o; });
      return h ? { parentVisible: h.parent.visible, meshes: h.children.length } : null;
    })()`);
    assert.ok(wheel && wheel.meshes > 0, 'the GLB steering wheel was not hung');
    assert.equal(wheel.parentVisible, false);
  });
});

describe('rowboat.glb on the drawn rowboat', () => {
  // build at full size (as js/vehicles.js buildVehicleMesh) with the GLB applied; the oars are built shipped
  const build = `const w = rowboatModel(); vglbTick(); w.userData.mini.scale.setScalar(1); w.updateMatrixWorld(true);
    const vis = o => o.isMesh && o.visible && (!o.material || o.material.visible !== false);
    const measure = (precise = false) => { w.updateMatrixWorld(true); const box = new THREE.Box3(); w.traverse(o => { if (vis(o)) box.expandByObject(o, precise); }); return box; };`;
  it('its oars hang on the drawn oars (they row with them), the grips follow them, the measured size is the model\'s', () => {
    const { ctx, warnings } = context();
    applyCab(ctx, 'rowboatModel()', 'rowboat.glb', false);
    const r = runInCtx(ctx, `(() => { ${build}
      const held = n => { let h = null; w.userData[n].children.forEach(c => { if (c.name === 'vglb:' + n) h = c; }); return h ? h.children.length : 0; };
      let drawnLeft = 0; w.traverse(o => { if (vis(o) && !o.userData.vglb) drawnLeft++; });
      rowboatOarPose(w.userData, false);           // at the oarlocks: what driving and parking measure is the GLB's bounds
      const s = measure().getSize(new THREE.Vector3());
      return { glb: w.userData.glbModel, oarL: held('oarL'), oarR: held('oarR'), on: w.userData.anchorOn || {}, size: [s.x, s.y, s.z], drawnLeft };
    })()`);
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'rowboat.glb');
    assert.ok(r.oarL > 0 && r.oarR > 0, 'GLB oars hung on the drawn oars');
    assert.equal(r.on.grip_L.part, 'oarL');
    assert.equal(r.on.grip_R.part, 'oarR');
    assert.equal(r.drawnLeft, 0, 'every drawn mesh replaced');
    // the measured box is the GLB's (3.697 x 0.946 x 4.565 m, at 1.6 units a metre)
    const want = [3.697, 0.946, 4.565].map(v => v * 1.6);
    r.size.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.02, `measured ${v.toFixed(3)} u vs the model's ${want[i].toFixed(3)}`));
  });
  it('parked, the oars are shipped inside the hull: every oar point within the hull\'s section, over the floor, no neighbour slot crossed', () => {
    const { ctx, warnings } = context();
    applyCab(ctx, 'rowboatModel()', 'rowboat.glb', false);
    const r = runInCtx(ctx, `(() => { ${build}
      // the hull's inside half-width at (x, y), in the boat's frame (drawn units: js/gearmodels.js hullGeometry, beam 1.9)
      const k = ROWBOAT_SCALE, len = 4.6, beam = 1.9, depth = 0.75, sheer = 0.25, lift = 0.35;
      const half = (x, y) => { const t = x / (len / 2); if (Math.abs(t) > 1) return -1;
        const taper = t > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.8))) : Math.max(0.55, Math.sqrt(1 - Math.pow(-t, 3.5)));
        const w = beam / 2 * taper, top = sheer * t * t + lift, d = depth * (1 - 0.35 * Math.pow(Math.abs(t), 3)), sa = (top - y) / d;
        return sa < 0 ? w : sa > 1 ? -1 : w * Math.sqrt(1 - sa * sa); };
      const body = w.userData.mini.children[0], inv = new THREE.Matrix4().copy(body.matrixWorld).invert(), v = new THREE.Vector3();
      let worst = Infinity, low = Infinity, n = 0;
      ['oarL', 'oarR'].forEach(nm => w.userData[nm].traverse(o => {
        if (!vis(o)) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);   // drawn units, boat frame
          worst = Math.min(worst, half(v.x, v.y) - Math.abs(v.z)); low = Math.min(low, v.y); n++;
        }
      }));
      const parked = measure(true), hull = new THREE.Box3();   // (every vertex: the oars lie turned) body.updateMatrixWorld(true);
      body.traverse(o => { if (vis(o) && !/^vglb:oar/.test((o.parent || {}).name || '') && !w.userData.oarL.getObjectById(o.id) && !w.userData.oarR.getObjectById(o.id)) hull.expandByObject(o, true); });
      return { n, worst: worst * k, low: low * k, parked: [parked.min.x, parked.max.x, parked.min.z, parked.max.z], hull: [hull.min.x, hull.max.x, hull.min.z, hull.max.z], floor: 0.13 * k };
    })()`);
    assert.deepEqual(warnings, []);
    assert.ok(r.n > 100, 'oar vertices checked');
    assert.ok(r.worst > 0, `an oar point is ${(-r.worst).toFixed(3)} u outside the hull`);
    assert.ok(r.low > r.floor, `oars over the floorboards (lowest ${r.low.toFixed(3)} u, floor ${r.floor.toFixed(3)})`);
    // the parked boat's footprint is the hull's
    r.parked.forEach((v, i) => assert.ok(Math.abs(v - r.hull[i]) < 0.01, `parked footprint ${r.parked.map(x => x.toFixed(2))} = hull ${r.hull.map(x => x.toFixed(2))}`));
    // dock slots (js/vehicles.js DOCK_SLOTS, boats turned BOAT_ROT_Y so their beam runs along x): neighbours clear
    const veh = fs.readFileSync(path.join(ROOT, 'js/vehicles.js'), 'utf8');
    const xs = JSON.parse(veh.match(/const DOCK_SLOTS = (\[[^;]*\]);/)[1]).map(s => s[0]).sort((a, b) => a - b);
    const width = r.parked[3] - r.parked[2];
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] > width, `slots ${(xs[i] - xs[i - 1]).toFixed(1)} u apart, a parked boat ${width.toFixed(2)} u across`);
  });
});

describe('vehicle GLBs load for Kelo-1\'s own vehicles wherever they are parked', () => {
  it('vglbDistance is 0 for a model inside vehicleMeshes far from the camera and Kelo, the distance otherwise', () => {
    const { ctx } = context();
    const r = runInCtx(ctx, `(() => {
      scene = new THREE.Scene(); camera = { position: new THREE.Vector3(0, 0, 0) }; keloGroup = { position: new THREE.Vector3(0, 0, 0) };
      const own = new THREE.Group(), mine = helicopterModel(); own.add(mine); own.position.set(300, 0, 0); scene.add(own);
      const other = helicopterModel(); other.position.set(0, 0, 300); scene.add(other);
      vehicleMeshes = { h: own };
      return { own: vglbDistance(mine), other: Math.round(vglbDistance(other)) };
    })()`);
    assert.equal(r.own, 0);
    assert.equal(r.other, 300);
  });
});

// The driver's seat is a node of its own (the body_seat mesh): js/kelo-cab.js slides it on its rail for Kelo-1,
// so passenger and trainer seats are body_seat_passenger and stay put
describe('cab GLBs: body_seat is the driver\'s seat alone', () => {
  const ALL = fs.readdirSync(path.join(ROOT, 'assets/models/vehicles')).filter(f => f.endsWith('.glb'));
  it('every GLB with a body_seat: it holds the H-point and is one seat wide; other seats are elsewhere', async () => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    let checked = 0;
    for (const file of ALL) {
      const buf = fs.readFileSync(path.join(ROOT, 'assets/models/vehicles', file));
      const root = await new Promise((ok, no) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => ok(g.scene), no));
      root.updateMatrixWorld(true);
      const seat = root.getObjectByName('body_seat'), hp = root.getObjectByName('mark_hpoint');
      if (!seat || !hp) continue;
      checked++;
      const box = new THREE.Box3().setFromObject(seat), p = hp.getWorldPosition(new THREE.Vector3());
      assert.ok(box.max.z - box.min.z < 0.75, `${file}: body_seat is ${(box.max.z - box.min.z).toFixed(2)} m wide (more than one seat)`);
      assert.ok(p.z > box.min.z && p.z < box.max.z && p.x > box.min.x - 0.2 && p.x < box.max.x + 0.2, `${file}: the H-point is not over body_seat`);
      const other = root.getObjectByName('body_seat_passenger');
      if (other) {
        // (no point of the other seats within 0.25 m of the H-point, across)
        let near = Infinity;
        other.traverse(o => {
          if (!o.isMesh) return;
          const a = o.geometry.attributes.position, v = new THREE.Vector3();
          for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); near = Math.min(near, Math.hypot(v.x - p.x, v.z - p.z)); }
        });
        assert.ok(near > 0.25, `${file}: another seat is ${near.toFixed(2)} m from the H-point`);
      }
    }
    assert.ok(checked >= 10, 'checked ' + checked + ' cabs');
  });
});


describe('canoe.glb and kayak.glb on the drawn canoe and kayak', () => {
  for (const [call, file, dim] of [['canoeBoatModel()', 'canoe.glb', 'CANOE_DIM'], ['kayakBoatModel()', 'kayak.glb', 'KAYAK_DIM']]) {
    it(`${file}: the paddle hangs on the drawn paddle, its grips follow it; parked, it lies inside the hull`, () => {
      const { ctx, warnings } = context();
      applyCab(ctx, call, file, false);
      const r = runInCtx(ctx, `(() => {
        const w = ${call}; vglbTick(); w.userData.mini.scale.setScalar(1);
        const D = ${dim}, vis = o => o.isMesh && o.visible && (!o.material || o.material.visible !== false);
        const measure = () => { w.updateMatrixWorld(true); const box = new THREE.Box3(); w.traverse(o => { if (vis(o)) box.expandByObject(o); }); return box; };
        let held = 0; w.userData.paddle.children.forEach(c => { if (c.name === 'vglb:paddle') held = c.children.length; });
        const parked = measure(), ps = parked.getSize(new THREE.Vector3());
        w.updateMatrixWorld(true); const pp = new THREE.Box3(); w.userData.paddle.traverse(o => { if (vis(o)) pp.expandByObject(o, true); });   // (what is seen of it: the drawn one is hidden)
        rowboatOarPose(w.userData, false);
        const inHands = measure().getSize(new THREE.Vector3());
        return { glb: w.userData.glbModel, held, on: w.userData.anchorOn || {}, parked: [ps.x, ps.y, ps.z], minY: parked.min.y, paddleMinY: pp.min.y, inHands: [inHands.x, inHands.z], D };
      })()`);
      assert.deepEqual(warnings, []);
      assert.equal(r.glb, file);
      assert.ok(r.held > 0, 'GLB paddle hung on the drawn paddle');
      assert.equal(r.on.grip_L.part, 'paddle');
      assert.equal(r.on.grip_R.part, 'paddle');
      // parked: the paddle within the hull's length and beam (+ the gunwale/coaming round), nothing under the keel
      assert.ok(r.parked[0] < (r.D.len + 0.05) * 1.6, `parked ${(r.parked[0] / 1.6).toFixed(3)} m long`);
      assert.ok(r.parked[2] < (r.D.beam + 0.05) * 1.6, `parked ${(r.parked[2] / 1.6).toFixed(3)} m across`);
      assert.ok(r.minY > (r.D.keel - 0.005) * 1.6, 'nothing under the keel when parked');
      assert.ok(r.paddleMinY > (r.D.floorY - 0.002) * 1.6, `parked paddle ${(r.paddleMinY / 1.6 - r.D.floorY).toFixed(3)} m over the floor (not under it)`);
      // in his hands it reaches out past the hull (the canoe's blade over the side, the kayak's across)
      assert.ok(r.inHands[1] > (r.D.beam + 0.1) * 1.6, 'the paddle in his hands reaches past the hull');
    });
  }
  it('"A canoe" and "A kayak" are their own boats; any other boat stays the rowboat', () => {
    const { ctx } = context();
    const r = runInCtx(ctx, `(() => {
      const kind = n => { const m = singleItemModel(n); return m.userData.paddle ? (m.userData.paddle.userData.restQuat ? 'canoe' : 'kayak') : m.userData.oarL ? 'rowboat' : 'other'; };
      return ['a canoe', 'a kayak', 'a small rowboat', 'a raft'].map(kind).join(',');
    })()`);
    assert.equal(r, 'canoe,kayak,rowboat,rowboat');
  });
});
