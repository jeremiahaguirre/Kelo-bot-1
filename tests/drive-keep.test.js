'use strict';
// js/drivekeep.js (BUG-657): held up at the wheel he goes round, by another road, or waits and goes on to the same place; the drive only
// ends where there is no way even with nothing parked there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// ways: what driveWayNow finds, one after the other (the last one stays): 'open', 'shut' or 'never' (none with nothing parked either).
// arrive: at which drive he gets there. opts: of the drive
const play = async (ways, arrive, opts = {}, more = '') => {
  const { run } = loadBundle();
  return JSON.parse(await run(`(async () => {
    state.vehicles = [{ id: 'pk', name: 'A pickup truck', kind: 'car', x: 40, z: -30, rotY: 0, fuel: 100 }, { id: 'gr', name: 'A motor grader', kind: 'grader', x: 70, z: -30, rotY: 0, fuel: 100 }];
    readyToOperate = () => true; renderAllUI = () => {}; renderVehicles3D = () => {};
    state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 0 }; state.riding = null; state.walkBlocked = null;
    waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
    let now = 0, drives = 0, slept = 0, asked = 0; const notes = [], ways = ${JSON.stringify(ways)};
    driveGameMs = () => (now += 10); vehFramesRunning = () => true; vehWaitClimb = vehWaitClimbedOut = async () => {}; driveKeepSleep = async ms => { now += ms; slept += ms; };
    const dn = drvNote; drvNote = (w, e) => { if (/^keep/.test(w)) notes.push(w); };
    driveAsidePlace = () => null;
    driveWayNow = async (v, to, bare) => { const w = ways[Math.min(asked, ways.length - 1)]; if (bare) return w === 'never' ? null : { way: [to], len: 60 }; asked++; return w === 'open' ? { way: [to], len: 60 } : null; };
    waitForDriveArrival = async () => { drives++; if (drives >= ${arrive}) { state.botPos = { x: 100, z: -30 }; return true; } state.botPos = { x: 60, z: -30 }; walkGiveUp(drives === 1 ? 'no-path' : 'stuck'); return false; };
    ${more}
    const res = await driveVehicle(state.vehicles[0], { x: 100, z: -30 }, 'Test drive', ${JSON.stringify(opts)});
    return JSON.stringify({ res, drives, slept, notes, riding: state.riding, card: state.moodTitle, x: state.vehicles[0].x, gx: state.vehicles[1].x });
  })()`));
};

describe('held up at the wheel', () => {
  it('another way is open: on by it, and there', async () => {
    const r = await play(['open'], 2);
    assert.equal(r.res, true); assert.equal(r.drives, 2); assert.deepEqual(r.notes, ['keep-on']);
  });
  it('everything shut: he waits in his seat, looks again and goes on by himself when it is open', async () => {
    const r = await play(['shut', 'shut', 'shut', 'open'], 2);
    assert.equal(r.res, true); assert.deepEqual(r.notes, ['keep-wait', 'keep-open', 'keep-on']); assert.ok(r.slept >= 10000);
  });
  it('no way even with nothing parked there: the drive ends', async () => {
    const r = await play(['never'], 9);
    assert.equal(r.res, false); assert.equal(r.drives, 1); assert.deepEqual(r.notes, ['keep-none']); assert.equal(r.riding, null); assert.equal(r.card, 'No way there with the pickup truck');
  });
  it('a way on the map that he never gets along: a few tries, then it ends', async () => {
    const r = await play(['open'], 99);
    assert.equal(r.res, false); assert.equal(r.notes.at(-1), 'keep-end'); assert.equal(r.drives, 4);
  });
  it('one of several places tried in turn (oneOf): the next place is the way round', async () => {
    const r = await play(['open'], 2, { oneOf: true });
    assert.equal(r.res, false); assert.deepEqual(r.notes, []);
  });
  it('his own machine shuts the only way: he drives it off, and on to the same place', async () => {
    const r = await play(['shut'], 2, {}, `driveShutBy = async () => state.vehicles[1]; let gone = 0; driveOutOfWay = async o => { gone++; o.x = 10; ways.length = 0; ways.push('open'); return true; };`);
    assert.equal(r.res, true); assert.equal(r.gx, 10); assert.ok(r.notes.includes('keep-move'));
  });
});

