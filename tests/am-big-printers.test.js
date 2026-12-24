'use strict';

// The big printers' builds come out in his hands (js/additive.js amBigCollect, AM_OUT): collected after the
// unattended build, the piece (the part on its build plate, in its powder cake, in its job box, or alone) is lifted
// out of the printer into his hands, set into each post-processing station as the same piece (the cake falls away
// at the depowder station, the build plate stays in the wire EDM), and set down on the printer bench at the end.
// Everything he carries by hand is under 25 kg (the build plate of an EOS M 290 is 250 x 250 x 25 mm steel).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.join(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const slice = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a + 1); assert.ok(a >= 0 && b > a, `${from} .. ${to}`); return text.slice(a, b); };

async function setup() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/signs.js', 'js/machinemodels.js'], { THREE });
  const add = src('js/additive.js'), gar = src('js/garage.js');
  runInCtx(ctx, `
    var keloGroup = new THREE.Group();
    var carriedObject = null, __set = [], __said = [];
    function setCarriedObject(o, ms, opts) { __set.push({ o, opts }); carriedObject = o; if (!o && opts && opts.placed) opts.placed(null); }
    async function keloHandoffSettled() {}
    async function garageStepTo() {}   // (js/garage.js: his step up to the piece and his bend to it; neither here)
    async function garageBendTo() {}
    function keloHandoffDispose() {}
    var keloReach = { fn: null };
    function setKeloReach(fn) { keloReach.fn = fn; }
    function clearKeloReach(fn) { if (!fn || keloReach.fn === fn) keloReach.fn = null; }
    var wsCycleRun = null, workshopTrip = { vehicle: null }, wsModels = {};
    async function nitrileFor() {} async function nitrileDone() {} async function gloveFor() {} async function gloveDone() {} function workGloveWorn() { return null; } var WORKSHOP_MACHINES = {};   // (js/nitrilegloves.js: its own test)
    function perfEvery() {}
    function placeProduct(o) { return o; }   // (js/realplaces.js: its own test)
    function useWorkshopSupply() {}
    function machineSkill() {}
    function wsWhat(n) { return 'the ' + n; }
    async function machineStep(ctx, title, ms, anim) { __said.push(title); for (let i = 0; i <= 10; i++) if (anim) anim(i / 10, i * 0.1); }
  `);
  runInCtx(ctx, slice(src('js/realplaces.js'), 'const realPlace', '\n// The piece in his hands'));
  runInCtx(ctx, slice(gar, 'function garageCanCarry', '// The side of the car on the lift'));
  runInCtx(ctx, slice(gar, 'async function garageTake', '\n// A job stopped part way (he was called away'));
  runInCtx(ctx, slice(add, 'const DESK = {', '\nconst DESK_ROW') + ';' + slice(add, 'const DESK_WORK', '\n'));
  runInCtx(ctx, slice(add, 'function wsPartOn', '// --- His hands on the work'));
  runInCtx(ctx, slice(add, '// --- His hands on the work', '// --- The desktop prints in his hands'));
  runInCtx(ctx, slice(add, '// The last stop: the print set down', '// A desktop print or a station left'));
  runInCtx(ctx, `var __ctx = m => ({ model: m, say: t => __said.push(t), wait: async () => {}, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10); } });`);
  return { ctx, THREE };
}

