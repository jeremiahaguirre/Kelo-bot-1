'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// The crusher and screens run on their own: he starts the plant, leaves, and comes back after 20 game minutes
function load() {
  const ctx = createGameContext([]);
  const src = fs.readFileSync(path.join(ROOT, 'js/quarry.js'), 'utf8');
  const fn = name => src.match(new RegExp(`(async )?function ${name}\\b[\\s\\S]*?\\n    }\\n`))[0];
  runInCtx(ctx, 'var WORLD_DAY_MS = 12 * 60 * 60 * 1000; function worldHoursMs(h) { return h * WORLD_DAY_MS / 24; } function jobMinutesMs(m) { return m * WORLD_DAY_MS / 1440; } async function jobPhase() {}');
  runInCtx(ctx, src.match(/^const QUARRY_CRUSH_GAME_H.*$/m)[0].replace(/^const/, 'var'));
  runInCtx(ctx, 'var quarryBusy = null, quarryJobActive = false, quarryNoBlastDiaryKey = null;');
  runInCtx(ctx, src.match(/^const QUARRY_DRILL_MIN.*$|^const QUARRY_NOSE.*$|^var QUARRY_MAGAZINE.*$/gm).join('\n').replace(/^const/gm, 'var'));
  ['quarryShift', 'quarryMuckAt', 'quarryInSeat', 'quarryBringExcavator', 'quarryCrushRunning', 'quarryCrushStart', 'quarryCrushResume', 'quarryRunShift'].forEach(n => runInCtx(ctx, fn(n)));
  runInCtx(ctx, `
    globalThis.Q = { log: [], stock: { aggregate: 0, gravel: 0, fines: 0 }, shifts: 0, face: 0, benches: 0 };
    globalThis.state = { diaryEntries: [], speechBubble: '', quarry: Q };
    globalThis.SITE = { quarry: { office: { x: 0, z: 0 }, crusher: { x: 10, z: 0 } } };
    globalThis.GROUND_JOBS = { quarrying: { materials: [{ re: /dynamite/ }] } };
    globalThis.QUARRY_MOUTH = { x: 50, z: 50 };
    globalThis.QUARRY_SPLIT = { aggregate: 0.5, gravel: 0.3, fines: 0.2 };
    globalThis.QUARRY_SHIFT_T = 100; globalThis.QUARRY_SHIFTS_PER_BENCH = 4;
    globalThis.QUARRY_EXCAVATOR_RE = /excavator/; globalThis.QUARRY_TRUCK_RE = /dump truck/;
    globalThis.hasItem = () => true;
    globalThis.quarryState = () => Q;
    globalThis.quarryShotFace = () => ({ x: 43, z: 43 });
    globalThis.quarryTipIntoHopper = async (tr, on, say, work) => { drives.push({ id: tr.id, into: 'hopper', ...on }); tr.load = 0; work.delivered = true; Q.crush = { tipped: Date.now(), until: 0 }; return true; };
    // (his excavator and dump truck: a shift needs both)
    const digger = { id: 'digger', name: 'An excavator', x: 0, z: 0 }, truck = { id: 'truck', name: 'A dump truck', load: 0, x: 7, z: 0, rotY: -Math.PI / 2 };
    globalThis.vehicleMeshes = { truck: {} }; globalThis.drives = [];
    globalThis.quarryMachine = re => (re === QUARRY_EXCAVATOR_RE ? digger : truck);
    globalThis.driveVehicle = async (v, to, say, opts) => { drives.push({ id: v.id, x: Math.round(to.x), z: Math.round(to.z), ...(opts || {}) }); return true; }; globalThis.truckTip = async () => {}; globalThis.renderVehicles3D = () => {};
    globalThis.work = [];
    globalThis.quarryWorkAt = async (spot, ms, pose, mood) => { work.push({ ms, mood }); return true; };
    globalThis.blastRock = async () => ({ ok: true });
    globalThis.quarryConsumeExplosive = () => {};
    globalThis.renderAllUI = () => {}; globalThis.savePersistentBrainState = () => {};
    globalThis.quarrySupplyPlants = () => 0; globalThis.quarrySell = () => ({ t: 0, cash: 0 });
    globalThis.quarryRefresh = () => {}; globalThis.quarryNote = () => {};
    globalThis.waits = [];
    globalThis.agendaWait = (id, w) => { waits.push(w); };
    globalThis.agendaDone = () => {};
  `);
  return ctx;
}