describe('a wait that takes long', () => {
  const shut = n => [...Array(n).fill('shut'), 'open'];
  it('shut for over 20 game minutes: he stays in the seat and goes on', async () => {
    const r = await play(shut(260), 2, {}, `driveShutBy = async () => null; driveOnlyHeCould = () => false;`);
    assert.equal(r.res, true); assert.ok(r.slept >= 20 * 60000, String(r.slept)); assert.equal(r.x, 100); assert.ok(!r.notes.includes('keep-none'));
  });
  it('a game saved in the wait has the vehicle where it waits, not where the drive began', async () => {
    const r = await play(shut(8), 2, {}, `driveShutBy = async () => null; const sl = driveKeepSleep; let at = []; driveKeepSleep = async ms => { at.push(state.vehicles[0].x); globalThis.atWait = at; return sl(ms); };
      const dv = driveVehicle; driveVehicle = async (...a) => { const q = await dv(...a); return q && at.length > 3 && at.every(x => x === 60) ? 'waited at 60' : at.join(); };`);
    assert.equal(r.res, 'waited at 60');
  });
  it('one of his own machines he cannot drive off shuts it: it ends after a quarter of an hour, the vehicle where it stood', async () => {
    const r = await play(['shut'], 9, {}, `driveShutBy = async () => null; driveOnlyHeCould = () => true;`);
    assert.equal(r.res, false); assert.equal(r.notes.at(-1), 'keep-own'); assert.equal(r.x, 60); assert.ok(r.slept < 16 * 60000);
  });
  it('hungry: out, a meal, back into the same seat, and on; the vehicle has not moved meanwhile', async () => {
    const r = await play(shut(8), 2, {}, `driveShutBy = async () => null; state.knownNeeds = { food: true }; state.fullness = 5; state.hydration = 90; state.health = 90; state.isPracticing = true;
      vehClimbOut = vehClimbIn = async () => {}; eatSomething = async () => { if (state.isPracticing || state.riding || state.vehicles[0].x !== 60) throw new Error('not free'); state.botPos = { x: 5, z: 5 }; state.fullness = 45; return true; };
      keloWalkUpTo = async v => { state.botPos = { x: v.x, z: v.z }; return true; };`);
    assert.equal(r.res, true); assert.equal(r.x, 100); assert.equal(r.notes.filter(n => n === 'keep-need').length, 1);
  });
  it('the vehicle is gone while he is away: false, and nothing is set where he stands', async () => {
    const r = await play(['shut'], 9, {}, `driveShutBy = async () => null; state.knownNeeds = { food: true }; state.fullness = 5; state.hydration = 90; state.health = 90; vehClimbOut = vehClimbIn = async () => {};
      eatSomething = async () => { state.botPos = { x: 5, z: 5 }; state.vehicles[0].broken = { why: 'test' }; return true; };`);
    assert.equal(r.res, false); assert.equal(r.x, 60);
  });
  it('beside the road only with nothing behind it: not with the fuel trailer or a farm implement on', () => {
    const { run } = loadBundle();
    assert.equal(run(`(() => { const all = new Uint8Array(PATH_COLS * PATH_ROWS), v = { id: 'pk', name: 'A pickup truck', kind: 'pickup', x: 60, z: 0 }; state.botPos = { x: 60, z: 0 }; all[drvCell(60, 0)] = 1; drvRoads = () => all; drvOpenSpotNear = (o, q) => ({ ...q });
      const out = []; fuelBowserTow = null; out.push(Boolean(driveAsidePlace(v))); fuelBowserTow = 'pk'; out.push(Boolean(driveAsidePlace(v))); fuelBowserTow = null; state.farm = { hitch: { vid: 'pk', impl: 'cart' } }; out.push(Boolean(driveAsidePlace(v))); return out.join(); })()`), 'true,false,false');
  });
  it('no way at all, asked again at once: the same answer without getting in', async () => {
    const r = await play(['never'], 9, {}, `const dv = driveVehicle; driveVehicle = async (...a) => { const x = await dv(...a), n = drives; const y = await dv(...a); if (y !== false || drives !== n) throw new Error('driven again'); return x; };`);
    assert.equal(r.res, false); assert.equal(r.drives, 1);
  });
});

