'use strict';
// BUG-272 (Driving #30): a way the planner gives is a way the last check lets him drive. Every plan is driven in small steps through vsTry
// with the same body, load and all: free from end to end, also between two planned poses, where a short machine that turns tightly swings
// its load's corners (the loaded forklift stood fast between the wild trees by the lighthouse, 0 to 0.1 cm too near).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('the planner and the last check agree', () => {
  const run1 = (body, seeds) => { const { run } = loadBundle();
    return JSON.parse(run(`(() => { worldObstacles.length = 0; solid.pass = 3; vsLookAt = () => {}; if (typeof rayFastBuild !== 'function') rayFastBuild = () => {}; groundTooSteep = () => false; islandContains = () => true; getAnalyticalGroundHeight = () => 0; getIslandGroundHeight = () => 0; inTownNoVehicles = () => false; drvTerrain = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvTownKeepOut = () => null; drvInTown = () => false; drvOtherVehicles = () => []; manTownRimCells = () => [];
      const post = (x, z, r) => { for (let u = Math.floor((x - r) / VS_CELL); u <= Math.floor((x + r) / VS_CELL); u++) for (let v = Math.floor((z - r) / VS_CELL); v <= Math.floor((z + r) / VS_CELL); v++) { const i = Math.floor(u / VS_N), j = Math.floor(v / VS_N), k = vsKey(i, j); let T = vsMap.tiles.get(k); if (!T) vsMap.tiles.set(k, T = { i, j, sign: 0, cells: new Uint8Array(VS_N * VS_N), at: 0 }); T.cells[(v - j * VS_N) * VS_N + u - i * VS_N] |= 255; T.sign++; for (const b in vsNearG) vsNearG[b].todo.add(k); } };
      const v = { id: 'f', kind: 'forklift', name: 'f' }; state.vehicles = [v]; state.riding = 'f'; const B = ${JSON.stringify(body)}, size = { len: B.len, half: B.half, cx: B.cx, turnR: B.R, kind: 'forklift', v };
      const boxes = [{ x: B.cx, z: 0, ux: 1, uz: 0, hl: B.len / 2, hw: B.half, y0: 0, y1: 2.5 }]; vehicleMeshes.f = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: {} }; vsMeshOf = () => vehicleMeshes.f; vsPlanBoxes = () => null; drvRiding = () => size; vsDeeper = () => null;
      const out = { plans: 0, none: 0, steps: 0, bad: [] };
      for (let n = 1; n <= ${seeds}; n++) { let s = n * 7919; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; vsMap.tiles.clear(); for (const b in vsNearG) delete vsNearG[b];
        const X = -20, Z = -60, from = { x: X, z: Z, h: rnd() * 6.28 }, to = { x: X + 9 + rnd() * 5, z: Z + (rnd() - 0.5) * 14, h: rnd() * 6.28 };
        for (let i = 0; i < 26; i++) { const x = X - 5 + rnd() * 24, z = Z - 12 + rnd() * 24; if (Math.hypot(x - from.x, z - from.z) > 4 && Math.hypot(x - to.x, z - to.z) > 4) post(x, z, 0.15 + rnd() * 0.3); }
        post(X + 60, Z, 0.1);
        const P = manPlan(from, to, size, { tol: 0.8, tolH: 0.3, maxExp: 5000 }); if (!P) { out.none++; continue; } out.plans++;
        for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dh = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h)); let q = a;
          for (let k = 1; k <= 10; k++) { const t = { x: a.x + (b.x - a.x) * k / 10, z: a.z + (b.z - a.z) * k / 10, h: a.h + dh * k / 10 }; out.steps++;
            const hit = vsTry(v, q, t, { pieces: [{ id: 'f', to: null, boxes: vsPlace(boxes, q.x, 0, q.z, q.h - Math.PI / 2) }], around: { vehicles: [] } }); if (hit) out.bad.push([n, i, k, hit.depth]); q = t; } } }
      return JSON.stringify(out); })()`)); };
  it('a loaded forklift among trees', () => { const r = run1({ len: 6.6, half: 1.33, cx: 1.1, R: 2.4 }, 12); assert.ok(r.plans >= 3, `only ${r.plans} plans`); assert.equal(r.bad.length, 0, `${r.plans} plans, ${r.steps} steps, refused: ${JSON.stringify(r.bad.slice(0, 5))}`); });
  it('a pickup', () => { const r = run1({ len: 7.4, half: 1.6, cx: 0, R: 4.6 }, 6); assert.ok(r.plans >= 2, `only ${r.plans} plans`); assert.equal(r.bad.length, 0, `${r.plans} plans, refused: ${JSON.stringify(r.bad.slice(0, 5))}`); });
});

