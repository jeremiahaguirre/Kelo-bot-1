// Kelo-bot-1 — js/farminside.js
// Loaded after farm2view.js. The insides of the farm's buildings (assets/models/farm, tools/blender/farm/barn.py and
// stalls.py): fetched and drawn only when somebody is there to see them, their doors on their tracks and hinges, their
// lamps, and the barn's stalls as the cattle use them: every cow has her own, walks in by the gate, lies with her head
// to the wall, backs out and eats at the feed alley. Metres in a building's own frame (x, z from its middle, +z its front).

const FARM_IN = {
  seeOpen: 45,      // metres from the walls the inside is drawn at, through an open door before the camera (its windows are dark glass from outside)
  small: 45,        // and the small things outside: bolts, brackets, handles
  load: 70,         // and fetched at
  doorAt: 4.2,      // metres from its middle somebody has a door opened at
  doorSpeed: 1.1,   // m/s along the track (a 4.3 m leaf by hand)
  leaf: 4.35,       // metres the leaf slides
  ridge: 9.86,      // the roof's sheet at the ridge over the ground; 8.67 at the knee, 5.28 at the wall (barn.py, js/seasons.js)
  swing: 1.5, swingSpeed: 1.1
};
// The barn's one real light, among the drawn lamps (barn_in.glb): over whoever is in there, between the lofts
const FARM_BARN_LAMP = { colour: 0xffdfb0, y: 4.1, intensity: 95, distance: 30, decay: 1.6, up: 0.5 };
const farmIn = { group: null, asked: false, lamp: null, k: 0, lens: null, t: 0, shown: null, bales: null, balesSig: null, doors: { n: 0, s: 0, pen0: 0, pen1: 0 } };

function farmInFlip(key) { return farmTurned(key) ? -1 : 1; }
function farmInAt(key, x, z) { const r = farmBuildingRect(key), f = farmInFlip(key); return { x: r.x + f * x * FARM_U, z: r.z + f * z * FARM_U }; }
// Where a world point is in the barn, in its own metres
function farmInLocal(key, p, out) { const r = farmBuildingRect(key), f = farmInFlip(key); out.x = (p.x - r.x) / FARM_U * f; out.z = (p.z - r.z) / FARM_U * f; return out; }

// --- He in the barn ---------------------------------------------------------------------------------------------
// What is in his way in there: the parts' own bounds, 0.23 to 1.05 m over the floor, as the models bring them (tools/blender/farm/inkit.py solids), in the
// world; null while the barn is not there as a model (then it is one closed box, js/farm.js farmBuildingObstacles)
function farmBarnSolids() {
      const g = farmBuildingMeshes.barn, F = farmState().buildings; if (!g || !g.userData.glb) return null;
      if (typeof farmLoft !== 'undefined' && farmLoft.on) return farmLoftSolids();   // (up there it is the loft's own things: js/farmbarnwork.js)
      const out = [], f = farmInFlip('barn');
      for (const key of ['barn', 'barnIn', 'stalls']) {
        if (key === 'stalls' && (F.stalls || {}).stage !== 'done') continue;
        const rec = typeof farmGlbCache !== 'undefined' && farmGlbCache.get(FARM_GLB_FILES[key]), L = rec && rec.scene && rec.scene.userData.solids;
        if (!L) { if (key === 'barn') return null; continue; }
        for (const [x, z, hw, hd, wall] of L) { const p = farmInAt('barn', x, z); out.push({ x: p.x, z: p.z, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, barn: true, low: !wall }); }
      }
      // (his straw in the north bay, as far as it reaches)
      const S = FARM_BALES.straw[0], rows = farmStrawRows();
      if (rows) { const d = rows * 0.47, p = farmInAt('barn', S.x + S.nx * 0.455, S.z + d / 2); out.push({ x: p.x, z: p.z, hw: S.nx * 0.455 * FARM_U, hd: d / 2 * FARM_U, farm: true, barn: true, low: true }); }
      return out;
    }
function farmBarnSolidsHave(key) { const rec = farmGlbCache.get(FARM_GLB_FILES[key]); return rec && rec.scene; }
// Can he go in: finished, and there as a model
function farmBarnOpen() { const b = farmState().buildings.barn; return Boolean(b && b.stage === 'done' && farmObstacleList.some(o => o.barn)); }
// The slab and the stalls' beds as his floor (js/scene.js keloFloorAt), or null
function farmBarnFloorAt(x, z) {
      const S = typeof state !== 'undefined' && state.farm && state.farm.site;
      if (!S || x < S.minX || x > S.maxX || z < S.minZ || z > S.maxZ || typeof farmBuildingMeshes === 'undefined' || (state.farm.buildings.barn || {}).stage !== 'done' || !farmByBuilding(x, z)) return null;
      const up = typeof farmLoftFloor === 'function' ? farmLoftFloor(x, z) : null; if (up !== null) return up;
      return farmInFloor(x, z);
    }

