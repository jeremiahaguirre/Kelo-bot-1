'use strict';
// The heavy recovery truck (js/towtruck.js): what other scripts read from it stands where they look for it.
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness'), THREE = require('../node_modules/three');
const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
function drawn() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js'], { THREE });
  runInCtx(ctx, CANVAS + `; var KELO_SIT_OFFSET = 0, vehicleGraphicsLow = () => true, miniature = (g, d) => { Object.assign(g.userData, d); return g; };`);
  for (const f of ['js/heavykit.js', 'js/heavymodels.js', 'js/towtruck.js']) loadScript(ctx, f);
  return ctx;
}
const near = (a, b, d, say) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < d), `${say}: ${a.map(v => v.toFixed(3))}, not ${b}`);

describe('the recovery truck as drawn in code', () => {
  it('its moving parts, wheels and levers are where the tow, the door and the tyres look for them', async () => {
    const r = JSON.parse(await runInCtx(drawn(), `(async () => {
      const m = wreckerModel(), u = m.userData, at = o => { const p = o.getWorldPosition(new THREE.Vector3()); return [p.x / HV_U, p.y / HV_U, p.z / HV_U]; }; m.updateMatrixWorld(true);
      const W = []; m.traverse(o => { if (Number.isFinite(o.userData.wheelRadius)) W.push([...at(o), o.userData.wheelRadius / HV_U]); });
      return JSON.stringify({ lift: at(u.lift), reach: at(u.liftReach), boom: at(u.boom), door: at(u.door), hinge: u.doorHinge, turn: u.lift.rotation.z, on: u.liftReach.parent === u.lift, W: W.sort((a, b) => b[0] - a[0] || a[2] - b[2]), L: WRECKER_LEVERS, S: WRECKER_LIFT, R: WRECKER_REACH });
    })()`));
    near(r.lift, [-4.6, 0.75, 0], 0.01, 'the wheel-lift hinge'); near(r.boom, [-1.5, 2.55, 0], 0.01, 'the boom'); near(r.door, [2.9, 0, -1.22], 0.01, 'the door'); assert.equal(r.hinge, 'front');
    assert.ok(r.on, 'the reach slides on the arm'); assert.ok(Math.abs(r.turn + r.S.stowed) < 1e-6, 'the arm is stowed'); assert.deepEqual(r.R, { in: -0.2, out: -1.4 }); assert.deepEqual(r.L, { x: -4.45, y: 1.13, z: 1.3 });
    assert.equal(r.W.length >= 4, true); near(r.W[0], [3.55, 0.55, -1.04, 0.55], 0.01, 'a front wheel'); assert.ok(r.W.some(w => Math.abs(w[0] + 2.25) < 0.01) && r.W.some(w => Math.abs(w[0] + 3.6) < 0.01), 'both back axles');
  });
});

// The file (tools/blender/vehicles/wrecker.py), its parts set as the game sets them
const path = require('node:path'), { read, shapes, loose } = require('./machine-attach.js'), FILE = path.join(__dirname, '../assets/models/vehicles/wrecker.glb');
const named = root => { const N = {}; root.traverse(o => { if (o.name && !N[o.name]) N[o.name] = o; }); return N; };
// every corner of the parts named (and of what is on them), metres: fn(x, y, z, mesh)
const corners = (root, names, fn) => { root.updateMatrixWorld(true); const v = new THREE.Vector3(); root.traverse(o => { let on = false; for (let q = o; q; q = q.parent) if (names.includes(q.name)) on = true; if (on) (o.prims || []).forEach(({ P, mat }) => { for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(o.matrixWorld); fn(v.x, v.y, v.z, o, mat); } }); }); };
// the game's own poses, on the file's nodes (it keeps units of a metre in the parts' own frame)
const pose = async p => { const ctx = drawn(), root = read(FILE), N = named(root); ctx.__u = N; ctx.__p = p; assert.equal(await runInCtx(ctx, 'wreckerBoomPose(__u, __p)'), true); return { root, N }; };

