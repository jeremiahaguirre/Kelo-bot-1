'use strict';

// With LA the quarry's shift was lost: the screening plant, 26 u long, stood on the map of the others with 18, and the dump truck's way led past its nose where that
// still reached 4 u further.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const seen = (kind, long, more = '') => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/scene.js', 'js/driving.js']);
  return JSON.parse(runInCtx(ctx, `vehicleTypeFor = () => ({ mode: 'land' ${more} });
    THREE.Box3 = function () { return { min: { x: ${-long / 2} }, max: { x: ${long / 2} }, expandByObject() {}, getSize: () => ({ x: ${long}, y: 4, z: 4 }) }; };
    v = { id: 'q', name: 'x', kind: '${kind}', x: -95, z: -180, rotY: 0 }; vehicleMeshes = { q: { parent: {}, position: { x: -95, y: 0, z: -180 }, rotation: { y: 0 }, updateMatrixWorld() {}, traverse() {} } };
    state.vehicles = [v]; delete drvDims.q; (() => { const d = drvSize(v, vehicleMeshes.q), b = drvOtherVehicles(null).find(o => o.v === v); return JSON.stringify({ len: d.len, hl: b.hl }); })()`));
};

describe('a machine longer than the planner takes itself for', () => {
  it('is in the way of the others at its whole length', () => assert.deepEqual(seen('screenplant', 26), { len: 18, hl: 13 }));
  it('one that is not: as before', () => assert.deepEqual(seen('truck', 12), { len: 12, hl: 6 }));
});