describe('quarry: the crusher is a plant that runs unattended', () => {
  it('he starts it, the shift waits 20 game minutes with him free, then he walks back and the stone is made', async () => {
    const ctx = load();
    const r = await runInCtx(ctx, `(async () => {
      const out = {};
      const t0 = Date.now();
      out.first = await quarryShift();
      out.until = Q.crush && Q.crush.until - t0;
      out.running = quarryCrushRunning();
      out.workFirst = work.map(w => w.mood + ':' + w.ms);
      out.noLongWait = work.every(w => w.ms < 8000 || !/crush/i.test(w.mood));
      work.length = 0;
      out.again = await quarryShift();
      out.walkedWhileRunning = work.length;
      out.stockWhileRunning = Q.stock.aggregate;
      Q.crush.until = Date.now() - 1;
      out.running2 = quarryCrushRunning();
      out.done = await quarryShift();
      out.workDone = work.map(w => w.mood + ':' + w.ms);
      out.crush = Q.crush; out.stock = Q.stock.aggregate; out.shifts = Q.shifts;
      return out;
    })()`);
    assert.equal(r.first, 'crushing');
    // (loaded beside the excavator it rolls straight ahead first, and he stays in the seat on to the crusher's hopper)
    const d = JSON.parse(runInCtx(ctx, 'JSON.stringify(drives.slice(-2))'));
    assert.deepEqual([d[0].id, d[0].x, d[0].z, d[0].stayIn, d[1].id, d[1].seated], ['truck', 7, 10, true, 'truck', true]);
    // 20 game minutes: 1/72 of a 12 h real world day = 600 s real
    assert.ok(r.until >= 599000 && r.until <= 600500, `crusher runs ${r.until} ms`);
    assert.equal(r.running, true);
    assert.ok(r.workFirst.includes('Starting the crusher and screens:3000'), r.workFirst.join());
    assert.equal(r.noLongWait, true, 'no long crushing wait with him standing at the crusher');
    assert.equal(r.again, 'crushing');
    assert.equal(r.walkedWhileRunning, 0, 'he does not stand by the crusher while it runs');
    assert.equal(r.stockWhileRunning, 0, 'nothing on the stockpiles before the load is through');
    assert.equal(r.running2, false);
    assert.equal(r.done, true);
    assert.deepEqual([...r.workDone], ['Shutting down the crusher:3000']);
    assert.equal(r.crush, null);
    assert.equal(r.stock, 50);
    assert.equal(r.shifts, 1);
  });

  it('the shift task waits on the clock while the crusher runs, and an old save without a crusher run starts a shift as before', async () => {
    const ctx = load();
    const r = await runInCtx(ctx, `(async () => {
      Q.crush = { tipped: Date.now(), until: Date.now() + 5000 };
      const res = await quarryRunShift({ id: 't1' });
      const w = waits[0];
      const freed = !state.isPracticing && quarryBusy === null;
      Q.crush = undefined; work.length = 0;
      const fresh = await quarryShift();
      return { res, type: w && w.type, until: w && w.until === Q.crush?.until, wUntil: w && w.until > Date.now(), freed, fresh, drilled: work[0] && work[0].mood };
    })()`);
    assert.equal(r.res, 'waiting');
    assert.equal(r.type, 'time');
    assert.equal(r.wUntil, true);
    assert.equal(r.freed, true, 'he is free while the plant runs');
    assert.equal(r.fresh, 'crushing');
    assert.equal(r.drilled, 'Drilling the blast holes');
  });
});
