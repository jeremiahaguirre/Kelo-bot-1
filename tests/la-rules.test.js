'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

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
      var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [];
      var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1;
      function laOnReady() {}
    `);
    loadScript(ctx, 'js/latrain.js');
    loadScript(ctx, 'js/lalife.js');
    loadScript(ctx, 'js/latraffic.js');
    // LA's streets as built (js/lacity.js): three each way, crossings where they meet
    runInCtx(ctx, `
      var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
      var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
      var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
      var W = { streets: { hs, vs, crossings }, traffic: { cars: [], crossings, others: [] }, crowd: { people: [] } };
      var car = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 },
        userData: { kuber: { steer: [], wheels: [], brakeMat: {}, sigL: [], sigR: [] } } };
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
      const R = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), path = R.path, o = {};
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
        const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
        W.signalNs = 'green'; W.signalEw = 'red';
        let maxV = 0, maxA = 0, maxB = 0;
        const go = (t) => { for (let k = 0; k < t / ${step} && !d.done; k++) { const v0 = d.v; laDrive(W, d, ${step}); maxV = Math.max(maxV, d.v); maxA = Math.max(maxA, (d.v - v0) / ${step}); if (v0 > 0.3) maxB = Math.max(maxB, (v0 - d.v) / ${step}); } };   // (the last 0.2 m/s to a stand within one frame is not counted)
        go(40);
        const stopFront = d.s + LA_KUBER.len / 2, line = route.cross[0].s, vStopped = d.v;
        W.signalNs = 'red'; W.signalEw = 'green';
        go(60);
        const o = laPathAt(route.path, d.s, {});
        return { vStopped, gap: line - stopFront, maxV, maxA, maxB, done: d.done, endOff: Math.abs(o.z - 41.2) };
      })()`);
      assert.equal(r.vStopped, 0);
      assert.ok(Math.abs(r.gap - 1.0) < 0.05, `waits at the stop line, 0.6 m short of the zebra (${r.gap.toFixed(2)} units)`);
      assert.ok(r.maxV <= 20.8 + 1e-6 && r.maxA <= 4.0 + 1e-6);
      assert.ok(r.maxB <= 4.8 * 1.1, `brakes gently (${(r.maxB / 1.6).toFixed(2)} m/s²)`);
      assert.ok(r.done);
      assert.ok(Math.abs(r.endOff - (11.6 - 0.48 - 3.07 / 2)) < 0.05, 'pulled over 0.3 m from the kerb');   // (the coupe, 1.92 m wide)
    }
  });
  it('a light turning amber: stops if it can at up to 4 m/s², otherwise goes on through', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), cx = route.cross.find(c => c.c.x === 95.7);
      const run = (redAt) => {
        const d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
        route.cross.forEach(c => { c.passed = false; c.committed = false; c.decided = false; });
        W.signalNs = 'red'; W.signalEw = 'green';
        let maxB = 0, stoppedAt = null;
        for (let k = 0; k < 60 * 60 && !d.done; k++) {
          const line = cx.s - 1.0 - (d.s + LA_KUBER.len / 2);
          if (W.signalEw === 'green' && line < redAt && line > 0) W.signalEw = 'amber';
          const v0 = d.v; laDrive(W, d, 1 / 60); maxB = Math.max(maxB, (v0 - d.v) * 60);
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
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER);
      const d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNs = 'red'; W.signalEw = 'green';
      while (d.v < 20.7) laDrive(W, d, 1 / 60);
      const o = laPathAt(route.path, d.s + LA_KUBER.len / 2 + 6, {});
      W.crowd.people.push({ root: { position: { x: o.x, z: o.z }, visible: true } });
      let maxB = 0, why = '', minV = d.v;
      for (let k = 0; k < 60; k++) { const v0 = d.v; laDrive(W, d, 1 / 60); maxB = Math.max(maxB, (v0 - d.v) * 60); minV = Math.min(minV, d.v); why = why || d.why; }
      W.crowd.people.length = 0;
      return { maxB, minV, why };
    })()`);
    assert.equal(r.why, 'person');
    assert.ok(r.minV < 20.8 - 9.6 * 0.4, 'braking hard until it is past');
    assert.ok(r.maxB <= 9.6 + 1e-6, `${(r.maxB / 1.6).toFixed(2)} m/s²`);
  });
  it('a car and somebody walking never wait for each other for good', () => {
    const ctx = setup();
    runInCtx(ctx, `var laWorld = W, camera = { position: { x: 12000, y: 5, z: 0 } }, window = globalThis; laTrip.inLA = true; indoorTrip.pos = { x: 1, y: 0, z: 1 };`);
    loadScript(ctx, 'js/lacrowd.js');
    const r = runInCtx(ctx, `(() => {
      const out = [], P = [[-156, -146], [95.7, -146], [95.7, 41.2], [-156, 41.2]].map(([x, z]) => ({ x, z })), mid = { x: (P[0].x + P[1].x) / 2, z: (P[0].z + P[1].z) / 2 };
      const route = laDriveLane(W, [mid, P[1], P[2], P[3], P[0], mid], false, false); W.signalNs = W.signalEw = 'green';
      for (const Z of route.zones) for (const on of [-6, -2, 2]) for (const front of [-3, -1, 0.2, 0.5, 0.8]) for (const side of [-1.9, -1.1, 1.1, 1.9]) {
        if (front < 0 && Math.abs(side) < 1.8) continue;   // (nobody starts inside it)
        const d = { car: { position: { set() {} }, rotation: { y: 0 }, userData: {} }, route: { ...route, cross: route.cross.map(c => ({ ...c })) }, s: Z.s1 + on, v: 0, done: false, len: 7.68, spec: LA_DRIVE, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
        laDrivePose(d); const y = d.car.rotation.y, c = Math.cos(y), s = Math.sin(y), a = d.len / 2 + front, x = d.pos.x + a * c + side * s, z = d.pos.z - a * s + side * c, k = -Math.sign(side);
        // (across in front of it, or into its side)
        const to = { x: x + k * s * 12, y: 0.15, z: z + k * c * 12 }, man = { root: { position: { x, y: 0.15, z, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: {}, visible: true }, pos: { x, y: 0.15, z }, path: [to], node: to, speed: 1.5, wait: 0, yaw: Math.atan2(to.x - x, to.z - z), crossOk: true, keep: 0, sideNow: 0, w: 0, mixer: { update() {} } };
        const sideOf = laWalkSide; laWalkSide = () => 0; W.nav = { nodes: [to] }; W.crowd = { people: [man], ready: true }; W.traffic.cars.push(d); const s0 = d.s; let into = false, n = 0, step = 0, was = { x, z };
        for (; n < 60 * 25; n++) { laDrive(W, d, 1 / 60); laCrowdTick(W, 1 / 60); const q = man.root.position, dx = q.x - d.pos.x, dz = q.z - d.pos.z, C = Math.cos(d.car.rotation.y), S = Math.sin(d.car.rotation.y); if (Math.abs(dx * C - dz * S) < d.len / 2 && Math.abs(dx * S + dz * C) < 1.45) into = true; step = Math.max(step, Math.hypot(q.x - was.x, q.z - was.z)); was = { x: q.x, z: q.z }; }
        laWalkSide = sideOf; W.traffic.cars.length = 0; W.crowd = { people: [] };
        out.push({ on, front, side, went: +(d.s - s0).toFixed(1), there: Math.hypot(man.root.position.x - to.x, man.root.position.z - to.z) < 0.5 || man.path.length === 0, into, step: +step.toFixed(3) });
      }
      return out;
    })()`);
    assert.ok(r.length > 100, `${r.length} meetings`);
    const bad = r.filter(q => !(q.went > 12 && q.there && !q.into && q.step < 0.06));
    assert.equal(bad.length, 0, `${bad.length} of ${r.length}: ` + JSON.stringify(bad.slice(0, 6)));
  });
  it('stops behind a car that waits just round the corner, not in it', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = [[-156, -146], [95.7, -146], [95.7, 41.2], [-156, 41.2]].map(([x, z]) => ({ x, z })), mid = { x: (P[0].x + P[1].x) / 2, z: (P[0].z + P[1].z) / 2 }, out = [];
      const route = laDriveLane(W, [mid, P[1], P[2], P[3], P[0], mid], false, false);
      W.signalNs = 'green'; W.signalEw = 'green';
      for (const Z of route.zones) for (const past of [-3, 0, 3, 6]) {
        const s1 = Z.s1 + past, o = laPathAt(route.path, s1, {}), q = laPathAt(route.path, s1 + 0.5, {});
        const mate = { car: { rotation: { y: Math.atan2(-(q.z - o.z), q.x - o.x) } }, pos: { x: o.x, z: o.z }, len: 7.68, v: 0 };
        const d = { car, route: { ...route, cross: route.cross.map(c => ({ ...c })) }, s: Z.s0 - 50, v: 12, done: false, len: 7.68, spec: LA_DRIVE, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
        W.traffic.cars.push(mate); for (let k = 0; k < 60 * 20; k++) laDrive(W, d, 1 / 60); W.traffic.cars.length = 0;
        out.push({ past, gap: s1 - d.s - 7.68, v: d.v });
      }
      return out;
    })()`);
    assert.ok(r.length >= 12, `${r.length} corners`);
    for (const q of r) assert.ok(q.gap > 0.8 && q.gap < 9 && q.v === 0, JSON.stringify(q));
  });
  it('keeps its distance from a car ahead going its way, not from one crossing its path', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER);
      const d = { car, route, s: 60, v: 20.8, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNs = 'red'; W.signalEw = 'green';
      const o = laPathAt(route.path, 60 + 20, {});
      const other = { car: { rotation: { y: 0 } }, pos: { x: o.x, z: o.z }, len: 7.68 };
      W.traffic.cars.push(other);
      laDrive(W, d, 1 / 60); const same = d.why;
      d.s = 60; d.v = 20.8; other.car.rotation.y = Math.PI / 2;   // heading north, across its lane
      laDrive(W, d, 1 / 60); const across = d.why;
      W.traffic.cars.length = 0;
      return { same, across };
    })()`);
    assert.equal(r.same, 'car ahead');
    assert.notEqual(r.across, 'car ahead');
  });
  it('corners are true arcs of 5.5 m, taken at no more than 3 m/s² sideways', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: -100 });
      const R = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), o = {};
      let minR = Infinity;
      R.zones.forEach(z => {
        // the circle through three points 2 units apart along the path
        for (let s = z.s0 + 2; s < z.s1 - 2; s += 0.25) {
          const a = laPathAt(R.path, s - 2, {}), b = laPathAt(R.path, s, {}), c = laPathAt(R.path, s + 2, {});
          const ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z), ca = Math.hypot(a.x - c.x, a.z - c.z);
          const area2 = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
          if (area2 > 1e-9) minR = Math.min(minR, ab * bc * ca / (2 * area2));
        }
      });
      return { minR, lat: LA_KUBER.vTurn * LA_KUBER.vTurn / minR / 1.6 };
    })()`);
    assert.ok(r.minR >= 8.8 * 0.97, `tightest radius ${(r.minR / 1.6).toFixed(2)} m`);
    assert.ok(r.lat <= 3.0, `${r.lat.toFixed(2)} m/s² sideways`);
  });
  it('waits for Kelo-1 on the zebra, on a green light', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNs = 'red'; W.signalEw = 'green';
      laTrip.inLA = true;
      indoorTrip.pos = { x: LA_ORIGIN.x + 95.7 - 12.9, y: 0.15, z: LA_ORIGIN.z + 41.2 + 2.8 };   // on the zebra, in its lane
      for (let k = 0; k < 60 * 40 && !d.done; k++) laDrive(W, d, 1 / 60);
      const stopped = { v: d.v, line: d.light.line, why: d.why };
      laTrip.inLA = false;
      return stopped;
    })()`);
    assert.equal(r.v, 0);
    assert.ok(r.line >= 0 && r.line < 0.1, JSON.stringify(r));
  });
  it('pulls out from the kerb only when the lane beside it is clear', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNs = 'red'; W.signalEw = 'green';
      // a car coming up behind in the lane, going the same way (east)
      const o = laPathAt(route.path, 0, {});
      const other = { car: { rotation: { y: 0 } }, pos: { x: o.x - 30, z: 41.2 + 2.8 }, len: 7.68, v: 20 };
      W.traffic.cars.push(other);
      laDrive(W, d, 1 / 60); const held = { v: d.v, why: d.why };
      W.traffic.cars.length = 0;
      for (let k = 0; k < 30; k++) laDrive(W, d, 1 / 60);
      return { held, after: d.v };
    })()`);
    assert.equal(r.held.v, 0);
    assert.equal(r.held.why, 'pulling out');
    assert.ok(r.after > 0);
  });
  it('comes from and goes to street ends at the edge of the map only, and never stops by a crossing', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      W.bounds = { minX: LA_ORIGIN.x - 416, maxX: LA_ORIGIN.x + 416, minZ: LA_ORIGIN.z - 310.3, maxZ: LA_ORIGIN.z + 310.8 };
      W.kuberNet = null;
      const ends = laKuberEnds(W).map(e => [Math.round(e.x), Math.round(e.z)]);
      // a door right by the Studio Way / Beachfront Boulevard crossing
      const sp = laKuberStreetSpot(W, { x: 100, z: 55 });
      return { ends, gap: Math.max(Math.abs(sp.x - 95.7), Math.abs(sp.z - 41.2)) };
    })()`);
    assert.equal(JSON.stringify(r.ends), JSON.stringify([[416, -146], [-156, 311], [96, 311], [258, 311]]));
    assert.ok(r.gap >= 26 - 1e-6, `${r.gap}`);
  });
  it('someone waiting up on the sidewalk by its door is not in its way', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), d = { car, route, s: 0, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNs = 'green'; W.signalEw = 'green';
      laTrip.inLA = true;
      // on the kerb just ahead of where it pulls over, as he waits for it
      const end = laPathAt(route.path, route.path.len, {});
      indoorTrip.pos = { x: LA_ORIGIN.x + end.x + 6, y: 0.15, z: LA_ORIGIN.z + 41.2 + 12.4 };
      for (let k = 0; k < 60 * 120 && !d.done; k++) laDrive(W, d, 1 / 60);
      laTrip.inLA = false;
      return { done: d.done };
    })()`);
    assert.equal(r.done, true);
  });
  it('the coupe fits him in its kerb-side bucket seat (his pose as measured in the game)', () => {
    const ctx = setup();
    loadScript(ctx, 'js/lamotors.js');
    const r = runInCtx(ctx, `({ S: LA_CAR_SPECS.coupe, K: LA_KUBER })`), S = r.S, K = r.K;
    // js/kelo-clips.js KP.coupe, measured in the game seated in the car (every vertex, in the car's frame): the top
    // of his antenna 1.517 units over the cushion, his soles 0.341 under it, 0.504 each side of the seat's middle at
    // most, his feet 1.02 ahead of his hips
    const top = 1.517, soles = 0.341, half = 0.504, feet = 1.02;
    // a real coupe: 4.8 x 1.92 x 1.45 m at 1.6 units a metre
    assert.ok(Math.abs(S.L / 1.6 - 4.8) < 0.01 && Math.abs(S.W / 1.6 - 1.92) < 0.01 && S.roof / 1.6 <= 1.45, 'coupe-sized');
    const headroom = S.roof - 0.1 - (K.seat.top + top);
    assert.ok(headroom >= 0.09 && headroom <= 0.2, `his head under the roof lining (${(headroom / 1.6).toFixed(3)} m)`);
    assert.ok(Math.abs(K.seat.top - soles - S.fl) < 0.04, 'his feet on the floor');
    assert.ok(K.seat.z + half <= S.W / 2 - 0.08 && K.seat.z - half >= 0.15, 'between the door and the console');
    assert.ok(K.seat.x + feet < 1.25 - 0.275, 'his feet clear of the dash');
    assert.ok(K.door.x0 < K.seat.x - half && K.door.x1 > K.seat.x + half, 'the door opening is wider than him');
    assert.ok(Math.abs(K.w - S.W) < 1e-9 && Math.abs(K.len - S.L) < 1e-9 && Math.abs(K.kerbOff - (11.6 - 0.48 - S.W / 2)) < 1e-6);
  });
  it('a crossing: sees a car coming into its box 1.5 s ahead; does not hold for one going its own way', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const c = { x: 0, z: 0 }, box = 12.1, mk = (x, z, ry, v) => ({ pos: { x, z }, v, car: { rotation: { y: ry } } });
      const d = {};
      // d heading +x (ax 1, az 0); a car on the cross street heading -z (ry = pi/2: forward (0, -1)), 20 units out at 10 units/s
      const coming = mk(0, 25, Math.PI / 2, 10), parked = mk(0, 25, Math.PI / 2, 0), sameWay = mk(0, 0, 0, 3), across = mk(0, 0, Math.PI / 2, 3);
      return { coming: laDriveInBox([coming], d, c, box, 1, 0), parked: laDriveInBox([parked], d, c, box, 1, 0),
        sameWay: laDriveInBox([sameWay], d, c, box, 1, 0), across: laDriveInBox([across], d, c, box, 1, 0) };
    })()`);
    assert.equal(r.coming, true, 'a car 1.5 s from the box');
    assert.equal(r.parked, false, 'a stopped car outside it');
    assert.equal(r.sameWay, false, 'the car ahead going its way');
    assert.equal(r.across, true, 'a car in it, crossing');
  });
  it('committed to going through, but held short of the line by a car in the box: waits for green after all', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), cx = route.cross[0];
      // it stands 2 units short of the line, having decided on amber to go on through; the light is red now
      const d = { car, route, s: cx.s - 1.0 - LA_KUBER.len / 2 - 2, v: 0, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      cx.decided = true; cx.committed = true; W.signalNs = 'green'; W.signalEw = 'red';
      // a car crossing stopped in the box holds it, then drives off
      const other = { pos: { x: cx.c.x, z: cx.c.z }, v: 0, len: 7.68, car: { rotation: { y: Math.PI / 2 } } };
      W.traffic.cars.push(other);
      for (let k = 0; k < 120; k++) laDrive(W, d, 1 / 60);
      W.traffic.cars.length = 0;
      let minLine = 1e9;
      for (let k = 0; k < 600; k++) { laDrive(W, d, 1 / 60); minLine = Math.min(minLine, cx.s - 1.0 - (d.s + LA_KUBER.len / 2)); }
      return { minLine, v: d.v };
    })()`);
    assert.ok(r.minLine >= -0.02, `never over the line on red (${r.minLine.toFixed(2)})`);
    assert.equal(r.v, 0);
  });
  it('committed on amber at speed, then held by a car stopped in the box: rests at the line and waits for green', () => {
    // (the reviewer's case: it comes to rest exactly at the line, then the light is red and the box clears)
    for (const L0 of [20, 25, 28, 30, 33]) {
      const ctx = setup();
      const r = runInCtx(ctx, `(() => {
        const P = laKuberStreetSpot(W, { x: 20, z: 60 }), E = laKuberStreetSpot(W, { x: 200, z: 60 });
        const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER), cx = route.cross[0];
        const d = { car, route, s: cx.s - 1.0 - LA_KUBER.len / 2 - ${L0}, v: LA_KUBER.vMax, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
        W.signalNs = cx.ns ? 'amber' : 'red'; W.signalEw = cx.ns ? 'red' : 'amber';
        laDrive(W, d, 1 / 60);
        const committed = cx.committed, lanePt = laPathAt(route.path, cx.s + 3, {});
        W.traffic.cars.push({ pos: { x: lanePt.x, z: lanePt.z }, v: 0, len: 7.68, car: { rotation: { y: Math.PI / 2 } } });
        if (cx.ns) W.signalNs = 'red'; else W.signalEw = 'red';
        for (let k = 0; k < 600 && d.v > 0; k++) laDrive(W, d, 1 / 60);
        const restLine = cx.s - 1.0 - (d.s + LA_KUBER.len / 2);
        for (let j = 0; j < 30; j++) laDrive(W, d, 1 / 60);
        W.traffic.cars.length = 0;
        let minLine = 1e9;
        for (let j = 0; j < 600; j++) { laDrive(W, d, 1 / 60); minLine = Math.min(minLine, cx.s - 1.0 - (d.s + LA_KUBER.len / 2)); }
        return { committed, restLine, minLine };
      })()`);
      // (from 20 units at 13 m/s it cannot stop short even as hard as it can: it is in the crossing, and clears it)
      if (L0 >= 25) assert.ok(r.restLine >= -0.5, `from ${L0} units: comes to rest at the line (${r.restLine.toFixed(2)})`);
      if (r.restLine >= -0.5) assert.ok(r.minLine >= -0.6, `from ${L0} units: never on into the crossing on red (${r.minLine.toFixed(2)})`);
    }
  });
  it('a crossing: oncoming traffic going straight is not in its way, unless one of them turns left', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const c = { x: 0, z: 0 }, box = 12.1, d = {};
      // d heading +x; oncoming heading -x (ry = pi) in the box, at 4 units/s
      const on = { pos: { x: 3, z: -3 }, v: 4, car: { rotation: { y: Math.PI } } }, onLeft = { ...on, signal: 'left' };
      return { straight: laDriveInBox([on], d, c, box, 1, 0, 1, null), dLeft: laDriveInBox([on], d, c, box, 1, 0, 1, 'left'), oLeft: laDriveInBox([onLeft], d, c, box, 1, 0, 1, null),
        // a car turning out of the box ahead of it, leaving at 6 units/s: gone before d gets there in 3 s
        leaving: laDriveInBox([{ pos: { x: 2, z: -8 }, v: 6, car: { rotation: { y: Math.PI / 2 } } }], d, c, box, 1, 0, 3, null),
        stopped: laDriveInBox([{ pos: { x: 2, z: -8 }, v: 0, car: { rotation: { y: Math.PI / 2 } } }], d, c, box, 1, 0, 3, null),
        // going straight on along z = -2.8 (its lane): a car still in the box's far half, leaving, is not in its way;
        // one stopped across its lane is
        farHalf: laDriveInBox([{ pos: { x: 3.6, z: 8 }, v: 6.4, car: { rotation: { y: -1.15 } } }], d, c, box, 1, 0, 0.5, null, { x: -20, z: -2.8 }),
        // turning right (heading +x, leaving heading -z): a car already heading out -z is the car ahead after the turn
        outSameWay: laDriveInBox([{ pos: { x: 3, z: -6 }, v: 6.4, car: { rotation: { y: Math.PI / 2 } } }], d, c, box, 1, 0, 0.5, 'right', { x: -20, z: -2.8 }, 0, -1),
        inLane: laDriveInBox([{ pos: { x: 3, z: -2 }, v: 0, car: { rotation: { y: Math.PI / 2 } } }], d, c, box, 1, 0, 0.5, null, { x: -20, z: -2.8 }) };
    })()`);
    assert.equal(r.straight, false, 'both straight on');
    assert.equal(r.dLeft, true, 'it turns left across them');
    assert.equal(r.oLeft, true, 'they turn left across it');
    assert.equal(r.leaving, false, 'a car leaving the box before it gets there');
    assert.equal(r.stopped, true, 'a car stopped in the box');
    assert.equal(r.farHalf, false, 'a car leaving across the far half of the box, not its lane');
    assert.equal(r.inLane, true, 'a car stopped across its lane');
    assert.equal(r.outSameWay, false, 'turning: a car leaving the way it turns is the car ahead');
  });
  it('a stopped car ahead comes into view far enough off to slow for it gently', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const P = laKuberStreetSpot(W, { x: -250, z: 60 }), E = laKuberStreetSpot(W, { x: 0, z: 60 });
      const route = laDriveLane(W, laKuberRoute(W, P, E), true, true, LA_KUBER);
      route.cross.length = 0;
      const d = { car, route, s: 0, v: LA_KUBER.vMax, done: false, len: LA_KUBER.len, spec: LA_KUBER, rig: car.userData.kuber, pos: { x: 0, z: 0 }, light: { on: false } };
      const at = laPathAt(route.path, 160, {}), stopped = { pos: { x: at.x, z: at.z }, v: 0, len: 7.68, car: { rotation: { y: 0 } } };
      W.traffic.cars.push(stopped);
      let maxB = 0, firstSeen = null;
      for (let k = 0; k < 60 * 30; k++) {
        const v0 = d.v; laDrive(W, d, 1 / 60);
        if (d.why === 'car ahead' && firstSeen === null) firstSeen = 160 - d.s;
        if (v0 > 0.3) maxB = Math.max(maxB, (v0 - d.v) * 60);
      }
      return { maxB, firstSeen, gap: 160 - d.s - LA_KUBER.len / 2 - 7.68 / 2 };
    })()`);
    assert.ok(r.firstSeen >= 100, `seen ${r.firstSeen && r.firstSeen.toFixed(1)} units off`);
    assert.ok(r.maxB <= 4.8 * 1.05, `slows at no more than 3 m/s² (${(r.maxB / 1.6).toFixed(2)} m/s²)`);
    assert.ok(Math.abs(r.gap - 2.5) < 0.3, `stops 1.6 m behind it (${r.gap.toFixed(2)} units)`);
  });
  it('his day starts where he came out: the station door, or the foot of the footbridge tower', async () => {
    const ctx = setup();
    const at = async (over) => runInCtx(ctx, `(async () => { laTrip.phase = 'home'; laTrip.overBridge = ${over}; laLifeNow.running = false; await laLife(); return laLifeNow.at; })()`);
    assert.equal(await at(true), 'stationBridge');
    assert.equal(await at(false), 'station');
  });
  it('people on foot cross with the green going their way, never on amber or red', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      // across Studio Way (north-south) on the crossing's north side, walking east; and across Beachfront Boulevard
      // (east-west) on its west side, walking south; and a walk along a sidewalk
      const ew = [95.7 - 14, 41.2 - 13, 95.7 + 14, 41.2 - 13], ns = [95.7 - 13, 41.2 - 14, 95.7 - 13, 41.2 + 14], along = [60, 41.2 - 15, 75, 41.2 - 15];
      const ok = (seg, a, b) => { W.signalNs = a; W.signalEw = b; return laWalkSignalOk(W, ...seg); };
      return { ewGreen: ok(ew, 'red', 'green'), ewAmber: ok(ew, 'red', 'amber'), ewRed: ok(ew, 'green', 'red'),
        nsGreen: ok(ns, 'green', 'red'), nsRed: ok(ns, 'red', 'green'), along: ok(along, 'red', 'red') };
    })()`);
    assert.equal(JSON.stringify(r), JSON.stringify({ ewGreen: true, ewAmber: false, ewRed: false, nsGreen: true, nsRed: false, along: true }));
  });
  it('background traffic: round and round its loop, stopping at the line on red every time', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      // a loop round the block between Beachfront Boulevard, Station Street, Ocean Avenue and Studio Way
      const P = [{ x: 95.7, z: 41.2 }, { x: 257.9, z: 41.2 }, { x: 257.9, z: 190.9 }, { x: 95.7, z: 190.9 }], mid = { x: 176.8, z: 41.2 };
      const route = laDriveLane(W, [mid, P[1], P[2], P[3], P[0], P[1], P[2], P[3], P[0], mid], false, false);
      route.lapLen = route.path.len / 2;
      const d = { car, rig: car.userData.kuber, spec: LA_DRIVE, len: 7.68, route, s: 0, v: 0, pos: { x: 0, z: 0 }, light: { on: false } };
      W.signalNs = 'red'; W.signalEw = 'red';
      let laps = 0, prevS = 0, stops = [], maxV = 0, lefts = 0, rights = 0, sig = '';
      for (let k = 0; k < 60 * 400 && laps < 2; k++) {
        laDrive(W, d, 1 / 60);
        if (d.s < prevS) laps++;
        prevS = d.s; maxV = Math.max(maxV, d.v);
        if (d.signal !== sig) { if (d.signal === 'left') lefts++; if (d.signal === 'right') rights++; sig = d.signal; }
        if (d.v === 0 && d.light.on && d.light.hold) {
          stops.push(+d.light.line.toFixed(3));
          // the light turns green; it goes on
          W.signalNs = 'green'; W.signalEw = 'green';
          for (let j = 0; j < 60 * 3; j++) laDrive(W, d, 1 / 60);
          W.signalNs = 'red'; W.signalEw = 'red';
        }
      }
      return { laps, stops, maxV, lefts, rights };
    })()`);
    assert.equal(r.laps, 2);
    assert.equal(r.stops.length, 8, 'four crossings a lap, twice');
    assert.ok(r.stops.every(x => Math.abs(x) < 0.05), JSON.stringify(r.stops));
    assert.ok(r.maxV <= 20.8 + 1e-6);
    assert.ok(r.rights >= 8 && r.lefts === 0, 'four right turns a lap, indicated');
  });
});

// The LA train runs at real speeds (js/latrip.js laRunPlan): 1.0 m/s² away and braking, 32.5 m/s on the line
describe('LA train: speed profile', () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_BUILDERS = []; function laOnReady() {}`);
  loadScript(ctx, 'js/latrip.js');
  const check = (D, profile) => runInCtx(ctx, `(() => {
    const P = laRunPlan(${D}, '${profile}'), n = 4000, dt = P.T / n;
    let maxV = 0, maxA = 0, prevV = null, v0 = null, vEnd = 0;
    for (let i = 1; i <= n; i++) {
      const v = (P.at(i * dt) - P.at((i - 1) * dt)) / dt;
      if (v0 === null) v0 = v;
      if (prevV !== null) maxA = Math.max(maxA, Math.abs(v - prevV) / dt);
      maxV = Math.max(maxV, v); prevV = v; vEnd = v;
    }
    return { T: P.T, end: P.at(P.T), maxV, maxA, v0, vEnd };
  })()`);
  it('arrives at line speed or less and brakes at 1 m/s² to a stand at the platform', () => {
    for (const D of [260, 2000]) {
      const r = check(D, 'stop');
      assert.ok(Math.abs(r.end - D) < 1e-6);
      assert.ok(r.maxV <= 52 + 0.05 && r.maxA <= 1.6 + 0.01 && r.vEnd < 0.1, JSON.stringify(r));
    }
  });
  it('sets off from a stand at 1 m/s² up to line speed', () => {
    for (const D of [300, 2000]) {
      const r = check(D, 'go');
      assert.ok(Math.abs(r.end - D) < 1e-6);
      assert.ok(r.v0 < 0.1 && r.maxV <= 52 + 0.05 && r.maxA <= 1.6 + 0.01, JSON.stringify(r));
    }
  });
});