// --- The cattle in the barn -------------------------------------------------------------------------------------
// Stalls 0..11: west and east in turn from the door; x of a cow's middle in her stall, of the cow alley, at the feed
const FARM_BARN = { stall: 7.2, alley: 4.45, feed: 3.25, lock0: 10.795, lock: 0.71, bay: 3.75, in: 13.2, z0: 11.25, pitch: 1.25, pen: { x: 5.7, z: -5.5, w: 3, d: 2.4, gate: -1.9 }, calf: { x: 7.4, z: -1.95, w: 1.6, d: 2, gate: -1.9 } };
// (the feed line's openings: five headlocks 0.71 m apart in each 3.75 m bay, stalls.py; she eats at the one nearest her stall, her head through it)
// How far out her middle stands at the feed: a small one nearer, so that every one's neck, not her brisket, is over the curb (2.475 to 2.625 m out, 0.38 high)
const farmBarnFeedX = s => 2.55 + 0.78 * (s && s.sc || 1);
// (not the end ones of a bay, hard by the barn's posts)
function farmBarnFeedZ(z) { const B = FARM_BARN; let best = 99; for (let b = 0; b < 2; b++) for (let k = 1; k < 4; k++) { const q = B.lock0 - b * B.bay - k * B.lock; if (Math.abs(q - z) < Math.abs(best - z)) best = q; } return best; }
const farmBarnStallZ = i => FARM_BARN.z0 - ((i >> 1) + 0.5) * FARM_BARN.pitch;
function farmBarnSlot(s, a = s.ref) {
      const herd = farm2State().herd, me = herd.indexOf(a), calf = Boolean(a && a.calf);
      let n = 0; for (let i = 0; i < me; i++) if (Boolean(herd[i].calf) === calf) n++;
      if (me < 0) n = 0;
      if (!calf && n < 12 && !(a && a.inPen)) return { side: n % 2 ? 1 : -1, z: farmBarnStallZ(n), n };
      // (calves in the calf pen, a grown one past the twelve in the calving pen: each a spot of its own there)
      const P = calf ? FARM_BARN.calf : FARM_BARN.pen, k = calf ? n : a && a.inPen ? 0 : n - 11;
      return { side: calf ? 1 : -1, pen: true, x: P.x + ((k * 0.62) % 1 - 0.5) * P.w, z: P.z + ((k * 0.38 + 0.5) % 1 - 0.5) * P.d, n };   // (clear of the gate's swing, 3.4 m into the pen)
    }
const farmBarnPt = (x, z, back) => { const p = farmInAt('barn', x, z); if (back) p.back = true; return p; };
// What is under her feet in the barn: the slab, up over the curb onto a stall's bed, the straw of the pens (null: outside it, or the drawn stand-in)
const farmInFloorTmp = { x: 0, z: 0 };
function farmInFloor(x, z, hoof) {   // (hoof: a cow steps up the kerb, 0.22 m at 6.2 m out; he goes up more gently)
      const g = farmBuildingMeshes.barn; if (!g || !g.userData.glb) return null;
      farmInFloorTmp.x = x; farmInFloorTmp.z = z; const p = farmInLocal('barn', farmInFloorTmp, farmInFloorTmp), ax = Math.abs(p.x), az = Math.abs(p.z); if (ax < 2.2 && az > 15 && az < 16.3) return g.position.y + 0.25 * (16.3 - az) / 1.3;   // (the ramp before either door)
      if (ax > 8.9 || az > 15) return null;
      const bed = p.z > 3.75 && p.z < 11.25 ? Math.max(0, Math.min(1, hoof ? (ax - 5.7) / 0.42 : (ax - 5.6) / 0.8)) * 0.29 : ax > 2.7 && p.z < -0.2 && p.z > (p.x < 0 ? -7.5 : -3.75) ? 0.12 : 0;
      return g.position.y + 0.25 + bed * FARM_U;
    }
// On along her path from the barn's door bay to her own place
function farmBarnIn(s) {
      const q = s.stall = farmBarnSlot(s), B = FARM_BARN, a = q.side; s.feeding = s.errand = false;
      if (q.pen) s.path.push(farmBarnPt(0, B.pen.gate), farmBarnPt(a * 3.4, B.pen.gate), farmBarnPt(a * q.x, q.z));
      else s.path.push(farmBarnPt(a * B.alley, B.in), farmBarnPt(a * B.alley, q.z), farmBarnPt(a * B.stall, q.z));
    }
