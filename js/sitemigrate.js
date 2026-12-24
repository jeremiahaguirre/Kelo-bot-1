// Kelo-bot-1 — js/sitemigrate.js
// Map 2026: the one-time move of an older save onto the new map (SITE, js/sitedata.js). It runs once
// per save, after the save has loaded (loadPersistentBrainState, js/agent.js); a stamp on its own key
// (SITE_MIGRATE_KEY) plus state.siteVersion mean a second load never runs it again.
//
// The owner's keep/reset list (2026-12-01):
//   Kept: money and sales, inventory, tools, belongings, toys, Storehouse shelves, designs, skins, diary,
//   memories, skills, know-how, goals, vehicles, set-up machines, Museum, settings. The town, the campus
//   and the north yard did not move, so everything in and around them stays exactly where it is.
//   Build stages are kept, never reset and never upgraded:
//     - the runway job and its edits: their geometry moves onto the new 800 m field (same fractions along
//       it, so the same sections are done), the step and section unchanged;
//     - staged road jobs (roadwork tasks) and the roads they finished (worldEdits with pro): kept as they are;
//     - the farm: its site moves to the candidate with the same id (SITE.farmSites) at the new site's
//       own level, everything on it (buildings, fields, animals, stores, stage) unchanged; vehicles
//       parked on it move with it;
//     - the plants (state.batchPlant, state.asphaltPlant): what is set up and stocked is unchanged
//       (the plants stand on their new site, js/plants.js).
//   Reset (tied to the old ground): landscaping edits (digs, fills, hills, plantings, chops, his free-form
//   roads and paths), concrete pours, filled-in lake, dig sites, and his position (he wakes at home).

const SITE_MIGRATE_KEY = 'kelo1_map2026_v1';

// Has this save been moved onto the 2026 map? (the stamp, or the version in the save itself)
function siteMigrated() {
      if ((Number(state.siteVersion) || 0) >= SITE.version) return true;
      try { return Boolean(keloStore.getItem(SITE_MIGRATE_KEY)); } catch (e) { return false; }
    }