// The station footbridge (js/labridge.js): real steps, clear width and clearance, a continuous way over it
describe('LA station footbridge', () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_U = 1.6, LA_K = 0.416, LA_BUILDERS = [];
    function laSheet(px, py) { return { x: (px - 1000) * LA_K, z: (py - 746) * LA_K }; }`);
  loadScript(ctx, 'js/labridge.js');
  const r = runInCtx(ctx, `(() => {
    const hall = { x0: laSheet(1668, 0).x, x1: laSheet(1762, 0).x, z0: laSheet(0, 1000).z, z1: laSheet(0, 1110).z };
    const B = laBridgePlan(hall, 0.3), up = B.up;
    let maxGap = 0, maxRiseStep = 0, ups = 0, downs = 0;
    for (let i = 1; i < up.length; i++) {
      maxGap = Math.max(maxGap, Math.hypot(up[i].x - up[i - 1].x, up[i].z - up[i - 1].z));
      const dy = up[i].y - up[i - 1].y; if (dy > 1e-6) ups++; if (dy < -1e-6) downs++;
      maxRiseStep = Math.max(maxRiseStep, Math.abs(dy));
    }
    return { riseA: B.riseA / LA_U, rise2: B.S2.rise / LA_U, tread: B.tread / LA_U, stairW: B.stairW / LA_U, clear: B.clearUnder / LA_U,
      width: (B.deck.z1 - B.deck.z0 - 0.2) / LA_U, maxRiseStep: maxRiseStep / LA_U, ups, downs, start: up[0], end: up[up.length - 1], Yd: B.Yd,
      overStreet: B.deck.x0 < B.sx - LA_ROAD_HALF && B.deck.x1 > B.sx + LA_ROAD_HALF, endInHall: up[up.length - 1].x > hall.x0 && up[up.length - 1].x < hall.x1,
      glass: (() => {
        // the tower's glass (as js/labridge.js builds it): where each piece of the walk crosses a wall's plane, is it
        // in an opening? (west and south walls: none; east: only where the deck joins, above its beam; north: the
        // door at the foot of flight A, x0 to x0 + 2, and everything below 3.6)
        const T = B.T, D = B.deck, dz0 = Math.max(T.zLand0, D.z0), dz1 = Math.min(T.zTop1, D.z1), hits = [];
        for (let i = 1; i < up.length; i++) {
          const a = up[i - 1], b = up[i];
          const at = (k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k });
          [[T.x0 - 0.05, 'x', 'west'], [T.x1 + 0.05, 'x', 'east'], [T.zLand0 - 0.05, 'z', 'south'], [T.zTop1 + 0.05, 'z', 'north']].forEach(([w, ax, name]) => {
            const ka = a[ax] - w, kb = b[ax] - w; if (ka * kb >= 0) return;
            const p = at(ka / (ka - kb));
            const inWall = ax === 'x' ? p.z > T.zLand0 && p.z < T.zTop1 : p.x > T.x0 && p.x < T.x1;
            if (!inWall) return;
            const open = name === 'east' ? (p.z > dz0 && p.z < dz1 && p.y > B.Yd - D.depth - 0.05) : name === 'north' ? (p.x < T.x0 + 2.0 || p.y < 3.6) : false;
            if (!open) hits.push(name + ' ' + i);
          });
        }
        return hits;
      })(),
      // where it starts (the place he walks to along the sidewalk): outside the tower, on its sidewalk (east) side
      startOutside: up[0].x > B.T.x1 + 0.3 };
  })()`);
  it('has real stairs: risers 0.18 m or less, treads 0.28 m, 1.2 m wide', () => {
    assert.ok(r.riseA <= 0.18 && r.rise2 <= 0.18, JSON.stringify(r));
    assert.ok(Math.abs(r.tread - 0.28) < 1e-9 && Math.abs(r.stairW - 1.2) < 1e-9);
  });
  it('crosses Station Street 5.25 m clear above it, 3.2 m wide between its glass', () => {
    assert.ok(r.overStreet);
    assert.ok(r.clear >= 5.1, `${r.clear} m`);
    assert.ok(r.width >= 3.0, `${r.width} m`);
  });
  it('is one walk from the plaza to the hall floor: up the tower, over, down into the hall, a step at a time', () => {
    assert.ok(r.maxRiseStep <= 0.18 + 1e-9, `${r.maxRiseStep} m in one step`);
    assert.equal(r.ups, 32);
    assert.equal(r.downs, 31);
    assert.ok(Math.abs(r.start.y - 0.15) < 1e-9 && Math.abs(r.end.y - 0.3) < 1e-9 && r.endInHall);
  });
  it("never walks through the tower's glass: in at its door, out on to the deck where it joins", () => {
    assert.equal(JSON.stringify(r.glass), '[]');
    assert.ok(r.startOutside, 'it starts on the sidewalk outside the tower, not inside its glass');
  });
});


// The far end of the pier (js/lapier.js, sheet L-102)
describe('LA pier: the walk out to the observation deck', () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_U = 1.6, LA_SEA_Y = -0.7, LA_BUILDERS = []; var LA_ACTIVITIES = [];`);
  loadScript(ctx, 'js/lapier.js');
  const r = runInCtx(ctx, `(() => {
    const pier = { Y: 1.0, sq: { a: { x: -391.04, z: -54.5 }, b: { x: -341.12, z: 37.0 } }, extZ: { z0: -43.7, z1: -37.3 } };
    const P = laPierEndPlan(pier), pv = P.pav;
    // does any leg of his way out cross the pavilion (with 0.4 units to spare)?
    let hits = 0;
    const pts = [{ x: -360, z: 0 }].concat(P.out);
    for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 100; k++) {
      const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / 100, z = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k / 100;
      if (x > pv.x0 - 0.4 && x < pv.x1 + 0.4 && z > pv.z0 - 0.4 && z < pv.z1 + 0.4) hits++;
    }
    return { walkLen: (P.walk.x1 - P.walk.x0) / LA_U, walkW: (P.walk.z1 - P.walk.z0) / LA_U, deck: [(P.deck.x1 - P.deck.x0) / LA_U, (P.deck.z1 - P.deck.z0) / LA_U],
      rise: P.stair.rise / LA_U, tread: P.stair.tread / LA_U, landAboveSea: (P.stair.yl - LA_SEA_Y) / LA_U, hits };
  })()`);
  it('runs 37.5 m out, 4 m wide, to a 16 x 14 m deck', () => {
    assert.equal(r.walkLen, 37.5);
    assert.ok(Math.abs(r.walkW - 4) < 1e-9);
    assert.equal(JSON.stringify(r.deck), JSON.stringify([16.25, 13.75]));
  });
  it('has real stairs down to a landing just above the sea', () => {
    assert.ok(r.rise <= 0.18 && Math.abs(r.tread - 0.28) < 1e-9 && r.landAboveSea > 0.25 && r.landAboveSea < 0.35, JSON.stringify(r));
  });
  it('his way out to the binoculars goes round the carousel pavilion, not through it', () => {
    assert.equal(r.hits, 0);
  });
});