describe('the big printers: the build in his hands', () => {
  it('what he carries by hand is under 25 kg', async () => {
    const { ctx } = await setup();
    const out = JSON.parse(runInCtx(ctx, 'JSON.stringify(AM_OUT)'));
    const m = 1.6;
    const plateKg = p => (p.w / m) * (p.t / m) * (p.d / m) * 7850;
    assert.ok(Math.abs(out.dmls.plate.w / m - 0.25) < 0.001 && Math.abs(out.dmls.plate.t / m - 0.025) < 0.001, 'EOS M 290 plate 250 x 25 mm');
    for (const [k, o] of Object.entries(out)) {
      let kg = 0;
      if (o.plate) kg += plateKg(o.plate);
      if (o.cake) kg += (o.cake.w / m) * (o.cake.h / m) * (o.cake.d / m) * (o.cake.mat === 'tiPowder' ? 2500 : 600);
      if (o.box) kg += (o.box.w / m) * (o.box.h / m) * (o.box.d / m) * 4500;
      assert.ok(kg < 25, `${k}: ${kg.toFixed(1)} kg`);
    }
  });

  it('DMLS: the plate out of the chamber, into the wire EDM, the plate stays, the part to the furnace and the bench', async () => {
    const { ctx } = await setup();
    const r = await runInCtx(ctx, `(async () => {
      const name = 'A DMLS-printed stainless steel bracket';
      const dmls = dmlsPrinterModel(), edm = wireEdmModel(), fur = heatFurnaceModel(), bench = new THREE.Group();
      [dmls, edm, fur, bench].forEach((g, i) => { g.position.set(i * 3, 0, 0); g.updateMatrixWorld(true); });
      const log = [];
      await amBigCollect(__ctx(dmls), 'Opening the chamber and lifting the build plate out', 'dmls', name, 0.16);
      log.push({ at: 'printer', holding: Boolean(carriedObject), plate: Boolean(carriedObject && carriedObject.getObjectByName('amPlate')), from: __set[__set.length - 1].opts.from && __set[__set.length - 1].opts.from.isObject3D, left: amFindPart(dmls) ? 1 : 0 });
      await postStop('edm', 'Wire EDM cutting it off the build plate', 4000, null, { part: name, size: 0.16, offPlate: true }).act(__ctx(edm));
      const inEdm = edm.children.filter(c => c.userData.amOldPlate).length;
      log.push({ at: 'edm', holding: Boolean(carriedObject), plate: Boolean(carriedObject && carriedObject.getObjectByName('amPlate')), plateLeft: inEdm });
      await postStop('furnace', 'Stress-relief heat treatment', 4000, null, { part: name, size: 0.16 }).act(__ctx(fur));
      log.push({ at: 'furnace', holding: Boolean(carriedObject), left: amFindPart(fur) ? 1 : 0 });
      await amBenchStop({ size: 0.16 }).act(__ctx(bench));
      const onBench = bench.children.filter(c => c.userData.amName === name);
      log.push({ at: 'bench', holding: Boolean(carriedObject), onBench: onBench.length, shown: onBench.every(c => c.visible), finished: onBench.every(c => !c.userData.amPart) });
      return JSON.stringify({ log, takes: __set.filter(e => e.o).length, puts: __set.filter(e => !e.o).length });
    })()`);
    const { log, takes, puts } = JSON.parse(r);
    assert.deepEqual(log[0], { at: 'printer', holding: true, plate: true, from: true, left: 0 });
    assert.deepEqual(log[1], { at: 'edm', holding: true, plate: false, plateLeft: 1 });
    assert.deepEqual(log[2], { at: 'furnace', holding: true, left: 0 });
    assert.deepEqual(log[3], { at: 'bench', holding: false, onBench: 1, shown: true, finished: true });
    assert.equal(takes, 3, 'out of the printer, the EDM and the furnace');
    assert.equal(puts, 3, 'into the EDM, the furnace and onto the bench');
  });

  it('SLS: the cake falls away at the depowder station; MJF: the build unit rolled out by its handle and back', async () => {
    const { ctx } = await setup();
    const r = await runInCtx(ctx, `(async () => {
      const name = 'An SLS-printed nylon hinge';
      const sls = slsPrinterModel(), dep = depowderStationModel();
      await amBigCollect(__ctx(sls), 'Taking the cooled build cake out', 'sls', name, 0.14);
      const cakeIn = Boolean(carriedObject && carriedObject.getObjectByName('amCake'));
      await postStop('depowder', 'Digging out and depowdering the part', 3500, null, { part: name, size: 0.14, decake: true }).act(__ctx(dep));
      const cakeOut = Boolean(carriedObject && carriedObject.getObjectByName('amCake'));
      carriedObject = null;
      const mjf = mjfPrinterModel(), u = mjf.userData, z0 = u.unit.position.z;
      let maxZ = z0, handsOn = 0;
      const anim0 = __ctx(mjf);
      const c = { ...anim0, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) { fn(i / 10); maxZ = Math.max(maxZ, u.unit.position.z); if (keloReach.fn) handsOn++; } } };
      await amBigCollect(c, 'Rolling the build unit out', 'mjf', 'An MJF-printed nylon gear set', 0.14);
      return JSON.stringify({ cakeIn, cakeOut, rolled: +(maxZ - z0).toFixed(3), back: Math.abs(u.unit.position.z - z0) < 1e-6, hidden: u.unit.visible && Math.abs(z0 - MJF_BAY_Z) < 1e-9, handsOn, holding: Boolean(carriedObject) });
    })()`);
    const o = JSON.parse(r);
    assert.equal(o.cakeIn, true, 'he lifts it out in its cake');
    assert.equal(o.cakeOut, false, 'the cake is gone after depowdering');
    assert.ok(o.rolled > 0.3, `unit rolled out ${o.rolled}`);
    assert.ok(o.back && o.hidden, 'and back in its bay, in sight all the time');
    assert.ok(o.handsOn >= 10, 'his hands on its handle while it rolls');
    assert.equal(o.holding, true, 'the parts in his hands');
  });
});

