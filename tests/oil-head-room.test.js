// BUG-467: at the side of a machine on the floor (the hydraulics) he bends his knees to the work and holds his head out of the machine
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { run } = require('./north-real').loadReal();
describe('at a machine\'s side', () => {
  it('his face stays this side of it, his hand still gets there', () => {
    const r = JSON.parse(run(`JSON.stringify((() => { if (!keloGroup) buildKelo1Character3D({ skin: 'classic', detached: true });
      const was = [oilJob, indoorTrip.active, indoorTrip.pos, indoorTrip.rotY, wnBuilt.hall], out = [];
      wnBuilt.hall = { position: new THREE.Vector3() }; Object.assign(indoorTrip, { active: true, pos: { x: 0, y: 0, z: 0 }, rotY: Math.PI / 2 });
      // (the wall over what he holds; how far out and how high that is: the plug, the fitting, the filter)
      for (const [wall, x, h] of [[0.5, 0.5, 0.95], [0.5, 0.64, 0.95], [0.47, 0.6, 0.85], [0.5, 0.6, 1.38], [Infinity, 0.64, 0.95]]) {
        oilJob = { S: { mode: 'floor', wall: [{ z: 0, x: wall, low: wall }] } }; reachPose(h, x);
        const lean = keloBody.rotation.x, down = indoorTrip.crouchTarget, T = KELO_SHOULDER.y - KELO_HIP_Y;
        out.push({ knee: KELO_THIGH * Math.sin(Math.acos(1 - down / (KELO_THIGH + KELO_SHIN))) + 0.1, wall: wall === Infinity ? null : wall, down, face: 1.05 * Math.sin(lean) + 0.33, hand: Math.hypot(x - T * Math.sin(lean), KELO_HIP_Y + T * Math.cos(lean) - down - h, KELO_SHOULDER.x), arm: (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) });
      }
      [oilJob, indoorTrip.active, indoorTrip.pos, indoorTrip.rotY, wnBuilt.hall] = was; return out; })())`));
    for (const q of r.slice(0, 4)) { assert.ok(q.face < q.wall, 'his face in it: ' + JSON.stringify(q)); assert.ok(q.knee < q.wall, 'his knees in it: ' + JSON.stringify(q)); assert.ok(q.hand < q.arm + 0.12, 'out of his reach: ' + JSON.stringify(q)); }
    assert.ok(r[0].down > 0.2 && r[4].down < r[1].down, 'he bends his knees only where something is before his head: ' + JSON.stringify(r));
  });
});
