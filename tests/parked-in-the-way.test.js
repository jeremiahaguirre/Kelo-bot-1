'use strict';
// Nothing is parked in the way before the garage hall, on a road or on the LA railway (BUG-432, 343)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./bundle-sandbox').loadBundle();
const ask = q => JSON.parse(run(`JSON.stringify((() => { ${q} })())`));
describe('parked out of the way', () => {
  it('with the airplane on the helipad the helicopter stands beside it, not before the garage hall', () => {
    const r = ask(`const type = vehicleTypeFor('A helicopter'), H = SITE.helipad, plane = { id: 'p', name: 'Home-built ultralight airplane', kind: 'airplane', x: H.x, z: H.z, rotY: 0 };
      const s = overflowParkingSlot(AIR_SLOTS, type, [plane]); return { d: Math.hypot(s[0] - H.x, s[1] - H.z), hall: onHallYard(s[0], s[1], 2) };`);
    assert.ok(r.d > 8 && r.d < 40, 'it is ' + r.d + ' from the pad'); assert.equal(r.hall, false);
  });
  it('the two plants of the quarry stand on no road and off the railway; from where they stood an older save moves them', () => {
    const r = ask(`const out = {}; for (const k in QM_PARK) { const [x, z, a] = QM_PARK[k][0], L = QM_KINDS[k].len * 1.6 / 2 + 1; let road = 0, rail = 99;
      for (let d = -L; d <= L; d += 1) for (const w of [-3, 0, 3]) { const X = x + Math.cos(a) * d + Math.sin(a) * w, Z = z - Math.sin(a) * d + Math.cos(a) * w; if (keloRoadAt(X, Z)) road++; rail = Math.min(rail, sitePolylineDistance(SITE.railCorridor.pts, X, Z)); }
      const was = state.vehicles, v = { id: k, name: k === 'crusher' ? 'A jaw crusher' : 'A screening plant', kind: k, x: QM_PARK_OLD[k][0], z: QM_PARK_OLD[k][1], rotY: 0 }; state.vehicles = [v]; reparkOldVehicles(); state.vehicles = was;
      out[k] = { road, rail, moved: v.x === x && v.z === z }; } return out;`);
    for (const k of ['crusher', 'screenplant']) { assert.equal(r[k].road, 0, k + ' on a road'); assert.ok(r[k].rail > 8, k + ' by the rails: ' + r[k].rail); assert.equal(r[k].moved, true, k + ' of an older save'); }
  });
  it('with LA the quarry\'s two machines stand on the quarry\'s side of the railway, off every road; from the old place they go there as the save loads or LA comes', () => {
    const r = ask(`const wasV = state.vehicles, wasU = state.unlockedFeatures, mk = (k, id) => ({ id, name: k === 'crusher' ? 'A jaw crusher' : 'A screening plant', kind: k, x: QM_PARK[k][0][0], z: QM_PARK[k][0][1], rotY: Math.PI / 2 });
      const v = mk('crusher', 'c'), p = mk('screenplant', 'p'), held = { ...v, id: 'd', llHaul: {} };
      state.vehicles = [v, p, held]; state.unlockedFeatures = { ...(wasU || {}), laExpansion: { at: 1 } }; qmLeaveOldPark(); const la = [v, p].map(q => [q.x, q.z]), stays = held.x; let near = 99, west = true;
      for (const q of [v, p]) { const L = QM_KINDS[q.kind].len * 1.6 / 2, line = SITE.railCorridor.pts; for (let d = -L; d <= L; d += 1) { const x = q.x + Math.cos(q.rotY) * d, z = q.z - Math.sin(q.rotY) * d; if (x > Math.min(...line.map(o => o[0])) - 5) west = false; for (const R of SITE.roads.filter(o => !o.laOff)) near = Math.min(near, sitePolylineDistance(R.pts, x, z) - R.w / 2); } }
      state.unlockedFeatures = { ...state.unlockedFeatures, laExpansion: undefined }; qmLeaveOldPark(); const home = [v, p].map(q => [q.x, q.z]); state.vehicles = wasV; state.unlockedFeatures = wasU; return { la, home, stays, near, west };`);
    assert.deepEqual(r.la, [[-80, -180], [-95, -180]]); assert.deepEqual(r.home, [[135, -95], [160, -115]]); assert.equal(r.stays, 135); assert.ok(r.west, 'over the railway'); assert.ok(r.near > 3, 'by a road: ' + r.near);
  });
});
