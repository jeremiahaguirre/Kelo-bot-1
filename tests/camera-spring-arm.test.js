'use strict';

// The camera's spring arm in the Workshop (js/explore.js exploreArmStep, used by Follow/Explore and the trip camera in
// js/basements.js): the lens is drawn in along its line to what it looks at, in front of the first solid thing on that
// line. Checked with solid boxes (walls, decks, machines, pillars) and an exact ray-box cast, frame by frame at 60 fps:
// the lens is never inside a box and its line from what it looks at is clear up to the hard clearance (0.35) past
// what he is at (the first 1.5 u, EXPLORE_ARM_NEAR: the machine, a rail, the door frame, which the lens never sits in); a box
// that slides in across the line pulls the lens in eased (no frame moves more than 0.3 u unless the hard clearance
// acted); with nothing in the way the lens is exactly where it was asked to be; drawn in close, the view tips up.
// Before (no arm), the Workshop's trip camera kept its full distance with the lens inside the wall.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const run = loadBundle().run;
const has = run('typeof exploreArmStep === "function"');
// (the most the lens moves in one 60 fps frame: EXPLORE_ARM_SPEED 12 u/s, plus a little for the lift tipping it)
const EXPLORE_SPEED_PER_FRAME = 0.22;

// (ray against an axis-aligned box {x0..x1, y0..y1, z0..z1}: the distance to it from o along d, or Infinity)
const SETUP = `
  globalThis.__boxHit = (b, o, d, near, far) => {
    let t0 = near, t1 = far;
    for (const [a, lo, hi] of [['x', b.x0, b.x1], ['y', b.y0, b.y1], ['z', b.z0, b.z1]]) {
      if (Math.abs(d[a]) < 1e-12) { if (o[a] < lo || o[a] > hi) return Infinity; continue; }
      let u = (lo - o[a]) / d[a], v = (hi - o[a]) / d[a];
      if (u > v) { const w = u; u = v; v = w; }
      if (u > t0) t0 = u; if (v < t1) t1 = v;
      if (t0 > t1) return Infinity;
    }
    return t0;
  };
  globalThis.__cast = boxes => (o, d, near, far) => { let h = Infinity; for (const b of boxes) h = Math.min(h, __boxHit(b, o, d, near, far)); return h; };
  globalThis.__inside = (boxes, p) => boxes.some(b => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1 && p.z > b.z0 && p.z < b.z1);
`;