// The LA loader (js/laloader.js) loading the files one by one (unbundled dev serve): laOnReady callbacks
// (lastore.js's initLaStoreUI reads laState from latrip.js) must not run until every file has run.
describe('LA loader: ready callbacks wait for every LA file', () => {
  it('a callback queued by an early file runs only after the last file has loaded', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `function perfEvery() {} state.unlockedFeatures = { laExpansion: true };`);
    // (js/lawallet.js, with laOnReady, is in the main bundle: it has run before LA is asked for)
    loadScript(ctx, 'js/lawallet.js');
    const appended = [];
    runInCtx(ctx, 'document').body.appendChild = s => { appended.push(s); return s; };
    loadScript(ctx, 'js/laloader.js');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const loading = runInCtx(ctx, 'ensureLaLoaded()');
    const ran = [];
    ctx.__ran = ran;
    // each file "runs" on its onload: the 2nd file (lastore.js) queues a callback that needs latrip.js's laState
    // as many files as js/laloader.js lists
    const n = (require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'laloader.js'), 'utf8').match(/'\.\/js\/la\w+\.js'/g) || []).length;
    assert.ok(n >= 18, 'loader lists ' + n + ' files');
    for (let i = 0; i < n; i++) {
      await wait(5);
      const s = appended[i];
      assert.ok(s, 'file ' + i + ' was requested');
      if (/lastore\.js$/.test(s.src)) runInCtx(ctx, `laOnReady(() => __ran.push(typeof laState === 'function'))`);
      if (/latrip\.js$/.test(s.src)) runInCtx(ctx, `globalThis.laState = () => ({})`);
      s.onload();
      await wait(5);
      if (i < n - 1) assert.equal(ran.length, 0, 'nothing ran before the last file (after ' + s.src + ')');
    }
    await loading;
    await wait(10);
    assert.deepEqual(ran, [true]);
    assert.equal(runInCtx(ctx, 'laReadyGate.open'), true);
  });
});

