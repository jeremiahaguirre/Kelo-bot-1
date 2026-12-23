'use strict';
// The LA line's end by the East Road (js/railway.js, SITE.railCorridor.end). On its raised bed the track ran out in the middle of the road
// beside a crossing's slab, and every truck to the plants drove over the edge. It ends north of the road at a buffer stop now.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const r = JSON.parse(run(`(() => { state.unlockedFeatures = { laExpansion: { at: 1 } }; railProfile = null; const P = railBuildProfile(), E = SITE.railCorridor.end, B = RAIL_BED, S = ROAD_SURFACE.shoulder;
  let onRoad = 0, n = 0; const w = B.half + B.shoulder; for (let x = E.x - w; x <= E.x + w; x += 0.5) for (let z = P[0].z + B.shoulder; z > P[0].z - 30; z -= 0.5) { n++; if (onKeloRoad(x, z, S)) onRoad++; }
  railShown = true; const floor = []; for (let z = -20; z <= -8; z += 0.5) for (let x = 110; x <= 122; x += 0.5) if (onKeloRoad(x, z, 0) && railFloorAt(x, z) !== null) floor.push([x, z]);
  const o = buildingPropObstacles(RAIL_STOP_FILE, E.x, E.stop), hit = (x, z) => o.some(q => obstacleProbe(q, x, z).d < 0.36);
  const back = Math.max(...BUILDING_FOOTPRINTS[RAIL_STOP_FILE].map(b => b[3])) * 1.6 + E.stop;
  return JSON.stringify({ n, onRoad, floor, first: P[0], back, bedEnd: P[0].z + 1.175, solid: [hit(E.x, E.stop + 0.2), hit(E.x + 1.2, E.stop + 1), hit(E.x + 6, E.stop)] }); })()`));
test('no bed, no rails and no step on the road or its shoulder', () => { assert.ok(r.n > 100); assert.equal(r.onRoad, 0); assert.deepEqual(r.floor, []); assert.equal(r.first.s, 0); });
test('the buffer stop stands on the track\'s end, whole on the bed, and is solid', () => { assert.ok(r.back <= r.bedEnd + 0.05 && r.back > r.bedEnd - 1.5, JSON.stringify([r.back, r.bedEnd])); assert.deepEqual(r.solid, [true, true, false]); });
