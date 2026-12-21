'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('postoffice: mailbox capacity & list-card order safety', () => {

  it('keeps staged photos when full and queues them exactly once on retry', () => {
    const { loadScript } = require('./harness');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js']);
    runInCtx(ctx, `
      function showToast() {}
      function savePersistentBrainState() {}
      function renderAllUI() {}
      if (typeof keloStore === 'undefined') globalThis.keloStore = { isDesktop: false };
    `);
    loadScript(ctx, 'js/portal.js');
    runInCtx(ctx, `
      state.mailbox = Array.from({length: MAX_MAILBOX}, () => ({ kind: 'message' }));
      pendingPortalPhotos.push({ thumb: 'first', analyzed: {} }, { thumb: 'second', analyzed: {} });
      mailPendingPhotos('For Kelo');
    `);
    assert.equal(runInCtx(ctx, 'pendingPortalPhotos.length'), 2);
    assert.equal(runInCtx(ctx, 'parcelImages.size'), 0);
    runInCtx(ctx, `
      state.mailbox.pop();
      mailPendingPhotos('For Kelo');
      mailPendingPhotos('For Kelo');
    `);
    assert.equal(runInCtx(ctx, 'pendingPortalPhotos.length'), 0);
    assert.equal(runInCtx(ctx, 'parcelImages.size'), 1);
    assert.equal(runInCtx(ctx, 'state.mailbox.at(-1).note'), 'For Kelo');
    assert.equal(runInCtx(ctx, 'state.mailbox.at(-1).thumbs.join()'), 'first,second');
    assert.equal(runInCtx(ctx, 'state.mailbox.filter(m => m.kind === "photo").length'), 1);
  });
  it('postMail rejects parcels once mailbox reaches MAX_MAILBOX and preserves request state', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js']);
    const res = runInCtx(ctx, `
      state.mailbox = Array.from({ length: MAX_MAILBOX }, (_, i) => ({ id: 'm' + i, kind: 'gift', name: 'Item ' + i }));
      function showToast() {}
      function savePersistentBrainState() {}
      function renderAllUI() {}
      const rejected = postMail({ kind: 'request', from: 'Jeremiah', name: 'Aluminum stock', category: 'material' });
      state.mailbox.pop();
      const accepted = postMail({ kind: 'request', from: 'Jeremiah', name: 'Aluminum stock', category: 'material' });
      ({ rejected, acceptedName: accepted && accepted.name, mailboxLen: state.mailbox.length })
    `);
    assert.equal(res.rejected, null);
    assert.equal(res.acceptedName, 'Aluminum stock');
    assert.equal(res.mailboxLen, 20);
  });

  it('sendRoadworkList does not mark lines sent or fulfilled if postMail returns null', () => {
    const { loadScript } = require('./harness');
    const ctx = createGameContext([]);
    runInCtx(ctx, `function perfEvery() {}`);
    for (const f of ['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/postoffice.js', 'js/roadworks.js']) loadScript(ctx, f);
    const res = runInCtx(ctx, `
      state.mailbox = Array.from({ length: MAX_MAILBOX }, (_, i) => ({ id: 'm' + i, kind: 'gift', name: 'Item ' + i }));
      function showToast() {}
      function savePersistentBrainState() {}
      function renderAllUI() {}
      state.requestsToUser = [{
        id: 'rw-1',
        category: 'joblist',
        title: 'Roadwork Supplies',
        icon: '🚧',
        fulfilled: false,
        lines: [{ id: 'l1', key: 'gravel', name: 'Gravel', qty: 1, sent: 0, got: 0, supply: true }]
      }];
      const sentWhenFull = sendRoadworkList('rw-1', null, 'Jeremiah');
      const fulfilledAfterFail = state.requestsToUser[0].fulfilled;
      const lineSentAfterFail = state.requestsToUser[0].lines[0].sent;
      state.mailbox.pop();
      const sentWhenOpen = sendRoadworkList('rw-1', null, 'Jeremiah');
      ({
        sentWhenFull,
        fulfilledAfterFail,
        lineSentAfterFail,
        fulfilledAfterSuccess: state.requestsToUser[0].fulfilled,
        lineSentAfterSuccess: state.requestsToUser[0].lines[0].sent,
        hasKit: Boolean(sentWhenOpen && sentWhenOpen.jobKit)
      })
    `);
    assert.equal(res.sentWhenFull, null);
    assert.equal(res.fulfilledAfterFail, false);
    assert.equal(res.lineSentAfterFail, 0);
    assert.equal(res.fulfilledAfterSuccess, true);
    assert.equal(res.lineSentAfterSuccess, 1);
    assert.equal(res.hasKit, true);
  });
});
