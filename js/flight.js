// Kelo-bot-1 — js/flight.js
// Loaded after manoeuvre.js. Flying without going through things (owner, 2026-12-01: "fix the airplane
// flying through the shop, and he always flies the same course, allow him to fly anywhere he wants on the
// map just not through stuff or into the water and doesn't land on top of other things").
//   - flyTopAt(x, z): the highest thing drawn there (buildings, trees, cranes, the ground; never lower than
//     the lake), from a ray straight down, cached on a 2-unit grid and dropped when the world changes.
//   - The airplane (planeCircuitFor, js/assembly.js) now flies a new course every time: off the strip as
//     before, a tour of places picked from flySights() (FLY_SIGHTS_DEFAULT, or the SITE data) and anywhere on the map (FLY_BOUNDS), and home on a
//     long straight-in final over the lake. Under the whole route the floor it follows is raised to the
//     top of whatever stands under the fuselage and both wing tips plus FLY_CLEAR, with climbs and
//     descents no steeper than FLY_GRADE, so it climbs over the workshop hangar instead of through it.
//   - Before it commits to the landing it looks at the strip: a vehicle, a person or anything else on it
//     and it goes round (one more loop out over the lake) and looks again.

// How far above the highest thing under it each aircraft stays (units)
const FLY_CLEAR = { plane: 5, helicopter: 4, balloon: 5 };
// The steepest climb or descent of the airplane's floor (rise per unit flown)
const FLY_GRADE = 0.3;
// Where he may fly: the whole map (js/agent.js) and a margin over the lake
// (with the 2026 map's site data, the extent of every site in it, so tours reach the whole new map)
let flyBoundsCache = null;
const FLY_BOUNDS = () => {
      const b = { x0: WORLD_MIN_X + 6, x1: WORLD_MAX_X - 4, z0: WORLD_MIN_Z + 6, z1: WORLD_MAX_Z + 30 };
      if (typeof SITE === 'undefined' || !SITE || !SITE.valley) return b;
      if (flyBoundsCache) return flyBoundsCache;
      // (SITE.valley: "the playable valley, what the explore camera, the Map tab and flights cover")
      const V = SITE.valley;
      return (flyBoundsCache = { x0: V.minX + 10, x1: V.maxX - 10, z0: V.minZ + 10, z1: V.maxZ });
    };
// Every site in SITE with a place: a point (x, z) or a rectangle (minX..maxX, minZ..maxZ), as its centre
function flySiteCentres() {
      const out = [], seen = new Set();
      const walk = (o, name, depth) => {
        if (!o || typeof o !== 'object' || depth > 3 || seen.has(o)) return;
        seen.add(o);
        if (Number.isFinite(o.x) && Number.isFinite(o.z)) out.push({ name: o.name || o.id || name, x: o.x, z: o.z });
        else if (Number.isFinite(o.minX) && Number.isFinite(o.maxX) && Number.isFinite(o.minZ) && Number.isFinite(o.maxZ)) out.push({ name: o.name || o.id || name, x: (o.minX + o.maxX) / 2, z: (o.minZ + o.maxZ) / 2 });
        if (Array.isArray(o)) o.forEach((c, i) => walk(c, name + ' ' + i, depth + 1));
        else for (const [k, c] of Object.entries(o)) if (c && typeof c === 'object' && !Array.isArray(c.pts)) walk(c, k, depth + 1);
      };
      // (the named sites themselves, one level down: not the map's extent, the terrain or furniture)
      for (const [k, c] of Object.entries(SITE)) if (!['valley', 'far', 'lake', 'terrain', 'layout', 'flats', 'roads', 'rail'].includes(k) && c && typeof c === 'object' && !Array.isArray(c)) walk(c, k, 2);
      return out.filter(c => Math.abs(c.x) < 2000 && Math.abs(c.z) < 2000);
    }
// Places worth flying over (data: each a name and a point or a function giving one); the tour mixes these
// with random points anywhere inside FLY_BOUNDS
// (with the 2026 map's site data, js/sitedata.js SITE, its named sites are the sights instead)
const FLY_SIGHTS_DEFAULT = [
  { name: 'the pass', at: () => ({ x: 63, z: -50 }) },
  { name: 'the north yard', at: () => ({ x: 60, z: -128 }) },
  { name: 'the town', at: () => ({ x: -10, z: -4 }) },
  { name: 'the west hills', at: () => ({ x: -45, z: -60 }) },
  { name: 'the runway field', at: () => ({ x: 30, z: -162 }) }
];

// --- What stands where ------------------------------------------------------------------------------
const FLY_CELL = 2;
const flyTops = new Map();
let flyTopsKey = '', flySolidList = null, flyBins = new Map(), flyBig = [], flyBoxes = new Map();
const FLY_BIN = 16;
function flyWorldKey() {
      return `${typeof obstacleVersion !== 'undefined' ? obstacleVersion : 0}|${(state.worldEdits || []).length}|${scene ? scene.children.length : 0}`;
    }