// The LA loader's locked panel (js/laloader.js): "Unlock for testing" only while the owner's dev unlock is on
describe('LA loader: unlock for testing follows the dev unlock setting', () => {
  const make = async (dev) => {
    const ctx = createGameContext([]);
    runInCtx(ctx, `var KELO_DEV_UNLOCK = ${dev}; var __unlocked = 0; function laSetUnlocked() { __unlocked++; }`);
    const doc = runInCtx(ctx, 'document');
    const sec = doc.createElement('section'), body = doc.createElement('div');
    doc._elementsById.set('laStoreSection', sec); doc._elementsById.set('laStoreBody', body);
    const appended = [];
    doc.body.appendChild = s => { appended.push(s); return s; };
    loadScript(ctx, 'js/laloader.js');
    await new Promise(r => setTimeout(r, 20));
    const btn = { disabled: false, hasAttribute: a => a === 'data-la-test-unlock' };
    sec.dispatchEvent({ type: 'click', target: { closest: () => btn } });
    await new Promise(r => setTimeout(r, 20));
    return { html: body.innerHTML, unlocked: runInCtx(ctx, '__unlocked'), loading: appended.length };
  };
  it('dev unlock off: no button, and a click on one does nothing', async () => {
    const r = await make(false);
    assert.ok(!/data-la-test-unlock/.test(r.html), 'no Unlock for testing button');
    assert.ok(/data-la-buy/.test(r.html), 'Buy is still there');
    assert.equal(r.unlocked, 0);
    assert.equal(r.loading, 0, 'nothing loaded');
  });
  it('dev unlock on: the button is there', async () => {
    const r = await make(true);
    assert.ok(/data-la-test-unlock/.test(r.html));
  });
});

