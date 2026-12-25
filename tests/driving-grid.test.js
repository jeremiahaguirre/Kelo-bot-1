'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// js/driving.js drvTerrain works out again only the cells under what changed: after any edit the grid and its widened
// copies must be the same, cell for cell, as made from nothing with five heights a cell (the way it was). The real
// game's own edits and routes are compared by scripts/live-drive-grid.cjs.
function load() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    var __t = 0; performance = { now: () => __t };
    var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -46, PATH_COLS = 90, PATH_ROWS = 80;
    var EARTH_CELL = 0.5, EARTH_N = 24, EARTH_SPAN = 12, asked = 0;
    function pileShape(s) { const h = Math.cbrt(s.dirt); return { h, r: h * 1.4 }; }
    function pileOffset(s) { return { x: s.x + 4.2, z: s.z + 0.8 }; }
    function getAnalyticalGroundHeight(x, z) {
      asked++;
      let h = Math.sin(x * 0.11) * Math.cos(z * 0.11) * 0.32 + (x < -55 ? (-55 - x) * 0.8 : 0);
      for (const e of state.worldEdits) {
        if (e.type === 'hill') { const d = Math.hypot(x - e.x, z - e.z); if (d < e.r) { const t = 1 - (d / e.r) ** 2; h += e.h * t * t; } }
        if (e.type === 'earth') { const c = Math.floor((x - e.ix * 12) / 0.5), r = Math.floor((z - e.iz * 12) / 0.5); if (c >= 0 && r >= 0 && c < 24 && r < 24) h += e.d[r * 24 + c] / 100; }
      }
      for (const s of state.digSites) {
        const R = 1.1 + s.depth * 0.35, d = Math.hypot(x - s.x, z - s.z); if (s.depth && d < R) h -= s.depth * (1 - (d / R) ** 2);
        if (s.dirt > 0) { const p = pileOffset(s), q = pileShape(s), t = Math.hypot(x - p.x, z - p.z) / q.r; if (t < 1) h += q.h * (1 - t); }
      }
      return h;
    }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/driving.js'), 'utf8'));
  runInCtx(ctx, `
    state.worldEdits = []; state.digSites = []; state.landFills = [];
    function wholeGrid() {
      const g = new Uint8Array(PATH_COLS * PATH_ROWS), H = getAnalyticalGroundHeight, e = PATH_CELL;
      for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) {
        const x = PATH_MIN_X + (c + 0.5) * PATH_CELL, z = PATH_MIN_Z + (r + 0.5) * PATH_CELL, h = H(x, z);
        const grade = Math.max(Math.abs(H(x + e, z) - H(x - e, z)), Math.abs(H(x, z + e) - H(x, z - e))) / (2 * e);
        // (a dirt pile whole, out to its toe, whatever its slope: BUG-494)
        const pile = state.digSites.some(s => s.dirt > 0 && Math.hypot(x - pileOffset(s).x, z - pileOffset(s).z) < pileShape(s).r);
        if (grade > DRV_MAX_GRADE || pile || (z > 7 && h < WATER_LEVEL + 0.02)) g[r * PATH_COLS + c] = 1;
      }
      return g;
    }
    function wholeWide(src, k) {
      const out = new Uint8Array(src.length), C = PATH_COLS, R = PATH_ROWS;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (src[r * C + c]) for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) {
        if (r + a < 0 || r + a >= R || c + b < 0 || c + b >= C || a * a + b * b > (k + 0.5) ** 2) continue;
        out[(r + a) * C + c + b] = 1;
      }
      return out;
    }
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  `);
  return ctx;
}

