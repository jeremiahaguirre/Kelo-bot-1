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
//   - Only machines the garage can service break down (maintCovered): boats, aircraft, the e-scooter and pedal
//     bikes have no garage job, so their wear stays as it was before this file (a stale v.broken on one of them
//     from an earlier build is cleared). Each fault that lights a lamp asks for the parts of the job that fixes
//     it (MAINT_FAULT_SERVICE); a broken-down machine away from the shop is towed in before its repair.

// --- Parts per kind ------------------------------------------------------------------------------------------
const MAINT_PARTS_DEFAULT = { oil: 'A 5 L jug of 5W-30 engine oil', oilLitres: 5, oilFilter: 'An oil filter', airFilter: 'An engine air filter', hydraulics: null, battery: 'A 12 V car battery', tires: 'A set of replacement tyres', tracks: null, brakes: 'A set of brake pads and rotors', body: 'Sheet steel patch panels and body filler' };
const MAINT_PARTS = {
  truck: { oil: 'A 40 L drum of 15W-40 heavy-duty diesel oil', oilLitres: 38, oilFilter: 'A KT12 dump truck oil filter (spin-on, diesel)', airFilter: 'A KT12 dump truck air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'Two 12 V heavy-duty truck batteries', tires: 'Heavy-duty 12.00R24 dump truck tyres', brakes: 'Heavy-duty air brake shoes and drums', body: 'Hardox dump-bed liner plate' },
  excavator: { oil: 'A 20 L pail of 15W-40 diesel engine oil', oilLitres: 14, oilFilter: 'A KX308 excavator engine oil filter', airFilter: 'A KX308 excavator air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'A 12 V heavy-duty battery', tires: null, tracks: 'KX308 track pads and master pin kit', brakes: 'Slew and travel brake seals', body: 'Heavy steel counterweight and boom guard plate' },
  dozer: { oil: 'A 20 L pail of 15W-40 diesel engine oil', oilLitres: 18, oilFilter: 'A KD5 dozer engine oil filter', airFilter: 'A KD5 dozer air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'A 12 V heavy-duty battery', tires: null, tracks: 'KD5 grouser shoes and track link pins', brakes: 'Steering clutch and brake band kit', body: 'Hardened blade cutting edge and end bits' },
  wrecker: { oil: 'A 40 L drum of 15W-40 heavy-duty diesel oil', oilLitres: 36, oilFilter: 'A heavy tow truck engine oil filter (spin-on, diesel)', airFilter: 'A heavy tow truck air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'Two 12 V heavy-duty truck batteries', tires: 'Heavy-duty 11R22.5 truck tyres', brakes: 'Heavy-duty air brake shoes and drums', body: 'Wrecker body and boom repair plate' },
  grader: { oil: 'A 20 L pail of 15W-40 diesel engine oil', oilLitres: 20, oilFilter: 'A KG140 grader engine oil filter', airFilter: 'A KG140 grader air filter element', hydraulics: 'A 20 L pail of ISO 46 hydraulic oil', battery: 'A 12 V heavy-duty battery', tires: '14.00R24 motor grader traction tyres', brakes: 'Wet-disc axle brake pads', body: 'KG140 moldboard cutting edge' },
  pickup: { oil: 'A 6 L jug of 5W-30 engine oil', oilLitres: 6, oilFilter: 'A pickup truck oil filter', airFilter: 'A pickup truck engine air filter', hydraulics: null, battery: 'A 12 V truck battery', tires: 'All-terrain LT265/70R17 pickup tyres', brakes: 'Pickup ceramic brake pads and rotors', body: 'Pickup bed and fender repair panel' },
  plane: { oil: 'A 4 L jug of aviation oil (W100)', oilLitres: 3.5, oilFilter: 'An aircraft engine oil filter', airFilter: 'An aircraft engine air filter', hydraulics: null, battery: 'A 12 V aircraft battery', tires: '6.00-6 aircraft main landing gear tyres', brakes: 'Aircraft disc brake linings', body: '2024-T3 aircraft skin sheet and rivets' },
  air: { oil: 'A 6 L jug of turbine/aero engine oil', oilLitres: 5, oilFilter: 'A helicopter engine oil filter', airFilter: 'A helicopter engine air filter', hydraulics: 'A 1 L can of aviation hydraulic fluid', battery: 'A 24 V aircraft battery', tires: 'Helicopter landing skid wear shoes', brakes: 'Rotor brake puck kit', body: 'Composite cowling patch kit' }
};
const maintPartsByKind = new Map();
function maintParts(v) {
      const k = v.kind === 'air' && /balloon/i.test(v.name) ? null : v.kind;
      let P = maintPartsByKind.get(k);
      if (!P) { P = { ...MAINT_PARTS_DEFAULT, ...(MAINT_PARTS[k] || {}) }; maintPartsByKind.set(k, P); }
      return P;
    }
// Which machines maintenance covers: the ones the garage services (garage.js's garageTakes, plus the dozer and
// the grader, which go to the garage hall) that drive on the ground and have an engine
const MAINT_GARAGE_EXTRA = new Set(['dozer', 'grader', 'wrecker']);
// (by kind and name, which is all it reads: maintStatus runs every frame from the cab's lamps, js/cabdetail.js)
const maintCoveredMemo = new Map();
function maintCovered(v) {
      if (!v) return false;
      const key = v.kind + '|' + v.name;
      let ok = maintCoveredMemo.get(key);
      if (ok === undefined) {
        const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
        ok = !!type && (type.mode === 'land' || type.mode === 'snow')
          && !(v.kind === 'bike' && !/motor|dirt/i.test(v.name))   // a bicycle or a skateboard: no engine
          && (MAINT_GARAGE_EXTRA.has(v.kind) || (typeof garageTakes === 'function' && garageTakes(v)));
        // (only once the vehicle types are there to ask)
        if (typeof vehicleTypeFor === 'function') maintCoveredMemo.set(key, ok);
      }
      return ok;
    }
// (a breakdown saved by an earlier build on something maintenance no longer covers, like a kayak's "low oil
// pressure", is cleared: nothing could ever repair it)
function maintClearStale(v) {
      if (!v || !v.broken || maintCovered(v)) return;
      maintNote('cleared-stale', { id: v.id, why: v.broken.why });
      v.broken = null;
      v.maintSaid = {};
    }

// --- What wears -----------------------------------------------------------------------------------------
// per world unit driven (on top of garage.js's GARAGE_PARTS); `work` multiplies for loaded or working use
const MAINT_WEAR = { oilFilter: 0.08, airFilter: 0.05, hydraulics: 0.025, battery: 0.012, tracks: 0.03 };
const MAINT_TRACKED = new Set(['excavator', 'dozer']);
const MAINT_HYD = new Set(['truck', 'excavator', 'dozer', 'grader', 'wrecker', 'air']);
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
// The garage job (GARAGE_SERVICES) that fixes each fault: its parts are what he asks for
// (a clogged air filter is changed with the oil and its filter, as in a real service, not by pulling the engine)
const MAINT_FAULT_SERVICE = { oil: 'oil', oilFilter: 'oil', airFilter: 'oil', engine: 'engine', hydraulics: 'hydraulics', tires: 'tires', tracks: 'tires', battery: 'battery', brakes: 'brakes' };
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
      maintClearStale(v);
      if (!maintCovered(v)) return { faults: [], level: 'ok', limp: false, broken: false, hours: Math.round(((v && v.maint && v.maint.hours) || 0) * 10) / 10 };
      const s = maintWear(v), faults = [], P = maintParts(v);
      for (const F of MAINT_FAULTS) {
        const w = s[F.part]; if (!Number.isFinite(w)) continue;
        if (F.part in P && !P[F.part]) continue;   // a part this machine does not have (tyres on a tracked dozer)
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
      if (maintCovered(v)) maintCheck(v);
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
        // the parts for the job that fixes it: asked for now (one list per job), unless they are in the shop
        const svc = MAINT_FAULT_SERVICE[f.part], missing = svc ? maintPartsMissing(v, svc) : [];
        const asked = missing.length ? maintSendList(v, svc) : null;
        const parts = !svc ? '' : !missing.length ? ' The parts for it are in the shop.' : asked ? ' I\'ve sent you the parts list.' : '';
        state.speechBubble = (f.level === 'broken' ? `The ${plain} has broken down: ${f.name}. It won't go another metre until it's fixed.`
          : f.level === 'limp' ? `The ${plain} is limping along: ${f.name}. Half power until I fix it.`
          : `A warning lamp on the ${plain}: ${f.name}.`) + parts;
      }
      if (st.faults.some(f => f.level === 'broken') && !v.broken) {
        const f = st.faults.find(x => x.level === 'broken');
        v.broken = { at: Date.now(), why: f.name, part: f.part, x: +v.x.toFixed(2), z: +v.z.toFixed(2) };
        if (typeof maintNote === 'function') maintNote('broken', { id: v.id, why: f.name });
        // away from the shop with nothing he owns that could tow it: he asks for a machine that can
        if (!maintAtShop(v, MAINT_FAULT_SERVICE[f.part]) && maintAskForTower(v)) state.speechBubble += MAINT_TRACKED.has(v.kind) ? ' It runs on tracks, so I\'ve asked you for a low-loader to bring it in on.' : ' I\'ve asked you for a machine to tow it in with.';
      }
      return st;
    }

// --- Limp mode and breakdowns in use ---------------------------------------------------------------------
// A broken-down machine will not drive (it stays where it stopped); a limping one goes at half speed
if (typeof driveVehicle === 'function') {
  const maintBaseDrive = driveVehicle;
  driveVehicle = async function (v, target, label, opts) {
      if (v && v.broken) maintClearStale(v);
      if (v && v.broken) {
        const plain = typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
        if (!maintCrawlOk(v, target)) {
          state.speechBubble = `The ${plain} has broken down (${v.broken.why}). It has to be repaired${v.broken.towed ? '' : ', or towed to the shop'} first.`;
          maintNote('refused', { id: v.id, why: v.broken.why });
          if (typeof renderAllUI === 'function') renderAllUI();
          return false;
        }
        // towed in: only the last metres at the shop (into the bay, out again), at half speed (said the first time:
        // on the way out the repair is already in, and only its finish clears the breakdown)
        if (!v.broken.crawled) {
          state.speechBubble = v.broken.part === 'battery' ? `Booster pack on the ${plain}'s flat battery, just to move it the last few metres at the shop.`
            : `The ${plain} only goes the last few metres at the shop, slowly (${v.broken.why}).`;
          v.broken.crawled = true;
        }
        maintNote('crawl', { id: v.id, to: target && [+target.x.toFixed(1), +target.z.toFixed(1)] });
        return maintBaseDriveLimp(maintBaseDrive, v, target, label, opts);
      }
      const st = v ? maintStatus(v) : null;
      if (st && st.limp) {
        const r = await maintBaseDriveLimp(maintBaseDrive, v, target, label, opts);
        return r;
      }
      return maintBaseDrive(v, target, label, opts);
    };
}
let maintLimpId = null, maintLimpApplied = false;
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
  if (!maintLimpId) return;
  if (state.riding === maintLimpId) {
    if (!maintLimpApplied) { state.ridingSpeed *= 0.5; maintLimpApplied = true; }
  } else {
    maintLimpApplied = false;
  }
});
// A towed-in machine at the shop may move the last metres (into the bay and out); nothing further
const MAINT_CRAWL = 30;   // units (about 19 m): the shop's apron
function maintCrawlOk(v, target) {
      const T = v && v.broken && v.broken.towed ? v.broken.towedTo : null;
      if (!T || !target || !Number.isFinite(target.x) || !Number.isFinite(target.z)) return false;
      return Math.hypot(target.x - T.x, target.z - T.z) <= MAINT_CRAWL && Math.hypot(v.x - T.x, v.z - T.z) <= MAINT_CRAWL;
    }
async function maintBaseDriveLimp(base, v, target, label, opts) {
      // (the drive sets ridingSpeed from the vehicle type when he climbs in: halved for as long as he rides)
      maintLimpId = v.id; maintLimpApplied = false;
      try { return await base(v, target, label, opts); } finally { maintLimpId = null; maintLimpApplied = false; }
    }
// A repair (any garage service) clears a breakdown once nothing is left at 'broken'
function maintRepaired(v, part) {
      const m = maintService(v), g = typeof vehicleService === 'function' ? vehicleService(v) : {};
      if (part && Number.isFinite(m[part])) m[part] = 0;
      else if (part && Number.isFinite(g[part])) g[part] = 0;
      if (v.maintSaid) Object.keys(v.maintSaid).filter(k => !part || k.startsWith(part + ':')).forEach(k => delete v.maintSaid[k]);
      if (v.broken) {
        // still broken by another fault: that one is what it waits for now (where it stands and the tow stay)
        const still = maintStatus({ ...v, broken: null }).faults.find(f => f.level === 'broken');
        if (!still) v.broken = null;
        else Object.assign(v.broken, { why: still.name, part: still.part });
      }
      maintNote('repaired', { id: v.id, part });
    }

// What maintenance decided (tests read it)
const maintLog = [];
function maintNote(what, extra = {}) {
      maintLog.push({ t: Math.round(performance.now()), what, ...extra });
      if (maintLog.length > 80) maintLog.shift();
    }

// --- The garage's services reset the new parts too ---------------------------------------------------------
const MAINT_SERVICE_RESETS = { oil: ['oilFilter', 'airFilter'], engine: ['oilFilter'], tires: ['tracks'], brakes: [], body: [], hydraulics: [], battery: [] };
function maintAfterService(v, service) {
      const s = maintService(v);
      (MAINT_SERVICE_RESETS[service] || []).forEach(k => { s[k] = 0; });
      maintRepaired(v, service);
    }
function maintWrapPlan(plan) {
      return function (job, ...rest) {
        const p = plan.call(this, job, ...rest);
        // (a garage hall plan has its own hook below: not twice)
        if (p && typeof p.finish === 'function' && !p.maintHooked) { const f = p.finish; p.finish = function (...a) { const r = f.apply(this, a); try { if (job && job.vehicle) maintAfterService(job.vehicle, job.service); } catch (e) { console.warn('maintenance:', e); } return r; }; }
        return p;
      };
    }
if (typeof WORKSHOP_MACHINES !== 'undefined' && WORKSHOP_MACHINES.garage && typeof WORKSHOP_MACHINES.garage.plan === 'function') WORKSHOP_MACHINES.garage.plan = maintWrapPlan(WORKSHOP_MACHINES.garage.plan);
if (typeof garageHallPlan === 'function') {
  const maintBaseHallPlan = garageHallPlan;
  garageHallPlan = function (job, v, service) {
      const p = maintBaseHallPlan(job, v, service);
      if (p && typeof p.finish === 'function') { const f = p.finish; p.finish = function (...a) { const r = f.apply(this, a); try { maintAfterService(v, service); } catch (e) { console.warn('maintenance:', e); } return r; }; p.maintHooked = true; }
      return p;
    };
}
// The road machines are serviced too (the dozer and the grader go to the garage hall, they are too big for
// the Workshop's door 1)
if (typeof garageVehicles === 'function') {
  const maintBaseGarageVehicles = garageVehicles;
  garageVehicles = function () {
      const base = maintBaseGarageVehicles();
      const more = (state.vehicles || []).filter(v => MAINT_GARAGE_EXTRA.has(v.kind) && !base.includes(v));
      return [...base, ...more];
    };
}
// The job for a broken-down machine: the one that fixes what broke
function maintBrokenService(v) {
      const part = v.broken && v.broken.part || ((maintStatus({ ...v, broken: null }).faults.find(f => f.level === 'broken') || {}).part);
      return MAINT_FAULT_SERVICE[part] || 'oil';
    }
// What the garage does next: a broken-down machine first, then a machine limping or with a lamp on one of this
// file's parts (hydraulics, battery, filters, tracks), then garage.js's own pick. A job whose parts were asked
// for and have not come yet waits for them (it is not picked again and again).
if (typeof garageServiceDue === 'function') {
  const maintBaseDue = garageServiceDue;
  garageServiceDue = function () {
      const waiting = (v, svc) => maintPartsMissing(v, svc).length > 0 && !!maintListRequest(v, svc);
      const plain = v => typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
      const due = (v, svc, why) => ({ key: 'garage', job: { vehicle: v, service: svc }, why });
      let best = null;
      for (const v of garageVehicles().filter(maintCovered)) {
        if (v.broken) {
          const svc = maintBrokenService(v), says = `My ${plain(v)} has broken down (${v.broken.why}): it needs ${GARAGE_SERVICES[svc].title}.`;
          if (waiting(v, svc)) continue;
          if (maintAtShop(v, svc)) return due(v, svc, says);
          // (a tracked machine away from the shop is not towed: picked once so he says why, then it waits)
          if (MAINT_TRACKED.has(v.kind)) {
            if (maintTowWaiting(v)) continue;
            const ll = typeof lowloaderFor === 'function' ? lowloaderFor() : null;
            return due(v, svc, `${says} It runs on tracks, so ${ll ? 'it comes in on the low-loader' : 'it has to come in on a low-loader'}.`);
          }
          // away from the shop: towed in first (maintTowIn). After a tow that failed, or one with nothing ready to
          // tow, he leaves it a while before trying again (the other workshop jobs go ahead meanwhile)
          if (maintTowWaiting(v)) continue;
          if (maintTowerFor(v)) return due(v, svc, says);
          // a machine he owns that could tow it once it has fuel or he has learned it: the job is picked so that
          // maintTowIn sees to that first (fuel asked for, the learning queued)
          const idle = maintTowerFor(v, false);
          if (idle) return due(v, svc, `${says} First my ${plain(idle)} has to be ready to tow it in.`);
          // (nothing at all that could tow it: it waits for the machine asked for in maintCheck)
          continue;
        }
        for (const f of maintStatus(v).faults) {
          const svc = MAINT_FAULT_SERVICE[f.part], rank = f.level === 'limp' ? 2 : 1;
          if (!(f.part in MAINT_WEAR) || !svc || waiting(v, svc)) continue;
          if (best && (best.rank > rank || (best.rank === rank && best.wear >= f.wear))) continue;
          best = { rank, wear: f.wear, d: due(v, svc, `My ${plain(v)} has ${f.name}: it needs ${GARAGE_SERVICES[svc].title}.`) };
        }
      }
      if (best && best.rank >= 2) return best.d;
      const base = maintBaseDue();
      if (base && !(base.job && base.job.vehicle && maintCovered(base.job.vehicle) && waiting(base.job.vehicle, base.job.service))) return base;
      return best ? best.d : null;
    };
}

// --- Parts through the Post Office (owner: parts come only from him; Kelo asks, the owner sends, the parcel
// comes to the Post Office, Kelo collects it there and carries it to the shop before it counts) -----------
// The parts a service needs, for this machine (names from MAINT_PARTS)
const MAINT_SERVICE_PARTS = {
  oil: v => [['oil', 1], ['oilFilter', 1], ['airFilter', 1]],
  engine: v => [['oil', 1], ['oilFilter', 1]],
  tires: v => MAINT_TRACKED.has(v.kind) ? [['tracks', 1]] : [['tires', 1]],
  brakes: v => [['brakes', 1]],
  body: v => [['body', 1]],
  hydraulics: v => [['hydraulics', 1]],
  battery: v => [['battery', 1]]
};
function maintPartsLedger() {
      if (!state.serviceParts || typeof state.serviceParts !== 'object') state.serviceParts = {};
      return state.serviceParts;
    }
function maintLedgerOf(name) { const L = maintPartsLedger(); return L[name] || (L[name] = { owned: 0, carrying: 0 }); }
// The list lines for a service on this machine: one line per part, by its real name
function maintServiceLines(v, service) {
      const P = maintParts(v), want = (MAINT_SERVICE_PARTS[service] || (() => []))(v);
      return want.filter(([k]) => P[k]).map(([k, qty]) => ({ id: 'svc-' + k, fk: 'svc', key: P[k], name: P[k], qty, unit: '', kind: 'part', why: `${service} service on the ${typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name}` }));
    }
// (the list card counts a part as got only once it is in the shop: carried there, not just in the mailbox)
if (typeof rwLineGot === 'function') {
  const maintBaseLineGot = rwLineGot;
  rwLineGot = function (l) { return l && l.fk === 'svc' ? Math.min(l.qty, maintLedgerOf(l.key).owned) : maintBaseLineGot(l); };
}
function maintPartsMissing(v, service) {
      return maintServiceLines(v, service).filter(l => maintLedgerOf(l.key).owned < l.qty);
    }
// The open parts list for this job (none once its parts were used), without touching it
function maintFindList(v, service) {
      return (state.requestsToUser || []).find(r => r.category === 'joblist' && r.service && r.svcVehicle === v.id && r.svcKind === service && !r.declined && !r.used) || null;
    }
function maintListRequest(v, service) {
      const req = maintFindList(v, service);
      if (req) maintSyncList(req, v, service);
      return req;
    }
// A part he need not ask for again: enough of it in the shop or in his arms, or already sent on another open
// list for this machine that its own job does not use (an older save's engine list that sent the air filter,
// before it moved to the oil service). A part both jobs use (the oil) is asked for on each.
function maintPartCovered(v, service, l) {
      const L = maintLedgerOf(l.key);
      if (L.owned + L.carrying >= l.qty) return true;
      return (state.requestsToUser || []).some(r => r.category === 'joblist' && r.service && r.svcVehicle === v.id && r.svcKind !== service && !r.declined && !r.used
        && Array.isArray(r.lines) && r.lines.some(x => x.key === l.key && x.sent > 0)
        && !maintServiceLines(v, r.svcKind).some(x => x.key === l.key));
    }
// A list sent before a job's parts changed (the air filter moved from the engine job to the oil service) would
// wait forever for a part it never asked for: the missing line is added to it once (and the list shows it
// again). A line nothing sent yet that the job no longer needs comes off.
function maintSyncList(req, v, service) {
      if (!Array.isArray(req.lines)) return false;
      const want = maintServiceLines(v, service);
      let changed = false;
      want.forEach(l => {
        if (req.lines.some(x => x.id === l.id)) return;
        if (maintPartCovered(v, service, l)) return;
        req.lines.push({ ...l, sent: 0, got: 0 });
        changed = true;
      });
      const keep = req.lines.filter(x => !(x.fk === 'svc' && !want.some(l => l.id === x.id) && !(x.sent > 0) && !(x.got > 0)));
      if (keep.length !== req.lines.length) { req.lines = keep; changed = true; }
      if (changed) {
        req.listRev = Date.now();
        if (req.fulfilled && req.lines.some(x => !(x.sent > 0))) req.fulfilled = false;
        maintNote('list-synced', { id: v.id, service, lines: req.lines.map(l => l.name) });
      }
      return changed;
    }
// One list per job (the joblist card, Send all), not one request per part
function maintSendList(v, service) {
      let req = maintListRequest(v, service);
      if (req) return req;
      const need = maintPartsMissing(v, service).filter(l => !maintPartCovered(v, service, l)).map(l => ({ ...l, sent: 0, got: 0 }));
      if (!need.length) return null;
      const plain = typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
      req = { id: 'req-svc-' + v.id + '-' + service + '-' + Date.now().toString(36), category: 'joblist', service: true, svcVehicle: v.id, svcKind: service, icon: '🔧', urgency: 'Parts list',
        title: `Parts for the ${plain} (${service})`.slice(0, 80), question: `The ${plain} needs ${GARAGE_SERVICES[service] ? GARAGE_SERVICES[service].title : service}. Could you send these parts?`,
        jobTask: null, lines: need, listRev: Date.now(), fulfilled: false, declined: false, userAnswer: '' };
      state.requestsToUser.unshift(req);
      if (typeof showToast === 'function') showToast(`🔧 Kelo-1 sent you a parts list for the ${plain}`);
      maintNote('parts-asked', { id: v.id, service, lines: need.map(l => l.name) });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return req;
    }
// Opened at the Post Office: the parts are in his arms (carrying), not yet in the shop
if (typeof openRoadworkKit === 'function') {
  const maintBaseOpenKit = openRoadworkKit;
  openRoadworkKit = async function (parcel) {
      const req = (state.requestsToUser || []).find(r => r.id === parcel.jobKit.reqId);
      if (!req || !req.service) return maintBaseOpenKit(parcel);
      const got = [];
      (parcel.jobKit.lines || []).forEach(([id, qty]) => { const l = req.lines.find(x => x.id === id); if (!l) return; maintLedgerOf(l.key).carrying += qty; got.push(l.name); });
      if (typeof finishMailDelivery === 'function') finishMailDelivery(parcel);   // (in his care now: a reload on the way to the shop counted them twice)
      req.listRev = Date.now();
      const v = (state.vehicles || []).find(x => x.id === req.svcVehicle);
      state.speechBubble = clipSaid(`The parts for the ${v ? plainItem(v.name).toLowerCase() : 'machine'}: ${got.join(', ')}. Thank you, ${parcel.from}! Off to the shop with them.`, 400);
      maintNote('parcel-opened', { id: req.svcVehicle, parts: got });
      if (typeof renderAllUI === 'function') renderAllUI();
      await maintCarryToShop(v, got);
      return true;
    };
}
// Where the parts go: the garage hall (the Workshop only when there is no hall)
function maintShopSpot(v) {
      if (v && typeof garageHallBays === 'function') { const b = garageHallBays()[0]; if (b && b.front) return { ...b.front, name: 'the garage hall' }; }
      if (typeof workshopAssemblyBay === 'function') { const o = workshopAssemblyBay(1).outside; if (o) return { x: o.x, z: o.z, name: 'the Workshop' }; }
      return null;
    }
// Where a tow machine stops with a broken-down vehicle: on the vehicle lane outside the garage hall's bay (or
// Workshop door 1) with clearance for the tow machine's front end, never at the glass pedestrian door
function maintTowSpot(v, tow, service) {
      const tb = tow && typeof parkBody === 'function' && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[tow.id]
        ? parkBody(tow, vehicleMeshes[tow.id]) : null;
      const lead = tb ? Math.max(3.5, tb.len / 2 + tb.cx + 1.5) : 5.0;
      if (v && typeof garageHallBays === 'function') {
        // (the bay the job uses for this service: js/garagehall.js garageLiftFor, the pit for a big machine's oil)
        const heavy = typeof garageLiftFor !== 'function' || garageLiftFor(v, service) === 'columns';
        const bays = garageHallBays(), b = bays.find(x => x.key === (!heavy ? 'g4' : service === 'oil' ? 'g2' : 'g3')) || bays[0];
        if (b && b.front) return { x: b.front.x, z: b.front.z + Math.max(2.0, lead - 3.0), name: 'the garage hall' };
      }
      if (typeof WORKSHOP_SITE !== 'undefined' && typeof WS_DOORS !== 'undefined' && WS_DOORS.vehicle) {
        return { x: WORKSHOP_SITE.x + WS_DOORS.vehicle.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + Math.max(5.5, lead + 1.5), name: 'the Workshop' };
      }
      return maintShopSpot(v);
    }
// Is the broken-down machine at the shop (towed in, or it broke down on the apron)?
function maintAtShop(v, service) {
      if (!v || !v.broken) return true;
      // (still chained on the low-loader, or being loaded onto it: not at the shop, wherever the rig stopped; the
      // low-loader finishes the haul and unloads it first, js/lowloader.js)
      if (v.broken.onLowloader || v.broken.loadingOnto) return false;
      if (v.broken.towed && v.broken.towedTo && Math.hypot(v.x - v.broken.towedTo.x, v.z - v.broken.towedTo.z) <= MAINT_CRAWL) return true;
      const to = maintTowSpot(v, null, service);
      if (to && Math.hypot(v.x - to.x, v.z - to.z) <= MAINT_CRAWL) { Object.assign(v.broken, { towed: true, towedTo: { x: +to.x.toFixed(2), z: +to.z.toFixed(2) } }); return true; }
      return false;
    }
// He carries the parcel (a box in his arms) to the shop; there the parts count as his
async function maintCarryToShop(v, names) {
      const to = maintShopSpot(v);
      const box = typeof THREE !== 'undefined' ? new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), new THREE.MeshStandardMaterial({ color: 0xb08350, roughness: 0.9 })) : null;
      if (box) { box.name = 'parts parcel'; box.scale.set(1.001, 1.001, 1.001); if (typeof setCarriedObject === 'function') setCarriedObject(box); }
      try {
        if (to) {
          state.moodEmoji = '📦'; state.moodTitle = `Carrying the parts to ${to.name}`;
          state.targetPos = { x: to.x, z: to.z };
          if (typeof renderAllUI === 'function') renderAllUI();
          await waitForArrival(120000);
        }
      } finally {
        if (box && typeof setCarriedObject === 'function') setCarriedObject(null, 0, { placed: true });
      }
      // (only once he is really there: a walk that gave up keeps them in his care, to be carried again)
      const there = !to || Math.hypot(state.botPos.x - to.x, state.botPos.z - to.z) < 4;
      if (!there) { maintNote('carry-failed', { id: v && v.id, to: to && [to.x, to.z], botAt: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] }); return false; }
      names.forEach(n => { const L = maintLedgerOf(n); L.owned += L.carrying; L.carrying = 0; });
      maintNote('parts-in-shop', { id: v && v.id, parts: names, at: to && to.name, botAt: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    }
// A garage job needs this machine's own parts in the shop; until then he sends the list and waits
if (typeof runMachineJob === 'function') {
  const maintBaseRunJob = runMachineJob;
  runMachineJob = async function (key, job = {}, originLabel) {
      if (key === 'garage') {
        const v = job.vehicle || (typeof garageVehicles === 'function' ? garageVehicles()[0] : null);
        const service = typeof garageServiceFor === 'function' ? garageServiceFor(job) : job.service;
        // (parts still in his care, a carry that did not get there: carried to the shop now)
        const inCare = v && service ? maintServiceLines(v, service).filter(l => maintLedgerOf(l.key).carrying > 0).map(l => l.key) : [];
        if (inCare.length) await maintCarryToShop(v, inCare);
        if (v && service && maintPartsMissing(v, service).length) {
          maintSendList(v, service);
          const plain = plainItem(v.name).toLowerCase();
          state.speechBubble = clipSaid(`I can't do the ${service} service on the ${plain} without its parts: ${maintPartsMissing(v, service).map(l => l.name).join(', ')}. I've sent the list.`, 380);
          if (typeof renderAllUI === 'function') renderAllUI();
          return 'waiting-parts';
        }
        // broken down away from the shop: towed in first (maintTowIn), then the repair
        if (v && v.broken && maintCovered(v) && !maintAtShop(v, service)) {
          if ((typeof workshopJobRunning !== 'undefined' && workshopJobRunning) || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
          let towed;
          state.isPracticing = true;
          try { towed = await maintTowIn(v, service); } finally { state.isPracticing = false; }
          if (towed !== 'towed') return towed === 'no-tow' ? 'no-tow' : false;
        }
        const r = await maintBaseRunJob(key, job, originLabel);
        // used up: this machine's parts leave the ledger, and its list is done with
        // (the list is found before the parts come off, and is not synced: a sync then would ask for them again)
        if (r === true && v && service) { const req = maintFindList(v, service); maintServiceLines(v, service).forEach(l => { const L = maintLedgerOf(l.key); L.owned = Math.max(0, L.owned - l.qty); }); if (req) req.used = true; maintNote('parts-used', { id: v.id, service }); }
        return r;
      }
      return maintBaseRunJob(key, job, originLabel);
    };
}
// (the garage's generic oil and filter give way to the machine's own; gloves and the rest stay)
if (typeof WORKSHOP_MACHINES !== 'undefined' && WORKSHOP_MACHINES.garage && typeof WORKSHOP_MACHINES.garage.needsFor === 'function') {
  const maintBaseNeeds = WORKSHOP_MACHINES.garage.needsFor;
  WORKSHOP_MACHINES.garage.needsFor = job => maintBaseNeeds(job).filter(k => !['engineOil', 'oilFilter', 'tires', 'brakePads', 'migWire'].includes(k));
}
// (the kit is named for what it is: the parts for that machine)
if (typeof sendRoadworkList === 'function') {
  const maintBaseSendList = sendRoadworkList;
  sendRoadworkList = function (reqId, lineIds = null, visitor = 'curiousWanderer') {
      const req = (state.requestsToUser || []).find(r => r.id === reqId);
      const entry = maintBaseSendList(reqId, lineIds, visitor);
      if (entry && req && req.service) { entry.name = req.title.replace(/^Parts for/, 'Parts kit for').slice(0, 80); entry.emoji = '🔧'; }
      return entry;
    };
}

// --- Into the garage hall: transport pose (measured against the hall door 5.8 x 6.2) -----------------------
// At rest the excavator's boom stands 6.95 high and the grader's moldboard is 6.44 wide: through the hall door
// (5.8 wide, 6.2 high) they go the way an operator takes them in, the excavator with its boom down and bucket
// curled (5.51 high), the grader with its moldboard swung round (4.21 wide); back to work pose afterwards
const MAINT_TRANSPORT_POSE = {
  excavator: { boom: 0.35, stick: -2.5, bucket: 1.7 },
  grader: { bladeYaw: 1.0 }
};
function maintTransportPose(v, on) {
      const m = vehicleMeshes[v.id], u = m && m.userData, P = MAINT_TRANSPORT_POSE[v.kind];
      if (!u || !P) return;
      if (on) {
        if (u.transportSaved) return;
        u.transportSaved = { boom: u.boom && u.boom.rotation.z, stick: u.stick && u.stick.rotation.z, bucket: u.bucket && u.bucket.rotation.z, bladeYaw: u.blade && u.blade.rotation.y };
        if (P.boom !== undefined && u.boom) u.boom.rotation.z = P.boom;
        if (P.stick !== undefined && u.stick) u.stick.rotation.z = P.stick;
        if (P.bucket !== undefined && u.bucket) u.bucket.rotation.z = P.bucket;
        if (P.bladeYaw !== undefined && u.blade) u.blade.rotation.y = P.bladeYaw;
        maintNote('transport-pose', { id: v.id, kind: v.kind });
      } else if (u.transportSaved) {
        const S = u.transportSaved;
        if (u.boom && S.boom !== undefined) u.boom.rotation.z = S.boom;
        if (u.stick && S.stick !== undefined) u.stick.rotation.z = S.stick;
        if (u.bucket && S.bucket !== undefined) u.bucket.rotation.z = S.bucket;
        if (u.blade && S.bladeYaw !== undefined) u.blade.rotation.y = S.bladeYaw;
        u.transportSaved = null;
      }
    }
if (typeof garageHallVisit === 'function') {
  const maintBaseHallVisit = garageHallVisit;
  garageHallVisit = async function (v, service, bay, job) {
      maintTransportPose(v, true);
      // (a long machine lines up with the bay further out, so it turns onto the bay line clear of the door
      // pillars: the grader's 16.45 swept the pillar from the hall's own line-up spot 9 out)
      const m = vehicleMeshes[v.id], b = m && typeof parkBody === 'function' ? parkBody(v, m) : null;
      const extra = b ? Math.max(0, b.len / 2 - 4) : 0;
      const B = bay && bay.front && extra > 0 ? { ...bay, front: { x: bay.front.x, z: bay.front.z + extra } } : bay;
      if (B !== bay) maintNote('hall-lineup', { id: v.id, extra: +extra.toFixed(1) });
      try { return await maintBaseHallVisit(v, service, B, job); } finally { maintTransportPose(v, false); }
    };
}

// --- The oil change, step by step (garage hall service pit) ---------------------------------------------------
// The hall runs three summary steps for an oil change; these become the real sequence with props that move
// and the tool in his hands at each step: chocks, drain caddy under the sump, wrench on the drain plug, plug
// out and the old oil running into the caddy, new washer and plug back, filter wrench, old filter off
// (dripping), fresh oil on the new gasket, new filter on hand-tight, refill through a funnel from the machine's
// own oil jug, dipstick, start and leak check, service counter reset, old oil and filter into the waste drum.
// The oil level is tracked (v.maint.oilLevel: 0..1) so a test can see it go from old to empty to full.
let maintOilJob = null;   // { v, props, sump, floorY }
function maintProp(kind) {
      const M = (c, r = 0.6, m = 0.2) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const g = new THREE.Group(); g.name = 'oil-change ' + kind;
      const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
      if (kind === 'caddy') { add(new THREE.CylinderGeometry(0.55, 0.5, 0.35, 20), M(0xf2b705, 0.5)); g.userData.oil = add(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 20), M(0x2a1a08, 0.15, 0.1), 0, 0.02, 0); g.userData.oil.visible = false; }
      else if (kind === 'plug') { add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 6), M(0x9aa1a6, 0.3, 0.9)); add(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10), M(0x9aa1a6, 0.3, 0.9), 0, 0.06, 0); }
      else if (kind === 'stream') { add(new THREE.CylinderGeometry(0.03, 0.045, 1, 8), new THREE.MeshStandardMaterial({ color: 0x3b2408, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 })); }
      else if (kind === 'wrench') { add(new THREE.BoxGeometry(0.06, 0.03, 0.42), M(0x9aa1a6, 0.3, 0.9)); add(new THREE.TorusGeometry(0.05, 0.015, 6, 10), M(0x9aa1a6, 0.3, 0.9), 0, 0, 0.22, Math.PI / 2); }
      else if (kind === 'filterWrench') { add(new THREE.TorusGeometry(0.1, 0.012, 6, 16), M(0x30343a, 0.4, 0.7), 0, 0, 0, Math.PI / 2); add(new THREE.BoxGeometry(0.04, 0.03, 0.3), M(0x30343a, 0.4, 0.7), 0, 0, 0.22); }
      else if (kind === 'filterOld' || kind === 'filterNew') { add(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16), M(kind === 'filterNew' ? 0x1d4ed8 : 0x2b2f33, 0.45, 0.4)); add(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), M(0x111111, 0.8), 0, -0.115, 0); }
      else if (kind === 'jug') { add(new THREE.BoxGeometry(0.28, 0.38, 0.2), M(0x0f766e, 0.5)); add(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 10), M(0xffffff, 0.6), 0.08, 0.22, 0); }
      else if (kind === 'funnel') { add(new THREE.ConeGeometry(0.14, 0.24, 14, 1, true), M(0xef4444, 0.6), 0, 0, 0, Math.PI); }
      else if (kind === 'dipstick') { add(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 6), M(0xd1d5db, 0.3, 0.9)); add(new THREE.TorusGeometry(0.03, 0.008, 6, 10), M(0xf59e0b, 0.5), 0, 0.37, 0); }
      else if (kind === 'drum') { add(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 20), M(0x14532d, 0.6, 0.3)); }
      else if (kind === 'chock') { add(new THREE.BoxGeometry(0.3, 0.22, 0.35), M(0xf59e0b, 0.7)); }
      return g;
    }
