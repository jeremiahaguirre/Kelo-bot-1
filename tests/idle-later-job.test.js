'use strict';
// BUG-534: after a thing he could not get home he stood still for ten, twenty, forty minutes: its next try, set for later, counted as one he was waiting for
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const get = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
test('he waits for a job that is due in a moment, not for one that comes later', () => {
  const r = get(`setInterval = setTimeout = () => 1; freeQueue.length = 0; const out = []; for (const ms of [0, 8000, 60000, 2400000]) { freeQueue.length = 0; doWhenFree(() => {}, { key: 'k', delayMs: ms }); out.push([freeJobSoon(), hasQueuedFreeJob()]); } freeQueue.length = 0; out.push([freeJobSoon(), hasQueuedFreeJob()]); return out;`);
  assert.deepEqual(r, [[true, true], [true, true], [false, true], [false, true], [false, false]]);
});
test('one set for later keeps its whole time to wait for him, counted from when it is due', () => {
  assert.equal(get(`freeQueue.length = 0; doWhenFree(() => {}, { key: 'k', delayMs: 2400000 }); const j = freeQueue[0]; return Math.round((j.expires - j.notBefore) / 60000);`), 45);
});
test('with a thing to put away that he cannot get to now he lives on, and does not try it every look', () => {
  const r = get(`let tried = 0, went = 0; keloIsFree = () => true; putAwayItems = () => { tried++; }; storehouseHasPutAway = () => true; agendaMailWaiting = () => true; canTryKey = () => true; pickUpMail = () => {}; tryKey = () => { went++; };
    freeQueue.length = 0; runAutonomousLifeTick(); const a = [tried, went]; doWhenFree(() => {}, { key: 'putaway', delayMs: 60000 }); runAutonomousLifeTick(); const b = [tried, went]; doWhenFree(() => {}, { key: 'x', delayMs: 3000 }); runAutonomousLifeTick(); return [a, b, [tried, went]];`);
  assert.deepEqual(r, [[1, 0], [1, 1], [1, 1]]);
});