describe('a scooter\'s way past a corner (BUG-289)', () => {
  it('every straight of it has air round the body: by the cells alone it passed the Workshop\'s corner by 6 cm', () => { const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { worldObstacles.length = 0; solid.pass = 3; vsLookAt = () => {}; if (typeof rayFastBuild !== 'function') rayFastBuild = () => {}; groundTooSteep = () => false; islandContains = () => true; getAnalyticalGroundHeight = () => 0; getIslandGroundHeight = () => 0; inTownNoVehicles = () => false; drvTerrain = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvTownKeepOut = () => null; drvInTown = () => false; drvOtherVehicles = () => []; manTownRimCells = () => [];
      const post = (x, z, r) => { for (let u = Math.floor((x - r) / VS_CELL); u <= Math.floor((x + r) / VS_CELL); u++) for (let v = Math.floor((z - r) / VS_CELL); v <= Math.floor((z + r) / VS_CELL); v++) { const i = Math.floor(u / VS_N), j = Math.floor(v / VS_N), k = vsKey(i, j); let T = vsMap.tiles.get(k); if (!T) vsMap.tiles.set(k, T = { i, j, sign: 0, cells: new Uint8Array(VS_N * VS_N), at: 0 }); T.cells[(v - j * VS_N) * VS_N + u - i * VS_N] |= 255; T.sign++; for (const b in vsNearG) vsNearG[b].todo.add(k); } };
      const v = { id: 'f', kind: 'scooter', name: 'f' }, size = { len: 1.555, half: 0.34, cx: 0, turnR: 2.2, kind: 'scooter', v, tracked: false }, out = [];
      state.vehicles = [v]; vehicleMeshes.f = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: {} }; vsMeshOf = () => vehicleMeshes.f; vsPlanBoxes = () => null; drvRiding = () => size; pathBlockedGrid = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvRoads = () => new Uint8Array(PATH_COLS * PATH_ROWS).fill(1);
      for (let n = 0; n < 12; n++) { vsMap.tiles.clear(); for (const b in vsNearG) delete vsNearG[b]; const X = -20 + n * 0.11, Z = -60 + n * 0.17; for (let a = 0; a < 40; a++) { post(X, Z - a * 0.25, 0.12); post(X + a * 0.25, Z, 0.12); }
        const from = { x: X + 1.6, z: Z + 11 }, to = { x: X - 1.2, z: Z - 9 }; drvState.blockedFor = null; const J = drvFindPathSteps(from, to); let q; do q = J.next(); while (!q.done); let a = from, least = 9;
        for (const b of q.value) { const L = Math.hypot(b.x - a.x, b.z - a.z), h = Math.atan2(b.x - a.x, b.z - a.z), m = Math.ceil(L / 0.1); for (let k = 0; k <= m; k++) { const x = a.x + (b.x - a.x) * k / m, z = a.z + (b.z - a.z) * k / m; if (Math.hypot(x - from.x, z - from.z) > 1.5) for (const pad of [0, 0.1, 0.2, 0.3]) if (vsPoseHits(v, x, z, h, size, pad) > 0) least = Math.min(least, pad); } a = b; }
        out.push([q.value.length, least, Math.hypot(a.x - to.x, a.z - to.z)]); }
      return JSON.stringify(out); })()`)); assert.ok(r.every(q => q[0] < 6 && q[1] >= 0.1 && q[2] < 1.3) && r.filter(q => q[1] >= 0.3).length > 8, JSON.stringify(r)); });
});
