'use strict';
// js/machines.js wsWhat: "Fabricating a garage-fabricated steel..." was cut off in his card before the thing's name (BUG-415)
const { it } = require('node:test'), assert = require('node:assert/strict'), { run } = require('./bundle-sandbox').loadBundle();
it('the title names the thing within his card\'s line', () => {
  assert.equal(run("wsWhat('A garage-fabricated steel trailer hitch')"), 'a steel trailer hitch');
  assert.equal(run("wsWhat('An SLA-printed resin miniature figure')"), 'a resin miniature figure');
});
