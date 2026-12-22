'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { createGameContext, runInCtx, getState } = require('./harness');

// BUG-72: he leaves a printer running, so a print that fails is found when he comes back for it: nothing is made,
// and the order, build part, queued job or board order it was for is printed again. The printers' own plans and
// steps run here (js/additive.js); only the walk, the supplies and the drawing are left out.
function setup(saved = null) {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/shopkeeping.js', 'js/bom.js', 'js/assembly.js',
    'js/signs.js', 'js/machinemodels.js', 'js/workshopbuilding.js', 'js/machines.js', 'js/additive.js', 'js/nitrilegloves.js', 'js/cnc.js', 'js/electronicsline.js', 'js/electronics.js', 'js/garage.js',
    'js/glassstudio.js', 'js/woodshop.js', 'js/realplaces.js', 'js/shopmaker.js', 'js/orders.js', 'js/agenda.js', 'js/agendalinks.js'
  ], { THREE, performance: { now: () => Date.now() * 200 }, setInterval: () => 0, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 1)) });
  ctx.savedState = saved;
  runInCtx(ctx, `
    function savePersistentBrainState() {}
    function gloveStation() { return null; } function workGloveWorn() { return null; }   // (js/workgloves.js: its own test)
    function renderAllUI() {}
    function renderWorkshopBrain() {}
    function showToast() {}
    function renderBuildProjectsList() {}
    var scene = new THREE.Scene();
    placeAssemblyMesh = () => {};
    function getAnalyticalGroundHeight() { return 0; }
    if (savedState) Object.assign(state, JSON.parse(savedState));
    var queued = [], said = [], paid = 0;
    walletEarn = n => { paid += n; return true; };
    doWhenFree = (fn, o = {}) => { if (!queued.some(q => q.key === o.key)) queued.push({ fn, key: o.key }); };
    runQueued = async re => { const go = queued.filter(q => re.test(q.key)); queued = queued.filter(q => !re.test(q.key)); for (const q of go) await q.fn(); return go.length; };
    machineKnown = () => true; machineReady = () => true; makerShopMissing = () => []; makerShopKnown = () => true;
    forkliftChance = () => 0; garageServiceDue = () => null;
    wsFetchSupplies = async () => ({ ok: true, fetched: [] });
    wsLiftHeavySupplies = async () => ({ ok: true, light: [] });
    wsBringHeavyDown = async () => true;
    wsHeavyPD = () => null;
    buildWorkshop3D = () => {};
    useWorkshopSupply = () => ({ used: 1, color: '#fff' });
    wsPartOn = () => new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
    fails = yes => { printFailChance = () => (yes ? 1 : 0); };
    goIntoWorkshop = async plan => { const r = []; for (const st of plan.stops) { if (plan.leave && plan.leave()) break;
      workshopTrip.stop = { key: st.key || null, i: plan.stops.indexOf(st), origIdx: st.origIdx };
      const def = WORKSHOP_MACHINES[st.key];
      r.push(await st.act({ def, model: def && def.model ? def.model() : null, say: (t, s) => said.push(t), work() {}, wait: async () => {}, animate: async (ms, f) => { f(0.2, 0); f(1, 1); } }));
      if (r[r.length - 1] === false) break; } return r; };
    // the clock passes a running machine's time, and he goes for it, until nothing runs
    collect = async () => { for (let i = 0; i < 5 && state.workshop.cycles.length; i++) { state.workshop.cycles.forEach(c => { c.startAt -= c.durMs + 1; }); wsCycleTick(); await runQueued(/^ws-collect:/); } };
    order = shop => { const o = { id: 'mk-' + shop, name: 'A test ' + shop + ' box', noun: 'box', shop, stages: makerPipelineFor(shop), stageIdx: 0, status: 'waiting', at: 1, purposes: [] }; makerState().makerOrders.unshift(o); return o; };
    made = () => (state.workshop.made || []).length;
    // a board order accepted: its job is in the queue
    board = hours => { vorderEnsureState().open.push({ id: 'vo-1', kind: 'custom', title: 'A clip', payout: 40, status: 'open', reqs: [{ type: 'belonging', name: 'An FDM-printed PETG clip', need: 1 }],
      workshopMachine: 'fdm', workshopMake: 'clip', queuedWorkshop: false, expiresAtHour: vorderWorldHours() + hours }); vorderAcceptOrder('vo-1'); };
  `);
  return { ctx, state: getState(ctx), run: code => runInCtx(ctx, code) };
}
const reload = g => setup(JSON.stringify(g.state));
const said = g => Array.from(g.run('said')).join(' | ');

