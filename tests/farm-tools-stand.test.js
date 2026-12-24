'use strict';
// Every tool of the farm stands on the ground it is parked on: nothing hangs in the air (the fertilizer spreader did, 0.7 m, with nothing under it)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { ctx, run } = require('./bundle-sandbox.js').loadBundle(); ctx.THREE = require('three');
const lows = JSON.parse(run(`JSON.stringify(Object.keys(FARM_IMPLEMENTS).map(k => { const g = farmImplementModel(k); if (!g) return null; g.updateMatrixWorld(true); let low = 99; const v = new THREE.Vector3();
  g.traverse(o => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) low = Math.min(low, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); }); return [k, low / FARM_U]; }).filter(Boolean))`));
describe('the farm\'s tools as they are parked', () => {
  it('there are at least eight of them', () => assert.ok(lows.length >= 8, String(lows.length)));
  for (const [k, low] of lows) it(`${k}: its lowest point is on the ground (points and tines a hand's depth in it at most)`, () => assert.ok(low < 0.06 && low > -0.26, `${low.toFixed(3)} m`));
});
