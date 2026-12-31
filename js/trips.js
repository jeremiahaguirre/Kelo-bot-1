// Kelo-bot-1 — js/trips.js
// Loaded after skills.js. Vehicles follow real-world logic, and Kelo-1 thinks a trip through
// like a person would:
//   - every vehicle has terrain rules: a snowmobile runs only on snow, boats only on water, a bike on
//     roads and gentle ground, trucks off deep snow (unless chained) and steep slopes, an excavator
//     only short hops, a helicopter anywhere with fuel and a flat spot to land, a balloon by the wind
//   - a small trip planner works out, leg by leg, which vehicle can get where. A vehicle that can't
//     get there by itself is hauled: a pickup or the dump truck tows a trailer (snowmobile trailer,
//     boat trailer, lowboy), he loads it up the ramp, straps it down, drives to where its terrain
//     starts, unloads, uses it, loads it again and drives home
//   - it checks fuel for the whole trip, know-how (learnToUse), and gear (trailer, hitch, straps,
//     tire chains in winter). Anything missing he explains once, reads up at NetNode ("how to
//     transport a snowmobile") and asks for exactly what's needed, with his reasoning
//   - he asks for one of each kind of vehicle (two once he has a friend or a pet to share with)
// Trailers are vehicles with no engine: they park in a row south of the yard and hitch behind a truck.

// --- New kinds of vehicle: trailers and a pickup --------------------------------------------------
const TRAILER_KINDS = [
  { key: 'snowmobile trailer', re: /(snowmobile|snow ?machine|\bsled)\b.*\b(trailer|deck)\b|\btrailer\b.*\b(snowmobile|snow ?machine|sled)/i, carries: 'snowmobile',
    ask: 'A snowmobile trailer with a tilt deck', label: 'snowmobile trailer', deckLen: 4.8, width: 2.0, deckY: 0.72 },
  { key: 'boat trailer', re: /\b(boat|canoe|kayak)\b.*\btrailer\b|\btrailer\b.*\b(boat|canoe|kayak)\b/i, carries: 'boat',
    ask: 'A boat trailer', label: 'boat trailer', deckLen: 5.0, width: 1.9, deckY: 0.62 },
  { key: 'lowboy', re: /low-?boy|low-?bed|low ?loader|equipment trailer|float trailer/i, carries: 'excavator',
    ask: 'A lowboy trailer for hauling the excavator', label: 'lowboy trailer', deckLen: 7.6, width: 2.6, deckY: 0.55 },
  // (his airplane with its wings off: js/planetrailer.js)
  { key: 'aircraft trailer', re: /\b(air ?planes?|aircraft|ultralights?|planes?)\b.*\btrailer\b|\btrailer\b.*\b(air ?planes?|aircraft|ultralights?|planes?)\b/i, carries: 'airplane',
    ask: 'An aircraft trailer with a winch and wing racks', label: 'aircraft trailer', deckLen: 11.2, width: 4.08, deckY: 1.024 }
];
const PICKUP_RE = /\bpick-?up\b/i;
const TRIP_TYPE_TRAILER = { kind: 'trailer', mode: 'tow', speed: 0, scale: 2.6, seatY: 0.4 };
const TRIP_TYPE_PICKUP = { kind: 'pickup', re: PICKUP_RE, mode: 'land', speed: 2.2, scale: 3.0, seatY: 1.0 };
// Fuel, straps, covers and toys named after a vehicle are not vehicles ("Gasoline for the snowmobile")
// (Fuel names themselves are checked against FUEL_TYPES with a container or "for", so a diesel dump truck stays a truck)
const TRIP_NOT_VEHICLE_RE = /\b((?<!jet )fuel(?! injected)|gas can|cans? of gas|jerry ?can|oil|helmet|cover|tarp|straps?|chains?|binders?|spare parts?|keys?|manual|toy|model|miniature|poster|sticker|oars?|paddles?|life ?jackets?|hitch|ramp|wax|charger|anchor|picture|photo|drawing|painting)\b/i;
// Where trailers park: a row on the gravel south of the yard, couplers pointing west
// (the two east bays moved off the concrete plant's pad onto its new land's walkway, js/plants.js)
// (2026-12-22: each where a truck pulls straight in from the east and leaves the trailer behind it: on the gravel by the
// shore east of the yard, past the pond, and on the open ground west of the Workshop's north building. At (27, 6.6),
// (33.5, 11.4) and (40, 11.4) the truck had to stand on the post office's pickup table for the first, and in the lake or
// on the trailer in front for the others)
// (2026-12-22: the one at (46.5, 10.8) lay on the shore's turning ground, js/roads.js: it is on the new land behind the other)
const TRAILER_SLOTS = [[77, 16.6], [77, 10.8], [10, -72]];
const TRAILER_OLD_SLOTS = [[27.0, 6.6], [33.5, 11.4], [40.0, 11.4], [46.5, 10.8]];
const TRAILER_ROT_Y = Math.PI;

// (the low-loader, js/lowloader.js, is a tractor unit with its own trailer: a machine he drives, not a trailer)
const TRIP_LOWLOADER_RE = /heavy-haul tractor unit|\blow-?loader:/i;
function trailerKindOf(name) {
      const n = String(name || '');
      if (TRIP_LOWLOADER_RE.test(n)) return null;
      if (!/trailer|low-?boy|low-?bed|low ?loader|deck/i.test(n)) return null;
      return TRAILER_KINDS.find(t => t.re.test(n)) || null;
    }

// vehicleTypeFor (js/vehicles.js) asks this first: a type, null for "not a vehicle", undefined to carry on
function tripVehicleType(name) {
      const n = String(name || '');
      if (TRIP_LOWLOADER_RE.test(n)) return undefined;
      const trailer = trailerKindOf(n);
      if (trailer) return { ...TRIP_TYPE_TRAILER, re: trailer.re, trailer };
      if (/\btrailer\b/i.test(n)) return null; // some other trailer: nothing he can tow it for
      // "A pickup truck with a tow hitch" is a pickup: what it comes with doesn't change what it is
      const core = n.replace(/\s+(with|plus|and)\s+.*$/i, '');
      if (TRIP_NOT_VEHICLE_RE.test(core) && !/paddle ?board/i.test(core)) return null;
      // Fuel in something ("a jerry can of diesel", "gasoline for the snowmobile") is fuel; a "diesel dump truck" is a truck
      if (typeof FUEL_TYPES !== 'undefined' && Object.values(FUEL_TYPES).some(f => f.re.test(core))
        && (/\b(cans?|jerry|drums?|tanks?|bottles?|cylinders?|barrels?|totes?|gallons?|lit(re|er)s?|jugs?|refills?|for|of)\b/i.test(core) || !VEHICLE_TYPES.some(t => t.re.test(core)))) return null;
      if (PICKUP_RE.test(core)) return TRIP_TYPE_PICKUP;
      return undefined;
    }

// What kind of vehicle this is, for the one-of-each rule and the planner
function vehicleKindKey(name) {
      const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(name) : null;
      if (!type) return null;
      if (type.trailer) return type.trailer.key;
      if (type.kind === 'air') return /balloon/i.test(name) ? 'balloon' : 'helicopter';
      if (type.kind === 'truck') return 'dump truck';
      return type.kind;
    }

const VEHICLE_KIND_WORDS = {
  snowmobile: 'snowmobile', boat: 'boat', bike: 'bike', 'dump truck': 'dump truck', pickup: 'pickup truck', excavator: 'excavator',
  helicopter: 'helicopter', balloon: 'hot-air balloon', 'snowmobile trailer': 'snowmobile trailer', 'boat trailer': 'boat trailer', lowboy: 'lowboy trailer'
};

// --- One of each until he has someone to share with --------------------------------------------
function tripFriendName() {
      const on = k => Boolean(state.unlockedFeatures && state.unlockedFeatures[k]);
      if (on('friend')) return typeof companionName === 'function' ? companionName() : 'my friend';
      if (on('pet')) return typeof petName === 'function' ? petName() : 'my pet';
      return null;
    }

function vehicleCapNow() {
      return tripFriendName() ? 2 : 1;
    }

// Owned, asked for and not yet answered, or waiting in the mailbox
function vehicleKindCount(key) {
      const owned = state.vehicles.filter(v => vehicleKindKey(v.name) === key).length;
      const asked = state.requestsToUser.filter(r => !r.fulfilled && !r.declined && r.requestedGear && vehicleKindKey(r.requestedGear) === key).length;
      const coming = state.mailbox.filter(m => vehicleKindKey(m.name || '') === key).length;
      return owned + asked + coming;
    }

// Called by addItemRequest (js/agent.js) for anything he asks for: { blocked } or { why } with his reasoning
function vehicleRequestCheck(item, why = '') {
      const key = vehicleKindKey(item);
      if (!key) return { blocked: false, why };
      const cap = vehicleCapNow(), have = vehicleKindCount(key), word = VEHICLE_KIND_WORDS[key] || key;
      const friend = tripFriendName();
      if (have >= cap) {
        const said = `vehcap:${key}:${cap}`;
        if (typeof activityCoolingDown !== 'function' || !activityCoolingDown(said)) {
          state.speechBubble = friend
            ? `I already have two ${word}s: one for me and one for ${friend}. That's plenty.`
            : `I already have a ${word}. One is plenty until I have someone to share with.`;
          if (typeof coolDownActivity === 'function') coolDownActivity(said, 30 * 60 * 1000);
          if (typeof renderAllUI === 'function') renderAllUI();
        }
        return { blocked: true, why };
      }
      if (have >= 1 && friend) return { blocked: false, why: `Now that ${friend} rides with me, a second ${word} makes sense. ${why || ''}`.trim() };
      return { blocked: false, why };
    }

function vehicleCapLineForAI() {
      const counts = Object.keys(VEHICLE_KIND_WORDS).map(k => [k, vehicleKindCount(k)]).filter(([, n]) => n > 0).map(([k, n]) => `${VEHICLE_KIND_WORDS[k]} ${n}`);
      const friend = tripFriendName();
      return `you may own or ask for at most ${vehicleCapNow()} of each kind of vehicle or trailer${friend ? ` (one for you and one for ${friend})` : ' until you have a friend or pet to share with'}; owned + asked for now: ${counts.join(', ') || 'none'}`;
    }

// --- Terrain rules -------------------------------------------------------------------------------
// max: the steepest grade (rise per unit) it can climb; road: steeper allowed on a road
const VEHICLE_TERRAIN = {
  snowmobile: { max: 1.25, text: 'snow only: it bogs down on dry ground, mud and roads' },
  boat: { text: 'water only: launched from the dock or a beach, or trailered to the water' },
  scooter: { max: 0.35, road: 0.45, text: 'fast on roads, paths and gentle valley ground; recharges at the dock outside his house' },
  bike: { max: 0.3, road: 0.4, text: 'roads, paths and gentle ground; not the steep mountain or snow' },
  'dump truck': { max: 0.45, road: 0.6, text: 'roads and gentle ground; not deep snow (unless chained) or steep slopes; can tow a trailer' },
  pickup: { max: 0.45, road: 0.6, text: 'roads and gentle ground; not deep snow (unless chained) or steep slopes; tows a trailer' },
  excavator: { max: 0.6, reach: 26, text: 'slow and only short hops; long trips on a lowboy trailer' },
  helicopter: { text: 'anywhere, with fuel and a flat open spot to land' },
  balloon: { text: 'wherever the wind takes it, and only in light wind' },
  trailer: { text: 'no engine: towed behind a truck with a hitch' }
};

function terrainRuleText(v) {
      const key = vehicleKindKey(v.name);
      const t = VEHICLE_TERRAIN[key] || VEHICLE_TERRAIN[(typeof vehicleTypeFor === 'function' && vehicleTypeFor(v.name) || {}).kind] || null;
      return t ? t.text : '';
    }

function tripHasChains() {
      return ownedItemNames().some(n => /tire chains|snow chains|tyre chains/i.test(n));
    }

function tripHasStraps(heavy = false) {
      return ownedItemNames().some(n => heavy ? /load binders?|chains? and (load )?binders?|binder chains?/i.test(n) : /ratchet straps?|tie-?down straps?|cargo straps?/i.test(n));
    }

function tripHasHitch(tow) {
      return Boolean(tow && (/hitch/i.test(tow.name) || (vehicleKindKey(tow.name) === 'dump truck' ? ownedItemNames().some(n => /hitch/i.test(n) && !PICKUP_RE.test(n)) : ownedItemNames().some(n => /trailer hitch|tow hitch|hitch receiver/i.test(n)))));
    }

// A coarse grid over the island, the range and the Workshop's north land (to 2 units past the shore):
// ground height, snow, water, roads. Built fresh for each plan.
const TRIP_GRID = { x0: WORLD_MIN_X, z0: WORLD_MIN_Z, step: 2, nx: Math.round((WORLD_MAX_X - WORLD_MIN_X) / 2) + 1, nz: Math.round((Math.max(WORLD_MAX_Z + 2, SITE.southShore.maxZ + 3) - WORLD_MIN_Z) / 2) + 1 };

function tripOnRoad(x, z) {
      if (typeof inParkingArea === 'function' && inParkingArea(x, z, 1)) return true;
      // (the town is no road for vehicles: only its footpaths are, for a bike or the e-scooter, tripInTown)
      if (tripTownBox(x, z)) return typeof townFootpathAt === 'function' && !!townFootpathAt(x, z);
      if (typeof onKeloRoad === 'function' && onKeloRoad(x, z, 0.5)) return true;
      return (state.worldEdits || []).some(e => {
        if (e.type !== 'road') return false;
        const dx = e.toX - e.x, dz = e.toZ - e.z, len2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - e.x) * dx + (z - e.z) * dz) / len2));
        return Math.hypot(x - (e.x + dx * t), z - (e.z + dz * t)) < 1.8;
      });
    }

function tripAtOnce(job) { let q; do { q = job.next(); } while (!q.done); return q.value; }
function tripGridNow() { return tripAtOnce(tripGridSteps()); }
function* tripGridSteps() {
      const G = TRIP_GRID, cells = [];
      const frozen = typeof lakeFrozen === 'function' && lakeFrozen();
      for (let j = 0; j < G.nz; j++) {
        yield;
        for (let i = 0; i < G.nx; i++) {
          const x = G.x0 + i * G.step, z = G.z0 + j * G.step;
          const h = getAnalyticalGroundHeight(x, z);
          const water = z > 7.5 && h < WATER_LEVEL - 0.05;
          cells.push({ i, j, x, z, h, water, ice: water && frozen, snow: !water && typeof snowLies === 'function' && snowLies({ x, z }), road: !water && tripOnRoad(x, z) });
        }
      }
      return cells;
    }

// The same cells on open ground round a spot, wherever it is
function tripCellsRound(p, r) {
      const cells = [];
      for (let x = p.x - r; x <= p.x + r; x += 2) for (let z = p.z - r; z <= p.z + r; z += 2) {
        if (!(typeof pointBlocked === 'function' && pointBlocked(x, z, { x: 999, z: 999 }))) { const h = getAnalyticalGroundHeight(x, z); cells.push({ x, z, h, water: h < WATER_LEVEL - 0.05 }); }
      }
      return cells;
    }

function tripCellAt(cells, x, z) {
      const G = TRIP_GRID;
      const i = Math.max(0, Math.min(G.nx - 1, Math.round((x - G.x0) / G.step)));
      const j = Math.max(0, Math.min(G.nz - 1, Math.round((z - G.z0) / G.step)));
      return cells[j * G.nx + i];
    }

let tripAssumeChains = false; // planning "if I had tire chains"

// No vehicles in the home town (GEMINI.md 3): the zone and its exemption are js/roads.js inTownNoVehicles (a bike
// or the e-scooter on a town footpath); without it, the town's box (SITE.town) and no exemption
function tripTownBox(x, z) {
      return typeof inTownNoVehicles === 'function' ? inTownNoVehicles(x, z) : (x > TOWN.minX && x < TOWN.maxX && z > TOWN.minZ && z < TOWN.maxZ);
    }
function tripInTown(key, c) {
      const small = key === 'bike' || key === 'scooter';
      if (typeof inTownNoVehicles === 'function') return inTownNoVehicles(c.x, c.z, 0, small);
      return !small && tripTownBox(c.x, c.z);
    }
// Can this kind of vehicle go from cell a to cell b?
function tripCanStep(key, a, b) {
      const grade = Math.abs(b.h - a.h) / Math.hypot(b.x - a.x, b.z - a.z);
      const rule = VEHICLE_TERRAIN[key] || {};
      if (key === 'boat') return b.water && !b.ice;
      if (b.water) return false;
      // (into the town: never; one already inside, an old save, may drive out)
      if (key !== 'helicopter' && key !== 'balloon' && tripInTown(key, b) && !tripInTown(key, a)) return false;
      if (key === 'snowmobile') return b.snow && grade <= rule.max;
      if (key === 'bike') return !b.snow && grade <= (b.road && a.road ? rule.road : rule.max);
      if (key === 'dump truck' || key === 'pickup') return (!b.snow || tripAssumeChains || tripHasChains()) && grade <= (b.road && a.road ? rule.road : rule.max);
      if (key === 'excavator') return grade <= rule.max;
      return true;
    }

// Cheapest routes from a start cell over everything this kind can drive on (Dijkstra on the grid)
function tripFlood(cells, key, starts) { return tripAtOnce(tripFloodSteps(cells, key, starts)); }
function* tripFloodSteps(cells, key, starts) {
      const G = TRIP_GRID, n = cells.length;
      const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
      // A small binary heap of [distance, cell]
      const heap = [];
      const push = (d, k) => {
        heap.push([d, k]);
        let i = heap.length - 1;
        while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
      };
      const pop = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          let i = 0;
          for (;;) {
            const l = i * 2 + 1, r = l + 1;
            let m = i;
            if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
            if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
            if (m === i) break;
            [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
          }
        }
        return top;
      };
      starts.forEach(c => { const k = c.j * G.nx + c.i; dist[k] = 0; push(0, k); });
      let turns = 0;
      while (heap.length) {
        const k = pop()[1];
        if (done[k]) continue;
        done[k] = 1;
        if (++turns % 128 === 0) yield;
        const a = cells[k];
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const i = a.i + di, j = a.j + dj;
          if (i < 0 || j < 0 || i >= G.nx || j >= G.nz) continue;
          const m = j * G.nx + i, b = cells[m];
          if (done[m] || !tripCanStep(key, a, b)) continue;
          const d = dist[k] + Math.hypot(b.x - a.x, b.z - a.z) * (b.road ? 0.85 : 1);
          if (d < dist[m]) { dist[m] = d; prev[m] = k; push(d, m); }
        }
      }
      return { dist, prev };
    }