function flySolids() {
      const key = flyWorldKey();
      if (key !== flyTopsKey) { flyTopsKey = key; flyTops.clear(); flySolidList = null; }
      if (flySolidList) return flySolidList;
      const skip = new Set(), mark = o => o && o.traverse(c => skip.add(c));
      if (typeof keloGroup !== 'undefined') mark(keloGroup);
      if (typeof vehicleMeshes !== 'undefined') Object.values(vehicleMeshes).forEach(mark);
      const list = [];
      scene.traverse(o => {
        if (!(o.isMesh && o.visible) || skip.has(o) || o === terrainGroundMesh) return;
        if (/sky|cloud|water|lake|fog|grass|tuft|flower|shadow|contact|mist|air|smoke|pollen/i.test(o.name || '')) return;
        if (o.material && o.material.transparent && o.material.opacity < 0.35) return;
        list.push(o);
      });
      // (an index: each mesh's box from above, binned on a FLY_BIN grid, so a ray straight down only tests
      // the few meshes whose box covers its spot; huge ones, like a merged chunk, go in a short list of their own)
      // Instanced things (trees and the like) go in per instance as plain boxes, no ray at all (flyBoxes). A
      // huge single mesh is ground, water, roads or sky (the far lands are 240 000 triangles): left out, the
      // ground's own height comes from getAnalyticalGroundHeight.
      flyBins = new Map(); flyBig = []; flyBoxes = new Map();
      const box = new THREE.Box3(), ib = new THREE.Box3(), mat = new THREE.Matrix4();
      const binAdd = (map, x0, x1, z0, z1, item) => {
        for (let i = Math.floor(x0 / FLY_BIN); i <= Math.floor(x1 / FLY_BIN); i++) for (let j = Math.floor(z0 / FLY_BIN); j <= Math.floor(z1 / FLY_BIN); j++) { const k = i * 100003 + j; let b = map.get(k); if (!b) map.set(k, b = []); b.push(item); }
      };
      for (const o of list) {
        if (o.isInstancedMesh) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          o.updateMatrixWorld(true);
          for (let n = 0; n < o.count; n++) {
            o.getMatrixAt(n, mat); mat.premultiply(o.matrixWorld);
            ib.copy(o.geometry.boundingBox).applyMatrix4(mat);
            // (grass, flowers, small stones: under 1.5 units tall they are no obstacle to fly over or set down on)
            if (ib.isEmpty() || ib.max.x - ib.min.x > 60 || ib.max.z - ib.min.z > 60 || ib.max.y - ib.min.y < 1.5) continue;
            binAdd(flyBoxes, ib.min.x, ib.max.x, ib.min.z, ib.max.z, { x0: ib.min.x, x1: ib.max.x, z0: ib.min.z, z1: ib.max.z, top: ib.max.y });
          }
          continue;
        }
        box.setFromObject(o);
        if (box.isEmpty()) continue;
        const nx = Math.floor(box.max.x / FLY_BIN) - Math.floor(box.min.x / FLY_BIN) + 1, nz = Math.floor(box.max.z / FLY_BIN) - Math.floor(box.min.z / FLY_BIN) + 1;
        if (nx * nz > 64) { flyBig.push(o); continue; }
        binAdd(flyBins, box.min.x, box.max.x, box.min.z, box.max.z, o);
      }
      return (flySolidList = list);
    }
// A vehicle (any, parked or flying: they are added inside a group, so the list above can be older than
// them) or Kelo himself: never an obstacle for the flight
let flyMovers = null, flyMoversAt = 0;
function flyIsMover(o) {
      const now = performance.now();
      if (!flyMovers || now - flyMoversAt > 500) { flyMovers = new Set(typeof vehicleMeshes !== 'undefined' ? Object.values(vehicleMeshes) : []); flyMoversAt = now; }
      const inSet = set => { for (let q = o; q; q = q.parent) if (set.has(q) || (typeof keloGroup !== 'undefined' && q === keloGroup)) return true; return false; };
      if (inSet(flyMovers)) return true;
      // (not in the list: it may be a vehicle drawn since the list was made, a new one just bought or one
      // rebuilt; look again with a fresh list before counting it as something to fly over)
      if (now - flyMoversAt > 0) { flyMovers = new Set(typeof vehicleMeshes !== 'undefined' ? Object.values(vehicleMeshes) : []); flyMoversAt = now; return inSet(flyMovers); }
      return false;
    }
const flyRay = typeof THREE !== 'undefined' ? new THREE.Raycaster() : null;
const flyDown = typeof THREE !== 'undefined' ? new THREE.Vector3(0, -1, 0) : null;
const flyFrom = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
function flyTopAt(x, z) {
      const solids = flySolids();
      const cx = Math.round(x / FLY_CELL), cz = Math.round(z / FLY_CELL), key = cx * 100003 + cz;
      let t = flyTops.get(key);
      if (t !== undefined) return t;
      const X = cx * FLY_CELL, Z = cz * FLY_CELL;
      t = Math.max(getAnalyticalGroundHeight(X, Z), WATER_LEVEL);
      // (the cell's middle and its four corners: a thin mast or a roof edge is not missed)
      for (const [dx, dz] of [[0, 0], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]]) {
        flyRay.set(flyFrom.set(X + dx, 160, Z + dz), flyDown); flyRay.far = 260;
        const bk = Math.floor((X + dx) / FLY_BIN) * 100003 + Math.floor((Z + dz) / FLY_BIN);
        for (const b of flyBoxes.get(bk) || []) if (X + dx >= b.x0 && X + dx <= b.x1 && Z + dz >= b.z0 && Z + dz <= b.z1 && b.top > t) t = b.top;
        // (flyBig, the ground/water/sky-sized meshes, is not cast against)
        const cand = flyBins.get(bk);
        if (!cand || !cand.length) continue;
        const hit = flyRay.intersectObjects(cand, false).find(h => !flyIsMover(h.object));
        if (hit && hit.point.y > t) t = hit.point.y;
      }
      flyTops.set(key, t);
      return t;
    }

// --- The airplane's course -----------------------------------------------------------------------------
// A tour for this flight: one to three places, at least one well away from the strip
function flySights() {
      if (typeof SITE !== 'undefined' && SITE && typeof SITE === 'object') {
        const out = flySiteCentres().map(c => ({ name: String(c.name).replace(/[_-]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), at: () => ({ x: c.x, z: c.z }) }));
        if (out.length) return out;
      }
      return FLY_SIGHTS_DEFAULT;
    }
function flyPickTour(start) {
      const B = FLY_BOUNDS(), n = 1 + Math.floor(Math.random() * 3), out = [];
      const sights = flySights().map(s => ({ name: s.name, ...s.at() })).filter(p => p.x > B.x0 && p.x < B.x1 && p.z > B.z0 && p.z < B.z1);
      for (let i = 0; i < n; i++) {
        let p;
        if (sights.length && Math.random() < 0.5) p = sights.splice(Math.floor(Math.random() * sights.length), 1)[0];
        else p = { name: 'somewhere new', x: B.x0 + Math.random() * (B.x1 - B.x0), z: B.z0 + Math.random() * (B.z1 - B.z0) };
        out.push(p);
      }
      if (!out.some(p => Math.hypot(p.x - start.x, p.z - start.z) > 60)) out.push({ name: 'the far end of the map', x: start.x > (B.x0 + B.x1) / 2 ? B.x0 + 10 : B.x1 - 10, z: B.z0 + 20 });
      return out;
    }
