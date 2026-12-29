'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('farm2: season index, seed windows, and farm2Chores transitions', () => {
  function setup() {
    const ctx = createGameContext([
      'js/sitedata.js',
      'js/agent.js',
      'js/worldclock.js',
      'js/seasons.js',
      'js/agenda.js',
      'js/farmdata.js',
      'js/farm.js',
      'js/farmlife.js',
      'js/farm2.js',
      'js/farm2year.js'
    ]);
    runInCtx(ctx, `
      // Controlled farm clock for deterministic season / day-of-year testing
      var _testDay = 95; // Spring (doy 95)
      var _testYear = 1;
      var _testSeason = 'Spring';
      var _testFrozen = false;
      function farmDayNow() { return _testDay; }
      function farmDayInfo(d) {
        return { day: d, doy: ((d % 365) + 365) % 365, season: _testSeason, frozen: _testFrozen };
      }
      function worldNow() { return { year: _testYear, day: _testDay, season: _testSeason }; }
      function vehicleTypeFor() { return null; }
      function knowHowRule() { return null; }
      function farmRefreshFieldLook() {}
      function farm2Refresh3D() {}
      function savePersistentBrainState() {}
      function renderAllUI() {}
    `);
    return ctx;
  }

  it('farm2SeasonIndex maps Spring/Summer/Autumn/Winter to 0..3', () => {
    const ctx = setup();
    const indices = [];
    for (const season of ['Spring', 'Summer', 'Autumn', 'Winter']) {
      runInCtx(ctx, `_testSeason = ${JSON.stringify(season)};`);
      indices.push(runInCtx(ctx, `farm2SeasonIndex()`));
    }
    assert.deepEqual(indices, [0, 1, 2, 3]);
  });

  it('farm2Chores prioritizes starving animals and sick/newborn/calving above field work', () => {
    const ctx = setup();
    runInCtx(ctx, `
      _testDay = 110; _testSeason = 'Spring'; _testFrozen = false;
      const X = farm2State();
      const F = farmState();
      // Give Kelo-1 a herd with 1 sick cow and empty bunk/feeder
      X.herd = [
        { id: 'c1', name: 'Bessie', kind: 'dairy', sex: 'f', calf: false, sick: 'mastitis', kg: 550 }
      ];
      X.flock = { n: 20, nestEggs: 0 };
      F.bins = { corn: { t: 0 }, wheat: { t: 0 }, canola: { t: 0 } };
      X.bunk = 0;
      X.feeder = 0;
      X.lastCheck = 110;
      X.plots = [{ id: 'p1', name: 'Carrot Plot', use: 'vegetable', plan: 'carrot', crop: null, soil: 'stubble', g: 0, w: 0, m: 0.5 }];
    `);

    const keys = runInCtx(ctx, `farm2Chores().map(c => c.key)`);
    assert.equal(keys[0], 'feedcattle');
    assert.equal(keys[1], 'feedhens');
    assert.equal(keys[2], 'sick');
  });

  it('farm2Chores transitions plot chores across till -> plant -> harvest within crop seed window', () => {
    const ctx = setup();
    runInCtx(ctx, `
      const X = farm2State();
      X.herd = [];
      X.flock = { n: 0, nestEggs: 0 };
      // Carrot window is FARM_CROPS.carrot.window
      const win = FARM_CROPS.carrot.window;
      _testDay = win[0] - 5; // Pre-plant till window (win[0] - 12 .. win[1])
      _testSeason = 'Spring';
      _testFrozen = false;
      X.plots = [{ id: 'p1', name: 'Carrot Plot', use: 'vegetable', plan: 'carrot', crop: null, soil: 'stubble', g: 0, w: 0, m: 0.5 }];
    `);

    let keys = runInCtx(ctx, `farm2Chores().map(c => c.key)`);
    assert.ok(keys.includes('till:p1'), 'expected till:p1 in pre-plant window');
    assert.ok(!keys.includes('plant:p1'), 'should not plant before harrowing and before win[0]');

    // Harrowed and inside [win[0], win[1]] -> plant:p1 appears
    runInCtx(ctx, `(() => {
      const win = FARM_CROPS.carrot.window;
      _testDay = win[0] + 2;
      farm2State().plots[0].soil = 'harrowed';
    })()`);
    keys = runInCtx(ctx, `farm2Chores().map(c => c.key)`);
    assert.ok(keys.includes('plant:p1'), 'expected plant:p1 when harrowed inside seed window');

    // Seeded and ripe (g >= 1) -> harvest:p1 appears
    runInCtx(ctx, `(() => {
      const p = farm2State().plots[0];
      p.crop = 'carrot';
      p.soil = 'seeded';
      p.g = 1.0;
    })()`);
    keys = runInCtx(ctx, `farm2Chores().map(c => c.key)`);
    assert.ok(keys.includes('harvest:p1'), 'expected harvest:p1 when g >= 1');

    // Outside seed window and unplanted -> neither till nor plant
    runInCtx(ctx, `(() => {
      const win = FARM_CROPS.carrot.window;
      _testDay = win[1] + 20;
      const p = farm2State().plots[0];
      p.crop = null;
      p.soil = 'stubble';
      p.g = 0;
    })()`);
    keys = runInCtx(ctx, `farm2Chores().map(c => c.key)`);
    assert.ok(!keys.includes('till:p1'));
    assert.ok(!keys.includes('plant:p1'));
  });

  it('farm2Chores schedules seedorder in doy 60..120 and skips when frozen/out of window', () => {
    const ctx = setup();
    runInCtx(ctx, `
      const X = farm2State();
      X.plots = [{ id: 'p1', name: 'Carrot Plot', plan: 'carrot', crop: null, soil: 'stubble', g: 0, w: 0, m: 0.5 }];
      X.seedYear = 0;
      _testYear = 1;
      _testDay = 90;
    `);
    assert.ok(runInCtx(ctx, `farm2Chores().some(c => c.key === 'seedorder')`));

    runInCtx(ctx, `_testDay = 150;`);
    assert.ok(!runInCtx(ctx, `farm2Chores().some(c => c.key === 'seedorder')`));

    // Frozen ground suppresses till/plant/sowhay
    runInCtx(ctx, `_testDay = 115; _testFrozen = true;`);
    const frozenKeys = runInCtx(ctx, `farm2Chores().map(c => c.key)`);
    assert.ok(!frozenKeys.some(k => k.startsWith('till:') || k.startsWith('plant:') || k === 'sowhay'));
  });

  it('farm2PlantOrchard enforces bare-root planting window (early spring <= 135 or late autumn >= 280, unfrozen)', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      const F = farmState();
      F.stock.trees_apple = 20;
      F.stock.trees_cherry = 20;
      F.stock.trellis = 10;
    `);

    // Mid-summer (doy 180) -> returns season wait
    runInCtx(ctx, `_testDay = 180; _testFrozen = false;`);
    const summerRes = await runInCtx(ctx, `farm2PlantOrchard()`);
    assert.equal(summerRes.type, 'season');

    // Frozen in spring (doy 70) -> returns season wait
    runInCtx(ctx, `_testDay = 70; _testFrozen = true;`);
    const frozenRes = await runInCtx(ctx, `farm2PlantOrchard()`);
    assert.equal(frozenRes.type, 'season');
  });

  it('a step that waits for its season says until when, and the farm\'s panels show it', async () => {
    const ctx = setup();
    runInCtx(ctx, `Object.assign(farmState().stock, { trees_apple: 20, trees_cherry: 20, trellis: 10 }); _testDay = 180;`);
    assert.match((await runInCtx(ctx, `farm2PlantOrchard()`)).label, /bare-root trees, from October 7$/);
    runInCtx(ctx, `_testDay = 330; _testFrozen = true;`);
    assert.match((await runInCtx(ctx, `farm2PlantOrchard()`)).label, /bare-root trees, from March 26$/);
    assert.match(runInCtx(ctx, `farmFieldWorkable('plough').why`), /frozen until March 26$/);
    const row = q => runInCtx(ctx, `farmNowRow(${JSON.stringify(q)})`), t = { id: 'x', title: 'x', steps: ['Plant the orchard'], step: 0 };
    assert.match(row({ ...t, status: 'waiting', waitingFor: { type: 'season', label: 'planting time, from March 26' } }), /Now: Plant the orchard, waiting for planting time, from March 26</);
    assert.match(row({ ...t, status: 'active' }), /Now: Plant the orchard</);
    assert.equal(row({ ...t, status: 'done' }), '');
  });

  it('a new farm: the first feed is on the list with the animals, and delivered hay can be fed the same day', async () => {
    const ctx = setup();
    const keys = () => [...runInCtx(ctx, `farm2AnimalListLines().filter(l => l.fk === 'supply').map(l => l.key)`)];
    assert.ok(keys().includes('hay_bought') && keys().includes('layerfeed'));
    runInCtx(ctx, `farm2State().hay.round = 30; farmState().bins = { corn: { t: 5, m: 13 } };`);
    assert.ok(!keys().includes('hay_bought') && !keys().includes('layerfeed'));
    runInCtx(ctx, `farm2State().hay.round = 0; farmState().stock.hay_bought = 10; farm2StackBought();`);
    assert.equal(runInCtx(ctx, `farm2State().hay.round`), 10);
    assert.equal(runInCtx(ctx, `farmStock('hay_bought')`), 0);
  });

  it('among the bales, a few steps short of the field\'s middle, he loads: a bale before the wheels held him there for good', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const X = farm2State(), v = { id: 'v', name: 'A tractor' }, f = { id: 'h', x0: 0, x1: 100, z0: 0, z1: 100 }; X.fieldBales = { field: 'h', round: 0, square: 12, q: 1 }; farm2HayField = () => f;
      farmMachineOf = () => v; farmFuelUp = async () => true; farmWorld = (x, z) => ({ x, z }); farmPause = async () => {}; state.riding = 'v'; let at = 0;
      farmDrive = async (q, to) => { if (at++) return false; state.botPos.x = to.x + near; state.botPos.z = to.z; return false; };
      let near = 3; const a = await farm2HaulBales(); near = 40; at = 0; X.fieldBales = { field: 'h', round: 0, square: 12, q: 1 }; const b = await farm2HaulBales(); return [a.label, b.label]; })()`);
    assert.deepEqual([...r], ['reaching the hay shed', 'reaching the bales']);
  });

  it('a farm finished in winter: the animals come at once, the orchard is planted as a chore in its season; an old save in that wait goes on', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      const X = farm2State(); _testDay = 20; _testSeason = 'Winter'; _testFrozen = true; Object.assign(farmState().stock, { trees_apple: 500, trees_cherry: 90, trellis: 14, guards: 20 });
      const keys = FARM2_PLAN.map(q => q[0]), t = agendaAdd({ ref: 'farm:mixed', kind: 'farm2', title: 'x', steps: FARM2_PLAN.map(q => q[1]), data: {} }); t.step = keys.indexOf('orchard');
      agendaWait(t.id, { type: 'season', label: 'planting time for bare-root trees (early spring or late autumn)' }); const held = farm2PlanBlocker(t); t.status = 'active';
      const seen = []; farmListDone = () => true; farm2WelcomeAnimals = async () => {}; farmSendList = k => { seen.push(k); return null; };
      for (let i = 0; i < 8 && t.status !== 'done'; i++) { seen.push(keys[t.step]); state.isPracticing = state.isBusy = false; t.status = 'active'; await farm2RunPlan(t); }
      const has = () => farm2Chores().some(c => c.key === 'plantorchard'), winter = has(); _testDay = 95; _testSeason = 'Spring'; _testFrozen = false; const spring = has();
      farmWorld = (x, z) => ({ x, z }); farmGo = async () => true; farmTimedWork = async () => {}; farmPause = async () => {}; farmFaceTo = async () => {}; const r = await farm2Chores().find(c => c.key === 'plantorchard').run();
      return JSON.stringify({ held, seen: seen.filter(k => keys.includes(k)), end: t.status, winter, spring, r, trees: X.orchard.planted.apple === farm2OrchardTrees().apple, after: has() }); })()`);
    assert.deepEqual(JSON.parse(r), { held: null, seen: ['orchard', 'plotlist', 'animallist', 'animals', 'year'], end: 'done', winter: false, spring: true, r: true, trees: true, after: false });
  });

  it('a chore that cannot even begin lets the others go first', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => { const X = farm2State(); farm2Locked = f => f(); const r = await farm2DoChore({ id: 'x', data: {} }, { key: 'shed:weld', label: 'Weld', run: async () => false }); return [r, X.retryAfter['shed:weld'] > Date.now()]; })()`);
    assert.deepEqual([...r], [false, true]);
  });

  // BUG-661: the cracked gate hinge was tried 1503 times in a farm year without steel or wire
  const lackYear = `
    var _tries = 0, _asks = 0, _have = [], _box = [];
    hasItem = re => _have.find(n => re.test(n)) || null; jobKnown = () => true; farm2Locked = f => f(); agendaWait = () => {}; farmMillBatchT = () => 0;
    state.requestsToUser = []; state.mailbox = []; state.unstoredItems = [];
    var _ask = () => { ['MIG wire', 'argon CO2 gas'].forEach(n => { if (hasItem(new RegExp(n)) || state.requestsToUser.some(q => !q.fulfilled && q.requestedGear === n)) return; _asks++; state.requestsToUser.push({ requestedGear: n, fulfilled: false }); }); };
    var _weld = { key: 'shed:weld', label: 'Weld the cracked gate hinge', score: 37, run: async () => { _tries++; if (hasItem(/MIG wire/) && hasItem(/argon/)) return true; _ask(); return { type: 'supply', label: 'wire and gas', needs: [{ item: 'MIG wire' }, { item: 'argon' }] }; } };
    farm2Chores = () => [_weld];
    var _turns = async (days, perDay) => { const X = farm2State(); for (let i = 0; i < days * perDay; i++) { _testDay += 1 / perDay; X.retryAfter = {}; const c = farm2NextChore(); if (c && (await farm2DoChore({ id: 'x', data: {} }, c)) === true && !(X.lacks || {})['shed:weld'] && _have.length) farm2Chores = () => []; } };`;
  it('a chore that lacks something is tried once in a year, asked for once, said once, and done when it has come', async () => {
    const ctx = setup(); runInCtx(ctx, lackYear);
    const r = JSON.parse(await runInCtx(ctx, `(async () => { const X = farm2State(), logs = []; farm2Log = t => logs.push(t);
      await _turns(365, 48); const year = { tries: _tries, asks: _asks, logs: logs.length, card: farm2LackNotes() };
      state.requestsToUser = []; state.mailbox = [{ name: 'MIG wire' }, { name: 'argon CO2 gas' }]; await _turns(10, 48); const post = _tries;
      state.mailbox = []; _have = ['MIG wire', 'argon CO2 gas']; await _turns(1, 48); return JSON.stringify({ year, post, end: _tries, left: X.lacks, last: X.lastChore.ok }); })()`));
    assert.deepEqual(r, { year: { tries: 1, asks: 2, logs: 1, card: ['Weld the cracked gate hinge: waiting for wire and gas'] }, post: 1, end: 2, left: {}, last: true });
  });
  it('one of two has come: it still waits; what you said no to is asked for again after 20 farm days; what could not be asked for, the next day', async () => {
    const ctx = setup(); runInCtx(ctx, lackYear);
    const r = JSON.parse(await runInCtx(ctx, `(async () => { farm2Log = () => {}; await _turns(1, 48); _have = ['MIG wire']; await _turns(30, 48); const half = _tries;
      state.requestsToUser.forEach(q => { q.fulfilled = q.declined = true; }); await _turns(100, 48); const no = [_tries, _asks];
      const X = farm2State(); state.requestsToUser = []; _ask = () => {}; X.lacks = {}; _tries = 0; await _turns(10, 48); return JSON.stringify({ half, no, unasked: _tries }); })()`));
    assert.equal(r.half, 1); assert.ok(r.no[0] === 2 && r.no[1] === 3, 'asked again once: ' + r.no); assert.ok(r.unasked >= 10 && r.unasked <= 11, 'once a day: ' + r.unasked);
  });
  it('the animals\' feed is looked at again every farm day, and at once when there is grain', () => {
    const ctx = setup(); runInCtx(ctx, lackYear);
    const r = JSON.parse(runInCtx(ctx, `(() => { const X = farm2State(), F = farmState(); farmToHaul = () => ({ layerfeed: 5 }); F.bins = {}; const put = () => { X.lacks = { feedhens: { label: 'ration', any: true, needs: [{ stock: 'layerfeed', n: 1 }, { grain: 40 }], day: _testDay } }; };
      put(); const now = farm2Lacks('feedhens'); _testDay += 1; const next = farm2Lacks('feedhens'); put(); F.bins.corn = { t: 0.1 }; return JSON.stringify([now, next, farm2Lacks('feedhens')]); })()`));
    assert.deepEqual(r, [true, false, false]);
  });
});
