'use strict';

// The Follow camera is a third-person view over his shoulder (js/followcam.js). Jeremiah: "when kelo is walking between
// buildings there are a lot of jumps and zooming in and out". Here he walks a town of solid boxes at 30 frames a second
// and the view follows him with the game's own code (fcamWalkGoal for where it belongs, fcamLensStep for the lens):
// the lens never jumps and is never in a wall, the distance keeps to one length outdoors and a shorter one under a
// roof, something thin between does not draw it in, and the player's own turn of the view goes back behind him.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const run = loadBundle().run;
const has = run('typeof fcamLensStep === "function" && typeof fcamWalkGoal === "function"');

const SETUP = `
  globalThis.__hit = (b, o, d, near, far) => {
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
  // walk(path, boxes, opts): he walks the points at opts.speed; every frame's lens, distance and what was wrong
  globalThis.__walk = (path, boxes, opts = {}) => {
    const dt = 1 / 30, speed = opts.speed || 4, V = fcamView;
    let clock = 1e6;
    globalThis.performance = { now: () => clock };
    const D0 = Date.now; Date.now = () => clock;
    const cast0 = fcamCast, k0 = keloGroup, solid = boxes.slice();
    const cast = (o, d, near, far) => { let h = Infinity; for (const b of solid) h = Math.min(h, __hit(b, o, d, near, far)); return h <= far ? h : Infinity; };
    fcamCast = cast;
    keloGroup = { rotation: { y: 0 }, position: { x: 0, y: 0, z: 0 } };
    state.riding = null;
    fcamLetGo(); V.zoom = 1; V.inside = false; V.insideT = 0; V.base = FCAM_OUT.dist; V.basePitch = FCAM_OUT.pitch; V.cuts = 0; V.roofAt = -1e9; V.bias = 0;
    fcamState.lastUserOrbitAt = -1e9;
    const pos = { x: path[0][0], z: path[0][1] }, first = Math.atan2(path[1][0] - pos.x, path[1][1] - pos.z);
    keloGroup.rotation.y = first;
    const spot = { x: pos.x, y: 2.23, z: pos.z };
    exploreCam.goal = { target: spot, yaw: first + Math.PI, pitch: FCAM_OUT.pitch, dist: FCAM_OUT.dist };
    exploreCam.cur = { target: { ...spot }, yaw: first + Math.PI, pitch: FCAM_OUT.pitch, dist: FCAM_OUT.dist };
    const cp = Math.cos(FCAM_OUT.pitch);
    V.on = true; V.stepYaw = undefined; V.short = false; V.blockT = V.clearT = V.stuckT = 0; V.quick = 1; V.roomT = 0;
    V.s = { x: spot.x, y: spot.y + FCAM_UP, z: spot.z };
    V.p = { x: V.s.x + Math.sin(first + Math.PI) * cp * FCAM_OUT.dist, y: V.s.y + Math.sin(FCAM_OUT.pitch) * FCAM_OUT.dist, z: V.s.z + Math.cos(first + Math.PI) * cp * FCAM_OUT.dist };
    const out = { frames: 0, inside: 0, near: 0, maxMove: 0, maxRel: 0, reversals: 0, dists: [], yaws: [], lens: [], bad: null };
    let i = 1, still = 0, ext = null, dirn = 0;
    const g = exploreCam.goal, c = exploreCam.cur;
    while (still < (opts.after || 2)) {
      clock += dt * 1000;
      if (i < path.length) {
        let go = speed * dt;
        while (go > 0 && i < path.length) {
          const dx = path[i][0] - pos.x, dz = path[i][1] - pos.z, L = Math.hypot(dx, dz);
          if (L > 1e-6) keloGroup.rotation.y = Math.atan2(dx, dz);
          if (L <= go) { pos.x = path[i][0]; pos.z = path[i][1]; go -= L; i++; } else { pos.x += dx / L * go; pos.z += dz / L * go; go = 0; }
        }
      } else still += dt;
      if (opts.each) opts.each(out, solid, pos, clock);
      spot.x = pos.x; spot.z = pos.z;
      fcamWalkGoal(dt);
      const k = 1 - Math.exp(-9 * dt), k5 = 1 - Math.exp(-7 * dt);
      c.yaw += (g.yaw - c.yaw) * k; c.pitch += (g.pitch - c.pitch) * k; c.dist += (g.dist - c.dist) * k;
      for (const a of ['x', 'y', 'z']) c.target[a] += (spot[a] - c.target[a]) * k5;
      const p0 = { ...V.p }, s0 = { ...V.s }, cuts = V.cuts;
      fcamLensStep(V, { x: c.target.x, y: c.target.y + FCAM_UP, z: c.target.z }, c.yaw, c.pitch, c.dist, dt, cast, null);
      const P = V.p, move = Math.hypot(P.x - p0.x, P.y - p0.y, P.z - p0.z);
      out.frames++; out.maxMove = Math.max(out.maxMove, move);
      out.maxRel = Math.max(out.maxRel, Math.hypot(P.x - p0.x - V.s.x + s0.x, P.y - p0.y - V.s.y + s0.y, P.z - p0.z - V.s.z + s0.z));
      if (solid.some(b => P.x > b.x0 && P.x < b.x1 && P.y > b.y0 && P.y < b.y1 && P.z > b.z0 && P.z < b.z1)) { out.inside++; out.bad = out.bad || { P: { ...P }, pos: { ...pos } }; }
      const d = Math.hypot(P.x - V.s.x, P.y - V.s.y, P.z - V.s.z);
      out.dists.push(d); out.yaws.push(c.yaw); out.lens.push([P.x, P.y, P.z]);
      if (ext === null) ext = d; else if (dirn >= 0 ? d > ext : d < ext) ext = d; else if (Math.abs(d - ext) > 0.3) { dirn = d > ext ? 1 : -1; ext = d; out.reversals++; }
    }
    out.cuts = V.cuts; out.zoom = V.zoom; out.heading = keloGroup.rotation.y;
    fcamCast = cast0; keloGroup = k0; Date.now = D0;
    return out;
  };
  globalThis.__box = (x0, x1, z0, z1, y1 = 8, y0 = 0) => ({ x0, x1, y0, y1, z0, z1 });
`;
const sim = body => JSON.parse(run(`(() => { ${SETUP} ${body} })()`));
const brief = 'const brief = o => ({ ...o, dists: undefined, yaws: undefined, lens: undefined, end: o.dists[o.dists.length - 1], min: Math.min(...o.dists), max: Math.max(...o.dists) });';

