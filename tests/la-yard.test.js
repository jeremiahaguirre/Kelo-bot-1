'use strict';
// With LA open the railway runs between the low-loader's old place and the yard, and the bridge's ramp before the garage hall's doors (BUG-480, 483)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const LA = on => `state.unlockedFeatures = ${on ? '{ laExpansion: { at: 1 } }' : '{}'};`;

describe('the yard with LA', () => {
  it('the low-loader has its place on the yard\'s side of the railway, and moves there when LA opens and back when it shuts', () => {
    const r = J(`const out = []; const v = { id: 'll', kind: 'lowloader', name: 'x', x: -5, z: -84, rotY: 0 }; state.vehicles = [v];
      ${LA(true)} llLeaveOldPark(); out.push([v.x, v.z]); ${LA(false)} llLeaveOldPark(); out.push([v.x, v.z]);
      ${LA(true)} v.load = 'ex'; llLeaveOldPark(); out.push([v.x, v.z]); delete v.load; v.x = 60; v.z = -60; llLeaveOldPark(); out.push([v.x, v.z]); return out;`);
    assert.deepEqual(r, [[-45, -140], [-5, -84], [-5, -84], [60, -60]]);
    assert.ok(r[0][1] < -102, 'south of the railway');
  });
  it('a broken machine is towed to the street\'s end, clear of the ramp, the tow truck pointed down the way round the hall', () => {
    const r = J(`const v = { id: 'p', kind: 'pickup', name: 'A pickup truck' }; ${LA(false)} const a = maintTowSpot(v, null, 'battery'); ${LA(true)} const b = maintTowSpot(v, null, 'battery'); ${LA(false)}
      return { a, b, h: GARAGE_HALL };`);
    assert.equal(r.a.h, undefined); assert.ok(r.a.z >= -103 && r.a.x === 102, 'without LA as before: ' + r.a.z);
    assert.ok(r.b.z < -103 && r.b.z > r.h.z + r.h.d / 2, 'on the street: ' + r.b.z); assert.ok(r.b.x > r.h.x + r.h.w / 2 + 3, 'past the hall'); assert.equal(r.b.h, Math.PI);
  });
  it('a load on the wheel-lift is held at its swing in the plan too', () => {
    const f = J(`const B = { kp: -10, Lt: 7, front: [], back: [], swing: 0.65 }; return [articOn(B, () => 2, 0, 0, 0, 7, -10).fold, articOn({ ...B, swing: 0 }, () => 2, 0, 0, 0, 7, -10).fold];`);
    assert.ok(Math.abs(f[0] - 0.65) < 1e-6 && f[1] > 1.5, JSON.stringify(f));
  });
  it('a place in a wall: the road beside it, none when there is no road near', () => {
    const r = J(`const k = keloRoadAt, o = obstacleClearAt, b = drvBadGround; try { obstacleClearAt = (x, z, R) => z < -105; drvBadGround = () => false; keloRoadAt = (x, z) => z < -102; const a = driveRoadBeside({ x: 72, z: -100 }, { len: 7.5 }, null); keloRoadAt = () => null; return [a, driveRoadBeside({ x: 72, z: -100 }, { len: 7.5 }, null)]; } finally { keloRoadAt = k; obstacleClearAt = o; drvBadGround = b; }`);
    assert.ok(r[0] && r[0].z < -105 && r[0].z > -107.5, JSON.stringify(r)); assert.equal(r[1], null);
  });
});
