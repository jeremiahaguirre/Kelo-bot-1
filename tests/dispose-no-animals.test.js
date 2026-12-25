'use strict';
// BUG-538: he had two friendly goats, and one went into the pit as a spare copy
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('an animal is never a spare copy; a second kite still is', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { let own = []; ownedItemNames = () => own; state.belongings = []; const out = []; for (const n of ['A friendly goat', 'A pair of homing pigeons', 'A tank of glowing jellyfish', 'A box kite']) { own = [n, n]; out.push(unwantedItem()); } return JSON.stringify(out); })()`));
  assert.deepEqual(r, [null, null, null, 'A box kite']);
});
test('an old save: an animal he threw in as a spare is on its shelf again, once; what went in for another reason, and a spare kite, stay gone', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { savePersistentBrainState = renderAllUI = () => {}; const spare = 'I already have one of these.'; state.belongings = [{ name: 'A friendly goat', category: 'companion' }]; state.unstoredItems = []; state.diaryEntries = []; syncStoreCopies();
    state.disposedItems = [{ name: 'A friendly goat', why: spare }, { name: 'A box kite', why: spare }, { name: 'A friendly goat', why: 'My human asked me to.' }];
    const n = [animalsBackFromPit(), animalsBackFromPit()]; const c = syncStoreCopies().filter(q => q.name === 'A friendly goat'); return JSON.stringify([n, state.belongings.map(b => b.name), state.unstoredItems, c.length, c.some(q => q.out), new Set(c.map(q => q.slot)).size, state.disposedItems.map(d => d.name), state.diaryEntries.length]); })()`));
  assert.deepEqual(r, [[1, 0], ['A friendly goat', 'A friendly goat'], [], 2, false, 2, ['A box kite', 'A friendly goat'], 1]);
});
test('nor does his tidying-up put one in the pit, as a second one or one he has not seen to for long; what it threw in comes back', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { savePersistentBrainState = renderAllUI = () => {}; ownedItemNames = () => ['A friendly goat', 'A friendly goat', 'A red scarf', 'A red scarf']; lastUsedDay = () => -500; state.belongings = []; state.unstoredItems = []; syncStoreCopies(); const c = tidyCandidates().map(q => q.name);
    state.disposedItems = ['I have more than one.', "I haven't touched it in 40 days.", 'It ate my hat.'].map(why => ({ name: 'A friendly goat', why })); return JSON.stringify([c, animalsBackFromPit(), state.disposedItems.length]); })()`));
  assert.deepEqual(r, [['A red scarf'], 2, 1]);
});
test('whoever asks for it, the AI, a visitor or his owner: he keeps it and says so; things about animals are things', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { renderAllUI = savePersistentBrainState = () => {}; ownedItemNames = () => ['A friendly goat']; findOwnedName = n => n; travelTo = dropIntoPit = () => { throw new Error('off to the pit'); }; state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false;
    state.belongings = [{ name: 'A friendly goat' }]; const ok = await disposeItem('A friendly goat', 'My human asked me to.'); return JSON.stringify([ok, state.belongings.length, /friend/.test(state.speechBubble), state.isPracticing, [['A bag of dog treats', 'A cat figurine', 'A bag of birdseed', 'A hot dog', 'A wooden bird box', 'A dog bed', 'A rubber duck'], ['A friendly goat', 'A pair of homing pigeons', 'A tank of glowing jellyfish', 'A dog named Rex']].flat().filter(livingAnimal)]); })()`));
  assert.deepEqual(r, [false, 1, true, false, ['A friendly goat', 'A pair of homing pigeons', 'A tank of glowing jellyfish', 'A dog named Rex']]);
});
