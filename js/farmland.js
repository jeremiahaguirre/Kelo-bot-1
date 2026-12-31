// Kelo-bot-1 — js/farmland.js
// Loaded after farmdata.js. The farm's land: where it is (chosen and surveyed by him, never in town,
// never in water, never on the runway field or the north yard, checked with the shared offLimits
// helper), the ground (graded flat in a sweep, drained by ditches, a lane up from the valley's roads),
// its 3D ground mesh with the old meshes sunk under it, the wild trees and stones he clears, the
// fence and gates, the farm roads, and how he walks and drives there (paths on the farm).
//
// Coordinates: the site is a world rectangle; farm-local metres (xm east from the west fence, dm
// north from the south fence) map with farmWorld(xm, dm). North is -z. 1.6 units = 1 m.

// The places he looks at (both outside the world bounds of the valley, on the far lands). Each is
// ~200 m x 219 m. He surveys each (earthwork, distance to a road, the land rules) and picks one.
// (map 2026: from js/sitedata.js, SITE.farmSites: the east meadows past the plants and the north-east benchland)
const FARM_SITE_CANDIDATES = SITE.farmSites.map(f => ({ ...f }));
const FARM_Y = 0.3;          // the lowest level he would grade to (map 2026: the east meadows run down to the lake, so just above the water) (each site's own level is chosen by the survey: farmSiteY)
const FARM_BLEND = 30;       // the cut and fill banks round it
const FARM_CLIMB = 1 / 8;    // the steepest a lane may be for a loaded truck
const FARM_RAMP_ROUND = 6;   // the ramp from the plants' level pad up to the farm: rounded over this much at its foot and at its top
const FARM_GATE_DM = 10;     // the gate and the farm lane: 10 m in from the south fence
const FARM_FIELD_ROAD_XM = 74;
const FARM_HEADLAND_DM = 3;  // the south headland track (between the south fence and the South field, which starts 6 m in)
const FARM_STEAD = { x0: 0, x1: 72, d0: 0, d1: 100 };   // the farmyard (house, barn, shed, bins)
const FARM_APRON = { x0: 56.5, x1: 72, d1: 111 };       // and behind the bins, to the pasture's fence: the combine and its header stood on the grass there
function farmOnYard(l) { return l.xm < FARM_STEAD.x1 && (l.dm < FARM_STEAD.d1 || (l.xm > FARM_APRON.x0 && l.dm < FARM_APRON.d1)); }
const FARM_FIELDS_LAYOUT = [
  { id: 'f1', name: 'South field', x0: 78, x1: 196, d0: 6, d1: 72 },
  { id: 'f2', name: 'Middle field', x0: 78, x1: 196, d0: 76, d1: 142 },
  { id: 'f3', name: 'North field', x0: 78, x1: 196, d0: 146, d1: 212 }
];
// The lane to the gate: from the end of Farm Road past the plants (east site), or from Helipad Lane
// up to the north-east benchland (the second site, id 'west' as in older saves)
function farmLanePoints() {
      const S = farmSite();
      if (!S) return [];
      const g = farmGatePoint();
      // (map 2026: from the end of Farm Road past the plants, or up Helipad Lane to the benchland)
      if (S.id === 'west') return [[182, -170], [236, -250], [272, -330], [g.x, g.z]];
      return [[312, -24], [g.x, g.z]];
    }
// The gate, where the lane meets the fence (local metres; in: the way into the farm along x). The east site's is on
// its west fence 10 m in from the south fence, at the yard. The west site is a mirror (the yard on its east side),
// but its lane comes up Helipad Lane to its south-west corner: its gate is there, 3 m in from the south fence, and
// a track runs along the south headland to the field road and the yard.
function farmGateM() {
      const S = farmSite() || FARM_SITE_CANDIDATES[0];
      return S.id === 'west' ? { xm: (S.maxX - S.minX) / FARM_U, dm: FARM_HEADLAND_DM, in: -1 } : { xm: 0, dm: FARM_GATE_DM, in: 1 };
    }
// A spot on the gate's line, `inside` metres in from the fence
function farmGatePoint(inside = 0) { const g = farmGateM(); return farmWorld(g.xm + g.in * inside, g.dm); }

// The level a site is graded to: its own (cut balanced against fill), from the survey
// (never higher than its lane can climb: farms on the meadows from before 2026-12-23 were saved at 2.9, over a 1 m step at the plants' edge)
function farmSiteY() { const S = farmSite(); return S && Number.isFinite(S.y) ? Math.min(S.y, farmTopLevel(S)) : FARM_Y; }
// The room between the plants' level pad and the fence, where the lane climbs (units); null for a site that is not beside the plants
function farmRampRoom(S) { const P = SITE.plants, d = S.minX - P.maxX; return d > 0 && d < FARM_BLEND && S.minZ < P.maxZ && S.maxZ > P.minZ ? d : null; }
// The highest level that ramp reaches at 1 in 8
function farmTopLevel(S) { const d = farmRampRoom(S); return d === null ? Infinity : Math.floor((SITE.plants.y + FARM_CLIMB * (d - FARM_RAMP_ROUND)) * 10) / 10; }
function farmSite() { return (typeof state !== 'undefined' && state.farm && state.farm.site) || null; }
function farmWorld(xm, dm) {
      const S = farmSite() || FARM_SITE_CANDIDATES[0];
      // The west site is a mirror: its gate is on its east fence, so x runs west from there
      return S.id === 'west' ? { x: S.maxX - xm * FARM_U, z: S.maxZ - dm * FARM_U } : { x: S.minX + xm * FARM_U, z: S.maxZ - dm * FARM_U };
    }
function farmLocalOf(x, z) {
      const S = farmSite() || FARM_SITE_CANDIDATES[0];
      return { xm: (S.id === 'west' ? S.maxX - x : x - S.minX) / FARM_U, dm: (S.maxZ - z) / FARM_U };
    }
// A spot on the west site (the mountain) and the same place on the east one (the meadows): the west site is a mirror, its x runs the
// other way, so what was 40 m in from the yard's fence is 40 m in from it again. { x, z, rotY?, face? }: rotY is a vehicle's or an
// animal's heading (nose along cos, -sin), face is his own (sin, cos). js/sitemigrate.js farmToMeadow moves the old farms with it.
function farmWestToEast(p) {
      const W = FARM_SITE_CANDIDATES.find(s => s.id === 'west'), E = FARM_SITE_CANDIDATES.find(s => s.id === 'east'), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
      const q = { x: E.minX + W.maxX - p.x, z: p.z + E.maxZ - W.maxZ };
      if (Number.isFinite(p.rotY)) q.rotY = turn(Math.PI - p.rotY);
      if (Number.isFinite(p.face)) q.face = turn(-p.face);
      return q;
    }
// A building's world rectangle (centre, half sizes in units)
function farmBuildingRect(key) {
      const B = FARM_BUILDINGS[key];
      const c = farmWorld(B.at[0], B.at[1]);
      return { x: c.x, z: c.z, hw: B.w * FARM_U / 2, hd: B.d * FARM_U / 2, w: B.w * FARM_U, d: B.d * FARM_U };
    }
// Which building a spot is in or by (5 units round it, their ramps and the porch with them), or null: asked many times a frame, so the places are kept
const FARM_BY = 5, farmPlaces = { S: null, x: 0, z: 0, id: '', list: [] };
function farmPlacesNow() {
      const S = farmSite(), P = farmPlaces; if (!S) return null;
      if (P.S !== S || P.x !== S.minX || P.z !== S.maxZ || P.id !== S.id) { P.S = S; P.x = S.minX; P.z = S.maxZ; P.id = S.id; P.list = Object.keys(FARM_BUILDINGS).map(key => { const r = farmBuildingRect(key); return { key, x: r.x, z: r.z, hw: r.hw + FARM_BY, hd: r.hd + FARM_BY }; }); }
      return P.list;
    }
function farmPlaceAt(x, z) {
      const L = farmPlacesNow(); if (!L) return null;
      let best = null, d = Infinity; for (const b of L) { const dx = Math.abs(x - b.x), dz = Math.abs(z - b.z); if (dx > b.hw || dz > b.hd) continue; const q = Math.max(dx / b.hw, dz / b.hd); if (q < d) { d = q; best = b.key; } }
      return best;
    }
// Is it by any of them
function farmByBuilding(x, z) { const L = farmPlacesNow(); if (L) for (const b of L) if (Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd) return true; return false; }
function farmFieldRect(L) {
      const a = farmWorld(L.x0, L.d0), b = farmWorld(L.x1, L.d1);
      return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) };
    }
// Which crop field a spot is in (its index in FARM_FIELDS_LAYOUT), or -1; pad widens each field (units).
// Only once the fields are laid out: before that (clearing, grading) the land is open ground.
function farmCropsLaid() { return Boolean(state.farm && state.farm.fields && state.farm.fields.length); }
function farmFieldIndexAt(x, z, pad = 0) {
      if (!farmSite() || !farmCropsLaid()) return -1;
      for (let i = 0; i < FARM_FIELDS_LAYOUT.length; i++) {
        const r = farmFieldRect(FARM_FIELDS_LAYOUT[i]);
        if (x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad) return i;
      }
      return -1;
    }
// Does a straight drive from a to b go over a crop field (other than the ones a and b are in)? Sampled every unit
// The farmhouse's porch and its step, half a metre round them: he goes up there to the door, and past it on the grass. On his way by he went along its edge and off its corner, 4.7 cm in it
const FARM_PORCH_BY = 0.8;
function farmPorchBox() {
      const b = state.farm && state.farm.buildings && state.farm.buildings.farmhouse; if (!b || b.stage !== 'done' || typeof FARM_PORCH === 'undefined') return null;
      const r = farmBuildingRect('farmhouse'), f = typeof farmTurned === 'function' && farmTurned('farmhouse') ? -1 : 1, a = r.z + f * r.hd, e = a + f * ((FARM_PORCH.deep + FARM_PORCH.tread) * FARM_U + FARM_PORCH_BY), w = r.hw * 0.8 + FARM_PORCH_BY;
      return { x0: r.x - w, x1: r.x + w, z0: Math.min(a, e), z1: Math.max(a, e) };
    }
function farmOnPorch(Q, x, z) { return x > Q.x0 && x < Q.x1 && z > Q.z0 && z < Q.z1; }
// Does the straight line lead over it, from and to a spot that is not on it
function farmOverPorch(a, b) {
      const Q = farmPorchBox(); if (!Q || farmOnPorch(Q, a.x, a.z) || farmOnPorch(Q, b.x, b.z)) return false;
      let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[a.x, b.x - a.x, Q.x0, Q.x1], [a.z, b.z - a.z, Q.z0, Q.z1]]) {
        if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
        const u = (lo - p) / d, v = (hi - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); if (t0 >= t1) return false;
      }
      return true;
    }
function farmOverFields(a, b) {
      const fa = farmFieldIndexAt(a.x, a.z, 1), fb = farmFieldIndexAt(b.x, b.z, 1), L = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0; s <= L; s += 1) {
        const t = L ? s / L : 0, i = farmFieldIndexAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
        if (i >= 0 && i !== fa && i !== fb) return true;
      }
      return false;
    }

function farmInSite(x, z, pad = 0) {
      const S = farmSite();
      return Boolean(S && x > S.minX - pad && x < S.maxX + pad && z > S.minZ - pad && z < S.maxZ + pad);
    }
// The lane: distance from its centre line and how far along it (units)
function farmLaneProbe(x, z) {
      const P = farmLanePoints();
      let best = { d: 1e9, s: 0 }, run = 0;
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2);
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < best.d) best = { d, s: run + t * L };
        run += L;
      }
      best.len = run;
      return best;
    }
function farmLaneLength() { return farmLaneProbe(0, 0).len; }
// Anywhere the farm changes the land: the site with its banks, and the lane
function farmInArea(x, z, pad = 0) {
      const S = farmSite();
      if (!S) return false;
      if (farmInSite(x, z, FARM_BLEND + pad)) return true;
      const P = farmLanePoints(), xs = P.map(p => p[0]), zs = P.map(p => p[1]);
      if (x < Math.min(...xs) - 14 - pad || x > Math.max(...xs) + 14 + pad || z < Math.min(...zs) - 14 - pad || z > Math.max(...zs) + 14 + pad) return false;
      return farmLaneProbe(x, z).d < 14 + pad;
    }

// --- The ground ---------------------------------------------------------------------------------
const farmSmooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// Graded weight at (x, z): the grading sweeps from the south fence north as land.graded goes 0 -> 1
function farmGradeWeight(S, x, z, graded) {
      if (graded <= 0) return 0;
      const depth = S.maxZ - S.minZ + 2 * FARM_BLEND;
      const front = S.maxZ + FARM_BLEND + 12 - (depth + 24) * graded;
      return farmSmooth((z - front) / 24 + 0.5);
    }
// The bank weight: 1 inside the site, easing to 0 over FARM_BLEND outside it (sooner beside the plants)
function farmBankWeight(S, x, z) {
      const dx = Math.max(0, S.minX - x, x - S.maxX), dz = Math.max(0, S.minZ - z, z - S.maxZ), w = 1 - farmSmooth(Math.hypot(dx, dz) / FARM_BLEND);
      // (down to the water it ends where the shore begins: the lake keeps its edge)
      const shore = SITE.lake.shoreZ - S.maxZ;
      return z > S.maxZ && shore < FARM_BLEND ? Math.min(w, 1 - farmSmooth((z - S.maxZ) / shore)) : w;
    }
function farmEdgeWeight(S, x, z) { return Math.min(farmBankWeight(S, x, z), farmRampWeight(S, x, z)); }
// Beside the plants, whose pad stays level: an even ramp from the pad's edge to the fence (1 away from there)
function farmRampWeight(S, x, z) {
      const room = farmRampRoom(S), P = SITE.plants;
      if (room === null) return 1;
      const q = Math.hypot(Math.max(0, P.minX - x, x - P.maxX), Math.max(0, P.minZ - z, z - P.maxZ));
      return q >= room ? 1 : farmRampAt(q, room);
    }
// How far up the ramp is, 0 to 1, `q` units from its foot: straight, rounded at both ends
function farmRampAt(q, room) {
      const c = FARM_RAMP_ROUND, g = 1 / (room - c);
      if (q <= 0) return 0;
      if (q < c) return g * q * q / (2 * c);
      if (q > room - c) return 1 - g * (room - q) ** 2 / (2 * c);
      return g * (q - c / 2);
    }
// The drainage ditches: 3 m in from the fence on all four sides (the culvert carries the lane over the
// west one at the gate), 0.6 m deep at the middle when finished
function farmDitchDepth(S, x, z, drained) {
      if (drained <= 0 || !farmInSite(x, z)) return 0;
      const inX = Math.min(x - S.minX, S.maxX - x), inZ = Math.min(z - S.minZ, S.maxZ - z), e = Math.min(inX, inZ);
      const c = 3 * FARM_U, half = 1.2 * FARM_U;
      const k = 1 - Math.min(1, Math.abs(e - c) / half);
      if (k <= 0) return 0;
      // (no ditch under the lane where it crosses at the gate: the culvert, as long as the gate is wide and on past where he stands
      // at its latch: 6 units off he stepped down into the ditch's end to open it)
      const gate = farmGatePoint();
      if (Math.hypot(x - gate.x, z - gate.z) < 9) return 0;
      // (nor under the west site's headland track, which runs where the south ditch would: piped there)
      if (S.id === 'west' && z > S.maxZ - 6 * FARM_U && x < S.maxX - (FARM_FIELD_ROAD_XM - 3) * FARM_U) return 0;
      return 0.6 * FARM_U * k * k * (3 - 2 * k) * Math.min(1, drained * 1.05);
    }
// What the farm makes of the ground at (x, z) on top of everything else (js/scene.js
// groundAboveNatural -> workshopPadAt); cheap when far away
function farmLandAt(x, z, base) {
      const S = farmSite();
      if (!S) return base;
      const F = state.farm.land;
      let h = base;
      // The lane, graded from the yard's level up to the farm's as it is built (land.lane 0..1)
      if (F.lane > 0 && z > -142 && z < -90) {
        const L = farmLaneProbe(x, z);
        if (L.d < 14) {
          const start = S.id === 'west' ? 0 : 18;   // the first stretch is already the yard
          const t = farmSmooth((L.s - start) / Math.max(1, L.len - start));
          const y = 0.05 + (farmSiteY() - 0.05) * t;
          const built = farmSmooth((F.lane * (L.len + 10) - L.s) / 10);
          const w = (1 - farmSmooth((L.d - 3) / 10)) * built * farmSmooth((L.s - start + 4) / 8);
          h = h + (y - h) * w;
        }
      }
      if (x < S.minX - FARM_BLEND || x > S.maxX + FARM_BLEND || z < S.minZ - FARM_BLEND || z > S.maxZ + FARM_BLEND) return h;
      const k = farmGradeWeight(S, x, z, F.graded), bank = farmBankWeight(S, x, z), ramp = farmRampWeight(S, x, z), w = Math.min(bank, ramp);
      if (k > 0 && w > 0) {
        // (dead level inside the fence, but for the ditches: Jeremiah, 2026-12-23, "flat meadow"; the ramp is built up from the
        // plants' level pad, not from the rise under it, which would make it steeper)
        const y0 = SITE.plants.y, under = y0 + (h - y0) * Math.min(1, Math.max(0, 1 - (bank - ramp) / 0.1));
        h += (under + (farmSiteY() - under) * w - h) * k;
      }
      return h - farmDitchDepth(S, x, z, F.drained);
    }
if (typeof workshopPadAt === 'function') {
  const farmOrigPadAt = workshopPadAt;
  workshopPadAt = function (x, z, natural) { return farmLandAt(x, z, farmOrigPadAt(x, z, natural)); };
}

// --- The land rules: the site picked with the shared helpers --------------------------------------
// Problems with a candidate rectangle: town, water, the runway field, the Workshop's land, roads,
// buildings (offLimits, inTown, WATER_LEVEL), sampled every 8 m
function farmSiteProblems(R) {
      const issues = new Set();
      // (the site itself; its banks may meet the runway field's own banks)
      for (let x = R.minX; x <= R.maxX; x += 12.8) for (let z = R.minZ; z <= R.maxZ; z += 12.8) {
        if (typeof inTown === 'function' && inTown(x, z)) issues.add('town');
        if (z > -20 && getAnalyticalGroundHeight(x, z) < WATER_LEVEL + 0.1) issues.add('water');
        if (typeof onRunwayReserve === 'function' && onRunwayReserve(x, z, RUNWAY_FIELD.blend)) issues.add('the runway field');
        if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, 4)) issues.add('the Workshop\'s north yard');
        const off = typeof farmOrigOffLimits === 'function' ? farmOrigOffLimits(x, z) : null;
        if (off && !/runway/i.test(off)) issues.add(off);
      }
      return [...issues];
    }
