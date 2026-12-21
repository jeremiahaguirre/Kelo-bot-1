'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// js/lowloader.js: the forward-only routes of an articulated rig (Dubins paths at its turning circle)
function load() {
  const ctx = createGameContext([]);
  const src = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
  runInCtx(ctx, src.slice(src.indexOf('const DUBINS_MOD'), src.indexOf("// The rig's route from where")));
  return ctx;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

describe('articulated rig routes (Dubins paths)', () => {
  it('end at the goal facing the goal heading, never turning tighter than R', () => {
    const ctx = load();
    for (const [a, b] of [[[40, -86, 1.571], [54, -60, 1.571]], [[0, 0, 0], [80, 30, 2]], [[0, 0, 1.571], [100, 0, 1.571]], [[10, 10, -2], [-60, 40, 0.5]]]) {
      const r = JSON.parse(runInCtx(ctx, `(() => {
        const A = { x: ${a[0]}, z: ${a[1]}, h: ${a[2]} }, B = { x: ${b[0]}, z: ${b[1]}, h: ${b[2]} }, R = 27.6;
        const w = dubinsWords(A, B, R)[0], pts = dubinsSample(A, w, R, 0.5);
        let maxCurv = 0;
        for (let i = 1; i < pts.length; i++) {
          const dh = Math.abs(Math.atan2(Math.sin(pts[i].h - pts[i - 1].h), Math.cos(pts[i].h - pts[i - 1].h)));
          const ds = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
          if (ds > 0.2) maxCurv = Math.max(maxCurv, dh / ds);
        }
        const e = pts[pts.length - 1];
        return JSON.stringify({ x: e.x, z: e.z, h: e.h, maxCurv });
      })()`));
      assert.ok(Math.hypot(r.x - b[0], r.z - b[1]) < 0.05, `end ${r.x},${r.z}`);
      assert.ok(Math.abs(wrap(r.h - b[2])) < 0.01, `heading ${r.h}`);
      assert.ok(r.maxCurv <= 1 / 27.6 + 1e-3, `curvature ${r.maxCurv}`);
    }
  });
});
