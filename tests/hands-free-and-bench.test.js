'use strict';
// Found by the repaired held-things check (seed 7, 7:00 to 10:00): he stood 61 s thinking about one thing with another in his arms, and at the work bench a
// saw, a hammer and a block of plain boxes sprang into his fist while both hands were on the part.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('what he has with him from before is set down before he stands and thinks, not what the thought is about', async () => {
  const { ctx, run } = loadBundle(); ctx.setTimeout = setTimeout;
  const r = JSON.parse(await run(`(async () => {
    const out = [], obj = n => { const g = new THREE.Group(); g.userData.itemName = n; return g; };
    renderAllUI = () => {}; keloHandoffSettled = async () => {}; setCarriedObject = o => { out.push('down'); carriedObject = o; }; jobToolDown = async () => { out.push('lies'); carriedObject = null; };
    state.unstoredItems = ['Copper pipes'];
    carriedObject = obj('Copper pipes'); await readyHandsFree({ key: 'think', about: 'sturdy shovel' }); out.push(state.moodTitle, carriedObject === null);
    carriedObject = obj('A sturdy shovel'); await readyHandsFree({ key: 'think', about: 'sturdy shovel' }); out.push(carriedObject !== null);
    await readyHandsFree({ key: 'look' }); out.push(carriedObject === null);
    return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['lies', 'Setting the Copper pipes down for now', true, true, 'down', true]);
  const s = read('js/readydeeds.js'), f = s.slice(s.indexOf('async function doReadyDeed('));
  assert.ok(f.indexOf('await readyHandsFree(deed)') > 0 && f.indexOf('await readyHandsFree(deed)') < f.indexOf('readyThinkSpot()'));
});
test('no tool of its own in his fist at the bench while his hands are at the work', () => {
  const s = read('js/workbench.js'), f = s.slice(s.indexOf('function poseKeloAtWorkBench('), s.indexOf('function ensureWorkBenchTool('));
  assert.ok(f.indexOf('keloReach.fn') > 0 && f.indexOf('keloReach.fn') < f.indexOf('ensureWorkBenchTool(kind)'));
});