// The boulevards' planted medians (js/laboulevard.js, sheet L-102)
// (the real modules together, as the LA bundle has them: the streets, promenade and lots from their own plans)
function laRealCtx() {
  const ctx = createGameContext([]);
  runInCtx(ctx, 'var LA_ACTIVITIES = [], LA_U = 1.6;');
  for (const f of ['lamap', 'lacity', 'lamotors', 'laboulevard']) loadScript(ctx, `js/${f}.js`);
  return ctx;
}
describe('LA boulevards: planted medians', () => {
  const ctx = laRealCtx();
  const r = runInCtx(ctx, `(() => {
    const S = laStreetsPlan(), crossings = S.crossings;
    const plan = laMedianPlan({ streets: S });
    const nearest = plan.map(p => Math.min(...crossings.filter(c => Math.abs(c.z - p.z) < 1).map(c => Math.min(Math.abs(c.x - p.x0), Math.abs(c.x - p.x1)))));
    const widest = Math.max(...Object.values(LA_CAR_SPECS).map(s => s.W)) / 2;
    return { n: plan.length, zs: [...new Set(plan.map(p => p.z))], wantZ: S.hs.filter(h => h.name === 'Beachfront Boulevard' || h.name === 'Ocean Avenue').map(h => h.z), minGap: Math.min(...nearest), clear: LA_LANE_INNER - widest - LA_MEDIAN.half, width: LA_MEDIAN.half * 2 / 1.6 };
  })()`);
  it('runs down Beachfront Boulevard and Ocean Avenue only, in pieces between the crossings', () => {
    assert.equal(r.n, 6);
    assert.equal(JSON.stringify(r.zs), JSON.stringify(r.wantZ));
  });
  it('stops short of every crossing: its box, the zebras, a metre more', () => {
    assert.ok(r.minGap >= 11.6 + 6.4 + 1.0 - 1e-9, `${r.minGap}`);
  });
  it('is a real narrow median (1.19 m) the widest car passes clear of in its lane', () => {
    assert.ok(Math.abs(r.width - 1.1875) < 1e-9);
    assert.ok(r.clear >= 0.2, `${(r.clear / 1.6).toFixed(2)} m`);
  });
});

