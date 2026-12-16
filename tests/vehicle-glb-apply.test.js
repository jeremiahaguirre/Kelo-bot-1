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
  ['bicycleModel()', 'bike.glb'], ['hotAirBalloonModel()', 'balloon.glb'], ['rowboatModel()', 'rowboat.glb']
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
  it('its oars hang on the drawn oars (they row with them), the grips follow them, the measured size is the model\'s', () => {
    const { ctx, warnings } = context();
    applyCab(ctx, 'rowboatModel()', 'rowboat.glb', false);
    const r = runInCtx(ctx, `(() => {
      const w = rowboatModel();
      vglbTick();
      w.userData.mini.scale.setScalar(1);             // full size, as js/vehicles.js buildVehicleMesh does
      w.updateMatrixWorld(true);
      const held = n => { let h = null; w.userData[n].children.forEach(c => { if (c.name === 'vglb:' + n) h = c; }); return h ? h.children.length : 0; };
      // what driving and parking measure (js/driving.js drvSize, js/machinepark.js parkBody): visible meshes
      const box = new THREE.Box3();
      w.traverse(o => { if (o.isMesh && o.visible && (!o.material || o.material.visible !== false)) box.expandByObject(o); });
      const s = box.getSize(new THREE.Vector3());
      let drawnLeft = 0; w.traverse(o => { if (o.isMesh && !o.userData.vglb && o.visible && o.material.visible !== false) drawnLeft++; });
      return { glb: w.userData.glbModel, oarL: held('oarL'), oarR: held('oarR'), on: w.userData.anchorOn || {}, size: [s.x, s.y, s.z], drawnLeft };
    })()`);
    assert.deepEqual(warnings, []);
    assert.equal(r.glb, 'rowboat.glb');
    assert.ok(r.oarL > 0 && r.oarR > 0, 'GLB oars hung on the drawn oars');
    assert.equal(r.on.grip_L.part, 'oarL');
    assert.equal(r.on.grip_R.part, 'oarR');
    assert.equal(r.drawnLeft, 0, 'every drawn mesh replaced');
    // the measured box is the GLB's (3.73 x 0.955 x 4.49 m, at 1.6 units a metre)
    const want = [3.732, 0.955, 4.489].map(v => v * 1.6);
    r.size.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.02, `measured ${v.toFixed(3)} u vs the model's ${want[i].toFixed(3)}`));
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

