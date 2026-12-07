'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

// LA traffic obeys the crossing signals (js/latraffic.js reads W.signalNsGo from js/lacity.js laBuildSignals)
describe('LA traffic: red lights', () => {
  const setup = () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `
      var LA_ROAD_HALF = 11.6, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [];
      var indoorTrip = { pos: null };
    `);
    loadScript(ctx, 'js/latraffic.js');
    // one crossing at the origin; a car 12 units south of it heading north (-z), one heading east
    runInCtx(ctx, `
      var mk = (x, z) => ({ m: { position: { x, y: 0, z } }, len: 6.1, v: 0 });
      var carN = mk(0, 18), carE = mk(-18, 0);
      var W = { traffic: { cars: [carN, carE], crossings: [{ x: 0, z: 0 }] }, crowd: { people: [] } };
    `);
    return ctx;
  };
  it('a car waits at red and goes on green, by its direction of travel', () => {
    const ctx = setup();
    runInCtx(ctx, `W.signalNsGo = false;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), 'light');
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carE, carE.m.position, { x: 1, z: 0 })`), null);
    runInCtx(ctx, `W.signalNsGo = true;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), null);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carE, carE.m.position, { x: 1, z: 0 })`), 'light');
  });
  it('a car too close to stop when the light changes goes on through (amber)', () => {
    const ctx = setup();
    // 1 unit short of the line at 9 units/s needs about 1.27 to stop
    runInCtx(ctx, `W.signalNsGo = false; carN.m.position.z = 11.6 + 0.5 + 3.05 + 1.0; carN.v = 9;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), null);
    runInCtx(ctx, `carN.v = 2;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), 'light');
  });
  it('a car already inside the crossing clears it when the light changes', () => {
    const ctx = setup();
    runInCtx(ctx, `W.signalNsGo = false; carN.m.position.z = 2;`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), null);
  });
  it('still stops for a person in the lane, whatever the light', () => {
    const ctx = setup();
    runInCtx(ctx, `W.signalNsGo = true; indoorTrip.pos = { x: 12000, y: 0, z: 13 };`);
    assert.equal(runInCtx(ctx, `laTrafficBlocked(W, carN, carN.m.position, { x: 0, z: -1 })`), 'person');
  });
});

describe('wallet: v1 backfill never pays twice', () => {
  it('a full ledger (oldest credits dropped) backfills nothing', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `
      function perfEvery() {}
      state.farm = { earnings: 0 };
      state.shop.earnings = 120;
      state.quarry = { earnings: 0 };
      // 120 shop sales were credited one by one since the v1 migration; only the newest 80 are still listed
      const ledger = []; for (let i = 0; i < 80; i++) ledger.push({ at: 1700000000000 + i, amount: 1, source: 'shop', note: 'workshop builds sold' });
      state.wallet = { v: 1, balance: 120, ledger, seen: { farm: 0, shop: 120, quarry: 0 }, migrated: 1690000000000 };
    `);
    loadScript(ctx, 'js/lawallet.js');
    assert.equal(runInCtx(ctx, `walletBalance()`), 120);
    assert.equal(runInCtx(ctx, `state.wallet.v`), 2);
  });
  it('spending what he has not got is refused and leaves no ledger entry', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `function perfEvery() {} state.farm = { earnings: 3 }; state.wallet = { v: 2, balance: 0, ledger: [], seen: {}, migrated: 0 };`);
    loadScript(ctx, 'js/lawallet.js');
    assert.equal(runInCtx(ctx, `walletCanAfford(5)`), false);
    assert.equal(runInCtx(ctx, `walletSpend(5, 'Ride on the wheel (pier)', 'la-fun')`), false);
    assert.equal(runInCtx(ctx, `state.wallet.ledger.filter(e => e.amount < 0).length`), 0);
    assert.equal(runInCtx(ctx, `walletBalance()`), 3);
  });
});