// Survey a candidate: earth to move (m³, cut + fill to the farm's level), the steepest ground, the
// distance to the nearest road; problems first
function farmSurveySite(R) {
      let steep = 0, mn = 1e9, mx = -1e9;
      const cell = 16, ys = [];
      for (let x = R.minX + cell / 2; x < R.maxX; x += cell) for (let z = R.minZ + cell / 2; z < R.maxZ; z += cell) {
        const y = getAnalyticalGroundHeight(x, z);
        ys.push(y); mn = Math.min(mn, y); mx = Math.max(mx, y);
        steep = Math.max(steep, Math.abs(getAnalyticalGroundHeight(x + 4, z) - y) / 4);
      }
      // The level that balances the cut against the fill (the mean), never below FARM_Y nor higher than its lane can climb
      const level = Math.min(farmTopLevel(R), Math.max(FARM_Y, Math.round(ys.reduce((s, y) => s + y, 0) / ys.length * 10) / 10));
      let cut = 0, fill = 0;
      const a = (cell / FARM_U) ** 2;
      ys.forEach(y => { const dy = (y - level) / FARM_U; if (dy > 0) cut += dy * a; else fill -= dy * a; });
      const lane = R.id === 'west' ? Math.hypot(R.minX - 182, R.maxZ - 16 + 170) : Math.hypot(R.minX - 312, -24 - (R.maxZ - 16));   // (from where its lane leaves the valley's roads)
      const problems = farmSiteProblems(R);
      const ha = farmHa(R.maxX - R.minX, R.maxZ - R.minZ);
      // the lane has to climb from the valley's roads (y 0.05) to the farm's level: beside the plants on the farm's own bank, from the
      // edge of their pad to the fence; else over its own length
      const room = farmRampRoom(R), climb = room === null ? (level - 0.05) / Math.max(1, lane) : (level - SITE.plants.y) / (room - FARM_RAMP_ROUND);
      if (climb > FARM_CLIMB + 1e-9) problems.push('too steep a climb for the lane');
      return { id: R.id, name: R.name, y: level, ha: Math.round(ha * 10) / 10, cutM3: Math.round(cut), fillM3: Math.round(fill), reliefM: Math.round((mx - mn) / FARM_U), steep: Math.round(steep * 100) / 100,
        laneM: Math.round(lane / FARM_U), climb: Math.round(climb * 100) / 100, problems, score: problems.length ? -1 : 1e7 / (cut + fill + 1) - lane / FARM_U * 2 };
    }

// --- Keeping other jobs off it (the shared gate, js/landscape.js) ----------------------------------
let farmJobActive = false;
const farmOrigOffLimits = typeof offLimits === 'function' ? offLimits : null;
if (farmOrigOffLimits) offLimits = function (x, z, pad = 0, path = false) {
  if (!farmJobActive && farmInArea(x, z, pad)) return 'my farm';
  return farmOrigOffLimits(x, z, pad, path);
};
// The lane and the farm roads are roads to his vehicles (js/trips.js terrain rules)
if (typeof tripOnRoad === 'function') {
  const farmOrigTripOnRoad = tripOnRoad;
  tripOnRoad = function (x, z) { return farmOnRoad(x, z) || farmOrigTripOnRoad(x, z); };
}
function farmOnRoad(x, z) {
      const S = farmSite();
      if (!S || !state.farm.land.lane) return false;
      if (farmLaneProbe(x, z).d < 3.5) return true;
      if (!farmInSite(x, z)) return false;
      const l = farmLocalOf(x, z);
      return (Math.abs(l.dm - FARM_GATE_DM) < 2.5 && l.xm < FARM_FIELD_ROAD_XM + 2) || (Math.abs(l.xm - FARM_FIELD_ROAD_XM) < 2.5) || farmOnYard(l)
        || (S.id === 'west' && Math.abs(l.dm - FARM_HEADLAND_DM) < 2.5 && l.xm > FARM_FIELD_ROAD_XM - 2);
    }
// The camera may go there
if (typeof EXPLORE_BOUNDS !== 'undefined') { EXPLORE_BOUNDS.maxX = Math.max(EXPLORE_BOUNDS.maxX, 560); EXPLORE_BOUNDS.minX = Math.min(EXPLORE_BOUNDS.minX, -560); }

// --- Paths on the farm ----------------------------------------------------------------------------
// The valley's A* grid ends at the north yard; past it js/scene.js findPath walks straight legs from
// the grid's edge. To and from the farm he goes by the lane, and on the farm by its own small grid
// (1.25-unit cells: a 2.4 m opening in a fence stays open) round the buildings, bins and parked machines.
const farmPathGrid = { sig: '', cols: 0, rows: 0, x0: 0, z0: 0, cell: 1.25, blocked: null };
function farmPathBlocked() {
      const S = farmSite(), G = farmPathGrid, pad = KELO_RADIUS + 0.3;
      const base = `${S.id}|${farmCropsLaid()}|${farmGateOpen()}|${state.farm.land.fenced > 0.99}`, sig = `${base}|${typeof obstacleSignature === 'function' ? obstacleSignature() : worldObstacles.length}`;
      if (G.sig === sig && G.blocked) return G;
      // (the crop fields and the fence stay as they are while he walks about: worked out only when they change)
      if (G.baseSig !== base) {
        G.x0 = S.minX - 6; G.z0 = S.minZ - 6; G.cols = Math.ceil((S.maxX - S.minX + 12) / G.cell); G.rows = Math.ceil((S.maxZ - S.minZ + 12) / G.cell);
        G.base = new Uint8Array(G.cols * G.rows); G.field = new Int8Array(G.cols * G.rows).fill(-1);
        for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
          const x = G.x0 + (c + 0.5) * G.cell, z = G.z0 + (r + 0.5) * G.cell;
          // the crop fields: travel keeps to the field road and the headlands round them (1 unit off the crop)
          const fi = farmFieldIndexAt(x, z, 1);
          if (fi >= 0) { G.field[r * G.cols + c] = fi; G.base[r * G.cols + c] = 2; }
          // the fence: only the gate is open (once the fence is up)
          if (!farmInSite(x, z, -0.5) && state.farm.land.fenced > 0.99 && !(farmGateOpen() && farmNearGate(x, z))) G.base[r * G.cols + c] = 1;
        }
        G.baseSig = base;
      }
      G.blocked = G.base.slice();
      // each solid thing marks the squares it covers (every square used to ask every thing)
      for (const o of worldObstacles) {
        if (!farmInSite(o.x, o.z, 40)) continue;
        // (as far as it reaches each way: the fence, 350 u long and as thick as a wire, asked at every square of the farm)
        const box = o.hw !== undefined, wide = box && o.rot ? Math.hypot(o.hw, o.hd) : 0, X = (box ? wide || o.hw : o.r || 0) + pad, Z = (box ? wide || o.hd : o.r || 0) + pad, c1 = Math.min(G.cols - 1, Math.floor((o.x + X - G.x0) / G.cell)), r1 = Math.min(G.rows - 1, Math.floor((o.z + Z - G.z0) / G.cell));
        for (let r = Math.max(0, Math.floor((o.z - Z - G.z0) / G.cell)); r <= r1; r++) for (let c = Math.max(0, Math.floor((o.x - X - G.x0) / G.cell)); c <= c1; c++) {
          if (G.blocked[r * G.cols + c] !== 1 && obstacleProbe(o, G.x0 + (c + 0.5) * G.cell, G.z0 + (r + 0.5) * G.cell).d < pad) G.blocked[r * G.cols + c] = 1;
        }
      }
      const Q = farmPorchBox(); if (Q) for (let r = Math.max(0, Math.floor((Q.z0 - G.z0) / G.cell)); r <= Math.min(G.rows - 1, Math.floor((Q.z1 - G.z0) / G.cell)); r++) for (let c = Math.max(0, Math.floor((Q.x0 - G.x0) / G.cell)); c <= Math.min(G.cols - 1, Math.floor((Q.x1 - G.x0) / G.cell)); c++) if (farmOnPorch(Q, G.x0 + (c + 0.5) * G.cell, G.z0 + (r + 0.5) * G.cell)) G.blocked[r * G.cols + c] = 1;
      G.sig = sig;
      return G;
    }
function farmNearGate(x, z) { const g = farmGatePoint(); return Math.hypot(x - g.x, z - g.z) < 7; }

// --- The gate: shut, and opened and shut by hand --------------------------------------------------------
// A tube gate hung on its north post that swings in, into the farm. It is shut unless someone is going
// through. On foot Kelo walks to the latch, opens it, goes through and shuts it behind him; driving, he stops
// short of it, gets out and opens it, gets back in and drives through, stops, gets out and shuts it, gets back
// in and drives on. The livestock hauler stops short of a shut gate; Kelo, there to receive it, opens it for
// the rig and shuts it once the trailer is through (js/farmhaul.js). Whoever holds it open is in `holders`:
// the last one through shuts it. Not saved: it is shut when the game loads.
// (past square, clear of the opening: 9 degrees short of it the leaf left 4.1 m, off the middle, and the 4.05 m combine could not get in)
const FARM_GATE_SWING = Math.PI / 2 + 0.1;
const FARM_GATE_CLEAR = 13 * FARM_U;   // (so far from it a machine is through, farmGateCross)
// The fence and gate sizes (units, FARM_U to the metre); the fence, the gate and the gate's hinge and latch
// spots are all built from these. A real field fence: woven wire to 1.2 m on posts standing 1.31 m; a 1.2 m
// tube gate on two big posts 5 m apart, its top bar level with the top wire
const FARM_FENCE_POST_LEN = 2.3, FARM_FENCE_POST_MID = 1.05;
const FARM_FENCE_WIRE_H = [0.35, 0.85, 1.35, 1.9];
const FARM_GATE_HALF_W = 4.0;                         // gate posts at +-this along the fence (hinge north, latch south)
const FARM_GATE_POST_LEN = 2.8, FARM_GATE_POST_MID = 1.2;
const FARM_GATE_BARS = 5, FARM_GATE_BAR_Y0 = 0.3;
const FARM_GATE_TOP = FARM_FENCE_WIRE_H[FARM_FENCE_WIRE_H.length - 1];
const FARM_GATE_BAR_STEP = (FARM_GATE_TOP - FARM_GATE_BAR_Y0) / (FARM_GATE_BARS - 1);
const FARM_GATE_LEAF_LEN = 2 * FARM_GATE_HALF_W - 0.4;  // the leaf, from the hinge post to just short of the latch post
const farmGateRt = { k: 0, holders: new Set(), want: null, busy: false, log: [] };
function farmGateOpen() { return farmGateRt.k >= 0.999; }
function farmGateLeaf() {
      let leaf = null;
      if (typeof farmFenceGroup !== 'undefined' && farmFenceGroup) farmFenceGroup.traverse(o => { if (o.userData && o.userData.leaf) leaf = o.userData.leaf; });
      return leaf;
    }
function farmGateSetK(k) {
      const was = farmGateOpen(), wasShut = farmGateRt.k <= 0;
      farmGateRt.k = Math.max(0, Math.min(1, k));
      const leaf = farmGateLeaf();
      if (leaf) leaf.rotation.y = FARM_GATE_SWING * farmGateRt.k;
      if (wasShut !== (farmGateRt.k <= 0)) farmGateLeafObstacle();
      // (the way through opens or shuts: paths are worked out again)
      if (was !== farmGateOpen() && typeof obstacleVersion !== 'undefined') obstacleVersion++;
    }
// Swing it open or shut (on the clock: keloTween, so it also moves in a hidden tab)
async function farmGateSwing(open) {
      const R = farmGateRt, from = R.k, to = open ? 1 : 0;
      R.log.push({ t: Date.now(), ev: open ? 'opening' : 'shutting', k: from });
      if (from !== to) {
        const ms = 2500 / (typeof farmFastK === 'function' ? farmFastK() : 1);
        if (typeof keloTween === 'function') await keloTween(ms, k => farmGateSetK(from + (to - from) * k));
        farmGateSetK(to);
      }
      R.log.push({ t: Date.now(), ev: open ? 'open' : 'shut', k: R.k });
      if (R.log.length > 200) R.log.splice(0, R.log.length - 200);
    }
// A spot by the gate: `a` metres in from the fence (inside) along the gate line, `along` metres from its middle
// (+ toward the hinge post, north). Outside, the spots follow the lane back from the gate: farmGateOut.
function farmGateSpot(a, along = 0) { const g = farmGateM(); return farmWorld(g.xm + g.in * a, g.dm + along); }
function farmGateOut(m) {
      const P = farmLanePoints();
      let need = m * FARM_U;
      for (let i = P.length - 1; i > 0; i--) {
        const [bx, bz] = P[i], [ax, az] = P[i - 1], L = Math.hypot(bx - ax, bz - az) || 1;
        if (need <= L || i === 1) { const t = need / L; return { x: bx + (ax - bx) * t, z: bz + (az - bz) * t }; }
        need -= L;
      }
      return farmGatePoint(-m);
    }
// Where he stands at the latch (the south post), on his side (inside, where it swings, 0.3 m beyond the leaf's end: at 1.5 m in it
// brushed him); where he stops short of the gate and where he
// stops once through it (farther driving, so the machine is clear of it)
function farmGateLatch(side) { const along = -(FARM_GATE_HALF_W / FARM_U - 0.3); return side === 'in' ? farmGateSpot(1.8, along) : farmGateSpot(-1.5, along); }
// How far off straight the lane's last piece meets the gate (radians)
const FARM_GATE_OFF = 15;   // m
function farmLaneSlant() {
      const P = farmLanePoints(), a = P[P.length - 2], b = P[P.length - 1], g = farmGateSpot(0), i = farmGateSpot(1);
      const d = Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.atan2(i.x - g.x, i.z - g.z);
      return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    }
function farmGateStop(side, riding, through) {
      const m = through ? (riding ? 14 : 3) : (riding ? 9 : 2.5);
      if (side === 'in') return farmGateSpot(m);
      // (the west site's lane comes to the gate slanting: a machine that stopped on it stood 53 degrees across the opening and never got through, the grain
      // truck home from the buyer, BUG-653. Straight out from the gate then, far enough off to swing in line with it)
      return riding && farmLaneSlant() > 0.3 ? farmGateSpot(-Math.max(m, FARM_GATE_OFF)) : farmGateOut(m);
    }
function farmGateIsKelo(p) { return typeof state !== 'undefined' && state.botPos && Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) < 1; }
// Kelo's way through it while it is shut: to the spot short of it (findPath asks for the crossing in `want`;
// farmGateTick starts it once he is there)
function farmGateHeld(from, dir) {
      const riding = Boolean(state.riding), at = farmGateStop(dir === 'in' ? 'out' : 'in', riding, false);
      if (farmGateIsKelo(from)) farmGateRt.want = { dir, at, riding };
      if (typeof currentPathPartial !== 'undefined') currentPathPartial = false;
      return at;
    }
function farmGateTick() {
      const R = farmGateRt;
      if (R.busy) return;
      // (driving past the spot before the shut gate on his way through it: here he stops. Only once a way was planned anew from near it did the gate know of
      // him, the grain truck had rolled on by then and drove a circle of half a minute back to it)
      if (!R.want && state.riding && state.ridingMode === 'land' && state.targetPos && state.farm && farmSite() && !farmGateOpen() && state.farm.land.fenced >= 1 && farmFenceBetween(state.botPos, state.targetPos)) {
        const dir = farmInSite(state.botPos.x, state.botPos.z, 0) ? 'out' : 'in', at = farmGateStop(dir === 'in' ? 'out' : 'in', true, false);
        if (Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) < 4) R.want = { dir, at, riding: true };
      }
      if (!R.want) return;
      if (typeof state === 'undefined' || !state.farm || !farmSite() || farmGateOpen()) { R.want = null; return; }
      // (sent somewhere on his own side meanwhile: no crossing. A machine just in and shut behind drove out again, 2026-12-23)
      if (state.targetPos && state.farm.land.fenced >= 1 && !farmFenceBetween(state.botPos, state.targetPos)) { R.want = null; return; }
      const p = state.botPos, d = Math.hypot(p.x - R.want.at.x, p.z - R.want.at.z);
      if (d < 4) farmGateCross(R.want.dir);
    }
// He walks (or drives) to p and waits until he is there (as farmGo, but it is the gate's own: farmGo waits while
// he is at the gate)
async function farmGateWalk(p, ms = 180000, there = null) {   // (there: he is far enough, wherever just)
      state.targetPos = { x: p.x, z: p.z };
      const t0 = Date.now();
      let last = { ...state.botPos }, still = Date.now(), near = { x: Infinity, z: Infinity };
      while (Date.now() - t0 < ms) {
        // (his own for these few seconds: nothing else sends him off in the middle of it)
        if (state.targetPos.x !== p.x || state.targetPos.z !== p.z) state.targetPos = { x: p.x, z: p.z };
        const d = Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z);
        if (there && there()) return true;
        if (d < Math.max(0.7, typeof arrivalRadius === 'function' ? arrivalRadius(p) + 0.2 : 0.7)) {
          // (on foot he takes the last steps and stands before he swings it: still walking up to the latch, he had the leaf in his side)
          if (state.riding || d < 0.15 || Math.hypot(state.botPos.x - near.x, state.botPos.z - near.z) < 0.02) return true;
          near = { ...state.botPos };
        }
        if (Math.hypot(state.botPos.x - last.x, state.botPos.z - last.z) > 0.5) { last = { ...state.botPos }; still = Date.now(); }
        else if (Date.now() - still > 25000) return false;
        await new Promise(r => setTimeout(r, 150));
      }
      return false;
    }
async function farmGateBoard(v, speed) {
      if (state.riding === v.id) return true;
      if (!(await farmGateWalk(boardingSpot(v)))) return false;
      const type = vehicleTypeFor(v.name);
      state.riding = v.id; state.ridingSpeed = speed || type.speed; state.ridingMode = type.mode;
      state.botRotY = (v.rotY || 0) + Math.PI / 2;
      if (typeof vehClimbIn === 'function') await vehClimbIn(v); else state.botPos = { x: v.x, z: v.z };   // (along the climb-in, js/vehicles.js)
      state.targetPos = { ...state.botPos };
      if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = state.botRotY;
      return true;
    }