describe('follow camera: third person over his shoulder', () => {
  it('exists (js/followcam.js)', () => assert.ok(has, 'fcamLensStep and fcamWalkGoal are missing'));

  it('a walk between buildings and round their corners: no jump, no zooming in and out, never in a wall', { skip: !has }, () => {
    const r = sim(`${brief}
      // two rows of houses, a lane 7 wide between them, and gaps he turns into
      const boxes = [__box(-14, -4, 0, 12), __box(4, 14, 0, 12), __box(-14, -4, 19, 31), __box(4, 14, 19, 31), __box(-14, -4, 38, 50), __box(4, 14, 38, 50)];
      const path = [[0, -14], [0, 15.5], [20, 15.5], [20, 34.5], [0, 34.5], [0, 15.5], [-20, 15.5], [-20, 34.5], [0, 34.5], [0, 60]];
      const slow = __walk(path, boxes, { speed: 4 }), fast = __walk(path, boxes, { speed: 8.5 });
      return JSON.stringify({ slow: brief(slow), fast: brief(fast) });`);
    for (const [k, o, speed] of [['walking', r.slow, 4], ['running', r.fast, 8.5]]) {
      assert.equal(o.inside, 0, `${k}: in a wall ${JSON.stringify(o.bad)}`);
      assert.equal(o.cuts, 0, `${k}: no cut`);
      assert.ok(o.maxMove < speed / 30 + 0.45, `${k}: largest one-frame move ${o.maxMove.toFixed(2)}`);
      assert.ok(o.reversals <= 6, `${k}: the distance changed direction ${o.reversals} times on 9 corners`);
      assert.ok(Math.abs(o.end - run('FCAM_OUT.dist')) < 0.1, `${k}: back at its usual distance (${o.end.toFixed(2)})`);
    }
  });

  it('through a door into a room and out again: shorter inside, blended, and through the doorway, not the wall', { skip: !has }, () => {
    const r = sim(`${brief}
      // a room 16 x 14 with a roof, a door 1.8 wide and 3.4 high
      const boxes = [__box(-8, -0.9, 0, 0.4, 6), __box(0.9, 8, 0, 0.4, 6), __box(-0.9, 0.9, 0, 0.4, 6, 3.4), __box(-8, -7.6, 0, 14, 6), __box(7.6, 8, 0, 14, 6), __box(-8, 8, 13.6, 14, 6), __box(-8, 8, 0, 14, 6.4, 6)];
      const o = __walk([[0, -12], [0, 8], [4, 8], [4, 9], [0, 6], [0, -14]], boxes, { speed: 4 });
      let through = 0; for (let i = 1; i < o.lens.length; i++) { const a = o.lens[i - 1], b = o.lens[i]; if ((a[2] - 0.2) * (b[2] - 0.2) < 0) { through++; if (Math.abs(b[0]) > 0.9 || b[1] > 3.4) o.wall = b; } }
      const mid = o.dists[Math.round((20 / 4 + 0.5) * 30)];
      return JSON.stringify({ ...brief(o), through, mid, wall: o.wall });`);
    assert.equal(r.inside, 0, JSON.stringify(r.bad));
    assert.equal(r.cuts, 0);
    assert.equal(r.through, 2, 'the lens came in after him and went out after him');
    assert.equal(r.wall, undefined, 'through the opening');
    assert.ok(r.mid < 4.2, `shorter inside: ${r.mid.toFixed(2)}`);
    assert.ok(r.maxMove < 0.6, `largest one-frame move ${r.maxMove.toFixed(2)}`);
    assert.ok(Math.abs(r.end - run('FCAM_OUT.dist')) < 0.1, `its usual distance outside again (${r.end.toFixed(2)})`);
  });

  it('a door that shuts behind him: the lens is let through where he went, once', { skip: !has }, () => {
    const r = sim(`${brief}
      const door = __box(-0.9, 0.9, 0.1, 0.3, 3.4);
      const boxes = [__box(-30, -0.9, 0, 0.4), __box(0.9, 30, 0, 0.4), __box(-0.9, 0.9, 0, 0.4, 8, 3.4)];
      let asked = 0;
      // (it shuts as soon as he is 1.5 past it; cast.open, js/followcam.js, stands for the fade of its leaf)
      const each = (o, solid, pos) => { if (!o.shut && pos.z > 1.8) { o.shut = 1; solid.push(door); }
        fcamCast.open = (a, b) => { asked++; const i = solid.indexOf(door); if (i >= 0 && (a.z - 0.2) * (b.z - 0.2) <= 0) solid.splice(i, 1); }; };
      const o = __walk([[0, -12], [0, 6], [14, 6]], boxes, { speed: 4, each, after: 5 });
      return JSON.stringify({ ...brief(o), asked, z: o.lens[o.lens.length - 1][2] });`);
    assert.ok(r.asked > 0, 'the shut door was found on his own steps');
    assert.ok(r.z > 0.4, 'the lens is on his side of it');
    assert.equal(r.cuts, 0);
    assert.equal(r.inside, 0);
  });

  it('driving, with the way behind him shut: in along the line to him, not a cut across to the other side', { skip: !has }, () => {
    // (he turned round in the car: behind him is now on the far side of a house; he leaves no steps to follow)
    const r = JSON.parse(run(`(() => { ${SETUP}
      const box = __box(-20, 20, 3, 11);
      const cast = (o, d, near, far) => { let t0 = near, t1 = far; for (const a of ['x', 'y', 'z']) { const lo = box[a + '0'], hi = box[a + '1']; if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo || o[a] > hi) return Infinity; continue; }
        const p = (lo - o[a]) / d[a], q = (hi - o[a]) / d[a]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } return t0 <= t1 ? t0 : Infinity; };
      const S = { x: 0, y: 2, z: 12 }, V = { p: { x: 9, y: 2, z: 12 }, s: { ...S }, trail: [], blockT: 0, clearT: 0, stuckT: 0, short: false, reach: 99, cuts: 0, quick: 3 };
      let most = 0; for (let i = 0; i < 300; i++) { const q = { ...V.p }; fcamLensStep(V, S, Math.PI, 0, 14, 1 / 30, cast, null); most = Math.max(most, Math.hypot(V.p.x - q.x, V.p.y - q.y, V.p.z - q.z)); }
      return JSON.stringify({ most, cuts: V.cuts, p: V.p }); })()`));
    assert.equal(r.cuts, 0, JSON.stringify(r));
    assert.ok(r.most < 1, `largest move ${r.most.toFixed(2)}`);
  });

  it('driving, shut off from behind him: along his steps it stops 6 u short of what he drives; on foot it comes nearer', { skip: !has }, () => {
    // (backing into a bay it came along his trail to 1.5 u from him, through the mixer's drum, and swung round there)
    const near = rideT => JSON.parse(run(`(() => { ${SETUP}
      const wall = __box(-20, 20, 10.3, 13), up = FCAM_UP, cast = (o, d, a, far) => { const h = __hit(wall, o, d, a, far); return h <= far ? h : Infinity; };
      const S = { x: 0, y: 2, z: 10 }, V = { p: { x: 0, y: 2, z: 0 }, s: { ...S }, trail: [1, 2.5, 4, 5.5, 7, 8.5].map(z => ({ x: 0, y: 2 - up, z })), rideT: ${rideT}, still: 0, blockT: 0, clearT: 0, stuckT: 0, short: false, reach: 99, cuts: 0, quick: 1 };
      let least = 99; for (let i = 0; i < 300; i++) { fcamLensStep(V, S, 0, 0, 14, 1 / 30, cast, null); least = Math.min(least, Math.hypot(V.p.x - S.x, V.p.y - S.y, V.p.z - S.z)); }
      return JSON.stringify({ least, cuts: V.cuts }); })()`));
    const ride = near(5), foot = near(0);
    assert.equal(ride.cuts, 0); assert.ok(ride.least > 5.9, `driving, nearest ${ride.least.toFixed(2)}`);
    assert.ok(foot.least < 3, `on foot, nearest ${foot.least.toFixed(2)}`);
  });

  it('neither his steps nor he in sight: what stands between opens, and the lens comes through, no cut', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      let solid = [__box(-30, 30, 3, 3.4)], opened = 0;
      const cast = (o, d, near, far) => { let best = Infinity; for (const box of solid) { let t0 = near, t1 = far; for (const a of ['x', 'y', 'z']) { const lo = box[a + '0'], hi = box[a + '1']; if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo || o[a] > hi) t1 = -1; continue; }
        const p = (lo - o[a]) / d[a], q = (hi - o[a]) / d[a]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 <= t1 && t0 < best) best = t0; } return best; };
      cast.open = () => { opened++; solid = []; };
      const S = { x: 0, y: 2, z: 10 }, V = { p: { x: 4, y: 2, z: 0 }, s: { ...S }, trail: [], blockT: 0, clearT: 0, stuckT: 0, short: false, reach: 99, cuts: 0, quick: 1 };
      let most = 0; for (let i = 0; i < 300; i++) { const q = { ...V.p }; fcamLensStep(V, S, 0, 0, 4, 1 / 30, cast, null); most = Math.max(most, Math.hypot(V.p.x - q.x, V.p.y - q.y, V.p.z - q.z)); }
      return JSON.stringify({ most, opened, cuts: V.cuts, off: Math.hypot(V.p.x, V.p.z - 14) }); })()`));
    assert.equal(r.cuts, 0, JSON.stringify(r)); assert.equal(r.opened, 1);
    assert.ok(r.most < 0.6, `largest move ${r.most.toFixed(2)}`); assert.ok(r.off < 0.3, 'behind him again');
  });

  it('he turns back past his own lens in a narrow place: it goes round him, and the picture turns at a limited pace', { skip: !has }, () => {
    // (the garage hall, on his way with the helmet: the lens met him at 0.3 u and the view swung 0.74 rad in one frame)
    const r = sim(`
      const boxes = [__box(-9, -1.6, -20, 20, 8), __box(1.6, 9, -20, 20, 8), __box(-9, 9, 9, 9.4, 8), __box(-9, 9, -20, 20, 8.4, 8)];
      const V = fcamView; let most = 0, free = 0, least = 99, was = null, dir = null;
      const each = () => { const P = V.p, S = V.s; if (!was) V.dir = null; was = 1; const x = S.x - P.x, y = S.y - P.y, z = S.z - P.z, L = Math.hypot(x, y, z), n = { x: x / L, y: y / L, z: z / L };
        least = Math.min(least, Math.hypot(x, z)); if (dir) free = Math.max(free, Math.acos(Math.min(1, dir.x * n.x + dir.y * n.y + dir.z * n.z))); dir = n;
        const d0 = V.dir && { ...V.dir }; fcamSwing(V, S.x, S.y, S.z, 1 / 30); const d = V.dir; if (d0) most = Math.max(most, Math.acos(Math.min(1, d0.x * d.x + d0.y * d.y + d0.z * d.z))); };
      const o = __walk([[0, -12], [0, 7.5], [0.2, 2], [0, 7.8], [0, -10]], boxes, { speed: 2, each });
      return JSON.stringify({ most, free, least, inside: o.inside, cuts: o.cuts });`);
    assert.equal(r.inside, 0); assert.equal(r.cuts, 0);
    assert.ok(r.least > 0.6, `nearest to him ${r.least.toFixed(2)}`);
    assert.ok(r.most < 0.16, `the picture turned ${r.most.toFixed(2)} rad in a frame`);
  });

  it('on foot, its place on the other side of him: round him, not through him', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const S = { x: 0, y: 2, z: 0 }, V = { p: { x: 0.02, y: 2, z: 3 }, s: { ...S }, trail: [], still: 0, blockT: 0, clearT: 0, stuckT: 0, short: false, reach: 99, cuts: 0, quick: 1 };
      let least = 99; for (let i = 0; i < 200; i++) { fcamLensStep(V, S, Math.PI, 0, 3.7, 1 / 30, () => Infinity, null); least = Math.min(least, Math.hypot(V.p.x, V.p.z)); }
      return JSON.stringify({ least, off: Math.hypot(V.p.x, V.p.z + 3.7) }); })()`));
    assert.ok(r.least > 0.95, `nearest to him ${r.least.toFixed(2)}`); assert.ok(r.off < 0.3, `it got there (${r.off.toFixed(2)} off)`);
  });

  it('he in his room, its door shut before the lens: one cut in to him after a second and a half, not four seconds of door', { skip: !has }, () => {
    const cutAt = outside => JSON.parse(run(`(() => { ${SETUP}
      const room = [__box(-3, 3, 4, 4.2), __box(-3, 3, -3, -2.8), __box(-3.2, -3, -3, 4.2), __box(3, 3.2, -3, 4.2)], cast = (o, d, a, far) => { let h = Infinity; for (const b of room) h = Math.min(h, __hit(b, o, d, a, far)); return h <= far ? h : Infinity; };
      const S = { x: 0, y: 2, z: 2 }, V = { p: { x: 1, y: 2, z: 5 }, s: { ...S }, trail: [{ x: 1.5, y: 2 - FCAM_UP, z: 5.2 }], still: 3, blockT: 0, clearT: 0, stuckT: 0, lostT: 0, short: false, reach: 99, cuts: 0, quick: 1 };
      let t = 0; for (; t < 8 && !V.cuts; t += 1 / 30) { V.lostT = ${outside} ? V.lostT + 1 / 30 : 0; fcamLensStep(V, S, Math.PI, 0, 3, 1 / 30, cast, null); }
      return JSON.stringify({ t, cuts: V.cuts, z: V.p.z }); })()`));
    const r = cutAt(true); assert.equal(r.cuts, 1); assert.ok(r.t > 1.5 && r.t < 2.4, `after ${r.t.toFixed(1)} s`); assert.ok(r.z < 4, 'in the room with him');
  });

  it('something thin between them does not draw the view in', { skip: !has }, () => {
    const r = sim(`${brief}
      const posts = []; for (let z = 0; z < 40; z += 4) posts.push(__box(-0.15, 0.15, z, z + 0.3, 5));
      const o = __walk([[-1.2, -14], [-1.2, 50]], posts, { speed: 4 });
      return JSON.stringify(brief(o));`);
    assert.equal(r.inside, 0);
    assert.ok(r.min > run('FCAM_OUT.dist') - 0.8, `nearest ${r.min.toFixed(2)}`);
    assert.ok(r.reversals <= 2, `distance reversals ${r.reversals}`);
  });

  it("the player turns and zooms it: it stays while touched, then goes back behind him; the zoom is kept", { skip: !has }, () => {
    const r = sim(`${brief}
      let n = 0, held = null, before = null;
      const each = (o, solid, pos, clock) => { n++; if (n >= 60 && n < 120) { fcamState.lastUserOrbitAt = clock; exploreCam.goal.yaw += 0.03; if (n < 80) exploreCam.goal.dist *= 1.02; } if (n === 60) before = exploreCam.goal.yaw; if (n === 200) held = exploreCam.goal.yaw; };
      const o = __walk([[0, 0], [0, 60]], [], { speed: 4, each });
      const off = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      return JSON.stringify({ ...brief(o), held: off(held - before - 1.8), end2: off(o.yaws[o.yaws.length - 1] - Math.PI), base: FCAM_OUT.dist });`);
    assert.ok(r.held < 0.04, `left where he turned it for 3 s (off by ${r.held.toFixed(3)})`);
    assert.ok(r.end2 < 0.05, `then behind him again (off by ${r.end2.toFixed(3)})`);
    assert.ok(r.zoom > 1.3 && Math.abs(r.end - r.base * r.zoom) < 0.15, `zoom ${r.zoom.toFixed(2)} kept: ${r.end.toFixed(2)}`);
  });
});

