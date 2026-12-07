'use strict';
// A closed-loop replay of the driving rules (js/driving.js drvStep) for a normal truck and a car: each step the
// rules' answer (reverse, turn-rate cap, creep, hold) drives a fixed simple integrator toward scripted targets,
// past an obstacle, through a U-turn and a sharp corner. Used by tests/driving-unchanged.test.js to show the
// articulated-rig work left every other vehicle's driving exactly as it was.
const { createGameContext, runInCtx } = require('./harness');
const fs = require('node:fs');
const path = require('node:path');

function replay(drivingSrc) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    var __t = 0; performance = { now: () => __t };
    var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
    var worldObstacles = [{ x: 14, z: 6, hw: 2, hd: 2 }];
    function obstacleProbe(o, x, z) { const dx = Math.max(0, Math.abs(x - o.x) - o.hw), dz = Math.max(0, Math.abs(z - o.z) - o.hd); return { d: Math.hypot(dx, dz) }; }
    function pathOffGrid() { return true; }
    function getAnalyticalGroundHeight() { return 0; }
    function obstacleHoldsTarget() { return false; }
  `);
  runInCtx(ctx, drivingSrc);
  return runInCtx(ctx, `(() => {
    const out = [];
    const cases = [
      { id: 'truck', kind: 'truck', name: 'A dump truck', len: 12.9, half: 2.0, targets: [[30, 0], [30, 20], [0, 20], [0, 0], [-10, -3]] },
      { id: 'car', kind: 'pickup', name: 'A pickup truck', len: 7.6, half: 1.5, targets: [[20, 0], [-5, 2], [10, 15], [10, -10]] }
    ];
    for (const c of cases) {
      const v = { id: c.id, name: c.name, kind: c.kind, x: 0, z: 0, rotY: 0 };
      state.vehicles = [v]; state.riding = v.id; state.ridingMode = 'land';
      vehicleMeshes[v.id] = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } };
      drvDims[v.id] = { v, kind: c.kind, len: c.len, wid: c.half * 2, half: c.half, tracked: false, turnR: Math.max(2.2, c.len * 0.62), cx: 0 };
      const m = { heading: Math.PI / 2, speed: 0, yawRate: 0 }, p = { x: 0, z: 0 };
      const trace = [];
      for (const [tx, tz] of c.targets) {
        state.targetPos = { x: tx, z: tz };
        for (let i = 0; i < 900; i++) {
          __t += 33;
          const dx = tx - p.x, dz = tz - p.z, dist = Math.hypot(dx, dz);
          if (dist < 0.8) break;
          const want = Math.atan2(dx, dz);
          let err = Math.atan2(Math.sin(want - m.heading), Math.cos(want - m.heading));
          const r = drvStep(m, err, p, dist, 0.033);
          const s = r ? r : { rev: false, rateCap: 2, creep: 0, hold: false };
          const steer = s.steerErr !== undefined ? s.steerErr : err;
          const cap = s.rateCap === undefined ? 2 : s.rateCap, rate = Math.max(-cap, Math.min(cap, steer * 2.5));
          m.heading += rate * 0.033;
          let target = Math.min(3, dist) * Math.max(0, Math.cos(err)) ** 2;
          if (s.rev) target = 1; else if (s.creep) target = Math.max(target, s.creep);
          if (s.hold) target = 0;
          m.speed += Math.max(-5 * 0.033, Math.min(3 * 0.033, target - m.speed));
          const dir = s.rev ? -1 : 1;
          p.x += Math.sin(m.heading) * m.speed * 0.033 * dir; p.z += Math.cos(m.heading) * m.speed * 0.033 * dir;
          if (i % 15 === 0) trace.push([+p.x.toFixed(4), +p.z.toFixed(4), +m.heading.toFixed(4), s.rev ? 1 : 0, +(+cap).toFixed(5), s.creep || 0, s.hold ? 1 : 0]);
        }
      }
      out.push({ id: c.id, trace, log: drvLog.map(e => e.what) });
    }
    return JSON.stringify(out);
  })()`);
}
module.exports = { replay };
if (require.main === module) {
  const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'js/driving.js'), 'utf8');
  process.stdout.write(replay(src));
}
