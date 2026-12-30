'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

// Parts of the save that live in their own keys (BRAIN_PARTS, js/agent.js)
describe('save: world and creations parts are written whenever they change', () => {
  it('a build step that keeps the JSON length the same is saved straight away', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { setInterval: () => 0, clearInterval: () => {} });
    const state = getState(ctx);
    state.buildProjects = [
      { id: 'bp1', subs: [{ stepsDone: 3 }] },
      { id: 'bp2', subs: [{ stepsDone: 1 }] },
      { id: 'bp3', subs: [{ stepsDone: 0 }] }
    ];
    runInCtx(ctx, 'savePersistentBrainStateNow()');
    const read = () => JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo1_brain_v4_world')`)).buildProjects;
    assert.equal(read()[0].subs[0].stepsDone, 3);
    state.buildProjects[0].subs[0].stepsDone = 4;     // same length, first element
    state.buildProjects[1].subs[0].stepsDone = 2;     // a middle element
    runInCtx(ctx, 'savePersistentBrainStateNow()');   // well inside the 60 s full check
    assert.equal(read()[0].subs[0].stepsDone, 4);
    assert.equal(read()[1].subs[0].stepsDone, 2);
  });

  it('a mural edited in the middle of the list is saved straight away', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { setInterval: () => 0, clearInterval: () => {} });
    const state = getState(ctx);
    state.murals = [{ id: 'm1', title: 'Aaa' }, { id: 'm2', title: 'Bbb' }, { id: 'm3', title: 'Ccc' }];
    runInCtx(ctx, 'savePersistentBrainStateNow()');
    state.murals[1].title = 'Zzz';
    runInCtx(ctx, 'savePersistentBrainStateNow()');
    const saved = JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo1_brain_v4_creations')`)).murals;
    assert.equal(saved[1].title, 'Zzz');
  });

  it("a poster's picture is saved in full, and a new picture is saved straight away", () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { setInterval: () => 0, clearInterval: () => {} });
    const state = getState(ctx);
    const pic = c => 'data:image/jpeg;base64,' + c.repeat(5000);
    state.murals = [{ id: 'm1', still: pic('A') }, { id: 'm2', still: pic('B') }];
    runInCtx(ctx, 'savePersistentBrainStateNow()');
    const read = () => JSON.parse(runInCtx(ctx, `localStorage.getItem('kelo1_brain_v4_creations')`)).murals;
    assert.equal(read()[1].still, pic('B'));
    state.murals[1].still = pic('C') + 'C';   // a different picture, inside the 60 s full check
    runInCtx(ctx, 'savePersistentBrainStateNow()');
    assert.equal(read()[1].still, pic('C') + 'C');
  });

  it('the main save: read back whole, not written again while nothing changed, stamped with when it was', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { setInterval: () => 0, clearInterval: () => {} });
    const state = getState(ctx), save = () => runInCtx(ctx, 'savePersistentBrainStateNow()'), text = () => runInCtx(ctx, 'localStorage.getItem(BRAIN_KEY)');
    state.moodTitle = 'Reading, "loud" 📖'; save();
    const first = text(), S = JSON.parse(first); assert.equal(S.moodTitle, state.moodTitle); assert.match(first, /^\{"savedAt":\d{13},"/);
    runInCtx(ctx, 'Date.now = (was => () => was() + 5000)(Date.now)'); save(); assert.equal(text(), first);
    state.moodTitle = 'Reading, "quiet" 📖'; save(); const N = JSON.parse(text()); assert.equal(N.moodTitle, state.moodTitle); assert.ok(N.savedAt >= S.savedAt + 5000);
  });
});