// The bike path on the beach promenade (js/laboulevard.js, L-102 / A-105)
describe('LA promenade: bike path', () => {
  const ctx = laRealCtx();
  const r = runInCtx(ctx, `(() => { const pr = laPromenadePlan(), B = laBikePathPlan(pr); return { B, pr, walkX: (pr.x0 + pr.x1) / 2 }; })()`);
  it('is 3 m wide down the landward side of the 7 m promenade, leaving 3.8 m to walk', () => {
    assert.ok(Math.abs((r.B.x1 - r.B.x0) / 1.6 - 3.0) < 1e-9);
    assert.ok(r.B.x1 <= r.pr.x1 && (r.B.x0 - r.pr.x0) / 1.6 >= 3.8 - 1e-9, `${((r.B.x0 - r.pr.x0) / 1.6).toFixed(2)} m`);
    assert.ok(r.walkX < r.B.x0, 'the walking line down the promenade is off it');
  });
  it('riding on the right: north in the east lane, south in the west', () => {
    assert.ok(r.B.laneN > r.B.mid && r.B.laneS < r.B.mid);
  });
});

// Beach parking at the south end (js/laboulevard.js, L-102)
describe('LA beach parking', () => {
  const ctx = laRealCtx();
  const r = runInCtx(ctx, `(() => { const P = laBeachParkingPlan(), oa = laStreetsPlan().hs.find(h => h.name === 'Ocean Avenue'), shops = LA_LOTS.find(l => l.key === 'beachShopsS');
    return { P, n: P.stalls.length, oaSouthWalk: oa.z + LA_ROAD_HALF + LA_WALK_W, prX1: laPromenadePlan().x1, shopsX0: laSheet(shops.r[0], 0).x }; })()`);
  it('has real stalls (2.7 x 5.5 m) on 7.3 m aisles, about fifty of them', () => {
    assert.ok(Math.abs(r.P.stallW / 1.6 - 2.7) < 1e-9 && Math.abs(r.P.stallD / 1.6 - 5.5) < 1e-9);
    assert.ok(Math.abs((r.P.aisles[0].x1 - r.P.aisles[0].x0) / 1.6 - 7.3125) < 1e-9);
    assert.ok(r.n >= 40 && r.n <= 70, `${r.n}`);
  });
  it('fits south of Ocean Avenue between the promenade and the south beach shops', () => {
    assert.ok(r.P.a.z >= r.oaSouthWalk, 'off the sidewalk');
    assert.ok(r.P.a.x >= r.prX1 && r.P.b.x <= r.shopsX0, 'between the promenade and the shops');
    assert.ok(r.P.x1 <= r.P.b.x, 'its rows inside it');
    assert.ok(r.P.stalls.every(s => s.z + r.P.stallW / 2 <= r.P.loop.z0 + 1e-9), 'the turning loop clear');
  });
});

