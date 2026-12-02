// Kelo-bot-1 — js/maintenance.js
// Loaded after aircockpit.js. Machines that really need looking after (owner, 2026-12-01: "check the machines
// need proper repair ... if he doesn't repair, the machine will stop working and he will need to tow it").
// Builds on js/garage.js (v.service wear per part, wearVehicle after every drive, the garage jobs):
//   - More of the machine wears: engine hours, oil filter, air filter, hydraulics, battery, tracks (tracked
//     machines) besides garage.js's tires, brakes, oil, engine and body. Wear grows with distance and with the
//     work done (loaded, digging, pushing).
//   - Each kind has its own parts (MAINT_PARTS): the right engine oil and how much, the filter for that
//     machine, its hydraulic fluid, its battery. The garage's supply requests ask for these by name.
//   - Faults come from wear, never at random: past a part's limit (MAINT_FAULTS, with a small per-machine
//     spread so two machines don't fail together) it lights the ENG or BATT lamp (js/cabdetail.js), then puts
//     the machine in limp mode (half speed), then it breaks down where it stands (v.broken, saved): it will not
//     drive or work until it is repaired (towed in when it cannot reach the shop).
//   - maintStatus(v) for the service page; old saves start every new part at 0 (as new).

// --- Parts per kind ------------------------------------------------------------------------------------------
const MAINT_PARTS_DEFAULT = { oil: 'A 5 L jug of 5W-30 engine oil', oilLitres: 5, oilFilter: 'An oil filter', airFilter: 'An engine air filter', hydraulics: null, battery: 'A 12 V car battery' };
const MAINT_PARTS = {
  truck: { oil: 'A 40 L drum of 15W-40 heavy-duty diesel oil', oilLitres: 38, oilFilter: 'A KT12 dump truck oil filter (spin-on, diesel)', airFilter: 'A KT12 dump truck air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'Two 12 V heavy-duty truck batteries' },
  excavator: { oil: 'A 20 L pail of 15W-40 diesel engine oil', oilLitres: 14, oilFilter: 'A KX308 excavator engine oil filter', airFilter: 'A KX308 excavator air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'A 12 V heavy-duty battery' },
  dozer: { oil: 'A 20 L pail of 15W-40 diesel engine oil', oilLitres: 18, oilFilter: 'A KD5 dozer engine oil filter', airFilter: 'A KD5 dozer air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'A 12 V heavy-duty battery' },
  grader: { oil: 'A 20 L pail of 15W-40 diesel engine oil', oilLitres: 20, oilFilter: 'A KG140 grader engine oil filter', airFilter: 'A KG140 grader air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'A 12 V heavy-duty battery' },
  plane: { oil: 'A 4 L jug of aviation oil (W100)', oilLitres: 3.5, oilFilter: 'An aircraft engine oil filter', airFilter: 'An aircraft engine air filter', hydraulics: null, battery: 'A 12 V aircraft battery' },
  air: { oil: 'A 6 L jug of turbine/aero engine oil', oilLitres: 5, oilFilter: 'A helicopter engine oil filter', airFilter: 'A helicopter engine air filter', hydraulics: 'A 1 L can of aviation hydraulic fluid', battery: 'A 24 V aircraft battery' }
};
function maintParts(v) {
      const k = v.kind === 'air' && /balloon/i.test(v.name) ? null : v.kind;
      return { ...MAINT_PARTS_DEFAULT, ...(MAINT_PARTS[k] || {}) };
    }

// --- What wears -----------------------------------------------------------------------------------------
// per world unit driven (on top of garage.js's GARAGE_PARTS); `work` multiplies for loaded or working use
const MAINT_WEAR = { oilFilter: 0.08, airFilter: 0.05, hydraulics: 0.025, battery: 0.012, tracks: 0.03 };
const MAINT_TRACKED = new Set(['excavator', 'dozer']);
const MAINT_HYD = new Set(['truck', 'excavator', 'dozer', 'grader', 'air']);
// Limits (worn %): lamp, limp, broken; and what the fault is called
const MAINT_FAULTS = [
  { part: 'oil', lamp: 80, limp: 92, broken: 100, name: 'low oil pressure', lampKey: 'eng' },
  { part: 'oilFilter', lamp: 85, limp: 95, broken: 999, name: 'a clogged oil filter', lampKey: 'eng' },
  { part: 'airFilter', lamp: 85, limp: 93, broken: 999, name: 'a clogged air filter (losing power)', lampKey: 'eng' },
  { part: 'engine', lamp: 80, limp: 90, broken: 100, name: 'a rough-running engine', lampKey: 'eng' },
  { part: 'hydraulics', lamp: 80, limp: 92, broken: 100, name: 'a hydraulic leak', lampKey: 'eng' },
  { part: 'tires', lamp: 85, limp: 95, broken: 100, name: 'a flat tyre', lampKey: null },
  { part: 'tracks', lamp: 85, limp: 95, broken: 100, name: 'a thrown track', lampKey: null },
  { part: 'battery', lamp: 85, limp: 999, broken: 100, name: 'a flat battery (it won\'t start)', lampKey: 'batt' },
  { part: 'brakes', lamp: 85, limp: 95, broken: 999, name: 'worn-out brakes', lampKey: null }
];
// A small fixed spread per machine and part, always earlier (so the same wear does not fail every machine at once)
function maintSpread(v, part) {
      let h = 2166136261;
      for (const c of String(v.id) + part) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      return -((h >>> 0) % 1000) / 1000 * 6;   // 0..-6 %: only ever earlier (garage.js caps wear at 100)
    }
// The new parts and the engine hours live in v.maint (garage.js's v.service keeps its own five parts: its
// condition list and wear speech know only those)
function maintService(v) {
      if (!v.maint || typeof v.maint !== 'object') v.maint = {};
      const s = v.maint;
      for (const k of Object.keys(MAINT_WEAR)) if (!Number.isFinite(s[k])) s[k] = 0;
      if (!Number.isFinite(s.hours)) s.hours = 0;
      if (!MAINT_TRACKED.has(v.kind)) s.tracks = 0;
      if (!MAINT_HYD.has(v.kind)) s.hydraulics = 0;
      return s;
    }
// Every part's wear: garage.js's and the new ones
function maintWear(v) {
      return { ...(typeof vehicleService === 'function' ? vehicleService(v) : (v.service || {})), ...maintService(v) };
    }
// Where it stands: { faults: [{part, name, level: 'lamp'|'limp'|'broken', wear}], level, limp, broken }
function maintStatus(v) {
      const s = maintWear(v), faults = [];
      for (const F of MAINT_FAULTS) {
        const w = s[F.part]; if (!Number.isFinite(w)) continue;
        const sp = maintSpread(v, F.part);
        const level = w >= F.broken + sp ? 'broken' : w >= F.limp + sp ? 'limp' : w >= F.lamp + sp ? 'lamp' : null;
        if (level) faults.push({ part: F.part, name: F.name, level, wear: Math.round(w), lampKey: F.lampKey });
      }
      const rank = { lamp: 1, limp: 2, broken: 3 }, worst = faults.reduce((a, f) => Math.max(a, rank[f.level]), 0);
      return { faults, level: ['ok', 'lamp', 'limp', 'broken'][worst], limp: worst >= 2, broken: worst >= 3 || !!v.broken, hours: Math.round((s.hours || 0) * 10) / 10 };
    }
// The cab's ENG and BATT lamps
function maintLamps(v) {
      if (!v) return null;
      const st = maintStatus(v);
      return { eng: st.faults.some(f => f.lampKey === 'eng'), batt: st.faults.some(f => f.lampKey === 'batt') };
    }

// Wear: after every drive (garage.js's wearVehicle), more parts and the engine hours
if (typeof wearVehicle === 'function') {
  const maintBaseWear = wearVehicle;
  wearVehicle = function (v, dist) {
      maintBaseWear(v, dist);
      if (!v || !Number.isFinite(dist) || dist <= 0) return;
      const s = maintService(v), work = (v.load ? 1.4 : 1) * (MAINT_TRACKED.has(v.kind) ? 1.2 : 1);
      for (const [k, per] of Object.entries(MAINT_WEAR)) {
        if (k === 'tracks' && !MAINT_TRACKED.has(v.kind)) continue;
        if (k === 'hydraulics' && !MAINT_HYD.has(v.kind)) continue;
        s[k] = Math.min(110, Math.round((s[k] + dist * per * work) * 10) / 10);
      }
      // engine hours: about one hour per 250 units driven (a working machine idles and works between moves)
      s.hours = Math.round((s.hours + dist / 250 * work) * 100) / 100;
      maintCheck(v);
    };
}
// After wear: a breakdown is saved on the machine (where it stands), the rest is said once per level
function maintCheck(v) {
      const st = maintStatus(v);
      const said = v.maintSaid || (v.maintSaid = {});
      for (const f of st.faults) {
        const key = f.part + ':' + f.level;
        if (said[key]) continue;
        said[key] = Date.now();
        const plain = typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
        state.speechBubble = f.level === 'broken' ? `The ${plain} has broken down: ${f.name}. It won't go another metre until it's fixed.`
          : f.level === 'limp' ? `The ${plain} is limping along: ${f.name}. Half power until I fix it.`
          : `A warning lamp on the ${plain}: ${f.name}. I'll order the parts.`;
      }
      if (st.faults.some(f => f.level === 'broken') && !v.broken) {
        const f = st.faults.find(x => x.level === 'broken');
        v.broken = { at: Date.now(), why: f.name, part: f.part, x: +v.x.toFixed(2), z: +v.z.toFixed(2) };
        if (typeof maintNote === 'function') maintNote('broken', { id: v.id, why: f.name });
      }
      return st;
    }

// --- Limp mode and breakdowns in use ---------------------------------------------------------------------
// A broken-down machine will not drive (it stays where it stopped); a limping one goes at half speed
if (typeof driveVehicle === 'function') {
  const maintBaseDrive = driveVehicle;
  driveVehicle = async function (v, target, label) {
      if (v && v.broken) {
        const plain = typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
        state.speechBubble = `The ${plain} has broken down (${v.broken.why}). It has to be repaired${v.broken.towed ? '' : ', or towed to the shop'} first.`;
        maintNote('refused', { id: v.id, why: v.broken.why });
        if (typeof renderAllUI === 'function') renderAllUI();
        return false;
      }
      const st = v ? maintStatus(v) : null;
      if (st && st.limp) {
        const r = await maintBaseDriveLimp(maintBaseDrive, v, target, label);
        return r;
      }
      return maintBaseDrive(v, target, label);
    };
}
async function maintBaseDriveLimp(base, v, target, label) {
      // (the drive sets ridingSpeed from the vehicle type when he climbs in: halved for as long as he rides)
      let on = true;
      const halve = () => { if (!on) return; if (state.riding === v.id && !v.__limpSet) { state.ridingSpeed *= 0.5; v.__limpSet = true; } if (on) requestAnimationFrame(halve); };
      requestAnimationFrame(halve);
      try { return await base(v, target, label); } finally { on = false; delete v.__limpSet; }
    }
// A repair (any garage service) clears a breakdown once nothing is left at 'broken'
function maintRepaired(v, part) {
      const m = maintService(v), g = typeof vehicleService === 'function' ? vehicleService(v) : {};
      if (part && Number.isFinite(m[part])) m[part] = 0;
      else if (part && Number.isFinite(g[part])) g[part] = 0;
      if (v.maintSaid) Object.keys(v.maintSaid).filter(k => !part || k.startsWith(part + ':')).forEach(k => delete v.maintSaid[k]);
      if (v.broken && !maintStatus({ ...v, broken: null }).faults.some(f => f.level === 'broken')) v.broken = null;
      maintNote('repaired', { id: v.id, part });
    }

// What maintenance decided (tests read it)
const maintLog = [];
function maintNote(what, extra = {}) {
      maintLog.push({ t: Math.round(performance.now()), what, ...extra });
      if (maintLog.length > 80) maintLog.shift();
    }

// --- The garage's services reset the new parts too ---------------------------------------------------------
const MAINT_SERVICE_RESETS = { oil: ['oilFilter'], engine: ['oilFilter', 'airFilter'], tires: ['tracks'], brakes: [], body: [] };
function maintAfterService(v, service) {
      const s = maintService(v);
      (MAINT_SERVICE_RESETS[service] || []).forEach(k => { s[k] = 0; });
      maintRepaired(v, service);
    }
function maintWrapPlan(plan) {
      return function (job, ...rest) {
        const p = plan.call(this, job, ...rest);
        if (p && typeof p.finish === 'function') { const f = p.finish; p.finish = function (...a) { const r = f.apply(this, a); try { if (job && job.vehicle) maintAfterService(job.vehicle, job.service); } catch (e) { console.warn('maintenance:', e); } return r; }; }
        return p;
      };
    }
if (typeof WORKSHOP_MACHINES !== 'undefined' && WORKSHOP_MACHINES.garage && typeof WORKSHOP_MACHINES.garage.plan === 'function') WORKSHOP_MACHINES.garage.plan = maintWrapPlan(WORKSHOP_MACHINES.garage.plan);
if (typeof garageHallPlan === 'function') {
  const maintBaseHallPlan = garageHallPlan;
  garageHallPlan = function (job, v, service) {
      const p = maintBaseHallPlan(job, v, service);
      if (p && typeof p.finish === 'function') { const f = p.finish; p.finish = function (...a) { const r = f.apply(this, a); try { maintAfterService(v, service); } catch (e) { console.warn('maintenance:', e); } return r; }; }
      return p;
    };
}
// The road machines are serviced too (the dozer and the grader go to the garage hall, they are too big for
// the Workshop's door 1)
if (typeof garageVehicles === 'function') {
  const maintBaseGarageVehicles = garageVehicles;
  garageVehicles = function () {
      const base = maintBaseGarageVehicles();
      const more = (state.vehicles || []).filter(v => ['dozer', 'grader'].includes(v.kind) && !base.includes(v));
      return [...base, ...more];
    };
}