// The way through the gate for what he drives: one curve on to the gate's middle line and straight on, till it is clear of the posts. The planner's way
// swung out to the farm stand first, and the grain truck, 14.4 u long, shunted there for good. Null: none is clear, the planner's way then
// How far what he drives reaches ahead of its middle and behind it, and how far the middle of its width lies to the right of it: with a tool on, the tool too.
// The plough reaches 4.2 u out to the tractor's right and 2 to its left: down the gate's middle its last share met the post, so the way ended with the
// plough still between the posts, and from there he found none, BUG-610
function farmGateBody(v, me) {
      const B = typeof vsPlanBoxes === 'function' ? vsPlanBoxes(v) : null, S = B && B.size, cx = Math.abs(me.cx || 0);
      if (!S) return { nose: me.len / 2 + cx, tail: me.len / 2 + cx, side: 0, len: me.len };
      let l = Infinity, r = -Infinity;
      for (const b of B) { const w = Math.abs(b.ux) * b.hw + Math.abs(b.uz) * b.hl; l = Math.min(l, b.z - w); r = Math.max(r, b.z + w); }
      return { nose: S.len / 2 + S.cx, tail: S.len / 2 - S.cx, side: (l + r) / 2, len: S.len, wide: r - l };
    }
// Where across the gate it goes: with its middle in the gate's middle, or as little beside it as leaves it clear all the way through (the big tractor, 7 u wide
// in the 8 of the gate, brushed the open leaf from the middle, and stood there to and fro for eight minutes, BUG-616)
const FARM_GATE_BESIDE = [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6];
function farmGateLine(v, me, D, G0, ux, uz, known) {
      const at = off => ({ x: G0.x + uz * (D.side + off), z: G0.z - ux * (D.side + off) });
      for (const off of FARM_GATE_BESIDE) {
        const G = at(off); let hit = false;
        for (let s = -D.nose - 1; s <= D.tail + 3 && !hit; s += 0.7) hit = vsPoseHits(v, G.x + ux * s, G.z + uz * s, Math.atan2(ux, uz), me, 0, known) > 0;
        if (!hit) return G;
      }
      return at(0);
    }
function farmGateWay(v, far) {
      const me = typeof drvRiding === 'function' && drvRiding();
      if (!me || !me.v || me.artic || me.kind === 'boat' || typeof drvLineUpPath !== 'function' || typeof vsPoseHits !== 'function') return null;
      const k = far === 'in' ? 1 : -1, S = farmGateSpot(-k), E = farmGateSpot(k), h1 = Math.atan2(E.x - S.x, E.z - S.z), G0 = farmGatePoint(), ux = Math.sin(h1), uz = Math.cos(h1), D = farmGateBody(v, me);
      const p = state.botPos, h0 = state.botRotY, s0 = (p.x - G0.x) * ux + (p.z - G0.z) * uz, end = D.tail + 3, far1 = Math.max(end, FARM_GATE_CLEAR + 0.6);
      if (s0 > 0) return null;
      if (typeof vsLookAt === 'function') vsLookAt([p, G0, { x: G0.x + ux * far1, z: G0.z + uz * far1 }], D.len);
      const known = typeof vsKnown === 'function' ? vsKnown(v) : null, G = farmGateLine(v, me, D, G0, ux, uz, known), now = vsPoseHits(v, p.x, p.z, h0, me, 0, known), clear = path => path.every((q, i) => i % 2 || vsPoseHits(v, q.x, q.z, q.h, me, 0, known) <= now);
      const on = (from, to = end) => { const L = to - from.s, n = Math.ceil(L / 0.35); return Array.from({ length: n }, (_, i) => ({ x: G.x + ux * (from.s + L * (i + 1) / n), z: G.z + uz * (from.s + L * (i + 1) / n), h: h1, rev: false })); };
      // (on the line before the gate by the shortest curve there is: the first that fitted was a whole circle before it for the tractor, come in at a slant, 18 s, BUG-604)
      const ways = [];
      for (let s = s0 + 3; s <= 0; s += 1) drvLineUpPath(p, h0, { x: G.x + ux * s, z: G.z + uz * s }, h1, me.turnR, q => { if (!q[0].rev && q.length * 0.35 < 60) ways.push({ s, path: q, L: q.length * 0.35 - s }); return false; });
      ways.sort((a, b) => a.L - b.L);
      // (on as far as he is clear of it, farmGateCross, where that is open: it ended a little short, and he turned to and fro to get to the spot, and round again to
      // go on from there, 25 s of the pickup's way home, BUG-604)
      for (const { s, path } of ways) {
        if (!clear(path)) continue;
        let rest = on({ s }, far1); if (far1 > end && !clear(rest)) rest = on({ s }); if (!clear(rest)) return null;
        return Object.assign(path.concat(rest), { loop: true });
      }
      return null;
    }
// It came to the gate at a slant or facing away: lined up with it to and fro first (js/farmshunt.js; the grain truck drove a circle of a minute for it)
async function farmGateShunt(v, far) {
      const me = typeof drvRiding === 'function' && drvRiding();
      if (!me || !me.v || me.artic || me.kind === 'boat' || typeof farmShuntPath !== 'function' || typeof vsPoseHits !== 'function') return null;
      const k = far === 'in' ? 1 : -1, S = farmGateSpot(-k), E = farmGateSpot(k), h1 = Math.atan2(E.x - S.x, E.z - S.z), G0 = farmGatePoint(), D = farmGateBody(v, me), G = farmGateLine(v, me, D, G0, Math.sin(h1), Math.cos(h1), vsKnown(v)), before = Math.max(me.len / 2, D.nose) + 2.5, end = D.tail + 2;
      const known = vsKnown(v), now = vsPoseHits(v, state.botPos.x, state.botPos.z, state.botRotY, me, 0, known);
      const clear = (m, path) => path.every(q => vsPoseHits(v, q.x, q.z, q.h, me, 0, known) <= now && !(typeof drvOffGridGrade === 'function' && drvOffGridGrade(q.x, q.z)));
      const path = await farmShuntPath(me, { x: G.x - Math.sin(h1) * before, z: G.z - Math.cos(h1) * before }, h1, 'nose', clear); if (!path) return null;
      const L = before + end, n = Math.ceil(L / 0.35), rest = Array.from({ length: n }, (_, i) => ({ x: G.x + Math.sin(h1) * (L * (i + 1) / n - before), z: G.z + Math.cos(h1) * (L * (i + 1) / n - before), h: h1, rev: false }));
      return clear(me, rest) ? Object.assign(path.concat(rest), { loop: true }) : null;
    }
// Between the shut gate and the spot he opens it from, on his way in: straight back to that spot first. The grader had done the lane's first stretch there, its nose at the leaf; the
// planner, asked for a way to a place right behind it, found one or found none, and with none the lane was given up
async function farmGateBack(v, to) {
      const S = farmSite(); if (!S || S.id === 'west' || state.riding !== v.id || farmGateOpen() || typeof ownSideRoll !== 'function' || !farmFenceBetween(state.botPos, to) || farmInSite(state.botPos.x, state.botPos.z, 0)) return false;
      const at = farmGateStop('out', true, false), G = farmGatePoint(), L = Math.hypot(at.x - G.x, at.z - G.z) || 1, off = q => ((q.x - G.x) * (at.x - G.x) + (q.z - G.z) * (at.z - G.z)) / L;
      if (off(state.botPos) > L - 3) return false;
      return await ownSideRoll(v, q => off(q) > L - 2.5 && Math.hypot(q.x - at.x, q.z - at.z) < 2.9);
    }
// The leaf where it hangs now, on the map of what is drawn as a thing that stands still. Only what has not moved for 8 s is (js/vehiclesolid.js vsStill), and from the latch
// to the seat takes him about as long: a blink sooner, and the tractor with the cart drove its way out through the open leaf, 1.6 m deep, and stood in the gate for two minutes
function farmGateRest() {
      const leaf = farmGateRt.k <= 0 || farmGateOpen() ? farmGateLeaf() : null; if (!leaf || typeof solidLookAll !== 'function' || typeof VS_STILL === 'undefined') return;
      leaf.updateWorldMatrix(true, true);
      leaf.traverse(o => { if (!solid.recs.has(o)) return; solidLookAll(o); const K = solid.recs.get(o), at = solid.frames - VS_STILL - 1; if (K) for (const q of [K, ...K.list]) q.moved = Math.min(q.moved, at); });
    }
async function farmGateThrough(v, far) {
      // (the leaf hung shut on the map of what is drawn while it stood open: no way through was found, and the planner's own took the grain truck into the stand's roof, BUG-602)
      farmGateRest(); const G = farmGatePoint(), r = 2 * FARM_GATE_HALF_W + 1; if (typeof vsLandAgain === 'function') await vsLandAgain(G.x - r, G.z - r, G.x + r, G.z + r);
      const traj = farmGateWay(v, far) || (await farmGateShunt(v, far)); if (!traj || state.riding !== v.id) return;
      const end = traj[traj.length - 1]; state.targetPos = { x: end.x, z: end.z };
      Object.assign(manState, { traj, i: 0, s: 0, v: 0, pause: 0, goal: { x: end.x, z: end.z }, rider: v.id });
      let last = { ...state.botPos }, still = Date.now();
      try {
        while (manState.traj === traj && state.riding === v.id && Date.now() - still < 8000) {
          if (Math.hypot(state.botPos.x - last.x, state.botPos.z - last.z) > 0.3) { last = { ...state.botPos }; still = Date.now(); }
          await new Promise(r => setTimeout(r, 100));
        }
      } finally { if (manState.traj === traj) manState.traj = null; }
    }
// Out of the farm with a tool on that is wider than its gate (the tedder: 8.3 u, the opening 8): it cannot be done. He stuck it between the posts and tried
// for 23 minutes, BUG-612
// (the sprayer with its tractor, 33 u, follows on a drawbar and is planned as one stiff piece: it scraped along the gate for 5 s)
const FARM_GATE_LONG = 30;   // units
function farmTooWide(v, target) {
      if (!v || !state.farm || !farmSite() || !(state.farm.land.fenced >= 1) || typeof farmToolOn !== 'function' || !farmToolOn(v.id) || !farmInSite(v.x, v.z) || farmInSite(target.x, target.z) || typeof vsPlanBoxes !== 'function') return false;
      const B = vsPlanBoxes(v); if (!B || !B.size) return false;
      const D = farmGateBody(v, { len: 0 });
      const long = B.size.len > FARM_GATE_LONG; if (!long && D.wide <= 2 * FARM_GATE_HALF_W - 0.1) return false;
      const F = state.farm, tool = FARM_IMPLEMENTS[F.hitch && F.hitch.vid === v.id ? F.hitch.impl : 'header'];   // (or the combine's header)
      state.speechBubble = `The ${tool ? tool.label.toLowerCase() : 'tool'} is ${long ? 'too long to turn out of' : 'wider than'} the farm's gate. It stays on the farm.`;
      if (typeof renderAllUI === 'function') renderAllUI();
      return true;
    }
// An ordinary drive (js/vehicles.js driveVehicle) of a farm tractor, alone or with its tool on: what of it lies inside the farm goes as on the farm's own jobs
// (js/farm.js farmDrive): by the yard's road and lanes, out to before the gate, and home from where he has shut it behind him. The valley's driver took the
// small tractor through the gap between the two that are parked by the machine shed, and it never got out from between them, BUG-611. Where the farm's own
// finds no way, the valley's goes on from where it is
// How a tractor or the grain truck stands in its own bay on the farm, if that is where it is going; else null. (Brought home without, it was there within 3.5 u and
// at any angle: after a practice the grain truck stood 66 degrees askew before its bay, again after he had gone to put it right, with its nose on the mill's
// place, and the cows got no feed that day)
function farmBayTurn(v, at) {
      const b = v && at && (FARM_BARE.test(v.kind) || v.kind === 'graintruck') && state.farm && farmSite() ? farmBay(v.kind) : null;
      return b && Math.hypot(b[0] - at.x, b[1] - at.z) < 0.5 ? b[2] || 0 : null;
    }
async function farmYardLeg(v, target, rotY = null) {   // (rotY: how it is to stand there, into its bay as after the farm's jobs)
      if (typeof farmDrive !== 'function' || typeof FARM_BARE === 'undefined' || !(FARM_BARE.test(v.kind) || farmToolOn(v.id) || (rotY !== null && farmBayTurn(v, target) !== null)) || !state.farm || !farmSite() || state.riding !== v.id) return;
      const here = () => farmInSite(state.botPos.x, state.botPos.z), inside = farmInSite(target.x, target.z), began = Date.now();
      if (!here() && !inside || rotY !== null && !inside) return;
      if (!here()) {
        // (to the farm, and through its gate: farmGateTick sees to that on the way)
        const G = farmGatePoint();
        state.targetPos = { x: target.x, z: target.z };
        for (let last = { ...state.botPos }, still = Date.now(); !here() || driveAtGate() || Math.hypot(state.botPos.x - G.x, state.botPos.z - G.z) < FARM_GATE_CLEAR - 1;) {
          if (driveAtGate() || Math.hypot(state.botPos.x - last.x, state.botPos.z - last.z) > 0.5) { last = { ...state.botPos }; still = Date.now(); }
          if (Date.now() - still > 40000 || !driveAtGate() && (state.riding !== v.id || state.walkBlocked && state.walkBlocked.at >= began)) return;
          await new Promise(r => setTimeout(r, 100));
        }
      }
      if (state.riding !== v.id) return;
      // (what the valley's driver has begun since the gate is let go: with that the farm's own does not begin)
      if (manState.traj && manState.rider === v.id) manState.traj = null;
      state.targetPos = { ...state.botPos }; currentPathKey = '';
      const to = inside ? { x: target.x, z: target.z } : farmGateStop('in', true, false), card = [state.moodEmoji, state.moodTitle, state.speechBubble], fuel = v.fuel;
      // (home with a tool on: that first to its own place, then the tractor alone to its bay, as a farmer does it and as after the farm's own jobs. With the
      // nine metres of the hay wagon behind it there is no turn into the small tractor's bay past the big one: it turned to and fro before it till he gave up)
      // (a tractor that has room to turn there with a tool on: only where a way to the tool's place is found from here with it on. None was found for the round baler,
      // the valley's driver went on without one and stood wedged beside the farmhouse for good, now and then, BUG-712. Then into its bay with the tool on, as ever)
      if (inside && (rotY !== null || (typeof returningVehicleHome !== 'undefined' && returningVehicleHome)) && farmToolOn(v.id) && typeof farmUnhitch === 'function') { if (v.kind === 'farmcompact' || typeof farmToolHomeWay !== 'function' || (await farmToolHomeWay(v))) await farmUnhitch(); if (state.riding !== v.id) return; }
      if (inside) { if (rotY === null || farmToolOn(v.id) || !(await farmBayIn(v, [to.x, to.z, rotY])) && state.riding === v.id) await farmDrive(v, to); }
      else {
        for (const q of farmRoadWay(state.botPos, to, !FARM_BAYS[v.kind])) if (!(await farmDrive(v, q, 1, 300000, q.near || 3)) || state.riding !== v.id) break;
        if (state.riding === v.id) await farmDrive(v, to, 1, 300000, 3);
      }
      v.fuel = fuel;   // (the drive counts what the whole of it takes, js/vehicles.js burnFuel)
      if (state.riding === v.id) [state.moodEmoji, state.moodTitle, state.speechBubble] = card;
    }
async function farmGateCross(dir) {
      const R = farmGateRt;
      if (R.busy) return false;
      R.busy = true; R.want = null;
      const goal = { ...state.targetPos }, v = state.riding ? state.vehicles.find(x => x.id === state.riding) : null, speed = state.ridingSpeed;
      const near = dir === 'in' ? 'out' : 'in', far = dir === 'in' ? 'in' : 'out';
      let ok = true;
      R.holders.add('kelo');
      try {
        state.targetPos = { ...state.botPos };
        if (!farmGateOpen()) {
          if (v) await farmUnboard(v);
          const back = farmSay('Opening the gate', '🚪', v ? 'Out of the cab, lift the chain off the latch, swing it in and hook it back.' : 'Chain off the latch, swing it in.');
          ok = await farmGateWalk(farmGateLatch(near));
          if (ok) await farmGateSwing(true);
          if (v) ok = (await farmGateBoard(v, speed)) && ok;
          back();
        }
        // through, and on until it is clear of the gate
        // (clear of it by 13 m on the far side is enough: a pickup drove rounds for three minutes to stand on the very spot)
        const G = farmGatePoint(), clear = v && (() => { const q = state.botPos; return farmInSite(q.x, q.z, 0) === (far === 'in') && Math.hypot(q.x - G.x, q.z - G.z) > FARM_GATE_CLEAR; });
        if (ok && v) await farmGateThrough(v, far);
        if (ok) ok = await farmGateWalk(farmGateStop(far, Boolean(v), true), 180000, clear);
        R.holders.delete('kelo');
        if (!R.holders.size && farmGateOpen()) {
          if (v) await farmUnboard(v);
          const back = farmSay('Shutting the gate', '🚪', 'Swing it to and chain it.');
          await farmGateWalk(farmGateLatch(ok ? far : near));
          await farmGateSwing(false);
          if (v) await farmGateBoard(v, speed);
          back();   // (on his way again: the card says what it said before)
        }
      } finally {
        R.holders.delete('kelo'); R.busy = false;
        state.targetPos = goal;
      }
      return ok;
    }
