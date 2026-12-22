'use strict';
// Coming home from LA (js/lalife.js laLifeStop, js/latrip.js): BUG-60, 61, 63, 64, 65, 67.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

describe('BUG-60: he ends what he is doing before he walks to the station', () => {
  // lalife.js with a clock the test moves; laGoTo records whether an activity was still going when he set off
  const life = () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var LA_BUILDERS = [], LA_ORIGIN = { x: 12000, z: 0 }, LA_CURB = 0.15; function laOnReady() {}
      var state = { speechBubble: '' }, indoorTrip = { pos: { x: 12000, y: 0, z: 0 }, path: null }, laTrip = { phase: 'leaving-la' }, laWorld = { places: {} };
      var now = 1e6; Date.now = () => now; var steps = 0, until = Infinity;
      setTimeout = (fn, ms) => { now += ms || 0; steps++; if (now >= until) { laLifeNow.running = false; } Promise.resolve().then(fn); };`);
    loadScript(ctx, 'js/lalife.js');
    runInCtx(ctx, `var left = []; laAtWalkPoint = () => true; laGoTo = async id => { left.push({ id, busy: laLifeNow.running, after: now - 1e6 }); laLifeNow.at = id; return true; };
      var stopped = 0; laStopWalkNow = () => { stopped++; laLifeNow.running = false; }; laLifeNow.at = 'wheel';`);
    return ctx;
  };
  it('a ten-minute activity ends first', async () => {
    const ctx = life();
    await runInCtx(ctx, `laLifeNow.running = laLifeNow.inAct = true; until = now + 10 * 60000; laLifeStop()`);
    const r = runInCtx(ctx, `JSON.stringify({ left, says: state.speechBubble, stopped })`), o = JSON.parse(r);
    assert.equal(o.left.length, 1);
    assert.equal(o.left[0].busy, false, 'he walked off with the activity still moving him');
    assert.ok(o.left[0].after >= 10 * 60000);
    assert.match(o.says, /finish/);
    assert.equal(o.stopped, 0);
  });
  it('still on foot on the way there: he turns round at once', async () => {
    const ctx = life();
    await runInCtx(ctx, `laLifeNow.running = laLifeNow.inAct = laLifeNow.streetWalk = true; laLifeStop()`);
    assert.deepEqual(JSON.parse(runInCtx(ctx, `JSON.stringify([stopped, left[0].after])`)), [1, 0]);
  });
});

// Called home, an activity ends early by itself (js/latrip.js laCalledHome)
describe('BUG-60: called home, he ends an activity early', () => {
  const ctx = () => {
    const c = createGameContext([]);
    runInCtx(c, `var LA_BUILDERS = [], LA_ORIGIN = { x: 12000, z: 0 }, LA_CURB = 0.15; function laOnReady() {}
      var state = { speechBubble: '' }, indoorTrip = { pos: { x: 12000, y: 0, z: 0 }, path: null, rotY: 0 }, laLifeNow = { stop: false };
      function jobFillLeftMs() { return 600000; } var now = 1e6; Date.now = () => now;
      setTimeout = (fn, ms) => { now += ms || 0; Promise.resolve().then(fn); };`);
    loadScript(c, 'js/latrip.js');
    return c;
  };
  it('a long wait is cut short, a short one is not, and no job time is left', async () => {
    const c = ctx();
    const r = await runInCtx(c, `(async () => {
      const out = []; laTrip.phase = 'la';
      let t = now; await laWait(9000); out.push(now - t, laJobLeft('la.park', now) > 0);
      laTrip.phase = 'leaving-la'; laLifeNow.stop = true;
      t = now; await laWait(9000); out.push(now - t);
      t = now; await laWait(1200); out.push(now - t, laJobLeft('la.park', now));
      laTrip.phase = 'riding-back'; t = now; await laWait(9000); out.push(now - t);   // (the ride home itself is not cut)
      return JSON.stringify(out); })()`);
    assert.deepEqual(JSON.parse(r), [9000, true, 400, 1200, 0, 9000]);
  });
  it('on the beach cruiser he turns round, on the side of the path that goes his way', () => {
    const c = createGameContext([]);
    runInCtx(c, src('lacoast.js').match(/function laCruiseTurnBack[\s\S]*?\n    }\n/)[0]);
    const go = z => JSON.parse(runInCtx(c, `JSON.stringify(laCruiseTurnBack({ x: 1, z: ${z} }, { x: 0, z: 10 }, { xn: 5, xs: 3, y: 0.2 }))`));
    assert.deepEqual(go(80).map(p => [p.x, p.z]), [[5, 77], [5, 10], [5, 10], [0, 10]], 'north on the east lane');
    assert.deepEqual(go(-40).map(p => [p.x, p.z]), [[3, -37], [3, 10], [5, 10], [0, 10]], 'south on the west lane');
  });
});

// latrip.js with a queue the test runs, and its start-up note
function trip(state) {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_BUILDERS = []; var ready = []; function laOnReady(f) { ready.push(f); }
    var indoorTrip = { active: false, pos: { x: 0, y: 0, z: 0 } }, state = ${JSON.stringify(state)}, saves = 0, queue = [], toasts = [];
    function doWhenFree(fn, opts) { queue.push({ fn, opts }); return true; }
    function savePersistentBrainState() { saves++; } function laUnlocked() { return true; } function keloIsFree() { return false; }
    var window = globalThis; setTimeout = (fn, ms) => { fn(); };
    function showToast(m) { toasts.push(m); }`);
  loadScript(ctx, 'js/latrip.js');
  runInCtx(ctx, `laInstallHooks = () => {}; laHomeStation = () => ({ entrance: { x: 0, z: 0 } }); var starts = []; laTripStart = async r => { starts.push([r, window._laWantActivity]); return true; };`);
  return ctx;
}