function maintPropsAdd(kind, x, y, z) { const p = maintProp(kind); p.position.set(x, y, z); scene.add(p); maintOilJob.props.push(p); return p; }
function maintPropsClear() {
  if (!maintOilJob) return;
  const mats = new Set();
  maintOilJob.props.forEach(p => {
    if (p.parent) p.parent.remove(p);
    p.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
    });
  });
  mats.forEach(m => m.dispose());
  maintOilJob.props = [];
}
function maintHold(kind) { if (typeof setCarriedObject !== 'function') return null; const p = kind ? maintProp(kind) : null; if (p) p.scale.set(1.001, 1.001, 1.001); setCarriedObject(p); return p; }
async function maintOilSequence(stepBase, which) {
      const J = maintOilJob, v = J.v, m = vehicleMeshes[v.id], s = maintService(v), P = maintParts(v);
      if (!Number.isFinite(s.oilLevel)) s.oilLevel = 0.6;
      const a = m.rotation.y, fx = Math.cos(a), fz = -Math.sin(a), body = typeof parkBody === 'function' ? parkBody(v, m) : { cx: 0, len: 6, half: 2 };
      // the sump: under the engine (the back half for these machines), the floor of the pit below it
      let sx = m.position.x + fx * (body.cx - body.len * 0.18), sz = m.position.z + fz * (body.cx - body.len * 0.18);
      // (up on the garage hall's lift: the drain plug over his head where he stands under it, the caddy on the floor,
      // each tool on the thing it turns, where his hands are: js/garage.js, garageStep)
      const lifted = typeof wnTrip !== 'undefined' && wnTrip.active && Boolean(wnTrip.lift) && wnTrip.vehicle === v;
      if (lifted) { const p = garageOilPlug(); sx = p.x; sz = p.z; }
      const under = m.position.y + 0.35, floor = lifted ? WORKSHOP_PAD_Y + HALL_FLOOR_Y : (typeof WORKSHOP_PAD_Y === 'number' ? WORKSHOP_PAD_Y : 0) - 0.9;
      const plain = plainItem(v.name).toLowerCase();
      const holdAt = { x: sx, y: under - 0.1, z: sz };
      const hold = kind => {
        if (!lifted) return maintHold(kind);
        if (J.inHand && J.inHand.parent) J.inHand.visible = false;
        J.inHand = kind ? maintPropsAdd(kind, holdAt.x, holdAt.y, holdAt.z) : null;
        return J.inHand;
      };
      if (which === 'drain') {
        if (!lifted) {
        hold('chock');
        await stepBase('Chocks under the wheels, engine off, key out', jobMinutesMs(0.5), null, 'Warm oil drains best: it ran on the way over. Chocks in, key in my pocket.');
        hold(null); maintPropsAdd('chock', m.position.x - fz * body.half, m.position.y + 0.11, m.position.z + fx * body.half);
        }
        const caddy = J.caddy = maintPropsAdd('caddy', sx, floor + 0.18, sz);
        if (lifted) { caddy.scale.setScalar(0.62); caddy.position.y = floor + 0.11; }   // (a 43 cm drain pan he can carry)
        await stepBase('Drain caddy under the sump', jobMinutesMs(0.5), null, 'Caddy right under the drain plug, from the pit.'.replace('pit', lifted ? 'floor' : 'pit'));
        hold('wrench');
        const plug = maintPropsAdd('plug', sx, under, sz);
        await stepBase('Wrench on the drain plug', jobMinutesMs(1), k => { plug.rotation.y = -k * Math.PI * 4; plug.position.y = under - k * 0.04; }, 'Lefty-loosey. A few turns by hand at the end so it doesn\'t drop into the caddy.');
        const stream = maintPropsAdd('stream', sx, (under + floor + 0.2) / 2, sz);
        stream.scale.y = under - floor - 0.2;
        plug.position.y = under - 0.25; plug.position.x += 0.12;
        caddy.userData.oil.visible = true;
        await stepBase(`Old oil draining: ${P.oilLitres} L`, jobMinutesMs(2 + P.oilLitres / 15), k => { stream.scale.x = stream.scale.z = 1 - k * 0.7; caddy.userData.oil.position.y = 0.02 + k * 0.28; s.oilLevel = 0.6 * (1 - k); }, `Black and thin. ${P.oilLitres} litres out of the ${plain}.`);
        stream.visible = false; s.oilLevel = 0;
        await stepBase('New washer, drain plug back in', jobMinutesMs(0.5), k => { plug.position.set(sx, under - 0.04 * (1 - k), sz); plug.rotation.y = k * Math.PI * 4; }, 'New crush washer on the plug. Snug, then a quarter turn. Not a gorilla turn.');
        hold(null);
        return;
      }
      if (which === 'filter') {
        const fxp = lifted ? sx : sx - fz * 0.5, fzp = lifted ? sz + 0.12 : sz + fx * 0.5;
        Object.assign(holdAt, { x: fxp, z: fzp, y: under - 0.15 });
        hold('filterWrench');
        const old = maintPropsAdd('filterOld', fxp, under - 0.05, fzp);
        await stepBase('Filter wrench on the old filter', jobMinutesMs(1), k => { old.rotation.y = -k * Math.PI * 3; old.position.y = under - 0.05 - k * 0.2; }, `Old filter off the ${plain}: it drips, the caddy catches it.`);
        hold('filterOld'); old.visible = false;
        await stepBase('Old filter into the caddy, drips and all', jobMinutesMs(0.5), null, null);
        hold('filterNew');
        await stepBase(`A smear of fresh oil on the new gasket (${P.oilFilter.replace(/^An? /, '')})`, jobMinutesMs(0.5), null, 'Fresh oil on the gasket so it seals and comes off next time.');
        const nw = maintPropsAdd('filterNew', fxp, under - 0.25, fzp);
        hold(null);
        await stepBase('New filter on, hand-tight plus three quarters', jobMinutesMs(1), k => { nw.position.y = under - 0.25 + k * 0.2; nw.rotation.y = k * Math.PI * 3; }, 'Hand tight, then three quarters of a turn. No wrench on a new filter.');
        // the air filter goes with the oil service (MAINT_SERVICE_PARTS.oil)
        if (P.airFilter) await stepBase(`New air filter element in (${P.airFilter.replace(/^An? /, '')})`, jobMinutesMs(2), null, 'Air box clips open, the dusty old element out, a clean one in, clips shut.');
        return;
      }
      if (which === 'refill') {
        // at the filler (on top): refill through a funnel, from the machine's own oil
        const fill = { x: m.position.x + fx * (body.cx - body.len * 0.1) - fz * (body.half - 0.3), y: m.position.y + 2.2, z: m.position.z + fz * (body.cx - body.len * 0.1) + fx * (body.half - 0.3) };
        const hp = lifted && garageCarSide(1.7);
        if (hp) Object.assign(fill, hp);
        J.fill = fill;
        Object.assign(holdAt, { x: fill.x, y: fill.y + 0.3, z: fill.z });
        hold('jug');
        const funnel = maintPropsAdd('funnel', fill.x, fill.y, fill.z);
        const pour = maintPropsAdd('stream', fill.x, fill.y + 0.35, fill.z); pour.scale.set(0.6, 0.5, 0.6);
        await stepBase(`Refilling: ${P.oilLitres} L of ${P.oil.replace(/^An? [\d ]*L? ?(drum|pail|jug) of /i, '')}`, jobMinutesMs(1 + P.oilLitres / 10), k => { pour.visible = k < 0.96; s.oilLevel = k; }, `Funnel in the filler, ${P.oilLitres} litres in.`);
        pour.visible = false; funnel.visible = false; s.oilLevel = 1;
        hold(null);
        return;
      }
      if (which === 'check') {
        if (J.fill) Object.assign(holdAt, { x: J.fill.x, y: J.fill.y + 0.2, z: J.fill.z });
        hold('dipstick');
        await stepBase('Dipstick: wipe, dip, read', jobMinutesMs(0.5), null, `Right between the marks: ${Math.round(s.oilLevel * 100)} %.`);
        hold(null);
        await stepBase('Start it, check for leaks', jobMinutesMs(1), null, 'Running for a minute: no drips at the plug or the filter. Oil pressure good. Shut down, level again: on the mark.');
        await stepBase('Service counter reset', jobMinutesMs(0.5), null, `Oil service logged at ${Math.round((s.hours || 0) * 10) / 10} engine hours.`);
        const done = () => { s.oilChangedAtHours = s.hours || 0; maintNote('oil-change', { id: v.id, oilLevel: s.oilLevel, litres: P.oilLitres, filter: P.oilFilter }); };
        if (lifted) { done(); return; }   // (he carries the old oil to the hall's waste drums himself: js/garage.js garageOldOil)
        const drum = maintPropsAdd('drum', sx + fx * (body.len * 0.6 + 2), (typeof WORKSHOP_PAD_Y === 'number' ? WORKSHOP_PAD_Y : 0) + 0.5, sz + fz * (body.len * 0.6 + 2));
        hold('caddy');
        await stepBase('Old oil and filter into the waste drum', jobMinutesMs(1), null, 'Old oil into the waste drum, old filter in the bin beside it: both go to the recycler.');
        hold(null);
        maintPropsClear();
        done();
      }
    }
