'use strict';
// A machine still chained on the low-loader's deck is not one to practise with (js/skills.js skillCandidates): driven off it on its own tracks, it was back up there as he got out, and he stood at its door for the rest of the day.
const { it } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
it('chained on the deck the bulldozer is not practised with; let down it is', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/skills.js'), 'utf8'), f = src.match(/function skillCandidates\([\s\S]*?\n    \}/)[0], v = { id: 'd', kind: 'dozer', name: 'A crawler bulldozer', llHaul: { onLowloader: 'rig', tied: true } };
  const ctx = vm.createContext({ state: { vehicles: [v], hobbies: [] }, SKILL_WORDS: [{ re: /bulldozer/, kind: 'dozer', verb: 'driving', noun: 'bulldozer' }], skillNounFor: () => 'bulldozer' }), n = () => vm.runInContext('(' + f + ')().length', ctx);
  assert.equal(n(), 0); delete v.llHaul.onLowloader; assert.equal(n(), 1); v.broken = { part: 'engine' }; assert.equal(n(), 0);
});
