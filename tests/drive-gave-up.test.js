'use strict';

// A drive that gave up on the way did not get there. Kelo machine's live trial (2026-12-15): a 4WD's turn gave up
// ('no-room-to-turn', js/driving.js drvStep -> walkGiveUp) after 9 riding frames, and driveVehicle still returned
// true: DRIVE_ARRIVE_TOLERANCE (4 u) counted it as there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  state.vehicles = [{ id: 'pk', name: 'A pickup truck', kind: 'car', x: 40, z: -30, rotY: 0, fuel: 100 }];
  readyToOperate = () => true; renderAllUI = () => {}; renderVehicles3D = () => {};
  state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 0 }; state.riding = null; state.walkBlocked = null;
  waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
`;

describe('driveVehicle: a drive that gave up is not "there"', () => {
  it('gave up turning 3 u short of the spot: false', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      waitForDriveArrival = async () => { state.botPos = { x: 43, z: -30 }; walkGiveUp('no-room-to-turn'); return false; };
      const res = await driveVehicle(state.vehicles[0], { x: 46, z: -30 }, 'Test drive');
      return JSON.stringify({ res });
    })()`));
    assert.equal(r.res, false);
  });
  it('drove the whole way and stopped 3 u short, with nothing given up: still there (the parking tolerance)', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      waitForDriveArrival = async () => { state.botPos = { x: 43, z: -30 }; return true; };
      const res = await driveVehicle(state.vehicles[0], { x: 46, z: -30 }, 'Test drive');
      return JSON.stringify({ res });
    })()`));
    assert.equal(r.res, true);
  });
  it('gave up lining up, but right on the spot (0.4 u): there', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      waitForDriveArrival = async () => { state.botPos = { x: 45.6, z: -30 }; walkGiveUp('no-room-to-turn'); return false; };
      const res = await driveVehicle(state.vehicles[0], { x: 46, z: -30 }, 'Test drive');
      return JSON.stringify({ res });
    })()`));
    assert.equal(r.res, true);
  });
});
