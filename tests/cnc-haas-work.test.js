'use strict';

// The Haas job by his hands (Jeremiah, 2026-12-21: "his hands are empty ... you should be able to see his progress").
// js/cnc.js:
//   - the billet and his finishing tools are real-size Blender models (tools/blender/workshop/haas_part.py ->
//     assets/models/workshop/haas-part.glb): a 150 x 75 x 75 mm billet with its cut stages, a deburring tool, calipers
//   - the billet comes off the rack beside the machine in his hands and is set into the vise (never appearing there); he winds
//     the crank, shuts the doors by their handles and presses Cycle Start on the pendant before the cut
//   - the part is cut in stages that follow the spindle (faced, pocketed, drilled), also while it runs by itself
//     and after a reload (the doors shut over it, as far along as the saved cycle)
//   - afterwards: doors opened by hand, unclamped, onto the table, deburred, measured, lifted out; the deburring
//     tool and calipers back where they lie
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');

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

// js/cnc.js with the Workshop stood in: a Haas with its moving parts (as js/machinemodels.js haasVmcModel names them),
// the wing's bar-stock rack spot, his hands taking and setting down as js/garage.js does
async function shop() {
  const { scene: parts, THREE } = await glb('haas-part');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
  ctx.__parts = parts;
  runInCtx(ctx, `
    var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}, used = [], said = [], log = [], clock = 0;
    var performance = { now: () => clock };
    function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 1, ...def }; return WORKSHOP_MACHINES[def.key]; }
    function useWorkshopSupply(k) { used.push(k); } function machineSkill() {} function addMadeThing(n) { said.push('made ' + n); }
    function wsWhat(s) { return s; } function wsPick(a) { return a[0]; } function madeName(p, m, mk, f) { return f; }
    function mmSetTower(t, m) { log.push('tower ' + m); } function wsSpray() {} function wsClearSpray() {}
    var w0 = { programs: {}, cycles: [] }; function workshopState() { return w0; }
    var indoorTrip = { active: true, pose: null, pos: { x: 0, y: 0.12, z: 0 } }, keloReachNow = null, wsCycleRun = null;
    function reachPose() {} function dustCollectorModel() {}
    function setKeloReach(fn) { keloReachNow = fn; } function clearKeloReach(fn) { if (!fn || keloReachNow === fn) keloReachNow = null; }
    function wsCycleLeft(rec) { return Math.max(0, rec.startAt + rec.durMs - Date.now()); }
    var WOOD_GLB = { 'haas-part.glb': { scene: this.__parts } };
    function woodGlb(f) { return WOOD_GLB[f] || { scene: null, failed: true }; }
    function woodGlbClone(src) { return src.clone(true); }
    async function woodTurnedRound() { return true; }
    var scene = new THREE.Scene(), wsGroup = new THREE.Group(); scene.add(wsGroup);
    function wsFloorY() { return 0.12; }
    var WS_WING = { spots: { barRack: { x: 6.75, z: -14.6, w: 1.8 } } };
    var keloGroup = new THREE.Group(); scene.add(keloGroup);
    // his hands taking a thing (it is hidden as they take it) and setting it into a place (shown as he lets go)
    var carrying = null;
    async function garageTake(copy, from) { log.push('take ' + (from.name || '?') + (from.visible ? '' : ' (hidden!)')); carrying = copy; from.visible = false; return true; }
    async function garageSetDown(part) { log.push('set down ' + part.name + (part.visible ? ' (already shown!)' : '')); carrying = null; part.visible = true; }
    var HAAS_VS = { haasvs1: { size: { w: 2.5, h: 2.2, d: 1.55 } }, haasvs3: { size: { w: 3, h: 2.4, d: 1.75 } } };
    function haasModel(w, d, h) {
      const g = new THREE.Group(), u = g.userData;
      u.doors = [-1, 1].map(s => { const dr = new THREE.Group(); dr.position.set(s * w / 4 * 1.85, 0.35, d / 2 + 0.01); dr.userData.closedX = s * w / 4; g.add(dr); return dr; });
      u.table = new THREE.Group(); u.table.position.set(0, 0.92, 0.05); g.add(u.table);
      u.vise = new THREE.Group(); u.table.add(u.vise);
      u.head = new THREE.Group(); u.headY = h - 0.78; u.head.position.set(0, u.headY, 0.05); g.add(u.head);
      u.tool = new THREE.Object3D(); u.head.add(u.tool);
      u.tower = {}; u.plate = { y: 1.04 }; u.w = w + 0.6; u.d = d; u.workZ = 0.05;
      u.startBtn = new THREE.Object3D(); u.startBtn.position.set(w / 2 + 0.1, 1.05, d / 2 - 0.05); g.add(u.startBtn);
      u.rack = new THREE.Group(); u.rack.position.set(-w / 2 - 0.6, 0, d / 2 - 0.3); g.add(u.rack);
      return g;
    }
    var models = {};
    function workshopModel(k) {
      if (models[k]) return models[k];
      const def = WORKSHOP_MACHINES[k], m = haasModel(1.9, 1.55, 2.15);
      m.name = k; m.position.set(def.at.x, 0.12, def.at.z); wsGroup.add(m); models[k] = m;
      if (def.onBuilt) def.onBuilt(m);
      return m;
    }
    var reachLog = [], doorReach = [];
    function sample(title) {
      scene.updateMatrixWorld(true);
      const h = keloReachNow ? keloReachNow() : null;
      if (h) reachLog.push({ title, l: h.l ? h.l.toArray() : null, r: h.r ? h.r.toArray() : null });
    }
    async function machineStep(ctx, title, ms, anim) {
      said.push(title); ctx.work();
      for (let i = 0; i <= 20; i++) { clock += ms / 20; if (anim) anim(i / 20, clock / 1000); sample(title); }
    }
    function stepCtx(def, model) {
      return { def, model,
        say: t => said.push(t), work: () => {}, reach: () => {}, idle: () => {},
        wait: async ms => { clock += ms; sample('wait'); },
        animate: async (ms, fn) => { for (let i = 1; i <= 10; i++) { clock += ms / 10; fn(i / 10, clock / 1000); keloGroup.position.x = indoorTrip.pos.x; keloGroup.position.z = indoorTrip.pos.z; sample('move'); const q = reachLog[reachLog.length - 1]; if (q && q.title === 'move' && q.l) doorReach.push(Math.hypot(q.l[0] - keloGroup.position.x, q.l[2] - keloGroup.position.z), Math.hypot(q.r[0] - keloGroup.position.x, q.r[2] - keloGroup.position.z)); } },
        face: (x, z) => { keloGroup.rotation.y = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); },
        walk: async (x, z) => { keloGroup.position.set(x, 0.12, z); indoorTrip.pos.x = x; indoorTrip.pos.z = z; clock += 2000; sample('walk'); } };
    }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/cnc.js'), 'utf8'));
  runInCtx(ctx, 'wsSpray = function () {}; wsClearSpray = function () {};');   // (chips and coolant: not what is tested)
  return { ctx, THREE };
}

describe('Haas job: the billet and his finishing tools are real-size Blender models', () => {
  it('a 150 x 75 x 75 mm billet with its cut stages, a deburring tool and 150 mm calipers', async () => {
    const { scene, THREE } = await glb('haas-part');
    const b = size(THREE, scene.getObjectByName('haas_billet'));
    assert.ok(Math.abs(b.x - 0.15) < 0.002 && Math.abs(b.y - 0.076) < 0.002 && Math.abs(b.z - 0.075) < 0.002, `billet ${b.toArray().map(v => v.toFixed(3))}`);
    for (const n of ['billet_face', 'billet_pocket', 'billet_hole_a', 'billet_hole_b', 'billet_chamfer_a', 'billet_chamfer_b']) assert.ok(scene.getObjectByName(n), n);
    assert.ok(Math.abs(size(THREE, scene.getObjectByName('haas_deburr')).x - 0.17) < 0.003, 'deburring tool 170 mm');
    assert.ok(Math.abs(size(THREE, scene.getObjectByName('haas_calipers')).x - 0.235) < 0.003, 'calipers 235 mm');
    for (const n of ['deburr_grip', 'deburr_tip', 'calipers_grip', 'calipers_tip']) assert.ok(scene.getObjectByName(n), n);
  });
});

describe('Haas job: done with his hands', () => {
  it('billet off the rack into the vise, doors and Cycle Start by hand, cut in stages, then unloaded, deburred, measured, lifted out', async () => {
    const { ctx } = await shop();
    const out = await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.haasvs1, plan = def.plan({ make: 'bracket' }), m = workshopModel('haasvs1'), u = m.userData;
      const seen = {};
      // stop 1: loaded, shut, started, cut (stayed for it: no unattended cycle in this stand-in)
      keloGroup.position.set(def.at.x, 0.12, def.at.z + 2);
      const handsAt = (title, fn) => { const r = reachLog.filter(s => s.title === title); return r.length ? fn(r) : null; };
      await plan.stops[0].act(stepCtx(def, m));
      seen.doorsShutAtCut = u.doors.every(d => Math.abs(d.position.x - d.userData.closedX) < 1e-6);
      seen.cut = { ...u.part.userData.stage };
      seen.partShown = u.part.visible;
      const btn = handsAt('Pressing Cycle Start', r => r[r.length - 1].r);
      const crank = handsAt('Clamping the stock in the vise', r => r[0].r);
      // stop 2: out, finished
      await plan.stops[1].act(stepCtx(def, m));
      seen.doorsOpen = u.doors.every(d => Math.abs(d.position.x - d.userData.closedX) > 0.2);
      seen.final = u.tablePart.userData.stage;
      seen.toolsHome = u.deburr.position.distanceTo(u.home.deburr) < 1e-6 && u.calipers.position.distanceTo(u.home.calipers) < 1e-6;
      seen.deburrHands = handsAt('Deburring the edges', r => r.every(s => s.r && s.l));
      seen.measureHands = handsAt('Measuring it with the calipers', r => r.every(s => s.r && s.l));
      seen.btn = btn; seen.crank = crank;
      seen.vise = u.vise.getWorldPosition(new THREE.Vector3()).toArray();
      plan.finish();
      return { said, log, used, seen, doorReach: { n: doorReach.length, max: Math.max(...doorReach) }, reach: Boolean(keloReachNow) };
    })()`);
    const L = out.log.join(' | ');
    assert.ok(/take haas_billet \\| set down haas_billet/.test(L) || (out.log[0] === 'take haas_billet' && out.log[1] === 'set down haas_billet'), `billet off the rack and into the vise: ${L}`);
    assert.ok(!/hidden!|already shown!/.test(L), `nothing appears or vanishes on its own: ${L}`);
    for (const t of ['Clamping the stock in the vise', 'Pressing Cycle Start', 'Cutting with flood coolant', 'Blowing the chips off', 'Unclamping the vise', 'Deburring the edges', 'Measuring it with the calipers']) assert.ok(out.said.includes(t), t);
    assert.ok(out.seen.doorsShutAtCut, 'the doors were shut (by his hands) before the cut');
    assert.ok(out.seen.partShown && out.seen.cut.face === 1 && out.seen.cut.pocket === 1 && out.seen.cut.holes === 1, `cut in stages to the end: ${JSON.stringify(out.seen.cut)}`);
    assert.ok(out.doorReach.n >= 80 && out.doorReach.max < 0.55, `both hands on the handle in front of him all the way as each door slides: ${JSON.stringify(out.doorReach)}`);
    assert.ok(out.seen.doorsOpen, 'the doors opened again by hand');
    assert.equal(out.seen.final.chamfer, 1, 'deburred');
    assert.ok(out.seen.toolsHome, 'deburring tool and calipers put back');
    assert.ok(out.seen.deburrHands && out.seen.measureHands, 'both hands on the work while deburring and measuring');
    assert.ok(out.seen.crank && out.seen.btn, 'hands on the vise crank and the Cycle Start button');
    assert.ok(Math.hypot(out.seen.crank[0] - out.seen.vise[0], out.seen.crank[2] - out.seen.vise[2]) < 0.35, 'his hand on the vise crank, beside the vise');
    assert.ok(/take haas_billet.*set down haas_billet.*take haas_billet.*set down haas_billet.*take haas_billet/.test(L), `out of the vise, onto the table, lifted out: ${L}`);
    assert.equal(out.reach, false, 'his hands let go at the end');
  });

  it('while it runs by itself (and after a reload) the doors stay shut and the part shows as far along as the cycle', async () => {
    const { ctx } = await shop();
    const st = await runInCtx(ctx, `(() => {
      w0.cycles.push({ key: 'haasvs1', alone: true, startAt: Date.now() - 900000, durMs: 1800000 });
      const m = workshopModel('haasvs1'), u = m.userData;
      const r = { shut: u.doors.every(d => Math.abs(d.position.x - d.userData.closedX) < 1e-6), shown: u.part.visible, stage: { ...u.part.userData.stage } };
      haasStopRunning(u);
      return r;
    })()`);
    assert.ok(st.shut && st.shown, 'doors shut over the part in the vise');
    assert.ok(st.stage.face === 1 && st.stage.pocket > 0.3 && st.stage.pocket < 0.6 && st.stage.holes === 0, `half way: faced, pocket part cut: ${JSON.stringify(st.stage)}`);
  });
});