describe('the printers\' doors (BUG-163)', () => {
  it('SLS, DMLS, EBM, binder and PolyJet: open before he takes the build, his hand on the handle all the way, shut with it in his arm; the leaf keeps its size', async () => {
    const { ctx } = await setup();
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const out = {}, make = { sls: slsPrinterModel, dmls: dmlsPrinterModel, ebm: ebmPrinterModel, binder: binderJetModel, polyjet: polyjetPrinterModel };
      for (const key of Object.keys(make)) {
        carriedObject = null;
        const m = make[key](), u = m.userData, size = () => { const w = p => u.doorLeaf.localToWorld(new THREE.Vector3(p, 0, 0)); return w(0).distanceTo(w(1)); };
        m.scale.set(2, 1.6, 1.3); m.updateMatrixWorld(true);
        const s0 = size(), g0 = u.doorLeaf.localToWorld(new THREE.Vector3(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z));
        let taken = null, gap = 0, swing = 0, stretch = 0;
        const take = wshTake; wshTake = async p => { taken = amDoorIsOpen(u); return take(p); };
        const c = { ...__ctx(m), animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) { fn(i / 10); const q = u.doorLeaf.localToWorld(new THREE.Vector3(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z)), h = keloReach.fn(); swing = Math.max(swing, q.distanceTo(g0)); stretch = Math.max(stretch, Math.abs(size() - s0)); gap = Math.max(gap, Math.min(...[h.l, h.r].filter(Boolean).map(v => v.distanceTo(q)))); } } };
        await amBigCollect(c, 'Out', key, 'A part', 0.14);
        wshTake = take;
        out[key] = { taken, shut: !amDoorIsOpen(u), gap, swing, stretch, holding: Boolean(carriedObject), loose: Boolean(carriedObject && carriedObject.userData.armHold) };
      }
      return JSON.stringify(out);
    })()`));
    for (const [k, o] of Object.entries(r)) {
      assert.ok(o.taken && o.shut && o.holding && !o.loose, k + ' ' + JSON.stringify(o));
      assert.ok(o.swing > (k === 'polyjet' ? 0.3 : 0.4) && o.gap < 1e-6 && o.stretch < 1e-6, k + ' ' + JSON.stringify(o));
    }
  });
});

describe('the MJF build unit on its casters', () => {
  it('towed to the processing station behind him (never through him, its handle toward him), unpacked there, and pushed back into its bay for the next build', async () => {
    const { ctx } = await setup();
    const r = await runInCtx(ctx, `(async () => {
      var wsGroup = new THREE.Group();
      this.wsGroup = wsGroup;
      wsGroup.add(keloGroup);
      this.WORKSHOP_MACHINES = { mjf: { at: { x: -3.0, z: 6.7 }, stand: { x: -3.0, z: 5.6 } }, mjfstation: { at: { x: -0.95, z: 1.95 }, stand: { x: -0.95, z: 2.925 } } };
      this.machineStand = def => def.stand;
      const mjf = mjfPrinterModel(); mjf.position.set(-3.0, 0, 6.7); mjf.rotation.y = Math.PI; wsGroup.add(mjf);
      const u = mjf.userData;
      keloGroup.position.set(-3.0, 0, 5.6);
      // he walks in small steps on the real clock (the unit follows on its own timer), facing where he goes
      const near = [], handle = [];
      const sample = () => { if (u.unit.parent !== wsGroup) return; const d = Math.hypot(u.unit.position.x - keloGroup.position.x, u.unit.position.z - keloGroup.position.z); near.push(d);
        const h = u.unit.localToWorld(new THREE.Vector3(0, 0, 1)).sub(u.unit.getWorldPosition(new THREE.Vector3())); const toK = new THREE.Vector3(keloGroup.position.x - u.unit.position.x, 0, keloGroup.position.z - u.unit.position.z).normalize(); if (__said[__said.length - 1] === 'Pulling the build unit over to the processing station' || __said[__said.length - 1] === 'Taking the empty build unit back to the printer') handle.push(h.x * toK.x + h.z * toK.z); };
      const c = { model: mjf, say: t => __said.push(t), wait: async ms => new Promise(r => setTimeout(r, 30)), animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10); },
        face: (x, z) => { keloGroup.rotation.y = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); },
        walk: async (x, z) => { const x0 = keloGroup.position.x, z0 = keloGroup.position.z, n = Math.ceil(Math.hypot(x - x0, z - z0) / 0.08);
          keloGroup.rotation.y = Math.atan2(x - x0, z - z0);
          for (let i = 1; i <= n; i++) { keloGroup.position.set(x0 + (x - x0) * i / n, 0, z0 + (z - z0) * i / n); await new Promise(r => setTimeout(r, 20)); sample(); } } };
      await amBigCollect(c, 'Rolling the build unit out', 'mjf', 'An MJF-printed nylon gear set', 0.14);
      // (beside the station's end, 5 cm off it, its front flush with the station's: x -0.95 + 0.5 + 0.25 + 0.05,
      // z 1.95 + 0.375 - 0.225; the unit is 0.5 x 0.45 as modelled)
      const atStation = u.unit.parent === wsGroup ? Math.hypot(u.unit.position.x - (-0.15), u.unit.position.z - 2.1) : null;
      const holding = Boolean(carriedObject);
      const towNear = Math.min(...near), towHandle = Math.min(...handle.slice(5)), hs = handle.map(x => +x.toFixed(2)).join(' ');
      carriedObject = null;
      near.length = 0; handle.length = 0;
      await amUnitHome(c, mjf, u.unit);
      return JSON.stringify({ atStation, holding, towNear, towHandle, n: handle.length, hs, home: u.unit.parent === mjf && Math.abs(u.unit.position.z - MJF_BAY_Z) < 1e-6 && u.unit.visible, homeNear: Math.min(...near) });
    })()`);
    const o = JSON.parse(r);
    assert.ok(o.atStation !== null && o.atStation < 0.26, `stands beside the station's end (${o.atStation})`);
    assert.equal(o.holding, true, 'the parts dug out into his hands');
    assert.ok(o.n > 20 && o.towNear > 0.55, `never closer to him than its own half-depth plus his (${o.towNear})`);
    assert.ok(o.towHandle > 0.8, `its handle toward him while towed (${o.towHandle}: ${o.hs})`);
    assert.ok(o.home && o.homeNear > 0.55, `back in its bay, never through him on the way (${o.homeNear})`);
  });
});