// Kubers (js/lalife.js): routes on LA's real street plan, driven by the per-frame driver with no help
describe('LA Kubers: routes and driving', () => {
  const setup = () => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `
      var LA_ROAD_HALF = 11.6, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [];
      var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
      function laOnReady() {}
    `);
    loadScript(ctx, 'js/latrain.js');
    loadScript(ctx, 'js/lalife.js');
    // LA's streets as built (js/lacity.js): three each way, crossings where they meet
    runInCtx(ctx, `
      var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings }, crowd: { people: [] } };
      var car = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 },
        userData: { kuber: { steer: [], wheels: [], brakeMat: {} } } };
    `);
    return ctx;
  };
  it('never turns back on itself, and picks up and drops off with the kerb on his side', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: -100 });
      const poly = laKuberRoute(W, P, E), dirs = [];
      for (let i = 1; i < poly.length; i++) { const dx = poly[i].x - poly[i - 1].x, dz = poly[i].z - poly[i - 1].z, l = Math.hypot(dx, dz); dirs.push([Math.round(dx / l), Math.round(dz / l)]); }
      return { P, E, dirs };
    })()`);
    // pickup south of Beachfront Boulevard: going east keeps the kerb (right of travel) on the south side
    assert.equal(`${r.P.dx},${r.P.dz}`, "1,0");
    // drop-off south of Vista Boulevard: going east again, after a left turn up Studio Way and a right turn
    assert.equal(`${r.E.dx},${r.E.dz}`, "1,0");
    assert.equal(JSON.stringify(r.dirs), "[[1,0],[0,-1],[1,0]]");
    for (let i = 1; i < r.dirs.length; i++) assert.ok(!(r.dirs[i][0] === -r.dirs[i - 1][0] && r.dirs[i][1] === -r.dirs[i - 1][1]), 'no U-turn');
  });
  it('drives in the inner lane and rounds each corner on a curve, at city speeds', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: -100 });
      const R = laKuberLane(W, laKuberRoute(W, P, E), true, true), path = R.path, o = {};
      let maxTurn = 0, prev = null, laneOk = true;
      for (let s = 32; s < path.len - 32; s += 0.5) {
        const p = laPathAt(path, s, o);
        if (prev !== null) { let d = p.yaw - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; maxTurn = Math.max(maxTurn, Math.abs(d)); }
        prev = p.yaw;
        const inZone = R.zones.some(z => s >= z.s0 - 0.5 && s <= z.s1 + 0.5);
        if (!inZone) {
          // its offset from the centre line of the street it is driving along
          const eastWest = Math.abs(Math.cos(p.yaw)) > 0.9;
          let off = 1e9;
          if (eastWest) hs.forEach(h => { if (p.x > h.a && p.x < h.b) off = Math.min(off, Math.abs(p.z - h.z)); });
          else vs.forEach(v => { if (p.z > v.a && p.z < v.b) off = Math.min(off, Math.abs(p.x - v.x)); });
          if (Math.abs(off - LA_LANE_INNER) > 0.05) laneOk = false;
        }
      }
      return { maxTurn, laneOk, zones: R.zones.length, vmax: Math.max(...R.plan.v), eta: R.plan.t[0], len: path.len };
    })()`);
    assert.ok(r.laneOk, 'straight stretches in the inner lane');
    assert.equal(r.zones, 2);
    assert.ok(r.maxTurn < 0.2, `heading changes smoothly (largest step ${r.maxTurn.toFixed(3)} rad per half unit)`);
    assert.ok(r.vmax <= 20.8 + 1e-6);
    assert.ok(r.eta > r.len / 20.8, 'the ETA allows for speeding up, corners and stopping');
  });
  it('stops at the stop line for a red light at a steady 3 m/s², goes on green, pulls over at the kerb', () => {
    for (const step of [1 / 60, 0.25]) {
      const ctx = setup();
      const r = runInCtx(ctx, `(() => {
        // east along Beachfront Boulevard through the Studio Way crossing (x 95.7)
        const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
        const route = laKuberLane(W, laKuberRoute(W, P, E), true, true), d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, pos: { x: 0, z: 0 }, light: { on: false } };
        W.signalNsGo = true;   // red for east-west
        let maxV = 0, maxA = 0, maxB = 0;
        const go = (t) => { for (let k = 0; k < t / ${step} && !d.done; k++) { const v0 = d.v; laKuberDrive(W, d, ${step}); maxV = Math.max(maxV, d.v); maxA = Math.max(maxA, (d.v - v0) / ${step}); maxB = Math.max(maxB, (v0 - d.v) / ${step}); } };
        go(40);
        const stopFront = d.s + LA_KUBER.len / 2, line = route.cross[0].s, vStopped = d.v;
        W.signalNsGo = false;
        go(60);
        const o = laPathAt(route.path, d.s, {});
        return { vStopped, gap: line - stopFront, maxV, maxA, maxB, done: d.done, endOff: Math.abs(o.z - 41.2) };
      })()`);
      assert.equal(r.vStopped, 0);
      assert.ok(Math.abs(r.gap - 1.0) < 0.05, `waits at the stop line, 0.6 m short of the zebra (${r.gap.toFixed(2)} units)`);
      assert.ok(r.maxV <= 20.8 + 1e-6 && r.maxA <= 4.0 + 1e-6);
      assert.ok(r.maxB <= 4.8 * 1.1, `brakes gently (${(r.maxB / 1.6).toFixed(2)} m/s²)`);
      assert.ok(r.done);
      assert.ok(Math.abs(r.endOff - 9.67) < 0.05, 'pulled over 0.3 m from the kerb');
    }
  });
  it('a light turning red: stops if it can at up to 4 m/s², otherwise goes on through (as on amber)', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laKuberLane(W, laKuberRoute(W, P, E), true, true), cx = route.cross.find(c => c.c.x === 95.7);
      const run = (redAt) => {
        const d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, pos: { x: 0, z: 0 }, light: { on: false } };
        route.cross.forEach(c => { c.passed = false; c.committed = false; c.wasRed = false; });
        W.signalNsGo = false;   // green east-west
        let maxB = 0, stoppedAt = null;
        for (let k = 0; k < 60 * 60 && !d.done; k++) {
          const line = cx.s - 1.0 - (d.s + LA_KUBER.len / 2);
          if (W.signalNsGo === false && line < redAt && line > 0) W.signalNsGo = true;
          const v0 = d.v; laKuberDrive(W, d, 1 / 60); maxB = Math.max(maxB, (v0 - d.v) * 60);
          if (d.v === 0 && stoppedAt === null && line < 5 && line > -1) stoppedAt = line;
          if (stoppedAt !== null) break;
        }
        return { stoppedAt, maxB };
      };
      return { near: run(12), far: run(40) };
    })()`);
    // at 13 m/s (20.8 units/s) it needs 33.8 units to stop at 4 m/s²
    assert.equal(r.near.stoppedAt, null, 'too close: on through');
    assert.ok(r.far.stoppedAt !== null && Math.abs(r.far.stoppedAt) < 0.05, 'far enough: stops at the line');
    assert.ok(r.far.maxB <= 6.4 + 1e-6, `${(r.far.maxB / 1.6).toFixed(2)} m/s²`);
  });
  it('someone stepping out too close to stop for: it brakes as hard as it can (6 m/s²), not harder', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laKuberLane(W, laKuberRoute(W, P, E), true, true);
      const d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNsGo = false;
      while (d.v < 20.7) laKuberDrive(W, d, 1 / 60);
      const o = laPathAt(route.path, d.s + LA_KUBER.len / 2 + 6, {});
      W.crowd.people.push({ root: { position: { x: o.x, z: o.z }, visible: true } });
      let maxB = 0, why = '', minV = d.v;
      for (let k = 0; k < 60; k++) { const v0 = d.v; laKuberDrive(W, d, 1 / 60); maxB = Math.max(maxB, (v0 - d.v) * 60); minV = Math.min(minV, d.v); why = why || d.why; }
      W.crowd.people.length = 0;
      return { maxB, minV, why };
    })()`);
    assert.equal(r.why, 'person');
    assert.ok(r.minV < 20.8 - 9.6 * 0.4, 'braking hard until it is past');
    assert.ok(r.maxB <= 9.6 + 1e-6, `${(r.maxB / 1.6).toFixed(2)} m/s²`);
  });
  it('keeps its distance from a car ahead going its way, not from one crossing its path', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laKuberLane(W, laKuberRoute(W, P, E), true, true);
      const d = { car, route, s: 60, v: 20.8, done: false, len: LA_KUBER.len, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNsGo = false;
      const o = laPathAt(route.path, 60 + 20, {});
      const other = { m: { position: { x: o.x, z: o.z }, rotation: { y: 0 } }, len: 6.1 };
      W.traffic.cars.push(other);
      laKuberDrive(W, d, 1 / 60); const same = d.why;
      d.s = 60; d.v = 20.8; other.m.rotation.y = Math.PI / 2;   // heading north, across its lane
      laKuberDrive(W, d, 1 / 60); const across = d.why;
      W.traffic.cars.length = 0;
      return { same, across };
    })()`);
    assert.equal(r.same, 'car ahead');
    assert.notEqual(r.across, 'car ahead');
  });
});
