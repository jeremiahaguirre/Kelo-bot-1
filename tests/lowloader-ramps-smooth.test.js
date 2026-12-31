'use strict';
// BUG-143: going up or down the low-loader's ramps, the excavator tipped by the whole ramp angle in one frame, at the foot
// and at the top, and his hands were left up to 78 cm off its levers. BUG-144: planning the low-loader's route in one go
// held the picture 100 to 200 ms; a slice a frame must find the same route.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('the low-loader', () => {
  it('a machine on the ramps tips a little at a time and never sinks into them', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const top = LL_DECK_Y * HV_U, run = Math.cos(LL_RAMP.down) * LL_RAMP_LEN * HV_U, pts = [{ x: 0, z: 0, y: 0 }, { x: 6, z: 0, y: 0 }, { x: 6 + run, z: 0, y: top }, { x: 16 + run, z: 0, y: top }];
      const step = 0.4 * HV_U / 30; let last = null, tip = 0, rise = 0, sunk = 0, most = 0;   // (0.4 m a second, 30 frames)
      const H = d => d < 6 ? 0 : d < 6 + run ? (d - 6) / run * top : top;
      for (let d = 0; d <= 16 + run; d += step) { const q = lowloaderRest(pts, d), a = Math.atan(q.slope); if (last) { tip = Math.max(tip, Math.abs(a - last.a)); rise = Math.max(rise, Math.abs(q.y - last.y)); } most = Math.max(most, a); sunk = Math.max(sunk, H(d) - q.y); last = { a, y: q.y }; }
      return JSON.stringify({ tip, rise, sunk, most, ramp: LL_RAMP.down, end: last });
    })()`));
    assert.ok(r.tip < 0.01, 'most tipped in a frame (rad): ' + r.tip);
    assert.ok(r.most > r.ramp * 0.9, 'it does lie on the ramp: ' + r.most);
    assert.ok(r.sunk < 1e-9 && r.rise < 0.02);
    assert.ok(Math.abs(r.end.a) < 1e-9, 'level on the deck');
  });
  it('a long machine with low ends (the paver) bridges the foot of the ramps: none of it goes into the ground, the ramp or the deck, and it tips a little at a time', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const top = LL_DECK_Y * HV_U, rl = Math.cos(LL_RAMP.down) * LL_RAMP_LEN * HV_U, pts = [{ x: 0, z: 0, y: 0 }, { x: 8, z: 0, y: 0 }, { x: 8 + rl, z: 0, y: top }, { x: 20 + rl, z: 0, y: top }], H = d => d < 8 ? 0 : d < 8 + rl ? (d - 8) / rl * top : top;
      return JSON.stringify([[[-5, 0.1], [-3, 0], [-1.5, 0], [0, 0], [1.5, 0], [3, 0], [5, 0.4]], [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [4, 1.5]]].map(list => {
        const under = list.map(([t, y]) => ({ t, y })), P = lowloaderPoses(pts, under); let last = null, tip = 0, rise = 0, sunk = 0, old = 0, most = 0;
        for (let d = 0; d <= 20 + rl; d += 0.4 * HV_U / 30) { const q = P(d), o = lowloaderRest(pts, d), a = Math.atan(q.slope); if (last) { tip = Math.max(tip, Math.abs(a - last.a)); rise = Math.max(rise, Math.abs(q.y - last.y)); } last = { a, y: q.y }; most = Math.max(most, a); for (const u of under) { sunk = Math.max(sunk, H(d + u.t) - (q.y + q.slope * u.t + u.y)); old = Math.max(old, H(d + u.t) - (o.y + o.slope * u.t + u.y)); } }
        return { tip, rise, sunk, old, most, end: last, top };
      }));
    })()`));
    assert.ok(r[0].old > 0.4, 'on two metres of track alone it did: ' + r[0].old);
    for (const q of r) { assert.ok(q.sunk < 1e-6, 'sunk ' + q.sunk); assert.ok(q.tip < 0.01 && q.rise < 0.02, JSON.stringify(q)); assert.ok(Math.abs(q.end.a) < 1e-3 && Math.abs(q.end.y - q.top) < 1e-3, 'level on the deck'); assert.ok(q.most > 0.2, 'it does lie on the ramp'); }
  });
  it('he is posed in the cab of the machine where it stands on the ramps, not where it would stand on the ground', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const V = { id: 'ex', name: 'A KX308 excavator', kind: 'excavator', x: 40, z: 5, rotY: 0 }, m = new THREE.Group();
      state.vehicles = [V]; state.riding = 'ex'; state.ridingMode = 'land'; state.botPos = { x: 40, z: 5 }; state.botRotY = 0; vehicleMeshes.ex = m;
      let seen = null; keloSitPose = () => 0; keloGroup = new THREE.Group(); keloCabShownPalms = () => {}; keloCabOf = q => { if (q === m) seen = q.position.y; return null; };
      llAnim.rig = () => { m.position.y = 3.21; };
      updateVehicles(1);
      return JSON.stringify({ seen });
    })()`));
    assert.equal(r.seen, 3.21);
  });
  it('its route planned a slice at a time is the route planned in one go', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      const v = { id: 'll', kind: 'lowloader', name: 'll' }, out = [];
      worldObstacles = [{ x: 0, z: -100, hw: 6, hd: 6, r: 8.5 }, { x: 40, z: -140, r: 5 }, { x: 4000, z: 4000, r: 5 }];
      drvBadGround = () => false;
      for (const [f, g] of [[{ x: -40, z: -100, h: 1.57 }, { x: 60, z: -100, h: 1.57 }], [{ x: -30, z: -90, h: 0 }, { x: 10, z: -120, h: 3.1 }], [{ x: 20, z: -80, h: -1.5 }, { x: 25, z: -84, h: 1.5 }]]) {
        const a = articRoute(v, LL_ARTIC, f, g), b = await articRouteSlow(v, LL_ARTIC, f, g);
        out.push({ n: a.length, same: JSON.stringify(a) === JSON.stringify(b) });
      }
      return JSON.stringify(out);
    })()`));
    assert.equal(r.length, 3);
    for (const q of r) assert.equal(q.same, true);
    assert.ok(r.some(q => q.n > 0), JSON.stringify(r));
  });
});