function tripPathTo(cells, flood, cell) {
      const G = TRIP_GRID, out = [];
      let k = cell.j * G.nx + cell.i;
      if (!Number.isFinite(flood.dist[k])) return null;
      while (k >= 0) { out.unshift(cells[k]); k = flood.prev[k]; }
      return out;
    }

// Fewer, straighter waypoints: keep the corners
function tripSimplify(path) {
      if (!path || path.length < 3) return (path || []).map(c => ({ x: c.x, z: c.z }));
      const out = [path[0]];
      for (let k = 1; k < path.length - 1; k++) {
        const a = out[out.length - 1], b = path[k], c = path[k + 1];
        const d1 = [Math.sign(b.x - a.x), Math.sign(b.z - a.z)], d2 = [Math.sign(c.x - b.x), Math.sign(c.z - b.z)];
        if (d1[0] !== d2[0] || d1[1] !== d2[1] || Math.hypot(b.x - a.x, b.z - a.z) > 10) out.push(b);
      }
      out.push(path[path.length - 1]);
      return out.map(c => ({ x: c.x, z: c.z }));
    }

function tripLength(pts, from = null) {
      let d = 0, p = from || pts[0];
      pts.forEach(q => { d += Math.hypot(q.x - p.x, q.z - p.z); p = q; });
      return d;
    }

// Quick check for travelTo (js/vehicles.js): is it this vehicle's terrain all the way there?
function canDriveThere(v, target) {
      const key = vehicleKindKey(v.name);
      if (!key || key === 'helicopter' || key === 'balloon') return true;
      if (tripLoadOf(v) || tripCargoOn(v)) return false; // strapped on a trailer, or a trailer itself
      if (key.includes('trailer') || key === 'lowboy') return false;
      const from = state.riding === v.id ? state.botPos : { x: v.x, z: v.z };
      // Over the range it goes by the pass (pathPassRoute, js/scene.js): each leg must be drivable
      const pass = typeof pathPassRoute === 'function' && key !== 'excavator' ? pathPassRoute(from, target) : null;
      if (pass) {
        const legs = [from, ...pass, target];
        return legs.every((p, i) => !i || canDriveLeg(key, legs[i - 1], p));
      }
      return canDriveLeg(key, from, target);
    }

// The same, judged by the way he will take (js/driving.js drvPlanFor), asked before he gets in. home: it is brought back to its place,
// over whatever it came out by: snow and how far a crawler goes by itself are asked on the way out only (a snowmobile needs its snow)
async function canDriveWay(v, target, home = false) {
      const key = vehicleKindKey(v.name), type = vehicleTypeFor(v.name);
      if (!key || !type || type.mode !== 'land' || typeof drvPlanFor !== 'function' || key === 'snowmobile') return canDriveThere(v, target);
      if (tripLoadOf(v) || tripCargoOn(v) || key.includes('trailer') || key === 'lowboy') return false;
      const way = await drvPlanFor(v, target);
      if (way === undefined) return canDriveThere(v, target);
      if (!way) return false;
      if (home) return true;
      const pts = [{ x: v.x, z: v.z }, ...way];
      if (key === 'excavator' && tripLength(pts) > VEHICLE_TERRAIN.excavator.reach) return false;
      return pts.every((p, i) => !i || canDriveLeg(key, pts[i - 1], p));
    }

// Can this kind of vehicle drive straight from a to b?
function canDriveLeg(key, from, target) {
      const steps = Math.max(2, Math.ceil(Math.hypot(target.x - from.x, target.z - from.z) / 2));
      if (key === 'excavator' && steps * 2 > VEHICLE_TERRAIN.excavator.reach) return false;
      let a = null;
      for (let s = 0; s <= steps; s++) {
        const x = from.x + (target.x - from.x) * s / steps, z = from.z + (target.z - from.z) * s / steps;
        const h = getAnalyticalGroundHeight(x, z);
        const water = z > 7.5 && h < WATER_LEVEL - 0.05;
        const b = { x, z, h, water, ice: water && typeof lakeFrozen === 'function' && lakeFrozen(), snow: !water && typeof snowLies === 'function' && snowLies({ x, z }), road: tripOnRoad(x, z) };
        if (a && !tripCanStep(key, a, b)) return false;
        if (!a && key === 'snowmobile' && !b.snow) return false;
        a = b;
      }
      return true;
    }

// --- Trailer state -------------------------------------------------------------------------------
// state.tripState: { hitch: { tow, trailer } | null, loads: { trailerId: cargoId }, researched: {}, said: {}, bogged: {}, last: {} }
function tripStateNow() {
      if (!state.tripState || typeof state.tripState !== 'object') state.tripState = {};
      const t = state.tripState;
      t.loads = t.loads || {}; t.researched = t.researched || {}; t.said = t.said || {}; t.bogged = t.bogged || {};
      // Nothing left pointing at a vehicle he no longer has
      Object.keys(t.loads).forEach(k => { if (!state.vehicles.some(v => v.id === k) || !state.vehicles.some(v => v.id === t.loads[k])) delete t.loads[k]; });
      if (t.hitch && !(state.vehicles.some(v => v.id === t.hitch.tow) && state.vehicles.some(v => v.id === t.hitch.trailer))) t.hitch = null;
      return t;
    }

function tripCargoOn(trailer) {
      const id = trailer && tripStateNow().loads[trailer.id];
      return id ? state.vehicles.find(v => v.id === id) || null : null;
    }

function tripLoadOf(cargo) {
      const loads = tripStateNow().loads;
      const tid = Object.keys(loads).find(k => loads[k] === cargo.id);
      return tid ? state.vehicles.find(v => v.id === tid) || null : null;
    }

// A boat sitting on its trailer (or anywhere on dry land) has to be taken to the water
function boatOnLand(boat) {
      if (!boat) return false;
      if (tripLoadOf(boat)) return true;
      return getAnalyticalGroundHeight(boat.x, boat.z) > WATER_LEVEL + 0.1 && Math.hypot(boat.x - 2, boat.z - 13.2) > 6;
    }

function trailerFor(cargoKey) {
      const tk = TRAILER_KINDS.find(t => t.carries === cargoKey);
      return tk ? state.vehicles.find(v => (trailerKindOf(v.name) || {}).key === tk.key) || null : null;
    }

// Park a new trailer in its row; a boat that arrives while there's an empty boat trailer goes on it
function parkNewTrailer(v) {
      if (!v || !trailerKindOf(v.name)) return;
      const used = state.vehicles.filter(o => o !== v).map(o => [o.x, o.z]);
      const slot = TRAILER_SLOTS.find(([x, z]) => !used.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 2)) || TRAILER_SLOTS[0];
      Object.assign(v, { x: slot[0], z: slot[1], rotY: TRAILER_ROT_Y });
    }

function stowBoatOnTrailer(boat) {
      const tr = trailerFor('boat');
      if (!boat || !tr || tripCargoOn(tr) || vehicleKindKey(boat.name) !== 'boat') return false;
      tripStateNow().loads[tr.id] = boat.id;
      Object.assign(boat, { x: tr.x, z: tr.z, rotY: tr.rotY });
      return true;
    }

// --- Models ----------------------------------------------------------------------------------------
// Built at real size around Kelo-1 like the other vehicles (+x is forward), then shrunk with miniature()
// The pickup: a compact regular-cab pickup at real size (1.6 units a metre). Reference: 1995 Toyota
// regular-cab short bed (Edmunds): 4.43 m long, 1.69 m wide, 1.54 m tall, 2.62 m wheelbase. Here: wheelbase
// 2.62 m (x +1.43 / -1.19 m), track 1.43 m, 0.72 m tyres, 4.43 m bumper to bumper, 1.69 m wide; the roof is 1.64 m
// (10 cm over the Toyota) and the seat cushion 0.55 m up, so adult Kelo (head 1.03 m over the cushion) fits. assets/models/vehicles/pickup.glb (js/vehicleglb.js) is drawn over it.
const PICKUP_DIM = { fx: 2.29, rx: -1.9, track: 1.14, r: 0.58, front: 3.52, rear: -3.56, half: 1.35, roof: 2.624, cushion: 0.88, hitchX: -3.86 };
function pickupTruckModel() {
      const paint = 0x1d4ed8, dark = 0x111827, chrome = 0xcbd5e1, D = PICKUP_DIM, W = D.half * 2;
      const b = group();
      b.add(at(mesh(new THREE.BoxGeometry(6.6, 0.28, 1.5), dark), -0.05, 0.72, 0));
      [D.fx, D.rx].forEach(x => [-D.track, D.track].forEach(z => b.add(at(wheel(D.r, 0.33), x, D.r, z))));
      // Hood, cab and a bed with a tailgate
      b.add(at(mesh(new THREE.BoxGeometry(1.95, 0.8, W), paint, { metalness: 0.35, roughness: 0.4 }), 2.5, 1.25, 0));
      b.add(at(mesh(new THREE.BoxGeometry(1.95, 0.95, W), paint, { metalness: 0.35, roughness: 0.4 }), 0.55, 1.2, 0));
      const cabin = group(
        at(glass(new THREE.BoxGeometry(1.7, 0.8, W - 0.1)), 0.5, 2.07, 0),
        at(mesh(new THREE.BoxGeometry(1.8, 0.08, W), paint), 0.5, D.roof - 0.04, 0));
      [-D.half, D.half].forEach(z => [-0.32, 1.33].forEach(x => cabin.add(at(mesh(new THREE.BoxGeometry(0.1, 0.8, 0.08), paint), x, 2.07, z))));
      b.add(cabin);
      b.add(at(mesh(new THREE.BoxGeometry(2.95, 0.12, W - 0.1), 0x334155), -2.0, 0.98, 0));
      [-D.half, D.half].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(2.95, 0.7, 0.1), paint, { metalness: 0.35, roughness: 0.4 }), -2.0, 1.33, z)));
      b.add(at(mesh(new THREE.BoxGeometry(0.1, 0.7, W), paint), -3.46, 1.33, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.12, 0.7, W), paint), -0.5, 1.33, 0));
      // Grille, lights and the bumpers
      b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.5, 1.6), chrome, { metalness: 0.8, roughness: 0.25 }), 3.48, 1.2, 0));
      [-1.0, 1.0].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.2, 0.4), 0xfef9c3, { emissive: 0xfef3c7, emissiveIntensity: 0.4 }), 3.49, 1.35, z)));
      [-1.15, 1.15].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.25, 0.25), 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.4 }), -3.52, 1.4, z)));
      b.add(at(mesh(new THREE.BoxGeometry(0.2, 0.25, W + 0.05), chrome, { metalness: 0.8 }), D.front - 0.1, 0.8, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.2, 0.22, W), chrome, { metalness: 0.8 }), D.rear + 0.1, 0.8, 0));
      // The tow hitch: a receiver and a ball
      b.add(at(mesh(new THREE.BoxGeometry(0.4, 0.12, 0.12), dark), D.hitchX + 0.25, 0.62, 0));
      b.add(at(mesh(new THREE.SphereGeometry(0.09, 10, 8), chrome, { metalness: 0.9 }), D.hitchX, 0.74, 0));
      const door = new THREE.Group(); door.position.set(0.985 * 1.6, 0, -0.8 * 1.6); b.add(door);   // (the driver's, hinged at its front edge: he got in and out through a shut one, BUG-541)
      return miniature(b, { seat: { x: 0.4, y: D.cushion - KELO_SIT_OFFSET, z: -0.5 }, hitchX: D.hitchX, door, doorHinge: 'front' });
    }

// The jack on a trailer's tongue: unhitched it stands on it with its coupler `lift` over a truck's ball, and on its wheels. (At the ball's own
// height the truck pushed the ball into the coupler as it backed up, and dragged it out sideways as it set off)
const TRIP_JACK = { back: 0.6, z: 0.18, lift: 0.22, crank: 0.16, ms: 2600 };
const TRIP_CRANK = 0.18;   // how long the winch's crank is
function trailerModel(lower) {
      const tk = trailerKindOf(lower) || TRAILER_KINDS[0];
      if (tk.key === 'aircraft trailer' && typeof planeTrailerModel === 'function') return planeTrailerModel();
      const steel = tk.key === 'lowboy' ? 0xf59e0b : 0x475569, dark = 0x1f2937, wood = 0x8a5a2b;
      const L = tk.deckLen, W = tk.width, y = tk.deckY;
      const b = group();
      const tongue = L / 2 + 1.6;
      let winch = null;
      // Frame rails and a deck (bunks for a boat, a plank deck otherwise)
      [-W / 2 + 0.08, W / 2 - 0.08].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(L, 0.16, 0.12), steel, { metalness: 0.6 }), 0, y - 0.12, z)));
      if (tk.key === 'boat trailer') {
        [-0.45, 0.45].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(L * 0.8, 0.12, 0.16), wood, { roughness: 0.9 }), -0.2, y, z)));
        for (let x = -L / 2 + 0.4; x < L / 2; x += 1.1) b.add(at(mesh(new THREE.BoxGeometry(0.12, 0.12, W), steel, { metalness: 0.6 }), x, y - 0.12, 0));
        // (the winch on its post on the tongue, ahead of the bow: a drum across, a crank on each end of its shaft, the strap)
        const wx = L / 2 + 1.15, wy = y + 0.5;
        b.add(rod([wx, 0.6, 0], [wx, wy, 0], 0.06, steel, { metalness: 0.6 }));
        const drum = at(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 12), dark), wx, wy, 0); drum.rotation.x = Math.PI / 2; b.add(drum);
        const crank = at(group(), wx, wy, 0);
        crank.add(rod([0, 0, -0.36], [0, 0, 0.36], 0.025, 0x9ca3af, { metalness: 0.8 }));
        [-1, 1].forEach(s => { crank.add(rod([0, 0, s * 0.36], [0, TRIP_CRANK * s, s * 0.36], 0.025, 0x9ca3af, { metalness: 0.8 })); crank.add(rod([0, TRIP_CRANK * s, s * 0.36], [0, TRIP_CRANK * s, s * 0.52], 0.035, 0x1f2937)); });
        b.add(crank);
        const strap = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), 0xf97316, { roughness: 0.8 }); strap.visible = false; strap.name = 'winch strap'; b.add(strap);
        winch = { x: wx, y: wy, crank, strap };
      } else {
        b.add(at(mesh(new THREE.BoxGeometry(L, 0.08, W), tk.key === 'lowboy' ? 0x52525b : wood, { roughness: 0.9 }), 0, y, 0));
        if (tk.key === 'lowboy') b.add(at(mesh(new THREE.BoxGeometry(1.4, 0.7, W), steel, { metalness: 0.5 }), L / 2 + 0.4, y + 0.3, 0)); // gooseneck
      }
      // Axles under the back half, with fenders
      const axles = tk.key === 'lowboy' ? [-L / 2 + 0.9, -L / 2 + 2.0] : [-0.35];
      axles.forEach(x => [-W / 2 - 0.2, W / 2 + 0.2].forEach(z => {
        b.add(at(wheel(0.36, 0.26), x, 0.36, z));
        b.add(at(mesh(new THREE.BoxGeometry(0.95, 0.06, 0.34), steel, { metalness: 0.5 }), x, 0.82, z));
      }));
      // A-frame tongue, coupler and a jack stand
      [-W / 2 + 0.1, W / 2 - 0.1].forEach(z => b.add(rod([L / 2 - 0.1, y - 0.12, z], [tongue - 0.15, 0.7, 0], 0.06, steel, { metalness: 0.6 })));
      b.add(at(mesh(new THREE.BoxGeometry(0.35, 0.14, 0.18), dark, { metalness: 0.7 }), tongue - 0.1, 0.74, 0));
      b.add(rod([tongue - TRIP_JACK.back, 0.7, TRIP_JACK.z], [tongue - TRIP_JACK.back, 0.06, TRIP_JACK.z], 0.04, dark));
      // (its leg slides out of that as he turns the crank on top, tripStandTrailer)
      const leg = rod([tongue - TRIP_JACK.back, 0.56, TRIP_JACK.z], [tongue - TRIP_JACK.back, 0.06, TRIP_JACK.z], 0.028, 0x9ca3af, { metalness: 0.8 }), legY = leg.position.y; leg.name = 'jack leg'; b.add(leg);
      const jackCrank = at(group(), tongue - TRIP_JACK.back, 0.74, TRIP_JACK.z);
      jackCrank.add(rod([0, -0.05, 0], [0, 0, 0], 0.02, 0x9ca3af)); jackCrank.add(rod([0, 0, 0], [-TRIP_JACK.crank, 0, 0], 0.02, 0x9ca3af)); jackCrank.add(rod([-TRIP_JACK.crank, 0, 0], [-TRIP_JACK.crank, 0.1, 0], 0.03, 0x1f2937));
      b.add(jackCrank);
      // Tail lights
      [-W / 2 + 0.1, W / 2 - 0.1].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.2), 0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.4 }), -L / 2 - 0.02, y - 0.05, z)));
      // Loading ramps, folded up until he lowers them (none on a boat trailer: they stood in the boat's way into the water)
      const ramp = group();
      if (tk.key !== 'boat trailer') [-0.45, 0.45].forEach(z => ramp.add(at(mesh(new THREE.BoxGeometry(2.0, 0.06, 0.4), 0x9ca3af, { metalness: 0.6 }), -1.0, 0, z)));
      ramp.position.set(-L / 2, y, 0);
      ramp.rotation.z = -1.4;
      b.add(ramp);
      // Straps, shown once something is tied down
      const straps = group();
      straps.visible = false;
      b.add(straps);
      return miniature(b, { trailerKey: tk.key, deckY: y + 0.05, deckLen: L, width: W, tongue, ramp, straps, winch, jack: { leg, legY, crank: jackCrank }, axleX: (axles[0] + axles[axles.length - 1]) / 2 });
    }

function ratchetStrapsModel() {
      const g = group();
      for (let i = 0; i < 3; i++) {
        const roll = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), 0xf97316, { roughness: 0.8 });
        roll.rotation.x = Math.PI / 2;
        g.add(at(roll, i * 0.27 - 0.27, 0.12, 0));
        g.add(at(mesh(new THREE.BoxGeometry(0.1, 0.05, 0.14), 0x9ca3af, { metalness: 0.8 }), i * 0.27 - 0.27, 0.26, 0));
      }
      return realSize(g);
    }

function tireChainsModel() {
      const g = group();
      for (let i = 0; i < 2; i++) {
        const ring = mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 20), 0x9ca3af, { metalness: 0.9, roughness: 0.3 });
        ring.rotation.x = Math.PI / 2;
        g.add(at(ring, i * 0.5 - 0.25, 0.04 + i * 0.06, 0));
      }
      return realSize(g);
    }

