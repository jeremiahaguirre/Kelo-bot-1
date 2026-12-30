'use strict';

// The wood lathe at real size (Jeremiah, 2026-12-15: "his hands are empty and you can't see him working on the
// project, just the machine moving. You should be able to see his progress"). Blender models in
// assets/models/workshop/ (tools/blender/workshop/*.py), used by js/woodshop.js:
//   - the lathe is the size of a Powermatic 3520C (spindle 40-5/8 in = 1.032 m over the floor, 69-1/2 in long,
//     47 in high with the 4 in riser, so 43 in without), the gouge a 5/8 in bowl gouge (0.65 m)
//   - the walk circles round the lathe come from the model's bounds
//   - while he turns, the gouge lies on the tool rest with its tip on the bowl's surface, both grips within his
//     reach from where he stands, and its handle clear of his body
//   - the bowl's stages (blank, trued, shaped, hollowed) follow the job's progress and are saved: a rebuilt lathe
//     (a reload) shows the same bowl, and a bowl left half done is carried on without a new blank
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const IN = 0.0254;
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
function box(THREE, o, skip) {
  const b = new THREE.Box3();
  o.updateMatrixWorld(true);
  o.traverse(m => {
    if (!m.isMesh || (skip && skip(m))) return;
    const p = m.geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
  });
  return b;
}

// js/woodshop.js with the Workshop's machine registry and job helpers stood in
async function shop() {
  const { scene: lathe, THREE } = await glb('wood-lathe');
  const { scene: gouge } = await glb('bowl-gouge');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
  runInCtx(ctx, `
    var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}, used = [], said = [], carried = [];
    function workshopState() { if (!state.workshop || typeof state.workshop !== 'object') state.workshop = {}; return state.workshop; }
    function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }
    function mmFinish(g, name, extra) { g.userData.machineModel = name; Object.assign(g.userData, extra || {}); return g; }
    function useWorkshopSupply(k, n, why) { used.push(k); return { used: n }; }
    function machineSkill() {} function addMadeThing() {} function wsWhat(s) { return s; } function wsPick(a) { return a[0]; }
    var indoorTrip = { active: true, pose: null }, wsCycleRun = null, keloReachNow = null;
    function keloAction() { return true; }
    function setKeloReach(fn) { keloReachNow = fn; } function clearKeloReach(fn) { if (!fn || keloReachNow === fn) keloReachNow = null; }
    function setCarriedObject(o, ms, opts) { carried.push(o ? 'up' : 'down'); if (opts && opts.from && opts.from.isObject3D) opts.from.visible = false; }
    function buildItemModel3D() { return new THREE.Group(); }
    // his body, for walking to the lathe's bed and carrying the gouge (positions in the world, no parents)
    var keloGroup = new THREE.Group(), keloRightArm = new THREE.Object3D(), keloLeftHand = new THREE.Object3D(), keloRightHand = new THREE.Object3D();
    keloRightArm.position.set(0.33, 1.66, 0); keloGroup.add(keloRightArm);
    var walks = [];
    // a step runs its animation through to the end, sampling the hands and the tool on the way
    var samples = [];
    async function machineStep(ctx, title, ms, anim) {
      said.push(title);
      ctx.work();
      for (let i = 0; i <= 20; i++) { anim(i / 20, i * 0.37); if (ctx.sample) ctx.sample(title); }
    }
  `);
  runInCtx(ctx, palmOff(0.055));
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/realplaces.js'), 'utf8'));
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/woodshop.js'), 'utf8'));
  ctx.__lathe = lathe; ctx.__gouge = gouge;
  runInCtx(ctx, `WOOD_GLB['wood-lathe.glb'] = { scene: this.__lathe }; WOOD_GLB['bowl-gouge.glb'] = { scene: this.__gouge };`);
  return { ctx, THREE, lathe, gouge };
}

