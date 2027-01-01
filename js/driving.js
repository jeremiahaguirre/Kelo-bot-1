// Kelo-bot-1 — js/driving.js
// Loaded after trips.js and the vehicle files. The rules of the road for every land vehicle he drives:
//   1. Never into the mountain or a cliff: the route planner (its own A* over the walking grid, js/scene.js
//      PATH_*) blocks ground steeper than DRV_MAX_GRADE and the lake, widened by half the machine's width,
//      and while moving the machine stops rather than put its front (or its back, reversing) onto such ground.
//   2. Never into another vehicle, a building, Kelo-1's own things or people: parked vehicles are solid
//      footprints for the planner; obstacles are widened by half the machine's width; a car or a person
//      in the lane ahead makes it stop and wait (then it plans round them if they stay).
//   3. Roads first: road cells (his own and the town's, the town streets, the parking yards) cost 1, open
//      ground near the start, the destination or the job he is working on costs a little more, any other
//      open ground costs DRV_OFFROAD_COST, so a route keeps to the roads wherever a road goes there.
//   4. Turning round: a wheeled machine can only turn as fast as its speed allows (its turning circle);
//      for a big change of direction it reverses while it turns (a three-point turn) if the ground
//      behind is clear, else it creeps round. Crawlers (dozer, excavator, paver) can pivot on their tracks.
// drvLog keeps the last decisions (reverse, wait, stop at a slope) for the tests and the Brain tab.

const DRV_MAX_GRADE = 0.36;       // rise over run a machine may drive (about 20°)
const DRV_OFFROAD_COST = 9;       // open ground away from the job, per unit, against 1 on a road
const DRV_NEAR_COST = 1.8;        // open ground near the start, the destination or the job
const DRV_TRACKED = new Set(['dozer', 'excavator', 'paver']);
const DRV_WIDTH_M = { pickup: 1.69, truck: 2.5, mixer: 2.5, grader: 2.5, dozer: 3.0, excavator: 2.5, soilroller: 2.3, tandemroller: 1.31, paver: 2.6,
  // (every boat is drawn as the 12 ft rowboat, js/items3d.js rowboatModel: Lowe V1260, 1.52 m beam; a first measure with
  // the oars turned out, 4.89 u, would otherwise stick: drvSize keeps the first measure)
  boat: 1.52 };
// (a canoe and a kayak have their own models, fix/std-blender-vehicles: Old Town Discovery 158, 0.90 m beam;
// Wilderness Systems Pungo 120, 0.74 m)
const DRV_BOAT_BEAM_M = [[/\bcanoe\b/i, 0.90], [/\bkayak\b/i, 0.74]];
const drvStats = { plans: 0, ms: 0, maxMs: 0 };
const drvState = { rev: false, revFrom: null, holdSince: 0, holdFor: null, lastStop: 0 };
const drvLog = [];
function drvNote(what, extra) {
      const e = { t: Math.round(performance.now()), what, ...(extra || {}) };
      drvLog.push(e);
      if (drvLog.length > 60) drvLog.shift();
    }

// The vehicle he is driving now (a land one), with its size
const drvDims = {};
function drvRiding() {
      if (!state.riding || (state.ridingMode !== 'land' && state.ridingMode !== 'snow')) return null;   // (the snowmobile too: it got a walker's way, through the parked pickup, and stood there, BUG-381)
      const v = (state.vehicles || []).find(x => x.id === state.riding);
      const m = v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!v || !m) return null;
      return drvSize(v, m);
    }
function drvSize(v, m) {
      let d = drvDims[v.id];
      // (measured again when its real model has taken its stand-in's place: the compactor was planned 1 u too narrow for good)
      const shape = typeof vsBoxes === 'function' && m.isObject3D ? vsBoxes(v.id, m).n : 0;
      if (d && shape && d.shape !== shape) d = null;
      // (measured while it was hidden there was no body to measure, and the maker's bare width was kept for good: the pickup, 0.33 u too narrow to either
      // side, found no way round the snowmobile before it and stood there, BUG-603. Again as soon as there is one)
      if (d && d.rough && vsBoxes(v.id, m).parts.length) d = null;
      if (!d) {
        const r = m.rotation.y; m.rotation.y = 0; m.updateMatrixWorld(true);
        const box = new THREE.Box3();
        m.traverse(o => { if (o.isMesh && o.visible && o.name !== 'cab' && !(o.parent && o.parent.name === 'cab')) box.expandByObject(o); });
        m.rotation.y = r; m.updateMatrixWorld(true);
        const s = box.getSize(new THREE.Vector3());
        // (the body's own width: the bounding box also holds mirrors, a blade's ends and the like)
        const beam = v.kind === 'boat' && DRV_BOAT_BEAM_M.find(([re]) => re.test(v.name || ''));
        const real = beam ? beam[1] : DRV_WIDTH_M[v.kind];
        // (as wide as it is drawn, its mirrors and its blade too: planned at the maker's body width the grader was 1.5 u too narrow,
        // the mixer 1.2 u, and their sides went through what they passed, BUG-233)
        const E = v.kind !== 'boat' && typeof vsExtent === 'function' ? vsExtent(v.id, m) : null;
        const len = Math.max(1.2, Math.min(18, s.x || 3)), wid = E ? Math.min(7.4, E.half * 2) : real ? real * 1.6 : Math.max(1, Math.min(7, (s.z || 2) * 0.85));
        // (foot: half its body's width for a man walking round it; mirrors and a blade's ends stick out over or beside that)
        d = drvDims[v.id] = { v, kind: v.kind, len, wid, half: wid / 2, foot: real ? real * 0.8 : wid / 2, tracked: DRV_TRACKED.has(v.kind), turnR: Math.max(2.2, len * 0.62), cx: (box.min.x + box.max.x) / 2 - m.position.x };
        // An articulated rig (its vehicle type has `articulated`, e.g. the low-loader, js/lowloader.js): planned
        // at its whole length with its real turning circle and room for the trailer, and driven by drvArticStep
        d.rough = Boolean(shape && !E && v.kind !== 'boat');
        d.ends = E;
        const at = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null, A0 = at && at.articulated, A = A0 && typeof A0.sized === 'function' ? A0.sized(v) : A0;
        if (A) Object.assign(d, { len: A.len, cx: A.cx, wid: A.planWidth, half: A.planWidth / 2, turnR: A.turnR, artic: A });
        // (`long`: its whole length as the others see it. The screening plant is 26 u long and stood on their map with 18: with LA the dump truck's way to the
        // quarry led past its nose where that still reached 4 u further, and there it was held, the shift lost)
        else if (s.x > len && at && at.mode === 'land') d.long = s.x;
      }
      d.v = v; d.shape = shape;
      return shape && typeof vsExtent === 'function' ? drvReach(v, m, d) : d;
    }
// (its nose and tail go with its arm, its bed or its blade: the excavator, measured with its arm drawn in, was planned 1.6 u shorter than it stood
// there, its bucket came up against the parked dump truck and no plan saw anything to get away from, till he gave up: BUG-673. Looked at only when a
// part has moved, vsBoxes' new list; its width and its turning circle stay. With its house turned the arm is not ahead of it: drvOtherVehicles)
const DRV_REACH = 0.1;
function drvReach(v, m, d) {
      const out = vsBoxes(v.id, m).out, H = m.userData && m.userData.house;
      if (d.out === out || d.artic || d.rough || d.long || v.kind === 'boat' || (H && H.rotation && Math.abs(Math.sin(H.rotation.y / 2)) > 0.15)) return d;
      d.out = out;
      const E = vsExtent(v.id, m), was = d.ends; if (!E || !was) return d;
      const back = E.x0 - was.x0, nose = E.x1 - was.x1;
      if (Math.abs(back) <= DRV_REACH && Math.abs(nose) <= DRV_REACH) return d;
      // (a new one: a plan that is being made keeps the size it began with)
      // (planned 18 u long at most: what is cut off is its tail, never its nose. With the wheel-lift's arm out the tow truck is 21 u, both ends were cut, and its nose, 1.6 u
      // further on than the plan knew, came up against the rail bridge's abutment on Pass Road: with LA no tow by it ever came in, live did it, BUG-775)
      const x1 = d.cx + d.len / 2 + nose, len = Math.max(1.2, Math.min(18, d.len + nose - back));
      return drvDims[v.id] = { ...d, len, cx: x1 - len / 2, ends: E };
    }

// --- Grids -------------------------------------------------------------------------------------------
const DRV_GAP = { x0: 44, x1: 56, z0: -34, z1: -26, half: 2.2, cost: 10 };
const drvCell = (x, z) => {
      const c = Math.floor((x - PATH_MIN_X) / PATH_CELL), r = Math.floor((z - PATH_MIN_Z) / PATH_CELL);
      return c < 0 || r < 0 || c >= PATH_COLS || r >= PATH_ROWS ? -1 : r * PATH_COLS + c;
    };
// Too steep or under water (the ground itself, not widened); rebuilt when the ground changes
let drvTerrainGrid = null, drvTerrainKey = '';
function drvTerrainKeyNow() {
      const E = state.worldEdits || [];
      let s = E.length;
      for (const e of E) s += (e.grade ? (e.grade.done || 0) + 1 : 0) + (e.blast ? 7 : 0) + (e.cut ? 3 : 0);
      // (his holes and piles too: a new one was no ground to keep off until something else had changed, BUG-494)
      let digs = '';
      for (const q of state.digSites || []) digs += q.x + ',' + q.z + ',' + q.depth + ',' + q.dirt + ';';
      return s + ':' + digs + (typeof earthVersion !== 'undefined' ? Math.floor(earthVersion / 40) : 0);
    }
let drvKeyAt = 0, drvKeyLast = '';
// The heights the grid is made of are kept, one per cell and a ring round the grid: each cell's slope is read from its
// four neighbours' heights (the next cells' middles are exactly the points one cell away). When the ground changes only
// the cells under what changed are worked out again (it was the whole grid, five heights a cell, on any world edit:
// 140-367 ms in one frame). The result is the same grid, cell for cell, as a whole rebuild
// (tests/driving-grid.test.js, scripts/live-drive-grid.cjs).
const drvGround = { h: null, next: 0, parts: null };
const DRV_GROUND_SLICE_MS = 2;     // of the first build, a frame
// Everything that can change the ground on the grid (js/scene.js groundAboveNatural, js/siteterrain.js), each with the
// box it reaches and a signature of what it is now
function drvGroundParts() {
      const M = new Map(), put = (key, sig, minX, maxX, minZ, maxZ) => {
        let k = key; for (let n = 2; M.has(k); n++) k = key + '#' + n;
        M.set(k, { sig, minX, maxX, minZ, maxZ });
      };
      const round = (key, sig, x, z, r) => put(key, sig, x - r, x + r, z - r, z + r);
      if (typeof gradeList === 'function') for (const R of gradeList()) put('grade:' + R.e.id, [R.e.x, R.e.z, R.len, R.dx, R.dz, R.half].join() + JSON.stringify(R.e.grade), R.minX, R.maxX, R.minZ, R.maxZ);
      for (const e of state.worldEdits || []) {
        if (!e) continue;
        if (e.type === 'earth' && Array.isArray(e.d) && typeof EARTH_SPAN === 'number') {
          let a = 0, b = 7;
          for (let i = 0; i < e.d.length; i++) { const v = e.d[i] | 0; a = Math.imul(a, 31) + v | 0; b = Math.imul(b ^ v, 16777619) + i | 0; }
          put('earth:' + e.ix + ',' + e.iz, a + ':' + b, e.ix * EARTH_SPAN - EARTH_CELL, (e.ix + 1) * EARTH_SPAN + EARTH_CELL, e.iz * EARTH_SPAN - EARTH_CELL, (e.iz + 1) * EARTH_SPAN + EARTH_CELL);
        } else if (e.type === 'hill') round('hill:' + e.id, [e.x, e.z, e.r, e.h].join(), e.x, e.z, e.r);
      }
      for (const q of state.digSites || []) {
        if (q.depth) round('dig:' + q.id, [q.x, q.z, q.depth].join(), q.x, q.z, 1.1 + q.depth * 0.35);
        if (q.dirt > 0 && typeof pileShape === 'function') { const p = pileOffset(q); round('pile:' + q.id, [p.x, p.z, q.dirt].join(), p.x, p.z, pileShape(q).r); }
      }
      for (const f of state.landFills || []) if (f.volume > 0) round('fill:' + f.id, [f.x, f.z, f.r, f.volume].join(), f.x, f.z, f.r + 6.5);
      // the farm's lane, graded over these rows as it is built (js/farmland.js farmLandAt), and its site
      const S = typeof farmSite === 'function' ? farmSite() : null, F = S && state.farm.land;
      if (F) {
        const xs = farmLanePoints().map(q => q[0]);
        put('farm-lane', S.id + F.lane, Math.min(...xs) - 14, Math.max(...xs) + 14, -142, -90);
        put('farm-site', [S.id, F.graded, F.drained].join(), S.minX - FARM_BLEND, S.maxX + FARM_BLEND, S.minZ - FARM_BLEND, S.maxZ + FARM_BLEND);
      }
      const Q = state.quarry, B = typeof SITE !== 'undefined' && SITE.quarry;
      if (Q && B && Q.stage >= 2) put('quarry', Q.stage + ',' + Q.face, B.minX - 6, B.maxX + 6, B.minZ - 6, B.maxZ + 6);
      const T = typeof SITE !== 'undefined' && SITE.railCorridor && SITE.railCorridor.portal;
      if (T && typeof laExpansionOn === 'function' && laExpansionOn() && railProfile) put('rail', '1', T.x - 80, T.x + 80, -Infinity, T.z + 260);
      return M;
    }
function drvGroundHeights(r0, r1, c0, c1) {
      const h = drvGround.h, W = PATH_COLS + 2, H = getAnalyticalGroundHeight;
      for (let r = r0; r <= r1; r++) {
        const z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
        for (let c = c0; c <= c1; c++) h[(r + 1) * W + c + 1] = H(PATH_MIN_X + (c + 0.5) * PATH_CELL, z);
      }
    }
// The grid's cells in a window, from the heights; the box of those that changed, or null
function drvTerrainCells(g, r0, r1, c0, c1, max = DRV_MAX_GRADE) {
      const h = drvGround.h, W = PATH_COLS + 2, e = PATH_CELL;
      // (his dirt piles whole, out to their toe where the stones lie: only their flanks were too steep, BUG-494)
      const piles = typeof pileShape === 'function' ? (state.digSites || []).filter(q => q.dirt > 0).map(q => ({ ...pileOffset(q), r: pileShape(q).r })) : [];
      let box = null;
      for (let r = Math.max(0, r0); r <= Math.min(PATH_ROWS - 1, r1); r++) {
        const Z = PATH_MIN_Z + (r + 0.5) * PATH_CELL, wet = Z > 7, on = piles.length ? piles.filter(p => Math.abs(p.z - Z) < p.r) : piles;
        for (let c = Math.max(0, c0); c <= Math.min(PATH_COLS - 1, c1); c++) {
          const i = (r + 1) * W + c + 1;
          const grade = Math.max(Math.abs(h[i + 1] - h[i - 1]), Math.abs(h[i + W] - h[i - W])) / (2 * e);
          const v = grade > max || (wet && h[i] < WATER_LEVEL + 0.02) || (on.length && on.some(p => Math.hypot(PATH_MIN_X + (c + 0.5) * PATH_CELL - p.x, Z - p.z) < p.r)) ? 1 : 0;
          if (g[r * PATH_COLS + c] === v) continue;
          g[r * PATH_COLS + c] = v;
          if (!box) box = { r0: r, r1: r, c0: c, c1: c };
          else { box.r1 = r; box.c0 = Math.min(box.c0, c); box.c1 = Math.max(box.c1, c); }
        }
      }
      return box;
    }
// The first build, a few rows at a time within `ms`; true once every height is there
function drvGroundBuild(ms) {
      const G = drvGround, t0 = performance.now();
      if (!G.h) { G.h = new Float64Array((PATH_COLS + 2) * (PATH_ROWS + 2)); G.next = -1; G.parts = drvGroundParts(); }
      while (G.next <= PATH_ROWS) {
        drvGroundHeights(G.next, G.next, -1, PATH_COLS);
        G.next++;
        if (performance.now() - t0 >= ms) break;
      }
      return G.next > PATH_ROWS;
    }
// What has changed since the heights were last worked out: those cells again, and the widened grids round them
function drvGroundUpdate(g) {
      const G = drvGround, was = G.parts, now = drvGroundParts(), boxes = [];
      now.forEach((p, k) => { const o = was.get(k); if (!o) boxes.push(p); else if (o.sig !== p.sig) boxes.push(o, p); });
      was.forEach((o, k) => { if (!now.has(k)) boxes.push(o); });
      G.parts = now;
      const windows = [];
      for (const b of boxes) {
        const c0 = Math.max(-1, Math.floor((b.minX - PATH_MIN_X) / PATH_CELL) - 1), c1 = Math.min(PATH_COLS, Math.floor((b.maxX - PATH_MIN_X) / PATH_CELL) + 1);
        const r0 = Math.max(-1, Math.floor((b.minZ - PATH_MIN_Z) / PATH_CELL) - 1), r1 = Math.min(PATH_ROWS, Math.floor((b.maxZ - PATH_MIN_Z) / PATH_CELL) + 1);
        if (c0 > c1 || r0 > r1) continue;
        drvGroundHeights(r0, r1, c0, c1);
        windows.push([r0 - 1, r1 + 1, c0 - 1, c1 + 1]);
      }
      if (!g) return;
      for (const w of windows) {
        const box = drvTerrainCells(g, ...w);
        if (box) drvWide.forEach((out, k) => { if (out !== g) drvDilateInto(out, g, k, box.r0 - k, box.r1 + k, box.c0 - k, box.c1 + k); });
      }
    }
// The snowmobile climbs what no truck does (js/trips.js VEHICLE_TERRAIN): its own grid, from the same heights, while he rides it
const drvSnowRide = () => { const m = drvDims[state.riding]; return state.riding ? state.ridingMode === 'snow' || Boolean(m && m.kind === 'snowmobile') : false; }, drvMaxGrade = () => (drvSnowRide() ? VEHICLE_TERRAIN.snowmobile.max : DRV_MAX_GRADE);
const drvSnow = { key: null, g: null, wide: new Map() };
function drvTerrain() {
      const g = drvTerrainLand();
      if (!drvSnowRide()) return g;
      if (drvSnow.key !== drvTerrainKey) { drvSnow.g = new Uint8Array(PATH_COLS * PATH_ROWS); drvTerrainCells(drvSnow.g, 0, PATH_ROWS - 1, 0, PATH_COLS - 1, drvMaxGrade()); drvSnow.key = drvTerrainKey; drvSnow.wide.clear(); }
      return drvSnow.g;
    }
function drvTerrainLand() {
      const now = performance.now();
      if (!drvTerrainGrid || now - drvKeyAt > 1000) { drvKeyAt = now; drvKeyLast = drvTerrainKeyNow(); }
      const key = drvKeyLast;
      if (drvTerrainGrid && key === drvTerrainKey) return drvTerrainGrid;
      if (!drvTerrainGrid) {
        drvGroundBuild(Infinity);
        drvGroundUpdate(null);
        const g = new Uint8Array(PATH_COLS * PATH_ROWS);
        drvTerrainCells(g, 0, PATH_ROWS - 1, 0, PATH_COLS - 1);
        drvTerrainGrid = g; drvWide.clear();
      } else drvGroundUpdate(drvTerrainGrid);
      drvTerrainKey = key;
      return drvTerrainGrid;
    }
