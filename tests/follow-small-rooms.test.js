'use strict';

// Following him in his house, the cafe, NetNode and the Post Office (js/followcam.js): the lens takes a seat in the room
// with room enough that his head is at most about a third of the picture, wherever he stands and whichever way he faces;
// the front wall his visit took off is on again once the lens is in there with him (BUG-116); the picture is a little
// wider indoors and as it was outside; the flight back comes in by an open side of him.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const run = loadBundle().run;
const has = run('typeof fcamSeat === "function" && typeof fcamLensInRoom === "function"');

describe('Follow view in the small rooms', { skip: !has && 'the bundle did not load' }, () => {
  it('there is a seat with room for every spot and heading in his house', () => {
    const r = run(`(() => {
      const V = fcamView, b = fcamRoomBox('house'), cast0 = fcamCast, now0 = performance.now; let clock = 1e6; const out = { n: 0, short: [], outside: 0 };
      globalThis.performance = { now: () => clock }; fcamCast = () => Infinity;
      exploreCam.cur = { yaw: 0, dist: FCAM_IN.dist, pitch: FCAM_IN.pitch, target: { x: 0, y: 0, z: 0 } };
      V.base = FCAM_IN.dist; V.basePitch = FCAM_IN.pitch; V.zoom = 1; V.inside = true; V.on = true; V.box = b;
      for (let x = b.x0 + 0.6; x <= b.x1 - 0.6; x += 0.7) for (let z = b.z0 + 0.6; z <= b.z1 - 0.6; z += 0.7) for (let h = 0; h < 6.2; h += 0.5) {
        clock += 1000; V.seatS = null; V.bias = 0; V.lift = 0; V.seatOk = 0; V.back = h; exploreCam.cur.yaw = h; V.s = { x, y: b.y0 + KELO_CHEST_Y, z };
        const s = fcamSeat(V, 0.03), p = V.basePitch + V.lift, cp = Math.cos(p), y = h + s;
        const room = fcamBoxRoom(b, V.s, Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp, FCAM_BOX_KEEP);
        out.n++; if (room < 2.7) out.short.push([x, z, h, room].map(v => +v.toFixed(1)));
      }
      fcamCast = cast0; fcamLetGo(); V.box = null; V.inside = false;
      return out; })()`);
    assert.ok(r.n > 500);
    assert.deepEqual([...r.short], []);
  });

  it('a third of the picture: at the least seat his head fits', () => {
    // his head is about 0.75 high (measured on the probe's walks); the seat search asks for FCAM_NEED
    const share = run('0.75 / (2 * FCAM_NEED * Math.tan(FCAM_FOV_IN * Math.PI / 360))');
    assert.ok(share < 1 / 3, String(share));
  });

  it('the front his visit took off is on again while the lens is in the room, for the rest of the visit, and not in other views', () => {
    const r = run(`(() => {
      const V = fcamView, on0 = fcamViewOn; let on = true; fcamViewOn = () => on; V.on = true;
      const at = (x, was) => { V.p = { x, y: 1, z: 0 }; return fcamLensInRoom(-3, 3, -2, 2, 4, was); };
      const out = [at(-5, false), at(0, false), at(-5, true)]; on = false; out.push(at(0, true)); fcamViewOn = on0; fcamLetGo(); return out; })()`);
    assert.deepEqual([...r], [false, true, true, false]);
  });

  it('and through his eyes the walls and the roof are on wherever he is inside (BUG-313)', () => {
    const r = run(`(() => {
      const mode0 = state.cameraMode, cam0 = camera; state.cameraMode = 'eyes'; const at = x => { camera = { position: { x, y: 1, z: 0 } }; return fcamLensInRoom(-3, 3, -2, 2, 4, false); };
      const out = [at(-5), at(0)]; state.cameraMode = 'explore'; out.push(at(0)); state.cameraMode = mode0; camera = cam0; return out; })()`);
    assert.deepEqual([...r], [false, true, false]);
  });

  it('the picture is wider indoors, eased, and exactly as it was after', () => {
    const r = run(`(() => {
      const V = fcamView, cam0 = camera, on0 = fcamViewOn; fcamViewOn = () => true;
      camera = { fov: 45, near: 0.25, aspect: 16 / 9, updateProjectionMatrix() {} };
      V.on = true; V.inside = true; state.riding = null; let most = 0, was = 45;
      for (let i = 0; i < 150; i++) { fcamFovStep(1 / 30); most = Math.max(most, Math.abs(camera.fov - was)); was = camera.fov; }
      const inside = [camera.fov, camera.near]; V.inside = false;
      for (let i = 0; i < 300; i++) fcamFovStep(1 / 30);
      const out = { inside, after: [camera.fov, camera.near], most }; camera = cam0; fcamViewOn = on0; fcamLetGo(); return out; })()`);
    assert.equal(r.inside[0], 56); assert.ok(r.inside[1] < 0.25);
    assert.ok(r.most < 1.2, `at most ${r.most} degrees a frame`);
    assert.deepEqual([...r.after], [45, 0.25]);
  });

  it('the flight back comes in by the side that is open, the asked one when it is', () => {
    const r = run(`(() => {
      const cast0 = fcamCast, g0 = fcamGather, s0 = exploreKeloSpot; fcamGather = () => {}; exploreKeloSpot = o => o;
      let wall = false; fcamCast = (o, d, n, f) => wall && d.z > 0.2 ? 2 : Infinity;
      const open = fcamOpenYaw(0, 15, 0.42); wall = true; const round = fcamOpenYaw(0, 15, 0.42);
      fcamCast = cast0; fcamGather = g0; exploreKeloSpot = s0; return [open, Math.cos(round) * Math.cos(0.42), Math.abs(round)]; })()`);
    assert.equal(r[0], 0); assert.ok(r[1] <= 0.2 && r[2] < 1.6);
  });

  it('the flight back takes long enough for the way it goes', () => {
    const L = run('exploreFlyLength({ target: { distanceTo: () => 5 }, yaw: 0, pitch: 0.4, dist: 10 }, { target: {}, yaw: Math.PI, pitch: 0.4, dist: 10 })');
    assert.ok(L > 30 && L < 36, String(L));
  });
});

