'use strict';

// The glass studio worked by hand (Jeremiah, 2026-12-21: "his hands are empty ... you should be able to see his
// progress", every workshop machine including glass blowing). js/glassstudio.js:
//   - his tools are real-size Blender models (tools/blender/workshop/glass_tools.py -> assets/models/workshop/glass-tools.glb):
//     a 4 ft blowpipe and punty, jacks, a paddle and a wet block, each with a grip and a tip mark
//   - the whole job, stop by stop: the blowpipe taken out of the pipe warmer, the gather on its head in the furnace, rolled on
//     the marver, blocked, blown, reheated, shaped with the jacks and the paddle (taken off the bench tray and put back),
//     laid on the bench, the punty fetched and put on the base, cracked off, the lip opened, set in the annealer, the punty
//     and the blowpipe put back in the warmer, and the piece lifted out
//   - every frame something is in his hands, each hand's target is on it (on the rod's line, or on the tool's grip or the
//     lid's handle) and within his arm's reach from his shoulder; the rod's working end is where the work is
//   - the piece grows from a thin coat on the pipe to the real-size piece, never appearing at full size
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
// (js/kelo-ik.js' own measure of how far a palm is from what he holds: these sandboxes stand his body in without that file)
const palmOff = palm => { const s = fs.readFileSync(path.join(ROOT, 'js/kelo-ik.js'), 'utf8'), i = s.indexOf('const _poP'); return `var KELO_PALM = ${palm};\n` + s.slice(i, s.indexOf('\n    }', i) + 6).replace('const _poP', 'var _poP'); };