describe('camera spring arm: exploreArmStep', () => {
  it('exists (js/explore.js)', () => assert.ok(has, 'exploreArmStep is missing'));

  it('keeps the lens out of walls, decks, machines and pillars on 2000 random views', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      let inside = 0, lineBlocked = 0, pulled = 0, n = 0, worstGap = Infinity;
      for (let v = 0; v < 2000; v++) {
        const boxes = [];
        for (let i = 0; i < 6; i++) { const x = -8 + rnd() * 16, y = rnd() * 8, z = -8 + rnd() * 16, w = 0.2 + rnd() * 4, h = 0.2 + rnd() * 4, d = 0.2 + rnd() * 4; boxes.push({ x0: x, x1: x + w, y0: y, y1: y + h, z0: z, z1: z + d }); }
        const T = { x: -1 + rnd() * 2, y: 1 + rnd() * 2, z: -1 + rnd() * 2 };
        if (__inside(boxes, T)) continue;
        const yaw = rnd() * 6.28, pitch = 0.1 + rnd() * 1.1, D = 3 + rnd() * 15;
        const want = { x: T.x + Math.sin(yaw) * Math.cos(pitch) * D, y: T.y + Math.sin(pitch) * D, z: T.z + Math.cos(yaw) * Math.cos(pitch) * D };
        // (a settled arm: it starts at its goal; in the game it starts where the camera is)
        const arm = { startAtGoal: true }, cast = __cast(boxes);
        // (a box within EXPLORE_ARM_NEAR of what it looks at is what he is at, left out by design: not a view to check)
        const u0 = { x: (want.x - T.x) / D, y: (want.y - T.y) / D, z: (want.z - T.z) / D };
        const gap = b => Math.hypot(Math.max(b.x0 - T.x, 0, T.x - b.x1), Math.max(b.y0 - T.y, 0, T.y - b.y1), Math.max(b.z0 - T.z, 0, T.z - b.z1));
        if (boxes.some(b => gap(b) < EXPLORE_ARM_NEAR + EXPLORE_ARM_HARD) || cast(T, u0, 0, EXPLORE_ARM_NEAR + EXPLORE_ARM_SOFT) < Infinity || boxes.some(b => __inside([b], { x: T.x + 0.3, y: T.y, z: T.z }) || __inside([b], { x: T.x - 0.3, y: T.y, z: T.z }))) continue;
        let p;
        for (let f = 0; f < 90; f++) p = exploreArmStep(arm, T, want, 1 / 60, cast);
        n++;
        if (__inside(boxes, p)) inside++;
        const L = Math.hypot(p.x - T.x, p.y - T.y, p.z - T.z), d = { x: (p.x - T.x) / L, y: (p.y - T.y) / L, z: (p.z - T.z) / L };
        const hit = cast(T, d, EXPLORE_ARM_NEAR, L + 0.35);
        if (hit < L + 0.349) { lineBlocked++; worstGap = Math.min(worstGap, hit - L); }
        if (L < D - 1e-6) pulled++;
      }
      return JSON.stringify({ n, inside, lineBlocked, pulled, worstGap });
    })()`));
    assert.ok(r.n > 1000, `views checked: ${r.n}`);
    assert.ok(r.pulled > 100, `views that needed the arm: ${r.pulled}`);
    assert.equal(r.inside, 0, 'lens inside a box');
    assert.equal(r.lineBlocked, 0, `line to the lens blocked within the clearance (worst gap ${r.worstGap})`);
  });

  it('leaves the lens exactly where it was asked to be with nothing in the way', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const arm = {}, T = { x: 1, y: 2, z: 3 }, want = { x: 4, y: 9, z: 15 };
      let p; for (let f = 0; f < 30; f++) p = exploreArmStep(arm, T, want, 1 / 60, () => Infinity);
      return JSON.stringify({ p, lift: arm.lift });
    })()`));
    assert.deepEqual(r.p, { x: 4, y: 9, z: 15 });
    assert.equal(r.lift, 0);
  });

  it('pulls in eased as a pillar slides across the line', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const T = { x: 0, y: 1.5, z: 0 }, want = { x: 0, y: 1.5 + 6, z: 9 };
      const pillar = { x0: -6, x1: -5.2, y0: 0, y1: 20, z0: 4.4, z1: 5.0 }, cast = __cast([pillar]);
      const arm = {}; let prev = null, maxMove = 0, hardFrames = 0, maxSoftMove = 0;
      for (let f = 0; f < 600; f++) {
        // the pillar slides 1.2 u/s across the line (a turn of the view past it)
        pillar.x0 = -6 + f * 0.02; pillar.x1 = pillar.x0 + 0.8;
        const p = exploreArmStep(arm, T, want, 1 / 60, cast);
        if (prev) { const m = Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z); maxMove = Math.max(maxMove, m); if (arm.hard) hardFrames++; else maxSoftMove = Math.max(maxSoftMove, m); }
        prev = { ...p };
        if (f === 285) { var mid = { d: arm.d }; }
      }
      return JSON.stringify({ maxMove, maxSoftMove, hardFrames, mid });
    })()`));
    assert.ok(r.mid.d < 5, `drawn in behind the pillar: ${r.mid.d}`);
    assert.equal(r.hardFrames, 0, 'hard clearance frames');
    assert.ok(r.maxSoftMove <= 0.3, `largest eased move a frame: ${r.maxSoftMove}`);
  });

  it('tips the view up over him when a wall close behind draws it in', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const T = { x: 0, y: 1.5, z: 0 }, want = { x: 0, y: 1.5 + 6, z: 9 }, cast = __cast([{ x0: -20, x1: 20, y0: 0, y1: 4, z0: 2.2, z1: 2.5 }]);
      const arm = { startAtGoal: true }; let p;
      for (let f = 0; f < 240; f++) p = exploreArmStep(arm, T, want, 1 / 60, cast);
      return JSON.stringify({ d: arm.d, lift: arm.lift, elev: Math.atan2(p.y - T.y, Math.hypot(p.x - T.x, p.z - T.z)), elev0: Math.atan2(6, 9) });
    })()`));
    assert.ok(r.d < 2.5, `drawn in: ${r.d}`);
    assert.ok(r.lift > 0.05 && r.elev > r.elev0 + 0.05, `view tipped up: lift ${r.lift}, elevation ${r.elev} vs ${r.elev0}`);
  });

  it('never jumps: a deck that comes on at once round the lens, and him walking up to a wall, are met at its own pace', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const out = {};
      // (a) a deck switched on round the lens (a floor coming on as he rides past it): it gets out at its own pace
      {
        const T = { x: 0, y: 1.5, z: 0 }, want = { x: 0, y: 1.5 + 9, z: 12 }, deck = { x0: -20, x1: 20, y0: 10.2, y1: 10.6, z0: -20, z1: 20 };
        const arm = {}; let on = false, prev = null, maxMove = 0, inside = 0, p;
        const cast = (o, d, near, far) => on ? __boxHit(deck, o, d, near, far) : Infinity;
        for (let f = 0; f < 600; f++) {
          if (f === 60) on = true;
          p = exploreArmStep(arm, T, want, 1 / 60, cast);
          if (on && __inside([deck], p)) inside++;
          if (prev) maxMove = Math.max(maxMove, Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z));
          prev = { ...p };
        }
        const g = typeof exploreArmLensGap === "function" ? exploreArmLensGap(cast, p.x, p.y, p.z) : 0.5;
        out.deck = { maxMove, inside, endGap: g };
      }
      // (b) he walks backwards towards a wall behind him, the view following him: the lens never goes into it
      {
        const wall = { x0: -20, x1: 20, y0: 0, y1: 20, z0: 6, z1: 6.3 }, cast = __cast([wall]);
        const arm = {}; let prev = null, maxMove = 0, clip = 0, p;
        for (let f = 0; f < 600; f++) {
          const z = -4 + f * 0.012, T = { x: 0, y: 1.5, z }, want = { x: 0.9, y: 1.5 + 6, z: z + 9 };
          p = exploreArmStep(arm, T, want, 1 / 60, cast);
          if (p.z > wall.z0 - 0.3) clip++;
          if (prev) maxMove = Math.max(maxMove, Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) - 0.012);
          prev = { ...p };
        }
        out.walk = { maxMove, clip, endZ: p.z };
      }
      // (c) he walks along a wall 0.45 from it with the view just above and behind him, over the wall's side
      // (in or out along the line does not help there): the lens is eased off the wall sideways
      {
        const wall = { x0: 0.45, x1: 0.75, y0: 0, y1: 20, z0: -30, z1: 30 }, box = { x0: -6, x1: 6, y0: 0, y1: 20, z0: 1.9, z1: 2.2 };
        const cast = __cast([wall, box]);
        const arm = {}; let prev = null, maxMove = 0, clip = 0, p;
        for (let f = 0; f < 600; f++) {
          const z = -10 + f * 0.012, T = { x: 0, y: 1.5, z }, want = { x: 0.9, y: 1.5 + 6, z: z + 9 };
          box.z0 = z + 1.9; box.z1 = z + 2.2;
          p = exploreArmStep(arm, T, want, 1 / 60, cast);
          if (f > 120 && exploreArmLensGap(cast, p.x, p.y, p.z) < 0.3) clip++;
          if (prev) maxMove = Math.max(maxMove, Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) - 0.012);
          prev = { ...p };
        }
        out.side = { maxMove, clip, endX: p.x };
      }
      // (d) he walks out through a doorway in a wall with the view behind him: the lens never scrapes through
      // the wall over the door (it was carried through it), it comes after him
      {
        const W = [{ x0: -0.1, x1: 0.1, y0: 0, y1: 12, z0: -30, z1: -0.7 }, { x0: -0.1, x1: 0.1, y0: 0, y1: 12, z0: 0.7, z1: 30 }, { x0: -0.1, x1: 0.1, y0: 3.2, y1: 12, z0: -0.7, z1: 0.7 }];
        const cast = __cast(W);
        const arm = {}; let prev = null, maxMove = 0, clip = 0, p, blocked = 0;
        for (let f = 0; f < 900; f++) {
          const x = 4 - Math.min(8, f * 0.025), T = { x, y: 1.3, z: 0 }, want = { x: x + 5, y: 1.3 + 3, z: 0.3 };
          p = exploreArmStep(arm, T, want, 1 / 60, cast);
          if (exploreArmLensGap(cast, p.x, p.y, p.z) < 0.3) clip++;
          if (prev) maxMove = Math.max(maxMove, Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) - 0.025);
          prev = { ...p };
          if (f === 899) { const L = Math.hypot(p.x - T.x, p.y - T.y, p.z - T.z); blocked = cast(T, { x: (p.x - T.x) / L, y: (p.y - T.y) / L, z: (p.z - T.z) / L }, 0, L) < L; }
        }
        out.door = { maxMove, clip, blocked, end: p };
      }
      return JSON.stringify(out);
    })()`));
    const most = EXPLORE_SPEED_PER_FRAME;
    assert.ok(r.door.maxMove <= most, `largest move a frame (past his own walk) through the doorway: ${r.door.maxMove}`);
    assert.equal(r.door.clip, 0, 'frames with the lens within 0.3 of the wall round the doorway');
    assert.equal(r.door.blocked, false, `he is in sight at the end, through the doorway: ${JSON.stringify(r.door.end)}`);
    assert.ok(r.side.maxMove <= most, `largest move a frame along the wall: ${r.side.maxMove}`);
    assert.equal(r.side.clip, 0, `frames with the lens within 0.3 of the wall beside his line (ends at x ${r.side.endX})`);
    assert.ok(r.deck.maxMove <= most, `largest move a frame with the deck coming on: ${r.deck.maxMove}`);
    assert.ok(r.deck.endGap >= 0.35, `clear of the deck at the end: ${r.deck.endGap}`);
    assert.ok(r.walk.maxMove <= most, `largest move a frame (past his own walk) backing up to the wall: ${r.walk.maxMove}`);
    assert.equal(r.walk.clip, 0, 'frames with the lens within 0.3 of the wall');
  });
});

describe('Explore flown on through a building', { skip: !has }, () => {
  const fly = () => JSON.parse(run(`(() => { const keep = [exploreCam.arm, state.cameraMode, exploreCam.fly]; state.cameraMode = 'explore'; exploreCam.fly = null;
    const P = { x: 0, y: 2, z: -6 }, wall = (o, d, a, far) => { if (Math.abs(d.z) < 1e-9) return Infinity; const t = (0 - o.z) / d.z; return t >= a && t <= far ? t : Infinity; }; exploreCam.arm = { p: P, t: { x: 0, y: 0.5, z: -1 }, d: 5 };
    let most = 0, lag = 0, blind = 0, last = { ...P }; const V = (x, y, z) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } }), off = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), out = V(0, 0, 0), T = V(0, 0.5, -1);
    for (let i = 0; i < 300; i++) { T.z += 0.15; out.set(0, 2, T.z - 4.8); if (!exploreArmBehind(T, out, 1 / 60)) { const arm = exploreCam.arm || (exploreCam.arm = {}); exploreArmStep(arm, T, { x: out.x, y: out.y, z: out.z }, 1 / 60, wall, out); }
      if (i) most = Math.max(most, Math.hypot(out.x - last.x, out.y - last.y, out.z - last.z)); last = { x: out.x, y: out.y, z: out.z }; lag = Math.max(lag, off(out, T)); if (out.z < 0 && T.z > 0) blind++; }
    const r = { most, lag, blind: blind / 60, end: off(out, T) }; [exploreCam.arm, state.cameraMode, exploreCam.fly] = keep; return JSON.stringify(r); })()`));
  it('the lens comes after the view and is not left at the wall, nor leaps when it catches up', () => {
    const r = fly(); assert.ok(r.lag < 9, `left ${r.lag.toFixed(1)} u behind`); assert.ok(r.blind < 1.2, `behind the wall for ${r.blind.toFixed(1)} s`); assert.ok(r.end < 6, `${r.end.toFixed(1)} off at the end`); assert.ok(r.most < 5, `${r.most.toFixed(1)} u in a frame`);
  });
  it('an arm that begins close in goes on from where it is, not from the middle of the map', () => {
    const r = JSON.parse(run(`(() => { const arm = {}, T = { x: 50, y: 0, z: 50 }, a = exploreArmStep(arm, T, { x: 50, y: 0.2, z: 50.3 }, 1 / 60, () => Infinity), b = { ...a }, c = exploreArmStep(arm, T, { x: 50, y: 2, z: 54 }, 1 / 60, () => Infinity); return JSON.stringify(Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z)); })()`));
    assert.ok(r < 1, `${r} u in a frame`);
  });
});