describe('The one shared room lamp', { skip: !has && 'the bundle did not load' }, () => {
  it('is on for the Storehouse and the Museum only once he is in, never for two rooms, and not down in a basement', () => {
    const r = run(`(() => {
      const box0 = fcamRoomKnown, t = indoorTrip, keep = { active: t.active, site: t.site, pos: t.pos, cutLevel: t.cutLevel }, v0 = interiorVisitNow;
      fcamRoomKnown = () => ({ x0: 0, x1: 10, z0: 0, z1: 8, y0: 0, y1: 5 }); interiorVisitNow = null;
      const at = (key, z, cut) => { Object.assign(t, { active: true, site: { key }, pos: { x: 5, y: 0, z }, cutLevel: cut || 0 }); return interiorLampKey(); };
      const out = [at('storehouse', 9), at('storehouse', 6), at('museum', 6), at('museum', 6, 1), at('workshop', 6)];
      t.active = false; out.push(interiorLampKey());
      Object.assign(t, keep); fcamRoomKnown = box0; interiorVisitNow = v0; return out; })()`);
    assert.deepEqual([...r], [null, 'storehouse', 'museum', null, null, null]);
  });
});

describe('The lens far behind him while the view turns', { skip: !has && 'the bundle did not load' }, () => {
  // (0.68 u in one 17 ms frame was seen once and never explained: 24 u out, the view turning at FCAM_TURN)
  it('moves no faster than its own top speed, and near him turns with the view as before', () => {
    const r = run(`(() => {
      const step = (R, dt) => { const V = { p: { x: 0, y: 2, z: R }, s: { x: 0, y: 2, z: 0 }, stepYaw: 0, reach: 6.2, blockT: 0, clearT: 9, short: false, stuckT: 0, trail: [], still: 0, cuts: 0 };
        const S = { x: 0, y: 2, z: 0 }; fcamLensStep(V, S, FCAM_TURN * dt, 0, 6.2, dt, () => Infinity, null); return Math.hypot(V.p.x, V.p.y - 2, V.p.z - R); };
      return { far: step(24, 0.017), near: step(6.2, 0.017), turn: FCAM_TURN * 0.017 * 6.2 }; })()`);
    assert.ok(r.far < 0.32, `24 u out it moved ${r.far.toFixed(2)} in 17 ms`);
    assert.ok(Math.abs(r.near - r.turn) < 0.01, `${r.near} against ${r.turn}`);
  });
});