if (typeof wnStep === 'function') {
  const maintBaseStep = wnStep;
  wnStep = async function (title, ms, fn, say) {
      if (maintOilJob && /^Draining the sump/.test(title)) return maintOilSequence(maintBaseStep, 'drain');
      if (maintOilJob && /^New filter, fresh oil/.test(title)) { await maintOilSequence(maintBaseStep, 'filter'); return maintOilSequence(maintBaseStep, 'refill'); }
      if (maintOilJob && /^Checking the level/.test(title)) return maintOilSequence(maintBaseStep, 'check');
      return maintBaseStep(title, ms, fn, say);
    };
}
if (typeof garageHallVisit === 'function') {
  const maintOilBaseVisit = garageHallVisit;
  garageHallVisit = async function (v, service, bay, job) {
      if (service !== 'oil') return maintOilBaseVisit(v, service, bay, job);
      maintOilJob = { v, props: [] };
      try { return await maintOilBaseVisit(v, service, bay, job); } finally { maintPropsClear(); maintOilJob = null; if (typeof setCarriedObject === 'function') setCarriedObject(null); }
    };
}

// --- Towing a broken-down machine to the shop --------------------------------------------------------------
// A machine that has broken down where it stands cannot drive to the shop. He brings a machine strong enough to
// move it (MAINT_TOWERS: the tow truck first, js/towtruck.js; without one the dozer, the dump truck, the
// excavator, the grader...) and parks it in front, facing away.
// - The tow truck lifts a wheeled machine: he lowers the wheel-lift, sets its cradles under the front tyres,
//   straps them, and lifts the front wheels clear; it rolls on its back wheels close behind the truck.
//   It lifts whichever end lets it set off toward the shop (the front wheels, or the back ones when the shop is
//   behind the machine), so it never has to turn round with the load on; and the load never swings more than
//   MAINT_LIFT_SWING to either side of the truck.
// - A tracked machine (an excavator, a dozer) is not towed at all: no wheel-lift takes it and dragging it on a
//   chain would wreck its tracks and final drives. Moving one needs a lowboy trailer, which he doesn't have: he
//   says so and it waits where it broke down.
// - Any other machine pulls a wheeled one on a chain hooked at both ends (and a safety chain). The chain goes
//   slack if the tow machine backs up: the towed one is never pushed.
// He drives to the shop by the road rules (js/driving.js), the broken machine following in its tracks (it only
// ever goes where the tow machine has just been), unhooks there and leaves it for the repair.
const MAINT_TOWERS = ['wrecker', 'dozer', 'truck', 'excavator', 'grader', 'mixer', 'farmbigtractor', 'farmtractor'];
const MAINT_CHAIN = 3;   // units of chain between the two
const MAINT_REACH = 1.5, MAINT_REACH_TURN = 0.2;   // how close (units) and how straight (radians) the tow machine must stop to hook up
const MAINT_TOW_ARRIVE = 4;   // units: the tow machine got to the shop spot
// (or as near as a drive there counts as arrived: a spot by a building is reached at its edge, js/scene.js
// arrivalRadius, a little further out)
function maintTowArrive(to) { return Math.max(MAINT_TOW_ARRIVE, typeof arrivalRadius === 'function' ? arrivalRadius(to) + 0.5 : 0); }
const MAINT_LIFT_GAP = 2.1;   // units (1.3 m) from the tow truck's back to a lifted machine's front: the wheel-lift's
                              // cradles (about 3.5 m back from the truck) then sit under its front tyres
