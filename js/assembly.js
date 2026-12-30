// Kelo-bot-1 — js/assembly.js
// Loaded after buildmodels.js. Building anything from scratch, the real way:
//   1. He decides on a target (an airplane, a go-kart, a canoe, a shed...) and researches it at
//      NetNode. That gives him a bill of materials down to the screw (js/bom.js), the tools and the
//      skills it takes.
//   2. He asks his human for LISTS: one Post-tab card per sub-assembly with every part and its
//      quantity, checkboxes to send some or all of it, and copy-as-text / Markdown buttons for a
//      shopping list. What is sent arrives at the Post Office as a parts kit and is counted against
//      the BOM, line by line.
//   3. Once a sub-assembly's parts and tools are all here, he builds it step by step (cut, drill,
//      rivet, bolt, weld, cover, paint, wire, inspect) at the build site with the right tool in his
//      hands, while the 3D model grows part by part. Fasteners are counted down and consumables used.
//   4. Real inspections and tests at the end (weight and balance and an engine run-up for the
//      airplane). Vehicles join his fleet (js/vehicles.js); the airplane flies only once it has passed
//      them all AND he has learned to fly (ground school, then taxi practice: js/skills.js gainSkill).
// Saved in state.buildProjects (and state.pilotTraining); one big build at a time.

// Where things are built. Constant positions, so the site can later move into a workshop or hangar.
//   airfield: the open strip south of the Museum by the West Meadow; the airplane faces the lake
//   beach:    on sawhorses on the beach west of the dock (canoes and kayaks)
//   bench:    small builds on the work bench, welded ones on the welding table (projectBenchFor, js/workbench.js)
// Cutting, drilling, welding and soldering for any build happen at the bench or welding table too;
// fitting, covering and painting happen where the build stands.
const ASSEMBLY_SITES = {
  airfield: { x: -27, z: 9.5, rotY: -Math.PI / 2, name: 'his airfield build site' },
  beach: { x: -8.5, z: 8.3, rotY: 0, name: 'his boat-building spot on the beach' },
  benchFallback: { x: MAP_LAYOUT.workBench.x, z: MAP_LAYOUT.workBench.z - 1.2, rotY: 0, y: 0, top: 1.44, standX: MAP_LAYOUT.workBench.x, standZ: MAP_LAYOUT.workBench.z, name: 'the bench by the welding studio' }
};
// The airfield stands on new land along the shore west of town (the owner's permission): three
// finished patches of fill, made with the same code as the land he makes from dug dirt
// (js/landfill.js), so the shoreline, ground height, water depth and the map all follow.
const AIRFIELD_LAND = { patches: [[-34.5, 11.6], [-27, 11.6], [-19.5, 11.6]], r: 4.8 };
function ensureAirfieldLand() {
      if (!Array.isArray(state.landFills) || typeof totalVolumeNeeded !== 'function') return false;
      let added = 0;
      AIRFIELD_LAND.patches.forEach(([x, z], i) => {
        const id = 'airfield-land-' + (i + 1);
        if (state.landFills.some(f => f.id === id)) return;
        const f = { id, x, z, r: AIRFIELD_LAND.r, volume: 0, done: false, startedAt: Date.now(), why: 'Room for his airfield (his human said he could add land)', airfield: true };
        state.landFills.push(f);
        f.volume = totalVolumeNeeded(f) + 1;
        Object.assign(f, { done: true, doneAt: Date.now(), loads: 0 });
        if (typeof refreshTerrainAround === 'function') refreshTerrainAround(f.x, f.z, f.r + 7);
        added++;
      });
      if (!added) return false;
      // Grass on top (it's an airstrip, not a beach); sand and mud only at the water's edge
      if (typeof terrainGroundMesh !== 'undefined' && terrainGroundMesh) {
        const geo = terrainGroundMesh.geometry, pos = geo.attributes.position, col = geo.attributes.color;
        const grass = new THREE.Color(0x5d7d33), sand = new THREE.Color(0xd9b97a), mud = new THREE.Color(0x5b4128);
        const fills = state.landFills.filter(f => /^airfield-land-/.test(f.id));
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
          if (!fills.some(f => Math.hypot(x - f.x, z - f.z) < f.r + 7)) continue;
          const ground = bedWithoutFills(x, z);
          if (landFillRaiseAt(x, z, ground) <= 0.02) continue;
          const c = (y > WATER_LEVEL + 0.25 ? grass : y > WATER_LEVEL + 0.05 ? sand : mud).clone();
          if (typeof mottleGround === 'function') mottleGround(c, x, z, 0.07);
          col.setXYZ(i, c.r, c.g, c.b);
        }
        col.needsUpdate = true;
      }
      state.diaryEntries.unshift({ time: 'Making Room for an Airfield', location: 'the west shore', mood: '🏝️ New land for an airfield', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: 'Dear Diary, an airplane needs room: about 16 m of wing and a clear run to the water. My human said I could add land, so the west shore now reaches out into the lake, level and grassy, for my airfield.' });
      savePersistentBrainState();
      return true;
    }

const ASSEMBLY_LIST_WINDOW = 3;           // sub-assembly lists open at once (plus the tools list)
const ASSEMBLY_REASK_MS = 2 * 60 * 60 * 1000;
let ASSEMBLY_PACE = 1;                    // step timing (tests may speed it up)
const assemblyMeshes = {};               // project id -> model on the site
const assemblyQueued = new Map();
let assemblyJobRunning = false;
let assemblyPlanningPending = false;
let projectPlanningPending = false;

// --- What the finished things are, for the rest of his world --------------------------------------
if (typeof VEHICLE_TYPES !== 'undefined') {
  VEHICLE_TYPES.unshift({ kind: 'plane', re: /ultralight airplane|home-built (air)?plane|aeroplane/i, mode: 'air', speed: 3.4, scale: 1, seatY: 0.6 },
    { kind: 'kart', re: /go-?kart/i, mode: 'land', speed: 2.2, scale: 1, seatY: 0.15 });
}
if (typeof GEAR_KNOWHOW !== 'undefined') {
  GEAR_KNOWHOW.unshift({ key: 'airplane', re: /ultralight airplane|home-built (air)?plane|aeroplane/i, label: 'an airplane', wiki: 'Flight training', fuel: 'gasoline',
    how: 'Stick back to climb, forward to descend, side to bank; feet on the rudder to keep the ball centred; never let the airspeed get low.' },
  { key: 'kart', re: /go-?kart/i, label: 'a go-kart', wiki: 'Kart racing', fuel: 'gasoline',
    how: 'Brake before the corner, turn in smoothly, and only squeeze the throttle once the wheel is straightening.' });
}
if (typeof SKILL_WORDS !== 'undefined') {
  SKILL_WORDS.push({ kind: 'plane', re: /\b(air ?plane|aeroplane|ultra-?light|plane)\b/i, verb: 'flying', noun: 'airplane' },
    { kind: 'kart', re: /\bgo-?kart|\bkart\b/i, verb: 'driving', noun: 'go-kart' });
}
if (typeof ITEM_KINDS !== 'undefined') {
  ITEM_KINDS.unshift({ kind: 'shop tool', label: 'a shop tool for building things', uses: ['build', 'fix', 'cut', 'drill'],
    re: /rivet gun|pop-rivet|cleco|torque wrench|drill press|band ?saw|notcher|tube bender|chop saw|angle grinder|fabric iron|hvlp|spray gun|crimper|multimeter|nicopress|swaging|safety-wire|router|block plane|staple gun|hammer stapler|random-orbit sander|table saw|circular saw|jigsaw|impact driver|socket|hex drivers|fret (press|hammer|file)|crowning|aircraft weighing|squeegee|auger|tape measure|4 ft level|\btuner\b|balance charger|chainsaw/i });
}

// --- Finding things -----------------------------------------------------------------------------
function buildProjectById(id) {
      return (state.buildProjects || []).find(p => p.id === id) || null;
    }

function activeBuild() {
      return (state.buildProjects || []).find(p => p.status !== 'finished' && p.status !== 'abandoned' && p.status !== 'paused') || null;
    }

// --- Wood stock (firewood logs / sawn lumber) for wood-based BOM lines ----------------------------
const ASSEMBLY_WOOD_LINE_RE = /\b(lumber|timber|planks?|boards?|studs?|joists?|rafters?|beams?|skids?|decking|siding|posts?|rails?|rungs?|headers?|(?:top|sole|sill|wall)\s*plates?|trim|cedar|pine|oak|ash|maple|birch|spruce|fir|strips?|stems?|gunwale|thwarts?|yoke)\b|\d+\s*[×x]\s*\d+/i;
const ASSEMBLY_WOOD_SKIP_RE = /\b(plywood|osb|particleboard|mdf|cardboard|screws?|nails?|bolts?|glue|stain|varnish|flour|tape|paper|sandpaper|glass|metal|steel|aluminium|aluminum|flight\s*controllers?|propellers?|cables?|wires?|wiring|windows?|neck\s*plates?|mount(?:ing)?\s*plates?|jacks?|switch(?:es)?|galvani[sz]ed|brass|copper|carbon(?:\s*fib(?:re|er))?)\b/i;
const ASSEMBLY_LUMBER_STOCK_RE = /firewood|\blogs?\b|sawn lumber|rough-sawn|rough boards/i;
const ASSEMBLY_SAW_RE = /\bsaw\b|handsaw|circular saw|band ?saw|table saw|chop saw|jigsaw/i;

function isWoodBomLine(l) {
      return Boolean(l && l.kind === 'p' && !l.make && !ASSEMBLY_WOOD_SKIP_RE.test(l.name) && ASSEMBLY_WOOD_LINE_RE.test(l.name));
    }

function claimWoodStockForBuild(p) {
      if (!p || !p.bom || p.status !== 'gathering') return false;
      if (typeof ownedItemNames !== 'function') return false;
      const owned = ownedItemNames();
      const canSaw = owned.some(n => ASSEMBLY_SAW_RE.test(n));
      let changed = false;
      // Release any previously claimed stock that is no longer in inventory
      p.bom.subs.forEach(s => {
        if (s.built) return;
        s.lines.forEach(l => {
          if (l.fromLogs && !owned.includes(l.fromLogs)) {
            delete l.fromLogs;
            l.got = 0;
            changed = true;
          }
        });
      });
      // Exclude stock already claimed by active/paused builds or reserved by the active project
      const claimed = [];
      (state.buildProjects || []).forEach(b => {
        if (b.status === 'finished' || b.status === 'abandoned' || !b.bom) return;
        b.bom.subs.forEach(s => {
          if (!s.built) s.lines.forEach(l => { if (l.fromLogs) claimed.push(l.fromLogs); });
        });
      });
      if (typeof activeProject === 'function' && typeof planFor === 'function' && typeof allocateMaterials === 'function') {
        const proj = activeProject();
        const plan = proj && planFor(proj.key);
        if (plan) allocateMaterials(plan).forEach(a => { if (a.fromLogs && a.item) claimed.push(a.item); });
      }
      const pool = owned.slice();
      claimed.forEach(item => { const idx = pool.indexOf(item); if (idx >= 0) pool.splice(idx, 1); });
      const stockPool = pool.filter(n => {
        if (!ASSEMBLY_LUMBER_STOCK_RE.test(n) || /split firewood/i.test(n)) return false;   // (stove wood: not board stock)
        const isLogs = typeof FIREWOOD_RE !== 'undefined' ? FIREWOOD_RE.test(n) : /firewood|\blogs?\b/i.test(n);
        return !isLogs || canSaw;
      });
      if (!stockPool.length) return changed;
      for (const s of p.bom.subs) {
        if (s.built) continue;
        for (const l of s.lines) {
          if (!stockPool.length) break;
          if ((l.got || 0) < l.qty && (l.sent || 0) < l.qty && isWoodBomLine(l)) {
            const item = stockPool.shift();
            l.fromLogs = item;
            l.got = l.qty;
            changed = true;
          }
        }
      }
      return changed;
    }

function bomToolOwned(t) {
      try { return Boolean(hasItem(new RegExp(t.re, 'i'))); } catch (e) { return false; }
    }

function bomToolByKey(bom, key) {
      return bom.tools.find(t => t.key === key) || null;
    }

function subToolsMissing(bom, sub) {
      const keys = [...new Set(sub.steps.map(s => s.tool).filter(Boolean))];
      return keys.map(k => bomToolByKey(bom, k)).filter(t => t && !bomToolOwned(t));
    }

function nextSubToBuild(p) {
      return p.bom.subs.find(s => !s.built) || null;
    }

// "a go-kart", "an airplane"
function aName(n) {
      const t = String(n || '').toLowerCase().replace(/^(an?|the|some) /, '');   // ("how to build an a wooden canoe")
      return `${/^[aeiou]/.test(t) ? 'an' : 'a'} ${t}`;
    }

// A sub-assembly's name in a sentence ("the wings", not "the wings (pair)"), and whether it takes
// "are" ("the wings are done", "the engine and propeller are done", "the landing gear is done")
function subProse(name) {
      return String(name || '').replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase();
    }

function subIsPlural(name) {
      const t = subProse(name);
      if (/\band\b|,/.test(t)) return true;
      const last = t.split(/\s+/).pop() || '';
      return /s$/.test(last) && !/(ss|us|is)$/.test(last);
    }

function plainName(n) {
      return String(n || '').replace(/^(an?|the)\s+/i, '');
    }

// --- The build site ------------------------------------------------------------------------------
// Where a piece is made (js/workbench.js projectBenchFor): welded work on the welding table, everything
// else on the work bench. Returned as { stand: where he stands, top: centre of the work surface, y, name }.
function assemblyBench(welded = false) {
      const b = typeof projectBenchFor === 'function' ? projectBenchFor({ welded }) : null;
      if (b && Number.isFinite(b.x)) {
        const weldTable = b.locKey === 'weld';
        const depth = weldTable ? 1.6 : (b.depth || 1.4);
        return { stand: { x: b.x, z: b.z }, top: { x: b.x, z: b.z - depth }, y: weldTable ? (typeof WELD_TABLE_TOP !== 'undefined' ? WELD_TABLE_TOP.y : 1.44) : (b.top || 1.44), locKey: b.locKey || null,
          name: weldTable ? 'the welding table' : (b.name || 'his work bench') };
      }
      const f = ASSEMBLY_SITES.benchFallback;
      return { stand: { x: f.standX, z: f.standZ }, top: { x: f.x, z: f.z }, y: f.top, locKey: null, name: f.name };
    }

// Walking to a spot for the build. When the spot is inside the Workshop (a build bay in its hangar,
// the welding table or the bench in the north wing) he goes the indoor way (js/workshopbuilding.js,
// workshopWalkTo): in by the staff door or from where he stands, through doors 4 and 5, round the
// machines and what is parked, never through a wall. From inside to a spot outside he walks out by a
// door first. False when there is no clear way (he has said so).
async function assemblyWalkTo(pos) {
      const ws = typeof workshopAreaAt === 'function' && typeof workshopWalkTo === 'function';
      if (ws && workshopAreaAt(pos.x, pos.z)) {
        if (Math.hypot(state.botPos.x - pos.x, state.botPos.z - pos.z) < 0.3) return true;
        const ok = await workshopWalkTo(pos, state.moodTitle || 'Walking through the Workshop');
        state.targetPos = { ...state.botPos };
        return ok;
      }
      if (ws && workshopAreaAt(state.botPos.x, state.botPos.z) && !(await workshopWalkOut())) return false;
      return walkThere(pos, state.customPlaceName || 'that spot');
    }

// Cutting, notching, drilling, welding and soldering happen at the bench or welding table;
// fitting, covering and painting where the build stands
const ASSEMBLY_FAB_VERBS = ['cut', 'notch', 'drill', 'weld', 'solder'];
function stepWorkSpot(p, sub, step) {
      const site = siteFor(p);
      if (p.bom.site === 'bench' && !site.inWorkshop) return { pos: { x: site.standX, z: site.standZ }, face: { x: site.x, z: site.z }, place: site.name, locKey: site.locKey || null, bench: true };
      // (up at the tree he only bores the trunk; the boards are cut at the bench)
      if (ASSEMBLY_FAB_VERBS.includes(step.verb) && (p.bom.site !== 'tree' || step.verb === 'cut')) {
        const b = assemblyBench(step.verb === 'weld');
        return { pos: b.stand, face: b.top, place: b.name, locKey: b.locKey, bench: true };
      }
      const stand = sub.stand || [0, 1.2];
      return { pos: buildStandAt(site, stand[0], stand[1], p.bom.r), face: buildSiteToWorld(site, 0, 0), place: site.name, locKey: null };
    }

// The Workshop hangar's build bays (js/workshopbuilding.js): workshopAssemblyBay(1) is the big bay
// for the airplane, workshopAssemblyBay(2) the smaller one (go-kart, and anything else that fits;
// a build too big for bay 2 takes bay 1). The build faces the hangar door (+z, onto the helipad) and
// sits in its bay with any overhang toward the door, never through the back wall.
function workshopBayFor(p) {
      if (typeof workshopAssemblyBay !== 'function' || !p.bom) return null;
      const big = p.bom.site === 'airfield' || p.bom.site === 'beach' || p.bom.templateKey === 'gokart';
      if (!big) return null;
      const fp = buildFootprint(p.bom);
      if (!fp) return null;
      // The airplane keeps build bay 1 (its flights start at that hangar's door onto the helipad). Anything
      // else takes build bay 2 if it fits, else the big hangar's bays 3 and 4 over the pass (task 7b,
      // js/workshopnorth.js), else bay 1; a bay another unfinished build already holds is skipped.
      let fits = null;
      if (typeof workshopFits === 'function') { try { fits = workshopFits({ x: fp.length, y: fp.height, z: fp.width }); } catch (e) { fits = null; } }
      const taken = n => (state.buildProjects || []).some(q => q !== p && q.site && q.site.inWorkshop && q.site.bay === n && q.status !== 'finished' && q.status !== 'complete' && q.status !== 'abandoned');
      const ok = n => !fits || !fits.bays || (n === 1 ? fits.bays.build1 !== false : n === 2 ? fits.bays.build2 : fits.bays['build' + n] !== false && fits.northHangarDoor !== false);
      let n = 1;
      if (p.bom.vehicle !== 'plane') n = [2, 3, 4, 1].find(k => ok(k) && !taken(k)) || (ok(2) ? 2 : 1);
      else {
        // A plane takes bay 1 unless a finished plane is parked there or another build holds it: then the
        // big hangar's bays 3 and 4 (never two aircraft in one bay); with none free it is built outdoors
        n = [1, 3, 4].find(k => ok(k) && !taken(k) && !bayHasParkedAircraft(k, p)) || null;
        if (!n) return null;
      }
      let bay = null;
      try { bay = workshopAssemblyBay(n); } catch (e) { bay = null; }
      if (!bay || !Number.isFinite(bay.x) || !Number.isFinite(bay.z)) return null;
      // model +x (its nose) toward the door: south in the first hangar, north in the big one
      const north = Boolean(bay.north), rotY = north ? Math.PI / 2 : -Math.PI / 2;
      const over = Math.max(0, fp.length - (bay.d || fp.length)) / 2;
      return { x: bay.x, z: north ? bay.z + fp.centerX - over : bay.z - fp.centerX + over, rotY, floorY: Number.isFinite(bay.y) ? bay.y : null, bay: n, bayKey: bay.key, door: bay.door || null, outside: bay.outside || null,
        name: n <= 2 ? `build bay ${n} in his hangar` : `build bay ${n} in his big hangar`, inWorkshop: true };
    }

// Is an aircraft (not this project's own) parked inside build bay n?
function bayHasParkedAircraft(n, p = null) {
      let b = null;
      try { b = workshopAssemblyBay(n); } catch (e) { b = null; }
      if (!b || !Number.isFinite(b.x)) return false;
      const hw = (b.w || 16) / 2, hd = (b.d || 10) / 2;
      return (state.vehicles || []).some(v => {
        if (p && p.vehicleId && v.id === p.vehicleId) return false;
        const t = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
        return t && t.mode === 'air' && Math.abs(v.x - b.x) < hw && Math.abs(v.z - b.z) < hd;
      });
    }

