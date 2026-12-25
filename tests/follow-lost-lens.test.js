'use strict';
// The lens slid past the door and stood outside the wall of his room for a whole job; what lies on the farm's welding table faded alone (js/followcam.js, js/farmweld.js)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const box = loadBundle(), run = box.run; run('globalThis').REAL3 = require('three');
const has = run('typeof fcamFrame === "function" && typeof farmWeldOwns === "function"');

describe('Follow view: outside his room, and the welding corner', { skip: !has && 'the bundle did not load' }, () => {
  it('a wall between the lens and him for a while: back into the room, and not at once', () => {
    const r = run(`(() => {
      const keep = { fcamCast, fcamGather, fcamRoomAt, fcamFadeStep, camera, controls }, V = fcamView, now0 = performance.now, wall = 5; let clock = 1e6; globalThis.performance = { now: () => clock };
      const box = { x0: -10, x1: wall, z0: -10, z1: 10, y0: 0, y1: 8 };
      fcamCast = (o, d, near, far) => { const t = Math.abs(d.x) < 1e-9 ? -1 : (wall + 0.1 - o.x) / d.x; return t >= near && t <= far ? t : Infinity; }; fcamCast.open = () => {};
      fcamGather = () => {}; fcamFadeStep = () => {}; fcamRoomAt = p => (p.x > box.x0 && p.x < box.x1 ? box : null); const V3 = REAL3.Vector3, T = new V3(3, 2, 0);
      camera = { position: new V3(10, 4, 0), fov: 50, aspect: 16 / 9 }; controls = { target: T.clone(), minDistance: 1 };
      exploreCam.cur = { yaw: Math.PI / 2, dist: 7, pitch: 0.2, target: T }; exploreCam.goal = { yaw: Math.PI / 2, dist: 7, pitch: 0.2, target: T.clone() };
      V.on = false; V.inside = true; V.boxed = null; V.lostT = 0; V.trail = []; state.riding = null; const at = [];
      for (let i = 0; i < 240; i++) { clock += 33; fcamFrame(0.033); at.push(V.p.x); }
      fcamCast = keep.fcamCast; fcamGather = keep.fcamGather; fcamFadeStep = keep.fcamFadeStep; fcamRoomAt = keep.fcamRoomAt; camera = keep.camera; controls = keep.controls; V.inside = false; V.box = V.boxed = null; fcamLetGo();
      return [at[30], at[239]]; })()`);
    assert.ok(r[0] > 5.1, 'a second: he may be right inside the door, the lens still on its way: ' + r[0]); assert.ok(r[1] < 5, 'back in the room: ' + r[1]);
  });
  it('hinge, hood and torch of the farm\'s welding table never fade by themselves, and other things do', () => {
    const r = run(`(() => {
      const was = { hinge: farmWeld.hinge, away: weldRig.away, group: weldRig.group }, mk = p => { const g = new REAL3.Group(), m = new REAL3.Mesh(); g.add(m); if (p) p.add(g); return [g, m]; };
      const [hinge, a] = mk(), [rig, b] = mk(), [, c] = mk(); farmWeld.hinge = hinge; weldRig.group = rig; weldRig.away = { rot: 0 }; const out = [farmWeldOwns(a), farmWeldOwns(b), farmWeldOwns(c)], list = fcamFadeThing(a); weldRig.away = null; out.push(farmWeldOwns(b));
      farmWeld.hinge = was.hinge; weldRig.away = was.away; weldRig.group = was.group; return [...out, list.length]; })()`);
    assert.deepEqual([...r], [true, true, false, false, 0]);
  });
});