const MAINT_LIFT_PITCH = 0.08, MAINT_LIFT_RISE = 0.35;   // a lifted machine: nose up (radians) and how much higher (units)
// ...worked out for each machine from its own axles: the lifted axle's tyres rest on the cradles' tops
// (WRECKER_LIFT_TOP), the other axles stay on the ground; the constants are for a machine with no wheels found
function maintLiftPose(v, vm, rear) {
      const xs = [];
      if (vm && vm.traverse) vm.traverse(o => { if (o.userData && Number.isFinite(o.userData.wheelRadius) && o.position) xs.push(o.position.x); });
      if (xs.length < 2) return { pitch: rear ? -MAINT_LIFT_PITCH : MAINT_LIFT_PITCH, rise: MAINT_LIFT_RISE };
      const top = typeof WRECKER_LIFT_TOP === 'number' ? WRECKER_LIFT_TOP : 0.67, front = Math.max(...xs), back = Math.min(...xs);
      const lifted = rear ? back : front, ground = rear ? front : back;
      const span = Math.abs(lifted - ground) || 1, s = Math.min(0.3, top / span);
      const pitch = rear ? -Math.asin(s) : Math.asin(s);
      // (the origin rises with the slope over the axle that stays down: that axle's tyres keep the ground)
      return { pitch, rise: -ground * Math.sin(pitch) };
    }
