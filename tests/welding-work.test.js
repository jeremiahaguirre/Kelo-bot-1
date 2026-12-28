'use strict';
// Welding at the 0.9 m table (js/welding.js, js/workshop.js). Jeremiah: "his hands are empty ... you should be able to
// see his progress". The test plates and bead sat at y 0.936, half a unit under the 1.44 table top (out of sight), the
// sculpture's parts popped in one by one at the back of the table out of his reach while a reach target pulled his
// hands off the gun, and the finished piece vanished from the table as a new copy appeared in his hands. Now: his hand
// travels (never jumps), what he holds follows his palm, the bead is laid on the piece and goes with it, grinding
// flattens it, the cut parts lie on the stock within his reach, and every rest he uses is within his arm from where he
// stands.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const THREE = require('../node_modules/three');

function setup() {
  const ctx = createGameContext(['js/workshop.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js'], { THREE, MAP_LAYOUT: { weld: { x: 10, z: 5 } } });
  runInCtx(ctx, `
    var WELD_STUDIO = { x: 10, z: 5 };
    var scene = new THREE.Scene();
    var studioGroup = new THREE.Group(); studioGroup.position.set(10, 0, 5); scene.add(studioGroup);
    var weldStudio = { group: studioGroup, gy: 0 };
    function getAnalyticalGroundHeight() { return 0; }
    var keloAnim = { dt: 1 / 60 };
    var keloGroup = new THREE.Group(); scene.add(keloGroup);
    var keloRightHand = new THREE.Group(); keloRightHand.userData.side = 1; keloGroup.add(keloRightHand);
    var keloLeftHand = new THREE.Group(); keloLeftHand.userData.side = -1; keloGroup.add(keloLeftHand);
    var KELO_PALM = 0.055;
  `);
  return ctx;
}

