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