// The corners of this flight in strip coordinates ([a along the strip, b across it to the west]): climb out
// along the strip, the tour, a base turn over the lake and a straight-in final (glide 0.25 from cruise
// needs ~52 units, so the final starts 64 out)
const FLY_FINAL = 64;
function flyCorners(start, u, tour) {
      const w = { x: -u.z, z: u.x }, toStrip = p => { const dx = p.x - start.x, dz = p.z - start.z; return [dx * u.x + dz * u.z, dx * w.x + dz * w.z]; };
      const pts = [[0, 0], [30, 0], [42, 0], ...tour.map(toStrip)];
      pts.push([FLY_FINAL, 0]);   // (round on to the final on one curve, js/assembly.js planeLinePoints)
      return pts;
    }
// The floor raised over everything under the fuselage and the wing tips (plus FLY_CLEAR), then limited to
// FLY_GRADE both ways so the climb starts early and the descent never drops onto a roof
// (side: how far out beside the wing tips it looks too)
function flyRaiseFloor(plan, half, clear, side = 0) {
      const n = plan.X.length, need = new Float32Array(n), across = [0, half * 0.5, -half * 0.5, half, -half];
      for (let o = half + 3; o <= half + side; o += 3) across.push(o, -o);
      for (let i = 0; i < n; i++) {
        const j = Math.min(n - 1, i + 1), k = Math.max(0, i - 1), hx = plan.X[j] - plan.X[k], hz = plan.Z[j] - plan.Z[k], L = Math.hypot(hx, hz) || 1, wx = -hz / L, wz = hx / L;
        let top = -Infinity;
        for (const o of across) top = Math.max(top, flyTopAt(plan.X[i] + wx * o, plan.Z[i] + wz * o));
        need[i] = top;
      }
      plan.top = need;
      const s = i => i * plan.STEP, cruise = (plan.F || PLANE_FLIGHT).cruise;
      // (only where it flies: on the wheels and in the last of the flare it is on the strip itself)
      for (let i = 0; i < n; i++) {
        const alt = planeAltAt(plan, s(i));
        if (alt < 1.5) continue;
        if (side && need[i] < Math.max(plan.G[i], WATER_LEVEL) + 0.6) continue;   // (nothing stands there: it climbs from the strip as steadily as it flies)
        plan.B[i] = Math.max(plan.B[i], need[i] + clear - Math.min(alt, cruise));
      }
      const d = FLY_GRADE * plan.STEP;
      for (let i = n - 2; i >= 0; i--) plan.B[i] = Math.max(plan.B[i], plan.B[i + 1] - d);
      for (let i = 1; i < n; i++) plan.B[i] = Math.max(plan.B[i], plan.B[i - 1] - d);
      // (the floor is never under the ground or the water)
      for (let i = 0; i < n; i++) plan.B[i] = Math.max(plan.B[i], Math.max(plan.G[i], WATER_LEVEL));
      return plan;
    }
// Anything on the landing strip: a vehicle, a person (the town folk), an obstacle
function flyStripClear(start, u, half, F = PLANE_FLIGHT) {
      const len = F.stopAt + F.rollout + 26, w = { x: -u.z, z: u.x };
      const onStrip = (x, z) => { const dx = x - start.x, dz = z - start.z, a = dx * u.x + dz * u.z, b = dx * w.x + dz * w.z; return a > -1 && a < len && Math.abs(b) < half + 1; };
      const plane = typeof builtAirplane === 'function' && builtAirplane();
      const pid = plane && plane.v ? plane.v.id : null;
      const v = (state.vehicles || []).find(o => o.id !== pid && o.id !== state.riding && onStrip(o.x, o.z));
      if (v) return { clear: false, why: v.name };
      if (flyPeople().some(([x, z]) => onStrip(x, z))) return { clear: false, why: 'someone walking' };
      return { clear: true };
    }

// The heights along a planned line, found a few milliseconds a frame (the first look at new ground casts rays;
// on a big map that would hold one frame for seconds), before the plan that needs them
async function flyPrewarm(points, half, budgetMs = (typeof window !== "undefined" && window.FLY_PREWARM_MS) || 6) {
      flySolids();
      let t0 = performance.now(), n = 0;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i], L = Math.hypot(b.x - a.x, b.z - a.z), hx = (b.x - a.x) / (L || 1), hz = (b.z - a.z) / (L || 1);
        for (let d = 0; d <= L; d += FLY_CELL) {
          for (let o = -half; o <= half; o += FLY_CELL) { flyTopAt(a.x + hx * d - hz * o, a.z + hz * d + hx * o); n++; }
          if (performance.now() - t0 > budgetMs) { await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 16))); t0 = performance.now(); }
        }
      }
      return n;
    }
// The airplane: its tour picked and the ground under it looked at before he climbs in (flyPlaneCircuit plans
// with that tour)
let flyNextTour = null;
if (typeof flyPlaneCircuit === 'function') {
  const flyBaseFlyCircuit = flyPlaneCircuit;
  flyPlaneCircuit = async function (v, start, u) {
      const tour = flyPickTour(start), w = { x: -u.z, z: u.x }, at = ([a, b]) => ({ x: start.x + u.x * a + w.x * b, z: start.z + u.z * a + w.z * b });
      const t0 = performance.now(), half = (typeof buildFootprint === 'function' ? buildFootprint('ultralight').width : 16) / 2;
      const field = typeof planeFieldFor === 'function' && planeFieldFor(start), way = field ? planeFieldPlan(field, start, tour) : null;
      const cells = await flyPrewarm(way ? way.X.map((x, i) => ({ x, z: way.Z[i] })).filter((q, i) => i % 4 === 0 && planeAltAt(way, i * way.STEP) > 1) : flyCorners(start, u, tour).map(at), half + FLY_CELL + (way ? way.F.side : 0));
      flyNote('prewarm', { cells, ms: Math.round(performance.now() - t0) });
      flyNextTour = tour;
      return flyBaseFlyCircuit(v, start, u);
    };
}
if (typeof planeCircuitFor === 'function') {
  const flyBaseCircuit = planeCircuitFor;
  // (PLANE_FLIGHT.corners is what the base planner reads: swapped for this flight's corners while it plans)
  planeCircuitFor = function (start, u, tour) {
      const F = PLANE_FLIGHT, keep = F.corners;
      const half = (typeof buildFootprint === 'function' ? buildFootprint('ultralight').width : 16) / 2;
      tour = tour || flyNextTour || flyPickTour(start); flyNextTour = null;
      F.corners = flyCorners(start, u, tour);
      const tPlan = performance.now(), field = typeof planeFieldFor === 'function' && planeFieldFor(start);
      if (field) {
        F.corners = keep;
        const way = planeFieldPlan(field, start, tour); flyRaiseFloor(way, half, way.F.clear, way.F.side); way.half = half;
        flyNote('plan', { tour: tour.map(p => p.name), len: Math.round(way.sEnd), maxTop: +Math.max(...way.top).toFixed(1), ms: Math.round(performance.now() - tPlan) });
        return way;
      }
      let plan;
      try { plan = flyBaseCircuit(start, u); } finally { F.corners = keep; }
      flyRaiseFloor(plan, half, FLY_CLEAR.plane);
      plan.tour = tour; plan.start = start; plan.u = u; plan.half = half;
      flyNote('plan', { tour: tour.map(p => p.name), len: Math.round(plan.sEnd), maxTop: +Math.max(...plan.top).toFixed(1), ms: Math.round(performance.now() - tPlan) });
      return plan;
    };
}

