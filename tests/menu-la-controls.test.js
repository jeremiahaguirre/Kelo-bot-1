'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadBundle } = require('./bundle-sandbox');

test('the first visible LA controls work before deferred callbacks and bind only once', () => {
  const {ctx,run} = loadBundle();
  const clicks = [];
  const section = ctx.document.createElement('details');
  section.addEventListener = (type, fn) => { if (type === 'click') clicks.push(fn); };
  const panel = ctx.document.createElement('div');
  ctx.document.getElementById = id => ({laStoreSection: section, laStoreBody: panel})[id] || null;
  Object.assign(ctx, {laState: () => ({roles:[]}), savePersistentBrainState(){},
    CustomEvent: class {}, dispatchEvent(){}, tradeCounterWhere: () => null});
  run(fs.readFileSync(require.resolve('../js/lastore.js'),'utf8'));
  run("laSetUnlocked(true,'test')");
  assert.match(panel.innerHTML,/data-la-test-lock/);
  assert.equal(clicks.length,1);
  const button = {hasAttribute: name => name === 'data-la-test-lock'};
  clicks[0]({target:{closest: () => button}});
  assert.equal(run('laOwned()'),false);
  run('initLaStoreUI(); renderLaStorePanel()');
  assert.equal(clicks.length,1);
});

// "Take the train to LA" pressed while he is busy (he nearly always is) used to do nothing at all, without a word
function askCtx({ free = true, busyTrip = false } = {}) {
  const { ctx, run } = loadBundle();
  const L = { roles: [], asked: null };
  const box = {};
  ctx.document.getElementById = id => ({ laStoreBody: box })[id] || null;
  ctx.toasts = [];
  Object.assign(ctx, { laState: () => L, savePersistentBrainState() {}, CustomEvent: class {}, dispatchEvent() {}, tradeCounterWhere: () => null,
    laToast: m => ctx.toasts.push(m), laTripPhase: () => ctx.laTrip.phase, laTrip: { phase: 'home', busy: busyTrip, began: 0 }, starts: 0 });
  run(fs.readFileSync(require.resolve('../js/lastore.js'), 'utf8'));
  run(`laUnlocked = () => true; indoorTrip.active = false; initLaStoreUI = () => {}; state.unlockedFeatures = { laExpansion: { at: 1, via: 'test' } };
    freeQueue.length = 0; var __free = ${free}; keloIsFree = () => __free;
    laTripStart = async () => { starts++; if (!__free || refuse) return false; laTrip.busy = true; laTrip.phase = 'to-station'; laTrip.began = Date.now(); return true; }; var refuse = false;`);
  return { ctx, run, L, box };
}
const settle = () => new Promise(r => setTimeout(r, 5));

test('Take the train to LA: free, he sets off at once', async () => {
  const { ctx, run, L } = askCtx();
  run('laAskTrip()'); await settle();
  assert.equal(ctx.starts, 1);
  assert.equal(run('laTrip.phase'), 'to-station');
  assert.equal(L.asked, null);
  assert.equal(run('freeQueue.length'), 0);
});

test('Take the train to LA: busy, the press is kept, said, comes first, and he goes when he is done', async () => {
  const { ctx, run, L, box } = askCtx({ free: false });
  run("doWhenFree(() => { globalThis.other = 1; }, { key: 'his-own', delayMs: 0 }); laAskTrip()"); await settle();
  assert.equal(ctx.starts, 0);
  assert.equal(ctx.toasts.length, 1);
  assert.match(box.innerHTML, /when he has finished what he is doing/);
  assert.match(box.innerHTML, /data-la-cancel/);
  assert.equal(run('freeQueue[0].key'), 'la-asked');
  run('laAskTrip()');
  assert.equal(run("freeQueue.filter(j => j.key === 'la-asked').length"), 1, 'pressed twice, one trip');
  run('__free = true; freeQueue.forEach(j => { j.notBefore = 0; }); runFreeQueue()'); await settle();
  assert.equal(ctx.starts, 1);
  assert.equal(L.asked, null);
  assert.equal(ctx.other, undefined, 'the trip before his own plans');
});

test('Take the train to LA: taken by something else in that moment, he tries again; cancelled, he stays', async () => {
  const { ctx, run, L } = askCtx();
  run('refuse = true; laAskTrip()'); await settle();
  assert.equal(ctx.starts, 1);
  assert.ok(L.asked);
  assert.equal(run('freeQueue[0].key'), 'la-asked');
  run('laAskCancel()');
  assert.equal(L.asked, null);
  assert.equal(run('freeQueue.length'), 0);
});
