'use strict';
// js/quarrymachines.js: the tracked jaw crusher and screen plant are his machines. Delivered they park in the yard
// north of the workshop; at the quarry's setup each is folded for the road, moved by driveVehicle (the low-loader,
// js/lowloader.js, for a tracked machine that far) with its working heading, and set to work in its place.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

function setup(stage = 0) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js', 'js/knowhow.js']);
  runInCtx(ctx, `
    state.vehicles = []; state.toolInventory = []; state.riding = null; state.botPos = { x: 0, z: 0 }; state.knowHow = {};
    function renderVehicles3D() {} function renderAllUI() {} var saves = 0; function savePersistentBrainState() { saves++; }
    var DRV_TRACKED = new Set(['dozer', 'excavator', 'paver']), PARK_HEAVY = new Set(['excavator']), PARK_KIND_LEN = {}, DRV_WIDTH_M = {};
    var QP_U = 1.6, QP_CRUSHER = { feedEnd: -7.6 };
    function quarryState() { return { stage: ${stage} }; }
    var hooks = []; function keloEveryFrame(fn) { hooks.push(fn); }
    var clock = 0; function driveGameMs() { return clock; } async function keloNextFrame() { clock += 100; }
    async function waitForArrival() { state.botPos = { ...state.targetPos }; return true; }
    var drives = [];
    async function driveVehicle(v, to, label, opts) { drives.push({ kind: v.kind, fold: v.qpFold, rotY: opts && opts.rotY, to: [to.x, to.z] }); v.x = to.x; v.z = to.z; v.rotY = opts.rotY; return true; }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/quarrymachines.js'), 'utf8'));
  return ctx;
}

describe('quarry plant machines', () => {
  it('a delivered crusher and screen are tracked machines, parked in the yard outside town, hauled like an excavator', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify({
      c: vehicleTypeFor('A mobile jaw crusher').kind, s: vehicleTypeFor('A vibrating screen plant with stackers').kind,
      tracked: DRV_TRACKED.has('crusher') && DRV_TRACKED.has('screenplant'),
      park: [parkingSlotsFor(vehicleTypeFor('A mobile jaw crusher')), parkingSlotsFor(vehicleTypeFor('A vibrating screen plant with stackers'))],
      len: [PARK_KIND_LEN.crusher, PARK_KIND_LEN.screenplant] })`));
    assert.equal(r.c, 'crusher');
    assert.equal(r.s, 'screenplant');
    assert.equal(r.tracked, true);
    assert.deepEqual(r.park, [[[135, -95, Math.PI / 2]], [[160, -115, Math.PI / 2]]]);   // (off Pass Road and the LA railway, BUG-343)
    const [[c], [q]] = r.park;
    assert.ok(Math.hypot(c[0] - q[0], c[1] - q[1]) > 15.2 * 1.6 / 2 + 18.7 * 1.6 / 2, 'room for each to turn on its tracks');
    assert.ok(Math.abs(r.len[0] - 15.2 * 1.6) < 1e-9 && Math.abs(r.len[1] - 18.7 * 1.6) < 1e-9, JSON.stringify(r.len));
  });
  it('setup: the screen folded before it moves, moved to its place facing its working way, swung out after', async () => {
    const ctx = setup();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      state.vehicles.push({ id: 'c', kind: 'crusher', name: 'A mobile jaw crusher', x: 105, z: -60, rotY: 0 },
        { id: 's', kind: 'screenplant', name: 'A vibrating screen plant with stackers', x: 60, z: -62, rotY: 0, qpFold: 0.4 });
      const a = await qmSetUp('crusher'), b = await qmSetUp('screenplant');
      return { a, b, drives, fold: state.vehicles[1].qpFold, set: state.vehicles.map(v => v.qpSet), at: state.vehicles.map(v => [v.x, v.z]),
        places: [qmWorkPlace('crusher'), qmWorkPlace('screenplant')], again: await qmSetUp('crusher'), n: drives.length };
    })()`)));
    assert.equal(r.a, true);
    assert.equal(r.b, true);
    assert.equal(r.drives[1].fold, 1, 'the screen folded for the road before it moved');
    assert.equal(r.fold, 0, 'and swung out to work in its place');
    assert.deepEqual(r.set, [true, true]);
    assert.deepEqual(r.drives.map(d => d.rotY), [0, 0]);
    assert.deepEqual(r.at[0], [r.places[0].x, r.places[0].z]);
    assert.deepEqual(r.at[1], [-175, -192]);
    assert.ok(Math.abs(r.places[0].x - (-190 - 6.2 + 7.6 * 1.6)) < 1e-9, 'the crusher where the fixed one stood: ' + r.places[0].x);
    assert.equal(r.n, 2, 'already in place: not moved again');
  });
  // The rig waits at the quarry until the plant is set up (sent home first, he walked 200 u back from its bay to unfold
  // the screen, live, and the set-up gave up): the drive keeps it (keepRig), the rig goes home after the unfold
  it('setup: the rig is sent home only once the plant is set up', async () => {
    const ctx = setup();
    const r = JSON.parse(JSON.stringify(await runInCtx(ctx, `(async () => {
      state.vehicles.push({ id: 's', kind: 'screenplant', name: 'A vibrating screen plant with stackers', x: 60, z: -62, rotY: 0, qpFold: 1 });
      const seq = [];
      globalThis.llLastRig = 'L'; state.vehicles.push({ id: 'L', kind: 'lowloader', name: 'A low-loader', x: -150, z: -192 });
      globalThis.llRigHome = async ll => { seq.push('home ' + (ll && ll.id) + ' fold ' + state.vehicles[0].qpFold); return true; };
      const base = driveVehicle;
      driveVehicle = async (v, to, label, opts) => { seq.push('drive keepRig ' + Boolean(opts && opts.keepRig)); return base(v, to, label, opts); };
      await qmSetUp('screenplant');
      return seq;
    })()`)));
    assert.deepEqual(r, ['drive keepRig true', 'home L fold 0'], JSON.stringify(r));
  });
  it('setup refused when the machine cannot be moved there', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      state.vehicles.push({ id: 'c', kind: 'crusher', name: 'A mobile jaw crusher', x: 78, z: -60, rotY: 0 });
      driveVehicle = async () => false;
      return { r: await qmSetUp('crusher'), set: Boolean(state.vehicles[0].qpSet), none: await qmSetUp('screenplant') };
    })()`);
    assert.deepEqual({ ...r }, { r: false, set: false, none: null });
  });
  it('old saves: delivered plant becomes his machines before the quarry is set up, not after (the fixed plant stays)', () => {
    for (const [stage, want] of [[2, 2], [4, 0]]) {
      const ctx = setup(stage);
      const n = runInCtx(ctx, `state.toolInventory.push('A mobile jaw crusher', 'A vibrating screen plant with stackers'); qmFromOldSave(); qmFromOldSave(); state.vehicles.length`);
      assert.equal(n, want, 'stage ' + stage);
    }
  });
});
