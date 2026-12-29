'use strict';
// Milling a board in the woodshop at real size (Jeremiah: "his hands are empty ... you should be able to see his
// progress"): the jointer, planer, table saw and mitre saw are Blender models (tools/blender/workshop/wood_milling.py,
// published sizes in the script), and js/woodshop.js woodMillPass sets the board (wood-board.glb) on each table,
// feeds it through with his hands on it (on the table saw his right hand on the push stick) and its stage follows.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..'), IN = 0.0254;
async function glb(name) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop', name + '.glb'));
  const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { scene: g.scene, THREE };
}
const FILES = { jointer: 'jointer', planer: 'planer', tablesaw: 'table-saw', mitresaw: 'mitre-saw' };
// table tops (m) from the specs in wood_milling.py
const TOP = { jointer: 32 * IN, planer: 34 * IN, tablesaw: 34 * IN, mitresaw: 36 * IN };

describe('woodshop milling machines are real-size Blender models', () => {
  for (const [key, file] of Object.entries(FILES)) it(`${file}: table at its published height, a moving part, feed and stand marks`, async () => {
    const { scene, THREE } = await glb(file);
    const a = scene.getObjectByName('mark_feed_a'), b = scene.getObjectByName('mark_feed_b');
    assert.ok(a && b && scene.getObjectByName('mark_stand'), 'marks');
    assert.ok(Math.abs(a.position.y - TOP[key]) < 0.001 && Math.abs(b.position.y - TOP[key]) < 0.001, `feed marks at ${a.position.y}`);
    assert.ok(scene.getObjectByName(key === 'jointer' ? 'cutterhead' : key === 'planer' ? 'feed_roller' : 'blade'), 'moving part');
    // (the table's top under the feed mark is the table height: a ray down from just above)
    // (a point of the table the board crosses: the outfeed table, the bed, left of the blade, a support arm)
    const at = { jointer: [-0.2, a.position.z + 0.03], planer: [0.42, a.position.z + 0.03], tablesaw: [-0.25, 0.1], mitresaw: [0.4, a.position.z + 0.03] }[key];
    const ray = new THREE.Raycaster(new THREE.Vector3(at[0], TOP[key] + 0.05, at[1]), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(scene, true).find(h => h.object.isMesh);
    assert.ok(hit && Math.abs(hit.point.y - TOP[key]) < 0.006, `table top under the board ${hit && hit.point.y.toFixed(3)} m (${hit && hit.object.name}), want ${TOP[key].toFixed(3)}`);
  });
  it('the table saw: 10 in blade, rip fence 3-1/2 in from it', async () => {
    const { scene, THREE } = await glb('table-saw');
    const s = new THREE.Box3().setFromObject(scene.getObjectByName('blade_disc')).getSize(new THREE.Vector3());
    assert.ok(Math.abs(s.y - 10 * IN) < 0.005, `blade ${s.y.toFixed(3)} m`);
    const f = new THREE.Box3().setFromObject(scene.getObjectByName('rip_fence'));
    assert.ok(Math.abs(f.min.x - (3.5 * IN + 0.0016)) < 0.001, `fence face ${f.min.x.toFixed(4)}`);
  });
});

describe('woodshop: a board fed through each machine with his hands on it', () => {
  it('on the table, from start to end of the pass, stage reached, both hands within his reach of where he stands', async () => {
    const THREE = await import('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
    const L = {};
    for (const [k, f] of Object.entries(FILES)) L[k] = (await glb(f)).scene;
    L.board = (await glb('wood-board')).scene;
    ctx.__L = L;
    runInCtx(ctx, `
      var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}, carriedObject = null, wsCycleRun = null, keloReachNow = null;
      function workshopState() { if (!state.workshop || typeof state.workshop !== 'object') state.workshop = {}; return state.workshop; }
      function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }
      function mmFinish(g, name, extra) { g.userData.machineModel = name; Object.assign(g.userData, extra || {}); return g; }
      function useWorkshopSupply() {} function machineSkill() {} function wsWhat(s) { return s; } function wsPick(a) { return a[0]; } function sawdust() {}
      var indoorTrip = { active: true, pose: null }, keloAnim = { yaw: 0 };
      function setKeloReach(fn) { keloReachNow = fn; } function clearKeloReach(fn) { if (!fn || keloReachNow === fn) keloReachNow = null; }
      async function keloHandoffSettled() {}
      function setCarriedObject(o, ms, opts) {
        if (o) { carriedObject = o; keloGroup.add(o); o.position.set(0, 1.0, 0.4); return; }
        const c = carriedObject; carriedObject = null;
        if (c && opts && opts.to) { scene.add(c); c.position.set(opts.to.x, opts.to.y, opts.to.z); c.quaternion.copy(keloGroup.quaternion); c.updateMatrixWorld(true); if (opts.placed) opts.placed(c); }
      }
      var smoothstep = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      var scene = new THREE.Scene(), keloGroup = new THREE.Group(); scene.add(keloGroup);
      var samples = [];
      async function machineStep(ctx, title, ms, anim) { for (let i = 0; i <= 20; i++) { anim && anim(i / 20, i * 0.3); if (ctx.sample) ctx.sample(); } }
    `);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/woodshop.js'), 'utf8'));
    runInCtx(ctx, `Object.keys(WOOD_MILL).forEach(k => { WOOD_GLB[WOOD_MILL[k].file] = { scene: this.__L[k] }; }); WOOD_GLB['wood-board.glb'] = { scene: this.__L.board };`);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const U = WOOD_U, out = {};
      const B = woodBoardMake();
      woodMillState().stage = 0;
      setCarriedObject(B.board);
      for (const key of ['jointer', 'planer', 'tablesaw', 'mitresaw']) {
        const def = WORKSHOP_MACHINES[key];
        woodMillLoaded(key, WOOD_GLB[WOOD_MILL[key].file].scene);
        const model = def.model(); model.position.set(def.at.x, 0, def.at.z); model.rotation.y = def.at.ry || 0; scene.add(model); model.updateMatrixWorld(true);
        keloGroup.position.set(def.stand.x, 0, def.stand.z);
        keloGroup.rotation.y = Math.PI + (def.at.ry || 0); keloGroup.updateMatrixWorld(true);
        const top = model.userData.feedA.getWorldPosition(new THREE.Vector3()).y;
        const s = { gapY: 0, reach: 0, reachK: 0, n: 0, start: null, end: null };
        // (his shoulders: 1.43 m up, 0.21 m each side of where he stands, his right at +x in his own frame; his arm 0.72 m)
        const sh = side => new THREE.Vector3(side * 0.2125 * U, 1.43 * U, 0).applyMatrix4(keloGroup.matrixWorld);
        // (the small Kelo, as in a live run: shoulders 1.02 m up, the same 0.21 m each side; his arm 0.46 m)
        const shK = side => new THREE.Vector3(side * 0.21 * U, 1.02 * U, 0).applyMatrix4(keloGroup.matrixWorld);
        const c = { model, board: B, say() {}, work() {}, face(x, z) { keloGroup.rotation.y = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); keloGroup.updateMatrixWorld(true); }, walk: async (x, z) => { keloGroup.position.set(x, 0, z); keloGroup.updateMatrixWorld(true); }, wait: async () => {}, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) { fn(i / 10, i * 0.1); if (c.sampling) c.sample(); } },
          sample() {
            B.board.updateMatrixWorld(true);
            const bb = new THREE.Box3().setFromObject(B.board, true);
            s.gapY = Math.max(s.gapY, Math.abs(bb.min.y - top) / U * 100);
            const p = keloReachNow && keloReachNow();
            const dd = (q, side, f) => (q ? q.distanceTo(f(side)) / U : 0);
            if (p) { const mk = Math.max(dd(p.l, -1, shK), dd(p.r, 1, shK)); if (mk > s.reachK) s.reachK = mk; }
            // (how far behind his shoulders a hand is sent, m: js/kelo-ik.js keeps hands 0.10 m behind at most)
            if (p) [p.l, p.r].forEach(q => { if (q) s.behind = Math.max(s.behind || 0, -keloGroup.worldToLocal(q.clone()).z / U); });
            if (p) { const m = Math.max(dd(p.l, -1, sh), dd(p.r, 1, sh)); if (m > s.reach) { s.reach = m; s.at = s.n + ':' + [p.l, p.r].filter(Boolean).map(q => keloGroup.worldToLocal(q.clone()).divideScalar(U).toArray().map(v => v.toFixed(2)).join(',')).join(' '); } }
            const ctr = bb.getCenter(new THREE.Vector3()); if (!s.start) s.start = ctr; s.end = ctr; s.n++;
          } };
        // (squared up before the pass: how far from square to the machine the board swings, degrees)
        const an = c.animate; let swing = 0, fed = false; c.animate = (ms, fn) => an(ms, (k, t) => { fn(k, t); if (!fed && B.board.parent === model.userData.glb) { const x = new THREE.Vector3(1, 0, 0).applyQuaternion(B.board.quaternion); swing = Math.max(swing, Math.abs(Math.atan2(x.z, Math.abs(x.x))) * 180 / Math.PI); } });
        c.sampling = false; const ms0 = machineStep; machineStep = async (cc, t, ms, anim, sp) => { fed = true; c.sampling = true; await ms0(cc, t, ms, anim, sp); };
        await woodMillPass(c, key, key, 1000, null); machineStep = ms0;
        out[key] = { swing: +swing.toFixed(1), gapCm: +s.gapY.toFixed(2), reachM: +s.reach.toFixed(3), reachKidM: +s.reachK.toFixed(3), behindM: +(s.behind || 0).toFixed(3), movedM: +(s.start.distanceTo(s.end) / U).toFixed(3), at: s.at, n: s.n, stage: woodMillState().stage, carried: carriedObject === B.board,
          push: key === 'tablesaw' ? Boolean(model.userData.push && model.userData.push.parent === model.userData.glb && Math.abs(model.userData.push.position.z - WOOD_PUSH_HOME.z) < 1e-6) : null };
      }
      return JSON.stringify(out);
    })()`));
    console.log('# MILL', JSON.stringify(r));
    const want = { jointer: 1, planer: 2, tablesaw: 3, mitresaw: 4 };
    for (const [k, v] of Object.entries(r)) {
      assert.equal(v.stage, want[k], `${k} stage`);
      assert.ok(v.gapCm < 1.5, `${k}: board ${v.gapCm} cm off the table (the rough board's cup and twist are 0.7 cm)`);
      // (the table saw too: he walks on beside the board and finishes the rip with the push stick's handle over its
      // heel; its last 2-4 cm at the front rail he leans in for, js/kelo-ik.js, as for a held tool; was 1.26 m)
      assert.ok(v.reachM <= (k === 'tablesaw' ? 0.76 : 0.72), `${k}: a hand ${v.reachM} m from its shoulder (arm 0.72 m)`);
      // (the small Kelo, the one the game shows unless the adult is turned on: arm 0.44 m, and he leans in from the
      // hips for the last few cm, js/kelo-ik.js; the adult's hand points at the board's ends were 0.51-0.59 m)
      assert.ok(v.reachKidM <= 0.51, `${k}: the small Kelo's hand ${v.reachKidM} m from its shoulder`);
      assert.ok(v.behindM <= 0.08, `${k}: a hand sent ${v.behindM} m behind his shoulders`);
      assert.equal(v.carried, true, `${k}: back in his hands`);
      if (k !== 'tablesaw') assert.ok(v.swing < 5, `${k}: the board swung ${v.swing} degrees as it was squared up, one end through his trunk`);
    }
    assert.ok(r.jointer.movedM > 0.7 && r.planer.movedM > 0.9 && r.tablesaw.movedM > 0.3, 'fed through');
    assert.equal(r.tablesaw.push, true, 'the push stick laid back on the saw');
  });
});

