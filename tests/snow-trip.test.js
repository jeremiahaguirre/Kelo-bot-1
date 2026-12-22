'use strict';

// Deep snow without snow gear stops him for a moment, and once turned him back (js/seasons.js getStuckInSnow). On a trip that took over the
// trip's own walk: a Workshop visit from the north yard went to (127, -70) on the "turn back" target before tripBoard
// put him on the scooter (2026-12-21). On a trip he now wades on where he was going; off a trip he still stops.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('stuck in snow on a trip', () => {
  const probe = (onTrip, flags = '') => {
    const { run } = loadBundle();
    return JSON.parse(run(`(() => {
      state.botPos = { x: 84.3, z: -74.8 }; state.targetPos = { x: 19.5, z: 5.1 }; state.isBusy = false; state.knowsSnow = true;
      tripGoToDepth = ${onTrip ? 1 : 0}; ${flags} askForSnowGear = () => {}; renderAllUI = () => {}; playEmote = () => {};
      getStuckInSnow();
      return JSON.stringify({ t: state.targetPos, mood: state.moodTitle });
    })()`));
  };
  it('a trip walking him (tripGoTo) keeps going where it was going', () => {
    const r = probe(true);
    assert.deepEqual(r.t, { x: 19.5, z: 5.1 });
    assert.equal(r.mood, 'Wading through snow again');
  });
  it('on his own he still stops dead in it', () => {
    assert.deepEqual(probe(false).t, { x: 84.3, z: -74.8 });
  });
  // (isPracticing was not counted: a fuel walk, a welding probe and the glass cross-build check were stopped and
  // turned round, and each walk's retry took him back into the snow, 40+ min live, 2026-12-21)
  for (const [what, flags] of [['a job (isPracticing: fuel walk, welding probe, glass check)', 'state.isPracticing = true;'],
    ['a build (isBuilding)', 'state.isBuilding = true;'], ['a drive (walking up to a vehicle)', 'vehDriveRunning = 1;'],
    ['an errand (mail)', 'state.isCollectingMail = true;']]) {
    it(`${what} keeps going where it was going`, () => {
      const r = probe(false, flags);
      assert.deepEqual(r.t, { x: 19.5, z: 5.1 });
      assert.equal(r.mood, 'Wading through snow again');
    });
  }
});

