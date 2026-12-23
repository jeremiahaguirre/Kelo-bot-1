'use strict';
// The flight from the field in the north yard (js/planefield.js): taxi out, 50 m of roll with the tail up first, up and away, the same strip again, taxi home.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
run(`getIslandGroundHeight = () => 0; flyTopAt = () => 0; buildFootprint = () => ({ width: 15.8, length: 9.6 });
  var flyIt = (start, tour, blocked = 0) => {
    const plan = planeCircuitFor(start, { x: 0, z: start.z < -100 ? -1 : 1 }, tour), f = { plan, s: 0, pitch: 0, bank: 0, heading: start.z < -100 ? Math.PI : 0, done: false }, L = [], S = plan.field.strip; let went = 0, ph = 0, t = 0, last = null;
    flyStripClear = () => ({ clear: went++ >= blocked, why: 'a deer' });
    const o = { t: {}, turn: 0, step: 0, dy: 0, tailFirst: 0, gapParked: 99, airParked: 99, roll: 0, lined: 0, climb: 0, vmax: 0, goneRound: false };
    const parked = [[29, -165.8], [44, -165.8], [16, -165.8], [16, -170.2], [44, -170.2], [29, -170.2], [36, -170.2], [22, -170.2]];
    for (let i = 0; i < 400000 && !f.done; i++) {
      planeFlightAdvance(f, 1 / 60); t += 1 / 60; const P = f.plan, p = planePoseAt(P, f.s), v = planeSpeedAt(P, f.s); o.vmax = Math.max(o.vmax, v);
      const k = f.s < P.sRoll - 0.1 ? 'out' : !f.lined ? 'hold' : f.s < P.sLift ? 'roll' : f.s < P.sTouch ? 'air' : f.s < P.sStop ? 'brake' : 'in'; o.t[k] = (o.t[k] || 0) + 1 / 60;
      if (k !== 'air' && p.alt > 0) o.airOnGround = true;
      if (k === 'roll' && f.pitch < -0.07 && !o.tailFirst) o.tailFirst = P.sLift - f.s;
      if (k === 'out' && P.sRoll - f.s < 0.2) o.lined = Math.max(Math.abs((p.x - S.x) * S.uz - (p.z - S.z) * S.ux), Math.abs(manWrap(f.heading - Math.atan2(S.ux, S.uz))));
      if (last) { const h = Math.hypot(p.x - last.x, p.z - last.z); o.turn = Math.max(o.turn, Math.abs(manWrap(f.heading - last.h))); o.step = Math.max(o.step, h); o.dy = Math.max(o.dy, Math.abs(p.y - last.y)); if (h > 0.05) o.climb = Math.max(o.climb, Math.abs(p.y - last.y) / h); }
      const wx = Math.cos(f.heading), wz = -Math.sin(f.heading); for (let q = -7.9; q <= 7.9; q += 1.975) for (const [x, z] of parked) { const d = Math.hypot(p.x + wx * q - x, p.z + wz * q - z); if (k === 'air') o.airParked = Math.min(o.airParked, d); else o.gapParked = Math.min(o.gapParked, d); }
      last = { ...p, h: f.heading };
    }
    const P = f.plan; o.roll = (P.sLift - P.sRoll) / 1.6; o.brake = (P.sStop - P.sTouch) / 1.6; o.end = [last.x, last.z, last.h]; o.goneRound = Boolean(f.goneRound); o.done = f.done; o.total = t; return o; };`);
const fly = (tour, blocked, from = '{ x: 48.5, z: -147.2 }') => JSON.parse(run(`JSON.stringify(flyIt(${from}, ${JSON.stringify(tour)}, ${blocked || 0}))`));