// Old saves: an unfinished plane build that was put in bay 1 on top of his parked plane (or of another
// unfinished plane build) moves to a free bay; the build's progress is kept
function assemblyUnstackBays() {
      const moved = [];
      const open = p => p.bom && p.bom.vehicle === 'plane' && p.status !== 'finished' && p.status !== 'complete' && p.status !== 'abandoned';
      // (any bay: the big hangar's bays 3 and 4 as well as bay 1)
      const inBays = (state.buildProjects || []).filter(p => open(p) && p.site && p.site.inWorkshop && Number.isFinite(p.site.bay));
      const seen = new Set();
      inBays.forEach(p => {
        const n = p.site.bay;
        // the newest build (first in the list) keeps its bay against another build; a parked plane always wins
        const blocked = bayHasParkedAircraft(n, p) || seen.has(n);
        if (!blocked) { seen.add(n); return; }
        const old = p.site;
        p.site = null;
        const s = workshopBayFor(p);
        if (s && s.bay !== n) { p.site = s; moved.push({ p, from: n }); seen.add(s.bay); }
        else p.site = old;
      });
      if (moved.length) {
        moved.forEach(({ p, from }) => {
          state.diaryEntries.unshift({ time: 'In the hangar', location: 'his Workshop', mood: '✈️ Made room in the hangar',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, my ${String(p.bom.name || 'plane').toLowerCase()} build was sitting in build bay ${from} right on top of another airplane. I moved the build to ${p.site.name}, everything I had done on it kept. My finished plane stays where it is parked, ready to fly.` });
        });
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      return moved.map(m => m.p);
    }

// Layout 1 (real sizes, 2026-12-08): the hangar is 24 x 17 (was 21 x 14), its bays bigger and moved, the
// old parking bay 2 is now the forklift lane. The new layout is simply how the world is, not something he
// builds: an old save (no state.workshop.layoutVersion) moves straight to it when it loads. Builds in the
// hangar's bays keep their progress and are re-sited in their bay (or the next that fits and is free, the
// same overlap rules as a new build); vehicles parked in the hangar move to the same place in the new bays,
// and one in the old parking bay 2 (now the forklift lane) to its own parking place outside. Logged once,
// and a diary line when anything moved.
const WS_LAYOUT_V0 = { hangar: { x: 34.6, z: -15.0, w: 21, d: 14 }, bays: [
  { key: 'build1', x: -2.15, z: -2.0, w: 16, d: 9.7 }, { key: 'build2', x: -6.6, z: 4.9, w: 7.0, d: 3.6 },
  { key: 'park1', x: 1.5, z: 4.9, w: 8.8, d: 3.6 }, { key: 'park2', x: 8.3, z: 2.9, w: 4.0, d: 7.6 }, { key: 'lane', x: 8.3, z: -3.9, w: 4.0, d: 5.8 }] };
function workshopLayoutMigrate() {
      state.workshop = state.workshop || {};
      if ((state.workshop.layoutVersion || 0) >= 1) return null;
      const H0 = WS_LAYOUT_V0.hangar, H = WORKSHOP_HANGAR;
      const inOld = (x, z) => Math.abs(x - H0.x) < H0.w / 2 && Math.abs(z - H0.z) < H0.d / 2;
      const oldBayAt = (x, z) => WS_LAYOUT_V0.bays.find(b => Math.abs(x - (H0.x + b.x)) <= b.w / 2 && Math.abs(z - (H0.z + b.z)) <= b.d / 2) || null;
      const newBay = key => WORKSHOP_HANGAR_BAYS.find(b => b.key === key) || null;
      const builds = [], vehicles = [];
      // builds in bays 1 and 2 (the big hangar's bays 3 and 4 did not move)
      const open = p => p.bom && p.status !== 'finished' && p.status !== 'complete' && p.status !== 'abandoned';
      (state.buildProjects || []).filter(p => open(p) && p.site && p.site.inWorkshop && (p.site.bay === 1 || p.site.bay === 2)).forEach(p => {
        const old = p.site, from = old.bay;
        p.site = null;
        let s = null;
        try { s = workshopBayFor(p); } catch (e) { s = null; }
        if (s) { p.site = s; builds.push({ name: p.bom.name || 'build', from, to: s.bay, place: s.name }); }
        else p.site = old;
      });
      // vehicles parked in the hangar (not the forklifts: each goes to its charger, js/forklift.js)
      (state.vehicles || []).forEach(v => {
        if (!Number.isFinite(v.x) || !Number.isFinite(v.z) || !inOld(v.x, v.z)) return;
        if (typeof FORKLIFT_RE !== 'undefined' && FORKLIFT_RE.test(v.name || '')) return;
        const ob = oldBayAt(v.x, v.z);
        let to = null;
        if (ob && newBay(ob.key) && ob.key !== 'lane') {
          const nb = newBay(ob.key);
          // the same place in the bay, as a share of its size
          to = { x: H.x + nb.x + (v.x - (H0.x + ob.x)) * nb.w / ob.w, z: H.z + nb.z + (v.z - (H0.z + ob.z)) * nb.d / ob.d, where: ob.key };
        } else {
          // the old parking bay 2 and the lane (now the forklift aisle; parking 1 is where parts pallets are
          // staged): its own parking place outside, as when it is first registered (js/vehicles.js)
          const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
          const slot = type && typeof pickFreeParkingSlot === 'function' ? pickFreeParkingSlot(parkingSlotsFor(type, v.name), type, v.name, v) : null;
          to = slot ? { x: slot[0], z: slot[1], rotY: Number.isFinite(slot[2]) ? slot[2] : 0, where: 'its parking place outside' } : null;
        }
        if (!to) return;
        vehicles.push({ name: v.name, from: ob ? ob.key : 'hangar', to: to.where });
        v.x = to.x; v.z = to.z;
        if (Number.isFinite(to.rotY)) v.rotY = to.rotY;
      });
      // (a new game, or a save with nothing in the hangar, starts on layout 1 with nothing to tell)
      state.workshop.layoutVersion = 1;
      if (!builds.length && !vehicles.length) { if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); return { builds, vehicles, nothingMoved: true }; }
      console.log('workshop layout 0 -> 1:', JSON.stringify({ builds, vehicles }));
      if (state.diaryEntries) state.diaryEntries.unshift({ time: 'In the hangar', location: 'his Workshop', mood: '📐 The hangar at its real size',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, the hangar is its real size now, 24 by 17, with an apron outside the big door and a forklift road behind it.${builds.length ? ' ' + builds.map(b => `My ${String(b.name).toLowerCase()} build is in ${b.place}, everything I had done on it kept.`).join(' ') : ''}${vehicles.length ? ` ${vehicles.map(x => `My ${String(x.name).replace(/^an? /i, '')} is ${x.to === 'its parking place outside' ? 'at its parking place outside (its old bay is the forklift lane now)' : 'in ' + ({ build1: 'build bay 1', build2: 'build bay 2', park1: 'parking 1' }[x.to] || x.to) + ', in the same place'}.`).join(' ')}` : ''} Nothing of mine is lost.` });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return { builds, vehicles };
    }

// (a guitar or a drone lies at the back of the bench: the board he works on lies in front of it, js/benchtools.js)
const ASSEMBLY_BENCH_BACK = 0.18, ASSEMBLY_GUITAR_LEFT = 0.56;   // (its neck hung 0.26 m over the bench's end)
function siteFor(p) {
      // (a build from before that: moved back)
      if (p.site && p.site.locKey === 'workbench' && p.bom.site === 'bench' && typeof WORK_BENCH !== 'undefined' && Math.abs(p.site.z - (WORK_BENCH.z - WORK_BENCH.depth)) < 0.01 && !assemblyJobRunning) { p.site.z -= ASSEMBLY_BENCH_BACK; if (p.bom.templateKey === 'guitar') p.site.x -= ASSEMBLY_GUITAR_LEFT; if (assemblyMeshes[p.id]) assemblyMeshes[p.id].position.set(p.site.x, assemblyMeshes[p.id].position.y, p.site.z); }
      if (p.site && Number.isFinite(p.site.x)) {
        // A workshop that went up after the build started: the unfinished build moves inside
        if (!p.site.inWorkshop && p.status !== 'finished' && p.status !== 'complete') {
          const bay = workshopBayFor(p);
          if (bay) { p.site = bay; p.cleared = true; removeAssemblyMesh(p.id); }
        }
        return p.site;
      }
      const kind = p.bom.site;
      let s = workshopBayFor(p);
      if (s) { p.cleared = true; p.site = s; return s; }
      if (kind === 'airfield') { ensureAirfieldLand(); s = { ...ASSEMBLY_SITES.airfield }; }
      else if (kind === 'beach') s = { ...ASSEMBLY_SITES.beach };
      else if (kind === 'bench') {
        // Small things go on the bench top; a go-kart (welded frame) on the floor beside the welding table
        const kart = p.bom.templateKey === 'gokart';
        const b = assemblyBench(p.bom.subs.some(x => x.steps.some(st => st.verb === 'weld')));
        s = kart ? { x: b.top.x + 2.4, z: b.top.z + 0.4, rotY: 0, y: 0, name: b.name, standX: b.top.x + 2.4, standZ: b.top.z + 1.6, locKey: b.locKey }
          : { x: b.top.x - (p.bom.templateKey === 'guitar' ? ASSEMBLY_GUITAR_LEFT : 0), z: b.top.z - ASSEMBLY_BENCH_BACK, rotY: 0, y: b.y, name: b.name, standX: b.stand.x, standZ: b.stand.z, locKey: b.locKey };
      } else if (kind === 'tree' && typeof buildSpot === 'function') {
        const t = buildSpot({ inTree: true, r: 2 });
        s = { x: t.x, z: t.z, rotY: 0, treeId: t.treeId || null, name: 'a big tree in the valley' };
      } else {
        const o = typeof openGroundSpot === 'function' ? buildGroundSpot(p.bom) : { x: -36, z: 4 };
        s = { x: o.x, z: o.z, rotY: 0, name: `the spot for the ${p.bom.name.toLowerCase()}` };
      }
      p.site = s;
      return s;
    }

// Where he stands to work on a build: its own place, or, where that is in the lake or something stands on it (a
// greenhouse by the shore had it 2.8 m out over 3 units of water: BUG-196), the same place on the other side, else the
// nearest dry open place round it. The build itself never moves.
function buildStandOk(w) {
      return waterDepthAt(w) < -0.02 && !pointBlocked(w.x, w.z, w);
    }
const buildStandKept = new Map();
function buildStandAt(site, mx, mz, r = 0) {
      const own = buildSiteToWorld(site, mx, mz);
      if (site.inWorkshop || typeof waterDepthAt !== 'function' || typeof pointBlocked !== 'function') return own;
      const key = [site.x, site.z, site.rotY || 0, mx, mz, (state.landFills || []).length, typeof obstacleVersion !== 'undefined' ? obstacleVersion : 0, worldObstacles.length].join();
      const kept = buildStandKept.get(key);
      if (kept) return { ...kept };
      const pick = () => {
        if (buildStandOk(own)) return own;
        for (const [x, z] of [[mx, -mz], [-mx, mz], [-mx, -mz]]) { const w = buildSiteToWorld(site, x, z); if (buildStandOk(w)) return w; }
        const from = Math.max(Math.hypot(own.x - site.x, own.z - site.z), r + KELO_RADIUS + 0.2), a0 = Math.atan2(own.z - site.z, own.x - site.x);
        for (let out = 0; out < 3; out += 0.6) for (let i = 1; i <= 24; i++) {
          const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, w = { x: site.x + Math.cos(a) * (from + out), z: site.z + Math.sin(a) * (from + out) };
          if (buildStandOk(w)) return w;
        }
        return own;
      };
      const w = pick();
      if (buildStandKept.size > 60) buildStandKept.clear();
      buildStandKept.set(key, w);
      return { ...w };
    }
// Open ground for a build that stands outdoors: dry and clear under all of it, dry and clear where he works on it, and
// with a way there from his front door
function buildGroundSpot(bom) {
      const r = bom.r || 3.4, stands = [...(bom.subs || []).map(q => q.stand || [0, 1.2]), [0.8, 1.8]];
      let ways = 0, spare = null;
      for (let i = 0; i < 40 && ways < 2; i++) {
        const s = openGroundSpot(r, ASSEMBLY_SITES.airfield), at = { ...s, rotY: 0 };
        if (!buildStandOk(s)) continue;
        if (!obstacleClearAt(s.x, s.z, r)) continue;
        let dry = true;
        for (let k = 0; dry && k < 12; k++) dry = waterDepthAt({ x: s.x + Math.cos(k * Math.PI / 6) * r, z: s.z + Math.sin(k * Math.PI / 6) * r }) < -0.02;
        if (!dry || !stands.every(q => buildStandOk(buildSiteToWorld(at, q[0], q[1])))) continue;
        spare = s;
        ways++;
        if (typeof walkReaches !== 'function' || walkReaches(buildSiteToWorld(at, stands[0][0], stands[0][1]))) return s;
      }
      return (typeof openGroundNear === 'function' && openGroundNear(ASSEMBLY_SITES.airfield, r + 2, { offLimits: true })) || spare || openGroundSpot(r, ASSEMBLY_SITES.airfield);
    }

// Model-space metres (x forward, z right) to the world at the site
function buildSiteToWorld(site, mx, mz) {
      const k = BUILD_MODEL_SCALE, c = Math.cos(site.rotY || 0), s = Math.sin(site.rotY || 0);
      return { x: site.x + (mx * c + mz * s) * k, z: site.z + (-mx * s + mz * c) * k };
    }

function siteGroundY(site) {
      if (Number.isFinite(site.floorY)) return site.floorY;
      // (on the wood bench's own top: measured from the ground it lay 7.5 cm inside it, the Workshop's floor left out)
      if (site.locKey === 'workbench' && typeof workBenchTopCenter === 'function') return workBenchTopCenter().y;
      if (site.treeId && typeof valleyTrees !== 'undefined') { const t = valleyTrees.find(v => v.id === site.treeId); if (t && t.group) return t.group.position.y; }
      return getIslandGroundHeight(site.x, site.z) + (site.y || 0);
    }

function placeAssemblyMesh(p) {
      if (!p.bom || typeof scene === 'undefined' || !scene) return null;
      if (p.status === 'finished' && (p.bom.vehicle || p.bom.itemKind)) { removeAssemblyMesh(p.id); return null; }
      const site = siteFor(p);
      let m = assemblyMeshes[p.id];
      if (!m) {
        m = buildTargetModel(p.bom);
        m.position.set(site.x, siteGroundY(site), site.z);
        m.rotation.y = site.rotY || 0;
        if (site.treeId && typeof hostTree === 'function') hostTree({ id: p.id, treeId: site.treeId });
        // Site extras: a sign, a windsock on the airfield, and a crate for every parts kit that came
        const extras = new THREE.Group();
        if (p.bom.site === 'airfield' && !site.inWorkshop) {
          const pole = rod([0, 0, 0], [0, 4.2, 0], 0.04, 0xe5e7eb);
          const sock = mesh(new THREE.ConeGeometry(0.28, 1.4, 12, 1, true), 0xf97316, { side: THREE.DoubleSide });
          sock.rotation.z = Math.PI / 2; sock.position.set(0.7, 4.0, 0);
          const w = group(pole, sock);
          w.position.set(3.0, 0, -9.0);
          extras.add(w);
          if (typeof makeSignMesh === 'function') { const sign = makeSignMesh("KELO-1'S AIRFIELD", { bg: '#fef3c7', fg: '#7c2d12', width: 2.6, height: 0.5 }); sign.position.set(3.6, 1.3, -4.0); sign.rotation.y = Math.PI / 2; extras.add(sign); }
        }
        const crates = group();
        crates.position.set(p.bom.site === 'airfield' ? 2.2 : 1.4, 0, p.bom.site === 'airfield' ? 9.0 : 1.6);
        extras.add(crates);
        m.add(extras);
        m.userData.crates = crates;
        scene.add(m);
        assemblyMeshes[p.id] = m;
      }
      const crates = m.userData.crates;
      const want = Math.min(8, p.status === 'finished' ? 0 : p.parcels || 0);
      while (crates.children.length > want) crates.remove(crates.children[crates.children.length - 1]);
      while (crates.children.length < want) {
        const i = crates.children.length;
        crates.add(at(mesh(new THREE.BoxGeometry(0.8, 0.5, 0.6), 0xc8a165, { roughness: 0.9 }), (i % 4) * 0.9, 0.25 + Math.floor(i / 4) * 0.5, 0));
      }
      applyBuildProgress(m, p.bom, p.partial || null);
      return m;
    }

function removeAssemblyMesh(id) {
      const m = assemblyMeshes[id];
      if (!m) return;
      scene.remove(m);
      const K = typeof bldKit === 'function' ? bldKit() : null;
      const shared = K ? new Set(Object.values(K)) : null;
      m.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(mat => {
            if (!mat || o.userData.sharedMat || (shared && shared.has(mat))) return;
            mat.dispose();
          });
        }
      });
      delete assemblyMeshes[id];
    }

// A step's tool in his hands; big machines stay on the bench (he works at them)
const ASSEMBLY_STATIONARY = /drill press|band ?saw|table saw|chop saw|notcher|scales|welder|charger/i;
function holdAssemblyTool(t, bare = null) {
      if (typeof setCarriedObject !== 'function') return;
      if (!t && bare) { setCarriedObject(buildItemModel3D(bare, { label: false })); return; }
      if (!t || ASSEMBLY_STATIONARY.test(t.name)) { setCarriedObject(null); return; }
      const owned = (() => { try { return hasItem(new RegExp(t.re, 'i')); } catch (e) { return null; } })();
      setCarriedObject(buildItemModel3D(owned || t.name, { label: false }));
    }

// How he moves with a tool in his hand: by the tool first (a cordless drill is held to the work, never swung like a hammer,
// BUG-197), then by the kind of step
const ASSEMBLY_TOOL_CLIP = [
  [/hammer stapler|framing hammer|fret (press|hammer)|\bhammer\b|mallet/i, 'hammer'],
  [/screwdriver|wrench|socket|ratchet|hex driver|pliers|crimper|swag|nicopress|clamps/i, 'twist'],
  [/drill|impact driver|auger|rivet gun|staple gun|jig ?saw|circular saw|grinder/i, 'drillBench'],
  [/shovel|spade/i, 'dig'],
  [/spray gun|brush|spray paint/i, 'paint'],
  [/sander|sanding|plane\b|\bfile\b|rasp|squeegee|roller|fabric iron|router/i, 'sand'],
  [/hand ?saw|hacksaw/i, 'saw']
];
const ASSEMBLY_LOOK_TOOL = /\blevel\b|tape measure|multimeter|tuner|scales|square|gauge/i;   // (he holds it to the work and reads it)
// What is in his hand for a step the plan names no tool for, from the supplies that step uses up (null: his bare hands)
function assemblyBareTool(verb, lines = []) {
      const has = re => lines.some(l => re.test(l.name || l));
      if (verb === 'paint') return has(/aerosol|rattle|spray/i) ? 'Can of spray paint' : 'Paint brush';
      if (verb === 'glue') return 'Glue brush';
      if (verb === 'sand') return 'Sanding block';
      if (verb === 'fuel') return 'Red fuel can';
      if (verb === 'cover') return has(/tape/i) ? 'Roll of tape' : has(/cord|lac/i) ? 'Ball of cord' : null;
      return null;
    }
function assemblyClip(verb, toolName) {
      const t = toolName && ASSEMBLY_TOOL_CLIP.find(([re]) => re.test(toolName));
      if (t) return t[1];
      return { drill: 'drillBench', cut: 'saw', sand: 'sand', glue: 'sand', cover: 'sand', paint: 'paint', bolt: 'twist', swage: 'twist', weld: 'weld' }[verb] || 'twist';
    }
// The step as he does it: at a bench tool or machine (kind), at the welding rig (weld), or at the build with a tool in his hand
// (hold, clip; look: he crouches and looks). tests/build-steps.test.js asks it for every step of every plan
function assemblyStepAct(p, sub, step, i = sub.steps.indexOf(step)) {
      const tool = step.tool ? bomToolByKey(p.bom, step.tool) : null, ws = stepWorkSpot(p, sub, step), kind = typeof benchToolKind === 'function' ? benchToolKind(step, tool, ws) : null;
      if (kind) return { kind, tool, ws };
      if (step.verb === 'weld') return { weld: true, tool, ws };
      const lines = sub.lines.filter(l => l.stepAt === i || l.stepAt < 0), bare = tool ? null : assemblyBareTool(step.verb, sub.lines.filter(l => l.stepAt === i).length ? sub.lines.filter(l => l.stepAt === i) : lines), name = tool ? tool.name : bare;
      const look = step.verb === 'inspect' || (tool && ASSEMBLY_LOOK_TOOL.test(tool.name)) || (!name && /^(wire|fit)$/.test(step.verb));
      return { hold: name, bare, tool, ws, look: Boolean(look), clip: look ? null : assemblyClip(step.verb, name) };
    }

// How he moves for each kind of step (js/scene.js poses)
function assemblyPose(verb, toolName = null, look = false) {
      if (look || (toolName === null && (verb === 'inspect' || verb === 'wire' || verb === 'solder' || verb === 'fuel'))) { state.microPose = 'crouch_inspect'; state.proceduralMotion = { ...(state.proceduralMotion || {}), sparkBurst: false }; return; }
      const m = { weld: [-1.05, 0.08, 0.35], rivet: [-1.1, 0.12, 0.2], drill: [-1.0, 0.1, 0.25], bolt: [-0.9, 0.3, 0.2], cut: [-0.8, 0.45, 0.1], notch: [-0.85, 0.3, 0.2],
        swage: [-0.9, 0.25, 0.25], fit: [-0.9, 0.35, 0.15], glue: [-1.0, 0.4, 0.2], cover: [-1.2, 0.55, 0.0], sand: [-0.95, 0.6, 0.2], paint: [-1.25, 0.6, -0.1] }[verb] || [-0.9, 0.3, 0.1];
      state.microPose = 'procedural_custom';
      // (each kind of step has a hand-keyed clip: js/kelo-clips.js)
      const clip = assemblyClip(verb, toolName);
      state.proceduralMotion = { armRaiseOffset: m[0], armWaveAmp: m[1], headPitch: m[2], headYawSpeed: 1.2, headTiltAmp: 0.12, bodyBounceAmp: 0.02, spinSpeed: 0, sparkBurst: verb === 'weld', tool: verb === 'weld' ? 'torch' : null, clip };
    }

const ASSEMBLY_VERB_SKILL = { weld: 'welding', rivet: 'riveting', drill: 'drilling and machining', cut: 'cutting and measuring', notch: 'fitting tube joints', bolt: 'bolting to torque',
  swage: 'rigging cables', fit: 'fitting things together', glue: 'gluing and laminating', cover: 'covering and sheathing', sand: 'sanding and fairing', paint: 'painting and finishing',
  wire: 'wiring', solder: 'soldering', inspect: 'inspecting work', fuel: 'fuelling' };

// Small tasks are measured per operation. Repeated fasteners add work.
const ASSEMBLY_WORK_MIN = { weld: 6, rivet: 2, drill: 2, cut: 3, notch: 3, bolt: 2,
  swage: 3, fit: 4, glue: 3, cover: 6, sand: 5, paint: 6, wire: 5, solder: 3, inspect: 1, fuel: 2 };
function assemblyWorkMs(verb, fasteners) {
      return jobMinutesMs((ASSEMBLY_WORK_MIN[verb] || 2) + Math.max(0, fasteners - 1) / 6);
    }
// Completed seconds belong to this operation, even when the project is
// paused or restored. Ignore a checkpoint from a different step or recipe.
async function assemblyWaitForWork(p, sub, key, ms) {
      if (!sub.work || sub.work.key !== key || sub.work.ms !== ms) sub.work = { key, ms, done: 0 };
      while (sub.work.done < ms) {
        if (p.status === 'paused' || p.status === 'abandoned') return false;
        const interval = Math.min(1000, ms - sub.work.done);
        await sleepPace(interval);
        if (p.status === 'paused' || p.status === 'abandoned') return false;
        sub.work.done += interval;
        if (sub.work.done % 30000 === 0) savePersistentBrainState();
      }
      delete sub.work;
      return true;
    }
