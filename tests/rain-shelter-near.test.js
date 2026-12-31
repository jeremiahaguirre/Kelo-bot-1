'use strict';
// In the rain at the farm he ran 320 u to the cafe, sat down for a moment and ran back to his hens, twice in a quarter of an hour. Shelter only near by; else he stays with what he does
const { test } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('shelter from the rain only where one is near', async () => {
  const r = JSON.parse(await loadBundle().run(`(async () => { renderAllUI = savePersistentBrainState = () => {}; Math.random = () => 0; state.knowsRain = true; rainUmbrella = () => null; const went = []; walkThere = async p => { went.push([p.x, p.z]); return false; }; enjoyTheRain = async () => { went.push('stays'); }; const out = [];
    for (const [x, z] of [[331, -144], [420, -97], [10, -5], [-20, 5]]) { Object.assign(state, { isBusy: false, isBuilding: false, isPracticing: false, isSleeping: false, calmLevel: 80, health: 80, rainLikes: 0 }); state.botPos = { x, z }; went.length = 0; await reactToRain('Rain!'); out.push(went[0] === 'stays' ? 'stays' : Math.hypot(went[0][0] - x, went[0][1] - z) < 80 ? 'near' : 'FAR'); }
    return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['stays', 'stays', 'near', 'near']);
});
