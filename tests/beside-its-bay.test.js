'use strict';
// After a trip the pickup stood 0.7 u beside its bay, crept and planned the same way every 1.4 s for 75 s before it turned in. js/driving.js drvBesidePose
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const SET = `state.riding = 'p'; state.targetPos = { x: 24.2, z: -4.6 }; currentPath = [{ x: 24.2, z: -4.6 }]; manSetPoseGoal({ x: 24.2, z: -4.6, rotY: 0 }); manState.traj = null; drvState.turnSpot = null; delete drvState.besidePose; let asked = [], found = true; manConsider = (f, r, t, force) => { asked.push([t.x, t.z, force]); return found; }; const p = { x: 24.9, z: -4.5 };`;
const ask = body => { const { run } = loadBundle(); return JSON.parse(JSON.stringify(run(`(() => { ${SET} ${body} })()`))); };
describe('beside a place that asks for a heading', () => {
  it('after a moment there it looks for the turn into it from where it stands, once', () => {
    assert.deepEqual(ask(`return [drvBesidePose(p, 0), drvBesidePose(p, 2000), drvBesidePose(p, 2600), drvBesidePose(p, 9000), asked];`), [false, false, true, false, [[24.2, -4.6, true]]]);
    assert.deepEqual(ask(`found = false; drvBesidePose(p, 0); return [drvBesidePose(p, 2600), drvBesidePose(p, 9000), asked.length];`), [false, false, 1]);
  });
  it('not while it comes nearer, on its way to a spot to turn, in a manoeuvre, or with no heading asked for', () => {
    assert.deepEqual(ask(`drvBesidePose(p, 0); drvBesidePose({ x: 26, z: -4.5 }, 2600); drvBesidePose(p, 3000); drvState.turnSpot = { x: 0, z: 0 }; drvBesidePose(p, 9000); drvState.turnSpot = null; manState.traj = [1]; drvBesidePose(p, 9000); manState.traj = null; manSetPoseGoal(null); drvBesidePose(p, 9000); return asked.length;`), 0);
  });
});
