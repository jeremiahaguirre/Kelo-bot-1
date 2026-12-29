'use strict';
// His own errand to the Trade Counter (js/lawallet.js, BUG-671: only the owner's button ever sold): when he feels like it, what he keeps back, one payment for all
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

function home() {
  const { ctx, run } = loadBundle();
  Object.assign(ctx, { setTimeout: f => setImmediate(f), CustomEvent: class {}, dispatchEvent() {}, savePersistentBrainState() {}, renderAllUI() {}, setKeloReach() {}, clearKeloReach() {}, setKeloFocus() {}, clearKeloFocus() {} });
  run("state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: 1 } }; laIsAway = () => false; worldNow = () => ({ hour: 12 }); state.vorders = { open: [] }; state.shop = { listings: [], earnings: 0 }; state.quarry = { stock: { gravel: 0 }, earnings: 0, sold: 0 }; tradeCounterWhere = () => ({ x: 0, z: 0, rotY: 0 }); laWalkTo = async () => true; jobMs = () => 0; walletWatch()");
  return { ctx, run };
}

test('he goes only when what he can spare is worth the walk, by day, once a day', async () => {
  const { run } = home();
  run('state.quarry.stock.gravel = 203'); assert.equal(run('tradeCounterChance()'), 0, 'three tonnes are not worth it');
  run('state.quarry.stock.gravel = 260'); assert.equal(run('tradeCounterChance()'), run('TRADE_OWN.chance'));
  run('worldNow = () => ({ hour: 22 })'); assert.equal(run('tradeCounterChance()'), 0, 'not at night');
  run('worldNow = () => ({ hour: 12 }); laIsAway = () => true'); assert.equal(run('tradeCounterChance()'), 0, 'not from Los Angeles');
  run('laIsAway = () => false'); assert.equal(await run('tradeCounterOnMyOwn()'), true);
  run('state.quarry.stock.gravel = 900'); assert.equal(run('tradeCounterChance()'), 0, 'not twice in a day');
  run('walletState().ownTradeAt -= WORLD_DAY_MS'); assert.ok(run('tradeCounterChance()') > 0, 'the next day again');
  run('delete state.unlockedFeatures.laExpansion'); assert.equal(run('tradeCounterChance()'), 0, 'no counter without the expansion');
});

test('what his orders, his website and his plants still need stays where it is', async () => {
  const { run } = home();
  run("state.quarry.stock.gravel = 300; state.vorders.open = [{ reqs: [{ type: 'quarry', material: 'gravel', need: 30 }] }]; state.shop.listings = [{ quarry: { material: 'gravel', t: 15 } }]");
  assert.equal(run("tradeCounterSpare().find(l => l.id === 'stone:gravel').qty"), 55);
  assert.equal(await run('tradeCounterOnMyOwn()'), true);
  assert.equal(run('state.quarry.stock.gravel'), 245);
});

test('several lots: one entry in the wallet, the right sum, and never paid again', async () => {
  const { run } = home();
  run('state.quarry.stock = { gravel: 250, aggregate: 240, fines: 230 }');
  const before = run('walletBalance()'), n = run('walletState().ledger.length'), want = run('tradeCounterWorth(tradeCounterSpare())');
  assert.equal(await run('tradeCounterOnMyOwn()'), true);
  run('walletWatch(); walletWatch()');
  assert.equal(run('walletState().ledger.length'), n + 1);
  assert.equal(run('walletState().ledger[0].amount'), want);
  assert.equal(run('walletBalance()'), Math.round((before + want) * 100) / 100);
  assert.equal(run('state.quarry.earnings'), want, "the quarry's own book has it too");
  run('state.quarry.earnings += 50; walletWatch()');
  assert.equal(run('walletBalance()'), Math.round((before + want + 50) * 100) / 100, 'what the quarry earns after it still comes in');
});

test('it is among his free choices, and a shut way keeps it for later', async () => {
  const { ctx, run } = home();
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/agent.js'), 'utf8');
  assert.match(src.slice(src.indexOf('function runAutonomousLifeTick()')), /tryKey\('trade', \(\) => tradeCounterOnMyOwn\(\)\)/);
  assert.equal(run("typeof WAY_BEGIN.trade"), 'function');
  run('state.quarry.stock.gravel = 260; laWalkTo = async () => false');
  assert.equal(await run('tradeCounterOnMyOwn()'), false);
  assert.equal(run('state.quarry.stock.gravel'), 260, 'nothing sold without being there');
  assert.ok(run('tradeCounterChance()') > 0, 'and the day is not used up');
  assert.equal(run('state.isBusy'), false);
});