// Going round: on the approach, a strip that is not clear sends it out over the lake on one more loop
// (the plan is lengthened from the approach on, flown at circuit height, and looked at again next time)
if (typeof planeFlightAdvance === 'function') {
  const flyBaseAdvance = planeFlightAdvance;
  planeFlightAdvance = function (f, dt) {
      const plan = f.plan;
      const last = plan && planeFinalLen(plan.F || PLANE_FLIGHT);
      if (plan && plan.start && !f.done && !f.goneRound && plan.sTouch - f.s < last + 9.5 && plan.sTouch - f.s > last - 0.5) {
        const c = flyStripClear(plan.start, plan.u, plan.half, plan.F);
        if (!c.clear) {
          f.goneRound = true;
          state.speechBubble = `Going around: ${c.why} on the strip.`;
          flyNote('go-around', { why: c.why });
          // one more loop, from where it is and the way it heads: out over the lake, round, and in again. The way
          // flown so far stays, so it is at the same place on the new line. (The new line began at the strip and it
          // went to the nearest point of it, facing another way.)
          const at = ([a, b]) => ({ x: plan.start.x + plan.u.x * a - plan.u.z * b, z: plan.start.z + plan.u.z * a + plan.u.x * b });
          const i = Math.floor(f.s / plan.STEP), flown = Array.from({ length: i + 1 }, (_, k) => ({ x: plan.X[k], z: plan.Z[k] }));
          if (plan.field) { f.plan = planeFieldPlan(plan.field, plan.start, plan.tour, { flown, heading: f.heading, sRoll: plan.sRoll }); f.plan.half = plan.half; flyRaiseFloor(f.plan, plan.half, plan.F.clear, plan.F.side); return flyBaseAdvance(f, dt); }
          const line = planeLinePoints(flown[i], f.heading, [at([90, -30]), at([FLY_FINAL, 0]), at([PLANE_FLIGHT.stopAt, 0])]);
          const fresh = flyRaiseFloor(planeFromLine([...flown, ...line.slice(1)]), plan.half, FLY_CLEAR.plane);
          f.plan = Object.assign(fresh, { tour: plan.tour, start: plan.start, u: plan.u, half: plan.half });
        }
      }
      return flyBaseAdvance(f, dt);
    };
}

// The lake (as js/trips.js has it: south of the shore line and under the water level; parts of the town lie
// lower than the water level but are dry land)
function flyWet(x, z) {
      const shoreZ = typeof SITE !== 'undefined' && SITE && SITE.lake && Number.isFinite(SITE.lake.shoreZ) ? SITE.lake.shoreZ : 7.5;
      return z > shoreZ && getAnalyticalGroundHeight(x, z) < WATER_LEVEL - 0.05;
    }

// Where the townspeople are (js/ambience.js: a route and how far along it)
function flyPeople() {
      if (typeof ambPeople === 'undefined') return [];
      return ambPeople.filter(q => q.route).map(q => { const [a, b] = q.route; return [a[0] + (b[0] - a[0]) * q.u, a[1] + (b[1] - a[1]) * q.u]; });
    }

// --- Helicopter and balloon ----------------------------------------------------------------------------
// They fly straight to where they are going (js/scene.js nextPathDirection). Their height now follows
// one flight level per leg (below), over whatever stands under the whole way, the rotor disc or envelope wide:
// never less than the cruise height, and FLY_CLEAR over the highest top. Forward flight waits while it is
// still too low for what is just ahead (it climbs first).
// Rotor disc / envelope radius (units), and the steepest ground each may set down on
const FLY_RADIUS = { helicopter: 5.4, balloon: 3.6 };   // (fallbacks: flyRadiusOf measures the model)
const FLY_SLOPE = { helicopter: 0.18, balloon: 0.25 };
function flyKindOf(v) {
      const t = v && vehicleTypeFor(v.name);
      if (!t || t.mode !== 'air') return null;
      return t.kind === 'plane' ? 'plane' : /balloon/i.test(v.name) ? 'balloon' : 'helicopter';
    }
// Half the craft's widest extent seen from above (rotor disc, envelope), from its drawn model
const flyRadii = {};
function flyRadiusOf(v) {
      if (flyRadii[v.id]) return flyRadii[v.id];
      const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id], kind = flyKindOf(v);
      if (!m) return FLY_RADIUS[kind] || 4;
      const r = m.rotation.y; m.rotation.y = 0; m.updateMatrixWorld(true);
      const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      m.rotation.y = r; m.updateMatrixWorld(true);
      return (flyRadii[v.id] = Math.max(1.5, Math.max(s.x, s.z) / 2));
    }
// The highest top in a disc of radius r round (x, z)
function flyTopDisc(x, z, r) {
      let t = flyTopAt(x, z);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; t = Math.max(t, flyTopAt(x + Math.cos(a) * r, z + Math.sin(a) * r)); }
      return t;
    }
