'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { createGameContext, runInCtx, getState } = require('./harness');

// A machine job cut off by a reload goes on where it was, wherever that was: booked once, nothing used twice (BUG-249).
// The machine here has four stops: supplies used in the first, in the second before its long hands-on step, and in the last two.
const LOG = [];   // (what happened over all the reloads of one job)
function setup(saved = null, { stopAt = null, alone = false } = {}) {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/signs.js', 'js/machinemodels.js', 'js/workshopbuilding.js', 'js/realplaces.js', 'js/machines.js', 'js/additive.js', 'js/cnc.js',
    'js/electronicsline.js', 'js/electronics.js', 'js/garage.js', 'js/garagehall.js', 'js/glassstudio.js', 'js/woodshop.js'
  ], { THREE, performance: { now: () => Date.now() * 200 }, setInterval: () => 0, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 1)) });
  Object.assign(ctx, { savedState: saved, STOP: stopAt, ALONE: alone, note: q => { LOG.push(q); } });
  runInCtx(ctx, `
    savePersistentBrainState = () => {}; renderAllUI = () => {}; showToast = () => {}; buildWorkshop3D = () => {};
    if (savedState) Object.assign(state, JSON.parse(savedState));
    var queued = []; doWhenFree = (fn, o = {}) => { if (!queued.some(q => q.key === o.key)) queued.push({ fn, key: o.key }); };
    runQueued = async () => { const go = queued; queued = []; for (const q of go) await q.fn(); return go.map(q => q.key.replace(/:.*/, '')); };
    machineKnown = () => true; machineReady = () => true; wsLiftHeavySupplies = async () => ({ ok: true, light: [] });
    asked = []; wsFetchSupplies = async (def, job) => { asked = jobNeeds(def, job); return { ok: true, fetched: [] }; };
    wsHeavyPD = () => null; wsWorldHourMs = () => 1;
    supplyOwned = k => 'A ' + k; isConsumableItem = () => true; useUpItem = (n, k) => { note('used ' + n.slice(2)); return { used: k }; };
    WS_CYCLES.testmill = { step: /^The long step/, hours: 1, alone: ALONE };
    ['s0', 's1', 's2', 's3', 'after'].forEach(k => { WORKSHOP_SUPPLIES[k] = { ask: 'A ' + k, kind: 'consumable' }; });
    // (at a place named STOP the page is closed: nothing after it happens)
    at = async where => { if (where === STOP) { hit(); await new Promise(() => {}); } };
    machineStep = async (ctx, title) => { const r = wsCycleRun; if (r.leave) return; if (/^The long step/.test(title) && !r.collecting) await wsCycleStep(ctx, WS_CYCLES.testmill, title, () => {}); };
    registerWorkshopMachine({ key: 'testmill', name: 'Test mill', floor: 1, needs: ['s0', 's1', 's2', 's3'], plan(job) {
      const kind = Math.random(), uses = async (i, more) => { await at(i + ' begins'); useWorkshopSupply('s' + i, 1, ''); await at(i + ' used'); if (more) await more(); await at(i + ' ends'); return true; };
      return { title: 'A test', product: 'A part ' + kind.toFixed(6), finish: () => { addMadeThing('A part ' + kind.toFixed(6), 'test', {}); note('finished'); }, collect: async () => {},
        stops: [0, 1, 2, 3].map(i => ({ key: 'testmill', floor: 1, act: ctx => uses(i, i === 1 ? async () => { await machineStep(ctx, 'The long step'); if (!wsCycleRun.leave) useWorkshopSupply('after', 1, ''); } : null) })) };
    } });
    addMadeThing = name => { note('made ' + name); };
    goIntoWorkshop = async plan => { const r = []; await at('on his way'); for (const st of plan.stops) { if (plan.leave && plan.leave()) break;
      workshopTrip.stop = { key: st.key || null, i: plan.stops.indexOf(st), origIdx: st.origIdx };
      r.push(await st.act({ say() {}, work() {}, wait: async () => {}, animate: async () => {} })); } return r; };
  `);
  return { ctx, state: getState(ctx), run: code => runInCtx(ctx, code) };
}
const cutAt = (g, start) => new Promise((done, fail) => { g.ctx.hit = () => { g.cut = true; done(JSON.stringify({ ...g.state, isPracticing: false, isBusy: false })); }; Promise.resolve(start()).catch(fail); });
const count = q => LOG.filter(x => x === q).length;
async function toTheEnd(g) {
  for (let i = 0; i < 6; i++) { g.run('(state.workshop.cycles || []).forEach(c => { c.startAt -= c.durMs + 1; }); wsCycleTick()'); await g.run('runQueued()'); }
}
function once(g, where, queued) {
  const w = g.state.workshop;
  assert.equal(w.log.length, 1, `${where}: booked ${w.log.length} times`);
  assert.equal(w.log[0].ok, true, where);
  assert.equal(count('finished'), 1, `${where}: finished once`);
  assert.equal(LOG.filter(x => /^made/.test(x)).length, 1, where);
  for (const s of ['s0', 's1', 's2', 's3']) assert.equal(count('used ' + s), 1, `${where}: ${s} used ${count('used ' + s)} times`);
  assert.equal(w.going, undefined, where); assert.equal(w.cycles.length, 0, where);
  if (queued) assert.equal(w.queue.length, 0, `${where}: the queued job is off the queue`);
}
// (at most two seconds: a place never come to is a failure, not a wait without an end)
const goesTo = async g => { for (let i = 0; !g.cut; i++) { if (i > 200) throw new Error('never came to ' + g.ctx.STOP); await new Promise(r => setTimeout(r, 5)); await Promise.race([toTheEnd(g), new Promise(r => setTimeout(r, 100))]); } };
const PLACES = ['on his way', ...[0, 1, 2, 3].flatMap(i => [`${i} begins`, `${i} used`, `${i} ends`])];