describe('woodshop: the wood lathe and the bowl gouge are real-size Blender models', () => {
  it('the lathe matches a 20-inch bowl lathe (Powermatic 3520C) and has its moving parts and marks', async () => {
    const { scene, THREE } = await glb('wood-lathe');
    const spindle = scene.getObjectByName('spindle');
    for (const n of ['spindle', 'bowl', 'toolrest', 'banjo', 'tailstock', 'mark_rest', 'mark_work']) assert.ok(scene.getObjectByName(n), `named node ${n}`);
    const W = o => o.getWorldPosition(new THREE.Vector3());
    assert.ok(Math.abs(W(spindle).y - (40 + 5 / 8) * IN) < 0.005, `spindle ${W(spindle).y.toFixed(3)} m over the floor, 1.032 m wanted`);
    const b = box(THREE, scene, m => m.name === 'bowl');
    const s = b.getSize(new THREE.Vector3());
    assert.ok(Math.abs(s.x - 69.5 * IN) < 0.01, `length ${s.x.toFixed(3)} m, 1.765 m wanted`);
    assert.ok(Math.abs(s.y - 43 * IN) < 0.02, `height ${s.y.toFixed(3)} m without the riser, 1.092 m wanted`);
    assert.ok(Math.abs(b.min.y) < 0.002, `stands on the floor (${b.min.y.toFixed(4)} m)`);
    // the swing: the blank turns clear of the bed (20 in over the bed)
    const way = box(THREE, scene.getObjectByName('way_0'));
    assert.ok(W(spindle).y - way.max.y <= 10 * IN + 0.001 && W(spindle).y - way.max.y > 0.11, 'the ways 10 in or less under the centreline, clear of the blank');
    // the tool rest's top under the centreline, so the gouge cuts at centre height
    assert.ok(W(spindle).y - W(scene.getObjectByName('mark_rest')).y > 0.02, 'tool rest under the centre');
  });

  it('the bowl blank is an 8 x 3 in cherry blank whose stages are morph targets, ending with an 8 mm wall', async () => {
    const { scene, THREE } = await glb('wood-lathe');
    const bowl = scene.getObjectByName('bowl');
    assert.deepEqual(Object.keys(bowl.morphTargetDictionary).sort(), ['hollowed', 'shaped', 'trued']);
    const g = bowl.geometry, P = g.attributes.position, M = g.morphAttributes.position, v = new THREE.Vector3();
    const H = scene.getObjectByName('spindle').getWorldPosition(new THREE.Vector3()).y;
    const radius = k => { let r = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (k >= 0) v.add(new THREE.Vector3().fromBufferAttribute(M[k], i)); v.applyMatrix4(bowl.matrixWorld); r = Math.max(r, Math.hypot(v.y - H, v.z)); } return r; };
    assert.ok(radius(-1) > 0.1 && radius(-1) < 0.11, `rough blank about 8 in across (${(2 * radius(-1) / IN).toFixed(1)} in)`);
    assert.ok(radius(0) < radius(-1) - 0.002, 'trued round is smaller than the rough blank');
    assert.ok(radius(2) < radius(0), 'the hollowed bowl is smaller still');
  });

  it('the gouge is a 0.65 m bowl gouge with a grip for each hand', async () => {
    const { scene, THREE } = await glb('bowl-gouge');
    const s = box(THREE, scene).getSize(new THREE.Vector3());
    assert.ok(Math.abs(s.x - 0.65) < 0.005, `length ${s.x.toFixed(3)} m`);
    assert.ok(s.y < 0.04 && s.z < 0.04, 'a 16 mm bar in a 34 mm handle');
    for (const n of ['grip_l', 'grip_r', 'tip_mark']) assert.ok(scene.getObjectByName(n), n);
  });
});

