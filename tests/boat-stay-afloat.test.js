'use strict';

// He never steps out of a boat into deep water (js/vehicles.js driveVehicleRun): a drive that ends afloat with no
// dock or dry shore within a step keeps him aboard; the next leg goes on from the boat, and with none he rows it
// ashore (boatAfloatCheck). Kelo #10: boats ended mid-lake and he stepped into the lake ("Blub!").
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true; scheduleReturnHome = () => {};
  plantLoopWaypoints = () => []; vehicleDestination = (v, t, g) => ({ x: g.x, z: g.z });
  // the lake is north of z 10; the dock is at z 8.6
  getAnalyticalGroundHeight = (x, z) => z > 10 ? WATER_LEVEL - 3 : WATER_LEVEL + 1;
  waitForDriveArrival = async () => { state.botPos = { x: state.targetPos.x, z: state.targetPos.z }; return true; };
  var boat = { id: 'rb', name: 'Rowboat', kind: 'boat', x: 0, z: 11, rotY: 0 };
  state.vehicles = [boat]; state.riding = null; state.botPos = boardingSpot(boat); state.targetPos = { ...state.botPos };
  var rowed = [];
  boatRowAshore = async (v, dock) => { rowed.push(dock); state.riding = null; return true; };
`;

describe('boats: never out into deep water', () => {
  it('a leg that ends mid-lake keeps him in the boat; the next leg goes on from it; at the dock he steps out', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      setTimeout = () => 0;   // (no time passes: no row-ashore fallback here)
      await driveVehicleRun(boat, { x: 0, z: 30 }, 'out');
      const mid = { riding: state.riding, bot: { ...state.botPos }, depth: getAnalyticalGroundHeight(state.botPos.x, state.botPos.z) };
      await driveVehicleRun(boat, { x: 0, z: 11 }, 'back');
      return JSON.stringify({ mid, end: { riding: state.riding, bot: state.botPos, ground: getAnalyticalGroundHeight(state.botPos.x, state.botPos.z) - WATER_LEVEL }, boat });
    })()`));
    assert.equal(r.mid.riding, 'rb', 'still aboard mid-lake: ' + JSON.stringify(r.mid));
    assert.equal(r.end.riding, null);
    assert.ok(r.end.ground > 0, 'stepped out onto dry ground: ' + JSON.stringify(r.end));
    assert.ok(Math.hypot(r.end.bot.x - r.boat.x, r.end.bot.z - r.boat.z) <= 3.2, 'a step from the boat');
  });
  it('left afloat with no next leg, he rows ashore after a while', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      setTimeout = f => { Promise.resolve().then(() => { keloSim.step += 60; f(); }); return 0; };
      await driveVehicleRun(boat, { x: 0, z: 30 }, 'out');
      for (let i = 0; i < 200 && !rowed.length; i++) await null;
      return JSON.stringify({ rowed: rowed.length, riding: state.riding });
    })()`));
    assert.equal(r.rowed, 1, JSON.stringify(r));
  });
  it('a caller that rows on itself (afloatOk) is not taken over', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      setTimeout = f => { Promise.resolve().then(() => { keloSim.step += 60; f(); }); return 0; };
      await driveVehicleRun(boat, { x: 0, z: 30 }, 'out', { afloatOk: true });
      for (let i = 0; i < 200; i++) await null;
      return JSON.stringify({ rowed: rowed.length, riding: state.riding });
    })()`));
    assert.equal(r.rowed, 0);
    assert.equal(r.riding, 'rb');
  });
});

describe('a row on the lake', () => {
  it('the card says he comes home, and once ashore that he is back (it said "out onto the lake" to the end)', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const cards = []; state.riding = null; state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false; lakeFrozen = () => false; boatOnLand = () => false; savePersistentBrainState = () => {};
      driveVehicle = async (v, to, label) => { state.moodTitle = label; state.riding = v.id; return true; };
      waitForArrival = async () => { state.botPos = { ...state.targetPos }; if (cards[cards.length - 1] !== state.moodTitle) cards.push(state.moodTitle); return true; };
      boatTieUp = async () => { cards.push(state.moodTitle); state.riding = null; };
      const ok = await goBoating('x', boat); return JSON.stringify({ ok, cards, end: state.moodTitle }); })()`));
    assert.equal(r.ok, true);
    assert.deepEqual(r.cards.map(c => c.replace(/Rowboat/i, 'X')), ['Rowing the X out onto the lake', 'Rowing the X back to the dock', 'Bringing the X in at the dock']);
    assert.equal(r.end, 'Back from the lake');
  });
});
