'use strict';
// BUG-572, 578, 579: what stopped the machines of a road he lays out himself, on the game's own code. The whole roads are played in the browser (.claude/handoffs/fix-whole-roads/)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = body => { const { run } = loadBundle(); return JSON.parse(run(`(() => { ${body} })()`)); };

describe('the machines of a road', () => {
  it('past the edge of the route grid the sea is no ground, the land there is', () => {
    const r = play(`const H = z => (z > 20 ? -3 : 1); getAnalyticalGroundHeight = (x, z) => H(z);
      return JSON.stringify([drvBadGround(100, 45, []), drvBadGround(100, 12, []), drvBadGround(100, -150, [])]);`);
    assert.deepEqual(r, [true, false, false]);
  });
  it('what held the low-loader once is given more room on its next way, and only on this drive of this rig', () => {
    const r = play(`worldObstacles.length = 0; drvBadGround = () => false; llDrawnNear = () => false; drvOffGridGrade = () => false; drvInTown = () => false; drvOtherVehicles = () => [];
      const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader' }; vehicleMeshes.rig = { userData: {} }; state.riding = 'rig';
      const look = () => articRoom(V, { x: 0, z: -60, h: 0 }, [{ x: 40, z: -60 }])(20, -57);
      drvState.articSolo = 'rig'; drvState.articHeld = null; drvState.articMet = []; const before = look();
      drvArticHeld('something', [20, -54]); const after = look(), far = articRoom(V, { x: 0, z: -60, h: 0 }, [{ x: 40, z: -60 }])(20, -60);
      drvState.articSolo = 'other'; const other = look();
      return JSON.stringify({ before, after, far, other });`);
    assert.ok(r.before > 0); assert.equal(r.after, 0); assert.ok(r.far > 0); assert.ok(r.other > 0);
  });
  it('the grass keeps off a road of his own as wide as it is, and off his concrete', () => {
    const r = play(`grassState.floors = []; grassState.near = []; const road = (hw, z) => { grassState.near = [{ road: true, x: 0, z: -40, toX: 30, toZ: -40, ...hw }]; return grassBlockedAt(15, z); };
      return JSON.stringify([road({ rw: 4.3 }, -36.5), road({ rw: 4.3 }, -35), road({}, -36.5)]);`);
    assert.deepEqual(r, [true, false, false]);
  });
});