// The first build is done ahead, a slice a frame, so his first drive does not wait for it
function drvGroundFrame() {
      if (typeof state === 'undefined' || !state) return;
      if (!drvTerrainGrid) { if (drvGroundBuild(DRV_GROUND_SLICE_MS)) drvTerrainLand(); return; }
      if (!drvRoadGrid && typeof tripOnRoad === 'function') drvRoadsBuild(DRV_GROUND_SLICE_MS);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(drvGroundFrame);
// A grid widened by k cells (a machine's half width)
const drvWide = new Map();
const drvDiscs = new Map();
// The half width of a disc of k cells on each of its rows
function drvDisc(k) {
      let w = drvDiscs.get(k);
      if (!w) {
        const k2 = (k + 0.5) * (k + 0.5);
        w = [];
        for (let dr = -k; dr <= k; dr++) { let n = k; while (n >= 0 && dr * dr + n * n > k2) n--; w.push(n); }
        drvDiscs.set(k, w);
      }
      return w;
    }
// The cells of one window of the widened grid. Only a cell with an open one beside it is widened: whatever a cell
// deeper in reaches is itself set, or is reached by one at the edge.
function drvDilateInto(out, src, k, r0, r1, c0, c1) {
      const C = PATH_COLS, R = PATH_ROWS, disc = drvDisc(k);
      r0 = Math.max(0, r0); r1 = Math.min(R - 1, r1); c0 = Math.max(0, c0); c1 = Math.min(C - 1, c1);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out[r * C + c] = src[r * C + c] ? 1 : 0;
      for (let r = Math.max(0, r0 - k); r <= Math.min(R - 1, r1 + k); r++) for (let c = Math.max(0, c0 - k); c <= Math.min(C - 1, c1 + k); c++) {
        const i = r * C + c;
        if (!src[i]) continue;
        const up = r > 0, down = r < R - 1, left = c > 0, right = c < C - 1;
        if ((!left || src[i - 1]) && (!right || src[i + 1]) && (!up || (src[i - C] && (!left || src[i - C - 1]) && (!right || src[i - C + 1])))
          && (!down || (src[i + C] && (!left || src[i + C - 1]) && (!right || src[i + C + 1])))) continue;
        for (let dr = -k; dr <= k; dr++) {
          const rr = r + dr, n = disc[dr + k];
          if (rr < r0 || rr > r1 || n < 0) continue;
          for (let cc = Math.max(c0, c - n), e = Math.min(c1, c + n); cc <= e; cc++) out[rr * C + cc] = 1;
        }
      }
      return out;
    }
function drvDilate(src, k) {
      return k <= 0 ? src : drvDilateInto(new Uint8Array(src.length), src, k, 0, PATH_ROWS - 1, 0, PATH_COLS - 1);
    }
function drvTerrainWide(k) {
      const t = drvTerrain(), wide = drvSnowRide() ? drvSnow.wide : drvWide;
      if (!wide.has(k)) wide.set(k, drvDilate(t, k));
      return wide.get(k);
    }
// Roads: the town's roads and streets, the parking yards, the roads he has built
let drvRoadGrid = null, drvRoadKey = '';
const drvRoadPart = { key: null, next: 0, g: null };   // one being built, a few rows a frame, before his first drive
function drvRoadsBuild(ms) {
      const roads = (state.worldEdits || []).filter(e => e.type === 'road');
      const key = roads.map(e => e.id + (e.stage || '')).join();
      if (drvRoadGrid && key === drvRoadKey) return drvRoadGrid;
      if (drvRoadPart.key !== key) Object.assign(drvRoadPart, { key, next: 0, g: new Uint8Array(PATH_COLS * PATH_ROWS) });
      const P = drvRoadPart, t0 = performance.now();
      while (P.next < PATH_ROWS) {
        const r = P.next++, z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
        for (let c = 0; c < PATH_COLS; c++) if (tripOnRoad(PATH_MIN_X + (c + 0.5) * PATH_CELL, z)) P.g[r * PATH_COLS + c] = 1;
        if (performance.now() - t0 >= ms && P.next < PATH_ROWS) return null;
      }
      drvRoadGrid = P.g; drvRoadKey = key; P.key = null; P.g = null;
      return drvRoadGrid;
    }
function drvRoads() { return drvRoadsBuild(Infinity); }
// No vehicles in the home town (Jeremiah's rule, GEMINI.md 3): the town's box (js/sitedata.js SITE.town) is
// solid ground for every land machine but a bike or an e-scooter (they keep to its footpaths). A machine that
// already stands inside it (an old save) may drive out. Null when the town is open to this machine.
// The zone and its exemption are js/roads.js inTownNoVehicles (a bike or the e-scooter may ride a town footpath);
// without it, the town's box with bikes and the e-scooter let through.
const DRV_TOWN_SMALL = new Set(['bike', 'scooter']);
const drvTownGrids = {};
function drvInTown(x, z, small) {
      if (typeof inTownNoVehicles === 'function') return inTownNoVehicles(x, z, 0, small);
      const T = typeof SITE !== 'undefined' && SITE.town;
      return !small && !!T && x > T.minX && x < T.maxX && z > T.minZ && z < T.maxZ;
    }
function drvTownKeepOut(me, from) {
      if (!me) return null;
      const small = DRV_TOWN_SMALL.has(me.kind);
      if (from && drvInTown(from.x, from.z, small)) return null;
      const key = small ? 'small' : 'all';
      if (!drvTownGrids[key]) {
        const g = drvTownGrids[key] = new Uint8Array(PATH_COLS * PATH_ROWS);
        for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) {
          if (drvInTown(PATH_MIN_X + (c + 0.5) * PATH_CELL, PATH_MIN_Z + (r + 0.5) * PATH_CELL, small)) g[r * PATH_COLS + c] = 1;
        }
      }
      return drvTownGrids[key];
    }
// The ground beside the town a machine's side would reach over: the zone widened by half its width
const DRV_TOWN_RIM_COST = 30, DRV_LONG = 8, DRV_TIGHT_CELLS = 2, DRV_TIGHT_COST = 1.6;
function drvTownRim(me, town) {
      const k = Math.max(1, Math.ceil(me.half / PATH_CELL)), key = 'rim' + k;
      if (!drvTownGrids[key]) { const g = drvTownGrids[key] = drvDilate(town, k).slice(); for (let i = 0; i < g.length; i++) if (town[i]) g[i] = 0; }
      return drvTownGrids[key];
    }
// Mouths a truck with a long tail can drive into but not out of. Where the Town bypass meets the vehicle yard, between
// the Disposal Pit's wall and the town, the way out turns through a gap 5.9 u wide: with 9.5 u of mixer behind its
// turning point the tail swung 3 u into the town, or it stood there (BUG-127, 128). Such a truck takes the open strip
// behind the Workshop instead, and this way only if there is no other. x0..x1 and z: the line; dz: the way across it
const DRV_TAIL_MOUTHS = [{ x0: 13.5, x1: 21, z: -8, dz: 1 }], DRV_TAIL_LONG = 7.5, DRV_TAIL_COST = 500;
function drvTailMouths(me) {
      if (me.tracked || me.artic || me.len * 0.5 - (me.cx || 0) < DRV_TAIL_LONG) return null;
      const at = z => Math.floor((z - PATH_MIN_Z) / PATH_CELL), col = x => Math.floor((x - PATH_MIN_X) / PATH_CELL);
      return DRV_TAIL_MOUTHS.map(m => ({ from: at(m.z), to: at(m.z) + m.dz, c0: col(m.x0), c1: col(m.x1) }));
    }
// Everything else that has wheels, wings or a hull, as oriented boxes: the same list as the last check (js/vehiclesolid.js). Aircraft
// on the ground and boats ashore too, and a vehicle that is not drawn at the moment, where it stands. Not what hangs together with it
// (its trailer, its load, the one on its tow), and nothing up in the air.
const DRV_BOWSER = { id: 'bowser', kind: 'bowser', name: 'the fuel trailer' };
function drvOtherVehicles(me) {
      const out = [], own = me && typeof vsTogether === 'function' ? new Set(vsTogether(me.v.id).map(q => q.id)) : null;
      (state.vehicles || []).forEach(v => {
        if (me && (v.id === me.v.id || (own && own.has(v.id)))) return;
        const type = vehicleTypeFor(v.name);
        if (!type) return;
        const m = vehicleMeshes[v.id], drawn = m && m.parent;
        if (!drawn && !Number.isFinite(v.x)) return;
        if (drawn && type.mode === 'air' && typeof getIslandGroundHeight === 'function' && m.position.y > getIslandGroundHeight(m.position.x, m.position.z) + 6.5) return;
        let d = m ? drvSize(v, m) : { len: 7.5, half: 1.5, cx: 0 };
        // (an excavator with its house turned: its body alone, its arm is not ahead of it. The truck it had loaded counted as standing in it and
        // did not get away; where the arm is the last check knows, js/vehiclesolid.js)
        if (m && m.userData && m.userData.house && m.userData.house.rotation && Math.abs(Math.sin(m.userData.house.rotation.y / 2)) > 0.15 && typeof parkBody === 'function') { const pb = parkBody(v, m); d = { len: pb.len, cx: pb.cx, half: d.half }; }
        const a = drawn ? m.rotation.y : v.rotY || 0, x = drawn ? m.position.x : v.x, z = drawn ? m.position.z : v.z;
        const two = v.kind === 'lowloader' && typeof llTwoBoxes === 'function' ? llTwoBoxes(v, x, z, a, d.cx - d.len / 2, d.cx + d.len / 2) : null;
        if (two) for (const q of two) out.push({ ...q, hw: d.half, v });
        else out.push({ x: x + Math.cos(a) * d.cx, z: z - Math.sin(a) * d.cx, a, hl: (d.long || d.len) / 2, hw: d.half, v });
      });
      // (the fuel trailer, js/fueldepot.js: no vehicle of its own)
      if (typeof fuelDepotBowser !== 'undefined' && fuelDepotBowser && !(own && own.has('bowser'))) { const b = fuelDepotBowser; out.push({ x: b.position.x, z: b.position.z, a: b.rotation.y, hl: FUEL_BOWSER.lenM * 0.8, hw: FUEL_BOWSER.wM * 0.8, v: DRV_BOWSER }); }
      return out;
    }
function drvInBox(b, x, z, pad) {
      const dx = x - b.x, dz = z - b.z, ca = Math.cos(b.a), sa = Math.sin(b.a);
      const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;   // the box's own x (nose) and z
      return Math.abs(lx) < b.hl + pad && Math.abs(lz) < b.hw + pad;
    }

// --- Route planning ----------------------------------------------------------------------------------
// Job sites he is working on (the road being built, the strip being graded): open ground there is fine
function drvWorkZones() {
      const z = [];
      if (typeof gradeWork !== 'undefined' && gradeWork && gradeWork.e) z.push(gradeWork.e);
      (state.worldEdits || []).forEach(e => { if (e.type === 'road' && e.pro && e.stage && e.stage !== 'done' && e.stage !== 'striped') z.push(e); });
      if (typeof drvJobZone !== 'undefined' && drvJobZone) z.push(drvJobZone);
      return z;
    }
function drvNearZone(x, z, zones) {
      return zones.some(e => {
        const dx = e.toX - e.x, dz = e.toZ - e.z, len2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - e.x) * dx + (z - e.z) * dz) / len2));
        return Math.hypot(x - (e.x + dx * t), z - (e.z + dz * t)) < (e.width || 5.6) / 2 + 5;
      });
    }
let drvJobZone = null;   // { x, z, toX, toZ, width }: set by a job while a machine works off the roads
const drvBuf = {};
function drvIsParkingBayGoal(p, me) {
      if (!p) return false;
      if (typeof manParkingBays === 'function' && manParkingBays(me).some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 1.2)) return true;
      if (me && me.v && typeof vehicleTypeFor === 'function' && typeof parkingSlotsFor === 'function') {
        const type = vehicleTypeFor(me.v.name);
        const slots = type ? parkingSlotsFor(type, me.v.name) : null;
        if (slots && slots.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 1.2)) return true;
      }
      if (typeof YARD_SLOTS !== 'undefined' && YARD_SLOTS.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 1.2)) return true;
      if (typeof MACHINE_PARK_BAYS !== 'undefined' && MACHINE_PARK_BAYS.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 1.2)) return true;
      return false;
    }
// A spot near p where this machine can stop: a cell the route planner would not move its goal off (the ground,
// obstacles and other vehicles, each widened by the machine's own width, as in drvFindPath), the nearest one to p
// within rMax; null if there is none. A job that works at a point (the dig, the dirt pile, the pit rim) drives to
// this, so a drive that gets there is really there: the planner never slides the goal elsewhere (the pit target
// was moved 11 u, across the pit, and the dig target 4.3 u, both then failing the arrival check honestly).
// How many cells solid things are widened for this machine: the walking grid already keeps KELO_RADIUS +
// PATH_MARGIN (0.73 u) off them, so this adds the rest of half its width plus DRV_SIDE_PAD. (It was k - 1 cells,
// about 1 u short for a pickup: its route ran up the haul road 0.07 u from the Workshop wall, and the turn
// planner, which checks the whole body, could never fit the turn onto it.)
const DRV_SIDE_PAD = 0.25;
// Room to what is drawn and to other machines on a route; and the grid of listed things (js/scene.js pathBlockedGrid) without those
// that are drawn: they are 0.73 u wider in it than they are, and the drawn one is known to the centimetre
const DRV_DRAWN_PAD = 0.25, DRV_VEH_PAD = 0.45, DRV_DRAWN_OWN = 0.6, DRV_LISTED = 1.35;
function drvListed(base, seen) {
      const face = seen && typeof vsFaceCells === 'function' ? vsFaceCells() : null;   // (the abutments under the rail bridge are not among what is seen drawn)
      if (seen) for (let i = 0; i < base.length; i++) if (base[i] && seen[i] < DRV_LISTED && !(face && face[i])) base[i] = 0;
      return base;
    }
function drvSolidWiden(me) {
      const walk = (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.55) + (typeof PATH_MARGIN === 'number' ? PATH_MARGIN : 0.18);
      return Math.max(0, Math.round((me.half + DRV_SIDE_PAD - walk) / PATH_CELL));
    }
function drvOpenSpotNear(v, p, rMax = 4) {
      const m = v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m || drvCell(p.x, p.z) < 0) return null;
      const me = drvSize(v, m);
      const k = Math.max(0, Math.round((me.half - 0.25) / PATH_CELL));
      const seen = typeof vsNearGrid === 'function' ? vsNearGrid(vsHigh(v)) : null;
      const terrain = drvTerrainWide(k), solid = drvDilate(drvListed(pathBlockedGrid(p, null), seen), drvSolidWiden(me));
      const others = drvOtherVehicles(me);
      const open = (x, z) => { const i = drvCell(x, z); return i >= 0 && !terrain[i] && !solid[i] && !(seen && seen[i] < me.half + DRV_DRAWN_PAD) && !others.some(b => drvInBox(b, x, z, me.half + DRV_VEH_PAD)); };
      if (open(p.x, p.z)) return { x: p.x, z: p.z };
      for (let r = PATH_CELL * 0.5; r <= rMax; r += PATH_CELL * 0.5) {
        for (let a = 0; a < 24; a++) {
          const x = p.x + Math.cos(a / 24 * Math.PI * 2) * r, z = p.z + Math.sin(a / 24 * Math.PI * 2) * r;
          if (open(x, z)) return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
        }
      }
      return null;
    }
// The forward route that brings an articulated rig onto its way (js/lowloader.js articLeadIn), looked for a few
// milliseconds a frame with the rig held still: in one go it held the picture 100 to 200 ms (BUG-144). null: not found out yet
function drvArticLead(me, from, route) {
      const L = drvState.artLead, end = route[route.length - 1];
      if (L && L.lead && L.id === me.v.id && Math.hypot(L.from.x - from.x, L.from.z - from.z) < 0.5 && Math.abs(L.from.h - from.h) < 0.05 && Math.hypot(L.end.x - end.x, L.end.z - end.z) < 1) { drvState.artLead = null; return L.lead; }
      if (typeof articLeadInJob !== 'function' || typeof manState === 'undefined' || manState.traj) return articLeadIn(me.v, me.artic, from, route);
      const job = articLeadInJob(me.v, me.artic, from, route, ARTIC_LEAD_ERR), N = { id: me.v.id, from, end, lead: null };
      const step = ms => {
        const t0 = performance.now();
        let q;
        do { q = job.next(); } while (!q.done && performance.now() - t0 < ms);
        if (q.done) { N.lead = q.value; drvState.artLead = N; }
        return { done: q.done, traj: null, failed: false, quick: false };
      };
      // (often it faces its way already, or a curve is found at once: no waiting then)
      if (step(ARTIC_SLICE_MS).done) { drvState.artLead = null; return N.lead; }
      const hold = [{ x: from.x, z: from.z, h: from.h, rev: false }];
      hold.pending = { step }; hold.from = from; hold.goal = end; hold.next = null;
      Object.assign(manState, { traj: hold, i: 0, s: 0, v: 0, pause: 0, goal: { x: end.x, z: end.z }, rider: state.riding });
      return null;
    }
// Setting off, the search for his way is spread over a few frames (a vehicle that stands waits for it, js/manoeuvre.js manPose): in one
// it held the picture up for 60 to 80 ms. may: the driving asks (nextPathDirection), nobody else, who wants the way at once. on: within
// such a question. A search that is not there yet is begun and DRV_LATER thrown; the question is asked again when it is done (got)
const DRV_LATER = { later: true };
const drvAhead = { may: false, on: false, got: new Map(), job: null, asked: 0 }, DRV_AHEAD_ASKS = 24;
function drvFindPath(from, to) {
      const A = drvAhead;
      if (A.on) {
        const n = q => `${q.x.toFixed(3)},${q.z.toFixed(3)}`, key = `${state.riding}|${n(from)}|${n(to)}|${drvState.edgeStart ? 1 : 0}`, G = A.got.get(key);
        if (G) { currentPathPartial = G.partial; drvLastRoute = G.last; return G.path && G.path.map(q => ({ ...q })); }
        A.job = { key, edgeStart: drvState.edgeStart, steps: drvFindPathSteps(from, to) };
        throw DRV_LATER;
      }
      const g = drvFindPathSteps(from, to); let r;
      do r = g.next(); while (!r.done);
      return r.value;
    }
// The question by the driving: whole at once when it moves, else in slices while it stands: null, and it is asked again
function drvAskAhead(ask, from, to, me) {
      const A = drvAhead, M = typeof manState !== 'undefined' ? manState : null;
      // (a question within the question: what is found so far stays. Thrown away, the pass shut and the plants past the grid's edge were
      // looked for over and over, never found out, BUG-657)
      if (A.on) return ask(from, to);
      if (!A.may || A.on || !M || M.traj || !state.riding || !me.v || me.artic || me.kind === 'boat' || (keloMotion.speed || 0) > 0.05 || typeof keloSim === 'undefined' || Math.hypot(from.x - state.botPos.x, from.z - state.botPos.z) > 0.01
        // (one that stands in something is eased out of it a little each step: held still it never came out. And never over and over)
        || A.asked >= DRV_AHEAD_ASKS || worldObstacles.some(o => obstacleProbe(o, from.x, from.z).d < KELO_RADIUS)) { A.got.clear(); A.asked = 0; return ask(from, to); }
      A.on = true;
      try { const r = ask(from, to); A.got.clear(); A.asked = 0; return r; } catch (e) { if (e !== DRV_LATER) throw e; } finally { A.on = false; }
      const J = A.job, hold = [{ x: from.x, z: from.z, h: state.botRotY || 0, rev: false }]; A.job = null; A.asked++;
      if (A.got.size > 40) A.got.clear();   // (drvAroundOutside asks for up to a dozen legs: with 8 kept they were looked for over and over)
      hold.pending = { frame: keloSim.lastT, step: ms => {
        const t0 = performance.now(), was = drvState.edgeStart; let r;
        drvState.edgeStart = J.edgeStart;
        try { do r = J.steps.next(); while (!r.done && performance.now() - t0 < ms); } finally { drvState.edgeStart = was; }
        if (r.done) { A.got.set(J.key, { path: r.value, partial: currentPathPartial, last: drvLastRoute }); currentPathPartial = false; }
        return { done: r.done, traj: null, failed: false, quick: false };
      } };
      hold.ahead = true; hold.from = { x: from.x, z: from.z, h: hold[0].h }; hold.goal = { x: to.x, z: to.z, h: 0 }; hold.next = null;
      Object.assign(M, { traj: hold, i: 0, s: 0, v: 0, pause: 0, goal: { x: to.x, z: to.z }, rider: state.riding });
      currentPathPartial = false;
      return [{ x: from.x, z: from.z }];
    }
if (typeof nextPathDirection === 'function') {
  const drvBaseDirection = nextPathDirection;
  nextPathDirection = function (...a) { drvAhead.may = true; try { return drvBaseDirection(...a); } finally { drvAhead.may = false; } };
}
// A leg that begins further on, on the ground, is planned as from there: by his own height, up on the rail bridge, the way under its span
// over Pass Road was shut (js/railbridge.js judges by where he stood last)
function drvFromLevel(from, ask) {
      const high = typeof railBridgeBot !== 'undefined' ? railBridgeBot : null;
      if (!high || Math.hypot(from.x - state.botPos.x, from.z - state.botPos.z) < 1 || drvChainOnBridge(from)) return ask();
      railBridgeBot = { x: from.x, z: from.z, y: getAnalyticalGroundHeight(from.x, from.z) };
      try { return ask(); } finally { railBridgeBot = high; }
    }