describe('a machine job cut off by a reload (BUG-249)', () => {
  for (const alone of [false, true]) {
    it(`goes on wherever it was cut off, booked once and nothing used twice (its long step ${alone ? 'runs by itself' : 'by hand'})`, async () => {
      for (const where of PLACES) {
        LOG.length = 0;
        let g = setup(null, { stopAt: where, alone });
        // (what comes after a machine that runs by itself: cut in the visit in which he collects it)
        const saved = await cutAt(g, async () => { g.run('void runMachineJob("testmill", { make: "x" })'); await goesTo(g); });
        g = setup(saved, { alone });
        await toTheEnd(g);
        once(g, where);
      }
    });
  }
  it('cut off a second time on its way back, and a third: still once', async () => {
    LOG.length = 0;
    let saved = null, first = true;
    for (const where of ['0 used', '0 ends', '1 used', '2 used', '3 ends']) {
      const g = setup(saved, { stopAt: where }), begin = first; first = false;
      saved = await cutAt(g, () => { if (begin) g.run('void runMachineJob("testmill", {})'); else return goesTo(g); });
    }
    const g = setup(saved);
    await toTheEnd(g);
    once(g, 'five times');
  });
  it('the same plan comes out again: the product he began is the one he makes', async () => {
    LOG.length = 0;
    const a = setup(null, { stopAt: '0 used' }), saved = await cutAt(a, () => a.run('void runMachineJob("testmill", {})')), was = JSON.parse(saved).workshop.going.product;
    const g = setup(saved);
    await toTheEnd(g);
    assert.equal(LOG.find(x => /^made/.test(x)), 'made ' + was);
  });
  it('what a stop has used up is not fetched again, the rest is', async () => {
    LOG.length = 0;
    const a = setup(null, { stopAt: '1 begins' }), saved = await cutAt(a, () => a.run('void runMachineJob("testmill", {})'));
    const g = setup(saved);
    await toTheEnd(g);
    assert.deepEqual(Array.from(g.run('asked')), ['s1', 's2', 's3']);
  });
  it('a job off the queue: not queued again beside the one that goes on, and off the queue when it is done', async () => {
    for (const [where, alone] of [['0 used', false], ['1 ends', false], ['0 used', true], ['1 ends', true]]) {
      LOG.length = 0;
      const q = { id: 'q1', machine: 'testmill', job: {}, priority: 1, status: 'running', batchCount: 1 };
      let g = setup(null, { stopAt: where, alone });
      g.state.workshop = { ...(g.state.workshop || {}), queue: [q] };
      const saved = await cutAt(g, () => g.run('void runMachineJob("testmill", { queued: { id: "q1", priority: 1, job: {}, board: null } })'));
      g = setup(saved, { alone });
      g.run('window.dispatchEvent({ type: "DOMContentLoaded" })');
      await new Promise(r => setTimeout(r, 20));
      assert.ok(!g.state.workshop.queue.some(x => x.status === 'queued'), `${where}: ${JSON.stringify(g.state.workshop.queue)}`);
      await toTheEnd(g);
      once(g, where + ' queued', true);
    }
  });
  it('he can\'t get there: tried five times, then let go, the queued job back in the queue', async () => {
    LOG.length = 0;
    const a = setup(null, { stopAt: '0 used' }), saved = await cutAt(a, () => { a.run('workshopState().queue = [{ id: "q1", machine: "testmill", job: {}, status: "running", batchCount: 1 }]; void runMachineJob("testmill", { queued: { id: "q1", job: {} } })'); });
    const g = setup(saved);
    g.run('goIntoWorkshop = async () => false');
    await toTheEnd(g);
    assert.equal(g.state.workshop.going.tries, 1, 'not again at once');
    for (let i = 0; i < 4; i++) { g.run('wsGoingNextAt = 0'); await toTheEnd(g); }
    assert.equal(g.state.workshop.going, undefined);
    assert.equal(g.state.workshop.queue[0].status, 'queued');
    assert.equal(g.state.workshop.log.length, 0);
  });
  it('another job asked for before he is back at it waits for it', async () => {
    LOG.length = 0;
    const a = setup(null, { stopAt: '0 used' }), saved = await cutAt(a, () => a.run('void runMachineJob("testmill", {})'));
    const g = setup(saved);
    assert.equal(await g.run('runMachineJob("fdm", {})'), false);
    assert.deepEqual(Array.from(await g.run('runQueued()')), ['ws-go-on']);
    once(g, 'asked for another');
  });
  it('an old save has no such record: a half-done long step goes on as before', async () => {
    LOG.length = 0;
    const g = setup();
    g.run(`workshopState().cycles = [{ id: 'cyc-old', key: 'testmill', job: {}, product: 'A part', title: 'The long step', alone: false, startAt: Date.now(), durMs: 1, doneMs: 0, stopIdx: 1, stopKey: 'testmill', floor: 1 }]`);
    await toTheEnd(g);
    assert.equal(g.state.workshop.log.length, 1);
    assert.equal(count('used s0'), 0); assert.equal(count('used s2'), 1); assert.equal(count('finished'), 1);
  });
});

