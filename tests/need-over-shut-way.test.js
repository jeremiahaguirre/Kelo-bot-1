'use strict';
// He stood before the garden, "the way is shut", for three hours of an evening, water 26, food 31, never to bed (BUG-737): waiting ends for a need or his bed
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const B = loadBundle();
const play = (needs, hour, secs) => B.run(`(async () => { renderAllUI = savePersistentBrainState = () => {}; const D = Date.now, T = setTimeout; let t = D(); Date.now = () => t; setTimeout = fn => { t += 250; Promise.resolve().then(fn); };
  try { worldNow = () => ({ isNight: ${hour} >= 21, hour: ${hour}, season: 'Summer' }); state.sleptAt = 0; state.knownNeeds = { water: 1, food: 1, sleep: 1 }; Object.assign(state, { hydration: 90, fullness: 90, health: 90, isSleeping: false }, ${JSON.stringify(needs)});
    state.botPos = { x: 0, z: 0 }; const t0 = t; let shut = true; wayWaiting = () => shut && !(state.targetPos.x === 0 && state.targetPos.z === 0) && t - t0 < ${secs * 1000}; keloSeeingTo = wayWaiting; arrivalNear = () => 1; keloArrivedAt = () => false;
    const ok = await walkThere({ x: 9, z: 0 }, 'the garden'); return JSON.stringify([ok, Math.round((t - t0) / 1000), state.targetPos.x]); } finally { Date.now = D; setTimeout = T; } })()`).then(JSON.parse);
it('thirsty, hungry, worn out or due in bed he lets go after a minute, and is free where he stands', async () => {
  for (const [needs, hour] of [[{ hydration: 26 }, 12], [{ fullness: 31 }, 12], [{ health: 20 }, 12], [{}, 22]]) { const [ok, s, x] = await play(needs, hour, 3600); assert.equal(ok, false); assert.ok(s >= 59 && s <= 62, `${JSON.stringify(needs)} ${s}`); assert.equal(x, 0); }
});
it('with nothing the matter he stays with it', async () => { const [, s] = await play({}, 12, 900); assert.ok(s >= 900, String(s)); });
