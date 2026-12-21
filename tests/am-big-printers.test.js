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
  const ctx = createGameContext(['js/machinemodels.js'], { THREE });
  const add = src('js/additive.js'), gar = src('js/garage.js');
  runInCtx(ctx, `
    var keloGroup = new THREE.Group();
    var carriedObject = null, __set = [], __said = [];
    function setCarriedObject(o, ms, opts) { __set.push({ o, opts }); carriedObject = o; if (!o && opts && opts.placed) opts.placed(null); }
    async function keloHandoffSettled() {}
    function keloHandoffDispose() {}
    var keloReach = { fn: null };
    function setKeloReach(fn) { keloReach.fn = fn; }
    function clearKeloReach(fn) { if (!fn || keloReach.fn === fn) keloReach.fn = null; }
    var wsCycleRun = null, workshopTrip = { vehicle: null }, wsModels = {};
    function perfEvery() {}
    function useWorkshopSupply() {}
    function machineSkill() {}
    function wsWhat(n) { return 'the ' + n; }
    async function machineStep(ctx, title, ms, anim) { __said.push(title); for (let i = 0; i <= 10; i++) if (anim) anim(i / 10, i * 0.1); }
  `);
  runInCtx(ctx, slice(gar, 'function garageCanCarry', '// The side of the car on the lift'));
  runInCtx(ctx, slice(gar, 'async function garageTake', '\n// A job stopped part way (he was called away'));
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
      const dmls = dmlsPrinterModel(), edm = wireEdmModel(), fur = furnaceModel(), bench = new THREE.Group();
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
      return JSON.stringify({ cakeIn, cakeOut, rolled: +(maxZ - z0).toFixed(3), back: Math.abs(u.unit.position.z - z0) < 1e-6, hidden: !u.unit.visible, handsOn, holding: Boolean(carriedObject) });
    })()`);
    const o = JSON.parse(r);
    assert.equal(o.cakeIn, true, 'he lifts it out in its cake');
    assert.equal(o.cakeOut, false, 'the cake is gone after depowdering');
    assert.ok(o.rolled > 0.3, `unit rolled out ${o.rolled}`);
    assert.ok(o.back && o.hidden, 'and back in');
    assert.ok(o.handsOn >= 10, 'his hands on its handle while it rolls');
    assert.equal(o.holding, true, 'the parts in his hands');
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
