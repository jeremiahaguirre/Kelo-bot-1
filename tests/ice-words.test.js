'use strict';
// BUG-648: what he says of the ice is what is drawn: never "hard and white" over a clear skin (js/weather.js applyIceLook, ICE_SAY)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('his words for the ice go by its thickness', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run('JSON.stringify({ k: [1, 4, 5, 14, 15, 30].map(c => iceLookWords(c)), S: ICE_SAY })'));
  assert.deepEqual(r.k, ['skin', 'skin', 'dark', 'dark', 'thick', 'thick']);
  for (const [n, w] of Object.entries(r.S)) { for (const k of ['skin', 'dark', 'thick']) assert.ok(w[k], n + ' ' + k); assert.match(w.skin, /skin/); assert.doesNotMatch(w.skin, /hard|solid|white/, n); assert.doesNotMatch(w.dark, /white/, n); }
});
