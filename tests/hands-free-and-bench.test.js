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
test('free with something in his arms that no step wants: onto its shelf, or down by hand, before he begins anything of his own', async () => {
  const { ctx, run } = loadBundle(); ctx.setTimeout = setTimeout;
  const r = JSON.parse(await run(`(async () => {
    const out = [], obj = (n, u = {}) => { const g = new THREE.Group(); Object.assign(g.userData, { itemName: n }, u); return g; };
    renderAllUI = () => {}; keloIsFree = () => true; keloHandoffSettled = async () => {}; setCarriedObject = o => { out.push('down'); carriedObject = o; }; putAwayItems = async () => { out.push('shelf'); carriedObject = null; return true; };
    state.toolInventory = ['A 3D printer']; state.unstoredItems = ['Copper pipes']; carriedUntil = 0;
    carriedObject = obj('Copper pipes'); await handsLeftGo();
    carriedObject = obj('A 3D printer'); await handsLeftGo(); out.push(state.moodTitle, /already/.test(state.speechBubble), state.isPracticing);
    carriedObject = obj('A 3D printer', { onFoot: true, go: () => {} }); out.push(handsLeft() === null);
    carriedObject = obj('A tray', { underWay: true }); out.push(handsLeft() === null);
    carriedObject = obj('A tomato'); carriedUntil = Date.now() + 4000; out.push(handsLeft() === null);
    return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['shelf', 'down', 'Setting the 3D printer down', true, false, true, true, true]);
  const s = read('js/agent.js'), f = s.slice(s.indexOf('function runAutonomousLifeTick('));
  assert.ok(f.indexOf('handsLeftGo()') > 0 && f.indexOf('handsLeftGo()') < f.indexOf('freeJobSoon()'));
});
test('digging in the ground is never done with the snow shovel that is still in his hands; the herd is looked over where he stands', () => {
  assert.match(read('js/jobtools.js'), /if \(held && re\.test\(held\) && !jobSnowTool\(re, held\) && !opts\.here\)/);
  assert.doesNotMatch(read('js/farm2year.js'), /'Walking through the herd'/);
});
test('a decision of his own is not begun with something from before in his arms', () => {
  const s = read('js/agent.js'), f = s.slice(s.indexOf('async function decideNextAction('));
  assert.ok(f.indexOf('await readyHandsFree({})') > 0 && f.indexOf('await readyHandsFree({})') < f.indexOf('applyDecision(decision, originLabel)'));
});
