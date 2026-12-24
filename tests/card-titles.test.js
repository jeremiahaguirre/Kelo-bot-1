'use strict';
// The card tells what he does now: a print in his hands is carried, not still taken off its plate, and he goes out from a machine left running, not from
// peeling his gloves off (js/additive.js amOffThePlate, amCollect; js/nitrilegloves.js nitrileDone)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), cut = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf('\n    }', i) + 6); };
const node = () => ({ position: { x: 0, y: 0, z: 0 }, userData: {}, parent: null });
const world = (extra = {}) => { const c = vm.createContext({ console, said: [], held: null, state: { moodTitle: '' }, AM_RESIN: ['sla', 'dlp', 'msla'], amFindPart: () => c.part, wsModels: {}, wshUseTool: async () => {}, amCover: async () => {}, nitrileFor: async () => {},
  wshTake: async p => { c.held = p; return true; }, wshHolding: () => Boolean(c.held), THREE: { Vector3: class {} }, wshToStand: async () => {}, nitrileWorn: () => true, ...extra });
  c.part = node(); c.ctx = { say: t => { c.said.push(t); c.state.moodTitle = t; }, wait: async () => {}, animate: async (ms, f) => f(1) };
  vm.runInContext(cut(src('additive.js'), 'async function amOffThePlate') + cut(src('additive.js'), 'async function amCollect') + cut(src('nitrilegloves.js'), 'async function nitrileDone'), c); return c; };
test('the print in his hands: the card says where he carries it', async () => {
  for (const [key, u, to] of [['fdm', { bed: node() }, 'Carrying the print to the bench'], ['dlp', { platform: node() }, 'Carrying the wet print to the wash'], ['wash', { basket: node() }, 'Carrying the washed print to the cure'], ['cure', {}, 'Carrying the cured print to the bench']]) {
    const c = world(); c.ctx.model = { userData: { inner: { userData: u } } };
    await c.amCollect(c.ctx, 'Taking it off', { stopKey: key }); assert.deepEqual([...c.said], ['Taking it off', to], key);
  }
  const c = world({ wshTake: async () => false }); c.ctx.model = { userData: { inner: { userData: { bed: node() } } } };
  await c.amCollect(c.ctx, 'Taking it off', { stopKey: 'fdm' }); assert.deepEqual([...c.said], ['Taking it off'], 'not in his hands: nothing is carried');
});
test('the gloves off at the bin: a machine left running is what the card goes back to, nothing else is', async () => {
  for (const [was, now] of [['Left the DLP printer running', 'Left the DLP printer running'], ['Wiping it dry', 'Peeling the gloves off']]) {
    const c = world({ nitrileOff: async x => { x.say('Peeling the gloves off'); return true; } }); c.state.moodTitle = was; await c.nitrileDone(c.ctx); assert.equal(c.state.moodTitle, now);
  }
});