const MAINT_LIFT_SWING = 0.65;   // radians: the most a load on the wheel-lift swings off the truck's line (37°)
const MAINT_CHAIN_Y = 0.8;       // units over the ground: where the chain is hooked at each end
let maintTow = null;     // { tow, v, trail: [{x,z,s}], s, chain: Mesh, D }
// A tow that failed, or found nothing ready to tow with, is tried again only after this long (saved on the
// breakdown, so the garage job is not picked over and over and the workshop queue goes ahead meanwhile)
const MAINT_TOW_RETRY_MS = 10 * 60000;
function maintTowWaiting(v) {
      return !!(v && v.broken && Number.isFinite(v.broken.towRetryAt) && Date.now() < v.broken.towRetryAt);
    }
function maintTowLater(v) {
      if (v && v.broken) v.broken.towRetryAt = Date.now() + MAINT_TOW_RETRY_MS;
    }
// (only a machine heavy enough to pull another: never a scooter, a bike or the forklift; and one that can go now)
// (`ready` false: one he owns that could tow once it has fuel or he has learned it)
function maintTowerFor(v, ready = true) {
      const ok = o => o.id !== v.id && !o.broken && vehicleTypeFor(o.name) && vehicleTypeFor(o.name).mode === 'land'
        && !maintStatus(o).limp && (!ready || typeof readyToOperate !== 'function' || readyToOperate(o.name, o, { quiet: true }));
      for (const k of MAINT_TOWERS) { const o = (state.vehicles || []).find(x => x.kind === k && ok(x)); if (o) return o; }
      return null;
    }
// Nothing that could tow it: he asks for the machine made for it, a heavy tow truck (js/towtruck.js), never a
// dozer or a dump truck bought just to tow. True when the request is in the inbox.
const MAINT_TOW_ASK = { wrecker: typeof WRECKER_ASK !== 'undefined' ? WRECKER_ASK : 'A heavy wrecker tow truck' };
function maintAskForTower(v) {
      // (a tracked machine is not towed: a low-loader is asked for it instead, js/lowloader.js)
      if (MAINT_TRACKED.has(v.kind)) return typeof lowloaderAsk === 'function' ? lowloaderAsk(v) : false;
      if (maintTowerFor(v, false) || typeof addItemRequest !== 'function') return false;
      const kind = Object.keys(MAINT_TOW_ASK).find(k => !(state.vehicles || []).some(o => o.kind === k));
      if (!kind) return false;
      const item = MAINT_TOW_ASK[kind], plain = typeof plainItem === 'function' ? plainItem(v.name).toLowerCase() : v.name;
      addItemRequest(item, 'tool', `My ${plain} has broken down away from the shop, and I have nothing to tow it in with. A heavy tow truck has a wheel-lift that lifts a machine's front wheels, and a boom and winch for the rest.`, 'Maintenance');
      const asked = (state.requestsToUser || []).some(r => !r.fulfilled && r.requestedGear === item);
      if (asked) maintNote('tow-asked', { id: v.id, item });
      return asked;
    }
function maintTowFrame() {
      const T = maintTow;
      if (!T || !T.following) return;
      const tm = vehicleMeshes[T.tow.id], vm = vehicleMeshes[T.v.id];
      if (!tm || !vm) return;
      // the tow machine's rear hitch: its middle, back half its length, as measured when it was hooked up (its
      // body is measured again once he is in the cab, with the wheel-lift out: the hitch must not move with it)
      const a = tm.rotation.y, fx = Math.cos(a), fz = -Math.sin(a);
      const back = Number.isFinite(T.hitchOff) ? T.hitchOff : (() => { const tb = parkBody(T.tow, tm); return tb.cx - tb.len / 2; })();
      const hx = tm.position.x + fx * back, hz = tm.position.z + fz * back;
      if (T.lift) { maintLiftFrame(T, vm, hx - fx * MAINT_LIFT_GAP, hz - fz * MAINT_LIFT_GAP, a); return; }
      // (backing up: the chain goes slack, the towed one stays where it is, and the trail starts again from its
      // tow eye, so going forward again takes up the slack before it moves)
      const vb0 = parkBody(T.v, vm), r0 = T.v.rotY || 0, f0 = vb0.cx + vb0.len / 2;
      const ex = T.v.x + Math.cos(r0) * f0, ez = T.v.z - Math.sin(r0) * f0;
      const slackNow = Math.hypot(hx - ex, hz - ez) < MAINT_CHAIN - 0.3;   // (a little under: on a bend the chain's chord is shorter than the trail)
      if (slackNow) {
        T.trail.length = 0;
        T.trail.push({ x: ex, z: ez, s: 0 }, { x: hx, z: hz, s: Math.hypot(hx - ex, hz - ez) });
        maintChainDraw(T, tm, vm, hx, hz, ex, ez);
        return;
      }
      const last = T.trail[T.trail.length - 1];
      if (!last || Math.hypot(hx - last.x, hz - last.z) > 0.15) T.trail.push({ x: hx, z: hz, s: (last ? last.s + Math.hypot(hx - last.x, hz - last.z) : 0) });
      // the towed one's front sits the chain's length (or the wheel-lift's reach) back along the trail; it faces along it
      const end = T.trail[T.trail.length - 1].s, want = end - (T.lift ? MAINT_LIFT_GAP : MAINT_CHAIN);
      let i = T.trail.length - 1;
      while (i > 0 && T.trail[i - 1].s > want) i--;
      // (the trail behind the towed one is dropped: it is never used again)
      if (i > 32) { T.trail.splice(0, i - 2); i = 2; }
      const p = T.trail[Math.max(0, i - 1)], q = T.trail[i];
      if (!p || !q || q.s - p.s < 1e-6 || want < 0) { maintChainDraw(T, tm, vm, hx, hz, ex, ez); return; }
      const k = Math.max(0, Math.min(1, (want - p.s) / (q.s - p.s))), fxp = p.x + (q.x - p.x) * k, fzp = p.z + (q.z - p.z) * k;
      const head = Math.atan2(q.x - p.x, q.z - p.z), rotY = head - Math.PI / 2, vb = parkBody(T.v, vm), cfx = Math.cos(rotY), cfz = -Math.sin(rotY);
      // its own front at the chain's end: its middle is half its length behind that
      const front = vb.cx + vb.len / 2;
      T.v.x = fxp - cfx * front; T.v.z = fzp - cfz * front; T.v.rotY = rotY;
      vm.position.x = T.v.x; vm.position.z = T.v.z; vm.rotation.y = rotY;
      if (typeof vehicleGroundY === 'function') vm.position.y = vehicleGroundY(T.v);
      maintChainDraw(T, tm, vm, hx, hz, fxp, fzp);
    }