const DRV_NEAR_END = 9, DRV_SMALL = 4, DRV_SMALL_AIR = [0.3, 0.15], DRV_SMALL_MORE = 3;   // (MORE: points it may have more than the shortest line; at a tight place all shortcuts were refused, and it went from cell to cell)
const DRV_SPOT_FAR = 15;   // units
function* drvFindPathSteps(from, to) {
      const me = drvRiding();
      if (!me) return null;
      const N = PATH_COLS * PATH_ROWS, C = PATH_COLS;
      const t0 = performance.now();
      // (just found blocked to this same goal from here: wait a few seconds before planning again. From another side there may well be a way, drvAroundOutside)
      const B = drvState.blockedFor;
      if (B && t0 - B.at < 3000 && Math.hypot(B.x - to.x, B.z - to.z) < 0.5 && !(B.from && Math.hypot(B.from.x - from.x, B.from.z - from.z) > 8)) { currentPathPartial = true; return [{ x: from.x, z: from.z }]; }
      const k = Math.max(0, Math.round((me.half - 0.25) / PATH_CELL));
      const terrain = drvTerrainWide(k), roads = drvRoads(), zones = drvWorkZones();
      yield;
      // (what is drawn there, in the list or not, js/vehiclesolid.js, the same as the last check: how far each cell is from it)
      if (typeof vsLookAt === 'function') vsLookAt([from, to], 10);
      const seen = typeof vsNearGrid === 'function' ? vsNearGrid(vsHigh(me.v)) : null, keep = me.half + DRV_DRAWN_PAD;
      yield;
      const listed = drvFromLevel(from, () => pathBlockedGrid(to, from));
      yield;
      const base = drvListed(listed, seen), solid = drvDilate(base, drvSolidWiden(me));
      yield;
      const others = drvOtherVehicles(me);
      const cx = c => PATH_MIN_X + (c + 0.5) * PATH_CELL, cz = r => PATH_MIN_Z + (r + 0.5) * PATH_CELL;
      if (!drvBuf.blocked) { drvBuf.blocked = new Uint8Array(N); drvBuf.cost = new Float32Array(N); drvBuf.g = new Float32Array(N); drvBuf.came = new Int32Array(N); drvBuf.closed = new Uint8Array(N); }
      const blocked = drvBuf.blocked, cost = drvBuf.cost;
      const town = drvTownKeepOut(me, from);
      for (let i = 0; i < N; i++) blocked[i] = terrain[i] | solid[i] | (town ? town[i] : 0) | (seen && seen[i] < keep ? 1 : 0);
      others.forEach(b => {
        const reach = Math.hypot(b.hl, b.hw) + me.half + 1;
        const c0 = Math.max(0, Math.floor((b.x - reach - PATH_MIN_X) / PATH_CELL)), c1 = Math.min(C - 1, Math.floor((b.x + reach - PATH_MIN_X) / PATH_CELL));
        const r0 = Math.max(0, Math.floor((b.z - reach - PATH_MIN_Z) / PATH_CELL)), r1 = Math.min(PATH_ROWS - 1, Math.floor((b.z + reach - PATH_MIN_Z) / PATH_CELL));
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (drvInBox(b, cx(c), cz(r), me.half + DRV_VEH_PAD)) blocked[r * C + c] = 1;
      });
      yield;
      // (where its front was stopped this ride: kept off for a while, drvStuckAt)
      drvStuckSpots().forEach(q => {
        const R = q.r || DRV_STUCK_R, n = Math.ceil(R / PATH_CELL);
        for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) if ((r * r + c * c) * PATH_CELL * PATH_CELL <= R * R) { const i = drvCell(q.x + c * PATH_CELL, q.z + r * PATH_CELL); if (i >= 0) blocked[i] = 1; }
      });
      if (!drvBuf.room || drvBuf.room.length !== N) drvBuf.room = new Uint8Array(N);
      drvBuf.room.set(blocked);
      // Where it stands and where it stops are its own room
      const clearAround = (p, rad) => { for (let r = -rad; r <= rad; r++) for (let c = -rad; c <= rad; c++) { const i = drvCell(p.x + c * PATH_CELL, p.z + r * PATH_CELL); if (i >= 0 && !base[i] && !(seen && seen[i] < DRV_DRAWN_OWN) && !(town && town[i])) blocked[i] = 0; } };
      clearAround(from, Math.min(3, k + 1));
      let goal = { x: to.x, z: to.z };
      const gi = drvCell(goal.x, goal.z);
      if (gi >= 0 && blocked[gi] && !terrain[gi] && !base[gi] && drvIsParkingBayGoal(goal, me) && !others.some(b => drvInBox(b, goal.x, goal.z, 0.2))) {
        for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
          const i = drvCell(goal.x + c * PATH_CELL, goal.z + r * PATH_CELL);
          if (i >= 0 && !base[i] && !terrain[i] && !(town && town[i])) blocked[i] = 0;
        }
        if (!(town && town[gi])) blocked[gi] = 0;
      }
      if (gi >= 0 && blocked[gi]) {
        // the nearest spot it can reach from the destination (it never parks on the slope or in a car)
        let best = null;
        // (a bike or a scooter, that he gets off and walks on from: one with its own length clear of steep ground. Sent to the foot of a bank its front
        // wheel was refused there three times, and he gave the trip up, BUG-507)
        const small = me.kind === 'bike' || me.kind === 'scooter', w = small ? Math.ceil(me.len * 0.5 / PATH_CELL) + 1 : 0;
        const level = (x, z) => { for (let r = -w; r <= w; r++) for (let c = -w; c <= w; c++) { const i = drvCell(x + c * PATH_CELL, z + r * PATH_CELL); if (i < 0 || terrain[i]) return false; } return true; };
        for (let rad = 1; small && rad < 24 && !best; rad++) for (let a = 0; a < 24 && !best; a++) {
          const x = goal.x + Math.cos(a / 12 * Math.PI) * rad * PATH_CELL, z = goal.z + Math.sin(a / 12 * Math.PI) * rad * PATH_CELL, i = drvCell(x, z);
          if (i >= 0 && !blocked[i] && level(x, z)) best = { x: cx(i % C), z: cz((i / C) | 0) };
        }
        for (let rad = 1; rad < 12 && !best; rad++) for (let a = 0; a < 16 && !best; a++) {
          const x = goal.x + Math.cos(a / 16 * Math.PI * 2) * rad * PATH_CELL, z = goal.z + Math.sin(a / 16 * Math.PI * 2) * rad * PATH_CELL, i = drvCell(x, z);
          if (i >= 0 && !blocked[i]) best = { x: cx(i % C), z: cz((i / C) | 0) };
        }
        if (best) { drvNote('goal-moved', { from: [goal.x, goal.z].map(n => +n.toFixed(1)), to: [best.x, best.z].map(n => +n.toFixed(1)) }); if (small && state.riding) drvState.movedTo = { id: state.riding, for: { x: to.x, z: to.z }, x: best.x, z: best.z }; else if (state.riding) drvState.taken = { id: state.riding, x: to.x, z: to.z, at: Date.now() }; goal = best; }
      }
      yield;
      const nearR = 7 + me.len * 0.5;
      for (let i = 0; i < N; i++) {
        if (roads[i]) { cost[i] = 1; continue; }
        const x = cx(i % C), z = cz((i / C) | 0);
        const near = (Math.abs(x - from.x) < nearR && Math.hypot(x - from.x, z - from.z) < nearR) || (Math.abs(x - goal.x) < nearR && Math.hypot(x - goal.x, z - goal.z) < nearR) || (zones.length && drvNearZone(x, z, zones));
        cost[i] = near ? DRV_NEAR_COST : DRV_OFFROAD_COST;
      }
      yield;
      // (a long machine swings wide at its ends: ground close beside what is in its way costs more, so it keeps to the
      // middle of a gap or a road where there is room)
      if (me.len >= DRV_LONG && !me.artic) { const tight = drvDilate(blocked, DRV_TIGHT_CELLS); for (let i = 0; i < N; i++) if (tight[i] && !blocked[i]) cost[i] *= DRV_TIGHT_COST; }
      // (beside the town: the machine's middle stays its half width out of it wherever there is another way, BUG-128)
      if (town && !DRV_TOWN_SMALL.has(me.kind)) { const rim = drvTownRim(me, town); for (let i = 0; i < N; i++) if (rim[i]) cost[i] = DRV_TOWN_RIM_COST; }
      // (behind the Workshop, 6.7 u between it and its north building: a truck of 5 u goes round by the yard's street where there is that way, BUG-496)
      if (me.half >= DRV_GAP.half && !me.artic) for (let z = DRV_GAP.z0; z < DRV_GAP.z1; z += PATH_CELL) for (let x = DRV_GAP.x0; x < DRV_GAP.x1; x += PATH_CELL) { const i = drvCell(x, z); if (i >= 0) cost[i] *= DRV_GAP.cost; }
      yield;
      const start = drvCell(from.x, from.z);
      let end = drvCell(goal.x, goal.z);
      if (start < 0 || end < 0) return null;
      blocked[start] = 0;
      const g = drvBuf.g.fill(Infinity), came = drvBuf.came.fill(-1), closed = drvBuf.closed.fill(0);
      // (each cell's distance to the goal is worked out once, not each time one of its neighbours is opened)
      if (!drvBuf.h) drvBuf.h = new Float64Array(N);
      const hs = drvBuf.h.fill(-1);
      const h = i => (hs[i] >= 0 ? hs[i] : (hs[i] = Math.hypot(cx(i % C) - goal.x, cz((i / C) | 0) - goal.z)));
      const hf = [], hi = [];
      const push = (f, i) => { let q = hf.length; hf.push(f); hi.push(i); while (q > 0) { const p = (q - 1) >> 1; if (hf[p] <= f) break; hf[q] = hf[p]; hi[q] = hi[p]; q = p; } hf[q] = f; hi[q] = i; };
      const pop = () => { const top = hi[0], lf = hf.pop(), li = hi.pop(), n = hf.length; if (n) { let q = 0; for (;;) { const a = 2 * q + 1, b = a + 1; let m = q, mf = lf; if (a < n && hf[a] < mf) { m = a; mf = hf[a]; } if (b < n && hf[b] < mf) { m = b; mf = hf[b]; } if (m === q) break; hf[q] = hf[m]; hi[q] = hi[m]; q = m; } hf[q] = lf; hi[q] = li; } return top; };
      g[start] = 0; push(h(start), start);
      const mouths = drvTailMouths(me);
      let found = false, best = start, bestH = h(start);
      for (let it = 0; hf.length && it < N * 6; it++) {
        const cur = pop();
        if (closed[cur]) continue;
        closed[cur] = 1;
        if ((it & 511) === 511) yield;
        const hc = h(cur);
        if (hc < bestH) { bestH = hc; best = cur; }
        if (cur === end) { found = true; break; }
        const c0 = cur % C, r0 = (cur / C) | 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nc = c0 + dc, nr = r0 + dr;
          if (nc < 0 || nr < 0 || nc >= C || nr >= PATH_ROWS) continue;
          const n = nr * C + nc;
          if (blocked[n] || closed[n]) continue;
          if (dr && dc && (blocked[r0 * C + nc] || blocked[nr * C + c0])) continue;
          let cc = g[cur] + (dr && dc ? 1.414 : 1) * PATH_CELL * (cost[n] + cost[cur]) / 2;
          if (mouths) for (const q of mouths) if (r0 === q.from && nr === q.to && nc >= q.c0 && nc <= q.c1) cc += DRV_TAIL_COST;
          if (cc < g[n]) { g[n] = cc; came[n] = cur; push(cc + h(n), n); }
        }
      }
      // (no way right up to it, a spot inside a building or behind a fence: as near as it gets, where that still counts as there)
      if (!found && best !== start && bestH <= DRV_NEAR_END && !others.some(b => drvInBox(b, goal.x, goal.z, me.half))) { found = true; goal = { x: cx(best % C), z: cz((best / C) | 0) }; end = best; drvNote('goal-near', { to: [goal.x, goal.z].map(n => +n.toFixed(1)) }); }
      const last = found ? end : best;
      const cells = [];
      for (let c = last; c !== -1 && c !== start; c = came[c]) cells.push(c);
      cells.reverse();
      // Smooth: skip a waypoint only when the straight line stays on clear ground of no worse cost
      // (a small one, a scooter or a bicycle: with air round its real body all along the line. By the cells alone its line passed the
      // Workshop's corner by 6 cm, and a little off it the last check held it there, BUG-289)
      const small = seen && me.v && !me.artic && me.len < DRV_SMALL && typeof vsPoseHits === 'function' ? { len: me.len, half: me.half, cx: me.cx || 0 } : null, known = small && vsKnown(me.v);
      let air = -1;
      const clearLine = (ax, az, bx, bz, maxCost) => {
        const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.35), h = Math.atan2(bx - ax, bz - az);
        if (air >= 0) for (let s = 1; s <= n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; if (Math.hypot(x - from.x, z - from.z) > 1.5 && vsPoseHits(me.v, x, z, h, small, air, known) > 0) return false; }
        for (let s = 1; s < n; s++) { const i = drvCell(ax + (bx - ax) * s / n, az + (bz - az) * s / n); if (i < 0 || blocked[i] || cost[i] > maxCost + 1e-6) return false; }
        return true;
      };
      const point = c => ({ x: cx(c % C), z: cz((c / C) | 0), k: cost[c] });
      const smooth = pts => {
        const out = [];
        let ax = from.x, az = from.z, ak = cost[start];
        for (let q = 0; q < pts.length; q++) {
          const nx = pts[q + 1];
          if (nx && clearLine(ax, az, nx.x, nx.z, Math.max(ak, nx.k))) continue;
          out.push({ x: pts[q].x, z: pts[q].z });
          ax = pts[q].x; az = pts[q].z; ak = pts[q].k;
        }
        return out;
      };
      yield;
      const pts = cells.map(point);
      if (found && pts.length) { pts[pts.length - 1] = { x: goal.x, z: goal.z, k: cost[end] }; }
      let out = smooth(pts);
      if (small) for (const a of DRV_SMALL_AIR) { air = a; const q = smooth(pts); air = -1; if (q.length <= out.length + DRV_SMALL_MORE) { out = q; break; } }
      yield;
      let off = 0, on = 0;
      cells.forEach(c => { if (roads[c]) on++; else off++; });
      drvNote('route', { found, cells: cells.length, road: on, offroad: off, goal: [goal.x, goal.z].map(n => +n.toFixed(1)) });
      // (the only way on leads by a place its front was stopped at: kept off it there was no way at all, and he said it was blocked. The mixer beside
      // the roller at (36, 1) was held by a hair and stayed there. The places are forgotten and it is looked at once more, twice a ride at most)
      if (!found && drvStuckLet()) return yield* drvFindPathSteps(from, to);
      if (!found) {
        // no way through (a machine parked across the road, the road not built yet): it stays put and waits
        // rather than strike out across open ground or the beach
        currentPathPartial = true;
        drvNote('blocked', { goal: [goal.x, goal.z].map(n => +n.toFixed(1)) });
        drvState.blockedFor = { x: to.x, z: to.z, at: performance.now(), from: { x: from.x, z: from.z } };
        if (state.riding && !drvState.saidBlocked) { drvState.saidBlocked = true; state.speechBubble = 'The way is blocked. I will wait here rather than drive off the road.'; }
        return [{ x: from.x, z: from.z }];
      }
      drvState.saidBlocked = false;
      // A wheeled machine facing away from its way, with no room to turn where it stands: first to the
      // nearest spot wide enough to turn in (ahead of it if there is one), and it turns round there
      // An articulated rig never turns round at a spot (it has no reverse legs): facing away from its way, a forward
      // route at its turning circle onto it (js/lowloader.js articLeadIn), then the way on. Live: the loaded rig with
      // the crusher was sent to turn spots past the grid's south edge and stopped there
      // (asked of where it stands, not of a leg that begins further on: the second leg of a way over the pass was asked with the heading
      // it has now, and the dump truck went to a turning place it did not need, two circles, 40 u)
      const here = Math.hypot(from.x - state.botPos.x, from.z - state.botPos.z) < 3;
      if (me.artic && here && !drvState.edgeStart && out.length && state.riding && !drvState.articFollow && !drvState.noLeadIn && typeof articLeadIn === 'function') {
        const lead = drvArticLead(me, { x: from.x, z: from.z, h: state.botRotY || 0 }, out);
        // (still being looked for: it stands where it is till then, js/manoeuvre.js manPose, and asks for its way again)
        if (!lead) return [{ x: from.x, z: from.z }];
        if (lead.length) {
          drvNote('artic-lead-in', { n: lead.length, rest: lead.rest.length });
          drvLastRoute = { from: { x: from.x, z: from.z }, goal, pts: lead.concat(lead.rest), found, road: on, offroad: off };
          return lead.map(p => ({ x: p.x, z: p.z })).concat(lead.rest);
        }
      }
      // (wholeWay: asked how the whole of it goes, js/drivekeep.js)
      if (!me.tracked && !me.artic && here && !drvState.edgeStart && !drvState.wholeWay && out.length && state.riding) {
        const w = out[0], d = Math.atan2(w.x - from.x, w.z - from.z) - (state.botRotY || 0), dd = Math.atan2(Math.sin(d), Math.cos(d));
        // (room for a forward loop onto the way, js/manoeuvre.js manLoop: it loops round from here instead)
        const loops = typeof manLoop === 'function' && typeof manRouteTarget === 'function' && Math.abs(dd) > 1.4 &&
          manLoop({ x: from.x, z: from.z, h: state.botRotY || 0 }, manRouteTarget(from, out, me), me);
        if (Math.abs(dd) > 1.4 && !loops && !drvRoom(from.x, from.z, me)) {
          const T = drvTurnSpot(from, state.botRotY || 0, me), P = T && me.len >= MAN_CORNER_LEN && Math.hypot(T.x - from.x, T.z - from.z) > DRV_SPOT_FAR ? manRouteAim(from, out, me) : null;
          // (a long truck whose turning spot is that far off looks for a turn onto its way from here first, js/rigplan.js; the spot if there is none. The recovery
          // truck went 24 u the other way to turn and came back past where it had stood: 235 u home for 153)
          if (T && !(P && !manFailedHere({ x: from.x, z: from.z, h: state.botRotY || 0 }, P))) {
            const spot = { x: T.x, z: T.z }, way = T.cells && T.cells.length ? smooth(T.cells.map(point)) : [spot];
            drvState.turnSpot = spot;
            drvNote('turn-spot', { at: [spot.x, spot.z].map(n => +n.toFixed(1)) });
            drvLastRoute = { from: { x: from.x, z: from.z }, goal: spot, pts: way.slice(), found: true, road: on, offroad: off, turnSpot: true };
            return way;
          }
        }
      }
      const ms = performance.now() - t0; drvStats.plans++; drvStats.ms += ms; drvStats.maxMs = Math.max(drvStats.maxMs, ms);
      drvLastRoute = { from: { x: from.x, z: from.z }, goal, pts: out.slice(), found, road: on, offroad: off };
      return out.length ? out : [{ x: goal.x, z: goal.z }];
    }
let drvLastRoute = null;
function drvOffGridGrade(x, z) {
      if (typeof getAnalyticalGroundHeight !== 'function') return false;
      const H = getAnalyticalGroundHeight, e = PATH_CELL, h = H(x, z);
      const grade = Math.max(Math.abs(H(x + e, z) - H(x - e, z)), Math.abs(H(x, z + e) - H(x, z - e))) / (2 * e);
      return grade > drvMaxGrade() || (z > 7 && typeof WATER_LEVEL !== 'undefined' && h < WATER_LEVEL + 0.02);
    }
// Room to turn round here: a clear circle about half its length across, on the planner's grid
function drvRoom(x, z, me) {
      const r = Math.max(1, me.len * 0.5 - me.half + 0.5), n = Math.ceil(r / PATH_CELL);
      if (typeof pathOffGrid === 'function' && pathOffGrid({ x, z })) {
        const others = drvOtherVehicles(me);
        if (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => obstacleProbe(o, x, z).d < r + me.half)) return false;
        if (others.some(b => drvInBox(b, x, z, r + me.half))) return false;
        if (drvMeadow({ x, z }, { x, z }, r + me.half).some(o => obstacleProbe(o, x, z).d < r + me.half)) return false;
        for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
          if ((a * a + b * b) * PATH_CELL * PATH_CELL > r * r) continue;
          if (drvOffGridGrade(x + a * PATH_CELL, z + b * PATH_CELL)) return false;
        }
        return true;
      }
      const grid = drvBuf.room;
      if (!grid) return true;
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
        if ((a * a + b * b) * PATH_CELL * PATH_CELL > r * r) continue;
        const i = drvCell(x + a * PATH_CELL, z + b * PATH_CELL);
        if (i < 0 || grid[i]) return false;
      }
      return true;
    }
// The nearest such spot it can reach, ahead of it rather than behind
function drvTurnSpot(from, heading, me) {
      const grid = drvBuf.blocked, C = PATH_COLS, N = C * PATH_ROWS, start = drvCell(from.x, from.z);
      if (!grid || start < 0) return null;
      const dist = new Float32Array(N).fill(-1), queue = [start];
      dist[start] = 0;
      const fx = Math.sin(heading), fz = Math.cos(heading);
      let best = null, bestScore = Infinity;
      for (let q = 0; q < queue.length; q++) {
        const cur = queue[q], d = dist[cur];
        if (d > 110) break;
        const x = PATH_MIN_X + (cur % C + 0.5) * PATH_CELL, z = PATH_MIN_Z + (((cur / C) | 0) + 0.5) * PATH_CELL;
        if (d > 4 && (q % 3 === 0)) {
          const ahead = (x - from.x) * fx + (z - from.z) * fz >= 0;
          const score = d * PATH_CELL + (ahead ? 0 : 40);
          if (score < bestScore && drvRoom(x, z, me)) { best = { x, z, cell: cur }; bestScore = score; }
        }
        if (best && d * PATH_CELL > bestScore) break;
        const c0 = cur % C, r0 = (cur / C) | 0;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c0 + dc, nr = r0 + dr;
          if (nc < 0 || nr < 0 || nc >= C || nr >= PATH_ROWS) continue;
          const n = nr * C + nc;
          if (grid[n] || dist[n] >= 0) continue;
          dist[n] = d + 1; queue.push(n);
        }
      }
      if (!best) return null;
      // (the way there over the open cells, for the planner to straighten: driven at in a straight line, the mixer
      // ran its side along the Workshop's wall)
      const cells = [];
      for (let c = best.cell; c !== start && c >= 0 && cells.length < N;) {
        cells.push(c);
        const d = dist[c];
        c = [c - 1, c + 1, c - C, c + C].find(n => n >= 0 && n < N && dist[n] === d - 1);
        if (c === undefined) break;
      }
      return { x: best.x, z: best.z, cells: cells.reverse() };
    }
// --- Off the planner's grid: along the roads' centre lines ------------------------------------------------
// The grid (js/scene.js PATH_*) ends at x 88 and z -172; beyond it the plain planner drove a straight line. With
// a road that goes there (Bridge Lane, the rail bridge and the Helipad link, LA only), a land machine follows
// the LA-only roads' centre lines instead: onto the road graph at the nearest point (by the grid's own planner when it
// starts on the grid), along it, and off at the point nearest the goal. Over an open span (js/railbridge.js)
// only the road on his level counts: on the deck, the bridge; under it, the road below.
const DRV_CHAIN_JOIN = 1.5;   // road ends this close are joined
const DRV_CHAIN_OFF = 12;     // the most a goal (or a start off the grid) may be from a road's centre line
const drvChain = { key: '', g: null };
function drvChainRoads() {
      if (typeof KELO_ROADS === 'undefined') return [];
      const la = typeof laExpansionOn === 'function' && laExpansionOn();
      // (the LA-only roads: other trips off the grid, the pass among them, keep the plain planner)
      return la ? KELO_ROADS.filter(r => r.laOnly && r.pts && r.pts.length > 1 && (typeof keloRoadActive !== 'function' || keloRoadActive(r))) : [];
    }
function drvChainGraph() {
      return drvChainGraphOf(drvChainRoads(), drvChain);
    }
