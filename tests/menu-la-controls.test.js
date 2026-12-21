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
