'use strict';

// BUG-357: what the card and the lists call a machine that runs by itself is the machine that runs (rec.stopKey), not the
// job's own (rec.key): while the mill of a board job ran the card said "The PCB line runs by itself now".
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');
const { createGameContext, runInCtx } = require('./harness');

function game() {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/shopkeeping.js', 'js/bom.js', 'js/assembly.js',
    'js/signs.js', 'js/machinemodels.js', 'js/workshopbuilding.js', 'js/machines.js', 'js/additive.js', 'js/cnc.js', 'js/electronicsline.js', 'js/electronics.js', 'js/electronicsmove.js', 'js/garage.js',
    'js/glassstudio.js', 'js/woodshop.js', 'js/shopmaker.js', 'js/agenda.js', 'js/agendalinks.js'
  ].filter(f => fs.existsSync(path.join(__dirname, '..', f))), { THREE, performance: { now: () => Date.now() * 2000 }, setInterval: () => 0, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 1)) });
  runInCtx(ctx, `
    function savePersistentBrainState() {}
    function renderAllUI() { cards.push(state.moodTitle); if (state.speechBubble) said.push(state.speechBubble); }
    function showToast() {}
    var cards = [], said = [], scene = new THREE.Scene();
    machineKnown = () => true; machineReady = () => true;
    wsFetchSupplies = async () => ({ ok: true, fetched: [] });
    wsLiftHeavySupplies = async () => ({ ok: true, light: [] });
    wsBringHeavyDown = async () => true; wsHeavyPD = () => null; wsHandsFree = () => true;
    buildWorkshop3D = () => {};
    placeTakeAlong = s => s; placeStays = () => true; placeProductHome = async () => {};   // (js/realplaces.js, where there is one)
    talk = { say(t, s) { cards.push(t); if (s) said.push(s); }, work() {}, wait: async () => {}, animate: async () => {} };
    // the job's own machine by its main cycle, and each station at its own; the board job starts four of them itself
    BOARD = { pcbmill: 'Milling the traces', pnp: 'The line runs: print, place, bake', reflow: 'Reflow: preheat, soak, peak, cool', encbench: 'Printing the enclosure on the FDM printer' };
    list = () => { const out = [];
      for (const d of Object.values(WORKSHOP_MACHINES)) {
        if (!d.plan) continue;
        for (const make of ['', 'a clear resin one']) {
          let p = null; try { p = d.plan({ make, vehicle: { id: 'v', name: 'the truck', kind: 'truck' } }); } catch (e) { continue; }
          (p && p.stops || []).forEach((st, i) => {
            const own = WS_CYCLES[d.key], c = d.key === 'pcbline' ? (BOARD[st.key] ? own : null) : st.key === d.key ? own : WS_STATION_CYCLES[st.key];
            if (c && c.alone && !out.some(o => o.job === d.key && o.stop === st.key)) out.push({ job: d.key, stop: st.key, i, title: d.key === 'pcbline' ? BOARD[st.key] : 'Its long step' });
          });
        }
      }
      return out; };
    // one visit up to the start of that cycle, then the lists, then the visit in which he collects it
    round = async (o, change) => {
      const def = WORKSHOP_MACHINES[o.job], real = def.plan;
      cards = []; said = []; collected = []; state.workshop = null; workshopState();
      def.plan = () => ({ title: 'The job', product: 'A thing', stops: Array.from({ length: o.i + 1 }, (_, i) => ({ key: i === o.i ? o.stop : 'x' + i, floor: 1, act: async ctx => {
        if (i === o.i) await wsCycleStep(ctx, { hours: 1, alone: true, collect: null }, o.title, () => {}); return true; } })), finish() {},
        collect: async (ctx, title, rec) => { collected.push(title, rec.stopKey || null); } });
      goIntoWorkshop = async plan => { const r = []; for (const st of plan.stops) { if (plan.leave && plan.leave()) break;
        workshopTrip.stop = { key: st.key || null, i: plan.stops.indexOf(st), origIdx: st.origIdx }; r.push(await st.act(talk)); } return r; };
      try {
        const how = await runMachineJob(o.job, {});
        const start = { cards: cards.join('|'), said: said.join('|') }, rec = state.workshop.cycles[0], list = wsCyclesSummary()[0];
        if (change) change(rec);
        const old = wsCyclesSummary()[0];
        cards = []; said = []; rec.startAt -= rec.durMs + 1;
        const back = await wsCollectCycle(rec);
        return { how, key: rec.key, stopKey: rec.stopKey || null, start, list: list && list.machine, old: old && old.machine, back, home: { cards: cards.join('|'), said: said.join('|') }, collected };
      } finally { def.plan = real; }
    };
    called = k => { const d = WORKSHOP_MACHINES[k]; return { name: d.called || d.name, short: d.called || d.short || d.name }; };
    cut = t => wsBadgeTitle(t);
  `);
  return { run: code => runInCtx(ctx, code), async ask(code) { return JSON.parse(await runInCtx(ctx, `(async () => JSON.stringify(await (${code})))()`)); } };
}

