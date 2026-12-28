'use strict';
// js/driving.js (Driving #29): a bike or crawler that backs off finishes that before it goes forward again, and a turning place is only
// looked for where the machine stands, not at the start of a later leg of its way.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('driving off again', () => {
  it('a bike with room again half way through backing off goes on backing', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { drvRiding = () => ({ kind: 'bike', len: 3.75, half: 0.5, cx: 0, turnR: 2.3, v: { id: 'b' } }); drvRoom = () => true; drvLegBlocked = () => false; drvOtherVehicles = () => []; drvMoversAhead = () => null; manCorner = () => false; manTownGuard = () => null; drvPassCorner = () => {};
      const go = (x, S) => { Object.assign(drvState, { turning: false, backoff: null, frontStuck: false, pullOn: null, holdSince: 0 }, S); return drvStep({ heading: 0, speed: 0 }, 0.1, { x, z: 0 }, 20, 1 / 30); };
      return JSON.stringify([go(0, {}).rev, go(0, { frontStuck: true }).rev, go(2.4, { backoff: { x: 0, z: 0 } }).rev, go(3.1, { backoff: { x: 0, z: 0 } }).rev, drvState.backoff]); })()`));
    assert.deepEqual(r, [false, true, true, false, null]);
  });
  it('a turning place is asked for where the truck stands, not at the start of a later leg', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { worldObstacles.length = 0; drvRiding = () => ({ kind: 'truck', len: 11.6, half: 2.5, cx: 0, turnR: 7.2, v: { id: 't' } }); drvOtherVehicles = () => []; drvRoom = () => false; manLoop = () => null; drvTurnSpot = () => ({ x: 5, z: 5 });
      groundTooSteep = () => false; islandContains = () => true; getAnalyticalGroundHeight = () => 0.05; const A = { x: 72, z: -100 }, B = { x: 72, z: -60 };
      const go = at => { drvState.turnSpot = null; currentPathPartial = false; state.riding = 't'; state.botPos = at; state.botRotY = Math.PI; drvFindPath(A, B); return [Boolean(drvState.turnSpot), currentPathPartial]; };
      manFailedHere = () => true; const later = go({ x: 102, z: -98 }), here = go({ x: 72, z: -100 });
      // (a spot far off only once no turn was found from where it stands; one close by at once)
      manFailedHere = () => false; const first = go({ x: 72, z: -100 }); drvTurnSpot = () => ({ x: 72, z: -92 });
      return JSON.stringify([later, here, first, go({ x: 72, z: -100 })]); })()`));
    assert.deepEqual(r, [[false, false], [true, false], [false, false], [true, false]]);
  });
});
