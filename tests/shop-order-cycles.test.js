'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { createGameContext, runInCtx, getState } = require('./harness');

// Orders and build parts made on machines that run by themselves (BUG-01), work cut off by a reload
// (BUG-02, 03, 08) and cancelled orders (BUG-09)
function setup(saved = null) {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/shopkeeping.js', 'js/bom.js', 'js/assembly.js',
    'js/signs.js', 'js/machinemodels.js', 'js/workshopbuilding.js', 'js/machines.js', 'js/realplaces.js', 'js/additive.js', 'js/cnc.js', 'js/electronics.js', 'js/garage.js',
    'js/glassstudio.js', 'js/woodshop.js', 'js/shopmaker.js', 'js/agenda.js', 'js/agendalinks.js'
  ], { THREE, performance: { now: () => Date.now() * 200 }, setInterval: () => 0, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 1)) });
  ctx.savedState = saved;
  runInCtx(ctx, `
    function savePersistentBrainState() {}
    function renderAllUI() {}
    function showToast() {}
    function renderBuildProjectsList() {}
    var scene = new THREE.Scene();
    function refreshTerrainAround() {}
    placeAssemblyMesh = () => {};
    function getAnalyticalGroundHeight() { return 0; }
    var started = 0; { const base = runMachineJob; runMachineJob = (...a) => { started++; return base(...a); }; }
    if (savedState) Object.assign(state, JSON.parse(savedState));
    var queued = [];
    doWhenFree = (fn, o = {}) => { if (!queued.some(q => q.key === o.key)) queued.push({ fn, key: o.key }); };
    runQueued = async re => { const go = queued.filter(q => re.test(q.key)); queued = queued.filter(q => !re.test(q.key)); for (const q of go) await q.fn(); return go.length; };
    // every shop known and stocked: only the orders are looked at here
    machineKnown = () => true; machineReady = () => true; makerShopMissing = () => []; makerShopKnown = () => true;
    wsFetchSupplies = async () => ({ ok: true, fetched: [] });
    wsLiftHeavySupplies = async () => ({ ok: true, light: [] });
    wsBringHeavyDown = async () => true;
    wsHeavyPD = () => null;
    buildWorkshop3D = () => {};
    var cutOff = false;
    // The machines' own plans (product, stops, finish) and cycle times, with each stop's drawing left out: a
    // stop is its cycle and nothing else
    const cycleOf = c => !c ? null : c.steps ? { ...c, hours: c.steps[0][1] } : c;
    Object.values(WORKSHOP_MACHINES).filter(d => d.plan).forEach(d => {
      const base = d.plan;
      d.plan = function (job) {
        const p = base.call(d, job), main = Math.max(0, p.stops.findIndex(st => st.key === d.key));
        return { title: p.title, product: p.product, finish: p.finish, stops: p.stops.map((st, i) => ({ ...st, act: async ctx => {
          if (cutOff) await new Promise(() => {});
          const c = (i === main && cycleOf(WS_CYCLES[d.key])) || (st.key !== d.key && cycleOf(WS_STATION_CYCLES[st.key]));
          if (c && !wsCycleRun.leave) await wsCycleStep(ctx, c, 'Step ' + i, () => {});
          return true;
        } })) };
      };
    });
    // (a half-done step carried on: js/machines.js wsCollectCycle)
    machineStep = async (ctx, title) => { const r = wsCycleRun && wsCycleRun.rec; if (r && !r.alone && !r.done) await wsCycleStep(ctx, {}, title, () => {}); };
    goIntoWorkshop = async plan => { const r = []; for (const st of plan.stops) { if (plan.leave && plan.leave()) break;
      workshopTrip.stop = { key: st.key || null, i: plan.stops.indexOf(st), origIdx: st.origIdx };
      r.push(await st.act({ say() {}, work() {}, wait: async () => {}, animate: async () => {} })); } return r; };
    order = shop => { const o = { id: 'mk-' + shop, name: 'A test ' + shop + ' box', noun: 'box', shop, stages: makerPipelineFor(shop), stageIdx: 0, status: 'waiting', at: 1, purposes: [] }; makerState().makerOrders.unshift(o); return o; };
    // the clock passes a running machine's time
    finishCycles = () => (state.workshop.cycles || []).forEach(c => { c.startAt -= c.durMs + 1; });
    madeCount = name => (state.workshop.made || []).filter(m => m.name === name).length;
  `);
  return { ctx, state: getState(ctx), run: code => runInCtx(ctx, code) };
}
const reload = g => setup(JSON.stringify(g.state));

