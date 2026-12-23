'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadBundle } = require('./bundle-sandbox');

async function shift(index, interruption = '') {
  const { run, ctx } = loadBundle();
  Object.assign(ctx, { index, interruption, LA_BUILDERS: [] });
  run(fs.readFileSync(require.resolve('../js/ladowntown.js'), 'utf8'));
  run(require('./la-seat.js'));
  return JSON.parse(await run(`(async () => {
    const office = { desks: [{ x: 1, z: 2, chairZ: 3, side: [[2, 4], [2, 3]], seatH: 1 }] };
    const life = {}, pay = [];
    let elapsed = 0, walks = 0, room;
    Object.assign(globalThis, {
      laLifeNow: {}, laGoTo: async () => interruption !== 'blocked', laShowRoomOf: (_, on) => room = on,
      laShopToLocal: (_, x, z) => ({x,z}), laWalkLocal: async () => walks++,
      LA_CURB: 0, LA_ORIGIN: {x:0,z:0}, laFace: () => {}, laShopYaw: () => 0,
      laTween: async () => {}, laWait: async ms => {
        if (!pay.length) elapsed += ms;
        if (interruption) laLifeNow[interruption] = true;
      },
      laState: () => life, walletEarn: n => pay.push(n), walletMoney: String,
      savePersistentBrainState: () => {}, THREE: { Vector3: class {} }
    });
    Math.random = () => (index + 0.5) / LA_OFFICE_JOBS.length;
    indoorTrip.pos = {};
    state.diaryEntries = [];
    const outcome = await laOfficeShift({office});
    if (outcome !== !interruption) throw Error("Unexpected office activity result");
    return JSON.stringify([elapsed, pay, life.officeShifts || 0, walks, room, !!indoorTrip.pose]);
  })()`));
}

test('office pay follows the full work period, separate from walking', async () => {
  for (const [i, minutes, pay] of [[0,60,85],[1,90,120],[2,120,140],[3,45,110]]) {
    assert.deepEqual(await shift(i), [minutes * 30000, [pay], 1, 2, false, false]);
  }
});

test('leaving LA or taking an errand ends the shift without pay', async () => {
  for (const reason of ['stop', 'errand']) {
    assert.deepEqual(await shift(0, reason), [2000, [], 0, 2, false, false]);
  }
});

test('a failed trip to the tower never starts paid work', async () => {
  assert.deepEqual(await shift(0, 'blocked'), [0, [], 0, 0, null, false]);
});
