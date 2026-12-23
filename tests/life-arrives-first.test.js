// He gets to the place he set off for before the next idea of his own (Play check #2: out of the NetNode towards the overlook,
// back in after 10 s, three times in an evening).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('on his way he takes up nothing new; there, or after two minutes of a shut way, he does', () => {
  const r = JSON.parse(loadBundle().run(`JSON.stringify((() => {
    state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 60, z: 0 }; state.isWalking = true;
    const T = 1e6, out = {};
    out.setsOff = lifeStillOnTheWay(T); out.under = lifeStillOnTheWay(T + 60000);
    state.botPos = { x: 59.5, z: 0 }; out.there = lifeStillOnTheWay(T + 61000);
    state.botPos = { x: 0, z: 0 }; out.again = lifeStillOnTheWay(T + 70000); out.shut = lifeStillOnTheWay(T + 191000);
    state.targetPos = { x: -40, z: 0 }; out.elsewhere = lifeStillOnTheWay(T + 192000);
    state.isWalking = false; out.stands = lifeStillOnTheWay(T + 193000);
    return out;
  })())`));
  assert.deepEqual(r, { setsOff: true, under: true, there: false, again: true, shut: false, elsewhere: true, stands: false });
});

test('only his own timer waits for that: "Nudge him" (runAutonomousLifeTick itself) goes first', () => {
  const r = JSON.parse(loadBundle().run(`JSON.stringify((() => {
    state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 60, z: 0 }; state.isWalking = true;
    let asked = 0; hasQueuedFreeJob = () => false; keloIsFree = () => true; state.unstoredItems = [];
    agendaMailWaiting = () => false; agendaLifeTick = () => { asked++; return true; };
    runAutonomousLifeTick(); return { asked, onTheWay: lifeStillOnTheWay() };
  })())`));
  assert.deepEqual(r, { asked: 1, onTheWay: true });
});
