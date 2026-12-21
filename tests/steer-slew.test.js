'use strict';

// The front wheels and the wheel he holds turn at a hand's pace (js/vehicles.js vehSteerSlew): the wanted angle
// jumps (a reverse leg flips its sign, stopping drops it to 0) and the old easing started the wheel at full speed in
// one frame (his grip on it 0.8 -> 8.2 cm in a frame, fix/std-blender-kelo #11).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('steering slew', () => {
  const runFlip = (from, to, frames, dt) => loadBundle().run(`(() => {
    const rs = { steer: ${from}, steerVel: 0 }, out = [rs.steer];
    for (let i = 0; i < ${frames}; i++) out.push(vehSteerSlew(rs, ${to}, ${dt}));
    return { out, rate: VEH_STEER_RATE, acc: VEH_STEER_ACC };
  })()`);
  it('a full-lock flip starts slowly, never passes the rate and lands on the angle', () => {
    const dt = 1 / 60, { out, rate, acc } = runFlip(0.5, -0.5, 240, dt);
    const step = out.slice(1).map((s, i) => s - out[i]);
    assert.ok(Math.abs(step[0]) <= acc * dt * dt + 1e-9, 'first frame ' + step[0]);
    for (const d of step) assert.ok(Math.abs(d) <= rate * dt + 1e-9, 'step ' + d);
    for (let i = 1; i < step.length; i++) assert.ok(Math.abs(step[i] - step[i - 1]) <= acc * dt * dt + 1e-9, 'speed change at ' + i);
    for (const s of out) assert.ok(s >= -0.5 - 1e-9 && s <= 0.5 + 1e-9, 'no overshoot ' + s);
    assert.equal(out[out.length - 1], -0.5);
  });
  it('the wheel he holds (5x) moves under 2 cm a frame at its rim on a flip', () => {
    // (rim radius of a pickup's wheel about 0.19 m: rs.steer * 5 is its turn)
    const dt = 1 / 60, { out } = runFlip(0.5, -0.5, 240, dt);
    const maxRim = Math.max(...out.slice(1).map((s, i) => Math.abs(s - out[i]) * 5 * 0.19));
    assert.ok(maxRim < 0.02, String(maxRim));
  });
  it('the ride frame steers through it', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'vehicles.js'), 'utf8');
    const body = src.slice(src.indexOf('function vehicleRideFrame('), src.indexOf('rs.front.forEach(w => { w.rotation.y = rs.steer; })'));
    assert.match(body, /vehSteerSlew\(rs, steerWant, dt\)/);
    assert.doesNotMatch(body, /rs\.steer = dampTo/);
  });
});
