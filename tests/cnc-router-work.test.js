'use strict';

// The router job by his hands (coordinator, 2026-12-21), js/cnc.js routerPlan, on the real-size router model:
//   - two stops (set-up and cut; unload) and a plan.collect, so the cut can run by itself once js/machines.js WS_CYCLES
//     lets the router's cycle be alone
//   - a full 2440 x 1220 mm sheet on the bed (with forkliftSheetToBed when it exists: it is called, and a refusal stops
//     the job); the four hold-down clamps go by hand from their parking spots on the loading end to the sheet's corners
//     (taken while shown, shown again only as he sets each down) and back after the cut
//   - his hand on a clamp only once he has walked and turned to it (no hand target during a walk), within his reach
//     (1.0 unit from him on the ground plane: his arm 0.70 + leaning in from the hips; live, 60 fps, 1.08 out still ended
//     2.3 cm off), and his arms never crossed (keloLeftArm is the -x one)
//   - left running by itself: the sheet, clamps and grooves stay and the gantry goes on along the path
//   - (WS glass+CNC #4, #5) the sheet onto the bed by the forklift run before the job's own trip (plan.afterLift): the sheet
//     where the run left it, squared up to the bed's loading end by his push (hands on its back edge); after the cut
//     the chips vacuumed with the wand (gone as the nozzle passes), then the part and the skeleton, each under 25 kg,
//     lifted off at the loading end and set on the pallet at the P/D
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');

