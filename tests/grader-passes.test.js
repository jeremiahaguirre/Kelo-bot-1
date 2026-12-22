'use strict';

// The motor grader's two passes on a road job (js/grading.js gradeRoadPasses). BUG-74: after the first pass it was sent
// back the other way from the road's end, where it can't turn round (10 m long, the road at most 22.5 m): "unreachable"
// at 5 of 5 sites. Now it backs up along the road, blade up, and does the second pass forward again.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  renderAllUI = () => {}; savePersistentBrainState = () => {}; rwRender = () => {}; gradeRefreshAt = () => {}; gradeRefreshRoad = () => {};
  const v = { id: 'gr', name: 'A motor grader', kind: 'grader', x: 0, z: 0, rotY: 0, fuel: 90 };
  state.vehicles = [v]; vehicleMeshes.gr = { userData: { grd: null }, traverse() {}, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } };
  drvSize = () => ({ v, len: 16, half: 2, cx: 0, turnR: 10 }); drvOtherVehicles = () => others;
  var others = [], log = [], poses = [], end = { x: 0, z: 0, h: 0 }, getOffs = 0;
  const e = { id: 'rd', type: 'road', pro: true, stage: 'cleared', prog: 1, x: 40, z: 60, toX: 40 + 30 * Math.cos(0.4), toZ: 60 - 30 * Math.sin(0.4), width: 5.6 };
  state.worldEdits = [e];
  const t = { id: 't', title: 'Road', step: 3, status: 'active', data: { ...e, editId: 'rd' } };
  driveVehicle = async (vv, target, label, o = {}) => {
    log.push({ label, target: { ...target }, o: { ...o }, seatedBefore: state.riding === v.id, work: gradeWork && { mode: gradeWork.mode, left: !!gradeWork.left } });
    v.x = target.x; v.z = target.z; v.rotY = 0.4 + (/first pass/.test(label) ? end.h : 0);
    if (/first pass/.test(label)) { v.x += end.x; v.z += end.z; }
    state.riding = v.id; state.botPos = { x: v.x, z: v.z }; state.botRotY = v.rotY + Math.PI / 2;
    if (!o.stayIn) state.riding = null;
    return true;
  };
  const climb = vehClimbStart; vehClimbStart = (vv, dir, a, b) => { if (dir === 'out') getOffs++; return climb(vv, dir, a, b); };
  let now = 0; performance.now = () => (now += 50); let last = null;
  keloNextFrame = async () => { poses.push([state.botPos.x, state.botPos.z, state.botRotY - Math.PI / 2, gradeWork ? gradeWork.mode : 'carry']); };
`;

describe('motor grader: two passes over a short road', () => {
  it('forward, blade up and straight back in the seat, forward again; he gets off once, at the end', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      end = { x: 0.3, z: 0.4, h: 0.05 };
      const res = await gradeRoadPasses(t, 'graded', 'go');
      return JSON.stringify({ res, log, poses, getOffs, riding: state.riding, done: e.grade.done, e });
    })()`));
    assert.equal(r.res, true);
    assert.equal(r.done, 2);
    const passes = r.log.filter(l => l.work);
    assert.deepEqual(passes.map(l => l.work), [{ mode: 'cut', left: false }, { mode: 'spread', left: true }]);
    // both passes go to the far end, the road's own heading on the way in: never a drive back from the far end
    for (const p of passes) assert.ok(Math.hypot(p.target.x - r.e.toX, p.target.z - r.e.toZ) < 1e-6 && p.seatedBefore, JSON.stringify(p));
    assert.equal(r.log.length, 3, JSON.stringify(r.log.map(l => l.label)));
    assert.ok(Math.abs(r.log[0].o.rotY - 0.4) < 1e-9);
    // the way back: blade up, always backwards, no big step, ending at the start on the road's line
    assert.ok(r.poses.length > 20);
    for (let i = 1; i < r.poses.length; i++) {
      const [x, z, h, mode] = r.poses[i], [px, pz] = r.poses[i - 1], dx = x - px, dz = z - pz;
      assert.equal(mode, 'carry');
      assert.ok(dx * Math.cos(h) - dz * Math.sin(h) <= 1e-6, 'backwards');
      assert.ok(Math.abs(dx * Math.sin(h) + dz * Math.cos(h)) < 0.02, 'not sideways');
      assert.ok(Math.hypot(dx, dz) < 0.3);
    }
    const [x, z, h] = r.poses[r.poses.length - 1];
    assert.ok(Math.hypot(x - r.e.x, z - r.e.z) < 0.3 && Math.abs(h - 0.4) < 1e-3, JSON.stringify([x, z, h]));
    assert.equal(r.getOffs, 1);
    assert.equal(r.riding, null);
  });

  it('something parked behind it: driven round to the start instead, not backed into it', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      others = [{ x: 52, z: 55, a: 0, hl: 3, hw: 1.5 }];
      const res = await gradeRoadPasses(t, 'graded', 'go');
      return JSON.stringify({ res, n: poses.length, labels: log.map(l => l.label), back: log[2], getOffs });
    })()`));
    assert.equal(r.res, true);
    assert.equal(r.n, 0);
    assert.equal(r.labels.length, 4);
    assert.ok(Math.abs(r.back.o.rotY - 0.4) < 1e-9 && Math.hypot(r.back.target.x - 40, r.back.target.z - 60) < 1e-6);
    assert.equal(r.getOffs, 1);
  });

  it('left too crooked to steer back onto the line: no backing path', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify([
      gradeBackPoses({ x: 30, z: 0, ry: 1 }, { x: 0, z: 0, ry: 0 }, 10), gradeBackPoses({ x: 8, z: 4, ry: 0 }, { x: 0, z: 0, ry: 0 }, 10),
      gradeBackPoses({ x: -10, z: 0, ry: 0 }, { x: 0, z: 0, ry: 0 }, 10), gradeBackPoses({ x: 30, z: 1, ry: 0.05 }, { x: 0, z: 0, ry: 0 }, 10) !== null])`));
    assert.deepEqual(r, [null, null, null, true]);
  });
});
