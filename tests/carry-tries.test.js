'use strict';
// BUG-513: what he could not bring home he tried again every few seconds, for hours. Three tries, then other work, and back to it later.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const START = `let clock = 1.8e12; Date.now = () => clock; renderAllUI = () => {}; savePersistentBrainState = () => {}; keloIsFree = () => true; workshopAreaAt = () => null; Object.assign(state, { isBusy: false, isPracticing: false, isSleeping: false, riding: null, pushTools: {} });
  const soon = [], tries = []; doWhenFree = (f, o) => { soon.push([o.key, o.delayMs]); return true; };
  const thing = (name, by, key) => ({ by, key, group: { parent: {} }, rec: { name, at: 'yard', home: 0, x: 0, z: 0, ry: 0 } });
  heavyThings.length = 0; heavyAway = r => r.at !== 'home'; pushTools.handtruck = { goods: null }; pushTools.pallettruck = { goods: null };`;
const J = async (run, code) => JSON.parse(await run(`(async () => { ${START} ${code} })()`));

test('three tries, then a rest that grows, up to 40 minutes; meanwhile another one is fetched', async () => {
  const { run } = loadBundle();
  const r = await J(run, `const steel = thing('A bundle of mild steel stock', 'handtruck'), hydrant = thing('A fire hydrant', 'handtruck'); heavyThings.push(steel);
    pushToolTake = async () => { tries.push(1); return false; }; const out = [];
    for (let i = 0; i < 3; i++) { await heavyHome(); out.push(Math.round(soon.pop()[1] / 60000)); }
    const n = tries.length; await heavyHome(); out.push('rests', tries.length - n); soon.length = 0;
    heavyThings.push(hydrant); let who = ''; const st = state; await heavyHome(); out.push(state.moodTitle.includes('hydrant'), tries.length - n); hydrant.rec.at = 'home';
    for (let i = 0; i < 5; i++) { clock += 41 * 60000; await heavyHome(); out.push(Math.round(soon.pop()[1] / 60000)); }
    return JSON.stringify(out);`);
  assert.deepEqual(r, [1, 2, 10, 'rests', 0, true, 1, 20, 40, 40, 40, 40]);
});
test('what would not come home is not asked for again by the truck it stands on', async () => {
  const { run } = loadBundle();
  const r = await J(run, `const steel = thing('A bundle of mild steel stock', 'handtruck'); heavyThings.push(steel); pushTools.handtruck.goods = steel; pushToolOwned = () => 'hand truck'; state.pushTools = { handtruck: { at: 'yard', x: 0, z: 0, ry: 0 } };
    pushToolTake = async () => { tries.push(1); return false; }; for (let i = 0; i < 3; i++) await heavyHome(); const n = tries.length, a = await pushToolsHome(); clock += 41 * 60000; await pushToolsHome(); return JSON.stringify([n, a, tries.length]);`);
  assert.deepEqual(r, [3, true, 4]);
});
test('home at last it starts from nothing again', async () => {
  const { run } = loadBundle();
  assert.deepEqual(await J(run, `const r = { name: 'A bundle of steel' }; for (let i = 0; i < 4; i++) heavyTried(r, false); const a = heavyRests(r); heavyTried(r, true); return JSON.stringify([a, heavyRests(r), 'tries' in r]);`), [true, false, false]);
});