describe('woodshop: the lathe in the game', () => {
  it('its walk circles come from the model: the registered size is the model bounds at 1.6 units a metre', async () => {
    const { ctx, THREE, lathe } = await shop();
    const def = runInCtx(ctx, `WORKSHOP_MACHINES.woodlathe`);
    const s = box(THREE, lathe).getSize(new THREE.Vector3()).multiplyScalar(1.6);
    assert.ok(Math.abs(def.size.w - s.x) < 0.01 && Math.abs(def.size.d - s.z) < 0.01 && Math.abs(def.size.h - s.y) < 0.01,
      `def ${JSON.stringify(def.size)} vs model ${s.toArray().map(x => x.toFixed(3))}`);
    const measured = runInCtx(ctx, `woodGlbSize(WOOD_GLB['wood-lathe.glb'].scene)`);
    assert.ok(Math.abs(measured.w - s.x) < 0.01 && Math.abs(measured.d - s.z) < 0.01, 'woodGlbSize reads the same bounds');
    // he stands in front of the lathe, outside its footprint
    assert.ok(def.stand.z - def.at.z > def.size.d / 2 + 0.25, 'his spot is clear of the lathe');
  });

  it('while he turns, the gouge rides the bowl on the tool rest, both grips in his reach, the handle clear of him', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      const model = woodLatheModel(); model.updateMatrixWorld(true);
      const def = WORKSHOP_MACHINES.woodlathe, u = model.userData, U = 1.6;
      // where he stands, in the lathe's metres (the lathe sits at def.at, unrotated), and his shoulders there
      // (measured live: 0.977 m up, 0.206 m to each side, 0.141 m in front of his root)
      const sx = (def.stand.x - def.at.x) / U, sz = (def.stand.z - def.at.z) / U;
      const sh = { l: new THREE.Vector3(sx + 0.206, 0.977, sz - 0.141), r: new THREE.Vector3(sx - 0.206, 0.977, sz - 0.141) };
      const ARM = 0.459;
      const out = { n: 0, maxL: 0, maxR: 0, tipOff: 0, restGap: 0, buttIn: 9, stages: [] };
      const ctx2 = { model, say() {}, wait: async () => {}, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10); }, face() {}, walk: async () => {},
        work() {}, sample(title) {
          if (!keloHeldTool.obj) return;
          const g = keloHeldTool.obj; u.glb.updateMatrixWorld(true);
          const P = o => u.glb.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
          const gl = P(g.userData.grips.l), gr = P(g.userData.grips.r), tip = P(g.getObjectByName('tip_mark')), butt = P(g);
          out.n++;
          out.maxL = Math.max(out.maxL, gl.distanceTo(sh.l) - ARM);
          out.maxR = Math.max(out.maxR, gr.distanceTo(sh.r) - ARM);
          // the tip on the bowl's surface where it cuts (distance from the axis vs the cut point)
          out.tipOff = Math.max(out.tipOff, tip.distanceTo(u.cut.position));
          // the bar lies on the rest: where it crosses the rest's line, its underside is on the rest's top
          const restY = u.rest.getWorldPosition(new THREE.Vector3()).y / U - model.position.y / U;
          const t = (0.15 - tip.z) / (butt.z - tip.z), y = tip.y + (butt.y - tip.y) * t;
          out.restGap = Math.max(out.restGap, Math.abs(y - 0.008 - (1.032 - 0.045)));
          out.buttIn = Math.min(out.buttIn, Math.hypot(butt.x - sx, butt.z - sz));
          out.stages.push(+workshopState().lathe.stage.toFixed(2));
        } };
      workshopState().lathe = null;
      const ok = await woodTurnBowl(ctx2, 'A turned cherry bowl');
      return { ok, out, said, used, carried, after: workshopState().lathe };
    })()`)));   // (plain arrays: the game's run in its own realm)
    assert.equal(r.ok, true);
    assert.ok(r.out.n > 20, `samples with the gouge in hand (${r.out.n})`);
    assert.ok(r.out.maxL < 0.02 && r.out.maxR < 0.02, `grips past his arm's reach: left ${(r.out.maxL * 100).toFixed(1)} cm, right ${(r.out.maxR * 100).toFixed(1)} cm`);
    assert.ok(r.out.tipOff < 0.005, `tip ${(r.out.tipOff * 1000).toFixed(1)} mm off the cut`);
    assert.ok(r.out.restGap < 0.004, `the bar ${(r.out.restGap * 1000).toFixed(1)} mm off the rest`);
    assert.ok(r.out.buttIn > 0.22, `the handle's end ${(r.out.buttIn * 100).toFixed(0)} cm from his middle (clear of his body)`);
    // the bowl came out of the blank in order and ended hollowed, sanded and oiled, then was lifted off
    assert.deepEqual(r.out.stages, [...r.out.stages].sort((a, b) => a - b), 'the bowl only ever gets further along');
    assert.ok(r.out.stages[0] <= 0.1 && r.out.stages[r.out.stages.length - 1] >= 2.95, `stages ${r.out.stages[0]}..${r.out.stages[r.out.stages.length - 1]}`);
    assert.deepEqual(r.said, ['Truing the blank round', 'Turning the bowl with the gouge', 'Sanding and oiling it while it spins']);
    assert.deepEqual(r.used, ['bowlBlank', 'sandpaper', 'woodFinish']);
    assert.deepEqual(r.carried, ['up'], 'he lifts the bowl off, and it stays in his hands: it goes home with him (BUG-244)');
    assert.equal(r.after, null);
  });

  it('a reload shows the same bowl, and a bowl left half done is carried on without a new blank', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      workshopState().lathe = { stage: 2.4, product: 'A turned cherry bowl' };
      // saved, and loaded again into a fresh game (the reload)
      savePersistentBrainStateNow();
      state.workshop = { known: {}, made: [], jobs: 0 };
      await loadPersistentBrainState();
      const saved = workshopState().lathe && workshopState().lathe.stage;
      const m = woodLatheModel(), inf = m.userData.bowl.morphTargetInfluences.map(x => +x.toFixed(2)), shown = m.userData.bowl.visible;
      used.length = 0; said.length = 0;
      const ctx2 = { model: m, say() {}, wait: async () => {}, animate: async (ms, fn) => fn(1), face() {}, walk: async () => {}, work() {} };
      await woodTurnBowl(ctx2, 'A turned cherry bowl');
      // with no bowl on the chuck, none is drawn
      const empty = woodLatheModel().userData.bowl.visible;
      return { saved, inf, shown, used, said, empty };
    })()`)));
    assert.equal(r.saved, 2.4, 'the bowl\'s stage comes back with the save');
    assert.deepEqual(r.inf, [0, 0.6, 0.4], 'stage 2.4: shaped outside, 40% hollowed');
    assert.equal(r.shown, true);
    assert.deepEqual(r.used, ['sandpaper', 'woodFinish'], 'no second blank');
    assert.deepEqual(r.said, ['Turning the bowl with the gouge', 'Sanding and oiling it while it spins'], 'no truing again');
    assert.equal(r.empty, false);
  });

  it('after a reload he goes back to the half-done bowl and turns the rest with the gouge in his hands (js/machines.js)', async () => {
    const { scene: lathe, THREE } = await glb('wood-lathe');
    const { scene: gouge } = await glb('bowl-gouge');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/realplaces.js', 'js/machines.js'], { THREE });
    runInCtx(ctx, `
      var WORKSHOP_MACHINES = {}, said = [], held = 0, made = [];
      function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }
      function mmFinish(g, name, extra) { g.userData.machineModel = name; Object.assign(g.userData, extra || {}); return g; }
      function renderAllUI() {} function showToast() {} function wsWhat(s) { return s; } function wsPick(a) { return a[0]; }
      function plainItem(s) { return String(s).replace(/^(an?|the)\s+/i, ''); }
      var indoorTrip = { active: true, pose: null }, workshopTrip = { stop: null };
      function keloAction() { return true; }
      function setKeloReach() { if (keloHeldTool.obj) held++; } function clearKeloReach() {}
      function setCarriedObject() {}
      var keloGroup = new THREE.Group(), keloRightArm = new THREE.Object3D(); keloGroup.add(keloRightArm);
      var model = null;
      // the visit: each stop at the lathe, as js/workshopbuilding.js runs it
      async function goIntoWorkshop({ stops }) {
        const out = [];
        for (const [i, st] of stops.entries()) {
          workshopTrip.stop = { key: st.key, i, origIdx: st.origIdx };
          model = model || woodLatheModel();
          out.push(await st.act({ model, def: WORKSHOP_MACHINES[st.key], say(t) { said.push(t); }, work() {}, wait: async () => {}, animate: async (ms, fn) => fn(1), face() {}, walk: async () => {} }));
        }
        return out;
      }
    `);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/woodshop.js'), 'utf8'));
    ctx.__lathe = lathe; ctx.__gouge = gouge;
    runInCtx(ctx, `WOOD_GLB['wood-lathe.glb'] = { scene: this.__lathe }; WOOD_GLB['bowl-gouge.glb'] = { scene: this.__gouge };`);
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      const w = workshopState();
      w.known.woodturning = { at: 1 };
      w.lathe = { stage: 2.2, product: 'A turned cherry bowl' };
      // the turning cycle, saved 90% done when the page was reloaded
      const rec = { id: 'cyc-test', key: 'woodturning', title: 'Turning the bowl with the gouge', alone: false, startAt: Date.now(), durMs: 400, doneMs: 360,
        stopIdx: 0, stopKey: 'woodlathe', floor: 3, job: {}, product: 'A turned cherry bowl' };
      w.cycles = [rec];
      const ok = await wsCollectCycle(rec);
      return { ok, said, held, lathe: w.lathe, cycles: w.cycles.length, made: state.belongings.map(b => b.name) };
    })()`)));
    assert.equal(r.ok, true);
    assert.ok(r.said.some(t => /^Turning the bowl/.test(t)), `the turning goes on: ${r.said.join(' | ')}`);
    assert.ok(r.held > 0, 'with the gouge in his hands');
    assert.ok(r.said.some(t => /^Sanding and oiling/.test(t)), 'then sanded and oiled');
    assert.equal(r.lathe, null, 'and the bowl taken off the chuck');
    assert.equal(r.cycles, 0);
    assert.ok(r.made.includes('A turned cherry bowl'), 'the bowl is his');
  });

  // A sandbox with his body and the pick-up/put-down (js/kelo-handoff.js) stood in: his hands go to what he reaches
  // for once he has waited for them, and a thing set down is handed to its place at the contact frame
  async function handsOnShop() {
    const s = await shop();
    runInCtx(s.ctx, `
      var keloHand = { ghosts: [], down: null }, log = [], handsGo = true;
      // his body turns round to a new way to face over a few frames (js/animations.js); reaching out while still
      // turned away is counted
      var keloAnim = { yaw: 0 }, sideOnReach = 0;
      const reach0 = setKeloReach;
      setKeloReach = function (fn, ms, o) { if (Math.abs(Math.atan2(Math.sin(indoorTrip.rotY - keloAnim.yaw), Math.cos(indoorTrip.rotY - keloAnim.yaw))) > 0.1) sideOnReach++; reach0(fn, ms, o); };
      async function keloHandoffSettled() {}
      function keloHandoffDispose() {}
      setCarriedObject = function (o, ms, opts) {
        log.push(o ? 'up ' + o.name : 'down');
        if (!o && opts && opts.placed) opts.placed(null);
        if (o && opts && opts.from && opts.from.isObject3D) opts.from.visible = false;
      };
      var latheCtx = model => ({
        model, say(t) { log.push('say ' + t); }, work() {},
        face(x, z) { indoorTrip.rotY = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); },
        walk: async (x, z) => { keloAnim.yaw = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); log.push('walk ' + [x, z].map(v => +((v - (v === x ? WORKSHOP_MACHINES.woodlathe.at.x : WORKSHOP_MACHINES.woodlathe.at.z)) / 1.6).toFixed(2)).join(',')); keloGroup.position.set(x, 0, z); keloGroup.updateMatrixWorld(true); },
        wait: async () => { keloAnim.yaw += Math.atan2(Math.sin(indoorTrip.rotY - keloAnim.yaw), Math.cos(indoorTrip.rotY - keloAnim.yaw)) * 0.5; const p = handsGo && keloReachNow && keloReachNow(); if (p) { if (p.l) keloLeftHand.position.copy(p.l); if (p.r) keloRightHand.position.copy(p.r); } },
        animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10, i * 0.1); }
      });
      var latheModel = () => { const m = woodLatheModel(); const at = WORKSHOP_MACHINES.woodlathe.at; m.position.set(at.x, 0, at.z); m.updateMatrixWorld(true); return m; };
    `);
    return s;
  }

  it('a new bowl: the chuck is empty until he carries the blank over and sets it in the jaws', async () => {
    const { ctx } = await handsOnShop();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      workshopState().lathe = null;
      const m = latheModel(), bowl = m.userData.bowl, seen = [];
      const c = latheCtx(m);
      const say = c.say; c.say = t => { seen.push(t + ': ' + bowl.visible); say(t); };
      const setC = setCarriedObject;
      setCarriedObject = (o, ms, opts) => { seen.push((o ? 'up ' : 'down ') + bowl.visible); setC(o, ms, opts); if (!o) seen.push('placed ' + bowl.visible); };
      const before = latheModel().userData.bowl.visible;
      const ok = await woodTurnBowl(c, 'A turned cherry bowl');
      return { ok, before, seen, log };
    })()`)));
    assert.equal(r.ok, true);
    assert.deepEqual(r.seen.slice(0, 4), ['Putting the blank in the chuck: false', 'up false', 'down false', 'placed true'], r.seen.join(' | '));
    // he takes it out of the supplies, steps up to the chuck with it, then sets it in
    const i = r.log.indexOf('up A cherry bowl blank');
    assert.ok(i >= 0 && r.log[i + 1] === 'walk -0.3,0.4' && r.log[i + 2] === 'down', r.log.join(' | '));
  });

  it('with no supplies set down beside him he takes a blank off the lumber rack, in reach, and it leaves the rack as he lifts it', async () => {
    const { ctx } = await handsOnShop();
    ctx.__rack = (await glb('wood-lumberrack')).scene;
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      workshopState().lathe = null;
      // (the shop's shape helpers, js/machinemodels.js, stood in: boxes and cylinders of the same sizes)
      const mat = new THREE.MeshBasicMaterial(), put = (p, m, x, y, z) => { m.position.set(x, y, z); if (p) p.add(m); return m; };
      mmMat = () => mat;
      mmBox = mmRBox = (p, w, h, d, m, x = 0, y = 0, z = 0) => put(p, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z);
      mmCyl = (p, r, h, m, x = 0, y = 0, z = 0, o = {}) => { const c = put(p, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat), x, y, z); if (o.axis === 'x') c.rotation.z = Math.PI / 2; return c; };
      const rd = WORKSHOP_MACHINES.lumberrack, rack = new THREE.Group(); { const m = this.__rack.clone(true); m.scale.setScalar(WOOD_U); rack.add(m); rack.userData = { glb: m, blanks: [0, 1, 2].map(i => m.getObjectByName('blank_' + i)) }; rack.rotation.y = rd.at.ry; }
      rack.position.set(rd.at.x, 0, rd.at.z); rack.updateMatrixWorld(true);
      workshopModel = k => k === 'lumberrack' ? rack : null;
      let from = null, at = null;
      const setC = setCarriedObject;
      setCarriedObject = (o, ms, opts) => { if (o && !from && opts && opts.from) { from = opts.from; at = keloGroup.position.clone(); } setC(o, ms, opts); };
      const ok = await woodTurnBowl(latheCtx(latheModel()), 'A turned cherry bowl');
      const c = from && from.isObject3D ? new THREE.Box3().setFromObject(from).getCenter(new THREE.Vector3()) : null;
      return { ok, onRack: Boolean(from && rack.userData.blanks.includes(from)), hidden: from ? from.visible === false : null, left: rack.userData.blanks.filter(b => b.visible).length,
        flat: c ? +(Math.hypot(c.x - at.x, c.z - at.z) / 1.6).toFixed(3) : null, high: c ? +(c.y / 1.6).toFixed(3) : null };
    })()`)));
    console.log('# RACK BLANK', JSON.stringify(r));
    assert.equal(r.ok, true);
    assert.equal(r.onRack, true, 'picked up from a blank on the rack');
    assert.equal(r.hidden, true, 'that blank left the rack');
    assert.equal(r.left, 2);
    // (in front of him within his reach, at waist height)
    assert.ok(r.flat < 0.65, `blank ${r.flat} m in front of him`);
    assert.ok(r.high > 0.6 && r.high < 1.1, `blank ${r.high} m up`);
  });

  it('he steps up to the bed and his hands are on the gouge before it moves; when the job stops half way he lays it back on the bed', async () => {
    const { ctx } = await handsOnShop();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      workshopState().lathe = { stage: 1.5, product: 'A turned cherry bowl' };
      const m = latheModel(), c = latheCtx(m), u = m.userData, U = 1.6;
      // the first frames: hands far off, so it may not move until they are on it
      handsGo = false;
      let waits = 0; const w0 = c.wait; c.wait = async () => { if (++waits === 6) handsGo = true; return w0(); };
      const P = o => o.getWorldPosition(new THREE.Vector3());
      const gouge = woodLatheGouge(m), park = P(gouge);
      let movedEarly = 0, maxGap = 0, n = 0;
      const anim = c.animate;
      c.animate = async (ms, fn) => anim(ms, (k, t) => {
        if (!handsGo && P(gouge).distanceTo(park) > 1e-6) movedEarly++;
        fn(k, t);
        if (keloHeldTool.obj && handsGo) { const p = keloReachNow && keloReachNow(); if (p) { keloLeftHand.position.copy(p.l); keloRightHand.position.copy(p.r); n++; } }
      });
      // the hands-on cycle is left half done (he goes off to something else)
      const step0 = machineStep;
      machineStep = async (cc, title, ms, a) => { await step0(cc, title, ms, a); if (/^Turning/.test(title)) wsCycleRun = { leave: true }; };
      const ok = await woodTurnBowl(c, 'A turned cherry bowl');
      wsCycleRun = null; machineStep = step0;
      // the grips at the bed's place, from where he stands to take it: within his arms
      const def = WORKSHOP_MACHINES.woodlathe;
      // (his shoulders standing up straight, measured live facing the lathe: 1.03 m up, over his feet, the left one
      // on the tailstock side)
      const sh = new THREE.Vector3(def.at.x + WOOD_GOUGE_PICK.x * U, 1.03 * U, def.at.z + WOOD_GOUGE_PICK.z * U);
      const reach = ['l', 'r'].map(k => +((P(gouge.userData.grips[k]).distanceTo(sh.clone().setX(sh.x + (k === 'l' ? 0.206 : -0.206) * U)) / U)).toFixed(3));
      return { ok, movedEarly, sideOnReach, log, end: +P(gouge).distanceTo(park).toFixed(4), held: Boolean(keloHeldTool.obj), reach, on: u.gougeOn, stage: workshopState().lathe && workshopState().lathe.stage };
    })()`)));
    assert.equal(r.ok, true);
    assert.equal(r.movedEarly, 0, 'the gouge does not move before his hands are on it');
    assert.equal(r.sideOnReach, 0, 'his hands go out only once he has turned round to face the lathe');
    const walks = r.log.filter(t => /^walk/.test(t));
    assert.equal(walks[0], 'walk 0.1,0.4', 'to the bed for the gouge first: ' + walks.join(' | '));
    assert.equal(walks[walks.length - 1], 'walk 0.1,0.4', 'and back to the bed to lay it down: ' + walks.join(' | '));
    assert.ok(r.reach.every(d => d < 0.43), `the grips on the bed within his reach from there: ${r.reach} m`);
    assert.equal(r.end, 0, 'it ends where it lay, on the bed');
    assert.equal(r.held, false);
    assert.equal(r.on, 'bed');
    assert.equal(r.stage, 3, 'the bowl stays half done on the chuck for later');
  });

  it('a job cut short leaves the gouge on the rest where it was; the next one takes it from there without walking to the bed', async () => {
    const { ctx } = await handsOnShop();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      workshopState().lathe = { stage: 1.2, product: 'A turned cherry bowl' };
      const m = latheModel(), c = latheCtx(m);
      const P = o => o.getWorldPosition(new THREE.Vector3());
      const park = P(woodLatheGouge(m));
      const step0 = machineStep;
      machineStep = async () => { throw new Error('cut short'); };
      let err = null;
      try { await woodTurnBowl(c, 'A turned cherry bowl'); } catch (e) { err = e.message; }
      const gouge = m.userData.gouge, left = P(gouge), tip = +(P(gouge.getObjectByName('tip_mark')).y / 1.6).toFixed(3);
      machineStep = step0;
      const at = log.length;
      const ok = await woodTurnBowl(c, 'A turned cherry bowl');
      return { err, onRest: m.userData.gougeOn, firstWalk: log.slice(at).find(t => /^walk/.test(t)), fromBed: +(left.distanceTo(park) / 1.6).toFixed(3), tip, ok };
    })()`)));
    assert.equal(r.err, 'cut short');
    assert.ok(r.fromBed > 0.3 && r.tip > 1.0, `it stays on the rest, its tip up at the bowl (${r.tip} m, ${r.fromBed} m from the bed spot), not put on the bed by itself`);
    assert.equal(r.ok, true);
    assert.notEqual(r.firstWalk, 'walk 0.1,0.4', 'the next job takes it off the rest: ' + r.firstWalk);
  });

  it('carrying the gouge, both its grips are within his arms (0.44 m) from his shoulders, whichever way he faces', async () => {
    const { ctx } = await handsOnShop();
    const r = JSON.parse(JSON.stringify(runInCtx(ctx, `(() => {
      const m = latheModel(), g = woodLatheGouge(m), out = [];
      const shL = new THREE.Object3D(); shL.position.set(-0.33, 1.66, 0); keloGroup.add(shL);
      for (const yaw of [Math.PI, 0, 1.0, -2.2]) {
        keloGroup.position.set(1.0, 0, 1.6); keloGroup.rotation.set(0, yaw, 0); keloGroup.updateMatrixWorld(true);
        woodGougeCarry(g, m.userData); m.updateMatrixWorld(true);
        const P = o => o.getWorldPosition(new THREE.Vector3());
        out.push([+(P(g.userData.grips.r).distanceTo(P(keloRightArm)) / 1.6).toFixed(3), +(P(g.userData.grips.l).distanceTo(P(shL)) / 1.6).toFixed(3)]);
      }
      return out;
    })()`)));
    for (const [rr, ll] of r) assert.ok(rr < 0.42 && ll < 0.42, `grip to shoulder: right ${rr} m, left ${ll} m`);
  });
});
