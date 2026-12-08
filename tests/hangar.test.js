'use strict';

// Jeremiah's hangar report (2026-12-07): a new plane build on top of his parked plane, two forklifts, one in a wall
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('hangar: never two aircraft in one build bay', () => {
  it('his finished plane keeps bay 1; a new plane build goes to a free bay; an old save with them stacked is fixed', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      buildFootprintCache.ultralight = { length: 9.4, width: 15.6, height: 3.4, centerX: -2.0 };
      const old = { id: 'old', status: 'finished', vehicleId: 'veh-p', bom: bomFromTemplate('ultralight'), site: null };
      state.buildProjects = [old];
      const s1 = siteFor(old);
      state.vehicles = [{ id: 'veh-p', name: 'Home-built ultralight airplane', x: s1.x, z: s1.z, rotY: s1.rotY }];
      const nw = { id: 'new', status: 'gathering', bom: bomFromTemplate('ultralight'), site: null };
      state.buildProjects.unshift(nw);
      const s2 = siteFor(nw);
      const stuck = { id: 'stuck', status: 'gathering', bom: bomFromTemplate('ultralight'), site: { ...s1 } };
      state.buildProjects = [stuck, old];
      const moved = assemblyUnstackBays().map(p => p.id);
      const again = assemblyUnstackBays().map(p => p.id);
      return JSON.stringify({ b1: s1.bay, b2: s2 && s2.bay, moved, again, stuckBay: stuck.site.bay, oldBay: old.site.bay });
    })()`));
    assert.equal(r.b1, 1);
    assert.ok(r.b2 && r.b2 !== 1, 'a second plane build is not put in bay 1');
    assert.deepEqual(r.moved, ['stuck']);
    assert.deepEqual(r.again, []);
    assert.notEqual(r.stuckBay, 1);
    assert.equal(r.oldBay, 1);
  });
});

describe('hangar: the same in the big hangar', () => {
  it('at its real size (longer than bay 1 is deep) the plane goes to bay 3; a build stacked on it there moves to bay 4', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      buildFootprintCache.ultralight = { length: 10.61, width: 15.79, height: 3.25, centerX: -1.99 };
      const old = { id: 'old', status: 'finished', vehicleId: 'veh-p', bom: bomFromTemplate('ultralight'), site: null };
      state.buildProjects = [old];
      const s1 = siteFor(old);
      state.vehicles = [{ id: 'veh-p', name: 'Home-built ultralight airplane', x: s1.x, z: s1.z, rotY: s1.rotY }];
      const stuck = { id: 'stuck', status: 'gathering', bom: bomFromTemplate('ultralight'), site: { ...s1 } };
      state.buildProjects = [stuck, old];
      state.diaryEntries = [];
      const moved = assemblyUnstackBays().map(p => p.id);
      return JSON.stringify({ b1: s1.bay, moved, stuckBay: stuck.site.bay, diary: state.diaryEntries.map(e => e.text) });
    })()`));
    assert.equal(r.b1, 3);
    assert.deepEqual(r.moved, ['stuck']);
    assert.equal(r.stuckBay, 4);
    assert.match(r.diary[0], /build bay 3 right on top of another airplane/);
    assert.match(r.diary[0], /build bay 4/);
  });
});

describe('hangar: one forklift, parked at its charger, never in a wall', () => {
  it('an old save with two forklifts keeps the first (its charge too), at the charger; a second is never registered', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      state.vehicles = [
        { id: 'fk1', name: 'An electric forklift', x: 44.4, z: -19.1, rotY: 0, charge: 63 },
        { id: 'fk2', name: 'An electric forklift', x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z, rotY: 0, charge: 90 }
      ];
      state.diaryEntries = [];
      const t = forkliftTidyOnLoad();
      const diary = state.diaryEntries.map(e => e.text);
      const fks = state.vehicles.filter(v => /forklift/i.test(v.name));
      state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }, { name: 'An electric forklift', category: 'vehicle' });
      const again = registerVehicle('An electric forklift');
      return JSON.stringify({ t, n: fks.length, id: fks[0].id, charge: fks[0].charge, at: [fks[0].x, fks[0].z], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z], again, diary, rotY: fks[0].rotY, parkRy: FORKLIFT_CHARGER.park.rotY });
    })()`));
    assert.equal(r.n, 1);
    assert.equal(r.id, 'fk1');
    assert.equal(r.charge, 63);
    assert.deepEqual(r.at, r.park);
    assert.equal(r.again, null);
    assert.equal(r.rotY, r.parkRy, 'parked square in its box');
    // what was tidied is in his diary, and a record with no delivery behind it is not called his
    assert.equal(r.diary.length, 1);
    assert.match(r.diary[0], /never came in the mail/);
    assert.match(r.diary[0], /charging box/);
  });

  it('the parking overflow keeps out of the Workshop buildings, even on load before their walls exist', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0;   // as on load: the Workshop and hangar are built later
      const out = [];
      for (const name of ['An electric forklift', 'A pickup truck']) {
        const type = vehicleTypeFor(name);
        if (!type) continue;
        const s = overflowParkingSlot([[FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z, 0]], type, []);
        out.push({ name, s, inside: workshopBuildingAt(s[0], s[1], 1.9) });
      }
      return JSON.stringify(out);
    })()`));
    assert.ok(r.length >= 1);
    r.forEach(x => assert.equal(x.inside, false, JSON.stringify(x)));
  });
});