// Run once after a save loads. A brand-new world (no save) is already on the new map: just stamp it.
function siteMigrateOnce(hadSave) {
      if (siteMigrated()) { state.siteVersion = SITE.version; return null; }
      const report = hadSave ? siteMigrate() : { fresh: true };
      state.siteVersion = SITE.version;
      try { keloStore.setItem(SITE_MIGRATE_KEY, String(Date.now())); } catch (e) {}
      if (hadSave && typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow();
      return report;
    }

// The old runway field (2,000 m, task 7b) -> the new one: the same fraction along it
const SITE_OLD_RUNWAY = { maxZ: -172, minZ: -3372 };
function siteRunwayZ(z) {
      const O = SITE_OLD_RUNWAY, N = RUNWAY_FIELD;
      if (!Number.isFinite(z) || z > O.maxZ) return z;
      const f = Math.min(1, (O.maxZ - z) / (O.maxZ - O.minZ));
      return Math.round((N.maxZ - f * (N.maxZ - N.minZ)) * 10) / 10;
    }

function siteMigrate() {
      const r = { kept: {}, reset: {}, moved: {} };
      // --- Build stages: the runway ---------------------------------------------------------------
      const tasks = state.agenda && Array.isArray(state.agenda.tasks) ? state.agenda.tasks : [];
      tasks.forEach(t => {
        if (!t || t.kind !== 'roadwork' || !t.data || !t.data.runway) return;
        ['z', 'toZ'].forEach(k => { if (Number.isFinite(t.data[k])) t.data[k] = siteRunwayZ(t.data[k]); });
        if (typeof runwayStripGeometry === 'function') {
          const g = runwayStripGeometry();
          Object.assign(t.data, { x: g.x, z: g.z, toX: g.toX, toZ: g.toZ, width: g.width });
        }
        r.moved.runwayJob = { step: t.step, sec: t.data.sec };
      });
      // --- Map edits: keep what staged jobs built or are building, reset the landscaping ------------
      const jobEdits = new Set(tasks.filter(t => t && t.kind === 'roadwork' && t.data && t.data.editId).map(t => t.data.editId));
      const edits = Array.isArray(state.worldEdits) ? state.worldEdits : [];
      const keep = edits.filter(e => e && (e.pro || e.runway || jobEdits.has(e.id)));
      keep.forEach(e => {
        if (!e.runway) return;
        // (the runway's own edit gets the same strip as its job: the new field's, at the same fractions)
        if (typeof runwayStripGeometry === 'function') { const g = runwayStripGeometry(); Object.assign(e, { x: g.x, z: g.z, toX: g.toX, toZ: g.toZ, width: g.width }); }
        else ['z', 'toZ'].forEach(k => { if (Number.isFinite(e[k])) e[k] = siteRunwayZ(e[k]); });
        r.moved.runwayEdit = { prog: e.prog, stage: e.stage, surface: e.surface };
      });
      r.kept.jobEdits = keep.length;
      r.reset.landscaping = edits.length - keep.length;
      state.worldEdits = keep;
      [['concretePours', []], ['landFills', []], ['digSites', []], ['plantings', []]].forEach(([k, v]) => {
        if (Array.isArray(state[k])) { r.reset[k] = state[k].length; state[k] = v; }
      });
      // --- The farm: its site moves to the new candidate with the same id ------------------------------
      const F = state.farm;
      if (F && F.site && Number.isFinite(F.site.minX)) {
        const old = { ...F.site };
        const R = SITE.farmSites.find(c => c.id === old.id) || SITE.farmSites[0];
        const dx = R.minX - old.minX, dz = R.maxZ - old.maxZ;   // (south fences meet: farm-local metres run from there)
        // its level: what the survey gives on the new ground (without the old grading applied)
        F.site = null;
        const y = typeof farmSurveySite === 'function' ? farmSurveySite(R).y : old.y;
        F.site = { ...old, ...R, y };
        (state.vehicles || []).forEach(v => {
          if (v && v.x > old.minX - 4 && v.x < old.maxX + 4 && v.z > old.minZ - 4 && v.z < old.maxZ + 4) { v.x += dx; v.z += dz; }
        });
        r.moved.farm = { from: old.id, to: R.id, dx, dz, y, buildings: Object.keys(F.buildings || {}).length, fields: (F.fields || []).length };
      }
      // --- Vehicles left where the new sites now stand, and Kelo-1 himself -----------------------------
      if (typeof plantSiteMoveTrucks === 'function') try { plantSiteMoveTrucks(); } catch (e) {}
      // a helicopter (or any aircraft but a balloon) parked on the old helipad by the campus moves to the new one
      (state.vehicles || []).forEach(v => {
        const type = v && typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
        if (type && type.mode === 'air' && !/balloon/i.test(v.name) && Math.hypot(v.x - 38.5, v.z + 2.0) < 6) { v.x = SITE.helipad.x; v.z = SITE.helipad.z; r.moved.helicopter = true; }
      });
      if (typeof reparkOldVehicles === 'function') try { reparkOldVehicles(); } catch (e) {}
      (state.vehicles || []).forEach(v => {
        if (!v || !Number.isFinite(v.x)) return;
        if ((onReservedSite(v.x, v.z, 2) || onRailCorridor(v.x, v.z, 2)) && typeof parkingSlotsFor === 'function' && typeof vehicleTypeFor === 'function') {
          const type = vehicleTypeFor(v.name), slots = type ? parkingSlotsFor(type, v.name) : null;
          if (slots && slots.length) { [v.x, v.z] = slots[0]; r.moved.vehicles = (r.moved.vehicles || 0) + 1; }
        }
      });
      const home = { x: MAP_LAYOUT.house.x, z: MAP_LAYOUT.house.z + 5.5 };   // (in front of his house)
      state.botPos = { x: home.x, z: home.z };
      state.targetPos = { ...state.botPos };
      return r;
    }

// --- The farm comes down from the mountain (BUG-265) -------------------------------------------------------
// Jeremiah, 2026-12-23: "The whole farm should be on flat meadow", and of the farms already up there: "Move it to the
// meadow". A farm on the north-east benchland (site id 'west') moves to the east meadows while the save loads, before
// anything is drawn: the same farm, metre for metre (farmWestToEast, js/farmland.js), as far built and grown as it was.
// The site's own id is the stamp: a farm in the east is left alone. All of it is worked out first and put in place at the
// end; if anything goes wrong the save is as it was, the farm still up there, and the next load tries again.
function farmMigrateSave() {
      const F = state.farm, up = Boolean(F && F.site && F.site.id === 'west' && Number.isFinite(F.site.minX));
      const r = up ? farmToMeadow() : F && F.site && F.site.id === 'east' ? farmLeftovers() : null;
      if (r && typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow();
      return r;
    }
// A farm that is down here already: foundations left behind, and a compact tractor saved in an old bay of its own: inside the grain bin,
// or by the hens' run, where it had no room to get in (2026-12-23)
function farmLeftovers() {
      const pours = farmPoursDown(), v = farmMachineOf('compact'), stuck = Boolean(v && v.id !== state.riding && [farmOldCompactBay(), farmWorld(48, 96.2)].some(o => Math.hypot(v.x - o.x, v.z - o.z) < 1.5));
      if (stuck) { const p = farmWorld(...FARM2_COMPACT_BAY); v.x = p.x; v.z = p.z; v.rotY = 0; }
      const old = (state.vehicles || []).filter(q => q && Number.isFinite(q.x) && q.id !== state.riding && !(typeof llRec === 'function' && llRec(q)) && farmInOldBay(q) && Math.hypot(farmBay(q.kind)[0] - q.x, farmBay(q.kind)[1] - q.z) > 0.8);
      old.forEach(q => { const b = farmBay(q.kind); q.x = b[0]; q.z = b[1]; q.rotY = b[2]; });
      return pours || stuck || old.length ? { pours, stuck, bays: old.length } : null;
    }
function farmOldCompactBay() { const r = farmBuildingRect('hayshed'), s = farmSite().id === 'west' ? -1 : 1; return { x: r.x + s * (r.hw + 3.5 * FARM_U), z: r.z + r.hd - 1.5 * FARM_U }; }
const farmMoveRound = n => Math.round(n * 1000) / 1000;
// The foundations he poured for it: { x, z } to { toX, toZ }, turned with the farm. They are saved under a key of their own,
// so a page closed between the two writes can leave them behind: looked at on every load
function farmPoursDown() {
      const W = FARM_SITE_CANDIDATES.find(s => s.id === 'west');
      const L = (state.concretePours || []).filter(p => p && /^farm:/.test(p.forBuild || '') && siteInBox(W, p.x, p.z, 2));
      L.forEach(p => {
        const a = farmWestToEast({ x: p.x, z: p.z }), b = farmWestToEast({ x: p.toX, z: p.toZ }), turn = a.x > b.x;
        p.x = farmMoveRound(turn ? b.x : a.x); p.z = farmMoveRound(turn ? b.z : a.z); p.toX = farmMoveRound(turn ? a.x : b.x); p.toZ = farmMoveRound(turn ? a.z : b.z);
      });
      return L.length;
    }
// What a move changes, kept so it can be put back whole
function farmMoveKeep() {
      const own = v => JSON.stringify([v.x, v.z, v.rotY, v.broken, v.llHaul]);
      const kept = { farm: JSON.stringify(state.farm), pours: JSON.stringify(state.concretePours || []), wreck: JSON.stringify(state.balloonWreck || null), vehicles: (state.vehicles || []).map(v => [v, own(v)]),
        me: JSON.stringify([state.botPos, state.targetPos, state.botRotY, state.botAltitudeY, state.speechBubble]) };
      return () => {
        state.farm = JSON.parse(kept.farm); state.concretePours = JSON.parse(kept.pours); state.balloonWreck = JSON.parse(kept.wreck);
        kept.vehicles.forEach(([v, s]) => { const q = JSON.parse(s); ['x', 'z', 'rotY', 'broken', 'llHaul'].forEach((k, i) => { if (q[i] === null || q[i] === undefined) delete v[k]; else v[k] = q[i]; }); });
        [state.botPos, state.targetPos, state.botRotY, state.botAltitudeY, state.speechBubble] = JSON.parse(kept.me);
      };
    }

function farmToMeadow() {
      const back = farmMoveKeep();
      try {
        const F = farmState(), W = { ...F.site }, E = SITE.farmSites.find(s => s.id === 'east'), r = { vehicles: [], away: [] };
        // --- While it is still up there: what belongs to it, and beside which building each thing stands
        const rects = () => Object.keys(FARM_BUILDINGS).filter(k => !FARM_BUILDINGS[k].inside).map(k => ({ key: k, ...farmBuildingRect(k) }));
        const there = rects(), all = (state.vehicles || []).filter(v => v && Number.isFinite(v.x) && Number.isFinite(v.z));
        // (the site with its banks, and its lane from where that leaves Helipad Lane)
        const onLane = p => { const l = farmLaneProbe(p.x, p.z); return l.d < 10 && l.s > 25; };
        const onIt = p => Boolean(p) && (farmInSite(p.x, p.z, FARM_BLEND) || onLane(p)), stood = new Map(all.filter(onIt).map(v => [v.id, { x: v.x, z: v.z, rotY: v.rotY || 0 }]));
        const he = onIt(state.botPos), heFrom = { ...state.botPos }, wreckUp = Boolean(state.balloonWreck && !state.balloonWreck.gathered && onIt(state.balloonWreck));
        // (a farm machine in its own bay: which one, to stand in the same one down there)
        const baysOf = v => { const t = vehicleTypeFor(v.name), L = t && FARM_VEHICLE_KINDS.has(t.kind) ? parkingSlotsFor(t, v.name) : []; return L.map(q => ({ x: q[0], z: q[1], rotY: q[2] || 0 })); };
        const bays = new Map(all.map(v => [v.id, baysOf(v).findIndex(b => Math.hypot(b.x - v.x, b.z - v.z) < 4)]));
        { const v = farmMachineOf('compact'), o = farmOldCompactBay(); if (v && Math.hypot(v.x - o.x, v.z - o.z) < 1.5) bays.set(v.id, 0); }   // (in the grain bin, where its bay was)
        all.forEach(v => { if (farmInOldBay(v)) bays.set(v.id, 0); });   // (and in one of the four on the apron)
        const inYard = p => siteInBox(W, p.x, p.z, 0);
        // --- The land, the fields, the animals, the foundations
        F.site = null;
        const y = farmSurveySite(E).y;
        F.site = { ...W, ...E, y };
        const X = F.mixed && typeof F.mixed === 'object' ? F.mixed : {}, plots = [...F.fields, ...(Array.isArray(X.plots) ? X.plots : []), X.orchardField].filter(f => f && Number.isFinite(f.x0));
        plots.forEach(f => {
          const a = farmWestToEast({ x: f.x0, z: f.z0 }), b = farmWestToEast({ x: f.x1, z: f.z1 });
          Object.assign(f, { x0: farmMoveRound(Math.min(a.x, b.x)), x1: farmMoveRound(Math.max(a.x, b.x)), z0: farmMoveRound(Math.min(a.z, b.z)), z1: farmMoveRound(Math.max(a.z, b.z)) });
          if (f.op && Number.isFinite(f.op.dir)) f.op.dir = -f.op.dir;   // (a strip he was in the middle of runs the other way now)
        });
        (Array.isArray(X.herd) ? X.herd : []).forEach(a => { if (a && Number.isFinite(a.x) && Number.isFinite(a.z)) { const q = farmWestToEast(a); a.x = Math.round(q.x * 10) / 10; a.z = Math.round(q.z * 10) / 10; } });
        r.pours = farmPoursDown();
        // --- What stood on the meadow gives way: home to its own place (only once the land there is worked; before that he
        // drives it home himself, farmStrayHome)
        const here = rects(), worked = ['cleared', 'graded', 'drained', 'fenced', 'lane'].some(k => F.land[k] > 0), set = new Set();
        const room = v => parkRoomBox(parkRoomOf(v.kind, v), v.x, v.z, v.rotY || 0);
        // Is there room for him (r) or a vehicle there: not in a building, a fence, an implement or another vehicle, not in the way in?
        // `old` names what it stood in up there too (the machine shed's bays)
        const pens = FARM2_LAYOUT.plots.concat([FARM2_LAYOUT.orchard, FARM2_LAYOUT.pasture, FARM2_LAYOUT.pen, FARM2_LAYOUT.run]).map(L => { const q = farm2RectWorld(L); return { x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, hw: (q.x1 - q.x0) / 2, hd: (q.z1 - q.z0) / 2 }; });
        const inBox = (b, q, pad) => vsInto(b, { x: q.x, z: q.z, ux: 1, uz: 0, hl: q.hw, hw: q.hd }, pad) > 0;
        const tools = Object.keys(FARM_IMPLEMENTS).filter(k => F.owned[k] && FARM_IMPLEMENTS[k] && !/mill/.test(k) && !(F.hitch && F.hitch.impl === k)).map(farmImplParkSpot);
        const roomAt = (b, old, ids, strict, gap = 0.6) => {
          if (here.some(q => !old.includes(q.key) && inBox(b, q, ids.length ? 0.4 : 0.2))) return false;
          if (all.some(o => !ids.includes(o.id) && vsInto(b, room(o), gap) > 0)) return false;
          if (!strict) return true;
          const S = F.site, ex = Math.abs(b.ux) * b.hl + Math.abs(b.uz) * b.hw, ez = Math.abs(b.uz) * b.hl + Math.abs(b.ux) * b.hw, m = 5 * FARM_U, g = farmGatePoint();
          if (b.x - ex < S.minX + m || b.x + ex > S.maxX - m || b.z - ez < S.minZ + m || b.z + ez > S.maxZ - m) return false;
          // (not on the way in from the gate, the field road or a crop)
          if (b.z + ez > g.z - 4 && b.z - ez < g.z + 4) return false;
          return farmLocalOf(b.x + ex, b.z).xm < FARM_FIELD_ROAD_XM - 3 && !pens.some(q => inBox(b, q, 1)) && !tools.some(t => inBox(b, { x: t.x, z: t.z, hw: 3, hd: 4.5 }, 0.4));
        };
        // The places to try for something that stood at `p`: the same place in the farm; the same side of the building it stood beside,
        // which faced the other way up there (first of all for him: he was at its door); and for what stood out on the lane or finds no room there, the nearest free place in the yard
        const turnedBy = q => q.key !== 'dryer' && q.key !== 'shed';
        const places = (p, atDoor) => {
          const L = [], old = there.filter(q => Math.abs(p.x - q.x) < q.hw && Math.abs(p.z - q.z) < q.hd).map(q => q.key), m = farmWestToEast({ x: p.x, z: p.z, rotY: p.rotY });
          if (inYard(p)) {
            const by = there.filter(turnedBy).map(q => ({ q, d: Math.hypot(Math.max(0, Math.abs(p.x - q.x) - q.hw), Math.max(0, Math.abs(p.z - q.z) - q.hd)) })).sort((a, b) => a.d - b.d)[0];
            if (by && by.d < 3) { const n = here.find(q => q.key === by.q.key); L.push({ x: n.x + by.q.x - p.x, z: n.z + by.q.z - p.z, rotY: Math.atan2(Math.sin(p.rotY + Math.PI), Math.cos(p.rotY + Math.PI)), old }); }
            L.splice(atDoor ? L.length : 0, 0, { ...m, old });
          }
          const c = inYard(p) ? m : { ...farmWorld(12, 18), rotY: 0 };
          for (let d = 2; d < 130; d += 2) for (let i = 0; i < 16; i++) L.push({ x: c.x + Math.cos(i * Math.PI / 8) * d, z: c.z + Math.sin(i * Math.PI / 8) * d, rotY: c.rotY, old: [], strict: true });
          return L;
        };
        const goHome = (v, bay) => { Object.assign(v, { x: bay.x, z: bay.z, rotY: bay.rotY }); set.add(v.id); r.away.push([v.name, bay.x, bay.z]); };
        // One thing with all that hangs on it (a trailer, what is on a deck), as one: turned about its first
        const put = (v, ids, from) => {
          const L = ids.map(id => all.find(o => o.id === id)).filter(Boolean), at = q => L.map(o => {
            const s = from(o), t = q.rotY - (from(v).rotY || 0), dx = s.x - from(v).x, dz = s.z - from(v).z;
            return { o, x: q.x + dx * Math.cos(t) + dz * Math.sin(t), z: q.z - dx * Math.sin(t) + dz * Math.cos(t), rotY: Math.atan2(Math.sin(s.rotY + t), Math.cos(s.rotY + t)) };
          });
          const box = s => parkRoomBox(parkRoomOf(s.o.kind, s.o), s.x, s.z, s.rotY);
          const own = bays.get(v.id) >= 0 && ids.length === 1 ? [{ ...baysOf(v)[bays.get(v.id)], old: [], gap: PARK_GAP }] : [];
          const q = own.concat(places(from(v))).find(c => at(c).every(s => roomAt(box(s), c.old, ids, c.strict, c.gap)));
          if (!q) { L.forEach(o => goHome(o, homeBayFor(o) || { ...farmGatePoint(12), rotY: 0 })); return; }   // (the yard is full: each to its own place)
          at(q).forEach(s => { Object.assign(s.o, { x: farmMoveRound(s.x), z: farmMoveRound(s.z), rotY: s.rotY }); set.add(s.o.id); r.vehicles.push([s.o.name, s.o.x, s.o.z]); });
        };
        const T = state.tripState || {}, tied = v => vsTogether(v.id).map(q => q.id).filter(id => all.some(o => o.id === id));
        const lead = ids => all.find(o => ids.includes(o.id) && T.hitch && T.hitch.tow === o.id) || all.find(o => ids.includes(o.id) && typeof o.load === 'string') || all.find(o => ids.includes(o.id));
        const stand = ids => { const from = new Map(ids.map(id => { const o = all.find(q => q.id === id); return [id, { x: o.x, z: o.z, rotY: o.rotY || 0 }]; })); put(lead(ids), ids, o => from.get(o.id)); };
        if (worked) all.filter(v => !stood.has(v.id) && farmInSite(v.x, v.z, 4)).forEach(v => {
          if (set.has(v.id)) return;
          const ids = tied(v), bay = ids.length === 1 ? homeBayFor(v) : null;
          if (bay && !farmInSite(bay.x, bay.z, 4)) { goHome(v, bay); return; }
          stand(ids);   // (a rig keeps its order and stands in the yard)
        });
        // --- What came down with it: first what stood at a place of its own in the yard, then what stood out on the lane
        [...stood.keys()].map(id => all.find(v => v.id === id)).sort((a, b) => inYard(stood.get(b.id)) - inYard(stood.get(a.id))).forEach(v => {
          if (set.has(v.id)) return;
          stand(tied(v));
        });
        // (where one broke down, and where a low-loader is taking one: the same places down here)
        const W0 = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && siteInBox(W, p.x, p.z, FARM_BLEND + 4);
        all.forEach(v => {
          if (v.broken && W0(v.broken)) { v.broken.x = v.x; v.broken.z = v.z; }
          if (v.llHaul && W0(v.llHaul.to)) { const q = farmWestToEast(v.llHaul.to); v.llHaul.to = { x: farmMoveRound(q.x), z: farmMoveRound(q.z) }; }
        });
        // --- He himself, and a crashed balloon's heap
        const free = (p, half) => places({ x: p.x, z: p.z, rotY: 0 }, true).find(c => roomAt({ x: c.x, z: c.z, ux: 1, uz: 0, hl: half, hw: half }, [], [], c.strict));
        if (he) {
          const q = free(heFrom, 0.5) || farmGatePoint(6);
          state.botPos = { x: farmMoveRound(q.x), z: farmMoveRound(q.z) };
          state.botRotY = farmWestToEast({ x: heFrom.x, z: heFrom.z, face: state.botRotY || 0 }).face;
          state.botAltitudeY = getAnalyticalGroundHeight(q.x, q.z);
          r.he = { ...state.botPos };
        }
        if (he || (state.targetPos && siteInBox(W, state.targetPos.x, state.targetPos.z, FARM_BLEND + 4))) state.targetPos = { ...state.botPos };
        if (wreckUp || (worked && state.balloonWreck && !state.balloonWreck.gathered && farmInSite(state.balloonWreck.x, state.balloonWreck.z, 4))) {
          const q = free(state.balloonWreck, 4);
          if (q) Object.assign(state.balloonWreck, { x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10 });
        }
        if (F.startedAt || F.surveyed) state.speechBubble = 'I moved my whole farm down to the flat meadow. Everything came along.';
        if (typeof farmLog === 'function') farmLog('Moved the farm down to the flat meadow');
        return r;
      } catch (e) {
        back();
        console.warn('The farm stays where it is for now:', e);
        return null;
      }
    }