async function shop() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js'], { THREE });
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
    var PD_AT = null;
    function wsHeavyPD(k) { return { key: 'B1', machine: k, x: PD_AT ? PD_AT.x : 0, z: PD_AT ? PD_AT.z : 0 }; }
    function northBuildingToWorld(x, z) { return { x, z }; }
    var FL_PALLET_DECK = 0.1525;
    async function garageTake(copy, from) { log.push('take' + (from.visible ? '' : ' (hidden!)')); from.visible = false; return true; }
    async function garageSetDown(part) { log.push('set down' + (part.visible ? ' (already shown!)' : '')); part.visible = true; }
    var reachLog = [], crossLog = [];
    function sample(title) {
      scene.updateMatrixWorld(true);
      const h = keloReachNow ? keloReachNow() : null;
      if (h && h.r) reachLog.push({ title, d: Math.hypot(h.r.x - keloGroup.position.x, h.r.z - keloGroup.position.z), walking });
      // (his own frame: keloLeftArm hangs at -x, keloRightArm at +x; l past r there is a pair of crossed arms;
      // one hand ahead of the other on the slanted wand comes to -0.04)
      if (h && h.l && h.r) crossLog.push({ title, dx: keloGroup.worldToLocal(h.r.clone()).x - keloGroup.worldToLocal(h.l.clone()).x });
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
      m.userData.machineKey = k;
      // (its P/D 0.9 m off the frame's +x end, a pallet standing on it)
      const p = m.userData.frame.localToWorld(new THREE.Vector3(m.userData.w / 2 + 0.9, 0, 0));
      PD_AT = { x: p.x, z: p.z };
      const pal = new THREE.Group(); pal.userData.isPallet = true; pal.position.set(p.x, 0, p.z); pal.scale.setScalar(1.5); scene.add(pal);
      scene.updateMatrixWorld(true);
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
      out.clampsAt = u.clamps.map((c, i) => { const sp = routerClampSpot(i, routerSheetX(m)); return Math.hypot(c.position.x - sp.x, c.position.z - sp.z); });
      out.grooves = u.grooves.filter(Boolean).length;
      // (the wand and the sanding block, parked: clear of the sheet, so nothing lifted off goes through them)
      scene.updateMatrixWorld(true);
      const sb = new THREE.Box3().setFromObject(u.sheet); sb.max.y += 1; sb.min.y -= 1;
      out.toolsClear = [u.wand, u.sander].map(t => !new THREE.Box3().setFromObject(t).intersectsBox(sb));
      out.log1 = log.slice();
      log.length = 0;
      await plan.collect(stepCtx(def, m), 'Stopping the spindle');
      out.unload = await plan.stops[1].act(stepCtx(def, m));
      out.log2 = log.slice();
      out.parked = u.clamps.map(c => Math.hypot(c.position.x - c.userData.park.x, c.position.z - c.userData.park.z));
      out.sheetGone = !u.sheet && !u.grooves.length && !(u.pieces || []).length;
      out.chips = (u.chips || []).flat().length;
      out.vacuumed = said.filter(t => /Vacuuming the chips off/.test(t)).length;
      out.onPallet = (u.onPallet || []).map(o => { let p = o.parent; return p && p.userData.isPallet; });
      out.wandHome = u.wand ? Math.hypot(u.wand.position.x - u.wand.userData.park.x, u.wand.position.z - u.wand.userData.park.z) : null;
      out.walkHands = reachLog.filter(s => s.walking).length;
      out.maxReach = Math.max(...reachLog.map(s => s.d)); out.worst = reachLog.filter(s => s.d > 0.8).map(s => s.title + ' ' + s.d.toFixed(2)).slice(0, 12);
      out.used = used;
      out.pairs = crossLog.length; out.crossed = [...new Set(crossLog.filter(s => s.dx < -0.1).map(s => s.title + ' ' + s.dx.toFixed(2)))].slice(0, 6);
      return JSON.stringify(out);
    })()`));
    assert.ok(r.pairs > 50 && !r.crossed.length, `arms crossed (${r.pairs} two-handed samples): ${r.crossed}`);
    assert.equal(r.stops, 2);
    assert.equal(r.collect, 'function');
    assert.equal(r.cut, true);
    assert.ok(Math.abs(r.sheet[0] - 2.44) < 0.01 && Math.abs(r.sheet[1] - 1.22) < 0.01, `sheet ${r.sheet}`);
    r.clampsAt.forEach((d, i) => assert.ok(d < 1e-6, `clamp ${i} ${d} m off its spot`));
    assert.ok(r.grooves > 0, 'grooves cut');
    assert.deepEqual(r.toolsClear, [true, true], 'the wand and the sanding block hang clear of the sheet');
    assert.deepEqual(r.log1, Array(8).fill(0).map((_, i) => (i % 2 ? 'set down' : 'take')));
    // (the four clamps off, then the part and the skeleton)
    assert.deepEqual(r.log2, Array(12).fill(0).map((_, i) => (i % 2 ? 'set down' : 'take')));
    assert.equal(r.unload, true);
    assert.equal(r.vacuumed, 6, 'swept from three places on each side');
    assert.equal(r.chips, 0, 'every chip vacuumed off');
    assert.equal(r.wandHome, 0, 'the wand back on its hook');
    assert.deepEqual(r.onPallet, [true, true], 'the part and the skeleton on the pallet at the P/D');
    r.parked.forEach((d, i) => assert.ok(d < 1e-6, `clamp ${i} not back on its parking spot`));
    assert.ok(r.sheetGone, 'the cut sheet taken off');
    assert.equal(r.walkHands, 0, 'no hand target while walking');
    assert.ok(r.maxReach <= 1.0, `his hand ${r.maxReach.toFixed(2)} units from him: ${r.worst}`);
    assert.ok(r.used.includes('plywood') && r.used.includes('clamps') === false, `used ${r.used}`);
  });

  it('the sheet onto the bed by the forklift run first (a refusal stops the job), then squared up by his push', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.avid4896, m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 }), u = m.userData, F = u.frame;
      globalThis.workshopModel = () => m;
      let trips = 0, answer = false;
      globalThis.goIntoWorkshop = async p => { trips++; return p.stops; };
      // (the run leaves its load with its back edge at the frame's loading end, 4 cm off the middle across)
      globalThis.forkliftSheetToBed = async (pd, y, o) => {
        pdCalls.push([pd, y, o.what]);
        if (!answer) return false;
        // (the forklift's own sheet mesh, real size in world units, as js/forklift.js flSheetMesh draws it)
        const load = new THREE.Mesh(new THREE.BoxGeometry(2.44 * 1.6, 0.018 * 1.6, 1.22 * 1.6));
        scene.add(load);
        const e = F.localToWorld(new THREE.Vector3(routerBed(m).end + 0.1 - 2.44 / 2, u.bedTop, 0.04));
        load.position.copy(e); F.getWorldQuaternion(load.quaternion); scene.updateMatrixWorld(true);
        globalThis.__load = load; globalThis.__size0 = new THREE.Box3().setFromObject(load).getSize(new THREE.Vector3());
        o.onBed(load, [load]);
        return true;
      };
      const out = {};
      const p1 = def.plan({ make: 'workbench top' });
      out.visit = typeof p1.visit;
      out.refused = await p1.afterLift({});
      out.trips1 = trips;
      answer = true;
      const p2 = def.plan({ make: 'workbench top' });
      out.loaded = await p2.afterLift({});
      const stops = p2.stops;
      out.trips2 = trips;
      out.same = u.sheet === __load;
      scene.updateMatrixWorld(true);
      const s1 = new THREE.Box3().setFromObject(u.sheet).getSize(new THREE.Vector3());
      out.sizeKept = Math.max(Math.abs(s1.x - __size0.x), Math.abs(s1.y - __size0.y), Math.abs(s1.z - __size0.z));
      out.from = [u.sheet.position.x, u.sheet.position.z];
      out.backEdge0 = u.sheet.position.x + 2.44 / 2;
      // (the sheet moves only while his hands are on its back edge)
      const moves = [];
      let last = u.sheet.position.x;
      const step = machineStep;
      machineStep = async (c, title, ms, anim, sp) => step(c, title, ms, anim && ((k, t) => { anim(k, t); if (u.sheet && Math.abs(u.sheet.position.x - last) > 1e-9) { const h = keloReachNow && keloReachNow(); moves.push(h && h.l ? Math.abs(F.worldToLocal(h.l.clone()).x - (u.sheet.position.x + 1.22)) : 99); last = u.sheet.position.x; } }), sp);
      out.cut = await stops[0].act(stepCtx(def, m));
      machineStep = step;
      out.to = [u.sheet.position.x, u.sheet.position.z];
      out.datum = routerSheetX(m);
      out.bedEnd = routerBed(m).end;
      out.moves = moves.length; out.handOff = Math.max(...moves); out.pdCalls = pdCalls;
      return JSON.stringify(out);
    })()`));
    // (plan.afterLift, js/machines.js: after the stock is up at the P/D, before the job's trip; no visit of its own)
    assert.equal(r.visit, 'undefined');
    assert.equal(r.refused, false);
    assert.equal(r.loaded, true);
    assert.equal(r.trips1 + r.trips2, 0, 'the forklift run is not a trip of the job');
    assert.deepEqual(r.pdCalls, [['B1', 0.88, 'plywood sheet'], ['B1', 0.88, 'plywood sheet']]);
    assert.ok(r.same, "the forklift's own sheet mesh stays on the bed as the router's sheet (no swap)");
    assert.ok(r.sizeKept < 1e-6, `nothing changes size (${r.sizeKept})`);
    assert.ok(r.backEdge0 > r.bedEnd + 0.05, `left past the bed's end (${r.backEdge0.toFixed(2)} > ${r.bedEnd.toFixed(2)})`);
    assert.ok(Math.abs(r.from[1] - 0.04) < 1e-6, 'where the run left it across');
    assert.equal(r.cut, true);
    assert.ok(Math.abs(r.to[0] - r.datum) < 1e-9 && Math.abs(r.to[1]) < 1e-9, `squared up to ${r.datum}: ${r.to}`);
    assert.ok(Math.abs(r.datum + 1.22 - r.bedEnd) < 1e-9, 'its back edge flush with the bed end');
    assert.ok(r.moves > 5 && r.handOff < 1e-6, `it moves only with his hands on its edge (${r.moves} moves, ${r.handOff})`);
  });

  // (the Laguna, 4.06 x 2.29 m, long side to the aisle: from its loading end the sheet's edge was 24 cm out of his reach
  // live, so the slide in from the side takes the sheet along the bed as well, to 2 cm off the datum)
  it('loaded from the long side of a big router: slid across and along by him within reach, 2 cm left to square up', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.laguna, m = build('laguna', { x: 2, z: -3, ry: Math.PI / 2 }), u = m.userData, F = u.frame;
      const p = F.localToWorld(new THREE.Vector3(0, 0, u.d / 2 + 0.9)); PD_AT = { x: p.x, z: p.z }; u.bedBox = null;
      const out = { front: routerBed(m).front };
      u.sheet = mmBox(F, ROUTER_SHEET.l, ROUTER_SHEET.t, ROUTER_SHEET.w, 'ply', 0, u.bedTop, u.d / 2 - ROUTER_SHEET.w / 2 + 0.07);
      u.sheetLoad = routerBed(m).side;
      const ends = [], step = machineStep;
      machineStep = async (c, title, ms, anim, sp) => { const x0 = u.sheet && u.sheet.position.x; const v = await step(c, title, ms, anim, sp); if (/Sliding|Squaring/.test(title)) ends.push([title.split(' ')[0], u.sheet.position.x - x0, u.sheet.position.z]); return v; };
      keloGroup.position.set(machineStand(def).x, 0, machineStand(def).z);
      out.cut = await def.plan({}).stops[0].act(stepCtx(def, m));
      out.ends = ends; out.off = u.sheet.position.x - routerSheetX(m);
      out.reach = Math.max(...reachLog.filter(s => /Sliding|Squaring/.test(s.title)).map(s => s.d));
      return JSON.stringify(out);
    })()`));
    assert.ok(r.front !== 0 && r.cut === true);
    const across = r.ends.filter(e => e[0] === 'Sliding'), square = r.ends.filter(e => e[0] === 'Squaring');
    assert.ok(across.length >= 3 && Math.abs(across[across.length - 1][2]) < 1e-9, `slid across: ${JSON.stringify(r.ends)}`);
    assert.ok(square.length === 1 && Math.abs(square[0][1]) < 0.021, `squared up: ${JSON.stringify(square)}`);
    assert.ok(Math.abs(r.off) < 1e-9);
    assert.ok(r.reach < 1.15, `his hand ${r.reach.toFixed(2)} units from him`);
  });

  it('the part and the skeleton each weigh under 25 kg (sign or part, plywood or MDF); the toolpath on the sheet', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(() => {
      const m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 }), def = WORKSHOP_MACHINES.avid4896;
      const kg = [true, false].flatMap(sign => [true, false].map(mdf => { const p = routerPieces(sign, mdf); return [p.partKg, p.skeletonKg, p.sheetKg]; }));
      const pts = [true, false].map(sign => routerPath(def, sign, m));
      const sx = routerSheetX(m);
      const inside = pts.every(ps => ps.every(p => Math.abs(p.x - sx) <= 1.22 && Math.abs(p.z) <= 0.61));
      const near = [true, false].map(sign => { const ps = routerPath(def, sign, m), b = routerBed(m); return (sx + b.side * 1.22) - b.side * Math.max(...ps.map(p => b.side * p.x)) * b.side; });
      return JSON.stringify({ kg, inside, near });
    })()`));
    r.kg.forEach(([p, s, all]) => { assert.ok(p < 25 && s < 25, `part ${p.toFixed(1)} kg, skeleton ${s.toFixed(1)} kg`); assert.ok(Math.abs(p + s - all) < 1e-9); });
    assert.ok(r.inside, 'the toolpath stays on the sheet');
    r.near.forEach(d => assert.ok(Math.abs(d - 0.05) < 1e-9, `the part's near end ${d} m from the back edge`));
  });

  it('left cutting by itself: sheet, clamps and grooves stay, the gantry runs on', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const def = WORKSHOP_MACHINES.avid4896, m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 }), u = m.userData;
      const rec = { key: 'avid4896', alone: true, startAt: Date.now(), durMs: 60000, job: { make: 'workbench top' } };
      w0.cycles.push(rec);
      def.onBuilt(m);
      const out = { sheet: Boolean(u.sheet), running: Boolean(u.runLoop), clamps: u.clamps.map((c, i) => Math.hypot(c.position.x - routerClampSpot(i, routerSheetX(m)).x, c.position.z - routerClampSpot(i, routerSheetX(m)).z)) };
      routerClear(m);
      return JSON.stringify(out);
    })()`));
    assert.ok(r.sheet && r.running);
    r.clamps.forEach(d => assert.ok(d < 1e-6));
  });

  it('an older save with a hands-on cut half done: the sheet, clamps and the grooves so far are on the bed', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(() => {
      const def = WORKSHOP_MACHINES.avid4896, m = build('avid4896', { x: 2, z: -3, ry: Math.PI / 2 }), u = m.userData;
      w0.cycles.push({ key: 'avid4896', alone: false, stopIdx: 0, durMs: 60000, doneMs: 30000, job: { make: 'workbench top' } });
      def.onBuilt(m);
      const all = routerPath(def, false, m).length - 1;
      return JSON.stringify({ sheet: Boolean(u.sheet), at: u.sheet && u.sheet.position.x, datum: routerSheetX(m), grooves: u.grooves.filter(Boolean).length, full: routerPath(def, false, m).filter(p => p.down).length, held: u.runLoop === true });
    })()`));
    assert.ok(r.sheet && Math.abs(r.at - r.datum) < 1e-9, 'the sheet on the bed at its datum');
    assert.ok(r.grooves > 0 && r.grooves < r.full, `part of the cut shown (${r.grooves} of ${r.full})`);
    assert.ok(r.held, 'held where it was, no loop running');
  });
});

