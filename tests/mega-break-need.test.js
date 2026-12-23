'use strict';
// js/projects.js megaStoppedFor, js/needs.js needsTick: he breaks a big build off for a drink or a meal below 45 and sees to it then, not only
// at 35: he went about thirsty for half an hour while the build stood still
const { it } = require('node:test'), assert = require('node:assert/strict'), { run } = require('./bundle-sandbox').loadBundle();
it('what he stopped the build for he does at once; with no build waiting it is 35 as before', () => {
  const r = JSON.parse(run(`(() => { const out = []; let did = ''; drinkFromLake = () => { did += 'drink '; }; eatSomething = () => { did += 'eat '; }; goToSleep = () => { did += 'sleep '; };
    const plan = MEGA_BUILD_PLANS[0], p = { id: 'm', key: plan.key, status: 'gathering', work: { sessions: 1, workedMs: 5, restUntil: Date.now() + 1e7 } }; megaWorldHour = () => 12;
    const t = (projects, hydration, fullness) => { did = ''; Object.assign(state, { projects, hydration, fullness, health: 90, isBusy: false, isBuilding: false, isPracticing: false, isSleeping: false, isCollectingMail: false, sleepRec: null, knownNeeds: { water: true, food: true, sleep: true } }); needsRetryAt.water = needsRetryAt.food = 0; lastNeedsTick = Date.now(); needsTick(); out.push(did.trim()); };
    t([p], 44, 90); t([p], 90, 44); t([p], 46, 46); t([], 44, 44); t([{ ...p, work: {} }], 44, 44); t([], 34, 90); megaWorldHour = () => 23; t([p], 44, 44);
    return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['drink', 'eat', '', '', '', 'drink', '']);
});