describe('wrecker.glb: the recovery truck', () => {
  it('each of its moving parts hangs on one of the drawn truck\'s, in the same place, also in the middle of a tow', async () => {
    const ctx = drawn(), root = read(FILE), N = named(root); root.updateMatrixWorld(true);
    const parts = Object.keys(N).filter(n => !/^(body|seat|scene)$|^(mark_|ctl_|wheel_)/i.test(n) && !(N[n].prims || []).length), want = Object.fromEntries(parts.map(n => [n, N[n].getWorldPosition(new THREE.Vector3()).toArray()])); assert.ok(parts.length >= 12, parts.join()); ctx.__n = parts;
    const got = JSON.parse(await runInCtx(ctx, `(async () => { const u = wreckerModel().userData, out = {}; u.lift.rotation.z = 0.2; u.liftReach.position.x = -1.4; wreckerBoomPose(u, { lift: 0.5, out: 1, legs: 1 });
      for (const o of Object.values(u)) if (o && o.userData && o.userData.restPos) { o.position.copy(o.userData.restPos); o.quaternion.copy(o.userData.restQuat); }
      u.lift.updateWorldMatrix(true, true); u.boom.updateWorldMatrix(true, true); u.door.updateWorldMatrix(true, true);
      for (const n of __n) { const p = u[n] && u[n].getWorldPosition(new THREE.Vector3()); out[n] = p ? [p.x / HV_U, p.y / HV_U, p.z / HV_U] : null; } return JSON.stringify(out); })()`));
    for (const n of parts) { assert.ok(got[n], n + ' is not drawn'); near(got[n], want[n], 0.02, n); }
  });
  it('the wheel-lift: on the ground when it is down, its cradles\' tops 0.42 m up when it lifts, clear of the boom and the tail when stowed', () => {
    const at = (a, x) => { const root = read(FILE), N = named(root); N.lift.rotation.set(0, 0, -a); N.liftReach.position.x = x; return root; };
    let low = 9; corners(at(-0.236, -1.4), ['lift'], (x, y) => { low = Math.min(low, y); }); assert.ok(low > -0.03 && low < 0.06, 'down: its lowest point ' + low.toFixed(3));
    let top = 0; corners(at(-0.112, -1.4), ['liftReach'], (x, y, z, o, m) => { if (m === 'paint_amber' && x < -7.4 && x > -7.65 && Math.abs(z) < 0.77) top = Math.max(top, y); }); assert.ok(Math.abs(top - 0.42) < 0.03, 'lifting: the cradles\' tops ' + top.toFixed(3));
    const root = at(1.35, -0.2); let head = 9, arm = -9; corners(root, ['boom'], (x, y) => { head = Math.min(head, x); }); corners(root, ['liftReach'], (x, y) => { if (y > 1.5) arm = Math.max(arm, x); }); assert.ok(head - arm > 0.03, `stowed: ${((head - arm) * 100).toFixed(1)} cm between the boom's head and the wheel-lift`);
  });
  it('the boom lifts and slides out, the ropes with it, the hooks straight down, and nothing comes loose', async () => {
    for (const p of [{}, { lift: 0.4 }, { lift: 0.9, out: 1.6, drop: 2.5, legs: 1 }]) {
      const { root } = await pose(p), L = loose(shapes(root), s => /_bits$/.test(s.name)); assert.equal(L.length, 0, JSON.stringify(p) + ': ' + L.map(l => `${l.name} x${l.n} at ${l.at}`).join('; '));
    }
    const { root, N } = await pose({ lift: 0.9, out: 1.6, drop: 2.5 }); root.updateMatrixWorld(true); const a = N.lines.getWorldPosition(new THREE.Vector3()), b = N.hook.getWorldPosition(new THREE.Vector3());
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6 && Math.abs(a.y - b.y - 2.5) < 1e-6, 'the hooks hang under the head'); assert.ok(a.y > 5 && a.y < 6.6, 'its head ' + a.y.toFixed(2) + ' m up');
  });
  it('the outriggers stand on the ground when they are out, and are off it for the road', async () => {
    const low = async legs => { let y = 9, z = 0; const { root } = await pose({ legs }); corners(root, ['outrig_L', 'outrig_R'], (a, b, c) => { y = Math.min(y, b); z = Math.max(z, Math.abs(c)); }); return { y, z }; };
    const road = await low(0), out = await low(1); assert.ok(road.y > 0.3 && road.z < 1.3, JSON.stringify(road)); assert.ok(Math.abs(out.y) < 0.02 && out.z > 1.95, JSON.stringify(out));
  });
  it('down low it is open just ahead of the back wheels, where the hall\'s rolling lift puts its forks in (js/garagehall.js HALL_COLUMNS)', () => {
    let wide = 0; corners(read(FILE), ['body', 'outrig_L', 'outrig_R'], (x, y, z) => { if (x < -0.76 && x > -1.6 && y < 0.93) wide = Math.max(wide, Math.abs(z)); }); assert.ok(wide < 0.6, 'something stands ' + wide.toFixed(2) + ' m out there');
  });
  it('its door swings clear of the grab bar, and its handle and pull are where his hand goes', () => {
    const { KELO } = { KELO: /wrecker: \{ hinge: \[[^\]]+\], len: [\d.]+, s: 'r', out: \[([^\]]+)\], in: \[([^\]]+)\], rail: \[([^\]]+)\]/.exec(require('node:fs').readFileSync(path.join(__dirname, '../js/cabdoors.js'), 'utf8')) }, [out, pull, rail] = KELO.slice(1).map(t => t.split(',').map(Number));
    const root = read(FILE); let handle = 9, bar = 9, ends = [9, -9]; corners(root, ['door'], (x, y, z, o, m) => { const d = Math.hypot(x - out[0], y - out[1], z - out[2]); if (m === 'chrome') handle = Math.min(handle, d); if (Math.abs(y - pull[1]) < 0.02 && Math.abs(z - pull[2]) < 0.02) ends = [Math.min(ends[0], x), Math.max(ends[1], x)]; });
    assert.ok(handle < 0.08, 'the handle is ' + (handle * 100).toFixed(1) + ' cm from the mark'); assert.ok(ends[0] <= rail[0] + 0.01 && ends[1] >= rail[1] - 0.01, 'the pull goes from ' + ends);
    for (let t = 0; t <= 1.2; t += 0.1) { root.traverse(o => { if (o.name === 'door') o.rotation.y = -t; }); corners(root, ['door'], (x, y, z) => { if (y > 1.6 && y < 2.5) bar = Math.min(bar, Math.hypot(x - 1.405, z + 1.28)); }); }
    assert.ok(bar > 0.03, 'the door passes the bar ' + (bar * 100).toFixed(1) + ' cm off');
  });
});
