'use strict';
// The lens in and out again as he walks (2026-12-30, js/followcam.js): four days beside live it did so more often than live. What each cure keeps true
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const run = loadBundle().run, has = run('typeof fcamLately === "function" && typeof fcamPassing === "function"');

describe('Follow view: no pumping', { skip: !has && 'the bundle did not load' }, () => {
  it('let out only as far as there was room for all through the last while; drawn in at once', () => {
    const r = JSON.parse(run(`(() => { const L = {}, out = []; const go = (room, s) => { let v; for (let i = 0; i < s * 30; i++) v = fcamLately(L, room, 1 / 30); out.push(+v.toFixed(2)); };
      go(3, 1); go(6, 0.8); go(2, 0.1); go(6, FCAM_LATELY_S * 0.8); go(6, FCAM_LATELY_S * 0.4); return JSON.stringify(out); })()`));
    assert.deepEqual(r, [3, 3, 2, 2, 6]);
  });

  it('a shed he walks through is no room, a closed one is; nor a high hall till he stops', () => {
    const r = JSON.parse(run(`(() => { const c0 = fcamCast, T = { x: 0, y: 1.2, z: 0 }, V = { still: 0, trail: [0, 1, 2, 3, 4, 5].map(i => ({ x: 0, y: 1.2, z: -1.5 + i * 0.3 })) };
      const shed = (len, wall) => { fcamCast = (o, d, near, far) => d.y > 0 ? (o.z < len ? 4 : Infinity) : wall !== null && wall < far ? wall : Infinity; fcamCast.hit = null; };
      const out = {}; try { shed(8, null); out.through = fcamPassing(V, T, 4); shed(8, 8); out.closed = fcamPassing(V, T, 4); shed(40, null); out.deep = fcamPassing(V, T, 4); out.hall = fcamPassing(V, T, 9); out.stops = fcamPassing({ ...V, still: 2 }, T, 9); } finally { fcamCast = c0; }
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, { through: true, closed: false, deep: false, hall: true, stops: false });
  });

  it('the Workshop\'s ground floor is a house the lens keeps out of while he stands before its door', () => {
    const r = run(`(() => { const b = fcamRoomKnown('workshop'), S = { x: (b.x0 + b.x1) / 2, y: b.y0 + 1.2, z: b.z1 + 1.8 }; return fcamHouseAt(S, 0, 0, -1); })()`);
    assert.ok(Math.abs(r - 1.8) < 0.01, String(r));
  });

  it('NetNode\'s shop window ends at its doorway', () => {
    const S = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/scene.js'), 'utf8'), at = S.indexOf('function buildNetNode3D'), T = S.slice(at, at + 9000);
    const w = +T.match(/const glass = new THREE\.Mesh\(new THREE\.BoxGeometry\(([\d.]+)/)[1], x = +T.match(/glass\.position\.set\((-?[\d.]+)/)[1], door = +T.match(/slideDoor\.position\.set\(([\d.]+)/)[1], leaf = +T.match(/const doorFrame = new THREE\.Mesh\(new THREE\.BoxGeometry\(([\d.]+)/)[1];
    assert.ok(x + w / 2 <= door - leaf / 2 + 0.005, `${x + w / 2} against ${door - leaf / 2}`);
  });

  // (what he drives in the open, the lens left behind it by a bend: it catches up)
  it('at the wheel the lens never goes over 22 units a second, however far behind it is, but keeps up with what is faster', () => {
    const r = JSON.parse(run(`(() => { const out = [], cast = () => Infinity, was = fcamState.lastUserOrbitAt; fcamState.lastUserOrbitAt = 0; try { for (const v of [14.4, 30]) {
      const V = { p: { x: -3, y: 6, z: 10 }, s: { x: 0, y: 1.3, z: 0 }, rideT: 6, quick: 6, still: 0, trail: [], clearT: 9, blockT: 0, stuckT: 0, lostT: 0, yawV: 0, cuts: 0 }; let most = 0, S = { x: 0, y: 1.3, z: 0 };
      for (let i = 0; i < 90; i++) { S = { x: S.x + v / 30, y: 1.3, z: 0 }; const a = { ...V.p }; fcamLensStep(V, S, -Math.PI / 2, 0.3, 12, 1 / 30, cast, null); most = Math.max(most, Math.hypot(V.p.x - a.x, V.p.y - a.y, V.p.z - a.z) * 30); }
      out.push([+most.toFixed(1), +Math.hypot(V.p.x - S.x + 12 * Math.cos(0.3), V.p.z, V.p.y - S.y - 12 * Math.sin(0.3)).toFixed(1)]); } } finally { fcamState.lastUserOrbitAt = was; } return JSON.stringify(out); })()`));
    assert.ok(r[0][0] <= 22.05 && r[0][0] > 15, 'at most ' + r[0][0]); assert.ok(r[1][0] <= 34.05, 'at most ' + r[1][0]); for (const q of r) assert.ok(q[1] < 0.6, 'and it gets there: ' + q[1] + ' u off');
  });

  it('a vehicle: drawn in a second time soon after it was let out, the lens waits longer before it goes out again', () => {
    const r = JSON.parse(run(`(() => { const was = fcamState.lastUserOrbitAt; fcamState.lastUserOrbitAt = 0; try { const S = { x: 0, y: 1.3, z: 0 }, V = { p: { x: -11.5, y: 4.8, z: 0 }, s: { ...S }, rideT: 6, quick: 3.5, still: 0, trail: [], clearT: 9, blockT: 0, stuckT: 0, lostT: 0, yawV: 0, cuts: 0 };
      const cast = (o, d, near, far) => { if (!(d.x < 0)) return far; const t = (-16 - o.x) / d.x; return t < far ? Math.max(0, t) : far; };
      let outs = 0, up = true; for (let i = 0; i < 1350; i++) { S.x = -3.5 + 3.5 * Math.cos(i / 90 * 2 * Math.PI); fcamLensStep(V, S, -Math.PI / 2, 0.3, 12, 1 / 30, cast, null); const d = S.x - V.p.x; if (d > 10.5 && !up) { outs++; up = true; } else if (d < 9) up = false; }
      return JSON.stringify(outs); } finally { fcamState.lastUserOrbitAt = was; } })()`));
    assert.ok(r >= 1 && r <= 9, r + ' times let out, backing up to a wall and off it 15 times');
  });

  it('what he drives is put 2 u on in one frame: the lens goes after it at its own pace', () => {
    const r = +run(`(() => { const was = fcamState.lastUserOrbitAt; fcamState.lastUserOrbitAt = 0; try { const S = { x: 0, y: 1.3, z: 0 }, V = { p: { x: -11.46, y: 4.85, z: 0 }, s: { ...S }, rideT: 6, quick: 3.5, still: 0, trail: [], clearT: 9, blockT: 0, stuckT: 0, lostT: 0, yawV: 0, cuts: 0 }; let most = 0;
      for (let i = 0; i < 90; i++) { if (i === 30) S.x += 2.3; const a = { ...V.p }; fcamLensStep(V, S, -Math.PI / 2, 0.3, 12, 1 / 30, () => Infinity, null); most = Math.max(most, Math.hypot(V.p.x - a.x, V.p.y - a.y, V.p.z - a.z)); }
      return Math.abs(V.p.x - S.x + 11.46) < 0.3 ? most : 99; } finally { fcamState.lastUserOrbitAt = was; } })()`);
    assert.ok(r <= 0.75, r.toFixed(2) + ' u in a frame');
  });

  // (BUG-823: a dump truck turning beside the Workshop was seen from 20 u, 4 u and 18 u within eight seconds)
  const RIDE = `const was = fcamState.lastUserOrbitAt; fcamState.lastUserOrbitAt = 0; const S = { x: 0, y: 2, z: 0 }, far = V => Math.hypot(V.p.x - S.x, V.p.y - S.y, V.p.z - S.z);
    const V = { p: { x: -12, y: 7, z: -15 }, s: { ...S }, rideT: 9, quick: 3, still: 0, trail: [], clearT: 9, blockT: 0, stuckT: 0, lostT: 0, yawV: 0, cuts: 0 };`;
  it('at the wheel, its place gone over to the other side: round the vehicle, never past it', () => {
    const r = JSON.parse(run(`(() => { ${RIDE} try { let least = 99; fcamLensStep(V, S, Math.atan2(-12, -15), 0.25, 20, 1 / 30, () => Infinity, null); for (let i = 0; i < 300; i++) { fcamLensStep(V, S, Math.atan2(12, 15), 0.25, 20, 1 / 30, () => Infinity, null); least = Math.min(least, far(V)); }
      return JSON.stringify([least, far(V), V.p.x]); } finally { fcamState.lastUserOrbitAt = was; } })()`));
    assert.ok(r[0] > 14.5, 'as near as ' + r[0].toFixed(1)); assert.ok(Math.abs(r[1] - 20) < 0.3 && r[2] > 0, 'and it gets there: ' + r);
  });

  it('at the wheel, its place shut off by a wall: it stays where it sees the vehicle, and does not come in along its tracks', () => {
    const r = JSON.parse(run(`(() => { ${RIDE} const wall = (o, d, near, far) => { if (Math.abs(d.z) < 1e-9) return Infinity; const t = -o.z / d.z, x = o.x + d.x * t; return t >= near && t <= far && x < -4 && o.y + d.y * t < 60 ? t : Infinity; }; wall.open = () => {};
      try { for (let i = 0; i < 20; i++) V.trail.push({ x: -2, y: 2, z: -10 + i * 0.4 }); let least = 99, most = 0; for (let i = 0; i < 150; i++) { S.x = i / 150; S.z = -1 - i / 300; fcamLensStep(V, S, Math.atan2(-15, 12), 0.25, 20, 1 / 30, wall, null); least = Math.min(least, far(V)); most = Math.max(most, far(V)); }
      return JSON.stringify([least, most]); } finally { fcamState.lastUserOrbitAt = was; } })()`));
    assert.ok(r[0] > 15 && r[1] < 26, 'between ' + r.map(q => q.toFixed(1)).join(' and '));
  });
});