describe('his own machine in its own place shuts the way', () => {
  it('it is taken clear of that way, off the road', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { const roads = new Uint8Array(PATH_COLS * PATH_ROWS); drvRoads = () => roads; drvOpenSpotNear = (v, q) => ({ ...q }); vehicleMeshes.bk = {}; drvSize = () => ({ half: 0.5, len: 3 });
      const o = { id: 'bk', name: 'A mountain bike', x: 25, z: -30 }, way = [{ x: 0, z: -28 }, { x: 60, z: -28 }], q = driveClearPlace(o, way, 3); return JSON.stringify([q, Math.abs(q.z + 28), driveClearPlace(o, [{ x: 25, z: -100 }, { x: 25, z: 100 }], 60)]); })()`));
    assert.ok(r[0]); assert.ok(r[1] >= 4.5, String(r[1])); assert.equal(r[2], null);
  });
});

describe('a very long way round', () => {
  const long = async (bare, now) => {
    const { run } = loadBundle();
    return JSON.parse(await run(`(async () => { let t = 0; driveGameMs = () => (t += 10); vehFramesRunning = () => true; driveKeepSleep = async ms => { t += ms; };
      state.vehicles = [{ id: 'pk', name: 'A pickup truck', kind: 'car', x: 0, z: 0 }]; state.riding = 'pk'; state.botPos = { x: 0, z: 0 }; let n = 0;
      driveWayNow = async (v, to, b) => ({ len: b ? ${bare} : ${JSON.stringify(now)}[Math.min(n++, ${now.length - 1})] });
      const w = await driveLongWay(state.vehicles[0], { x: 90, z: 0 }, 500, 150), again = await driveLongWay(state.vehicles[0], { x: 90, z: 0 }, 500, 150);
      return JSON.stringify({ w, again, t }); })()`));
  };
  it('he waits, and goes on as soon as the short way is open; once a drive', async () => { const r = await long(150, [500, 500, 150]); assert.equal(r.w, true); assert.equal(r.again, false); assert.ok(r.t < 20000); });
  it('it stays shut: after 40 s the long way', async () => { const r = await long(150, [500]); assert.equal(r.w, true); assert.ok(r.t >= 40000 && r.t < 50000); });
  it('as long with nothing standing there: no waiting', async () => { const r = await long(480, [500]); assert.equal(r.w, false); });
});

describe('his own machine makes the way very long', () => {
  const go = async move => { const { run } = loadBundle(); return JSON.parse(await run(`(async () => { let t = 0; driveGameMs = () => (t += 10); vehFramesRunning = () => true; driveKeepSleep = async ms => { t += ms; }; driveStandStill = () => {};
      const o = { id: 'o', name: 'A pickup truck', kind: 'car', x: 50, z: 0 }, v = { id: 'v', name: 'A dump truck', kind: 'truck', x: 0, z: 0 };
      state.vehicles = [v, o]; vehicleMeshes.v = {}; drvSize = () => ({ half: 1.6 }); state.riding = 'v'; state.botPos = { x: 0, z: 0 }; driveShutBy = async () => o; drvState.keepShift = null; driveKeepMove = null;
      driveWayNow = async (a, b, bare) => ({ len: bare ? 150 : 500, way: [{ x: 90, z: 0 }] });
      const w = await driveLongWay(v, { x: 90, z: 0 }, 500, 150), t1 = t, now = driveShiftNow(); let went = 0;
      await driveKeepOn(v, { x: 90, z: 0 }, { there: () => went > 0, began: Date.now(), move: ${move}, had: true, go: async () => { went++; } });
      return JSON.stringify({ w, t1, now, went, moves: driveKeepMove && driveKeepMove.v.id }); })()`)); };
  it('he drives it off at once instead of waiting', async () => { const r = await go(true); assert.equal(r.w, true); assert.equal(r.now, true); assert.ok(r.t1 < 5000); assert.equal(r.moves, 'o'); assert.equal(r.went, 0); });
  it('a drive that may not leave the seat goes on the long way', async () => { const r = await go(false); assert.equal(r.moves, null); assert.equal(r.went, 1); });
});

describe('a leg of a trip off the road (js/trips.js tripDrive)', () => {
  const leg = async ways => { const { run } = loadBundle(); return JSON.parse(await run(`(async () => { let t = 0, asked = 0, legs = 0; const ways = ${JSON.stringify(ways)}; driveGameMs = () => (t += 10); vehFramesRunning = () => true; driveKeepSleep = async ms => { t += ms; }; renderAllUI = () => {};
      state.vehicles = [{ id: 'sm', name: 'A snowmobile', kind: 'snowmobile', x: 0, z: 0 }]; state.riding = 'sm'; state.botPos = { x: 0, z: 0 }; driveAsidePlace = () => null; driveNeed = () => null; tripBoard = async () => true;
      driveWayNow = async (v, to, b) => { const w = ways[Math.min(asked, ways.length - 1)]; if (b) return w === 'never' ? null : { way: [to], len: 40 }; asked++; return w === 'open' ? { way: [to], len: 40 } : null; };
      tripGoTo = async p => { legs++; if (ways[Math.min(asked, ways.length - 1)] === 'open') state.botPos = { ...p }; };
      await tripDrive(state.vehicles[0], [{ x: 40, z: 0 }], 'Riding'); return JSON.stringify({ x: state.botPos.x, legs, t }); })()`)); };
  it('shut by what may drive off again: he waits and goes on to the same place', async () => { const r = await leg(['shut', 'shut', 'shut', 'open']); assert.equal(r.x, 40); assert.equal(r.legs, 2); assert.ok(r.t > 5000); });
  it('never a way: as before, one try', async () => { const r = await leg(['never']); assert.equal(r.x, 0); assert.equal(r.legs, 1); });
});