async function glb(name) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop', name + '.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { scene: g.scene, THREE };
}
function size(THREE, o) {
  const b = new THREE.Box3();
  o.updateMatrixWorld(true);
  o.traverse(m => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
  return b.getSize(new THREE.Vector3());
}

// js/glassstudio.js with the Workshop stood in: the stations are bare groups where the studio puts them, he walks
// and turns at once, a step's animation runs through in 20 frames, and each frame the hands' targets are measured
async function studio() {
  const { scene: tools, THREE } = await glb('glass-tools');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
  ctx.__tools = tools;
  runInCtx(ctx, `
    var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}, used = [], said = [], carried = [], clock = 0;
    var performance = { now: () => clock };
    function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }
    function useWorkshopSupply(k) { used.push(k); } function machineSkill() {} function addMadeThing(n) { said.push('made ' + n); }
    function museumCarryLater() {} function wsWhat(s) { return s; } function wsPick(a) { return a[0]; }
    function wsGlowSet() {} function wsSpray() {} function wsClearSpray() {} function keloAction() { return true; }
    var KELO_EYE_Y = 1.9, indoorTrip = { active: true, pose: null }, keloReachNow = null;
    function setKeloReach(fn) { keloReachNow = fn; } function clearKeloReach(fn) { if (!fn || keloReachNow === fn) keloReachNow = null; }
    function setCarriedObject(o, ms, opts) { carried.push({ o, from: opts && opts.from }); if (opts && opts.from) opts.from.visible = false; }
    var WOOD_GLB = { 'glass-tools.glb': { scene: this.__tools } };
    function woodGlb(f) { return WOOD_GLB[f] || { scene: null, failed: true }; }
    function woodGlbClone(src) { return src.clone(true); }
    function woodEachFrame() { return () => {}; }
    async function woodTurnedRound() { return true; }
    var scene = new THREE.Scene(), wsGroup = new THREE.Group(), wsFloor3 = new THREE.Group();
    scene.add(wsGroup); wsGroup.add(wsFloor3);
    function wsFloorY() { return 0; }
    var keloGroup = new THREE.Group(); scene.add(keloGroup);
    var models = {};
    function workshopModel(k) {
      if (models[k]) return models[k];
      const def = WORKSHOP_MACHINES[k], m = new THREE.Group();
      m.position.set(def.at.x, 0, def.at.z); m.rotation.y = def.at.ry || 0; m.scale.setScalar(def.scaleU || 1); m.userData.machineModel = k;
      if (k === 'annealer') { m.userData.lid = new THREE.Group(); m.userData.lid.position.set(0, 0.88, -0.45); m.add(m.userData.lid); m.userData.inside = {}; }
      if (k === 'glassfurnace') { m.userData.door = new THREE.Group(); m.add(m.userData.door); }
      wsFloor3.add(m); models[k] = m;
      if (def.onBuilt) def.onBuilt(m);
      return m;
    }
    // each frame: every hand target on something he holds, and how far it is from his shoulder
    var worst = { by: {}, off: 0, offAt: '', arm: 0, armAt: '', frames: 0, empty: 0, title: '' };
    function sample(title) {
      scene.updateMatrixWorld(true);
      const h = keloReachNow ? keloReachNow() : null;
      if (!h) return;
      worst.frames++;
      if (worst.first === undefined) wsFloor3.traverse(o => { if (o.name === 'glass_piece') { o.geometry.computeBoundingBox(); worst.first = +o.geometry.boundingBox.max.y.toFixed(3); } });
      const held = [];
      wsFloor3.traverse(o => { if (o.userData && o.userData.glassTool && o.userData.inHands) held.push(o); });
      for (const [side, p] of [['L', h.l], ['R', h.r]]) {
        if (!p) continue;
        // (his free hand coming down to his side after the annealer's lid: on nothing, by design)
        const q = keloGroup.worldToLocal(p.clone());
        if (side === 'R' && Math.hypot(q.x - 0.4, q.y - 0.98, q.z - 0.15) < 0.001) { worst.rests = (worst.rests || 0) + 1; continue; }
        // on a held tool's line (its axis), or on the annealer's lid handle
        let off = Infinity;
        for (const t of held) {
          const a = new THREE.Vector3().setFromMatrixPosition(t.matrixWorld), d = new THREE.Vector3(1, 0, 0).transformDirection(t.matrixWorld);
          const s = Math.max(0, Math.min(t.userData.len, p.clone().sub(a).dot(d)));
          off = Math.min(off, p.distanceTo(a.addScaledVector(d, s)));
        }
        const lid = models.annealer && models.annealer.userData.lid;
        if (lid) off = Math.min(off, p.distanceTo(lid.localToWorld(new THREE.Vector3(0, 0.07, 0.9))));
        if (off > worst.off) { worst.off = off; worst.offAt = title + ' ' + side; }
        const sh = keloGroup.localToWorld(new THREE.Vector3(side === 'L' ? -0.33 : 0.33, 1.66 - (indoorTrip.crouchTarget || 0), 0));   // (knees bent for something low)
        const arm = p.distanceTo(sh);
        if (arm > worst.arm) { worst.arm = arm; worst.armAt = title + ' ' + side; }
        const key = (said[said.length - 1] || '') + ' / ' + title + ' ' + side;
        worst.by[key] = Math.max(worst.by[key] || 0, +arm.toFixed(2));
      }
    }
    async function machineStep(ctx, title, ms, anim) {
      said.push(title); ctx.work();
      for (let i = 0; i <= 20; i++) { clock += ms / 20; anim(i / 20, clock / 1000); sample(title); }
    }
    function stepCtx(def, model) {
      return { def, model,
        say: t => said.push(t), work: () => {}, reach: () => {}, idle: () => {},
        wait: async ms => { clock += ms; sample('wait'); },
        animate: async (ms, fn) => { for (let i = 1; i <= 10; i++) { clock += ms / 10; fn(i / 10, clock / 1000); sample('move'); } },
        face: (x, z) => { keloGroup.rotation.y = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); keloGroup.updateMatrixWorld(true); },
        walk: async (x, z) => { keloGroup.position.set(x, 0, z); keloGroup.updateMatrixWorld(true); clock += 2000; sample('walk'); } };
    }
  `);
  runInCtx(ctx, `function workGloveWorn() { return null; } async function workGloveOn() { return false; } async function gloveDone() {}`);   // (js/workgloves.js: its own test)
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/glassstudio.js'), 'utf8'));
  return { ctx, THREE };
}

describe('glass studio: his hand tools are real-size Blender models', () => {
  it('a 4 ft blowpipe and punty, jacks, a paddle and a block, each with a grip and a tip', async () => {
    const { scene, THREE } = await glb('glass-tools');
    const want = { blowpipe: [1.22, 0.03], punty: [1.22, 0.02], jacks: [0.43, 0.07], paddle: [0.38, 0.11], block: [0.31, 0.11] };
    for (const [n, [len, thick]] of Object.entries(want)) {
      const t = scene.getObjectByName('glass_' + n);
      assert.ok(t, n);
      const s = size(THREE, t);
      assert.ok(Math.abs(s.x - len) < 0.006, `${n} is ${s.x.toFixed(3)} m long (want ${len})`);
      assert.ok(s.y <= thick && s.z <= thick, `${n} ${s.y.toFixed(3)} x ${s.z.toFixed(3)} m across`);
      for (const mk of ['grip', 'tip']) assert.ok(t.getObjectByName(`${n}_${mk}`), `${n}_${mk}`);
    }
  });
});

describe('glass studio: the job, done with his hands', () => {
  it('stop by stop the pipe and tools are in his hands, on them and in reach; all put back; the piece grows and is lifted out', async () => {
    const { ctx } = await studio();
    const out = await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.glassstudio, plan = def.plan({ make: 'vase' });
      const sizes = [];
      let piece = null;
      for (const st of plan.stops) {
        const sd = WORKSHOP_MACHINES[st.key], model = workshopModel(st.key);
        const at = st.stand || sd.stand || { x: sd.at.x, z: sd.at.z + 1 };
        keloGroup.position.set(at.x, 0, at.z);
        keloGroup.rotation.y = Math.atan2(sd.at.x - at.x, sd.at.z - at.z);
        keloGroup.updateMatrixWorld(true); clock += 2000; sample('walk');   // (what he holds came with him: posed as he walked)
        const r = await st.act(stepCtx(sd, model));
        if (r === false) return { failedAt: st.key, said };
        wsFloor3.traverse(o => { if (o.name === 'glass_piece') piece = o; });
        if (piece) { piece.geometry.computeBoundingBox(); sizes.push(+(piece.geometry.boundingBox.max.y).toFixed(3)); }
      }
      plan.finish();
      const parks = {};
      for (const [k, name] of [['pipewarmer', 'blowpipe'], ['pipewarmer', 'punty'], ['glasstools', 'jacks'], ['glasstools', 'paddle'], ['glasstools', 'block']]) {
        const t = models[k].userData.glassTools[name], pk = GLASS_PARKS[name];
        parks[name] = { home: t.parent === models[k], inHands: Boolean(t.userData.inHands), dist: +t.position.distanceTo(new THREE.Vector3(...pk.butt)).toFixed(4) };
      }
      return { said, used, worst, sizes, parks, carried: carried.map(c => ({ from: c.from && c.from.name })), reach: Boolean(keloReachNow) };
    })()`);
    assert.ok(!out.failedAt, `stopped at ${out.failedAt}: ${JSON.stringify(out.said)}`);
    // every step, in order
    for (const t of ['Taking a blowpipe out of the pipe warmer', 'Gathering molten glass from the crucible', 'Rolling the gather on the marver',
      'Shaping it in a wet wooden block', 'Blowing the first bubble', 'Reheating in the glory hole', 'Shaping at the bench with the jacks',
      'Flattening the base with the paddle', 'Taking a punty out of the pipe warmer', 'Transferring to the punty and cracking it off',
      'Reheating the lip on the punty', 'Opening the lip with the jacks', 'Annealing: 900 °F, slow cool']) assert.ok(out.said.includes(t), t);
    // his hands: on what he holds every frame, within his arm (0.36 + 0.32 + 0.055 units) of the shoulder
    assert.ok(out.worst.frames > 300, `${out.worst.frames} frames with his hands on something`);
    assert.ok(out.worst.off < 0.002, `a hand target ${(out.worst.off * 100).toFixed(1)} cm off what he holds (${out.worst.offAt})`);
    // (his arm is 0.70 units; up to 0.1 more is reached leaning in from the hips, up to 0.3 rad in
    // js/kelo-ik.js, which this stand-in body doesn't do: the live check measures his real hands there)
    assert.ok(out.worst.arm < 0.8, `a hand target ${out.worst.arm.toFixed(2)} units from his shoulder (${out.worst.armAt}) ${JSON.stringify(Object.entries(out.worst.by).filter(e => e[1] > 0.8))}`);
    // everything back where it lives, nothing left in his hands
    for (const [n, p] of Object.entries(out.parks)) assert.ok(p.home && !p.inHands && p.dist < 1e-3, `${n} put back: ${JSON.stringify(p)}`);
    assert.equal(out.reach, false, 'his hands are let go at the end');
    // the piece: from a thin coat to the real vase (about 24 cm = 0.24 m in its own frame), then lifted out of the annealer
    assert.ok(out.worst.first < 0.02, `first seen ${out.worst.first} m long on the pipe`);
    assert.ok(out.sizes.every((v, i) => !i || v >= out.sizes[i - 1] - 0.03), `it grows stop by stop: ${out.sizes}`);
    assert.ok(Math.abs(out.sizes[out.sizes.length - 1] - 0.24) < 0.01, `finished ${out.sizes[out.sizes.length - 1]} m tall`);
    assert.equal(JSON.stringify(out.carried), JSON.stringify([{ from: 'glass_piece' }]), 'lifted out of the annealer in his hands');
    assert.ok(out.used.includes('glassBatch') && out.used.includes('furnaceGas'), 'the glass and the gas are used');
  });
});

describe('glass studio: a reload in the middle of the jacks', () => {
  it('the pipe and its piece wait in the pipe warmer; he takes it out, reheats it and finishes; nothing vanishes', async () => {
    const { ctx } = await studio();
    const out = await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.glassstudio;
      const run = async (plan, from, to) => {
        for (let i = from; i < to; i++) {
          const st = plan.stops[i], sd = WORKSHOP_MACHINES[st.key], model = workshopModel(st.key);
          const at = st.stand || sd.stand || { x: sd.at.x, z: sd.at.z + 1 };
          keloGroup.position.set(at.x, 0, at.z); keloGroup.rotation.y = Math.atan2(sd.at.x - at.x, sd.at.z - at.z); keloGroup.updateMatrixWorld(true); clock += 2000; sample('walk');
          const r = await st.act(stepCtx(sd, model));
          if (r === false) return i;
        }
        return -1;
      };
      // up to the jacks, then the page reloads: the Workshop and the plan are made again, his hands empty
      const first = def.plan({ make: 'vase' });
      const jacks = first.stops.findIndex((s, i) => s.resumable);
      await run(first, 0, jacks);
      wsFloor3.clear(); for (const k of Object.keys(models)) delete models[k]; keloReachNow = null;
      const plan = def.plan({ make: 'vase' });
      // in the warmer before he comes back: the blowpipe with the piece on it (looked at when he says he takes it)
      let waiting = null;
      const sayWas = said.push.bind(said);
      said.push = t => { if (/back out of the pipe warmer/.test(t)) { const w = workshopModel('pipewarmer'), pipe = w.userData.glassTools.blowpipe;
        waiting = { home: pipe.parent === w, piece: pipe.children.some(o => o.name === 'glass_piece') }; } return sayWas(t); };
      // (js/machines.js wsCollectCycle: the saved cycle's own stop is carried on by that stop again)
      const stopAt = await run(plan, jacks, plan.stops.length);
      plan.finish();
      const parks = {};
      for (const [k, name] of [['pipewarmer', 'blowpipe'], ['pipewarmer', 'punty'], ['glasstools', 'jacks'], ['glasstools', 'paddle'], ['glasstools', 'block']]) {
        const t = models[k].userData.glassTools[name];
        parks[name] = t.parent === models[k] && !t.userData.inHands;
      }
      return { jacks, stopAt, waiting, said: said.slice(-30), parks, carried: carried.length, off: worst.off, arm: worst.arm, armAt: worst.armAt };
    })()`);
    assert.ok(out.jacks > 0, 'the jacks stop is resumable');
    assert.equal(JSON.stringify(out.waiting), JSON.stringify({ home: true, piece: true }), 'the pipe with its piece waits in the pipe warmer');
    assert.equal(out.stopAt, -1, `stopped at stop ${out.stopAt}: ${JSON.stringify(out.said)}`);
    for (const t of ['Reheating it after the break', 'Shaping at the bench with the jacks', 'Transferring to the punty and cracking it off', 'Annealing: 900 °F, slow cool']) assert.ok(out.said.includes(t), t);
    assert.ok(Object.values(out.parks).every(Boolean), `everything put back: ${JSON.stringify(out.parks)}`);
    assert.equal(out.carried, 1, 'the piece lifted out of the annealer');
    assert.ok(out.off < 0.002 && out.arm < 0.8, `hands on what he holds (${out.off}) and in reach (${out.arm.toFixed(2)} ${out.armAt})`);
  });

  // An old save (main b92cf8d's plan: the jacks were stop 5, at the glassbench; this plan has them at its resumable
  // glasstools stop): the half-done bench cycle is moved onto this plan's own stop for it when the plan is made
  // (js/machines.js wsCollectCycle makes the plan before it reads the cycle's stop), so the collect visit takes the
  // pipe and piece back out of the warmer and finishes the job
  it('an older save: the half-done bench cycle moves onto the jacks stop and the job finishes', async () => {
    const { ctx } = await studio();
    const out = await runInCtx(ctx, `(async () => {
      const w = { cycles: [{ id: 'cyc-old', key: 'glassstudio', alone: false, title: 'Shaping at the bench with the jacks', stopIdx: 5, stopKey: 'glassbench', durMs: 1000, doneMs: 300, job: { make: 'vase' } },
        { id: 'cyc-other', key: 'annealer', alone: true, title: 'Annealing', stopIdx: 5, stopKey: 'annealer' }] };
      globalThis.workshopState = () => w;
      const def = WORKSHOP_MACHINES.glassstudio, plan = def.plan({ make: 'vase' }), rec = w.cycles[0];
      const jacks = plan.stops.findIndex(s => s.resumable);
      const moved = { stopIdx: rec.stopIdx, stopKey: rec.stopKey, from: rec.movedFrom, other: [w.cycles[1].stopIdx, w.cycles[1].stopKey] };
      // the same plan made again (a second collect try): nothing changes
      def.plan({ make: 'vase' });
      moved.again = [rec.stopIdx, rec.stopKey];
      // the collect visit: the cycle's own stop, then the rest
      for (let i = rec.stopIdx; i < plan.stops.length; i++) {
        const st = plan.stops[i], sd = WORKSHOP_MACHINES[st.key], model = workshopModel(st.key);
        const at = st.stand || sd.stand || { x: sd.at.x, z: sd.at.z + 1 };
        keloGroup.position.set(at.x, 0, at.z); keloGroup.rotation.y = Math.atan2(sd.at.x - at.x, sd.at.z - at.z); keloGroup.updateMatrixWorld(true); clock += 2000;
        if ((await st.act(stepCtx(sd, model))) === false) { moved.stopAt = i; break; }
      }
      moved.said = said.slice();
      return { jacks, ...moved };
    })()`);
    assert.ok(out.jacks > 0);
    assert.equal(out.stopIdx, out.jacks, 'moved onto the resumable jacks stop');
    assert.equal(out.stopKey, 'glasstools');
    assert.equal(JSON.stringify(out.from), JSON.stringify({ stopIdx: 5, stopKey: 'glassbench' }));
    assert.equal(JSON.stringify(out.other), JSON.stringify([5, 'annealer']), 'another machine\'s cycle is left alone');
    assert.equal(JSON.stringify(out.again), JSON.stringify([out.jacks, 'glasstools']));
    assert.equal(out.stopAt, undefined, `stopped at ${out.stopAt}`);
    for (const t of ['Taking the blowpipe back out of the pipe warmer', 'Reheating it after the break', 'Shaping at the bench with the jacks', 'Annealing: 900 °F, slow cool']) assert.ok(out.said.includes(t), t);
  });
});

