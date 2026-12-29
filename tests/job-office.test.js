'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadBundle } = require('./bundle-sandbox');

async function shift(index, interruption = '', life0 = {}) {
  const { run, ctx } = loadBundle();
  Object.assign(ctx, { index, interruption, life0, LA_BUILDERS: [] });
  run(fs.readFileSync(require.resolve('../js/ladowntown.js'), 'utf8'));
  run(require('./la-seat.js'));
  return JSON.parse(await run(`(async () => {
    const office = { desks: [{ x: 1, z: 2, chairZ: 3, side: [[2, 4], [2, 3]], seatH: 1 }] };
    const life = life0, pay = [];
    let elapsed = 0, walks = 0, room;
    Object.assign(globalThis, {
      laLifeNow: {}, laGoTo: async () => interruption !== 'blocked', laShowRoomOf: (_, on) => room = on,
      laShopToLocal: (_, x, z) => ({x,z}), laWalkLocal: async () => walks++,
      laLeaving: () => {}, LA_CURB: 0, LA_ORIGIN: {x:0,z:0}, laFace: () => {}, laShopYaw: () => 0,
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
    return JSON.stringify([elapsed, pay, life.officeShifts || 0, walks, room, !!indoorTrip.pose, laOfficeWish()]);
  })()`));
}

test('office pay follows the full work period, separate from walking', async () => {
  for (const [i, minutes, pay] of [[0,5,85],[1,6,120],[2,7,140],[3,5.5,110]]) {
    assert.deepEqual(await shift(i), [minutes * 30000, [pay], 1, 2, false, false, 0]);
  }
});

test('leaving LA or taking an errand ends the shift without pay', async () => {
  for (const reason of ['stop', 'errand']) {
    assert.deepEqual(await shift(0, reason), [2000, [], 0, 2, false, false, 20]);
  }
});

test('a failed trip to the tower never starts paid work', async () => {
  assert.deepEqual(await shift(0, 'blocked'), [0, [], 0, 0, null, false, 1.1]);
});

test('one shift a day, and a half shift of an old save is ended first', async () => {
  // (an old save: 6 of the 40 minutes of the first step done; that step is over, the other two are worked)
  assert.deepEqual(await shift(0, '', { shift: { job: 2, step: 0, done: 6 * 30000 } }), [5 * 30000, [140], 1, 2, false, false, 0]);
  const { run, ctx } = loadBundle(); Object.assign(ctx, { LA_BUILDERS: [] });
  run(fs.readFileSync(require.resolve('../js/ladowntown.js'), 'utf8'));
  const r = JSON.parse(await run(`(async () => { let went = 0; const life = { officeDay: worldNow().day }; Object.assign(globalThis, { laState: () => life, laGoTo: async () => { went++; return true; } });
    const out = await laOfficeShift({ office: { desks: [{}] } }), today = laOfficeWish(); life.officeDay--; return JSON.stringify([out, went, today, laOfficeWish()]); })()`));
  assert.deepEqual(r, [false, 0, 0, 1.1]);
});