// The chain from the hitch (at the tow machine's height) to the tow eye (at the towed one's), sloping with the
// ground between them instead of level at one end's height
let maintChainA = null, maintChainB = null, maintChainUp = null;
function maintChainDraw(T, tm, vm, hx, hz, ex, ez) {
      if (!T.chain || typeof THREE === 'undefined') return;
      if (!maintChainA) { maintChainA = new THREE.Vector3(); maintChainB = new THREE.Vector3(); maintChainUp = new THREE.Vector3(0, 1, 0); }
      maintChainA.set(hx, tm.position.y + MAINT_CHAIN_Y, hz);
      maintChainB.set(ex, vm.position.y + MAINT_CHAIN_Y, ez);
      T.chain.position.copy(maintChainA).add(maintChainB).multiplyScalar(0.5);
      maintChainB.sub(maintChainA);
      const L = maintChainB.length();
      T.chain.scale.set(1, Math.max(0.1, L), 1);
      if (L > 1e-6) T.chain.quaternion.setFromUnitVectors(maintChainUp, maintChainB.multiplyScalar(1 / L));
    }
// On the wheel-lift one end is held in the cradles, and the rest swings behind like a trailer (forward or in
// reverse): its free end is pulled straight toward the cradles, its body between the two. It never swings more
// than MAINT_LIFT_SWING off the truck's line (the cradles and the truck's back would meet before that).
function maintLiftFrame(T, vm, cx, cz, ta) {
      const vb = parkBody(T.v, vm);
      if (!T.back) {
        // (the free end: its back, or its front when the back wheels are lifted)
        const r = T.v.rotY || 0, k = T.rear ? -1 : 1;
        T.back = { x: cx - k * Math.cos(r) * vb.len, z: cz + k * Math.sin(r) * vb.len };
      }
      T.held = { x: cx, z: cz };
      let dx = cx - T.back.x, dz = cz - T.back.z;
      const L = Math.hypot(dx, dz) || 1;
      dx /= L; dz /= L;
      // (the truck's line, its back to its front: the load's pull runs along it, give or take the swing)
      const tx = Math.cos(ta), tz = -Math.sin(ta);
      const swing = Math.atan2(tx * dz - tz * dx, tx * dx + tz * dz);
      if (Math.abs(swing) > MAINT_LIFT_SWING) {
        const g = Math.sign(swing) * MAINT_LIFT_SWING, c = Math.cos(g), s2 = Math.sin(g);
        dx = tx * c - tz * s2; dz = tx * s2 + tz * c;
      }
      T.swing = Math.min(Math.abs(swing), MAINT_LIFT_SWING);
      T.back.x = cx - dx * vb.len; T.back.z = cz - dz * vb.len;
      // its facing: toward the cradles when its front is lifted, away from them when its back is
      const k = T.rear ? -1 : 1, ffx = dx * k, ffz = dz * k;
      const rotY = Math.atan2(-ffz, ffx), held = T.rear ? vb.cx - vb.len / 2 : vb.cx + vb.len / 2;
      T.v.x = cx - ffx * held; T.v.z = cz - ffz * held; T.v.rotY = rotY;
      // (as the arm takes it up, from exactly where it stood: T.k 0 to 1)
      const up = T.k === undefined ? 1 : T.k;
      if (T.from && up < 1) {
        const f = T.from, turn = Math.atan2(Math.sin(rotY - f.rotY), Math.cos(rotY - f.rotY));
        T.v.x = f.x + (T.v.x - f.x) * up; T.v.z = f.z + (T.v.z - f.z) * up; T.v.rotY = f.rotY + turn * up;
      }
      vm.position.x = T.v.x; vm.position.z = T.v.z; vm.rotation.y = T.v.rotY;
      if (typeof vehicleGroundY === 'function') vm.position.y = vehicleGroundY(T.v);
      if (!T.pose) T.pose = maintLiftPose(T.v, vm, T.rear);
      vm.rotation.z = T.pose.pitch * up; vm.position.y += T.pose.rise * up;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(maintTowFrame);
// While a machine is on the chain it is not an obstacle for the one pulling it (it is behind it, in its tracks)
if (typeof drvOtherVehicles === 'function') {
  const maintBaseOthers = drvOtherVehicles;
  drvOtherVehicles = function (me) {
      const list = maintBaseOthers(me);
      return maintTow && maintTow.following ? list.filter(b => !(b.v && b.v.id === maintTow.v.id) && b.id !== maintTow.v.id) : list;
    };
}
// The ends it can be taken by, the best first: { rear, spot, faceA, opts }: where the tow machine stops, facing away
// from it, and how it gets there (js/rigplan.js: along past it, then straight back up to it). Best: room for the tow
// machine there, and a forward curve from there, load on, onto the way to the shop; then the shortest way. (It went by
// which side of the machine the shop lay on: at the Workshop that sent the wrecker off round a tight corner in seven
// legs with a pickup on its back, into the wall.) A chain only goes on the front.
async function maintTowEnds(v, tow, to, lift) {
      const vb = parkBody(v, vehicleMeshes[v.id]), tb = parkBody(tow, vehicleMeshes[tow.id]), a = v.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a), out = [];
      const planned = typeof rigPlanTo === 'function' && typeof drvSize === 'function' && typeof manHardGrid === 'function';
      for (const rear of lift ? [false, true] : [false]) {
        const ahead = rear ? -(vb.cx - vb.len / 2) + MAINT_LIFT_GAP + tb.len / 2 - tb.cx
          : vb.cx + vb.len / 2 + (lift ? MAINT_LIFT_GAP : MAINT_CHAIN) + tb.len / 2 - tb.cx;
        const sgn = rear ? -1 : 1, faceA = rear ? a + Math.PI : a, spot = { x: v.x + fx * ahead * sgn, z: v.z + fz * ahead * sgn };
        const E = { rear, spot, faceA, score: to && ((to.x - v.x) * fx + (to.z - v.z) * fz) * sgn < 0 ? 1 : 0, opts: { rotY: faceA } };
        out.push(E);
        if (!planned || !to) continue;
        const h = faceA + Math.PI / 2, me = Object.assign({}, drvSize(tow, vehicleMeshes[tow.id]), { v: tow });
        E.opts = { rig: { goals: [16, 12, 8, 5, 3].map((back, i) => ({ x: spot.x, z: spot.z, h, back, cost: i * 6 })) } };
        const fit = rigFit(me, null, rigGround(me, spot, spot), drvOtherVehicles(me));
        E.score = fit({ x: spot.x, z: spot.z, h }) ? 5000 : 0;
        // (he gets in there: never a spot with its cab door over the water)
        const door = typeof boardingSpot === 'function' ? boardingSpot(Object.assign({}, tow, { x: spot.x, z: spot.z, rotY: faceA })) : spot;
        if (typeof getAnalyticalGroundHeight === 'function' && getAnalyticalGroundHeight(door.x, door.z) < WATER_LEVEL + 0.02) E.score += 5000;
        const was = maintTow, T = { tow, v, trail: [], following: true, lift, rear, hitchOff: tb.cx - tb.len / 2 };
        const way = rigRouteAs(tow, { x: spot.x, z: spot.z, h }, to, () => { maintTow = T; }, () => { maintTow = was; });
        if (!way) { E.score += 3000; continue; }
        const first = way.find(p => Math.hypot(p.x - spot.x, p.z - spot.z) >= 4) || way[0], turnTo = Math.abs(manWrap(Math.atan2(first.x - spot.x, first.z - spot.z) - h));
        let L = 0, q = spot;
        way.forEach(p => { L += Math.hypot(p.x - q.x, p.z - q.z); q = p; });
        E.score += Math.round(L);
        if (turnTo > 0.35) {
          // (what hangs on the hook is not in its own way)
          const on = await rigPlanTo(me, { x: spot.x, z: spot.z, h, l: h }, rigJoins(spot, way), { load: maintTowLoad(T), others: drvOtherVehicles(me).filter(o => o.v.id !== v.id) });
          E.score += on ? Math.round(on.length * 0.3) : 1000;
        }
      }
      return out.sort((p, q) => p.score - q.score);
    }
// What hangs behind the tow machine, for js/rigplan.js: how far behind its middle it is held, its length and half its width
function maintTowLoad(T) {
      const vm = vehicleMeshes[T.v.id], vb = parkBody(T.v, vm);
      return { hinge: -T.hitchOff + (T.lift ? MAINT_LIFT_GAP : MAINT_CHAIN), len: vb.len, half: drvSize(T.v, vm).half, swing: T.lift ? MAINT_LIFT_SWING : 0 };
    }
// The drive to the shop with it on: forward all the way, ending with the towed one on its spot, the tow machine past it
function maintTowRig(T, to) {
      if (typeof rigPlanTo !== 'function' || typeof drvSize !== 'function') return undefined;
      const load = maintTowLoad(T), vb = parkBody(T.v, vehicleMeshes[T.v.id]);
      const on = load.hinge + (T.rear ? vb.len / 2 - vb.cx : vb.len / 2 + vb.cx), goals = [];
      // (along the yard's street first, then askew)
      for (const [h, cost] of [[Math.PI / 2, 0], [-Math.PI / 2, 0], [Math.PI / 4, 25], [-Math.PI / 4, 25], [Math.PI * 0.75, 25], [-Math.PI * 0.75, 25], [Math.PI, 40]])
        for (const run of [14, 9]) goals.push({ x: to.x + Math.sin(h) * on, z: to.z + Math.cos(h) * on, h, run, cost: cost + (14 - run) });
      return { rig: { goals, load, join: true, heading: () => (T.back && T.lift ? Math.atan2(T.held.x - T.back.x, T.held.z - T.back.z) : (T.v.rotY || 0) + Math.PI / 2 + (T.rear ? Math.PI : 0)) } };
    }