describe('a machine that runs by itself is called by its own name', () => {
  it('at every such stop of every plan: starting it, leaving it, in the lists, coming back for it', async () => {
    const g = game(), all = await g.ask('list()');
    const pairs = all.map(o => `${o.job}/${o.stop}`);
    for (const p of ['pcbmill/pcbmill', 'pcbline/pcbmill', 'pcbline/pnp', 'pcbline/encbench', 'sla/sla', 'sla/wash', 'sla/cure', 'dmls/edm', 'dmls/furnace', 'glassstudio/annealer', 'haasvs1/haasvs1']) assert.ok(pairs.includes(p), `${p} is not among ${pairs.join(', ')}`);
    for (const o of all) {
      const r = await g.ask(`round(${JSON.stringify(o)})`), at = `${o.job} at ${o.stop}`;
      // (the board line run as a whole, started at the placer, is the one that keeps the job's name)
      const n = await g.ask(`called('${/^The line runs/.test(o.title) ? o.job : o.stop}')`), cut = t => g.run(`cut(${JSON.stringify(t)})`);
      assert.equal(r.how, 'running', at);
      assert.equal(r.key, o.job, at);          // (the job is still found by its own machine)
      assert.equal(r.stopKey, o.stop, at);
      assert.ok(r.start.said.includes(`The ${n.name} runs by itself now`), `${at}: ${r.start.said}`);
      assert.ok(r.start.said.includes(`The ${n.name} is running`), `${at}: ${r.start.said}`);
      assert.ok(r.start.cards.includes(cut(`Left the ${n.short} running`)), `${at}: ${r.start.cards}`);
      assert.equal(r.list, n.short, at);
      assert.equal(r.back, true, at);
      assert.ok(r.home.cards.includes(cut(`Going to collect from the ${n.short}`)), `${at}: ${r.home.cards}`);
      assert.ok(r.home.said.includes(`The ${n.name} should be done`), `${at}: ${r.home.said}`);
      assert.equal(r.collected[1], o.stop, at);
      if (o.stop === 'encbench') assert.equal(r.collected[0], 'Back for the enclosure');
    }
  });

  it('a save without stopKey reads as it did', async () => {
    const g = game();
    const r = await g.ask(`round({ job: 'pcbline', stop: 'pcbmill', i: 1, title: 'Milling the traces' }, rec => { delete rec.stopKey; })`);
    const n = await g.ask(`called('pcbline')`);
    assert.equal(r.old, n.short);
    assert.ok(r.home.cards.includes(`Going to collect from the ${n.short}`), r.home.cards);
    assert.ok(r.home.said.includes(`The ${n.name} should be done`), r.home.said);
    assert.equal(r.back, true);
  });
});