if (typeof setInterval === 'function') { const t = setInterval(() => { try { farmGateTick(); } catch (e) {} }, 200); if (t && typeof t.unref === 'function') t.unref(); }
function farmGridPath(from, to, tight = false) {
      const G = farmPathBlocked(), C = G.cols, R = G.rows;
      const col = x => Math.max(0, Math.min(C - 1, Math.floor((x - G.x0) / G.cell))), row = z => Math.max(0, Math.min(R - 1, Math.floor((z - G.z0) / G.cell)));
      const cx = c => G.x0 + (c + 0.5) * G.cell, cz = r => G.z0 + (r + 0.5) * G.cell;
      const start = row(from.z) * C + col(from.x), goal = row(to.z) * C + col(to.x);
      const blocked = G.blocked.slice();
      // (a field he starts or ends in is open to him: that is where he works)
      const fa = farmFieldIndexAt(from.x, from.z, 1), fb = farmFieldIndexAt(to.x, to.z, 1);
      if (fa >= 0 || fb >= 0) for (let i = 0; i < blocked.length; i++) { if (G.blocked[i] === 2 && (G.field[i] === fa || G.field[i] === fb)) blocked[i] = 0; }
      // (standing against or in something, in an old save or put there, or in a gap narrower than he likes, the metre between the
      // barn and the pen, or on his way to such a spot: narrow squares near it are a way too, at a price, and each step over them
      // is looked at. What he stands in is no wall to him, and what the spot itself is in none on the last steps; nothing else)
      const inIt = tight || blocked[start] === 1, atIt = tight || blocked[goal] === 1, away = (i, k) => Math.hypot(i % C - k % C, ((i / C) | 0) - ((k / C) | 0)) * G.cell;
      const about = [], own = o => (o.drawn ? 0.35 : 0.02);
      // (the spot is under the tail of a parked truck: all of the truck that is round it, not only the piece nearest to it. He goes
      // as near as it lets him, js/solid.js solidArrival)
      const under = atIt && worldObstacles.some(o => o.drawn && Math.abs(o.x - to.x) < 0.7 && Math.abs(o.z - to.z) < 0.7 && obstacleProbe(o, to.x, to.z).d < 0.43);
      if (inIt || atIt) for (const o of worldObstacles) {
        const nearA = inIt && Math.hypot(o.x - from.x, o.z - from.z) < 40, nearB = atIt && Math.hypot(o.x - to.x, o.z - to.z) < 40; if (!nearA && !nearB) continue;
        const da = nearA ? obstacleProbe(o, from.x, from.z).d : 9, db = nearB ? obstacleProbe(o, to.x, to.z).d : 9;
        if (da >= own(o)) about.push({ o, x: o.x, z: o.z, r: o.r, hw: o.hw, hd: o.hd, rot: o.rot, least: Math.min(o.drawn ? 0.43 : 0.32, da - 0.02), at: db < own(o) || (under && o.drawn && db < 2.05), end: Math.min(o.drawn ? 0.43 : 0.32, db - 0.02) });
      }
      const by = typeof obstacleSquares === 'function' ? obstacleSquares(about, 0.45) : () => about;
      const fits = (x, z) => { const last = atIt && Math.hypot(x - to.x, z - to.z) < 1.8; for (const q of by(x, z)) { if (last && q.at) continue; if (obstacleProbe(q.o, x, z).d < (last ? Math.min(q.least, q.end) : q.least)) return false; } return true; };
      const shut = (j, i) => {
        // (a step off a narrow square, and the one on to the spot he goes to, is looked at whatever the next square is)
        const edge = (i !== undefined && G.blocked[i] === 1) || (atIt && j === goal);
        if (!blocked[j] && !edge) return false;
        if (blocked[j]) {
          if (blocked[j] !== 1 || !(inIt || atIt) || i === undefined || !farmInSite(cx(j % C), cz((j / C) | 0), -0.5)) return true;
          if (!((inIt && away(j, start) < 34) || (atIt && away(j, goal) < 34))) return true;
        }
        const x0 = i === start ? from.x : cx(i % C), z0 = i === start ? from.z : cz((i / C) | 0), x1 = j === goal ? to.x : cx(j % C), z1 = j === goal ? to.z : cz((j / C) | 0);   // (the spot itself: the middle of its square may lie in the truck he is to stand beside)
        for (let k = 1; k <= 4; k++) if (!fits(x0 + (x1 - x0) * k / 4, z0 + (z1 - z0) * k / 4)) return true;
        return false;
      };
      blocked[start] = 0; blocked[goal] = 0;
      const cells = farmGridSearch(C, R, start, goal, G.cell, i => Math.hypot(cx(i % C) - to.x, cz((i / C) | 0) - to.z), (j, i) => (shut(j, i) ? 0 : blocked[j] ? 6 : 1), `${from.x},${from.z},${to.x},${to.z},${tight}`);
      // (his own square free and all those round it narrow, between the front wheels of a tractor: once more, those squares too)
      if (!cells) return tight ? [{ x: to.x, z: to.z }] : farmGridPath(from, to, true);
      const pull = () => farmGridPullSteps(from, to, cells.map(i => ({ x: cx(i % C), z: cz((i / C) | 0) })), (a, b) => segmentClear(a.x, a.z, b.x, b.z, to) && !farmOverFields(a, b) && !farmOverPorch(a, b));
      if (typeof pathLater === 'function') return pathLater(() => `pull ${from.x},${from.z},${to.x},${to.z},${tight}`, pull);
      const g = pull(); let s = g.next(); while (!s.done) s = g.next(); return s.value;
    }
// The shortest way over a grid of C by R squares: cost(to, from) is what a step onto a square counts, 0 for a shut one. null when there is none
// (what: which question it is, for one he can wait for, js/scene.js pathLater; without it, at once)
function farmGridSearch(C, R, start, goal, cell, h, cost, what = '') {
      if (what && typeof pathLater === 'function') return pathLater(() => `farm ${C},${R},${start},${goal},${what}`, () => farmGridSteps(C, R, start, goal, cell, h, cost));
      const g = farmGridSteps(C, R, start, goal, cell, h, cost); let s = g.next(); while (!s.done) s = g.next(); return s.value;
    }
function* farmGridSteps(C, R, start, goal, cell, h, cost) {
      const N = C * R, g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const hF = [], hI = [];
      const push = (f, i) => { let k = hF.length; hF.push(f); hI.push(i); while (k > 0) { const p = (k - 1) >> 1; if (hF[p] <= f) break; hF[k] = hF[p]; hI[k] = hI[p]; k = p; } hF[k] = f; hI[k] = i; };
      const pop = () => { const top = hI[0], lf = hF.pop(), li = hI.pop(); if (hF.length) { let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k, mf = lf; if (a < hF.length && hF[a] < mf) { m = a; mf = hF[a]; } if (b < hF.length && hF[b] < mf) m = b; if (m === k) break; hF[k] = hF[m]; hI[k] = hI[m]; k = m; } hF[k] = lf; hI[k] = li; } return top; };
      g[start] = 0; push(h(start), start);
      let found = false, it = 0;
      while (hF.length && it++ < 160000) {
        if (it % 24 === 0) yield;
        const i = pop();
        if (closed[i]) continue;
        closed[i] = 1;
        if (i === goal) { found = true; break; }
        const c = i % C, r = (i / C) | 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nc = c + dc, nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= C || nr >= R) continue;
          const j = nr * C + nc;
          if (closed[j]) continue;
          const k = cost(j, i);
          if (!k || (dr && dc && !(cost(r * C + nc) && cost(nr * C + c)))) continue;
          const ng = g[i] + (dr && dc ? 1.414 : 1) * cell * k;
          if (ng < g[j]) { g[j] = ng; came[j] = i; push(ng + h(j), j); }
        }
      }
      if (!found) return null;
      const cells = [];
      for (let i = goal; i >= 0 && i !== start; i = came[i]) cells.push(i);
      return cells.reverse();
    }
// String-pull: only the corners he cannot go straight past, and the spot itself
function farmGridPull(from, to, cells, clear) { const g = farmGridPullSteps(from, to, cells, clear); let s = g.next(); while (!s.done) s = g.next(); return s.value; }
function* farmGridPullSteps(from, to, cells, clear) {
      if (cells.length) Object.assign(cells[cells.length - 1], { x: to.x, z: to.z });
      const way = [];
      let a = from;
      for (let k = 0; k < cells.length; k++) { if (k % 8 === 7) yield; if (!clear(a, cells[k + 1] || to)) { way.push(cells[k]); a = cells[k]; } }
      way.push({ x: to.x, z: to.z });
      return way;
    }
// In a vehicle: the same squares, but room for its whole width, and round what a walk goes round by itself and a vehicle cannot: the
// machine shed (its bays are no way through), parked vehicles, the implements in their rows. Within a length of where it starts and where
// it is to stop it may be as close as a walk. (He was sent through the shed's doors and stuck in its back wall, 2026-12-23.)
// null: no way that wide, then the walk's way is taken as before
const farmDriveGrid = [{ sig: '', wide: null }, { sig: '', wide: null }];   // (with a tool on, and without)
function farmDrivePath(from, to) {
      // (with a tool behind it as wide as the tool, where there is such a way: beside the fuel tank and the farmhouse the drill went through both)
      const id = state.riding, t = id && typeof farmTurnTool === 'function' && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[id] && farmTurnTool({ v: state.vehicles.find(q => q.id === id) || null });
      return (t && farmDriveWay(from, to, Math.abs(t.side) + t.half)) || farmDriveWay(from, to, 0);
    }
// The animals' fenced ground and the orchard, but for one that either end lies in
// (nor the orchard while he drives down one of its alleys at work: that begins and ends on the headland before the trees, outside it, and all of the orchard was a wall across
// it. The sprayer went round and stood, "a clear run across the field", apples and cherries, live sprayed them, BUG-792)
function farmPenGrounds(from, to) {
      const inR = (q, p) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1, X = state.farm && state.farm.mixed;
      const W = typeof farmImplState !== 'undefined' && farmImplState.strip, alley = Boolean(W) && W.vehicle === state.riding && Math.hypot(to.x - W.end.x, to.z - W.end.z) < 2;
      return typeof farm2RectWorld === 'function' && X && X.laidOut ? [FARM2_LAYOUT.pen, FARM2_LAYOUT.run, ...(alley ? [] : [FARM2_LAYOUT.orchard]), ...(X.pasture && X.pasture.fenced > 0 ? [FARM2_LAYOUT.pasture] : [])].map(farm2RectWorld).filter(q => !inR(q, from) && !inR(q, to)) : [];
    }
// Behind the pasture there is only a strip, 2.5 m from its fence to the bank of the ditch: no way for what does not fit there with a hand to either side.
// With the field road's corner shut to him once, the tractor and the baler went up beside the pasture and round there, into its corner post (BUG-672).
// Null: no pasture or no ditch yet, or it fits. half: half as wide as it is, with its tool
const FARM_BACK_HAND = 0.5;
function farmPastureBack(half) {
      const F = state.farm, S = farmSite(), X = F && F.mixed; if (!S || S.id === 'west' || !X || !X.laidOut || !X.pasture || !(X.pasture.fenced > 0) || !(F.land.drained > 0)) return null;
      const P = farm2RectWorld(FARM2_LAYOUT.pasture), z0 = S.minZ + 4.2 * FARM_U;
      return 2 * (half + FARM_BACK_HAND) > P.z0 - z0 ? { x: (P.x0 + P.x1) / 2, z: (S.minZ + P.z0) / 2, hw: (P.x1 - P.x0) / 2, hd: (P.z0 - S.minZ) / 2, rot: 0, r: Math.hypot(P.x1 - P.x0, P.z0 - S.minZ) / 2, back: true } : null;
    }
// How far to a side what he drives reaches, its tool with it
function farmHalfWith(me) { const t = me && typeof farmTurnTool === 'function' && farmTurnTool(me); return Math.max(me ? me.half : 0, t ? Math.abs(t.side) + t.half : 0); }
function farmDriveWay(from, to, tool, squares = false) {   // (squares: what the way is looked for on, js/farmshunt.js farmToolRoute)
      const v = typeof parkRoomOf === 'function' && state.riding && state.vehicles.find(q => q.id === state.riding);
      if (!v || Math.hypot(from.x - state.botPos.x, from.z - state.botPos.z) > 2) return null;
      const G = farmPathBlocked(), C = G.cols, R = G.rows, half = Math.max(parkRoomOf(v.kind, v)[1] / 2, tool) + 0.35, ease = 0.35 + parkRoomOf(v.kind, v)[0] / 6, F = state.farm, D = farmDriveGrid[tool ? 1 : 0];
      const cars = state.vehicles.filter(q => q !== v && farmInSite(q.x, q.z, 4)), tools = typeof farmImplParked === 'function' ? farmImplParked() : [];
      const pens = farmPenGrounds(from, to);
      const sig = [G.sig, pens.map(q => q.x0 + q.z0).join(), half.toFixed(2), F.hitch && F.hitch.impl, tools.length, ...cars.map(q => q.id + q.x.toFixed(1) + q.z.toFixed(1))].join('|');
      if (D.sig !== sig) {
        const boxes = cars.map(q => parkRoomBox(parkRoomOf(q.kind, q), q.x, q.z, q.rotY || 0)).concat(tools), shed = F.buildings.shed;
        if (shed && ['frame', 'walls', 'roof', 'done'].includes(shed.stage)) { const q = farmBuildingRect('shed'); boxes.push({ x: q.x, z: q.z, ux: 1, uz: 0, hl: q.hw, hw: q.hd }); }
        // (the dryer as it is drawn: its hopper stands out of its frame)
        const dry = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.dryer; if (dry) { const q = new THREE.Box3().setFromObject(dry); if (!q.isEmpty()) boxes.push({ x: (q.min.x + q.max.x) / 2, z: (q.min.z + q.max.z) / 2, ux: 1, uz: 0, hl: (q.max.x - q.min.x) / 2, hw: (q.max.z - q.min.z) / 2 }); }
        // (and round the animals' fenced ground and the orchard, but to a spot inside)
        pens.forEach(q => boxes.push({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, ux: 1, uz: 0, hl: (q.x1 - q.x0) / 2, hw: (q.z1 - q.z0) / 2 }));
        D.sig = sig; D.wide = new Uint8Array(C * R);
        // (3: the thing itself; 2: no room beside it; 1: room, but its ends swing out there when it turns)
        const mark = (x, z, r, d) => {
          r += ease;
          for (let q = Math.max(0, Math.floor((z - r - G.z0) / G.cell)); q <= Math.min(R - 1, Math.floor((z + r - G.z0) / G.cell)); q++) for (let c = Math.max(0, Math.floor((x - r - G.x0) / G.cell)); c <= Math.min(C - 1, Math.floor((x + r - G.x0) / G.cell)); c++) { const e = d(G.x0 + (c + 0.5) * G.cell, G.z0 + (q + 0.5) * G.cell) - half; if (e < ease) D.wide[q * C + c] = Math.max(D.wide[q * C + c], e < 0 ? (e + half < 0.8 ? 3 : 2) : 1); }
        };
        // (and off the ditch inside the fence, but at the gate, where the culvert is)
        const S = farmSite(), ditch = 4.2 * FARM_U, gate = farmGatePoint();
        if (S.id !== 'west' && F.land.drained > 0) for (let i = 0; i < C * R; i++) {
          const x = G.x0 + (i % C + 0.5) * G.cell, z = G.z0 + (((i / C) | 0) + 0.5) * G.cell, e = Math.min(x - S.minX, S.maxX - x, z - S.minZ, S.maxZ - z) - ditch - half;
          if (e < 0 && e > -ditch - half && !(Math.abs(z - gate.z) < 6 && x < gate.x + 16)) D.wide[i] = 2;
        }
        for (const o of worldObstacles) if (!o.drawn && farmInSite(o.x, o.z, 40)) mark(o.x, o.z, (o.hw === undefined ? o.r || 0 : Math.hypot(o.hw, o.hd)) + half, (x, z) => obstacleProbe(o, x, z).d);
        const back = farmPastureBack(Math.max(half - 0.35, farmHalfWith(typeof drvRiding === 'function' ? drvRiding() : null))); if (back) for (let i = 0; i < C * R; i++) if (Math.abs(G.x0 + (i % C + 0.5) * G.cell - back.x) < back.hw && Math.abs(G.z0 + (((i / C) | 0) + 0.5) * G.cell - back.z) < back.hd) D.wide[i] = 3;
        for (const b of boxes) mark(b.x, b.z, Math.hypot(b.hl, b.hw) + half, (x, z) => { const dx = x - b.x, dz = z - b.z; return Math.hypot(Math.max(0, Math.abs(dx * b.ux + dz * b.uz) - b.hl), Math.max(0, Math.abs(-dx * b.uz + dz * b.ux) - b.hw)); });
      }
      const at = p => Math.max(0, Math.min(R - 1, Math.floor((p.z - G.z0) / G.cell))) * C + Math.max(0, Math.min(C - 1, Math.floor((p.x - G.x0) / G.cell)));
      const fa = farmFieldIndexAt(from.x, from.z, 1), fb = farmFieldIndexAt(to.x, to.z, 1), mid = i => ({ x: G.x0 + (i % C + 0.5) * G.cell, z: G.z0 + (((i / C) | 0) + 0.5) * G.cell }), reach = parkRoomOf(v.kind, v)[0] * 0.75;
      const start = at(from), goal = at(to), cost = j => {
        if (j === start || j === goal) return 1;
        const b = G.blocked[j]; if (b === 1 || (b === 2 && G.field[j] !== fa && G.field[j] !== fb)) return 0;
        if (D.wide[j] < 2) return D.wide[j] ? 2.5 : 1;
        if (D.wide[j] === 3) return 0;
        const m = mid(j); return Math.hypot(m.x - from.x, m.z - from.z) < reach || Math.hypot(m.x - to.x, m.z - to.z) < reach ? 6 : 0;
      };
      if (squares) return { G, D, at, mid, goal, cost, crop: j => G.blocked[j] === 2 && G.field[j] !== fa && G.field[j] !== fb };
      const cells = farmGridSearch(C, R, start, goal, G.cell, i => { const m = mid(i); return Math.hypot(m.x - to.x, m.z - to.z); }, cost);
      if (!cells) return null;
      // (a straight leg may be as tight as the squares it stands for, never tighter)
      let most = 1, from0 = 0; const P = cells.map(mid), open = (a, b) => { const k0 = Math.max(0, P.indexOf(a)), k1 = P.indexOf(b); if (k0 !== from0) { from0 = k0; most = 1; } most = Math.max(most, cost(cells[k1 < 0 ? cells.length - 1 : k1]), cost(cells[k0])); const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / (G.cell / 2)) || 1; for (let k = 0; k <= n; k++) { const c = cost(at({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n })); if (!c || c > most) return false; } return true; };
      return farmGridPull(from, to, P, open);
    }
function farmPathInside(from, to) {
      // Both headlands are outside the crop. Only the tractor assigned this
      // working pass may cross the field directly between them.
      const strip = typeof farmImplState !== 'undefined' && farmImplState.strip;
      if (strip && state.riding === strip.vehicle && strip.end.x === to.x && strip.end.z === to.z &&
          !farmCrossesFence(from, to) && segmentClear(from.x, from.z, to.x, to.z, to)) return [{ x: to.x, z: to.z }];
      // (in or out of his house: its doors are narrower than these squares, js/farmhouse.js)
      const house = typeof farmHouseWay === 'function' ? farmHouseWay(from, to) : null;
      if (house) return house;
      const hens = typeof farmCoopWay === 'function' ? farmCoopWay(from, to) : null; if (hens) return hens;
      const pump = typeof farmPumpWay === 'function' ? farmPumpWay(from, to) : null; if (pump) return pump;
      const shed = typeof farmShedWay === 'function' ? farmShedWay(from, to) : null; if (shed) return shed; const dairy = typeof farmMilkWay === 'function' ? farmMilkWay(from, to) : null; if (dairy) return dairy; const packing = typeof farmPackWay === 'function' ? farmPackWay(from, to) : null; if (packing) return packing;
      const wide = farmDrivePath(from, to);
      if (wide) return wide;
      if (segmentClear(from.x, from.z, to.x, to.z, to) && !farmCrossesFence(from, to) && !farmOverFields(from, to) && !farmOverPorch(from, to)) return [{ x: to.x, z: to.z }];
      return farmGridPath(from, to);
    }
