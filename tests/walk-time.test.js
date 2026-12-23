'use strict';
// He does not give up a long walk because its caller gave it a short time (js/postoffice.js keloWalkTime, BUG-341)
const { test } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx } = require('./harness');
test('a walk has at least the time its length needs; a short one keeps its caller\'s', () => {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js']), t = (x, ms, riding = null) => runInCtx(c, `state.riding = ${riding}; state.botPos = { x: 0, z: 0 }; keloWalkTime({ x: ${x}, z: 0 }, ${ms})`);
  assert.ok(t(255, 60000) > 3 * 46000); assert.ok(t(100, 15000) >= 60000);
  assert.equal(t(12, 15000), 15000); assert.equal(t(100, 240000), 240000); assert.equal(t(255, 60000, 1), 60000);
});
