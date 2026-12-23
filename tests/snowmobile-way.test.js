'use strict';
// The snowmobile is planned as the vehicle it is (js/driving.js drvRiding). Its riding mode is 'snow', not 'land': it got a walker's way, straight
// through the pickup parked in the next bay, and the last check held it there 256 u short of the Quarry Haul Road (BUG-381).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SET = mode => `
  state.vehicles = [{ id: 'sm', name: 'A snowmobile', kind: 'snowmobile', x: 31.9, z: -4.6, rotY: 0, fuel: 100 }, { id: 'pk', name: 'A pickup truck', kind: 'pickup', x: 24.2, z: -4.6, rotY: 0, fuel: 100 }];
  for (const v of state.vehicles) vehicleMeshes[v.id] = { position: { x: v.x, y: 0, z: v.z }, rotation: { y: 0 }, parent: {}, userData: {} };
  Object.assign(drvDims, { sm: { v: state.vehicles[0], kind: 'snowmobile', len: 4.83, wid: 1.95, half: 0.98, foot: 0.98, tracked: false, turnR: 2.99, cx: -0.08, shape: 0 }, pk: { v: state.vehicles[1], kind: 'pickup', len: 7.45, wid: 3.36, half: 1.68, foot: 1.35, tracked: false, turnR: 4.62, cx: -0.18, shape: 0 } });
  state.riding = 'sm'; state.ridingMode = '${mode}'; state.botPos = { x: 31.9, z: -4.6 }; state.botRotY = Math.PI / 2;`;

describe('the snowmobile finds its way out of its bay', () => {
  it('round the pickup parked beside it, not through it', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(() => { ${SET('snow')}
      const me = drvRiding(), b = drvOtherVehicles({ v: state.vehicles[0] }).find(q => q.v.id === 'pk'), way = [{ ...state.botPos }, ...findPath({ x: 31.9, z: -4.6 }, { x: 13, z: -27 })];
      let least = 99; for (let i = 1; i < way.length; i++) for (let k = 0; k <= 50; k++) { const x = way[i - 1].x + (way[i].x - way[i - 1].x) * k / 50, z = way[i - 1].z + (way[i].z - way[i - 1].z) * k / 50; for (let p = 0; p < 1.5; p += 0.05) if (drvInBox(b, x, z, p)) { least = Math.min(least, p); break; } }
      return JSON.stringify({ kind: me && me.kind, partial: currentPathPartial, way, least, end: way[way.length - 1] }); })()`));
    assert.equal(r.kind, 'snowmobile', 'it is planned as a vehicle');
    assert.equal(r.partial, false);
    assert.ok(Math.hypot(r.end.x - 13, r.end.z + 27) < 1.5, JSON.stringify(r.end));
    assert.ok(r.least >= 0.95, `its middle passes ${r.least} u from the pickup, half of it is 0.98: ${JSON.stringify(r.way)}`);
  });
  it('up slopes no truck climbs, on its trips too (they ride it as land)', async () => {
    const { run } = loadBundle();
    for (const mode of ['snow', 'land']) {
      const r = JSON.parse(await run(`(() => { ${SET(mode)}
        const snow = drvTerrain().slice(), top = drvMaxGrade(); state.riding = 'pk'; state.ridingMode = 'land'; const land = drvTerrain(); let more = 0, less = 0;
        for (let i = 0; i < land.length; i++) { if (land[i] && !snow[i]) more++; if (snow[i] && !land[i]) less++; }
        return JSON.stringify({ top, truck: drvMaxGrade(), more, less }); })()`));
      assert.equal(r.top, 1.25); assert.equal(r.truck, 0.36); assert.equal(r.less, 0); assert.ok(r.more > 0, JSON.stringify(r));
    }
  });
});