// items3d.js picks the first rule that matches, so these go in front of the truck/snowmobile/boat rules
if (typeof ITEM_MODEL_RULES !== 'undefined') {
  ITEM_MODEL_RULES.unshift(
    [/^(?!.*hitch).*(trailer|low-?boy|low-?bed|low ?loader)/, lower => (trailerKindOf(lower) ? trailerModel(lower) : null) || trailerModel('snowmobile trailer')],
    [/^(?!.*\bhitch(es)? for\b).*(\bpick-?up\b.*truck|\bpick-?up\b$)/, () => pickupTruckModel()],
    [/ratchet straps?|tie-?down straps?|cargo straps?/, () => ratchetStrapsModel()],
    [/tire chains|tyre chains|snow chains|load binders?/, () => tireChainsModel()]
  );
}
// Know-how: the pickup (gasoline) and towing a trailer, before the snowmobile and boat rules can claim them
if (typeof GEAR_KNOWHOW !== 'undefined') {
  GEAR_KNOWHOW.unshift(
    { key: 'towing', re: /trailer|low-?boy|low-?bed|low ?loader/i, label: 'a trailer', wiki: 'Trailer (vehicle)',
      how: 'Back the hitch ball under the coupler, drop it on and lock the latch, cross the safety chains, plug in the lights, and take corners wide.' },
    { key: 'pickup', re: PICKUP_RE, label: 'a pickup truck', wiki: 'Pickup truck', fuel: 'gasoline',
      how: 'Start it, check the mirrors, and remember a trailer behind you needs wide turns and gentle braking.' }
  );
}
if (typeof SKILL_WORDS !== 'undefined') SKILL_WORDS.unshift({ kind: 'pickup', re: /\bpick-?up( truck)?\b/i, verb: 'driving', noun: 'pickup truck' });

// --- Every frame: trailers follow their hitch, cargo rides on the deck ----------------------------
const tripRig = { ramp: null, reversing: false };
const tripV3 = new THREE.Vector3();

function tripMesh(v) {
      return v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] || null : null;
    }

function tripHitchX(tow) {
      const m = tripMesh(tow);
      if (!m) return -3.4;
      if (typeof m.userData.hitchX === 'number') return m.userData.hitchX;
      // The back of whatever it is (the dump truck's frame), measured once
      const keep = { p: m.position.clone(), r: m.rotation.clone() };
      m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m);
      m.position.copy(keep.p); m.rotation.copy(keep.r); m.updateMatrixWorld(true);
      m.userData.hitchX = box.min.x - 0.15;
      return m.userData.hitchX;
    }

// How far below its origin a vehicle's lowest point is, and how tall it is (measured once)
// How low a boat lies on its bunks (trailerModel: 0.45 out, their tops 0.01 over deckY; between them the cross members, 0.11 under it): by
// its hull there. (By the lowest point of all it hung over them: that was its oars')
function tripBunkRest(m) {
      const low = z => Math.min(...tripCut(m, m, 'z', z, true).filter(q => Math.abs(q.x + 0.2) < 2).map(q => q.y));
      const on = Math.min(...[-0.53, -0.45, -0.37, 0.37, 0.45, 0.53].map(low)) - 0.01, keel = Math.min(low(-0.02), low(0.02)) + 0.1, y = Math.min(on, keel);
      return Number.isFinite(y) ? y : null;
    }
function tripCargoBox(cargo) {
      const m = tripMesh(cargo);
      if (!m) return { bottom: 0, top: 1.2 };
      if (m.userData.tripBox) return m.userData.tripBox;
      const keep = { p: m.position.clone(), r: m.rotation.clone() };
      m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m);
      const rest = vehicleKindKey(cargo.name) === 'boat' ? tripBunkRest(m) : null;
      m.position.copy(keep.p); m.rotation.copy(keep.r); m.updateMatrixWorld(true);
      m.userData.tripBox = { bottom: rest === null ? box.min.y : rest, top: box.max.y, len: box.max.x - box.min.x };
      return m.userData.tripBox;
    }

// On its hitch: the coupler on the ball, the wheels on the ground. (Its slope came from the ground under its deck alone: on the beach the
// coupler stood in the air half a unit off the ball.) hitch: the ball, { x, y, z }; b: the way it points
const TRIP_COUPLER = 0.74, tripBallV = new THREE.Vector3();
// (tr: the trailer over it, still on its jack or on it again: so much higher)
function tripBall(tm, hx, tr = null) { tm.updateMatrixWorld(true); tripBallV.set(hx, TRIP_COUPLER, 0); tm.localToWorld(tripBallV); if (tr) tripBallV.y += TRIP_JACK.lift * tripJackUp(tr, true); return tripBallV; }
function tripHangTrailer(tr, m, ball, b) {
      const u = m.userData, L = u.tongue || 4, axle = u.axleX === undefined ? -0.35 : u.axleX, f = tripFwd(b);
      let pitch = m.rotation.z || 0, x = ball.x, z = ball.z, y = 0;
      for (let i = 0; i < 3; i++) {
        const c = Math.cos(pitch), s = Math.sin(pitch), out = L * c - TRIP_COUPLER * s;
        x = ball.x - f.x * out; z = ball.z - f.z * out;
        const g = getIslandGroundHeight(x + f.x * axle * c, z + f.z * axle * c);
        pitch = Math.asin(Math.max(-0.6, Math.min(0.6, (ball.y - g - TRIP_COUPLER * c) / (L - axle))));
        y = g - axle * Math.sin(pitch);
      }
      m.position.set(x, y, z);
      m.rotation.set(0, b, pitch);
      tr.x = x; tr.z = z; tr.rotY = b;
    }
// Unhitched, on its jack: the wheels on the ground and the coupler over the ground ahead of them, as high as he has cranked it
function tripStandTrailer(tr, m) {
      const u = m.userData, L = u.tongue || 4, axle = u.axleX === undefined ? -0.35 : u.axleX, x = tr.x, z = tr.z, b = tr.rotY || 0, f = tripFwd(b), up = TRIP_JACK.lift * tripJackUp(tr, false);
      const key = [x, z, b, up].join(); if (u.stands === key && u.standsAt && m.position.equals(u.standsAt)) return;
      let pitch = 0, y = 0;
      for (let i = 0; i < 3; i++) {
        const c = Math.cos(pitch), n = Math.sin(pitch), out = L * c - TRIP_COUPLER * n, g = getIslandGroundHeight(x + f.x * axle * c, z + f.z * axle * c);
        pitch = Math.asin(Math.max(-0.6, Math.min(0.6, (getIslandGroundHeight(x + f.x * out, z + f.z * out) + up + TRIP_COUPLER * (1 - c) - g) / (L - axle))));
        y = g - axle * Math.sin(pitch);
      }
      m.position.set(x, y, z); m.rotation.set(0, b, pitch);
      u.stands = key; u.standsAt = m.position.clone();
    }
// How far its jack is out, 0 to 1 (one of an older save: up when it stands by itself, in when it is on a truck)
function tripJackUp(tr, hitched) { return Number.isFinite(tr.jack) ? tr.jack : hitched ? 0 : 1; }
function tripJackShow(tr, m, hitched) {
      const J = m.userData.jack, k = tripJackUp(tr, hitched);
      if (J && J.at !== k) { J.at = k; J.leg.position.y = J.legY - k * (TRIP_JACK.lift + 0.04); J.crank.rotation.y = k * Math.PI * 6; }
    }
// He walks to the jack on his own side of the tongue and cranks: up off the ball (1), or down onto it (0)
async function tripJack(trailer, to) {
      const rm = tripMesh(trailer), J = rm && rm.userData.jack, from = tripJackUp(trailer, true);
      if (!J || from === to) return;
      const b = trailer.rotY || 0, u = (rm.userData.tongue || 4) - TRIP_JACK.back, k = (state.botPos.x - trailer.x) * Math.sin(b) + (state.botPos.z - trailer.z) * Math.cos(b) < 0 ? -1 : 1, hand = new THREE.Vector3();
      await keloGoTo(tripBeside(trailer, trailer, u, TRIP_JACK.z + 0.75 * k), 25000, 2);
      const spot = tripBeside(trailer, trailer, u, TRIP_JACK.z), near = Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) < 1.6;
      const grip = () => { hand.set(-TRIP_JACK.crank, 0.05, 0); return J.crank.localToWorld(hand); };
      if (near) { state.targetPos = { ...state.botPos }; state.botRotY = Math.atan2(spot.x - state.botPos.x, spot.z - state.botPos.z); setKeloReach(grip, 60000); await tripSleep(600); }
      try { const ran = keloClock(); for (let q = 0; q < 1; await keloNextFrame()) { q = Math.min(1, ran() / TRIP_JACK.ms); trailer.jack = from + (to - from) * q; } }
      finally { trailer.jack = to; if (near) clearKeloReach(grip); }
    }
function tripPlaceTrailer(tr, m, x, z, b) {
      if (m.userData.jack) { Object.assign(tr, { x, z, rotY: b }); tripStandTrailer(tr, m); return; }
      const u = m.userData, half = (u.deckLen || 4.8) / 2;
      const hf = getIslandGroundHeight(x + Math.cos(b) * half, z - Math.sin(b) * half);
      const hr = getIslandGroundHeight(x - Math.cos(b) * half, z + Math.sin(b) * half);
      const pitch = Math.atan2(hf - hr, half * 2);
      m.position.set(x, (hf + hr) / 2, z);
      m.rotation.set(0, b, pitch);
      tr.x = x; tr.z = z; tr.rotY = b;
    }

// The strap from the winch to the bow eye, tight, and the crank as far round as the strap that is on the drum
const tripWinchV = new THREE.Vector3(), tripWinchW = new THREE.Vector3(), TRIP_BOW = { x: 2.85, y: 0.75 }, TRIP_DRUM = 0.35;
function tripWinchFrame(sl, cm) {
      const rm = sl.winch, W = rm.userData.winch;
      cm.updateMatrixWorld(true); rm.updateMatrixWorld(true);
      tripWinchV.set(TRIP_BOW.x, TRIP_BOW.y, 0); cm.localToWorld(tripWinchV); rm.worldToLocal(tripWinchV);
      tripWinchW.set(W.x - tripWinchV.x, W.y - tripWinchV.y, -tripWinchV.z);
      const L = tripWinchW.length();
      if (sl.first === undefined) { sl.first = L; sl.turn = W.crank.rotation.z; }
      W.strap.visible = true;
      W.strap.position.set((W.x + tripWinchV.x) / 2, (W.y + tripWinchV.y) / 2, tripWinchV.z / 2);
      W.strap.scale.set(1, Math.max(0.01, L), 1);
      if (L > 1e-6) W.strap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tripWinchW.multiplyScalar(1 / L));
      W.crank.rotation.z = sl.turn + (sl.first - L) / TRIP_DRUM;
    }
// Is it on a trailer, or on its way up or down one?
function tripOnTrailer(v) {
      const ts = state.tripState, sl = tripRig.slide;
      return Boolean((sl && sl.deck && sl.cargoId === v.id) || (ts && ts.loads && Object.values(ts.loads).includes(v.id)));
    }
function tripFrame() {
      const ts = state.tripState, on = ts && ts.hitch ? ts.hitch.trailer : null;
      for (const v of state.vehicles) if (v.kind === 'trailer') { const m = tripMesh(v); if (!m || !m.userData.jack) continue; tripJackShow(v, m, v.id === on); if (v.id !== on) tripStandTrailer(v, m); }
      if (!ts) return;
      // A hitched trailer follows the ball: its tongue points at the hitch, its axle trails behind
      const h = ts.hitch;
      if (h && state.riding === h.tow) {
        const tow = state.vehicles.find(v => v.id === h.tow), tr = state.vehicles.find(v => v.id === h.trailer);
        const tm = tripMesh(tow), rm = tripMesh(tr);
        if (tow && tr && tm && rm) {
          // (it points at the very ball it hangs on, which leans with the truck: aimed at the place on the flat below it, the hand's width
          // between the two turned the trailer back a little every frame, and in a long bend it stopped following)
          const ball = tripBall(tm, tripHitchX(tow), tr), dx = ball.x - tr.x, dz = ball.z - tr.z;
          const b = tripRig.backing !== undefined ? tripRig.backing : Math.hypot(dx, dz) > 0.01 ? Math.atan2(-dz, dx) : (tr.rotY || 0);   // (backing: as planned, tripBackTrailer)
          tripHangTrailer(tr, rm, ball, b);
        }
      }
      // (he is out of the truck: the trailer still hangs on the ball; it jumped up 19 cm on the beach)
      else if (h) { const tr = state.vehicles.find(v => v.id === h.trailer), rm = tr && tripMesh(tr), tw = state.vehicles.find(v => v.id === h.tow), tm = tw && tripMesh(tw); if (rm && tm) tripHangTrailer(tr, rm, tripBall(tm, tripHitchX(tw), tr), tr.rotY || 0); }
      // Winching a boat on or floating it off: it slides between the deck and the water
      const sl = tripRig.slide;
      if (sl) {
        const cm = tripMesh(state.vehicles.find(v => v.id === sl.cargoId));
        if (cm) {
          // (winched: round onto the trailer's line first, then straight up it)
          const w = sl.lineAt ? 0.2 : 0, p = w ? Math.max(0, (sl.p - w) / (1 - w)) : sl.p;
          if (w && sl.p < w) { const k = sl.p / w; cm.position.set(sl.from.x + (sl.lineAt.x - sl.from.x) * k, sl.from.y, sl.from.z + (sl.lineAt.z - sl.from.z) * k); }
          else if (w) cm.position.set(sl.lineAt.x + (sl.to.x - sl.lineAt.x) * p, sl.from.y + (sl.to.y - sl.from.y) * p, sl.lineAt.z + (sl.to.z - sl.lineAt.z) * p);
          else cm.position.set(sl.from.x + (sl.to.x - sl.from.x) * p, sl.from.y + (sl.to.y - sl.from.y) * p, sl.from.z + (sl.to.z - sl.from.z) * p);
          cm.rotation.set(0, sl.b, 0);
          // (on the trailer's own slope till the water carries it)
          if (sl.deck) {
            const d = Math.hypot(cm.position.x - sl.deck.x, cm.position.z - sl.deck.z), line = sl.deck.y - d * Math.tan(sl.pitch), afloat = WATER_LEVEL - 0.05;
            cm.position.y = Math.max(line, afloat);
            cm.rotation.x = 0;
            // (lifted off, it comes level only as far as its bow stays clear of the bunks)
            const far = Math.max(...[sl.from, sl.to, sl.lineAt].map(q => (q ? Math.hypot(q.x - sl.deck.x, q.z - sl.deck.z) : 0)).filter((q, i) => i === 2 || !sl.lineAt));   // (where it lies free: level there)
            cm.rotation.z = Math.atan(Math.max(0, Math.tan(sl.pitch) - Math.max(0, afloat - line - 0.1) / 3.4)) * Math.max(0, Math.min(1, (far - d) / 0.6));
          }
          if (sl.winch) tripWinchFrame(sl, cm);
        }
      }
      // Anything strapped on a trailer sits on its deck and goes where it goes
      Object.keys(ts.loads || {}).forEach(tid => {
        const tr = state.vehicles.find(v => v.id === tid), cargo = state.vehicles.find(v => v.id === ts.loads[tid]);
        const rm = tripMesh(tr), cm = tripMesh(cargo);
        if (!rm || !cm || state.riding === cargo.id || (sl && sl.cargoId === cargo.id)) return;
        if (!(h && h.trailer === tid)) tripPlaceTrailer(tr, rm, tr.x, tr.z, tr.rotY || 0);
        rm.updateMatrixWorld(true);
        const box = tripCargoBox(cargo);
        tripV3.set(0, (rm.userData.deckY || 0.7) - box.bottom, 0);
        rm.localToWorld(tripV3);
        cm.position.copy(tripV3);
        cm.rotation.set(0, rm.rotation.y, rm.rotation.z);
        cargo.x = tr.x; cargo.z = tr.z; cargo.rotY = tr.rotY;
      });
      // Riding up or down a ramp: lift the vehicle (and him in its seat) along the slope
      const r = tripRig.ramp;
      if (r && state.riding === r.cargoId) {
        const cm = tripMesh(state.vehicles.find(v => v.id === r.cargoId));
        if (cm) {
          const len = Math.hypot(r.to.x - r.from.x, r.to.z - r.from.z) || 1;
          const p = Math.max(0, Math.min(1, ((state.botPos.x - r.from.x) * (r.to.x - r.from.x) + (state.botPos.z - r.from.z) * (r.to.z - r.from.z)) / (len * len)));
          const ground = getIslandGroundHeight(state.botPos.x, state.botPos.z);
          const y = r.from.y + (r.to.y - r.from.y) * Math.min(1, p / 0.55);
          const lift = y - ground;
          cm.position.y += lift;
          cm.rotation.z = p > 0.02 && p < 0.55 ? Math.atan2(r.to.y - r.from.y, len * 0.55) : 0;
          if (typeof keloGroup !== 'undefined') keloGroup.position.y += lift;
        }
      }
    }

// A new trailer parks in the trailer row; a new boat goes on an empty boat trailer if he has one
if (typeof registerVehicle === 'function') {
  const registerVehicleBeforeTrips = registerVehicle;
  registerVehicle = function (name) {
    const v = registerVehicleBeforeTrips(name);
    if (v && trailerKindOf(v.name)) { parkNewTrailer(v); renderVehicles3D(); }
    else if (v && vehicleKindKey(v.name) === 'boat' && stowBoatOnTrailer(v)) renderVehicles3D();
    return v;
  };
}

// Run right after updateVehicles in the same frame (js/scene.js calls it by name)
if (typeof updateVehicles === 'function') {
  const updateVehiclesBeforeTrips = updateVehicles;
  updateVehicles = function (t) {
    updateVehiclesBeforeTrips(t);
    try { tripFrame(); } catch (e) { /* never break the frame */ }
  };
}

