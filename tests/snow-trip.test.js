'use strict';

// Deep snow without snow gear stops him and turns him back (js/seasons.js getStuckInSnow). On a trip that took over the
// trip's own walk: a Workshop visit from the north yard went to (127, -70) on the "turn back" target before tripBoard
// put him on the scooter (2026-12-21). On a trip he now wades on where he was going; off a trip he still stops.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('stuck in snow on a trip', () => {
  const probe = (onTrip, flags = '') => {
    const { run } = loadBundle();
    return JSON.parse(run(`(() => {
      state.botPos = { x: 84.3, z: -74.8 }; state.targetPos = { x: 19.5, z: 5.1 }; state.isBusy = false; state.knowsSnow = true;
      tripGoToDepth = ${onTrip ? 1 : 0}; ${flags} askForSnowGear = () => {}; renderAllUI = () => {}; playEmote = () => {};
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
  // (isPracticing was not counted: a fuel walk, a welding probe and the glass cross-build check were stopped and
  // turned round, and each walk's retry took him back into the snow, 40+ min live, 2026-12-21)
  for (const [what, flags] of [['a job (isPracticing: fuel walk, welding probe, glass check)', 'state.isPracticing = true;'],
    ['a build (isBuilding)', 'state.isBuilding = true;'], ['a drive (walking up to a vehicle)', 'vehDriveRunning = 1;'],
    ['an errand (mail)', 'state.isCollectingMail = true;']]) {
    it(`${what} keeps going where it was going`, () => {
      const r = probe(false, flags);
      assert.deepEqual(r.t, { x: 19.5, z: 5.1 });
      assert.equal(r.mood, 'Wading through snow again');
    });
  }
});
