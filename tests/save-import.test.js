'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

// Import Save (js/longterm-ui.js keloImportSaveAndReload): every save is held off until the reload, so the
// brain's pagehide/visibilitychange saves and the Life data/bond saves cannot write the old data back
describe('import save: saves held off until the reload', () => {
  function setup() {
    const fast = (fn) => setTimeout(fn, 0);
    return createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js', 'js/nextgen-data.js', 'js/longterm-ui.js'], { setTimeout: fast });
  }

  it('holds the brain and Life saves, writes the import and reloads', async () => {
    const ctx = setup();
    const dump = JSON.stringify({ app: 'kelo-1-world', keys: {
      kelo1_brain_v4: JSON.stringify({ moodTitle: 'from the import' }),
      kelo_longterm_v1: JSON.stringify({ arcadeBest: 777, stubFree: 1 })
    } });
    runInCtx(ctx, `var reloaded = 0; state.moodTitle = 'before import';`);
    assert.equal(runInCtx(ctx, `keloImportSaveAndReload(${dump}, localStorage, () => { reloaded++; })`), 2);
    assert.equal(runInCtx(ctx, `brainSavesBlocked`), true);
    // what runs between the import and the reload: the brain's pagehide save, a Life panel save
    runInCtx(ctx, `savePersistentBrainStateNow(); const lt = keloLongTermApi.loadLongTerm(localStorage); lt.arcadeBest = 0; keloLongTermApi.saveLongTerm(lt, localStorage);`);
    assert.equal(JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo1_brain_v4')`)).moodTitle, 'from the import');
    assert.equal(JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo_longterm_v1')`)).arcadeBest, 777);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(runInCtx(ctx, `reloaded`), 1);
  });

  it('a file with nothing to import lifts the hold and does not reload', async () => {
    const ctx = setup();
    runInCtx(ctx, `var reloaded = 0;`);
    assert.equal(runInCtx(ctx, `keloImportSaveAndReload({ app: 'something-else', keys: {} }, localStorage, () => { reloaded++; })`), 0);
    assert.equal(runInCtx(ctx, `brainSavesBlocked`), false);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(runInCtx(ctx, `reloaded`), 0);
  });

  it('a write that fails part way puts the old save back, lifts the hold and says so', () => {
    const ctx = setup();
    runInCtx(ctx, `
      var reloaded = 0;
      localStorage.setItem('kelo_longterm_v1', JSON.stringify({ arcadeBest: 5 }));
      var full = { setItem(k, v) { if (k === 'kelo_b') throw new Error('QuotaExceededError'); localStorage.setItem(k, v); },
        getItem: k => localStorage.getItem(k), removeItem: k => localStorage.removeItem(k) };
      var caught = null;
      try { keloImportSaveAndReload({ app: 'kelo-1-world', keys: { kelo_longterm_v1: JSON.stringify({ arcadeBest: 999 }), kelo_b: 'x' } }, full, () => { reloaded++; }); }
      catch (e) { caught = e; }
    `);
    assert.ok(runInCtx(ctx, 'caught'), 'the failure is reported');
    assert.equal(runInCtx(ctx, 'caught.restored'), true);
    assert.equal(JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo_longterm_v1')`)).arcadeBest, 5);
    assert.equal(runInCtx(ctx, `localStorage.getItem('kelo_b')`), null);
    assert.equal(runInCtx(ctx, 'brainSavesBlocked'), false);
    assert.match(runInCtx(ctx, 'keloImportFailedText(caught)'), /Nothing was imported/);
    assert.equal(runInCtx(ctx, 'reloaded'), 0);
  });

  it('putting the old save back frees the space of new keys before writing old values back', () => {
    const ctx = setup();
    runInCtx(ctx, `
      var order = [];
      var st = { data: { a: 'old-a' }, getItem(k) { return k in this.data ? this.data[k] : null; },
        setItem(k, v) { order.push('set ' + k); this.data[k] = v; }, removeItem(k) { order.push('remove ' + k); delete this.data[k]; } };
      var snap = keloSnapshotKeys(st, ['a', 'b']);
      st.data.a = 'new-a'; st.data.b = 'new-b'; order = [];
    `);
    assert.equal(runInCtx(ctx, 'keloRestoreKeys(st, snap)'), true);
    assert.deepEqual([...runInCtx(ctx, 'order')], ['remove b', 'set a']);
    assert.equal(runInCtx(ctx, 'st.data.a'), 'old-a');
  });
});