for (const [name, tour, blocked] of [['one place', [{ name: 'a', x: -100, z: -120 }], 0], ['three places', [{ name: 'a', x: 60, z: -20 }, { name: 'b', x: -150, z: -80 }, { name: 'c', x: 90, z: -400 }], 0], ['round once more', [{ name: 'a', x: -100, z: -120 }], 1]]) {
  test(`the flight from the field: ${name}`, () => {
    const o = fly(tour, blocked);
    assert.ok(o.done && !o.airOnGround, JSON.stringify(o)); assert.equal(o.goneRound, Boolean(blocked));
    assert.ok(o.roll >= 40 && o.roll <= 60, `a roll of ${o.roll} m`); assert.ok(o.lined < 0.1, `lined up within ${o.lined}`);
    assert.ok(o.tailFirst > 8, `the tail is up ${o.tailFirst} u before the wheels leave`);
    assert.ok(o.gapParked > 1.5 * 1.6 && o.airParked > 6 * 1.6, `parked rig: ${o.gapParked / 1.6} m on the ground, ${o.airParked / 1.6} m in the air`);
    assert.ok(o.turn < 0.03 && o.step < 0.46 && o.dy < 0.12 && o.climb < 0.3, `in one step: ${o.turn} rad, ${o.step} u, ${o.dy} u up; steepest ${o.climb}`);
    assert.ok(Math.abs(o.end[0] - 48.5) < 0.1 && Math.abs(o.end[1] + 153.2) < 0.1 && Math.abs(o.end[2]) < 0.8, `ends at ${o.end}`);
    assert.ok(o.t.out + o.t.hold + o.t.in < 60, `on the ways ${o.t.out + o.t.hold + o.t.in} s`);
    if (process.env.SHOW) console.log(name, JSON.stringify(o));
  });
}
test('no flying while the runway is being built, from it once it is done', () => {
  assert.deepEqual(JSON.parse(run(`(() => { const F = PLANE_FIELDS.north, k = RUNWAY_FIELD.stage, a = planeFieldBusy(F); RUNWAY_FIELD.stage = 'graded'; const b = planeFieldBusy(F); RUNWAY_FIELD.developed = true; const c = planeFieldBusy(F); RUNWAY_FIELD.developed = false; RUNWAY_FIELD.stage = k; return JSON.stringify([a, b, c]); })()`)), [false, true, false]);
});
test('from the Workshop: 38 m along the shore, out over the lake and in again', () => {
  for (const blocked of [0, 1]) {
    const o = fly([{ name: 'a', x: -100, z: -120 }], blocked, '{ x: 30.4, z: -4.8 }');
    assert.ok(o.done && !o.airOnGround && o.goneRound === Boolean(blocked), JSON.stringify(o));
    assert.ok(o.roll >= 37 && o.roll < 41 && o.lined < 0.1 && o.tailFirst > 8, JSON.stringify(o));
    assert.ok(o.turn < 0.04 && o.step < 0.46 && o.dy < 0.12 && o.climb < 0.3, JSON.stringify(o));
    assert.ok(Math.abs(o.end[0] - 30.4) < 0.2 && Math.abs(o.end[1] - 13) < 0.2, `ends at ${o.end}`);
    if (process.env.SHOW) console.log('shore', JSON.stringify(o));
  }
});
test('the trailer on the road: fast on the straight, slow by the bend, braked in time for it and for the end', () => {
  const V = JSON.parse(run(`(() => { const T = []; for (let i = 0; i <= 150; i++) T.push({ x: 0, z: i * 0.4, h: 0, rev: false }); for (let i = 1; i <= 32; i++) { const a = i * 0.05; T.push({ x: 8 * (1 - Math.cos(a)), z: 60 + 8 * Math.sin(a), h: a, rev: false }); } const e = T[T.length - 1]; for (let i = 1; i <= 100; i++) T.push({ x: e.x + i * 0.4 * Math.sin(e.h), z: e.z + i * 0.4 * Math.cos(e.h), h: e.h, rev: false }); return JSON.stringify(rigPace(T, 9)); })()`));
  assert.equal(Math.max(...V), 9); const bend = V.slice(158, 178); assert.ok(Math.max(...bend) < 3.3 && Math.min(...bend) > 2.8, `in the bend ${bend}`); assert.ok(V[V.length - 1] <= 0.25);
  for (let i = 1; i < V.length; i++) assert.ok(V[i - 1] ** 2 - V[i] ** 2 <= 2 * 1.2 * 0.41 + 0.07, `brakes too hard at ${i}: ${V[i - 1]} to ${V[i]}`);
});
test('bay 3 taken and the trailer on the shore strip: he does not fly, and says why; without the trailer there he flies from the shore', () => {
  return Promise.all([22.9, 60].map(z => run(`(async () => { const K = [planeBayFree, planeTrailer, planeGear, planeBodyHall, planeApart, planeSay]; let said = ''; planeBayFree = () => false; planeGear = () => true; planeBodyHall = () => 'ws'; planeApart = () => false; planeSay = (a, b) => { said = b; }; planeTrailer = () => ({ v: { x: 42.5, z: ${z}, rotY: 0 } }); const p = planeToField(); [planeBayFree, planeTrailer, planeGear, planeBodyHall, planeApart, planeSay] = K; return JSON.stringify([await p, said]); })()`))).then(R => {
    const [a, b] = R.map(q => JSON.parse(q)); assert.equal(a[0], 'no-strip'); assert.match(a[1], /strip/); assert.equal(b[0], true);
  });
});
test('from bay 4 of the big hangar too: over the ground to the field first, the same strip, back before its own bay', () => {
  const o = fly([{ name: 'a', x: -100, z: -120 }], 0, '{ x: 19.5, z: -147.2 }');
  assert.ok(o.done && !o.airOnGround, JSON.stringify(o)); assert.ok(o.roll >= 40 && o.roll <= 60, `a roll of ${o.roll} m`);
  assert.ok(o.gapParked > 1.5 * 1.6, `parked rig: ${o.gapParked / 1.6} m`); assert.ok(Math.abs(o.end[0] - 19.5) < 0.1 && Math.abs(o.end[1] + 153.2) < 0.1, `ends at ${o.end}`);
});
