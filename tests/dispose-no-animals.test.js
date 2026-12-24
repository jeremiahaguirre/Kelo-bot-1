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
