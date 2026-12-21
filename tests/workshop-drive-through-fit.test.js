'use strict';

// Jeremiah, 2026-12-20, on the pickup scraping doors 5 and 4 on the Workshop's drive-through: "Garage hall
// instead". The drive-through's turn from the hangar lane into door 5 only fits a vehicle that is straight by
// the time its nose reaches the door, and the lane's west edge is 6.5 units from the wing's wall: the forklift
// (4.9 long) takes it, the pickup (7.5 long) drives straight through the garage hall's drive-through bay
// instead (js/workshopbuilding.js wsDriveThroughMaxLen, wsDriveThroughFits, runWorkshopVisit; js/workshopnorth.js
// garageHallVisit with job.through). Sizes are the vehicles' drawn models (real three.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('who takes the Workshop drive-through', () => {
  const { run } = loadReal();
  run(`buildGarageHall3D();
    state.vehicles = [
      { id: 'fl', name: 'A forklift', kind: 'forklift', x: 500, z: 500, rotY: 0, charge: 90 },
      { id: 'pk', name: 'A pickup truck', kind: 'pickup', x: 520, z: 500, rotY: 0 } ];
    renderVehicles3D();`);

  it('the forklift fits the turns, the pickup does not', () => {
    const r = JSON.parse(run(`JSON.stringify({ max: wsDriveThroughMaxLen(), fl: wsDriveThroughFits(state.vehicles[0]), pk: wsDriveThroughFits(state.vehicles[1]),
      long: wsFitsOne({ x: 7.5, y: 2.6, z: 2.8 }).driveThrough, short: wsFitsOne({ x: 4.9, y: 2.6, z: 1.8 }).driveThrough })`));
    assert.ok(r.max > 4.9 && r.max < 7.4, `longest vehicle for the turn: ${r.max.toFixed(2)} units`);
    assert.equal(r.fl, true, 'the forklift takes the drive-through');
    assert.equal(r.pk, false, 'the pickup does not');
    assert.equal(r.long, false);
    assert.equal(r.short, true);
  });

  it("a drive-through with the pickup goes to the garage hall's drive-through bay, straight through", async () => {
    const r = JSON.parse(await run(`(async () => {
      if (typeof keloGroup === 'undefined' || !keloGroup) keloGroup = new THREE.Group();
      let got = null;
      garageHallVisit = async (v, service, bay, job) => { got = { id: v.id, service, bay: bay && bay.key, back: Boolean(bay && bay.back), job }; return [true]; };
      const res = await runWorkshopVisit({ vehicle: state.vehicles[1], driveThrough: { trailer: true }, stops: [] });
      return JSON.stringify({ got, res });
    })()`));
    assert.deepEqual(r.got, { id: 'pk', service: null, bay: 'g1', back: true, job: { through: true, trailer: true } });
    assert.deepEqual(r.res, [true]);
  });
});