const sleepPace = ms => new Promise(r => setTimeout(r, ms * ASSEMBLY_PACE));

// A welding step at the rig (js/welding.js): two uprights cut from the part's tube, each fitted on its rail, tacked, welded and
// ground; then the welded piece comes along in his hands. onPart(f): how far he is. False: the rig is taken or he could not
function assemblyWeldPiece() {
      const g = new THREE.Group(), U = WOOD_U, look = new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.35, metalness: 0.8 }), bar = (len, x, y, up) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0143 * U, 0.0143 * U, len * U, 20), look); if (!up) m.geometry.rotateZ(Math.PI / 2); m.position.set(x * U, y * U, 0); m.castShadow = true; g.add(m); };
      bar(0.44, 0, 0.0143, false); bar(0.24, -0.14, 0.1486, true); bar(0.24, 0.14, 0.1486, true);
      return g;
    }
async function assemblyWeldStep(p, sub, step, onPart) {
      if (typeof weldTheJob !== 'function' || typeof weldPieceOnTable !== 'function') return false;
      const who = 'build:' + p.id, creation = { title: subProse(sub.name), material: 'steel', x: 0, z: 0 };
      if (typeof weldRigTake === 'function' && !weldRigTake(who)) return false;
      setCarriedObject(null);
      state.microPose = 'normal';
      let piece = null;
      try {
        piece = weldPieceOnTable(assemblyWeldPiece());
        const ok = (await weldTheJob(creation, onPart, { piece, parts: piece.userData.weldParts, title: creation.title, pallet: false })) === true;
        if (!ok) return false;
        // off the table in his hands, for the build
        await weldWalkTo('fit');
        const held = piece.clone(); held.position.set(0, 0, 0); held.userData.forBuild = true;
        const lay = piece; piece = null;
        setCarriedObject(held, 0, { from: lay });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
        if (lay.parent) lay.parent.remove(lay);
        return true;
      } finally {
        if (piece && piece.parent) piece.parent.remove(piece);
        if (typeof weldRigFree === 'function') weldRigFree(who);
      }
    }
// The welded piece he brings from the table to the build
function assemblyHasPiece() { let y = false; if (typeof carriedObject !== 'undefined' && carriedObject) carriedObject.traverse(o => { if (o.userData.forBuild) y = true; }); return y; }

// --- 1. Research: NetNode, then a bill of materials -------------------------------------------------
async function researchBuild(target, why = '', originLabel = 'Decided to Build Something Big') {
      const want = String(target || '').trim().slice(0, 60);
      if (!want) return false;
      const cur = activeBuild();
      if (cur) {
        state.speechBubble = `I'm still building the ${cur.bom.name.toLowerCase()} (${bomPercentBuilt(cur.bom)}% built). One big build at a time.`;
        renderAllUI();
        return 'busy-with-build';
      }
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const tplKey = bomTemplateFor(want);
      // No template and no AI key: he still reads about it at NetNode and works out a parts list from
      // what he reads (bomFromReading, js/shopmaker.js); only something far too big is refused
      if (!tplKey && !(typeof hasLLMKey === 'function' && hasLLMKey()) && typeof bomFromReading !== 'function') {
        state.speechBubble = `I couldn't find proper plans for ${aName(want)} on my own. I know how to build ${Object.values(BOM_TEMPLATES).map(t => t.name.toLowerCase()).join(', ')}.`;
        renderAllUI();
        return 'no-plans';
      }
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.microPose = 'normal';
        state.moodEmoji = '📐';
        state.moodTitle = `Researching how to build ${aName(want)}`.slice(0, 80);
        state.speechBubble = `I want to build a real ${want.toLowerCase()} from scratch. First I need the plans and a proper parts list.`;
        renderAllUI();
        if (!(await walkThere(cafe, 'NetNode'))) return false;   // (no plans read, no parts list: he tries again later)
        await sleepPace(2500);
        const titles = tplKey ? BOM_TEMPLATES[tplKey].wiki : [want];
        const readings = [];
        for (const t of titles) {
          let a = null;
          try { a = typeof wikiSummary === 'function' ? await wikiSummary(t) : null; } catch (e) {}
          if (a) readings.push({ title: a.title, url: a.url, extract: a.extract });
        }
        state.moodTitle = 'Writing the bill of materials';
        state.speechBubble = 'Now the bill of materials: every tube, rivet and bolt, counted.';
        renderAllUI();
        await sleepPace(5000);   // (he types it up, sitting there: the card was up for less than a second)
        if (!tplKey && !readings.length && typeof lookUpAnywhere === 'function') {
          try { const a = await lookUpAnywhere(want); if (a && a.extract) readings.push({ title: a.title || want, url: a.url || '', extract: a.extract }); } catch (e) {}
        }
        let bom = await bomFromAI(want, why, readings);
        const fromAI = Boolean(bom);
        if (!bom && tplKey) bom = bomFromTemplate(tplKey);
        if (!bom && typeof bomFromReading === 'function') bom = bomFromReading(want, readings);
        if (!bom) { state.speechBubble = `I couldn't work out a trustworthy parts list for ${aName(want)}.`; renderAllUI(); return 'no-plans'; }
        // Parts one of his shops can make are marked "I'll make this on the <machine>" (js/shopmaker.js)
        if (typeof makerMarkBomLines === 'function') makerMarkBomLines(bom);
        const p = { id: 'build-' + Date.now().toString(36), target: want, why: String(why || '').slice(0, 200), status: 'gathering', startedAt: Date.now(), fromAI, bom,
          readings: readings.map(r => r.title), tests: {}, parcels: 0, site: null };
        if (!state.buildProjects) state.buildProjects = [];
        state.buildProjects.unshift(p);
        if (state.buildProjects.length > 12) state.buildProjects.length = 12;
        claimWoodStockForBuild(p);
        siteFor(p);
        const lines = bomLineCount(bom), fasteners = bom.subs.reduce((n, s) => n + bomFastenerCount(s), 0);
        const verdict = `${bom.name}: ${bom.summary}. ${bom.subs.length} sub-assemblies, ${lines} lines, ${bomFmtQty(fasteners)} fasteners. Tools: ${bom.tools.map(t => t.name).join(', ')}. Skills: ${bom.skills.join(', ')}.`;
        state.webHistory.unshift({ query: `How to build ${aName(want)} from scratch`, time: 'Just now', verdict: verdict.slice(0, 600),
          hops: readings.map(r => ({ title: r.title, url: r.url, extract: r.extract.slice(0, 280) })) });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        state.moodTitle = `Planned ${aName(bom.name)}: ${lines} parts lines`.slice(0, 80);
        state.speechBubble = `I've planned it: ${bom.subs.length} sub-assemblies, ${lines} lines of parts and ${bomFmtQty(fasteners)} fasteners. I'm sending my human the lists.`;
        state.changedLatelySummary = `Wrote a bill of materials for ${aName(bom.name)}`;
        state.wonderLevel = Math.min(100, state.wonderLevel + 8);
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: `${bom.emoji} Planning ${aName(bom.name)}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I'm going to build ${aName(bom.name)} from scratch${why ? ` (${why.replace(/\.$/, '')})` : ''}. ${readings.length ? `I read ${readings.map(r => r.title).join(', ')}. ` : ''}I chose ${bom.summary}. ${fromAI ? 'I worked out' : 'I followed a proven plan for'} the bill of materials: ${bom.subs.map(s => `${s.name.toLowerCase()} (${s.lines.length} lines, ${bomFmtQty(bomFastenerCount(s))} fasteners)`).join('; ')}. I'll need ${bom.tools.length} tools and these skills: ${bom.skills.join(', ').toLowerCase()}.`
        });
        askForLists(p);
        showToast(`${bom.emoji} Kelo-1 planned ${aName(bom.name)} and sent you parts lists`);
        savePersistentBrainState();
        renderAllUI();
        renderBuildProjectsList();
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// --- 2. Lists for his human ------------------------------------------------------------------------
function openListRequests(p) {
      return state.requestsToUser.filter(r => r.category === 'bomlist' && r.listProject === p.id && !r.fulfilled);
    }

function listFullySent(p, subKey) {
      return bomListLines(p.bom, subKey).every(l => l.make || (l.sent || 0) >= l.qty || l.got >= l.qty);
    }

function addListRequest(p, subKey) {
      const tools = subKey === '__tools';
      const sub = p.bom.subs.find(s => s.key === subKey);
      const lines = bomListLines(p.bom, subKey).filter(l => l.got < l.qty && !l.make);
      if (!lines.length) return null;
      const req = {
        id: 'req-bom-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
        category: 'bomlist', icon: tools ? '🧰' : '📋', urgency: 'Parts list',
        title: tools ? `Tools for the ${p.bom.name.toLowerCase()}` : `Parts list: ${sub.name} (${p.bom.name.toLowerCase()})`,
        question: tools ? `To build the ${p.bom.name.toLowerCase()} properly I need the right tools. ${lines.map(l => plainName(l.name)).slice(0, 3).join(', ')}${lines.length > 3 ? ' and the rest' : ''}. Could you send whichever you can?`
          : `Here's everything the ${subProse(sub.name)} ${subIsPlural(sub.name) ? 'take' : 'takes'}, counted down to the last fastener (${bomFmtQty(bomFastenerCount(sub))} of them). Send all of it or just some, and I'll start as soon as it's all here.`,
        listProject: p.id, listSub: subKey, listRev: Date.now(), fulfilled: false, declined: false, userAnswer: ''
      };
      state.requestsToUser.unshift(req);
      return req;
    }

// Keep a few lists open at a time: the tools first, then the sub-assemblies in build order
function askForLists(p) {
      if (!p || !p.bom || p.status !== 'gathering') return 0;
      claimWoodStockForBuild(p);
      const open = openListRequests(p);
      let added = 0;
      const recentlyDeclined = key => state.requestsToUser.some(r => r.category === 'bomlist' && r.listProject === p.id && r.listSub === key && r.declined && Date.now() - (r.declinedAt || 0) < ASSEMBLY_REASK_MS);
      if (!open.some(r => r.listSub === '__tools') && p.bom.tools.some(t => !bomToolOwned(t) && !(t.sent > 0)) && !recentlyDeclined('__tools')) { if (addListRequest(p, '__tools')) added++; }
      let subsOpen = open.filter(r => r.listSub !== '__tools').length;
      for (const s of p.bom.subs) {
        if (subsOpen >= ASSEMBLY_LIST_WINDOW) break;
        if (s.built || listFullySent(p, s.key) || open.some(r => r.listSub === s.key) || recentlyDeclined(s.key)) continue;
        if (addListRequest(p, s.key)) { added++; subsOpen++; }
      }
      if (added) savePersistentBrainState();
      return added;
    }

function bomListCardHtml(req) {
      const p = buildProjectById(req.listProject);
      if (!p) return `<div class="ui-card ui-card-done text-xs text-slate-400">${escapeHtml(req.title)} (that build is gone)</div>`;
      const lines = bomListLines(p.bom, req.listSub);
      const sub = p.bom.subs.find(s => s.key === req.listSub);
      const id = escapeHtml(req.id);
      const kindTag = { f: 'fastener', c: 'consumable', tool: 'tool' };
      const rows = lines.map(l => {
        const sent = (l.sent || 0) >= l.qty, got = l.got >= l.qty;
        // A part he makes in one of his own shops: not something to send
        if (l.make) return `<div class="flex items-start gap-2 px-2 py-1.5 rounded-lg">
          <i class="ph-bold ph-wrench mt-0.5 text-slate-400" data-hud-emoji="🛠️" aria-hidden="true"></i>
          <span class="flex-1 text-2xs text-slate-200 leading-snug">${escapeHtml(l.name)} <span class="tabular-nums font-semibold text-white">× ${escapeHtml(bomFmtQty(l.qty))}</span> <span class="block text-2xs text-slate-400">I'll make this on the ${escapeHtml(l.makeOn || l.make)}</span></span>
          <span class="text-2xs tabular-nums shrink-0 ${got ? 'text-emerald-300' : 'text-slate-400'}">${got ? 'Made' : l.making ? 'Making' : 'My shop'}</span>
        </div>`;
        return `<label class="flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800/60 cursor-pointer">
          <input type="checkbox" class="bom-line-cb mt-0.5 accent-amber-400" data-req-id="${id}" data-line-id="${escapeHtml(l.id)}" ${sent || got ? 'disabled' : 'checked'} />
          <span class="flex-1 text-2xs text-slate-200 leading-snug">${escapeHtml(l.name)} <span class="tabular-nums font-semibold text-white">× ${escapeHtml(bomFmtQty(l.qty))}${l.unit ? ' ' + escapeHtml(l.unit) : ''}</span>${kindTag[l.kind] ? ` <span class="text-2xs text-slate-400">${kindTag[l.kind]}</span>` : ''}${l.fromLogs ? ` <span class="text-2xs text-emerald-300">(from ${escapeHtml(plainName(l.fromLogs).toLowerCase())})</span>` : ''}${l.forShop ? ` <span class="text-2xs text-slate-400">for my ${escapeHtml(typeof makerShopName === 'function' ? makerShopName(l.forShop) : l.forShop)}</span>` : ''}</span>
          <span class="text-2xs tabular-nums shrink-0 ${got ? 'text-emerald-300' : sent ? 'text-sky-300' : 'text-slate-400'}">${got ? (l.fromLogs ? 'In stock' : 'Here') : sent ? 'Sent' : `${bomFmtQty(Math.min(l.got, l.qty))}/${bomFmtQty(l.qty)}`}</span>
        </label>`;
      }).join('');
      const left = lines.filter(l => !l.make && (l.sent || 0) < l.qty && l.got < l.qty).length;
      const done = req.fulfilled || (!req.declined && !left);   // (nothing left to send)
      return `<div class="ui-card ${done ? 'ui-card-done' : ''}" data-bom-card="${id}">
        <div class="ui-section-head">
          <h4 class="ui-section-title min-w-0"><span class="text-base leading-none" aria-hidden="true">${escapeHtml(req.icon)}</span><span>${escapeHtml(req.title)}</span></h4>
          <span class="ui-section-meta ${done && !req.declined ? 'text-emerald-300' : req.declined ? 'text-rose-300' : ''}">${req.declined ? 'Not now' : req.fulfilled ? 'All sent' : done ? 'Nothing left to send' : `${lines.filter(l => !l.make).length - left}/${lines.filter(l => !l.make).length} sent`}</span>
        </div>
        <p class="text-sm text-slate-200 leading-relaxed font-serif italic">"${escapeHtml(req.question)}"</p>
        ${sub ? `<div class="ui-section-meta">${lines.length} lines · ${escapeHtml(bomFmtQty(bomFastenerCount(sub)))} fasteners · ${bomSubReceived(sub)}/${lines.length} received</div>` : ''}
        <div class="max-h-72 overflow-y-auto space-y-0.5 rounded-xl bg-slate-950/60 p-1">${rows}</div>
        <div class="flex flex-wrap gap-1.5">
          ${!done && !req.declined ? `<button data-req-id="${id}" class="bom-send-sel ui-btn ui-btn-primary flex-1">Send checked</button>
          <button data-req-id="${id}" class="bom-send-all ui-btn flex-1">Send all <span class="tabular-nums">(${left})</span></button>` : ''}
          <button data-req-id="${id}" class="bom-copy-text ui-btn ui-btn-sm">Copy as text</button>
          <button data-req-id="${id}" class="bom-copy-md ui-btn ui-btn-sm">Copy as Markdown</button>
          ${!done && !req.declined ? `<button data-req-id="${id}" class="bom-decline ui-btn ui-btn-sm ui-btn-quiet">Not now</button>` : ''}
        </div>
      </div>`;
    }

function copyToClipboard(text) {
      const fallback = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        } catch (e) {}
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(fallback);
        else fallback();
      } catch (e) { fallback(); }
    }

function bindBomListButtons(list) {
      const reqOf = btn => state.requestsToUser.find(r => r.id === btn.getAttribute('data-req-id'));
      const visitor = () => ((document.getElementById('visitorNameInput') || {}).value || 'curiousWanderer').trim();
      list.querySelectorAll('.bom-send-sel').forEach(btn => { btn.onclick = () => {
        const ids = [...list.querySelectorAll(`.bom-line-cb[data-req-id="${btn.getAttribute('data-req-id')}"]`)].filter(cb => cb.checked && !cb.disabled).map(cb => cb.getAttribute('data-line-id'));
        if (!ids.length) { showToast('Tick the parts you want to send first.'); return; }
        sendBomList(btn.getAttribute('data-req-id'), ids, visitor());
      }; });
      list.querySelectorAll('.bom-send-all').forEach(btn => { btn.onclick = () => sendBomList(btn.getAttribute('data-req-id'), null, visitor()); });
      list.querySelectorAll('.bom-copy-text, .bom-copy-md').forEach(btn => { btn.onclick = () => {
        const req = reqOf(btn), p = req && buildProjectById(req.listProject);
        if (!p) return;
        copyToClipboard(btn.classList.contains('bom-copy-md') ? bomListMarkdown(p.bom, req.listSub) : bomListText(p.bom, req.listSub));
        showToast(btn.classList.contains('bom-copy-md') ? 'Copied the list as Markdown' : 'Copied the list as text');
        if (typeof uiFlash === 'function') uiFlash(btn);
      }; });
      list.querySelectorAll('.bom-decline').forEach(btn => { btn.onclick = () => {
        const req = reqOf(btn);
        if (!req || req.fulfilled) return;
        Object.assign(req, { fulfilled: true, declined: true, declinedAt: Date.now(), userAnswer: 'Not now', listRev: Date.now() });
        if (typeof recordVisitorMemory === 'function') recordVisitorMemory(visitor(), `Said "not now" to my list: ${req.title}.`);
        state.speechBubble = "That's okay. Big builds take time; I'll ask again later.";
        savePersistentBrainState();
        renderAllUI();
      }; });
    }

// The human sends some or all of a list: it goes to the Post Office as one parts kit
function sendBomList(reqId, lineIds = null, visitor = 'curiousWanderer') {
      const req = state.requestsToUser.find(r => r.id === reqId && r.category === 'bomlist');
      const p = req && buildProjectById(req.listProject);
      if (!req || !p || req.fulfilled) return null;
      const tools = req.listSub === '__tools';
      const lines = bomListLines(p.bom, req.listSub).filter(l => !l.make && (l.sent || 0) < l.qty && l.got < l.qty && (!lineIds || lineIds.includes(l.id)));
      if (!lines.length) {
        if (typeof showToast === 'function') showToast('All remaining parts on this list are already sent or made in the workshop.');
        return null;
      }
      const sub = p.bom.subs.find(s => s.key === req.listSub);
      const name = tools ? `Tools for the ${p.bom.name.toLowerCase()} (${lines.length})` : `Parts kit: ${sub.name} (${lines.length} line${lines.length === 1 ? '' : 's'})`;
      const entry = postMail({ kind: 'parts', from: visitor, name, category: 'material', emoji: tools ? '🧰' : '📦', note: lines.slice(0, 6).map(bomLineLabel).join('; ') + (lines.length > 6 ? '…' : '') });
      if (!entry) return null;
      entry.parts = { project: p.id, sub: req.listSub, lines: lines.map(l => [l.id, l.qty]) };
      lines.forEach(l => {
        if (tools) { const t = p.bom.tools.find(x => 'tool-' + x.key === l.id); if (t) t.sent = 1; }
        else l.sent = l.qty;
      });
      req.listRev = Date.now();
      req.listSent = (req.listSent || 0) + lines.length;
      if (listFullySent(p, req.listSub)) { req.fulfilled = true; req.userAnswer = 'Sent'; }
      if (typeof recordVisitorMemory === 'function') recordVisitorMemory(visitor, `Sent me ${lines.length} line${lines.length === 1 ? '' : 's'} of my ${p.bom.name.toLowerCase()} list.`);
      askForLists(p);
      savePersistentBrainState();
      renderAllUI();
      renderBuildProjectsList();
      return entry;
    }