describe('follow camera: driving', () => {
  it('into a vehicle that faces the other way: the view goes round at a limited pace', () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const k0 = keloGroup, sv = { cameraMode: state.cameraMode, riding: state.riding, vehicles: state.vehicles, botRotY: state.botRotY }, D0 = Date.now, gl = exploreCam.goal, fl = exploreCam.fly;
      keloGroup = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }; exploreCam.fly = null; exploreCam.goal = { yaw: 0, pitch: 0.3, dist: 6, target: { x: 0, y: 2, z: 0 } };
      Object.assign(state, { cameraMode: 'follow', riding: 'v1', vehicles: [{ id: 'v1', kind: 'car' }], botRotY: 0.2 }); fcamState.lastUserOrbitAt = 0;
      const y0 = fcamIsYielded; fcamIsYielded = () => false; let most = 0;   // (the sandbox's document finds every element, an open viewer too)
      Object.assign(fcamFwdVec, { set() { return this; }, applyQuaternion() { this.x = Math.sin(0.2); this.z = Math.cos(0.2); return this; } }); for (const q of [fcamQuatCur, fcamQuatGoal]) Object.assign(q, { copy() { return this; }, slerp() { return this; }, setFromAxisAngle() { return this; } });
      for (let i = 0; i < 240; i++) { const y = exploreCam.goal.yaw; fcamChaseUpdate(1 / 30); most = Math.max(most, Math.abs(exploreCam.goal.yaw - y) * 30); }
      const left = Math.abs(fcamWrapAngle(exploreCam.goal.yaw - 0.2 - Math.PI));
      fcamIsYielded = y0; keloGroup = k0; Object.assign(state, sv); exploreCam.goal = gl; exploreCam.fly = fl; Date.now = D0;
      return JSON.stringify({ most, left }); })()`));
    assert.ok(r.most <= 1.41, `${r.most.toFixed(2)} radians a second`); assert.ok(r.left < 0.05, 'and ends up behind it');
  });
});

describe('follow camera: the wall of the room he is in', () => {
  const at = (boxes, dist) => JSON.parse(run(`(() => { ${SETUP}
    const solid = ${boxes};
    const cast = (o, d, near, far) => { let best = Infinity; for (const box of solid) { let t0 = near, t1 = far; for (const a of ['x', 'y', 'z']) { const lo = box[a + '0'], hi = box[a + '1']; if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo || o[a] > hi) t1 = -1; continue; }
      const p = (lo - o[a]) / d[a], q = (hi - o[a]) / d[a]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 <= t1 && t0 < best) best = t0; } return best; };
    const w = fcamWallAt(cast, { x: 0, y: 2.5, z: 0 }, 0, 0.1, 3.7); return JSON.stringify(w === Infinity ? 99 : w); })()`));
  it('ends the boom in front of a wall, not at a machine, and goes through an open door', () => {
    const wall = at('[__box(-5, 5, 2.5, 2.8)]');
    assert.ok(wall > 1.5 && wall < 2.1, `in front of the wall: ${wall}`);
    assert.equal(at('[__box(-1.5, 1.5, 2, 3, 3.3)]'), 99, 'a machine only fades');
    assert.equal(at('[__box(-5, -0.7, 2.5, 2.8), __box(0.7, 5, 2.5, 2.8)]'), 99, 'an open door');
    assert.equal(at('[__box(-5, 5, 9, 9.3)]'), 99, 'a wall further off');
  });
});

describe('follow camera: no pumping while he stands', () => {
  it('room behind him that comes and goes: it lets out ever more rarely', () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      // (a wall that is nearer whenever the lens has come out past 2.2, as when what it looks at moves with it)
      let near = false; const V = { p: { x: 0, y: 2, z: 1.3 }, s: { x: 0, y: 2, z: 0 }, trail: [], still: 5, blockT: 1, clearT: 0, stuckT: 0, short: true, reach: 1.3, cuts: 0, quick: 1 };
      const cast = (o, d, a, far) => { const z = near ? 1.9 : 3.2; if (d.z < 1e-6) return Infinity; const h = (z - o.z) / d.z; return h >= a && h <= far ? h : h < 0 ? 0 : Infinity; };
      let turns = 0, late = 0, ext = 1.3, dir = 0; for (let i = 0; i < 30 * 60; i++) { if (V.p.z > 2.2) near = true; if (V.p.z < 1.5) near = false; fcamLensStep(V, { x: 0, y: 2, z: 0 }, 0, 0, 3.7, 1 / 30, cast, null);
        const D = V.p.z; if (dir >= 0 ? D > ext : D < ext) ext = D; else if (Math.abs(D - ext) > 0.3) { dir = D > ext ? 1 : -1; ext = D; turns++; if (i > 900) late++; } }
      return JSON.stringify({ turns, late }); })()`));
    assert.ok(r.late <= 8, JSON.stringify(r) + ' direction changes in a minute, the second half of it');
  });

  it('squeezed in close behind him out of doors: off again at once as he walks on or the view swings round him, however long the wait had grown', () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const go = more => { const S = { x: 0, y: 2, z: 0 }, V = { p: { x: 0, y: 2, z: 1.2 }, s: { ...S }, trail: [], still: 0, yawV: 0, rideT: 0, blockT: 1, clearT: 0, stuckT: 0, short: true, reach: 1.2, room: 1.2, hold: 5.6, pumps: 3, outFor: 1, cuts: 0, quick: 1, inside: false, ...more };
        let t = 0; for (; t < 9 && V.p.z < FCAM_NEED - 0.2; t += 1 / 30) fcamLensStep(V, S, 0, 0, 6.2, 1 / 30, () => Infinity, null); return +t.toFixed(2); };
      return JSON.stringify({ walks: go({}), turns: go({ still: 5, yawV: 1 }), stands: go({ still: 5 }) }); })()`));
    assert.ok(r.walks < 1.2, 'he walks: ' + r.walks + ' s'); assert.ok(r.turns < 1.2, 'the view turns: ' + r.turns + ' s'); assert.ok(r.stands > 3, 'he stands: it still waits, ' + r.stands + ' s');
  });

  it('asked to another place half way round him, the lens takes the shorter way there and not the whole circle', () => {
    const r = JSON.parse(run(`(() => { const V = fcamView; V.inside = false; V.wayTo = 1; V.wayFor = -2.28; V.wayT = 0.5; V.turnTo = -0.23; const c = fcamCast, b = fcamHouseBehind; const k = { ...V.s }; V.s.x = 5000; V.s.z = 5000; V.zoom = 1;
      const kept = fcamWayRound(Object.assign(V, { turnTo: -2.2 }), -1.56, 1 / 30); V.wayTo = 1; V.wayFor = -2.28; V.wayAt = 0; V.turnTo = -0.23; const anew = fcamWayRound(V, -1.56, 1 / 30); Object.assign(V.s, k); fcamLetGo(); return JSON.stringify({ kept, anew }); })()`));
    assert.ok(r.kept > 4, 'the same place: it keeps to its way, ' + r.kept); assert.equal(r.anew, -1.56);
  });

  it('swung round by the player outdoors, the lens keeps off a lamp post it passes, wherever the post stands', { skip: !has }, () => {
    const r = JSON.parse(run(`(() => { ${SETUP}
      const out = [];
      for (let k = 0; k < 24; k++) {
        // a round post, 0.08 thick, near the circle the lens goes on
        const a0 = 1 + k * 0.1, R = 6 + (k % 5 - 2) * 0.12, post = { x: Math.sin(a0) * R, z: Math.cos(a0) * R, r: 0.08 };
        const cast = (o, d, near, far) => { const x = o.x - post.x, z = o.z - post.z, a = d.x * d.x + d.z * d.z; if (a < 1e-9) return Infinity; const b = x * d.x + z * d.z, c = x * x + z * z - post.r * post.r, q = b * b - a * c; if (q < 0) return Infinity; const t = (-b - Math.sqrt(q)) / a; return t >= near && t <= far ? t : Infinity; };
        const S = { x: 0, y: 2, z: 0 }, V = { p: { x: 0, y: 2, z: 6 }, s: { ...S }, trail: [], blockT: 0, clearT: 0, stuckT: 0, short: false, reach: 99, cuts: 0, quick: 5, inside: false };
        let least = 9; for (let i = 0; i < 150; i++) { fcamLensStep(V, S, Math.min(4.2, i * 0.04), 0, 6, 1 / 30, cast, null); least = Math.min(least, Math.hypot(V.p.x - post.x, V.p.z - post.z) - post.r); }
        out.push(+least.toFixed(2));
      }
      return JSON.stringify(out); })()`));
    assert.ok(Math.min(...r) >= 0.25, 'nearest to the post: ' + r.join(' '));
  });
});

// (the lathe on Low took 3 to 7 % longer: the lens at rest changed by its last digit, and every lamp went to the graphics card again)
it('a lens at rest stays the same number for number, and one that moves is never left behind', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/followcam.js'), 'utf8');
  const a = src.indexOf('const FCAM_REST'), b = src.indexOf('\n}\n', a) + 3, ctx = require('node:vm').createContext({ Math });
  require('node:vm').runInContext(src.slice(a, b) + '\nthis.put = fcamPut; this.lens = fcamPutLens; this.REST = FCAM_REST;', ctx);
  const v = { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, seen = new Set();
  for (let i = 0; i < 200; i++) { ctx.put(v, ctx.lens, 44.127 + (i % 3) * 7.1e-15, 15.823, -53.363 - (i % 2) * 7.1e-15); seen.add([v.x, v.y, v.z].join()); }
  assert.equal(seen.size, 1, 'it still changes by its last digit');
  for (let i = 1; i <= 1000; i++) { const x = 44.127 + i * 3e-7; ctx.put(v, ctx.lens, x, 15.823, -53.363); assert.ok(Math.abs(v.x - x) <= ctx.REST, 'left behind by ' + (v.x - x)); }
  for (const f of ['camera.position.set(V.p', 'controls.target.set(V.look']) assert.ok(!src.includes(f), f + ' goes round it');
});

// (BUG-647: off the seat the excavator was a thing in the way at once, all of it faded and he hung in the air on its step)
it('the machine he climbs out of stays his, solid and at the ride\'s distance, until he is down', () => {
  const r = run(`(() => {
    const keep = [state.riding, state.vehicles, keloClip.cur, keloCab.last, keloGroup, vehicleMeshes.exc1, exploreCam.goal, exploreArmMeshes, state.cameraMode, fcamIsYielded], out = {};
    try {
      const mesh = { parent: null }; vehicleMeshes.exc1 = mesh; state.vehicles = [{ id: 'exc1', kind: 'excavator', x: 0, z: 0 }]; keloGroup = { position: { x: 0, y: 1, z: 2 }, rotation: { y: 0 } };
      exploreArmMeshes = () => []; fcamIsYielded = () => false; exploreCam.goal = { yaw: Math.PI, pitch: 0.35, dist: 17.5, target: { x: 0, y: 2, z: 0 } }; state.cameraMode = 'follow';
      const look = () => { fcamGather({ x: 0, y: 2, z: 0 }, 8); return [fcamRide() || null, fcamOwn === mesh]; };
      state.riding = 'exc1'; keloClip.cur = null; keloCab.last = { id: 'exc1' }; out.drives = look();
      state.riding = null; keloClip.cur = { A: { name: 'drive' }, phase: 'out' }; out.climbs = look();
      fcamState.heading = Math.PI / 2; for (let i = 0; i < 240; i++) fcamChaseUpdate(1 / 30); out.dist = exploreCam.goal.dist; out.turn = fcamWrapAngle(exploreCam.goal.yaw - Math.atan2(fcamFwdVec.x, fcamFwdVec.z) - Math.PI);
      keloClip.cur = null; out.down = look();
    } finally { [state.riding, state.vehicles, keloClip.cur, keloCab.last, keloGroup, vehicleMeshes.exc1, exploreCam.goal, exploreArmMeshes, state.cameraMode, fcamIsYielded] = keep; }
    return JSON.stringify(out);
  })()`), o = JSON.parse(r);
  assert.deepEqual([o.drives, o.climbs, o.down], [['exc1', true], ['exc1', true], [null, false]]);
  assert.ok(o.dist > 9 && o.dist < 13, 'stands ' + o.dist + ' off');
  assert.ok(Math.abs(Math.abs(o.turn) - 0.65) < 0.03, 'turned ' + o.turn + ' to his side');
});

describe('down a wide stair (BUG-794)', { skip: !has }, () => {
  // sixteen steps of 0.3 by 0.42, 6 u wide, and the lens as high over him as the game had it on LA's stairs (2.2 u), down from 4.8 to 0 along x; the floors before and after it
  const go = down => JSON.parse(run(`(() => { ${SETUP}
    const n = 16, r = 0.3, t = 0.42, top = n * r, B = [{ x0: -14, x1: 0, y0: -1, y1: top, z0: -3, z1: 3 }, { x0: n * t, x1: 24, y0: -1, y1: 0, z0: -3, z1: 3 }]; for (let i = 0; i < n; i++) B.push({ x0: i * t, x1: (i + 1) * t, y0: -1, y1: top - (i + 1) * r, z0: -3, z1: 3 });
    const clock1 = () => performance.now(); const at = x => x < 0 ? top : x > n * t ? 0 : top - x / t * r; let hid = 0, looks = 0, most = 0; const P0 = [];
    const r1 = __walk(${down} ? [[-8, 0], [16, 0]] : [[16, 0], [-8, 0]], B, { speed: 2.4, each: (out, solid, pos) => { const y = at(pos.x); keloGroup.position.y = y; fcamView.roofNow = fcamView.inside = true; fcamView.roofAt = clock1(); fcamView.insideT = 0; exploreCam.goal.target.y = y + 1.3; if (out.frames < 2) { exploreCam.cur.target.y = y + 1.3; if (!P0.length) { fcamView.p.y += y; fcamView.s.y += y; P0.push(1); } }
      most = Math.max(most, exploreCam.goal.pitch); if (pos.x < 0.4 || pos.x > n * t + 1) return; looks++; const L = fcamView.p, d = { x: pos.x - L.x, y: y + 0.15 - L.y, z: pos.z - L.z }, l = Math.hypot(d.x, d.y, d.z); if (solid.some(b => __hit(b, L, { x: d.x / l, y: d.y / l, z: d.z / l }, 0, l) < l - 0.2)) hid++; } });
    return JSON.stringify({ hid: hid / looks, looks, most, end: exploreCam.goal.pitch, out: FCAM_IN.pitch, inside: r1.inside, move: r1.maxMove }); })()`));
  it('his feet are seen over the edges of the steps, the view no jump, and level again after it', () => {
    const r = go(true); assert.ok(r.looks > 50, JSON.stringify(r)); assert.ok(r.hid < 0.1, 'feet hidden ' + JSON.stringify(r)); assert.equal(r.inside, 0); assert.ok(r.move < 0.95, 'moves ' + r.move + ' (0.94 as the scene is set up, the same without)'); assert.ok(Math.abs(r.end - r.out) < 0.03, 'level again: ' + r.end);
  });
  it('up the same stair nothing is different', () => { const r = go(false); assert.ok(r.most <= 0.241, JSON.stringify(r)); });
});
describe('down a stair into one of LA\'s buildings (BUG-794)', { skip: !has }, () => {
  it('its box no longer stands between them as he comes down through its roof; it does while he is on it, or beside it', () => {
    const r = JSON.parse(run(`(() => { const keep = [exploreArmMeshes, fcamLook, fcamView.on];
      globalThis.laInLaArea = () => true; globalThis.laCamBuildingBoxes = () => [{ x: 0, z: 0, hw: 15, hd: 20, roof: 7.8 }]; exploreArmMeshes = () => []; fcamLook = () => {}; fcamView.on = false;
      const n = (x, y) => { fcamGather({ x, y, z: 0 }, 8); return fcamBoxes.length; }; try { return JSON.stringify([n(0, 7.8 + 1.8), n(0, 8.2), n(0, 7), n(17, 8.2)]); }
      finally { [exploreArmMeshes, fcamLook, fcamView.on] = keep; delete globalThis.laInLaArea; delete globalThis.laCamBuildingBoxes; fcamBoxes = []; } })()`));
    assert.deepEqual(r, [1, 0, 0, 1]);
  });
});
describe('the windows of a parked vehicle', { skip: !has }, () => {
  it('hold the lens; a see-through thing that is no window of one does not, nor a pane that is not drawn', () => {
    const r = JSON.parse(run(`(() => { const mk = (name, parent) => ({ name, parent, visible: true, material: { transparent: true, opacity: 0.15 }, userData: {} }), car = { name: 'mixer', visible: true }, house = { name: 'shop', visible: true }; vehicleMeshes.__m = car;
      try { const pane = mk('body_glass', car), off = mk('door_glass', car); off.visible = false; return JSON.stringify([pane, mk('shadow', car), mk('body_glass', house), off].map(o => fcamSolid(o))); } finally { delete vehicleMeshes.__m; } })()`));
    assert.deepEqual(r, [true, false, false, false]);
  });
});