function drvChainGraphOf(roads, cache) {
      const key = roads.map(r => r.id).join();
      if (cache.g && cache.key === key) return cache.g;
      const nodes = [], adj = [], segs = [];
      const link = (a, b) => { const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); adj[a].push([b, d]); adj[b].push([a, d]); };
      roads.forEach(r => r.pts.forEach(([x, z], i) => {
        const id = nodes.push({ x, z, r }) - 1; adj.push([]);
        if (i) { link(id - 1, id); segs.push({ a: id - 1, b: id, r }); }
      }));
      // where roads meet: ends on one another, or a road's end on another road's side (it joins both its ends)
      for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++)
        if (nodes[a].r !== nodes[b].r && Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z) < DRV_CHAIN_JOIN) link(a, b);
      nodes.forEach((n, i) => {
        const end = i === 0 || nodes[i - 1].r !== n.r || i === nodes.length - 1 || nodes[i + 1].r !== n.r;
        if (!end) return;
        segs.forEach(sg => { if (sg.r !== n.r && drvChainProject(n, sg, nodes).d < DRV_CHAIN_JOIN) { link(i, sg.a); link(i, sg.b); } });
      });
      cache.key = key; cache.g = { nodes, adj, segs };
      return cache.g;
    }
function drvChainProject(p, sg, nodes) {
      const A = nodes[sg.a], B = nodes[sg.b], dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / L2)), x = A.x + dx * t, z = A.z + dz * t;
      return { x, z, t, d: Math.hypot(p.x - x, p.z - z) };
    }
// Is this road the one on his level at (x, z)? (only differs under an open span of the rail bridge)
function drvChainLevel(r, x, z) {
      if (typeof railBridgeInOpening !== 'function' || typeof railBridgeOnTop !== 'function' || !railBridgeInOpening(x, z)) return true;
      return railBridgeOnTop(x, z) === !!r.elevated;
    }
// Is p up on the rail bridge's road, its deck or a ramp? Its parapets run all along: a place beside it is not reached from it, nor
// the bridge from there, but at its ends, where the roads on the ground join it. (A goal in the yard 12 u from the deck was given a
// way over the bridge, and the pickup went through the parapet and down 6.6 u in one step, BUG-307)
function drvChainOnBridge(p) {
      if (typeof railBridgeRawSurfaceAt !== 'function' || railBridgeRawSurfaceAt(p.x, p.z) === null) return false;
      if (!railBridgeInOpening(p.x, p.z) || railBridgeOnTop(p.x, p.z)) return true;
      // (a place over the rail and the platforms, nothing known of its height: no vehicle gets there below, so the deck is meant)
      return typeof RAIL_BRIDGE !== 'undefined' && p.x > RAIL_BRIDGE.deck.x0 && p.x < RAIL_BRIDGE.deck.x1 && railBridgeFromY(p.x, p.z) === null;
    }
// The nearest point on a road (on his level) to p, within reach, with the segment it lies on
function drvChainNearest(p, g, reach) {
      const up = typeof railBridgeRawSurfaceAt === 'function' ? drvChainOnBridge(p) : null;
      let best = null;
      g.segs.forEach(sg => {
        if (up !== null && up !== !!sg.r.elevated) return;
        const q = drvChainProject(p, sg, g.nodes);
        if (q.d <= reach && (!best || q.d < best.d) && (up || drvChainLevel(sg.r, q.x, q.z))) best = { ...q, sg };
      });
      return best;
    }
// The shortest way over a road graph from node S to node T: { len, chain (the nodes between them) }, or null
function drvChainShortest(adj, S, T) {
      const M = adj.length, dist = new Float64Array(M).fill(Infinity), prev = new Int32Array(M).fill(-1), done = new Uint8Array(M);
      dist[S] = 0;
      for (;;) {
        let u = -1;
        for (let i = 0; i < M; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
        if (u < 0 || u === T) break;
        done[u] = 1;
        for (const [v, d] of adj[u]) if (dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; }
      }
      if (dist[T] === Infinity) return null;
      const chain = [];
      for (let v = prev[T]; v >= 0 && v !== S; v = prev[v]) chain.unshift(v);
      return { len: dist[T], chain };
    }
const DRV_BRIDGE_BACK = 5000;   // units a way that begins with turning round on the bridge is taken to be longer
function drvChainRoute(from, to, me) {
      const g = drvChainGraph();
      if (!g.nodes.length) return null;
      const exit = drvChainNearest(to, g, DRV_CHAIN_OFF), off = typeof pathOffGrid === 'function' ? pathOffGrid : () => true;
      const onGrid = !off(from);
      // (from one of these roads out there to a place on the grid that none of them passes: along them to where they meet the grid, and on
      // from there by the grid's planner. Straight for it, the pickup left the bridge through its parapet, BUG-307)
      // (and to a place off the grid no other way either: from the ramp's foot straight for the yard, the dump truck cut through the wall)
      const inward = !exit && ((!onGrid && !DRV_TOWN_SMALL.has(me && me.kind)) || drvChainOnBridge(from));   // (a bike crosses the open ground)
      if (!exit && !inward) return null;
      const N = g.nodes.length, S = N, T = N + 1, adj = g.adj.map(a => a.slice());
      adj.push([], []);
      const hook = (v, q) => { [[q.sg.a, q.t], [q.sg.b, 1 - q.t]].forEach(([n, f]) => { const d = Math.hypot(g.nodes[n].x - q.x, g.nodes[n].z - q.z); adj[v].push([n, d]); adj[n].push([v, d]); }); };
      const gates = p => g.nodes.map((n, i) => [i, Math.hypot(n.x - p.x, n.z - p.z)]).filter(([i]) => !off(g.nodes[i]) && !g.nodes[i].r.elevated).sort((a, b) => a[1] - b[1]).slice(0, 4);
      if (exit) hook(T, exit); else gates(to).forEach(([i, d]) => adj[i].push([T, d * 1.5]));
      // (down from the bridge to a place out there: by its foot on that side too, over the open ground. Only by the grid, the mixer went home to the plant 70 u
      // away through the whole valley, 775 u)
      const down = inward && off(to) && me && me.v && !me.artic && !DRV_TOWN_SMALL.has(me.kind) && drvChainOnBridge(from);
      if (down) g.nodes.forEach((n, i) => { if (off(n) && !n.r.elevated && !drvChainOnBridge(n)) adj[i].push([T, Math.hypot(n.x - to.x, n.z - to.z)]); });
      // onto the roads: where it stands, if that is on one; else, starting on the grid, the nearest road points
      // the grid can take it to (the grid planner drives that part)
      const entry = drvChainNearest(from, g, onGrid ? (me ? me.half + 1 : 2) : DRV_CHAIN_OFF);
      const foot = !entry && !onGrid && exit && me && me.v && !me.artic && !DRV_TOWN_SMALL.has(me.kind) && drvChainOnBridge(to);
      if (entry) hook(S, entry);
      else if (onGrid) gates(from).forEach(([i, d]) => adj[S].push([i, d * 1.5]));
      // (out there, no road by it, and the place is up on the bridge: over the open ground to a road at one of its feet and up by that. It got the way of a man
      // on foot, that knows nothing of its width nor of what is only drawn: the mixer practising went in between the plant's bins and stood there, BUG-700)
      else if (foot) g.nodes.forEach((n, i) => { if (!n.r.elevated && !drvChainOnBridge(n)) adj[S].push([i, Math.hypot(n.x - from.x, n.z - from.z)]); });
      else return null;
      // (up on the bridge there is no room to turn a truck round, 10.4 u between its walls: on the way it faces, and round by the other foot, if there is a way that way)
      // (the bridge runs from west to east: every piece of it the other way than he faces)
      const tight = entry && me && me.v && !me.artic && me.len > DRV_LONG && drvChainOnBridge(from) ? Math.sign(Math.sin(state.botRotY || 0)) : 0, back = (a, b) => tight && (b.x - a.x) * tight < -1;
      if (tight) { adj[S].forEach(q => { if (back(entry, g.nodes[q[0]])) q[1] += DRV_BRIDGE_BACK; }); g.nodes.forEach((n, i) => { if (n.r.elevated) adj[i] = adj[i].map(([k, d]) => (k < N && back(n, g.nodes[k]) ? [k, d + DRV_BRIDGE_BACK] : [k, d])); }); }
      // (the same road both ways: from S to T straight along it)
      if (entry && exit && entry.sg === exit.sg) adj[S].push([T, Math.hypot(entry.x - exit.x, entry.z - exit.z) + (back(entry, exit) ? DRV_BRIDGE_BACK : 0)]);
      const way = drvChainShortest(adj, S, T);
      if (!way) return null;
      const chain = way.chain;
      const pts = chain.map(i => ({ x: g.nodes[i].x, z: g.nodes[i].z }));
      let head = [];
      if (entry) head = [{ x: entry.x, z: entry.z }];
      else {
        // (to the first road point by the grid's planner, with all its rules)
        currentPathPartial = false;
        head = !foot ? drvFindPath(from, pts[0]) : off(pts[0]) ? drvLegWide(from, pts[0], me) : drvEdgeRoute(from, pts[0], me);
        // (none for its width: said so, never the walker's)
        if (foot && (!head || !head.length || currentPathPartial)) { currentPathPartial = true; drvState.blockedFor = { x: to.x, z: to.z, at: performance.now() }; drvNote('foot-shut'); return [{ x: from.x, z: from.z }]; }
        if (!head || currentPathPartial) return head || null;
        pts.shift();
      }
      let out = [...head, ...pts];
      if (inward) {
        currentPathPartial = false;
        const gate = out[out.length - 1], tail = off(to) ? (down && off(gate) ? drvLegWide(gate, to, me) : drvEdgeRoute(gate, to, me)) : drvGridRoute(gate, to);
        if (!tail || currentPathPartial) { currentPathPartial = false; return null; }
        out.push(...tail);
      } else {
        out.push({ x: exit.x, z: exit.z });
        if (Math.hypot(exit.x - to.x, exit.z - to.z) > 0.5) out.push({ x: to.x, z: to.z });
      }
      out = drvChainSimplify(out);
      drvNote('road-chain', { pts: out.length, len: Math.round(way.len), roads: [...new Set(chain.map(i => g.nodes[i].r.id))] });
      return out;
    }

// Where two roads join in a straight line (Bridge Lane's end and the rail bridge's west ramp at (-73, -94)) the
// join is listed twice and is no corner at all: passed 0.6 u to one side it was never ticked off, and he turned
// back for it in a 7-leg and a 3-leg turn (2026-12-15). Points on top of the last one, or on the straight line
// from it to the next (within 0.12 rad), are left out; the first and last stay.
const DRV_CHAIN_STRAIGHT = 0.12;
function drvChainSimplify(pts) {
      if (!pts || pts.length < 3) return pts;
      const out = [pts[0]];
      for (let i = 1; i < pts.length - 1; i++) {
        const a = out[out.length - 1], b = pts[i];
        let j = i + 1;
        while (j < pts.length - 1 && Math.hypot(pts[j].x - b.x, pts[j].z - b.z) < 0.5) j++;
        const c = pts[j];
        const ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z);
        if (ab < 0.5) continue;
        if (bc > 1e-6) {
          const turn = Math.abs(Math.atan2((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x), (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z)));
          if (turn < DRV_CHAIN_STRAIGHT) continue;
        }
        out.push(b);
      }
      const last = pts[pts.length - 1], prev = out[out.length - 1];
      if (out.length > 1 && Math.hypot(last.x - prev.x, last.z - prev.z) < 0.5) out[out.length - 1] = last; else out.push(last);
      return out;
    }

// Is this route asked for him (it starts where he is)? findPath is also asked for others while he rides (a
// companion following him, js/companions.js companionPlan): those are not planned as his machine, and do not
// start a manoeuvre (js/manoeuvre.js) for his machine.
function drvForKelo(from) {
      const p = typeof state !== 'undefined' && state.botPos;
      return !!(p && from && Math.hypot(from.x - p.x, from.z - p.z) < 2.5);
    }
// A land machine on the grid going somewhere off it (the quarry, the gold vein: no road goes there) leaves the grid
// where the grid's own planner can take it: an open point on the grid's edge, the one with the least way round
// (to it, then on to the goal) first, tried until one is reached, then the open ground beyond (js/scene.js
// pathOffGridLeg). Without it the walking planner's way was used: live, a loaded low-loader in the north yard got a
// straight line from (92, -100) to (-98, -124), across the workshop, and stopped at once ('stuck').
const DRV_EXIT_STEP = 6, DRV_EXIT_TRIES = 6, DRV_EXIT_LEAD = 40;
// (a goal only this far past the edge keeps the plain planner: the north yard's spots reach x 130, 42 u past it, and
// live the empty rig's run-out point (129.3, -97) went round a grid exit and back; the quarry is 140 u past it)
const DRV_EXIT_FAR = 80;
function drvGridExits(from, to) {
      const x0 = PATH_MIN_X + 1.2, x1 = PATH_MAX_X - 1.2, z0 = PATH_MIN_Z + 1.2, z1 = PATH_MAX_Z - 1.2, E = [];
      // (only the edges that face the goal: the far side of the grid is never the way out)
      if (to.x < x0) for (let z = z0; z <= z1; z += DRV_EXIT_STEP) E.push({ x: x0, z });
      if (to.x > x1) for (let z = z0; z <= z1; z += DRV_EXIT_STEP) E.push({ x: x1, z });
      if (to.z < z0) for (let x = x0; x <= x1; x += DRV_EXIT_STEP) E.push({ x, z: z0 });
      if (to.z > z1) for (let x = x0; x <= x1; x += DRV_EXIT_STEP) E.push({ x, z: z1 });
      const solid = (x, z) => (typeof drvBadGround === 'function' && drvBadGround(x, z)) || (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => obstacleProbe(o, x, z).d < 2));
      return E.filter(p => !solid(p.x, p.z))
        .map(p => ({ p, k: Math.hypot(p.x - from.x, p.z - from.z) + Math.hypot(to.x - p.x, to.z - p.z) }))
        .sort((a, b) => a.k - b.k).map(e => e.p);
    }
function drvGridExitRoute(from, to) {
      if (typeof drvFindPath !== 'function' || typeof pathOffGridLeg !== 'function') return null;
      // (starting just off the grid, as a loaded low-loader in the north yard past x 88 does: onto it first, at the
      // nearest point of its edge; farther off than DRV_EXIT_LEAD the plain planner keeps it)
      let lead = [], start = from;
      if (pathOffGrid(from)) {
        start = pathGridEdge(from);
        if (Math.hypot(start.x - from.x, start.z - from.z) > DRV_EXIT_LEAD) return null;
        lead = pathOffGridLeg(from, start);
        if (currentPathPartial) return null;
      }
      const exits = drvGridExits(start, to), why = [], said = typeof state !== 'undefined' ? state.speechBubble : null;
      for (let i = 0; i < exits.length && i < DRV_EXIT_TRIES; i++) {
        const e = exits[i];
        currentPathPartial = false;
        if (typeof drvState !== 'undefined') drvState.blockedFor = null;
        const a = drvFindPath(start, e);
        if (!a || currentPathPartial) { why.push(a ? 'partial' : 'none'); continue; }
        // (a machine that must turn round first gets only its turn spot, js/driving.js drvFindPath: that alone, and
        // the way on is planned again from there)
        const end = a[a.length - 1];
        if (!end || Math.hypot(end.x - e.x, end.z - e.z) > 2) { drvNote('grid-exit', { at: [+e.x.toFixed(1), +e.z.toFixed(1)], tried: i + 1, first: true }); return [...lead, ...a]; }
        const me = drvRiding(), b = me ? drvOffGridPath(pathOffGridLeg, e, to, me) : pathOffGridLeg(e, to), partial = currentPathPartial;
        drvNote('grid-exit', { at: [+e.x.toFixed(1), +e.z.toFixed(1)], tried: i + 1, partial });
        // (an exit tried before it and blocked said "the way is blocked": not so, this one is open)
        if (i && typeof drvState !== 'undefined') { drvState.saidBlocked = false; drvState.blockedFor = null; state.speechBubble = said; }
        currentPathPartial = partial;
        return [...lead, ...a, ...b];
      }
      drvNote('grid-exit-none', { tried: Math.min(exits.length, DRV_EXIT_TRIES), why });
      currentPathPartial = false;
      return null;
    }
// One end on the grid, the other past its edge (the plants, the farm, the quarry): along the road that leads over the
// edge there, and the grid part by the grid's own planner, with all its rules. The walking planner made these ways
// before, and it knows no roads, no slopes and no town: live, the mixer left the plant across open ground, was sent
// through the town, and gave up at the haul road's bank or by the Disposal Pit (BUG-127).
const DRV_EDGE_BESIDE = 25;
const drvEdgeChain = { key: '', g: null };
function drvEdgeRoads() {
      if (typeof KELO_ROADS === 'undefined') return [];
      return KELO_ROADS.filter(r => !r.walkOnly && r.kind !== 'path' && !r.oneWay && !r.elevated && r.pts && r.pts.length > 1 && (typeof keloRoadActive !== 'function' || keloRoadActive(r)));
    }
// Where the roads cross the grid's edge: { x, z, sg, t }, just inside it
function drvEdgeGates(g) {
      if (g.gates) return g.gates;
      const x0 = PATH_MIN_X + 1.2, x1 = PATH_MAX_X - 1.2, z0 = PATH_MIN_Z + 1.2, z1 = PATH_MAX_Z - 1.2;
      const inside = p => p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1;
      g.gates = [];
      g.segs.forEach(sg => {
        const A = g.nodes[sg.a], B = g.nodes[sg.b];
        if (inside(A) === inside(B)) return;
        let lo = 0, hi = 1;   // (lo on A's side of the edge, hi on B's)
        for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; if (inside({ x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t }) === inside(A)) lo = t; else hi = t; }
        const t = inside(A) ? lo : hi;
        g.gates.push({ x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, sg, t });
      });
      return g.gates;
    }
// The road out there is its centre line: with a machine or anything solid right across it, or a place marked shut (drvStuckSpots), that
// stretch is laid round it over the ground beside it. pts: from end to end. The way, or null: no way round (BUG-657)
// The roads out there that come with LA, and the bridge: laid round what stands on them; shut, the next road over the edge; none: known here,
// as on the pass (drvPassRound), not only when he stands before it. A rig keeps to its line, js/lowloader.js looks along that itself. The loaded
// low-loader drove up to a road that was shut, and backed off ever further from it, before it waited. The way, or { shut, way }
function drvChainOpen(chain, from, to, me) {
      if (me.artic && !drvState.wholeWay) return chain;
      const partial = currentPathPartial, open = drvRoadClear(chain, me);
      if (open) { currentPathPartial = partial; return me.artic ? chain : open; }
      const round = !me.artic && pathOffGrid(from) !== pathOffGrid(to) && !drvChainOnBridge(from) ? drvEdgeRoute(from, to, me) : null;
      if (round) { currentPathPartial = false; return round; }
      currentPathPartial = true; drvState.blockedFor = { x: to.x, z: to.z, at: performance.now() }; drvNote('chain-shut');
      return { shut: true, way: [{ x: from.x, z: from.z }] };
    }
const DRV_ROUND_ROOM = 14;   // units before it and behind it where it leaves the road and is back on it
function drvRoadClear(pts, me) {
      const body = me.half * 0.8, close = me.half + 0.5, boxes = drvOtherVehicles(me), marks = drvStuckSpots(), out = [pts[0]], meadow = drvMeadow(pts[0], pts[pts.length - 1], 1e4);
      const near = (a, b, q, r) => q.x > Math.min(a.x, b.x) - r && q.x < Math.max(a.x, b.x) + r && q.z > Math.min(a.z, b.z) - r && q.z < Math.max(a.z, b.z) + r;
      let len = 0; const at = pts.map((q, i) => (len += i ? Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z) : 0));
      const point = d => { let i = 1; while (i < pts.length - 1 && at[i] < d) i++; const a = pts[i - 1], b = pts[i], f = Math.max(0, Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1] || 1))); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; };
      const hits = [];   // [from, to] along the way
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], L = at[i] - at[i - 1], n = Math.max(1, Math.ceil(L)), B = boxes.filter(q => near(a, b, q, Math.hypot(q.hl, q.hw) + close)), M = marks.filter(q => near(a, b, q, q.r || DRV_STUCK_R));
        const O = worldObstacles.concat(meadow).filter(o => !o.parkedMachine && !o.drawn && near(a, b, o, (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0) + body));
        if (!B.length && !M.length && !O.length) continue;
        for (let s = 0; s <= n; s++) {
          const x = a.x + (b.x - a.x) * s / n, z = a.z + (b.z - a.z) * s / n, d = at[i - 1] + L * s / n;
          if (d < me.len / 2 || d > len - me.len / 2 || pathOffGrid({ x, z }) === false || drvChainOnBridge({ x, z })) continue;   // (up on the bridge: what stands under it is not in the way)
          const by = B.some(q => drvInBox(q, x, z, close));   // (its wing or its nose a little over the way: round that too, and on as before with no room for it)
          if (!(by || M.some(q => Math.hypot(q.x - x, q.z - z) < (q.r || DRV_STUCK_R)) || O.some(o => obstacleProbe(o, x, z).d < body))) continue;
          const h = hits[hits.length - 1], only = by && !B.some(q => drvInBox(q, x, z, body));
          if (h && d - h[1] < 2 * DRV_ROUND_ROOM) { h[1] = d; h[2] = h[2] && only; } else hits.push([d, d, only]);
        }
      }
      if (!hits.length) return pts;
      let from = 0;
      for (const [d0, d1, only] of hits) {
        const a = Math.max(from, d0 - DRV_ROUND_ROOM), b = Math.min(len, d1 + DRV_ROUND_ROOM), A = point(a), B = point(b);
        currentPathPartial = false;
        const way = drvOffGridPath(pathOffGridLeg, A, B, me), shut = currentPathPartial;
        currentPathPartial = false;
        if ((shut || !way || !way.length) && only) continue;
        if (shut || !way || !way.length) { drvNote('road-shut', { at: [+point(d0).x.toFixed(1), +point(d0).z.toFixed(1)] }); return null; }
        drvNote('road-round', { at: [+point(d0).x.toFixed(1), +point(d0).z.toFixed(1)], pts: way.length });
        pts.forEach((q, i) => { if (at[i] > from && at[i] < a) out.push(q); });
        if (a > from) out.push(A);
        out.push(...way); from = b;
      }
      pts.forEach((q, i) => { if (i && at[i] > from) out.push(q); });
      return out;
    }