describe('woodshop: the mitre saw and the planer keep out of his face', () => {
  it('the saw comes down through the board, not up; he stands beside its arm and in front of the planer\'s head', async () => {
    const THREE = await import('three'), saw = (await glb('mitre-saw')).scene, plane = (await glb('planer')).scene;
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
    runInCtx(ctx, `var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}; function workshopState() { return {}; } function registerWorkshopMachine(d) { WORKSHOP_MACHINES[d.key] = d; return d; } var smoothstep = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };`);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/woodshop.js'), 'utf8'));
    const arm = saw.getObjectByName('arm'), disc = saw.getObjectByName('blade_disc'), top = saw.getObjectByName('mark_feed_a').position.y, HEAD = 0.26;   // (Classic's head, metres to the side)
    const low = k => { arm.rotation.x = runInCtx(ctx, `woodMitreArm(${k})`); saw.updateMatrixWorld(true); return new THREE.Box3().setFromObject(disc, true).min.y; };
    assert.ok(low(0) > top + 0.02 && low(0.3) > top + 0.08, `up while the board goes under it: ${low(0)}, ${low(0.3)}`);
    assert.ok(low(0.63) < top - 0.005 && low(0.63) > top - 0.05, `through the board and into its slot: ${low(0.63) - top}`);
    let side = 0; for (let k = 0; k <= 1; k += 0.05) { low(k); ['blade_guard', 'arm_rails', 'handle', 'blade_disc'].forEach(n => { side = Math.min(side, new THREE.Box3().setFromObject(saw.getObjectByName(n), true).min.x); }); }
    assert.ok(saw.getObjectByName('mark_stand').position.x + HEAD < side, 'his head beside the arm');
    const T = runInCtx(ctx, 'WOOD_MILL.planer.through'), body = new THREE.Box3().setFromObject(plane.getObjectByName('body'), true);
    assert.ok(T.clear - HEAD > body.max.z + 0.1, `past the planer's head: ${T.clear - HEAD - body.max.z} m`);
  });
});

describe('woodshop milling: old saves', () => {
  it('a save without workshopState().woodshop, or with a bad stage, loads with the board rough (stage 0)', async () => {
    const THREE = await import('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
    runInCtx(ctx, `
      var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {};
      function workshopState() { if (!state.workshop || typeof state.workshop !== 'object') state.workshop = {}; return state.workshop; }
      function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }
    `);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/woodshop.js'), 'utf8'));
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify([undefined, null, 7, { stage: 'x' }, { stage: NaN }, { stage: 9 }, { stage: 2 }].map(v => {
      state.workshop = { known: {}, made: [] };
      if (v !== undefined) state.workshop.woodshop = v;
      const st = woodMillState(); return [st.stage, woodBoardDims(st.stage).L > 0];
    }))`));
    assert.deepEqual(r, [[0, true], [0, true], [0, true], [0, true], [0, true], [4, true], [2, true]]);
  });
});