describe('an order on a machine that runs by itself', () => {
  it('is made once, waits while the machine runs, and is done when he collects it', async () => {
    const g = setup();
    g.run(`order('fdm')`);
    const o = g.state.makerOrders[0];
    for (let i = 0; i < 3; i++) { g.run('makerTick()'); await g.run('runQueued(/^make:/)'); }
    assert.equal(o.status, 'running');
    assert.equal(g.state.workshop.cycles.length, 1, 'started once');
    g.run('finishCycles()');
    g.run('wsCycleTick()');
    assert.equal(await g.run('runQueued(/^ws-collect:/)'), 1);
    assert.equal(o.status, 'done');
    assert.equal(o.where, 'storehouse');
    assert.equal(g.run(`madeCount('A test fdm box')`), 1);
    for (let i = 0; i < 3; i++) { g.run('makerTick()'); await g.run('runQueued(/^make:/)'); }
    assert.equal(g.run(`madeCount('A test fdm box')`), 1, 'not made again');
  });

  it('every shop that makes things: started, collected, made exactly once', async () => {
    const shops = Array.from(setup().run(`[...new Set(MAKER_CAPS.map(c => c.key))].filter(k => !MAKER_OUTSIDE_SHOPS[k] && WORKSHOP_MACHINES[makerRunKey(k)] && WORKSHOP_MACHINES[makerRunKey(k)].plan)`));
    assert.ok(shops.length > 10, `only ${shops.length} shops`);
    const wrong = [];
    await Promise.all(shops.map(async shop => {
      const g = setup();
      // (hands-on cycles are cut to nothing here: only the ones that run alone are waited for)
      g.run(`wsWorldHourMs = () => 1; order('${shop}')`);
      const o = g.state.makerOrders[0];
      for (let i = 0; i < 8 && o.status !== 'done'; i++) {
        g.run('makerTick()');
        await g.run('runQueued(/^make:/)');
        g.run('finishCycles(); wsCycleTick()');
        await g.run('runQueued(/^ws-collect:/)');
      }
      const made = g.run(`madeCount('A test ${shop} box')`), runs = g.run('started');
      // (a hitch or rack is cut on the plasma table, then welded at the Welding Studio, which has no gear here: it waits
      // there, kept with the order, cut once and not yet made)
      if (shop === 'garage') { if (o.shop !== 'weldstudio' || o.status !== 'waiting' || made !== 0 || runs !== 1 || (g.state.workshop.cycles || []).length) wrong.push(`garage: at ${o.shop} ${o.status}, made ${made}, started ${runs}`); return; }
      if (o.status !== 'done' || made !== 1 || runs !== 1 || (g.state.workshop.cycles || []).length) wrong.push(`${shop}: ${o.status}, made ${made}, started ${runs}`);
    }));
    assert.deepEqual(wrong, []);
  });

  it('a reload while the machine runs: the order still gets what he collects', async () => {
    let g = setup();
    g.run(`order('fdm'); makerTick()`);
    await g.run('runQueued(/^make:/)');
    g = reload(g);
    g.run('makerResumeAfterLoad(); makerTick()');
    assert.equal(await g.run('runQueued(/^make:/)'), 0, 'not started again');
    g.run('finishCycles(); wsCycleTick()');
    await g.run('runQueued(/^ws-collect:/)');
    assert.equal(g.state.makerOrders[0].status, 'done');
    assert.equal(g.run(`madeCount('A test fdm box')`), 1);
  });

  it('a save from before the fix with two prints of one order: one is the order, the other is his', async () => {
    let g = setup();
    g.run(`order('fdm'); makerTick()`);
    await g.run('runQueued(/^make:/)');
    g.run(`{ const c = JSON.parse(JSON.stringify(state.workshop.cycles[0])); c.id = 'cyc-2'; state.workshop.cycles.push(c); state.makerOrders[0].status = 'waiting'; }`);
    g = reload(g);
    g.run('makerResumeAfterLoad()');
    for (let i = 0; i < 2; i++) { g.run('finishCycles(); wsCycleTick()'); await g.run('runQueued(/^ws-collect:/)'); }
    assert.equal(g.state.makerOrders[0].status, 'done');
    assert.equal(g.state.workshop.cycles.length, 0);
    assert.equal(g.run(`madeCount('A test fdm box')`), 1);
    assert.equal(g.state.workshop.made.length, 2, 'both prints are kept');
  });

  it('cancelled while the machine runs: he keeps the thing, the order stays cancelled', async () => {
    const g = setup();
    g.run(`order('fdm'); makerTick()`);
    await g.run('runQueued(/^make:/)');
    assert.equal(g.run(`makerPauseOrder('mk-fdm')`), false);
    g.run(`makerCancelOrder('mk-fdm'); finishCycles(); wsCycleTick()`);
    await g.run('runQueued(/^ws-collect:/)');
    assert.equal(g.state.makerOrders[0].status, 'cancelled');
    assert.equal(g.state.workshop.made.length, 1);
  });
});

