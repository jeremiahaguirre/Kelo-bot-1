'use strict';

// The GM-2-5AX's pillar jib crane in the north building (js/workshopnorth.js buildNorthJib, NORTH_JIB; the model
// assets/models/workshop/pillar_jib.glb). Measured on the real built building (three.js, the whole game bundle):
//   - it is drawn at its spot on floor 1, parked with its arm pointing south over the P/D strip (nothing under it);
//   - its pillar is a collider for his walk and for the forklift (world obstacles, flWorldObstacles,
//     northFloorObstacles(1)), from the model's base__pillar_solid bounds once the model is in;
//   - it moves only while he holds its radio remote, never on a build or job flag; every travel is held to its end
//     stops (trolley 0.75-4.75 m, the slew short of the column behind the GM-2-5AX, the hook above the floor), and at
//     every end stop the arm stays inside the walls, under deck 2 and over the GM-2-5AX.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..');

const { loadReal } = require('./north-real');

async function glbScene() {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop/pillar_jib.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return (await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej))).scene;
}

// Where every moving part of the jib is (world, mm)
const SNAP = `JSON.stringify((() => { const out = []; northJibRig.root.updateMatrixWorld(true);
  northJibRig.root.traverse(o => { if (o.isMesh) { const p = o.getWorldPosition(new THREE.Vector3()); out.push([p.x, p.y, p.z].map(v => Math.round(v * 1000))); } }); return out; })())`;

describe('the pillar jib crane, drawn', () => {
  it('stands at its spot on floor 1, parked pointing south, its pillar a collider for him and the forklift', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const rig = northJibRig, B = NORTH_BUILDING, J = NORTH_JIB, g = wnBuilt.north;
      if (!rig) return { none: true };
      rig.root.updateMatrixWorld(true);
      const p = rig.root.getWorldPosition(new THREE.Vector3()), hook = rig.hook.getWorldPosition(new THREE.Vector3());
      const col = worldObstacles.filter(o => o.northJib), fl = flWorldObstacles({ id: 'x' }).filter(o => o.northJib), f1 = northFloorObstacles(1).filter(o => o.northJib);
      return { p: [p.x - g.position.x, p.y - g.position.y, p.z - g.position.z], J, floor: B.floors[0], hook: [hook.x - p.x, hook.z - p.z],
        col: col.map(c => [c.x - g.position.x, c.z - g.position.z, c.hw, c.hd]), fl: fl.length, f1: f1.length,
        holder: Boolean(rig.remote && rig.remote.holder && rig.remote.parked), stand: rig.remote && rig.remote.stand,
        standFree: rig.remote ? !worldObstacles.some(o => o.hw !== undefined ? Math.abs(o.x - g.position.x - rig.remote.stand.x) < o.hw + 0.25 && Math.abs(o.z - g.position.z - rig.remote.stand.z) < o.hd + 0.25 : Math.hypot(o.x - g.position.x - rig.remote.stand.x, o.z - g.position.z - rig.remote.stand.z) < o.r + 0.25) : false };
    })())`));
    assert.ok(!r.none, 'the jib is built with the north building');
    assert.ok(Math.abs(r.p[0] - r.J.x) < 1e-6 && Math.abs(r.p[2] - r.J.z) < 1e-6 && Math.abs(r.p[1] - r.floor) < 1e-6, 'at NORTH_JIB on floor 1: ' + r.p);
    assert.ok(r.hook[1] > 1.0 && Math.abs(r.hook[0]) < 1e-3, 'the arm parked pointing south (+z): hook at ' + r.hook);
    assert.equal(r.col.length, 1, 'one pillar collider in the world');
    const [cx, cz, hw, hd] = r.col[0];
    assert.ok(Math.abs(cx - r.J.x) < 1e-6 && Math.abs(cz - r.J.z) < 1e-6 && Math.abs(hw - 0.72) < 0.01 && Math.abs(hd - 0.72) < 0.01, 'the base plate square, 0.9 m: ' + r.col[0]);
    assert.equal(r.fl, 1, 'the forklift sees it (flWorldObstacles)');
    assert.equal(r.f1, 1, 'and northFloorObstacles(1) has it');
    assert.ok(r.holder, 'its remote is parked in a holder on the pillar');
    assert.ok(r.standFree, 'he can stand at the holder: ' + JSON.stringify(r.stand));
  });

  it('the model takes the drawn parts\' place; the collider then comes from base__pillar_solid', async () => {
    const { ctx, run } = loadReal();
    ctx.__glb = await glbScene();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const rig = northJibRig; northJibApplyGlb(rig, __glb);
      const c = worldObstacles.filter(o => o.northJib), names = ['jib_arm', 'jib_trolley', 'jib_hook'].map(n => rig[n.slice(4)].name);
      return { glb: rig.glb, n: c.length, hw: c[0] && c[0].hw, hd: c[0] && c[0].hd, names, base: rig.base.name, ropes: (() => { let v = 0; rig.hook.traverse(o => { if (/^rope/.test(o.name) && o.visible) v++; }); return v; })() };
    })())`));
    assert.ok(r.glb, 'model applied');
    assert.deepEqual(r.names, ['jib_arm', 'jib_trolley', 'jib_hook']);
    assert.equal(r.base, 'base__pillar_solid');
    assert.equal(r.n, 1);
    assert.ok(Math.abs(r.hw - 0.72) < 0.01 && Math.abs(r.hd - 0.72) < 0.01, `from the model's bounds: ${r.hw} x ${r.hd}`);
    assert.equal(r.ropes, 0, 'its fixed-length ropes hidden: the game draws the one that stretches');
  });
});