describe('his hands already full', () => {
  it('a piece is not taken while he holds something else (a gift from the Post Office stays in his hands)', async () => {
    const { ctx } = await setup();
    const r = await runInCtx(ctx, `(async () => {
      const gift = new THREE.Group(); gift.userData.gift = true; carriedObject = gift;
      const host = new THREE.Group(), piece = new THREE.Group(); host.add(piece);
      const ok = await wshTake(piece);
      return JSON.stringify({ ok, still: carriedObject === gift, shown: piece.visible, inPlace: piece.parent === host, sets: __set.length });
    })()`);
    assert.deepEqual(JSON.parse(r), { ok: false, still: true, shown: true, inPlace: true, sets: 0 });
  });
});

describe('his hands from one target to the next', () => {
  it('travel there smoothly: under 5 cm a frame at 60 fps for a 74 cm move (a held target is followed exactly by js/kelo-ik.js, so it used to jump there in one frame), then stay exactly on it', async () => {
    const { ctx } = await setup();
    const r = runInCtx(ctx, `(() => {
      var __now = 1000; this.performance = { now: () => __now };
      var keloBody = new THREE.Group(); this.keloBody = keloBody;
      const A = new THREE.Vector3(0, 1.2, 0.5), B = A.clone().add(new THREE.Vector3(1.184, 0, 0));   // 74 cm apart (1.6 units a metre)
      var keloIK = { hasReachL: true, hasReachR: true, reachWL: 1, reachWR: 1, reachPosL: A.clone(), reachPosR: A.clone() }; this.keloIK = keloIK;
      const run = target => {
        wshHands(() => target, true);
        let maxStep = 0, frames = 0, last = keloIK.reachPosR.clone();
        for (let i = 0; i < 240; i++) {
          __now += 1000 / 60;
          const p = keloReach.fn();
          const l = p.isVector3 ? p : p.l, rr = p.isVector3 ? p : p.r;
          keloIK.reachPosL.copy(l); keloIK.reachPosR.copy(rr);   // (held, weight 1: js/kelo-ik.js copies the target)
          maxStep = Math.max(maxStep, keloIK.reachPosR.distanceTo(last) / 1.6 * 100); last.copy(keloIK.reachPosR);
          if (!p.isVector3 && p.r.distanceTo(B) < 1e-9 && !frames) frames = i + 1;
          if (p.isVector3 && !frames) frames = i + 1;
        }
        return { maxStep: +maxStep.toFixed(2), frames, end: +keloIK.reachPosR.distanceTo(B).toFixed(6) };
      };
      const pair = run({ l: B, r: B });
      // one point for both hands: the eased move ends on each hand's own side of it (9 cm, as js/kelo-ik.js puts them)
      keloIK.reachPosL.copy(A); keloIK.reachPosR.copy(A); __now += 1000;
      let lastEased = null;
      wshHands(() => B, true);
      for (let i = 0; i < 240; i++) { __now += 1000 / 60; const p = keloReach.fn(); if (p.isVector3) break; lastEased = p; }
      const sideL = lastEased ? +lastEased.l.distanceTo(B.clone().add(new THREE.Vector3(-0.09, 0, 0))).toFixed(3) : null;
      return JSON.stringify({ pair, sideL });
    })()`);
    const o = JSON.parse(r);
    assert.ok(o.pair.maxStep < 5, `per frame at 60 fps ${o.pair.maxStep} cm`);
    assert.ok(o.pair.frames > 20 && o.pair.frames < 120, `there in ${o.pair.frames} frames`);
    assert.equal(o.pair.end, 0, 'then exactly on it');
    assert.ok(o.sideL !== null && o.sideL < 0.03, `both hands: the last eased frame is at the hand's own side of the point (${o.sideL})`);
  });
});