// While it tows, the tow machine is driven like an articulated rig (js/driving.js drvArticStep): forward only, never
// turned round on the spot, its own front and the load's sides and back kept off everything
if (typeof drvSize === 'function') {
  const maintBaseSize = drvSize;
  drvSize = function (v, m) {
      const d = maintBaseSize(v, m), T = maintTow;
      if (!T || !T.following || !T.tow || T.tow.id !== v.id || d.artic || typeof rigPlanTo !== 'function') return d;
      if (!T.dims) {
        const w = parkBody(T.v, vehicleMeshes[T.v.id]), half = maintBaseSize(T.v, vehicleMeshes[T.v.id]).half;
        T.dims = Object.assign({}, d, { artic: { turnR: d.turnR, planWidth: d.wid + 0.8,
          corners: (o, p, h) => {
            const s = Math.sin(h), c = Math.cos(h), out = [-1, 1].map(k => [p.x + s * (d.cx + d.len / 2) + c * k * d.half, p.z + c * (d.cx + d.len / 2) - s * k * d.half]);
            // (what it set off with beside it, a dock or a wall it broke down against, it pulls away from)
            if (!T.set) T.set = { x: p.x, z: p.z };
            if (Math.hypot(p.x - T.set.x, p.z - T.set.z) < 6) return out;
            const a = T.v.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a);
            for (const x of [w.cx - w.len / 2, w.cx, w.cx + w.len / 2]) for (const k of [-1, 1]) out.push([T.v.x + fx * x - fz * k * half, T.v.z + fz * x + fx * k * half]);
            return out;
          } } });
      }
      return T.dims;
    };
}
async function maintTowIn(v, service) {
      if (!v || !v.broken) return 'not-broken';
      // (a tracked machine goes on the low-loader, js/lowloader.js: never on a chain or the wheel-lift)
      if (MAINT_TRACKED.has(v.kind)) {
        if (typeof lowloaderRecover === 'function') return lowloaderRecover(v, service);
        state.speechBubble = `The ${plainItem(v.name).toLowerCase()} runs on tracks: it has to go on a low-loader, and I don't have one, so it waits where it is.`;
        maintNote('tow-tracked', { id: v.id });
        v.broken.towRetryAt = Date.now() + worldHoursMs(24);
        return 'no-tow';
      }
      const tow = maintTowerFor(v);
      const to = maintTowSpot(v, tow, service);
      const plain = n => plainItem(n.name).toLowerCase();
      if (!tow) {
        const asked = maintAskForTower(v), idle = maintTowerFor(v, false);
        state.speechBubble = `The ${plain(v)} has broken down and I have nothing that can tow it in right now.${asked ? ' I\'ve asked you for a machine that can.' : ''}`;
        // (one he owns that is out of fuel or not learned yet: he sees to that, as for any drive)
        if (idle && typeof readyToOperate === 'function') readyToOperate(idle.name, idle);
        maintNote('tow-none', { id: v.id, idle: idle ? idle.id : null });
        maintTowLater(v);
        return 'no-tow';
      }
      // (enough fuel for the whole round trip, before he sets out: to it, to the shop with it, and home again)
      const fuelWhy = await maintTowFuel(tow, v, to);
      if (fuelWhy) { maintNote('tow-no-fuel', { id: v.id, tow: tow.id, why: fuelWhy }); maintTowLater(v); return 'no-fuel'; }
      const vm = vehicleMeshes[v.id], vb = parkBody(v, vm), a = v.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a);
      // the tow truck lifts a wheeled machine; a tracked one, or any other tow machine, goes on the chain
      const lift = tow.kind === 'wrecker' && !MAINT_TRACKED.has(v.kind) && !!(vehicleMeshes[tow.id] && vehicleMeshes[tow.id].userData.lift);
      // 1. the tow machine in front of it, facing away (so the chain, or the wheel-lift, runs straight from its back).
      // The wheel-lift takes whichever end it can get to and set off from forwards (maintTowEnds); if it can't be
      // brought up to that end, the other one is tried.
      const tb = parkBody(tow, vehicleMeshes[tow.id]);
      let rear = false, off = Infinity, turn = Infinity, spot = null;
      for (const E of await maintTowEnds(v, tow, to, lift)) {
        ({ rear, spot } = E);
        // (the last stretch is a manoeuvre into place, lined up with the broken machine: it backs up to it, as a
        // wrecker does)
        maintNote('tow-start', { id: v.id, tow: tow.id, spot: [+spot.x.toFixed(1), +spot.z.toFixed(1)], from: [+tow.x.toFixed(1), +tow.z.toFixed(1)], rear, score: E.score });
        const was = state.walkBlocked, got = await driveVehicle(tow, spot, `Bringing the ${plain(tow)} to tow the ${plain(v)}`, E.opts);
        off = Math.hypot(tow.x - spot.x, tow.z - spot.z); turn = Math.abs(Math.atan2(Math.sin((tow.rotY || 0) - E.faceA), Math.cos((tow.rotY || 0) - E.faceA)));
        maintNote('tow-reach', { id: v.id, got, off: +off.toFixed(2), turn: +turn.toFixed(3) });
        if (off <= MAINT_REACH && turn <= MAINT_REACH_TURN) break;
        if (state.riding) break;
        if (got === false && state.walkBlocked === was && Math.hypot(state.botPos.x - tow.x, state.botPos.z - tow.z) > 12) break;   // (he never got to the tow truck)
      }
      if (state.riding || off > MAINT_REACH || turn > MAINT_REACH_TURN) {
        maintNote('tow-failed', { id: v.id, tow: tow.id, step: 'reach', towAt: [+tow.x.toFixed(1), +tow.z.toFixed(1)], off: +off.toFixed(2), turn: +turn.toFixed(3) });
        state.speechBubble = `I couldn't get the ${plain(tow)} up to the ${plain(v)} to tow it. I'll try again later.`;
        maintTowLater(v);
        return 'tow-failed';
      }
      // 2. hook up: the chain from the tow machine's hitch to the broken one's tow point, then the safety chain
      const hitch = { x: tow.x - Math.cos(tow.rotY || 0) * (tb.len / 2 - tb.cx + 0.6), z: tow.z + Math.sin(tow.rotY || 0) * (tb.len / 2 - tb.cx + 0.6) };
      const endOff = rear ? vb.cx - vb.len / 2 - 0.6 : vb.cx + vb.len / 2 + 0.6;
      const eye = { x: v.x + fx * endOff, z: v.z + fz * endOff };
      const hitchOff = tb.cx - tb.len / 2;
      if (lift) return maintLiftTow(v, tow, to, hitch, eye, hitchOff, rear);
      const chainProp = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 6, 12), new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.5, metalness: 0.8 }));
      chainProp.name = 'tow chain'; chainProp.scale.set(1.001, 1.001, 1.001);
      if (typeof setCarriedObject === 'function') setCarriedObject(chainProp);
      state.moodTitle = 'Hooking up the tow chain';
      // (he could not get round to the hitch or the tow eye: nothing is hooked up, and it is tried again later)
      const notHooked = step => {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        maintNote('tow-failed', { id: v.id, tow: tow.id, step }); maintTowLater(v);
        return 'tow-failed';
      };
      if (!(await walkThere(hitch, `the back of the ${plain(tow)}`))) return notHooked('hitch');
      state.speechBubble = `Chain shackle on the ${plain(tow)}'s hitch, pin in, clip on.`;
      await new Promise(r => setTimeout(r, 1500));
      if (!(await walkThere(eye, `the ${plain(v)}'s tow eye`))) return notHooked('eye');
      state.speechBubble = `Other end on the ${plain(v)}'s tow eye. Safety chain crossed under. Brakes off, it's in neutral.`;
      await new Promise(r => setTimeout(r, 1800));
      if (typeof setCarriedObject === 'function') setCarriedObject(null, 0, { placed: true });
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.5, metalness: 0.8 }));
      chain.name = 'tow chain'; scene.add(chain);
      maintTow = { tow, v, trail: [], chain, following: true, hitchOff };
      let there = false;
      maintNote('hooked', { id: v.id, tow: tow.id });
      try {
        // 3. to the shop: the tow machine stops so the towed one ends at the shop spot
        const dest = to ? { x: to.x, z: to.z } : null;
        if (dest) {
          there = (await driveVehicle(tow, dest, `Towing the ${plain(v)} to ${to.name}`, maintTowRig(maintTow, to))) !== false;
          maintNote('tow-arrive', { id: v.id, towOff: +Math.hypot(tow.x - dest.x, tow.z - dest.z).toFixed(2), vOff: +Math.hypot(v.x - dest.x, v.z - dest.z).toFixed(2) });
        }
      } finally {
        maintTow.following = false;
        if (chain.parent) chain.parent.remove(chain);
        chain.geometry.dispose();
        if (chain.material) chain.material.dispose();
        maintTow = null;
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
      }
      // 4. unhook; at the shop it waits there for its repair (a tow that stopped short leaves it where it is)
      const atIt = await walkThere(boardingSpot(v), `the ${plain(v)}`);
      if (!to || !(there || Math.hypot(tow.x - to.x, tow.z - to.z) <= maintTowArrive(to)) || Math.hypot(v.x - to.x, v.z - to.z) > MAINT_CRAWL) {
        if (atIt) state.speechBubble = `Unhooked. The tow stopped short of the shop, so the ${plain(v)} waits here. I'll tow it the rest of the way later.`;
        maintNote('tow-failed', { id: v.id, tow: tow.id, step: 'tow', at: [+v.x.toFixed(1), +v.z.toFixed(1)], to: to && [to.x, to.z] });
        maintTowLater(v);
        return 'tow-failed';
      }
      if (atIt) state.speechBubble = `Unhooked. The ${plain(v)} is at ${to.name} for its repair.`;
      Object.assign(v.broken, { towed: true, towedTo: { x: +to.x.toFixed(2), z: +to.z.toFixed(2) } });
      delete v.broken.towRetryAt;
      maintNote('towed-in', { id: v.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)], to: [to.x, to.z] });
      return 'towed';
    }

// Fuel for a tow, there and back: to the broken machine, to the shop with it, and home to its bay, by the roads
// (about 1.4 times the straight line) with a margin. Null when there is enough (filled up first from a can he
// has); otherwise why not, and the fuel is asked for.
async function maintTowFuel(tow, v, to) {
      if (typeof fuelNeededBy !== 'function' || typeof fuelLeft !== 'function' || !fuelNeededBy(tow) || fuelNeededBy(tow) === 'charge') return null;
      const home = typeof homeBayFor === 'function' ? homeBayFor(tow) : null;
      const leg = (a, b) => (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0);
      const dist = (leg(tow, v) + leg(v, to) + leg(to, home || tow)) * 1.4;
      const per = typeof fuelPerUnit === 'function' ? fuelPerUnit(tow) : 0.9;
      const need = Math.min(100, Math.ceil(dist * per + 5));
      if (fuelLeft(tow) >= need) return null;
      const fuel = fuelNeededBy(tow), can = typeof fuelCanFor === 'function' ? fuelCanFor(fuel) : null;
      const tp = plainItem(tow.name).toLowerCase();
      state.speechBubble = `The ${tp} has ${Math.round(fuelLeft(tow))}% ${fuel} left, and this tow there and back takes about ${need}%. ${can ? "I'll fill it up first." : "I'll need more fuel first."}`;
      if (can && typeof refuelWith === 'function') {
        const was = state.isPracticing;
        state.isPracticing = false;
        try { await refuelWith(can, 'Filling Up Before a Tow'); } finally { state.isPracticing = was; }
        if (fuelLeft(tow) >= need) return null;
      } else if (!can && typeof requestFuel === 'function') {
        requestFuel(fuel, `My ${tp} needs ${fuel} to tow a broken-down machine to the shop and come back.`);
      }
      return `not enough ${fuel} for the tow there and back (${Math.round(fuelLeft(tow))}% of the ${need}% it needs)`;
    }
// The tow truck's wheel-lift (js/towtruck.js): the arm swings from its stowed angle to the next, over `ms`
function maintLiftArm(tow, to, ms, onK = null) {
      const m = vehicleMeshes[tow.id], u = m && m.userData;
      if (!u || !u.lift || typeof WRECKER_LIFT === 'undefined') return Promise.resolve();
      const from = -u.lift.rotation.z, goal = WRECKER_LIFT[to], ran = keloClock();
      // (the inner arm slides out as it leaves the stowed position, and back in to stow)
      const r0 = u.liftReach ? u.liftReach.position.x : 0, r1 = typeof WRECKER_REACH !== 'undefined' ? (to === 'stowed' ? WRECKER_REACH.in : WRECKER_REACH.out) : r0;
      return new Promise(res => {
        const stepArm = () => {
          const k = Math.min(1, ran() / ms), e = k * k * (3 - 2 * k);
          u.lift.rotation.z = -(from + (goal - from) * e);
          if (u.liftReach) u.liftReach.position.x = r0 + (r1 - r0) * e;
          if (onK) onK(e);
          if (k < 1) setTimeout(stepArm, 33); else res();
        };
        stepArm();
      });
    }
// Where he stands and what his hands are on at the tow truck's wheel-lift. `side` 1 or -1: the levers on that side of
// the truck, `wheel` 0 or 1: the tyre of the lifted axle on either side of the towed machine. { x, z, face, hands() } or
// null (a truck or a machine without them: he stands where he did before, behind the truck)
function maintLiftPlace(tow, v, rear, what, i) {
      const lever = what === 'levers', m = vehicleMeshes[(lever ? tow : v).id];
      if (!m || !m.traverse || !m.localToWorld || typeof WRECKER_LEVERS === 'undefined' || typeof choreStand !== 'function') return null;
      m.updateMatrixWorld(true);
      const U = 1.6, l = new THREE.Vector3(), r = new THREE.Vector3(), a = m.rotation.y, sx = Math.sin(a), sz = Math.cos(a);   // (its own sideways)
      if (lever) {
        const q = i * WRECKER_LEVERS.z * U, out = i * (WRECKER_LEVERS.z + 0.43) * U, p = m.localToWorld(new THREE.Vector3(WRECKER_LEVERS.x * U, 0, out));
        // (one hand on a lever each: the left and the right one, js/kelo-ik.js keloReachSides sorts out which is whose)
        return { x: p.x, z: p.z, face: Math.atan2(-i * sx, -i * sz), hands: () => {
          m.localToWorld(l.set((WRECKER_LEVERS.x - 0.06) * U, WRECKER_LEVERS.y * U, q)); m.localToWorld(r.set((WRECKER_LEVERS.x + 0.06) * U, WRECKER_LEVERS.y * U, q)); return { l, r };
        } };
      }
      const W = [];
      m.traverse(o => { if (o.userData && Number.isFinite(o.userData.wheelRadius)) { const p = m.worldToLocal(o.getWorldPosition(new THREE.Vector3())); W.push({ x: p.x, y: p.y, z: p.z, r: o.userData.wheelRadius }); } });
      if (W.length < 2) return null;
      const ax = (rear ? Math.min : Math.max)(...W.map(w => w.x)), w = W.filter(q => Math.abs(q.x - ax) < 0.3 && Math.sign(q.z) === (i ? 1 : -1)).sort((p, q) => Math.abs(q.z) - Math.abs(p.z))[0];
      if (!w) return null;
      const s = Math.sign(w.z), face = w.z + s * 0.12 * U, p = m.localToWorld(new THREE.Vector3(w.x, 0, face + s * 0.46 * U));
      return { x: p.x, z: p.z, face: Math.atan2(-s * sx, -s * sz), low: true, hands: () => { m.localToWorld(l.set(w.x - 0.16, w.y + w.r * 0.75, face)); m.localToWorld(r.set(w.x + 0.16, w.y + w.r * 0.75, face)); return { l, r }; } };
    }