// A parts kit is opened at the Post Office: every line is counted against the bill of materials
async function openPartsParcel(parcel) {
      const info = parcel.parts;
      const p = info && buildProjectById(info.project);
      if (!p) return receiveItem(parcel.name, 'material', parcel.from, parcel.note, {
        type: 'request', emoji: parcel.emoji,
        onReceived: () => { if (typeof finishMailDelivery === 'function') finishMailDelivery(parcel); }
      });
      let lines = 0, toolsGot = [];
      info.lines.forEach(([id, qty]) => {
        if (String(id).startsWith('tool-')) {
          const t = p.bom.tools.find(x => 'tool-' + x.key === id);
          if (t && !bomToolOwned(t)) { state.toolInventory.unshift(t.name); state.unstoredItems.push(t.name); toolsGot.push(t.name); if (typeof noteSupplyArrived === 'function') noteSupplyArrived(t.name); }
          if (t) t.got = 1;
          return;
        }
        for (const s of p.bom.subs) { const l = s.lines.find(x => x.id === id); if (l) { if (l.fromLogs) { delete l.fromLogs; l.got = Math.min(l.qty, qty); } else { l.got = Math.min(l.qty, (l.got || 0) + qty); } lines++; } }
      });
      p.parcels = (p.parcels || 0) + 1;
      const sub = p.bom.subs.find(s => s.key === info.sub);
      state.giftLog.unshift({ type: 'request', name: parcel.name, category: 'material', emoji: parcel.emoji, from: parcel.from, note: parcel.note.slice(0, 200), time: parcel.time, reaction: '' });
      if (typeof finishMailDelivery === 'function') finishMailDelivery(parcel);
      if (state.giftLog.length > 30) state.giftLog.length = 30;
      state.chatLog.push({ sender: parcel.from, text: `📦 Sent Kelo-1: ${parcel.name}`, time: 'Just now', isBot: false });
      const complete = sub && bomSubComplete(sub);
      state.moodEmoji = p.bom.emoji;
      state.moodTitle = `Unpacked ${parcel.name.toLowerCase()}`.slice(0, 80);
      state.speechBubble = toolsGot.length ? `New tools for the ${p.bom.name.toLowerCase()}: ${toolsGot.map(n => n.toLowerCase()).join(', ')}. Thank you, ${parcel.from}!`
        : complete ? `Everything for the ${subProse(sub.name)} is here: ${sub.lines.length} lines and ${bomFmtQty(bomFastenerCount(sub))} fasteners, all counted. Thank you, ${parcel.from}!`
          : `${lines} lines of the ${sub ? sub.name.toLowerCase() : 'parts'} list arrived. ${sub ? `I have ${bomSubReceived(sub)} of ${sub.lines.length} now.` : ''} Thank you, ${parcel.from}!`;
      state.giftLog[0].reaction = state.speechBubble;
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
      state.requestsToUser.forEach(r => { if (r.category === 'bomlist' && r.listProject === p.id) r.listRev = Date.now(); });
      if (complete) state.diaryEntries.unshift({ time: 'Parts Arrived', location: 'Okanagan Post Office', mood: `📦 ${sub.name} kit complete`.slice(0, 80), vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, ${parcel.from} sent the last of the ${subProse(sub.name)} parts. I checked every line against my bill of materials: ${sub.lines.length} lines, ${bomFmtQty(bomFastenerCount(sub))} fasteners. Nothing missing.` });
      state.happiness = Math.min(100, state.happiness + 4);
      if (assemblyMeshes[p.id]) placeAssemblyMesh(p);
      savePersistentBrainState();
      renderAllUI();
      renderBuildProjectsList();
      await sleepPace(1500);
      return true;
    }

// --- Clearing the airfield ------------------------------------------------------------------------
// Valley trees standing where the airplane's wings and tail will be
function siteTreesInTheWay(p) {
      if (p.bom.site !== 'airfield' || typeof valleyTrees === 'undefined' || (p.site && p.site.inWorkshop)) return [];
      const site = siteFor(p);
      const rects = [[-0.9, 1.1, -5.2, 5.2], [-4.7, 2.1, -0.6, 0.6], [-4.6, -3.2, -1.5, 1.5]]; // [x0, x1, z0, z1] metres: wings, fuselage, tail (plus 1.5 m to walk round)
      return valleyTrees.filter(t => !t.removed && !t.hosting && rects.some(([x0, x1, z0, z1]) => {
        const c = Math.cos(-(site.rotY || 0)), s = Math.sin(-(site.rotY || 0));
        const dx = t.x - site.x, dz = t.z - site.z, mx = (dx * c + dz * s) / BUILD_MODEL_SCALE, mz = (-dx * s + dz * c) / BUILD_MODEL_SCALE;
        const pad = 1.5 + (t.obstacle ? t.obstacle.r : 0.5) / BUILD_MODEL_SCALE; // walk-around room
        return mx > x0 - pad && mx < x1 + pad && mz > z0 - pad && mz < z1 + pad;
      }));
    }

// Trees in the way come down the normal way (js/landscape.js chopTree): with an axe he knows how to use,
// each one a world edit with its stump and a stack of firewood logs
async function clearAirfield(p) {
      const trees = siteTreesInTheWay(p);
      if (!trees.length) { p.cleared = true; return true; }
      if (typeof chopTree !== 'function') return false;
      state.speechBubble = `There ${trees.length === 1 ? 'is a tree' : `are ${trees.length} trees`} where the ${aName(p.bom.name).replace(/^an? /, '')} will stand. They have to come down first.`;
      renderAllUI();
      for (const t of trees) {
        state.isPracticing = false; // chopTree starts its own job
        const r = await chopTree(t.x, t.z, `Clearing the site for the ${p.bom.name.toLowerCase()}`, 'Clearing the Airfield');
        state.isPracticing = true;
        if (r !== true) return false; // needs an axe, or to learn it first: he asked and comes back later
      }
      state.microPose = 'normal';
      p.cleared = !siteTreesInTheWay(p).length;
      savePersistentBrainState();
      return p.cleared;
    }

// --- 3. Building, sub-assembly by sub-assembly -----------------------------------------------------
function subReadiness(p, sub) {
      claimWoodStockForBuild(p);
      if (!bomSubComplete(sub)) return { ok: false, why: 'parts', missing: sub.lines.filter(l => l.got < l.qty) };
      const tools = subToolsMissing(p.bom, sub);
      if (tools.length) return { ok: false, why: 'tools', tools };
      return { ok: true };
    }

// --- Concrete foundations: footings and slabs are poured from ready-mix (his batch plant, or delivered),
// poured visibly at the site, and cure (CONCRETE_CURE_DAYS, js/plants.js) before anything is built on them.
const FOUNDATION_SUB_RE = /foundation|footing|slab|\bpad\b|\bbase\b|piers?/i;
const FOUNDATION_MIX_RE = /\bready-?mix\b|\bconcrete (for|footings?|piers?|slab|mix)\b|\bbags? of (concrete|cement)\b|\bconcrete mix\b/i;
function foundationNeedsPour(sub) {
      return Boolean(sub && FOUNDATION_SUB_RE.test(`${sub.key} ${sub.name}`) && sub.lines.some(l => FOUNDATION_MIX_RE.test(l.name)));
    }
function foundationPourOf(p) {
      const sub = p.bom.subs.find(x => x.pourId);
      return sub ? (state.concretePours || []).find(c => c.id === sub.pourId) || null : null;
    }
// Still curing? Then nothing goes on top yet. Returns the pour while it cures, else null.
function foundationCuring(p, sub = null) {
      const pour = foundationPourOf(p);
      if (!pour || (sub && sub.pourId === pour.id)) return null;
      return pour.stage === 'cured' ? null : pour;
    }

// Pour the footings or slab at the site: the forms, the pour from the mixer truck (or barrow), screed, cure
async function pourFoundation(p, sub, site) {
      const mix = typeof readyMixName === 'function' ? readyMixName() : null;
      const bagLine = sub.lines.find(l => /\bbags? of (concrete|cement)|concrete mix\b/i.test(l.name) && l.got >= l.qty);
      if (!mix && !bagLine) {
        // The load set in the drum or was used: it has to be batched (or delivered) again
        sub.lines.filter(l => FOUNDATION_MIX_RE.test(l.name) && /ready-?mix/i.test(l.name)).forEach(l => { l.got = 0; l.madeAt = null; l.casting = false; });
        state.speechBubble = `The ready-mix for the ${subProse(sub.name)} isn't here (concrete only stays workable a couple of hours). I'll batch a fresh load.`;
        renderAllUI();
        return false;
      }
      const r = Math.max(1.2, (p.bom.r || 3) * 0.9);
      const ang = site.rotY || 0;
      const existing = (state.concretePours || []).find(q => q.id === sub.activePour);
      const pour = existing || { id: typeof newEditId === 'function' ? newEditId('pour') : 'pour-' + Date.now().toString(36), type: 'concrete', kind: 'pad',
        x: Math.round((site.x - Math.cos(ang) * r / 2) * 10) / 10, z: Math.round((site.z + Math.sin(ang) * r / 2) * 10) / 10,
        toX: Math.round((site.x + Math.cos(ang) * r / 2) * 10) / 10, toZ: Math.round((site.z - Math.sin(ang) * r / 2) * 10) / 10,
        w: Math.round(r * 10) / 10, at: Date.now(), stage: 'forms', why: `The ${subProse(sub.name)} for my ${p.bom.name.toLowerCase()}`, forBuild: p.id,
        mix: mix ? ((plantStateOf('batch').loads || [])[0] || {}).mix || 'ready-mix' : 'bagged concrete', wc: 0.5 };
      if (!Array.isArray(state.concretePours)) state.concretePours = [];
      if (!existing) state.concretePours.push(pour);
      sub.activePour = pour.id;
      const truck = typeof findVehicle === 'function' ? findVehicle('mixer') : null;
      try {
        if (mix && truck && typeof driveVehicle === 'function' && typeof readyToOperate === 'function' && readyToOperate(truck.name, truck, { quiet: true })) {
          // (he could not get to the mixer truck: no pour; the forms come up and the ready-mix stays in the drum)
          if ((await driveVehicle(truck, { x: site.x + 4.5, z: site.z - 2.4 }, 'Driving the mixer truck to the footings')) === false) {
            state.concretePours = state.concretePours.filter(x => x !== pour);
            state.speechBubble = `I couldn't get to the mixer truck, so the ${subProse(sub.name)} waits for now.`;
            renderAllUI();
            return false;
          }
        }
        const stages = [['forms', 'Setting the forms', 'Forms set level and staked, and the rebar in.'], ['pouring', 'Pouring the concrete', mix ? 'Down the chute, spread into every corner.' : 'Mixing the bags in the barrow and shovelling it in.'], ['screeded', 'Screeding it level', 'Struck off level and floated. Now it has to cure.']];
        // (the screed is laid ready beside the forms before the concrete goes in, the shovel brought along with it)
        if (typeof jobToolBring === 'function' && (sub.pourStep || 0) < 12) await jobToolBring(/screed|bull float|concrete float|level/i, site.x - r / 2 - 1.6, site.z + r / 2 + 1.6, (sub.pourStep || 0) < 8 ? /shovel|spade/i : null);
        for (const [index, [stage, title, say]] of stages.entries()) {
          if (typeof holdJobTool === 'function') await holdJobTool(stage === 'screeded' ? /screed|bull float|concrete float|level/i : /shovel|spade/i, 'digging');
          state.moodTitle = `${p.bom.name} ${subProse(sub.name)}: ${title.toLowerCase()}`.slice(0, 80);
          state.speechBubble = say;
          if (stage === 'pouring' && truck) truck.pouring = true;
          renderAllUI();
          for (let i = 1; i <= 4; i++) {
            const part = index * 4 + i;
            if (part <= (sub.pourStep || 0)) continue;
            pour.stage = stage;
            if (typeof renderConcretePour === 'function') renderConcretePour(stage === 'forms' ? { ...pour } : pour, stage === 'forms' ? 0 : stage === 'pouring' ? i / 4 : 1);
            // He works from outside the forms, along one long side
            const len = Math.hypot(pour.toX - pour.x, pour.toZ - pour.z) || 1, ux = (pour.toX - pour.x) / len, uz = (pour.toZ - pour.z) / len, off = pour.w / 2 + 0.7;
            const t = (i - 0.5) / 4;
            const spot = { x: pour.x + (pour.toX - pour.x) * t - uz * off, z: pour.z + (pour.toZ - pour.z) * t + ux * off };
            state.targetPos = typeof openGroundNear === 'function' ? (openGroundNear(spot, 0.5) || spot) : spot;
            const goal = { ...state.targetPos };
            await waitForArrival(15000);
            if (Math.hypot(state.botPos.x - goal.x, state.botPos.z - goal.z) > 1) return false;
            state.botRotY = Math.atan2(pour.x + (pour.toX - pour.x) * t - state.botPos.x, pour.z + (pour.toZ - pour.z) * t - state.botPos.z);
            // (screenshots: window.__keloShotHold = 'pour' holds the pour half-way until cleared)
            if (stage === 'pouring' && i === 2 && window.__keloShotHold === 'pour') { window.__keloShotHeld = 'pour'; for (let k = 0; k < 600 && window.__keloShotHold === 'pour'; k++) await new Promise(res => setTimeout(res, 500)); window.__keloShotHeld = null; }
            const minutes = [6, 3, 4][index] * Math.max(1, r * r / 12);
            if (!(await assemblyWaitForWork(p, sub, 'pour' + part, jobMinutesMs(minutes / 4)))) return false;
            sub.pourStep = part;
            savePersistentBrainState();
          }
          if (truck) truck.pouring = false;
        }
        pour.stage = 'curing';
        pour.pouredAt = Date.now();
        if (typeof renderConcretePour === 'function') renderConcretePour(pour, 1);
        if (mix) useReadyMixFor(`the ${subProse(sub.name)} of my ${p.bom.name.toLowerCase()}`);
        delete sub.activePour; delete sub.pourStep;
        sub.pourId = pour.id;
        sub.pouredAt = pour.pouredAt;
        if (typeof gainSkill === 'function') gainSkill('pouring concrete', 'pouring concrete', 5);
        state.diaryEntries.unshift({ time: 'Pouring a Foundation', location: site.name || currentPlaceLabel(), mood: `🧱 Poured the ${subProse(sub.name)}`.slice(0, 80), vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I poured the ${subProse(sub.name)} for my ${p.bom.name.toLowerCase()} with ${mix ? 'ready-mix from my own batch plant' : 'bagged concrete'}: forms, rebar, pour, screed. Nothing goes on top until it has cured for ${CONCRETE_CURE_DAYS} days.` });
        savePersistentBrainState();
        return true;
      } catch (e) {
        console.warn('foundation pour', e);
        delete sub.activePour; delete sub.pourStep; delete sub.work;
        state.concretePours = state.concretePours.filter(c => c !== pour);
        if (typeof removeConcretePourMesh === 'function') removeConcretePourMesh(pour.id);
        return false;
      } finally {
        if (truck) truck.pouring = false;
      }
    }

async function buildNextSubAssembly(id, originLabel = 'Building Something Big') {
      const p = buildProjectById(id);
      if (!p || p.status !== 'gathering' || assemblyJobRunning) return false;
      const sub = nextSubToBuild(p);
      if (!sub) return false;
      const ready = subReadiness(p, sub);
      if (!ready.ok) {
        if (ready.why === 'tools') askForLists(p);
        return ready.why === 'tools' ? 'needs-tools' : 'needs-parts';
      }
      // A foundation that is still curing holds up everything that goes on it
      const curing = foundationCuring(p, sub);
      if (curing) {
        p.waitingOn = `the concrete cures (${concretePourAge(curing).toFixed(1)} of ${CONCRETE_CURE_DAYS} days)`;
        return 'curing';
      }
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      assemblyJobRunning = true;
      state.isPracticing = true;
      try {
        const site = siteFor(p);
        if (!p.cleared && p.bom.site === 'airfield' && !(await clearAirfield(p))) return 'clearing-site';
        const model = placeAssemblyMesh(p);
        // (panes of glass or sheet metal in what is left of this part: his cut-resistant gloves first, js/leathergloves.js)
        if (typeof gloveJob === 'function' && gloveJob(sub.lines.filter(l => l.stepAt < 0 || l.stepAt >= sub.stepsDone).map(l => l.name))) {
          await gloveJobOn();
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        }
        // The parts for a heavy piece of a build in the Workshop's hangar (bays 1 and 2) come on a pallet: the
        // forklift brings them from parking bay 1 to the build (js/forklift.js). Without it (or with no clear
        // way) he carries them. For the big hangar's bays 3 and 4 it takes the haul road (forkliftHaulPlan).
        if (site.inWorkshop && !sub.forked && !sub.stepsDone && (sub.weight || 0) >= (typeof FORKLIFT_PART_LB === 'number' ? FORKLIFT_PART_LB : Infinity) && typeof forkliftCarryBuildParts === 'function') {
          // (bays 3 and 4 are in the big hangar: the shop forklift takes the haul road there)
          const far = (site.bay || 1) >= 3;
          // (the big hangar's own forklift once he has bought it and put its charger up; until then he buys it
          // when he can afford it, and the shop's forklift takes the haul road)
          const north = far && typeof theNorthForklift === 'function' ? theNorthForklift() : null;
          if (far && !north && typeof forkliftNorthOrder === 'function') forkliftNorthOrder();
          let done = false;
          if (north && north.setUp) done = await forkliftNorthCarry(p, sub);
          else if (!far || typeof forkliftHaulPlan === 'function') done = await forkliftCarryBuildParts(p, sub, far ? forkliftHaulPlan : undefined);
          // (an empty pallet could not be fetched, js/emptypallets.js: the card says so and it waits, twice over; then by hand)
          const noPallet = !done && typeof flFetchHolds === 'function' ? flFetchHolds(north && north.setUp ? 'north' : 'shop') : null;
          if (noPallet) { p.waitingOn = noPallet; savePersistentBrainState(); return 'waiting'; }
          if (/^an empty pallet/.test(p.waitingOn || '')) p.waitingOn = null;
          if (done) { sub.forked = true; savePersistentBrainState(); }
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        }
        const spot = stepWorkSpot(p, sub, sub.steps[Math.min(sub.stepsDone, sub.steps.length - 1)]).pos;
        const n = sub.steps.length;
        if (typeof benchPartKey !== 'undefined') benchPartKey = `${p.bom.templateKey || ''}/${sub.key}`;
        // (the hand tools this part's bench steps want: they go over with the board in one walk, js/benchtools.js)
        const benchKinds = () => (typeof benchToolKind !== 'function' ? [] : [...new Set(sub.steps.map(q => benchToolKind(q, q.tool ? bomToolByKey(p.bom, q.tool) : null, stepWorkSpot(p, sub, q))).filter(Boolean))]);
        // (this part starts at the bench: the board and its tools come along)
        const first = sub.steps[Math.min(sub.stepsDone, n - 1)];
        if (typeof benchToolKind === 'function' && benchToolKind(first, first.tool ? bomToolByKey(p.bom, first.tool) : null, stepWorkSpot(p, sub, first)) && Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) > 1) benchKitCarry(benchKinds());
        state.currentLocKey = 'custom';
        state.customPlaceName = site.name;
        state.moodEmoji = p.bom.emoji;
        state.moodTitle = `Heading to ${site.name}`.slice(0, 80);
        state.speechBubble = `Everything for the ${subProse(sub.name)} is here. Measure twice, cut once.`;
        renderAllUI();
        state.moodTitle = `Building the ${subProse(sub.name)}`.slice(0, 80);
        renderAllUI();
        if (!(await assemblyWalkTo(spot))) { p.waitingOn = 'a clear way to the build'; return false; }
        if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        const face = buildSiteToWorld(site, 0, 0);
        state.botRotY = Math.atan2(face.x - state.botPos.x, face.z - state.botPos.z);
        // Footings or a slab: poured for real before the rest of this sub-assembly
        if (foundationNeedsPour(sub) && !sub.pourId && typeof renderConcretePour === 'function') {
          const poured = await pourFoundation(p, sub, site);
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
          if (!poured) return 'needs-parts';
        }
        // (the card says where he works at every step, also when he is there already, BUG-192)
        const sayPlace = ws => { state.currentLocKey = ws.locKey && TOWN_LOCATIONS[ws.locKey] ? ws.locKey : 'custom'; state.customPlaceName = state.currentLocKey === 'custom' ? ws.place : null; };
        for (let i = sub.stepsDone; i < n; i++) {
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
          const step = sub.steps[i];
          const ws = stepWorkSpot(p, sub, step);
          if (Math.hypot(ws.pos.x - state.targetPos.x, ws.pos.z - state.targetPos.z) > 0.5) {
            // (to the bench with the board and its tool; from it, the same two back to the build)
            const kit = typeof benchToolKind === 'function' ? benchToolKind(step, step.tool ? bomToolByKey(p.bom, step.tool) : null, ws) : null;
            const atBench = typeof benchJob !== 'undefined' && benchJob && Math.hypot(state.botPos.x - WORK_BENCH.x, state.botPos.z - WORK_BENCH.z) < 1;
            const act0 = assemblyStepAct(p, sub, step, i);
            // (over to the welding table: board and tools stay on the bench)
            if (atBench && act0.weld) { await benchToolRest(); await metalGlassesGo(false); }
            else if (atBench) await benchKitTake();
            else if (kit) benchKitCarry(benchKinds());
            else if (typeof setCarriedObject === 'function' && !assemblyHasPiece()) setCarriedObject(null);
            state.microPose = 'normal';
            sayPlace(ws);
            state.moodTitle = ws.bench ? `Taking the ${subProse(sub.name)} parts to ${ws.place}`.slice(0, 80) : `Back to the ${p.bom.name.toLowerCase()}`.slice(0, 80);
            renderAllUI();
            if (!(await assemblyWalkTo(ws.pos))) { p.waitingOn = `a clear way to ${ws.place}`; return false; }
            if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
          }
          state.botRotY = Math.atan2(ws.face.x - state.botPos.x, ws.face.z - state.botPos.z);
          const act = assemblyStepAct(p, sub, step, i), tool = act.tool;
          let kit = act.kind || null;
          sayPlace(ws);
          const stepLines = sub.lines.filter(l => l.stepAt === i);
          if (!sub.workTick) stepLines.forEach(l => { l.used = 0; });
          const counter = stepLines.filter(l => l.kind === 'f').sort((a, b) => b.qty - a.qty)[0] || stepLines.filter(l => l.kind === 'c')[0] || null;
          // (the card and his own words name this step before his hands go to it, BUG-197)
          const sayStep = () => { state.moodTitle = `${step.verb === 'weld' ? 'Welding: ' : ''}${step.say}`.slice(0, 80); state.speechBubble = `${step.say}${act.hold || tool ? ` with the ${plainName(act.hold || tool.name).toLowerCase()}` : ''}.`; renderAllUI(); };
          sayStep();
          const ticks = 5;
          const fasteners = stepLines.reduce((sum, l) => sum + (l.kind === 'f' ? l.qty : 0), 0);
          const tickMs = assemblyWorkMs(step.verb, fasteners) / ticks;
          const left = (ticks - (sub.workTick || 0)) * tickMs * ASSEMBLY_PACE;
          // Welding is done for real at the rig, part by part: how far he is there is how far the step is
          let welded = false;
          if (act.weld && ws.locKey === 'weld') {
            const at = sub.workTick || 0;
            welded = await assemblyWeldStep(p, sub, step, f => { const k = Math.min(ticks, Math.max(at, Math.floor(f * ticks))); if (k > (sub.workTick || 0)) tickDone(k); });
            sayPlace(ws); sayStep();
            if (p.status === 'paused' || p.status === 'abandoned') { p.partial = null; return 'interrupted'; }
            if (!welded) { p.partial = null; p.waitingOn = 'the welding table'; return false; }
          } else if (kit) { state.microPose = 'normal'; if (!(await benchToolWork(kit, benchKinds(), left))) { kit = null; holdAssemblyTool(null); assemblyPose('inspect'); } }
          else { holdAssemblyTool(tool, act.bare); assemblyPose(step.verb, act.hold, act.look); }
          for (let k = 1 + (sub.workTick || 0); k <= ticks; k++) {
            if (!welded && !(await assemblyWaitForWork(p, sub, i + ':' + step.verb + ':' + k, tickMs))) return 'interrupted';
            tickDone(k);
            if (p.status === 'paused' || p.status === 'abandoned') { p.partial = null; return 'interrupted'; }
          }
          function tickDone(k) {
            sub.workTick = k;
            savePersistentBrainState();
            const f = k / ticks;
            stepLines.forEach(l => { l.used = Math.round(l.qty * f * 100) / 100; });
            sub.lines.filter(l => l.stepAt < 0).forEach(l => { l.used = Math.round(l.qty * (i + f) / n * 100) / 100; });
            p.partial = { sub: sub.key, f };
            if (model) applyBuildProgress(model, p.bom, p.partial);
            state.speechBubble = counter
              ? `${step.say}. ${counter.name}: ${bomFmtQty(Math.max(0, Math.round((counter.qty - counter.used) * 100) / 100))} of ${bomFmtQty(counter.qty)}${counter.unit ? ' ' + counter.unit : ''} left.`
              : `${step.say}${act.hold || tool ? ` with the ${plainName(act.hold || tool.name).toLowerCase()}` : ''}.`;
            renderAllUI();
          }
          if (kit) await benchToolRest();
          delete sub.workTick;
          sub.stepsDone = i + 1;
          p.partial = null;
          if (typeof gainSkill === 'function' && step.verb !== 'fuel') gainSkill(`building: ${ASSEMBLY_VERB_SKILL[step.verb] || step.verb}`, ASSEMBLY_VERB_SKILL[step.verb] || step.verb, 2);
          savePersistentBrainState();
          renderBuildProjectsList();
        }
        if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        sub.built = true;
        sub.builtAt = Date.now();
        sub.lines.forEach(l => {
          l.used = l.qty;
          if (l.fromLogs) {
            const isLogs = typeof FIREWOOD_RE !== 'undefined' ? FIREWOOD_RE.test(l.fromLogs) : /firewood|\blogs?\b/i.test(l.fromLogs);
            if (!isLogs && typeof useUpItem === 'function') useUpItem(l.fromLogs, 1, { why: `on the ${p.bom.name.toLowerCase()}`, quiet: true });
            else if (typeof forgetItem === 'function') forgetItem(l.fromLogs);
          }
        });
        if (model) applyBuildProgress(model, p.bom);
        if (sub.key === 'fuel' || sub.lines.some(l => l.stepAt >= 0 && sub.steps[l.stepAt].verb === 'fuel' && /fuel|gasoline/i.test(l.name)))
          p.fuelGal = sub.lines.filter(l => /fuel|gasoline/i.test(l.name) && l.kind === 'c').reduce((n2, l) => n2 + l.qty, 0);
        const pct = bomPercentBuilt(p.bom);
        state.speechBubble = `The ${subProse(sub.name)} ${subIsPlural(sub.name) ? 'are' : 'is'} done! The ${p.bom.name.toLowerCase()} is ${pct}% built.`;
        state.changedLatelySummary = `Built the ${subProse(sub.name)} of his ${p.bom.name.toLowerCase()}`;
        state.happiness = Math.min(100, state.happiness + 5);
        state.diaryEntries.unshift({
          time: originLabel, location: site.name || currentPlaceLabel(), mood: `${p.bom.emoji} ${sub.name} built (${pct}%)`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I built the ${subProse(sub.name)} of my ${p.bom.name.toLowerCase()}: ${sub.steps.map(s => s.say.toLowerCase()).join('; ')}. ${bomFastenerCount(sub) ? `${bomFmtQty(bomFastenerCount(sub))} fasteners went in, every one counted. ` : ''}${sub.lines.some(l => l.kind === 'c') ? `I used up ${sub.lines.filter(l => l.kind === 'c').map(l => `${bomFmtQty(l.qty)}${l.unit ? ' ' + l.unit : ''} of ${l.name.toLowerCase()}`).join(', ')}. ` : ''}It's ${pct}% built now.`
        });
        if (p.bom.subs.every(s => s.built)) { p.status = 'testing'; state.speechBubble += ' Every part is on. Next: the inspections and tests.'; }
        else askForLists(p);
        savePersistentBrainState();
        renderAllUI();
        renderBuildProjectsList();
        return true;
      } finally {
        // (the board and its tools stay on the bench for the next part)
        if (typeof benchToolRest === 'function') { try { await benchToolRest(); } catch (e) { console.warn('bench tool', e); } }
        if (typeof metalGlassesGo === 'function') { try { await metalGlassesGo(false); } catch (e) { console.warn('glasses', e); } }
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
        state.proceduralMotion = { ...(state.proceduralMotion || {}), sparkBurst: false };
        // (done in the Workshop for now: out by a door with a clear way, not through the wall)
        if (typeof workshopWalkOut === 'function') { try { await workshopWalkOut(); } catch (e) { console.warn('walk out', e); } }
        if (typeof gloveJobDone === 'function') gloveJobDone();
        state.isPracticing = false;
        assemblyJobRunning = false;
      }
    }