describe('a print that fails while he is away', () => {
  for (const [shop, text] of [['fdm', /came off the bed/], ['sla', /stuck to the tank film/], ['msla', /stuck to the tank film/], ['dlp', /stuck to the tank film/]]) {
    for (const how of ['the same session', 'after a reload']) {
      it(`${shop}, ${how}: found when he comes back, nothing made, then the order is printed again`, async () => {
        let g = setup();
        g.run(`fails(true); order('${shop}'); makerTick()`);
        await g.run('runQueued(/^make:/)');
        assert.equal(g.state.makerOrders[0].status, 'running');
        assert.doesNotMatch(said(g), text, 'he can\'t know yet');
        if (how !== 'the same session') { g = reload(g); g.run('makerResumeAfterLoad()'); }
        g.run('fails(false)');   // (it was settled when the print ran, not when he looks)
        await g.run('collect()');
        assert.match(said(g), text);
        assert.equal(g.run('made()'), 0);
        assert.equal(g.state.workshop.log[0].ok, false);
        assert.equal(g.state.makerOrders[0].status, 'waiting');
        // (a resin order has its washing and curing as stages after the printer)
        for (let i = 0; i < 4 && g.state.makerOrders[0].status !== 'done'; i++) { g.run('makerTick()'); await g.run('runQueued(/^make:/)'); await g.run('collect()'); }
        assert.equal(g.state.makerOrders[0].status, 'done', JSON.stringify(g.state.makerOrders[0]));
        assert.equal(g.run('made()'), 1);
      });
    }
  }

  it('a part for a build is still to be made, and made next time', async () => {
    const g = setup();
    g.run(`state.buildProjects = [{ id: 'b1', status: 'gathering', bom: { name: 'Kart', subs: [{ name: 's', lines: [{ id: 'l1', name: 'clip', make: 'fdm', qty: 1, got: 0 }] }] } }]; fails(true);`);
    const l = () => g.state.buildProjects[0].bom.subs[0].lines[0];
    await g.run(`makerMakeBuildPart('b1', 'l1')`);
    await g.run('collect()');
    assert.equal(l().got, 0);
    assert.equal(g.run('makerNextBuildPart().l.id'), 'l1');
    g.run('fails(false)');
    await g.run(`makerMakeBuildPart('b1', 'l1')`);
    await g.run('collect()');
    assert.equal(l().got, 1);
  });

  it('a queued job goes back in the queue, one of a batch too', async () => {
    for (const n of [1, 3]) {
      let g = setup();
      g.run(`fails(true); workshopQueueJob('fdm', { make: 'clip' }, { batchCount: ${n}, priority: 'high' })`);
      await g.run('workshopOnMyOwn()');
      assert.equal(g.state.workshop.queue.length, n === 1 ? 0 : 1);
      g = reload(g);
      await g.run('collect()');
      const [q, ...rest] = JSON.parse(JSON.stringify(g.state.workshop.queue));
      assert.deepEqual([q.machine, q.job, q.priority, q.status, q.batchCount, rest.length], ['fdm', { make: 'clip' }, 'high', 'queued', n, 0]);
      g.run('fails(false)');
      await g.run('workshopOnMyOwn()');
      await g.run('collect()');
      assert.deepEqual([g.run('made()'), g.state.workshop.queue.length], [1, n === 1 ? 0 : 1]);
    }
  });

  it('a board order: printed again while there is time, and paid once, when it is filled', async () => {
    let g = setup();
    g.run('fails(true); board(20)');
    await g.run('workshopOnMyOwn()');
    g = reload(g);
    await g.run('collect()');
    assert.equal(g.run('vorderForJob(state.workshop.queue[0]).id'), 'vo-1');
    assert.equal(g.run(`vorderFulfilOrder('vo-1')`), false);
    g.run('fails(false)');
    await g.run('workshopOnMyOwn()');
    await g.run('collect()');
    assert.equal(g.run('paid'), 0);
    assert.equal(g.run(`vorderFulfilOrder('vo-1')`), true);
    assert.equal(g.run('paid'), 40);
  });

  for (const how of ['out of time', 'declined']) {
    it(`a board order ${how} meanwhile: not printed again, and no money moved`, async () => {
      const g = setup();
      g.run('fails(true); board(20)');
      await g.run('workshopOnMyOwn()');
      g.run(how === 'declined' ? `vorderDeclineOrder('vo-1')` : `vorderEnsureState().open[0].expiresAtHour = 0`);
      await g.run('collect()');
      assert.deepEqual([g.state.workshop.queue.length, g.run('made()'), g.run('paid')], [0, 0, 0]);
    });
  }
});