describe('where each job goes on', () => {
  it('a wheel or a rotor he was carrying is on the hub again after a reload: from the wrench on, and up on the lift first', () => {
    const g = setup();
    g.run(`state.vehicles = [{ id: 'v1', name: 'A pickup truck', kind: 'pickup', x: 0, z: 0 }]; vehicleSizeOf = () => ({ x: 5, y: 2, z: 2 }); garageHallWanted = () => false; OIL_FLOOR_KINDS = new Set(); KELO_SHOULDER = { y: 1.6 }; isTracked = () => false;`);
    const from = (service, i) => Array.from(g.run(`{ const p = WORKSHOP_MACHINES.garage.plan({ vehicle: state.vehicles[0], service: '${service}' }); __q = wsStopsFrom(p, ${i}).map(s => s.origIdx); } __q`));
    assert.deepEqual(from('tires', 0), [0, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual(from('tires', 3), [0, 2, 3, 4, 5, 6]);
    assert.deepEqual(from('tires', 6), [6]);
    assert.deepEqual(from('brakes', 3), [0, 2, 3, 4, 5, 6]);
    assert.deepEqual(from('battery', 1), [0, 1, 2]);
  });
  it('every machine\'s job, cut off at any stop: on from a stop it has, never past it but where the piece itself waits further on', () => {
    const g = setup();
    const bad = g.run(`{ const bad = []; renderAllUI = () => {}; Object.values(WORKSHOP_MACHINES).filter(d => d.plan && !/^(garage|testmill)$/.test(d.key)).forEach(d => {
      const p = d.plan({}), n = p.stops.length;
      for (let i = -1; i <= n; i++) { const l = wsStopsFrom(p, i, d.key).map(s => s.origIdx); if (i >= n ? l.length : !l.length || l[l.length - 1] !== n - 1 || l.some((q, k) => k && q <= l[k - 1]) || (l[0] > Math.max(0, i) && !(d.key === 'glassstudio' && i === 5 && l[0] === 6))) bad.push(d.key + ' ' + i + ': ' + l); }
    }); __bad = bad; } __bad`);
    assert.deepEqual(Array.from(bad), []);
  });
  it('whoever wraps runMachineJob hands the record on (js/maintenance.js did not: no garage job was ever gone on with, live)', () => {
    const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'js');
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/runMachineJob = async function \((.*)\) \{/g)) assert.match(m[1], /again/, f);
  });
});