// Her way from where she is now to another area: out of her stall first. Sent on while still under way, she goes by what is left of the way she was on
// (she set off straight for the new one from inside the barn, through its wall)
function farmBarnWay(s, area) {
      const under = s.path.length > s.pi, inside = farmBarnInside(s), trip = s.barnTrip, was = s.area, at = s.stall;
      s.barnTrip = was === 'barn' || (trip && under);
      if (!under || (was !== 'barn' && !trip)) return farmBarnOut(s).concat(farm2RouteBetween(was, area));
      if (inside && was === 'barn' && at) return farmBarnOut(s).concat(area === 'barn' ? [] : farm2RouteBetween('barn', area));
      const spoke = farm2Areas().spokes.barn.slice().reverse(), pt = p => ({ x: p.x, z: p.z }), on = area === 'pen' || area === 'barn' ? [] : farm2RouteBetween('pen', area);
      if (inside && area === 'barn') return [farmBarnPt(0, FARM_BARN.in)];
      s.stall = null;
      if (inside) return s.path.slice(s.pi).filter(p => { const q = farmInLocal('barn', p, farmBarnTmp); return Math.abs(q.x) < 9 && Math.abs(q.z) < 15.5; }).concat(spoke.map(pt), on);
      // Outside: which way she is on, and where on it: from the barn's doors to the pen, or on from there to the pasture or the milk house. Back along it, never across
      // (turned back halfway to the pasture they went straight for the barn, in at its shut north door)
      let best = null; const pen = spoke.length - 1;
      for (const k of ['pasture', 'milk']) {
        const W = spoke.concat(farm2RouteBetween('pen', k));
        for (let i = 0; i + 1 < W.length; i++) {
          const dx = W[i + 1].x - W[i].x, dz = W[i + 1].z - W[i].z, u = Math.max(0, Math.min(1, ((s.x - W[i].x) * dx + (s.z - W[i].z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(W[i].x + dx * u - s.x, W[i].z + dz * u - s.z);
          if (!best || d < best.d - 1e-6) best = { d, i, W, k };
        }
      }
      const { i, W, k } = best;
      if (area === 'barn') return W.slice(0, i + 1).reverse().map(pt);
      if (i < pen) return W.slice(i + 1, pen + 1).map(pt).concat(on);
      return area === k ? W.slice(i + 1).map(pt) : W.slice(pen, i + 1).reverse().map(pt).concat(on);
    }
// And from it back to the door bay ([] anywhere else)
function farmBarnOut(s) {
      const q = s.area === 'barn' && s.stall, B = FARM_BARN; if (!q) return [];
      s.stall = null; s.errand = false;
      if (q.pen) return [farmBarnPt(q.side * 3.4, B.pen.gate), farmBarnPt(0, B.pen.gate), farmBarnPt(0, B.in)];
      // (from the feed too she backs, her head out of the headlock, before she turns to the door)
      return [s.feeding ? farmBarnPt(q.side * (B.feed + 0.9), farmBarnFeedZ(q.z), true) : farmBarnPt(q.side * B.alley, q.z, true), farmBarnPt(q.side * B.alley, B.in), farmBarnPt(0, B.in)];
    }
// One after another: on the way in and out she waits for the one before her (they went as one heap, each through the others), and in her stall for those nearer the door on her side to be out of the alley. true: she stands and waits
const FARM_BARN_GAP = 0.45, FARM_BARN_TURN = 1.9, farmBarnTmp = { x: 0, z: 0 };
function farmBarnWalks(s) { return s.path.length > s.pi && (s.area === 'barn' || s.barnTrip); }
function farmBarnInside(s) { const p = farmInLocal('barn', s, farmBarnTmp); return Math.abs(p.x) < 9 && Math.abs(p.z) < 15.5; }
// Where a thing is under her chin: at the feed's curb, at the tank (her head goes over it and comes back over it, up)
function farmBarnOver(s) {
      if (!(s.area === 'barn' || s.barnTrip) || !farmBarnInside(s)) return false; const ax = Math.abs(farmBarnTmp.x), z = farmBarnTmp.z, wp = s.path[s.pi];
      return (s.feeding && ax < FARM_BARN.alley + 0.3) || (z > 3.6 && z < 11.6 && ax < FARM_BARN.alley - 0.3 && ax > 2.6) || (z < 3.4 && ax > FARM_BARN.alley - 0.3 && Boolean(s.thirst || s.drinking || (wp && wp.back)));
    }
// On her way over it or back with her head still down: she stands till it is up
function farmBarnHeadLow(s) {
      const r = s.rig, wp = s.path[s.pi]; if (!wp || !r || r.wh === undefined || r.wh * s.sc > 0.84 || !farmBarnOver(s)) { s.headAt = 0; return false; }
      const ax = Math.abs(farmBarnTmp.x), z = farmBarnTmp.z; if (!wp.back && (z > 3.6 ? ax > FARM_BARN.alley - 0.05 : ax < FARM_BARN.alley + 0.05)) return false;
      // (two and a half seconds at the most: nobody lifts it while the herd is not drawn, in the shut barn)
      const now = Date.now(); if (!s.headAt) s.headAt = now; return now - s.headAt < 2500;
    }
// Is any of o's body close before s, the way she goes (her head and her shoulder against five places along o)
function farmBarnBefore(s, o) {
      const U = FARM_U, wp = s.path[s.pi], way = wp && wp.back ? -1 : 1, c = Math.cos(s.h) * way, n = -Math.sin(s.h) * way, L = U * s.sc, oc = Math.cos(o.h), on = -Math.sin(o.h), K = U * o.sc;
      const room = (FARM2_BREEDS[s.kind].body[2] * s.sc + FARM2_BREEDS[o.kind].body[2] * o.sc + FARM_BARN_GAP) * U;
      for (const k of [0.95, 0.45]) for (const q of [-0.85, -0.4, 0, 0.45, 0.95]) { const dx = o.x + oc * K * q - s.x - c * L * k, dz = o.z + on * K * q - s.z - n * L * k; if (dx * dx + dz * dz < room * room && (o.x + oc * K * q - s.x) * c + (o.z + on * K * q - s.z) * n > 0.3 * L) return true; }
      return false;
    }
const farmBarnVerge = (x, z) => (x >= 3 ? z > 11.6 : x < 1.2 && z > 9.6 && z <= 11.9);
function farmBarnHold(s) {
      s.holdFor = null; if (farmBarnHeadLow(s)) return true;
      if (!farmBarnWalks(s) || !farm2V.big) return false;
      const wp = s.path[s.pi], in0 = farmBarnInside(s), z0 = farmBarnTmp.z, side = Math.sign(farmBarnTmp.x), x0 = Math.abs(farmBarnTmp.x), out = wp.back && s.area !== 'barn';
      // (come late: at the door bay till those of her side who are up, at the feed or the water, are back in their stalls)
      if (in0 && z0 > 12.6 && x0 < 1 && s.area === 'barn' && s.stall && !s.stall.pen && farm2V.big.some(o => o !== s && !o.dead && o.errand && o.area === 'barn' && o.stall && o.stall.side === s.stall.side)) return true;
      for (const o of farm2V.big) {
        if (o === s || o.dead || o.boarded) continue;
        const walks = farmBarnWalks(o), in1 = farmBarnInside(o), oz = farmBarnTmp.z, os = Math.sign(farmBarnTmp.x);
        if (!walks && !(in0 && in1 && o.feeding)) continue;   // (one in her own place is in nobody's way, one at the feed stands across the alley)
        // (still in her stall, about to back out: the ones nearer the door on her side first, and whoever is at the feed or in the alley, beside her or farther in:
        // two of them have not the room to turn about there. Once out in the alley she goes on)
        const bed = out && x0 > 6.3 && in1 && os === side, ox = Math.abs(farmBarnTmp.x), first = bed && (ox > 6.3 ? walks && oz > z0 + 0.3 && oz < z0 + 4 : (walks || o.feeding) && oz - z0 < 2.7);
        // (the two alleys and the way from the pens come together inside the door: one at a time over the bay, whoever is in it first)
        const bay = s.area !== 'barn' && in0 && in1 && walks && farmBarnVerge(x0, z0) && ((ox < 3 && oz > 11.9) || (farmBarnVerge(ox, oz) && (side !== os || x0 > 3 !== ox > 3) && String(o.id) < String(s.id)));
        // (each before the other, as two that meet at the door bay: the one with the lower number)
        if (!first && !bay && !(farmBarnBefore(s, o) && !(walks && farmBarnBefore(o, s) && String(s.id) < String(o.id)))) continue;
        // (never round in a ring, each for the next)
        let q = o, ring = false; for (let i = 0; q && i < 40; i++) { if (q === s) { ring = true; break; } q = q.holdFor; }
        if (ring) continue;
        s.holdFor = o; return true;
      }
      return false;
    }
// May she leave her stall, for the feed or for the water (far: along the whole alley)? Not while another on her side is on her way, for the alley is one cow wide; not for
// the feed where one eats beside her, she would turn about against her, or while one is at the water, who comes back behind them; for the water only when nobody eats
function farmBarnAlleyFree(s, far) {
      const q = s.stall, z = farmBarnFeedZ(q.z); if (!farm2V.big) return true;
      return !farm2V.big.some(o => { if (o === s || o.dead || (o.stall ? o.stall.pen || o.stall.side !== q.side : !farmBarnWalks(o))) return false; return farmBarnWalks(o) || o.thirst || o.drinking || (o.feeding && (far || Math.min(Math.abs(farmBarnFeedZ(o.stall.z) - q.z), Math.abs(farmBarnFeedZ(o.stall.z) - z)) < FARM_BARN_TURN)); });
    }
const farmBarnFeedWay = (s, q) => { const a = q.side * FARM_BARN.alley, z = farmBarnFeedZ(q.z); return [farmBarnPt(a, q.z, true), farmBarnPt(a, z), farmBarnPt(q.side * farmBarnFeedX(s), z)]; };
// Over to the headlock nearest her stall, to stand there for him; a function that lets her go on (a calf, or one in a pen, stays where she is)
function farmBarnToFeed(s) {
      const q = s.stall, B = FARM_BARN; s.held = 0;
      if (q && !q.pen && !s.feeding) { s.path = farmBarnFeedWay(s, q); s.pi = 0; s.mode = 'walk'; s.feeding = s.errand = true; }
      return () => { s.t = Math.min(s.t, 5); };
    }
// There already as the game starts: standing in it, head to the wall
function farmBarnPut(s, a) {
      const q = s.stall = farmBarnSlot(s, a), p = farmInAt('barn', q.side * (q.pen ? q.x : FARM_BARN.stall), q.z);
      s.x = p.x; s.z = p.z; s.tx = p.x; s.tz = p.z; s.path.length = 0; s.pi = 0; s.mode = 'stand'; s.feeding = false;
      if (!q.pen) s.h = q.side * farmInFlip('barn') > 0 ? 0 : Math.PI;
    }
// What she does next in the barn: lies or stands in her stall, now and then out to the feed and back (true: she is seen to)
function farmBarnNext(s, night) {
      const q = s.stall, B = FARM_BARN;
      if (!q) { if (s.ref) farmBarnPut(s, s.ref); return true; }
      if (typeof farmLoft !== 'undefined' && farmLoft.quiet > Date.now() && !(s.feeding && !q.pen)) { s.mode = s.mode === 'lie' ? 'lie' : 'stand'; s.t = 4 + Math.random() * 4; return true; }   // (he works in there: js/farmbarnwork.js; one at the feed goes back to her stall)
      if (q.pen) { s.mode = Math.random() < (night ? 0.7 : 0.35) ? 'lie' : 'graze'; s.t = 20 + Math.random() * 40; return true; }
      if (s.feeding) { s.path = [farmBarnPt(q.side * (B.feed + 0.9), farmBarnFeedZ(q.z), true), farmBarnPt(q.side * (B.alley + 0.35), q.z, true), farmBarnPt(q.side * B.stall, q.z)]; s.pi = 0; s.mode = 'walk'; s.feeding = false; }
      else if (Math.random() < (night ? 0.12 : 0.4) && farmBarnAlleyFree(s)) { s.path = farmBarnFeedWay(s, q); s.pi = 0; s.mode = 'walk'; s.feeding = s.errand = true; }
      else { s.mode = Math.random() < (night ? 0.8 : 0.5) ? 'lie' : 'stand'; s.t = 25 + Math.random() * 50; }
      return true;
    }

// --- His hay and straw --------------------------------------------------------------------------------------------------
// Small squares, 90 x 46 x 36 cm, as many as he has: the hay up in the loft, the straw for bedding on pallets in the north bay and what is over in the
// loft. Rows from the north wall on, each row up to its full height, as far as he reaches, before the next one is begun
const FARM_BALES = {
  hay: [{ x: 3.9, z: -14.4, nx: 5, nz: 12, ny: 4, y: 3.456 }, { x: -8, z: -14.4, nx: 5, nz: 18, ny: 4, y: 3.456 }],
  straw: [{ x: -8.72, z: -14.35, nx: 4, nz: 8, ny: 4, y: 0.291 }, { x: -7.6, z: 3.2, nx: 4, nz: 8, ny: 4, y: 3.456 }],
  strawM3: 0.149   // (m3 a bale: the store counts bedding in m3)
};
// (hay.lift: taken off the wagon and not up yet)
function farmBaleStock() { const X = farm2State(); return { hay: Math.max(0, Math.floor((X.hay.square || 0) - (X.hay.lift || 0))), straw: Math.max(0, Math.floor(farmStock('bedding') / FARM_BALES.strawM3 + 1e-6)) }; }
// Rows of his straw in the north bay, from the wall on. (What is in his way there was made anew every 24 bales, a row has 16: with a row gone the old pile still held him off the next)
function farmStrawRows() { const S = FARM_BALES.straw[0]; return Math.min(S.nz, Math.ceil(farmBaleStock().straw / (S.nx * S.ny))); }
// Where the n bales lie: [x, y (their underside), z, turn], the barn's own metres
function farmBaleSpots(kind, n) {
      const out = [];
      for (const s of FARM_BALES[kind]) for (let b = 0; b < s.nz; b++) for (let l = 0; l < s.ny; l++) for (let a = 0; a < s.nx; a++) {
        if (out.length >= n) return out;
        const i = out.length, q = [s.x + 0.455 + a * 0.91, s.y + l * 0.355, s.z + 0.235 + b * 0.47, Math.sin(i * 12.9) * 0.02 + (i % 2) * Math.PI]; q.in = [s, a, l, b]; out.push(q);
      }
      return out;
    }
// Those of them that show: not the ones with others over them and on all four sides
function farmBalesSeen(spots) {
      const key = (s, a, l, b) => FARM_BALES.hay.concat(FARM_BALES.straw).indexOf(s) + '|' + a + '|' + l + '|' + b, H = new Set(spots.map(q => key(...q.in)));
      return spots.filter(q => { const [s, a, l, b] = q.in; return !(H.has(key(s, a, l + 1, b)) && H.has(key(s, a - 1, l, b)) && H.has(key(s, a + 1, l, b)) && H.has(key(s, a, l, b + 1)) && (b === 0 || H.has(key(s, a, l, b - 1)))); });
    }
function farmBalesBuild(sc) {
      const I = farmIn, n = farmBaleStock(), sig = n.hay + '|' + n.straw; if (!I.group || I.balesSig === sig) return;
      const G = I.bales || (I.bales = {}); I.balesSig = sig;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(FARM_U, FARM_U, FARM_U), up = new THREE.Vector3(0, 1, 0);
      for (const kind of ['hay', 'straw']) {
        const node = sc.children.find(o => o.name === 'stock__' + kind), spots = farmBalesSeen(farmBaleSpots(kind, n[kind])); if (!node) continue;
        (G[kind] || []).forEach(im => { if (im.parent) im.parent.remove(im); im.dispose(); }); G[kind] = [];
        if (!spots.length) continue;
        node.traverse(o => {
          if (!o.isMesh) return;
          const im = new THREE.InstancedMesh(o.geometry, farmGlbMat(o.material), spots.length); im.name = 'farmBales:' + kind; im.receiveShadow = true;
          spots.forEach(([x, y, z, turn], i) => { m.compose(p.set(x * FARM_U, y * FARM_U, z * FARM_U), q.setFromAxisAngle(up, turn), s).multiply(o.matrixWorld); im.setMatrixAt(i, m); });
          im.computeBoundingSphere(); I.group.add(im); G[kind].push(im);
        });
      }
    }

// The finished building in parts, each drawn only when it can be seen (tools/blender/farm/inkit.py outside() sorts the faces by the material's name):
//   the outside      what shows of it from the yard with its doors shut: one mesh a surface, every colour of the plain paint in one
//   ~h, "small"      brackets, bolts, handles: from FARM_IN.small metres on
//   ~i, "inner"      frame, loft, the boards' backs: with the inside only
//   the shade        plain boxes, never seen, that throw its shadow (the leaves throw their own)
//   the panes        dark glass while the inside is not drawn, clear while it is
const farmInTints = new Map(), farmInShadeMat = { m: null };
function farmTintMat(pool, key, name) {   // one white material a surface, in the pool of whoever asks: the house keeps its own (js/farmhouse.js says why)
      let m = pool.get(key); if (!m) { m = surfaceDress(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true }), key); m.name = name + ':' + key; m.userData.keepLook = true; pool.set(key, m); } return m;
    }
function farmTintPut(o, m, c) {
      const n = o.geometry.attributes.position.count, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = c.r; A[i * 3 + 1] = c.g; A[i * 3 + 2] = c.b; }
      o.geometry.setAttribute('color', new THREE.BufferAttribute(A, 3)); o.material = m;
    }
function farmInTint(o) {
      const key = o.material.userData.surfaceKey, S = key && SURFACES[key]; if (S && S.plain && !S.metal) farmTintPut(o, farmTintMat(farmInTints, key, 'farmTint'), o.material.color);
    }
function farmInPart(at, name, list) {
      const p = new THREE.Group(); p.name = name; p.userData.part = true; list.forEach(o => { for (const k of ['piece', 'glb', 'tag']) delete o.userData[k]; p.add(o); }); at.add(p); return p;
    }
function farmInSplit(g) {
      if (!g.userData.glb || g.userData.inner) return;
      const inner = g.userData.inner = [], small = g.userData.small = [], doors = Object.values(g.userData.doors || {});
      for (const at of [g, ...doors]) {
        const L = at.children.filter(o => o.isMesh), of = t => L.filter(o => o.userData.tag === t);
        const i = of('i'), h = of('h'); if (i.length) { inner.push(farmInPart(at, 'farmInside:frame', i)); } if (h.length) small.push(farmInPart(at, 'farmBarn:small', h));
        for (const o of L) { farmInTint(o); if (o.material.name === 'own.shade') { farmInShadeMat.m = farmInShadeMat.m || new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); o.material = farmInShadeMat.m; } }
        if (at === g) L.filter(o => o.material.name === 'own.glass').forEach(o => farmInPanes(g, o));
      }
      [...inner, ...small].forEach(farmJoin);
      doors.forEach(d => { d.children.forEach(o => { if (o.isMesh) { delete o.userData.piece; delete o.userData.glb; } }); farmJoin(d); });
    }