// He walks there, turns to it, kneels for a low thing, and takes hold. False if he could not get there
async function maintLiftTake(P, what) {
      if (!(await walkThere(P, what)) || !(await choreStand(P.x, P.z, P.face, 0.35))) return false;
      if (P.low && typeof keloDoing === 'function') { keloDoing('inspect'); await new Promise(r => setTimeout(r, 900)); }
      setKeloReach(P.hands, 60000);
      await new Promise(r => setTimeout(r, 600));
      return true;
    }
async function maintLiftLeave(P) {
      clearKeloReach(P.hands);
      if (P.low && typeof keloDoing === 'function') { keloDoing(null); await new Promise(r => setTimeout(r, 800)); }
    }
// A wheeled machine on the tow truck's wheel-lift: lower the arm, cradles under its front tyres and strapped,
// lift the front wheels clear, tow it in close behind, then down again, unstrapped and the arm stowed
// While he works at the wheel-lift the arm is out behind the truck: what he walks round is the truck as it is without the
// arm, the arm itself, and the machine being hooked up (the truck's box measured with the arm out was as wide as the
// truck all the way to the tyres he has to kneel at)
let maintLiftHold = null;   // { id, body }
if (typeof parkBody === 'function') {
  const maintBaseBody = parkBody;
  parkBody = function (v, m) { return maintLiftHold && v && maintLiftHold.id === v.id ? maintLiftHold.body : maintBaseBody(v, m); };
}
function maintLiftGround(on, tow, v, rear) {
      if (typeof worldObstacles === 'undefined' || typeof addObstacle !== 'function' || typeof obstacleBox !== 'function') return;
      if (worldObstacles.some(o => o.towWork)) { worldObstacles = worldObstacles.filter(o => !o.towWork); if (typeof obstacleVersion !== 'undefined') obstacleVersion++; }
      if (!on) return;
      const tb = parkBody(tow, vehicleMeshes[tow.id]), vb = parkBody(v, vehicleMeshes[v.id]), a = tow.rotY || 0, b = v.rotY || 0, back = tb.cx - tb.len / 2 - MAINT_LIFT_GAP / 2;
      const heavy = typeof PARK_HEAVY !== 'undefined' && PARK_HEAVY.has(v.kind), L = [obstacleBox(tow.x + Math.cos(a) * back, tow.z - Math.sin(a) * back, MAINT_LIFT_GAP / 2, 0.3, { rot: a, towWork: true })];
      if (!heavy) L.push(obstacleBox(v.x + Math.cos(b) * vb.cx, v.z - Math.sin(b) * vb.cx, vb.len / 2, Math.max(0.4, drvSize(v, vehicleMeshes[v.id]).half - 0.2), { rot: b, towWork: true }));
      addObstacle(L);
    }
async function maintLiftTow(v, tow, ...rest) {
      const m = vehicleMeshes[tow.id];
      if (m && m.traverse) maintLiftHold = { id: tow.id, body: Object.assign({}, parkBody(tow, m)) };
      try { return await maintLiftTowRun(v, tow, ...rest); } finally { maintLiftHold = null; maintLiftGround(false); }
    }
async function maintLiftTowRun(v, tow, to, controls, front, hitchOff, rear = false) {
      const plain = n => plainItem(n.name).toLowerCase(), wait = ms => new Promise(r => setTimeout(r, ms));
      const vm = vehicleMeshes[v.id];
      state.moodTitle = `Lifting the ${plain(v)} on the wheel-lift`;
      // (he could not get to the controls or the wheels: the arm folds away again, nothing is lifted)
      const notLifted = async step => {
        maintNote('tow-failed', { id: v.id, tow: tow.id, step }); maintTowLater(v);
        await maintLiftArm(tow, 'stowed', 1800);
        return 'tow-failed';
      };
      // (at the levers on the nearer side of the truck, or the other; his hands on them till he lets go)
      let held = null;
      const letGo = async () => { if (held) { const P = held; held = null; await maintLiftLeave(P); } };
      const atControls = async () => {
        const name = `the wheel-lift controls of the ${plain(tow)}`, d = P => Math.hypot(P.x - state.botPos.x, P.z - state.botPos.z);
        const L = [1, -1].map(i => maintLiftPlace(tow, v, rear, 'levers', i)).filter(Boolean).sort((p, q) => d(p) - d(q));
        if (!L.length) return walkThere(controls, name);
        for (const P of L) if (await maintLiftTake(P, name)) { held = P; return true; }
        return false;
      };
      // (both tyres of the lifted axle, the nearer first: the strap over each and ratcheted down)
      const atWheels = async () => {
        const name = `the wheels of the ${plain(v)}`, d = P => Math.hypot(P.x - state.botPos.x, P.z - state.botPos.z);
        const L = [0, 1].map(i => maintLiftPlace(tow, v, rear, 'wheel', i)).filter(Boolean).sort((p, q) => d(p) - d(q));
        if (!L.length) return walkThere(front, name);
        for (const P of L) {
          if (!(await maintLiftTake(P, name))) return false;
          await wait(1800);
          await maintLiftLeave(P);
        }
        return true;
      };
      if (maintLiftHold) maintLiftGround(true, tow, v, rear);
      if (!(await atControls())) return notLifted('controls');
      state.speechBubble = `Wheel-lift controls at the back of the ${plain(tow)}: lowering the arm to the ground.`;
      await maintLiftArm(tow, 'down', 2200);
      await letGo();
      if (!(await atWheels())) return notLifted('wheels');
      state.speechBubble = `Cradles slid under both ${rear ? 'back' : 'front'} tyres of the ${plain(v)}. Straps over the tyres and ratcheted, safety chains crossed. ${rear ? 'Steering locked straight, brakes off.' : 'Out of gear, brakes off.'}`;
      await wait(2200);
      if (!(await atControls())) return notLifted('controls');
      state.speechBubble = `Lifting: ${rear ? 'back' : 'front'} wheels coming up clear of the ground.`;
      // (the lifted end comes up with the arm, maintLiftFrame)
      const T = maintTow = { tow, v, trail: [], chain: null, following: true, lift: true, hitchOff, rear, k: 0, from: { x: v.x, z: v.z, rotY: v.rotY || 0 } };
      await maintLiftArm(tow, 'up', 1800, k => { T.k = k; });
      T.k = 1; T.from = null;
      await letGo();
      maintNote('lifted', { id: v.id, tow: tow.id });
      let there = false;
      maintLiftGround(false);
      try {
        if (to) there = (await driveVehicle(tow, { x: to.x, z: to.z }, `Towing the ${plain(v)} to ${to.name} on the wheel-lift`, maintTowRig(T, to))) !== false;
        if (to) maintNote('tow-arrive', { id: v.id, there, towOff: +Math.hypot(tow.x - to.x, tow.z - to.z).toFixed(2), vOff: +Math.hypot(v.x - to.x, v.z - to.z).toFixed(2), lift: true });
      } catch (e) { console.warn('tow', e); }
      // (no way round to the controls at the back: the wheel-lift's radio remote lowers it from where he stands)
      if (maintLiftHold) maintLiftGround(true, tow, v, rear);
      const behind = await atControls();
      state.speechBubble = behind ? `Lowering the ${plain(v)} onto its ${rear ? 'back' : 'front'} wheels. Straps and chains off.`
        : `I can't get round to the back of the ${plain(tow)}, so I let the ${plain(v)} down with the wheel-lift's radio remote.`;
      await maintLiftArm(tow, 'down', 1600, k => { T.k = 1 - k; });
      T.following = false; maintTow = null;
      await letGo();
      if (vm) { vm.rotation.z = 0; if (typeof vehicleGroundY === 'function') vm.position.y = vehicleGroundY(v); }   // (down on all its wheels)
      await wait(1200);
      await maintLiftArm(tow, 'stowed', 1800);
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      if (!to || !(there || Math.hypot(tow.x - to.x, tow.z - to.z) <= maintTowArrive(to)) || Math.hypot(v.x - to.x, v.z - to.z) > MAINT_CRAWL) {
        state.speechBubble = `Down off the wheel-lift. The tow stopped short of the shop, so the ${plain(v)} waits here. I'll tow it the rest of the way later.`;
        maintNote('tow-failed', { id: v.id, tow: tow.id, step: 'tow', at: [+v.x.toFixed(1), +v.z.toFixed(1)], to: to && [to.x, to.z] });
        maintTowLater(v);
        return 'tow-failed';
      }
      state.speechBubble = `Off the wheel-lift. The ${plain(v)} is at ${to.name} for its repair.`;
      Object.assign(v.broken, { towed: true, towedTo: { x: +to.x.toFixed(2), z: +to.z.toFixed(2) } });
      delete v.broken.towRetryAt;
      maintNote('towed-in', { id: v.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)], to: [to.x, to.z], lift: true });
      return 'towed';
    }
// A spot just behind a parked machine (where he stands at its back)
function maintBehind(m, gap) {
      const tb = parkBody(m, vehicleMeshes[m.id]), a = m.rotY || 0;
      return { x: m.x - Math.cos(a) * (tb.len / 2 - tb.cx + gap), z: m.z + Math.sin(a) * (tb.len / 2 - tb.cx + gap) };
    }

// The same steps on the Workshop's floor-2 lift (small vehicles): drain plug, filter while it is up; refill and
// checks once it is back down
if (typeof machineStep === 'function') {
  const maintBaseMachineStep = machineStep;
  machineStep = async function (ctx, title, ms, anim, speech) {
      const step = (t, m, f, s2) => maintBaseMachineStep(ctx, t, m, f, s2);
      if (maintOilJob && /^Pulling the drain plug/.test(title)) return maintOilSequence(step, 'drain');
      if (maintOilJob && /^Changing the oil filter/.test(title)) return maintOilSequence(step, 'filter');
      if (maintOilJob && /^Filling with fresh/.test(title)) { await maintOilSequence(step, 'refill'); return maintOilSequence(step, 'check'); }
      return maintBaseMachineStep(ctx, title, ms, anim, speech);
    };
}
// An oil change in either garage runs the full sequence
if (typeof runMachineJob === 'function') {
  const maintOilBaseRun = runMachineJob;
  runMachineJob = async function (key, job = {}, originLabel) {
      const v = key === 'garage' ? (job.vehicle || (typeof garageVehicles === 'function' ? garageVehicles()[0] : null)) : null;
      const oil = v && (typeof garageServiceFor === 'function' ? garageServiceFor(job) : job.service) === 'oil';
      if (!oil || maintOilJob) return maintOilBaseRun(key, job, originLabel);
      maintOilJob = { v, props: [] };
      try { return await maintOilBaseRun(key, job, originLabel); } finally { maintPropsClear(); maintOilJob = null; }
    };
}
