'use strict';
// A job's product goes home in his hands, the same thing all the way (js/realplaces.js, BUG-244).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../js/realplaces.js'), 'utf8');
function setup() {
  const ctx = { console, state: { unstoredItems: [] }, carriedObject: null, home: [] };
  vm.createContext(ctx);
  vm.runInContext(`${src}
    var wsWhat = n => 'the ' + n, wshLeaving = () => false, wshCanCarry = () => true, garageStepTo = async () => {}, putAwayItems = async () => { home.push(carriedObject.userData.itemName); return true; };
    var wshTake = async o => { o.visible = false; carriedObject = { userData: { wshPiece: true } }; return true; };
    var piece = () => { const o = { visible: true, userData: {}, parent: { remove(q) { q.parent = null; } } }; return o; };`, ctx);
  return ctx;
}
const run = (ctx, s) => vm.runInContext(`(async () => { ${s} })()`, ctx);
describe('products go home with him (BUG-244)', () => {
  it('one set down at the last stop is taken up again there, and is the one he puts away', async () => {
    const ctx = setup();
    await run(ctx, `const p = piece(), said = []; const st = placeTakeAlong([{ act: async () => true }, { act: async () => { placeProduct(p); return true; } }], 'A sign');
      for (const s of st) await s.act({ say: t => said.push(t) });
      if (p.parent || !placeInHands('A sign')) throw new Error('left there');
      state.unstoredItems.push('A sign'); await placeProductHome('A sign', 'A sign');`);
    assert.deepEqual([...ctx.home], ['A sign']);
  });
  it('one already in his hands stays in them; a failed stop, or one that stays (a pallet, a build), is left alone', async () => {
    const ctx = setup();
    const r = await run(ctx, `carriedObject = { userData: { garagePart: true } }; const o = carriedObject;
      await placeTakeAlong([{ act: async () => true }], 'A part')[0].act({ say() {} }); const same = carriedObject === o && placeInHands('A part');
      carriedObject = null; const p = piece();
      await placeTakeAlong([{ act: async () => { placeProduct(p); return false; } }], 'X')[0].act({ say() {} }); const failed = carriedObject;
      const list = [{ act: async () => true }]; return JSON.stringify([same, failed, placeTakeAlong(list, 'X', true) === list]);`);
    assert.deepEqual(JSON.parse(r), [true, null, true]);
  });
});
