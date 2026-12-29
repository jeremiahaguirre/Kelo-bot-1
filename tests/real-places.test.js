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
describe('the new 3D printer is one thing from the parcel to its bench (BUG-245)', () => {
  const p = fs.readFileSync(path.join(__dirname, '../js/printer.js'), 'utf8'), cut = (a, b) => p.slice(p.indexOf(a), p.indexOf(b, p.indexOf(a)));
  const code = `const PRINTER_RE = /\\b3-?d printer\\b/i; function isPrinterName(n) { return PRINTER_RE.test(String(n || '')); } var printerGroup = null, printerName = () => 'A 3D printer';\n${cut('async function printerOntoBench', '// Show the loaded')}
var printerState = () => PS, PS = {}, state = { botPos: { x: 1, z: 2 }, botRotY: 0 };`;
  it('out of its wrapping it stays in his arms, with no time running out', () => {
    const ctx = { console, carriedUntil: 5, carriedObject: { userData: {}, children: [{ userData: { itemName: 'A 3D printer' } }] } };
    vm.createContext(ctx); vm.runInContext(code, ctx);
    assert.equal(vm.runInContext(`printerInArms()`, ctx), false);
    vm.runInContext(`printerKeep('A 3D printer')`, ctx);
    assert.equal(vm.runInContext(`printerInArms()`, ctx), true);
    assert.equal(ctx.carriedUntil, 0); assert.equal(ctx.carriedObject.userData.jobTool, true); assert.equal(ctx.carriedObject.userData.onFoot, true);
  });
  it('anything else in his hands is left alone', () => {
    const ctx = { console, carriedUntil: 5, carriedObject: { userData: { itemName: 'A hammer' }, children: [] } };
    vm.createContext(ctx); vm.runInContext(code + `\nprinterKeep('A 3D printer');`, ctx);
    assert.equal(ctx.carriedUntil, 5); assert.equal(ctx.carriedObject.userData.jobTool, undefined);
  });
  it('the bench shows no printer until he sets it down there', () => {
    assert.match(p, /if \(bare\) printerGroup\.userData\.printer\.visible = false/);
    assert.match(p, /placed: q => \{[^\n]*own\.visible = true/);
  });
});