// Los Angeles has no snow (BUG-59, live on main): inSnow asked the home valley's ground height at LA's coordinates
// (about x 11,721 z 0, the walk to LA Station) and he got "Wading through snow again" there. Fails on the old inSnow.
describe('no snow in Los Angeles', () => {
  it('in winter the walk to LA Station is not snow, and he never gets stuck there; the home valley still is', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldNow = () => ({ season: 'Winter' });
      const la = [[11721, 0], [11650, -40], [11800, 60]].map(([x, z]) => inSnow({ x, z }));
      const home = inSnow({ x: 20, z: -40 });
      state.botPos = { x: 11721, z: 0 }; state.isWalking = true; state.riding = null; state.isSleeping = false; lastStuckAt = 0;
      let stuck = 0; getStuckInSnow = async () => { stuck++; };
      checkSnowStuck();
      return JSON.stringify({ la, home, stuck, factor: snowWalkFactor({ x: 11721, z: 0 }), sink: snowSink({ x: 11721, z: 0 }) });
    })()`));
    assert.deepEqual(r.la, [false, false, false]);
    assert.equal(r.home, true);
    assert.equal(r.stuck, 0);
    assert.equal(r.factor, 1); assert.equal(r.sink, 0);
  });
});

// Inside the Workshop the "Wading through snow again" title overrode his step titles (seen on fix/workshop-work):
// no snow lies under its roof, and on an indoor trip there is none to wade in
describe('no snow indoors', () => {
  it('the Workshop floor is not in snow, the ground outside it is', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const S = WORKSHOP_SITE, inside = { x: S.x, z: S.z };
      SNOW_LINE[currentSeason()] = -1e9;
      return JSON.stringify({ inside: inSnow(inside), area: workshopAreaAt(inside.x, inside.z), outside: inSnow({ x: S.x, z: S.z - 60 }) });
    })()`));
    assert.ok(r.area, 'the probe point is in the Workshop');
    assert.equal(r.inside, false);
    assert.equal(r.outside, true);
  });
  it('walking on an indoor trip over snowy ground: no stuck-in-snow status', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      SNOW_LINE[currentSeason()] = -1e9; state.botPos = { x: 84.3, z: -74.8 }; state.isWalking = true; state.riding = null; state.isSleeping = false;
      ownedItemNames = () => []; getStuckInSnow = () => { state.moodTitle = 'Wading through snow again'; };
      state.moodTitle = 'Sawing the pieces to length'; indoorTrip.active = true;
      checkSnowStuck();
      const a = state.moodTitle; indoorTrip.active = false; checkSnowStuck();
      return JSON.stringify({ indoor: a, outdoor: state.moodTitle });
    })()`));
    assert.equal(r.indoor, 'Sawing the pieces to length');
    assert.equal(r.outdoor, 'Wading through snow again');
  });
});

// BUG-187 (seen by Workshop #18 in the Workshop's yard): a job that began in the seconds he stood there was turned round
describe('a job that begins while he stands in the snow', () => {
  const play = (during) => {
    const { run } = loadBundle();
    run(`(() => {
      state.botPos = { x: 84.3, z: -74.8 }; state.targetPos = { x: 19.5, z: 5.1 }; state.isBusy = false; state.knowsSnow = true; state.moodTitle = 'Out for a walk';
      askForSnowGear = () => {}; renderAllUI = () => {}; playEmote = () => {};
      const was = setTimeout; let go; setTimeout = f => { go = f; return 0; };
      getStuckInSnow(); setTimeout = was;
      globalThis.__go = go; ${during}
    })()`);
    run('__go()');
    return run;
  };
  const after = async run => { await new Promise(r => setTimeout(r, 5)); return JSON.parse(run('JSON.stringify({ t: state.targetPos, title: state.moodTitle })')); };
  it('keeps its walk and its title', async () => {
    const r = await after(play(`state.isBusy = true; state.targetPos = { x: 50, z: -20 }; state.moodTitle = 'Going to the bench';`));
    assert.deepEqual(r, { t: { x: 50, z: -20 }, title: 'Going to the bench' });
  });
  it('with nothing begun he goes on where he was going', async () => {
    const r = await after(play(''));
    assert.deepEqual(r, { t: { x: 19.5, z: 5.1 }, title: 'Out for a walk' });
  });
});

describe('the clock of a walk', () => {
  it('runs at his wading pace in deep snow, on foot only, and never stops', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { currentSeason = () => 'Winter'; state.toolInventory = []; state.riding = null; state.isWalking = true; state.botPos = { x: 6, z: -60 };
      const a = snowWalkClock(); state.isWalking = false; const b = snowWalkClock(); state.isWalking = true; state.riding = 'v'; const c = snowWalkClock(); state.riding = null; currentSeason = () => 'Summer';
      return JSON.stringify([a, b, c, snowWalkClock()]); })()`));
    assert.deepEqual(r, [0.28, 1, 1, 1]);
  });
});

describe('a walk something waits for', () => {
  it('is not turned back, whatever flags are set; after it he is free again', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { state.isBusy = false; state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 9, z: 0 };
      const was = setTimeout; let go; setTimeout = f => { go = f; return 0; };
      const a = snowOnDeliberateWalk(); waitForArrival(60000); const b = snowOnDeliberateWalk(); state.botPos = { x: 9, z: 0 }; go(); setTimeout = was;
      return JSON.stringify([a, b, snowOnDeliberateWalk(), walksAwaited]); })()`));
    assert.deepEqual(r, [false, true, false, 0]);
  });
});

describe('the edge of the deep snow', () => {
  it('slopes: no drop in one frame, and he is up out of it before the road', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { currentSeason = () => 'Winter'; state.toolInventory = []; state.riding = null; state.isWalking = true;
      roadSurfaceTopAt = (x, z) => (x > 10 ? 0 : null); keloMotion.speed = 2.35; keloMotion.heading = Math.PI / 2;
      let step = 0, onRoad = 0, deepest = 0, last = 0; state.botPos = { x: 4, z: -60 };
      for (let i = 0; i < 260; i++) { state.botPos.x += 2.35 / 60; snowStepFrame(1 / 60); const v = snowSink(state.botPos); step = Math.max(step, Math.abs(v - last)); deepest = Math.max(deepest, v); if (state.botPos.x > 10) onRoad = Math.max(onRoad, v); last = v; }
      state.botPos = { x: 4, z: -60 }; indoorTrip.active = true; for (let i = 0; i < 60; i++) snowStepFrame(1 / 60); const trip = snowSink(state.botPos); indoorTrip.active = false;
      snowStepFrame(1 / 60); const after = snowSink(state.botPos);
      return JSON.stringify({ step, onRoad, deepest, trip, after }); })()`));
    assert.ok(r.trip === 0 && r.after < 0.03, JSON.stringify(r));
    assert.ok(r.step < 0.03 && r.onRoad < 0.03 && Math.abs(r.deepest - 0.45) < 1e-9, JSON.stringify(r));
  });
});