// --- The trip planner ------------------------------------------------------------------------------
const TRIP_PLACES = {
  // (the real slopes, js/sitedata.js: at 50, -16, where the slope of the old map was, the Workshop stands. BUG-356)
  mountain: { x: SITE.overlook.x, z: SITE.overlook.z, label: 'up the mountain', mountain: true },
  lake: { x: 14, z: 37, label: 'out on the lake' }   // (past Ogopogo's water, js/vehicles.js BOAT_OGOPOGO: at z 30 he swam into the boat while it lay there)
};
// Where a trailered boat is backed into the water: the beach below the vehicle yard, down the gravel lane to it (js/roads.js
// boat_lane). shoreZ: the water's edge there; the rest as far from it as they were from the old shore
const BOAT_LAUNCH = { x: 27, pullOutZ: 11.7, startZ: 19.9, trailerZ: 26.4, waterZ: 30.4, shoreZ: 24.4 };   // (3 u east of where it was: room there for a long straight pull, the trailer out of the lake and off the yard's fence)
const BOAT_LANDING = [{ x: 32.5, z: 36 }, { x: 32.5, z: 30 }];   // (rowed in: out past the trailer, then nose to the beach on its shallow side)
const TRIP_RIDE_RANGE = 30; // how far he rides on its own ground before turning back (on snow, and once hauled there)
// What has wheels takes him across the whole valley: with 30 units (19 m) his bike's place decided whether he got to the mountain at all,
// from the shore 47 units away "it can't get there" (BUG-347; the e-scooter and the trucks the same). The fuel is worked out from the way
const TRIP_WHEELS_RANGE = 240;
const TRIP_ROAD_BENDS = 1.5;   // (the way by the roads against the straight line: from the vehicle yard to the Quarry Haul Road's end 318 u for 240)
const TOW_KINDS = { snowmobile: ['pickup', 'dump truck'], boat: ['pickup', 'dump truck'], excavator: ['dump truck'] };
const TRIP_VERBS = { snowmobile: 'ride the snowmobile', boat: 'take the boat', excavator: 'take the excavator', bike: 'ride my bike', pickup: 'drive the pickup', 'dump truck': 'drive the dump truck', helicopter: 'fly the helicopter', balloon: 'fly the balloon' };

function tripPlain(name) {
      return String(name || '').replace(/^(an?|the|my)\s+/i, '');
    }

const TRIP_MEADOW = { x: -58, z: -9 };
function tripDestination(to, key) {
      if (to && typeof to === 'object' && Number.isFinite(to.x) && Number.isFinite(to.z)) return { x: to.x, z: to.z, label: to.label || 'over there' };
      const t = String(to || '').toLowerCase();
      if (/lake|water|beach|launch|fish|paddle|row/.test(t)) return { ...TRIP_PLACES.lake };
      if (/mountain|snow|peak|slope|summit|ridge|alpine/.test(t)) return { ...TRIP_PLACES.mountain };
      const loc = t && Object.entries(TOWN_LOCATIONS).find(([k, l]) => t.includes(k.replace(/_/g, ' ')) || (l.building && t.includes(String(l.building).toLowerCase())));
      if (loc) return { x: loc[1].x, z: loc[1].z, label: loc[1].building || loc[0] };
      if (key === 'snowmobile') return { ...TRIP_PLACES.mountain };
      if (key === 'boat') return { ...TRIP_PLACES.lake };
      // Somewhere a good ride away on open ground. (What has a motor stops at the meadow's west side, on West Road: the spot by the cafe is on the very edge of
      // where no vehicle goes, js/sitedata.js townNoVehicles: the combine shunted before it for three minutes and could not turn back from there)
      if (key && !/^(bike|scooter|helicopter|balloon|airplane)$/.test(key)) return { x: TRIP_MEADOW.x, z: TRIP_MEADOW.z, label: 'the meadow' };
      const home = TOWN_LOCATIONS.meadow || { x: -20, z: 0 };
      return { x: home.x, z: home.z, label: 'the meadow' };
    }

function findTripVehicle(name) {
      const t = String(name || '').toLowerCase().trim();
      if (!t) return null;
      return state.vehicles.find(v => v.name.toLowerCase() === t)
        || state.vehicles.find(v => t.includes(tripPlain(v.name).toLowerCase()) || tripPlain(v.name).toLowerCase().includes(tripPlain(t)))
        || state.vehicles.find(v => vehicleKindKey(v.name) === vehicleKindKey(t) && vehicleKindKey(t))
        || state.vehicles.find(v => (VEHICLE_KIND_WORDS[vehicleKindKey(v.name)] || '').split(' ').some(w => w.length > 3 && t.includes(w)))
        || null;
    }

// Where a vehicle is, as he'd say it (never coordinates)
function vehicleLocationLabel(v) {
      const tr = tripLoadOf(v);
      if (tr) return `on the ${tripPlain(tr.name).toLowerCase()}`;
      const ts = state.tripState || {};
      if (ts.hitch && ts.hitch.trailer === v.id) return 'hitched to the ' + tripPlain((state.vehicles.find(o => o.id === ts.hitch.tow) || {}).name || 'truck').toLowerCase();
      if (typeof inParkingArea === 'function' && inParkingArea(v.x, v.z, 0.5)) {
        if (AIR_SLOTS.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < PAD_RADIUS)) return 'the helipad';
        if (BALLOON_SLOTS.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < PAD_RADIUS)) return 'the balloon field';
        return 'the vehicle yard';
      }
      if (TRAILER_SLOTS.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 4)) return 'the trailer row by the yard';
      if (DOCK_SLOTS.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 3)) return 'the dock';
      if (v.z > 9.2 && v.z > siteShoreZ(v.x)) return 'out on the lake';
      if (v.z > 9.2) return 'the shore south of the Workshop';
      if (v.z < valleyFootZ(v.x)) return 'up the mountain';
      const near = Object.values(TOWN_LOCATIONS).filter(l => l.building).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0];
      return near ? `near the ${near.building}` : 'out in the valley';
    }

// Does it go by road itself? (not an airplane on its wheels, nor what crawls, rolls at a walk or runs on snow)
function tripOnWheels(v) { const t = typeof vehicleTypeFor === 'function' && vehicleTypeFor(v.name), key = vehicleKindKey(v.name); return Boolean(t && t.mode === 'land' && !/^(excavator|snowmobile|dozer|paver|soilroller|tandemroller|crusher|screener|screen)$/.test(key)); }
// In a building, or so close that nothing on wheels stands there
function tripIndoors(x, z) {
      return Boolean((typeof workshopBuildingAt === 'function' && workshopBuildingAt(x, z, 2.5)) || (typeof townBuildingAt === 'function' && townBuildingAt(x, z, 2.5)));
    }
// Does it go on that trailer's deck, as wide and as long as it is on the ground? (The excavator is 3.9 u wide, the lowboy's deck 2.6:
// he hitched it up, drove to it and turned back, BUG-337)
function tripFits(v, tk) {
      const m = tk && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m || !m.isObject3D || typeof parkBody !== 'function' || typeof drvSize !== 'function') return true;
      return drvSize(v, m).half * 2 <= tk.width + 0.6 && parkBody(v, m).len <= tk.deckLen + 1;
    }
// Too big for his lowboy: on the low-loader (js/lowloader.js), to the nearest place there where that can let it down
const TRIP_DOWN_NEAR = 90, TRIP_DOWN_APART = 16, TRIP_DOWN_TRIES = 8, TRIP_HOME_NEAR = 50;
function* planLowloaderTrip(plan, cells, why0, learnFor, fuelFor) {
      const v = plan.vehicle, dest = plan.dest, plain = tripPlain(v.name).toLowerCase(), ll = state.vehicles.find(o => o.kind === 'lowloader') || null;
      plan.mode = 'lowloader'; plan.lowloader = ll;
      plan.reasoning = `I want to ${TRIP_VERBS.excavator} ${dest.label}, but ${why0}, and it's too wide for a lowboy trailer. It goes on the low-loader: up the ramps, chained down, driven there and unloaded.`;
      if (!ll) { plan.missing.push({ item: LOWLOADER_ASK, category: 'vehicle', why: `The ${plain} is too big for a trailer behind the dump truck.` }); return plan; }
      const from = tripCellAt(cells, ll.x, ll.z), flood = yield* tripFloodSteps(cells, 'dump truck', [from]), near = [];
      cells.forEach((c, k) => { const d = Math.hypot(c.x - dest.x, c.z - dest.z); if (Number.isFinite(flood.dist[k]) && d < TRIP_DOWN_NEAR && !c.water) near.push({ c, d, k }); });
      // (the nearest few, apart from each other: which of them the rig gets to and out of again is worked out as he sets off)
      const at = [];
      for (const q of near.sort((a, b) => a.d - b.d)) { if (at.length >= TRIP_DOWN_TRIES) break; yield; if (tripIndoors(q.c.x, q.c.z) || (typeof inTownNoVehicles === 'function' && inTownNoVehicles(q.c.x, q.c.z))) continue; if (!at.some(p => Math.hypot(p.c.x - q.c.x, p.c.z - q.c.z) < TRIP_DOWN_APART) && (typeof llUnloadRoom !== 'function' || llUnloadRoom(ll, v, q.c))) at.push(q); }
      if (!at.length) return { ...plan, ok: false, why: `I'd like to ${TRIP_VERBS.excavator} ${dest.label}, but ${why0}, and there's no room near there for the low-loader to let it down.` };
      plan.drops = at.map(q => ({ x: q.c.x, z: q.c.z })); plan.drop = plan.drops[0]; plan.length = Math.max(...at.map(q => flood.dist[q.k]));
      learnFor(ll); fuelFor(ll, plan.length + Math.hypot(v.x - ll.x, v.z - ll.z)); fuelFor(v, 10);
      return plan;
    }
async function runLowloaderTrip(plan) {
      const v = plan.vehicle, plain = tripPlain(v.name).toLowerCase(), trailer = tripLoadOf(v);
      if (trailer) { await tripStrap(trailer, false); if ((await tripUnload(v, trailer)) === false) return tripStop(`I couldn't get up to the ${plain} on its trailer, so the trip waits.`); }
      const home = { x: v.x, z: v.z }, rotY = v.rotY || 0;
      if (typeof llUnloadSpot === 'function') {
        state.speechBubble = `Working out where the low-loader has room to let the ${plain} down, and to get home again.`;
        renderAllUI();
        const at = await llUnloadSpot(plan.lowloader, v, plan.drops);
        if (!at) return tripStop(`There's no room near there for the low-loader to turn. The ${plain} stays where it is.`);
        plan.drop = at;
      }
      if ((await driveVehicle(v, plan.drop, `Taking the ${plain} ${plan.dest.label}`)) === false && Math.hypot(v.x - home.x, v.z - home.z) < 10) return tripStop(state.speechBubble || `The ${plain} stays where it is: the low-loader can't take it there.`);
      state.speechBubble = `Here we are, the ${plain} on its own tracks again.`;
      renderAllUI();
      await tripSleep(2500);
      // (let down as near its place as the rig has room, and the rest on its own tracks)
      const ll = plan.lowloader; let down = home;
      if (typeof llUnloadRoom === 'function' && !llUnloadRoom(ll, v, home)) {
        const near = [], at = []; for (let r = 8; r <= TRIP_HOME_NEAR; r += 6) for (let a = 0; a < 16; a++) near.push({ x: home.x + Math.cos(a * Math.PI / 8) * r, z: home.z + Math.sin(a * Math.PI / 8) * r });
        for (const q of near) if (at.length < TRIP_DOWN_TRIES && !at.some(p => Math.hypot(p.x - q.x, p.z - q.z) < TRIP_DOWN_APART / 2) && !(typeof drvBadGround === 'function' && drvBadGround(q.x, q.z)) && llUnloadRoom(ll, v, q)) at.push(q);
        down = await llUnloadSpot(ll, v, at) || home;
      }
      if (down !== home && (await driveVehicle(v, down, `Bringing the ${plain} home`)) === false) return tripStop(`I couldn't get the ${plain} all the way home. I'll fetch it another time.`);
      return (await driveVehicle(v, home, `Bringing the ${plain} home`, { rotY, ownPower: down !== home })) === false && Math.hypot(v.x - home.x, v.z - home.z) > 12 ? tripStop(`I couldn't get the ${plain} all the way home. I'll fetch it another time.`) : true;
    }
// To the mountain, which lies past the trip grid: wheels go by the roads to where the Quarry Haul Road ends nearest to it and he
// walks up from there; a snowmobile goes up the slope itself when snow lies all the way. Null: neither (no snow under the
// snowmobile, or it is on its trailer), so the plan below looks for snow a truck can haul it to, and is not called the mountain
function tripUpTheMountain(plan, plain) {
      const v = plan.vehicle, key = plan.key, up = SITE.overlook, end = up.roadEnd;
      // (js/seasons.js snowLies ends at the old map's edge, z -232: past it the height tells, as the drawn snow does)
      const past = p => typeof snowOffHomeMap === 'function' && snowOffHomeMap(p) && p.x < SITE.valley.maxX && !['la', 'leaving-la'].includes(typeof laTripPhase === 'function' ? laTripPhase() : '');
      const lies = p => typeof snowLies === 'function' && (snowLies(p) || (past(p) && getAnalyticalGroundHeight(p.x, p.z) > SNOW_LINE[currentSeason()]));
      if (key === 'excavator') return { ...plan, ok: false, why: `There is no road up the mountain for the ${plain}, and it is much too far to crawl.` };
      if (tripOnWheels(v)) {
        const snow = lies(end);
        if (snow && (key === 'bike' || key === 'scooter')) return { ...plan, ok: false, why: `There's snow on the road to the mountain, and the ${plain} is no good in snow.` };
        if (snow && (key === 'pickup' || key === 'dump truck') && !tripHasChains()) return { ...plan, ok: false, why: `There's snow on the road to the mountain, and the ${plain} has no chains on its tires.` };
        // (up through deep snow only with something on his feet: else as far as the road goes, and the card says that)
        if (lies(up) && !(typeof snowWorn === 'function' && snowWorn())) plan.dest = { x: end.x, z: end.z, label: 'to the foot of the mountain' };
        else plan.walkTo = { x: up.x, z: up.z };
        return { ...plan, onTheMountain: true, route: [{ x: end.x, z: end.z }], length: Math.hypot(end.x - v.x, end.z - v.z) * TRIP_ROAD_BENDS };
      }
      if (key === 'snowmobile') {
        // (it may stand a few steps off the snow, on the beach or in a hall: 12 u are rolled over anything)
        const snowBy = [0, 6, 12].some(r => [0, 1, 2, 3, 4, 5, 6, 7].some(k => lies({ x: v.x + Math.sin(k * Math.PI / 4) * r, z: v.z + Math.cos(k * Math.PI / 4) * r })));
        if (!tripLoadOf(v) && snowBy && lies(end) && lies(up)) return { ...plan, onTheMountain: true, route: [{ x: up.x, z: up.z }], length: Math.hypot(up.x - v.x, up.z - v.z) * TRIP_ROAD_BENDS };
        plan.dest = { ...plan.dest, label: 'out on the snow', mountain: false };
      }
      return null;
    }
// Plan a trip: which vehicle does which leg, what it needs, and why
function planTrip(v, to) { return tripAtOnce(planTripSteps(v, to)); }
// (the same plan a few milliseconds a frame, for him who can wait for it: all of it as a trip began was 0.2 s in one frame)
async function planTripSlow(v, to) {
      if (typeof planTripSteps !== 'function' || typeof articInSlices !== 'function') return planTrip(v, to);
      state.isPracticing = true;   // (at it: nothing else is begun meanwhile)
      try { return await articInSlices(planTripSteps(v, to)); } finally { state.isPracticing = false; }
    }