function farmCrossesFence(a, b) {
      if (!(state.farm.land.fenced > 0.99)) return false;
      return farmInSite(a.x, a.z, -0.5) !== farmInSite(b.x, b.z, -0.5) && !(farmGateOpen() && (farmNearGate(a.x, a.z) || farmNearGate(b.x, b.z)));
    }
// One of them in the farm and the other out of it, with its fence all round: the way between them goes through the gate, open or shut
function farmFenceBetween(a, b) { return Boolean(farmSite()) && state.farm.land.fenced >= 1 && farmInSite(a.x, a.z, 0) !== farmInSite(b.x, b.z, 0); }
// At the heaps outside the east line, while there is no fence yet
function farmByHeaps(p) { const S = farmSite(); return !(state.farm.land.fenced >= 1) && p.x >= S.maxX && p.x < S.maxX + 24 && p.z > S.minZ - 4 && p.z < S.maxZ + 4; }
// Is this point on the farm side of the lane (the farm, or past the north yard's grid on the lane)?
function farmPathRegion(p) {
      const S = farmSite();
      if (!S) return false;
      // (on foot the fence says so: along the outside of it, off the lane, he is in the valley. Counted as the farm's, at its corner he was sent back up the lane, and from
      // the lane to the corner again, to and fro)
      const out = state.farm.land.fenced >= 1 && !state.riding && !farmInSite(p.x, p.z, 0);
      if ((!out && farmInSite(p.x, p.z, 4)) || farmByHeaps(p)) return true;
      const L = farmLaneProbe(p.x, p.z);
      return L.d < 16 && L.s > 22;
    }
const FARM_BESIDE_LANE = 60;   // units
// Outside the fence, by the lane: straight there; on foot round what stands between, his own truck first of all. He got out at the gate on the side away from
// the latch and walked against the truck till he gave the trip up, and drove home empty from the Post Office, BUG-654
function farmBesideLane(from, to) {
      currentPathPartial = false;
      if (state.riding || typeof pathOffGridLeg !== 'function' || segmentClear(from.x, from.z, to.x, to.z, to)) return [{ x: to.x, z: to.z }];
      const way = pathOffGridLeg(from, to); if (!currentPathPartial && way && way.length) return way;
      currentPathPartial = false; return [{ x: to.x, z: to.z }];
    }
if (typeof findPath === 'function') {
  const farmOrigFindPath = findPath;
  findPath = function (from, to) {
      if (!farmSite()) return farmOrigFindPath(from, to);
      const a = farmPathRegion(from), b = farmPathRegion(to);
      if (!a && !b) return farmOrigFindPath(from, to);
      // (with the gate shut the fence says which side he is on: a step outside it, at the latch, counted as in, and his way home went back
      // through the shut gate)
      // (while there is no fence the heaps outside the east line are reached straight over it. He went 300 u round by the gate that is not there, BUG-560)
      const side = state.farm.land.fenced >= 1 && !farmGateOpen() ? 0 : 2;
      const lane = farmLanePoints().map(([x, z]) => ({ x, z }));
      const gate = farmGatePoint(1.5), inGate = farmGatePoint(5);
      const laneOut = [...lane.slice(1, -1), { x: lane[lane.length - 1].x, z: lane[lane.length - 1].z }];
      // nearest lane point to a spot on the lane
      const fromLane = p => { let best = 0, bd = 1e9; lane.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = i; } }); return best; };
      if (farmGateIsKelo(from)) farmGateRt.want = null;
      // (a shut gate: only as far as the spot short of it, where he stops to open it)
      const shut = !farmGateOpen() && state.farm.land.fenced >= 1, end = lane[lane.length - 1];
      const shortOf = (pts, dir) => { const at = farmGateHeld(from, dir), m = Math.hypot(at.x - end.x, at.z - end.z); return [...pts.filter(p => Math.hypot(p.x - end.x, p.z - end.z) > m + 0.5), at]; };
      if (a && b) {
        const ina = farmInSite(from.x, from.z, side) || farmByHeaps(from), inb = farmInSite(to.x, to.z, side) || farmByHeaps(to);
        if (ina && inb) { currentPathPartial = false; return farmPathInside(from, to); }
        if (!ina && !inb) return farmBesideLane(from, to);
        if (inb) { const i = fromLane(from); if (shut) return shortOf(lane.slice(i + 1).map(p => ({ ...p })), 'in'); return [...lane.slice(i + 1).map(p => ({ ...p })), gate, ...farmPathInside(inGate, to)]; }
        const i = fromLane(to);
        if (shut) return farmPathInside(from, farmGateHeld(from, 'out'));
        return [...farmPathInside(from, inGate), gate, ...lane.slice(i).reverse().map(p => ({ ...p })), { x: to.x, z: to.z }];
      }
      // (one of them on the lane, the other a few steps off it, and no fence between: straight there. The truck stood 18 u beside the lane's end, and from the
      // gate he had shut he was sent down the whole lane and back for it, turned round every few steps, and never got to it, BUG-653)
      if (Math.hypot(to.x - from.x, to.z - from.z) < FARM_BESIDE_LANE && !farmInSite(from.x, from.z, side) && !farmInSite(to.x, to.z, side)) return farmBesideLane(from, to);
      if (b) {
        // valley -> farm: to the lane's start on the valley's grid, then the lane and the gate
        const first = farmOrigFindPath(from, lane[0]);
        if (shut && farmInSite(to.x, to.z, side)) return shortOf([...first, ...laneOut], 'in');
        const tail = farmInSite(to.x, to.z, side) ? [gate, ...farmPathInside(inGate, to)] : [{ x: to.x, z: to.z }];
        return [...first, ...laneOut, ...tail];
      }
      // farm -> valley
      if (shut && farmInSite(from.x, from.z, side)) return farmPathInside(from, farmGateHeld(from, 'out'));
      const head = farmInSite(from.x, from.z, side) ? [...farmPathInside(from, inGate), gate] : [];
      const rest = farmOrigFindPath(lane[0], to);
      // (on foot, outside already, close by the gate: not back to the gate itself, which is shut now, but round its post on to the lane. He stood at it and waited for it to open)
      if (!head.length && !state.riding) { const on = [...laneOut.slice(0, -1).reverse(), lane[0]], part = currentPathPartial, by = farmBesideLane(from, on[0]); currentPathPartial = part; return [...by, ...on.slice(1), ...rest]; }
      return [...head, ...laneOut.slice().reverse(), lane[0], ...rest];
    };
}

// --- 3D: the ground, the wild land, the lane, the fence ----------------------------------------------
// The farm's own ground mesh covers the site and its lane (farmCoverage: lines of the valley's grid,
// so where it stops both meshes are at true height) with 3-unit cells over the site and
// lane, coarser outside; the meshes under it (far lands, outer lands, north patch) are sunk there.
let farmGroundMesh = null, farmGroup = null, farmWildMeshes = null, farmFenceGroup = null, farmLaneMesh = null, farmStakeMesh = null;
const farmSunk = new WeakSet();
function farmCoverage() {
      // (map 2026: round the site and its lane, out to whole multiples of 60 so its edges sit on lines of
      // the valley's mesh, js/scene.js buildOuterLands3D; never further into the lake than the shallows)
      const S = farmSite(), lane = farmLanePoints(), r60 = (v, up) => (up ? Math.ceil(v / 60) : Math.floor(v / 60)) * 60;
      const xs = [S.minX, S.maxX, ...lane.map(p => p[0])], zs = [S.minZ, S.maxZ, ...lane.map(p => p[1])];
      return { minX: r60(Math.min(...xs) - 40), maxX: r60(Math.max(...xs) + 40, true), minZ: r60(Math.min(...zs) - 40), maxZ: Math.min(60, r60(Math.max(...zs) + 40, true)) };
    }
function farmGroundLines(a, b, fine0, fine1) {
      const set = new Set([a, b]);
      for (let v = a; v < b; v += 20) set.add(Math.round(v));
      for (let v = Math.max(a, fine0); v <= Math.min(b, fine1); v += 3) set.add(Math.round(v * 10) / 10);
      return [...set].sort((p, q) => p - q);
    }
const farmGroundColours = {
      yard: new THREE.Color(0x8d8270), soil: new THREE.Color(0x6b5236), meadow: new THREE.Color(0x6f8f3c), ditch: new THREE.Color(0x4e5a34), lane: new THREE.Color(0x9a8f7c),
      cut: new THREE.Color(0x8a7458)
    };
function farmGroundColour(c, x, y, z) {
      const S = farmSite(), F = state.farm.land;
      if (typeof outerLandColour === 'function') outerLandColour(c, x, y, z); else c.setHex(0x5b7a32);
      // As the north patch draws the yard and its roads (js/scene.js buildNorthPatch3D)
      if (typeof keloRoadColour === 'function' && keloRoadColour(c, x, z)) return c;
      if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z) && y < 0.6) { c.setHex(0x8a8070); return c; }
      if (F.graded < 1 && farmTornAt(x, z)) c.lerp(farmGroundColours.cut, 0.8 + 0.12 * Math.sin(x * 1.7 + z * 0.9));   // (behind the dozer, till it is graded)
      const w = farmGradeWeight(S, x, z, F.graded) * farmEdgeWeight(S, x, z);
      if (w > 0.02) {
        if (farmInSite(x, z)) {
          const l = farmLocalOf(x, z);
          const stead = farmOnYard(l);
          c.lerp(stead ? farmGroundColours.yard : farmGroundColours.meadow, w);
        } else c.lerp(farmGroundColours.cut, w * 0.8);
      }
      if (F.drained > 0 && farmDitchDepth(S, x, z, F.drained) > 0.25) c.lerp(farmGroundColours.ditch, 0.7);
      if (F.lane > 0 && farmOnRoad(x, z) && !farmInSite(x, z, -2)) c.lerp(farmGroundColours.lane, 0.85);
      return c;
    }
function farmSinkOldGround() {
      const C = farmCoverage();
      const meshes = [typeof farLandsMesh !== 'undefined' ? farLandsMesh : null, typeof northPatchMesh !== 'undefined' ? northPatchMesh : null, typeof shorePatchMesh !== 'undefined' ? shorePatchMesh : null, ...(typeof siteValleyMeshes === 'function' ? siteValleyMeshes() : [scene.getObjectByName('outerLands')])].filter(m => m && m.geometry);
      meshes.forEach(mesh => {
        if (farmSunk.has(mesh)) return;
        const far = typeof farLandsMesh !== 'undefined' && mesh === farLandsMesh, m = far ? 0 : 4;   // (the far land goes down right behind its edge: farmGroundHeight meets it there)
        const pos = mesh.geometry.attributes.position;
        let n = 0;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i) + mesh.position.x, z = pos.getZ(i) + mesh.position.z;
          if (!(x > C.minX && x < C.maxX && z > C.minZ && z < C.maxZ)) continue;
          // deep under it inside; just under its edge band, so no steep sliver pokes up through the seam
          const edge = Math.min(x - C.minX, C.maxX - x, z - C.minZ, C.maxZ - z);
          pos.setY(i, pos.getY(i) - (edge > m ? 80 : 0.5 * edge / m + 0.05)); n++;
        }
        if (n) { pos.needsUpdate = true; mesh.geometry.computeBoundingSphere(); }   // (its slopes stay the real ground's: worked out again, the edge was a cliff and dark, BUG-275)
        farmSunk.add(mesh);
      });
      // The distant firs inside it (js/realism.js buildDistantForest): the farm draws its own wild trees
      const mtx = new THREE.Matrix4(), p = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
      scene.children.forEach(o => {
        if (!o.isInstancedMesh || o.count < 200 || o.userData.farm || farmSunk.has(o)) return;
        let n = 0;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, mtx); p.setFromMatrixPosition(mtx);
          if (p.x > C.minX && p.x < C.maxX && p.z > C.minZ && p.z < C.maxZ) { o.setMatrixAt(i, zero); n++; }
        }
        if (n) { o.instanceMatrix.needsUpdate = true; farmInstancedBounds(o); }
        farmSunk.add(o);
      });
    }
// (js/perf.js; the farm's own tests build it without that file)
function farmInstancedBounds(mesh) { if (typeof perfInstanceBounds === 'function') perfInstanceBounds(mesh); else mesh.computeBoundingSphere(); }
// Past the valley's edge its ground meets the far land's coarse one, which runs straight between points up to 60 units apart: there the
// farm's edge runs with it (it lay up to 2 units lower and left dark slits under the hills, BUG-275)
let farmFarEdge = null;
function farmGroundHeight(x, z) {
      const y = getAnalyticalGroundHeight(x, z), C = farmCoverage(), V = SITE.valley;
      if (x !== C.maxX && z !== C.minZ || x < V.maxX && z > V.minZ || typeof farLandsMesh === 'undefined' || !farLandsMesh) return y;
      if (!farmFarEdge || farmFarEdge.x !== C.maxX || farmFarEdge.z !== C.minZ) {
        const P = farLandsMesh.geometry.attributes.position, E = farmFarEdge = { x: C.maxX, z: C.minZ, east: new Map(), north: new Map() };
        for (let i = 0; i < P.count; i++) { const px = P.getX(i), pz = P.getZ(i), py = P.getY(i); if (px === C.maxX) E.east.set(pz, Math.max(py, E.east.has(pz) ? E.east.get(pz) : -1e9)); if (pz === C.minZ) E.north.set(px, Math.max(py, E.north.has(px) ? E.north.get(px) : -1e9)); }
        E.east = [...E.east].sort((a, b) => a[0] - b[0]); E.north = [...E.north].sort((a, b) => a[0] - b[0]);
      }
      const L = x === C.maxX ? farmFarEdge.east : farmFarEdge.north, t = x === C.maxX ? z : x, i = L.findIndex(q => q[0] >= t);
      if (i < 0 || i === 0 && L[0][0] !== t) return y;
      const a = L[Math.max(0, i - 1)], b = L[i];
      return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
    }
function farmBuildGround() {
      const S = farmSite();
      if (!S || typeof groundGridMesh !== 'function' || !scene) return;
      const C = farmCoverage();
      const xs = farmGroundLines(C.minX, C.maxX, Math.min(S.minX, S.id === 'west' ? S.minX : 100) - FARM_BLEND - 4, Math.max(S.maxX, S.id === 'west' ? -100 : 0) + FARM_BLEND + 4);
      const zs = farmGroundLines(C.minZ, C.maxZ, S.minZ - FARM_BLEND - 4, C.maxZ);
      const mat = (typeof siteValleyMaterial !== 'undefined' && siteValleyMaterial) || (scene.getObjectByName('outerLands') || {}).material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
      const mesh = groundGridMesh(xs, zs, farmGroundHeight, farmGroundColour, mat);
      mesh.name = 'farmGround';
      mesh.userData.farm = true;
      if (farmGroundMesh) { farmGroup.remove(farmGroundMesh); farmGroundMesh.geometry.dispose(); }
      farmGroundMesh = mesh;
      farmGroup.add(mesh);
      farmSinkOldGround();
    }
// The heights change while he grades: refresh the same mesh in place
function farmRefreshGround() {
      if (!farmGroundMesh) return farmBuildGround();
      const g = farmGroundMesh.geometry, pos = g.attributes.position, col = g.attributes.color, c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), y = farmGroundHeight(x, z);
        pos.setY(i, y);
        farmGroundColour(c, x, y, z);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      if (typeof roadsCutGround === 'function') {   // (the roads over it lie on the ground as it is now, the drawn ground under them: js/roads.js)
        const C = farmCoverage(); let W = 1; while (W < pos.count && pos.getZ(W) === pos.getZ(0)) W++;
        roadsGroundMoved(C); roadsCutGround(pos.array, W, pos.count / W);
      }
      pos.needsUpdate = true; col.needsUpdate = true;
      g.computeVertexNormals(); g.computeBoundingSphere();
      if (typeof farmAfterGroundChange === 'function') farmAfterGroundChange();
    }

// The wild land before he clears it: aspen and pine stands, sage, and stones the glaciers left.
// Deterministic spots; land.cleared sweeps from the south fence north, like the grading.
const farmWildSpots = { trees: [], stones: [] };
function farmWildLayout() {
      const S = farmSite();
      farmWildSpots.trees.length = 0; farmWildSpots.stones.length = 0;
      let seed = S.id === 'west' ? 77 : 41;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let k = 0; k < 900 && farmWildSpots.trees.length < 170; k++) {
        const x = S.minX + rnd() * (S.maxX - S.minX), z = S.minZ + rnd() * (S.maxZ - S.minZ);
        // in loose clumps
        if (Math.sin(x * 0.05) * Math.cos(z * 0.043) < 0.15 && rnd() > 0.15) continue;
        farmWildSpots.trees.push({ x, z, s: 0.8 + rnd() * 0.7, pine: rnd() < 0.45, r: rnd() * 6.28 });
      }
      for (let k = 0; k < 120; k++) farmWildSpots.stones.push({ x: S.minX + rnd() * (S.maxX - S.minX), z: S.minZ + rnd() * (S.maxZ - S.minZ), s: 0.35 + rnd() * 0.9, r: rnd() * 6.28 });
    }
function farmClearedAt(z) {
      const S = farmSite(), c = state.farm.land.cleared;
      return c >= 1 || z > S.maxZ - (S.maxZ - S.minZ) * c;
    }
function farmBuildWild() {
      farmPushLoaded();
      const S = farmSite();
      if (!S) return;
      farmWildLayout();
      if (farmWildMeshes) farmWildMeshes.forEach(m => { farmGroup.remove(m); if (!m.geometry.userData.natureShared) m.geometry.dispose(); });
      const stone = new THREE.MeshStandardMaterial({ color: 0x8c877d, roughness: 0.95, flatShading: true });
      const stoneG = new THREE.DodecahedronGeometry(0.6, 0); stoneG.scale(1.2, 0.65, 1);
      const mk = (geo, mat, list, name) => {
        const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
        m.name = name; m.userData.farm = true; m.userData.spots = list;
        m.castShadow = true; m.receiveShadow = true;
        farmGroup.add(m);
        return m;
      };
      farmWildMeshes = [mk(stoneG, stone, farmWildSpots.stones, 'farmStones'), ...farmTreesBuild(farmWildSpots.trees)];   // (the trees: js/farmtrees.js)
      farmRefreshWild();
    }