describe('BUG-137: a sheet left on the bed before its cut', () => {
  it('is in the save, stays where it lies after a reload, and needs no forklift; one that is nowhere comes up again', async () => {
    const { ctx } = await shop();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      var runs = 0; globalThis.savePersistentBrainState = () => {}; if (typeof state === 'undefined') globalThis.state = {};
      globalThis.forkliftSheetToBed = async (k, y, o) => { runs++; const s = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.018, 1.22)); s.position.set(3, 1, -2); scene.add(s); o.onBed(s); return true; };
      const def = WORKSHOP_MACHINES.avid4896, at = { x: 2, z: -3, ry: Math.PI / 2 }, m = build('avid4896', at), out = {};
      out.first = await def.plan({ make: 'workbench top' }).afterLift({});
      out.saved = JSON.parse(JSON.stringify(w0.bedSheets));
      const p0 = m.userData.sheet.position.clone();
      out.here = routerSheetHere('avid4896', false); out.mdf = routerSheetHere('avid4896', true);
      // the reload: the machine built afresh from the save
      floor.remove(m); w0 = JSON.parse(JSON.stringify(w0));
      const m2 = def.model(); m2.position.copy(m.position); m2.rotation.copy(m.rotation); floor.add(m2); scene.updateMatrixWorld(true);
      def.onBuilt(m2);
      out.moved = m2.userData.sheet ? Math.hypot(m2.userData.sheet.position.x - p0.x, m2.userData.sheet.position.z - p0.z) : 99;
      out.load = Boolean(m2.userData.sheetLoad);
      globalThis.workshopModel = () => m2;
      const plan = def.plan({ make: 'workbench top' });
      out.second = await plan.afterLift({}); out.runs = runs;
      keloGroup.position.set(machineStand(def).x, 0, machineStand(def).z);
      out.cut = await plan.stops[0].act(stepCtx(def, m2));
      out.after = Object.keys(w0.bedSheets).length;
      out.gone = routerSheetHere('avid4896', false);
      return JSON.stringify(out);
    })()`.replace("const def = WORKSHOP_MACHINES.avid4896, at", "globalThis.workshopModel = () => m; const def = WORKSHOP_MACHINES.avid4896, at")));
    assert.equal(r.first, true);
    assert.equal(r.saved.avid4896.mdf, false);
    assert.ok(r.here && !r.mdf);
    assert.ok(r.moved < 0.002, `the sheet ${r.moved} m from where it lay`);
    assert.ok(r.load);
    assert.equal(r.second, true);
    assert.equal(r.runs, 1, 'no second forklift run');
    assert.equal(r.cut, true);
    assert.equal(r.after, 0, 'used up: off the record');
    assert.equal(r.gone, false, 'an empty pallet and an empty bed: not up there');
  });
});
