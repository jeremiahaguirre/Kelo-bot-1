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
  it('floors 2 and 3 too, before they are shown', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      let since = 0, worst = 0, n = 0;
      setTimeout = f => { since = 0; Promise.resolve().then(f); return 1; };
      wsGroup = wsGroup || {}; wsBuildModel = def => { n++; worst = Math.max(worst, ++since); return wsModels[def.key] = wsModels[def.key] || {}; };
      const out = [];
      for (const f of [2, 3]) { const want = workshopMachinesOn(f).filter(d => !wsModels[d.key]).length; n = 0; await wsBuildUpperAhead(f); out.push([want, n]); n = 0; await wsBuildUpperAhead(f); out.push([0, n]); }
      return JSON.stringify({ out, worst });
    })()`));
    assert.ok(r.out[0][0] > 3); for (const [want, got] of r.out) assert.equal(got, want); assert.equal(r.worst, 1);
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/workshopbuilding.js'), 'utf8');
    for (const m of src.matchAll(/^.*if \((\w+(?:\.\w+)?) > 1\) workshopShowFloor\(\1, true\)/gm)) assert.match(src.slice(0, m.index).trimEnd().split('\n').pop(), /await wsBuildUpperAhead/, m[0]);
  });
});

describe('walking inside the Workshop and visiting it', () => {
  it('one search for a way between pauses, and the same way as before', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      let since = 0, worst = 0, n = 0;
      setTimeout = f => { since = 0; Promise.resolve().then(f); return 1; };
      wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1 }, userData: {} }; workshopTrip.floor = 1;
      const site = workshopSite(), search = routeInsideWith, bad = [];
      const spots = workshopMachinesOn(1).map(m => m.stand || m.local).filter(p => p && Number.isFinite(p.x)).slice(0, 5);
      for (const a of spots) for (const b of spots) {
        if (a === b) continue;
        const old = routeInsideOrNull(site, a, b);
        routeInsideWith = (...x) => { n++; worst = Math.max(worst, ++since); return search(...x); }; since = 0;
        const now = await wsRouteInside(site, a, b); routeInsideWith = search;
        if (JSON.stringify(old) !== JSON.stringify(now)) bad.push([a, b]);
      }
      // nothing gets through: every room to spare is tried, one between pauses
      since = 0; let tries = 0; routeInsideWith = () => { tries++; worst = Math.max(worst, ++since); return null; };
      const none = await wsRouteInside(site, spots[0], spots[1]);
      return JSON.stringify({ bad, worst, n, none, tries });
    })()`));
    assert.deepEqual(r.bad, []); assert.ok(r.n > 5); assert.equal(r.none, null); assert.ok(r.tries > 1); assert.equal(r.worst, 1);
  });
  it('a visitor gliding up to floor 2 has it built on the way, not in one frame', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      const waits = []; setTimeout = f => { waits.push(f); return 1; };
      wsGroup = wsGroup || {}; let n = 0; wsBuildModel = def => { n++; return wsModels[def.key] = wsModels[def.key] || {}; };
      wsDropModel = key => { delete wsModels[key]; };
      const want = workshopMachinesOn(2).filter(d => !wsModels[d.key]).length;
      Object.assign(shopVisit, { on: true, floor: 2, trans: {}, builtUpper: {}, targets: null });
      svEnsureFloorBuilt(2); const first = n; svEnsureFloorBuilt(2); const again = n;
      for (let i = 0; i < 200; i++) { const f = waits.shift(); if (f) f(); await null; await null; await null; }
      const built = wsUpperBuilt[2], all = Object.keys(wsModels).length > 0;
      // and one who left half way leaves nothing standing
      workshopShowFloor(2, false); shopVisit.trans = {}; svEnsureFloorBuilt(2); shopVisit.on = false;
      for (let i = 0; i < 200; i++) { const f = waits.shift(); if (f) f(); await null; await null; await null; }
      return JSON.stringify({ want, first, again, built, all, after: wsUpperBuilt[2], left: workshopMachinesOn(2).filter(d => wsModels[d.key]).length });
    })()`));
    assert.ok(r.want > 3); assert.deepEqual([r.first, r.again], [1, 1]); assert.equal(r.built, true); assert.equal(r.after, false); assert.equal(r.left, 0);
  });
});
