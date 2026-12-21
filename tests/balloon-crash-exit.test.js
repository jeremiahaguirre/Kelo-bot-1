'use strict';

// A balloon blown down in the wind comes down where its basket is, and he climbs out a step from it
// (js/wind.js crashInWind / wreckBalloon). Live (Kelo #11, and this branch before the fix): the heap was put on
// open ground picked elsewhere and he was set beside it, 8.2 u from the basket in one frame (drawn 9.7 u), and
// driveVehicle returned undefined.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('balloon crash: no jump getting out', () => {
  it('the drift falls short of its spot: the heap lies under the basket and he steps out 1.9 u from it', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      renderAllUI = () => {}; renderVehicles3D = () => {}; renderWreckPile3D = () => {}; showToast = () => {}; savePersistentBrainState = () => {};
      windNow = () => ({ key: 'windy', label: 'Windy', from: 'west', dx: 1, dz: 0 });
      // open ground: the spot asked for is always 6 u east of where it is asked from
      balloonCrashSpot = near => ({ x: near.x + 6, z: near.z });
      // each flight leg gets only half way
      waitForArrival = async () => { state.botPos = { x: (state.botPos.x + state.targetPos.x) / 2, z: (state.botPos.z + state.targetPos.z) / 2 }; return false; };
      const v = { id: 'bl', name: 'Hot Air Balloon', kind: 'air', x: 0, z: 0, fuel: 100 };
      state.vehicles = [v]; state.toolInventory = ['Hot Air Balloon']; state.botPos = { x: 0, z: 0 };
      let basket = null;
      const wb = wreckBalloon;
      wreckBalloon = (vv, w, at) => { basket = { x: state.botPos.x, z: state.botPos.z }; return wb(vv, w, at); };
      await crashInWind(v, { x: 10, z: 0 });
      const W = state.balloonWreck;
      return JSON.stringify({ basket, wreck: [W.x, W.z], bot: state.botPos, riding: state.riding });
    })()`));
    assert.ok(Math.hypot(r.wreck[0] - r.basket.x, r.wreck[1] - r.basket.z) < 0.1, 'heap under the basket: ' + JSON.stringify(r));
    const out = Math.hypot(r.bot.x - r.basket.x, r.bot.z - r.basket.z);
    assert.ok(out > 1.5 && out < 2.0, 'a step out of the basket: ' + out.toFixed(2));
    assert.equal(r.riding, null);
  });
  it('a drive that crashed returns false (it never got there)', async () => {
    const { run } = loadBundle();
    const r = await run(`(async () => {
      renderAllUI = () => {}; readyToOperate = () => true;
      const v = { id: 'bl', name: 'Hot Air Balloon', kind: 'air', x: 0, z: 0, fuel: 100 };
      state.vehicles = [v]; state.botPos = boardingSpot(v); state.riding = null;
      windWillCrash = () => true; crashInWind = async () => { state.riding = null; };
      return String(await driveVehicleRun(v, { x: 30, z: 0 }, 'test'));   // (driveVehicle's air preflight waits on timers)
    })()`);
    assert.equal(r, 'false');
  });
});
