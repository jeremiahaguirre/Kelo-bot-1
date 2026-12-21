'use strict';

// Climbing into a parked heavy machine takes its own parked box (js/machinepark.js) out of worldObstacles at once.
// Kelo machine's live trial (2026-12-15): the box stayed for the first sim step after boarding, and
// pushOutOfObstacles shoved the dump truck out of its own box, up to 1.6 m.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('boarding a parked machine: its own box is gone before the first step', () => {
  it('while the drive runs, no parked-machine box of the ridden truck is in worldObstacles; others stay', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      state.vehicles = [{ id: 'tk', name: 'A dump truck', kind: 'truck', x: 40, z: -30, rotY: 0, fuel: 100 },
                        { id: 'ex', name: 'A KX308 excavator', kind: 'excavator', x: 60, z: -30, rotY: 0, fuel: 100 }];
      readyToOperate = () => true; renderAllUI = () => {}; renderVehicles3D = () => {};
      state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 0 }; state.riding = null;
      waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
      // (the boxes parkObstaclesFrame keeps for the two parked machines)
      parkObs = [{ x: 40, z: -30, hw: 4, hd: 2, parkedMachine: 'tk' }, { x: 60, z: -30, hw: 4, hd: 2, parkedMachine: 'ex' }];
      worldObstacles = worldObstacles.concat(parkObs);
      let seen = null;
      waitForDriveArrival = async () => { seen = worldObstacles.filter(o => o.parkedMachine).map(o => o.parkedMachine); return true; };
      await driveVehicle(state.vehicles[0], { x: 46, z: -30 }, 'Test drive');
      return JSON.stringify({ seen });
    })()`));
    assert.ok(Array.isArray(r.seen), JSON.stringify(r));
    assert.equal(r.seen.includes('tk'), false, 'the ridden truck still blocked itself: ' + JSON.stringify(r.seen));
    assert.equal(r.seen.includes('ex'), true, 'the other parked machine keeps its box');
  });
});