describe('the MJF build unit in the north building (drawn to real size there)', () => {
  it('the scaled unit (1.16 x 0.70 units) is towed out, turned on its casters and pushed sideways into the 0.83-unit gap between the station and the printer, never within 3 cm of a machine, never on him; pulled out and back into its bay at the next build', async () => {
    const { ctx } = await setup();
    runInCtx(ctx, slice(src('js/workshopbuilding.js'), 'function machineCircles', '// --- Materials'));
    const r = await runInCtx(ctx, `(async () => {
      var wsGroup = new THREE.Group(); this.wsGroup = wsGroup; wsGroup.add(keloGroup);
      // (the north building's floor-1 row as placed live (js/workshopnorth.js NORTH_ROWS): all face +x, fronts on
      // x -0.62; the printer model scaled as live, js/workshopnorth.js northMachineModel, so its unit measures 1.155 x 0.704)
      const N = { building: 'north', floor: 1 };
      this.WORKSHOP_MACHINES = { taurus: { ...N, key: 'taurus', at: { x: -3.525, z: 14.61, ry: Math.PI / 2 }, size: { w: 9.18, d: 5.81 } },
        mjfstation: { ...N, key: 'mjfstation', at: { x: -1.365, z: 6.796, ry: Math.PI / 2 }, size: { w: 4.78, d: 1.49 } },
        mjf: { ...N, key: 'mjf', at: { x: -1.635, z: 1.802, ry: Math.PI / 2 }, size: { w: 3.54, d: 2.03 } },
        binder: { ...N, key: 'binder', at: { x: -1.37, z: -1.767, ry: Math.PI / 2 }, size: { w: 1.93, d: 1.5 } } };
      this.NORTH_JIB = { x: 0.3, z: 10.4, m: { plate: 0.9 } };
      this.machineStand = def => { const a = def.at.ry, d = def.size.d / 2 + 0.6; return { x: def.at.x + Math.sin(a) * d, z: def.at.z + Math.cos(a) * d }; };
      const mjf = mjfPrinterModel(); mjf.position.set(-1.635, 0, 1.802); mjf.rotation.y = Math.PI / 2; mjf.scale.set(2.3103, 1.6245, 1.4186); wsGroup.add(mjf);
      const u = mjf.userData, things = amFloorThings({}, WORKSHOP_MACHINES.mjfstation);
      keloGroup.position.set(0.0, 0, 1.802);
      let clear = 9, room = 9, n = 0, worst = null;
      const sample = () => { if (u.unit.parent !== wsGroup) return; n++; u.unit.updateMatrixWorld(true);
        const q = u.unit.worldToLocal(keloGroup.position.clone().setY(0.3)), S = amUnitSize({}, u.unit), sc = u.unit.getWorldScale(new THREE.Vector3());
        clear = Math.min(clear, Math.hypot(Math.max(0, Math.abs(q.x) * sc.x - S.hw), Math.max(0, Math.abs(q.z) * sc.z - S.hd)));
        // (its outline against every machine's real footprint and the jib pillar, the printer it came out of too once
        // it is clear of it)
        const R = amRectOf(u.unit.position.x, u.unit.position.z, u.unit.rotation.y, S.hw, S.hd);
        // (the printer's own footprint is left out: it is towed out of its bay and pushed back in across its front; the
        // live probe checks the printer's drawn body. Where it stands in the gap, its room to the printer is checked below)
        for (const o of things.rects) if (o.key !== 'mjf') { const g = amRectGap(R, o); if (g < room) { room = g; worst = o.key + ' ' + __said[__said.length - 1] + ' ' + [R.x, R.z, u.unit.rotation.y].map(v => +v.toFixed(3)); } } };
      const c = { model: mjf, say: t => __said.push(t), wait: async ms => new Promise(r => setTimeout(r, 30)), animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10); },
        face: (x, z) => { keloGroup.rotation.y = Math.atan2(x - keloGroup.position.x, z - keloGroup.position.z); },
        walk: async (x, z) => { const x0 = keloGroup.position.x, z0 = keloGroup.position.z, k = Math.ceil(Math.hypot(x - x0, z - z0) / 0.03);
          keloGroup.rotation.y = Math.atan2(x - x0, z - z0);
          for (let i = 1; i <= k; i++) { keloGroup.position.set(x0 + (x - x0) * i / k, 0, z0 + (z - z0) * i / k); await new Promise(r => setTimeout(r, 20)); sample(); } } };
      const S = amUnitSize({}, u.unit);
      await amBigCollect(c, 'Rolling the build unit out', 'mjf', 'An MJF-printed nylon gear set', 0.14);
      const spot = amStationSpot({}, WORKSHOP_MACHINES.mjfstation, S, WORKSHOP_MACHINES.mjf.at), parked = Math.hypot(u.unit.position.x - spot.x, u.unit.position.z - spot.z);
      const square = Math.abs(Math.sin(u.unit.rotation.y - spot.ry)), R = amRectOf(u.unit.position.x, u.unit.position.z, u.unit.rotation.y, S.hw, S.hd);
      const sides = things.rects.filter(o => o.key === 'mjf' || o.key === 'mjfstation').map(o => +(amRectGap(R, o) / 1.6 * 100).toFixed(1));
      const obst = amSiteExtras(1).length, holding = carriedObject !== null, said = __said.slice();
      const clearOut = clear, roomOut = room, worstOut = worst; clear = 9; room = 9; carriedObject = null;
      await amUnitHome(c, mjf, u.unit);
      return JSON.stringify({ worstOut, worst, size: [+(S.hw * 2).toFixed(2), +(S.hd * 2).toFixed(2)], turned: Boolean(spot.turned), parked: +parked.toFixed(3), square: +square.toFixed(4), sides, holding,
        roomOut: +(roomOut / 1.6 * 100).toFixed(1), roomHome: +(room / 1.6 * 100).toFixed(1), clearOut: +clearOut.toFixed(3), clearHome: +clear.toFixed(3), n, obst, obstAfter: amSiteExtras(1).length,
        pushed: said.some(t => /sideways into the gap/.test(t)), pulled: __said.some(t => /out of the gap/.test(t)), home: u.unit.parent === mjf && Math.abs(u.unit.position.z - MJF_BAY_Z) < 1e-6 && u.unit.visible });
    })()`);
    const o = JSON.parse(r);
    if (process.env.AM_SHOW) console.log(r);
    assert.ok(Math.abs(o.size[0] - 1.155) < 0.05 && Math.abs(o.size[1] - 0.704) < 0.05, `its size in the building ${o.size}`);
    assert.ok(o.turned && o.pushed, `parked turned, pushed in sideways (${JSON.stringify(o)})`);
    assert.ok(o.parked < 0.01 && o.square < 1e-3, `square in its spot in the gap (${o.parked}, ${o.square})`);
    assert.ok(o.sides.every(v => v >= 3 && v <= 6), `about 4 cm to the printer and to the station (${o.sides})`);
    assert.ok(o.holding, 'the parts dug out into his hands');
    assert.ok(o.roomOut >= 3 && o.roomHome >= 3, `never within 3 cm of a machine (out ${o.roomOut}, home ${o.roomHome} cm: ${o.worstOut}; ${o.worst})`);
    assert.ok(o.n > 100 && o.clearOut > 0.2 && o.clearHome > 0.2, `his middle stays over 0.2 units off its sides (out ${o.clearOut}, home ${o.clearHome})`);
    assert.ok(o.obst > 0 && o.obstAfter === 0, `an obstacle for later walks while parked only (${o.obst}, ${o.obstAfter})`);
    assert.ok(o.pulled && o.home, 'pulled out of the gap and back in its bay');
  });
});

