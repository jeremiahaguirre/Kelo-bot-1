'use strict';

// The router job by his hands (coordinator, 2026-12-21), js/cnc.js routerPlan, on the real-size router model:
//   - two stops (set-up and cut; unload) and a plan.collect, so the cut can run by itself once js/machines.js WS_CYCLES
//     lets the router's cycle be alone
//   - a full 2440 x 1220 mm sheet on the bed (with forkliftSheetToBed when it exists: it is called, and a refusal stops
//     the job); the four hold-down clamps go by hand from their parking spots on the loading end to the sheet's corners
//     (taken while shown, shown again only as he sets each down) and back after the cut
//   - his hand on a clamp only once he has walked and turned to it (no hand target during a walk), within his reach
//     (0.8 units from him on the ground plane, as the glass job test checks: his arm 0.70 + lean)
//   - left running by itself: the sheet, clamps and grooves stay and the gantry goes on along the path
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');

async function shop() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/machinemodels.js'], { THREE });
  runInCtx(ctx, `
    var WORKSHOP_MACHINES = {}, WORKSHOP_SUPPLIES = {}, used = [], said = [], log = [], clock = 0, walking = false;
    function perfEvery() {}
    function registerWorkshopMachine(def) { WORKSHOP_MACHINES[def.key] = { floor: 4, ...def }; return WORKSHOP_MACHINES[def.key]; }
    function useWorkshopSupply(k) { used.push(k); } function machineSkill() {} function addMadeThing(n) { said.push('made ' + n); }
    function wsWhat(s) { return s; } function wsPick(a) { return a[0]; } function madeName(p, m, mk, f) { return f; }
    function mmSetTower() {} function dustCollectorModel() { return new THREE.Group(); }
    var w0 = { programs: {}, cycles: [] }; function workshopState() { return w0; }
    var indoorTrip = { active: true, pose: null }, keloReachNow = null, wsCycleRun = null;
    function reachPose() {}
    function setKeloReach(fn) { keloReachNow = fn; } function clearKeloReach(fn) { if (!fn || keloReachNow === fn) keloReachNow = null; }
    function wsCycleLeft(rec) { return Math.max(0, rec.startAt + rec.durMs - Date.now()); }
    async function woodTurnedRound() { return true; }
    var scene = new THREE.Scene(), floor = new THREE.Group(); scene.add(floor);
    var keloGroup = new THREE.Group(); scene.add(keloGroup);
    function machineStand(def) { return { x: def.at.x + Math.sin(def.at.ry) * (def.size.d / 2 + 0.6), z: def.at.z + Math.cos(def.at.ry) * (def.size.d / 2 + 0.6) }; }
    var pdCalls = [];
    function wsHeavyPD(k) { return { key: 'B1', machine: k }; }
    async function garageTake(copy, from) { log.push('take' + (from.visible ? '' : ' (hidden!)')); from.visible = false; return true; }
    async function garageSetDown(part) { log.push('set down' + (part.visible ? ' (already shown!)' : '')); part.visible = true; }
    var reachLog = [];
    function sample(title) {
      scene.updateMatrixWorld(true);
      const h = keloReachNow ? keloReachNow() : null;
      if (h && h.r) reachLog.push({ title, d: Math.hypot(h.r.x - keloGroup.position.x, h.r.z - keloGroup.position.z), walking });
    }
    async function machineStep(ctx, title, ms, anim) {
      said.push(title);
      for (let i = 0; i <= 20; i++) { clock += ms / 20; if (anim) anim(i / 20, clock / 1000); sample(title); }
    }
    function stepCtx(def, model) {
      return { def, model, say: t => said.push(t), work: () => {},
        wait: async ms => { clock += ms; sample('wait'); },
        animate: async (ms, fn) => { for (let i = 1; i <= 10; i++) { clock += ms / 10; fn(i / 10, clock / 1000); sample('move'); } },
        face: (x, z) => { keloGroup.rotation.y = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); },
        walk: async (x, z) => { walking = true; sample('walk'); keloGroup.position.set(x, 0, z); sample('walk'); walking = false; clock += 2000; } };
    }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/cnc.js'), 'utf8'));
  runInCtx(ctx, `wsSpray = function () {}; wsClearSpray = function () {};
    async function writeCam() {}
    function build(k, at) {
      const def = WORKSHOP_MACHINES[k];
      def.size = { w: 3.25, h: 3.25, d: 5.86 }; def.at = at;
      const m = def.model(); m.position.set(at.x, 0, at.z); m.rotation.y = at.ry; floor.add(m); scene.updateMatrixWorld(true);
      return m;
    }`);
  return { ctx, THREE };
}

describe('Router job: done with his hands', () => {
  it('two stops and a collect; the clamps by hand, his hands only on them once there, the sheet full size', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.avid4896, m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 }), u = m.userData;
      const plan = def.plan({ make: 'workbench top' });
      const out = { stops: plan.stops.length, collect: typeof plan.collect };
      keloGroup.position.set(machineStand(def).x, 0, machineStand(def).z);
      out.cut = await plan.stops[0].act(stepCtx(def, m));
      const F = u.frame, b = new THREE.Box3().setFromObject(u.sheet).getSize(new THREE.Vector3());
      out.sheet = [Math.max(b.x, b.z) / 1.6, Math.min(b.x, b.z) / 1.6];
      out.clampsAt = u.clamps.map((c, i) => { const sp = routerClampSpot(i); return Math.hypot(c.position.x - sp.x, c.position.z - sp.z); });
      out.grooves = u.grooves.filter(Boolean).length;
      out.log1 = log.slice();
      log.length = 0;
      await plan.collect(stepCtx(def, m), 'Stopping the spindle');
      out.unload = await plan.stops[1].act(stepCtx(def, m));
      out.log2 = log.slice();
      out.parked = u.clamps.map(c => Math.hypot(c.position.x - c.userData.park.x, c.position.z - c.userData.park.z));
      out.sheetGone = !u.sheet && !u.grooves.length;
      out.walkHands = reachLog.filter(s => s.walking).length;
      out.maxReach = Math.max(...reachLog.map(s => s.d));
      out.used = used;
      return JSON.stringify(out);
    })()`));
    assert.equal(r.stops, 2);
    assert.equal(r.collect, 'function');
    assert.equal(r.cut, true);
    assert.ok(Math.abs(r.sheet[0] - 2.44) < 0.01 && Math.abs(r.sheet[1] - 1.22) < 0.01, `sheet ${r.sheet}`);
    r.clampsAt.forEach((d, i) => assert.ok(d < 1e-6, `clamp ${i} ${d} m off its spot`));
    assert.ok(r.grooves > 0, 'grooves cut');
    assert.deepEqual(r.log1, Array(8).fill(0).map((_, i) => (i % 2 ? 'set down' : 'take')));
    assert.deepEqual(r.log2, Array(8).fill(0).map((_, i) => (i % 2 ? 'set down' : 'take')));
    assert.equal(r.unload, true);
    r.parked.forEach((d, i) => assert.ok(d < 1e-6, `clamp ${i} not back on its parking spot`));
    assert.ok(r.sheetGone, 'the cut sheet taken off');
    assert.equal(r.walkHands, 0, 'no hand target while walking');
    assert.ok(r.maxReach <= 0.8, `his hand ${r.maxReach.toFixed(2)} units from him`);
    assert.ok(r.used.includes('plywood') && r.used.includes('clamps') === false, `used ${r.used}`);
  });

  it('the sheet goes onto the bed by forkliftSheetToBed when it exists; a refusal stops the job', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.avid4896, m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 });
      globalThis.forkliftSheetToBed = async (pd, y) => { pdCalls.push([pd, y]); return false; };
      const ok = await def.plan({ make: 'workbench top' }).stops[0].act(stepCtx(def, m));
      return JSON.stringify({ ok, pdCalls, sheet: Boolean(m.userData.sheet) });
    })()`));
    assert.equal(r.ok, false);
    assert.deepEqual(r.pdCalls, [['B1', 0.88]]);
    assert.equal(r.sheet, false);
  });

  it('left cutting by itself: sheet, clamps and grooves stay, the gantry runs on', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.avid4896, m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 }), u = m.userData;
      const rec = { key: 'avid4896', alone: true, startAt: Date.now(), durMs: 60000, job: { make: 'workbench top' } };
      w0.cycles.push(rec);
      def.onBuilt(m);
      const out = { sheet: Boolean(u.sheet), running: Boolean(u.runLoop), clamps: u.clamps.map((c, i) => Math.hypot(c.position.x - routerClampSpot(i).x, c.position.z - routerClampSpot(i).z)) };
      routerClear(m);
      return JSON.stringify(out);
    })()`));
    assert.ok(r.sheet && r.running);
    r.clamps.forEach(d => assert.ok(d < 1e-6));
  });
});
