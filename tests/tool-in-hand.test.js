'use strict';

// The tool in his fist comes from the job's step, never from words in a text (BUG-191). Jeremiah saw a lit welding torch in his
// hand while the card said "Notching tube ends for flush welded joints.": js/scene.js chose it from the word "welded".
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const { run } = loadReal();
const J = s => JSON.parse(run(`JSON.stringify(${s})`));
// what is in his fist with this step on the card, as js/assembly.js and js/scene.js do it
run(`fistFor = (verb, title, say) => { setCarriedObject = () => {}; carriedObject = null; keloSim.walking = false; state.currentLocKey = 'custom'; state.customPlaceName = 'build bay 1 in his hangar';
  assemblyPose(verb); state.moodTitle = title; state.speechBubble = say; return keloFistTool(); };`);

describe('the tool in his hand is the step\'s', () => {
  it('Jeremiah\'s own case: notching tube ends for welded joints, no torch', () => {
    assert.equal(run(`fistFor('notch', 'Notching tube ends for flush welded joints', 'Notching tube ends for flush welded joints.')`), null);
  });
  it('every step of every build plan: the torch for welding and for nothing else, the core drill for none', () => {
    const r = J(`Object.entries(BOM_TEMPLATES).flatMap(([k, t]) => bomFromTemplate(k).subs.flatMap(s => s.steps.map(q => [k, q.verb, q.say, fistFor(q.verb, (q.verb === 'weld' ? 'Welding: ' : '') + q.say, q.say)])))`);
    assert.ok(r.length > 100, `${r.length} steps`);
    assert.deepEqual(r.filter(([, verb, , tool]) => tool !== (verb === 'weld' ? 'torch' : null)), []);
    assert.ok(r.some(([, verb]) => verb === 'weld'));
  });
  it('talking about welding, gold, digging or rails puts nothing in his hand', () => {
    const r = J(`['Welding the frame', 'Forging a hook', 'An arch of stone', 'It\\'s mine now', 'Digging with the excavator', 'Drilling for gold', 'Laying the rail'].map(m => ['normal', 'crouch_inspect', 'procedural_custom'].map(pose => { carriedObject = null; state.microPose = pose; state.proceduralMotion = { sparkBurst: true }; state.currentLocKey = 'weld'; state.moodTitle = state.speechBubble = m; return keloFistTool(); }))`);
    assert.deepEqual(r.flat(), Array(21).fill(null));
  });
  it('digging with bare hands brings the core drill, with a shovel in them nothing; walking, no torch', () => {
    const r = J(`(() => { const o = []; state.microPose = 'digging'; carriedObject = null; o.push(keloFistTool()); carriedObject = {}; o.push(keloFistTool()); carriedObject = null; state.microPose = 'procedural_custom'; state.proceduralMotion = { tool: 'torch' }; keloSim.walking = false; o.push(keloFistTool()); keloSim.walking = true; o.push(keloFistTool()); keloSim.walking = false; return o; })()`);
    assert.deepEqual(r, ['drill', null, 'torch', null]);
  });
  it('no code chooses a tool from the words on the card again', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/scene.js'), 'utf8'), at = src.indexOf('function keloFistTool'), body = src.slice(at, src.indexOf('\n    }\n', at));
    assert.ok(at > 0);
    assert.doesNotMatch(body, /moodTitle|speechBubble|customPlaceName|currentLocKey/);
    assert.doesNotMatch(src, /\\bweld|excavat/);
  });
});