// While he clears the land: what the dozer's blade comes to goes over, away from the machine and out of its track, a stone rolls aside. (Since
// vehicles are solid the first tree held the dozer for good, and no new farm got past its first job, 2026-12-23.) Whole as they are the trees go along before
// the blade, with the stones, to the strip's end outside the east fence, where they stay, a deck a strip, and there he takes their limbs off with the saw,
// several from one place (BUG-560: limbed where they fell, one by one, and pushed in three goes with an empty way back each, the land took 8585 s). (They went in one frame at the end of a strip, the trees gone and the stones on their piles.) on: the trees are no wall to a vehicle; v: the
// dozer; blade: what it pushes along now, in its order. land.lie, saved: what lies about, { key: [x, z, way it points, 1: limbs off, how high in a heap] };
// land.deck, saved: { key: 1 } what is on the deck of the strip he is at; land.leafy, saved: the trees in the heaps that still have their limbs.
// land.deckFrom, saved: how much was cleared the old way, without decks (the stones of that part on the piles by the north fence).
const farmFelling = { on: false, v: null, going: [], blade: null, saw: null };
function farmFellSolid(on) { (farmWildMeshes || []).forEach(m => { if (on) m.userData.solidPass = 'the dozer pushes it over'; else delete m.userData.solidPass; }); }   // (js/solid.js)
function farmFellStart(v) { Object.assign(farmFelling, { on: true, v }); farmFellSolid(true); }
function farmFellStop() { if (farmFelling.on) { farmBladeDown(); Object.assign(farmFelling, { on: false, v: null, saw: null }); farmFellSolid(false); } }
const FARM_CROWN = 1.5;   // (so far before the blade the first trunk lies: the crowns are as wide to each side, and one ended in the blade)
const FARM_PUSH_MS = 950, FARM_FELL_MS = 1300, FARM_CLEAR_SWEEPS = 8;
function farmLying() { const L = state.farm.land; return L.lie || (L.lie = {}); }
function farmWildList() {
      const W = farmWildSpots; if (W.all && W.all.of === W.trees[0] && W.all.length === W.trees.length + W.stones.length) return W.all;
      const S = farmSite(), D = S.maxZ - S.minZ, all = [...W.trees.map((t, i) => ({ t, key: 't' + i, stone: false })), ...W.stones.map((t, i) => ({ t, key: 's' + i, stone: true }))];
      const n = {}; for (const q of all) { q.strip = Math.max(0, Math.min(FARM_CLEAR_SWEEPS - 1, Math.floor((S.maxZ - q.t.z) / D * FARM_CLEAR_SWEEPS))); const k = q.strip + (q.stone ? 's' : 't'); q.slot = n[k] = (n[k] === undefined ? -1 : n[k]) + 1; q.t.wild = q; }
      all.of = W.trees[0]; return (W.all = all);
    }
function farmDecked(q) { const d = state.farm.land.deck; return Boolean(q.t.decked || (d && d[q.key])); }
function farmWildOf(strip) { return farmWildList().filter(q => q.strip === strip); }
// Where a thing lies in the heap before the blade: f ahead of it, l to its left, h up. Logs two side by side in a stack of six rows, the stones before them
function farmBladeSlot(q) {
      if (q.stone) return { f: 4.3 + Math.floor(q.slot / 4) * 1.35, l: (q.slot % 4 - 1.5) * 1.35, h: 0 };
      let n = q.slot, row = 6, layer = 0; while (n >= row * 2 && row > 1) { n -= row * 2; row--; layer++; }
      const s = n % 2 ? 1 : -1; return { f: 0.4 + layer * 0.29 + Math.floor(n / 2) * 0.58, l: s * 1.75, h: layer * 0.5 };
    }
// (the middle of a log is 1.1 from its foot; it lies across the way the blade goes)
function farmSlotPose(q, x, z, sn, cs) {
      const o = farmBladeSlot(q), px = x + sn * o.f + cs * o.l, pz = z + cs * o.f - sn * o.l; if (q.stone) return { x: px, z: pz, a: 0, h: 0 };
      const k = o.l < 0 ? -1.1 : 1.1;   // (feet to the middle, the crowns out to both sides: that is where he gets at the limbs)
      return { x: px - cs * k * q.t.s, z: pz + sn * k * q.t.s, a: Math.atan2(cs * k, -sn * k), h: o.h };   // (a: the way it points from its foot, sin a along x)
    }
function farmDeckAt(strip) { const S = farmSite(); return { x: S.maxX + 4, z: S.maxZ - (strip + 0.5) * (S.maxZ - S.minZ) / FARM_CLEAR_SWEEPS }; }
// Where it is now: { x, z, h, tilt 0 standing .. 1 lying, a, limbs 1 .. 0 }, or null once a farm of before took it away
function farmWildPose(q) {
      const t = q.t, L = state.farm.land, lie = L.lie && L.lie[q.key], f = t.fell;
      if (t.ride && t.ride.fall && t.ride.ran() < FARM_PUSH_MS) return { ...t.ride.fall(), h: 0, tilt: (t.ride.ran() / FARM_PUSH_MS) ** 2, limbs: 1 };
      if (t.ride) { const r = t.ride, to = r.to(), ms = r.ms || (r.ms = Math.max(500, Math.hypot(to.x - r.from.x, to.z - r.from.z) * 400)), u = Math.max(0, Math.min(1, (r.ran() - (r.fall ? FARM_PUSH_MS : 0)) / ms)), e = u * u * (3 - 2 * u), da0 = Math.atan2(Math.sin(to.a - r.from.a), Math.cos(to.a - r.from.a)), da = r.da === undefined ? da0 : da0 + 2 * Math.PI * Math.round((r.da - da0) / (2 * Math.PI)); r.da = da;   // (the same way round all through: as the dozer turned, a log half round to it swung over to the other way in one frame, BUG-489)
        return { x: r.from.x + (to.x - r.from.x) * e, z: r.from.z + (to.z - r.from.z) * e, h: r.from.h + (to.h - r.from.h) * e, tilt: r.from.tilt + (1 - r.from.tilt) * e, a: r.from.a + da * e, limbs: r.from.limbs }; }
      if (lie) { const limbs = q.stone || lie[3] ? 0 : farmFelling.saw && farmFelling.saw.key === q.key ? farmFelling.saw.left : 1; return { x: lie[0], z: lie[1], h: lie[4] || 0, tilt: 1, a: lie[2], limbs }; }
      if (f) { const u = Math.min(1, f.ran() / FARM_FELL_MS), out = 1 - (1 - Math.min(1, u * 1.5)) ** 2; return { x: t.x + f.ox * out, z: t.z + f.oz * out, h: 0, tilt: u * u, a: Math.atan2(f.dx, f.dz), limbs: 1 }; }
      const decked = farmDecked(q); if (!decked && !farmClearedAt(t.z)) return { x: t.x, z: t.z, h: 0, tilt: 0, a: 0, limbs: 1 };
      if (!decked && !(q.strip / FARM_CLEAR_SWEEPS >= L.deckFrom - 1e-6)) return null;
      const d = farmDeckAt(q.strip); return { ...farmSlotPose(q, d.x, d.z, 1, 0), tilt: 1, limbs: q.stone || !(L.leafy && L.leafy[q.key]) ? 0 : farmFelling.saw && farmFelling.saw.key === q.key ? farmFelling.saw.left : 1 };   // (leafy: he could not get to it with the saw, it lies there as it fell)
    }
// land.push, saved: what the blade has before it, as it lies there, looked at every other second: loaded again in the middle it lies there (farmBuildWild). The forty
// trees of a strip stood up again, each in its old place, and he did it all once more (2026-12-25)
let farmBladeKept = 0;
function farmBladePose(q) { const p = farmWildPose(q), l = [+p.x.toFixed(2), +p.z.toFixed(2), +p.a.toFixed(3), p.limbs ? 0 : 1]; if (p.h > 0.05) l.push(+p.h.toFixed(2)); return l; }
function farmBladeKeep(W) {
      const L = state.farm.land, n = W.blade ? W.blade.length : 0; if (!n) { if (L.push && farmFelling.on) delete L.push; return; }
      if (L.push && Date.now() - farmBladeKept < 2000) return; farmBladeKept = Date.now(); L.push = {}; for (const q of W.blade) L.push[q.key] = farmBladePose(q);
    }
// (loaded again in the middle of a push)
function farmPushLoaded() { const L = state.farm && state.farm.land; if (!L || !L.push || farmFelling.on) return; for (const k in L.push) if (!(L.deck && L.deck[k])) farmLying()[k] = L.push[k]; delete L.push; }
// The blade lets go of what it pushed: it lies there now, as high in the heap as it was
function farmBladeDown() {
      const W = farmFelling; if (!W.blade) return; const lie = farmLying();
      for (const q of W.blade) { lie[q.key] = farmBladePose(q); q.t.ride = null; }
      W.blade = null; delete state.farm.land.push; farmRefreshWild();
    }
// Where the dozer has gone over the wild land the ground is torn to bare earth: the squares of 3 u it was on, as it goes. Not saved (a thousand squares): the
// strips done before the page was loaded show his two ways along each, as uneven
const farmTorn = { set: new Set(), from: -1, x: 1e9, z: 1e9 };
function farmTornAt(x, z) {
      const S = farmSite(), L = state.farm.land; if (!S || L.graded >= 1 || !(L.cleared > 0 || farmTorn.set.size)) return false;
      if (farmTorn.from < 0) farmTorn.from = L.cleared || 0;
      if (farmTorn.set.has(Math.round(x / 3) + ',' + Math.round(z / 3))) return true;
      if (L.cleared < farmTorn.from) farmTorn.from = L.cleared;   // (another farm)
      const D = (S.maxZ - S.minZ) / FARM_CLEAR_SWEEPS, k = (S.maxZ - z) / D; if (k < 0 || k >= farmTorn.from * FARM_CLEAR_SWEEPS || x < S.minX || x > S.maxX + 8) return false;
      const u = Math.abs((k % 1) - 0.5) * D; return Math.abs(u - D / 4 - 4 * Math.sin(x * 0.047 + Math.floor(k) * 2.1)) < 4 + 1.6 * Math.sin(x * 0.31 + z * 0.2);
    }
function farmTearFrame() {
      const W = farmFelling, T = farmTorn, me = W.on && state.riding && W.v && state.riding === W.v.id && farmGroundMesh && drvRiding(); if (!me) return;
      const p = state.botPos; if (Math.hypot(p.x - T.x, p.z - T.z) < 1.4 || !farmInSite(p.x, p.z, 8)) return; T.x = p.x; T.z = p.z;
      if (T.from < 0) T.from = state.farm.land.cleared || 0;
      const n = T.set.size, sn = Math.sin(state.botRotY || 0), cs = Math.cos(state.botRotY || 0); for (let a = 0; a <= me.len / 2; a += 1.5) for (const l of [-2.4, 0, 2.4]) { const w = l * (1 + 0.45 * Math.sin((p.x + p.z) * 0.6 + l)); T.set.add(Math.round((p.x + sn * a + cs * w) / 3) + ',' + Math.round((p.z + cs * a - sn * w) / 3)); }
      if (T.set.size === n) return;
      const g = farmGroundMesh.geometry, P = g.attributes.position, col = g.attributes.color, c = new THREE.Color();
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (Math.abs(x - p.x) > 8 || Math.abs(z - p.z) > 8) continue; farmGroundColour(c, x, P.getY(i), z); col.setXYZ(i, c.r, c.g, c.b); }
      col.needsUpdate = true;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => farmTearFrame());
// The dozer's tracks pressed into that earth: a print of three grousers under the tail of each track, metre by metre as it goes, the oldest given up for the newest.
// One draw, there only while land is being cleared, gone once the ground is graded (or the page is loaded again)
const FARM_TRACKS = { most: 2400, step: 0.96, side: 1.67, wide: 0.95, tail: 2.5, mesh: null, n: 0, x: 1e9, z: 1e9 };
function farmTrackPrint() {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64);
      for (let k = 0; k < 3; k++) { const y = 3 + k * 21.3; g.fillStyle = 'rgba(38,26,17,0.8)'; g.fillRect(2, y, 60, 6); g.fillStyle = 'rgba(58,41,27,0.42)'; g.fillRect(2, y + 6, 60, 9); g.fillStyle = 'rgba(150,118,84,0.3)'; g.fillRect(2, y + 15, 60, 3); }
      const t = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    }
function farmTrackFrame() {
      const T = FARM_TRACKS, W = farmFelling, L = state.farm && state.farm.land; if (T.mesh && (!L || L.graded >= 1 || T.mesh.parent !== farmGroup)) { if (T.mesh.parent) T.mesh.parent.remove(T.mesh); T.mesh.geometry.dispose(); T.mesh.material.map.dispose(); T.mesh.material.dispose(); T.mesh = null; T.n = 0; }
      if (!W.on || !W.v || state.riding !== W.v.id || !farmGroundMesh || typeof document === 'undefined') return;
      const p = state.botPos, d = Math.hypot(p.x - T.x, p.z - T.z); if (d < T.step) return; T.x = p.x; T.z = p.z; if (d > 3) return;
      if (!T.mesh) {
        const g = new THREE.PlaneGeometry(T.wide, T.step * 1.02); g.rotateX(-Math.PI / 2);
        const m = T.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: farmTrackPrint(), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), T.most);
        m.name = 'farmTrackPrints'; m.userData.solidPass = 'prints in the earth'; m.userData.farm = true; m.count = 0; m.frustumCulled = false; m.receiveShadow = true; if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(m); farmGroup.add(m);
      }
      const h = state.botRotY || 0, sn = Math.sin(h), cs = Math.cos(h), at = getAnalyticalGroundHeight, M = new THREE.Matrix4(), up = new THREE.Vector3(), f = new THREE.Vector3(), r = new THREE.Vector3();
      for (const l of [-T.side, T.side]) {
        const x = p.x - sn * T.tail + cs * l, z = p.z - cs * T.tail - sn * l, y = (u, w) => at(x + sn * u + cs * w, z + cs * u - sn * w), k = T.step / 2, w = T.wide / 2;
        f.set(sn * 2 * k, y(k, 0) - y(-k, 0), cs * 2 * k).normalize(); r.set(cs * 2 * w, y(0, w) - y(0, -w), -sn * 2 * w).normalize(); up.crossVectors(f, r).normalize(); if (up.y < 0) up.negate(); r.crossVectors(up, f).normalize();
        M.makeBasis(r, up, f).setPosition(x, y(0, 0) + 0.035, z); T.mesh.setMatrixAt(T.n % T.most, M); T.n++;
      }
      T.mesh.count = Math.min(T.n, T.most); T.mesh.instanceMatrix.needsUpdate = true;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => farmTrackFrame());
function farmFellFrame() {
      const W = farmFelling; if (!farmWildMeshes || (!W.on && !W.going.length)) return;
      const me = state.riding && W.v && state.riding === W.v.id && typeof drvRiding === 'function' && drvRiding(), p = state.botPos, sn = Math.sin(state.botRotY || 0), cs = Math.cos(state.botRotY || 0); let fresh = false;
      const under = (x, z, wide, more = 0) => { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 12 || Math.abs(dz) > 12) return null; const ahead = dx * sn + dz * cs, lat = dx * cs - dz * sn; return ahead < -me.len / 2 || ahead > me.len / 2 + 0.5 + more || Math.abs(lat) > me.half + wide ? null : { ahead, lat }; };
      if (me) for (const q of farmWildList()) { const t = q.t;
        if ((W.blade && q.strip === W.strip) || t.fell || t.ride || farmDecked(q) || farmClearedAt(t.z) || (state.farm.land.lie && state.farm.land.lie[q.key])) continue;
        const wide = q.stone ? 0.9 : 0.5, u = under(t.x, t.z, wide); if (!u) continue;
        // (to the side it stands on, and a little on ahead)
        const side = u.lat < 0 ? -1 : 1, by = side * (me.half + wide + 0.6) - u.lat, ax = cs * side * 0.94 + sn * 0.34, az = -sn * side * 0.94 + cs * 0.34;
        t.fell = { ran: keloClock(), ox: cs * by + sn * 1.2, oz: -sn * by + cs * 1.2, dx: ax, dz: az }; W.going.push(t); fresh = true;
      }
      // (pushing the strip clear: what the blade comes to goes along before it, each thing to its own place in the heap, a standing tree over and down on
      // it; the crowns before the blade reach out to its sides and take the trees there along, a stone only the blade itself does)
      if (me && W.blade) { const crowns = Math.min(3, W.blade.reduce((n, q) => n + (q.stone || !q.t.ride.from.limbs ? 0 : 0.6), 0));
        for (const q of farmWildOf(W.strip)) { const l = farmLying()[q.key]; if (q.t.ride || q.t.fell || farmDecked(q)) continue;
          // (a lying trunk by its foot, its middle or its top, whichever the blade comes to first)
          const meets = (x, z) => { const u = under(x, z, q.stone ? 1 : 1 + crowns, 3), mid = u && Math.abs(u.lat) <= me.half + 1; return u && (mid ? u.ahead <= me.len / 2 + (q.stone ? 0.5 : 2) : u.ahead >= me.len / 2); };
          if (!(l && !q.stone ? [1.1, 0.1, 2.1, ...(l[3] ? [] : [3.4, 5])] : [0]).some(k => meets((l || [q.t.x])[0] + (k && Math.sin(l[2]) * k * q.t.s), (l ? l[1] : q.t.z) + (k && Math.cos(l[2]) * k * q.t.s)))) continue;
          const from = farmWildPose(q); if (l) delete farmLying()[q.key]; W.blade.push(q);
          const go = () => { const b = state.botPos, r = state.botRotY || 0, m = me.len / 2 + FARM_CROWN; return farmSlotPose(q, b.x + Math.sin(r) * m, b.z + Math.cos(r) * m, Math.sin(r), Math.cos(r)); }, R = q.t.ride = { ran: keloClock(), from, to: go };
          // (a standing tree leans over first, ahead and to its own side, and falls; its foot stays where it stood till the blade comes to it. Lying it is taken
          // along to its place in the heap: both at once, it slid along upright. Nothing on the ground gets under the machine: the blade has it before it)
          const up = from.tilt < 1, side = farmBladeSlot(q).l < 0 ? -1 : 1, foot = { x: from.x, z: from.z }, long = q.stone ? 0 : (from.limbs && !up ? 5 : 2.2) * q.t.s, a0 = from.a;
          const at = () => { const b = state.botPos, r = state.botRotY || 0, sn = Math.sin(r), cs = Math.cos(r), a = up ? r + side * 0.9 : a0, back = Math.min(0, Math.cos(a - r) * long), now = (foot.x - b.x) * sn + (foot.z - b.z) * cs - me.len / 2 + back; if (R.near === undefined) R.near = Math.min(0, now); const push = Math.min(FARM_CROWN, R.near + R.ran() / (R.near < 0 ? 400 : 900)) - now; if (push > 0) { foot.x += sn * push; foot.z += cs * push; } return { x: foot.x, z: foot.z, a }; };
          if (up) { R.fall = at; R.ms = 1100; } else R.ms = Math.max(700, Math.hypot(go().x - from.x, go().z - from.z) * 300);
          R.from = { get x() { return at().x; }, get z() { return at().z; }, get a() { return at().a; }, h: from.h, tilt: 1, limbs: from.limbs };
        } }
      // (down: it lies there, saved with the farm)
      for (const t of W.going) if (t.fell && t.fell.ran() >= FARM_FELL_MS) { const q = t.wild, P = farmWildPose(q); farmLying()[q.key] = [+P.x.toFixed(2), +P.z.toFixed(2), +P.a.toFixed(3), 0]; t.fell = null; }
      farmBladeKeep(W);
      if (W.going.length || W.saw || (W.blade && W.blade.length)) farmDrawWild(q => q.t.fell || q.t.ride || (W.saw && W.saw.key === q.key) || W.going.includes(q.t));
      W.going = W.going.filter(t => t.fell);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmFellFrame);