describe('BUG-61, BUG-67: a reload', () => {
  const note = age => ({ la: { resume: { at: Date.now() - age, wantActivity: 'coast:wheel' }, bag: [] } });
  it('in the middle of the visit: he goes back when he is next free, once', () => {
    const ctx = trip(note(60000));
    runInCtx(ctx, `ready.forEach(f => f())`);
    assert.equal(runInCtx(ctx, `queue.length`), 1, 'waits in the queue, though he is busy as the game starts');
    assert.equal(runInCtx(ctx, `queue[0].opts.maxWaitMs <= 2 * 3600 * 1000`), true);
    runInCtx(ctx, `queue[0].fn()`);
    assert.deepEqual(JSON.parse(runInCtx(ctx, `JSON.stringify(starts)`)), [['Resuming LA trip', 'coast:wheel']]);
    assert.equal(runInCtx(ctx, `state.la.resume`), null, 'and no later reload sends him again');
  });
  it('never got free in time: the note goes', () => {
    const ctx = trip(note(60000));
    runInCtx(ctx, `ready.forEach(f => f()); queue[0].opts.onDrop()`);
    assert.equal(runInCtx(ctx, `state.la.resume`), null);
  });
  it('an old note is dropped', () => {
    const ctx = trip(note(3 * 3600 * 1000));
    assert.equal(runInCtx(ctx, `ready.forEach(f => f()); queue.length`), 0);
    assert.equal(runInCtx(ctx, `state.la.resume`), null);
  });
  it('on the ride home: the note is gone, and saved, before anything else of the trip home', () => {
    const ctx = trip({ la: { resume: { at: Date.now() }, bag: [] } });
    const r = JSON.parse(runInCtx(ctx, `laTrip.phase = 'la'; laWorld = { station: {} }; var at = null;
      laLifeStop = () => { at = { resume: state.la.resume, saves }; return new Promise(() => {}); }; laTripReturn(); JSON.stringify(at)`));
    assert.deepEqual(r, { resume: null, saves: 1 });
  });
});

describe('BUG-65: news from home held back while he was away', () => {
  it('is told once he is home, once', () => {
    const ctx = trip({ la: { bag: [] } });
    const r = JSON.parse(runInCtx(ctx, `laToastHeld.push('Wheat is ripe', 'A parcel came'); laRelease = () => {}; laFinishHome({ x: 0, z: 0 }); const a = toasts.slice(); laFinishHome({ x: 0, z: 0 }); JSON.stringify([a, toasts.length, laTrip.phase])`));
    assert.deepEqual(r, [['Wheat is ripe', 'A parcel came'], 2, 'home']);
  });
});

describe('BUG-63: Pacific Motors keeps to one of each kind of vehicle', () => {
  const choices = (vehicles, cap = 1, bag = []) => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var L = { bought: [], bag: ${JSON.stringify(bag)} }; const laState = () => L, walletCanAfford = () => true, vehicleCapNow = () => ${cap};
      const vehicleKindKey = n => /scooter/i.test(n) ? 'scooter' : /bike/i.test(n) ? 'bike' : /pickup/i.test(n) ? 'pickup' : null, vehicleKindCount = k => ${JSON.stringify(vehicles)}.filter(v => vehicleKindKey(v) === k).length;
      ${src('lashops.js').match(/function laShopChoices\(shop\) \{[\s\S]*?\n    \}/)[0]}`);
    return JSON.parse(runInCtx(ctx, `JSON.stringify(laShopChoices({ catalog: [['pm-pickup', 'Pacific Motors pickup truck'], ['pm-ebike', 'Pacific Motors electric bike'], ['pm-scooter', 'Pacific Motors electric scooter']].map(([id, name]) => ({ id, name, kind: 'vehicle', price: 1 })) }).map(i => i.id))`));
  };
  it('not a second pickup or bike, from home or in his bag; a second one once he has company', () => {
    assert.deepEqual(choices(['1995 Toyota pickup']), ['pm-ebike', 'pm-scooter']);
    assert.deepEqual(choices(['Pickup', 'Trek bike', 'Electric Scooter']), []);
    assert.deepEqual(choices([], 1, [{ id: 'x', kind: 'vehicle', name: 'Pacific Motors electric bike' }]), ['pm-pickup', 'pm-scooter']);
    assert.deepEqual(choices(['Pickup'], 2), ['pm-pickup', 'pm-ebike', 'pm-scooter']);
  });
});

describe('BUG-64: what his brain wants to do in LA exists there', () => {
  it('acting, the office and the beach each name a real LA activity', () => {
    const all = fs.readdirSync(path.join(__dirname, '..', 'js')).filter(f => /^la.*\.js$/.test(f)).map(src).join('\n');
    const wants = [...src('agent.js').matchAll(/act === '(\w+)'[^\n]*_laWantActivity = '([a-z]+):(\w+)'/g)].map(m => m.slice(1, 4));
    assert.deepEqual(wants.map(w => w[0]).sort(), ['acting', 'beach', 'office']);
    wants.forEach(([, group, place]) => {
      const named = all.includes(`key: '${group}:${place}'`) || (all.includes(`key: '${group}:' + place`) && new RegExp(`\\['${place}', [\\d.]+, la\\w+\\]`).test(all));
      assert.ok(named, `${group}:${place} is no LA activity`);
    });
  });
});