describe('driving grid: only what changed is worked out again', () => {
  it('is cell for cell a whole rebuild after 40 random edits, removals and an array replaced by a load', () => {
    const r = JSON.parse(runInCtx(load(), `(() => {
      let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, X = () => -62 + rnd() * 68, Z = () => -46 + rnd() * 60;
      const out = { grid: 0, wide: 0, cells: [], asked: [] };
      drvTerrain(); for (const k of [0, 1, 2, 4]) drvTerrainWide(k);
      for (let i = 0; i < 40; i++) {
        const E = state.worldEdits, w = i % 8;
        if (w === 0 || w === 5) E.push({ id: 'h' + i, type: 'hill', x: X(), z: Z(), r: 2 + rnd() * 6, h: 1 + rnd() * 4 });
        else if (w === 1) E.push({ id: 'e' + i, type: 'earth', ix: Math.floor(X() / 12), iz: Math.floor(Z() / 12), d: Array.from({ length: 576 }, () => Math.round(rnd() * 90)) });
        else if (w === 2 && E.find(e => e.type === 'earth')) { E.find(e => e.type === 'earth').d[Math.floor(rnd() * 576)] += 200; E.push({ id: 'x' + i, type: 'note' }); }
        else if (w === 3) { state.digSites.push({ id: 'd' + i, x: X(), z: Z(), depth: 1 + rnd() * 2, dirt: rnd() * 5 }); E.push({ id: 'x' + i, type: 'note' }); }
        else if (w === 4) E.splice(Math.floor(rnd() * E.length), 1);
        else if (w === 6) { state.worldEdits = JSON.parse(JSON.stringify(E)).slice(2); state.digSites = state.digSites.slice(1); }
        else E.push({ id: 'x' + i, type: 'note' });
        __t += 2000; asked = 0;
        const g = drvTerrain(); out.asked.push(asked);
        const ref = wholeGrid(); out.cells.push(ref.reduce((a, b) => a + b, 0));
        if (!same(g, ref)) out.grid++;
        for (const k of [0, 1, 2, 4]) if (!same(drvTerrainWide(k), k ? wholeWide(ref, k) : ref) || !same(drvDilate(ref, k), k ? wholeWide(ref, k) : ref)) out.wide++;
      }
      return JSON.stringify(out);
    })()`));
    assert.equal(r.grid, 0); assert.equal(r.wide, 0);
    assert.ok(new Set(r.cells).size > 15, 'the edits really change the grid');
    assert.equal(r.asked[7], 0, 'an edit that is no ground asks for no height');
    assert.ok(r.asked[0] < 90 * 80 / 4, 'a hill asks only for the cells under it: ' + r.asked[0]);
  });
  it('is built a slice a frame, and at once when it is asked for half way', () => {
    const r = JSON.parse(runInCtx(load(), `(() => {
      const H = getAnalyticalGroundHeight; getAnalyticalGroundHeight = (x, z) => { __t += 0.001; return H(x, z); };
      let most = 0; for (let i = 0; i < 1; i++) { asked = 0; drvGroundFrame(); most = Math.max(most, asked); }
      const early = !drvTerrainGrid; state.worldEdits.push({ id: 'h', type: 'hill', x: -30, z: -45, r: 5, h: 4 });
      const half = same(drvTerrain(), wholeGrid());
      drvTerrainGrid = null; drvGround.h = null; let frames = 0; while (!drvTerrainGrid && frames < 100) { drvGroundFrame(); frames++; }
      return JSON.stringify({ early, most, half, frames, whole: same(drvTerrainGrid, wholeGrid()) });
    })()`));
    assert.equal(r.early, true); assert.ok(r.most < 2200, String(r.most)); assert.equal(r.half, true); assert.equal(r.whole, true); assert.ok(r.frames > 2);
  });
});