describe('the pillar jib crane: still unless Kelo works it with the remote', () => {
  it('no move while he builds or runs a job, nor with no remote in his hands', async () => {
    const { ctx, run } = loadReal();
    const before = run(SNAP);
    run(`state.isBuilding = true; workshopJobRunning = { key: 'taurus', at: 0 }; makerJob = { id: 'x' };`);
    for (const t of [1000, 5000, 30000]) { ctx.__setNow(t); run(`wsFrameHooks.forEach(h => h.fn());`); }
    assert.equal(run(SNAP), before, 'it stayed exactly where it was');
    const moved = await run(`(async () => { wsAnimate = async (ms, fn) => { for (let k = 0; k <= 1; k += 0.25) fn(k, k * ms / 1000); };
      return northJibMove(northJibRig, { a: 0, r: 4.75, d: 2.77 }); })()`);
    assert.equal(moved, false, 'refused with no remote in his hands');
    assert.equal(run(SNAP), before, 'and nothing moved');
  });

  it('every end stop: trolley 0.75-4.75 m, slew short of the column, hook above the floor; the arm inside the walls, under deck 2, over the GM-2-5AX', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const rig = northJibRig, B = NORTH_BUILDING, g = wnBuilt.north, L = NORTH_JIB_LIM, bad = [];
      g.updateMatrixWorld(true);
      const local = obj => { const b = new THREE.Box3(), w = new THREE.Box3(); obj.updateMatrixWorld(true);
        obj.traverse(o => { if (!o.isMesh || !o.visible) return; w.setFromObject(o);
          for (const x of [w.min.x, w.max.x]) for (const y of [w.min.y, w.max.y]) for (const z of [w.min.z, w.max.z]) b.expandByPoint(g.worldToLocal(new THREE.Vector3(x, y, z))); });
        return b; };
      const deck2 = B.floors[1] - 0.3, gm = WORKSHOP_MACHINES.taurus, gmTop = B.floors[0] + gm.size.h;
      const angles = [L.a[0], L.a[1], NORTH_JIB_PARK.a]; for (let d = -170; d <= 85; d += 5) angles.push(d * Math.PI / 180);
      let n = 0;
      for (const a of angles) for (const rr of L.r) for (const d of L.d) {
        rig.pose = { a, r: rr, d }; northJibApply(rig);
        const arm = local(rig.arm), hook = local(rig.hook), tag = 'a' + (a * 180 / Math.PI).toFixed(0) + ' r' + rr + ' d' + d;
        if (arm.min.x < -B.w / 2 + 0.3 || arm.max.x > B.w / 2 - 0.3 || arm.min.z < -B.d / 2 + 0.3 || arm.max.z > B.d / 2 - 0.3) bad.push(tag + ': arm past a wall');
        if (arm.max.y > deck2 - 0.05) bad.push(tag + ': arm ' + arm.max.y.toFixed(2) + ' into deck 2 ' + deck2);
        if (hook.min.y < B.floors[0] + 0.05) bad.push(tag + ': hook ' + hook.min.y.toFixed(3) + ' below the floor');
        const beamBottom = B.floors[0] + NORTH_JIB.m.armBottom * 1.6;
        if (beamBottom < gmTop + 0.1) bad.push(tag + ': arm not over the GM-2-5AX');
        // the columns (0.36 square, floor to deck): the arm's beam box against each
        northBuildingColumns().forEach(([cx, cz]) => { if (cx + 0.18 > arm.min.x && cx - 0.18 < arm.max.x && cz + 0.18 > arm.min.z && cz - 0.18 < arm.max.z) {
          // (a box test of a turned arm is too coarse: check points along the arm's centre line)
          for (let s = 0; s <= NORTH_JIB.m.jib * 1.6; s += 0.05) { const x = NORTH_JIB.x + Math.cos(a) * s, z = NORTH_JIB.z - Math.sin(a) * s;
            if (Math.abs(x - cx) < 0.18 + 0.24 && Math.abs(z - cz) < 0.18 + 0.24) { bad.push(tag + ': arm meets the column at ' + cx + ',' + cz); break; } } } });
        // the Haas VS-1 (taller than the arm): the arm's and the hoist's half width, 0.38, kept off its footprint
        const v = WORKSHOP_MACHINES.haasvs1, hw = v.size.d / 2, hd = v.size.w / 2;
        for (let s = 0; s <= NORTH_JIB.m.jib * 1.6; s += 0.05) { const x = NORTH_JIB.x + Math.cos(a) * s, z = NORTH_JIB.z - Math.sin(a) * s;
          if (Math.hypot(Math.max(Math.abs(x - v.at.x) - hw, 0), Math.max(Math.abs(z - v.at.z) - hd, 0)) < 0.38) { bad.push(tag + ': arm meets the VS-1'); break; } }
        n++;
      }
      const c = northJibClamp({ a: 99, r: 99, d: 99 }), c2 = northJibClamp({ a: -99, r: -99, d: -99 });
      if (c.a !== L.a[1] || c.r !== 4.75 || c.d !== L.d[1] || c2.a !== L.a[0] || c2.r !== 0.75 || c2.d !== L.d[0]) bad.push('travel not held at its end stops');
      rig.pose = { ...rig.park }; northJibApply(rig);
      return { bad: [...new Set(bad)].slice(0, 12), n };
    })())`));
    assert.deepEqual(r.bad, [], r.bad.join('\n'));
    assert.equal(r.n, 4 * 55, 'poses checked: ' + r.n);
  });

  it('with the remote in his hands it travels and parks; back in the holder it stays', async () => {
    const { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      wsAnimate = async (ms, fn) => { for (let k = 0; k <= 1; k += 0.125) fn(k, k * ms / 1000); };
      const rig = northJibRig;
      await wsCraneTakeRemote(rig);
      const op = rig.operator;
      const ok1 = await northJibMove(rig, { a: -2.2, r: 4.0, d: 1.5 });
      const p1 = { ...rig.pose };
      const ok2 = await northJibMove(rig, { ...rig.park });
      await wsCraneReturnRemote(rig);
      const ok3 = await northJibMove(rig, { r: 4.75 });
      return JSON.stringify({ op, ok1, p1, ok2, ok3, end: rig.pose, parkedShown: rig.remote.parked.visible });
    })()`));
    assert.equal(r.op, 'kelo');
    assert.ok(r.ok1 && Math.abs(r.p1.a + 2.2) < 1e-6 && Math.abs(r.p1.r - 4) < 1e-6 && Math.abs(r.p1.d - 1.5) < 1e-6, JSON.stringify(r.p1));
    assert.ok(r.ok2);
    assert.equal(r.ok3, false, 'after he puts the remote back it does not move');
    assert.deepEqual(r.end, { a: -Math.PI / 2, r: 0.75, d: 0.25 });
    assert.ok(r.parkedShown, 'the remote is back in its holder');
  });
});