describe('a hands-on order cut off by a reload', () => {
  it('goes on from the half-done work and is done, once', async () => {
    let g = setup();
    g.run(`order('woodturning'); makerTick(); void runQueued(/^make:/)`);
    for (let i = 0; i < 200 && !(g.state.workshop.cycles || []).length; i++) await new Promise(r => setTimeout(r, 2));
    assert.equal(g.state.workshop.cycles.length, 1);
    assert.equal(g.state.workshop.cycles[0].alone, false);
    const half = JSON.parse(JSON.stringify(g.state));
    g.state.workshop.cycles[0].doneMs = g.state.workshop.cycles[0].durMs;   // (lets the old page's loop end)
    Object.assign(half, { isPracticing: false, isBusy: false, isBuilding: false });
    half.workshop.cycles[0].doneMs = half.workshop.cycles[0].durMs - 20;
    g = setup(JSON.stringify(half));
    g.run('makerResumeAfterLoad(); makerTick()');
    assert.equal(g.state.makerOrders[0].status, 'running');
    assert.equal(await g.run('runQueued(/^make:/)'), 0);
    g.run('wsCycleTick()');
    await g.run('runQueued(/^ws-collect:/)');
    assert.equal(g.state.makerOrders[0].status, 'done');
    assert.equal(g.run(`madeCount('A test woodturning box')`), 1);
  });
});

describe('a part for a build', () => {
  const build = `state.buildProjects = [{ id: 'b1', status: 'gathering', bom: { name: 'Lamp', item: 'A home-built lamp', subs: [{ name: 's', steps: [], lines: [
    { id: 'l1', name: 'Shade', qty: 1, got: 0, unit: '', make: 'fdm', product: 'A test shade' }] }] } }];`;
  it('made on a machine that runs by itself: started once, ticked off when he collects it, also after a reload', async () => {
    for (const cut of [false, true]) {
      let g = setup();
      g.run(build);
      for (let i = 0; i < 3; i++) { g.run('makerTick()'); await g.run('runQueued(/^part:/)'); }
      assert.equal(g.state.workshop.cycles.length, 1, 'started once');
      if (cut) { g = reload(g); g.run('makerResumeAfterLoad(); makerTick()'); assert.equal(await g.run('runQueued(/^part:/)'), 0); }
      g.run('finishCycles(); wsCycleTick()');
      await g.run('runQueued(/^ws-collect:/)');
      assert.equal(g.state.buildProjects[0].bom.subs[0].lines[0].got, 1);
      assert.equal(g.run(`madeCount('A test shade')`), 1);
    }
  });
  it('cut off by a reload before the machine started: the job goes on, and the part is made once (BUG-03, BUG-249)', async () => {
    let g = setup();
    g.run(build + `cutOff = true; makerTick(); void runQueued(/^part:/)`);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(g.state.buildProjects[0].bom.subs[0].lines[0].making, true);
    const saved = JSON.parse(JSON.stringify(g.state));
    Object.assign(saved, { isPracticing: false });
    g = setup(JSON.stringify(saved));
    g.run('window.dispatchEvent({ type: "DOMContentLoaded" })');
    await new Promise(r => setTimeout(r, 20));
    g.run('makerTick()');
    assert.equal(await g.run('runQueued(/^part:/)'), 0, 'not started a second time beside the one that goes on');
    g.run('wsCycleTick()');
    assert.equal(await g.run('runQueued(/^ws-go-on:/)'), 1);
    g.run('finishCycles(); wsCycleTick()');
    await g.run('runQueued(/^ws-collect:/)');
    assert.equal(g.state.buildProjects[0].bom.subs[0].lines[0].got, 1);
    assert.equal(g.run(`madeCount('A test shade')`), 1);
    assert.equal(g.state.workshop.going, undefined);
  });
});

describe('after a reload and after a cancel', () => {
  it('a meal he was cooking for a visitor is cooked again (BUG-08)', async () => {
    const g = setup();
    g.run(`state.foodOrders = [{ id: 'f1', dish: 'toast', for: 'Ann', status: 'cooking', ingredients: [{ ask: 'A loaf of bread', re: 'bread' }] }];
      state.belongings.unshift({ name: 'A loaf of bread', category: 'ingredient' });
      window.dispatchEvent({ type: "DOMContentLoaded" });`);
    await new Promise(r => setTimeout(r, 20));
    g.run('foodTick()');
    assert.equal(g.state.foodOrders[0].status, 'ready');
    assert.ok(g.run(`queued.some(q => q.key === 'cook:f1')`));
  });
  it('one cancelled order stops neither his own ideas nor selling that item (BUG-09)', () => {
    const g = setup();
    g.run(`state.makerOrders = [{ id: 'x', name: 'A maple box', noun: 'box', shop: 'woodshop', status: 'cancelled' }];
      keloInventoryCrowded = () => false; keloRequestsCapped = () => false;
      var asked = 0; makerIdeaFromInternet = () => { asked++; return true; }; makerUseSomething = () => false;`);
    assert.ok(g.run('shopMakerChance()') >= 0.015);
    g.run('shopMakerOnMyOwn()');
    assert.equal(g.run('asked'), 1);
    assert.equal(g.run(`makerSummaryForAI()`).startsWith('Shop orders: none'), true);
    assert.equal(g.run(`isSellableMadeBelonging({ name: 'A maple box', category: 'made' })`), true);
  });
});