describe('ahead of the first drive', () => {
  it('the road grid is made a few rows a frame, the same as at once, and starts again when a road is added half way', () => {
    const r = JSON.parse(runInCtx(load(), `(() => {
      function onRoad(x, z) { return Math.abs(z + 10) < 2 || (state.worldEdits || []).some(e => e.type === 'road' && Math.abs(x - e.x) < 2); }
      tripOnRoad = (x, z) => { __t += 0.001; return onRoad(x, z); };
      const whole = () => { const g = new Uint8Array(PATH_COLS * PATH_ROWS); for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) if (onRoad(PATH_MIN_X + (c + 0.5) * PATH_CELL, PATH_MIN_Z + (r + 0.5) * PATH_CELL)) g[r * PATH_COLS + c] = 1; return g; };
      drvTerrain(); drvGroundFrame(); const part = !drvRoadGrid && drvRoadPart.next > 0;
      state.worldEdits.push({ id: 'r1', type: 'road', stage: 'done', x: -30, z: 0, toX: -30, toZ: 5 });
      let n = 0; while (!drvRoadGrid && n < 100) { drvGroundFrame(); n++; }
      return JSON.stringify({ part, n, same: same(drvRoadGrid, whole()), now: drvRoads() === drvRoadGrid });
    })()`));
    assert.equal(r.part, true); assert.ok(r.n > 2, String(r.n)); assert.equal(r.same, true); assert.equal(r.now, true);
  });
  it('a turn being planned gets one slice a frame, however many steps the frame owes', () => {
    const ctx = load();
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/manoeuvre.js'), 'utf8'));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      let slices = 0; drvRiding = () => ({}); state.riding = 'v';
      keloSim = { lastT: 1 };
      const T = [{ x: 1, z: 2, h: 0, rev: false }]; T.pending = { step: () => { slices++; return { done: false }; } }; T.from = T.goal = T[0];
      Object.assign(manState, { traj: T, rider: 'v' });
      const p = [manPose(0.016), manPose(0.016), manPose(0.016)], first = slices;
      keloSim.lastT = 2; manPose(0.016); manPose(0.016);
      return JSON.stringify({ first, slices, still: p.every(q => q.x === 1 && q.z === 2 && q.v === 0) });
    })()`));
    assert.deepEqual(r, { first: 1, slices: 2, still: true });
  });
});

describe('straight legs: an obstacle is asked only where the leg comes near it', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/scene.js'), 'utf8');
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
  it('gives the same answer as every obstacle at every step, 4000 random legs', () => {
    const ctx = vm.createContext({ Math, KELO_RADIUS: 0.55, worldObstacles: [] });
    vm.runInContext(cut('const obstacleProbeOut', '// Is (x, z) at least `pad` clear') + cut('function obstacleHoldsTarget', '// Where he really walks to') + cut('function segmentTouches', "// Which grid cells he can't stand in"), ctx);
    const r = JSON.parse(vm.runInContext(`(() => {
      footLakeOff = true;   // (obstacles only: the lake's rule is tests/foot-lake.test.js)
      let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = () => ({ x: rnd() * 60, z: rnd() * 60 });
      for (let i = 0; i < 24; i++) worldObstacles.push(i % 2 ? { ...P(), r: rnd() * 2 } : { ...P(), hw: rnd() * 3, hd: rnd() * 2, rot: i % 4 ? rnd() * 3 : 0, r: 3 });
      worldObstacles.push({ x: 5, z: 5 }, { x: 9, z: 9, r: -0.2 });
      const all = (a, b, t) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.3); for (let i = 1; i <= n; i++) for (const o of worldObstacles) if (!obstacleHoldsTarget(o, t) && obstacleProbe(o, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n).d < KELO_RADIUS) return false; return true; };
      let wrong = 0, clear = 0;
      for (let i = 0; i < 4000; i++) { const a = P(), b = i % 3 ? P() : { x: a.x + rnd() * 6, z: a.z }, w = all(a, b, b); if (w) clear++; if (segmentClear(a.x, a.z, b.x, b.z, b) !== w) wrong++; }
      return JSON.stringify({ wrong, clear });
    })()`, ctx));
    assert.equal(r.wrong, 0); assert.ok(r.clear > 200 && r.clear < 3800, String(r.clear));
  });
});