describe('welding at the 0.9 m table: the work is on the table and in his hands', () => {
  it('the joint, gun, clamp, grinder, stock and piece are on the table top (1.44), not under it', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `({ top: WELD_TOP, joint: WELD_JOINT.y, gun: WELD_GUN_REST.y, clamp: WELD_CLAMP_SPOT.y })`);
    assert.equal(r.top, 1.44);
    assert.ok(Math.abs(r.joint - (1.44 + 0.016)) < 1e-9, `joint ${r.joint}`);
    assert.equal(r.gun, 1.44);
    assert.ok(r.clamp > 1.35 && r.clamp < 1.45, `clamp ${r.clamp}`);
  });

  it('everything he takes or puts down is within his arm (0.44 m = 0.7 units, leaning 0.15) of where he stands', () => {
    const ctx = setup();
    const far = runInCtx(ctx, `
      const reach = (stand, x, z) => Math.hypot(WELD_SPOTS[stand].x - x, WELD_SPOTS[stand].z - z);
      ({ gunFromWeld: reach('weld', WELD_GUN_REST.x, WELD_GUN_REST.z), gunFromFit: reach('fit', WELD_GUN_REST.x, WELD_GUN_REST.z),
         grinder: Math.hypot(0.3, WELD_SPOTS.fit.z - 0.06 - WELD_GRINDER_REST.z - 0.11), can: Math.hypot(0.26, WELD_SPOTS.fit.z - WELD_CAN_REST.z), piece: reach('fit', WELD_PIECE_AT.x, WELD_PIECE_AT.z),
         joint: reach('weld', (WELD_JOINT.x0 + WELD_JOINT.x1) / 2, WELD_JOINT.z), pile: reach('pile', WELD_PILE.x, WELD_PILE.z) })`);
    for (const [k, d] of Object.entries(far)) assert.ok(d <= 0.85, `${k} ${d.toFixed(2)} units from his stand`);
    // (and he stands clear of the table's front edge, z 0.7)
    const z = runInCtx(ctx, `[WELD_SPOTS.fit.z, WELD_SPOTS.pile.z, WELD_SPOTS.weld.z]`);
    z.forEach(v => assert.ok(v >= 0.9, `stand z ${v}`));
  });

  it('he stands back from a seam near him: the grinder is in front of his body, and still in reach', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `[0.5, 0.8, 0.99].map(z => ({ z, gap: weldGrindStand(z) - (z + 0.11), stand: weldGrindStand(z) }))`);
    for (const q of r) assert.ok(q.gap > 0.35 && q.gap < 0.62, `seam ${q.z}: grinder ${q.gap.toFixed(2)} in front of him`);
    assert.ok(r[0].stand >= 1.06);
  });

  it('his hand travels to its target at hand speed: it never jumps there', () => {
    const ctx = setup();
    const steps = runInCtx(ctx, `
      const want = new THREE.Vector3(1, 1.5, 0.5), out = [];
      let prev = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 120; i++) {
        const h = weldHandStep('right', want, v => v.set(0, 1, 0));
        out.push(h.distanceTo(prev)); prev = h.clone();
      }
      ({ max: Math.max(...out), end: prev.distanceTo(want), speed: WELD_HAND_SPEED })`);
    assert.ok(steps.max <= steps.speed / 60 + 1e-9, `step ${steps.max}`);
    assert.ok(steps.end < 1e-6, `arrives: ${steps.end}`);
  });

  it('a held thing follows his palm, in a scaled piece too', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      const piece = new THREE.Group(); piece.scale.setScalar(0.35); piece.position.set(10, 1.44, 5.4); scene.add(piece);
      const part = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2)); part.position.set(1, 0.5, 0); piece.add(part);
      keloRightHand.position.set(10.4, 1.6, 5.4); scene.updateMatrixWorld(true);
      const h = weldGrab(part, 'right');
      const before = part.getWorldPosition(new THREE.Vector3()).sub(weldPalmWorld(new THREE.Vector3(), keloRightHand));
      keloRightHand.position.set(9.9, 1.7, 5.6); scene.updateMatrixWorld(true);
      weldHeldFollow(); scene.updateMatrixWorld(true);
      const after = part.getWorldPosition(new THREE.Vector3()).sub(weldPalmWorld(new THREE.Vector3(), keloRightHand));
      weldLetGo(part);
      ({ d: before.distanceTo(after), held: weldRig.held.length })`);
    assert.ok(r.d < 1e-6, `offset kept: ${r.d}`);
    assert.equal(r.held, 0);
  });

  it('he takes a tall part of the stock where he can reach it, not at its origin, and stands clear of the table for it', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      // a stool's leg: 1.18 tall, its origin at its upper end; and a flat plate, its origin in its middle
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.18), new THREE.MeshStandardMaterial()); leg.geometry.translate(0, -0.59, 0);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.3), new THREE.MeshStandardMaterial());
      const gy = weldStudio ? weldStudio.gy : 0, top = gy + WELD_TOP;
      leg.position.set(10.5, top + 0.05 + 1.18, 5.3); plate.position.set(10.78, top + 0.06, 5.3); scene.add(leg); scene.add(plate);
      const a = weldStockGrip(leg), b = weldStockGrip(plate);
      ({ leg: [a.x, a.y - top, a.z], plate: [b.x, b.y - top, b.z], stand: WELD_SPOTS.pile.z })`);
    assert.ok(Math.abs(r.leg[0] - 10.5) < 1e-6 && r.leg[1] > 0.1 && r.leg[1] <= 0.5 + 1e-6 && Math.abs(r.leg[2] - 5.33) < 0.002, `the leg's grip: ${r.leg}`);
    assert.ok(Math.abs(r.plate[1] - 0.1) < 1e-6 && Math.abs(r.plate[2] - 5.3) < 1e-6, `the plate's grip: ${r.plate}`);
    assert.ok(r.stand >= 1.1, `he leans over the table's edge (z 0.7), his trunk 0.29 thick to the front: ${r.stand}`);
  });

  it('a part turned as it is set down turns about his hand', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const part = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1), new THREE.MeshStandardMaterial()); part.position.set(10.4, 2.4, 5.3); scene.add(part);
      keloRightHand.position.set(10.4, 1.8, 5.4); scene.updateMatrixWorld(true);
      const h = weldGrab(part, 'right'), palm = weldPalmWorld(new THREE.Vector3(), keloRightHand), own = part.worldToLocal(palm.clone());
      const home = new THREE.Vector3(10, 1.6, 5.5), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 2); let want = null;
      weldReach = async f => { for (let i = 0; i < 400 && Math.abs(part.quaternion.dot(q)) < 1 - 1e-9; i++) { h.turn(part); await new Promise(r => setTimeout(r, 10)); } h.turn(part); want = f(new THREE.Vector3()); };
      keloNextFrame = async () => {};
      await weldSetDown(h, home, 1, q);
      scene.updateMatrixWorld(true);
      return { gap: part.localToWorld(own).distanceTo(want), home: part.position.distanceTo(home) };
    })()`);
    assert.ok(r.gap < 1e-4, `his hand is ${r.gap} from where he held it`);
    assert.ok(r.home < 1e-6);
  });

  it('the bead is laid on the piece and goes with it; grinding knocks it flush', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      weldRig.bead = { ripples: [], MAXB: 140 }; weldRig.spatter = { dots: [{ x: 10.02, y: 1.46, z: 5.6 }], MAXS: 70 };
      const plates = new THREE.Group(); plates.position.set(10, 1.45, 5.6); scene.add(plates); scene.updateMatrixWorld(true);
      weldRig.beadFrame = plates;
      addWeldRipple(10.01, 5.6, 1, 1.456);
      plates.position.set(10.6, 1.5, 5.3); scene.updateMatrixWorld(true);
      const p = weldRipplePos(weldRig.bead.ripples[0], new THREE.Vector3());
      grindWeldRipples(p, 0.03, 0.5); grindWeldRipples(p, 0.03, 0.6);
      ({ p: [p.x, p.y, p.z], ground: weldRig.bead.ripples[0].ground, spatter: weldRig.spatter.dots.length })`);
    assert.equal(JSON.stringify(r.p.map(v => +v.toFixed(3))), JSON.stringify([10.61, 1.506, 5.3]));
    assert.equal(r.ground, 1);
    assert.equal(r.spatter, 1);   // (spatter far from the grinder stays)
  });

  it('a sculpture\'s parts lie cut on the stock within reach, the first part on top, each light enough to lift', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `
      var wsGroup = null;
      function buildCreationGroup(c) {
        const g = new THREE.Group();
        c.parts.forEach(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(p.sx, p.sy, p.sz), new THREE.MeshStandardMaterial()); m.position.set(0, p.y, 0); g.add(m); });
        return g;
      }
      showBenchWorkpiece({ title: 'T', parts: [{ sx: 0.9, sy: 0.25, sz: 0.9, y: 0.12 }, { sx: 0.25, sy: 1.4, sz: 0.25, y: 0.95 }, { sx: 0.8, sy: 0.4, sz: 0.2, y: 1.8 }, { sx: 0.35, sy: 0.35, sz: 0.35, y: 2.35 }] });
      const parts = benchWorkpiece.userData.weldParts;
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const at = parts.map(m => { box.setFromObject(m); return { x: (box.min.x + box.max.x) / 2 - 10, z: (box.min.z + box.max.z) / 2 - 5, bottom: box.min.y, top: box.max.y }; });
      ({ at, kg: benchWorkpiece.userData.kgEach, homes: parts.map(m => m.userData.home.p.y) })`);
    assert.equal(JSON.stringify(r.homes), JSON.stringify([0.12, 0.95, 1.8, 2.35]));   // bottom to top
    r.at.forEach(a => {
      assert.ok(a.bottom >= 1.44 - 1e-6, `on the table: ${a.bottom}`);
      assert.ok(Math.hypot(a.x - 0.5, a.z - 0.3) < 0.01 || Math.hypot(a.x - 0.78, a.z - 0.3) < 0.01, `on a stack: ${a.x}, ${a.z}`);
    });
    // in each stack, the part used first lies above the ones used later
    const stackOf = a => (Math.abs(a.x - 0.5) < 0.01 ? 0 : 1);
    for (let i = 0; i < r.at.length; i++) for (let j = i + 1; j < r.at.length; j++) {
      if (stackOf(r.at[i]) === stackOf(r.at[j])) assert.ok(r.at[i].bottom > r.at[j].bottom, `part ${i} above part ${j}`);
    }
    r.kg.forEach(k => assert.ok(k > 0 && k < 23, `${k} kg`));
  });
});
