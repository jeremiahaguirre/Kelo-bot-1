'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx, getState } = require('./harness');

// The digital orders board (js/orders.js) with the real wallet (js/lawallet.js)
function makeOrdersContext(setup = '') {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  runInCtx(ctx, `
    function perfEvery() {}
    var CustomEvent = class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } };
    state.farm = { earnings: 0 };
    state.quarry = { stage: 5, stock: { aggregate: 0, gravel: 0, fines: 0 }, sold: 0, earnings: 0, log: [] };
    state.wallet = { v: 2, balance: 0, ledger: [], seen: {}, migrated: 0 };
    var quarryState = () => state.quarry;
    var savePersistentBrainState = () => {};
    var renderAllUI = () => {};
    var showToast = () => {};
    ${setup}
  `);
  loadScript(ctx, 'js/lawallet.js');
  loadScript(ctx, 'js/orders.js');
  return ctx;
}

const quarryOrder = (need, extra = {}) => ({
  id: 'vo-q', kind: 'quarry', ref: 'vorder-quarry-aggregate', title: `${need} t aggregate`,
  status: 'accepted', expiresAtHour: 1e9, payout: 100,
  reqs: [{ type: 'quarry', material: 'aggregate', label: 'aggregate', need, unit: 't' }], ...extra
});

describe('orders: no made-up buyers for his one-of-a-kind creations', () => {
  it('never offers paintings, sculptures or hand-built projects', () => {
    const ctx = makeOrdersContext(`
      var SHOP_KINDS = {
        build: { candidates: () => [{ ref: 'b1', name: 'Treehouse', project: true }], price: () => 400 },
        painting: { candidates: () => [{ ref: 'p1', name: 'Lake at dusk', painting: { title: 'Lake at dusk' } }], price: () => 120 },
        sculpture: { candidates: () => [{ ref: 's1', name: 'Heron' }], price: () => 90 }
      };
    `);
    const kinds = Array.from(runInCtx(ctx, 'vorderBuildCandidates().map(c => c.kind)'));
    assert.ok(!kinds.includes('build'));
    assert.ok(!kinds.includes('painting'));
    assert.ok(!kinds.includes('sculpture'));
  });

  it('drops open orders for creations that an older save still holds', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    state.vorders = { v: 2, open: [
      { id: 'vo-a', kind: 'painting', reqs: [{ type: 'painting', ref: 'p1', need: 1 }] },
      { id: 'vo-b', kind: 'build', reqs: [{ type: 'build_project', ref: 'b1', need: 1 }] },
      quarryOrder(5)
    ], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState()');
    assert.deepEqual(state.vorders.open.map(o => o.id), ['vo-q']);
  });
});

describe('orders: payout goes to the wallet, not the real shop book', () => {
  it('a fulfilled order is a wallet ledger entry and leaves state.shop alone', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    state.quarry.stock.aggregate = 230;
    state.vorders = { v: 3, open: [quarryOrder(10)], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    const shopEarnBefore = state.shop.earnings, soldBefore = state.shop.sold.length;
    assert.equal(runInCtx(ctx, 'vorderFulfilOrder("vo-q")'), true);
    assert.equal(state.shop.earnings, shopEarnBefore);
    assert.equal(state.shop.sold.length, soldBefore);
    assert.equal(runInCtx(ctx, 'walletBalance()'), 100);
    assert.equal(state.wallet.ledger[0].source, 'quarry');
    assert.equal(state.quarry.earnings, 100);
    assert.equal(state.quarry.stock.aggregate, 220);
  });

  it('an old save has its order payouts taken out of the shop book once, and the wallet keeps its money', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    state.shop.earnings = 260;
    state.shop.sold = [{ name: '[Order] 18 t aggregate', price: 60 }, { name: 'Cedar bench', price: 200 }];
    runInCtx(ctx, 'walletWatch()');
    const bal = runInCtx(ctx, 'walletBalance()');
    state.vorders = { v: 1, open: [], completed: [], earned: 60, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState(); vorderEnsureState(); walletWatch();');
    assert.equal(state.shop.earnings, 200);
    assert.deepEqual(state.shop.sold.map(x => x.name), ['Cedar bench']);
    assert.equal(state.vorders.v, 5);   // (v1 -> v2 shop book, v3 fair price, v4 lost workshop payouts)
    assert.equal(runInCtx(ctx, 'walletBalance()'), bal);
  });
});

