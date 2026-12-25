'use strict';
// js/vehicles.js, js/driving.js: a drive to a place that is taken ends beside it, and that is there (the paver before the north building's doorway)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), V = read('js/vehicles.js');
const line = V.match(/const tk = [^\n]*/)[0], num = n => +V.match(new RegExp('const ' + n + ' = ([\\d.]+)'))[1];
const ARRIVE = num('DRIVE_ARRIVE_TOLERANCE'), GAVE = num('DRIVE_GAVE_UP_TOLERANCE');
const there = (short, { taken = true, from = 20, gaveUp = true, posed = false, at = 5 } = {}) => {
  const drvState = taken ? { taken: { id: 'p', x: 72, z: -140, at } } : {}, v = { id: 'p' }, arriveAt = { x: 72, z: -140 }, droveFrom = { x: 72 + from, z: -140 }, driveStartedAt = 1;
  const beside = new Function('drvState', 'v', 'arriveAt', 'droveFrom', 'driveStartedAt', 'gaveUp', 'posed', 'DRIVE_ARRIVE_TOLERANCE', line + '; return Boolean(besideTaken);')(drvState, v, arriveAt, droveFrom, driveStartedAt, gaveUp, posed, ARRIVE);
  return short <= (gaveUp && !beside ? GAVE : ARRIVE);
};
test('beside a taken place is there; short of a free one, or without having driven, is not', () => {
  assert.equal(there(2.4), true);
  assert.equal(there(ARRIVE + 0.5), false);
  assert.equal(there(2.4, { taken: false }), false);   // the place was free: it gave up on the way
  assert.equal(there(2.4, { from: 3 }), false);        // it never got away from where it stood
  assert.equal(there(2.4, { posed: true }), false);    // into a bay it has to go all the way
  assert.equal(there(2.4, { at: 0 }), false);          // an earlier drive's
  assert.match(read('js/driving.js'), /else if \(state\.riding\) drvState\.taken = \{ id: state\.riding, x: to\.x, z: to\.z, at: Date\.now\(\) \}/);
});