// How high it must be (above the floor under it now): `here` for the next few units, `ahead` for the look
// ahead; cached for a quarter second
// One flight level for each leg (planned when the target changes, like the airplane's floor): the highest
// top under the rotor disc or envelope along the whole straight line to the target, plus FLY_CLEAR. It
// climbs to it before going anywhere, cruises level, and comes straight down at the end. `here`/`ahead` are
// that level above the floor under it now.
const flyLevels = new Map();
function flyNeed(v) {
      const kind = flyKindOf(v), riding = state.riding === v.id, P = riding ? state.botPos : { x: v.x, z: v.z }, T = riding && state.targetPos ? state.targetPos : P;
      const floor = Math.max(getAnalyticalGroundHeight(P.x, P.z), WATER_LEVEL);
      const key = `${T.x.toFixed(1)},${T.z.toFixed(1)}`;
      let lv = flyLevels.get(v.id);
      if (!lv || lv.key !== key) {
        const dx = T.x - P.x, dz = T.z - P.z, L = Math.hypot(dx, dz);
        lv = { key, P: { x: P.x, z: P.z }, T: { x: T.x, z: T.z }, L, d: 0, top: -Infinity, r: flyRadiusOf(v), clear: FLY_CLEAR[kind] || 4, done: false, t0: performance.now() };
        flyLevels.set(v.id, lv);
      }
      // (the balloon's next 14 units with the wind: a handful of discs, looked at at once, no waiting)
      if (!lv.done && kind === 'balloon' && lv.L < 20) {
        for (let d = 0; d <= lv.L; d += 2) { const k = lv.L ? d / lv.L : 1; lv.top = Math.max(lv.top, flyTopDisc(lv.P.x + (lv.T.x - lv.P.x) * k, lv.P.z + (lv.T.z - lv.P.z) * k, lv.r)); }
        lv.done = true; lv.level = lv.top + lv.clear;
      }
      // (a few milliseconds of the line each time it is asked, until the whole leg is looked at)
      if (!lv.done) {
        const t0 = performance.now(), { P: A, T: B, L, r } = lv;
        while (lv.d <= L && performance.now() - t0 < 4) { const k = L ? Math.min(1, lv.d / L) : 1; lv.top = Math.max(lv.top, flyTopDisc(A.x + (B.x - A.x) * k, A.z + (B.z - A.z) * k, r)); lv.d += 2; }
        if (lv.d > L) { lv.top = Math.max(lv.top, flyTopDisc(B.x, B.z, r)); lv.done = true; lv.level = lv.top + lv.clear; flyNote('level', { id: v.id, to: key, level: +lv.level.toFixed(1), len: Math.round(L), ms: Math.round(performance.now() - lv.t0) }); }
      }
      // (until then: at least the height for what it has looked at so far, and it waits to go on)
      const need = (lv.done ? lv.level : Math.max(lv.top, floor) + lv.clear) - floor;
      return { here: lv.done ? need : Infinity, ahead: need, ready: lv.done };
    }
if (typeof airAltitude === 'function') {
  const flyBaseAltitude = airAltitude;
  // (the same climb and descent as js/vehicles.js, with the height it climbs to raised over what is below)
  airAltitude = function (m, v, t) {
      const u = m.userData;
      if (u.fixedWing) return flyBaseAltitude(m, v, t);
      const balloon = /balloon/i.test(v.name), cruise = balloon ? CRUISE_ALTITUDE.balloon : CRUISE_ALTITUDE.helicopter;
      const want = u.landing ? 0 : Math.max(balloon && u.balloonWant ? 0 : cruise, state.riding === v.id ? flyNeed(v).ahead : 0, balloon && u.balloonWant ? u.balloonWant : 0);
      u.flyWant = want;
      const rate = balloon && want < (u.alt || 0) ? 1.6 : 3.2;   // (a balloon rises 2 m a second and comes down gently)
      const shown = airAltSteps(u, h => { const alt = u.alt || 0; u.alt = alt < want ? Math.min(want, alt + rate * h) : Math.max(want, alt - rate * 0.8 * h); });
      if (u.flame) balloonFlameTick(u, want, t);
      const bob = shown > 1 ? Math.sin(t * (balloon ? 0.8 : 1.3)) * (balloon ? 0.45 : 0.3) * Math.min(1, shown / 4) : 0;
      return (u.lift ?? 1) * (shown + bob);
    };
}
// Too low for what is just ahead: hover and climb before going on (keloLocomote asks drvStep each step)
if (typeof drvStep === 'function') {
  const flyBaseStep = drvStep;
  drvStep = function (m, err, p, dist, dt) {
      const v = state.riding && (state.vehicles || []).find(o => o.id === state.riding);
      const kind = flyKindOf(v);
      if (kind && kind !== 'plane') {
        const mesh = vehicleMeshes[v.id], u = mesh && mesh.userData;
        if (u && !u.landing && (u.alt || 0) < flyNeed(v).here - 0.3) { if (!u.flyHeld) { u.flyHeld = true; flyNote('climb-first', { id: v.id, alt: +(u.alt || 0).toFixed(1), need: +flyNeed(v).here.toFixed(1) }); } return { hold: true }; }
        if (u) u.flyHeld = false;
        return null;
      }
      return flyBaseStep(m, err, p, dist, dt);
    };
}

// --- Where a helicopter or balloon may set down ------------------------------------------------------
// Dry, gentle (FLY_SLOPE), nothing on it: no building, tree or anything else drawn higher than the ground,
// no vehicle and nobody walking within the rotor disc or envelope (plus a margin).
// A balloon touches down on its basket: only the basket (BALLOON_DIM, 1.37 x 0.97 m) and a 1 m margin round
// it must be dry, gentle and flat. The envelope over it (and lying on the ground downwind once it is let
// down) only has to clear anything taller than the basket wall: buildings, trees, poles, lines; a low
// fence, a kerb or a flower bed under it is fine.
const FLY_BALLOON_MARGIN = 1.6;   // units: 1 m all round the basket
function flyTouchRadius(kind, r) {
      if (kind !== 'balloon') return r;
      const basket = typeof BALLOON_DIM !== 'undefined' && BALLOON_DIM ? BALLOON_DIM.basket : 1.37;
      return Math.min(r, basket / 2 * 1.6 + FLY_BALLOON_MARGIN);
    }
function flyBalloonWallTop() {
      return (typeof BALLOON_DIM !== 'undefined' && BALLOON_DIM ? BALLOON_DIM.wall : 1.195) * 1.6;
    }