// From `out` (off the grid) to the grid: { gate, pts: the way from out to the gate, both left out }; null: no road there. not: gates tried and shut
const DRV_EDGE_TRIES = 3;
function drvEdgeRoad(out, to, not = []) {
      const g = drvChainGraphOf(drvEdgeRoads(), drvEdgeChain), at = drvChainNearest(out, g, DRV_CHAIN_OFF);
      if (!at) return null;
      let best = null;
      for (const gate of drvEdgeGates(g)) {
        if (not.some(q => q.x === gate.x && q.z === gate.z)) continue;
        const N = g.nodes.length, adj = g.adj.map(a => a.slice()).concat([[], []]);
        const hook = (v, q) => { [q.sg.a, q.sg.b].forEach(n => { const d = Math.hypot(g.nodes[n].x - q.x, g.nodes[n].z - q.z); adj[v].push([n, d]); adj[n].push([v, d]); }); };
        hook(N, at); hook(N + 1, gate);
        if (at.sg === gate.sg) adj[N].push([N + 1, Math.hypot(at.x - gate.x, at.z - gate.z)]);
        const way = drvChainShortest(adj, N, N + 1);
        // (the road stays outside: a way over the grid and out again is the grid planner's)
        if (!way || way.chain.some(i => !pathOffGrid(g.nodes[i]))) continue;
        const cost = way.len + Math.hypot(gate.x - to.x, gate.z - to.z);
        if (!best || cost < best.cost) best = { cost, gate: { x: gate.x, z: gate.z }, pts: [{ x: at.x, z: at.z }, ...way.chain.map(i => ({ x: g.nodes[i].x, z: g.nodes[i].z }))] };
      }
      return best;
    }
// (by the road that is shortest; that one shut, by the next one over the edge)
function drvEdgeRoute(from, to, me) {
      const not = [];
      for (let i = 0; i < DRV_EDGE_TRIES; i++) {
        const n = not.length, way = drvEdgeRouteBy(from, to, me, not);
        if (way || not.length === n) return way;
      }
      return null;
    }
function drvEdgeRouteBy(from, to, me, not) {
      const out = pathOffGrid(from), far = out ? from : to, near = out ? to : from;
      // (close beside the grid, the garage hall's yard: straight over its edge, in line with the stops there. By the road it
      // came at them from the side and stood 1.3 u off, 'stuck')
      const edge = pathGridEdge(far), beside = Math.hypot(edge.x - far.x, edge.z - far.z) < DRV_EDGE_BESIDE;
      const road = beside ? null : drvEdgeRoad(far, near, not), gate = road ? road.gate : edge;
      const S = drvState, was = { blockedFor: S.blockedFor, saidBlocked: S.saidBlocked, said: state.speechBubble };
      const none = () => { S.blockedFor = was.blockedFor; S.saidBlocked = was.saidBlocked; state.speechBubble = was.said; currentPathPartial = false; return null; };
      // (off the road: round what stands there, as drvOffGridPath)
      if (!road && not.length) return none();
      let lead = road ? road.pts : [];
      if (road) {
        // (its pieces are looked at from the place to the gate; back at the place itself drvChainSimplify joins it)
        const clear = drvRoadClear([{ x: far.x, z: far.z }, ...lead, { x: gate.x, z: gate.z }], me);
        if (!clear) { not.push(gate); return none(); }
        lead = clear.slice(1, -1);
      }
      if (!road) {
        currentPathPartial = false;
        lead = drvOffGridPath(pathOffGridLeg, out ? far : gate, out ? gate : far, me);
        if (currentPathPartial) return none();
      }
      let grid;
      S.edgeStart = out || Boolean(S.overGrid);   // (it is not there yet: no turning round at the edge)
      try { grid = drvGridRoute(out ? gate : from, out ? to : gate); } finally { S.edgeStart = false; }
      if (!grid || !grid.length || currentPathPartial) { if (road) not.push(gate); return none(); }
      drvNote('edge-route', { gate: [+gate.x.toFixed(1), +gate.z.toFixed(1)], road: Boolean(road) });
      if (out) return drvChainSimplify([...lead, { x: gate.x, z: gate.z }]).concat(grid);
      // (first to a place to turn round in: the way on is planned again from there)
      const end = grid[grid.length - 1];
      if (Math.hypot(end.x - gate.x, end.z - gate.z) > 2) return grid;
      return road ? grid.slice(0, -1).concat(drvChainSimplify([{ x: gate.x, z: gate.z }, ...lead.slice().reverse(), { x: to.x, z: to.z }])) : grid.concat(lead);
    }
// No way on the grid: out over its edge by one road and in again by another, over the ground out there. Between the Workshop and its north building there are
// 6.0 u, too few for the grader, the wrecker, the bulldozer and the low-loader (5.2 to 6.1 u and a hand), and that is the only way on the grid from Pass Road
// to West Road: there was no way for them at all, though by Bridge Lane and round from the west there is one. from or to may lie out there already
const DRV_AROUND_TRIES = 6, DRV_AROUND_STEP = 5, DRV_AROUND_BRIM = 8;
// (looked for in slices only, while it stands or before he gets in: up to a dozen searches in one frame held the picture up for a second. On the move it keeps
// to the one it is on; with none it stops, and js/drivekeep.js asks)
let drvAroundOn = null;   // { id, to, way (with where it began) }
function drvAroundKept(from, to, me) {
      const K = drvAroundOn; if (!K || K.id !== me.v.id || Math.hypot(K.to.x - to.x, K.to.z - to.z) > 0.5) return null;
      let k = -1, near = 8;
      for (let i = 1; i < K.way.length; i++) {
        const a = K.way[i - 1], b = K.way[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, t = Math.max(0, Math.min(1, ((from.x - a.x) * (b.x - a.x) + (from.z - a.z) * (b.z - a.z)) / (L * L))), e = Math.hypot(a.x + (b.x - a.x) * t - from.x, a.z + (b.z - a.z) * t - from.z);
        if (e < near - 0.01) { near = e; k = i; }
      }
      if (k < 0) return null;
      const rest = K.way.slice(k), others = drvOtherVehicles(me), body = me.half * 0.8; let p = from;
      while (rest.length > 1 && Math.hypot(rest[0].x - from.x, rest[0].z - from.z) < 2) rest.shift();
      for (const q of rest) {   // (something came to stand on it)
        const L = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(L), O = worldObstacles.filter(o => { const R = (o.hw === undefined ? o.r || 0 : Math.hypot(o.hw, o.hd)) + body; return !o.parkedMachine && !o.drawn && o.x + R > Math.min(p.x, q.x) && o.x - R < Math.max(p.x, q.x) && o.z + R > Math.min(p.z, q.z) && o.z - R < Math.max(p.z, q.z); });
        if (O.length || others.length) for (let s = 0; s <= n; s++) { const x = p.x + (q.x - p.x) * s / (n || 1), z = p.z + (q.z - p.z) * s / (n || 1); if (Math.hypot(x - from.x, z - from.z) > me.len / 2 && (others.some(b => drvInBox(b, x, z, body)) || O.some(o => obstacleProbe(o, x, z).d < body))) return null; }
        p = q;
      }
      return rest.map(q => ({ ...q }));
    }
function drvAroundOutside(from, to, me) {
      if (!me.v || me.kind === 'boat' || DRV_TOWN_SMALL.has(me.kind)) return null;
      if (!drvAhead.on) { const way = drvAroundKept(from, to, me); if (way) currentPathPartial = false; return way; }
      const offA = pathOffGrid(from), offB = pathOffGrid(to); if (offA && offB) return null;
      const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), S = drvState, was = { blockedFor: S.blockedFor, saidBlocked: S.saidBlocked, edgeStart: S.edgeStart, said: state.speechBubble, partial: currentPathPartial };
      const gates = drvEdgeGates(drvChainGraphOf(drvEdgeRoads(), drvEdgeChain)).map(q => { const e = pathGridEdge({ x: q.x, z: q.z }), side = q.x < PATH_MIN_X + 2 ? 'w' : q.x > PATH_MAX_X - 2 ? 'e' : q.z < PATH_MIN_Z + 2 ? 'n' : 's', k = DRV_AROUND_STEP;
        return { x: e.x, z: e.z, side, out: { x: e.x + (side === 'w' ? -k : side === 'e' ? k : 0), z: e.z + (side === 'n' ? -k : side === 's' ? k : 0) } }; });
      // (a leg on the grid, all of it or null; the first may end where it turns round, and is planned again from there)
      const leg = (a, b, start) => { S.blockedFor = null; S.edgeStart = start; currentPathPartial = false; const w = drvGridRoute(a, b); return !w || !w.length || currentPathPartial ? null : w; };
      // (a leg out there: never over the grid, by the walk's rules, but for its brim)
      const deep = (x, z) => Math.min(x - PATH_MIN_X, PATH_MAX_X - x, z - PATH_MIN_Z, PATH_MAX_Z - z);
      const over = (a, b) => { currentPathPartial = false; const w = drvOffGridPath(pathOffGridLeg, a, b, me); if (!w || !w.length || currentPathPartial) return null; let p = a; for (const q of w) { const n = Math.ceil(d(p, q) / 4); for (let i = 0; i < n; i++) if (deep(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n) > DRV_AROUND_BRIM) return null; p = q; } return w; };
      const sideOf = p => (p.x < PATH_MIN_X ? 'w' : p.x > PATH_MAX_X ? 'e' : p.z < PATH_MIN_Z ? 'n' : 's'), outs = offA ? [{ side: sideOf(from), out: from }] : gates, ins = offB ? [{ side: sideOf(to), out: to }] : gates;
      const pairs = outs.flatMap(g => ins.filter(q => q !== g && q.side === g.side).map(q => ({ g, q, len: (offA ? 0 : 1.5 * d(from, g)) + d(g.out, q.out) + (offB ? 0 : 1.5 * d(q, to)) }))).sort((a, b) => a.len - b.len);
      const legs = new Map(), kept = (k, f) => { if (!legs.has(k)) legs.set(k, f()); return legs.get(k); };
      let way = null, n = 0;
      try {
        for (const { g, q } of pairs) {
          if (legs.get('b' + q.x + ',' + q.z) === null || legs.get('a' + g.x + ',' + g.z) === null) continue;   // (that end of it is shut)
          if (++n > DRV_AROUND_TRIES) break;
          const last = offB ? [] : kept('b' + q.x + ',' + q.z, () => leg({ x: q.x, z: q.z }, to, true)); if (!last) continue;
          const first = offA ? [] : kept('a' + g.x + ',' + g.z, () => leg(from, { x: g.x, z: g.z }, false)); if (!first) continue;
          const e = first[first.length - 1]; if (e && d(e, g) > 2) { way = first; break; }
          const w = over(g.out, q.out); if (w) { way = [...first, ...(offA ? [] : [{ ...g.out }]), ...w, ...(offB ? [] : [{ x: q.x, z: q.z }]), ...last]; break; }
        }
        // (out on the one side and in again, over the grid and out on the other, or that the other way about: from West Road home to the farm in the east)
        if (!way && offA !== offB) {
          const end = offA ? from : to, near = gates.filter(q => q.side === sideOf(end)).sort((a, b) => d(a, end) - d(b, end)).slice(0, 2);
          for (const q of near) {
            const at = { x: q.x, z: q.z }, rest = offA ? drvEdgeRoute(end, at, me) || over(end, q.out) : drvEdgeRoute(at, end, me) || over(q.out, end); if (!rest) continue;
            S.blockedFor = null; S.edgeStart = false; const w = offA ? drvAroundOutside(at, to, me) : drvAroundOutside(from, at, me); if (!w) continue;
            way = offA ? [...rest, at, ...w] : d(w[w.length - 1], at) > 2 ? w : [...w, { ...q.out }, ...rest]; break;
          }
        }
      } finally { S.edgeStart = was.edgeStart; S.blockedFor = was.blockedFor; if (!way) S.saidBlocked = was.saidBlocked; else S.blockedFor = null; state.speechBubble = was.said; currentPathPartial = way ? false : was.partial; }
      if (way) drvNote('around-outside', { pts: way.length });
      if (way && !(typeof driveBare !== 'undefined' && driveBare !== null)) drvAroundOn = { id: me.v.id, to: { x: to.x, z: to.z }, way: [{ x: from.x, z: from.z }, ...way.map(q => ({ x: q.x, z: q.z }))] };
      return way;
    }
// Both ends past the same edge of the grid (the ground round the plants): the way stays out there, along its roads where
// both ends are near one. By js/driving.js drvGridExitRoute it went onto the grid and out again: live, the mixer facing
// away from the plant wandered 100 u west, looking for a place to turn round in on the grid (BUG-183)
function drvSameSide(a, b) {
      return (a.x > PATH_MAX_X && b.x > PATH_MAX_X) || (a.x < PATH_MIN_X && b.x < PATH_MIN_X) || (a.z > PATH_MAX_Z && b.z > PATH_MAX_Z) || (a.z < PATH_MIN_Z && b.z < PATH_MIN_Z);
    }
function drvOutsideRoute(from, to) {
      const g = drvChainGraphOf(drvEdgeRoads(), drvEdgeChain), A = drvChainNearest(from, g, DRV_CHAIN_OFF), B = drvChainNearest(to, g, DRV_CHAIN_OFF);
      if (!A || !B) return null;
      const L = Math.hypot(to.x - from.x, to.z - from.z), N = g.nodes.length, adj = g.adj.map(a => a.slice()).concat([[], []]);
      const hook = (v, q) => { [q.sg.a, q.sg.b].forEach(n => { const d = Math.hypot(g.nodes[n].x - q.x, g.nodes[n].z - q.z); adj[v].push([n, d]); adj[n].push([v, d]); }); };
      hook(N, A); hook(N + 1, B);
      if (A.sg === B.sg) adj[N].push([N + 1, Math.hypot(A.x - B.x, A.z - B.z)]);
      const way = drvChainShortest(adj, N, N + 1);
      if (!way || way.len > 2 * L + 20 || way.chain.some(i => !pathOffGrid(g.nodes[i]))) return null;
      drvNote('outside-route', { len: Math.round(way.len) });
      return drvChainSimplify([{ x: A.x, z: A.z }, ...way.chain.map(i => ({ x: g.nodes[i].x, z: g.nodes[i].z })), { x: B.x, z: B.z }, { x: to.x, z: to.z }]);
    }
// Planned out over the grid's edge again and again from close by it, on one drive
const DRV_EXIT_AGAIN = 4, DRV_EXIT_BY = 16;
function drvExitAgain(from, to) {
      const S = drvState, E = S.exits && S.exits.ride === state.riding && Math.hypot(S.exits.x - to.x, S.exits.z - to.z) < 1 ? S.exits : (S.exits = { ride: state.riding, x: to.x, z: to.z, n: 0, at: -1e9 });
      const b = pathOffGrid(from) ? null : Math.min(from.x - PATH_MIN_X, PATH_MAX_X - from.x, from.z - PATH_MIN_Z, PATH_MAX_Z - from.z), now = performance.now();
      if (b !== null && b < DRV_EXIT_BY && now - E.at > 1000) { E.n++; E.at = now; }
      return E.n >= DRV_EXIT_AGAIN;
    }
// Both ends on the grid: over the range by the pass, each leg planned with the rules
function drvGridRoute(from, to) {
      const pass = typeof pathPassRoute === 'function' ? pathPassRoute(from, to) : null;
      currentPathPartial = false;
      if (!pass) return drvFindPath(from, to);
      const a = drvFindPath(from, pass[0]);
      if (currentPathPartial) return a;
      const b = drvFindPath(pass[pass.length - 1], to), partial = currentPathPartial, mid = partial ? null : drvPassRound(pass);
      currentPathPartial = partial;
      // (shut, and no way round: known here, not only when he stands before it, js/drivekeep.js)
      if (mid === DRV_PASS_SHUT) {
        currentPathPartial = true; drvState.blockedFor = { x: to.x, z: to.z, at: performance.now() }; drvNote('pass-shut');
        return [{ x: from.x, z: from.z }];
      }
      return [...a, ...(mid || pass.slice(1)), ...b];
    }
// The pass is a fixed line down the middle of its road. With another vehicle standing on that line the stretch is planned round it from
// the start: he drove up to it, backed off and only then went round (BUG-287). So with anything solid put up across it. Null: nothing stands
// there, or it only stands a little into the way and there is none round it; DRV_PASS_SHUT: right across it, and no way round (BUG-657)
const DRV_PASS_SHUT = { shut: true };
function drvPassRound(pass) {
      const me = drvRiding();
      if (!me || (me.artic && !drvState.wholeWay) || pass.length < 2) return null;
      const others = drvOtherVehicles(me), body = me.half * 0.8, xs = pass.map(q => q.x), zs = pass.map(q => q.z), X0 = Math.min(...xs) - body, X1 = Math.max(...xs) + body, Z0 = Math.min(...zs) - body, Z1 = Math.max(...zs) + body;
      const solid = worldObstacles.filter(o => { const r = o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0; return !o.parkedMachine && !o.drawn && o.x + r > X0 && o.x - r < X1 && o.z + r > Z0 && o.z - r < Z1; }); let across = false, near = false;
      const met = pass.some((q, i) => {
        if (!i) return false;
        const o = pass[i - 1], n = Math.ceil(Math.hypot(q.x - o.x, q.z - o.z));
        for (let s = 0; s <= n; s++) { const x = o.x + (q.x - o.x) * s / (n || 1), z = o.z + (q.z - o.z) * s / (n || 1); if (others.some(b => drvInBox(b, x, z, me.half + DRV_VEH_PAD))) near = true; if (others.some(b => drvInBox(b, x, z, body)) || solid.some(b => obstacleProbe(b, x, z).d < body)) return (across = true); }
        return false;
      }) || near;
      if (!met) return null;
      const blockedFor = drvState.blockedFor, way = drvFindPath(pass[0], pass[pass.length - 1]);
      if (!currentPathPartial) { drvNote('pass-round', { pts: way.length }); return way; }
      drvState.blockedFor = blockedFor; drvState.saidBlocked = false;
      return across ? DRV_PASS_SHUT : null;
    }
// A leg beyond the grid laid for the machine, not for a man on foot: every wall, tank and parked vehicle keeps it off by its half width and
// the room its tail takes in a turn; with no way as wide, by its half width and a hand. (The walking planner's way touched the corners:
// the bulldozer to the farm was held at the Workshop's north corner for good, the pickup home from the meadow at the plants' silos,
// BUG-354.) What stands closer than that to either end keeps its distance there. In slices, as the grid's search. Null: no such way
// What is drawn there and in no list (the plants' lamp posts, the meadows' boulders: the last check, js/vehiclesolid.js, stops it at them)
// is looked for along the way found, taken into the list, and the way looked for again.
const DRV_WIDE_ROUND = 1.3, DRV_WIDE_TAIL = 0.3, DRV_WIDE_HAND = 0.5, DRV_WIDE_BODY = 0.15, DRV_WIDE_WINDOWS = [6, 40, 160], DRV_WIDE_LOOKS = 12;
// The drawn things of one tile of the map, as small rounds, one a square unit
function drvDrawnRounds(i, j, bits) {
      const T = vsMap.tiles.get(vsKey(i, j)), at = new Map();
      if (!T || !T.cells) return [];
      for (let v = 0; v < VS_N; v++) for (let u = 0; u < VS_N; u++) {
        if (!(T.cells[v * VS_N + u] & bits)) continue;
        const x = i * VS_TILE + (u + 0.5) * VS_CELL, z = j * VS_TILE + (v + 0.5) * VS_CELL, k = `${Math.floor(x)},${Math.floor(z)}`;
        if (!at.has(k)) at.set(k, { x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5, r: 0.7, drawnRound: true });
      }
      return [...at.values()];
    }
// The ground there too steep to drive on (a ditch's banks, the lake's shore), the same way
// (told once and kept while the ground there stays as it is: five heights a unit, asked again on every plan of a drive, were half of a search that held the
// picture up for 60 to 120 ms. parts: what can change the ground now, drvGroundParts)
const drvSteepKept = new Map();
function drvSteepRounds(i, j, parts = null) {
      const x0 = i * VS_TILE, x1 = x0 + VS_TILE, z0 = j * VS_TILE, z1 = z0 + VS_TILE, k = parts && `${i},${j},${drvMaxGrade()}`;
      let sig = '';
      if (parts) {
        parts.forEach((p, key) => { if (p.minX < x1 + 1 && p.maxX > x0 - 1 && p.minZ < z1 + 1 && p.maxZ > z0 - 1) sig += key + '=' + p.sig + ';'; });
        const K = drvSteepKept.get(k); if (K && K.sig === sig) return K.out;
      }
      const out = [];
      for (let x = x0 + 0.5; x < x1; x++) for (let z = z0 + 0.5; z < z1; z++) if (pathOffGrid({ x, z }) && drvOffGridGrade(x, z)) out.push({ x, z, r: 0.7, steep: true });
      if (parts) { if (drvSteepKept.size > 4000) drvSteepKept.clear(); drvSteepKept.set(k, { sig, out }); }
      return out;
    }