describe('orders: quarry stone keeps the 200 t reserve', () => {
  it('only stone above the reserve counts and orders are sized from it', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    state.quarry.stock.aggregate = 200;
    assert.equal(runInCtx(ctx, `vorderReqHave({ type: 'quarry', material: 'aggregate', need: 5 })`), 0);
    state.quarry.stock.aggregate = 215;
    assert.equal(runInCtx(ctx, `vorderReqHave({ type: 'quarry', material: 'aggregate', need: 5 })`), 15);
    const c = runInCtx(ctx, `vorderBuildCandidates().find(c => c.ref === 'vorder-quarry-aggregate')`);
    assert.equal(c.reqs[0].need, 6);   // 40 % of the 15 t above the reserve, at least 5
  });
});

describe('orders: he takes a physical order there himself', () => {
  it('is not fulfilled when he never reaches the weighbridge', async () => {
    const ctx = makeOrdersContext('var travelTo = async () => {};');
    const state = getState(ctx);
    state.botPos = { x: 0, z: 0 };
    state.quarry.stock.aggregate = 230;
    state.vorders = { v: 3, open: [quarryOrder(10)], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    assert.equal(await runInCtx(ctx, 'vorderDeliverAndFulfil("vo-q")'), false);
    assert.equal(state.quarry.stock.aggregate, 230);
    assert.equal(state.vorders.open.length, 1);
    assert.equal(state.isBusy, false);
  });

  it('is fulfilled once he has walked to the weighbridge', async () => {
    const ctx = makeOrdersContext('var travelTo = async (t) => { state.botPos = { x: t.x + 1, z: t.z }; };');
    const state = getState(ctx);
    state.botPos = { x: 0, z: 0 };
    state.quarry.stock.aggregate = 230;
    state.vorders = { v: 3, open: [quarryOrder(10)], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    assert.equal(await runInCtx(ctx, 'vorderDeliverAndFulfil("vo-q")'), true);
    assert.equal(state.quarry.stock.aggregate, 220);
    assert.equal(state.vorders.open.length, 0);
  });

  it('walks the last of the way when a ride parks him short of the spot', async () => {
    // travelTo rides and stops 6 units off; waitForArrival walks him to state.targetPos
    const ctx = makeOrdersContext(`
      var travelTo = async (t) => { state.botPos = { x: t.x + 6, z: t.z }; };
      var waitForArrival = async () => { state.botPos = { x: state.targetPos.x, z: state.targetPos.z }; };`);
    const state = getState(ctx);
    state.botPos = { x: 0, z: 0 };
    state.quarry.stock.aggregate = 230;
    state.vorders = { v: 3, open: [quarryOrder(10)], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    assert.equal(await runInCtx(ctx, 'vorderDeliverAndFulfil("vo-q")'), true);
    assert.equal(state.vorders.open.length, 0);
  });

  it('after a trip that ended short of the spot, the board does not send him straight back', async () => {
    const ctx = makeOrdersContext(`
      var travelTo = async (t) => { state.botPos = { x: t.x + 6, z: t.z }; };
      var waitForArrival = async () => {};
      var queued = [];
      var doWhenFree = (fn, o) => { queued.push(o.key); return true; };`);
    const state = getState(ctx);
    state.botPos = { x: 0, z: 0 };
    state.quarry.stock.aggregate = 230;
    state.vorders = { v: 3, open: [quarryOrder(10)], completed: [], earned: 0, lastGenHour: 1e12, seq: 0 };
    assert.equal(await runInCtx(ctx, 'vorderDeliverAndFulfil("vo-q")'), false);
    assert.equal(runInCtx(ctx, 'vorderAutonomousTick()'), false);
    assert.equal(runInCtx(ctx, 'queued.length'), 0);
    runInCtx(ctx, 'vorderTripFailedAt.set("vo-q", Date.now() - VORDER_RETRY_MS - 1)');
    assert.equal(runInCtx(ctx, 'vorderAutonomousTick()'), true);
    assert.deepEqual([...runInCtx(ctx, 'queued')], ['vorder-fulfil-vo-q']);
  });
});

describe('orders: the fair price, booked once under the business it came from', () => {
  it('pays the fair price with no premium and names no made-up buyer', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    state.quarry.stock.aggregate = 260;
    const c = runInCtx(ctx, `vorderBuildCandidates().find(c => c.ref === 'vorder-quarry-aggregate')`);
    assert.equal(c.payout, c.fairPrice);
    assert.equal(c.payout, c.reqs[0].need * 22);
    assert.equal(c.channel, undefined);
    assert.equal(c.premiumPct, undefined);
  });

  it('an old save\'s open orders drop their premium and buyer name', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    state.vorders = { v: 2, open: [quarryOrder(10, { fairPrice: 220, premiumPct: 18, payout: 260, channel: 'Lakeshore Aggregate & Civil' })],
      completed: [{ id: 'old', title: 'x', channel: 'Co-op', payout: 50 }], earned: 50, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState()');
    assert.equal(state.vorders.v, 5);
    assert.equal(state.vorders.open[0].payout, 220);
    assert.equal(state.vorders.open[0].channel, undefined);
    assert.equal(state.vorders.completed[0].payout, 50);   // what was really paid stays
  });

  it('stone is counted once: the quarry book and one wallet entry, however often the watcher runs', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    runInCtx(ctx, 'walletWatch()');
    state.quarry.stock.aggregate = 230;
    state.vorders = { v: 3, open: [quarryOrder(10, { payout: 220 })], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderFulfilOrder("vo-q"); walletWatch(); walletWatch();');
    assert.equal(runInCtx(ctx, 'walletBalance()'), 220);
    assert.equal(state.wallet.ledger.filter(e => e.amount > 0).length, 1);
    assert.equal(state.quarry.earnings, 220);
  });

  it('farm goods go through the farm book once; workshop items into the wallet as shop, not the website book', () => {
    const ctx = makeOrdersContext(`
      state.farm = { earnings: 0, sold: [], flour: 30 };
      var farmState = () => state.farm;
      var farmDayNow = () => 3;
    `);
    const state = getState(ctx);
    runInCtx(ctx, 'walletWatch()');
    state.vorders = { v: 3, open: [
      { id: 'vo-f', kind: 'farmgoods', ref: 'vorder-farm-flour', title: '2× 10 kg flour', status: 'accepted', expiresAtHour: 1e9, payout: 24, fairPrice: 24,
        reqs: [{ type: 'farm_flour', label: 'flour', need: 2, unit: 'bags' }] }
    ], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderFulfilOrder("vo-f"); walletWatch();');
    assert.equal(state.farm.earnings, 24);
    assert.equal(state.farm.flour, 10);
    assert.equal(runInCtx(ctx, 'walletBalance()'), 24);
    assert.equal(state.wallet.ledger[0].source, 'farm');
    // a workshop item: straight into the wallet under 'shop'; the website's own book is untouched
    const shopBefore = state.shop.earnings;
    runInCtx(ctx, `vorderBook({ kind: 'made', title: 'Cedar stool', payout: 40 }); walletWatch();`);
    assert.equal(state.shop.earnings, shopBefore);
    assert.equal(runInCtx(ctx, 'walletBalance()'), 64);
    assert.equal(state.wallet.ledger[0].source, 'shop');
    assert.ok(!state.wallet.ledger.some(e => e.source === 'orders'));
  });
});

describe('orders: workshop payouts lost while the wallet was LA-only (v3 saves)', () => {
  const lost = (extra = {}) => ({ id: 'vo-w', kind: 'made', title: 'Cedar stool', payout: 40, completedAt: Date.parse('2026-12-07T16:00:00Z'), ...extra });

  it('credits a workshop order that was never booked, once, and never again', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    runInCtx(ctx, 'walletWatch()');
    state.vorders = { v: 3, open: [], completed: [lost(), { id: 'vo-q2', kind: 'quarry', title: '5 t aggregate', payout: 100 }], earned: 140, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState(); vorderEnsureState();');
    assert.equal(runInCtx(ctx, 'walletBalance()'), 40);
    assert.equal(state.wallet.ledger.filter(e => e.source === 'shop').length, 1);
    assert.equal(state.vorders.v, 5);
    // the quarry order went through its own book: not credited again here
    assert.equal(state.wallet.ledger.filter(e => /aggregate/.test(e.note)).length, 0);
  });

  it('does not credit an order the ledger already shows as paid', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    runInCtx(ctx, `walletWatch(); walletEarn(40, 'shop', 'Online order: Cedar stool');`);
    state.vorders = { v: 3, open: [], completed: [lost()], earned: 40, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState()');
    assert.equal(runInCtx(ctx, 'walletBalance()'), 40);
    assert.equal(state.vorders.completed[0].booked, true);
  });

  it('credits nothing when the ledger is full and older rows may have been dropped', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    runInCtx(ctx, `walletWatch(); for (let i = 0; i < 80; i++) walletEarn(1, 'la', 'acting fee ' + i);`);
    state.vorders = { v: 3, open: [], completed: [lost()], earned: 40, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState()');
    assert.equal(runInCtx(ctx, 'walletBalance()'), 80);
    assert.equal(state.vorders.completed[0].booked, 'unknown');
  });

  it('leaves orders from before v3 reached main alone (they were paid through the shop book)', () => {
    const ctx = makeOrdersContext();
    const state = getState(ctx);
    runInCtx(ctx, 'walletWatch()');
    state.vorders = { v: 3, open: [], completed: [lost({ completedAt: Date.parse('2026-12-06T12:00:00Z') }), { id: 'old', title: 'x', payout: 50 }], earned: 90, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderEnsureState()');
    assert.equal(runInCtx(ctx, 'walletBalance()'), 0);
  });

  it('a new workshop order is booked once and marked booked', () => {
    const ctx = makeOrdersContext(`var vorderCanFulfil = () => true; var vorderConsumeReq = () => {};`);
    const state = getState(ctx);
    runInCtx(ctx, 'walletWatch()');
    state.vorders = { v: 4, open: [{ id: 'vo-n', kind: 'made', title: 'Oak box', status: 'accepted', expiresAtHour: 1e9, payout: 30, reqs: [] }], completed: [], earned: 0, lastGenHour: -1, seq: 0 };
    runInCtx(ctx, 'vorderCanFulfil = () => true; vorderConsumeReq = () => {}; vorderFulfilOrder("vo-n"); walletWatch();');
    assert.equal(runInCtx(ctx, 'walletBalance()'), 30);
    assert.equal(state.vorders.completed[0].booked, true);
  });
});

describe('orders he can carry', () => {
  const setup = `var FARM_RETAIL = { hay: { label: 'A bale', price: 12 }, beef: { label: 'A quarter', kg: 55, price: 820 }, potato: { label: 'Potatoes', kg: 4.5, price: 9 }, eggs: { label: 'Eggs', price: 7 }, flour: { label: 'Flour', kg: 10, price: 24 } };
    var FARM2_CASE = { potato: 4, eggs: 6, beef: 1, hay: 20 }; var farmState = () => ({ flour: 50 }); var farm2StoreUnits = k => STORE[k] || 0; var STORE = { hay: 60, beef: 3, potato: 30, eggs: 40 };`;
  it('no farm order on the board weighs over 25 kg, and none is for hay or beef', () => {
    const ctx = makeOrdersContext(setup);
    const out = JSON.parse(runInCtx(ctx, `JSON.stringify(Array.from({ length: 60 }, () => vorderBuildCandidates().filter(c => c.kind === 'farmgoods').map(c => ({ kg: vorderKg(c), keys: c.reqs.map(r => r.key), need: c.reqs.map(r => r.need) }))).flat())`));
    assert.ok(out.length > 60);
    out.forEach(o => { assert.ok(o.kg <= 25, JSON.stringify(o)); assert.ok(!o.keys.includes('hay') && !o.keys.includes('beef')); assert.ok(o.need.every(n => n >= 1)); });
    assert.equal(runInCtx(ctx, `STORE = { hay: 60, beef: 3 }; vorderBuildCandidates().filter(c => /^vorder-farm(box)?-(?!flour)/.test(c.ref)).length`), 0);
  });
  it('an old save: hay goes off the board, the rest is made what he can carry at the same price each', () => {
    const ctx = makeOrdersContext(setup), state = getState(ctx);
    state.vorders = { v: 4, completed: [], earned: 0, lastGenHour: 0, seq: 3, open: [
      { id: 'a', kind: 'farmgoods', title: 'Farm order: 20\u00d7 hay', payout: 240, fairPrice: 240, reqs: [{ type: 'farm_produce', key: 'hay', need: 20 }] },
      { id: 'b', kind: 'farmgoods', title: '3\u00d7 10 kg stone-ground flour', payout: 72, fairPrice: 72, reqs: [{ type: 'farm_flour', need: 3 }] },
      { id: 'c', kind: 'farmgoods', title: 'Farm order: 2\u00d7 eggs', payout: 14, fairPrice: 14, reqs: [{ type: 'farm_produce', key: 'eggs', need: 2 }] }] };
    runInCtx(ctx, 'vorderEnsureState()');
    assert.equal(state.vorders.v, 5);
    assert.deepEqual(state.vorders.open.map(o => [o.id, o.reqs[0].need, o.payout]), [['b', 2, 48], ['c', 2, 14]]);
  });
  it('an open hay or beef order dropped from an old save costs him nothing: no money, no goods, no mood, no word of it', () => {
    const ctx = makeOrdersContext(setup), state = getState(ctx), rest = () => JSON.stringify({ ...state, vorders: null });
    const L = (id, key, need, payout) => ({ id, kind: 'farmgoods', title: `Farm order: ${need}\u00d7 ${key}`, status: id === 'a' ? 'accepted' : 'open', expiresAtHour: 1e9, payout, fairPrice: payout, reqs: [{ type: 'farm_produce', key, need }] });
    state.vorders = { v: 4, completed: [{ id: 'old', kind: 'farmgoods', title: 'x', payout: 5, booked: true }], earned: 5, lastGenHour: 0, seq: 3, open: [L('a', 'hay', 20, 240), L('b', 'beef', 1, 820)] };
    state.happiness = 61; const before = rest();
    runInCtx(ctx, 'vorderEnsureState()');
    assert.equal(rest(), before); assert.equal(runInCtx(ctx, 'walletBalance()'), 0); assert.equal(state.vorders.open.length, 0);
    assert.equal(state.vorders.earned, 5); assert.deepEqual(state.vorders.completed.map(c => c.id), ['old']); assert.equal(runInCtx(ctx, 'STORE.hay'), 60);
  });
  it('several farm orders go in one walk, as far as he can carry them and has the goods', async () => {
    const ctx = makeOrdersContext(setup + ' var walks = 0; var waitForArrival = async () => { walks++; state.botPos = { x: state.targetPos.x, z: state.targetPos.z }; }; var farm2TakeUnits = (k, n) => { STORE[k] -= n; return true; };'), state = getState(ctx);
    const L = (id, key, need, payout, status = 'open') => ({ id, kind: 'farmgoods', title: `Farm order: ${need}\u00d7 ${key}`, status, expiresAtHour: 1e9, payout, fairPrice: payout, reqs: [key === 'flour' ? { type: 'farm_flour', need } : { type: 'farm_produce', key, need }] });
    state.botPos = { x: 0, z: 0 }; runInCtx(ctx, 'STORE.potato = 5; STORE.eggs = 20;');
    // potatoes 4.5 kg each, eggs 0.75: a + b + d are 15 kg; c would want 6 potatoes in all, he has 5; e is flour, in sacks
    state.vorders = { v: 5, completed: [], earned: 0, lastGenHour: 0, seq: 3, open: [L('a', 'potato', 2, 18, 'accepted'), L('b', 'eggs', 4, 28), L('c', 'potato', 4, 36), L('e', 'flour', 1, 24), L('d', 'eggs', 4, 28)] };
    runInCtx(ctx, 'STORE.potato = 5');
    assert.equal(await runInCtx(ctx, 'vorderDeliverAndFulfil("a")'), true);
    assert.equal(runInCtx(ctx, 'walks'), 1); assert.deepEqual(state.vorders.open.map(o => o.id), ['c', 'e']); assert.deepEqual(state.vorders.completed.map(o => o.id).sort(), ['a', 'b', 'd']);
    assert.equal(state.moodTitle, 'Fulfilled: 3 farm orders'); assert.match(state.speechBubble, /74/); assert.equal(runInCtx(ctx, 'STORE.potato'), 3); assert.equal(runInCtx(ctx, 'STORE.eggs'), 12);
    // too heavy together: two walks
    state.vorders.open = [L('p', 'potato', 3, 27, 'accepted'), L('q', 'potato', 3, 27)]; runInCtx(ctx, 'STORE.potato = 30');
    assert.equal(runInCtx(ctx, 'vorderWithOthers(state.vorders.open[0]).all'), undefined);
  });
});
