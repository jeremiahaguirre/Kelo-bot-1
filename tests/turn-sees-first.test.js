'use strict';
// js/manoeuvre.js: the ground a turn may take is looked at before the turn is planned. A square of the map never looked at counted as clear: the grain truck
// at the meadow planned its turn among boughs it did not know, stood in them and turned back; how often hung on how fast the computer was.
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const SETUP = `
  const V = { id: 'gt', name: 'A grain truck', kind: 'graintruck', x: 0, z: 0, rotY: 0 }; state.vehicles = [V]; state.riding = 'gt'; state.targetPos = { x: 60, z: 0 };
  vehicleMeshes.gt = { parent: {}, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } };
  const me = drvDims.gt = { v: V, kind: 'graintruck', len: 13, wid: 4, half: 2, tracked: false, turnR: 9.5, cx: 0 };
  drvTerrain = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvTownKeepOut = () => null; drvOtherVehicles = () => []; inTownNoVehicles = () => false; pathBlockedGrid = () => new Uint8Array(PATH_COLS * PATH_ROWS);
  vsFaces = () => []; vsFaceCells = () => null; rayFastBuild = () => {}; solid.pass = 2; vsMeshOf = () => null; getIslandGroundHeight = () => 0;
  const B = [{ x: 0, z: 0, ux: 1, uz: 0, hl: 6.5, hw: 2, bits: 255 }]; B.high = 5.5; B.size = { len: 13, half: 2, cx: 0 }; vsPlanBoxes = () => B;
  // a row of boughs, drawn and in no list, across the way it would swing
  const bough = (x, z) => Math.abs(z - 11) < 0.5 && x > -14 && x < 10;
  vsTileJob = (i, j) => ({ i, j, sign: 1, steps: (function* () { const c = new Uint8Array(VS_N * VS_N); let any = false; yield; for (let v = 0; v < VS_N; v++) for (let u = 0; u < VS_N; u++) if (bough(i * VS_TILE + (u + 0.5) * VS_CELL, j * VS_TILE + (v + 0.5) * VS_CELL)) { c[v * VS_N + u] = 8; any = true; } return any ? c : null; })() });
  const forget = () => { vsMap.tiles.clear(); for (const b in vsNearG) delete vsNearG[b]; manState.failed = []; };
  const s = { x: 0, z: 0, h: 0 }, goal = { x: 10, z: 4, h: Math.PI }, into = t => t.filter(q => vsPoseHits(V, q.x, q.z, q.h, B.size) > 0).length, sum = t => t && t.map(q => [q.x, q.z, q.h].map(n => +n.toFixed(3)).join()).join(' ');
`;
const get = code => JSON.parse(loadBundle().run(`(() => { ${SETUP} ${code} })()`));

it('a turn planned with nothing known there is the one planned with all of it known, and goes through nothing', () => {
  const r = get(`forget(); vsLookAt([s, goal], 60); const seen = manPlanJob(s, goal, me, {}).step(Infinity).traj; forget(); const blind = manPlanJob(s, goal, me, {}).step(Infinity).traj; vsLookAt([s, goal], 60);
    forget(); const raw = manPlanSeen(s, goal, me, {}).step(Infinity).traj; vsLookAt([s, goal], 60);
    return JSON.stringify({ n: seen && seen.length, same: sum(seen) === sum(blind), into: into(blind), raw: raw && into(raw) });`);
  assert.ok(r.n > 5, 'there is a turn'); assert.ok(r.same, 'the same turn'); assert.equal(r.into, 0);
  assert.ok(r.raw > 0, 'the search alone, with nothing known, goes through the boughs: ' + r.raw);
});

it('the looking is done in slices, the machine held meanwhile, and only where something was never looked at', () => {
  const r = get(`forget(); let T = 0; performance.now = () => (T += 1); const j = manPlanJob(s, goal, me, {}); let n = 0; while (vsUnseen([s, goal], MAN_LOOK) && n < 500) { if (j.step(3).done) break; n++; }
    performance.now = () => T; forget(); currentPath = []; const a = manStart(s, goal, me, {}, goal), held = Boolean(manState.traj && manState.traj.pending), tiles = vsMap.tiles.size; manState.traj = null; vsLookAt([s, goal], MAN_LOOK);
    return JSON.stringify({ n, unseen: vsUnseen([s, goal], MAN_LOOK), a, held, tiles, look: manLook(s, goal) });`);
  assert.ok(r.n > 5 && r.n < 500, r.n + ' slices'); assert.equal(r.unseen, false); assert.ok(r.a && r.held); assert.equal(r.tiles, 0, 'nothing of it in the frame that asked'); assert.equal(r.look, null);
});
