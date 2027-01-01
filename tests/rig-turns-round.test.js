'use strict';
// BUG-753: the low-loader with no loop to turn on turns round as a lorry driver does, back and on again. js/lowloader.js articWayJob goal.shunt, articShunt
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const RIG = `const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader', x: 0, z: 0, rotY: 0 }, U = { llArtic: 0 }; vehicleMeshes.rig = { userData: U }; worldObstacles.length = 0; drvRoads = () => null;`;
// a street 24 u wide along x, shut at x 60, with a side street 24 u wide going north at x 0; it stands nose to the shut end and is to leave westward
const YARD = `const room = (x, z) => ((Math.abs(z) < 12 && x < 60) || (Math.abs(x) < 12 && z > -90 && z < 12) ? 2 : 0), from = { x: 45, z: 0, h: Math.PI / 2 }, goal = { x: -80, z: 0, h: -Math.PI / 2 };
  const plan = more => { const j = articWayJob(V, LL_ARTIC, from, { ...goal, ...more }, [goal], room); let q; do { q = j.next(); } while (!q.done); return q.value; };`;
const ask = body => { const { run } = loadBundle(); return Promise.resolve(run(`(async () => { ${RIG} ${YARD} ${body} })()`)).then(r => JSON.parse(JSON.stringify(r))); };
describe('no loop to turn on', () => {
  it('forward only there is no way; back and on there is', async () => {
    const r = await ask(`const a = plan({}), w = plan({ shunt: true }), e = w.dense[w.dense.length - 1]; return [a.length, w.length, Math.hypot(e.x + 80, e.z), Math.abs(Math.sin((e.h - goal.h) / 2)), w.before.some(p => p.back)];`);
    assert.equal(r[0], 0); assert.ok(r[1] > 0); assert.ok(r[2] < 1, `${r[2]} u off`); assert.ok(r[3] < 0.05); assert.equal(r[4], true);
  });
  it('no jump anywhere, tractor or trailer, the trailer never folded too far nor off its drawbar, and never sideways', async () => {
    const r = await ask(`const w = plan({ shunt: true }), P = [...w.before, ...w.dense], B = articBody(V, from); let step = 0, axle = 0, bar = 0, fold = 0, slip = 0;
      P.forEach((p, i) => { const kx = p.x + Math.sin(p.h) * B.kp, kz = p.z + Math.cos(p.h) * B.kp, L = Math.hypot(kx - p.ax, kz - p.az), ux = (kx - p.ax) / L, uz = (kz - p.az) / L; bar = Math.max(bar, Math.abs(L - B.Lt)); fold = Math.max(fold, Math.acos(Math.min(1, ux * Math.sin(p.h) + uz * Math.cos(p.h))));
        if (!i) return; const a = P[i - 1], dx = p.ax - a.ax, dz = p.az - a.az; step = Math.max(step, Math.hypot(p.x - a.x, p.z - a.z)); axle = Math.max(axle, Math.hypot(dx, dz)); slip = Math.max(slip, Math.abs(dx * uz - dz * ux)); });
      const j = w.before[w.before.length - 1]; return [step, axle, bar, fold, slip, Math.hypot(j.x - w.dense[0].x, j.z - w.dense[0].z)];`);
    assert.ok(r[0] < 1.5 && r[1] < 1.5, `steps ${r}`); assert.ok(r[2] < 0.01); assert.ok(r[3] <= 1.05); assert.ok(r[4] < 0.06, `sideways ${r[4]}`); assert.ok(r[5] < 1.05);
  });
  it('no part of it where there is no room, on any leg', async () => {
    const r = await ask(`const w = plan({ shunt: true }), B = articBody(V, from); let out = 0; for (const p of [...w.before, ...w.dense]) { const s = articOn(B, room, p.x, p.z, p.h, p.ax, p.az); if (!s.room) out++; } return out;`);
    assert.equal(r, 0);
  });
  it('driven leg by leg: it ends where the last leg on begins, slow at the ends, and lets the trailer go again', async () => {
    const r = await ask(`const w = plan({ shunt: true }), seen = []; state.riding = 'rig'; tripReverse = async (v, to, s, own, way) => { let v0 = 0, top = 0, p = way.at(0); const a0 = p; for (let i = 1; i <= 400; i++) { const q = way.at(i / 400), d = Math.hypot(q.x - p.x, q.z - p.z) / (way.ms / 400000); if (i === 1) v0 = d; top = Math.max(top, d); p = q; way.each(q); } seen.push([v0, top, a0.x, a0.z, p.x, p.z]); return true; };
      const ok = await articShunt(V, w.before), e = w.before[w.before.length - 1], l = seen[seen.length - 1]; let gap = 0; for (let i = 1; i < seen.length; i++) gap = Math.max(gap, Math.hypot(seen[i][2] - seen[i - 1][4], seen[i][3] - seen[i - 1][5]));
      return [ok, seen.length, Math.hypot(l[4] - e.x, l[5] - e.z), gap, Math.max(...seen.map(q => q[0])), Math.max(...seen.map(q => q[1])), 'llBack' in U];`);
    assert.equal(r[0], true); assert.ok(r[1] >= 1); assert.ok(r[2] < 0.01 && r[3] < 0.01); assert.ok(r[4] < 0.2, `sets off at ${r[4]}`); assert.ok(r[5] < 1.5, `top ${r[5]}`); assert.equal(r[6], false);
  });
});
describe('far off, to a pose it only gets into back and on', () => {
  // a long street to a yard 60 u deep; it is to stand in the yard's far corner, facing back the way it came
  it('it drives to near it first, where it can turn in from, and plans again there', async () => {
    const { run } = loadBundle(), r = JSON.parse(JSON.stringify(await run(`(async () => { ${RIG} const room = (x, z) => ((Math.abs(z) < 9 && x > -40 && x < 170) || (x >= 170 && x < 235 && z > -9 && z < 40) ? 2 : 0), notes = []; articRoom = () => room; drvBadGround = () => false; articLookAlong = async () => true; articRouteSlow = async () => [];
      state.vehicles = [V]; state.riding = 'rig'; state.botPos = { x: 0, z: 0 }; state.botRotY = Math.PI / 2; drvState.articTrail = null; U.llAxle = { x: LL_AXLE * LL_U, z: 0 }; findPath = () => { currentPathPartial = true; return [{ x: 1, z: 0 }]; }; maintNote = (w, x) => { notes.push([w, x]); };
      const to = { x: 195, z: 28 }, w = await articWholeWay(V, LL_ARTIC, to, Math.PI), e = w && w[w.length - 1]; if (!w) return [false, notes.map(n => n[0])];
      return [w.gate, Boolean(w.before), Math.hypot(e.x - to.x, e.z - to.z), (notes.find(n => n[0] === 'artic-nigh') || [0, {}])[1].legs]; })()`)));
    assert.equal(r[0], true, JSON.stringify(r)); assert.equal(r[1], false); assert.ok(r[2] <= 70, `${r[2]} u off`); assert.equal(r[3], 'turns');
  });
});
describe('chaining a machine down where one side of the rig has no room', () => {
  const work = body => { const { run } = loadBundle(); return Promise.resolve(run(`(async () => { ${RIG} const tried = []; llSideOff = () => 5; pointBlocked = () => false; ${body} })()`)).then(r => JSON.parse(JSON.stringify(r))); };
  it('he does it from a step along the deck, or from the other side; never from where he has no way to', async () => {
    const r = await work(`llOnFootTo = q => q.z < 0; llGo = async q => { tried.push(q.z < 0); return true; }; const a = await llGoBeside(V, -5, -1), b = await llGoBeside(V, -5, 1); return [a.over, a.z < 0, b.over, b.z < 0, tried];`);
    assert.deepEqual(r, [true, true, false, true, [true, true]]);
  });
  it('with the trailer bent he stands beside the trailer, not before its ramps where the machine comes down (BUG-801)', async () => {
    const r = await work(`llOnFootTo = () => true; llGo = async () => true; const out = []; for (const bend of [0, 0.12, -0.12]) for (const side of [1, -1]) { U.llArtic = bend; V.rotY = 0.7;
      const rear = (llDeckRear(V) - 0.8) * HV_U, q = await llGoBeside(V, rear, side), K = LL_KINGPIN * HV_U, kx = Math.cos(V.rotY) * K, kz = -Math.sin(V.rotY) * K, h = V.rotY + bend;
      out.push(Math.abs((q.x - kx) * Math.sin(h) + (q.z - kz) * Math.cos(h))); } return out;`);
    for (const d of r) assert.ok(Math.abs(d - 5) < 1e-6, `${r}: so far off the line the machine comes down on`);
  });
  it('a way for the planner that his body does not get along: the next spot', async () => {
    const r = await work(`llOnFootTo = () => true; let n = 0; llGo = async q => ++n > 1; const a = await llGoBeside(V, -5, 1); return [n, a.over, Math.round((a.x + 5) * 10) / 10];`);
    assert.deepEqual(r, [2, false, 2.5]);
  });
  it('no way to any of them: he tries the first, once', async () => {
    const r = await work(`llOnFootTo = () => false; let n = 0; llGo = async () => { n++; return false; }; return [await llGoBeside(V, -5, 1), n];`);
    assert.deepEqual(r, [null, 1]);
  });
});
describe('in the seat', () => {
  // the same street, as articWholeWay meets it: no tracks, a trailer in line behind it
  const SEAT = `${RIG} ${YARD} articRoom = () => room; drvBadGround = () => false; articLookAlong = async () => true; articRouteSlow = async () => []; requestAnimationFrame = f => setTimeout(f, 0); state.vehicles = [V]; state.riding = 'rig'; state.botPos = { x: 45, z: 0 }; state.botRotY = Math.PI / 2; drvState.articTrail = null;
    U.llAxle = { x: 45 + (LL_KINGPIN - (LL_KINGPIN - LL_AXLE)) * LL_U, z: 0 }; findPath = () => { currentPathPartial = true; return [{ x: 44, z: 0 }]; }; state.moodTitle = 'Parking the low-loader at its bay'; const cards = []; const mn = maintNote; maintNote = (w, x) => { cards.push([w, state.moodTitle]); };`;
  const seat = (body, real) => { const { run, ctx } = loadBundle(); if (real) Object.assign(ctx, { setTimeout, clearTimeout, performance: { now: () => Date.now() } }); return Promise.resolve(run(`(async () => { ${SEAT} ${body} })()`)).then(r => JSON.parse(JSON.stringify(r))); };
  it('the card says he looks for a way to turn, then that he turns, and after it what it said before', async () => {
    const r = await seat(`let drove = ''; tripReverse = async (v, to, s, own, way) => { drove = state.moodTitle; const q = way.at(1); state.botPos = { x: q.x, z: q.z }; state.botRotY = q.h; return true; };
      const w = await articWholeWay(V, LL_ARTIC, { x: -80, z: 0 }, Math.PI); return [Boolean(w && w.length), drove, cards.some(q => q[1] === 'Looking for a way to turn the low-loader'), state.moodTitle, Math.hypot(state.botPos.x - w.dense[0].x, state.botPos.z - w.dense[0].z)];`);
    assert.equal(r[0], true); assert.equal(r[1], 'Turning the low-loader round'); assert.equal(r[2], true); assert.equal(r[3], 'Parking the low-loader at its bay'); assert.ok(r[4] < 1.5, `${r[4]} u from where the way on begins`);
  });
  it('no way to turn either: he is told so once, not again from the same place until something has moved', async () => {
    const r = await seat(`const j = articWayJob; let n = 0; articWayJob = function* (v, A, f, g, ...a) { if (g.shunt) { n++; return []; } return yield* j(v, A, f, g, ...a); }; tripReverse = async () => true; const to = { x: -80, z: 0 };
      const a = await articWholeWay(V, LL_ARTIC, to, Math.PI), n1 = n, b = await articWholeWay(V, LL_ARTIC, to, Math.PI), n2 = n; state.vehicles.push({ id: 'o', kind: 'dozer', name: 'A bulldozer', x: 300, z: 300 }); await articWholeWay(V, LL_ARTIC, to, Math.PI); return [a, n1 > 0, b, n2 - n1, n - 2 * n1, state.moodTitle];`);
    assert.deepEqual(r, [null, true, null, 0, 0, 'Parking the low-loader at its bay']);
  });
  it('from place to place he looks two minutes in all, then he gets out', async () => {
    const r = await seat(`const N = articSoughtFor(V, { x: -80, z: 0, h: Math.PI * 3 / 2 }); N.ms = ARTIC_SEEK.sum + 1; const j = articWayJob; let n = 0; articWayJob = function* (v, A, f, g, ...a) { if (g.shunt) n++; return yield* j(v, A, f, g, ...a); };
      state.botPos.x = 40; U.llAxle.x -= 5; return [await articWholeWay(V, LL_ARTIC, { x: -80, z: 0 }, Math.PI), n, ARTIC_SEEK.sum <= 180000];`);
    assert.deepEqual(r, [null, 0, true]);
  });
  it('a long look for the way: the card says so, and not after it', async () => {
    const r = await seat(`ARTIC_THINKS.after = 20; let during = ''; articWayLooked = async () => { await new Promise(f => setTimeout(f, 60)); during = state.moodTitle; return [{ x: 0, z: 0 }]; }; await articWholeWay(V, LL_ARTIC, { x: -80, z: 0 }, Math.PI); return [during, state.moodTitle];`, true);
    assert.deepEqual(r, ['Working out a way for the low-loader', 'Parking the low-loader at its bay']);
  });
  // BUG-786: on open grass, sent to the quarry past the planner's grid, he stood twice 72 s: every long search from there and from each place behind it came
  // first, and the short one, by a point of the quarry's road, only once he had backed out
  const OVER = `pathOffGrid = () => true; const T = [], seen = [], jobs = []; for (let i = 0; i <= 40; i++) T.push({ x: 45 - 40 + i, z: 0, h: Math.PI / 2, ax: U.llAxle.x - 40 + i, az: 0 }); drvState.articTrail = Object.assign(T, { id: 'rig' });
    const j = articWayJob; articWayJob = function* (v, A, f, g, ...a) { jobs.push([f.x, Boolean(g.shunt)]); return []; }; let by = null; articBackOut = async (v, d) => { by = [d, state.moodTitle]; return true; };`;
  it('past the grid: the short look by the road from each place behind it, before any long one', async () => {
    const r = await seat(`${OVER} articOver = async (v, A, from, goal, ons, easy) => { if (!easy) return []; seen.push(45 - from.x); return 45 - from.x >= 15 ? [{ x: -100, z: 0 }] : []; };
      const w = await articWholeWay(V, LL_ARTIC, { x: -200, z: 0 }, Math.PI); return [Boolean(w && w.length), by, seen, jobs.filter(q => q[0] !== 45 || q[1]).length, state.moodTitle];`);
    assert.equal(r[0], true); assert.ok(r[1][0] >= 15 && r[1][0] < 20, `${r[1][0]} u back`); assert.equal(r[1][1], 'Turning the low-loader round');
    assert.ok(r[2].length >= 2 && r[2].length <= 3, `${r[2]}`); assert.equal(r[3], 0, 'a long search from further back, or for turning, came first'); assert.equal(r[4], 'Parking the low-loader at its bay');
  });
  it('none from any of them: the long searches as before', async () => {
    const r = await seat(`${OVER} articOver = async () => []; const w = await articWholeWay(V, LL_ARTIC, { x: -200, z: 0 }, Math.PI); return [w, by, jobs.some(q => q[1]), jobs.some(q => q[0] < 45)];`);
    assert.deepEqual(r, [null, null, true, true]);
  });
  it('the second curve from a point of the road is looked for once, from however many places he sets off', async () => {
    const r = await seat(`pathOffGrid = () => true; const legs = []; SITE.roads = [{ pts: [[-40, 0], [-60, 0], [-80, 0]] }]; articRouteSlow = async (v, A, a, b) => { legs.push([a.x, b.x]); return b.x === -200 ? [{ x: -200, z: 0 }] : a.x > 30 ? [] : [{ x: b.x, z: 0 }]; };
      const ons = new Map(), g = { x: -200, z: 0, h: -Math.PI / 2 }, W = []; for (const x of [45, 20, 10]) W.push((await articOver(V, LL_ARTIC, { x, z: 0, h: Math.PI / 2 }, g, ons, true)).length); return [W, legs.filter(l => l[1] === -200).length];`);
    assert.deepEqual(r, [[0, 2, 2], 1]);
  });
  it('a look that takes too long is let go of', async () => {
    const r = await seat(`let n = 0; const w = await articInSlices((function* () { for (;;) { n++; yield; } })(), 80); return [w.length, n > 0];`, true);
    assert.deepEqual(r, [0, true]);
  });
});