function farmInPanes(g, glass) {
      const P = g.userData.panes || (g.userData.panes = { glass: [], dark: [], k: 0, m: new THREE.MeshStandardMaterial({ color: 0x58625b, roughness: 0.3, metalness: 0, transparent: true, emissive: 0xffd9a0, emissiveIntensity: 0 }) }), dark = new THREE.Mesh(glass.geometry.clone(), P.m);
      dark.material.userData.keepLook = true; dark.name = 'farmBarn:panes'; glass.name = 'farmBarn:glass'; dark.position.copy(glass.position); dark.quaternion.copy(glass.quaternion); dark.scale.copy(glass.scale); dark.receiveShadow = true;
      for (const o of [glass, dark]) o.userData = { noShadow: true, castLocked: true }; g.remove(glass); g.add(dark, glass); P.glass.push(glass); P.dark.push(dark);
    }
// (fcamKeep: js/followcam.js fades what comes between him and the lens; one post between, and the whole frame of the barn, one mesh, went like a ghost)
// (hinges, tracks, trim, panes and the frame inside threw theirs into the walls' shadow, each one more draw)
function farmInShadows(g) {
      if (!g.userData.inner) return;
      g.traverse(o => { if (!o.isMesh) return; const shade = o.material === farmInShadeMat.m; o.castShadow = shade || Boolean(o.parent.userData.solidDoor); o.userData.castLocked = o.userData.fcamKeep = true; if (shade) { o.receiveShadow = false; o.name = 'farmBarn:shade'; o.userData.solidPass = 'only a shadow'; o.raycast = () => {}; if (typeof KeloVehicleShadowLayers === 'function') o.layers = new KeloVehicleShadowLayers(o); /* (in the shadow pass alone, js/vehiclebudget.js: drawn in the picture too, unseen, it was a draw and a shader of its own) */ } });
    }
