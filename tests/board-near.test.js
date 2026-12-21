'use strict';

// driveVehicle boards only when he is really beside the vehicle (js/vehicles.js keloWalkUpTo / keloAtVehicle).
// On main a walk that gave up at 60 s, or whose target another routine took, still set state.riding: the
// Kelo machine measured him boarding 15-73 m from the vehicle (fix/std-blender-kelo 08baf72).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  state.vehicles = [{ id: 'pk', name: 'A pickup truck', kind: 'car', x: 40, z: -30, rotY: 0, fuel: 100 }];
  readyToOperate = () => true; renderAllUI = () => {}; renderVehicles3D = () => {};
  state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 0 }; state.riding = null;
  var boarded = [];
  const _wfda = typeof waitForDriveArrival === 'function' ? waitForDriveArrival : null;
  waitForDriveArrival = async () => { boarded.push({ riding: state.riding, x: state.botPos.x, z: state.botPos.z }); return true; };
`;

describe('boarding: never from afar', () => {
  it('a walk that stops 30 u short (timed out, or its target taken) does not board; the drive is called off', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      waitForArrival = async () => { state.botPos = { x: 10, z: -10 }; state.targetPos = { x: 1.3, z: 6.4 }; return false; };
      const res = await driveVehicle(state.vehicles[0], { x: 60, z: -30 }, 'Test drive');
      return JSON.stringify({ res, riding: state.riding, boarded, bot: state.botPos, say: state.speechBubble });
    })()`));
    assert.equal(r.res, false, JSON.stringify(r));
    assert.equal(r.riding, null);
    assert.equal(r.boarded.length, 0, 'never in the seat: ' + JSON.stringify(r.boarded));
    // (Workshop #12 live on main: put on the vehicle after the walk timed out, a 34 u jump)
    assert.ok(Math.hypot(r.bot.x - 10, r.bot.z + 10) < 0.01, 'left where his walk stopped, no jump: ' + JSON.stringify(r.bot));
    assert.match(String(r.say), /can't get over to the pickup truck/, 'he says why');
  });
  it('a walk that gets to the door boards, beside the vehicle', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
      const v = state.vehicles[0];
      await driveVehicle(v, { x: 60, z: -30 }, 'Test drive');
      return JSON.stringify({ boarded, vx: 40, vz: -30 });
    })()`));
    assert.ok(r.boarded.length >= 1, JSON.stringify(r));
    assert.equal(r.boarded[0].riding, 'pk');
    assert.ok(Math.hypot(r.boarded[0].x - r.vx, r.boarded[0].z - r.vz) <= 3.2, JSON.stringify(r.boarded[0]));
  });
});