// The middle of a thing on the ground: a lying trunk's, else where it stands
function farmWildMid(q) { const l = farmLying()[q.key], k = l && !q.stone ? 1.1 * q.t.s : 0; return l ? { x: l[0] + Math.sin(l[2]) * k, z: l[1] + Math.cos(l[2]) * k } : { x: q.t.x, z: q.t.z }; }
function farmRefreshWild() { if (farmWildMeshes) farmDrawWild(null); }
function farmOldPile(k) { const S = farmSite(); return farmWorld(10 + (k % 6) * 34, (S.maxZ - S.minZ) / FARM_U + 3.4); }   // (3.4 m past the north line)
function farmDrawWild(only) {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tip = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), ax = new THREE.Vector3();
      farmWildList();
      // Stones he picked before there were decks are on piles along the north fence, outside it: inside they lay on the very line of the ditch, and the excavator
      // that dug it, and the baler on its way behind the pasture, went through them (BUG-693, 672)
      const pileAt = farmOldPile;
      let picked = 0;
      const rocks = farmWildMeshes.find(o => o.name === 'farmStones'), place = (t, i, stone) => {
          const w = t.wild; if (only && !only(w)) return false;
          let P = farmWildPose(w), sc = t.s;
          if (!P) {
            if (!stone) { t.m = null; return true; }
            const p = pileAt(picked % 6); picked++; sc = t.s * 0.8; P = { x: p.x + Math.sin(i * 2.3) * 2.4, z: p.z + Math.cos(i * 1.7) * 1.4, h: 0, tilt: 0, a: 0, limbs: 1 };
          }
          v.set(P.x, getAnalyticalGroundHeight(P.x, P.z) - (stone ? 0.1 : 0.15) + (stone ? 0 : 0.35 * P.tilt) + P.h, P.z);
          q.setFromAxisAngle(up, t.r); if (!stone && P.tilt) q.premultiply(tip.setFromAxisAngle(ax.set(Math.cos(P.a), 0, -Math.sin(P.a)), P.tilt * 1.55));
          m.compose(v, q, s.set(sc, sc * (stone ? 1 : 0.9 + (i % 5) * 0.06), sc)); if (stone) rocks.setMatrixAt(i, m); else { (t.m || (t.m = new THREE.Matrix4())).copy(m); t.limbs = P.limbs; }   // (the limbs come off under the saw, the trunk stays)
          return true;
      };
      let any = false; if (rocks) rocks.userData.spots.forEach((t, i) => { if (place(t, i, true)) any = true; });
      if (any) { rocks.instanceMatrix.needsUpdate = true; farmInstancedBounds(rocks); }
      any = false; farmWildSpots.trees.forEach((t, i) => { if (place(t, i, false)) any = true; }); if (any) farmTreesDeal();
    }
// One strip of the land cleared: with the dozer out along its one half and back along the other, the trees pushed over and along with the stones to the
// heap at its east end, what was left fetched after; then the limbs off with the saw at the heap. What is done stays done (land.deck, land.lie, land.leafy),
// so he goes on from there. True, or false when he could not get somewhere.
async function farmClearStrip(v, i, sawMs) {
      const S = farmSite(), W = farmFelling, L = state.farm.land, all = farmWildOf(i), deck = farmDeckAt(i), lie = farmLying(), near = 3, half = (S.maxZ - S.minZ) / FARM_CLEAR_SWEEPS / 4;
      if (!(L.deckFrom >= 0)) L.deckFrom = L.cleared || 0;
      const onDeck = L.deck || (L.deck = {}), leafy = L.leafy || (L.leafy = {}), left = () => all.filter(q => !farmDecked(q) && !q.t.ride), way = (x, z, k = 0.8, n = near) => farmDrive(v, { x, z }, k, 120000, n);
      // (from thing to thing along the way, past what it took on its way. A thing close by and to one side it cannot turn to: it circled there for two
      // minutes. That one waits for the next time over)
      const over = async (list, dir) => {
        for (const q of list.sort((a, b) => dir * (farmWildMid(a).x - farmWildMid(b).x))) {
          if (q.t.ride || q.t.fell || farmDecked(q)) continue;
          const c = farmWildMid(q), dx = (c.x - state.botPos.x) * dir, dz = Math.abs(c.z - state.botPos.z);
          if (dx < 6 && dz > dx + 4) continue;
          if (dx < 0) continue;
          if (!(await farmDrive(v, c, 0.8, 25000 + 450 * Math.max(0, dx), near)) && state.riding !== v.id) return false;
        }
        return true;
      };
      const side = k => left().filter(q => (farmWildMid(q).z > deck.z ? 1 : -1) === k);
      // (into the heap: it settles there as he leaves it; a stone runs on ahead of the blade no faster than it is pushed: in half a second it shot 8 u forward)
      const heap = async () => {
        const nose = (drvRiding() || { len: 8.7 }).len / 2; if (!(await way(S.maxX - 14, deck.z, 0.8, 2)) || !(await way(deck.x - nose - FARM_CROWN, deck.z, 0.6, 1))) return false;
        for (const q of W.blade) { const from = farmWildPose(q); q.t.ride = { ran: keloClock(), from, to: () => farmSlotPose(q, deck.x, deck.z, 1, 0) }; }
        for (let k = 0; k < 40 && W.blade.some(q => q.t.ride.ran() < (q.t.ride.ms || 500)); k++) await farmPause(200);
        const done = W.blade; W.blade = null; for (const q of done) { if (!q.stone && farmWildPose(q).limbs) leafy[q.key] = 1; q.t.ride = null; q.t.decked = true; onDeck[q.key] = 1; }
        savePersistentBrainState(); return true;
      };
      const load = () => { W.strip = i; W.blade = []; }, fail = () => { farmBladeDown(); return false; };
      for (let n = 0; n < 8 && left().length; n++) {
        if (!(await farmBoard(v))) return false;
        const rest = left(), west = state.botPos.x < (S.minX + S.maxX) / 2, first = Math.min(...rest.map(q => farmWildMid(q).x));
        if (n < 2 && rest.length > 6) {
          // (from the west, as he comes with the dozer: along the one half and into the heap. From the east: out along the one half, round at the end with what he
          // has, back along the other)
          if (west) { if (!(await farmDrive(v, { x: Math.max(S.minX + 2, first - 14), z: deck.z + half }))) return false; load(); if (!(await over(side(1), 1)) || !(await heap())) return fail(); continue; }
          const a = side(1).length ? 1 : -1; if (!(await way(S.maxX - 24, deck.z + a * half, 1))) return false;
          load(); if (!(await over(side(a), -1))) return fail();
          const end = Math.max(S.minX - 3, Math.min(first, state.botPos.x) - 6);
          for (const [x, z] of [[end + 8, deck.z + a * half], [end, deck.z]]) if (!(await way(x, z)) && state.riding !== v.id) return fail();
          // (what stands in that corner before he is round: behind him once he heads east, it cost a whole way there and back)
          for (const q of left().filter(q => farmWildMid(q).x < end + 14 && (farmWildMid(q).z - state.botPos.z) * -a > -7).sort((p, q) => a * (farmWildMid(q).z - farmWildMid(p).z))) if (!q.t.ride && !(await farmDrive(v, farmWildMid(q), 0.8, 15000, near)) && state.riding !== v.id) return fail();
          if (!(await way(end + 6, deck.z - a * half)) && state.riding !== v.id) return fail();
          if (!(await over(left(), 1)) || !(await heap())) return fail();
        } else {
          // (the few left: to the one farthest from the heap, from 20 u off, and the others on the way back)
          // (the blade ready on the way there too: he drove over a tree that lay there)
          const q = rest.find(q => farmWildMid(q).x === first), c = farmWildMid(q); load(); if (!(await way(Math.max(S.minX + 4, c.x - 20), c.z + (deck.z - c.z) * 0.3, 1)) && state.riding !== v.id) return fail();
          if (!q.t.ride && !(await farmDrive(v, c, 0.8, 45000, near)) && state.riding !== v.id) return fail(); if (!(await over(left(), 1)) || !(await heap())) return fail();
        }
      }
      // (one he cannot get to in eight times over goes to the heap all the same: it would hold every machine that comes after)
      for (const q of left()) { const p = farmWildPose(q); delete lie[q.key]; if (p.limbs && !q.stone) leafy[q.key] = 1; q.t.decked = true; onDeck[q.key] = 1; }
      if (!(await farmLimbHeap(v, i, sawMs))) return false;
      for (const q of all) { delete lie[q.key]; delete onDeck[q.key]; }   // (it stays marked: it is on the deck whether the strip counts as cleared yet or not)
      return true;
    }
// The limbs off the trees in a strip's heap: along its one side and along the other, a step on and two or four of them from one place. He stands behind the
// crown he saws at, where the ones before it have gone
async function farmLimbHeap(v, i, sawMs) {
      const L = state.farm.land, W = farmFelling, deck = farmDeckAt(i), leafy = L.leafy || {}, rough = farmWildOf(i).filter(q => !q.stone && leafy[q.key]); if (!rough.length) return true;
      await farmUnboard(v); farmFellSolid(false);
      if (typeof holdJobTool === 'function') await holdJobTool(/chainsaw/i, 'digging', { here: true, from: { x: v.x, y: getAnalyticalGroundHeight(v.x, v.z) + 2, z: v.z } });
      const ms = Math.max(3500, Math.min(jobMinutesMs(0.13), sawMs / rough.length)) / farmFastK(), slot = q => farmBladeSlot(q), near = state.botPos.z < deck.z ? 1 : -1;
      try {
        // (up the one side, round the far end past the stones and back down the other: from the one side straight over to the other he looked for a way
        // between the machine and the heap and wandered off over the land)
        const end = Math.max(...farmWildOf(i).map(q => slot(q).f)) + 3;
        for (const k of [near, -near]) {
          const up = k === near ? 1 : -1, row = rough.filter(q => (slot(q).l > 0 ? 1 : -1) === k).sort((a, b) => up * (slot(a).f - slot(b).f)); if (!row.length) continue;
          if (up < 0) for (const l of [6, -6]) await farmGo({ x: deck.x + end, z: deck.z - near * l }, 30000);
          while (row.length) {
            const f = slot(row[0]).f, some = row.splice(0, Math.max(1, row.filter(q => Math.abs(slot(q).f - f) < 1).length)); let there = false;
            for (const l of [5.4, 6.6, 4.6]) if ((there = await farmGo({ x: deck.x + f - 2.7 * up, z: deck.z - k * l }, 30000))) break;
            if (!there) continue;   // (it lies in the heap as it fell)
            for (const q of some) {
              const p = farmWildPose(q), c = { x: p.x + Math.sin(p.a) * 3 * q.t.s, z: p.z + Math.cos(p.a) * 3 * q.t.s }; state.botRotY = Math.atan2(c.x - state.botPos.x, c.z - state.botPos.z); state.microPose = 'digging';
              const ran = keloClock(); W.saw = { key: q.key, left: 1 }; while (ran() < ms) { W.saw.left = Math.max(0, 1 - ran() / ms); await new Promise(r => setTimeout(r, 50)); }
              delete leafy[q.key]; W.saw = null; farmDrawWild(w => w === q);
            }
            state.microPose = 'normal';
          }
        }
      } finally { W.saw = null; state.microPose = 'normal'; if (typeof setCarriedObject === 'function') setCarriedObject(null); farmFellSolid(true); }
      savePersistentBrainState();
      return true;
    }

// The lane's gravel and the farm roads (one mesh), drawn as built
// The farm's own tracks inside the fence, as [ax, az, bx, bz, width] (units): the gate track, the field road and
// (west site) the south headland track
function farmTrackSegs() {
      const S = farmSite(), segs = [];
      if (!S) return segs;
      // (the gate track: from the gate on the east site; on the west site, whose gate is at the far corner, only the
      // yard's own stretch from the field road to the hauler's turn)
      const a = farmWorld(S.id === 'west' ? 44 : 0, FARM_GATE_DM), b = farmWorld(FARM_FIELD_ROAD_XM, FARM_GATE_DM), c = farmWorld(FARM_FIELD_ROAD_XM, 214);
      segs.push([a.x, a.z, b.x, b.z, 4.8], [b.x, b.z, c.x, c.z, 4]);
      // (west site: the headland track from the gate along the south fence to the field road)
      if (S.id === 'west') { const g = farmGatePoint(), h = farmWorld(FARM_FIELD_ROAD_XM, FARM_HEADLAND_DM); segs.push([g.x, g.z, h.x, h.z, 4.8], [h.x, h.z, b.x, b.z, 4.8]); }
      return segs;
    }
// The gravel as built, as [ax, az, bx, bz, width] (units): the lane as far as it is laid, then (once it is done) the
// farm's tracks. One list for the mesh and for the grass, which keeps off it (js/realism.js grassBlockedAt);
// kept until the site or the lane's progress changes, as the grass asks it for every cell it lays.
const farmGravelCache = { key: '', segs: [] };
function farmGravelSegs() {
      const S = farmSite(), F = S && state.farm && state.farm.land;
      if (!F || !(F.lane > 0)) return [];
      const key = S.id + '|' + S.minX + '|' + S.minZ + '|' + F.lane;
      if (farmGravelCache.key === key) return farmGravelCache.segs;
      const segs = [];
      const P = farmLanePoints(), L = farmLaneLength(), upto = F.lane * L;
      let run = 0;
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], len = Math.hypot(bx - ax, bz - az);
        if (run >= upto) break;
        const k = Math.min(1, (upto - run) / len);
        segs.push([ax, az, ax + (bx - ax) * k, az + (bz - az) * k, 4.8]);
        run += len;
      }
      if (F.lane >= 1) segs.push(...farmTrackSegs());
      farmGravelCache.key = key; farmGravelCache.segs = segs;
      return segs;
    }
// On the gravel (within margin m units of its edge)
function farmGravelAt(x, z, m) {
      // (the farmyard is gravel as far as it is graded: wild grass stood round the gas tank and before the barn, BUG-285)
      if (farmSite() && state.farm.land.graded > 0.5 && farmInSite(x, z)) { const l = farmLocalOf(x, z); if (farmOnYard(l)) return true; }
      const segs = farmGravelSegs();
      for (let i = 0; i < segs.length; i++) {
        const [ax, az, bx, bz, w] = segs[i], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + (m || 0)) return true;
      }
      return false;
    }
// The height of the ground as drawn (the farm's ground mesh, which runs straight between its grid lines), so what
// lies on it (the lane and tracks) sits on what is seen; the worked-out height where that mesh isn't
const farmShownRay = { rc: null, from: null, down: null };
function farmShownGroundY(x, z) {
      if (farmGroundMesh && typeof THREE !== 'undefined' && THREE.Raycaster) {
        const R = farmShownRay;
        if (!R.rc) { R.rc = new THREE.Raycaster(); R.from = new THREE.Vector3(); R.down = new THREE.Vector3(0, -1, 0); }
        R.rc.set(R.from.set(x, 1000, z), R.down);
        const h = R.rc.intersectObject(farmGroundMesh, false)[0];
        if (h) return h.point.y;
      }
      return getAnalyticalGroundHeight(x, z);
    }
