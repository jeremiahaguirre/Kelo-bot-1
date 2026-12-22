'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox.js');

// js/workshopbuilding.js: going into the Workshop used to build every floor 1 machine in one frame
describe('the Workshop is made ready a machine a frame', () => {
  it('never builds two machines without a pause, and all are there before he goes in', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      let since = 0, worst = 0, built = [];
      setTimeout = f => { since = 0; Promise.resolve().then(f); return 1; };
      wsBuildModel = def => { built.push(def.key); worst = Math.max(worst, ++since); return wsModels[def.key] = {}; };
      const want = workshopMachinesOn(1).filter(d => !wsModels[d.key]).length;
      wsFloor1Wanted = false; workshopTrip.active = false;
      await wsBuildFloor1Ahead();
      const ahead = built.length; wsShowFloor1(true); wsBuildQueued(Infinity);
      return JSON.stringify({ want, ahead, after: built.length, worst });
    })()`));
    assert.ok(r.want > 3); assert.equal(r.ahead, r.want); assert.equal(r.worst, 1);
    assert.equal(r.after, r.want, 'nothing left to build in the frame he goes in');
  });
  it('the visit makes it ready before the trip inside begins', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/workshopbuilding.js'), 'utf8');
    const visit = src.slice(src.indexOf('async function runWorkshopVisit'));
    assert.ok(visit.indexOf('await wsBuildFloor1Ahead()') > 0 && visit.indexOf('await wsBuildFloor1Ahead()') < visit.indexOf('Object.assign(indoorTrip'));
  });
});