// A building he and the camera are both far from, with nothing in it on the move, is looked after in every sixth picture only (its own step of time takes up to a tenth of a second
// at once, so nothing gets slower). Eight buildings, each asked in every picture: a third of what the yard cost beside the one of before
const farmInWhere = { x: NaN, z: NaN, of: null, at: null };
const FARM_FAR = { every: 6, eye: 4, he: 4 };   // (units from its place's edge, js/farmland.js farmPlacesNow)
function farmFar(key, C, moving) {
      C.farTurn = (C.farTurn || 0) + 1; if (moving || !C.t || C.farTurn % FARM_FAR.every === 0 || !state.botPos || state.riding) return false;
      const L = farmPlacesNow(), b = L && L.find(q => q.key === key); if (!b) return false;
      const far = (p, d) => Math.max(Math.abs(p.x - b.x) - b.hw, Math.abs(p.z - b.z) - b.hd) > d; return far(camera.position, FARM_FAR.eye) && far(state.botPos, FARM_FAR.he);
    }
// Shown or not; hidden it is still in his way (js/solid.js)
// (rest: hidden, and he is not by its building: nothing in there moves and nobody asks after it, js/matrixfast.js need not go through it in every picture)
// Small parts of a hut that are the only ones of their surface in the picture (a dial, a nipple's water, a copper elbow): each new surface costs a picture as much as
// a whole wall, and through a half metre window nothing is made out of them from FARM_ODD metres off. `list`: the parts, `out`: how far the lens is from its walls
const FARM_ODD = 5;
function farmInOdd(list, out) { if (!list) return; const on = out < FARM_ODD; for (const o of list) { const lit = o.material.emissiveIntensity > 0 && o.material.emissive.getHex() !== 0, v = on || (lit && /^own\.lens/.test(o.material.name)); if (o.visible !== v) { o.visible = v; o.userData.solidKept = !v; } } }
function farmInShow(o, on) {
      if (!o) return; if (o.visible !== on || o.userData.solidKept === on) { o.visible = on; o.userData.solidKept = !on; }
      if (on) { o.userData.rest = false; return; } if (o.userData.restAt === undefined && o.parent) { const e = o.matrixWorld.elements; if (e[12] || e[14]) o.userData.restAt = farmPlaceAt(e[12], e[14]); }
      const at = o.userData.restAt, p = state.botPos, W = farmInWhere; if (p && (W.x !== p.x || W.z !== p.z || W.of !== farmPlacesNow())) { W.x = p.x; W.z = p.z; W.of = farmPlacesNow(); W.at = farmPlaceAt(p.x, p.z); } o.userData.rest = Boolean(at && p) && W.at !== at;
    }