function* planTripSteps(v, to) {
      const key = vehicleKindKey(v.name);
      const dest = tripDestination(to, key);
      const plain = tripPlain(v.name);
      const plan = { ok: true, key, vehicle: v, dest, mode: 'direct', missing: [], learn: [], fuel: [], why: '', reasoning: '' };
      // There and back, plus the bits in between (hitching, lining up, parking) and the bends a route
      // really takes: a quarter extra and a few units more, so a tank doesn't run dry on the way home
      const fuelFor = (veh, length) => {
        if (typeof fuelNeededBy !== 'function' || !fuelNeededBy(veh)) return;
        plan.fuel.push({ v: veh, need: Math.min(100, Math.ceil((length * 2 + 12) * (typeof fuelPerUnit === 'function' ? fuelPerUnit(veh) : FUEL_PER_UNIT) * 1.25)) });   // (its real-size use, js/vehicles.js VEHICLE_FUEL)
      };
      const learnFor = veh => { const r = typeof knowHowRule === 'function' && knowHowRule(veh.name); if (r && !state.knowHow[r.key]) plan.learn.push(veh.name); };
      if (key && (key.includes('trailer') || key === 'lowboy')) return { ...plan, ok: false, why: `The ${plain} has no engine. It only goes where a truck pulls it.` };
      learnFor(v);
      if (key === 'balloon') { plan.mode = 'balloon'; return plan; }
      if (key === 'helicopter') {
        // Somewhere flat and open to set down near where he wants to go
        // (looked at round the place itself: the grid is the old island's, the farm, the pad and the mountain lie past it)
        yield;
        const cells = tripCellsRound(dest, dest.mountain ? 12 : 14);
        const flat = c => !c.water && !(c.x > TOWN.minX && c.x < TOWN.maxX && c.z > TOWN.minZ && c.z < TOWN.maxZ)
          && Math.abs(getAnalyticalGroundHeight(c.x + 2, c.z) - getAnalyticalGroundHeight(c.x - 2, c.z)) < 1.2 && Math.abs(getAnalyticalGroundHeight(c.x, c.z + 2) - getAnalyticalGroundHeight(c.x, c.z - 2)) < 1.2;
        const near = cells.filter(flat).sort((a, b) => Math.hypot(a.x - dest.x, a.z - dest.z) - Math.hypot(b.x - dest.x, b.z - dest.z));
        // (room for its rotor first, js/vehicles.js airLandingClear: no tree, road, rails, runway, vehicle or animal under it)
        const spot = (typeof airLandingClear === 'function' && near.find(c => airLandingClear(c.x, c.z))) || near[0];
        if (!spot || Math.hypot(spot.x - dest.x, spot.z - dest.z) > 14) return { ...plan, ok: false, why: `There's nowhere flat and open to land the ${plain} near there.` };
        if (typeof safeToFly === 'function' && !safeToFly(v)) return { ...plan, ok: false, why: `It's too windy to fly the ${plain} right now.` };
        plan.mode = 'fly';
        plan.landing = { x: spot.x, z: spot.z };
        fuelFor(v, Math.hypot(spot.x - v.x, spot.z - v.z));
        return plan;
      }
      if (key === 'boat' && !boatOnLand(v)) {
        if (typeof lakeFrozen === 'function' && lakeFrozen()) return { ...plan, ok: false, why: 'The lake is frozen, so the boat stays put until spring.' };
        plan.mode = 'boat-dock';
        return plan;
      }
      if (dest.mountain) {
        yield;
        const up = tripUpTheMountain(plan, plain);
        if (up) { if (up.ok) fuelFor(v, up.length); return up; }
      }
      const cells = yield* tripGridSteps();
      const startAt = tripLoadOf(v) || v;
      const start = tripCellAt(cells, startAt.x, startAt.z);
      // The reachable spot closest to where he wants to be, within a fair ride (fuel for there and back)
      const goalOf = (flood, near = dest, range = Infinity, may = null) => {
        let best = null, bestScore = Infinity;
        cells.forEach((c, k) => {
          if (!Number.isFinite(flood.dist[k]) || flood.dist[k] > range) return;
          const score = Math.hypot(c.x - near.x, c.z - near.z) - (key === 'snowmobile' ? Math.min(c.h, 12) * 0.25 : 0);
          if (score < bestScore && (!may || may(c))) { bestScore = score; best = c; }
        });
        return best;
      };
      // 1. Can it get there by itself?
      if (key !== 'boat') {
        const own = yield* tripFloodSteps(cells, key, [start]);
        yield;
        // (on wheels: to open ground, not to a point inside the Workshop, which stands where the slope of the old map was)
        const wheels = tripOnWheels(v), open = c => !tripIndoors(c.x, c.z);
        if (wheels) { let to = null, d0 = Infinity; cells.forEach(c => { const d = Math.hypot(c.x - dest.x, c.z - dest.z); if (d < d0 && !c.water && open(c)) { d0 = d; to = c; } }); if (to && tripIndoors(dest.x, dest.z)) Object.assign(dest, { x: to.x, z: to.z }); }
        const goal = goalOf(own, dest, wheels ? TRIP_WHEELS_RANGE : TRIP_RIDE_RANGE, wheels ? open : null);
        const path = goal && tripPathTo(cells, own, goal);
        const len = path ? tripLength(tripSimplify(path)) : 0;
        const startsOnIt = key === 'snowmobile' ? start.snow : !(key === 'bike' && start.snow);
        const close = goal && Math.hypot(goal.x - dest.x, goal.z - dest.z) < (key === 'snowmobile' ? 18 : 10);
        if (startsOnIt && close && len > 4 && !(key === 'excavator' && len > VEHICLE_TERRAIN.excavator.reach)) {
          plan.route = tripSimplify(path);
          plan.length = len;
          fuelFor(v, len);
          return plan;
        }
      }
      // 2. Not by itself. Can it be hauled there?
      const tows = TOW_KINDS[key];
      const why0 = key === 'snowmobile' ? (start.snow ? `the snow doesn't reach all the way there` : `there's no snow between here and there, and a snowmobile just bogs down on dry ground`)
        : key === 'boat' ? `it's sitting on dry land, and a boat only goes on water`
        : key === 'excavator' ? `it's too far to crawl an excavator on its tracks`
        : `the ${plain} can't get there: it's for ${(VEHICLE_TERRAIN[key] || {}).text || 'other ground'}`;
      if (!tows) return { ...plan, ok: false, why: `I'd like to ${TRIP_VERBS[key] || 'go'} ${dest.label}, but ${why0}.` };
      const tk = TRAILER_KINDS.find(t => t.carries === key);
      if (key === 'excavator' && !tripFits(v, tk)) return yield* planLowloaderTrip(plan, cells, why0, learnFor, fuelFor);
      plan.mode = 'haul';
      const tow = state.vehicles.find(o => tows.includes(vehicleKindKey(o.name)) && o !== v) || null;
      const towKey = tow ? vehicleKindKey(tow.name) : tows[0];
      const trailer = trailerFor(key);
      Object.assign(plan, { tow, towKey, trailer, trailerKind: tk });
      const towFrom = tow ? tripCellAt(cells, tow.x, tow.z) : tripCellAt(cells, 24, -1);
      // The truck keeps to dry ground if it can; only with nowhere dry to go does it plan on tire chains
      const towFloodWith = function* (chains) {
        const job = tripFloodSteps(cells, towKey, [towFrom]);
        for (;;) { let q; tripAssumeChains = chains; try { q = job.next(); } finally { tripAssumeChains = false; } if (q.done) return q.value; yield; }
      };
      let towFlood = yield* towFloodWith(false);
      let drop = null, cargoRoute = null;
      const findDrop = function* () {
      yield;
      drop = null; cargoRoute = null;
      if (key === 'boat') {
        // Back it down the beach below the yard into the water
        drop = tripCellAt(cells, BOAT_LAUNCH.x, BOAT_LAUNCH.startZ);
        if (!Number.isFinite(towFlood.dist[drop.j * TRIP_GRID.nx + drop.i])) drop = null;
        if (typeof lakeFrozen === 'function' && lakeFrozen()) plan.frozen = 'The lake is frozen solid, so there is nowhere to launch the boat until spring.';
      } else if (key === 'excavator') {
        drop = goalOf(towFlood);
        if (drop) {
          const own = yield* tripFloodSteps(cells, key, [drop]);
          const g = goalOf(own);
          const p = g && tripPathTo(cells, own, g);
          cargoRoute = p && tripLength(tripSimplify(p)) <= VEHICLE_TERRAIN.excavator.reach ? tripSimplify(p) : [{ x: drop.x, z: drop.z }];
        }
      } else {
        // Where its own ground begins next to somewhere the truck can reach
        const G = TRIP_GRID, sources = [], from = new Map();
        cells.forEach((c, k) => {
          if (!Number.isFinite(towFlood.dist[k])) return;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const i = c.i + di, j = c.j + dj;
            if (i < 0 || j < 0 || i >= G.nx || j >= G.nz) continue;
            const n = cells[j * G.nx + i];
            if (tripCanStep(key, c, n)) {
              const prevBest = from.get(n);
              if (!prevBest || towFlood.dist[k] < towFlood.dist[prevBest.j * G.nx + prevBest.i]) from.set(n, c);
              if (!sources.includes(n)) sources.push(n);
            }
          }
        });
        if (sources.length) {
          yield;
          const flood = yield* tripFloodSteps(cells, key, sources);
          const goal = goalOf(flood, dest, TRIP_RIDE_RANGE);
          const path = goal && tripPathTo(cells, flood, goal);
          if (path && path.length) {
            drop = from.get(path[0]);
            cargoRoute = tripSimplify(path);
            // A loop on its own ground: out to the far point and back to where it was unloaded,
            // flooded from that very spot (the multi-start flood could lead off from another edge)
            if (tripLength(cargoRoute) < 8) {
              const fromHere = yield* tripFloodSteps(cells, key, [path[0]]);
              const far = cells.filter((c, k) => Number.isFinite(fromHere.dist[k]) && fromHere.dist[k] <= TRIP_RIDE_RANGE)
                .sort((a, b) => Math.hypot(b.x - path[0].x, b.z - path[0].z) - Math.hypot(a.x - path[0].x, a.z - path[0].z))[0];
              const p2 = far && tripPathTo(cells, fromHere, far);
              if (p2 && p2.length > 1) cargoRoute = tripSimplify(p2);
            }
          }
        }
      }
      };
      yield* findDrop();
      if (!drop && plan.ok !== false && !tripHasChains()) { towFlood = yield* towFloodWith(true); yield* findDrop(); }
      if (plan.frozen) return { ...plan, ok: false, why: plan.frozen };
      if (!drop) {
        return { ...plan, ok: false, why: key === 'snowmobile'
          ? `I want to ride the snowmobile ${dest.label}, but there's no snow anywhere a truck can drive to: the snow line is up past the steep slopes. It'll have to wait for more snow.`
          : `I want to ${TRIP_VERBS[key] || 'go'} ${dest.label}, but there's no road a truck could haul it along.` };
      }
      const towPath = tripPathTo(cells, towFlood, drop);
      plan.towRoute = tripSimplify(towPath);
      plan.towLength = tripLength(plan.towRoute);
      plan.drop = { x: drop.x, z: drop.z };
      plan.cargoRoute = cargoRoute || [];
      plan.length = tripLength(plan.cargoRoute);
      if (tripAssumeChainsNeeded(cells, towPath) && !tripHasChains()) plan.missing.push({ item: 'A set of tire chains', category: 'tool', why: `The ${VEHICLE_KIND_WORDS[towKey]} would spin out in the snow on the way without chains on its tires.` });
      // What it takes: a truck with a hitch, the right trailer, something to tie it down
      if (!tow) plan.missing.push({ item: towKey === 'pickup' ? 'A pickup truck with a tow hitch' : 'A dump truck', category: 'vehicle', why: `I need something to pull the ${tk.label}.` });
      else if (!tripHasHitch(tow)) plan.missing.push({ item: `A trailer hitch for the ${tripPlain(tow.name).toLowerCase()}`, category: 'tool', why: `The ${tripPlain(tow.name).toLowerCase()} has nothing to hook a trailer onto.` });
      if (!trailer) plan.missing.push({ item: tk.ask, category: 'vehicle', why: `The ${plain.toLowerCase()} rides up its ramp and gets strapped down on it.` });
      const heavy = key === 'excavator';
      if (!tripHasStraps(heavy)) plan.missing.push({ item: heavy ? 'A set of chains and load binders' : 'A set of ratchet straps', category: 'tool', why: `So the ${plain.toLowerCase()} can't shift or fall off on the way.` });
      if (tow) { learnFor(tow); fuelFor(tow, plan.towLength); }
      if (trailer) learnFor(trailer);
      if (key !== 'boat') fuelFor(v, plan.length + 4);
      plan.reasoning = `I want to ${TRIP_VERBS[key] || 'go'} ${dest.label}, but ${why0}. I need to haul it: on a ${tk.label} behind ${tow ? 'my ' + tripPlain(tow.name).toLowerCase() : 'a ' + VEHICLE_KIND_WORDS[towKey]}, strapped down, and unload it ${key === 'snowmobile' ? 'where the snow starts' : key === 'boat' ? 'at the water' : 'where the work is'}.`;
      return plan;
    }

function tripAssumeChainsNeeded(cells, path) {
      return Boolean(path && path.some(c => c.snow));
    }

// --- Saying it once, and reading up ----------------------------------------------------------------
function tripSay(key, text, ms = 30 * 60 * 1000) {
      const ts = tripStateNow();
      if (ts.said[key] && Date.now() - ts.said[key] < ms) return false;
      ts.said[key] = Date.now();
      state.speechBubble = text;
      if (typeof renderAllUI === 'function') renderAllUI();
      return true;
    }

