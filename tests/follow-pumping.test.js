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
});
