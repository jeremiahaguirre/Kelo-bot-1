'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/agent.js', 'js/memory.js'];
const NO_TIMERS = { setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0 };

// BUG-04: storage full for one side part must not stop the wallet, items and position from being saved
describe('save: a part that cannot be written does not stop the others', () => {
  for (const full of ['kelo1_brain_v4_lore', 'kelo1_brain_v4_designs', 'kelo1_brain_v4_paintings', 'kelo1_brain_v4_photos',
    'kelo1_brain_v4_world', 'kelo1_brain_v4_creations', 'kelo1_brain_v4_shop_pictures']) {
    it(`${full} fails: the main brain is written, the player is told, and the part is saved later`, () => {
      const ctx = createGameContext(FILES, NO_TIMERS);
      runInCtx(ctx, `
        var toasts = []; function showToast(m) { toasts.push(m); }
        var realSet = localStorage.setItem, blocked = ${JSON.stringify(full)};
        localStorage.setItem = (k, v) => { if (k === blocked) throw new Error('QuotaExceededError'); realSet(k, v); };
        state.moodTitle = 'saved after all';
        state.shop.listings = [{ id: 'l1', image: 'data:x' }];
        savePersistentBrainStateNow();
      `);
      assert.equal(JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo1_brain_v4') || '{}'`)).moodTitle, 'saved after all');
      assert.equal(runInCtx(ctx, 'toasts.length'), 1);
      assert.match(runInCtx(ctx, 'toasts[0]'), /Not saved/);
      runInCtx(ctx, 'savePersistentBrainStateNow()');
      assert.equal(runInCtx(ctx, 'toasts.length'), 1, 'not told again at every save');
      runInCtx(ctx, 'blocked = null; savePersistentBrainStateNow()');
      assert.ok(runInCtx(ctx, `localStorage.getItem(${JSON.stringify(full)})`), 'tried again and written');
      assert.match(runInCtx(ctx, 'toasts[1]'), /saved again/);
    });
  }
});

// BUG-05: a save that can't be read is never written over before the player has chosen
describe('load: a damaged save is kept', () => {
  function load(keys) {
    const ctx = createGameContext(FILES, NO_TIMERS);
    ctx.stored = keys;
    runInCtx(ctx, `
      localStorage.setItem('kelo1_fresh_world_2026_11_17', '1');
      Object.entries(stored).forEach(([k, v]) => localStorage.setItem(k, v));
      loadPersistentBrainState();
      state.moodTitle = 'a fresh start';
      savePersistentBrainStateNow();
    `);
    return ctx;
  }
  const get = (ctx, k) => runInCtx(ctx, `localStorage.getItem(${JSON.stringify(k)})`);

  for (const [name, raw] of [['cut off', '{"moodTitle":"his whole life","wal'], ['not an object', 'null'], ['a list', '[1,2]']]) {
    it(`the main save, ${name}: saves are held off, then it moves to its own key`, () => {
      const ctx = load({ kelo1_brain_v4: raw });
      assert.equal(get(ctx, 'kelo1_brain_v4'), raw, 'not written over');
      assert.equal(runInCtx(ctx, 'document.body.children.length'), 1, 'the player is asked');
      assert.equal(runInCtx(ctx, 'goOnWithoutDamagedSaves()'), true);
      assert.equal(get(ctx, 'kelo1_brain_v4_damaged'), raw);
      assert.equal(JSON.parse(get(ctx, 'kelo1_brain_v4')).moodTitle, 'a fresh start');
    });
  }

  it('a damaged side part and a damaged diary archive are kept the same way', () => {
    const ctx = load({ kelo1_brain_v4: '{"savedAt":1}', kelo1_brain_v4_world: '{"worldEdits":[{', kelo1_memory_archive_v3: '{"diary":[' });
    runInCtx(ctx, 'saveMemoryArchive()');
    assert.equal(get(ctx, 'kelo1_brain_v4_world'), '{"worldEdits":[{');
    assert.equal(get(ctx, 'kelo1_memory_archive_v3'), '{"diary":[');
    assert.equal(runInCtx(ctx, 'goOnWithoutDamagedSaves()'), true);
    assert.equal(get(ctx, 'kelo1_brain_v4_world_damaged'), '{"worldEdits":[{');
    assert.equal(get(ctx, 'kelo1_memory_archive_v3_damaged'), '{"diary":[');
  });

  it('no room for the copy: nothing changes and saves stay held off', () => {
    const ctx = load({ kelo1_brain_v4: '{"cut' });
    runInCtx(ctx, `var realSet = localStorage.setItem;
      localStorage.setItem = (k, v) => { if (/_damaged$/.test(k)) throw new Error('QuotaExceededError'); realSet(k, v); };`);
    assert.equal(runInCtx(ctx, 'goOnWithoutDamagedSaves()'), false);
    assert.equal(get(ctx, 'kelo1_brain_v4'), '{"cut');
    assert.equal(runInCtx(ctx, 'brainSavesBlocked'), true);
  });

  it('a good save and a new device are not asked anything', () => {
    for (const keys of [{ kelo1_brain_v4: '{"savedAt":1,"moodTitle":"x"}' }, {}]) {
      const ctx = load(keys);
      assert.equal(runInCtx(ctx, 'brainSavesBlocked'), false);
      assert.equal(runInCtx(ctx, 'document.body.children.length'), 0);
      assert.equal(JSON.parse(get(ctx, 'kelo1_brain_v4')).moodTitle, 'a fresh start');
    }
  });
});