async function researchTransport(plan, originLabel = 'Planning a Trip') {
      const ts = tripStateNow(), key = plan.key, plain = tripPlain(plan.vehicle.name).toLowerCase();
      if (state.isBusy || state.isBrowsing || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      const query = key === 'boat' ? 'How to launch a boat from a trailer' : `How to transport ${key === 'excavator' ? 'an excavator' : 'a ' + plain}`;
      const how = key === 'boat'
        ? 'Keep the boat strapped on a boat trailer behind a truck, back the trailer down the beach until the boat floats, unhook the winch strap, and winch it back on afterwards.'
        : key === 'excavator'
          ? 'Long moves go on a lowboy trailer behind a big truck: drive it slowly up the ramps, lower the bucket, chain each corner down with load binders.'
          : `Haul it on a ${plan.trailerKind.label} behind a pickup with a hitch: ride it slowly up the ramp, strap it down front and back with ratchet straps, and unload it where the snow starts.`;
      try {
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: TOWN_LOCATIONS.cyber.x, z: TOWN_LOCATIONS.cyber.z };
        state.moodEmoji = '🧭';
        state.moodTitle = `Looking up: ${query.toLowerCase()}`.slice(0, 80);
        state.speechBubble = plan.reasoning;
        renderAllUI();
        if (!(await walkThere(TOWN_LOCATIONS.cyber, 'NetNode'))) return false;
        await new Promise(r => setTimeout(r, 2500));
        let article = null;
        try { article = typeof wikiSummary === 'function' ? await wikiSummary(key === 'boat' ? 'Boat trailer' : 'Trailer (vehicle)') : null; } catch (e) {}
        ts.researched[key] = { at: Date.now(), how };
        state.webHistory.unshift({ query, time: 'Just now', verdict: how, hops: article ? [{ title: article.title, url: article.url, extract: String(article.extract || '').slice(0, 280) }] : [] });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        const need = plan.missing.map(m => m.item.replace(/^A /, 'a '));
        state.moodTitle = `Worked out how to haul the ${plain}`.slice(0, 80);
        state.speechBubble = clipSaid(`${how}${need.length ? ` So I need ${need.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : ''}`, 400);
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: `🧭 How to move a ${plain}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, ${plan.reasoning} I read up on it at NetNode: ${how}${need.length ? ` I've asked for ${need.join(', ')}.` : ''}`
        });
        if (typeof addConcept === 'function' && !Object.keys(ts.researched).slice(1).length) addConcept({ name: 'The Right Ground for the Machine', emoji: '🚚', definition: 'Every vehicle has the ground it was made for; to go further you haul it there on something that can.', builtFrom: ['the snowmobile bogging down', 'trailers'] }, 'Worked it out');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

function requestTripGear(plan) {
      let asked = 0;
      plan.missing.forEach(m => {
        const open = state.requestsToUser.some(r => !r.fulfilled && !r.declined && (r.requestedGear === m.item || (vehicleKindKey(m.item) && vehicleKindKey(r.requestedGear || '') === vehicleKindKey(m.item))));
        const coming = state.mailbox.some(p => p.name === m.item);
        if (open || coming) return;
        const before = state.requestsToUser.length;
        addItemRequest(m.item, m.category, `${plan.reasoning} ${m.why}`.trim(), 'Planning a trip');
        if (state.requestsToUser.length > before) asked++;
      });
      if (asked) showToast(`🚚 Kelo-1 asked for what he needs to haul the ${tripPlain(plan.vehicle.name).toLowerCase()}`);
      return asked;
    }

// --- Driving, hitching, loading ---------------------------------------------------------------------
const tripSleep = sleep;

function tripFwd(b) {
      return { x: Math.cos(b), z: -Math.sin(b) };
    }

// Get to a point, even if something else nudges where he's headed. He keeps going as long as he's
// getting closer (a slow computer just takes longer); he gives up only when he's made no headway for a while.
// (tripGoToDepth: how many of these are walking him now; js/seasons.js leaves his way alone while one is)
let tripGoToDepth = 0;
async function tripGoTo(p, ms = null) {
      tripGoToDepth++;
      try { return await tripGoToRun(p, ms); } finally { tripGoToDepth--; }
    }
async function tripGoToRun(p, ms) {
      const started = Date.now();
      const far = Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z);
      const cap = ms || Math.max(120000, far * 15000);
      let best = far, lastGain = Date.now();
      state.targetPos = { x: p.x, z: p.z };
      while (Date.now() - started < cap && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) > 1.0) {
        if (Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z) > 0.1) state.targetPos = { x: p.x, z: p.z };
        await waitForArrival(3000);
        const d = Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z);
        if (d < best - 0.3) { best = d; lastGain = Date.now(); }
        else if (Date.now() - lastGain > 45000) break; // stuck
      }
    }

function tripSetRiding(v, slow = 1) {
      const type = vehicleTypeFor(v.name) || { speed: 1.5, mode: 'land' };
      state.riding = v.id;
      state.ridingSpeed = Math.max(0.15, (type.speed || 1.5) * slow);
      state.ridingMode = type.mode === 'water' ? 'water' : 'land';
    }

async function tripBoard(v, label) {
      if (state.riding !== v.id) {
        if (state.riding) await tripExitVehicle(state.vehicles.find(o => o.id === state.riding));
        state.moodTitle = `Walking to the ${tripPlain(v.name).toLowerCase()}`;
        renderAllUI();
        await tripGoTo(boardingSpot(v), 60000);
        if (!(await keloWalkUpTo(v))) return keloCantReach(v);
        tripSetRiding(v, state.tripState && state.tripState.hitch && state.tripState.hitch.tow === v.id ? 0.8 : 1);
        state.botRotY = (v.rotY || 0) + Math.PI / 2;
        await vehClimbIn(v);   // (along the climb-in, js/vehicles.js, not set into the seat at once)
      }
      if (label) { state.moodTitle = label.slice(0, 80); renderAllUI(); }
      return true;
    }

// Aboard a boat that has just floated off its trailer: down beside the trailer, an arm's length clear of it, on the shallower side, and
// over the boat's side by its bow. (Where one boards a boat from the shore, js/vehicles.js boardingSpot, is the nearest dry sand: that lay
// under the trailer, and he hung at its wheel for up to a minute and a half trying to get there)
// Beside the trailer, u along it and w across, and the side of a boat behind it where the water is shallower; to that side round the truck's
// nose, 13 u ahead of the trailer's middle: over the tongue between the two he got stuck at the winch
function tripBeside(o, trailer, u, w) { const b = trailer.rotY || 0, f = tripFwd(b); return { x: o.x + f.x * u + Math.sin(b) * w, z: o.z + f.z * u + Math.cos(b) * w }; }
function tripShallowSide(boat, trailer) { const deep = w => waterDepthAt(tripBeside(boat, trailer, 1.7, w)); return deep(-1.8) < deep(1.8) ? -1 : 1; }
function tripRoundNose(trailer, k) {
      const b = trailer.rotY || 0, mine = (state.botPos.x - trailer.x) * Math.sin(b) + (state.botPos.z - trailer.z) * Math.cos(b) < 0 ? -1 : 1;
      return mine === k ? [] : [tripBeside(trailer, trailer, 13.4, 2.6 * mine), tripBeside(trailer, trailer, 13.4, 2.6 * k)];
    }
// To the winch, before the boat is let out into the water at `afloat`: on the side he wades out on after
async function tripToWinch(boat, trailer, afloat) {
      const rm = tripMesh(trailer), W = rm && rm.userData.winch, k = tripShallowSide(afloat, trailer);
      state.moodTitle = `Walking round to the winch`;
      renderAllUI();
      for (const q of [...tripRoundNose(trailer, k), tripBeside(trailer, trailer, W ? W.x : 3, 0.72 * k)]) if (!(await keloGoTo(q, 25000, 2))) return false;
      return true;
    }
// The strap unhooked from the bow eye and wound in
async function tripStrapIn(trailer, ms = 900) {
      const rm = tripMesh(trailer), W = rm && rm.userData.winch;
      if (!W || !W.strap.visible) return;
      const L = W.strap.scale.y, p = W.strap.position.clone(), ran = keloClock();
      for (let q = 0; q < 1; await keloNextFrame()) {
        q = Math.min(1, ran() / ms);
        W.strap.scale.y = Math.max(0.01, L * (1 - q));
        W.strap.position.set(W.x + (p.x - W.x) * (1 - q), W.y + (p.y - W.y) * (1 - q), p.z * (1 - q));
      }
      W.strap.visible = false;
    }
// His hand on the crank of the winch, facing it, while `f` runs
async function tripAtCrank(trailer, f) {
      const rm = tripMesh(trailer), W = rm.userData.winch, b = trailer.rotY || 0;
      rm.updateMatrixWorld(true);
      const mid = rm.localToWorld(new THREE.Vector3(W.x, W.y, 0)), side = (state.botPos.x - mid.x) * Math.sin(b) + (state.botPos.z - mid.z) * Math.cos(b) < 0 ? -1 : 1, hand = new THREE.Vector3();
      const grip = () => { hand.set(0, TRIP_CRANK * side, 0.45 * side); return W.crank.localToWorld(hand); };
      state.targetPos = { ...state.botPos }; state.botRotY = Math.atan2(mid.x - state.botPos.x, mid.z - state.botPos.z);
      setKeloReach(grip, 60000);
      await tripSleep(700);
      try { await f(rm); } finally { clearKeloReach(grip); }
    }
async function tripWadeAboard(boat, trailer, label) {
      const at = (o, u, w) => tripBeside(o, trailer, u, w), k = tripShallowSide(boat, trailer);
      state.moodTitle = `Wading out to the ${tripPlain(boat.name).toLowerCase()}`;
      renderAllUI();
      for (const q of [...tripRoundNose(trailer, k), at(trailer, 4, 2.6 * k), at(trailer, 0, 2.6 * k), at(boat, 1.7, 1.8 * k)]) if (!(await keloGoTo(q, 25000, 2))) { await tripStrapIn(trailer); return tripBoard(boat, label); }
      await tripStrapIn(trailer);
      tripSetRiding(boat);
      state.botRotY = (boat.rotY || 0) + Math.PI / 2;
      await vehClimbIn(boat);
      state.moodTitle = label.slice(0, 80); renderAllUI();
      return true;
    }

const TRIP_LEG_SHORT = 6;   // units from the end of a leg: not there
async function tripDrive(v, pts, label) {
      if (!(await tripBoard(v, label))) return false;   // (he could not get to it: nothing driven)
      let driven = 0, last = { ...state.botPos };
      for (const p of pts) {
        await tripGoTo(p);
        // (something stands across the way and may drive off again: he waits for it and goes on, js/drivekeep.js)
        while (typeof driveWaitOpen === 'function' && Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) > TRIP_LEG_SHORT && await driveWaitOpen(v, p)) await tripGoTo(p);
        driven += Math.hypot(state.botPos.x - last.x, state.botPos.z - last.z);
        last = { ...state.botPos };
      }
      v.x = Math.round(state.botPos.x * 10) / 10;
      v.z = Math.round(state.botPos.z * 10) / 10;
      v.rotY = state.botRotY - Math.PI / 2;
      if (typeof burnFuel === 'function' && driven > 0) burnFuel(v, driven);
      return driven;
    }

async function tripExitVehicle(v) {
      if (!v) return;
      if (state.riding === v.id) {
        v.x = Math.round(state.botPos.x * 10) / 10;
        v.z = Math.round(state.botPos.z * 10) / 10;
        v.rotY = state.botRotY - Math.PI / 2;
      }
      state.riding = null;
      state.ridingSpeed = 1;
      state.ridingMode = null;
      renderVehicles3D();
      const type = vehicleTypeFor(v.name);
      if (!type || type.mode !== 'water') await vehClimbOut(v);   // (out beside the door along the climb, js/vehicles.js)
      state.targetPos = { ...state.botPos };
    }

// Backing up in a straight line, facing the way it already faces
async function tripReverse(v, to, speed = 1.3, own = [], way = null) {   // (own: what it backs out of, the pallet it has just set down; way: { ms, at(share) -> { x, z, h, b } }, a planned path instead of the straight line)
      const rot = state.botRotY, from = { ...state.botPos };
      // Timed by the clock, not by steps, so a slow computer doesn't make it crawl
      const len = way ? 0 : Math.hypot(to.x - from.x, to.z - from.z), ms = way ? way.ms : Math.max(300, len / Math.abs(speed) * 1000), pose = way ? way.at : p => ({ x: from.x + (to.x - from.x) * p, z: from.z + (to.z - from.z) * p, h: rot });
      const at = t => { const q = pose(Math.min(1, t / ms)); return { x: q.x, z: q.z, rotY: q.h - Math.PI / 2 }; };
      // (it waits while something is in its way, js/vehiclesolid.js; false when that does not go away)
      const ran = typeof vsClock === 'function' ? vsClock(v, at, way && way.look ? way.look : typeof lsClockOpts === 'function' ? await lsClockOpts(v, own) : undefined) : keloClock();
      let ok = true;
      for (;;) {
        if (ran.over && ran.over()) { ok = false; break; }
        const p = Math.min(1, ran() / ms), q = pose(p);
        state.botPos = { x: q.x, z: q.z };
        state.targetPos = { ...state.botPos };
        state.botRotY = q.h;
        if (way && way.each) way.each(q);
        if (q.b !== undefined) tripRig.backing = q.b;   // (the trailer behind it goes as planned with it)
        if (p >= 1) break;
        await keloNextFrame();
      }
      if (way) { await keloNextFrame(); delete tripRig.backing; }
      v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2;
      return ok;
    }

// Turning the vehicle to face a heading, a little at a time
async function tripTurnTo(b) {
      const want = b + Math.PI / 2;
      let d = ((want - state.botRotY) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      const start = state.botRotY, ms = Math.max(200, Math.abs(d) * 600), v = (state.vehicles || []).find(q => q.id === state.riding);
      const ran = v && typeof vsClock === 'function' ? vsClock(v, t => ({ x: state.botPos.x, z: state.botPos.z, rotY: start + d * Math.min(1, t / ms) - Math.PI / 2 })) : keloClock();
      for (;;) {
        if (ran.over && ran.over()) return false;
        const p = Math.min(1, ran() / ms);
        state.botRotY = start + d * p;
        state.targetPos = { ...state.botPos };
        if (p >= 1) break;
        await keloNextFrame();
      }
    }

async function tripHitchUp(tow, trailer) {
      const ts = tripStateNow();
      if (ts.hitch && ts.hitch.tow === tow.id && ts.hitch.trailer === trailer.id) return;
      const rm = tripMesh(trailer);
      const b = trailer.rotY || 0, f = tripFwd(b), L = (rm && rm.userData.tongue) || 4, hx = tripHitchX(tow);
      const coupler = { x: trailer.x + f.x * L, z: trailer.z + f.z * L };
      const spot = { x: coupler.x - f.x * hx, z: coupler.z - f.z * hx };
      // Past it, then straight back onto the coupler, on curves the truck can drive (js/rigplan.js). The tongue itself is
      // not in the way: the truck's hitch goes over it. Not lined up: no hitching from across the yard
      if (!(await tripBoard(tow, `Backing the ${tripPlain(tow.name).toLowerCase()} up to the ${tripPlain(trailer.name).toLowerCase()}`))) return false;
      state.speechBubble = 'Past it, line up, and back... back... a little more... stop.';
      renderAllUI();
      const others = () => drvOtherVehicles(drvRiding()).map(o => (o.v.id === trailer.id ? { ...o, x: o.x - f.x * 0.6, z: o.z - f.z * 0.6, hl: o.hl - 0.6 } : o));
      const from = { ...state.botPos };
      if (!(await rigDrive(tow, spot, { others, goals: [12, 8, 5, 3].map((back, i) => ({ x: spot.x, z: spot.z, h: b + Math.PI / 2, back, cost: i * 4 })) }))) return false;
      tow.x = state.botPos.x; tow.z = state.botPos.z; tow.rotY = state.botRotY - Math.PI / 2;
      if (typeof burnFuel === 'function') burnFuel(tow, Math.hypot(tow.x - from.x, tow.z - from.z) * 1.4);
      if (rm && rm.userData.jack) trailer.jack = tripJackUp(trailer, false);   // (still over the ball)
      ts.hitch = { tow: tow.id, trailer: trailer.id, home: { x: spot.x, z: spot.z, rotY: b } };
      if (rm && rm.userData.jack) { await tripExitVehicle(tow); state.speechBubble = 'Coupler over the ball. Jack down...'; renderAllUI(); await tripJack(trailer, 0); }
      state.speechBubble = 'Clunk. Coupler on the ball, latch locked, safety chains crossed, lights plugged in.';
      renderAllUI();
      await tripSleep(1800);
      return true;
    }

function tripUnhitch() {
      const ts = tripStateNow();
      ts.hitch = null;
    }

function tripRampDown(trailer, down) {
      const rm = tripMesh(trailer);
      if (rm && rm.userData.ramp) rm.userData.ramp.rotation.z = down ? Math.asin(Math.min(0.9, (rm.userData.deckY || 0.7) / 2)) : -1.4;
    }

// Backing with a trailer on: pushed from behind, every angle at the hitch grows by itself (41 degrees between trailer and pickup were 130 at the
// water's edge, the boat's bow over the truck bed, BUG-310). A driver steers against it, all the way: a turn of the wheel puts just that
// angle at the hitch that brings the trailer back onto the line. Worked out before he sets off: the truck's poses { x, z, h } down to where
// the trailer's middle is at toZ, on the line x = lineX, facing north. s: { x, z, h, tx, tz, b }, B: { hitch, tongue, axle, R }
const TRIP_BACK = { STEP: 0.1, LINE: 0.25, LINE_MAX: 0.35, TURN: 1.6, FOLD_MAX: 0.6, WHEEL: 2.2 };
function tripBackPath(s, B, lineX, toZ) {
      const K = TRIP_BACK, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hold = (v, m) => Math.max(-m, Math.min(m, v)), out = [{ x: s.x, z: s.z, h: s.h, b: s.b, fold: 0 }];
      let { x, z, tx, tz, b } = s, a = s.h - Math.PI / 2;
      for (let n = 0; tz < toZ && n < 400; n++) {
        const off = wrap(b - Math.PI / 2 + hold(K.LINE * (tx - lineX), K.LINE_MAX)), fold = wrap(a - b);
        const turn = hold(K.WHEEL * (hold(K.TURN * off, K.FOLD_MAX) - fold), 1 / B.R), f = tripFwd(a);
        const px = x + f.x * (B.axle - K.STEP), pz = z + f.z * (B.axle - K.STEP);
        a = wrap(a + turn * K.STEP);
        const g = tripFwd(a);
        x = px - g.x * B.axle; z = pz - g.z * B.axle;
        const hx = x + g.x * B.hitch, hz = z + g.z * B.hitch;
        b = Math.atan2(-(hz - tz), hx - tx);
        const q = tripFwd(b);
        tx = hx - q.x * B.tongue; tz = hz - q.z * B.tongue;
        out.push({ x, z, h: a + Math.PI / 2, b, fold: wrap(a - b) });
      }
      return out;
    }
async function tripBackTrailer(tow, trailer, lineX, toZ, speed = 1) {
      const hitch = tripHitchX(tow), size = drvSize(tow, tripMesh(tow)), n0 = tripFwd(state.botRotY - Math.PI / 2), ball = { x: state.botPos.x + n0.x * hitch, z: state.botPos.z + n0.z * hitch };
      const way = tripBackPath({ x: state.botPos.x, z: state.botPos.z, h: state.botRotY, tx: trailer.x, tz: trailer.z, b: trailer.rotY || 0 }, { hitch, tongue: Math.hypot(ball.x - trailer.x, ball.z - trailer.z), axle: hitch + 1.96, R: size.turnR }, lineX, toZ);
      const ms = way.length * TRIP_BACK.STEP / speed * 1000, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      const at = p => { const k = Math.min(1, p) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(k)), q = way[Math.max(0, i)], w = way[Math.max(0, i) + 1] || q, f = k - i; return { x: q.x + (w.x - q.x) * f, z: q.z + (w.z - q.z) * f, h: q.h + wrap(w.h - q.h) * f, b: q.b + wrap(w.b - q.b) * f }; };
      return tripReverse(tow, null, speed, [], { ms, at });
    }
function tripDeckPoints(cargo, trailer) {
      const rm = tripMesh(trailer), u = rm ? rm.userData : {};
      const b = trailer.rotY || 0, f = tripFwd(b), back = (u.deckLen || 4.8) / 2 + 2.4;
      const foot = { x: trailer.x - f.x * back, z: trailer.z - f.z * back };
      foot.y = getIslandGroundHeight(foot.x, foot.z);
      let deckY = (u.deckY || 0.7) + getIslandGroundHeight(trailer.x, trailer.z);
      if (rm) { rm.updateMatrixWorld(true); tripV3.set(0, u.deckY || 0.7, 0); rm.localToWorld(tripV3); deckY = tripV3.y; }
      const box = tripCargoBox(cargo);
      // (a boat: the very spot it lies on when it is loaded, tripFrame, on the trailer's own slope: straight above the trailer it jumped 11 cm there)
      if (rm && vehicleKindKey(cargo.name) === 'boat') { rm.localToWorld(tripV3.set(0, (u.deckY || 0.7) - box.bottom, 0)); return { foot, deck: { x: tripV3.x, z: tripV3.z, y: tripV3.y }, b, f }; }
      return { foot, deck: { x: trailer.x, z: trailer.z, y: deckY - box.bottom }, b, f };
    }

// Ride it up the ramp onto the deck (a boat is winched up instead)
async function tripLoad(cargo, trailer, label) {
      const ts = tripStateNow(), plain = tripPlain(cargo.name).toLowerCase();
      tripRampDown(trailer, true);
      const { foot, deck, b, f } = tripDeckPoints(cargo, trailer);
      if (vehicleKindKey(cargo.name) === 'boat') {
        state.moodTitle = `Winching the ${plain} onto the trailer`;
        state.speechBubble = 'Hook on the bow eye... crank, crank, crank.';
        renderAllUI();
        // (he turns the crank, his hand on it, and the boat comes as the strap winds up; it slid 5 u up the sand by itself, BUG-311)
        const rm = tripMesh(trailer), W = rm && rm.userData.winch;
        if (W) {
          const off = Math.max(5.6, Math.hypot(deck.x - cargo.x, deck.z - cargo.z));
          await tripAtCrank(trailer, () => tripSlide(cargo, { x: cargo.x, z: cargo.z, y: WATER_LEVEL }, deck, b, Math.hypot(deck.x - cargo.x, deck.z - cargo.z) / TRIP_WINCH_SPEED * 1000, { deck, pitch: rm.rotation.z, winch: rm, lineAt: { x: deck.x - f.x * off, z: deck.z - f.z * off } }));
        } else await tripSlide(cargo, { x: cargo.x, z: cargo.z, y: WATER_LEVEL }, deck, b, 4000);
      } else {
        if (Math.hypot(cargo.x - foot.x, cargo.z - foot.z) > 1.5) await tripDrive(cargo, [foot], `Creeping the ${plain} over to the ramp`);
        else await tripBoard(cargo);
        if (state.riding !== cargo.id) return false;   // (he could not get to it: nothing goes up the ramp)
        if ((await tripTurnTo(b)) === false) { await tripExitVehicle(cargo); return false; }
        state.moodTitle = label || `Riding the ${plain} up the ramp`;
        state.speechBubble = 'Slow and steady up the ramp...';
        renderAllUI();
        tripRig.ramp = { cargoId: cargo.id, from: foot, to: deck };
        tripSetRiding(cargo, 0.3);
        const up = await tripReverse(cargo, deck, 0.9); // at a crawl, in a straight line up the ramp
        // (something stands in its way: back down to the foot, and nothing is loaded)
        if (up === false) { await tripReverse(cargo, foot, 0.9); tripRig.ramp = null; await tripExitVehicle(cargo); return false; }
        tripRig.ramp = null;
        state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
      }
      ts.loads[trailer.id] = cargo.id;
      Object.assign(cargo, { x: trailer.x, z: trailer.z, rotY: b });
      tripRampDown(trailer, false);
      // (on the side he is on: over on the other he rubbed along the trailer for a minute and a half)
      const hand = (state.botPos.x - trailer.x) * Math.sin(b) + (state.botPos.z - trailer.z) * Math.cos(b) < 0 && vehicleKindKey(cargo.name) === 'boat' ? -1 : 1;
      const side = { x: trailer.x + Math.sin(b) * 2.2 * hand, z: trailer.z + Math.cos(b) * 2.2 * hand };
      // (off the deck beside the trailer: a step down from the seat, or a walk round from the winch)
      const fromSeat = vehicleKindKey(cargo.name) !== 'boat';
      if (fromSeat && Math.hypot(state.botPos.x - side.x, state.botPos.z - side.z) <= KELO_MOUNT_REACH) { vehClimbStart(cargo, 'out', state.botPos, side); await vehWaitClimb(); state.targetPos = { ...state.botPos }; }
      else await keloGoTo(side);
      renderAllUI();
      await tripSleep(600);
      return true;
    }

// Down the ramp and off, still in the seat (or floated off into the water)
async function tripUnload(cargo, trailer, waterAt = null) {
      const ts = tripStateNow(), plain = tripPlain(cargo.name).toLowerCase();
      const { foot, deck, b } = tripDeckPoints(cargo, trailer);
      if (waterAt) {
        state.moodTitle = `Floating the ${plain} off the trailer`;
        state.speechBubble = 'Let the winch out, slowly... and off she floats.';
        renderAllUI();
        // (he lets it out on the winch, his hand on the crank: it slid off by itself while he stood at the truck's door)
        const rm = tripMesh(trailer), out = how => (delete ts.loads[trailer.id], tripSlide)(cargo, deck, { x: waterAt.x, z: waterAt.z, y: WATER_LEVEL - 0.05 }, b, 5000, { deck, pitch: rm ? rm.rotation.z : 0, ...how });
        if (rm && rm.userData.winch) await tripAtCrank(trailer, () => out({ winch: rm, keep: true }));
        else await out();
        Object.assign(cargo, { x: waterAt.x, z: waterAt.z, rotY: b });
        renderVehicles3D();
        return true;
      }
      // (he walks round to it and climbs up into the seat on the deck)
      if (!keloAtVehicle(cargo) && !(await keloWalkUpTo(cargo))) return keloCantReach(cargo);
      delete ts.loads[trailer.id];
      tripRampDown(trailer, true);
      tripSetRiding(cargo, 0.3);
      state.botRotY = b + Math.PI / 2;
      vehClimbStart(cargo, 'in', state.botPos, deck);
      await vehWaitClimb();
      state.moodTitle = `Backing the ${plain} down the ramp`;
      state.speechBubble = 'Easy... easy... and down.';
      renderAllUI();
      tripRig.ramp = { cargoId: cargo.id, from: foot, to: deck };
      // (something stands at the foot of the ramp: up again, and it stays on the trailer)
      if ((await tripReverse(cargo, foot, 0.9)) === false) { await tripReverse(cargo, deck, 0.9); tripRig.ramp = null; await tripExitVehicle(cargo); ts.loads[trailer.id] = cargo.id; return false; }
      tripRig.ramp = null;
      tripRampDown(trailer, false);
      Object.assign(cargo, { x: foot.x, z: foot.z, rotY: b });
      tripSetRiding(cargo);
      return true;
    }

// Where he climbs out of the boat (over: beside its hull, where the water is shallower) and where he winches it in from (stand: by
// the crank, ahead of the bow, where the boat does not swing)
function tripWinchSide(cargo, trailer) {
      const at = { x: state.botPos.x, z: state.botPos.z }, a = cargo.rotY || 0, sx = Math.sin(a), sz = Math.cos(a), deep = k => getAnalyticalGroundHeight(at.x + sx * 1.9 * k, at.z + sz * 1.9 * k), k = deep(-1) > deep(1) ? -1 : 1;
      const over = { x: at.x + sx * 1.9 * k, z: at.z + sz * 1.9 * k }, rm = tripMesh(trailer), W = rm && rm.userData.winch, b = trailer.rotY || 0, f = tripFwd(b), px = trailer.x + f.x * (W ? W.x : 3), pz = trailer.z + f.z * (W ? W.x : 3);
      // (beside the winch, on the side he comes ashore on)
      const s = (over.x - px) * Math.sin(b) + (over.z - pz) * Math.cos(b) < 0 ? -1 : 1;
      return { over, stand: { x: px + Math.sin(b) * 0.72 * s, z: pz + Math.cos(b) * 0.72 * s } };
    }

const TRIP_WINCH_SPEED = 0.6;   // units a second (0.4 m), by hand
async function tripSlide(cargo, from, to, b, ms, how = null) {   // (how: { deck, pitch, winch }, a boat on its trailer's slope)
      // (brought round to the trailer's line as it goes, the shorter way: it lay the way he rowed in, and turned end for
      // end in one frame)
      const cm0 = tripMesh(cargo), r0 = cm0 ? cm0.rotation.y : b, dr = Math.atan2(Math.sin(b - r0), Math.cos(b - r0));
      const turned = p => b - dr * (1 - Math.min(1, p / (how && how.lineAt ? 0.2 : 0.6)));
      tripRig.slide = { cargoId: cargo.id, from, to, b: r0, p: 0, ...how };
      const ran = keloClock();
      for (;;) {
        tripRig.slide.p = Math.min(1, ran() / ms);
        tripRig.slide.b = turned(tripRig.slide.p);
        if (tripRig.slide.p >= 1) break;
        await keloNextFrame();
      }
      if (how && how.winch && !how.keep && how.winch.userData.winch) how.winch.userData.winch.strap.visible = false;
      tripRig.slide = null;
    }

// A strap pulled tight over a boat at x along the trailer: from one side of its frame, round the outside of whatever is there, to the
// other. (z, y) points of the trailer; the hull's cut there and the two hooks, their outline over the top. (Straight rods from the frame
// to a bar over the boat went in through its side and stood up out of it.)
function tripTaut(rm, cm, x, half, y) {
      rm.updateMatrixWorld(true);
      return tripOver(tripCut(cm, rm, 'x', x).map(q => [q.z, q.y]), half, y);
    }
// Where the plane `axis` = at of `frame` cuts what is drawn of m (its oars not, `body`)
function tripCut(m, frame, axis, at, body = false) {
      m.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(frame.matrixWorld).invert(), M = new THREE.Matrix4(), cut = [], V = [0, 1, 2].map(() => new THREE.Vector3()), u = m.userData;
      const look = o => {
        if (!o.visible || (body && (o === u.oarL || o === u.oarR))) return;
        o.children.forEach(look);
        const g = o.isMesh && !o.isInstancedMesh && o.geometry, pos = g && g.attributes.position;
        if (!pos) return;
        M.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0, c = g.index ? g.index.count : pos.count; i + 2 < c; i += 3) {
          V.forEach((q, j) => q.fromBufferAttribute(pos, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(M));
          for (let j = 0; j < 3; j++) { const a = V[j], b = V[(j + 1) % 3]; if ((a[axis] - at) * (b[axis] - at) < 0) cut.push(a.clone().lerp(b, (at - a[axis]) / (b[axis] - a[axis]))); }
        }
      };
      look(m);
      return cut;
    }
function tripOver(cut, half, y) {
      const L = [-half, y], R = [half, y], P = cut.filter(q => q[1] > y).concat([L, R]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const side = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const half1 = list => { const h = []; for (const q of list) { while (h.length > 1 && side(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
      const ring = [...half1(P), ...half1([...P].reverse())], r = ring.indexOf(R), l = ring.indexOf(L), out = [];   // (round it from below, right, over the top)
      for (let i = r; ; i = (i + 1) % ring.length) { out.push(ring[i]); if (i === l) break; }
      return out.reverse();
    }

async function tripStrap(trailer, on) {
      const rm = tripMesh(trailer), cargo = tripCargoOn(trailer);
      if (!rm || !rm.userData.straps) return;
      const straps = rm.userData.straps;
      if (!on) {
        state.speechBubble = 'Ratchets released, straps off.';
        renderAllUI();
        await tripSleep(1500);
        straps.visible = false;
        return;
      }
      while (straps.children.length) straps.remove(straps.children[0]);
      const u = rm.userData, box = cargo ? tripCargoBox(cargo) : { top: 1, bottom: 0 };
      const top = u.deckY + (box.top - box.bottom) * 0.8, half = (u.width || 2) / 2;
      const boat = cargo && vehicleKindKey(cargo.name) === 'boat' && tripMesh(cargo);
      if (boat) { await keloNextFrame(); await keloNextFrame(); }   // (it lies on its bunks from the next frame on)
      [-0.28, 0.28].forEach(k => {
        const x = k * (u.deckLen || 4.8);
        if (boat) { const way = tripTaut(rm, boat, x, half - 0.08, u.deckY - 0.17); for (let i = 1; i < way.length; i++) if (Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]) > 0.01) straps.add(rod([x, way[i - 1][1], way[i - 1][0]], [x, way[i][1], way[i][0]], 0.03, 0xf97316)); return; }
        straps.add(rod([x, u.deckY, -half], [x, top, -0.25], 0.035, 0xf97316));
        straps.add(rod([x, u.deckY, half], [x, top, 0.25], 0.035, 0xf97316));
        straps.add(rod([x, top, -0.25], [x, top, 0.25], 0.035, 0xf97316));
      });
      // He walks round both sides, hooking and ratcheting
      const b = trailer.rotY || 0;
      // (a boat behind its truck: his own side first, then round the truck's nose: round the stern the lake is over his head)
      const h = tripStateNow().hitch, nose = Boolean(boat && h && h.trailer === trailer.id), mine = nose && (state.botPos.x - trailer.x) * Math.sin(b) + (state.botPos.z - trailer.z) * Math.cos(b) < 0 ? -1 : 1;
      for (const sgn of [mine, -mine]) {
        if (nose) for (const q of tripRoundNose(trailer, sgn)) await keloGoTo(q, 25000, 2);
        await tripGoTo({ x: trailer.x + Math.sin(b) * 2.0 * sgn, z: trailer.z + Math.cos(b) * 2.0 * sgn }, 15000);
        state.speechBubble = sgn === mine ? 'Hook it on the rail, over the top... click, click, click.' : 'And this side. Click, click, click. Tight.';
        renderAllUI();
        if (sgn === mine) straps.visible = true;
        await tripSleep(1600);
      }
    }

// The very first time he tries to ride a snowmobile across dry ground, it bogs down
async function tripBogDown(v, originLabel) {
      const ts = tripStateNow(), plain = tripPlain(v.name).toLowerCase();
      state.isPracticing = true;
      try {
        if (!(await tripBoard(v, `Trying to ride the ${plain} on dry ground`))) return false;
        state.speechBubble = "Let's go! Throttle on...";
        renderAllUI();
        tripSetRiding(v, 0.08);
        const a = v.rotY || 0;
        state.targetPos = { x: v.x + Math.cos(a) * 3, z: v.z - Math.sin(a) * 3 };
        await tripSleep(4500);
        state.targetPos = { ...state.botPos };
        state.moodEmoji = '😣';
        state.moodTitle = `The ${plain} bogged down`;
        state.speechBubble = `The track's just spinning and grinding on the gravel. It barely moved. A ${plain} is made for snow: on dry ground it bogs down and wrecks its track.`;
        renderAllUI();
        await tripSleep(6000);
        await tripExitVehicle(v);
        ts.bogged.snowmobile = Date.now();
        state.diaryEntries.unshift({
          time: originLabel, location: currentPlaceLabel(), mood: `😣 The ${plain} bogged down`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I tried to ride the ${plain} out of the yard and it just ground into the gravel. Its track and skis need snow under them. If I want to ride it somewhere snowy, I have to get it there some other way.`
        });
        savePersistentBrainState();
      } finally {
        if (state.riding === v.id) await tripExitVehicle(v);
        state.isPracticing = false;
      }
    }

// --- Taking a trip ----------------------------------------------------------------------------------
function tripBusy() {
      return state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isBrowsing;
    }

async function takeTrip(name, to = null, why = '', originLabel = 'Taking a Trip') {
      if (tripBusy()) return false;
      const ts = tripStateNow();
      const v = typeof name === 'object' && name ? name : findTripVehicle(name);
      if (!v) {
        tripSay(`trip:none:${String(name).toLowerCase()}`, `I don't have ${/^(an?|the|my)\s/i.test(String(name)) ? String(name).toLowerCase() : 'a ' + String(name).toLowerCase()} to take anywhere.`);
        return 'no-vehicle';
      }
      const plan = typeof planTripSlow === 'function' ? await planTripSlow(v, to) : planTrip(v, to);
      if (tripBusy()) return false;   // (taken up with something else meanwhile)
      const plain = tripPlain(v.name).toLowerCase();
      ts.last = { at: Date.now(), vehicle: v.name, to: plan.dest.label, ok: plan.ok, mode: plan.mode, why: (plan.ok ? plan.reasoning || `The ${plain} can get there by itself.` : plan.why).slice(0, 240) };
      if (!plan.ok) {
        if (tripSay(`trip:${plan.key}:no`, plan.why)) {
          state.diaryEntries.unshift({
            time: originLabel, location: currentPlaceLabel(), mood: `🤔 Not a trip for the ${plain}`.slice(0, 80),
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, ${plan.why} I'll do something else instead.`
          });
        }
        if (typeof coolDownActivity === 'function') coolDownActivity(`trip:${plan.key}`);
        return 'cannot';
      }
      if (plan.mode === 'balloon') return typeof flyBalloon === 'function' ? flyBalloon(originLabel) : false;
      if (plan.mode === 'boat-dock') return goBoating(originLabel, v);
      // The first time, he finds out the hard way that a snowmobile won't go on dry ground
      if (plan.mode === 'haul' && plan.key === 'snowmobile' && !ts.bogged.snowmobile && !tripLoadOf(v) && !plan.learn.includes(v.name) && fuelLeft(v) > 0) {
        await tripBogDown(v, originLabel);
      }
      if (plan.missing.length) {
        if (!ts.researched[plan.key] && plan.mode === 'haul') await researchTransport(plan, originLabel);
        else tripSay(`trip:${plan.key}:need`, `${plan.reasoning || ''} I'm still waiting for ${plan.missing.map(m => m.item.replace(/^A /, 'a ')).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`.trim());
        requestTripGear(plan);
        if (typeof coolDownActivity === 'function') coolDownActivity(`trip:${plan.key}`);
        renderAllUI();
        return 'waiting-for-gear';
      }
      if (plan.learn.length) {
        tripSay(`trip:${plan.key}:learn`, `Before I take the ${plain} anywhere, I want to know how to handle the ${tripPlain(plan.learn[0]).toLowerCase()}.`);
        await netAtOnce(() => learnToUse(plan.learn[0], 'Learning Before a Trip'));
        return 'learning';
      }
      for (const f of plan.fuel) {
        if (fuelLeft(f.v) >= f.need) continue;
        const fuel = fuelNeededBy(f.v), can = typeof fuelCanFor === 'function' ? fuelCanFor(fuel) : null, fp = tripPlain(f.v.name).toLowerCase();
        tripSay(`trip:fuel:${f.v.id}`, `The ${fp} has ${Math.round(fuelLeft(f.v))}% ${fuel} left, and this trip there and back takes about ${f.need}%. ${can ? "I'll fill it up first." : "I'll need more fuel first."}`);
        if (can && !(typeof activityCoolingDown === 'function' && activityCoolingDown('refuel:' + fuel))) {
          await refuelWith(can, 'Filling Up Before a Trip');
          if (fuelLeft(f.v) >= f.need) continue;
        } else if (!can) requestFuel(fuel, `I want to take the ${plain} ${plan.dest.label}, and the ${fp} doesn't have enough ${fuel} for the trip there and back.`, f.v);
        if (typeof coolDownActivity === 'function') coolDownActivity(`trip:${plan.key}`);
        return 'needs-fuel';
      }
      if (tripBusy()) return false;
      state.isPracticing = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = `on the way ${plan.dest.label}`;
      state.moodEmoji = '🧭';
      try {
        if (plan.mode === 'haul' && !(await runHaulTrip(plan, why))) {
          if (typeof coolDownActivity === 'function') coolDownActivity(`trip:${plan.key}`);
          renderAllUI();
          return 'turned-back';
        }
        if ((plan.mode === 'fly' ? await runFlyTrip(plan) : plan.mode === 'lowloader' ? await runLowloaderTrip(plan) : plan.mode !== 'haul' ? await runDirectTrip(plan) : true) === false) {
          if (typeof coolDownActivity === 'function') coolDownActivity(`trip:${plan.key}`);
          renderAllUI();
          return 'turned-back';
        }
        const skill = typeof skillCandidates === 'function' && skillCandidates(v).find(c => c.vehicle === v);
        if (skill && typeof gainSkill === 'function') gainSkill(skill.key, skill.label, 8);
        state.happiness = Math.min(100, state.happiness + 8);
        state.diaryEntries.unshift({
          time: originLabel, location: plan.dest.label, mood: `${plan.key === 'snowmobile' ? '🏂' : plan.key === 'boat' ? '🛶' : '🚚'} A real trip with the ${plain}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: plan.mode === 'haul'
            ? `Dear Diary, ${plan.reasoning} So I did: hitched up the ${tripPlain(plan.trailer.name).toLowerCase()}, loaded the ${plain}, strapped it down, towed it with the ${tripPlain(plan.tow.name).toLowerCase()}, unloaded it ${plan.key === 'snowmobile' ? 'at the snow line and rode it on the snow' : plan.key === 'boat' ? 'into the water and rowed out' : 'and put it to work'}, then loaded it up and came home.${why ? ' ' + why : ''}`
            : plan.mode === 'lowloader' ? `Dear Diary, ${plan.reasoning} So I did, there and back.${why ? ' ' + why : ''}`
            : plan.walkTo ? `Dear Diary, I took the ${plain} to where the road ends and walked up the mountain from there.${why ? ' ' + why : ''}`
            : `Dear Diary, I took the ${plain} ${plan.dest.label}. It could get there on its own ground the whole way.${why ? ' ' + why : ''}`
        });
        ts.trips = (ts.trips || 0) + 1;
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (state.riding) await tripExitVehicle(state.vehicles.find(o => o.id === state.riding));
        tripRig.ramp = null; tripRig.slide = null; delete tripRig.backing;
        state.isPracticing = false;
        state.microPose = 'normal';
      }
    }

// A step of a trip he could not do (he could not get to the vehicle): out of whatever he is in, and the trip
// stops there. False, for takeTrip's turned-back path.
async function tripStop(why) {
      if (state.riding) await tripExitVehicle(state.vehicles.find(o => o.id === state.riding));
      state.speechBubble = why;
      renderAllUI();
      return false;
    }

async function runDirectTrip(plan) {
      const v = plan.vehicle, plain = tripPlain(v.name).toLowerCase();
      const trailer = tripLoadOf(v);
      const home = trailer ? null : { x: v.x, z: v.z };
      if (trailer) { await tripStrap(trailer, false); if ((await tripUnload(v, trailer)) === false) return tripStop(`I couldn't get up to the ${plain} on its trailer, so the trip waits.`); }
      // On wheels he drives as anywhere else, by the roads and round what stands there (js/driving.js). The points of the trip's own grid lead
      // through walls: he stood 45 s at each he could not get to, ten minutes on the way home from the mountain (BUG-347)
      // (the snowmobile up the mountain too: over the whole valley by his grid's straight lines it went through the yards)
      if (!trailer && (tripOnWheels(v) || (plan.key === 'snowmobile' && plan.dest.mountain))) {
        const to = plan.route[plan.route.length - 1], rotY = v.rotY || 0;
        // (false is also: stopped a little short, at the town's edge for one; then he has been there all the same and drives home)
        if ((await driveVehicle(v, to, `${/^(bike|scooter|snowmobile)$/.test(plan.key) ? 'Riding' : 'Driving'} the ${plain} ${plan.walkTo ? 'to the foot of the mountain' : plan.dest.label}`.slice(0, 80), { stayIn: !plan.walkTo })) === false && Math.hypot(v.x - home.x, v.z - home.z) < 3) return tripStop(`I can't get over to the ${plain} from here, so the trip waits.`);
        const there = Math.hypot(v.x - to.x, v.z - to.z) < 10;
        // (stopped on the way to the mountain: he was not up there, so the trip does not count and the diary does not say so)
        if (!there && plan.onTheMountain) {
          await driveVehicle(v, home, `Bringing the ${plain} home`, { rotY, seated: state.riding === v.id });
          return tripStop(`I got stuck on the way to the mountain with the ${plain}, so I turned back.`);
        }
        state.customPlaceName = plan.walkTo ? 'the foot of the mountain' : plan.dest.label;
        if (plan.walkTo && there) await tripWalkUp(plan.walkTo, plain);
        else state.speechBubble = plan.key === 'snowmobile' && there ? 'Woohoo! This is what it was made for.' : there ? `Made it, all on the right ground for the ${plain}.` : `This is as near as the ${plain} goes. Good enough for a look round.`;
        renderAllUI();
        await tripSleep(2500);
        return (await driveVehicle(v, home, `Bringing the ${plain} home`, { rotY, seated: state.riding === v.id })) === false && Math.hypot(v.x - home.x, v.z - home.z) > 12 ? tripStop(`I couldn't get the ${plain} all the way home. I'll fetch it later.`) : true;
      }
      const back = [...plan.route].reverse();
      if ((await tripDrive(v, plan.route, `Riding the ${plain} ${plan.dest.label}`)) === false) return tripStop(`I can't get over to the ${plain} from here, so the trip waits.`);
      state.speechBubble = plan.key === 'snowmobile' ? 'Woohoo! This is what it was made for.' : `Made it, all on the right ground for the ${plain}.`;
      renderAllUI();
      await tripSleep(2500);
      if (trailer) {
        await tripDrive(v, back.slice(1), `Riding the ${plain} back to its trailer`);
        if ((await tripLoad(v, trailer)) === false) return tripStop(`I couldn't get the ${plain} back up onto its trailer.`);
        await tripStrap(trailer, true);
      } else {
        await tripDrive(v, [...back.slice(1), home], `Bringing the ${plain} home`);
        await tripExitVehicle(v);
      }
    }

// From where the road ends he walks up to the overlook, looks out over the valley and walks back down to what he came with
async function tripWalkUp(up, plain) {
      const down = { x: state.botPos.x, z: state.botPos.z };
      state.moodTitle = 'Walking up the mountain';
      state.speechBubble = `This is where the road ends for the ${plain}. The rest is on foot.`;
      renderAllUI();
      if (await walkThere(up, 'the top of the slope')) {
        state.customPlaceName = 'the mountain overlook';
        state.botRotY = Math.atan2(-state.botPos.x, -60 - state.botPos.z);
        state.moodTitle = 'Looking out over the valley';
        state.speechBubble = 'What a view. The yards look like toys from here.';
        renderAllUI();
        await keloStay(12000);
      }
      state.customPlaceName = 'the foot of the mountain';
      state.moodTitle = `Walking back down to the ${plain}`.slice(0, 80);
      renderAllUI();
      await walkThere(down, `the ${plain}`);
    }

async function runFlyTrip(plan) {
      const v = plan.vehicle, home = { x: v.x, z: v.z };
      if ((await driveVehicle(v, plan.landing, `Flying the ${tripPlain(v.name).toLowerCase()} ${plan.dest.label}`)) === false) return false;
      await tripSleep(2500);
      if ((await driveVehicle(v, home, `Flying the ${tripPlain(v.name).toLowerCase()} home`)) === false) return false;
      return true;
    }

async function runHaulTrip(plan) {
      const { vehicle: cargo, tow, trailer, key } = plan;
      const cp = tripPlain(cargo.name).toLowerCase(), tp = tripPlain(tow.name).toLowerCase(), trp = tripPlain(trailer.name).toLowerCase();
      const towHome = { x: tow.x, z: tow.z, rotY: tow.rotY || 0 };
      state.speechBubble = plan.reasoning;
      renderAllUI();
      await tripSleep(2500);
      // 1. Hitch up and load
      if (await tripHitchUp(tow, trailer) === false) {
        await tripExitVehicle(tow);
        state.speechBubble = `I couldn't get the ${tp} lined up with the ${trp}. Something's in the way, so the trip will have to wait.`;
        return false;
      }
      // (out of the cab: walking round the trailer with the straps from the driver's seat, he drove the truck round it)
      if (state.riding === tow.id) await tripExitVehicle(tow);
      if (tripLoadOf(cargo) !== trailer) {
        if ((await tripLoad(cargo, trailer)) === false) return tripStop(`I couldn't get the ${cp} onto the ${trp}, so the trip will have to wait.`);
        await tripStrap(trailer, true);
      } else if (!(tripMesh(trailer) && tripMesh(trailer).userData.straps.visible)) await tripStrap(trailer, true);
      // 2. Tow it to where its own ground starts (the truck stays on its own ground)
      if (key === 'boat') {
        const L = BOAT_LAUNCH;
        // (up from the beach with the trailer straight behind him, facing north, then back down)
        // (first onto the gravel way south of the road, going west: off the road itself it had 13 units left to turn north in, between
        // the hangar and the lake, and three trips in five ended there)
        if ((await rigTow(tow, [47, 50, 44, 53].flatMap((x, i) => [18.2, 17, 19.4].map((z, k) => ({ x, z, h: -Math.PI / 2, run: 3, cost: i + k }))), `Towing the ${cp} to the beach`)) === false) return tripStop(`I can't get over to the ${tp} from here, so the trip stops here.`);
        // (a long straight pull first: behind a short one the trailer stood at 41 degrees to him, BUG-310)
        // (also close short of the road: he may have left his scooter at the head of the lane)
        if ((await rigTow(tow, [1, 3, 4.5, 6, 8, 10].flatMap(up => [12, 10, 8, 6, 4, 3, 2].map(run => ({ x: L.x, z: L.pullOutZ - up, h: Math.PI, run, cost: up * 0.3 + 150 * Math.exp(-run / 4) }))), `Towing the ${cp} to the beach`)) === false) return tripStop(`I can't get over to the ${tp} from here, so the trip stops here.`);
        state.speechBubble = 'Now back it down the beach, slowly, until the boat floats.';
        renderAllUI();
        await tripBackTrailer(tow, trailer, L.x, L.trailerZ, 1.0);
        await tripExitVehicle(tow);
        // (straight off along the trailer's own line)
        const rear = tripDeckPoints(cargo, trailer), out = Math.max(L.waterZ, rear.foot.z + 1) - trailer.z, afloat = { x: trailer.x + (rear.foot.x - trailer.x) / (rear.foot.z - trailer.z) * out, z: trailer.z + out };
        if (!(await tripToWinch(cargo, trailer, afloat))) return tripStop(`I can't get round to the winch on the ${trp}.`);
        await tripStrap(trailer, false);
        if ((await tripUnload(cargo, trailer, afloat)) === false) return tripStop(`I couldn't float the ${cp} off.`);
        // 3. Out on the water and back (first a few strokes astern: its bow is at the trailer, and turning there it ran into it)
        const g = tripFwd(trailer.rotY || 0), astern = (await tripWadeAboard(cargo, trailer, `Rowing the ${cp} out on the lake`)) !== false && state.riding === cargo.id;
        if (astern) await tripReverse(cargo, { x: state.botPos.x - g.x * 5, z: state.botPos.z - g.z * 5 }, 1.2);
        // (38: well out past Ogopogo, whose swim is along z 31: he turned round in its path, and it swam through the boat)
        if ((await driveVehicle(cargo, { x: plan.dest.x, z: Math.max(siteShoreZ(plan.dest.x) + 6.5, plan.dest.z, 38) }, `Rowing the ${cp} out on the lake`, astern ? { seated: true } : {})) === false) return false;
        state.speechBubble = pick(['Launched from my own trailer! The lake is huge from out here.', 'No dock needed: I backed it right in.', 'The water is so calm today.']);
        renderAllUI();
        await tripSleep(2500);
        // (in beside the trailer, on its shallow side: behind it the lake is over his head, he had to turn back for air, and came ashore on the
        // far side of the trailer from the winch)
        for (const q of BOAT_LANDING) if ((await driveVehicle(cargo, q, `Rowing the ${cp} back to the trailer`, state.riding === cargo.id ? { seated: true } : {})) === false) return false;
        // over the shallower side, and wades ashore beside the trailer (no jump from the boat
        // to the beach. He dropped through its floor to the lake bed, walked out through the hull and stood where it was then winched over him)
        const way = tripWinchSide(cargo, trailer);
        state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
        vehClimbStart(cargo, 'out', state.botPos, way.over); await vehWaitClimb();
        state.targetPos = { ...state.botPos };
        if (!(await keloGoTo(way.stand))) return tripStop(`I can't get back up the beach to the ${trp} from here.`);
        if ((await tripLoad(cargo, trailer)) === false) return tripStop(`I couldn't winch the ${cp} back onto the ${trp}.`);
        await tripStrap(trailer, true);
        // (round the truck's nose to its door: round the stern the lake is up to his neck)
        { const door = boardingSpot(tow), k = (door.x - trailer.x) * Math.sin(trailer.rotY || 0) + (door.z - trailer.z) * Math.cos(trailer.rotY || 0) < 0 ? -1 : 1; for (const q of tripRoundNose(trailer, k)) await keloGoTo(q, 25000, 2); }
        if ((await tripBoard(tow, `Pulling the ${cp} out of the water`)) === false || state.riding !== tow.id || (await tripReverse(tow, { x: state.botPos.x + Math.sin(state.botRotY) * 7, z: state.botPos.z + Math.cos(state.botRotY) * 7 }, 1.5)) === false) return tripStop(`I can't get over to the ${tp} from here, so the trip stops here.`);
      } else {
        if ((await rigTow(tow, [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: plan.drop.x, z: plan.drop.z, h: i * Math.PI / 4, run: 6 })), `Towing the ${cp} on the ${trp}`)) === false && state.riding !== tow.id) return tripStop(`I can't get over to the ${tp} from here, so the trip stops here.`);
        // Didn't make it to where its ground starts: don't unload it on the wrong ground, take it home
        if (Math.hypot(state.botPos.x - plan.drop.x, state.botPos.z - plan.drop.z) > 5) {
          state.speechBubble = `The ${tp} couldn't get through to ${key === 'snowmobile' ? 'the snow line' : 'the spot'} today. I'll take the ${cp} home and try another time.`;
          renderAllUI();
          await tripSleep(2500);
          plan.turnedBack = true;
        } else {
          state.speechBubble = key === 'snowmobile' ? "This is as far as the truck should go. The snow starts right here." : 'Here we are.';
          renderAllUI();
          await tripExitVehicle(tow);
          await tripSleep(1200);
          await tripStrap(trailer, false);
          if ((await tripUnload(cargo, trailer)) === false) return tripStop(`I couldn't get up to the ${cp} on the ${trp}.`);
          // 3. Use it on its own ground, then back to the trailer
          const foot = { x: cargo.x, z: cargo.z };
          if (key === 'excavator') {
            await tripDrive(cargo, plan.cargoRoute.slice(1), 'Crawling the excavator to the work');
            const ex = tripMesh(cargo);
            state.moodTitle = 'Digging with the excavator';
            for (let i = 0; i < 4; i++) {
              if (ex && ex.userData.house) { ex.userData.house.rotation.y = i % 2 ? 1.0 : -0.4; if (ex.userData.boom) ex.userData.boom.rotation.z = i % 2 ? 0.9 : 0.4; }
              await tripSleep(1100);
            }
            if (ex && ex.userData.house) ex.userData.house.rotation.y = 0;
          } else {
            state.speechBubble = 'Woohoo! Snow under the track at last.';
            await tripDrive(cargo, plan.cargoRoute.length > 1 ? plan.cargoRoute.slice(1) : plan.cargoRoute, `Riding the ${cp} on the snow`);
            await tripSleep(2000);
            await tripDrive(cargo, [...plan.cargoRoute].reverse().slice(1), `Riding the ${cp} back to the trailer`);
          }
          await tripDrive(cargo, [foot], `Lining the ${cp} up with the ramp`);
          if ((await tripLoad(cargo, trailer)) === false) return tripStop(`I couldn't get the ${cp} back up onto the ${trp}.`);
          await tripStrap(trailer, true);
        }
      }
      // 4. Home, unhitch, park the truck
      const hitchHome = (tripStateNow().hitch || {}).home || { x: towHome.x, z: towHome.z };
      const hh = (Number.isFinite(hitchHome.rotY) ? hitchHome.rotY : TRAILER_ROT_Y) + Math.PI / 2;
      const toSlot = () => rigTow(tow, [16, 12, 7, 5, 3, 1].map((run, i) => ({ x: hitchHome.x, z: hitchHome.z, h: hh, run, cost: i * 3 })), `Towing the ${cp} home`);
      // (up from the beach, or with no way round into it: out along Workshop Road to the east first, where there is room
      // to come round)
      const east = () => rigTow(tow, [52, 56, 60].map(x => ({ x, z: 5.2, h: Math.PI / 2, run: 2 })), `Towing the ${cp} home`);
      if (key === 'boat') await east();
      if (!(await toSlot()) && !(key !== 'boat' && state.riding === tow.id && (await east()) && (await toSlot()))) return tripStop(`I can't get over to the ${tp} from here, so the trip stops here.`);
      await tripExitVehicle(tow);
      await tripJack(trailer, 1);
      tripUnhitch();
      state.speechBubble = `Unhitched. The ${cp} stays strapped on its ${trp} for next time.`;
      renderAllUI();
      await tripSleep(1200);
      const ph = towHome.rotY + Math.PI / 2;
      if ((await rigTow(tow, [6, 3, 1].flatMap((d, i) => [{ x: towHome.x, z: towHome.z, h: ph, run: d, cost: i * 3 }, { x: towHome.x, z: towHome.z, h: ph, back: d, cost: 4 + i * 3 }]), `Parking the ${tp}`)) === false) return tripStop(`I can't get over to the ${tp} from here, so the trip stops here.`);
      await tripExitVehicle(tow);
      return !plan.turnedBack;
    }

// --- Snow within reach? (cached: the skills list asks often) ---------------------------------------
let tripSnowCache = { at: 0, season: '', ok: false };
function snowmobileHasSnow(v) {
      const season = typeof currentSeason === 'function' ? currentSeason() : '';
      if (Date.now() - tripSnowCache.at < 60000 && tripSnowCache.season === season) return tripSnowCache.ok;
      let ok = false;
      try { ok = planTrip(v, 'mountain').ok; } catch (e) { ok = false; }
      tripSnowCache = { at: Date.now(), season, ok };
      return ok;
    }

// --- For his AI, and the Brain tab ------------------------------------------------------------------
function vehicleReadiness(v) {
      const key = vehicleKindKey(v.name);
      if (key && (key.includes('trailer') || key === 'lowboy')) { const c = tripCargoOn(v); return c ? `carrying the ${tripPlain(c.name).toLowerCase()}` : 'empty'; }
      const rule = typeof knowHowRule === 'function' && knowHowRule(v.name);
      if (rule && !state.knowHow[rule.key]) return 'needs know-how';
      if (typeof fuelNeededBy === 'function' && fuelNeededBy(v) && fuelLeft(v) <= 0) return 'empty tank';
      if (key === 'snowmobile' && !(typeof snowLies === 'function' && snowLies(v))) return 'no snow here: needs hauling';
      if (key === 'boat' && boatOnLand(v)) return 'on land: needs trailering to the water';
      return 'ready';
    }

function vehiclesSummaryForAI() {
      if (!state.vehicles.length) return 'none';
      return state.vehicles.map(v => {
        const fuel = typeof fuelNeededBy === 'function' && fuelNeededBy(v) ? `${Math.round(fuelLeft(v))}% ${fuelNeededBy(v)}` : 'no fuel needed';
        const cond = Number.isFinite(v.condition) ? `, condition ${Math.round(v.condition)}%` : '';
        const where = vehicleLocationLabel(v);
        return `${v.name} (${fuel}${cond}; ${/^(on|near|out|up|hitched) /.test(where) ? where : 'at ' + where}; ${vehicleReadiness(v)}; rule: ${terrainRuleText(v)})`;
      }).join('; ');
    }

function tripSummaryForAI() {
      const l = state.tripState && state.tripState.last;
      return l ? `last trip plan: ${l.vehicle} to ${l.to}: ${l.why}` : 'no trips planned yet';
    }

const tripsQueued = new Map(); // trips the AI asked for, waiting for him to be free (this session only)

// From an AI decision: "takeTrip": {"vehicle": ..., "to": ..., "why": ...}
function applyTripDecision(decision) {
      const t = decision && decision.takeTrip;
      if (!t || typeof t !== 'object' || !t.vehicle) return false;
      const v = findTripVehicle(String(t.vehicle).slice(0, 80));
      const key = v ? vehicleKindKey(v.name) : vehicleKindKey(String(t.vehicle));
      const k = `trip:${key || 'none'}`;
      // Already queued, or tried lately and still blocked: the same idea again changes nothing
      const cooling = () => typeof activityCoolingDown === 'function' && activityCoolingDown(k);
      if (cooling() || Date.now() - (tripsQueued.get(k) || 0) < 4 * 60 * 1000) return false;
      tripsQueued.set(k, Date.now());
      doWhenFree(() => {
        tripsQueued.delete(k);
        if (cooling()) return;
        return typeof tryActivity === 'function' ? tryActivity(k, () => takeTrip(v || String(t.vehicle), String(t.to || ''), String(t.why || '').slice(0, 200), 'Decided to Take a Trip')) : takeTrip(v || String(t.vehicle), t.to, t.why);
      }, { key: k });
      return true;
    }

function renderVehiclesList() {
      const el = document.getElementById('vehiclesListContainer');
      if (!el) return;
      const html = state.vehicles.length ? state.vehicles.map(v => {
        const key = vehicleKindKey(v.name);
        const fuelKind = typeof fuelNeededBy === 'function' ? fuelNeededBy(v) : null;
        const fuel = fuelKind ? Math.round(fuelLeft(v)) : null;
        const isCharge = fuelKind === 'charge';
        const charging = isCharge && v.plugged && state.riding !== v.id && fuel < 100;
        const ready = vehicleReadiness(v);
        const ok = ready === 'ready' || ready.startsWith('carrying') || ready === 'empty';
        return `
        <div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-2xs text-slate-200 space-y-0.5">
          <div class="flex items-center gap-2">
            <span class="flex-1 font-semibold">${escapeHtml(v.name)}</span>
            <span class="${ok ? 'text-emerald-300' : 'text-amber-300'}">${escapeHtml(ready)}</span>
          </div>
          <div class="flex items-center gap-2 text-slate-400">
            ${fuel === null ? '<span>No fuel needed</span>' : `<span>${isCharge ? '🔋' : '⛽'} ${fuel}%${charging ? ' ⚡' : ''}</span><span class="w-14 h-1.5 rounded bg-slate-700 overflow-hidden"><span class="block h-full ${fuel > 30 ? 'bg-emerald-400' : 'bg-rose-400'}" style="width:${fuel}%"></span></span>`}
            <span class="flex-1 text-right">📍 ${escapeHtml(vehicleLocationLabel(v))}</span>
          </div>
          <div class="text-slate-500">${escapeHtml(((VEHICLE_TERRAIN[key] || {}).text || '').replace(/^./, c => c.toUpperCase()))}</div>
        </div>`;
      }).join('') : '<div class="text-2xs text-slate-500 italic">No vehicles yet. He has to ask for each one.</div>';
      if (typeof perfSetHtml === 'function') perfSetHtml(el, html); else el.innerHTML = html;
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    tripStateNow();
    // Trailers that arrived before this file existed get a spot in the trailer row
    state.vehicles.filter(v => trailerKindOf(v.name) && (!TRAILER_SLOTS.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 5) || TRAILER_OLD_SLOTS.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 0.6)) && !(state.tripState.hitch && state.tripState.hitch.trailer === v.id)).forEach(parkNewTrailer);
    state.riding = null;
    setTimeout(() => {
      renderVehicles3D();
      setTimeout(() => {
        renderVehiclesList();
        if (typeof perfEvery === 'function') perfEvery(5000, renderVehiclesList);
        else setInterval(renderVehiclesList, 5000);
      }, 0);
    }, 0);
  }, 50);
});