// The highest top anywhere in a disc of radius r: every FLY_CELL cell that reaches into it (flyTopAt keeps one
// top per cell), not only the middle and the rim as flyTopDisc does: a house or a pole can stand between a
// wide envelope's rim samples
function flyTopFootprint(x, z, r) {
      let t = flyTopAt(x, z);
      const h = FLY_CELL / 2, c0x = Math.round((x - r) / FLY_CELL), c1x = Math.round((x + r) / FLY_CELL), c0z = Math.round((z - r) / FLY_CELL), c1z = Math.round((z + r) / FLY_CELL);
      for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) {
        const X = cx * FLY_CELL, Z = cz * FLY_CELL;
        // (the cell's nearest point to the middle is inside the disc)
        if (Math.hypot(Math.max(0, Math.abs(X - x) - h), Math.max(0, Math.abs(Z - z) - h)) <= r) t = Math.max(t, flyTopAt(X, Z));
      }
      return t;
    }
function flyLandingOk(x, z, kind, pad = false, self = null) {
      const sv = self || (state.vehicles || []).find(o => o.id === state.riding);
      const r = sv ? flyRadiusOf(sv) : FLY_RADIUS[kind] || 4;
      const rt = flyTouchRadius(kind, r);   // what touches the ground (a helicopter: the whole rotor disc)
      if (!pad && typeof runwayKeepOff === 'function') { const k = runwayKeepOff({ x, z }); if (Math.hypot(k.x - x, k.z - z) > 0.01) return false; }
      // (not openGroundAt: that one keeps to the valley island, and he may fly anywhere on the map)
      if (!pad) {
        const fb = FLY_BOUNDS();
        if (x < fb.x0 || x > fb.x1 || z < fb.z0 || z > fb.z1) return false;
        for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; if (flyWet(x + Math.cos(a) * rt, z + Math.sin(a) * rt)) return false; }
        if (typeof groundTooSteep === 'function' && groundTooSteep(x, z, FLY_SLOPE[kind] || 0.2, Math.max(0.8, rt * 0.6))) return false;
        if (typeof obstacleClearAt === 'function' && !obstacleClearAt(x, z, rt)) return false;
      }
      const g = getAnalyticalGroundHeight(x, z);
      if (flyWet(x, z)) return false;
      if ((rt < r ? flyTopFootprint(x, z, rt) : flyTopDisc(x, z, rt)) - Math.max(g, WATER_LEVEL) > 0.6) return false;
      if (rt < r && flyTopFootprint(x, z, r) - Math.max(g, WATER_LEVEL) > flyBalloonWallTop()) return false;
      if ((state.vehicles || []).some(o => o.id !== state.riding && (!sv || o.id !== sv.id) && Math.hypot(o.x - x, o.z - z) < r + 3)) return false;
      if (flyPeople().some(([px, pz]) => Math.hypot(px - x, pz - z) < r + 1.5)) return false;
      return true;
    }
function flyLandingNear(near, kind) {
      if (flyLandingOk(near.x, near.z, kind)) return { x: near.x, z: near.z };
      for (let r = 2; r <= 60; r += 2) {
        const n = Math.max(8, Math.round(r * 2 * Math.PI / 2.5));
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r; if (flyLandingOk(x, z, kind)) return { x: +x.toFixed(1), z: +z.toFixed(1) }; }
      }
      return null;
    }