// Those within `keep` of the way, with all that is drawn in their tiles, and the steep ground; `had`: the tiles told before
function* drvDrawnBeside(from, way, keep, bits, had) {
      const out = [], parts = drvGroundParts();
      let a = from;
      for (const q of way) {
        const L = Math.hypot(q.x - a.x, q.z - a.z), dx = (q.x - a.x) / (L || 1), dz = (q.z - a.z) / (L || 1);
        for (let s = 0; s <= L; s += VS_TILE / 2) {
          const X = a.x + dx * s, Z = a.z + dz * s, R = keep + VS_TILE / 4;
          for (let i = Math.floor((X - R) / VS_TILE); i <= (X + R) / VS_TILE; i++) for (let j = Math.floor((Z - R) / VS_TILE); j <= (Z + R) / VS_TILE; j++) {
            const J = vsMap.tiles.has(vsKey(i, j)) ? null : vsTileJob(i, j);
            if (J) { let r = J.steps.next(); while (!r.done) { yield; r = J.steps.next(); } vsTilePut(J, r.value); }
            if (had.has(vsKey(i, j))) continue;
            const rounds = drvDrawnRounds(i, j, bits).concat(drvSteepRounds(i, j, parts));
            yield;
            if (!rounds.some(o => { const t = Math.max(0, Math.min(L, (o.x - a.x) * dx + (o.z - a.z) * dz)); return Math.hypot(o.x - a.x - dx * t, o.z - a.z - dz * t) < keep + o.r; })) continue;
            had.add(vsKey(i, j)); out.push(...rounds);
          }
        }
        a = q;
      }
      return out;
    }
// The pastures' rails and the boulders (js/meadowlife.js meadowSolids), solid for whatever drives, in no other list: those a way from one place to the other may meet
function drvMeadow(from, to, by = 170) {
      if (typeof meadowSolids !== 'function' || !(pathOffGrid(from) || pathOffGrid(to))) return [];
      const x0 = Math.min(from.x, to.x) - by, x1 = Math.max(from.x, to.x) + by, z0 = Math.min(from.z, to.z) - by, z1 = Math.max(from.z, to.z) + by;
      // (and the farm's: drawn, but in no list. The way felt along the pasture's 160 u of wire till its looks were spent, and then went through it. Nor behind it, where there is no room)
      const me = drvRiding(), S = state.farm && typeof farmSite === 'function' && farmSite(), at = S && typeof farmPenGrounds === 'function' && x1 > S.minX && x0 < S.maxX && z1 > S.minZ && z0 < S.maxZ, back = at && me && farmPastureBack(farmHalfWith(me));
      const pens = at ? farmPenGrounds(from, to).map(q => ({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, hw: (q.x1 - q.x0) / 2, hd: (q.z1 - q.z0) / 2, rot: 0, r: Math.hypot(q.x1 - q.x0, q.z1 - q.z0) / 2, pen: true })) : [];
      return meadowSolids().concat(pens, back || []).filter(o => { const w = o.hw === undefined ? o.r : o.hw, h = o.hw === undefined ? o.r : o.hd; return o.x + w > x0 && o.x - w < x1 && o.z + h > z0 && o.z - h < z1; });
    }
// How far from its middle a way round a pasture's fence stays (js/scene.js): half as wide as it is, and a hand
function drvMeadowRoom() { const me = drvRiding(); return me && me.half ? me.half + DRV_WIDE_HAND : 2.2; }
function drvGrown(list, from, to, by) {
      const R = KELO_RADIUS + PATH_MARGIN + 0.01;
      return list.map(o => {
        if (o.machines) o = { ...o, machines: false };   // (planned for a machine, also while he is still on foot)
        if (o.hw === undefined && !(o.r > 0)) return o;
        const a = obstacleProbe(o, from.x, from.z).d, g = Math.min(by, a - R, obstacleProbe(o, to.x, to.z).d - R);
        return g > 0 ? (o.hw === undefined ? { ...o, r: o.r + g } : { ...o, hw: o.hw + g, hd: o.hd + g }) : o;
      });
    }
// Straight from one place to the other, where its real body fits all along
function* drvWideOpen(list, from, to, me, looks, bits) {
      const keep = worldObstacles; let open;
      worldObstacles = drvGrown(list, from, to, me.half + DRV_WIDE_BODY - KELO_RADIUS);
      try { open = segmentClear(from.x, from.z, to.x, to.z, to); } finally { worldObstacles = keep; }
      if (open && looks) {
        open = !(yield* drvDrawnBeside(from, [to], me.half, bits, new Set())).some(o => o.steep && Math.abs((o.x - from.x) * (to.z - from.z) - (o.z - from.z) * (to.x - from.x)) < (me.half + 0.4) * Math.hypot(to.x - from.x, to.z - from.z));
        const L = Math.hypot(to.x - from.x, to.z - from.z), h = Math.atan2(to.x - from.x, to.z - from.z), size = { len: me.len, half: me.half, cx: me.cx || 0 }, known = vsKnown(me.v);
        for (let s = 1.5; s <= L && open; s += 0.6) { if (vsPoseHits(me.v, from.x + (to.x - from.x) * s / L, from.z + (to.z - from.z) * s / L, h, size, DRV_WIDE_BODY, known) > 0) open = false; if (s % 12 < 0.6) yield; }
      }
      return open;
    }
// The way it is on already. After every turn the way is looked for anew, and from places a few units apart it led now west, now east round the
// farm's implements: the compact tractor circled between them for three minutes (BUG-419). It stays on the one it chose, from where it joins
// it again, unless the new one is a quarter shorter; asked for the third time in one place it takes the new one (it did not get on)
const DRV_WIDE_KEEP = { near: 12, shorter: 0.75, asks: 2, ms: 120000 };
let drvWideOn = null;   // { id, to, way (with where it began), at, asks, t }
const drvWayLen = (from, way) => way.reduce((d, p, i) => d + Math.hypot(p.x - (i ? way[i - 1] : from).x, p.z - (i ? way[i - 1] : from).z), 0);
// (only: on the move, before anything is looked for: the one it is on, or null. The whole search in one frame, past the pastures, held the picture up for 0.6 s)
function* drvWideSame(from, to, me, way, only = false) {
      const K = DRV_WIDE_KEEP, O = drvWideOn, id = me.v && me.v.id, now = performance.now(), fresh = () => { if (only) return null; drvWideOn = way && way.length ? { id, to: { ...to }, way: [{ x: from.x, z: from.z }, ...way], at: { ...from }, asks: 0, t: now } : null; return way; };
      if (!O || O.id !== id || Math.hypot(O.to.x - to.x, O.to.z - to.z) > 0.5 || now - O.t > K.ms || !way && !only) return fresh();
      if (!only) {
        O.t = now;
        if (Math.hypot(O.at.x - from.x, O.at.z - from.z) > 1.5) { O.at = { ...from }; O.asks = 0; }
        if (++O.asks > K.asks) return fresh();
      }
      let k = -1, d = K.near;
      for (let i = 1; i < O.way.length; i++) {
        const a = O.way[i - 1], b = O.way[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, t = Math.max(0, Math.min(1, ((from.x - a.x) * (b.x - a.x) + (from.z - a.z) * (b.z - a.z)) / (L * L))), e = Math.hypot(a.x + (b.x - a.x) * t - from.x, a.z + (b.z - a.z) * t - from.z);
        if (e < d) { d = e; k = i; }
      }
      if (k < 0) return fresh();
      const rest = O.way.slice(k);
      while (rest.length > 1 && Math.hypot(rest[0].x - from.x, rest[0].z - from.z) < 2) rest.shift();
      if (!only && drvWayLen(from, way) < K.shorter * drvWayLen(from, rest)) return fresh();
      const list = worldObstacles.filter(o => !o.parkedMachine).concat(drvOtherVehicles(me).map(b => obstacleBox(b.x, b.z, b.hl, b.hw, { rot: b.a }))).concat(drvMeadow(from, to)), looks = typeof vsReady === 'function' && vsReady();
      const keep = worldObstacles, open = (a, b) => { worldObstacles = drvGrown(list, a, b, me.half + DRV_WIDE_BODY - KELO_RADIUS); try { return segmentClear(a.x, a.z, b.x, b.z, b); } finally { worldObstacles = keep; } };
      for (let i = 1; i < rest.length; i++) if (!open(rest[i - 1], rest[i])) return fresh();   // (something came to stand on it)
      if (!(yield* drvWideOpen(list, from, rest[0], me, looks, looks ? vsBitsFor(vsHigh(me.v)) : 0))) return fresh();
      if (!only) drvNote('wide-same', { pts: rest.length, len: Math.round(drvWayLen(from, rest)), other: Math.round(drvWayLen(from, way)) });
      return rest.map(q => ({ ...q }));
    }
// (marked shut where he was held, js/drivekeep.js: solid for the ways past the grid too, but for one either end lies in)
function drvShutRounds(from, to) { return drvStuckSpots().filter(q => q.r && [from, to].every(p => Math.hypot(p.x - q.x, p.z - q.z) > q.r + 0.5)).map(q => ({ x: q.x, z: q.z, r: q.r })); }
function* drvWideLegSteps(from, to, me) {
      const others = drvOtherVehicles(me).map(b => obstacleBox(b.x, b.z, b.hl, b.hw, { rot: b.a })).concat(drvShutRounds(from, to), drvMeadow(from, to));
      let list = worldObstacles.filter(o => !o.parkedMachine).concat(others), way = null;
      const looks = typeof vsReady === 'function' && vsReady(), bits = looks ? vsBitsFor(vsHigh(me.v)) : 0, had = new Set();
      // (straight there, where its real body fits all along: a bend round what it clears anyway set the mixer askew beside the north yard's
      // fence, and it never got away from there)
      if (from.x !== to.x || from.z !== to.z) {
        if (yield* drvWideOpen(list, from, to, me, looks, bits)) { currentPathPartial = false; return [{ x: to.x, z: to.z }]; }
      }
      // (where every way goes over steep ground, up onto a farm's level by no lane: as if it were not there)
      // (`roomy`: with room for its tail, but far round: only where the way with a hand's room is not much shorter. With LA open the roomy way from the
      // East Road to the plant led 300 u round all the plants and from the next place straight over: the mixer turned to and fro till it was stuck)
      const L0 = Math.hypot(to.x - from.x, to.z - from.z), len = q => q.reduce((d, p, i) => d + Math.hypot(p.x - (i ? q[i - 1] : from).x, p.z - (i ? q[i - 1] : from).z), 0);
      let roomy = null;
      for (const [room, steep] of [[DRV_WIDE_TAIL * me.len, true], [DRV_WIDE_HAND, true], [DRV_WIDE_TAIL * me.len, false], [DRV_WIDE_HAND, false]]) {
        if (!steep && roomy) break;
        if (!steep && !list.some(o => o.steep)) break;
        for (let n = 0; n < DRV_WIDE_LOOKS; n++) {
          const grown = drvGrown(steep ? list : list.filter(o => !o.steep), from, to, me.half + room - KELO_RADIUS), seen = f => { const keep = worldObstacles; worldObstacles = grown; try { return f(); } finally { worldObstacles = keep; } };
          let found = seen(() => segmentClear(from.x, from.z, to.x, to.z, to)) ? [{ x: to.x, z: to.z }] : null;
          for (const pad of found ? [] : DRV_WIDE_WINDOWS) {
            yield;
            const steps = pathLegSteps(from, to, pad, PATH_CELL, true);
            let s = seen(() => steps.next());
            while (!s.done) { yield; s = seen(() => steps.next()); }
            if (!s.value.partial) { found = s.value.path; break; }
          }
          if (!found) break;
          way = found;
          const more = looks ? yield* drvDrawnBeside(from, way, me.half + DRV_WIDE_HAND, bits, had) : [];
          if (!more.some(o => steep || !o.steep)) {
            if (roomy && len(roomy) <= DRV_WIDE_ROUND * len(way) + 15) break;
            if (!roomy && steep && room > DRV_WIDE_HAND && len(way) > DRV_WIDE_ROUND * L0 + 15) { roomy = way; break; }
            currentPathPartial = false; drvNote('wide-leg', { room: +room.toFixed(1), steep: steep ? undefined : 'over', pts: way.length, looks: n + 1 }); return way; }
          list = list.concat(more);
          yield;
        }
      }
      if (roomy) { currentPathPartial = false; drvNote('wide-leg', { room: 'roomy', pts: roomy.length }); return roomy; }
      // (none wholly clear: the last one found, still clear of all that is listed; or none)
      currentPathPartial = false;
      if (way) drvNote('wide-leg', { pts: way.length, tight: true });
      return way;
    }
function* drvWideLegKept(from, to, me) { const way = yield* drvWideSame(from, to, me, yield* drvWideLegSteps(from, to, me)); currentPathPartial = false; return way; }
function drvWideLeg(from, to, me) {
      const A = drvAhead, steps = drvWideLegKept(from, to, me);
      if (A.on) {
        const n = q => `${q.x.toFixed(3)},${q.z.toFixed(3)}`, key = `leg|${state.riding}|${n(from)}|${n(to)}`, G = A.got.get(key);
        if (G) return G.path && G.path.map(q => ({ ...q }));
        A.job = { key, edgeStart: drvState.edgeStart, steps };
        throw DRV_LATER;
      }
      let r;
      if (typeof keloMotion !== 'undefined' && (keloMotion.speed || 0) > 0.05 && !drvShutRounds(from, to).length) { const on = drvWideSame(from, to, me, null, true); do r = on.next(); while (!r.done); if (r.value) { currentPathPartial = false; return r.value; } }
      do r = steps.next(); while (!r.done);
      return r.value;
    }
// (a rig keeps the ways it was proved on; up on the rail bridge and over the pass they are the roads' own)
function drvLegWide(from, to, me) {
      if (!me || !me.v || me.artic || me.kind === 'boat' || drvChainOnBridge(from) || drvChainOnBridge(to)) return null;
      return drvWideLeg(from, to, me);
    }
// The plain planner's way beyond the grid, round the other vehicles with half his machine's width to spare. (It knows only
// the heavy ones, and those for a man on foot: live, the wrecker drove home from the garage hall through the pickup it
// had just set down.) With no such way, the plain one, as before
function drvOffGridPath(base, from, to, me) {
      if (base === pathOffGridLeg || (pathOffGrid(from) && pathOffGrid(to) && !pathPassRoute(from, to))) { const wide = drvLegWide(from, to, me); if (wide) return wide; }
      const keep = worldObstacles, pad = me.half - KELO_RADIUS, away = o => obstacleProbe(o, from.x, from.z).d > 0 && obstacleProbe(o, to.x, to.z).d > 0;
      const boxes = drvOtherVehicles(me).map(b => obstacleBox(b.x, b.z, b.hl + pad, b.hw + pad, { rot: b.a })).filter(away).concat(drvShutRounds(from, to));
      // (the pastures' rails and the boulders stay where they are, also when there is no way: straight through the rails it was planned to a place inside, by a gate too narrow for it)
      const meadow = drvGrown(drvMeadow(from, to).filter(away), from, to, pad);
      if (boxes.length) {
        worldObstacles = keep.filter(o => !o.parkedMachine).concat(boxes, meadow);
        try { const r = base(from, to); if (!currentPathPartial) return r; } finally { worldObstacles = keep; }
      }
      currentPathPartial = false;
      if (!meadow.length) return base(from, to);
      worldObstacles = keep.concat(meadow);
      try { return base(from, to); } finally { worldObstacles = keep; }
    }
// Through his farm's fence only by its gate, whatever he drives or tows: the farm's own way (js/farmland.js findPath) stops short of it, he opens it and
// shuts it behind him. The ways above knew nothing of a shut gate: a dump truck stood pushing at it, or went through the wire, 2026-12-23.
// { path } the farm's way; { to } first to where he stops before the gate, by the ways above (from there, and once through, it is planned again)
function drvFarmGateWay(base, from, to, me) {
      if (!me.v || me.kind === 'boat' || typeof farmFenceBetween !== 'function' || !farmFenceBetween(from, to)) return null;
      const stop = farmGateStop('out', true, false);
      if (farmInSite(from.x, from.z, 0)) return { path: base(from, stop) };
      return Math.hypot(from.x - stop.x, from.z - stop.z) < 25 ? { path: base(from, to) } : { to: stop };
    }
// The way a parked vehicle would take to a place, asked before he gets in: by the very planner that drives it (canDriveWay,
// js/trips.js, judged the straight line there, over the town and the hills, and vehicles stayed out for good, BUG-263, 290). The search
// goes on a slice a frame. The way ([{ x, z }]; one to a turning place counts), null: there is none, undefined: nobody can tell yet
const DRV_ASK_MS = 3, DRV_ASK_ROUNDS = 12;
let drvWayAsk = null;
async function drvPlanFor(v, to, o = {}) {   // (o.bare: as if no vehicle stood there, or not that one; o.grid: for an articulated rig too, by the roads only, js/drivekeep.js)
      const A = drvAhead, got = new Map(), m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!drvWayAsk || !m || (drvSize(v, m).artic && !o.grid)) return undefined;
      const bare = o.bare === undefined ? null : o.bare, gone = q => bare !== null && Boolean(q.parkedMachine) && (bare === true || q.parkedMachine === bare);
      let wide = null;
      // (as if he sat in it, for the length of a slice; everything a question leaves behind is put back)
      const seated = f => {
        const M = typeof manState !== 'undefined' ? manState : null, S = state, was = { riding: S.riding, ridingMode: S.ridingMode, botPos: S.botPos, botRotY: S.botRotY, speechBubble: S.speechBubble };
        const D = { ...drvState }, man = M && { ...M }, partial = currentPathPartial, last = drvLastRoute, obs = worldObstacles, a = [A.on, A.got, A.job], notes = drvLog.slice();
        Object.assign(S, { riding: v.id, ridingMode: 'land', botPos: { x: v.x, z: v.z }, botRotY: (v.rotY || 0) + Math.PI / 2 });
        for (const k in drvState) delete drvState[k];
        Object.assign(drvState, { rev: false, holdSince: 0, lastStop: 0 }); if (o.grid) drvState.noLeadIn = drvState.wholeWay = true;
        const bareWas = typeof driveBare !== 'undefined' ? driveBare : null; if (bare !== null) driveBare = bare; const wideWas = drvWideOn; if (o.grid) drvWideOn = wide;
        // (its own parked box, and what is drawn round him as he stands there, itself among it: neither is there while he drives, js/solid.js solidYardFrame)
        if (obs.some(q => q.drawn || q.parkedMachine === v.id || gone(q))) worldObstacles = obs.filter(q => !q.drawn && q.parkedMachine !== v.id && !gone(q));
        Object.assign(A, { on: true, got, job: null }); currentPathPartial = false;
        try { return f(); } finally {
          if (bare !== null) driveBare = bareWas;
          if (o.grid) { wide = drvWideOn; drvWideOn = wideWas; }
          Object.assign(S, was); for (const k in drvState) delete drvState[k]; Object.assign(drvState, D);
          if (M) { for (const k in M) if (!(k in man)) delete M[k]; Object.assign(M, man); }
          currentPathPartial = partial; drvLastRoute = last; worldObstacles = obs; [A.on, A.got, A.job] = a; drvLog.length = 0; drvLog.push(...notes);
        }
      };
      // (the way kept from the drive under way is not this question's, js/drivekeep.js: asked as if nothing stood there it gave the long way round it)
      let job = null;
      for (let n = 0, most = DRV_ASK_ROUNDS * (o.grid ? 6 : 1); n < most;) {
        const r = seated(() => {
          if (job) {
            const t0 = performance.now(); let q;
            drvState.edgeStart = job.edgeStart;
            do q = job.steps.next(); while (!q.done && performance.now() - t0 < DRV_ASK_MS);
            if (q.done) { got.set(job.key, { path: q.value, partial: currentPathPartial, last: drvLastRoute }); job = null; n++; }
            return null;
          }
          try { const way = drvWayAsk({ x: v.x, z: v.z }, { x: to.x, z: to.z }, drvRiding()); return { way: currentPathPartial || !way || !way.length ? null : way.map(q => ({ x: q.x, z: q.z })) }; }
          catch (e) { if (e !== DRV_LATER) throw e; job = A.job; return null; }
        });
        if (r) return r.way;
        await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(done => setTimeout(done, 16)));   // (one slice a frame)
      }
      return undefined;
    }
// Past the grid's edge, to a place past the same edge with no road by it, two ways take turns with LA there: inside the edge the planner
// sends him out over it, outside it drvChainRoute sends him back in by a gate. Each begins with a turn round that brought him over the edge
// again: the dump truck drove round and round by (-65, -130) on its way to the quarry, for good (BUG-546). Sent back in a second time on one
// drive (one goal, one vehicle), he keeps to the way out: over the open ground from where he is, unless that is blocked
// drvState.ring: { ride, x, z: the goal, n: how often he was sent back in, inside: planned out over the edge since }
function drvRing(to) {
      const R = drvState.ring;
      return R && R.ride === state.riding && Math.hypot(R.x - to.x, R.z - to.z) < 1 ? R : { ride: state.riding, x: to.x, z: to.z, n: 0, inside: true };
    }
function drvRingLeft(from, to) { if (!pathOffGrid(from) && pathOffGrid(to)) drvState.ring = { ...drvRing(to), inside: true }; }
// Is he sent back in, and not for the first time?
function drvRingIn(from, to) {
      if (!pathOffGrid(from) || !pathOffGrid(to) || !drvSameSide(from, to) || drvChainOnBridge(from) || drvChainNearest(to, drvChainGraph(), DRV_CHAIN_OFF)) return false;
      const R = drvRing(to);
      if (R.inside) drvState.ring = { ...R, n: R.n + 1, inside: false };
      return drvState.ring.n > 1;
    }
function drvRingOut(base, from, to, me) {
      currentPathPartial = false;
      const way = drvOffGridPath(base, from, to, me);
      if (way && way.length && !currentPathPartial) { drvNote('ring-out', { n: drvState.ring.n }); return way; }
      currentPathPartial = false;
      return null;
    }