describe('glass studio: a hand going from one thing to another', () => {
  // Live at 60 fps (2026-12-21): off the wet block onto the pipe, onto the lid's handle, the target jumped there in one
  // frame and his hand after it (17-37 cm in a frame, up to 78 cm off the lid)
  it('travels there from where it is at a hand\'s pace, walking too, and the thing waits for it', async () => {
    const { ctx } = await studio();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      ${palmOff(0)} globalThis.KELO_PALM = 0; globalThis.keloPalmOff = keloPalmOff;
      globalThis.keloLeftHand = new THREE.Group(); globalThis.keloRightHand = new THREE.Group();
      keloGroup.add(keloLeftHand, keloRightHand); keloLeftHand.position.set(-0.33, 0.95, 0); keloRightHand.position.set(0.33, 0.95, 0);
      const R = glassRig(), pt = new THREE.Vector3(), out = { step: 0, on: [], arrive: 0 };
      const thing = (x, y, z) => ({ obj: { userData: { len: 0, grip: { getWorldPosition: o => o.set(x, y, z) } } }, hands: 'grip', side: 'R', pose: () => null, cur: { b: new THREE.Vector3(), d: new THREE.Vector3() } });
      // (as in the game: each frame his arm is first put back in its plain pose, then the IK reads R.hands() and puts the
      // hand on its target; js/kelo-ik.js keeps where that was)
      globalThis.keloIK = { reachWL: 0, reachWR: 0, reachPosL: new THREE.Vector3(), reachPosR: new THREE.Vector3() };
      const frames = (n, walk) => { for (let i = 0; i < n; i++) {
        clock += 16.7; if (walk) keloGroup.position.z += 0.03; keloGroup.updateMatrixWorld(true);
        const before = keloRightHand.getWorldPosition(new THREE.Vector3());
        keloRightHand.position.set(0.33, 0.95, 0); keloGroup.updateMatrixWorld(true);
        const t = R.hands();
        if (!t || !t.r) continue;
        keloIK.reachWR = 1; keloIK.reachPosR.copy(t.r);
        out.step = Math.max(out.step, before.distanceTo(t.r) / 1.6 * 100 );
        keloRightHand.position.copy(keloGroup.worldToLocal(pt.copy(t.r))); keloGroup.updateMatrixWorld(true);
      } };
      const a = thing(0.2, 1.3, 0.5), b = thing(-0.3, 0.9, 0.7);
      R.items.push(a); frames(3); out.on.push(R.on()); frames(80); out.on.push(R.on());
      out.offA = keloRightHand.getWorldPosition(pt).distanceTo(new THREE.Vector3(0.2, 1.3, 0.5));
      R.items = [b]; frames(3); out.on.push(R.on()); frames(80); out.on.push(R.on());
      R.items = [a]; frames(30, true); frames(80); out.on.push(R.on());
      return JSON.stringify(out);
    })()`));
    assert.ok(r.step < 4.5, `his hand's target moved ${r.step.toFixed(1)} cm in one frame`);
    assert.deepEqual(r.on, [false, true, false, true, true], 'on it only once he is there');
    assert.ok(r.offA < 1e-6, 'and exactly on it');
  });
});
