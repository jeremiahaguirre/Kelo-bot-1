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
  // BUG-789: set down up to 1.6 u from the door spot, clear of its body, he was not "at" the vehicle he had just got out of
  it('where it has just set him down he is at it, whatever is asked next; not once it or he has moved, nor at another one', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const v = state.vehicles[0], o = { ...v, id: 'other' }, off = { x: 40.4, z: -33.6 }, out = []; boardingSpot = () => ({ x: 40, z: -34.9 }); vehOutSpot = () => ({ ...off }); state.botPos = { ...off };
      out.push(keloAtVehicle(v)); vehClimbStart(v, 'out', { x: 40, z: -30 }, boardingSpot(v)); vehClimb = null; out.push(keloAtVehicle(v), keloAtVehicle(o));
      state.botPos = { x: 41.2, z: -33.6 }; out.push(keloAtVehicle(v)); state.botPos = { ...off }; v.x = 41; out.push(keloAtVehicle(v)); v.x = 40; v.rotY = 0.5; out.push(keloAtVehicle(v)); v.rotY = 0; out.push(keloAtVehicle(v));
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, [false, true, false, false, false, false, true]);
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
  // (Workshop doors #14, live on main js/vehicles.js:968-982: he walked to the e-scooter by a waypoint at
  // (126.8, -68) through snow, the walk ran out its 60 s, and he was put on the scooter from there)
  it('the e-scooter: a waypoint route that stalls in snow and times out never ends on the scooter', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      state.vehicles = [{ id: 'sc', name: 'Stand-up electric scooter', kind: 'scooter', x: 21.4, z: 5, rotY: Math.PI / 2, fuel: 100 }];
      state.botPos = { x: 140, z: -75 }; state.targetPos = { x: 140, z: -75 };
      let calls = 0;
      // each walk: his route's target is the waypoint, he gets a little way toward it in the snow; one "arrives" at
      // the waypoint (true), the others run out their time (false)
      waitForArrival = async () => {
        calls++;
        state.targetPos = { x: 126.8, z: -68 };
        state.botPos = { x: state.botPos.x - 4, z: state.botPos.z + 2 };
        if (calls === 2) { state.botPos = { x: 126.8, z: -68 }; return true; }
        return false;
      };
      const res = await driveVehicle(state.vehicles[0], { x: 60, z: -30 }, 'Riding the e-scooter');
      return JSON.stringify({ res, calls, riding: state.riding, boarded, bot: state.botPos, say: state.speechBubble });
    })()`));
    assert.equal(r.res, false, JSON.stringify(r));
    assert.equal(r.riding, null);
    assert.equal(r.boarded.length, 0, 'never on the scooter: ' + JSON.stringify(r));
    assert.ok(r.calls >= 2, 'the walk was tried again: ' + r.calls);
    assert.ok(Math.hypot(r.bot.x - 126.8, r.bot.z + 68) < 6, 'left where his walk stopped, by the waypoint: ' + JSON.stringify(r.bot));
    assert.match(String(r.say), /can't get over to the Stand-up electric scooter/);
  });
});