// Both ends past the grid's edge, on different sides of it, and the way out there much longer than straight over: on to it beside him, over it by its own
// planner and out by the road. Turned round at the meadow the mixer stood a unit past the west edge, its next stop past the east one: no way over the
// grid was ever asked for, and it drove home round the north, 356 u for 215. (overGrid: to no turning spot first, it has just turned: that was a circle of 72 u.) The way, or null: the one out there is no detour, or there is none over it
const DRV_OVER = { detour: 1.35, lead: 40 };
function drvOverGrid(from, to, me, out) {
      if (!me.v || me.kind === 'boat' || me.artic || !pathOffGrid(from) || !pathOffGrid(to) || drvSameSide(from, to)) return null;
      if (out <= DRV_OVER.detour * Math.hypot(to.x - from.x, to.z - from.z) || (typeof laTrip !== 'undefined' && laTrip.inLA) || pathPassRoute(from, to)) return null;
      const on = pathGridEdge(from); if (Math.hypot(on.x - from.x, on.z - from.z) > DRV_OVER.lead) return null;
      let way = null; currentPathPartial = false;
      try { const lead = drvOffGridPath(pathOffGridLeg, from, on, me); if (lead && lead.length && !currentPathPartial) { drvState.overGrid = true; const rest = drvEdgeRoute(on, to, me); if (rest && rest.length && !currentPathPartial) way = [...lead, ...rest]; } }
      catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js over the grid:', e); } finally { drvState.overGrid = false; }
      currentPathPartial = false;
      if (!way || drvWayLen(from, way) >= out) return null;
      drvNote('over-grid', { len: Math.round(drvWayLen(from, way)), round: Number.isFinite(out) ? Math.round(out) : null });
      return way;
    }
if (typeof findPath === 'function') {
  const drvBaseFindPath = findPath;
  findPath = function (from, to) {
      const me = drvRiding();
      if (!me || !drvForKelo(from)) return drvBaseFindPath(from, to);
      // (on its planned curve, js/driving.js drvArticTrack: straight to the next point of it. The grid's way there wound off it by 2 u)
      if (me.artic && drvState.articWay) { currentPathPartial = false; return [{ x: to.x, z: to.z }]; }
      return drvAskAhead((a, b) => drvWay(a, b, me), from, to, me);
    };
  const drvWay = function (from, to, me) {
      if (drvState.ring && drvRing(to) !== drvState.ring) drvState.ring = null;   // (another drive)
      const gate = drvFarmGateWay(drvBaseFindPath, from, to, me);
      if (gate) return gate.path || drvWay(from, gate.to, me);
      if (typeof pathOffGrid === 'function' && (pathOffGrid(from) || pathOffGrid(to))) {
        let chain = null;
        try { chain = me.v && me.kind !== 'boat' ? drvChainRoute(from, to, me) : null; } catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js road chain:', e); }
        if (chain) { chain = drvChainOpen(chain, from, to, me); if (chain.shut) return chain.way; }
        if (chain && !drvRingIn(from, to)) return chain;
        if (chain) { const out = drvRingOut(drvBaseFindPath, from, to, me); if (out) return out; return chain; }
        const beside = me.v && me.kind !== 'boat' && !me.artic && pathOffGrid(from) && pathOffGrid(to) && drvSameSide(from, to);
        if (beside && Math.hypot(to.x - from.x, to.z - from.z) > 2 * me.len) { let out = drvOutsideRoute(from, to); if (out) out = drvRoadClear(out, me); if (out) { currentPathPartial = false; return out; } }
        let exit = null;
        // (only for a goal well beyond the grid: DRV_EXIT_FAR)
        const far = pathOffGrid(to) && Math.hypot(pathGridEdge(to).x - to.x, pathGridEdge(to).z - to.z) > DRV_EXIT_FAR;
        try { exit = me.v && me.kind !== 'boat' && far && !beside ? drvGridExitRoute(from, to) : null; } catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js grid exit:', e); }
        // (turned to and fro before the same edge, a few units short of it, for minutes: by the road over the edge then, where there is one, BUG-657)
        if (exit && drvExitAgain(from, to)) { let road = null; try { road = drvEdgeRoute(from, to, me); } catch (e) { if (e === DRV_LATER) throw e; } if (road) exit = road; }
        if (exit) { drvRingLeft(from, to); return exit; }
        // (the low-loader and trucks with a trailer keep the ways they were proved on, js/lowloader.js, js/rigplan.js)
        let edge = null;
        try { edge = me.v && me.kind !== 'boat' && !me.artic && pathOffGrid(from) !== pathOffGrid(to) ? drvEdgeRoute(from, to, me) : null; } catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js edge route:', e); currentPathPartial = false; }
        if (edge) drvRingLeft(from, to);
        if (!edge) { let round = null; try { round = pathOffGrid(from) !== pathOffGrid(to) ? drvAroundOutside(from, to, me) : null; } catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js round outside:', e); currentPathPartial = false; } if (round) return round; }
        if (edge) return edge;
        const round = drvOffGridPath(drvBaseFindPath, from, to, me), shut = currentPathPartial;
        const over = drvOverGrid(from, to, me, round && round.length && !shut ? drvWayLen(from, round) : Infinity);
        if (over) return over;
        currentPathPartial = shut; return round;
      }
      // (on the bridge now, or going to a place on it: by its road there too, though both are on the grid)
      if (me.v && me.kind !== 'boat' && (drvChainOnBridge(from) || drvChainOnBridge(to))) {
        try { const chain = drvChainRoute(from, to, me); if (chain) return chain; } catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js road chain:', e); }
        currentPathPartial = false;
      }
      try {
        const way = drvGridRoute(from, to); if (way && !currentPathPartial) return way;
        const round = drvAroundOutside(from, to, me);
        return round || way || drvBaseFindPath(from, to);
      }
      catch (e) { if (e === DRV_LATER) throw e; console.warn('driving.js route:', e); return drvBaseFindPath(from, to); }
    };
  drvWayAsk = drvWay;
}

// --- While it moves (js/motion.js keloLocomote asks each step) ---------------------------------------
// Is this point (a machine's front or back) on ground it must not drive onto, or inside something?
function drvBadGround(x, z, land = drvTerrain()) {   // (land: the grid, asked for once by whoever looks at thousands of places)
      const i = drvCell(x, z);
      // (past the grid's edge the sea is no ground either: with the excavator on it the low-loader turned round out in it, 10 u deep, BUG-584)
      return i >= 0 ? land[i] === 1 : drvInSea(x, z);
    }
function drvInSea(x, z) { return z > 7 && !(typeof laTrip !== 'undefined' && laTrip.inLA) && typeof getAnalyticalGroundHeight === 'function' && typeof WATER_LEVEL === 'number' && getAnalyticalGroundHeight(x, z) < WATER_LEVEL + 0.02; }
function drvSpotBlocked(x, z, me, pad) {
      if (drvBadGround(x, z)) return true;
      if (typeof worldObstacles !== 'undefined') for (const o of worldObstacles) {
        if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, state.targetPos)) continue;
        // (its own parked footprint, still listed a moment after he climbs in, and the machine on its deck: not in the way)
        if (o.parkedMachine && me && me.v && (o.parkedMachine === me.v.id || (me.v.load && o.parkedMachine === me.v.load))) continue;
        if (obstacleProbe(o, x, z).d < pad) return true;
      }
      return drvOtherVehicles(me).some(b => drvInBox(b, x, z, pad));
    }
// The ground behind it, out to most of its length, is clear for reversing: its centre line checked
// against the last route's grid (ground, obstacles and vehicles already widened by half its width)
const drvBehind = { at: 0, ok: false, why: '' };
function drvClearBehind(p, heading, me) {
      const now = performance.now();
      if (now - drvBehind.at < 250) return drvBehind.ok;
      drvBehind.at = now;
      // (the ground widened a cell less than the planner's, so a machine already close to an edge may still back up)
      const grid = drvTerrainWide(Math.max(0, Math.round((me.half - 0.25) / PATH_CELL)));
      const others = drvOtherVehicles(me), bx = -Math.sin(heading), bz = -Math.cos(heading);
      let ok = true;
      for (let d = me.len * 0.5; d <= me.len * 0.5 + (drvState.rev ? 2.5 : 5) && ok; d += 0.5) {
        const x = p.x + bx * d, z = p.z + bz * d, i = drvCell(x, z);
        if (i < 0 || grid[i]) { ok = false; drvBehind.why = 'ground@' + d.toFixed(1); break; }
        if (others.some(b => drvInBox(b, x, z, me.half * 0.8))) { ok = false; drvBehind.why = 'vehicle'; break; }
        if (typeof worldObstacles !== 'undefined') for (const o of worldObstacles) { if (obstacleProbe(o, x, z).d < me.half * 0.7) { ok = false; drvBehind.why = 'obstacle ' + (o.building || o.kind || ''); break; } }
      }
      drvBehind.ok = ok;
      return ok;
    }
// Cars and people in the lane ahead (the town's moving traffic, js/ambience.js)
function drvMoversAhead(p, heading, me, back) {
      const fx = Math.sin(heading) * (back ? -1 : 1), fz = Math.cos(heading) * (back ? -1 : 1);
      const ahead = me.len * 0.5 + 3.2, side = me.half + 0.9;
      const hit = (x, z) => { const dx = x - p.x, dz = z - p.z, along = dx * fx + dz * fz, across = Math.abs(dx * fz - dz * fx); return along > 0 && along < ahead && across < side; };
      if (typeof ambCar !== 'undefined' && ambCar && ambCar.model && ambCar.model.visible !== false && hit(ambCar.model.position.x, ambCar.model.position.z)) return 'car';
      if (typeof ambPeople !== 'undefined') for (const q of ambPeople) {
        if (!q.route) continue;
        const [a, b] = q.route, x = a[0] + (b[0] - a[0]) * q.u, z = a[1] + (b[1] - a[1]) * q.u;
        if (hit(x, z)) return 'person';
      }
      return null;
    }
// A machine rounds a corner of its route inside it, not over its point: the walker's rule (js/scene.js
// nextPathDirection) ticks a corner off within 0.45 u, or within 2.2 u when the whole next leg is clear, and the next
// leg from Bridge Lane is the length of the rail bridge (168-283 u), never clear in one look. Passing (-80, -94) 0.9 u
// inside, he turned back for the point in 3- and 7-leg turns and gave up (2026-12-15). Near a corner it is ticked off
// once he is level with it along the next leg, or the next 8 u of that leg are clear from where he is.
function drvPassCorner(p, me) {
      if (typeof currentPath === 'undefined' || currentPath.length < 2 || (typeof manState !== 'undefined' && manState.traj)) return false;
      const a = currentPath[0], b = currentPath[1];
      if (Math.hypot(a.x - p.x, a.z - p.z) > Math.max(2.2, me.half + 1.5)) return false;
      const bx = b.x - a.x, bz = b.z - a.z, L = Math.hypot(bx, bz);
      if (L < 1e-6) { currentPath.shift(); return true; }
      const along = ((p.x - a.x) * bx + (p.z - a.z) * bz) / L, look = Math.min(L, 8);
      const qx = a.x + bx / L * look, qz = a.z + bz / L * look;
      if (along >= 0 || (typeof segmentClear === 'function' && segmentClear(p.x, p.z, qx, qz, state.targetPos))) { currentPath.shift(); return true; }
      return false;
    }
// Each movement step: { rev, rateCap, creep, hold } for this vehicle, or null on foot / afloat / aloft
const DRV_BESIDE = 1.2, DRV_BESIDE_BARE = 2;   // (nearer than 2 u no turn is planned: a pickup with its place 1.6 u beside it stood there for good. With a farm tool on, its own shunting sees to it)
function drvBeside(p, me, noSpin = false) {   // (noSpin: a crawler with no room to turn to it)
      return typeof currentPath !== 'undefined' && (noSpin || !me.tracked) && !me.artic && !manPoseGoal && !drvState.articFollow && !drvState.turnSpot && currentPath.length <= 1 && Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z) < (typeof farmToolOn === 'function' && !farmToolOn(state.riding) ? DRV_BESIDE_BARE : DRV_BESIDE);
    }
const DRV_BESIDE_MS = 2500;
function drvBesidePose(p, now) {
      const S = drvState, t = state.targetPos, g = typeof manPoseGoal !== 'undefined' && manPoseGoal, K = S.besidePose;
      if (!g || typeof manConsider !== 'function' || manState.traj || S.turnSpot || (typeof currentPath !== 'undefined' && currentPath.length > 1) || Math.hypot(g.x - t.x, g.z - t.z) > 1) return false;
      if (!K || K.ride !== state.riding || Math.hypot(K.x - p.x, K.z - p.z) > 0.6 || Math.hypot(K.tx - t.x, K.tz - t.z) > 0.1) { S.besidePose = { ride: state.riding, x: p.x, z: p.z, tx: t.x, tz: t.z, at: now, tried: false }; return false; }
      if (K.tried || now - K.at < DRV_BESIDE_MS) return false;
      K.tried = true;
      if (!manConsider({ x: p.x, z: p.z }, [{ x: g.x, z: g.z }], { x: g.x, z: g.z }, true)) return false;
      drvNote('beside-its-place', { d: +Math.hypot(t.x - p.x, t.z - p.z).toFixed(2) });
      return true;
    }
const DRV_SPIN_NEAR = 0.4;
// Has it turned on this spot to the same place already, and came no nearer? Not again and again then
function drvSpunHere(p, dist) {
      const S = drvState, t = state.targetPos, K = S.spun;
      if (K && K.ride === state.riding && Math.hypot(K.tx - t.x, K.tz - t.z) < 0.05 && dist > K.dist - 0.2 && performance.now() - K.at < 60000) return true;
      S.spun = { ride: state.riding, tx: t.x, tz: t.z, dist, at: performance.now() };
      return false;
    }
function drvStep(m, err, p, dist, dt) {
      const me = drvRiding();
      if (!me) { drvState.rev = false; return state.riding && state.ridingMode === 'water' && typeof boatBackStep === 'function' ? boatBackStep(p) : null; }
      if (me.artic) return drvArticStep(m, err, p, dist, dt, me);
      // (a corner just ticked off: `err` is still the turn to it, the next step has the turn to what comes after. The excavator at the
      // edge of the route grid spun to the corner beside it, then on to the next point, planned its way again, and so on for good, BUG-283)
      if (drvPassCorner(p, me) && me.tracked) return { rev: false, rateCap: 0, creep: 0, hold: false };
      const S = drvState, now = performance.now();
      // (held or backing up at the town's edge, js/manoeuvre.js manTownGuard: marked so for the walk's watch, which counted it as stuck)
      if (S.pullOn && S.pullOn.town) S.pullOn = null;
      if (!S.turning && !S.backoff && !S.pullOn && !S.holdSince && typeof manCorner === 'function' && manCorner(p, m.heading, m.speed, me)) return { rev: false, rateCap: 0, creep: 0, hold: false };
      if (!S.holdSince && typeof manTownGuard === 'function') { const g = manTownGuard(p, m.heading, m.speed, me); if (g) { S.turning = false; S.backoff = null; S.pullOn = g.over ? null : { town: true }; return g; } }
      // something moving in the lane ahead: wait (up to 8 s, then plan round it)
      const who = dist > 1 ? drvMoversAhead(p, m.heading, me, S.rev) : null;
      let hold = false;
      if (who) {
        if (!S.holdSince) { S.holdSince = now; drvNote('wait', { for: who }); }
        hold = now - S.holdSince < 8000;
        if (!hold && typeof currentPathKey !== 'undefined') currentPathKey = '';
      } else S.holdSince = 0;
      // (not while it backs off from what held it: a bike with room again after 2.4 u went forward a step, had none, backed a step, for good)
      // a crawler (or nimble two-wheeler like the e-scooter/bicycle) pivots cleanly without awkward 3-point reverse legs
      if ((me.tracked || me.kind === 'scooter' || me.kind === 'bike') && !S.turning && !S.backoff && !S.frontStuck && drvRoom(p.x, p.z, me)) return { rev: false, rateCap: me.tracked ? 0.9 : 2.6, creep: 0, hold };
      // At the spot chosen for turning round: plan again from here (it has room now)
      if (S.turnSpot && Math.hypot(p.x - S.turnSpot.x, p.z - S.turnSpot.z) < 1.6) { S.turnSpot = null; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; drvNote('at-turn-spot'); }
      // A wheeled machine turns no tighter than its turning circle. A big change of direction is a
      // many-point turn: short legs forward and back, each ending before its leading end would leave clear
      // ground (the planner's grid, widened by half its width), turning the same way on every leg.
      let stepOthers = null;
      const getOthers = () => stepOthers || (stepOthers = drvOtherVehicles(me));
      // stopped by the ground ahead: back off one short leg and plan again
      if (S.frontStuck && !S.turning && !S.backoff) { S.backoff = { x: p.x, z: p.z }; S.frontStuck = false; S.backoffs = (S.backoffs || 0) + 1; drvNote('back-off'); }
      if (S.backoff) {
        if (Math.hypot(p.x - S.backoff.x, p.z - S.backoff.z) > 3 || drvLegBlocked(p, m.heading, me, true, getOthers())) { S.backoff = null; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; }
        else return { rev: true, rateCap: 0.05, creep: 0.8, hold };
      }
      // Turning is blocked by something beside it (a building's corner it is rounding), not ahead: straight on past it
      // first, up to DRV_PULL_ON, then the way is planned again from there (drvPullOn below)
      if (S.pullOn) {
        if (S.pullOnRide !== state.riding || Math.hypot(p.x - S.pullOn.x, p.z - S.pullOn.z) > DRV_PULL_ON || drvLegBlocked(p, m.heading, me, false, getOthers())) { S.pullOn = null; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; if (typeof manState !== 'undefined') manState.tried = ''; return { rev: false, rateCap: 0, creep: 0, hold: true }; }
        return { rev: false, rateCap: 0.02, creep: 1.2, hold };
      }
      const big = Math.abs(err) > 0.85;
      // (as good as standing, its place an arm's length beside it and no bay that asks for a heading: that is there. A loop was planned round
      // to it again and again, and the pickup crept and turned on the spot for up to 40 s, BUG-292)
      // (a crawler turns to it on its tracks where its body has the room, and drives on to it. By a ditch, with no room to swing freely, there was no rule for it
      // nearer than 2 u: the excavator crept beside its place, planned the same way every 1.4 s and gave the job up after 80 s, BUG-743)
      if (big && !S.turning && me.tracked && m.speed < 0.5 && dist > DRV_SPIN_NEAR && dist <= 2 && !drvSpunHere(p, dist) && typeof manSpinTo === 'function' && manSpinTo(p, m.heading, m.heading + err, me)) return { rev: false, rateCap: 0, creep: 0, hold: true };
      if (big && !S.turning && m.speed < 0.5 && drvBeside(p, me, Boolean(me.tracked))) {
        drvNote('near-enough', { d: +Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z).toFixed(2), by: null });
        S.nearEnough = { id: state.riding, at: Date.now() }; state.targetPos = { x: p.x, z: p.z };
        return { rev: false, rateCap: 0, creep: 0, hold: true };
      }
      // (beside a place that asks for a heading there is no such end: it crept and planned the same way every 1.4 s, the pickup 0.7 u beside its bay for 75 s after a
      // trip, before it turned round. Into the pose from where it stands then, back and on, looked for once)
      if (big && !S.turning && !me.tracked && m.speed < 0.5 && dist <= DRV_BESIDE_BARE && drvBesidePose(p, now)) return { rev: false, rateCap: 0, creep: 0, hold: true };
      // (a crawler with room to swing its boom round turns where it stands, one track against the other: by legs forward and back, the
      // excavator by the garage hall came at its place from 4 u aside and 25 degrees off, its boom in the hall's corner)
      if (!S.turning && big && dist > 2 && me.tracked && typeof manSpinTo === 'function' && manSpinTo(p, m.heading, m.heading + err, me)) return { rev: false, rateCap: 0, creep: 0, hold: true };
      if (!S.turning && big && dist > 2 && typeof manTurnNow === 'function' && manTurnNow(p)) return { rev: false, rateCap: 0, creep: 0, hold: true };
      if (!S.turning && big && dist > 2) { S.turning = true; S.rev = false; S.legs = 0; S.stuckFlips = 0; S.legPad = DRV_LEG_PAD; S.legFrom = { x: p.x, z: p.z }; S.legHard = null; drvNote('turn-start', { err: +err.toFixed(2) }); }
      if (S.turning) {
        if (Math.abs(err) < 0.45 || dist < 1.5) { S.turning = false; S.rev = false; S.legHard = null; drvNote('turn-done', { legs: S.legs }); }
        else {
          const leg = Math.hypot(p.x - S.legFrom.x, p.z - S.legFrom.z);
          if (leg > 3.2 || drvLegBlocked(p, m.heading, me, S.rev, getOthers()) || drvLegBodyBlocked(p, m.heading, me, S.rev, err, getOthers())) {
            // (blocked both ways where it stands: flipping again would only rock it on the spot)
            S.stuckFlips = leg < 0.3 ? (S.stuckFlips || 0) + 1 : 0;
            S.rev = !S.rev; S.legs++; S.legFrom = { x: p.x, z: p.z };
            drvNote(S.rev ? 'reverse-leg' : 'forward-leg', { leg: +leg.toFixed(1) });
            // (no move either way with the margin, in a tight bay: the bare body, still touching nothing, before giving up)
            if (S.stuckFlips >= 2 && S.legPad > 0) { S.legPad = 0; S.legHard = null; S.stuckFlips = 0; drvNote('leg-margin-off'); }
            if (S.stuckFlips >= 2 && drvPullOn(p, m.heading, me, getOthers())) return { rev: false, rateCap: 0.02, creep: 1.2, hold };
            if (S.legs > 30 || S.stuckFlips >= 2) { S.turning = false; S.rev = false; S.legHard = null; S.gaveTo = m.heading + err; drvNote('turn-gave-up', { legs: S.legs, stuck: S.stuckFlips >= 2 }); if (!drvWayRound(p) && typeof walkGiveUp === 'function') walkGiveUp('no-room-to-turn'); }
          }
        }
      }
      return { rev: !!(S.turning && S.rev), rateCap: Math.max(S.turning ? 0.7 : 0.1, m.speed) / me.turnR, creep: S.turning ? 0.9 : 0, hold: hold || (S.turning && (drvLegBlocked(p, m.heading, me, S.rev, getOthers()) || drvLegBodyBlocked(p, m.heading, me, S.rev, err, getOthers()))) };
    }