// From the middle to the edge of the road that ends at (x, z), shoulder and all, on the side (nx, nz) points to; null: none ends there
function farmRoadEnd(x, z, nx, nz) {
      const r = typeof KELO_ROADS !== 'undefined' && KELO_ROADS.find(q => q.pts && q.pts.length > 1 && [q.pts[0], q.pts[q.pts.length - 1]].some(p => Math.hypot(p[0] - x, p[1] - z) < 1));
      if (!r) return null;
      const P = r.pts, first = Math.hypot(P[0][0] - x, P[0][1] - z) < 1, a = first ? P[0] : P[P.length - 1], b = first ? P[1] : P[P.length - 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let ex = -(b[1] - a[1]) / L, ez = (b[0] - a[0]) / L; if (ex * nx + ez * nz < 0) { ex = -ex; ez = -ez; }
      const h = r.w / 2 + (typeof ROAD_SURFACE !== 'undefined' ? ROAD_SURFACE.shoulder : 0);
      return { x: ex * h, z: ez * h, h, w: r.w / 2 };
    }
// The same gravel as the roads it meets (js/roads.js ROAD_STRIP_LOOK gravel, in the colour of their worn middle): it was one plain colour, a smooth sheet with a hard edge at
// the end of Farm Road. Snow lies on it as on them
const farmLaneMat = () => (typeof floorMaterial === 'function' ? floorMaterial('gravel', { color: 0xffffff, snow: true, extra: { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 } }) : new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
// Where it takes over from the road it has the colours of the road's own end, wheel strips and shoulders, and goes over into its own within FARM_LANE_MEET: they stopped
// dead there in one straight line across
const FARM_LANE_MEET = 7;
function farmBuildLane() {
      const S = farmSite();
      if (farmGroundMesh) farmGroundMesh.updateMatrixWorld(true);
      if (!S) return;
      if (farmLaneMesh) { farmGroup.remove(farmLaneMesh); farmLaneMesh.geometry.dispose(); farmLaneMesh = null; }
      const F = state.farm.land;
      if (F.lane <= 0) return;
      const segs = farmGravelSegs(), ramp = farmRampRoom(S) !== null, laneSegs = farmLanePoints().length - 1;
      const pos = [], idx = [], col = [], look = typeof ROAD_STRIP_LOOK !== 'undefined' ? ROAD_STRIP_LOOK : null, hue = n => new THREE.Color(look ? look[n][1] : 0x958a78), worn = hue('worn'), side = hue('gravel'), verge = hue('verge');
      segs.forEach(([ax, az, bx, bz, w], at) => {
        // (up the ramp in small strips side by side, so that the ground does not come through where it bends; inside the fence the
        // graded ground is level: no need to look for it)
        const fine = ramp && at < laneSegs, ACROSS = fine ? (at ? 8 : 16) : 1, flat = at >= laneSegs && F.graded >= 1, Y = flat ? getAnalyticalGroundHeight : farmShownGroundY;
        const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / (len || 1), uz = (bz - az) / (len || 1), nx = -uz * w / 2, nz = ux * w / 2;
        // (the road ends there wider than the lane is, its shoulders too, and at a slant to it: the lane begins along the road's end and narrows, no
        // hard step, BUG-285)
        const road = at === 0 ? farmRoadEnd(ax, az, nx, nz) : null, edge = t => { const q = Math.min(1, t / 6), e = road ? 1 - q * q * (3 - 2 * q) : 0; return e ? [nx + (road.x - nx) * e, nz + (road.z - nz) * e] : [nx, nz]; };
        const n = Math.max(1, Math.ceil(len / (fine ? 0.25 : road ? 0.6 : 1.5))), base = pos.length / 3;
        for (let k = 0; k <= n; k++) {
          const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
          // (as good as on the ground, drawn over it by the material's offset: 0.04 up the wheels went into it)
          const t = len * k / n, [mx, mz] = edge(t), q0 = road ? Math.min(1, t / FARM_LANE_MEET) : 1, own = q0 * q0 * (3 - 2 * q0);
          for (let q = 0; q <= ACROSS; q++) { const u = 1 - 2 * q / ACROSS, px = x + mx * u, pz = z + mz * u; pos.push(px, Y(px, pz) + 0.015, pz); const d = road ? Math.abs(u) * road.h : 0, c = !road || d < road.w * 0.45 ? worn : d < road.w ? side : verge; col.push(c.r + (worn.r - c.r) * own, c.g + (worn.g - c.g) * own, c.b + (worn.b - c.b) * own); }
          // (wound to face up: the other way round the faces were culled from above and the lane never showed)
          if (k) for (let q = 0; q < ACROSS; q++) { const a0 = base + (k - 1) * (ACROSS + 1) + q, b0 = a0 + ACROSS + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      farmLaneMesh = new THREE.Mesh(g, farmLaneMat());
      farmLaneMesh.name = 'farmLane';
      farmLaneMesh.receiveShadow = true;
      farmGroup.add(farmLaneMesh);
    }

// The fence: treated posts every 5 m and four strands of woven wire, a 16 ft gate at the lane;
// land.fenced 0..1 runs round the site from the gate. Posts are one instanced mesh, wire one mesh.
function farmFenceRun() {
      const S = farmSite();
      const g = farmGateM(), pts = [];
      // corners, clockwise from the gate's north post (on the west fence on both sites: north, east, south, back to
      // the gate's south post; the west site's gate is at its south-west corner, so the south run ends at the corner)
      const corners = [[S.minX, S.maxZ - (g.dm + 3) * FARM_U], [S.minX, S.minZ], [S.maxX, S.minZ], [S.maxX, S.maxZ], [S.minX, S.maxZ], [S.minX, S.maxZ - Math.max(0, g.dm - 3) * FARM_U]];
      for (let i = 1; i < corners.length; i++) if (Math.hypot(corners[i][0] - corners[i - 1][0], corners[i][1] - corners[i - 1][1]) > 0.01) pts.push([...corners[i - 1], ...corners[i]]);
      return pts;
    }
function farmBuildFence() {
      if (farmFenceGroup) { farmGroup.remove(farmFenceGroup); farmFenceGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); farmFenceGroup = null; }
      const F = state.farm.land;
      if (F.fenced <= 0) return;
      farmFenceGroup = new THREE.Group();
      farmFenceGroup.name = 'farmFence';
      const runs = farmFenceRun(), total = runs.reduce((s, r) => s + Math.hypot(r[2] - r[0], r[3] - r[1]), 0), upto = F.fenced * total, step = 5 * FARM_U;
      const posts = [], wire = [], lines = farmFenceGroup.userData.lines = [];   // (lines: the wire as it stands, a stretch a side, for his walks: js/farm2view.js farm2FenceSolidFrame)
      let run = 0;
      runs.forEach(([ax, az, bx, bz]) => {
        const len = Math.hypot(bx - ax, bz - az);
        const n = Math.ceil(len / step - 1e-6), stands = Math.floor(Math.min(1, (upto + 1e-3 - run) / len) * n + 1e-9) / n;
        if (stands > 0) lines.push([ax, az, ax + (bx - ax) * stands, az + (bz - az) * stands]);
        for (let k = 0; k <= n; k++) {
          const d = run + len * k / n;
          if (d > upto + 1e-3) break;
          const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
          posts.push([x, getAnalyticalGroundHeight(x, z), z]);
          if (k) {
            const px = ax + (bx - ax) * (k - 1) / n, pz = az + (bz - az) * (k - 1) / n;
            wire.push([px, pz, x, z]);
          }
        }
        run += len;
      });
      const postGeo = new THREE.CylinderGeometry(0.09, 0.1, FARM_FENCE_POST_LEN, 6); postGeo.translate(0, FARM_FENCE_POST_MID, 0);
      const pm = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0x6d5a43, roughness: 0.9 }), Math.max(1, posts.length));
      const m = new THREE.Matrix4();
      posts.forEach(([x, y, z], i) => { m.makeTranslation(x, y - 0.1, z); pm.setMatrixAt(i, m); });
      pm.count = posts.length;
      pm.castShadow = true;
      farmInstancedBounds(pm);
      farmFenceGroup.add(pm);
      // the woven wire: a thin see-through band between posts (a wire texture would be one more texture
      // to load; lines of strands read the same from a few metres away)
      const pos = [], idx = [];
      wire.forEach(([ax, az, bx, bz]) => {
        const ya = getAnalyticalGroundHeight(ax, az), yb = getAnalyticalGroundHeight(bx, bz);
        FARM_FENCE_WIRE_H.forEach(h => {
          const b0 = pos.length / 3;
          pos.push(ax, ya + h, az, bx, yb + h, bz, bx, yb + h + 0.035, bz, ax, ya + h + 0.035, az);
          idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
        });
      });
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      wg.setIndex(idx);
      wg.computeVertexNormals();
      // (one mesh round the whole farm: wider than js/solid.js takes for a thing that stands somewhere, so it was in no map, only its posts were, and the
      // tractor's way out of a tight place led through the wire, 2 u deep, BUG-405)
      const band = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }));
      band.userData.solidWide = true; farmFenceGroup.add(band);
      // The gate at the lane (a tube gate on two big posts), and a cattle guard look on the culvert
      if (F.fenced >= 1) {
        const g = farmGatePoint(), gate = new THREE.Group();
        const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3a8, metalness: 0.7, roughness: 0.35 });
        const y = getAnalyticalGroundHeight(g.x, g.z);
        const bigPost = new THREE.CylinderGeometry(0.14, 0.16, FARM_GATE_POST_LEN, 8);
        [-1, 1].forEach(sd => { const p = new THREE.Mesh(bigPost, new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.9 })); p.position.set(0, FARM_GATE_POST_MID, sd * FARM_GATE_HALF_W); p.userData.gatePost = sd < 0 ? 'hinge' : 'latch'; gate.add(p); });
        const leaf = new THREE.Group(), L = FARM_GATE_LEAF_LEN, upLen = FARM_GATE_TOP - FARM_GATE_BAR_Y0 + 0.1;
        for (let k = 0; k < FARM_GATE_BARS; k++) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 6), steel); bar.rotation.x = Math.PI / 2; bar.position.set(0, FARM_GATE_BAR_Y0 + k * FARM_GATE_BAR_STEP, L / 2); leaf.add(bar); }
        [0.05, L - 0.05].forEach(zz => { const up = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, upLen, 6), steel); up.position.set(0, (FARM_GATE_BAR_Y0 + FARM_GATE_TOP) / 2, zz); leaf.add(up); });
        leaf.position.set(0, 0, -FARM_GATE_HALF_W);
        // (hung on its north post: shut, or as far open as it is, farmGateRt)
        leaf.rotation.y = FARM_GATE_SWING * farmGateRt.k;
        gate.add(leaf);
        gate.position.set(g.x, y, g.z);
        gate.userData.leaf = leaf;
        // its Blender model (assets/models/farm/gate.glb) once that is in; the fence is built again when it comes
        const sc = typeof farmGlbLoad === 'function' ? farmGlbLoad('gate', () => { if (farmFenceGroup) farmBuildFence(); }) : null;
        if (sc) farmGateUseGlb(gate, leaf, sc);
        farmFenceGroup.add(gate);
      }
      farmGroup.add(farmFenceGroup);
    }

// The gate's drawn posts and leaf swapped for the file's: its posts in the gate's frame, and its "leaf" meshes hung on
// the drawn leaf (the pivot farmGateSetK turns), if the file's hinge is where the drawn one is
function farmGateUseGlb(gate, leaf, sc) {
      const hinge = sc.getObjectByName('hinge'), fl = sc.getObjectByName('leaf');
      if (!hinge || !fl) return false;
      const hp = new THREE.Vector3().setFromMatrixPosition(hinge.matrixWorld).multiplyScalar(FARM_U);
      if (hp.distanceTo(leaf.position) > 0.05) return false;
      const put = (o, into, rel) => { const c = new THREE.Mesh(o.geometry, o.material); c.applyMatrix4(rel); c.position.multiplyScalar(FARM_U); c.scale.multiplyScalar(FARM_U); c.castShadow = true; into.add(c); return c; };
      gate.children.filter(o => o.isMesh).forEach(o => gate.remove(o));
      leaf.children.slice().forEach(o => leaf.remove(o));
      const inv = new THREE.Matrix4().copy(fl.matrixWorld).invert();
      sc.children.forEach(n => { if (/^post_/.test(n.name)) n.traverse(o => { if (o.isMesh) put(o, gate, o.matrixWorld).userData.piece = n.name; }); });
      fl.traverse(o => { if (o.isMesh) put(o, leaf, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); });
      gate.userData.glb = true;
      return true;
    }
// The open leaf: a collider from its real bounds while it stands open (nothing walks or drives into it), none
// while it is shut (the fence line is closed there anyway)
function farmGateLeafObstacle() {
      if (typeof worldObstacles === 'undefined') return;
      const had = worldObstacles.some(o => o.farmGateLeaf);
      worldObstacles = worldObstacles.filter(o => !o.farmGateLeaf);
      const leaf = farmGateLeaf();
      if (leaf && farmGateRt.k > 0 && typeof THREE !== 'undefined' && THREE.Box3) {
        // (where it stands fully open, from the moment it starts to swing)
        const rot = leaf.rotation.y; leaf.rotation.y = FARM_GATE_SWING; leaf.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(leaf);
        leaf.rotation.y = rot; leaf.updateMatrixWorld(true);
        if (isFinite(b.min.x)) worldObstacles.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, hw: (b.max.x - b.min.x) / 2, hd: (b.max.z - b.min.z) / 2, farm: true, farmGateLeaf: true });
      }
      if ((had || worldObstacles.some(o => o.farmGateLeaf)) && typeof obstacleVersion !== 'undefined') obstacleVersion++;
    }
// Survey stakes with orange flagging at the corners and the building sites (once surveyed), each till what it marks is there
function farmStakeSpots() {
      const F = state.farm, S = farmSite();
      if (!S || !F.surveyed) return [];
      const spots = F.land && F.land.fenced >= 1 ? [] : [[S.minX, S.minZ], [S.minX, S.maxZ], [S.maxX, S.minZ], [S.maxX, S.maxZ]];
      Object.keys(FARM_BUILDINGS).forEach(k => {
        if (FARM_BUILDINGS[k].inside || (FARM_BUILDINGS[k].stage2 && !(F.mixed && F.mixed.laidOut))) return;
        const st = (F.buildings[k] || {}).stage;
        if (st && st !== 'staked') return;
        const r = farmBuildingRect(k);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => spots.push([r.x + a * r.hw, r.z + b * r.hd]));
      });
      // (a field's stakes come out when it is first worked: they stood in the crop for good, and the plough was held by one at the end of
      // its strip, 2026-12-23)
      const worked = f => Boolean(f && (f.op || (f.soil && f.soil !== 'sod')));
      FARM_FIELDS_LAYOUT.filter(L => !worked(F.fields.find(f => f.id === L.id))).forEach(L => { const r = farmFieldRect(L); spots.push([r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]); });
      if (F.mixed && F.mixed.laidOut && typeof FARM2_LAYOUT !== 'undefined') {
        // (the orchard's and the pasture's stood there for good, among the trees and by the wire)
        const O = F.mixed.orchard, P = F.mixed.pasture, planted = O && (O.trellisRows > 0 || Object.values(O.planted || {}).some(n => n > 0));
        [...(planted ? [] : [FARM2_LAYOUT.orchard]), ...(P && P.fenced >= 1 ? [] : [FARM2_LAYOUT.pasture]), ...FARM2_LAYOUT.plots].filter(L => !worked((F.mixed.plots || []).find(f => f.id === L.id))).forEach(L => {
          const r = farmFieldRect(L);
          spots.push([r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]);
        });
      }
      return spots;
    }
// A stake a machine reaches goes over, flat the way it drives, and stays down (state.farm.stakesDown: its place -> which way it lies). They are no wall
// to a vehicle, for a man on foot they are: one of them held the bulldozer that graded the site for good (BUG-388)
const FARM_STAKE_MS = 450, farmStakes = { spots: [], going: [], pass: false, at: 0, last: null };
const farmStakeKey = ([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`;
const _stakeM = new THREE.Matrix4(), _stakeQ = new THREE.Quaternion(), _stakeV = new THREE.Vector3(), _stakeA = new THREE.Vector3(), _stakeOne = new THREE.Vector3(1, 1, 1);
function farmStakePose(i, h, u) {   // (h: the way it falls; u: 0 upright to 1 flat on the ground, turning about its foot)
      const [x, z] = farmStakes.spots[i], a = u * Math.PI / 2;
      _stakeQ.setFromAxisAngle(_stakeA.set(Math.cos(h), 0, -Math.sin(h)), a);
      return _stakeM.compose(_stakeV.set(x, getAnalyticalGroundHeight(x, z) + 0.05 * u, z), _stakeQ, _stakeOne);
    }
// What hangs on his machine, the implement on the hitch or the header, and its drawn box in its own frame (once each, as it is folded for the road:
// a sprayer's open boom goes over a stake)
const farmStakeBoxes = {};
function farmStakeTow() {
      const F = state.farm, v = F.hitch && F.hitch.vid === state.riding ? F.hitch.impl : F.headerOn && typeof farmMachineOf === 'function' && (farmMachineOf('combine') || {}).id === state.riding ? 'header' : null;
      const m = v && typeof farmImplMeshes !== 'undefined' && farmImplMeshes[v]; if (!m) return null;
      if (!farmStakeBoxes[v]) {
        m.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), B = farmStakeBoxes[v] = new THREE.Box3(), one = new THREE.Box3();
        const see = o => { if (o.visible === false) return; if (o.isMesh) B.union(one.setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); o.children.forEach(see); }; see(m);
      }
      return { m, b: farmStakeBoxes[v] };
    }
function farmStakeFrame() {
      const T = farmStakes, mesh = farmStakeMesh;
      if (!mesh || !state.farm) return;
      const p = state.botPos, me = state.riding && typeof drvRiding === 'function' && farmInSite(p.x, p.z, 40) ? drvRiding() : null, was = T.last, now = performance.now();
      if (Boolean(me) !== T.pass) { T.pass = Boolean(me); if (me) mesh.userData.solidPass = 'a survey stake goes over under a machine'; else delete mesh.userData.solidPass; }   // (js/solid.js)
      T.last = me ? { x: p.x, z: p.z } : null;
      if (me) {
        const h = state.botRotY || 0, sn = Math.sin(h), cs = Math.cos(h), back = was && (p.x - was.x) * sn + (p.z - was.z) * cs < -1e-4, tow = farmStakeTow();
        T.spots.forEach((q, i) => {
          const dx = q[0] - p.x, dz = q[1] - p.z; if (Math.abs(dx) > 24 || Math.abs(dz) > 24) return;
          const ahead = dx * sn + dz * cs - (me.cx || 0), lat = dx * cs - dz * sn; if (Math.abs(ahead) > me.len / 2 + 0.1 || Math.abs(lat) > me.half + 0.1) {
            if (!tow) return; const l = tow.m.worldToLocal(_stakeV.set(q[0], tow.m.position.y, q[1])), b = tow.b; if (l.x < b.min.x - 0.1 || l.x > b.max.x + 0.1 || l.z < b.min.z - 0.1 || l.z > b.max.z + 0.1) return;
          }
          const down = state.farm.stakesDown || (state.farm.stakesDown = {}), k = farmStakeKey(q); if (down[k] !== undefined) return;
          down[k] = +(back ? h + Math.PI : h).toFixed(2); T.going.push({ i, h: down[k], ran: keloClock() });
        });
      }
      if (T.going.length) {
        for (const g of T.going) mesh.setMatrixAt(g.i, farmStakePose(g.i, g.h, Math.min(1, g.ran() / FARM_STAKE_MS) ** 2));
        mesh.instanceMatrix.needsUpdate = true; farmInstancedBounds(mesh);
        T.going = T.going.filter(g => g.ran() < FARM_STAKE_MS);
      } else if (now - T.at > 1000) { T.at = now; if (farmStakeSpots().length !== T.spots.length) farmBuildStakes(); }   // (what one marks is done: it is pulled)
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmStakeFrame);
function farmBuildStakes() {
      if (farmStakeMesh) { farmGroup.remove(farmStakeMesh); farmStakeMesh.geometry.dispose(); farmStakeMesh = null; }
      const spots = farmStakeSpots(), down = (state.farm && state.farm.stakesDown) || {};
      Object.assign(farmStakes, { spots, going: [], pass: false });
      if (!farmSite() || !state.farm.surveyed || !farmGroup) return;
      const geo = new THREE.BoxGeometry(0.06, 1.0, 0.06); geo.translate(0, 0.45, 0);
      const flag = new THREE.BoxGeometry(0.02, 0.12, 0.25); flag.translate(0, 0.9, 0.12);
      const merged = typeof joinGeometries === 'function' ? joinGeometries([geo, flag]) : geo;
      const mesh = new THREE.InstancedMesh(merged, new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.7 }), Math.max(1, spots.length));
      mesh.count = spots.length;
      spots.forEach((q, i) => { const h = down[farmStakeKey(q)]; mesh.setMatrixAt(i, farmStakePose(i, h || 0, h === undefined ? 0 : 1)); });
      farmInstancedBounds(mesh);
      mesh.name = 'farmStakes';
      farmStakeMesh = mesh;
      farmGroup.add(mesh);
    }

// Everything of the land, (re)built
function farmBuildLand3D() {
      if (typeof scene === 'undefined' || !scene || !farmSite()) return;
      if (!farmGroup) { farmGroup = new THREE.Group(); farmGroup.name = 'farm'; scene.add(farmGroup); }
      farmBuildGround();
      farmBuildWild();
      farmBuildLane();
      farmBuildFence();
      farmBuildStakes();
    }