describe('the MJF build unit where the machines really stand (north floor 2)', () => {
  it('BUG-270: he tows it to in front of the gap by the station, turns it, rolls it straight in, never within 3 cm of anything, and out and home again', async () => {
    const { loadReal } = require('./north-real'), { run } = loadReal();
    const r = JSON.parse(await run(`(async () => {
      wnJobTrip.floor = 2;
      const site = northBuildingSite(), G = wnBuilt.north, m = northMachineModel('mjf'), inner = m.userData.inner || m, u = inner.userData, def = WORKSHOP_MACHINES.mjfstation, said = [], y = NORTH_BUILDING.floors[1];
      G.updateMatrixWorld(true); keloGroup = new THREE.Group(); G.add(keloGroup); const s0 = machineStand(WORKSHOP_MACHINES.mjf); keloGroup.position.set(s0.x, y, s0.z);
      wshHands = fn => { __hands = fn; return () => { __hands = null; }; }; let __hands = null, room = 9; tripWalk = undefined;
      const go = async (x, z) => { const a = keloGroup.position.x, b = keloGroup.position.z, n = Math.ceil(Math.hypot(x - a, z - b) / 0.03); for (let i = 1; i <= n; i++) { keloGroup.position.set(a + (x - a) * i / n, y, b + (z - b) * i / n); keloGroup.updateMatrixWorld(true); if (__hands) __hands();
        if (u.unit.parent === G && amParked === null && /beside|by its handle/.test(said[said.length - 1])) { const S = amUnitSize(ctx, u.unit), T = amFloorThings(ctx, def); room = Math.min(room, amRoomAt(T, amRectOf(u.unit.position.x, u.unit.position.z, u.unit.rotation.y, S.hw, S.hd))); } } };
      const ctx = { site, model: m, def: WORKSHOP_MACHINES.mjf, say: t => said.push(t), wait: async () => {}, face: () => {}, animate: async (ms, fn) => { for (let i = 0; i <= 10; i++) fn(i / 10); }, walk: go };
      amWalkLegs = async (c, pts) => { for (const q of pts) await go(q.x, q.z); };
      const z0 = u.unit.position.z, out = G.worldToLocal(u.unit.parent.localToWorld(new THREE.Vector3(u.unit.position.x, 0, z0 + 0.72)));
      amAttachUpright(G, u.unit); await amSlideUnit(ctx, u.unit, out, 'pull', amUnitSize(ctx, u.unit).hd, false);
      const parked = await amUnitToStation(ctx, u.unit), spot = amStationSpot(ctx, def, amUnitSize(ctx, u.unit), WORKSHOP_MACHINES.mjf.at), off = Math.hypot(u.unit.position.x - spot.x, u.unit.position.z - spot.z), P = Boolean(amParked);
      await amUnitHome(ctx, inner, u.unit);
      return JSON.stringify({ parked, aisle: Boolean(spot.aisle), off, P, room: room / 1.6 * 100, said, home: u.unit.parent === inner && Math.abs(u.unit.position.z - MJF_BAY_Z) < 1e-6 });
    })()`));
    assert.ok(r.parked && !r.aisle && r.P && r.off < 0.005, JSON.stringify(r));
    assert.ok(!r.said.some(t => /No way/.test(t)), r.said.join(' | '));
    assert.ok(r.room >= 2.99 && r.room < 100, `room ${r.room} cm`);
    assert.ok(r.home, 'back in its bay');
  });
});
