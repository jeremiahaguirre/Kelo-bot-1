'use strict';

// Deep snow without snow gear stops him and turns him back (js/seasons.js getStuckInSnow). On a trip that took over the
// trip's own walk: a Workshop visit from the north yard went to (127, -70) on the "turn back" target before tripBoard
// put him on the scooter (2026-12-21). On a trip he now wades on where he was going; off a trip he still stops.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('stuck in snow on a trip', () => {
  const probe = onTrip => {
    const { run } = loadBundle();
    return JSON.parse(run(`(() => {
      state.botPos = { x: 84.3, z: -74.8 }; state.targetPos = { x: 19.5, z: 5.1 }; state.isBusy = false; state.knowsSnow = true;
      tripGoToDepth = ${onTrip ? 1 : 0}; askForSnowGear = () => {}; renderAllUI = () => {}; playEmote = () => {};
      getStuckInSnow();
      return JSON.stringify({ t: state.targetPos, mood: state.moodTitle });
    })()`));
  };
  it('a trip walking him (tripGoTo) keeps going where it was going', () => {
    const r = probe(true);
    assert.deepEqual(r.t, { x: 19.5, z: 5.1 });
    assert.equal(r.mood, 'Wading through snow again');
  });
  it('on his own he still stops dead in it', () => {
    assert.deepEqual(probe(false).t, { x: 84.3, z: -74.8 });
  });
});

// Inside the Workshop the "Wading through snow again" title overrode his step titles (seen on fix/workshop-work):
// no snow lies under its roof, and on an indoor trip there is none to wade in
describe('no snow indoors', () => {
  it('the Workshop floor is not in snow, the ground outside it is', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const S = WORKSHOP_SITE, inside = { x: S.x, z: S.z };
      SNOW_LINE[currentSeason()] = -1e9;
      return JSON.stringify({ inside: inSnow(inside), area: workshopAreaAt(inside.x, inside.z), outside: inSnow({ x: S.x, z: S.z - 60 }) });
    })()`));
    assert.ok(r.area, 'the probe point is in the Workshop');
    assert.equal(r.inside, false);
    assert.equal(r.outside, true);
  });
  it('walking on an indoor trip over snowy ground: no stuck-in-snow status', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      SNOW_LINE[currentSeason()] = -1e9; state.botPos = { x: 84.3, z: -74.8 }; state.isWalking = true; state.riding = null; state.isSleeping = false;
      ownedItemNames = () => []; getStuckInSnow = () => { state.moodTitle = 'Wading through snow again'; };
      state.moodTitle = 'Sawing the pieces to length'; indoorTrip.active = true;
      checkSnowStuck();
      const a = state.moodTitle; indoorTrip.active = false; checkSnowStuck();
      return JSON.stringify({ indoor: a, outdoor: state.moodTitle });
    })()`));
    assert.equal(r.indoor, 'Sawing the pieces to length');
    assert.equal(r.outdoor, 'Wading through snow again');
  });
});
