'use strict';

// A trip indoors (js/basements.js runIndoorTrip: the Museum's and the Storehouse's basements) starts with the
// ordinary walk to the door. It waited a time worked out from the straight-line distance (15 s + 1.5 s a
// unit, at most 150 s), so on a long way round he gave up short of the door and the trip was skipped. Now
// it waits while he keeps getting closer along his way (the Workshop's north building visit does the same).
// The clock and his walk are simulated: 1 unit a second along a way three times the straight line.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

function trip(speed, stallAfter = Infinity) {
  const { run } = loadBundle();
  run(`(() => {
    const RealDate = Date;
    let now = 1e12;
    Date = class extends RealDate { static now() { return now; } };
    // straight line 40 units; his way round: 40 north, 40 east, 40 south (120 units)
    const start = { x: -40, z: 0 }, way = [start, { x: -40, z: -40 }, { x: 0, z: -40 }, { x: 0, z: 0 }];
    let walked = 0;
    const posAt = s => { for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (s <= l) return { x: a.x + (b.x - a.x) * s / l, z: a.z + (b.z - a.z) * s / l }; s -= l; } return way[way.length - 1]; };
    state.botPos = { x: start.x, z: start.z }; state.riding = false;
    waitForArrival = async ms => { now += ms; walked = Math.min(${stallAfter}, walked + ${speed} * ms / 1000); Object.assign(state.botPos, posAt(walked)); };
    keloGroup = {};
    basementSite = () => ({ key: 'test', group: {}, outside: { x: 0, z: 0 }, walkIn: [{ x: 0, z: -1, y: 0 }] });
    siteToWorld = (site, x, z, y) => ({ x, y, z });
    globalThis.__in = false; globalThis.__skipped = false;
    tripWalk = async () => { globalThis.__in = true; throw new Error('stop here: only the walk to the door is tested'); };
    globalThis.__trip = runIndoorTrip('test', [{ mode: 'look', onPlaced() { globalThis.__skipped = !globalThis.__in; } }]).catch(() => {});
    globalThis.__t0 = 1e12; globalThis.__now = () => now;
  })()`);
  return run(`__trip.then(() => ({ went: __in, skipped: __skipped, waited: (__now() - __t0) / 1000 }))`);
}

describe('indoor trip: the walk to the door', () => {
  it('waits while he keeps walking a way three times the straight line, and goes in', async () => {
    const r = await trip(1);
    assert.equal(r.went, true, `he went in (waited ${r.waited} s for a 120-unit walk)`);
    assert.equal(r.skipped, false);
  });

  it('still gives up when he stops getting closer (stuck 15 s), and the jobs are done without him', async () => {
    const r = await trip(1, 30);
    assert.equal(r.went, false);
    assert.equal(r.skipped, true);
    assert.ok(r.waited < 60, `gave up after ${r.waited} s`);
  });
});