// No room to turn into the way ahead (the bike before the passage between two houses, 1.5 u wide, on its way to (-10, 6): it stood there and gave
// up): that place counts as shut for a while and the way is planned round it. DRV_ROUNDS times within two minutes, then it gives up as before
const DRV_ROUNDS = 2, DRV_ROUND_AT = 5;
function drvWayRound(p) {
      const S = drvState, now = performance.now(), q = typeof manAlong === 'function' && typeof currentPath !== 'undefined' ? manAlong(p, currentPath, DRV_ROUND_AT) : null;
      // (not on a bike or a scooter: he gets off and walks the rest. The way round took him from the passage, 15 u from the garden, to the foot of the
      // ferry pier, no nearer by foot: BUG-457)
      const me = typeof drvRiding === 'function' ? drvRiding() : null;
      if (me && (me.kind === 'bike' || me.kind === 'scooter')) return false;
      if (!S.rounds || S.rounds.ride !== state.riding || now - S.rounds.at > 120000) S.rounds = { ride: state.riding, n: 0, at: now };
      if (!q || S.rounds.n >= DRV_ROUNDS) return false;
      S.rounds.n++;
      drvStuckAt(q.x, q.z);
      currentPathKey = ''; if (typeof manState !== 'undefined') manState.tried = '';
      drvNote('way-round', { off: [+q.x.toFixed(1), +q.z.toFixed(1)] });
      return true;
    }
// An articulated rig (a tractor and semi-trailer) is driven forward only: no turns on the spot and no back-and-
// forth legs (reversing a semi-trailer folds it; its short straight reverses are scripted, js/lowloader.js).
// It never turns tighter than its turning circle, so a big change of direction is a wide forward loop. A point
// inside that circle, on the side it would turn toward, can't be reached by turning toward it: it swings the
// other way first. Every step the tractor's front corners and the trailer's corners (A.corners) are checked:
// it stops before any of them would touch ground it can't use or anything solid, and after 8 s held like that
// it gives up and says so (walkGiveUp) rather than folding or clipping.
function drvArticStep(m, err, p, dist, dt, me) {
      const S = drvState, now = performance.now(), A = me.artic;
      drvArticTrail(p, m.heading, me);
      S.rev = false; S.turning = false; S.backoff = null; S.pullOn = null;
      const who = dist > 1 ? drvMoversAhead(p, m.heading, me, false) : null;
      let hold = false;
      if (who) {
        if (!S.holdSince) { S.holdSince = now; drvNote('wait', { for: who }); }
        hold = now - S.holdSince < 8000;
        if (!hold && typeof currentPathKey !== 'undefined') currentPathKey = '';
      } else S.holdSince = 0;
      const R = me.turnR, reach = dist >= 2 * R * Math.abs(Math.sin(err)) - 0.5;
      // (on a planned route, js/lowloader.js articRoute, the points are on curves it can drive: it turns toward
      // them, never the other way, or a moment's lag would send it off round the wrong side)
      // (on such a route its curve itself is what it steers by)
      const steerErr = S.articWay ? drvArticTrack(S.articWay, p, m) : Math.abs(err) > 0.3 && !reach && !S.articFollow ? -Math.sign(err) * Math.PI / 2 : err;
      if (!S.articNoted && Math.abs(steerErr - err) > 1e-9) { S.articNoted = true; drvNote('artic-swing-wide', { err: +err.toFixed(2), dist: +dist.toFixed(1) }); }
      if (Math.abs(steerErr - err) < 1e-9) S.articNoted = false;
      const clip = m.speed > 0.02 || !hold ? drvArticClipped(me, p, m.heading) : null;
      if (clip) {
        if (!S.clipSince) { S.clipSince = now; drvNote('artic-clip', { at: clip }); }
        hold = true;
        if (now - S.clipSince > DRV_ARTIC_HELD_MS && drvArticHeld('clip')) S.clipSince = 0;
        if (now - S.clipSince > 8000 && S.clipSince) { S.clipSince = 0; drvNote('artic-no-room'); if (typeof walkGiveUp === 'function') walkGiveUp('no-room-for-the-rig'); }
      } else S.clipSince = 0;
      return { rev: false, rateCap: m.speed / R, creep: Math.abs(steerErr) > 0.3 && dist > 1.5 ? 0.6 : 0, hold, steerErr };
    }
// The low-loader's own tracks, a pose every DRV_TRAIL.STEP: tractor, and where the trailer's axles stood. Held by something that stands there it
// backs out along them (js/lowloader.js articBackOut): where it has just been there is room, for the trailer too. Before, it only ever went
// forward: a centimetre in at the garage hall's corner it stood there, planned the same way every second and gave up, for good (BUG-545)
const DRV_TRAIL = { STEP: 0.3, LONG: 170 }   /* (as far back as js/lowloader.js ARTIC_TURN looks for a place to turn) */, DRV_ARTIC_HELD_MS = 1500;
function drvArticTrail(p, h, me) {
      const S = drvState, m = me.v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[me.v.id] : null, ax = m && m.userData && m.userData.llAxle;
      if (!ax) return;
      const T = S.articTrail && S.articTrail.id === me.v.id ? S.articTrail : (S.articTrail = Object.assign([], { id: me.v.id })), l = T[T.length - 1], d = l ? Math.hypot(p.x - l.x, p.z - l.z) : Infinity;
      if (l && d < DRV_TRAIL.STEP) return;
      if (l && d > 3) T.length = 0;   // (it was set somewhere else since)
      T.push({ x: p.x, z: p.z, h, ax: ax.x, az: ax.z });
      if (T.length > DRV_TRAIL.LONG / DRV_TRAIL.STEP) T.shift();
    }
// It can't go on ahead. True when the drive under way (js/vehicles.js driveVehicleRun: articSolo) gets it out of there: every wait of it ends now
const DRV_ARTIC_MET = 0.9;   // units
// (at: what it met there. The next way keeps further off that than the last one did, js/lowloader.js articRoom: a street lamp the planner passed by a
// hair and the rig, steering, did not, held the paver's haul at every try, BUG-572)
function drvArticHeld(why, at = null) {
      const S = drvState;
      if (!S.articSolo || S.articSolo !== state.riding) return false;
      if (at && !S.articHeld) (S.articMet = S.articMet || []).push({ x: at[0], z: at[1], r: DRV_ARTIC_MET });
      if (!S.articHeld) { S.articHeld = why; drvNote('artic-held', { by: why }); }
      state.targetPos = { x: state.botPos.x, z: state.botPos.z }; currentPathKey = '';
      return true;
    }
// How far to steer to keep on a planned curve W { pts: [{ x, z, h }] a unit apart, i }: its bend there, how far the heading is off it and how far
// the rig stands beside it. (Only aimed at the next point, 8 to 16 u ahead, it left the curve by 2 u and met the Workshop's corner)
const DRV_TRACK_GAIN = 2.5, DRV_TRACK_REACH = 7;   // (GAIN: js/motion.js turns a vehicle by so much a second for each radian)
function drvArticTrack(W, p, m) {
      const P = W.pts, far = q => (q.x - p.x) ** 2 + (q.z - p.z) ** 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      for (let i = W.i, e = Math.min(P.length - 1, W.i + 12), best = far(P[W.i]); i <= e; i++) if (far(P[i]) < best) { best = far(P[i]); W.i = i; }
      const q = P[W.i], n = P[Math.min(P.length - 1, W.i + 3)], bend = wrap(n.h - q.h) / Math.max(1, Math.hypot(n.x - q.x, n.z - q.z));
      const beside = (p.x - q.x) * Math.cos(q.h) - (p.z - q.z) * Math.sin(q.h);   // (to the side its heading grows toward)
      W.off = Math.max(W.off || 0, Math.abs(beside));
      return bend * m.speed / DRV_TRACK_GAIN + wrap(q.h - m.heading) - Math.atan(beside / DRV_TRACK_REACH);
    }
// The first of the rig's corners (the tractor's front, the trailer's sides and back) that is on ground it can't
// use or inside something solid, as [x, z], or null
function drvArticClipped(me, p, heading) {
      const pts = typeof me.artic.corners === 'function' ? me.artic.corners(me.v, p, heading) : [];
      // (its own parked footprint and the machine on its deck are skipped inside drvSpotBlocked: no list swapped per frame)
      for (const [x, z] of pts) if (drvSpotBlocked(x, z, me, 0.15) && !drvArticLeaves(me, x, z, heading)) return [+x.toFixed(1), +z.toFixed(1)];
      return null;
    }
// A corner by another vehicle that lies behind it, and by nothing else: driving on takes it away from there. (The low-loader had let the excavator down
// behind its trailer in the quarry; that held it, and to get free it backed up, into the excavator)
function drvArticLeaves(me, x, z, heading) {
      if (drvBadGround(x, z)) return false;
      // (its own parked box, there or left over, is none; a parked machine has a box among the obstacles, a little wider than itself)
      const own = o => o.parkedMachine === me.v.id || (me.v.load && o.parkedMachine === me.v.load);
      const on = [...drvOtherVehicles(me).filter(o => drvInBox(o, x, z, 0.15)), ...worldObstacles.filter(o => !own(o) && obstacleProbe(o, x, z).d < 0.15)];
      return on.length > 0 && on.every(o => (o.v || o.parkedMachine) && (x - o.x) * Math.sin(heading) + (z - o.z) * Math.cos(heading) > 0);
    }
// Driven straight on by `far`: its front end stays on clear ground all the way, and there its body touches nothing more
// than it does now (on the way its flank may still brush the margin of what it is passing)
function drvAheadClear(p, heading, me, far, others) {
      const S = drvState, at = d => ({ x: p.x + Math.sin(heading) * d, z: p.z + Math.cos(heading) * d }), hits = q => manPoseHits(q.x, q.z, heading, me, S.legHard, others, S.legFpRaw);
      for (let d = 0; d <= far; d += 0.5) if (drvLegBlocked(at(d), heading, me, false, others)) return false;
      return hits(at(far)) <= hits(p);
    }
// No turn either way where it stands but clear ahead: it drives straight on a little and turns there. Before, a pickup
// coming down the east road stopped at the Workshop's corner with an empty road in front of it ('turn-gave-up' at
// (63.4, 0.7), BUG-94). At most DRV_PULL_ONS times a ride, then it gives up as before.
const DRV_PULL_ON = 3.5, DRV_PULL_ONS = 3;
function drvPullOn(p, heading, me, others) {
      const S = drvState;
      if (S.pullOnRide !== state.riding) { S.pullOnRide = state.riding; S.pullOns = 0; }
      if (S.pullOns >= DRV_PULL_ONS) return false;
      if (typeof manPoseHits !== 'function' || !S.legHard || !S.legFpRaw) return false;
      if (!drvAheadClear(p, heading, me, 2, others)) return false;
      S.pullOns++; S.pullOn = { x: p.x, z: p.z }; S.turning = false; S.rev = false; S.stuckFlips = 0; S.legHard = null;
      drvNote('pull-on', { n: S.pullOns });
      return true;
    }
// The leading end (front, or back when reversing) within half a metre of leaving clear ground
function drvLegBlocked(p, heading, me, rev, others) {
      const offGrid = typeof pathOffGrid === 'function' && pathOffGrid(p);
      const grid = drvBuf.room;
      if (!offGrid && !grid) return false;
      const s = rev ? -1 : 1, d = me.len * 0.5 + 0.5, fx = Math.sin(heading) * s, fz = Math.cos(heading) * s;
      if (!offGrid) {
        const i = drvCell(p.x + fx * d, p.z + fz * d);
        if (i < 0 || grid[i] === 1) return true;
      }
      // ...and its leading corners, against the ground itself, other machines and buildings
      const list = others || drvOtherVehicles(me);
      if (offGrid) {
        const lx = p.x + fx * d, lz = p.z + fz * d;
        if (drvOffGridGrade(lx, lz) || list.some(b => drvInBox(b, lx, lz, me.half * 0.5))) return true;
        if (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => obstacleProbe(o, lx, lz).d < me.half * 0.5)) return true;
      }
      for (const side of [-1, 1]) {
        const x = p.x + fx * (d - 0.3) + fz * side * me.half, z = p.z + fz * (d - 0.3) - fx * side * me.half;
        if ((offGrid ? drvOffGridGrade(x, z) : drvBadGround(x, z)) || list.some(b => drvInBox(b, x, z, 0.3))) return true;
        if (typeof worldObstacles !== 'undefined' && worldObstacles.some(o => (offGrid || o.building) && obstacleProbe(o, x, z).d < 0.3)) return true;
      }
      return false;
    }
// A turning leg's next bit of movement (DRV_LEG_LOOK along the arc it is driving) would bring any part of its body,
// not only the leading end, within DRV_LEG_PAD of ground it can't use, anything solid or another machine (the
// sides swing out on a many-point turn: a pickup's flank clipped a parked trailer in the yard). Starting already
// that close, it may move so long as it touches no more than it does now. Checked with the manoeuvre planner's
// footprint (js/manoeuvre.js); the hard grid is kept for the turn. Blocked both ways with the margin, it drops to
// the bare body (drvStep) before it gives up.
const DRV_LEG_PAD = 0.4, DRV_LEG_LOOK = 0.6;   // (0.25 m margin, looking 0.4 m on)
function drvLegBodyBlocked(p, heading, me, rev, err, others) {
      if (typeof manPoseHits !== 'function' || typeof manHardGrid !== 'function' || (typeof pathOffGrid === 'function' && pathOffGrid(p))) return false;
      const S = drvState;
      if (!S.legHard || S.legHardFor !== me.v.id) {
        S.legHard = manHardGrid(state.targetPos, p, me); S.legHardFor = me.v.id;
        const pad = S.legPad === undefined ? DRV_LEG_PAD : S.legPad;
        S.legFp = manFootprint({ len: me.len + 2 * pad, half: me.half + pad, cx: me.cx });
        S.legFpRaw = manFootprint(me);
      }
      const list = others || drvOtherVehicles(me), d = rev ? -DRV_LEG_LOOK : DRV_LEG_LOOK;
      const h1 = heading + Math.sign(err) * DRV_LEG_LOOK / me.turnR, hm = (heading + h1) / 2;
      const now = manPoseHits(p.x, p.z, heading, me, S.legHard, list, S.legFp);
      const nx = p.x + Math.sin(hm) * d, nz = p.z + Math.cos(hm) * d, next = manPoseHits(nx, nz, h1, me, S.legHard, list, S.legFp);
      // (a long machine's side: no further over the town's edge than it is, BUG-128)
      if (me.len >= MAN_CORNER_LEN && typeof TOWN_NO_VEHICLES !== 'undefined' && manTownDepth(nx, nz, h1, me, S.legFpRaw) > manTownDepth(p.x, p.z, heading, me, S.legFpRaw) + 0.005) return true;
      // (already inside the margin: never on into contact with the bare body)
      return next > 0 && (now === 0 || next > now || manPoseHits(nx, nz, h1, me, S.legHard, list, S.legFpRaw) > 0);
    }
// Where its front was stopped (a slope edge, a wall) this ride: the planner keeps the next routes off that spot for
// a minute (DRV_STUCK_R round it), so backing off and planning again does not lead straight back to it; stopped at
// the same spot DRV_STUCK_MAX times, it gives up and says so (walkGiveUp) instead of rocking there for ever.
const DRV_STUCK_R = 1.6, DRV_STUCK_MAX = 3, DRV_STUCK_MS = 60000;
function drvStuckAt(x, z) {
      const S = drvState, now = performance.now();
      if (!S.stuck || S.stuckRide !== state.riding) { S.stuck = []; S.stuckRide = state.riding; }
      S.stuck = S.stuck.filter(q => now - q.at < (q.ms || DRV_STUCK_MS));
      let q = S.stuck.find(o => Math.hypot(o.x - x, o.z - z) < DRV_STUCK_R);
      // (one stop is many movement steps: counted again only after a back-off since the last count)
      if (q) { if (q.backoffs !== S.backoffs) { q.n++; q.backoffs = S.backoffs; q.at = now; } }
      else { q = { x, z, n: 1, at: now, backoffs: S.backoffs }; S.stuck.push(q); }
      if (q.n >= DRV_STUCK_MAX && !q.gaveUp) { q.gaveUp = true; drvNote('stuck-gave-up', { at: [+x.toFixed(1), +z.toFixed(1)] }); if (typeof walkGiveUp === 'function') walkGiveUp('stuck-at-edge'); }
    }
function drvStuckSpots() {
      const S = drvState, now = performance.now();
      return S.stuck && S.stuckRide === state.riding ? S.stuck.filter(q => now - q.at < (q.ms || DRV_STUCK_MS)) : [];
    }
const DRV_STUCK_LETS = 2;
function drvStuckLet() {
      const S = drvState, now = performance.now(), L = S.stuckLet && S.stuckLet.ride === state.riding && now - S.stuckLet.at < DRV_STUCK_MS ? S.stuckLet : (S.stuckLet = { ride: state.riding, n: 0, at: now });
      if (L.n >= DRV_STUCK_LETS || !drvStuckSpots().length) return false;
      L.n++; L.at = now; S.stuck = [];
      drvNote('stuck-let', { n: L.n });
      return true;
    }
// Would this piece of movement put its leading end onto ground it must not drive on? (It may always
// move off such ground: only a step from good ground onto bad is refused.)
function drvBlockedMove(p, nx, nz, sx, sz) {
      const me = drvRiding();
      if (!me) return false;
      // (an articulated rig's nose is at its tractor, not half the whole rig's length ahead: it stopped 6 u before the fuel depot, beside its way)
      const lead = me.artic ? (me.cx || 0) + me.len / 2 : me.len * 0.48, px = sz, pz = -sx;
      // (the buildings its nose could reach, looked for once for the three points)
      const fx = nx + sx * lead, fz = nz + sz * lead, near = typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function' ? worldObstacles.filter(o => {
        if (!o.building) return false;
        const r = (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0) + me.half * 0.5 + 1;
        return Math.abs(o.x - fx) < r && Math.abs(o.z - fz) < r;
      }) : [];
      for (const s of [-1, 0, 1]) {
        const ox = px * s * me.half * 0.5, oz = pz * s * me.half * 0.5;
        const wx0 = p.x + sx * lead + ox, wz0 = p.z + sz * lead + oz;
        const wx1 = nx + sx * lead + ox, wz1 = nz + sz * lead + oz;
        const was = drvBadGround(wx0, wz0);
        const will = drvBadGround(wx1, wz1);
        if (will && !was) {
          const now = performance.now();
          drvState.frontStuck = true; drvStuckAt(wx1, wz1);
          if (now - drvState.lastStop > 1500) { drvState.lastStop = now; drvNote('stop-slope', { at: [nx, nz].map(n => +n.toFixed(1)) }); drvArticHeld('slope'); }
          return true;
        }
        if (near.length) {
          const hit = near.some(o => obstacleProbe(o, wx1, wz1).d < 0.3 && obstacleProbe(o, wx0, wz0).d >= 0.3);
          if (hit) {
            const now = performance.now();
            drvState.frontStuck = true; drvStuckAt(wx1, wz1);
            if (now - drvState.lastStop > 1500) { drvState.lastStop = now; drvNote('stop-building', { at: [nx, nz].map(n => +n.toFixed(1)) }); }
            return true;
          }
        }
      }
      return false;
    }

// --- For map streaming (owner: load the world in pieces as he goes) ----------------------------------------
// vehicleMotionHint(): the vehicle or aircraft he is in: where it is, its velocity (units/s, smoothed) and
// the route still ahead as points ({x, z}); null when he is not riding. Read from gameplay state only
// (planned path, manoeuvre, flight plan or target), never from anything drawn.
const drvMotion = { x: 0, z: 0, vx: 0, vz: 0, t: 0, id: null };
function drvMotionFrame() {
      if (!state.riding) { drvMotion.id = null; return; }
      const now = performance.now() / 1000, p = state.botPos;
      if (drvMotion.id !== state.riding || !drvMotion.t) Object.assign(drvMotion, { x: p.x, z: p.z, vx: 0, vz: 0, t: now, id: state.riding });
      const dt = now - drvMotion.t;
      if (dt < 0.05) return;
      const k = Math.min(1, dt * 3);
      drvMotion.vx += ((p.x - drvMotion.x) / dt - drvMotion.vx) * k;
      drvMotion.vz += ((p.z - drvMotion.z) / dt - drvMotion.vz) * k;
      Object.assign(drvMotion, { x: p.x, z: p.z, t: now });
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(drvMotionFrame);
function vehicleMotionHint() {
      if (!state.riding || !state.botPos) return null;
      const p = state.botPos, route = [];
      const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[state.riding];
      const f = m && m.userData.flight;
      if (f && f.plan) {
        // the airplane: its planned line from here on, every 10 units
        for (let s = f.s; s <= f.plan.sEnd; s += 10) route.push({ x: +planeSample(f.plan, f.plan.X, s).toFixed(1), z: +planeSample(f.plan, f.plan.Z, s).toFixed(1) });
      } else if (typeof manState !== 'undefined' && manState.traj) {
        for (let i = manState.i; i < manState.traj.length; i += 3) route.push({ x: +manState.traj[i].x.toFixed(1), z: +manState.traj[i].z.toFixed(1) });
      } else if ((state.ridingMode === 'land' || state.ridingMode === 'snow') && typeof currentPath !== 'undefined' && currentPath.length) {
        currentPath.forEach(q => route.push({ x: +q.x.toFixed(1), z: +q.z.toFixed(1) }));
      }
      if (state.targetPos && !route.length) route.push({ x: +state.targetPos.x.toFixed(1), z: +state.targetPos.z.toFixed(1) });
      const vx = drvMotion.id === state.riding ? drvMotion.vx : 0, vz = drvMotion.id === state.riding ? drvMotion.vz : 0;
      return { x: +p.x.toFixed(2), z: +p.z.toFixed(2), vx: +vx.toFixed(2), vz: +vz.toFixed(2), speed: +Math.hypot(vx, vz).toFixed(2), mode: state.ridingMode, route };
    }