// --- 4. Inspections and tests ---------------------------------------------------------------------
function weightAndBalance(bom) {
      const cg = bom.cg || { min: -999, max: 999, pilot: 170, pilotArm: 30, fuelLb: 0, fuelArm: 0, maxGross: 99999 };
      const empty = bom.subs.reduce((n, s) => n + s.weight, 0);
      const moment = bom.subs.reduce((n, s) => n + s.weight * s.arm, 0);
      const emptyCg = empty ? moment / empty : 0;
      const gross = empty + cg.pilot + cg.fuelLb;
      const grossCg = (moment + cg.pilot * cg.pilotArm + cg.fuelLb * cg.fuelArm) / gross;
      return { empty, emptyCg, gross, grossCg, ok: grossCg >= cg.min && grossCg <= cg.max && emptyCg >= cg.min - 4 && gross <= cg.maxGross, cg };
    }

async function runBuildTests(id, originLabel = 'Inspecting the Build') {
      const p = buildProjectById(id);
      if (!p || p.status !== 'testing' || assemblyJobRunning) return false;
      // A foundation that is still curing holds up everything that goes on it
      const curing = foundationCuring(p);
      if (curing) {
        p.waitingOn = `the concrete cures (${concretePourAge(curing).toFixed(1)} of ${CONCRETE_CURE_DAYS} days)`;
        return 'curing';
      }
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      assemblyJobRunning = true;
      state.isPracticing = true;
      try {
        const site = siteFor(p);
        placeAssemblyMesh(p);
        state.currentLocKey = 'custom';
        state.customPlaceName = site.name;
        const inspectAt = Number.isFinite(site.standX) && p.bom.site === 'bench' && !site.inWorkshop ? { x: site.standX, z: site.standZ } : buildStandAt(site, 0.8, 1.8, p.bom.r);
        state.moodEmoji = '🔍';
        state.moodTitle = `Inspecting the ${p.bom.name.toLowerCase()}`;
        renderAllUI();
        if (!(await assemblyWalkTo(inspectAt))) return false;
        if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        for (const t of p.bom.tests) {
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
          if (p.tests[t.key] && p.tests[t.key].ok) continue;
          state.moodTitle = `${t.name}`.slice(0, 80);
          let result = { ok: true, note: t.how };
          if (t.key === 'wb') {
            holdAssemblyTool(bomToolByKey(p.bom, 'scales'));
            assemblyPose('inspect');
            const wb = weightAndBalance(p.bom);
            result = { ok: wb.ok, note: `Empty weight ${Math.round(wb.empty)} lb, empty CG ${wb.emptyCg.toFixed(1)} in. aft of the leading edge; with me (${wb.cg.pilot} lb) and ${wb.cg.fuelLb} lb of fuel: ${Math.round(wb.gross)} lb at ${wb.grossCg.toFixed(1)} in. (limits ${wb.cg.min}–${wb.cg.max} in.)` };
            state.speechBubble = `Weighing it on the three scale pads... ${result.note}. ${wb.ok ? 'Inside the limits!' : 'Out of limits!'}`;
          } else if (t.key === 'runup') {
            assemblyPose('inspect');
            const fuel = p.fuelGal || 0;
            if (fuel < 1) { result = { ok: false, note: 'No fuel in the tanks for the run-up.' }; state.speechBubble = result.note; }
            else {
              const m = assemblyMeshes[p.id], prop = m && m.userData.inner.userData.prop;
              const phases = ['Chocks in, brakes on, stick back. Primer, choke... it fires!', 'Warming up at 2,500 rpm until the coolant reaches 50 °C.', 'Ignition check: A drops 150 rpm, B drops 160. Both well under 300.', 'Full power: 6,100 rpm static, EGT 1,150 °F, temperatures steady.', 'Back to idle at 1,900 rpm, then the kill switches. Engine off.'];
              for (let i = 0; i < phases.length; i++) {
                state.speechBubble = phases[i];
                renderAllUI();
                const until = Date.now() + 1600 * ASSEMBLY_PACE;
                // (the prop's speed in turns per second, drawn every frame)
                let last = Date.now();
                while (Date.now() < until) { const now = Date.now(); if (prop) prop.rotation.x += (i === 3 ? 35 : i === 4 ? 5 : 17.5) * Math.min(0.25, (now - last) / 1000); last = now; await keloNextFrame(); if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted'; }
              }
              p.fuelGal = Math.round((fuel - 1) * 10) / 10;
              result = { ok: true, note: 'Static 6,100 rpm, ignition drops 150/160 rpm, EGT 1,150 °F, coolant 65 °C, idle 1,900 rpm. Used 1 gal of fuel.' };
            }
          } else {
            assemblyPose('inspect');
            state.speechBubble = `${t.name}: ${t.how}.`;
          }
          p.tests[t.key] = { ok: result.ok, at: Date.now(), note: result.note.slice(0, 240), name: t.name };
          renderAllUI();
          renderBuildProjectsList();
          await sleepPace(Math.max(2600, typeof jobMs === 'function' ? jobMs('assembly.inspect') : 0));   // js/jobtimes.js assembly.inspect
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
          if (!result.ok) {
            state.speechBubble = `${t.name} didn't pass: ${result.note} I won't use it until it does.`;
            savePersistentBrainState();
            return 'test-failed';
          }
        }
        if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        p.status = 'complete';
        p.inspectedAt = Date.now();
        if (typeof gainSkill === 'function') gainSkill('building: inspecting work', 'inspecting work', 4);
        state.moodEmoji = p.bom.emoji;
        state.moodTitle = `The ${p.bom.name.toLowerCase()} passed every inspection`;
        state.speechBubble = `It passed ${p.bom.tests.map(t => t.name.toLowerCase()).join(', ')}. My ${p.bom.name.toLowerCase()} is finished!`;
        state.diaryEntries.unshift({
          time: originLabel, location: site.name || currentPlaceLabel(), mood: `${p.bom.emoji} Finished and inspected`.slice(0, 80), vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, my ${p.bom.name.toLowerCase()} is finished: ${bomLineCount(p.bom)} lines of parts, ${bomFmtQty(p.bom.subs.reduce((n, s) => n + bomFastenerCount(s), 0))} fasteners, every one counted in. ${p.bom.tests.map(t => `${t.name}: ${p.tests[t.key].note}`).join(' ')}`
        });
        if (typeof bumpLifeStat === 'function') bumpLifeStat('builds');
        state.happiness = Math.min(100, state.happiness + 15);
        savePersistentBrainState();
        renderAllUI();
        renderBuildProjectsList();
        setTimeout(() => finishBuild(p.id), 500);
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
        state.isPracticing = false;
        assemblyJobRunning = false;
      }
    }

// A finished build joins his world: a vehicle, a thing he owns, or a building that stays put
function finishBuild(id) {
      const p = buildProjectById(id);
      if (!p || p.status !== 'complete') return false;
      const bom = p.bom;
      if (bom.vehicle === 'plane' && !pilotTrained()) return 'needs-training';
      if (bom.vehicle) {
        const name = bom.item;
        if (!state.toolInventory.includes(name)) state.toolInventory.push(name);
        const v = registerVehicle(name) || state.vehicles.find(x => x.name === name);
        if (v) {
          if (bom.vehicle === 'plane') { const s = siteFor(p); Object.assign(v, { x: s.x, z: s.z, rotY: s.rotY }); }
          if (bom.vehicle === 'plane' || bom.vehicle === 'kart') v.fuel = Math.max(0, Math.min(100, Math.round((p.fuelGal || 0) / (bom.vehicle === 'plane' ? 10 : 1) * 100)));
          p.vehicleId = v.id;
        }
        state.unstoredItems = state.unstoredItems.filter(n => n !== name);
      } else if (bom.itemKind === 'toy') {
        state.toys.unshift({ name: bom.item, emoji: bom.emoji, from: 'my own workbench' });
        state.unstoredItems.push(bom.item);
      } else if (bom.itemKind === 'tool') {
        state.toolInventory.unshift(bom.item);
        state.unstoredItems.push(bom.item);
      } else if (bom.itemKind === 'thing') {
        // A practical thing he built (its kind and uses were registered when he planned it, js/shopmaker.js)
        state.belongings.unshift({ name: bom.item, category: 'made', emoji: bom.emoji, from: 'his own build' });
        state.unstoredItems.push(bom.item);
        if (typeof putAwayItems === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
      } else {
        const s = siteFor(p);
        if (!p.obstacle && bom.site !== 'tree') { worldObstacles.push({ x: s.x, z: s.z, r: bom.r || 2 }); p.obstacle = true; }
      }
      p.status = 'finished';
      p.finishedAt = Date.now();
      if (bom.vehicle || bom.itemKind) removeAssemblyMesh(p.id);
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      state.changedLatelySummary = `Finished building ${aName(bom.name)} from scratch`;
      savePersistentBrainState();
      renderAllUI();
      renderBuildProjectsList();
      return true;
    }

// --- 5. Learning to fly, then flying -----------------------------------------------------------------
function pilotTrained() {
      const t = state.pilotTraining || {};
      const s = typeof skillOf === 'function' ? skillOf('flying airplane') : null;
      return Boolean(t.groundSchoolAt && t.taxiRuns >= 3 && state.knowHow && state.knowHow.airplane && s && s.level >= 1);
    }

async function learnToFly(originLabel = 'Learning to Fly') {
      const p = (state.buildProjects || []).find(x => x.bom && x.bom.vehicle === 'plane' && (x.status === 'complete' || x.status === 'finished'));
      if (!p || pilotTrained() || assemblyJobRunning) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      assemblyJobRunning = true;
      state.isPracticing = true;
      if (!state.pilotTraining) state.pilotTraining = { groundSchoolAt: null, taxiRuns: 0 };
      const tr = state.pilotTraining;
      try {
        if (!tr.groundSchoolAt) {
          const cafe = TOWN_LOCATIONS.cyber;
          state.currentLocKey = 'cyber';
          state.customPlaceName = null;
          state.targetPos = { x: cafe.x, z: cafe.z };
          state.moodEmoji = '📘';
          state.moodTitle = 'Ground school at NetNode';
          state.speechBubble = "Building an airplane doesn't make me a pilot. Ground school first.";
          renderAllUI();
          if (!(await walkThere(cafe, 'NetNode'))) return false;   // (no ground school from where he stopped)
          const hops = [];
          for (const t of ['Flight training', 'Ultralight aviation', 'Stall (fluid dynamics)']) { let a = null; try { a = typeof wikiSummary === 'function' ? await wikiSummary(t) : null; } catch (e) {} if (a) hops.push({ title: a.title, url: a.url, extract: a.extract.slice(0, 280) }); }
          await sleepPace(3000);
          tr.groundSchoolAt = Date.now();
          state.knowHow.airplane = { at: Date.now(), from: 'Ground school', how: GEAR_KNOWHOW.find(g => g.key === 'airplane').how };
          state.webHistory.unshift({ query: 'Ground school: how to fly an ultralight', time: 'Just now', verdict: 'Lift, weight, thrust and drag; stalls and spins; the preflight walk-around; radio calls; and never fly over what you can\'t glide away from.', hops });
          if (state.webHistory.length > 12) state.webHistory.length = 12;
          state.diaryEntries.unshift({ time: originLabel, location: 'NetNode Cyber Cafe', mood: '📘 Ground school', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: 'Dear Diary, I did ground school: lift and drag, the stall, weight and balance, the preflight walk-around. Next is taxi practice on my own strip before I ever leave the ground.' });
          savePersistentBrainState();
        }
        // Taxi practice: rolling down the strip and back, feeling the rudder and brakes
        const site = siteFor(p);
        const m = assemblyMeshes[p.id] || (p.status === 'complete' ? placeAssemblyMesh(p) : null);
        state.currentLocKey = 'custom';
        state.customPlaceName = site.name;
        state.moodEmoji = '🛫';
        state.moodTitle = 'Taxi practice on his strip';
        renderAllUI();
        if (!(await assemblyWalkTo(buildStandAt(site, -0.15, -1.6)))) return false;
        while (tr.taxiRuns < 3) {
          state.speechBubble = ['First taxi run: slow, stick back, feet busy on the rudder.', 'Faster now: tail up, then back down. Brakes gently.', 'A crow hop: wheels just off, then straight back down. I can feel it fly!'][tr.taxiRuns] || 'Another taxi run.';
          renderAllUI();
          if (m) {
            const start = m.position.clone(), dir = new THREE.Vector3(Math.cos(site.rotY), 0, -Math.sin(site.rotY));
            // Time-based, so a slow computer takes the same few seconds per run
            const dur = 5000 * ASSEMBLY_PACE, ran = keloClock();
            for (;;) {
              const k = Math.min(1, ran() / dur), f = k <= 0.5 ? k * 2 : 2 - k * 2;
              m.position.copy(start).addScaledVector(dir, f * 4.5);
              m.position.y = start.y + (tr.taxiRuns === 2 && k > 0.3 && k < 0.55 ? 0.35 : 0);
              const prop = m.userData.inner.userData.prop;
              if (prop) prop.rotation.x = ran() / 1000 * 15;
              if (k >= 1) break;
              await keloNextFrame();
            }
            m.position.copy(start);
          } else await sleepPace(3000);
          tr.taxiRuns += 1;
          if (typeof gainSkill === 'function') gainSkill('flying airplane', 'flying the airplane', 3);
          savePersistentBrainState();
        }
        state.speechBubble = pilotTrained() ? "Ground school done and three good taxi runs. I'm ready to fly it." : 'More practice before I fly.';
        state.diaryEntries.unshift({ time: originLabel, location: site.name, mood: '🛫 Taxi practice', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: 'Dear Diary, three taxi runs up and down my strip, the last one a little crow hop. The airplane wants to fly. So do I.' });
        savePersistentBrainState();
        renderAllUI();
        if (pilotTrained() && p.status === 'complete') finishBuild(p.id);
        return true;
      } finally {
        state.isPracticing = false;
        state.microPose = 'normal';
        assemblyJobRunning = false;
      }
    }

function builtAirplane() {
      const p = (state.buildProjects || []).find(x => x.bom && x.bom.vehicle === 'plane' && x.status === 'finished' && x.vehicleId);
      const v = p && state.vehicles.find(x => x.id === p.vehicleId);
      return v ? { p, v } : null;
    }

// Fly his own airplane: off the strip over the lake, a circuit, and back down
async function flyBuiltAirplane(originLabel = 'Flying His Own Airplane') {
      // (the finished one, if he has one and is building another)
      const planes = (state.buildProjects || []).filter(x => x.bom && x.bom.vehicle === 'plane');
      const plane = planes.find(x => x.status === 'finished' || x.status === 'complete') || planes[0];
      if (!plane) return 'no-plane';
      if (plane.status !== 'finished' && plane.status !== 'complete') { state.speechBubble = bomPercentBuilt(plane.bom) >= 100 ? "My airplane is built, but it doesn't fly until it has passed every inspection and test." : `My airplane is only ${bomPercentBuilt(plane.bom)}% built. It doesn't fly until it's finished and inspected.`; renderAllUI(); return 'not-built'; }
      if (!pilotTrained()) return learnToFly();
      const b = builtAirplane();
      if (!b) return finishBuild(plane.id) ? 'registered' : false;
      const { v, p } = b;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'not-ready';
      state.isPracticing = true;
      try {
        // (it flies from the north yard's field: over the pass on its trailer first, js/planehaul.js; false: it could not get there)
        const over = typeof planeToField === 'function' ? await planeToField(originLabel) : true;
        if (over !== true) return over;
        const site = siteFor(p);
        // From the hangar he pushes it out through the big door onto the apron first; the strip runs
        // from there straight out toward the lake
        const start = site.inWorkshop ? hangarExitFor(site) : { x: site.x, z: site.z };
        const run = planeRunwayDir(site);
        // Trees on the takeoff strip come down first (the normal way, with his axe)
        const field = typeof planeFieldFor === 'function' && site.inWorkshop ? planeFieldFor(start) : null;   // (js/planefield.js: the strip on the open field)
        if (planeFieldBusy(field)) { state.speechBubble = 'The runway is being built on the field, so there is no flying from here until it is done.'; renderAllUI(); return 'runway-work'; }
        const trees = field ? [] : runwayTreesInTheWay(start, run);
        if (trees.length) {
          state.speechBubble = `There ${trees.length === 1 ? 'is a tree' : `are ${trees.length} trees`} on my takeoff strip. ${trees.length === 1 ? 'It has' : 'They have'} to come down before I fly.`;
          renderAllUI();
          for (const t of trees) {
            state.isPracticing = false; // chopTree starts its own job
            const r = typeof chopTree === 'function' ? await chopTree(t.x, t.z, 'Clearing his takeoff strip', 'Clearing the Strip') : 'no-axe';
            state.isPracticing = true;
            if (r !== true) return 'clearing-strip';
          }
          if (runwayTreesInTheWay(start, run).length) return 'clearing-strip';
        }
        state.moodEmoji = '✈️';
        state.moodTitle = 'Preflight check';
        state.speechBubble = 'Preflight walk-around: fuel, oil, controls, prop, tyres. All good. Clear prop!';
        renderAllUI();
        if (site.inWorkshop && !(await planeClearWay(v, { x: v.x, z: v.z }, start))) return false;
        if (field && !(await planeFieldClear(v, field, start))) return false;
        if (site.inWorkshop && (await pushPlane(v, start, 'Pushing his airplane out of the hangar')) === false) return false;
        // Nose down the strip (it already is, coming out of the hangar)
        if ((await turnPlaneTo(v, Math.atan2(-run.z, run.x), 'Lining his airplane up on the strip')) === false) return false;
        const flown = await flyPlaneCircuit(v, start, run);
        if (!flown) return false;
        // Rolled out (or taxied back to the apron) facing home: he swings the tail round so the nose points away from the door again,
        // then pushes it back in tail first
        await turnPlaneTo(v, site.rotY || 0, 'Turning his airplane around');
        if (site.inWorkshop) {
          if ((await pushPlane(v, start, 'Pushing his airplane back to the hangar door')) !== false) await pushPlane(v, { x: site.x, z: site.z }, 'Pushing his airplane back into the hangar');
        }
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        if (typeof planeParkAfterFlight === 'function') await planeParkAfterFlight();
        const first = !p.firstFlightAt;
        if (first) p.firstFlightAt = Date.now();
        state.moodEmoji = '✈️';
        state.moodTitle = first ? 'First flight in the airplane he built!' : 'Flew his airplane';
        state.speechBubble = first ? 'I flew! In an airplane I built myself, tube by tube and rivet by rivet.' : 'What a flight. The valley looks so small from up there.';
        state.diaryEntries.unshift({ time: originLabel, location: site.name, mood: `✈️ ${first ? 'First flight' : 'Flew'}`, vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: first ? 'Dear Diary, today I flew the airplane I built. Every tube, rib and rivet passed through my hands, and it carried me up over the lake and brought me home.' : 'Dear Diary, I took my airplane up over the lake again.' });
        state.happiness = Math.min(100, state.happiness + (first ? 20 : 6));
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isPracticing = false;
      }
    }

// Out on the apron in front of the hangar door, lined up so both wing tips clear the door frame
function hangarExitFor(site) {
      const d = site.door, fp = buildFootprint('ultralight');
      if (!d) return { x: site.x, z: site.z + 12 };
      const half = fp.width / 2 + 0.3;
      const x = Math.min(d.x + d.w / 2 - half, Math.max(d.x - d.w / 2 + half, site.x));
      return { x, z: d.z + (d.facing === 'north' ? -3.2 : 3.2) };
    }

// What he left standing in the airplane's way (from: where it is, to: where it is pushed) drives off to the side first
function planeWayInWay(v, from, to) {
      const m = vehicleMeshes[v.id], e = m && typeof vsExtent === 'function' && vsExtent(v.id, m); if (!e) return [];
      const L = Math.hypot(to.x - from.x, to.z - from.z), a = L > 0.1 ? Math.atan2(-(to.z - from.z), to.x - from.x) : v.rotY || 0, ux = Math.cos(a), uz = -Math.sin(a), long = Math.max(e.x1, -e.x0);
      const lane = [{ x: (from.x + to.x) / 2, z: (from.z + to.z) / 2, ux, uz, hl: L / 2 + long + 0.3, hw: e.half + 0.3, y0: -50, y1: 50 }], near = [];
      vsVehiclesNear(lane[0].x, lane[0].z, lane[0].hl + lane[0].hw, new Set([v.id]), near);
      return [...vsTouches(lane, near, 0).keys()].map(w => w.id).filter(id => (state.vehicles || []).some(q => q.id === id));
    }
async function planeClearWay(v, from, to) {
      if (typeof smMakeWay !== 'function' || typeof vsTouches !== 'function') return true;
      const lane = (x, z, r) => { const L = Math.hypot(to.x - from.x, to.z - from.z) || 1, ux = (to.x - from.x) / L, uz = (to.z - from.z) / L, s = (x - from.x) * ux + (z - from.z) * uz, w = Math.abs(-(x - from.x) * uz + (z - from.z) * ux); return s < -8 - r || s > L + 5 + r || w > 8.5 + r; };
      return smMakeWay(() => planeWayInWay(v, from, to), lane, 'my airplane');
    }

// Where he holds the airplane to push or turn it: at the tail, hands on the fuselage
const PLANE_TAIL_HOLD = 6.85;   // (its rudder ends at 6.27: he stood in it)
// Where he holds it: behind the tail, or (when the hangar's back wall is in the way) a little closer in or to
// one side of the tail; the hold he could walk to is kept for the whole push or turn (no jump between them)
const planeHoldOf = new Map();
// (outside the tailplane, 2.1 out to each side and 4.24 to 6.27 back, or in front of it at the tail cone)
const PLANE_HOLDS = [[PLANE_TAIL_HOLD, 0], [PLANE_TAIL_HOLD, 1.6], [PLANE_TAIL_HOLD, -1.6], [5.2, 2.6], [5.2, -2.6], [3.6, 0.95], [3.6, -0.95]];
function planeTailSpot(v, rotY = v.rotY || 0) {
      const [back, side] = planeHoldOf.get(v.id) || PLANE_HOLDS[0];
      return { x: v.x - Math.cos(rotY) * back + Math.sin(rotY) * side, z: v.z + Math.sin(rotY) * back + Math.cos(rotY) * side };
    }

// He walks over to the tail (no jumping there), then holds on. False when he could not get there: then
// nothing is pushed (holdPlaneTail would put him at the tail every frame).
async function walkToPlaneTail(v) {
      for (const hold of PLANE_HOLDS) {
        planeHoldOf.set(v.id, hold);
        const tail = planeTailSpot(v);
        if (Math.hypot(state.botPos.x - tail.x, state.botPos.z - tail.z) <= 0.4) return true;
        if (await keloGoTo(tail, 30000, 2)) return true;
      }
      planeHoldOf.delete(v.id);
      state.speechBubble = "I can't get round to the tail from here, so the plane stays put.";
      if (typeof renderAllUI === 'function') renderAllUI();
      return false;
    }

// His hands on it while he pushes or turns it: for each hand the point of the airplane nearest to where that hand would
// reach out to (he stood behind it with his palms up to 55 cm off it), found once as he takes hold and kept on it as it
// rolls. Nothing within his reach there: that hand stays as it is.
const PLANE_GRIP = { side: 0.2, up: 1.0, ahead: 0.42, most: 0.6 };   // metres
function planeGrips(v) {
      const m = vehicleMeshes[v.id], U = 1.6;
      if (!m || !keloGroup) return null;
      m.updateMatrixWorld(true);
      const f = { x: Math.sin(state.botRotY), z: Math.cos(state.botRotY) }, y = getIslandGroundHeight(state.botPos.x, state.botPos.z);
      const want = s => new THREE.Vector3(state.botPos.x + (f.x * PLANE_GRIP.ahead + f.z * s * PLANE_GRIP.side) * U, y + PLANE_GRIP.up * U, state.botPos.z + (f.z * PLANE_GRIP.ahead - f.x * s * PLANE_GRIP.side) * U);
      const hands = { l: want(1), r: want(-1) }, best = { l: PLANE_GRIP.most * U, r: PLANE_GRIP.most * U }, out = {};
      const tri = new THREE.Triangle(), q = new THREE.Vector3(), w = new THREE.Vector3(), box = new THREE.Box3();
      m.traverse(o => {
        if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        for (const h of ['l', 'r']) {
          if (box.distanceToPoint(hands[h]) >= best[h]) continue;
          const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
          for (let i = 0; i + 2 < n; i += 3) {
            const at = k => (I ? I.getX(i + k) : i + k);
            tri.a.fromBufferAttribute(P, at(0)).applyMatrix4(o.matrixWorld); tri.b.fromBufferAttribute(P, at(1)).applyMatrix4(o.matrixWorld); tri.c.fromBufferAttribute(P, at(2)).applyMatrix4(o.matrixWorld);
            tri.closestPointToPoint(hands[h], q);
            const d = q.distanceTo(hands[h]);
            if (d < best[h]) { best[h] = d; out[h] = m.worldToLocal(w.copy(q)).clone(); }
          }
        }
      });
      return out.l || out.r ? out : null;
    }
// Takes hold of it; the function returned lets go again
function planeTakeHold(v) {
      const g = typeof setKeloReach === 'function' ? planeGrips(v) : null;
      if (!g) return () => {};
      const at = {}, fn = () => {
        const m = vehicleMeshes[v.id];
        if (!m) return null;
        m.updateMatrixWorld(true);
        for (const h of ['l', 'r']) if (g[h]) at[h] = m.localToWorld((at[h] || new THREE.Vector3()).copy(g[h]));
        return at;
      };
      setKeloReach(fn, 600000);
      return () => clearKeloReach(fn);
    }

// Moving him along with the plane he is pushing: small steps only (anything bigger he walks)
function holdPlaneTail(v) {
      const tail = planeTailSpot(v);
      state.botPos = { ...tail };
      state.targetPos = { ...tail };
      state.botRotY = Math.atan2(v.x - tail.x, v.z - tail.z);
    }

// The last step to it: he stopped up to 25 cm short of it and was put there, and turned to it, in one frame (BUG-411)
async function planeStepIn(v) {
      const to = planeTailSpot(v), a = { ...state.botPos }, r0 = state.botRotY || 0, want = Math.atan2(v.x - to.x, v.z - to.z), turn = Math.atan2(Math.sin(want - r0), Math.cos(want - r0));
      const d = Math.hypot(to.x - a.x, to.z - a.z); if (typeof keloTween !== 'function' || (d < 0.03 && Math.abs(turn) < 0.05)) return;
      await keloTween(200 + d * 700 + Math.abs(turn) * 250, k => { const e = k * k * (3 - 2 * k); state.botPos = { x: a.x + (to.x - a.x) * e, z: a.z + (to.z - a.z) * e }; state.targetPos = { ...state.botPos }; state.botRotY = r0 + turn * e; });
    }

// An ultralight is light enough to push by hand: he walks it in or out, the plane rolling ahead of him
async function pushPlane(v, to, label, skip = []) {   // (skip: ids of what it may stand over, the trailer whose ramp it is pushed up to)
      const from = { x: v.x, z: v.z }, dist = Math.hypot(to.x - from.x, to.z - from.z);
      if (dist < 0.1) return;
      state.moodEmoji = '✈️';
      state.moodTitle = label;
      state.speechBubble = /out/.test(label) ? 'Big door up. Slowly now: watch the wing tips past the door frame.' : /into/.test(label) ? 'Back into its bay, nice and slow.' : 'Rolling it back to the hangar door.';
      renderAllUI();
      if (!(await walkToPlaneTail(v))) return false;
      await planeStepIn(v); holdPlaneTail(v);
      const letGo = planeTakeHold(v);
      await sleepPace(450);   // (his hands onto it)
      const dur = dist * 450, at = t => { const k = Math.min(1, t / dur), e = k * k * (3 - 2 * k); return { x: from.x + (to.x - from.x) * e, z: from.z + (to.z - from.z) * e }; };
      const ran = typeof smClock === 'function' ? smClock(v, at, ['kelo', ...skip]) : keloClock();
      for (;;) {
        // (something stands in its way and stays there: he leaves it where it is)
        if (ran.over && ran.over()) { letGo(); return false; }
        const k = Math.min(1, ran() / dur), e = k * k * (3 - 2 * k); // eased start and stop
        v.x = from.x + (to.x - from.x) * e;
        v.z = from.z + (to.z - from.z) * e;
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        holdPlaneTail(v);
        if (k >= 1) break;
        await keloNextFrame();
      }
      letGo();
      v.x = to.x;
      v.z = to.z;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
    }

// Swinging the plane round by its tail to face `rotY`: a smooth turn about its main wheels, him
// walking the tail round (never a snap)
async function turnPlaneTo(v, rotY, label) {
      let d = Math.atan2(Math.sin(rotY - (v.rotY || 0)), Math.cos(rotY - (v.rotY || 0)));
      if (Math.abs(d) < 0.02) { v.rotY = rotY; return; }
      // A half turn goes round through the west side while the helicopter pad is close east of the apron
      // (as on the original map); with the pad elsewhere (AIR_SLOTS[0], js/sitedata.js SITE.helipad) the
      // tail goes round whichever way keeps it farther from the pad
      if (Math.abs(Math.abs(d) - Math.PI) < 0.05) {
        const pad = typeof AIR_SLOTS !== 'undefined' && AIR_SLOTS[0];
        const eastNear = !pad || (pad[0] > v.x && Math.hypot(pad[0] - v.x, pad[1] - v.z) < 20);
        if (eastNear) d = Math.cos(v.rotY || 0) < 0 ? -Math.abs(d) : Math.abs(d);
        else {
          const r0 = v.rotY || 0, D = Math.abs(d), clear = s => { let m = Infinity; for (let k = 1; k < 10; k++) { const t = planeTailSpot(v, r0 + s * D * k / 10); m = Math.min(m, Math.hypot(t.x - pad[0], t.z - pad[1])); } return m; };
          d = clear(1) >= clear(-1) ? D : -D;
        }
      }
      state.moodEmoji = '✈️';
      state.moodTitle = label;
      state.speechBubble = Math.abs(d) > 2 ? 'Swinging the tail round by hand.' : 'Lining the nose up.';
      renderAllUI();
      if (!(await walkToPlaneTail(v))) return false;
      await planeStepIn(v); holdPlaneTail(v);
      const letGo = planeTakeHold(v);
      await sleepPace(450);
      const from = v.rotY || 0, turned = q => [0.25, 0.5, 0.75, 1].map(k => ({ x: v.x, z: v.z, rotY: from + q * k }));
      // (something stands where the wings or the tail would swing: round the other way, js/scriptmoves.js. He holds it, he is not in its way)
      if (typeof smFree === 'function' && smFree(v, turned(d), ['kelo'])) { const other = d - Math.sign(d) * 2 * Math.PI; if (!smFree(v, turned(other), ['kelo'])) d = other; }
      const dur = Math.abs(d) * 2600, turn = t => { const k = Math.min(1, t / dur), e = k * k * (3 - 2 * k); return { x: v.x, z: v.z, rotY: from + d * e }; };
      const ran = typeof smClock === 'function' ? smClock(v, turn, ['kelo']) : keloClock();
      for (;;) {
        if (ran.over && ran.over()) { letGo(); return false; }
        const k = Math.min(1, ran() / dur), e = k * k * (3 - 2 * k);
        v.rotY = from + d * e;
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        holdPlaneTail(v);
        if (k >= 1) break;
        await keloNextFrame();
      }
      letGo();
      v.rotY = Math.atan2(Math.sin(rotY), Math.cos(rotY));
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
    }

// --- Flying a circuit ---------------------------------------------------------------------------------
// The strip runs from the hangar apron straight out to the lake. The circuit (in strip coordinates:
// `a` metres along the strip, `b` across it to the west): out over the lake climbing, west along the
// shore, north over the town, east along the valley floor south of the hangar, south over the
// meadow, back west over the lake, then a long straight final to land on the meadow and roll out
// just short of the apron. All of it inside the valley, well clear of the mountains.
const PLANE_FLIGHT = {
  cruise: 13,        // height above the ground or the water, units
  turnR: 16,         // its turning circle, 10 m at this pace: 0.4 rad of bank
  vCruise: 10,       // units/s
  accel: 3,          // takeoff run
  vRotate: 7,        // lifts off at this speed
  vTouch: 5.5,       // touchdown speed
  climbLen: 45,      // the climb takes this far
  glide: 0.25,       // approach slope
  flare: 5,          // the flare takes the last few units
  stopAt: 6,         // the roll-out ends this far out from the apron (room to turn it round)
  rollout: 5.5,      // ...after this much roll on the wheels
  corners: [[0, 0], [30, 0], [30, 32], [1, 32], [1, -14], [36, -14], [36, 0]]
};

// Which way the strip runs from the apron: straight out of the hangar door (or the old airfield's heading)
function planeRunwayDir(site) {
      if (site && site.inWorkshop && site.door) return { x: 0, z: site.door.facing === 'north' ? -1 : 1 };
      const a = (site && site.rotY) || 0;
      return { x: Math.cos(a), z: -Math.sin(a) };
    }

// Valley trees where the wings sweep along the strip on the ground and low on the climb and final
function runwayTreesInTheWay(start, u) {
      if (typeof valleyTrees === 'undefined') return [];
      const half = buildFootprint('ultralight').width / 2 + 1.2;
      return valleyTrees.filter(t => {
        if (t.removed || t.hosting) return false;
        const dx = t.x - start.x, dz = t.z - start.z, a = dx * u.x + dz * u.z, b = dx * -u.z + dz * u.x;
        return a > -2 && a < 22 && Math.abs(b) < half && getIslandGroundHeight(t.x, t.z) > WATER_LEVEL;
      });
    }

// The whole flight planned up front: a smooth line (corners rounded off), and along it the ground,
// a smoothed floor (never below the water), how high and how fast he is at every point
function planeCircuitFor(start, u) {
      const F = PLANE_FLIGHT, w = { x: -u.z, z: u.x };
      const at = ([a, b]) => ({ x: start.x + u.x * a + w.x * b, z: start.z + u.z * a + w.z * b });
      const corners = [...F.corners, [F.stopAt, 0]].map(at);
      const pts = planeLinePoints(corners[0], Math.atan2(u.x, u.z), corners.slice(1));
      return planeFromLine(pts);
    }
// The line a real airplane flies through `pts` from p, heading h: an arc at its turning circle, straight on to the next
// point, and so on; on to the last leg (the last two points: the final and the strip) on one curve that ends in line
// with it. (It was straight legs with their corners cut 7 units: where a tour doubled back the airplane flipped round
// in one frame, 1.5 rad.)
function planeLinePoints(p, h, pts, R = PLANE_FLIGHT.turnR) {
      const T2 = Math.PI * 2, out = [{ x: p.x, z: p.z }], fin = pts.length - 2;
      pts.forEach((q, i) => {
        const from = out[out.length - 1];
        if (i === fin) {
          const h1 = Math.atan2(pts[i + 1].x - q.x, pts[i + 1].z - q.z), path = drvLineUpPath(from, h, q, h1, R, o => !o[0].rev);
          if (path) { path.slice(1).forEach(o => out.push({ x: o.x, z: o.z })); h = h1; return; }
        }
        let best = null;
        for (const s of [1, -1]) {
          const D = { x: q.x - from.x - s * R * Math.cos(h), z: q.z - from.z + s * R * Math.sin(h) }, d = Math.hypot(D.x, D.z);
          if (d <= R) continue;   // (inside the circle it would turn on)
          const a = Math.atan2(D.x, D.z) + s * Math.asin(R / d), t0 = ((s * (a - h)) % T2 + T2) % T2, t = T2 - t0 < 1e-6 ? 0 : t0, len = t * R + Math.sqrt(d * d - R * R);
          if (!best || len < best.len) best = { s, t, len };
        }
        if (!best) return;
        const n = Math.ceil(best.t * R / 0.35), h0 = h;
        for (let k = 1; k <= n; k++) { h = h0 + best.s * best.t * k / n; out.push({ x: from.x + best.s * R * (Math.cos(h0) - Math.cos(h)), z: from.z + best.s * R * (Math.sin(h) - Math.sin(h0)) }); }
        out.push({ x: q.x, z: q.z });
      });
      return out;
    }
// The plan along a line of points
function planeFromLine(pts, F = PLANE_FLIGHT) {
      // Even samples every half unit
      const STEP = 0.5, X = [], Z = [];
      let carry = 0;
      X.push(pts[0].x); Z.push(pts[0].z);
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i], len = Math.hypot(q.x - p.x, q.z - p.z);
        let d = STEP - carry;
        while (d <= len) { X.push(p.x + (q.x - p.x) * d / len); Z.push(p.z + (q.z - p.z) * d / len); d += STEP; }
        carry = len - (d - STEP);
      }
      X.push(pts[pts.length - 1].x); Z.push(pts[pts.length - 1].z);
      const n = X.length, G = [], B = [];
      for (let i = 0; i < n; i++) G.push(getIslandGroundHeight(X[i], Z[i]));
      // The floor he flies over: the ground or the water, whichever is higher, smoothed out
      const raw = G.map(g => Math.max(g, WATER_LEVEL)), W = 8, mx = [];
      for (let i = 0; i < n; i++) { let m = -Infinity; for (let k = Math.max(0, i - W); k <= Math.min(n - 1, i + W); k++) m = Math.max(m, raw[k]); mx.push(m); }
      for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - W); k <= Math.min(n - 1, i + W); k++) { s += mx[k]; c++; } B.push(Math.max(raw[i], s / c)); }
      const sEnd = (n - 1) * STEP, sTouch = sEnd - F.rollout, sLift = F.vRotate * F.vRotate / (2 * F.accel);
      return { X, Z, G, B, STEP, sEnd, sTouch, sLift, F };
    }

function planeSmoothMin(a, b, k = 3) {
      const h = Math.max(k - Math.abs(a - b), 0) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    }

// Height above the floor at distance s along the circuit: a smooth climb, cruise, and a glide that
// flares onto the wheels at the touchdown point
function planeAltAt(plan, s) {
      const F = plan.F || PLANE_FLIGHT;
      if (s <= plan.sLift || s >= plan.sTouch) return 0;
      const k = Math.min(1, (s - plan.sLift) / F.climbLen), climb = F.cruise * k * k * (3 - 2 * k);
      const d = plan.sTouch - s, desc = d < F.flare ? F.glide * F.flare / 2 * (d / F.flare) ** 2 : F.glide * (d - F.flare / 2);
      return Math.max(0, planeSmoothMin(planeSmoothMin(climb, desc), F.cruise));
    }

function planeSpeedAt(plan, s) {
      const F = plan.F || PLANE_FLIGHT;
      if (plan.V) return Math.max(0.3, planeSample(plan, plan.V, s));   // (js/planefield.js)
      const acc = Math.sqrt(2 * F.accel * s + 0.36);
      const app = s < plan.sTouch ? Math.sqrt(F.vTouch * F.vTouch + 2 * 0.8 * (plan.sTouch - s)) : F.vTouch * Math.sqrt(Math.max(0, (plan.sEnd - s) / (plan.sEnd - plan.sTouch)));
      return Math.max(0.35, Math.min(F.vCruise, acc, app));
    }

function planeSample(plan, arr, s) {
      const f = Math.max(0, Math.min(arr.length - 1, s / plan.STEP)), i = Math.floor(f), j = Math.min(arr.length - 1, i + 1), k = f - i;
      return arr[i] + (arr[j] - arr[i]) * k;
    }

// Where the plane is (x, z, its height in the world) at s
function planePoseAt(plan, s) {
      const x = planeSample(plan, plan.X, s), z = planeSample(plan, plan.Z, s);
      const g = planeSample(plan, plan.G, s), b = planeSample(plan, plan.B, s), alt = planeAltAt(plan, s);
      // On the wheels it rides the ground; once up it follows the smoothed floor (never below the water)
      const lift = Math.min(1, alt / 1.5);
      return { x, z, y: g + (b - g) * lift + alt, alt };
    }

// How long the last straight down to the strip is: from its height down the glide
function planeFinalLen(F) { return F.cruise / F.glide + F.flare / 2 + 6; }

// One frame of the flight (from planeAltitude). Moves him and the plane along the circuit, says what
// is happening, and returns the height above the floor under him that vehicles.js adds
// One fixed simulation step of a planned flight (js/scene.js keloEveryStep): distance along the
// circuit, heading, pitch and bank. The frame (planeFlightStep) draws between the last two steps.
function planeFlightAdvance(f, dt) {
      const plan = f.plan;
      f.sPrev = f.s; f.headPrev = f.heading; f.pitchPrev = f.pitch; f.bankPrev = f.bank;
      // (lined up on the strip he holds it a moment, then full power)
      if (plan.sRoll && !f.lined && f.s >= plan.sRoll - 0.1) { f.held = (f.held || 0) + dt; f.lined = f.held >= plan.F.hold; }
      else if (!f.done) f.s = Math.min(plan.sEnd, f.s + planeSpeedAt(plan, f.s) * dt);
      if (f.s >= plan.sEnd - 1e-6) f.done = true;
      const p = planePoseAt(plan, f.s), ahead = planePoseAt(plan, Math.min(plan.sEnd, f.s + 1)), back = planePoseAt(plan, Math.max(0, f.s - 1));
      // Heading along the line; pitch from the climb or descent; bank into the turns
      let heading = f.heading;
      if (Math.hypot(ahead.x - back.x, ahead.z - back.z) > 0.2) heading = Math.atan2(ahead.x - back.x, ahead.z - back.z);
      const turn = dt > 0 && f.heading !== undefined ? Math.atan2(Math.sin(heading - f.heading), Math.cos(heading - f.heading)) / dt : 0;
      f.heading = heading;
      const slope = (ahead.y - back.y) / Math.max(0.5, Math.hypot(ahead.x - back.x, ahead.z - back.z));
      const k = 1 - Math.exp(-dt * 4);
      const nose = plan.V && p.alt < 0.02 ? planeGroundPitch(plan, f.s) : Math.max(-0.25, Math.min(0.3, Math.atan(slope)));
      f.pitch += (nose - f.pitch) * k;
      if (plan.V) f.pitch = Math.min(f.pitch, Math.asin(Math.min(1, p.alt / plan.F.tailX)));   // (its tail wheel never into the ground)
      const airborne = p.alt > 0.3;
      f.bank += ((airborne ? (plan.V ? Math.max(-0.7, Math.min(0.7, -Math.atan(turn * planeSpeedAt(plan, f.s) / 15.7))) : Math.max(-0.45, Math.min(0.45, -turn * planeSpeedAt(plan, f.s) * 0.05))) : 0) - f.bank) * k;
    }

function planeFlightsStep(h) {
      if (typeof vehicleMeshes === 'undefined') return;
      for (const id in vehicleMeshes) { const f = vehicleMeshes[id].userData.flight; if (f && f.plan) planeFlightAdvance(f, h); }
    }

function planeFlightStep(m, v, u) {
      const f = u.flight, plan = f.plan;
      // Between the last two simulation steps (alpha from js/scene.js)
      const a = typeof keloSim !== 'undefined' ? keloSim.alpha : 1;
      const mix = (x0, x1) => (x0 === undefined || x0 === null ? x1 : x0 + (x1 - x0) * a);
      const before = f.sPrev ?? f.s;
      const s = mix(f.sPrev, f.s);
      const p = planePoseAt(plan, s);
      const dh = f.headPrev === undefined ? 0 : Math.atan2(Math.sin(f.heading - f.headPrev), Math.cos(f.heading - f.headPrev));
      const heading = f.heading - dh * (1 - a);
      f.shownPitch = mix(f.pitchPrev, f.pitch);
      f.shownBank = mix(f.bankPrev, f.bank);
      state.botPos = { x: p.x, z: p.z };
      state.targetPos = { x: p.x, z: p.z };
      state.botRotY = heading;
      f.y = p.y;
      f.alt = p.alt;
      // What he says, once per phase
      const d = plan.sTouch - f.s, F = plan.F || PLANE_FLIGHT;
      const phase = f.done ? 'stopped' : plan.sStop && f.s >= plan.sStop ? 'taxiin' : f.s >= plan.sTouch ? 'rollout' : d < planeFinalLen(F) && before > plan.sLift + 30 ? 'approach' : p.alt > F.cruise * 0.8 ? 'cruise' : f.s > plan.sLift ? 'takeoff' : plan.sRoll && !f.lined ? (f.held ? 'lineup' : 'taxi') : 'roll';
      if (phase !== f.phase) {
        f.phase = phase;
        const say = {
          taxi: ['Taxiing out to the strip', 'Taxiing out, nice and slow. S-turns to see past the nose.'],
          lineup: ['Lined up on the strip', 'Lined up. Controls free, oil pressure good, nobody in the air.'],
          taxiin: ['Taxiing back to the hangar', 'Off the strip and back to the big door.'],
          roll: ['Taking off in his airplane', 'Full power. Rolling down the strip...'],
          takeoff: ['Taking off in his airplane', 'Lifting off!'],
          cruise: ['Flying his home-built airplane', 'Level at circuit height. The whole valley is down there!'],
          approach: ['Bringing his airplane home', 'Lining up for the landing.'],
          rollout: ['Landing his airplane', 'Touchdown!'],
          stopped: ['Landed his airplane', 'And stopped. What a flight.']
        }[phase];
        state.moodEmoji = '✈️';
        state.moodTitle = say[0];
        state.speechBubble = say[1];
        if (typeof renderAllUI === 'function') renderAllUI();
      }
      // Never under the water, whatever happens: the floor under him right now
      const floor = Math.max(getIslandGroundHeight(p.x, p.z), WATER_LEVEL);
      // (nose down on its main wheels as the tail comes up: they stay on the grass)
      u.alt = Math.max(0, p.y - floor) + (plan.V && f.shownPitch < 0 ? Math.sin(-f.shownPitch) * F.wheelX * Math.max(0, 1 - p.alt) : 0);
      if (u.mini) u.mini.rotation.z = f.shownPitch;
      if (plan.V && typeof planeControls === 'function') planeControls(v, u, f);
      return u.alt;
    }

// Climb in, fly the circuit, roll out and climb out beside it. True once he is back on the ground.
async function flyPlaneCircuit(v, start, u) {
      const type = vehicleTypeFor(v.name), mesh = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!type || !mesh) return false;
      state.moodTitle = 'Walking out to his airplane';
      renderAllUI();
      if (!(await keloWalkUpTo(v))) return keloCantReach(v);
      state.moodTitle = 'Climbing into his airplane';
      const plan = planeCircuitFor(start, u);
      state.riding = v.id;
      state.ridingSpeed = type.speed;
      state.ridingMode = 'air';
      state.botRotY = Math.atan2(u.x, u.z);
      // (held on the ground while he climbs in, along the climb, js/vehicles.js)
      Object.assign(mesh.userData, { alt: 0, landing: true, lift: 1 });
      await vehClimbIn(v);
      state.targetPos = { ...state.botPos };
      Object.assign(mesh.userData, { alt: 0, landing: false, lift: 1, flight: { plan, s: 0, lastT: null, phase: null, pitch: 0, bank: 0, heading: Math.atan2(u.x, u.z), done: false } });
      const t0 = Date.now();
      try {
        while (!mesh.userData.flight.done && Date.now() - t0 < 30 * 60 * 1000) await new Promise(r => setTimeout(r, 150));
      } finally {
        const f = mesh.userData.flight;
        mesh.userData.flight = null;
        mesh.userData.alt = 0;
        if (mesh.userData.mini) mesh.userData.mini.rotation.z = 0;
        const flownTo = { x: state.botPos.x, z: state.botPos.z };
        if (typeof burnFuel === 'function') burnFuel(v, f ? f.s : 0); // (the distance flown at the ultralight's real use, js/vehicles.js VEHICLE_FUEL.airplane)
        if (typeof wearVehicle === 'function') wearVehicle(v, f ? f.s : 0);
        if (typeof gainSkill === 'function') gainSkill('flying airplane', 'flying the airplane', 3);
        v.x = flownTo.x;
        v.z = flownTo.z;
        v.rotY = state.botRotY - Math.PI / 2;
        state.riding = null;
        state.ridingSpeed = 1;
        state.ridingMode = null;
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        await vehClimbOut(v);
        state.targetPos = { ...state.botPos };
      }
      return true;
    }

// Fixed-wing flight (called from airAltitude in js/vehicles.js): a planned circuit when one is running
// (flyPlaneCircuit), otherwise the old roll, climb and glide
const PLANE_CRUISE = 12, PLANE_ROLL = 4;
function planeAltitude(m, v, t, u) {
      if (u.flight) return planeFlightStep(m, v, u);
      const alt0 = u.alt || 0;
      const shown = airAltSteps(u, h => planeAltStep(u, h));
      // Nose up on the climb, down on the descent
      const body = u.mini;
      if (body) body.rotation.z = Math.max(-0.15, Math.min(0.2, (u.alt - alt0) / Math.max((typeof keloSim !== 'undefined' ? keloSim.steps : 1) / 60, 1 / 60) * 0.05));
      return shown;
    }

// One simulation step of the plain (unplanned) roll, climb and glide
function planeAltStep(u, dt) {
      const alt = u.alt || 0;
      let want;
      if (u.landing) want = 0;
      else if (alt < 0.05 && !u.airborne) {
        if (!u.rollFrom) u.rollFrom = { x: state.botPos.x, z: state.botPos.z };
        if (Math.hypot(state.botPos.x - u.rollFrom.x, state.botPos.z - u.rollFrom.z) > PLANE_ROLL) u.airborne = true;
        want = u.airborne ? PLANE_CRUISE : 0;
      } else {
        u.airborne = true;
        const d = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
        want = u.cruising ? Math.min(PLANE_CRUISE, d * 0.45) : PLANE_CRUISE;
        if (alt > PLANE_CRUISE * 0.75) u.cruising = true;
      }
      const rate = want > alt ? 4 : 3.2;
      u.alt = alt < want ? Math.min(want, alt + rate * dt) : Math.max(want, alt - rate * dt);
      if (u.landing && u.alt < 0.05) { u.rollFrom = null; u.airborne = false; u.cruising = false; }
    }

// Where the takeoff roll heads: straight down the strip toward the lake
function takeoffRunFor(v) {
      const type = vehicleTypeFor(v.name);
      if (!type || type.kind !== 'plane') return null;
      // Out of the hangar the run heads south-west, away from the plant's silos, toward the open lake
      if (typeof WORKSHOP_HANGAR !== 'undefined' && Math.hypot(v.x - WORKSHOP_HANGAR.x, v.z - WORKSHOP_HANGAR.z) < 25) {
        const dx = 22 - v.x, dz = 12 - v.z, len = Math.hypot(dx, dz) || 1;
        return { x: v.x + dx / len * 26, z: v.z + dz / len * 26 };
      }
      const a = v.rotY || 0;
      return { x: v.x + Math.cos(a) * 26, z: v.z - Math.sin(a) * 26 };
    }

// Spin the propeller whenever he's riding his airplane
function assemblyFrame() {
      if (!state.riding || typeof vehicleMeshes === 'undefined') return;
      const m = vehicleMeshes[state.riding];
      // (js/vehicles.js spools it up and down by real time; this is the fallback)
      if (m && m.userData.prop && typeof vehicleRideFrame !== "function") m.userData.prop.rotation.x = performance.now() / 1000 * 54;
    }

// --- 6. Brain tab, AI and talking ---------------------------------------------------------------------
function pauseBuildProject(id) {
      const p = buildProjectById(id);
      if (!p || p.status === 'finished' || p.status === 'abandoned' || p.status === 'paused') return false;
      p.pausedFrom = p.status;
      p.status = 'paused';
      p.pausedAt = Date.now();
      savePersistentBrainState();
      renderBuildProjectsList();
      renderBuildPlanner();
      renderAllUI();
      return true;
    }

function resumeBuildProject(id) {
      const p = buildProjectById(id);
      if (!p || p.status !== 'paused') return false;
      if (activeBuild()) { showToast('Pause or finish the active build first.'); return false; }
      p.status = p.pausedFrom || 'gathering';
      delete p.pausedFrom;
      delete p.pausedAt;
      if (p.status === 'gathering') askForLists(p);
      savePersistentBrainState();
      renderBuildProjectsList();
      renderBuildPlanner();
      renderAllUI();
      return true;
    }

function abandonBuildProject(id) {
      const p = buildProjectById(id);
      if (!p || p.status === 'finished' || p.status === 'abandoned') return false;
      p.status = 'abandoned';
      p.abandonedAt = Date.now();
      assemblyQueued.delete(id);
      if (Array.isArray(state.makerOrders)) {
        state.makerOrders.forEach(o => {
          if ((o.buildId === id || o.projectId === id) && o.status !== 'done' && o.status !== 'cancelled') {
            o.status = 'cancelled';
            o.cancelledAt = Date.now();
          }
        });
      }
      if (Array.isArray(state.makerCastings)) {
        state.makerCastings = state.makerCastings.filter(c => !(c.line && c.line.project === id));
        if (typeof makerShowCastings === 'function') makerShowCastings();
      }
      (state.requestsToUser || []).forEach(r => {
        if (r.category === 'bomlist' && r.listProject === p.id && !r.fulfilled) {
          Object.assign(r, { fulfilled: true, declined: true, userAnswer: 'Abandoned', listRev: Date.now() });
        }
      });
      removeAssemblyMesh(p.id);
      savePersistentBrainState();
      renderBuildProjectsList();
      renderBuildPlanner();
      if (typeof renderWorkshopBrain === 'function') renderWorkshopBrain();
      renderAllUI();
      return true;
    }

// --- Build Planner & Queue (Brain tab) -------------------------------------------------------------
function ensureBuildQueue() {
      if (!Array.isArray(state.buildQueue)) state.buildQueue = [];
      return state.buildQueue;
    }

function queueBuildEntry(entry) {
      const q = ensureBuildQueue();
      const prio = entry.priority === 'high' || entry.priority === 'low' ? entry.priority : 'normal';
      const item = {
        id: 'bq-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
        kind: entry.kind === 'plan' ? 'plan' : 'bom',
        key: entry.key || null,
        target: String(entry.target || entry.name || '').trim().slice(0, 60),
        name: String(entry.name || entry.target || '').trim().slice(0, 60),
        emoji: entry.emoji || '🛠️',
        site: entry.site || null,
        why: entry.why ? String(entry.why).slice(0, 40) : null,   // 'My Big Project' when he planned it himself
        priority: prio,
        addedAt: Date.now()
      };
      if (!item.name) return null;
      q.push(item);
      savePersistentBrainState();
      renderBuildPlanner();
      showToast(`${item.emoji} Queued ${item.name}`);
      return item;
    }

// Plan a build or project once he is free. The planning flag blocks other plans until the job ends; if the
// job waits too long and doWhenFree drops it unrun, onDrop clears the flag (it used to stay set for the
// rest of the visit, so no build made progress until a reload) and puts the request back in the queue.
function assemblyPlanWhenFree(isProject, key, fn, entry) {
      const setPending = (v) => { if (isProject) projectPlanningPending = v; else assemblyPlanningPending = v; };
      setPending(true);
      const queued = doWhenFree(async () => {
        try { return await fn(); }
        finally { setPending(false); }
      }, { key, onDrop: () => { setPending(false); if (entry) queueBuildEntry(entry); } });
      // the same job was already waiting: that one clears the flag when it runs or is dropped
      return queued;
    }

function startOrQueueBuild(entry, queueOnly = false) {
      if (!entry || !(entry.target || entry.name)) return false;
      if (queueOnly) return Boolean(queueBuildEntry(entry));
      if (entry.kind === 'plan') {
        if (projectPlanningPending || (typeof activeProject === 'function' && activeProject())) return Boolean(queueBuildEntry(entry));
        if (typeof startProject === 'function') {
          assemblyPlanWhenFree(true, 'project:' + entry.key, () => startProject(entry.key, entry.why || 'Requested by Human'), entry);
          showToast(`${entry.emoji || '🔨'} Kelo-1 will start ${entry.name} when free`);
          renderBuildPlanner();
          return true;
        }
        return false;
      }
      if (assemblyPlanningPending || activeBuild()) return Boolean(queueBuildEntry(entry));
      const target = entry.target || entry.name;
      assemblyPlanWhenFree(false, `build:${target}`, () => tryKey('assembly', () => researchBuild(target, 'Requested by my human', 'Requested by Human')), entry);
      showToast(`${entry.emoji || '📐'} Kelo-1 will plan ${entry.name} when free`);
      renderBuildPlanner();
      return true;
    }

function processBuildQueue() {
      const q = ensureBuildQueue();
      if (!q.length || assemblyJobRunning || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const prioRank = { high: 0, normal: 1, low: 2 };
      const eligible = q
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => item.kind === 'plan'
          ? (!projectPlanningPending && typeof activeProject === 'function' && !activeProject())
          : (!assemblyPlanningPending && !activeBuild()));
      if (!eligible.length) return false;
      eligible.sort((a, b) => (prioRank[a.item.priority || 'normal'] ?? 1) - (prioRank[b.item.priority || 'normal'] ?? 1) || a.idx - b.idx);
      const idx = eligible[0].idx;
      const [item] = q.splice(idx, 1);
      savePersistentBrainState();
      renderBuildPlanner();
      if (item.kind === 'plan' && typeof startProject === 'function') {
        assemblyPlanWhenFree(true, 'project:' + item.key, () => startProject(item.key, item.why || 'From Build Queue'), item);
      } else {
        const target = item.target || item.name;
        assemblyPlanWhenFree(false, `build:${target}`, () => tryKey('assembly', () => researchBuild(target, 'Queued by my human', 'From Build Queue')), item);
      }
      return true;
    }

function renderBuildPlanner() {
      const badge = document.getElementById('buildPlannerBadge');
      const qEl = document.getElementById('buildQueueContainer');
      const catEl = document.getElementById('buildCatalogContainer');
      const form = document.getElementById('customBuildForm');
      const input = document.getElementById('customBuildInput');
      const qBtn = document.getElementById('btnQueueCustomBuild');
      const q = ensureBuildQueue();
      if (badge) badge.textContent = `${q.length} queued`;
      if (form && !form.dataset.bound) {
        form.dataset.bound = '1';
        form.addEventListener('submit', e => {
          e.preventDefault();
          const val = (input ? input.value : '').trim();
          if (!val) return;
          startOrQueueBuild({ kind: 'bom', target: val, name: val, emoji: '🛠️' }, false);
          if (input) input.value = '';
        });
      }
      if (qBtn && !qBtn.dataset.bound) {
        qBtn.dataset.bound = '1';
        qBtn.addEventListener('click', () => {
          const val = (input ? input.value : '').trim();
          if (!val) return;
          startOrQueueBuild({ kind: 'bom', target: val, name: val, emoji: '🛠️' }, true);
          if (input) input.value = '';
        });
      }
      if (qEl) {
        if (!qEl.dataset.bound) {
          qEl.dataset.bound = '1';
          qEl.addEventListener('click', e => {
            const btn = e.target.closest('button[data-bq-act]');
            if (!btn) return;
            const act = btn.getAttribute('data-bq-act'), id = btn.getAttribute('data-bq-id');
            const list = ensureBuildQueue(), i = list.findIndex(x => x.id === id);
            if (i < 0) return;
            if (act === 'up' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; }
            else if (act === 'down' && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; }
            else if (act === 'rm') { list.splice(i, 1); }
            savePersistentBrainState();
            renderBuildPlanner();
          });
          qEl.addEventListener('change', e => {
            const sel = e.target.closest('select[data-bq-prio]');
            if (!sel) return;
            const id = sel.getAttribute('data-bq-id');
            const list = ensureBuildQueue(), item = list.find(x => x.id === id);
            if (!item) return;
            item.priority = sel.value === 'high' || sel.value === 'low' ? sel.value : 'normal';
            savePersistentBrainState();
            renderBuildPlanner();
          });
        }
        const qHtml = q.length ? `<div class="space-y-1"><div class="text-2xs font-semibold text-slate-400">Queued (${q.length})</div>${q.map((item, idx) => {
          const prio = item.priority === 'high' || item.priority === 'low' ? item.priority : 'normal';
          return `<div class="brain-card brain-row gap-1.5">
            <span class="brain-card-icon" aria-hidden="true">${escapeHtml(item.emoji)}</span>
            <span class="brain-card-title flex-1 truncate">${escapeHtml(item.name)}</span>
            <span class="brain-pill">${item.kind === 'plan' ? 'valley' : 'BOM'}</span>
            <select data-bq-prio="1" data-bq-id="${escapeHtml(item.id)}" class="ui-input text-2xs py-0 px-1 bg-slate-950 border-slate-700" aria-label="Queued build priority">
              <option value="high"${prio === 'high' ? ' selected' : ''}>high</option>
              <option value="normal"${prio === 'normal' ? ' selected' : ''}>normal</option>
              <option value="low"${prio === 'low' ? ' selected' : ''}>low</option>
            </select>
            ${idx > 0 ? `<button type="button" data-bq-act="up" data-bq-id="${escapeHtml(item.id)}" class="ui-btn ui-btn-sm" title="Move up">↑</button>` : ''}
            ${idx < q.length - 1 ? `<button type="button" data-bq-act="down" data-bq-id="${escapeHtml(item.id)}" class="ui-btn ui-btn-sm" title="Move down">↓</button>` : ''}
            <button type="button" data-bq-act="rm" data-bq-id="${escapeHtml(item.id)}" class="ui-btn ui-btn-sm ui-btn-quiet" title="Remove">✕</button>
          </div>`;
        }).join('')}</div>` : '';
        if (typeof perfSetHtml === 'function') perfSetHtml(qEl, qHtml); else qEl.innerHTML = qHtml;
      }
      if (catEl) {
        if (!catEl.dataset.bound) {
          catEl.dataset.bound = '1';
          catEl.addEventListener('click', e => {
            const btn = e.target.closest('button[data-cat-act]');
            if (!btn) return;
            const act = btn.getAttribute('data-cat-act'), kind = btn.getAttribute('data-cat-kind'), key = btn.getAttribute('data-cat-key');
            if (kind === 'bom' && BOM_TEMPLATES[key]) {
              const t = BOM_TEMPLATES[key];
              startOrQueueBuild({ kind: 'bom', key, target: t.name, name: t.name, emoji: t.emoji, site: t.site }, act === 'queue');
            } else if (kind === 'plan' && typeof planFor === 'function') {
              const pl = planFor(key);
              if (pl) startOrQueueBuild({ kind: 'plan', key, target: pl.name, name: pl.name, emoji: pl.emoji }, act === 'queue');
            }
          });
        }
        const bomRows = Object.entries(BOM_TEMPLATES).map(([key, t]) => `
          <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/70 border border-slate-800/80 text-2xs">
            <span aria-hidden="true">${escapeHtml(t.emoji)}</span>
            <span class="flex-1 truncate text-slate-200">${escapeHtml(t.name)}</span>
            <span class="text-slate-500">${escapeHtml(t.site)}</span>
            <button type="button" data-cat-act="start" data-cat-kind="bom" data-cat-key="${escapeHtml(key)}" class="ui-btn ui-btn-sm">Start</button>
            <button type="button" data-cat-act="queue" data-cat-kind="bom" data-cat-key="${escapeHtml(key)}" class="ui-btn ui-btn-sm ui-btn-quiet">Queue</button>
          </div>`).join('');
        const planRows = (typeof BUILD_PLANS !== 'undefined' ? BUILD_PLANS : []).map(pl => `
          <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/70 border border-slate-800/80 text-2xs">
            <span aria-hidden="true">${escapeHtml(pl.emoji)}</span>
            <span class="flex-1 truncate text-slate-200">${escapeHtml(pl.name)}</span>
            <span class="text-slate-500">${pl.inTree ? 'tree' : pl.beach ? 'beach' : 'valley'}</span>
            <button type="button" data-cat-act="start" data-cat-kind="plan" data-cat-key="${escapeHtml(pl.key)}" class="ui-btn ui-btn-sm">Start</button>
            <button type="button" data-cat-act="queue" data-cat-kind="plan" data-cat-key="${escapeHtml(pl.key)}" class="ui-btn ui-btn-sm ui-btn-quiet">Queue</button>
          </div>`).join('');
        const catHtml = `
          <details class="rounded-xl bg-slate-950/40 border border-slate-800/70 px-2 py-1.5">
            <summary class="text-2xs font-semibold text-slate-300 cursor-pointer select-none">Browse plans (${Object.keys(BOM_TEMPLATES).length} BOM · ${typeof BUILD_PLANS !== 'undefined' ? BUILD_PLANS.length : 0} valley)</summary>
            <div class="mt-1.5 space-y-1 max-h-56 overflow-y-auto">
              <div class="text-2xs font-semibold text-slate-400">Full BOM builds</div>
              ${bomRows}
              <div class="text-2xs font-semibold text-slate-400 pt-1">Valley builds</div>
              ${planRows}
            </div>
          </details>`;
        if (typeof perfSetHtml === 'function') perfSetHtml(catEl, catHtml); else catEl.innerHTML = catHtml;
      }
    }

let showAllBuildProjects = false;

function renderBuildProjectsList() {
      const el = document.getElementById('buildProjectsContainer');
      if (!el) return;
      if (!el.dataset.bound) {
        el.dataset.bound = '1';
        el.addEventListener('click', e => {
          const btn = e.target.closest('button[data-build-act]');
          if (!btn) return;
          const act = btn.getAttribute('data-build-act'), id = btn.getAttribute('data-build-id');
          if (act === 'pause') pauseBuildProject(id);
          else if (act === 'resume') resumeBuildProject(id);
          else if (act === 'abandon') abandonBuildProject(id);
          else if (act === 'toggle-all') { showAllBuildProjects = !showAllBuildProjects; renderBuildProjectsList(); }
        });
      }
      const order = { gathering: 0, testing: 1, complete: 2, paused: 3, finished: 4, abandoned: 5 };
      const sorted = (state.buildProjects || []).slice().sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
      const list = showAllBuildProjects ? sorted : sorted.slice(0, 6);
      const toggleBtn = sorted.length > 6
        ? `<div class="pt-1"><button type="button" data-build-act="toggle-all" class="ui-btn ui-btn-sm ui-btn-quiet w-full">${showAllBuildProjects ? 'Show fewer' : `Show all (${sorted.length})`}</button></div>`
        : '';
      const badge = document.getElementById('buildProjectsBadge');
      if (badge) badge.textContent = String((state.buildProjects || []).filter(p => p.status !== 'finished' && p.status !== 'abandoned' && p.status !== 'paused').length);
      if (badge) badge.title = 'Active build projects';
      const statusText = { gathering: 'gathering parts and building', testing: 'inspections and tests', complete: 'finished, inspected', paused: 'paused', finished: 'finished', abandoned: 'set aside' };
      const html = list.length ? list.map(p => {
        const b = p.bom, pct = bomPercentBuilt(b), rec = bomPercentReceived(b);
        const tools = b.tools.filter(bomToolOwned).length;
        const paused = p.status === 'paused', ended = p.status === 'finished' || p.status === 'abandoned';
        const subs = b.subs.map(s => {
          const f = s.built ? 1 : s.stepsDone / Math.max(1, s.steps.length);
          return `<div class="flex items-center gap-2 text-2xs">
            <span class="w-4">${s.built ? '✅' : bomSubComplete(s) ? '📦' : '○'}</span>
            <span class="flex-1 text-slate-300">${escapeHtml(s.name)}</span>
            <span class="tabular-nums text-slate-400">${bomSubReceived(s)}/${s.lines.length} parts</span>
            <span class="tabular-nums text-slate-500">${escapeHtml(bomFmtQty(bomFastenersLeft(s)))}/${escapeHtml(bomFmtQty(bomFastenerCount(s)))} fst</span>
            <span class="w-12 h-1.5 rounded bg-slate-700 overflow-hidden"><span class="block h-full bg-amber-400" style="width:${Math.round(f * 100)}%"></span></span>
          </div>`;
        }).join('');
        const tests = Object.values(p.tests || {}).map(t => `<div class="text-2xs ${t.ok ? 'text-emerald-300' : 'text-rose-300'}">${t.ok ? '✓' : '✗'} ${escapeHtml(t.name)}: ${escapeHtml(t.note)}</div>`).join('');
        const controls = !ended ? `<div class="flex gap-1.5 pt-0.5">
          <button type="button" data-build-act="${paused ? 'resume' : 'pause'}" data-build-id="${escapeHtml(p.id)}" class="ui-btn ui-btn-sm">${paused ? 'Resume' : 'Pause'}</button>
          <button type="button" data-build-act="abandon" data-build-id="${escapeHtml(p.id)}" class="ui-btn ui-btn-sm ui-btn-quiet">Abandon</button>
        </div>` : '';
        return `<div class="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-2xs text-slate-200 space-y-1.5 ${p.status === 'abandoned' ? 'opacity-70' : ''}" data-build-project="${escapeHtml(p.id)}">
          <div class="flex items-center gap-2"><span class="font-semibold flex-1">${escapeHtml(b.emoji)} ${escapeHtml(b.name)}</span><span class="text-2xs text-slate-400">${escapeHtml(statusText[p.status] || p.status)}</span></div>
          <div class="text-2xs text-slate-400">${pct}% built · ${rec}% of parts received · ${tools}/${b.tools.length} tools${b.vehicle === 'plane' ? ` · pilot: ${pilotTrained() ? 'trained' : 'not yet'}` : ''}${p.waitingOn && !ended && !paused ? ` · waiting on ${escapeHtml(p.waitingOn)}` : ''}</div>
          <div class="w-full h-2 rounded bg-slate-800 overflow-hidden"><span class="block h-full bg-amber-500" style="width:${pct}%"></span></div>
          <div class="space-y-0.5">${subs}</div>${tests}${controls}
        </div>`;
      }).join('') + toggleBtn : '<div class="text-2xs text-slate-500 italic">No big builds yet. He can build anything with the right parts.</div>';
      if (typeof perfSetHtml === 'function') perfSetHtml(el, html); else el.innerHTML = html;
    }

function assemblySummaryForAI() {
      const p = activeBuild();
      const done = (state.buildProjects || []).filter(x => x.status === 'finished').map(x => x.bom.name.toLowerCase());
      const parts = [];
      if (p) {
        const b = p.bom, sub = nextSubToBuild(p);
        const missing = b.subs.filter(s => !s.built).flatMap(s => s.lines.filter(l => l.got < l.qty).map(l => `${bomLineLabel(l)} (${s.name.toLowerCase()})`));
        const tools = b.tools.filter(t => !bomToolOwned(t)).map(t => t.name.toLowerCase());
        parts.push(`active build: ${b.name.toLowerCase()} (${p.status}), ${bomPercentBuilt(b)}% built, ${bomPercentReceived(b)}% of parts received${sub ? `, next sub-assembly: ${subProse(sub.name)}` : ''}`);
        parts.push(missing.length ? `parts still missing (${missing.length} lines): ${missing.slice(0, 12).join('; ')}${missing.length > 12 ? '; …' : ''}` : 'all parts are here');
        if (tools.length) parts.push(`tools still missing: ${tools.join(', ')}`);
        if (b.vehicle === 'plane') parts.push(pilotTrained() ? 'you have learned to fly' : 'you must pass ground school and taxi practice before flying it');
      } else parts.push('no big build right now');
      if (done.length) parts.push(`built from scratch so far: ${done.join(', ')}`);
      parts.push(`you can build anything with a bill of materials; built-in plans for ${Object.values(BOM_TEMPLATES).map(t => t.name.toLowerCase()).join(', ')}`);
      return parts.join('; ');
    }

function buildAnythingPromptLine() {
      return `  "buildAnything": null OR {"target": "something real to build from scratch with a full bill of materials (an airplane, a go-kart, a canoe, a shed, a drone, a guitar...)", "why": "1 sentence"} (you research it at NetNode, send your human parts lists, and build it sub-assembly by sub-assembly; only one big build at a time${activeBuild() ? '; you already have one going, so leave this null' : ''}),`;
    }

function applyBuildAnythingDecision(d) {
      if (!d || typeof d !== 'object' || typeof d.target !== 'string' || !d.target.trim() || activeBuild()) return false;
      const target = d.target.trim().slice(0, 60), why = typeof d.why === 'string' ? d.why.slice(0, 200) : '';
      doWhenFree(() => tryKey('assembly', () => researchBuild(target, why, 'Decided to Build Something Big')), { key: `build:${target}` });
      return true;
    }

// "Build an airplane!", "What parts do you still need?", "Fly your airplane!"
function parseBuildRequest(message) {
      const m = String(message || '');
      const park = typeof planeParkAsk === 'function' ? planeParkAsk(m) : null; if (park) return { park };
      if (/\bfly\b/i.test(m) && /\b(air ?plane|plane|ultra-?light|aircraft)\b/i.test(m) && (state.buildProjects || []).some(p => p.bom && p.bom.vehicle === 'plane')) return { fly: true };
      if (/\b(parts?|list|bill of materials|bom)\b/i.test(m) && /\b(need|missing|still|send|what)\b/i.test(m) && activeBuild()) return { list: true };
      const b = m.match(/\b(?:build|make|construct)\b(?:\s+(?:me|us|yourself))?\s+(?:an?|the|your own|a real)?\s*([a-z][a-z -]{2,40})/i);
      if (b) {
        const target = b[1].replace(/\b(from scratch|please|for me|yourself|today|now)\b.*$/i, '').trim();
        // A thing one of his shops makes whole ("build me a table") is a shop job, not a big build
        if (typeof makerWholeShopForAsk === 'function' && makerWholeShopForAsk(target)) return null;
        if (bomTemplateFor(target) || (typeof hasLLMKey === 'function' && hasLLMKey() && /\b(plane|kart|car|boat|canoe|kayak|shed|house|drone|guitar|bike|bicycle|cabin|trailer|robot|telescope|furniture|table)\b/i.test(target))) return { target };
      }
      return null;
    }

function answerBuildRequest(ask, visitor) {
      if (ask.park) return planeParkAnswer(ask.park, visitor);
      if (ask.fly) {
        const planes = state.buildProjects.filter(p => p.bom.vehicle === 'plane');
        const plane = planes.find(p => p.status === 'finished' || p.status === 'complete') || planes[0];
        if (plane.status === 'gathering' || plane.status === 'testing') return sayToVisitor(bomPercentBuilt(plane.bom) >= 100 ? `Not yet, ${visitor}! My airplane is built, but it doesn't fly until it has passed its inspections.` : `Not yet, ${visitor}! My airplane is ${bomPercentBuilt(plane.bom)}% built, and it doesn't fly until it has passed its inspections.`, visitor);
        sayToVisitor(pilotTrained() ? `Okay ${visitor}! ${typeof planeFieldSay === 'function' ? planeFieldSay() : 'Preflight, then up over the lake.'}` : `I'd love to, ${visitor}, but I have to learn to fly first: ground school, then taxi practice.`, visitor);
        doWhenFree(() => flyBuiltAirplane(`Asked by ${visitor}`), { key: 'fly-plane' });
        return;
      }
      if (ask.list) {
        const p = activeBuild(), b = p.bom;
        const missing = b.subs.filter(s => !s.built && !bomSubComplete(s)).map(s => `${s.name.toLowerCase()} (${s.lines.length - bomSubReceived(s)} lines)`);
        askForLists(p);
        renderAllUI();
        return sayToVisitor(missing.length ? `For the ${b.name.toLowerCase()} I still need parts for: ${missing.join(', ')}. The full lists are on cards in the Post tab, with every quantity, and you can copy them as a shopping list.` : `I have every part for the ${b.name.toLowerCase()}! It's ${bomPercentBuilt(b)}% built.`, visitor);
      }
      const cur = activeBuild();
      if (cur) return sayToVisitor(`I'd love to, ${visitor}, but I'm in the middle of building ${aName(cur.bom.name)} (${bomPercentBuilt(cur.bom)}% built). One big build at a time!`, visitor);
      sayToVisitor(`${/^[aeiou]/i.test(ask.target) ? 'An' : 'A'} ${ask.target.toLowerCase()}? Yes! I'll research it at NetNode, write a bill of materials down to the screw, and send you the parts lists.`, visitor);
      doWhenFree(() => researchBuild(ask.target, `${visitor} asked me to`, `Asked by ${visitor}`), { key: `build:${ask.target}`, maxWaitMs: 3 * 3600000 });
    }

// --- 7. The autonomous tick (js/agent.js) ------------------------------------------------------------
// What he can do on the build right now, if anything; returns true when he started something
// A step of a big build that came to nothing (no clear way to it, say) rests before he goes for it again, longer each time, up to half a
// clock hour: asked for again at once he rode to the hangar and back 48 times in two hours and saw to nothing else (BUG-531)
const ASSEMBLY_REST_MS = 4 * 60000, ASSEMBLY_REST_MAX_MS = 30 * 60000;
function assemblyRests(p) { const left = p && p.restUntil ? p.restUntil - Date.now() : 0; return left > 0 && left <= ASSEMBLY_REST_MAX_MS; }
async function assemblyTry(p, work) {
      const r = await work();
      if (r === false) { p.missed = (p.missed || 0) + 1; p.restUntil = Date.now() + Math.min(ASSEMBLY_REST_MAX_MS, ASSEMBLY_REST_MS * 2 ** (p.missed - 1)); }
      else if (r === true) { p.missed = 0; p.restUntil = 0; }
      return r;
    }
function assemblyWork() {
      // (his airplane half way over the pass, or with a wing off: that is finished first, js/planehaul.js)
      if (typeof planeApart === 'function' && planeApart() && builtAirplane() && planeGear()) return () => (planeApart() ? planeMove(state.planeTrip.to || 'north') : false);   // (asked again when he comes to it: the trip may be over by then, and he took it all apart anew)
      const p = activeBuild();
      if (!p) {
        const plane = (state.buildProjects || []).find(x => x.bom && x.bom.vehicle === 'plane' && x.status === 'complete');
        if (plane && !pilotTrained()) return () => learnToFly();
        const flyer = builtAirplane();
        if (flyer && Math.random() < 0.25) return () => flyBuiltAirplane();
        return null;
      }
      if (assemblyRests(p)) return null;
      if (p.status === 'gathering') {
        const sub = nextSubToBuild(p);
        if (sub && subReadiness(p, sub).ok) return () => assemblyTry(p, () => buildNextSubAssembly(p.id));
        return null;
      }
      if (p.status === 'testing') return () => assemblyTry(p, () => runBuildTests(p.id));
      if (p.status === 'complete') return p.bom.vehicle === 'plane' && !pilotTrained() ? () => learnToFly() : () => finishBuild(p.id);
      return null;
    }

function bomTemplateInventoryScore(key) {
      const t = BOM_TEMPLATES[key];
      if (!t) return -999;
      let score = 0;
      const owned = typeof ownedItemNames === 'function' ? ownedItemNames() : [];
      (t.tools || []).forEach(tl => {
        try {
          const re = new RegExp(tl.re || tl.name || '', 'i');
          if (owned.some(n => re.test(n))) score += 8;
        } catch (e) {}
      });
      const hasSaw = owned.some(n => ASSEMBLY_SAW_RE.test(n));
      const hasLogs = owned.some(n => ASSEMBLY_LUMBER_STOCK_RE.test(n));
      (t.subs || []).forEach(sub => {
        (sub.lines || []).forEach(l => {
          if (l.make && typeof makerShopKnown === 'function' && makerShopKnown(l.make, { make: l.name })) {
            const miss = typeof makerShopMissing === 'function' ? makerShopMissing(l.make, { make: l.name }) : null;
            if (Array.isArray(miss) && !miss.length) score += 10;
            else score += 3;
          } else if (hasLogs && hasSaw && isWoodBomLine({ kind: l.kind || 'p', name: l.name, make: l.make })) {
            score += 6;
          } else if (l.name) {
            const firstWord = String(l.name).toLowerCase().split(/\s+/).pop();
            if (firstWord && firstWord.length > 3 && owned.some(n => n.toLowerCase().includes(firstWord))) score += 4;
          }
        });
      });
      return score;
    }

function assemblyActivity() {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail || assemblyJobRunning) return false;
      if (processBuildQueue()) return true;
      const work = assemblyWork();
      if (work) { tryKey('assembly', work); return true; }
      // Now and then he dreams up something big to build (preferring templates matching his inventory)
      if (!activeBuild() && Math.random() < 0.012) {
        const done = new Set((state.buildProjects || []).map(p => p.bom.templateKey));
        const fresh = Object.keys(BOM_TEMPLATES).filter(k => !done.has(k));
        const pool = fresh.length ? fresh : Object.keys(BOM_TEMPLATES);
        const scored = pool.map(k => ({ k, score: bomTemplateInventoryScore(k) })).sort((a, b) => b.score - a.score);
        const topScore = scored[0] ? scored[0].score : 0;
        const best = scored.filter(x => x.score >= topScore - 6).map(x => x.k);
        const key = pick(best.length ? best : pool);
        tryKey('assembly', () => researchBuild(BOM_TEMPLATES[key].name, 'I want to see if I can build a real one from nothing but parts.', 'Dreamt Up a Big Build'));
        return true;
      }
      return false;
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    if (!Array.isArray(state.buildProjects)) state.buildProjects = [];
    ensureBuildQueue();
    try { workshopLayoutMigrate(); } catch (e) { console.warn('workshopLayoutMigrate', e); }
    try { assemblyUnstackBays(); } catch (e) { console.warn('assemblyUnstackBays', e); }
    state.buildProjects.forEach(p => { if (p.bom && p.status !== 'abandoned') { p.partial = null; placeAssemblyMesh(p); } });
    renderBuildProjectsList();
    renderBuildPlanner();
    if (typeof keloEveryFrame === 'function') keloEveryFrame(assemblyFrame);
    else (function loop() { assemblyFrame(); requestAnimationFrame(loop); })();
    // Planned flights move in the fixed simulation steps (js/scene.js)
    if (typeof keloEveryStep === 'function') keloEveryStep(planeFlightsStep);
    // Once a sub-assembly's parts and tools are all here, he gets building (and keeps his lists going)
    const assemblyTick = () => {
      renderBuildProjectsList();
      renderBuildPlanner();
      processBuildQueue();
      const p = activeBuild();
      if (p) { claimWoodStockForBuild(p); askForLists(p); }
      const key = p ? p.id : 'flight';
      if (assemblyJobRunning || assemblyPlanningPending || Date.now() - (assemblyQueued.get(key) || 0) < 240000) return;
      const work = assemblyWork();
      if (!work || (!p && Math.random() > 0.2)) return;
      assemblyQueued.set(key, Date.now());
      doWhenFree(async () => { try { await tryKey('assembly', work); } finally { assemblyQueued.delete(key); } }, { key: 'assembly-work:' + key });
    };
    if (typeof perfEvery === 'function') perfEvery(8000, assemblyTick); else setInterval(assemblyTick, 8000);
  }, 700);
});
