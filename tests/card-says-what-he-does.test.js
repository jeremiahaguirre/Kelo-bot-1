'use strict';
// The card says what he does now: the way while he is on it, the step's words once he stands there; and nothing in quotes when he says nothing.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), scene = read('scene.js');
test('a step 120 units off: "Going to" on the way, its own words from there on; a text set meanwhile stands', () => {
  const state = { botPos: { x: 120, z: 0 }, moodTitle: 'x', speechBubble: 'y' }, c = vm.createContext({ state, Math, Object, renderAllUI() {}, keloEveryFrame() {} });
  vm.runInContext(scene.slice(scene.indexOf('const keloStep = {'), scene.indexOf('keloEveryFrame(keloStepFrame)')) + ';globalThis.at = keloStepAt; globalThis.go = keloStepFrame;', c);
  c.at('Unplugging the e-scooter', 'the e-scooter', { x: 0, z: 0 }, 'Off the charger.'); assert.equal(state.moodTitle, 'Going to the e-scooter'); state.botPos.x = 30; c.go(); assert.equal(state.moodTitle, 'Going to the e-scooter'); assert.equal(state.speechBubble, 'y');
  state.botPos.x = 3; c.go(); assert.equal(state.moodTitle, 'Unplugging the e-scooter'); assert.equal(state.speechBubble, 'Off the charger.');
  state.botPos.x = 50; c.at('A', 'b', { x: 0, z: 0 }); state.moodTitle = 'Talking'; c.go(); state.botPos.x = 0; c.go(); assert.equal(state.moodTitle, 'Talking');
  c.at('Here already', 'b', { x: 1, z: 0 }); assert.equal(state.moodTitle, 'Here already');
});
test('no empty quotes on the card, and no helmet he does not wear', () => {
  const line = read('main.js').split('\n').find(l => /const said = /.test(l)), words = s => vm.runInNewContext(line + '\n;words', { state: { speechBubble: s }, stripCoords: t => String(t) });
  assert.equal(words(''), ''); assert.equal(words(undefined), ''); assert.equal(words('Hi.'), '"Hi."');
  { const L = read('additive.js').split('\n').filter(l => /Helmet down/.test(l)); assert.ok(L.every(l => /^\s*if \(hood\) \{/.test(l)), 'said only once faceGearOn has put it on him'); assert.match(read('additive.js'), /const hood = typeof faceGearOn === 'function' && await faceGearOn\(ctx, 'hood'/); } assert.ok(!/speechBubble = ''/.test(read('lasurfer.js')));
});