// --- Drawn only when it can be seen ---------------------------------------------------------------------------------
function farmInBuild() {
      const b = farmState().buildings.barn, shell = farmBuildingMeshes.barn;
      if (!shell || !shell.userData.glb || !b || b.stage !== 'done') { if (farmIn.group) { if (farmIn.group.parent) farmIn.group.parent.remove(farmIn.group); farmIn.group = null; } return; }
      const sc = farmGlbLoad('barnIn'); if (!sc) return;
      if (farmIn.group && farmIn.group.parent === farmGroup) { if (farmIn.group.visible) farmBalesBuild(sc); return; }
      const g = farmBuildingFromGlb('barnIn', sc); g.name = 'farmInside:barn'; g.position.copy(shell.position); g.rotation.copy(shell.rotation);
      g.traverse(o => { if (o.isMesh) { delete o.userData.piece; delete o.userData.glb; o.castShadow = false; if (/^own\.lens/.test(o.material.name)) { farmIn.lens = o.material; o.material.emissive.setHex(0xffe2b0); } } });
      delete g.userData.stages; farmJoin(g); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.castLocked = o.userData.fcamKeep = true; } }); farmGroup.add(g); farmIn.group = g; farmIn.balesSig = null; farmBalesBuild(sc);
    }
const farmInTmp = { a: { x: 0, z: 0 }, near: { n: false, s: false, pen0: false, pen1: false, hurry: false } };
function farmInsideFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return;
      const shell = farmBuildingMeshes.barn; if (!shell || !shell.userData.glb) return;
      { const D = farmIn.doors; if (farmFar('barn', farmIn, (D.n > 0 && D.n < 1) || (D.s > 0 && D.s < 1) || (D.pen0 > 0 && D.pen0 < 1) || (D.pen1 > 0 && D.pen1 < 1))) return; }
      const I = farmIn, dt = Math.min(0.1, Math.max(0, (now - (I.t || now)) / 1000)), L = farmInTmp.a, near = farmInTmp.near; I.t = now;
      farmInLocal('barn', camera.position, L);
      const out = Math.hypot(Math.max(0, Math.abs(L.x) - 9), Math.max(0, Math.abs(L.z) - 15)), low = camera.position.y - shell.position.y < 10 * FARM_U, inside = out === 0 && low;
      if (out < FARM_IN.load && (inside || !I.group || (I.round || 0) % 8 === 0)) farmInBuild();
      if (typeof snowDry !== 'undefined') { const b = shell.position; snowDry.at.value.copy(b); snowDry.size.value.set(9 * FARM_U, FARM_IN.ridge * FARM_U, 15 * FARM_U); }   // (to the top of the roof's sheet, as the model has it: a hand lower, flakes hung under it)
      // (the insides are there now, or his straw is more or less: his way round them too)
      // (asked every eighth frame: counting his straw in each was a third of what this costs while nobody is near)
      if (!I.solidSig || (I.round = (I.round || 0) + 1) % 8 === 0) {
        const known = [Boolean(farmBarnSolidsHave('barnIn')), Boolean(farmBarnSolidsHave('stalls')), (farmState().buildings.stalls || {}).stage, farmStrawRows()].join(); if (I.solidSig !== known) { I.solidSig = known; farmBuildingObstacles(); }
      }
      // the doors: for whoever comes to one, him, an animal, or somebody looking round
      near.n = near.s = near.pen0 = near.pen1 = near.hurry = false;
      const ask = (x, z) => { const D = FARM_IN.doorAt; if (Math.abs(x) < 3 && Math.abs(z - 15) < D) near.s = true; if (Math.abs(x) < 3 && Math.abs(z + 15) < D) near.n = true; };
      if (low && out < 6) ask(L.x, L.z);
      if (state.botPos) { farmInLocal('barn', state.botPos, L); if (Math.abs(L.x) < 5 && Math.abs(L.z) < 19.2) ask(L.x, L.z);
        // (on his way out or in: twelve metres off already, and pushed twice as fast; at his quickest walk he brushed its edge)
        if (Math.abs(L.x) < 8 && Math.abs(L.z) < 27 && state.targetPos) { const zz = L.z, xx = L.x; farmInLocal('barn', state.targetPos, L); if (zz > 5 && (zz - 15) * (L.z - 15) < 0 && Math.abs(L.z) < 60) near.s = near.hurry = true; if (zz < -5 && (zz + 15) * (L.z + 15) < 0) near.n = near.hurry = true; L.x = xx; L.z = zz; }
        // (a pen's gate: on his way into it or out of it)
        farmInLocal('barn', state.botPos, L); const inPen = q => (q.z < -0.1 && q.z > (q.x < 0 ? -7.5 : -3.75) && Math.abs(q.x) > 2.4 && Math.abs(q.x) < 8.8 ? (q.x < 0 ? 'pen0' : 'pen1') : null), here = inPen(L); let to = null;
        if (Math.abs(L.x) < 9 && Math.abs(L.z) < 15 && state.targetPos) { farmInLocal('barn', state.targetPos, L); to = inPen(L); }
        if (here !== to) { if (here) near[here] = true; if (to) near[to] = true; }
        // (and not shut on him while he stands where it swings, into the pen)
        farmInLocal('barn', state.botPos, L); if ((here || to) && Math.abs(L.x) > 1.6 && Math.hypot(Math.abs(L.x) - 2.55, L.z + 0.12) < 4) near[L.x < 0 ? 'pen0' : 'pen1'] = true; }
      if (farm2V.big) for (const s of farm2V.big) if (s.path.length > s.pi) { farmInLocal('barn', s, L); ask(L.x, L.z); if (s.stall || s.area !== 'barn') { if (L.z > -4.6 && L.z < 0.7 && Math.abs(L.x) < 7.2) near[L.x < 0 ? 'pen0' : 'pen1'] = true; } }
      farmInLocal('barn', camera.position, L);
      let open = false;
      const D = I.doors, dr = shell.userData.doors || {}, st = farmBuildingMeshes.stalls, pens = st && st.userData.doors || {};
      for (const k of ['n', 's']) {
        const step = FARM_IN.doorSpeed * (near.hurry && near[k] ? 2 : 1) / FARM_IN.leaf * dt; D[k] = Math.max(0, Math.min(1, D[k] + (near[k] ? step : -step)));
        if (dr[k]) dr[k].position.x = D[k] * FARM_IN.leaf * FARM_U; if (D[k] > 0.01) open = true;
      }
      for (const k of ['pen0', 'pen1']) if (pens[k]) {
        // (hung on its post: turned about the hinge at x 2.55, z -0.12, out into the feed alley's width)
        const step = FARM_IN.swingSpeed / FARM_IN.swing * dt, s = k === 'pen0' ? -1 : 1; D[k] = Math.max(0, Math.min(1, D[k] + (near[k] ? step : -step)));
        const a = -s * D[k] * FARM_IN.swing, hx = s * 2.55 * FARM_U, hz = -0.12 * FARM_U, c = Math.cos(a), n = Math.sin(a); pens[k].rotation.y = a; pens[k].position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz));
      }
      // (drawn for a camera in there, or one that stands before an open door: from the side or behind a shut one there is nothing of it to see)
      const show = I.drawn = inside || (out < FARM_IN.seeOpen && ((D.s > 0 && L.z > 14.9) || (D.n > 0 && L.z < -14.9)));
      farmInShow(I.group, show); (shell.userData.inner || []).forEach(o => farmInShow(o, show)); (shell.userData.small || []).forEach(o => farmInShow(o, out < FARM_IN.small));
      if (st && st.userData.glb && (farmState().buildings.stalls || {}).stage === 'done') { farmInShow(st, show); if (!st.userData.kept && st.userData.joined) { st.userData.kept = true; st.traverse(o => { if (o.isMesh && o.userData.joinedParts) o.userData.fcamKeep = true; }); } }
      // the lamps: on while somebody is in there, and from dusk while the doors are open or he is by
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, on = Boolean(I.group) && (inside || farmInHe() || (show && (open || dark > 0.25)));
      if (!I.lamp) {
        if (!on) { farmInGlass(shell, show, dt, 0); return; }
        const B = FARM_BARN_LAMP; I.lamp = new THREE.PointLight(B.colour, 0, B.distance * FARM_U, B.decay); I.lamp.visible = false; scene.add(I.lamp);
      }
      I.k = Math.max(0, Math.min(1, I.k + (on ? dt : -dt) / FARM_BARN_LAMP.up)); I.lamp.visible = on || I.k > 0;
      if (I.lens) I.lens.emissiveIntensity = 2.2 * I.k;
      farmInGlass(shell, show, dt, I.k);
      if (!I.lamp.visible) return;
      farmInLocal('barn', camera.position, L); const p = farmInAt('barn', 0, Math.max(-9, Math.min(9, L.z)));
      I.lamp.position.set(p.x, shell.position.y + FARM_BARN_LAMP.y * FARM_U, p.z); I.lamp.intensity = FARM_BARN_LAMP.intensity * I.k * (3 - 2 * I.k) * I.k;
    }
