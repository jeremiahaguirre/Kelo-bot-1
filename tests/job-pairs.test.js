'use strict';
// Two tools of one job go out and come back together (js/jobtools.js; BUG-152, BUG-153): two long ones crossed in his fists, or
// the watering can hanging beside the handle; and the farm's ditch is no frozen lake (js/weather.js).
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox.js');
const { run } = loadBundle();
const pair = (a, b) => JSON.parse(run(`JSON.stringify(jobPair(${JSON.stringify(a)}, ${JSON.stringify(b)}))`));

test('what he can carry together, the long one always the one he grips', () => {
  assert.deepEqual(pair('A sturdy shovel', 'A bull float'), ['A sturdy shovel', 'A bull float']);
  assert.deepEqual(pair('A sturdy shovel', 'A watering can'), ['A sturdy shovel', 'A watering can']);
  assert.deepEqual(pair('A watering can', 'A sturdy shovel'), ['A sturdy shovel', 'A watering can']);
  for (const [a, b] of [['A sturdy shovel', 'A sturdy shovel'], ['A watering can', 'A hammer'], ['A sturdy shovel', 'A toolbox'], ['A sturdy shovel', null]]) assert.equal(pair(a, b), null, a + ' and ' + b);
});

test('planting and the assembly pour ask for both tools in one visit', () => {
  const src = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', f), 'utf8');
  assert.match(src('landscape.js'), /holdJobTool\(\/trowel\|shovel\|spade\/i, 'normal', \{ also: \/watering can\/i \}\)/);
  assert.match(src('assembly.js'), /jobToolBring\(\/screed[^\n]*\/shovel\|spade\/i(?: : null)?\)/);
});

test('in winter he stops at the lake\'s edge, not at the ditch of his own farm', () => {
  run(`lakeFrozen = () => true; iceKnownSafeNow = () => false; waterDepthAt = () => 0.6; state.isBusy = true; state.riding = null; farmState().site = { ...FARM_SITE_CANDIDATES[0] };`);
  const S = JSON.parse(run('JSON.stringify(farmSite())'));
  assert.equal(run(`iceStepBlocked({ x: ${(S.minX + S.maxX) / 2}, z: ${S.maxZ - 4.8} })`), false);
  assert.equal(run('iceStepBlocked({ x: 0, z: 20 })'), true);
});