// The L-102 coast (option B): the diagonal waterline (js/lamap.js), the pier turned 16 degrees north of west and the
// beach promenade along the sand (js/lacoast.js)
describe('LA coast per L-102', () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ACTIVITIES = [], LA_U = 1.6;
    var indoorTrip = { pos: { x: 0, y: 0, z: 0 } }, laTrip = {}, KELO_LEG_Y = 1.04, KELO_THIGH_R = 0.1, LA_ORIGIN = { x: 12000, z: 0 };
    function laOnReady() {}`);
  loadScript(ctx, 'js/lamap.js');
  loadScript(ctx, 'js/lacoast.js');
  const r = runInCtx(ctx, `(() => {
    const m = px => px * LA_K / 1.6;
    // the pier's line: its walkway's middle, from the land end out west, on the map
    const a = laPierPt({ x: laSheet(298, 745).x, z: laSheet(298, 745).z }), b = laPierPt({ x: laSheet(60, 745).x, z: laSheet(60, 745).z });
    const pierBearing = Math.atan2(-(b.z - a.z), -(b.x - a.x)) * 180 / Math.PI;   // (north of west, degrees)
    const shoreAngle = Math.atan2(laShorePx(380) - laShorePx(1380), 1000) * 180 / Math.PI;   // (west of south, going south)
    const BW = laBeachWalkPlan(), onPier = BW.runs.some(rr => rr.some(q => laNearPier(q.x, q.z, 0))) || BW.links.some(l => l.some(q => laNearPier(q.x, q.z, 0)));
    const farEnd = laPierPt(laSheet(60, 745));
    const R = laPierRampPlan(), h0 = laPierPt(laSheet(298, 715)), h1 = laPierPt(laSheet(298, 775));
    const ramp = { headOk: Math.hypot(R.head[0].x - h0.x, R.head[0].z - h0.z) < 1e-9 && Math.hypot(R.head[1].x - h1.x, R.head[1].z - h1.z) < 1e-9,
      footOnEdge: R.foot.every(f => Math.abs(f.x - laSheet(318, 0).x) < 1e-9), square: Math.abs(R.foot[0].z - R.head[0].z) < 1e-9 && Math.abs(R.foot[1].z - R.head[1].z) < 1e-9,
      slope: (R.yTop - R.yFoot) / Math.min(R.foot[0].x - R.head[0].x, R.foot[1].x - R.head[1].x) };
    return { ramp, pierBearing, shoreAngle, north: m(LA_PLAN.sandEnd - laShorePx(380)), atPier: m(LA_PLAN.sandEnd - laShorePx(745)), south: m(LA_PLAN.sandEnd - laShorePx(1493)),
      runs: BW.runs.length, links: BW.links.length, onPier, farEndInSea: farEnd.x < laBeachEdge(farEnd.z) - 10, ground: [laGroundLocal(laSheet(LA_PLAN.sandEnd - 1, 1000).x, laSheet(0, 1000).z), laGroundLocal(laBeachEdge(laSheet(0, 1000).z) + 0.01, laSheet(0, 1000).z)] };
  })()`);
  it('the waterline bears 22 degrees west of south from the promenade north end: the sand 19 m wide there, 55 m at the pier', () => {
    assert.ok(Math.abs(r.shoreAngle - 22) < 0.01, `${r.shoreAngle}`);
    assert.ok(Math.abs(r.north - 19.5) < 0.1 && r.atPier > 50 && r.south > 120, JSON.stringify(r));
    assert.ok(Math.abs(r.ground[0]) < 0.05 && Math.abs(r.ground[1] + 0.7) < 0.02, 'the sand falls from the top to the water, 0.7');
  });
  it('the pier runs out 16 degrees north of west, its far end well out at sea', () => {
    assert.ok(Math.abs(r.pierBearing - 16) < 1e-6, `${r.pierBearing}`);
    assert.ok(r.farEndInSea);
  });
  it("the ramp up to the turned pier meets the walkway at its head and the promenade's edge square at its foot", () => {
    assert.ok(r.ramp.headOk && r.ramp.footOnEdge && r.ramp.square, JSON.stringify(r.ramp));
    assert.ok(r.ramp.slope <= 1 / 12 + 1e-9, `no steeper than 1 in 12 (${r.ramp.slope.toFixed(3)})`);
  });
  it('the beach promenade runs along the sand either side of the pier, with paths up to the top, never on the pier', () => {
    assert.equal(r.runs, 2);
    assert.ok(r.links >= 3, `${r.links}`);
    assert.equal(r.onPier, false);
  });
});