// The panes: dark while nothing is drawn behind them, clear within a third of a second when it is; lit from behind while its lamp is on
function farmInGlass(shell, show, dt, lamp) {
      const P = shell.userData.panes; if (!P) return;
      P.k = Math.max(0, Math.min(1, P.k + (show ? dt : -dt) / 0.35)); P.m.opacity = 1 - P.k; P.m.emissiveIntensity = 0.5 * lamp; for (const o of P.dark) o.visible = P.k < 1; for (const o of P.glass) o.visible = P.k > 0;
    }
// The barn as a room for js/roomsight.js: with the lens in there, what stands outside is drawn only where a window or an open door shows it. The windows are where
// the model's panes are, the doors as large as their leaves. (Its sides count as wall up to the ridge: whoever looks out over the eaves looks through the roof first)
function farmInUnderRoof(x, y, z) { const dx = Math.abs(x) / 9; return dx < 0.99 && Math.abs(z) < 14.85 && y > 0 && y < FARM_IN.ridge * Math.min(1 - 0.2434 * dx, 1.2253 - 0.6897 * dx) - 0.35; }   // (metres, the barn's own)
function farmInSight() {
      const g = farmBuildingMeshes.barn, P = g && g.userData.panes, D = g && g.userData.doors; if (!P || !P.glass.length || !D || !D.n || !D.s) return null;
      g.updateWorldMatrix(true, true);
      const U = FARM_U, c = g.position, y0 = c.y - 0.3 * U, y1 = c.y + 9.9 * U, box = { x0: c.x - 9 * U, x1: c.x + 9 * U, z0: c.z - 15 * U, z1: c.z + 15 * U, y0, y1 }, wins = [];
      // (the panes of one window lie within a hand's breadth of each other)
      const v = new THREE.Vector3(), near = (a, b) => a[0] - 0.2 < b[1] && b[0] - 0.2 < a[1] && a[2] - 0.2 < b[3] && b[2] - 0.2 < a[3] && a[4] - 0.2 < b[5] && b[4] - 0.2 < a[5];
      for (const o of P.glass) {
        const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
        for (let i = 0; i < n; i += 3) {
          let q = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); [v.x, v.y, v.z].forEach((w, a) => { q[a * 2] = Math.min(q[a * 2], w); q[a * 2 + 1] = Math.max(q[a * 2 + 1], w); }); }
          for (let k = wins.length - 1; k >= 0; k--) if (near(wins[k], q)) { const w = wins.splice(k, 1)[0]; q = q.map((e, a) => (a % 2 ? Math.max(e, w[a]) : Math.min(e, w[a]))); k = wins.length; }
          wins.push(q);
        }
      }
      const walls = [['x', box.z0, box.x0, box.x1], ['x', box.z1, box.x0, box.x1], ['z', box.x0, box.z0, box.z1], ['z', box.x1, box.z0, box.z1]].map(w => ({ axis: w[0], at: w[1], a: w[2], b: w[3], y0, y1, holes: [] }));
      for (const w of wins) {
        const x = (w[0] + w[1]) / 2, z = (w[4] + w[5]) / 2, side = w[1] - w[0] < w[5] - w[4], W = side ? walls[x < c.x ? 2 : 3] : walls[z < c.z ? 0 : 1];
        if (Math.abs((side ? x : z) - W.at) > 0.6) return null;   // (glass where no wall is: not this model)
        W.holes.push(side ? [w[4], w[5], w[2], w[3]] : [w[0], w[1], w[2], w[3]]);
      }
      const leaf = new THREE.Box3();
      for (const k of ['n', 's']) {
        leaf.setFromObject(D[k]); if (leaf.isEmpty()) return null;
        const moved = D[k].position.x * farmInFlip('barn'), h = [leaf.min.x - moved, leaf.max.x - moved, y0, leaf.max.y]; h.shut = () => farmIn.doors[k] === 0; walls[(leaf.min.z + leaf.max.z) / 2 < c.z ? 0 : 1].holes.push(h);
      }
      const at = { x: 0, z: 0 };
      return { box, walls, wins: wins.length, ok: () => { farmInLocal('barn', camera.position, at); return farmBuildingMeshes.barn === g && g.visible && g.userData.panes === P && farmInUnderRoof(at.x, (camera.position.y - g.position.y) / U, at.z); } };
    }
const farmInHeAt = { x: 0, z: 0 };
function farmInHe() { if (!state.botPos) return false; const p = farmInLocal('barn', state.botPos, farmInHeAt); return Math.abs(p.x) < 9 && Math.abs(p.z) < 15; }
// One of the herd behind its walls while nothing in there is drawn (he among them: she is moved all the same, his hands may be on her)
function farmInHides(s) { return farmIn.drawn === false && Boolean(farmBuildingMeshes.barn && farmBuildingMeshes.barn.userData.panes) && farmBarnInside(s) && !farmInHe(); }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmInsideFrame);