if (typeof vehicleDestination === 'function') {
  const flyBaseDestination = vehicleDestination;
  vehicleDestination = function (v, type, target, posed) {
      const kind = flyKindOf(v);
      if (!kind || kind === 'plane') return flyBaseDestination(v, type, target, posed);
      // (its own pad when the target is the pad; otherwise anywhere on the map: the target, or the nearest
      // spot to it that passes the landing check; the base's choice only if none does)
      const slot = [...AIR_SLOTS, ...BALLOON_SLOTS].find(([x, z]) => Math.hypot(target.x - x, target.z - z) < 1.5);
      const dest = slot ? { x: slot[0], z: slot[1] } : { x: target.x, z: target.z };
      if (flyLandingOk(dest.x, dest.z, kind, !!slot)) return dest;
      // (none near it: the game's own valley spot, itself checked, or the nearest checked spot to that)
      let alt = flyLandingNear(dest, kind);
      if (!alt) { const b = flyBaseDestination(v, type, target); alt = flyLandingNear(b, kind) || b; }
      flyNote('landing-spot', { from: [+dest.x.toFixed(1), +dest.z.toFixed(1)], to: alt });
      return alt || dest;
    };
}
// Going round: coming down onto a spot that is no longer clear (someone walked onto it, a vehicle parked)
// it climbs back up, picks the nearest clear spot and comes down there; driveVehicle's wait for the touchdown
// keeps waiting while it does
function flyLandingFrame() {
      if (!state.riding || state.ridingMode !== 'air') return;
      const v = (state.vehicles || []).find(o => o.id === state.riding), kind = flyKindOf(v);
      if (!kind || kind === 'plane') return;
      const u = vehicleMeshes[v.id] && vehicleMeshes[v.id].userData;
      if (!u) return;
      const P = state.botPos;
      if (u.landing && (u.alt || 0) > 1.2 && !u.reland) {
        const pad = [...AIR_SLOTS, ...BALLOON_SLOTS].some(([x, z]) => Math.hypot(P.x - x, P.z - z) < 0.6);
        if (!flyLandingOk(P.x, P.z, kind, pad)) {
          const to = flyLandingNear(P, kind);
          if (to) { u.landing = false; u.reland = to; state.targetPos = { ...to }; state.speechBubble = 'Not clear down there. Going round to land over there.'; flyNote('go-around', { kind, at: [+P.x.toFixed(1), +P.z.toFixed(1)], to }); }
        }
      } else if (u.reland && Math.hypot(P.x - u.reland.x, P.z - u.reland.z) < 0.6) { u.reland = null; u.landing = true; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(flyLandingFrame);
if (typeof waitForAltitude === 'function') {
  const flyBaseWait = waitForAltitude;
  waitForAltitude = async function (v, test, ms) {
      await flyBaseWait(v, test, ms);
      // (still coming down when the wait ran out, on a slow device: keep waiting, he never steps out in
      // the air; up to three more minutes)
      for (let i = 0; i < 1200; i++) {
        const u = vehicleMeshes[v.id] && vehicleMeshes[v.id].userData;
        if (!u || !u.landing || u.reland || (u.alt || 0) < 0.05 || test(u.alt || 0)) break;
        await new Promise(r => setTimeout(r, 150));
      }
      // (a go-around in progress: wait for it to come down at the new spot)
      for (let i = 0; i < 400; i++) {
        const u = vehicleMeshes[v.id] && vehicleMeshes[v.id].userData;
        if (!u || !u.reland) break;
        await new Promise(r => setTimeout(r, 150));
        if (!u.reland) await flyBaseWait(v, test, ms);
      }
    };
}

// --- The balloon goes where the wind takes it ---------------------------------------------------------
// A balloon cannot steer: it drifts with the wind at its height. The wind veers (turns clockwise) and
// strengthens with height (flyWindAt), so he steers by choosing the height whose wind blows most toward
// where he wants to go (never lower than the flight level over what is below, never higher than
// FLY_BALLOON_TOP above it). He comes down at the nearest spot that passes the landing check when he is
// close, when the wind keeps carrying him away, or when the flight has gone on long enough.
const FLY_BALLOON_TOP = 30, FLY_BALLOON_MAX_S = 120, FLY_BALLOON_LOW = 10;
// Up to the balloon's cruise height it is the wind of the wind sock; above that it turns steadily with the height, all the way round within
// FLY_TURN_H, as over real valleys where the air aloft flows back over the wind below. A balloonist picks his height by it, out low and home high.
// Without it a west wind could only ever carry him east: his balloon came down by the lake every time and never got home (BUG-649)
const FLY_TURN_H = 20;
function flyWindAt(h) {
      const w = typeof windNow === 'function' ? windNow() : { angle: 0, strength: 0.3 };
      const up = h - CRUISE_ALTITUDE.balloon, a = w.angle + (up > 0 ? up / FLY_TURN_H * Math.PI * 2 : up * 0.035), s = Math.min(1, (w.strength || 0) * (0.6 + h / 40));
      return { dx: Math.cos(a), dz: Math.sin(a), s, a };
    }
// It comes down somewhere else than he wanted: the card says where, not where he meant to go
function flyBalloonElsewhere(v, spot) {
      const at = typeof vehicleLocationLabel === 'function' ? vehicleLocationLabel({ ...v, x: spot.x, z: spot.z }) : 'here';
      state.moodTitle = `Landing the hot air balloon ${/^(near|out|up|on) /.test(at) ? at : 'at ' + at}`;
      state.speechBubble = 'The wind won\u2019t take me there now. I\u2019ll set it down here and fly it home when the wind is right.';
      if (typeof renderAllUI === 'function') renderAllUI();
    }
// How near a change to height h brings him to the goal: units off it as he comes past, and a little for the time it takes
const FLY_BALLOON_PACE = 4.8;   // (units a second at riding speed 1, as measured in the game)
function flyBalloonMiss(P, alt, h, goal) {
      let x = P.x, z = P.z, a = alt, t = 0;
      for (; Math.abs(h - a) > 0.05 && t < 30; t += 0.5) { const w = flyWindAt(a), l = 0.5 * FLY_BALLOON_PACE * (0.35 + 1.6 * w.s); x += w.dx * l; z += w.dz * l; a = h > a ? Math.min(h, a + 1.6) : Math.max(h, a - 0.64); if (Math.hypot(goal.x - x, goal.z - z) < 4) return t * 0.4; }
      const w = flyWindAt(h), gx = goal.x - x, gz = goal.z - z, on = gx * w.dx + gz * w.dz;
      return on > 0 ? Math.abs(gx * w.dz - gz * w.dx) + 0.4 * (t + on / (FLY_BALLOON_PACE * (0.35 + 1.6 * w.s))) : Math.hypot(gx, gz) + 20 + 0.4 * t;
    }
function flyBalloonFrame() {
      if (!state.riding || state.ridingMode !== 'air') return;
      const v = (state.vehicles || []).find(o => o.id === state.riding);
      if (flyKindOf(v) !== 'balloon') return;
      const m = vehicleMeshes[v.id], u = m && m.userData;
      if (!u) return;
      // (down: the next flight starts afresh)
      if (u.landing) { if (u.balloon && (u.alt || 0) < 0.1) { u.balloon = null; u.balloonWant = 0; } return; }
      const now = performance.now() / 1000, P = state.botPos;
      const T = state.targetPos;
      // (the goal is where driveVehicle sends it: a target well away from here that is neither its own drift
      // point nor its landing spot; while it lifts off the target is the launch spot itself)
      const mine = B0 => B0 && T && ((B0.carrot && Math.hypot(T.x - B0.carrot.x, T.z - B0.carrot.z) < 0.5) || (B0.landingAt && Math.hypot(T.x - B0.landingAt.x, T.z - B0.landingAt.z) < 0.5));
      if (u.balloon && T && !mine(u.balloon) && Math.hypot(T.x - u.balloon.goal.x, T.z - u.balloon.goal.z) > 0.5 && Math.hypot(T.x - P.x, T.z - P.z) > 8) u.balloon = null;
      if (!u.balloon) {
        if ((u.alt || 0) < 2 || !T || Math.hypot(T.x - P.x, T.z - P.z) < 8) return;
        u.balloon = { goal: { ...T }, t0: now, best: Infinity, bestAt: now, speed0: state.ridingSpeed, at: 0 };
        flyNote('balloon-up', { goal: [+u.balloon.goal.x.toFixed(1), +u.balloon.goal.z.toFixed(1)], wind: +(flyWindAt(0).s).toFixed(2) });
      }
      const B = u.balloon;
      if (B.landingAt || now - B.at < 1) return;
      B.at = now;
      const gx = B.goal.x - P.x, gz = B.goal.z - P.z, d = Math.hypot(gx, gz);
      // (the clock for 'blown away' starts once it is up at the height it chose)
      if (!B.up) { if ((u.alt || 0) >= (u.balloonWant || CRUISE_ALTITUDE.balloon) - 1) { B.up = true; B.bestAt = now; B.best = d; } else B.bestAt = now; }
      if (d < B.best - 0.5) { B.best = d; B.bestAt = now; }
      // time to come down: close, or blown away for a while, or long enough up, or the wind would take it out
      // over the water or off the map (with no wind at any height to bring it back: it lands while over land)
      const Bd = FLY_BOUNDS();
      const out = (w, l) => { const x = P.x + w.dx * l, z = P.z + w.dz * l; return flyWet(x, z) || x < Bd.x0 || x > Bd.x1 || z < Bd.z0 || z > Bd.z1; };
      const base = Math.max(FLY_BALLOON_LOW, flyNeed(v).ready === false ? 0 : flyNeed(v).ahead), heights = [];
      for (let h = Math.ceil(base); h <= base + FLY_BALLOON_TOP; h += 1) { const w = flyWindAt(h); heights.push({ h, w, score: (w.dx * gx + w.dz * gz) / (d || 1), out: out(w, Math.min(20, d)) && out(w, Math.min(60, d)) }); }   // (over the water's edge already: one that brings him back over land is good too, and what lies behind the goal is nothing to him)
      // (the wind he is in would carry him out, and so would every other that brings him nearer)
      const shore = B.up && out(flyWindAt(u.alt || 0), 20) && !heights.some(q => q.score > 0.2 && !q.out);
      if (d < 6 || shore || now - B.bestAt > 20 || now - B.t0 > FLY_BALLOON_MAX_S) {
        // (at the place itself when he is over it: beside it he set down up to 6 u off his field, and it never counted as home)
        const pad = BALLOON_SLOTS.some(([x, z]) => Math.hypot(B.goal.x - x, B.goal.z - z) < 1.5);
        const spot = d < 6 && flyLandingOk(B.goal.x, B.goal.z, 'balloon', pad) ? { x: B.goal.x, z: B.goal.z } : flyLandingNear(P, 'balloon') || { x: P.x, z: P.z };
        if (d >= 6) flyBalloonElsewhere(v, spot);
        B.landingAt = spot; state.targetPos = { ...spot }; state.ridingSpeed = B.speed0;
        u.balloonWant = 0;
        flyNote('balloon-down', { why: d < 6 ? 'there' : shore ? 'water or edge ahead' : now - B.t0 > FLY_BALLOON_MAX_S ? 'long enough' : 'blown away', at: [+P.x.toFixed(1), +P.z.toFixed(1)], to: spot, goalOff: +d.toFixed(1) });
        return;
      }
      // the height that brings him nearest to the goal, counting where the turning wind takes him on the way up or down to it (a wind as good far
      // below was taken for the one he was in, and he went round in a circle; one that would carry him out only when there is no other)
      let bestH = base, bestS = Infinity;
      for (const q of heights) { const sc = flyBalloonMiss(P, u.alt || 0, q.h, B.goal) + Math.abs(q.h - (u.alt || 0)) * 0.8 + (q.out ? 60 : 0); if (sc < bestS - 0.5) { bestS = sc; bestH = q.h; } }
      u.balloonWant = bestH;
      // drift: with the wind at the height it is at now, at the wind's speed
      const w = flyWindAt(u.alt || 0);
      state.ridingSpeed = 0.35 + 1.6 * w.s;
      B.carrot = { x: Math.round((P.x + w.dx * 14) / 2) * 2, z: Math.round((P.z + w.dz * 14) / 2) * 2 };
      state.targetPos = { ...B.carrot };
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(flyBalloonFrame);
// Left somewhere else (the wind too strong to fly it back at the time, or an old save's balloon by the lake): he fetches it home when he is
// free and the wind allows. Looked at every few minutes; js/vehicles.js returnVehicleHome says no by itself while it can't be done
const FLY_FETCH_MS = 240000;
let flyFetchAt = 0;
function flyBalloonFetchFrame() {
      const now = performance.now();
      if (now - flyFetchAt < FLY_FETCH_MS) return;
      const first = !flyFetchAt; flyFetchAt = now;
      if (first || state.riding || typeof scheduleReturnHome !== 'function' || (typeof laIsAway === 'function' && laIsAway())) return;
      const v = (state.vehicles || []).find(o => flyKindOf(o) === 'balloon');
      if (v && !(typeof windAtLeast === 'function' && windAtLeast('windy'))) scheduleReturnHome(v);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(flyBalloonFetchFrame);

// Before going up: is there any height whose wind takes it over land (not straight out over the water or off
// the map)? If not he does not take off, and says why (a pilot's call, as he does for strong wind)
function flyBalloonCanGo(at) {
      const Bd = FLY_BOUNDS();
      for (let h = FLY_BALLOON_LOW; h <= CRUISE_ALTITUDE.balloon + FLY_BALLOON_TOP; h += 3) {
        const w = flyWindAt(h); let ok = true;
        for (let d = 5; d <= 25 && ok; d += 5) { const x = at.x + w.dx * d, z = at.z + w.dz * d; if (flyWet(x, z) || x < Bd.x0 || x > Bd.x1 || z < Bd.z0 || z > Bd.z1) ok = false; }
        if (ok) return { go: true, h };
      }
      return { go: false };
    }
if (typeof driveVehicle === 'function') {
  const flyBaseDrive = driveVehicle;
  driveVehicle = async function (v, target, label, opts) {
      if (flyKindOf(v) === 'balloon' && !(state.riding === v.id)) {
        // (once he has crashed it in strong wind, the story event in js/wind.js, he always checks the wind)
        if (state.knowsWindDanger && typeof windWillCrash === 'function' && windWillCrash(v)) {
          const w = windNow();
          state.speechBubble = `${w.label} today. I learned the hard way: no balloon in that.`;
          flyNote('balloon-no-go', { at: [+v.x.toFixed(1), +v.z.toFixed(1)], wind: w.key, why: 'strong wind' });
          if (typeof renderAllUI === 'function') renderAllUI();
          return false;
        }
        const c = flyBalloonCanGo({ x: v.x, z: v.z });
        if (!c.go) {
          const w = typeof windNow === 'function' ? windNow() : null;
          state.speechBubble = `The wind${w ? ' from the ' + w.from : ''} would carry the balloon straight out over the water. Not today.`;
          flyNote('balloon-no-go', { at: [+v.x.toFixed(1), +v.z.toFixed(1)], wind: w ? w.from : null });
          if (typeof renderAllUI === 'function') renderAllUI();
          return false;
        }
      }
      return flyBaseDrive(v, target, label, opts);
    };
}

// Riding an aircraft that is off the ground (js/motion.js then lets him pass over what is below)
function flyAloft() {
      if (!state.riding || state.ridingMode !== 'air' || typeof vehicleMeshes === 'undefined') return false;
      const m = vehicleMeshes[state.riding];
      return !!(m && (m.userData.alt || 0) > 1);
    }

// What the flights decided (tests read it)
const flyLog = [];
function flyNote(what, extra = {}) {
      flyLog.push({ t: Math.round(performance.now()), what, ...extra });
      if (flyLog.length > 80) flyLog.shift();
    }
