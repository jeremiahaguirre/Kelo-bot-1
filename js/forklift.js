// Kelo-bot-1 — js/forklift.js
// Loaded after woodshop.js. An electric counterbalance forklift for his Workshop and hangar, with a
// wall charger and pallet racking.
//   - It is a vehicle like his others (VEHICLE_TYPES kind 'forklift'): he asks for it at the Post
//     Office (one of each, js/trips.js vehicleRequestCheck), learns to drive it first (GEAR_KNOWHOW,
//     a NetNode read), and it only drives on the Workshop's and hangar's floors and paved aprons
//     (VEHICLE_TERRAIN / tripCanStep).
//   - Its battery (vehicle.charge, 0-100) drains as it works; he drives it to the charger, plugs the
//     cable in, and it charges over time (the charger's bar shows it).
//   - Jobs: pick a pallet off the racking in the hangar (mast up, tilt back), carry it where it is
//     needed and set it down. It can ride the freight elevator between floors like any vehicle.

const FORKLIFT_RE = /fork ?lift|lift truck/i;
// The big hangar's own forklift (step b): bought from his wallet and kept at its own charger there
const FORKLIFT_NORTH_NAME = 'An electric forklift for the big hangar';
const FORKLIFT_NORTH_RE = /big hangar/i;
// The charger and the pallet racking stand in the Workshop's north wing (WS_WING.spots, js/workshopbuilding.js)
const FORKLIFT_CHARGER = (() => {
  const S = WORKSHOP_SITE, c = WS_WING.spots.charger;
  return { x: S.x + c.x, z: S.z + c.z, ry: c.ry || 0, park: { x: S.x + c.park.x, z: S.z + c.park.z, rotY: c.park.rotY || 0 } };
})();
const PALLET_RACK = (() => {
  const S = WORKSHOP_SITE, r = WS_WING.spots.rack;
  return { x: S.x + r.x, z: S.z + r.z, w: r.w };
})();
// The model is drawn in model metres and put in the world at 1.5 units each (1.6 units = 1 m), so it is
// the size of a 2 t electric counterbalance truck. Reference: Toyota 8FBE20U listing (ritchiespecs.com,
// lectura-specs.com): overall width about 1.05-1.08 m, length to the fork face about 1.96 m, outside
// turning radius about 1.6 m; standard forks 42 in (1.07 m). Here: 1.09 m wide (1.74 units), 2.01 m to the
// fork face (3.22 units), forks 1.03 m, overhead guard 2.17 m (Kelo-1 sits under it). (The guard height is
// not from that listing; its 'mast lowered' height is about 1.97 m.)
const FORKLIFT_SCALE = 1.5;
const FORKLIFT_RACK_Y = 2.4;      // the racking's upper beam (world units, about 1.5 m)
const FORKLIFT_PICK_H = 1.35;     // carriage height (model units) that puts the forks into that level's pallets
const PALLET_GOODS = ['glass batch', 'maple lumber', 'aluminium sheet stock', 'a truck engine', 'machine parts'];

// --- The model -------------------------------------------------------------------------------------
function forkliftModel() {
      const b = group();
      // Chassis with rounded corners, the cast counterweight at the back with its tow pin and lamps
      // (+x is forward, toward the forks)
      mmRBox(b, 1.7, 0.55, 1.12, 'yellow', 0.05, 0.28, 0, { r: 0.08 });
      mmRBox(b, 0.55, 0.85, 1.12, 'anthracite', -0.75, 0.28, 0, { r: 0.12 });
      mmBox(b, 0.05, 0.08, 0.5, 'black', -1.02, 0.45, 0);
      mmCyl(b, 0.04, 0.12, 'steel', -1.04, 0.5, 0);
      [-0.42, 0.42].forEach(z => { mmBox(b, 0.03, 0.08, 0.14, mmMat('lampRed'), -1.025, 0.95, z); mmBox(b, 0.04, 0.1, 0.12, mmMat('lampAmber'), 0.96, 0.75, z * 1.1); });
      mmBox(b, 1.55, 0.03, 1.12, 'black', 0.05, 0.82, 0);
      // Step and grab handle on each side, the floor plate and pedals
      [-1, 1].forEach(s => { mmBox(b, 0.4, 0.04, 0.1, 'castIron', 0.2, 0.3, s * 0.52); mmBox(b, 0.3, 0.02, 0.09, 'black', 0.2, 0.34, s * 0.52); });
      mmBox(b, 0.5, 0.02, 0.9, 'castIron', 0.3, 0.83, 0);
      [-0.15, 0.15].forEach(z => mmBox(b, 0.1, 0.03, 0.08, 'black', 0.5, 0.86, z, { rz: 0.4 }));
      // Battery hood under the seat, with its plug on the side
      mmRBox(b, 0.9, 0.115, 0.95, 'anthracite', -0.2, 0.83, 0, { r: 0.04 });   // low, so the seat is about 1.0 m up (Toyota 8FBE est.)
      mmBox(b, 0.12, 0.1, 0.12, 'red', -0.6, 0.85, 0.5);
      // Suspension seat with its backrest and hip restraints, the steering column, wheel and spinner knob
      mmRBox(b, 0.45, 0.12, 0.5, 'plasticDark', -0.3, 0.9467, 0, { r: 0.05 });
      mmRBox(b, 0.12, 0.5, 0.5, 'plasticDark', -0.52, 1.0067, 0, { r: 0.05 });
      [-1, 1].forEach(s => mmRBox(b, 0.3, 0.12, 0.05, 'plasticDark', -0.35, 1.04, s * 0.24, { r: 0.02 }));
      mmRBox(b, 0.18, 0.4, 0.5, 'anthracite', 0.4, 0.83, 0, { r: 0.04 });
      mmRBox(b, 0.2, 0.12, 0.35, 'plasticDark', 0.42, 1.23, 0, { r: 0.03 });
      mmBox(b, 0.08, 0.03, 0.12, mmHmiMat(), 0.44, 1.3, 0.0, { rz: 0.5 });
      mmCyl(b, 0.03, 0.55, 'plasticDark', 0.25, 1.287, 0, { rz: -0.5 });
      const wheelRing = mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 16), 0x16181b);
      wheelRing.material = mmMat('rubber');
      wheelRing.rotation.z = Math.PI / 2 - 0.5;
      b.add(at(wheelRing, 0.2, 1.557, 0));
      mmCyl(b, 0.02, 0.06, 'plasticDark', 0.16, 1.657, 0.12, { rz: -0.5 });
      // Hydraulic levers
      for (let i = 0; i < 3; i++) { mmCyl(b, 0.008, 0.15, 'steel', 0.5, 1.33, 0.3 + i * 0.05, { rz: -0.3 }); mmSphere(b, 0.02, 'plasticDark', 0.48, 1.4, 0.3 + i * 0.05); }
      // Overhead guard: four tube posts and a slatted roof with work lights
      [[0.45, -0.5], [0.45, 0.5], [-0.75, -0.5], [-0.75, 0.5]].forEach(([x, z]) => mmCyl(b, 0.04, 1.45, 'black', x, 1.55, z, { rz: x > 0 ? -0.08 : 0 }));
      mmRBox(b, 1.35, 0.06, 1.08, 'black', -0.15, 2.22, 0, { r: 0.03 });
      for (let i = 0; i < 5; i++) mmBox(b, 1.2, 0.02, 0.05, 'blackAnod', -0.15, 2.29, -0.44 + i * 0.22);
      [-0.4, 0.4].forEach(z => mmBox(b, 0.04, 0.08, 0.12, mmMat('lampAmber'), 0.53, 2.2, z));
      // Warning beacon on the guard
      const beacon = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.2 });
      b.add(at(beacon, -0.6, 2.38, 0));
      mmCyl(b, 0.075, 0.02, 'black', -0.6, 2.31, 0);
      // Wheels: solid tyres on steel rims (the drive tyres at the front, the steer tyres at the back)
      [[0.55, 0.32], [-0.7, 0.26]].forEach(([x, r]) => [-0.47, 0.47].forEach(z => {
        const w = mesh(new THREE.CylinderGeometry(r, r, 0.22, 20), 0x111111);
        w.material = mmMat('tire');
        w.rotation.x = Math.PI / 2;
        w.userData.wheelRadius = r;
        w.userData.wheelAxis = 'y'; // its own axle is the cylinder's y (js/vehicles.js spins it)
        mmCyl(w, r * 0.62, 0.23, 'grey', 0, 0, 0);
        mmCyl(w, r * 0.25, 0.24, 'steel', 0, 0, 0);
        b.add(at(w, x, r, z));
      }));
      [-1, 1].forEach(s => mmRBox(b, 0.75, 0.06, 0.24, 'anthracite', 0.55, 0.62, s * 0.46, { r: 0.03 }));
      // The mast (tilts at its foot): two channels, the cross members, the lift cylinder and chains;
      // the carriage with its backrest grille and forks rides up it
      const mast = group();
      mast.position.set(1.05, 0.35, 0);
      [-0.38, 0.38].forEach(z => {
        mast.add(at(mesh(new THREE.BoxGeometry(0.08, 2.4, 0.1), 0x6b7280, { metalness: 0.6 }), 0, 1.2, z));
        mmBox(mast, 0.06, 2.3, 0.04, 'castIron', 0.02, 0.05, z - Math.sign(z) * 0.07);
        mmBox(mast, 0.01, 2.0, 0.03, 'steel', 0.03, 0.3, z * 0.55);
      });
      mast.children.forEach(c => { if (c.material && !c.material.userData.shared) c.material = mmMat('castIron'); });
      [0.05, 1.2, 2.38].forEach(y => mmBox(mast, 0.06, 0.06, 0.86, 'castIron', 0, y, 0));
      mmCyl(mast, 0.05, 1.6, 'chrome', -0.06, 0.9, 0);
      mmCyl(mast, 0.07, 0.9, 'castIron', -0.06, 0.45, 0);
      mmCable(mast, [[-0.03, 1.8, 0.12], [0.0, 1.0, 0.18], [0.02, 0.4, 0.15]], 0.012, 'rubber');
      const carriage = group();
      mmBox(carriage, 0.06, 0.55, 0.9, 'anthracite', 0.07, 0.03, 0);
      for (let i = 0; i < 6; i++) mmBox(carriage, 0.03, 0.5, 0.03, 'black', 0.08, 0.58, -0.36 + i * 0.144);
      mmBox(carriage, 0.03, 0.03, 0.9, 'black', 0.08, 1.08, 0);
      // (each fork on its own: they slide along the carriage's bar, set wider or closer by hand for a load,
      // carriage.userData.tines; 0.25 each side as they stand)
      carriage.userData.tines = [-0.25, 0.25].map(z => {
        const t = group();
        t.position.z = z;
        mmBox(t, 1.1, 0.05, 0.12, 'castIron', 0.6, 0.005, 0);
        mmBox(t, 0.05, 0.4, 0.12, 'castIron', 0.1, 0.03, 0);
        mmBox(t, 0.05, 0.02, 0.13, 'stripe', 1.12, 0.02, 0);
        carriage.add(t);
        return t;
      });
      const load = group();
      load.position.set(0.6, 0.06, 0);
      carriage.add(load);
      mast.add(carriage);
      b.add(mast);
      b.traverse(o => { if (o.isMesh) o.castShadow = true; });
      b.scale.setScalar(FORKLIFT_SCALE);
      const F = FORKLIFT_SCALE;
      const fl = miniature(b, { seat: { x: -0.3 * F, y: (1.0 * 1.6 / 1.5) * F - (typeof KELO_SIT_OFFSET === 'number' ? KELO_SIT_OFFSET : 0.3), z: 0 }, mast, carriage, load, beacon });
      if (typeof machineMergeStatic === 'function') machineMergeStatic(fl);
      return fl;
    }

// Loads that travel on their own skid instead of a 1.2 x 1.0 m pallet (js/machinemodels.js castingSkidModel): the
// GM-2-5AX's casting. Its size on the forks (world units: x along the forks, z across) and its weight (kg).
// The finished part the jib sets back on that skid (js/workshopnorth.js northJibUnloadPart; the GM-2-5AX's products
// are 'Taurus-machined ...') goes on it too; its weight is taken as the casting's (machining only takes metal off).
const FL_SKID_LOADS = [{ re: /casting/i, supply: 'bigCasting', size: () => GM_SKID }, { re: /taurus-machined/i, supply: 'bigCasting', size: () => GM_SKID }];
function flSkidLoad(what) {
      const L = FL_SKID_LOADS.find(l => l.re.test(String(what || '')));
      if (!L || typeof GM_SKID === 'undefined') return null;
      const sz = L.size(), sup = typeof WORKSHOP_SUPPLIES !== 'undefined' && WORKSHOP_SUPPLIES[L.supply];
      return { half: { x: sz.w * 1.6 / 2, z: sz.d * 1.6 / 2 }, kg: sup && sup.kg || null };
    }
// The truck's rated 2 t at a 500 mm load centre, derated for a longer load (est.: capacity x 500 / load centre, mm;
// the truck's own capacity plate is not modelled). The load centre: from the fork face to the middle of the load.
function flRatedKgAt(loadCentreM) { return Math.round(2000 * 0.5 / Math.max(0.5, loadCentreM)); }
// Plan and drive with that load's size on the forks (its back against the same place as a pallet's), then back
// to the pallet's. Returns the restore function; refuses (null) a load heavier than the derated capacity.
function flUseLoad(what) {
      const sk = flSkidLoad(what);
      if (!sk) return () => {};
      const old = { load: FL_SIZE.load, half: { ...FL_SIZE.loadHalf } }, back = old.load - old.half.x;
      const load = back + sk.half.x, lcM = (load - FL_SIZE.bodyFront) / 1.6;
      if (sk.kg && sk.kg > flRatedKgAt(lcM)) return null;
      FL_SIZE.loadHalf = { ...sk.half };
      FL_SIZE.load = load;
      return () => { FL_SIZE.load = old.load; FL_SIZE.loadHalf = old.half; };
    }
// A load that reaches past the pallet (a real-size sheet overhanging its front, flSheetSpec): [u0, u1, halfW] in
// the truck's frame, checked with the pallet whenever the truck is loaded (flUseSheet sets it for a run)
let FL_LOAD_EXTRA = null;
function flLoadedRects() {
      const r = [[FL_SIZE.load - FL_SIZE.loadHalf.x, FL_SIZE.load + FL_SIZE.loadHalf.x, FL_SIZE.loadHalf.z]];
      if (FL_LOAD_EXTRA) r.push(FL_LOAD_EXTRA);
      return r;
    }
function flLoadFront() { return Math.max(FL_SIZE.load + FL_SIZE.loadHalf.x, FL_LOAD_EXTRA ? FL_LOAD_EXTRA[1] : -1e9); }
function flLoadHalfW() { return Math.max(FL_SIZE.loadHalf.z, FL_LOAD_EXTRA ? FL_LOAD_EXTRA[2] : 0); }
// The sheet left lying on a pallet the truck set down at pose q (a box obstacle, world), or none
function flSheetLeft(q) {
      if (!FL_LOAD_EXTRA) return [];
      const S = WORKSHOP_SITE, f = flFwd(q.ry), [u0, u1, hw] = FL_LOAD_EXTRA, u = (u0 + u1) / 2;
      return [{ x: S.x + q.x + f.x * u, z: S.z + q.z + f.z * u, hw: (u1 - u0) / 2, hd: hw, rot: Math.atan2(-f.z, f.x), flWhat: 'the sheet on the set-down pallet' }];
    }
// The sheet's outline joins the truck's loaded footprint for a run: returns the restore
function flUseSheet(sheet) {
      const old = FL_LOAD_EXTRA;
      if (!sheet) return () => {};
      const H = flSheetSpec(sheet);
      FL_LOAD_EXTRA = [H.back0, H.back0 + H.halfL * 2, H.halfW];
      return () => { FL_LOAD_EXTRA = old; };
    }
// His words for a load on a skid: 'skid' where they say 'pallet'
function flCarrierWords(what, t) { return typeof t === 'string' && flSkidLoad(what) ? t.replace(/\bpallets?\b/g, m => m.replace('pallet', 'skid')) : t; }
function flCarrierEntry(what, e) { return flSkidLoad(what) ? { ...e, text: flCarrierWords(what, e.text) } : e; }
// A pallet with its load on it (in metres-ish units, like the forklift); a skid for a load that has one
function palletModel(what, opts = {}) {
      if (!opts.sheet && flSkidLoad(what) && typeof castingSkidModel === 'function') {
        const w = group(), sk = castingSkidModel();
        sk.scale.setScalar(1 / FORKLIFT_SCALE);   // (its callers scale it by FORKLIFT_SCALE: it is drawn real size)
        w.add(sk);
        w.userData.skid = sk;
        return w;
      }
      const g = group();
      for (let i = 0; i < 5; i++) g.add(at(mesh(new THREE.BoxGeometry(1.2, 0.025, 0.14), 0xc89b62), 0, 0.14, -0.45 + i * 0.225));
      [-0.5, 0, 0.5].forEach(x => g.add(at(mesh(new THREE.BoxGeometry(0.12, 0.12, 1.0), 0xa47f55), x, 0.06, 0)));
      const w = String(what || '');
      // (a real-size sheet, opts.sheet: one mesh, the pallet's ninth child, flSheetMesh)
      if (opts.sheet) { g.add(flSheetMesh(flSheetSpec(opts.sheet))); return g; }
      if (/glass/.test(w)) for (let i = 0; i < 6; i++) g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.2, 0.35), 0xe5e7eb), -0.3 + (i % 2) * 0.6, 0.27 + Math.floor(i / 2) * 0.2, 0));
      else if (/lumber/.test(w)) for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.BoxGeometry(1.15, 0.08, 0.9), 0xd9b27c), 0, 0.2 + i * 0.09, 0));
      else if (/sheet/.test(w)) g.add(at(mesh(new THREE.BoxGeometry(1.15, 0.2, 0.9), 0xc9ced4, { metalness: 0.8, roughness: 0.3 }), 0, 0.25, 0));
      else if (/engine/.test(w)) { g.add(at(mesh(new THREE.BoxGeometry(0.7, 0.5, 0.55), 0x1f2937), 0, 0.42, 0)); g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.15, 0.35), 0xc62828), 0, 0.74, 0)); }
      else g.add(at(mesh(new THREE.BoxGeometry(1.0, 0.6, 0.8), 0x8a6a45), 0, 0.46, 0));
      return g;
    }

// --- It's a vehicle ------------------------------------------------------------------------------------
if (typeof VEHICLE_TYPES !== 'undefined' && !VEHICLE_TYPES.some(t => t.kind === 'forklift')) {
  VEHICLE_TYPES.unshift({ kind: 'forklift', re: FORKLIFT_RE, mode: 'land', speed: 0.9, scale: FORKLIFT_SCALE, seatY: 1.67 });
}
if (typeof VEHICLE_KIND_WORDS !== 'undefined') VEHICLE_KIND_WORDS.forklift = 'forklift';
if (typeof VEHICLE_TERRAIN !== 'undefined') VEHICLE_TERRAIN.forklift = { max: 0.12, text: 'indoor floors and paved yards only: the Workshop, the hangar and their aprons' };
if (typeof tripCanStep === 'function') {
  const baseTripCanStep = tripCanStep;
  tripCanStep = function (key, a, b) {
    if (key === 'forklift') {
      const grade = Math.abs(b.h - a.h) / Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z));
      return !b.water && grade <= 0.12 && typeof inWorkshopSite === 'function' && inWorkshopSite(b.x, b.z, 0.5);
    }
    return baseTripCanStep(key, a, b);
  };
}
if (typeof parkingSlotsFor === 'function') {
  const baseParkingSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name) {
    if (type && type.kind === 'forklift' && FORKLIFT_NORTH_RE.test(String(name || ''))) return [[FORKLIFT_NORTH_CHARGER.park.x, FORKLIFT_NORTH_CHARGER.park.z, FORKLIFT_NORTH_CHARGER.park.rotY]];
    if (type && type.kind === 'forklift') return [[FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z, FORKLIFT_CHARGER.park.rotY]];
    return baseParkingSlots(type, name);
  };
}
if (typeof GEAR_KNOWHOW !== 'undefined' && !GEAR_KNOWHOW.some(r => r.key === 'forklift')) {
  GEAR_KNOWHOW.push({ key: 'forklift', re: FORKLIFT_RE, label: 'a forklift', wiki: 'Forklift',
    how: 'Seat belt on, forks low while driving, tilt back to carry, look where you are going, never lift with the mast tilted forward; charge the battery when the gauge is low.' });
}
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift([/fork ?lift|lift truck/, () => forkliftModel()]);

function theForklift() {
      return (state.vehicles || []).find(v => FORKLIFT_RE.test(v.name) && !FORKLIFT_NORTH_RE.test(v.name)) || null;
    }

function forkliftCharge(v) {
      if (!Number.isFinite(v.charge)) v.charge = 80;
      return v.charge;
    }

// --- The charger and the racking (in the hangar) -------------------------------------------------------
let forkliftChargerGroup = null;
function buildForkliftCharger3D() {
      if (forkliftChargerGroup || !scene) return;
      const g = forkliftChargerGroup = new THREE.Group();
      const C = FORKLIFT_CHARGER, y = (typeof WORKSHOP_PAD_Y !== 'undefined' ? WORKSHOP_PAD_Y : 0) + 0.12;
      g.position.set(C.x, y, C.z);
      g.userData.isWorkshop = true;
      // (the cabinet's face is its -x side; C.ry turns it to face out from its wall)
      g.rotation.y = C.ry || 0;
      // Wall-mounted charger cabinet: rounded case, cooling louvres, the charge bar, status lamps, the
      // mains conduit up the wall and the charging lead coiled on its hook
      mmRBox(g, 0.25, 0.8, 0.55, 'lightGrey', 0, 1.0, 0, { r: 0.03 });
      mmRBox(g, 0.03, 0.6, 0.3, 'anthracite', -0.13, 1.1, 0.08, { r: 0.008 });
      const bar = mmBox(g, 0.02, 0.5, 0.08, mmGlow('window'), -0.13, 1.15, 0.15);
      bar.material.emissive.setHex(0x22c55e);
      mmVents(g, 0.18, 0.2, -0.126, 1.25, -0.15, { ry: -Math.PI / 2, n: 5 });
      [['lampGreen', -0.15], ['lampAmber', -0.08]].forEach(([m, z]) => mmCyl(g, 0.014, 0.02, m, -0.13, 1.7, z, { axis: 'x' }));
      mmBox(g, 0.05, 1.6, 0.05, 'steel', 0.08, 1.8, -0.2);
      mmCyl(g, 0.012, 0.4, 'steel', -0.2, 0.85, -0.1, { axis: 'x' });
      const cable = mmCable(g, [[-0.13, 1.0, -0.1], [-0.3, 0.7, -0.05], [-0.25, 0.85, -0.12], [-0.4, 0.4, -0.1], [-0.42, 0.32, -0.1]], 0.02, 'rubber');
      const plug = mmRBox(g, 0.12, 0.1, 0.16, 'red', -0.42, 0.25, -0.1, { r: 0.02 });
      // Parking box on the floor round the parked truck (its own group, square to the truck)
      const pk = new THREE.Group();
      pk.position.set(C.park.x, y, C.park.z);
      pk.rotation.y = C.park.rotY || 0;
      pk.userData.isWorkshop = true;
      [[0, -1.25, 4.0, 0.08], [0, 1.25, 4.0, 0.08], [-2.0, 0, 0.08, 2.5], [2.0, 0, 0.08, 2.5]].forEach(([dx, dz, w, d]) => mmBox(pk, w, 0.01, d, 'stripe', dx, 0.006, dz));
      mmLabel(pk, 'FORKLIFT CHARGING', 1.6, 0.3, 0, 0.02, 0.6, { bg: '#b9bab5', fg: '#1d4ed8' }).rotation.x = -Math.PI / 2;
      scene.add(pk);
      g.userData = { bar, cable, plug };
      // Pallet racking along the wing's back wall, two levels of pallets (its own group, at its spot)
      const r = PALLET_RACK;
      const rack = new THREE.Group();
      rack.position.set(r.x, y, r.z);
      rack.userData.isWorkshop = true;
      scene.add(rack);
      // (one bay on a 2.9 m beam: its floor level is open for the welding's empty pallets, js/weldcrane.js WELD_SPARES)
      mmBox(rack, r.w, 0.12, 1.1, 'orange', 0, FORKLIFT_RACK_Y, 0);
      const bays = Math.max(1, Math.floor(r.w / 2.0));
      [-1, 1].forEach(s => mmBox(rack, 0.1, 3.9, 1.1, 'blue', s * r.w / 2, 0, 0));
      PALLET_GOODS.forEach((what, i) => { if (i < bays) { const p = palletModel(what); p.scale.setScalar(FORKLIFT_SCALE); p.position.set(-r.w / 2 + r.w / bays * (i + 0.5), FORKLIFT_RACK_Y + 0.06, 0); rack.add(p); } });
      mmLabel(rack, 'PALLET RACKING', 1.4, 0.25, 0, 3.6, 0.56, { bg: '#ea580c', fg: '#fff' });
      g.userData.rack = rack;
      if (typeof machineMergeStatic === 'function') { machineMergeStatic(g); machineMergeStatic(rack); machineMergeStatic(pk); }
      scene.add(g);
      worldObstacles.push({ x: r.x - r.w / 4, z: r.z, r: 0.9, workshop: true }, { x: r.x + r.w / 4, z: r.z, r: 0.9, workshop: true }, { x: C.x, z: C.z, r: 0.4, workshop: true });
      if (typeof perfEvery === 'function') perfEvery(5000, forkliftChargeTick); else setInterval(forkliftChargeTick, 5000);
    }

function forkliftChargerShow(v, group = forkliftChargerGroup) {
      const u = group && group.userData;
      if (!u) return;
      const c = forkliftCharge(v) / 100;
      u.bar.scale.y = Math.max(0.05, c);
      u.bar.material.emissive.setHSL(0.33 * c, 0.9, 0.45);
      u.bar.material.emissiveIntensity = v.plugged ? 1.2 : 0.4;
      u.plug.visible = !v.plugged;
    }

// Plugged in: it charges a little every few seconds (about 8 minutes from flat to full)
function forkliftChargeTick() {
      const n = theNorthForklift();
      if (n && n.plugged) n.charge = Math.min(100, forkliftCharge(n) + 1);
      if (n) forkliftChargerShow(n, forkliftNorthChargerGroup);
      const v = theForklift();
      if (!v) return;
      if (v.plugged) v.charge = Math.min(100, forkliftCharge(v) + 1);
      forkliftChargerShow(v);
      const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      if (m && m.userData.beacon) m.userData.beacon.material.emissiveIntensity = state.riding === v.id ? (Date.now() % 1000 < 500 ? 1.5 : 0.2) : 0.2;
    }

// --- Jobs -------------------------------------------------------------------------------------------
let forkliftBusy = false;

async function forkliftAnim(ms, fn) {
      const start = Date.now();
      for (;;) {
        const k = Math.min(1, (Date.now() - start) / ms);
        fn(k);
        if (k >= 1) return;
        await keloNextFrame();
      }
    }

// Mast: height of the forks (0..2) and tilt (radians, + back)
function forkliftMast(v, h, tilt) {
      const m = vehicleMeshes[v.id];
      if (!m || !m.userData.carriage) return;
      m.userData.carriage.position.y = h;
      m.userData.mast.rotation.z = tilt;
    }

async function forkliftToCharger(v, label = 'Charging the forklift') {
      if (typeof driveVehicle === 'function' && (await driveVehicle(v, { x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z }, 'Driving the forklift to its charger')) === false) return false;
      state.moodEmoji = '🔌';
      state.moodTitle = label;
      state.speechBubble = `Battery at ${Math.round(forkliftCharge(v))}%. Plugging it in.`;
      v.plugged = true;
      forkliftChargerShow(v);
      renderAllUI();
      if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 1);
      savePersistentBrainState();
    }

// Take a pallet off the racking and set it down where it's needed (the assembly bay by default)
const forkliftPlacedPallets = [];
async function forkliftMovePallet(what = null, to = null, originLabel = 'Moving a Pallet') {
      const v = theForklift();
      if (!v || forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'learning';
      if (forkliftCharge(v) < 15) { await forkliftToCharger(v, 'The forklift needs charging first'); return 'charging'; }
      forkliftBusy = true;
      state.isPracticing = true;
      what = what || PALLET_GOODS[Math.floor(Math.random() * PALLET_GOODS.length)];
      // (set down in the hangar's first parking bay, not in a build bay where a plane is being built)
      const park = typeof workshopHangarBays === 'function' ? workshopHangarBays('parking')[0] : null;
      const bay = park || (typeof workshopAssemblyBay === 'function' ? workshopAssemblyBay() : { x: 34.6, z: -15 });
      to = to || (park ? { x: park.x, z: park.z } : { x: bay.x + 4, z: bay.z + 3.5 });
      try {
        v.plugged = false;
        forkliftChargerShow(v);
        state.moodEmoji = '🏗️';
        state.moodTitle = `Fetching a pallet of ${what} with the forklift`.slice(0, 80);
        state.speechBubble = 'Beacon on, forks low, looking where I drive.';
        renderAllUI();
        const r = PALLET_RACK;
        if ((await driveVehicle(v, { x: r.x, z: r.z + 3.0 }, 'Driving the forklift to the racking')) === false) return false;
        const m = vehicleMeshes[v.id];
        if (m) { m.rotation.y = Math.PI / 2; } // forks toward the rack
        state.moodTitle = `Lifting the pallet of ${what} off the racking`.slice(0, 80);
        renderAllUI();
        const H = FORKLIFT_PICK_H;
        await forkliftAnim(2500, k => forkliftMast(v, k * H, 0));
        const pallet = palletModel(what);
        if (m && m.userData.load) { m.userData.load.add(pallet); }
        await forkliftAnim(1200, k => forkliftMast(v, H + k * 0.05, k * 0.08));
        await forkliftAnim(2200, k => forkliftMast(v, H + 0.05 - k * (H - 0.1), 0.08));
        state.moodTitle = `Carrying the pallet of ${what} on the forklift`.slice(0, 80);
        renderAllUI();
        // (he could not get back to it: the pallet stays on its forks, and nothing is set down)
        if ((await driveVehicle(v, to, `Carrying a pallet of ${what}`)) === false) return false;
        state.moodTitle = `Setting the pallet of ${what} down`.slice(0, 80);
        renderAllUI();
        await forkliftAnim(1600, k => forkliftMast(v, 0.15 - k * 0.15, 0.08 * (1 - k)));
        const m2 = vehicleMeshes[v.id];
        if (m2 && pallet.parent) {
          const wp = pallet.getWorldPosition(new THREE.Vector3());
          pallet.parent.remove(pallet);
          pallet.position.copy(wp);
          pallet.scale.setScalar(FORKLIFT_SCALE);
          scene.add(pallet);
          // Only the last few pallets stay on the floor (the same 6 the save keeps); older ones are taken away
          forkliftPlacedPallets.unshift(pallet);
          while (forkliftPlacedPallets.length > 6) { const old = forkliftPlacedPallets.pop(); if (old.parent) old.parent.remove(old); }
          (state.workshop.pallets = state.workshop.pallets || []).unshift({ what, x: wp.x, z: wp.z, at: Date.now() });
          if (state.workshop.pallets.length > 6) state.workshop.pallets.length = 6;
        }
        v.charge = Math.max(0, forkliftCharge(v) - 12);
        if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 4);
        state.speechBubble = `Pallet of ${what} delivered. Battery at ${Math.round(v.charge)}%.`;
        if (v.charge < 30) await forkliftToCharger(v);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
      }
    }

// --- The Post Office crate pad (yard side) ---------------------------------------------------------------
// A crate a delivery set down on the Post Office's crate pad (js/cratepad.js, SITE.poCratePad) is fetched by
// the shop's forklift from the yard side only: round to the turning circle east of the yard, west along the
// yard's middle row (no bays there) forks first to the pad, lift, back out straight along the row to the
// circle, then on to the hangar's first parking bay. It never goes in through the town or the Post Office.
// A crate already on the forks (a carry that stopped short) is carried on from where it is next time.
function forkliftPoCrateWaiting() {
      const v = theForklift();
      return Boolean(v && (v.flCrate || (state.poCrate && typeof SITE !== 'undefined' && SITE.poCratePad && typeof poCratePadSpot === 'function')));
    }
// How far back from the pick pose it lines up on the row: the fork tips then stand about 2.5 u clear of the crate
const FL_PAD_LINE_UP = 5.4;
// He gets off where it stands: out beside the door along the climb (js/vehicles.js vehClimbOut), not set there at once
async function forkliftGetOff(v) {
      if (state.riding !== v.id) return;
      state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
      v.x = Math.round(v.x * 100) / 100; v.z = Math.round(v.z * 100) / 100;
      await vehClimbOut(v);
      state.targetPos = { ...state.botPos };
    }
// The poses from `from` onto the line through `to` (heading to.ry) and in along it: the drive axle follows a smooth
// steered curve onto the line, the last 1.2 u dead straight. Null when that needs a tighter turn than FL_CREEP_R.
const FL_CREEP_R = 2.2, FL_CREEP_STRAIGHT = 1.2;
function forkliftCreepPoses(from, to) {
      const f = flFwd(to.ry), sd = flSide(to.ry), a = flAxle(from), b = flAxle(to);
      const u0 = (a.x - b.x) * f.x + (a.z - b.z) * f.z, w0 = (a.x - b.x) * sd.x + (a.z - b.z) * sd.z;
      const dh = Math.atan2(Math.sin(from.ry - to.ry), Math.cos(from.ry - to.ry)), L = -u0 - FL_CREEP_STRAIGHT;
      if (!(L > 1) || Math.abs(dh) > 0.6) return null;
      const s0 = -Math.tan(dh) * L;   // (sideways per unit forward at the start, over the whole curve)
      const w = t => w0 * (2 * t * t * t - 3 * t * t + 1) + s0 * (t * t * t - 2 * t * t + t);
      const dw = t => (w0 * (6 * t * t - 6 * t) + s0 * (3 * t * t - 4 * t + 1)) / L;
      const ddw = t => (w0 * (12 * t - 6) + s0 * (6 * t - 4)) / (L * L);
      if (Math.max(Math.abs(ddw(0)), Math.abs(ddw(1))) > 1 / FL_CREEP_R) return null;
      const n = Math.max(2, Math.ceil(-u0 / 0.1)), out = [];
      for (let i = 0; i <= n; i++) {
        const u = -u0 * i / n, t = Math.min(1, u / L), lat = t < 1 ? w(t) : 0, sl = t < 1 ? dw(t) : 0;
        out.push(flFromAxle({ x: b.x + f.x * (u0 + u) + sd.x * lat, z: b.z + f.z * (u0 + u) + sd.z * lat }, to.ry - Math.atan(sl)));
      }
      return out;
    }
// Drive it in at a walking pace with him in the seat. False, and it stays where it is, when it stands too far off
// the line to steer in or another vehicle is in the way.
async function forkliftCreepTo(v, to, speed = 1.1) {
      const poses = forkliftCreepPoses({ x: state.botPos.x, z: state.botPos.z, ry: state.botRotY - Math.PI / 2 }, to);
      if (!poses || state.riding !== v.id) return false;
      const m = vehicleMeshes[v.id];
      if (m && typeof drvSize === 'function') {
        const me = drvSize(v, m), others = drvOtherVehicles(me);
        const pts = manFootprint(me);
        if (poses.some(p => pts.some(([a, b]) => { const h = p.ry + Math.PI / 2, x = p.x + Math.sin(h) * a + Math.cos(h) * b, z = p.z + Math.cos(h) * a - Math.sin(h) * b; return others.some(o => drvInBox(o, x, z, 0.15)); }))) return false;
      }
      const cum = [0];
      for (let i = 1; i < poses.length; i++) cum.push(cum[i - 1] + Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z));
      const len = cum[cum.length - 1], r0 = state.botRotY - Math.PI / 2;
      let i = 0;
      await forkliftAnim(len / speed * 1500, k => {
        const s = len * k * k * (3 - 2 * k);   // (eased off the mark and to a stop)
        while (i < poses.length - 2 && cum[i + 1] < s) i++;
        const a = poses[i], b = poses[i + 1], u = Math.max(0, Math.min(1, (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i])));
        state.botPos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
        state.targetPos = { ...state.botPos };
        // (kept on the same turn of the circle as he had, so nothing eases round the long way)
        const ry = a.ry + (b.ry - a.ry) * u;
        state.botRotY = r0 + Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0)) + Math.PI / 2;
      });
      v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2;
      return true;
    }
async function forkliftFetchPoCrate(originLabel = 'Fetching a crate from the Post Office') {
      const v = theForklift();
      if (!v || forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!forkliftPoCrateWaiting()) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'learning';
      if (forkliftCharge(v) < 15) { await forkliftToCharger(v, 'The forklift needs charging first'); return 'charging'; }
      const C = SITE.poCratePad;
      forkliftBusy = true;
      state.isPracticing = true;
      try {
        v.plugged = false;
        forkliftChargerShow(v);
        state.moodEmoji = '🏗️';
        let what = v.flCrate;
        if (!what) {
          what = state.poCrate.what;
          state.moodTitle = 'Fetching a crate from the Post Office pad with the forklift'.slice(0, 80);
          state.speechBubble = 'Round by the yard, down the middle row, forks first. Never through town.';
          renderAllUI();
          // the pick pose: forks over the pallet spot, pointing west (flFwd(C.ry)); in along the row from the circle
          const spot = poCratePadSpot(), f = flFwd(C.ry);
          const pick = { x: spot.x - f.x * FL_SIZE.load, z: spot.z - f.z * FL_SIZE.load };
          const via = { x: C.turn.x, z: C.z };
          // (lined up on the row clear of the crate first: the pick pose itself is inside the crate's own collider, so
          // no manoeuvre could be planned into it and it rolled in 0.21 rad off its line, or shuffled at the circle, BUG-73)
          const line = { x: pick.x - f.x * FL_PAD_LINE_UP, z: pick.z - f.z * FL_PAD_LINE_UP };
          if ((await driveVehicle(v, line, 'Driving the forklift round to the Post Office crate pad', { rotY: C.ry, via, stayIn: true })) === false) { await forkliftGetOff(v); return false; }
          state.moodTitle = 'Forks low, straight in under the crate';
          renderAllUI();
          await forkliftCreepTo(v, { ...pick, ry: C.ry });
          const off = Math.hypot(v.x - pick.x, v.z - pick.z), turn = Math.abs(Math.atan2(Math.sin((v.rotY || 0) - C.ry), Math.cos((v.rotY || 0) - C.ry)));
          if (off > 0.6 || turn > 0.2) {
            state.speechBubble = 'I couldn\'t line the forklift up with the crate on the pad. I\'ll try again later.';
            renderAllUI();
            await forkliftGetOff(v);
            return false;
          }
          state.moodTitle = `Lifting the crate of ${what} off the pad`.slice(0, 80);
          renderAllUI();
          await forkliftAnim(1800, k => forkliftMast(v, k * 0.25, k * 0.08));
          const taken = poCratePadTake();
          if (!taken) { await forkliftGetOff(v); return false; }
          what = taken.what || what;
          v.flCrate = what;
          const m = vehicleMeshes[v.id];
          if (m && m.userData.load) m.userData.load.add(palletModel(what));
          // straight back along the middle row to the turning circle (no turning between the yard's bays; it is
          // lined up with the row within 0.2 rad, so straight back is along its own line)
          const back = { x: Math.min(C.aisle.maxX + 1, C.turn.x), z: v.z };
          state.ridingSpeed = 0.5;
          state.moodTitle = 'Backing the forklift out along the yard\'s middle row';
          renderAllUI();
          try { await tripReverse(v, back, 1.2); } finally { await forkliftGetOff(v); }
        }
        // on to the hangar's first parking bay, as for any pallet (js/forklift.js forkliftMovePallet)
        const park = typeof workshopHangarBays === 'function' ? workshopHangarBays('parking')[0] : null;
        const bay = park || (typeof workshopAssemblyBay === 'function' ? workshopAssemblyBay() : { x: 34.6, z: -15 });
        const to = park ? { x: park.x, z: park.z } : { x: bay.x + 4, z: bay.z + 3.5 };
        state.moodTitle = `Carrying the crate of ${what} to the Workshop`.slice(0, 80);
        renderAllUI();
        // (stopped short: the crate stays on the forks, v.flCrate, and the next run carries it on)
        if ((await driveVehicle(v, to, `Carrying a crate of ${what}`)) === false) return false;
        state.moodTitle = `Setting the crate of ${what} down`.slice(0, 80);
        renderAllUI();
        await forkliftAnim(1600, k => forkliftMast(v, 0.25 - k * 0.25, 0.08 * (1 - k)));
        const m2 = vehicleMeshes[v.id];
        const load = m2 && m2.userData.load ? m2.userData.load.children[m2.userData.load.children.length - 1] : null;
        let at = { x: v.x, z: v.z };
        if (load) {
          const wp = load.getWorldPosition(new THREE.Vector3());
          load.parent.remove(load);
          load.position.copy(wp);
          load.scale.setScalar(FORKLIFT_SCALE);
          scene.add(load);
          forkliftPlacedPallets.unshift(load);
          while (forkliftPlacedPallets.length > 6) { const old = forkliftPlacedPallets.pop(); if (old.parent) old.parent.remove(old); }
          at = { x: wp.x, z: wp.z };
        }
        state.workshop = state.workshop || {};
        (state.workshop.pallets = state.workshop.pallets || []).unshift({ what, x: at.x, z: at.z, at: Date.now() });
        if (state.workshop.pallets.length > 6) state.workshop.pallets.length = 6;
        v.flCrate = null;
        v.charge = Math.max(0, forkliftCharge(v) - 12);
        if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 4);
        state.speechBubble = `Fetched the crate of ${what} from the Post Office pad. Battery at ${Math.round(v.charge)}%.`;
        if (state.diaryEntries) state.diaryEntries.unshift({ time: originLabel, location: 'Post Office crate pad', mood: '🏗️ Forklift', text: `Dear Diary, a crate of ${what} was waiting on the Post Office pad. I took the forklift round by the yard, lifted it and set it down in the hangar.` });
        if (v.charge < 30) await forkliftToCharger(v);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
      }
    }

function forkliftChance() {
      const v = theForklift();
      if (!v || forkliftBusy) return 0;
      if (forkliftCharge(v) < 15 && !v.plugged) return 0.3;
      return forkliftPoCrateWaiting() ? 0.5 : 0.04;   // (a crate waiting on the Post Office pad is fetched soon)
    }

function forkliftOnMyOwn() {
      const v = theForklift();
      if (!v) return false;
      if (forkliftCharge(v) < 15 && !v.plugged) return forkliftToCharger(v);
      if (forkliftPoCrateWaiting()) return forkliftFetchPoCrate();
      if (Math.random() < 0.35) return forkliftDeliverUpstairs(Math.random() < 0.5 ? 2 : 3, PALLET_GOODS[Math.floor(Math.random() * PALLET_GOODS.length)]);
      return forkliftMovePallet();
    }

// Asking for one once the Workshop is up and he has heavy things to move
function forkliftWanted() {
      if (theForklift() || typeof addItemRequest !== 'function') return false;
      if (!state.workshop || (state.workshop.jobs || 0) < 3) return false;
      addItemRequest('An electric workshop forklift', 'vehicle', 'Pallets of lumber, glass batch and sheet stock are too heavy to carry by hand around my Workshop.', 'Workshop');
      return true;
    }

// One forklift: the Workshop has one charger and one parking place for it (a second gift of one stays an
// item he owns, not a second truck parked in the overflow, which once put it through the hangar's wall)
if (typeof registerVehicle === 'function') {
  const baseRegisterVehicle = registerVehicle;
  registerVehicle = function (name, ...rest) {
    if (FORKLIFT_RE.test(String(name || '')) && (FORKLIFT_NORTH_RE.test(String(name)) ? theNorthForklift() : theForklift())) return null;
    return baseRegisterVehicle(name, ...rest);
  };
}

// Old saves: a second forklift record goes (the first, the one every job drives, stays with its charge),
// and the forklift at rest stands at its charger, not wherever an overflow slot once put it
function forkliftTidyOnLoad() {
      const all = (state.vehicles || []).filter(v => FORKLIFT_RE.test(v.name || '') && !FORKLIFT_NORTH_RE.test(v.name || ''));
      const keep = all[0] || null;
      const extra = all.slice(1);
      if (extra.length) state.vehicles = state.vehicles.filter(v => !extra.includes(v));
      let moved = false;
      if (keep && FORKLIFT_CHARGER && FORKLIFT_CHARGER.park && Math.hypot(keep.x - FORKLIFT_CHARGER.park.x, keep.z - FORKLIFT_CHARGER.park.z) > 1) {
        Object.assign(keep, { x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z, rotY: Number.isFinite(FORKLIFT_CHARGER.park.rotY) ? FORKLIFT_CHARGER.park.rotY : keep.rotY });
        moved = true;
      }
      if (extra.length || moved) {
        if (extra.length) console.warn('forklift: removed', extra.length, 'duplicate forklift record(s)');
        // What was tidied goes in his diary. A second forklift that really came (two of them among his
        // things) stays his, as a belonging in his things, not a second truck at the one charger; a record
        // with no delivery behind it is only taken off the floor.
        const owned = typeof ownedItemNames === 'function' ? ownedItemNames().filter(n => FORKLIFT_RE.test(n) && !FORKLIFT_NORTH_RE.test(n)).length : 0;
        const bits = [];
        if (extra.length) bits.push(owned >= 2 ? `a second forklift had been parked as well (it was delivered twice); there is one charger, so the spare stays with my things and only one stands at the charger`
          : `a second forklift was showing that never came in the mail; I took it off the floor, nothing of mine is gone`);
        if (moved) bits.push('my forklift was standing away from its charger, so I parked it back in its charging box in the north wing');
        if (state.diaryEntries) state.diaryEntries.unshift({ time: 'In the Workshop', location: 'his Workshop', mood: '🏗️ Tidied the forklift',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, ${bits.join('; and ')}.` });
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      return { removed: extra.length, moved };
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    try {
      forkliftTidyOnLoad();
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      buildForkliftCharger3D(); const v = theForklift(); if (v) forkliftChargerShow(v);
    } catch (e) { console.warn('forklift', e); }
  }, 50);
});

// Take a pallet up to another floor of the Workshop: down the lane, onto the freight elevator, up, and back
async function forkliftDeliverUpstairs(floor = 3, what = 'glass batch') {
      const v = theForklift();
      if (!v || forkliftBusy || typeof goIntoWorkshop !== 'function') return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'learning';
      if (forkliftCharge(v) < 25) { await forkliftToCharger(v, 'The forklift needs charging first'); return 'charging'; }
      forkliftBusy = true;
      // Busy for the whole trip, like forkliftMovePallet, so his life tick doesn't send him off mid-tour
      state.isPracticing = true;
      try {
        v.plugged = false;
        const m = vehicleMeshes[v.id];
        const pallet = palletModel(what);
        if (m && m.userData.load) m.userData.load.add(pallet);
        forkliftMast(v, 0.15, 0.08);
        state.moodEmoji = '🏗️';
        state.moodTitle = `Taking a pallet of ${what} up to floor ${floor} on the forklift`.slice(0, 80);
        renderAllUI();
        const r = await goIntoWorkshop({ vehicle: v, vehicleTour: [floor, 1], stops: [] });
        if (pallet.parent) pallet.parent.remove(pallet);
        v.charge = Math.max(0, forkliftCharge(v) - 15);
        state.speechBubble = `Pallet of ${what} delivered to floor ${floor}. Battery at ${Math.round(v.charge)}%.`;
        if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 4);
        // back to the hangar, and onto the charger if it's getting low
        if (v.charge < 30) await forkliftToCharger(v);
        savePersistentBrainState();
        renderAllUI();
        return Boolean(r);
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
      }
    }

// --- Carrying heavy build parts in the hangar ---------------------------------------------------------
// The parts for a heavy sub-assembly of a plane built in the hangar arrive on a pallet in parking bay 1;
// he drives the forklift from its charger through door 5, picks the pallet up, carries it to the build
// bay, sets it down beside the build and drives back to the charger. Every pose of every leg is worked out
// first and checked: the truck's footprint (body, and the forks or the load on them) against every wall,
// door edge, machine, rack and parked thing on the floor. If any pose hits, he does not drive it.
// Sizes in world units on the Workshop's grid (x forward from the model's origin, which is between the
// drive and steer axles; see FORKLIFT_SCALE for the real truck):
const FL_SIZE = {
  back: -1.025 * FORKLIFT_SCALE,          // the counterweight's back face
  bodyFront: 1.12 * FORKLIFT_SCALE,       // the fork face
  forkTip: 2.2 * FORKLIFT_SCALE,          // the fork tips
  halfW: 0.58 * FORKLIFT_SCALE,           // the tyres' outer faces
  forkHalfW: 0.31 * FORKLIFT_SCALE,       // the forks' outer edges
  load: 1.65 * FORKLIFT_SCALE,            // the middle of a pallet on the forks
  loadHalf: { x: 0.6 * FORKLIFT_SCALE, z: 0.5 * FORKLIFT_SCALE },   // a 1.2 x 1.0 m pallet
  axle: 0.55 * FORKLIFT_SCALE             // the drive axle
};
// Turning: a counterbalance truck steers with its back wheels and turns about a point on the line of the
// drive axle. With the 1.6 m outside turning radius above, measured at the counterweight's outer corner,
// that point is (1.6 * 1.6 = 2.56 units)^2 = (r + halfW)^2 + (axle - back)^2 -> r = 0.12 units (7 cm) from
// the axle's middle; it is taken as on it: he turns about the middle of the drive axle, in 5 degree steps.
const FL_TURN_STEP = 5 * Math.PI / 180;
const FL_SPEED = 1.6;                     // units a second (1 m/s), turning 45 degrees a second
const FL_TURN_SPEED = Math.PI / 4;
const FORKLIFT_PART_LB = 30;
// "are" for a plural load ("the gearbox parts"), "is" for one thing or a mass noun ("the plywood sheet stock")
function flAre(what) { return /[^s]s$/i.test(String(what || '').trim()) ? 'are' : 'is'; }
// Jeremiah's margin rule (layout 1): no pose of the truck, its forks or its load comes within 0.31 m
// (0.5 units) of a wall, door jamb, machine, rack or anything parked
const FL_MARGIN = 0.5;              // a sub-assembly at least this heavy (a 38 lb go-kart engine, a 98 lb plane engine) comes on a pallet

function flFwd(ry) { return { x: Math.cos(ry), z: -Math.sin(ry) }; }
function flSide(ry) { return { x: Math.sin(ry), z: Math.cos(ry) }; }
function flAxle(p) { const f = flFwd(p.ry); return { x: p.x + f.x * FL_SIZE.axle, z: p.z + f.z * FL_SIZE.axle }; }
function flFromAxle(a, ry) { const f = flFwd(ry); return { x: a.x - f.x * FL_SIZE.axle, z: a.z - f.z * FL_SIZE.axle, ry }; }

// Is a point on the Workshop's grid on a floor he can drive on (inside the shop, the wing or the hangar,
// or in door 4 or door 5)?
let flFloorRects = null;
function flOnFloor(p) {
      if (!flFloorRects) {
        // the same areas as workshopAreaAt (inside the walls), and the two doorways
        const S = WORKSHOP_SITE, b = wsWingBounds(), h = wsHangarLocal(), hd = WS_WING.doors.hangar, sd = WS_WING.doors.shop;
        flFloorRects = [[-WS_IN.x, WS_IN.x, -WS_IN.z, WS_IN.z], [b.x0 + 0.15, b.x1 - 0.15, b.z0 + 0.15, b.z1 - 0.15], [h.x0 + 0.3, h.x1 - 0.3, h.z0 + 0.3, h.z1 - 0.3],
          [h.x1 - 0.5, b.x0 + 0.5, hd.z - hd.w / 2 + 0.1, hd.z + hd.w / 2 - 0.1], [sd.x - sd.w / 2 + 0.1, sd.x + sd.w / 2 - 0.1, -S.d / 2 - 0.6, -S.d / 2 + 0.6],
          // the hangar's big front door and the apron outside it
          [h.doorX - h.doorW / 2 + 0.3, h.doorX + h.doorW / 2 - 0.3, h.z1 - 0.6, h.z1 + 8.0],
          // (layout 1) the hangar's rear door onto the forklift road, and the road behind it
          ...(WORKSHOP_HANGAR.rearDoor ? [[h.doorX + WORKSHOP_HANGAR.rearDoor.x - WORKSHOP_HANGAR.rearDoor.w / 2 + 0.1, h.doorX + WORKSHOP_HANGAR.rearDoor.x + WORKSHOP_HANGAR.rearDoor.w / 2 - 0.1, h.z0 - 1.0, h.z0 + 0.6]] : []),
          // (behind the hangar up to its back wall line less 0.5; east of the hangar only up to the wing's back wall
          // less FL_MARGIN: run on to the hangar's line, it lay over the wing's back and west walls and joined the
          // wing's floor, and a planned run went through the wall, BUG-66)
          ...(WORKSHOP_LAND.road ? [[WORKSHOP_LAND.road.minX - S.x, Math.min(WORKSHOP_LAND.road.maxX - S.x, h.x1), WORKSHOP_LAND.road.minZ - S.z, h.z0 - 0.5],
            ...(WORKSHOP_LAND.road.maxX - S.x > h.x1 ? [[h.x1, WORKSHOP_LAND.road.maxX - S.x, WORKSHOP_LAND.road.minZ - S.z, Math.min(h.z0, b.z0) - FL_MARGIN]] : [])] : []),
          // door 1 (the vehicle door at the front, onto the freight elevator) and the lane just outside it
          [WS_DOORS.vehicle.x - WS_DOORS.vehicle.w / 2 + 0.1, WS_DOORS.vehicle.x + WS_DOORS.vehicle.w / 2 - 0.1, S.d / 2 - 0.6, S.d / 2 + 8.0]];
      }
      return flFloorRects.some(r => p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3]);
    }

// The planner's speed (a pose is checked hundreds of thousands of times on a long leg). The floor is cut into
// cells FL_CELL across; a cell is clear when a disk round it (its half diagonal) is wholly on the floor and
// at least the margin off every obstacle near it. A sample of a pose that falls in a clear cell needs no
// floor test or probe, and a pose whose whole box (with the margin where it counts) is on clear cells needs
// no samples at all: distances are true distances, so the answer is the same, only sooner. The cells are
// worked out a tile (FL_TILE x FL_TILE cells) at a time, the first time the planner reaches it, each tile
// with a summed table of the cells that are not clear (so a box is counted at once).
const FL_CELL = 0.2, FL_TILE = 32;
function flCells(x0, z0, x1, z1, clearAt) {
      return { x0, z0, nx: Math.ceil((x1 - x0) / FL_CELL), nz: Math.ceil((z1 - z0) / FL_CELL), tiles: new Map(), clearAt };
    }
function flTile(cells, ti, tj) {
      const key = ti * 65536 + tj;
      let t = cells.tiles.get(key);
      if (!t) {
        const T = FL_TILE, ok = new Uint8Array(T * T), bad = new Int32Array((T + 1) * (T + 1));
        for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) {
          const i = ti * T + a, j = tj * T + b;
          ok[a * T + b] = i < cells.nx && j < cells.nz && cells.clearAt(cells.x0 + (i + 0.5) * FL_CELL, cells.z0 + (j + 0.5) * FL_CELL, FL_CELL * Math.SQRT1_2) ? 1 : 0;
          bad[(a + 1) * (T + 1) + b + 1] = 1 - ok[a * T + b] + bad[a * (T + 1) + b + 1] + bad[(a + 1) * (T + 1) + b] - bad[a * (T + 1) + b];
        }
        t = { ok, bad };
        cells.tiles.set(key, t);
      }
      return t;
    }
// (is the cell a point is in clear)
function flCellOk(cells, x, z) {
      const i = Math.floor((x - cells.x0) / FL_CELL), j = Math.floor((z - cells.z0) / FL_CELL);
      if (i < 0 || j < 0 || i >= cells.nx || j >= cells.nz) return false;
      return flTile(cells, Math.floor(i / FL_TILE), Math.floor(j / FL_TILE)).ok[(i % FL_TILE) * FL_TILE + j % FL_TILE] === 1;
    }
// Is the box round a truck's rectangle (u0..u1 along it, hw each side, at x, z heading f; sd its side) all
// on clear cells?
function flHullOnCells(cells, x, z, f, sd, u0, u1, hw) {
      if (!cells) return false;
      let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
      for (const u of [u0, u1]) for (const v of [-hw, hw]) {
        const px = x + f.x * u + sd.x * v, pz = z + f.z * u + sd.z * v;
        ax = Math.min(ax, px); bx = Math.max(bx, px); az = Math.min(az, pz); bz = Math.max(bz, pz);
      }
      const i0 = Math.floor((ax - cells.x0) / FL_CELL), i1 = Math.floor((bx - cells.x0) / FL_CELL) + 1;
      const j0 = Math.floor((az - cells.z0) / FL_CELL), j1 = Math.floor((bz - cells.z0) / FL_CELL) + 1;
      if (i0 < 0 || j0 < 0 || i1 > cells.nx || j1 > cells.nz) return false;
      const T = FL_TILE, W = T + 1;
      for (let ti = Math.floor(i0 / T); ti <= Math.floor((i1 - 1) / T); ti++) for (let tj = Math.floor(j0 / T); tj <= Math.floor((j1 - 1) / T); tj++) {
        const b = flTile(cells, ti, tj).bad;
        const a0 = Math.max(i0, ti * T) - ti * T, a1 = Math.min(i1, ti * T + T) - ti * T, b0 = Math.max(j0, tj * T) - tj * T, b1 = Math.min(j1, tj * T + T) - tj * T;
        if (b[a1 * W + b1] - b[a0 * W + b1] - b[a1 * W + b0] + b[a0 * W + b0] !== 0) return false;
      }
      return true;
    }
// The Workshop's own floor (its areas, flOnFloor), in the Workshop's frame (made again if the areas change)
let flFloorCells = null;
function flFloorCellsGet() {
      flOnFloor({ x: 1e9, z: 1e9 });
      if (flFloorCells && flFloorCells.rects === flFloorRects) return flFloorCells;
      const R = flFloorRects;
      flFloorCells = flCells(Math.min(...R.map(q => q[0])), Math.min(...R.map(q => q[2])), Math.max(...R.map(q => q[1])), Math.max(...R.map(q => q[3])),
        (cx, cz, r) => R.some(q => cx - r > q[0] && cx + r < q[1] && cz - r > q[2] && cz + r < q[3]));
      flFloorCells.rects = R;
      return flFloorCells;
    }
// A floor outside or upstairs (a floor test with a box and a disk test: the paved ground, flPaved; an upper
// floor, northFloorOn) against an obstacle list (flWorldPrep), kept with the list
function flClearCells(prep, onFloor) {
      const memo = prep.cells || (prep.cells = new Map());
      if (!memo.has(onFloor)) {
        const bx = onFloor.box;
        memo.set(onFloor, bx ? flCells(bx.x0, bx.z0, bx.x1, bx.z1, (cx, cz, r) => onFloor.disk(cx, cz, r) && prep.near(cx, cz).every(o => obstacleProbe(o, cx, cz).d >= r + FL_MARGIN)) : null);
      }
      return memo.get(onFloor);
    }

// Obstacles bucketed on a 2-unit grid, so a pose only looks at the ones within its reach
function flPrep(circles) {
      if (circles.__near) return circles;
      const B = 2, buckets = new Map(), reach = 4.2;   // (the fork tips or the load, plus the margin)
      circles.forEach(c => {
        const r = c.r + reach;
        for (let i = Math.floor((c.x - r) / B); i <= Math.floor((c.x + r) / B); i++) for (let j = Math.floor((c.z - r) / B); j <= Math.floor((c.z + r) / B); j++) {
          const k = i * 100003 + j;
          if (!buckets.has(k)) buckets.set(k, []);
          buckets.get(k).push(c);
        }
      });
      const out = circles.slice();
      out.__near = q => buckets.get(Math.floor(q.x / B) * 100003 + Math.floor(q.z / B)) || [];
      return out;
    }

// What a pose of the truck hits: null when clear, else a few words saying what
function forkliftPoseHit(q, circles, loaded) {
      const f = flFwd(q.ry), sd = flSide(q.ry);
      const rects = [[FL_SIZE.back, FL_SIZE.bodyFront, FL_SIZE.halfW], [FL_SIZE.bodyFront, FL_SIZE.forkTip, FL_SIZE.forkHalfW]];
      if (loaded) rects.push(...flLoadedRects());
      for (const c of (circles.__near ? circles.__near(q) : circles)) {
        const dx = c.x - q.x, dz = c.z - q.z, u = dx * f.x + dz * f.z, v = dx * sd.x + dz * sd.z;
        for (const [u0, u1, hw] of rects) {
          const cu = Math.max(u0, Math.min(u1, u)), cv = Math.max(-hw, Math.min(hw, v));
          if (Math.hypot(u - cu, v - cv) < c.r + FL_MARGIN - 1e-6) return `${c.contents ? (c.what || 'something parked') : 'a wall or a machine'} at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`;
        }
      }
      const M = FL_MARGIN, fc = flFloorCellsGet();
      const hwAll = Math.max(...rects.map(r => r[2])) + M, uLo = Math.min(...rects.map(r => r[0])) - M, uHi = Math.max(...rects.map(r => r[1])) + M;
      if (!flHullOnCells(fc, q.x, q.z, f, sd, uLo, uHi, hwAll)) for (const [r0, r1, rh] of rects) {
        const u0 = r0 - M, u1 = r1 + M, hw = rh + M;
        for (let u = u0; u <= u1 + 1e-6; u += Math.max(0.05, Math.min(0.35, u1 - u0))) for (let v = -hw; v <= hw + 1e-6; v += Math.max(0.05, Math.min(0.35, hw))) {
          const p = { x: q.x + f.x * u + sd.x * v, z: q.z + f.z * u + sd.z * v };
          if (!flOnFloor(p)) return `the wall at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`;
        }
      }
      return null;
    }

// The poses of one leg, forwards from `from` to `to` (both { x, z, ry } of the origin): the drive axle's
// middle follows a route round the obstacles (kept a truck's half width and a little more off them), turns
// on the spot about it at each bend, forwards or backing, and comes in forks first, straight, on the last
// 2.2 units. { poses } or { fail }.
// The manoeuvre planner. The truck's drive-axle middle moves on a 0.25-unit grid, heading along one of
// the four axes (the Workshop's aisles and doors are square to them): one step forwards or back along its
// heading, or a quarter turn on the spot (in 5 degree steps; see FL_TURN_STEP). A step or a turn is only
// taken when every pose of it is clear (forkliftPoseHit), so it reverses out of tight spots and turns only
// where the whole swing of the counterweight and the forks is free. Shortest by time (A*). { poses } or { fail }.
const FL_GRID = 0.25;
const FL_DIRS = [[1, 0], [0, -1], [-1, 0], [0, 1]];   // heading h: ry = h * 90 degrees
function flHeading(ry) { return ((Math.round(ry / (Math.PI / 2)) % 4) + 4) % 4; }
async function forkliftLeg(site, from, to, circles, loaded, hitFn = null) {
      circles = flPrep(circles);
      const hitAt = hitFn || (q => forkliftPoseHit(q, circles, loaded));
      const a0 = flAxle(from), a1 = flAxle(to), h0 = flHeading(from.ry), h1 = flHeading(to.ry);
      if (Math.abs(Math.atan2(Math.sin(from.ry - h0 * Math.PI / 2), Math.cos(from.ry - h0 * Math.PI / 2))) > 0.01 || Math.abs(Math.atan2(Math.sin(to.ry - h1 * Math.PI / 2), Math.cos(to.ry - h1 * Math.PI / 2))) > 0.01) return { fail: 'not square to the aisles' };
      const G = FL_GRID, i0 = Math.round(a0.x / G), j0 = Math.round(a0.z / G), i1 = Math.round(a1.x / G), j1 = Math.round(a1.z / G);
      if (Math.hypot(i0 * G - a0.x, j0 * G - a0.z) > 0.02 || Math.hypot(i1 * G - a1.x, j1 * G - a1.z) > 0.02) return { fail: 'not on the grid' };
      const pose = (i, j, ry) => flFromAxle({ x: i * G, z: j * G }, ry);
      // (a state's key: i, j and the heading in one number)
      const key = (i, j, h) => ((i + 32768) * 65536 + (j + 32768)) * 4 + h;
      const unkey = k => { const h = k % 4, r = (k - h) / 4; return [Math.floor(r / 65536) - 32768, r % 65536 - 32768, h]; };
      // (kept with the hit check, so the way back over the same ground does not check every pose again)
      const memo = hitAt.legMemo || (hitAt.legMemo = { clear: new Map(), sweep: new Map() });
      const clearMemo = memo.clear;
      const clear = (i, j, h) => {
        const k = key(i, j, h);
        if (!clearMemo.has(k)) clearMemo.set(k, !hitAt(pose(i, j, h * Math.PI / 2)));
        return clearMemo.get(k);
      };
      // (the swing between heading s and s + 1: a left turn from s and a right turn from s + 1 sweep the same
      // poses, so it is checked once for both)
      const sweepMemo = memo.sweep;
      const sweepClear = (i, j, s) => {
        const k = key(i, j, s);
        if (!sweepMemo.has(k)) {
          let ok = true;
          for (let a = FL_TURN_STEP; a < Math.PI / 2 - 1e-6 && ok; a += FL_TURN_STEP) ok = !hitAt(pose(i, j, s * Math.PI / 2 + a));
          sweepMemo.set(k, ok);
        }
        return sweepMemo.get(k);
      };
      const turnClear = (i, j, h, d) => sweepClear(i, j, d > 0 ? h : (h + 3) % 4) && clear(i, j, (h + d + 4) % 4);
      if (!clear(i0, j0, h0)) return { fail: `where it stands: ${hitAt(from)}` };
      if (!clear(i1, j1, h1)) return { fail: `at the end: ${hitAt(to)}` };
      const step = G / FL_SPEED, back = step * 1.3, turnT = (Math.PI / 2) / FL_TURN_SPEED;
      const goal = key(i1, j1, h1);
      // (a binary heap on the estimated total time)
      const heap = [];
      const hpush = e => { heap.push(e); let c = heap.length - 1; while (c) { const pa = (c - 1) >> 1; if (heap[pa][0] <= heap[c][0]) break; [heap[pa], heap[c]] = [heap[c], heap[pa]]; c = pa; } };
      const hpop = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          let c = 0;
          for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; }
        }
        return top;
      };
      // (the estimate of the time still to go, never more than it can be: it moves only along the aisles, so
      // at least the grid distance; and only a quarter turn changes its heading, so at least the turns to the
      // goal's heading, or two when it must move across its heading and end on the same axis)
      const est = (i, j, h) => {
        const d = Math.abs(h - h1) % 4, turns = d === 2 ? 2 : d ? 1 : ((h % 2 ? i !== i1 : j !== j1) ? 2 : 0);
        return (Math.abs(i1 - i) + Math.abs(j1 - j)) * step + turns * turnT;
      };
      hpush([est(i0, j0, h0), 0, i0, j0, h0]);
      const best = new Map([[key(i0, j0, h0), 0]]), prev = new Map();
      let found = false, n = 0;
      while (heap.length && n++ < 400000) {
        // (a long search gives the page its frames back now and then)
        if (n % 2000 === 0) await new Promise(r => setTimeout(r, 0));
        const [, g, i, j, h] = hpop();
        const k = key(i, j, h);
        if (g > best.get(k)) continue;
        if (k === goal) { found = true; break; }
        const [dx, dz] = FL_DIRS[h];
        const nexts = [[i + dx, j + dz, h, step, 'f'], [i - dx, j - dz, h, back, 'b']];
        [1, -1].forEach(d => nexts.push([i, j, (h + d + 4) % 4, turnT, d > 0 ? 'l' : 'r']));
        for (const [ni, nj, nh, c, how] of nexts) {
          // (the way there first: a swing's 17 poses are only checked when the turn would be a shorter way)
          const nk = key(ni, nj, nh), ng = g + c;
          if (best.has(nk) && best.get(nk) <= ng) continue;
          if (!(how === 'f' || how === 'b' ? clear(ni, nj, nh) : turnClear(i, j, h, how === 'l' ? 1 : -1))) continue;
          best.set(nk, ng); prev.set(nk, [k, how]);
          hpush([ng + est(ni, nj, nh), ng, ni, nj, nh]);
        }
      }
      if (!found) return { fail: 'no way through wide enough for the forklift to drive and turn' };
      const chain = [];
      for (let k = goal; k !== key(i0, j0, h0); k = prev.get(k)[0]) chain.unshift([k, prev.get(k)[1]]);
      const poses = [from];
      let [ci, cj, ch] = [i0, j0, h0];
      for (const [k, how] of chain) {
        const [ni, nj, nh] = unkey(k);
        if (how === 'l' || how === 'r') {
          const d = how === 'l' ? 1 : -1;
          for (let a = FL_TURN_STEP; a < Math.PI / 2 + 1e-6; a += FL_TURN_STEP) poses.push(pose(ci, cj, ch * Math.PI / 2 + d * Math.min(a, Math.PI / 2)));
          // (the heading carries on from where it was, so a turn never spins the long way round)
          poses[poses.length - 1].ry = ch * Math.PI / 2 + d * Math.PI / 2;
        } else poses.push({ ...pose(ni, nj, 0), ...flFromAxle({ x: ni * G, z: nj * G }, poses[poses.length - 1].ry) });
        [ci, cj, ch] = [ni, nj, nh];
      }
      poses[poses.length - 1] = { ...to, ry: poses[poses.length - 1].ry };
      return { poses };
    }

// Put an axle position on the planner's grid
function flSnap(p, ry) {
      const a = flAxle({ ...p, ry });
      return flFromAxle({ x: Math.round(a.x / FL_GRID) * FL_GRID, z: Math.round(a.z / FL_GRID) * FL_GRID }, ry);
    }

// Straight back by `dist` from pose p
function forkliftBackOut(p, dist, circles, loaded, hitFn = null) {
      circles = flPrep(circles);
      const f = flFwd(p.ry), poses = [], n = Math.ceil(dist / 0.25);
      for (let i = 0; i <= n; i++) poses.push({ x: p.x - f.x * dist * i / n, z: p.z - f.z * dist * i / n, ry: p.ry });
      for (const q of poses) { const hit = hitFn ? hitFn(q) : forkliftPoseHit(q, circles, loaded); if (hit) return { fail: hit, poses }; }
      return { poses };
    }

// Where the parts pallet is picked up: in parking bay 1 (where deliveries for the hangar are set down);
// and where it goes: beside the build (outside its
// footprint box), facing it. Each is the pallet's middle and the heading the forks point.
function forkliftPartsSpots(p) {
      const S = WORKSHOP_SITE, park = workshopHangarBays('parking')[0];
      // (forks pointing south first: the bay is against the hangar's front wall, so coming in from the north
      // is the way with room to line up)
      const sources = [-Math.PI / 2, Math.PI, 0].map(ry => ({ x: park.x - S.x, z: park.z - S.z, ry, where: 'parking bay 1' }));
      let box = null;
      const m = typeof assemblyMeshes !== 'undefined' && assemblyMeshes[p.id];
      if (m && typeof THREE !== 'undefined' && THREE.Box3) { try { box = new THREE.Box3().setFromObject(m); } catch (e) { box = null; } }
      const site = p.site || {};
      const b = box && box.min && Number.isFinite(box.min.x) && Number.isFinite(box.max.x) ? { x0: box.min.x - S.x, x1: box.max.x - S.x, z0: box.min.z - S.z, z1: box.max.z - S.z }
        : { x0: site.x - S.x - 1, x1: site.x - S.x + 1, z0: site.z - S.z - 1, z1: site.z - S.z + 1 };
      const gap = FL_SIZE.loadHalf.x + 0.6 + FL_MARGIN, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, drops = [];
      // the side toward door 5 first (east), then the door side (south), then the west side
      [0, -2, 2].forEach(o => drops.push({ x: b.x1 + gap, z: cz + o, ry: Math.PI }));
      [0, -2, 2].forEach(o => drops.push({ x: cx + o, z: b.z1 + gap, ry: Math.PI / 2 }));
      [0, 2].forEach(o => drops.push({ x: b.x0 - gap, z: cz + o, ry: 0 }));
      return { sources, drops };
    }

// The truck pose (on the planner's grid) that puts the middle of the forks' load at spot, heading ry
function flPoseForLoad(spot, ry) {
      const f = flFwd(ry);
      return flSnap({ x: spot.x - f.x * FL_SIZE.load, z: spot.z - f.z * FL_SIZE.load }, ry);
    }
function flLoadAt(pose) { const f = flFwd(pose.ry); return { x: pose.x + f.x * FL_SIZE.load, z: pose.z + f.z * FL_SIZE.load }; }

// The whole run planned: legs [{ kind: 'drive' | 'back' | 'lift' | 'lower', poses, loaded }]; or { fail }
async function forkliftPartsPlan(site, v, p) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      // (it sets off square to the aisles, on the grid: at its charger it already is)
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = wsObstacles(1);
      const { sources, drops } = forkliftPartsSpots(p);
      let why = 'no source';
      const tried = [];
      for (const src of sources) {
        const pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
        const palletCircle = { x: stage.x, z: stage.z, r: FL_SIZE.loadHalf.x };
        if (src.where === 'parking bay 1' && base.some(c => Math.hypot(c.x - stage.x, c.z - stage.z) < c.r + palletCircle.r)) { why = 'parking bay 1 is not clear'; continue; }
        const toPick = await forkliftLeg(site, start, pick, base, false);
        if (toPick.fail) { why = `to ${src.where}: ${toPick.fail}`; tried.push(why); continue; }
        const out1 = forkliftBackOut(pick, 2.0, base, true);
        if (out1.fail) { why = `backing out of ${src.where}: ${out1.fail}`; tried.push(why); continue; }
        const afterPick = out1.poses[out1.poses.length - 1];
        for (const d of drops) {
          const drop = flPoseForLoad(d, d.ry), at = flLoadAt(drop);
          const dropCircle = { x: at.x, z: at.z, r: FL_SIZE.loadHalf.x, contents: true };
          if (base.some(c => Math.hypot(c.x - at.x, c.z - at.z) < c.r + dropCircle.r) || !flOnFloor(at)) { tried.push(`drop (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) not clear`); continue; }
          const toDrop = await forkliftLeg(site, afterPick, drop, base, true);
          if (toDrop.fail) { why = `to the build: ${toDrop.fail}`; tried.push(why); continue; }
          const withDrop = [...base, dropCircle];
          // (backing off, the forks slide out from under the pallet: checked against everything else)
          const out2 = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, base, false);   // (the fork tips clear of the set-down pallet by the margin)
          if (out2.fail) { tried.push(`backing off the drop: ${out2.fail}`); continue; }
          const home = await forkliftLeg(site, out2.poses[out2.poses.length - 1], start, withDrop, false);
          if (home.fail) { why = `back to the charger: ${home.fail}`; tried.push(why); continue; }
          return { start, here, stage, from: src.where, drop: at, legs: [
            { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: `To the parts pallet in ${src.where}` },
            { kind: 'lift', high: src.where === 'the pallet racking' },
            { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the pallet' },
            { kind: 'drive', poses: toDrop.poses, loaded: true, say: 'Carrying the parts to the build bay' },
            { kind: 'lower' },
            { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the pallet' },
            { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger' }
          ] };
        }
      }
      return { fail: why, tried };
    }

// Drive a list of poses (the vehicle mesh on the Workshop's grid), Kelo-1 in the seat
async function forkliftDrivePoses(v, poses, outside = false, floorY = null) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      if (!mesh || poses.length < 2) return;
      // time per step: by distance, or by angle when it turns on the spot
      const t = [0];
      for (let i = 1; i < poses.length; i++) {
        const a = poses[i - 1], b = poses[i];
        t.push(t[i - 1] + Math.max(Math.hypot(b.x - a.x, b.z - a.z) / FL_SPEED, Math.abs(Math.atan2(Math.sin(b.ry - a.ry), Math.cos(b.ry - a.ry))) / FL_TURN_SPEED) * 1000);
      }
      const total = t[t.length - 1];
      indoorTrip.pose = () => wsDrivePose();
      const route = typeof wsDoorRouteSet === 'function' ? wsDoorRouteSet(mesh, poses.map(p => ({ x: S.x + p.x, z: S.z + p.z }))) : null;
      if (route) await wsDoorDriveWait(route);
      let i = 0;
      await wsAnimate(total, k => {
        const now = k * total;
        while (i < t.length - 2 && t[i + 1] < now) i++;
        const a = poses[i], b = poses[i + 1], u = Math.max(0, Math.min(1, (now - t[i]) / Math.max(1, t[i + 1] - t[i])));
        const d = Math.atan2(Math.sin(b.ry - a.ry), Math.cos(b.ry - a.ry));
        mesh.position.x = S.x + a.x + (b.x - a.x) * u;
        mesh.position.z = S.z + a.z + (b.z - a.z) * u;
        // (outside: on the ground; in the big hangar on its floor slab)
        // (on an upper floor of the north building, or on the lift car there: that floor's top)
        if (Number.isFinite(floorY)) mesh.position.y = floorY;
        else if (outside) {
          const wx = mesh.position.x, wz = mesh.position.z, H = typeof NORTH_HANGAR !== 'undefined' ? NORTH_HANGAR : null;
          const inNorth = H && Math.abs(wx - H.x) < H.w / 2 && Math.abs(wz - H.z) < H.d / 2;
          // (a leg that starts or ends inside the Workshop, through the hangar's rear door: on its floor there)
          // (on the apron, its threshold and the forklift road: on the slab's top, which stands above the ground)
          const slab = typeof inNorthBuilding === 'function' && inNorthBuilding(wx, wz) ? WORKSHOP_PAD_Y + NORTH_BUILDING.floors[0]
            : typeof workshopSlabTopAt === 'function' ? workshopSlabTopAt(wx, wz) : null;
          mesh.position.y = inNorth ? WORKSHOP_PAD_Y + 0.12 : typeof workshopAreaAt === 'function' && workshopAreaAt(wx, wz) ? wsGroup.position.y + WS_F1
            : slab !== null ? Math.max(slab, getIslandGroundHeight(wx, wz)) : getIslandGroundHeight(wx, wz);
        } else mesh.position.y = wsGroup.position.y + WS_F1;
        mesh.rotation.y = a.ry + d * u;
        workshopTrip.vehicleAt = { x: mesh.position.x - S.x, z: mesh.position.z - S.z };
        workshopTrip.forkliftPose = { x: workshopTrip.vehicleAt.x, z: workshopTrip.vehicleAt.z, ry: mesh.rotation.y };
        wsHoldVehicle(mesh);
        wsSeatKelo(mesh);
      }, typeof wsDoorDriveGate === 'function' ? wsDoorDriveGate(mesh) : null).finally(() => { if (route) wsDoorRouteEnd(route); });
    }

// The parts pallet for a sub-assembly, waiting in parking bay 1
let forkliftPartsPallet = null;

// Carry the parts for a heavy sub-assembly of a hangar build with the forklift. true when they were
// carried; false (he says why) when the forklift isn't there, isn't ready, or the way isn't clear.
// (opts.what: the load's words instead of "<sub> parts"; opts.before: stops walked first, as in goIntoWorkshop)
async function forkliftCarryBuildParts(p, sub, planFn = forkliftPartsPlan, opts = {}) {
      const v = theForklift();
      if (!v || forkliftBusy || typeof goIntoWorkshop !== 'function' || typeof vehicleMeshes === 'undefined' || !vehicleMeshes[v.id]) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return false;
      if (forkliftCharge(v) < 15) { state.speechBubble = opts.what ? `The forklift battery is low (${Math.round(forkliftCharge(v))}%), so the ${opts.what} ${flAre(opts.what) === 'are' ? 'wait' : 'waits'} until it has charged.` : 'The forklift battery is low, so I carry these by hand this time.'; return false; }
      const what = opts.what || `${String(sub.name || 'build').toLowerCase()} parts`;
      forkliftBusy = true;
      try {
        const S = WORKSHOP_SITE, mesh = vehicleMeshes[v.id];
        const board = boardingSpot(v);
        const res = await goIntoWorkshop({ title: opts.title || `Fetching the ${what} with the forklift`, endInside: true, stops: [...(opts.before || []), { stand: { x: board.x - S.x, z: board.z - S.z }, floor: 1, act: async ctx => {
          workshopTrip.vehicle = v;
          try {
            ctx.say('Forklift: working out the way', `Working out a clear way for the forklift with the ${what}.`);
            const plan = await planFn(ctx.site, v, p);
            workshopTrip.forkliftPlan = plan;
            if (plan.fail) {
              ctx.say('The forklift does not fit that way', `I can't get the forklift through with the ${what}: ${plan.fail}. ${opts.failSay || "I'll carry them by hand."}`);
              return false;
            }
            await forkliftRunPlan(v, plan, p, what, ctx.say);
            return true;
          } finally {
            workshopTrip.vehicle = null;
            workshopTrip.vehPose = null;
            workshopTrip.forkliftLeg = null;
            indoorTrip.pose = null;
            const b2 = boardingSpot(v);
            indoorTrip.pos = { x: b2.x, y: wsGroup.position.y + WS_F1, z: b2.z };
            if (typeof renderVehicles3D === 'function') renderVehicles3D();
          }
        } }] });
        savePersistentBrainState();
        return Array.isArray(res) && res.length > 0 && res[res.length - 1] === true && res.every(r => r !== false);
      } finally {
        forkliftBusy = false;
      }
    }

// The parts, on a pallet in parking bay 1 (on the floor) or on the racking's beam. A pallet he has just loaded
// there himself (flWaitingPallet) is the one lifted when it stands where this plan picks it up; otherwise
// it is put where the plan has it waiting.
function flStagePallet(plan, what) {
      // (the caller's own pallet where it stands: forkliftPalletPickPlan opts.pallet)
      if (plan.pallet) { if (plan.sheet) flPalletSheet(plan.pallet, flSheetSpec(plan.sheet)); workshopTrip.forkliftPallet = plan.pallet; return plan.pallet; }
      const old = forkliftPartsPallet, w = old && old.parent === scene && old.userData.waitingAt;
      if (w && plan.from !== 'the pallet racking' && Math.hypot(w.x - plan.stage.x, w.z - plan.stage.z) < 0.01) {
        delete old.userData.waitingAt;
        workshopTrip.forkliftPallet = old;
        return old;
      }
      if (old && old.parent) old.parent.remove(old);
      const high = plan.from === 'the pallet racking';
      const pallet = palletModel(what, plan.sheet ? { sheet: plan.sheet } : {});
      pallet.scale.setScalar(FORKLIFT_SCALE);
      pallet.userData.isPallet = true;
      pallet.position.set(WORKSHOP_SITE.x + plan.stage.x, (plan.floorY !== undefined ? plan.floorY : wsGroup.position.y + WS_F1) + (high ? FORKLIFT_RACK_Y + 0.06 - WS_F1 : 0), WORKSHOP_SITE.z + plan.stage.z);
      pallet.rotation.y = Number.isFinite(plan.stageRy) ? plan.stageRy : plan.legs[0].poses[plan.legs[0].poses.length - 1].ry;
      scene.add(pallet);
      forkliftPartsPallet = pallet;
      workshopTrip.forkliftPallet = pallet;
      return pallet;
    }
// The pallet in hangar parking bay 1 that he puts heavy stock on for the forklift (forkliftSupplyDelivery),
// drawn from that moment where the north-building run picks it up (its first source)
function flWaitingPallet(what, sheet = null) {
      if (typeof palletModel !== 'function' || typeof scene === 'undefined' || !scene || typeof wsGroup === 'undefined' || !wsGroup) return null;
      const src = forkliftPartsSpots({ id: 'north-delivery', site: {} }).sources[0];
      if (!src) return null;
      const pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
      const old = forkliftPartsPallet;
      if (old && old.parent === scene && old.userData.waitingAt && Math.hypot(old.userData.waitingAt.x - stage.x, old.userData.waitingAt.z - stage.z) < 0.01) {
        // (the sheet goes onto it now, as he loads it: setDown in flSupplyDeliveryRun)
        if (sheet) flPalletSheet(old, flSheetSpec(sheet));
        return old;
      }
      if (old && old.parent) old.parent.remove(old);
      const pallet = palletModel(what, sheet ? { sheet } : {});
      pallet.scale.setScalar(FORKLIFT_SCALE);
      pallet.userData.isPallet = true;
      pallet.userData.waitingAt = { x: stage.x, z: stage.z };
      pallet.position.set(WORKSHOP_SITE.x + stage.x, wsGroup.position.y + WS_F1, WORKSHOP_SITE.z + stage.z);
      pallet.rotation.y = pick.ry;
      scene.add(pallet);
      forkliftPartsPallet = pallet;
      return pallet;
    }

// Drive a planned run (forkliftPartsPlan, forkliftHaulPlan, forkliftNorthPlan): the parts pallet put where
// it waits, each leg driven, the pallet picked up and set down, the battery and the diary
async function forkliftRunPlan(v, plan, p, what, say0) {
      // (what he says and writes names the skid for a load that travels on one: flSkidLoad)
      const say = (...a) => say0(...a.map(t => flCarrierWords(what, t)));
      const high = plan.from === 'the pallet racking';
      const pallet = flStagePallet(plan, what);
      v.plugged = false;
      forkliftChargerShow(v, plan.charger || forkliftChargerGroup);
      say(`Forklift: fetching the ${what}`, `The ${what} ${flAre(what)} on a pallet in ${plan.from}. Beacon on, forks low.`);
      const H = high ? FORKLIFT_PICK_H : 0.25;
      for (const leg of plan.legs) {
        if (leg.kind === 'drive' || leg.kind === 'back') {
          say(`Forklift: ${leg.say.toLowerCase()}`);
          workshopTrip.forkliftLeg = leg;
          // (window.__wsHold = 'forklift' holds the loaded drive half way, for a picture)
          // (window.__wsHold = 'forklift:haul road' holds the loaded leg whose words include 'haul road')
          const want = String(window.__wsHold || ''), which = want.split(':')[1];
          const holdHere = leg.loaded && leg.kind === 'drive' && /forklift/i.test(want) && (!which || leg.say.toLowerCase().includes(which.toLowerCase()));
          const half = holdHere ? Math.floor(leg.poses.length / 2) : leg.poses.length;
          await forkliftDrivePoses(v, leg.poses.slice(0, half + 1), leg.outside, leg.y);
          if (holdHere) {
            window.__wsHeld = 'forklift';
            const t0 = Date.now();
            while (window.__wsHold && /forklift/i.test(window.__wsHold) && Date.now() - t0 < 600000) await tripPause(100);
            window.__wsHeld = null;
            await forkliftDrivePoses(v, leg.poses.slice(half), leg.outside, leg.y);
          }
        } else if (leg.kind === 'ride') {
          // the north building's freight lift: called to his floor (empty), or up or down with the truck on it
          say(`Forklift: ${leg.say.toLowerCase()}`);
          const m = vehicleMeshes[v.id];
          if (typeof wnSetDecksFor === 'function') wnSetDecksFor(leg.to > 1 ? Math.max(leg.from || 1, leg.to) : null);
          await wnCabTo(leg.to, leg.carry && m ? y => { m.position.y = y; wsHoldVehicle(m); wsSeatKelo(m); } : null);
          if (typeof wnSetDecksFor === 'function') wnSetDecksFor(leg.carry && leg.to > 1 ? leg.to : null);
        } else if (leg.kind === 'lift') {
          say(leg.say ? `Forklift: ${leg.say.toLowerCase()}` : `Forklift: picking up the ${what}`);
          const m = vehicleMeshes[v.id];
          // (a pallet that was standing there, in his records: it is on the forks now)
          if (leg.take && Array.isArray(state.workshop.pallets)) {
            const wp0 = pallet.getWorldPosition(new THREE.Vector3());
            state.workshop.pallets = state.workshop.pallets.filter(r => !(r && (r.floor || 1) === (leg.take.floor || 1) && Math.hypot(r.x - wp0.x, r.z - wp0.z) < 1.5));
          }
          // (the caller's own pallet keeps its place and size as the forks take it: attached where it stands)
          if (plan.pallet && m && m.userData.load) m.userData.load.attach(pallet);
          else {
            if (pallet.parent) pallet.parent.remove(pallet);
            pallet.scale.setScalar(1);
            pallet.position.set(0, 0, 0);
            if (m && m.userData.load) m.userData.load.add(pallet);
          }
          // (leg.h0: the forks are already up at a pallet that stands on another one; off it by leg.h1)
          const h0 = leg.h0 || 0, h1 = Number.isFinite(leg.h1) ? leg.h1 : H;
          await forkliftAnim(high ? 2500 : 1400, k => forkliftMast(v, h0 + k * (h1 - h0), k * 0.08));
          if (high) await forkliftAnim(2000, k => forkliftMast(v, H - k * (H - 0.25), 0.08));
        } else if (leg.kind === 'mast') {
          // (to a height: leg.h, or the one that puts the pallet's deck at leg.deckY; leg.tilt at the end)
          say(`Forklift: ${leg.say.toLowerCase()}`);
          const m = vehicleMeshes[v.id], car = m && m.userData.carriage;
          const h1 = Number.isFinite(leg.h) ? leg.h : flMastForDeck(v, pallet, leg.deckY, leg.tilt);
          if (car && Number.isFinite(h1)) {
            const h0 = car.position.y, t0 = m.userData.mast ? m.userData.mast.rotation.z : 0, t1 = Number.isFinite(leg.tilt) ? leg.tilt : t0;
            await forkliftAnim(Math.max(800, Math.abs(h1 - h0) * 2500), k => forkliftMast(v, h0 + (h1 - h0) * k, t0 + (t1 - t0) * k));
          }
        } else if (leg.kind === 'slide') {
          await flSlideSheet(v, plan, pallet, say);
        } else if (leg.kind === 'lower') {
          say(leg.say ? `Forklift: ${leg.say.toLowerCase()}` : `Forklift: setting the ${what} down ${plan.pd ? `at P/D ${plan.pd}` : 'by the build'}`);
          await forkliftAnim(1400, k => forkliftMast(v, 0.25 * (1 - k), 0.08 * (1 - k)));
          const wp = pallet.getWorldPosition(new THREE.Vector3());
          if (pallet.parent) pallet.parent.remove(pallet);
          pallet.position.set(wp.x, Number.isFinite(leg.y) ? leg.y : plan.floorY !== undefined ? plan.floorY : wsGroup.position.y + WS_F1, wp.z);
          pallet.rotation.y = vehicleMeshes[v.id].rotation.y;
          pallet.scale.setScalar(FORKLIFT_SCALE);
          scene.add(pallet);
          // (a sheet still on it is in the record, to be drawn there again after a reload: flRestoreSheetPallets)
          const shu = pallet.children && pallet.children[8] && pallet.children[8].userData && pallet.children[8].userData.sheet;
          (state.workshop.pallets = state.workshop.pallets || []).unshift({ what: leg.what || what, x: wp.x, z: wp.z, ry: pallet.rotation.y, at: Date.now(), ...(leg.floor ? { floor: leg.floor } : {}), ...(shu ? { sheet: { ...shu } } : {}) });
          if (state.workshop.pallets.length > 6) state.workshop.pallets.length = 6;
        }
      }
      const mesh = vehicleMeshes[v.id];
      v.x = mesh.position.x; v.z = mesh.position.z; v.rotY = mesh.rotation.y;
      // (the battery: the run's driving time against FL_BATTERY_HOURS of driving on a full charge)
      const driveS = plan.legs.filter(l => l.poses).reduce((t, l) => t + flPosesSeconds(l.poses), 0);
      plan.used = Math.round(driveS / 3600 / FL_BATTERY_HOURS * 100 * 100) / 100;
      plan.driveS = Math.round(driveS);
      v.charge = Math.max(0, Math.round((forkliftCharge(v) - plan.used) * 100) / 100);
      // (a run that stops loaded outside, forkliftPalletPickPlan: the caller drives on and sets the pallet down)
      if (plan.keepLoaded) return true;
      v.plugged = true;
      forkliftChargerShow(v, plan.charger || forkliftChargerGroup);
      if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 3);
      state.diaryEntries.unshift(flCarrierEntry(what, { time: 'In the hangar', location: plan.place || 'his Workshop', mood: `🏗️ Forklifted the ${what}`.slice(0, 80),
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: plan.diaryText ? plan.diaryText(plan, v) : `Dear Diary, the ${what} for my ${String(p.bom.name).toLowerCase()} ${flAre(what) === 'are' ? 'were' : 'was'} on a pallet in ${plan.from}. ${plan.story || (plan.north ? 'I drove the forklift through door 5, picked the pallet up, drove it down the hangar lane, out of the rear door, along the forklift road and up the haul road to my big hangar, in at its back door, set it down beside the build and drove home to the charger' : 'I drove the forklift from its charger through door 5, picked the pallet up, set it down beside the build and plugged the forklift back in')} (${plan.driveS < 90 ? `${plan.driveS} seconds` : `${Math.round(plan.driveS / 60)} minutes`} of driving, ${plan.used}% of the battery). Battery at ${Math.round(v.charge)}%.` }));
      if (plan.doneSay) say(...plan.doneSay(plan, v));
      else say(`Forklift: the ${what} ${flAre(what)} by the build`, `The ${what} ${flAre(what)} beside the ${String(p.bom.name).toLowerCase()}. Forklift back on charge at ${Math.round(v.charge)}%.`);
      return true;
    }

// --- Layout step 2: to the north building ------------------------------------------------------------
// A pallet from the hangar's parking bay 1, down the lane, out of the rear door, straight across the
// forklift road and in at the north building's south door, along its aisles to a P/D point (js/
// workshopbuilding.js northBuildingPD), set down there; then home to the charger. Each pose is checked
// against the Workshop's own walls and machines while the truck is in the Workshop (the shop, the wing, the
// hangar), and against the world's (walls and their door gaps, the lift shaft, the columns, the ground)
// everywhere else, with the margin.
function flSiteHit(base, world, loaded) {
      const S = WORKSHOP_SITE, w = flPrep(base);
      return q => (typeof workshopAreaAt === 'function' && workshopAreaAt(S.x + q.x, S.z + q.z) ? forkliftPoseHit(q, w, loaded) : forkliftWorldHit(q, world, loaded));
    }
async function forkliftNorthBuildingPlan(site, v, pdKey, what = 'parts') {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      const others = flWorldObstacles(v), world = flWorldPrep(others);
      const pd = northBuildingPD().find(q => q.key === pdKey);
      if (!pd) return { fail: `no P/D point ${pdKey}` };
      // (an upper floor's P/D: up in the 20 t freight lift, forkliftNorthUpperLegs)
      if ((pd.floor || 1) !== 1) return forkliftNorthUpperPlan(site, v, pd, what, { here, start, base, others });
      const pw = northBuildingToWorld(pd.x, pd.z), spot = { x: pw.x - S.x, z: pw.z - S.z };
      const { sources } = forkliftPartsSpots({ id: 'north-delivery', site: {} });
      let why = 'no source';
      for (const src of sources) {
        const pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
        if (base.some(c => Math.hypot(c.x - stage.x, c.z - stage.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const toPick = await forkliftLeg(site, start, pick, base, false);
        if (toPick.fail) { why = `to the pallet: ${toPick.fail}`; continue; }
        const out1 = forkliftBackOut(pick, 2.0, base, true);
        if (out1.fail) { why = `backing out with the pallet: ${out1.fail}`; continue; }
        const drop = flPoseForLoad(spot, pd.ry), at = flLoadAt(drop);
        const toDrop = await forkliftLeg(site, out1.poses[out1.poses.length - 1], drop, [], true, flSiteHit(base, world, true));
        if (toDrop.fail) { why = `to P/D ${pdKey}: ${toDrop.fail}`; continue; }
        const out2 = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, [], false, flSiteHit(base, world, false));
        if (out2.fail) { why = `backing off P/D ${pdKey}: ${out2.fail}`; continue; }
        const withPallet = flWorldPrep([...others, { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the set-down pallet' }, ...flSheetLeft(drop)]);
        const home = await forkliftLeg(site, out2.poses[out2.poses.length - 1], start, [], false, flSiteHit(base, withPallet, false));
        if (home.fail) { why = `home from P/D ${pdKey}: ${home.fail}`; continue; }
        return { start, here, stage, from: 'parking bay 1 in the hangar', drop: at, pd: pdKey, place: 'his north building', legs: [
          { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: 'Through door 5 to the pallet in the hangar' },
          { kind: 'lift' },
          { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the pallet' },
          { kind: 'drive', poses: toDrop.poses, loaded: true, say: `Out of the rear door, across the road and into the north building to P/D ${pdKey}`, outside: true },
          { kind: 'lower' },
          { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the pallet', outside: true },
          { kind: 'drive', poses: home.poses, loaded: false, say: 'Back across the road and through door 5 to the charger', outside: true }
        ],
        diaryText: (pl, tv) => `Dear Diary, I took a pallet of ${what} from the hangar to P/D ${pdKey} in the north building: out of the rear door, across the forklift road and in at its south door (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving, ${pl.used}% of the battery). Battery at ${Math.round(tv.charge)}%.`,
        doneSay: (pl, tv) => [`Forklift: the ${what} ${flAre(what)} at P/D ${pdKey}`, `The ${what} ${flAre(what)} at P/D ${pdKey} in the north building. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
      }
      return { fail: why };
    }

// A pallet standing at a Workshop floor-1 spot (local { x, z }: e.g. a heavy welded piece built on one at the weld
// table front) picked up and taken out of the hangar's front door, the truck stopping loaded on the apron outside
// (plan.keepLoaded: forkliftRunPlan leaves it there, unplugged, the pallet on its forks) for the caller to drive on
// and set it down (js/projects.js projectForkliftCarryTo, at projectForkliftSpot). opts.ry: the headings to try
// picking it up with (forks pointing that way; default all four); opts.out: the apron point ({ x, z, ry }, local)
// instead of 2.5 u outside the door of build bay 1; opts.pallet: the pallet object standing there (lifted as it is).
// { fail } when no clear way.
async function forkliftPalletPickPlan(site, v, spot, opts = {}) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      // (the pallet itself is not in the way of the forks going under it)
      const base = wsObstacles(1).filter(c => Math.hypot(c.x - spot.x, c.z - spot.z) > FL_SIZE.loadHalf.x * 0.9 || c.wall);
      const others = typeof flWorldObstacles === 'function' ? flWorldObstacles(v) : [], world = flWorldPrep(others);
      let out = opts.out;
      if (!out && typeof workshopAssemblyBay === 'function') { const o = workshopAssemblyBay(1).outside; out = { x: o.x - S.x, z: o.z - S.z, ry: -Math.PI / 2 }; }
      if (!out) return { fail: 'nowhere outside to take it' };
      let why = 'no heading to pick it up';
      for (const ry of opts.ry || [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) {
        const pick = flPoseForLoad(spot, ry);
        const toPick = await forkliftLeg(site, start, pick, base, false);
        if (toPick.fail) { why = `to the pallet: ${toPick.fail}`; continue; }
        const out1 = forkliftBackOut(pick, 2.0, base, true);
        if (out1.fail) { why = `backing out with the pallet: ${out1.fail}`; continue; }
        const stop = flSnap({ x: out.x, z: out.z }, Number.isFinite(out.ry) ? out.ry : -Math.PI / 2);
        const toOut = await forkliftLeg(site, out1.poses[out1.poses.length - 1], stop, [], true, flSiteHit(base, world, true));
        if (toOut.fail) { why = `out of the door: ${toOut.fail}`; continue; }
        return { start, here, stage: flLoadAt(pick), from: 'the Workshop floor', drop: flLoadAt(stop), keepLoaded: true, place: 'his Workshop', pallet: opts.pallet || null, legs: [
          { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: 'To the pallet' },
          { kind: 'lift' },
          { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the pallet' },
          { kind: 'drive', poses: toOut.poses, loaded: true, say: 'Out of the hangar door with the pallet', outside: true }
        ] };
      }
      return { fail: why };
    }

// An upper floor's P/D (Jeremiah, 2026-12-15, "Adding storeys"): the pallet from parking bay 1 as for floor 1,
// out of the rear door, across the road, in at the south door, along the lift aisle and forks first into the
// 20 t lift's car (called down to floor 1 first); up with it; backed out onto that floor's lift aisle and on
// to the P/D, set down; back into the car, down, out and home to the charger. On floor 1 every pose is
// checked against the world as before (plus the counterweight at the back of the car); upstairs against that
// floor's machines, columns, shaft walls, stair and walls (js/workshopnorth.js northFloorObstacles, northFloorOn).
async function forkliftNorthUpperPlan(site, v, pd, what, ctx) {
      const { here, start, base, others } = ctx, S = WORKSHOP_SITE, B = NORTH_BUILDING, L = B.lift, car = northLiftCar(), f = pd.floor;
      const yF = WORKSHOP_PAD_Y + B.floors[f - 1];
      const world1 = flWorldPrep([...others, northLiftCounterweight()]);
      const upHit = (loaded, extra = []) => {
        const prep = flWorldPrep([...northFloorObstacles(f), ...extra]), on = northFloorOn(f);
        return q => forkliftWorldHit(q, prep, loaded, on);
      };
      // in the car: heading west (forks first), the load's front 0.5 off the back of the car (on the grid)
      const carPose = loaded => {
        const hit = loaded ? flSiteHit(base, world1, true) : flSiteHit(base, world1, false);
        const front = car.x0 + FL_MARGIN + (loaded ? flLoadFront() : FL_SIZE.forkTip) + 0.13;
        for (let k = 0; k < 4; k++) {
          const p = flSnap({ x: B.x + front + k * FL_GRID - S.x, z: B.z + L.z - S.z }, Math.PI);
          // (all of it on the car: its counterweight end inside the opening)
          if (S.x + p.x - FL_SIZE.back > B.x + car.x1) break;
          if (!hit(p)) return p;
        }
        return null;
      };
      const inCarL = carPose(true), inCarU = carPose(false);
      if (!inCarL || !inCarU) return { fail: 'the forklift does not fit in the lift car' };
      const { sources } = forkliftPartsSpots({ id: 'north-delivery', site: {} });
      const pw = northBuildingToWorld(pd.x, pd.z), spot = { x: pw.x - S.x, z: pw.z - S.z };
      let why = 'no source';
      for (const src of sources) {
        const pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
        if (base.some(c => Math.hypot(c.x - stage.x, c.z - stage.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const toPick = await forkliftLeg(site, start, pick, base, false);
        if (toPick.fail) { why = `to the pallet: ${toPick.fail}`; continue; }
        const out1 = forkliftBackOut(pick, 2.0, base, true);
        if (out1.fail) { why = `backing out with the pallet: ${out1.fail}`; continue; }
        const toCar = await forkliftLeg(site, out1.poses[out1.poses.length - 1], inCarL, [], true, flSiteHit(base, world1, true));
        if (toCar.fail) { why = `into the lift: ${toCar.fail}`; continue; }
        const drop = flPoseForLoad(spot, pd.ry), at = flLoadAt(drop);
        const toDrop = await forkliftLeg(site, inCarL, drop, [], true, upHit(true));
        if (toDrop.fail) { why = `on floor ${f} to P/D ${pd.key}: ${toDrop.fail}`; continue; }
        const set = { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the set-down pallet' };
        const out2 = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, [], false, upHit(false));
        if (out2.fail) { why = `backing off P/D ${pd.key}: ${out2.fail}`; continue; }
        const back = await forkliftLeg(site, out2.poses[out2.poses.length - 1], inCarU, [], false, upHit(false, [set, ...flSheetLeft(drop)]));
        if (back.fail) { why = `on floor ${f} back into the lift: ${back.fail}`; continue; }
        const home = await forkliftLeg(site, inCarU, start, [], false, flSiteHit(base, world1, false));
        if (home.fail) { why = `home from the lift: ${home.fail}`; continue; }
        return { start, here, stage, from: 'parking bay 1 in the hangar', drop: at, pd: pd.key, floor: f, place: 'his north building', legs: [
          { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: 'Through door 5 to the pallet in the hangar' },
          { kind: 'lift' },
          { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the pallet' },
          { kind: 'ride', from: null, to: 1, carry: false, say: 'Calling the freight lift down to floor 1' },
          { kind: 'drive', poses: toCar.poses, loaded: true, say: 'Out of the rear door, across the road, in at the south door and into the freight lift', outside: true },
          { kind: 'ride', from: 1, to: f, carry: true, say: `Up in the freight lift to floor ${f}` },
          { kind: 'drive', poses: toDrop.poses, loaded: true, say: `Out of the lift on floor ${f} to P/D ${pd.key}`, y: yF },
          { kind: 'lower', y: yF, floor: f },
          { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the pallet', y: yF },
          { kind: 'drive', poses: back.poses, loaded: false, say: `Back into the freight lift on floor ${f}`, y: yF },
          { kind: 'ride', from: f, to: 1, carry: true, say: 'Down in the freight lift to floor 1' },
          { kind: 'drive', poses: home.poses, loaded: false, say: 'Out of the lift, back across the road and through door 5 to the charger', outside: true }
        ],
        diaryText: (pl, tv) => `Dear Diary, I took a pallet of ${what} from the hangar up to P/D ${pd.key} on floor ${f} of the north building: out of the rear door, across the forklift road, in at its south door and up in the 20 t freight lift with the forklift (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving, ${pl.used}% of the battery). Battery at ${Math.round(tv.charge)}%.`,
        doneSay: (pl, tv) => [`Forklift: the ${what} ${flAre(what)} at P/D ${pd.key}`, `The ${what} ${flAre(what)} at P/D ${pd.key} on floor ${f} of the north building. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
      }
      return { fail: why };
    }

// A heavy finished part comes down (the coordinator's step 1, 2026-12-15: the reverse of forkliftNorthUpperPlan).
// He has put the part on the pallet at the machine's P/D upstairs; the forklift goes from its charger out of
// the rear door, across the road, in at the south door and into the 20 t lift (called down to floor 1 first),
// up to that floor, forks under the pallet at the P/D, backs off with it, back into the car, down, out of the
// south door, across the road, in at the rear door and sets it down in parking bay 1 in the hangar; then home
// to the charger. The same checks as the way up, each pose with its load or without.
async function forkliftNorthDownPlan(site, v, pdKey, what = 'part') {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, B = NORTH_BUILDING, L = B.lift, car = northLiftCar();
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      const others = flWorldObstacles(v);
      const pd = northBuildingPD().find(q => q.key === pdKey);
      if (!pd) return { fail: `no P/D point ${pdKey}` };
      const f = pd.floor || 1;
      // (made before the floor-1 case uses it: passed on while still undeclared it threw, and the run to
      // parking bay 1 never planned)
      const world1 = flWorldPrep([...others, northLiftCounterweight()]);
      if (f < 2) return flNorthDownFloor1(site, v, pd, what, { here, start, base, world1 });
      const yF = WORKSHOP_PAD_Y + B.floors[f - 1], y1 = typeof wsGroup !== 'undefined' && wsGroup ? wsGroup.position.y + WS_F1 : undefined;
      const upHit = loaded => {
        const prep = flWorldPrep(northFloorObstacles(f)), on = northFloorOn(f);
        return q => forkliftWorldHit(q, prep, loaded, on);
      };
      const carPose = loaded => {
        const hit = flSiteHit(base, world1, loaded);
        const front = car.x0 + FL_MARGIN + (loaded ? flLoadFront() : FL_SIZE.forkTip) + 0.13;
        for (let k = 0; k < 4; k++) {
          const p = flSnap({ x: B.x + front + k * FL_GRID - S.x, z: B.z + L.z - S.z }, Math.PI);
          if (S.x + p.x - FL_SIZE.back > B.x + car.x1) break;
          if (!hit(p)) return p;
        }
        return null;
      };
      const inCarL = carPose(true), inCarU = carPose(false);
      if (!inCarL || !inCarU) return { fail: 'the forklift does not fit in the lift car' };
      const pw = northBuildingToWorld(pd.x, pd.z), spot = { x: pw.x - S.x, z: pw.z - S.z };
      const take = flPoseForLoad(spot, pd.ry), at = flLoadAt(take);
      const toCar = await forkliftLeg(site, start, inCarU, [], false, flSiteHit(base, world1, false));
      if (toCar.fail) return { fail: `into the lift: ${toCar.fail}` };
      const toTake = await forkliftLeg(site, inCarU, take, [], false, upHit(false));
      if (toTake.fail) return { fail: `on floor ${f} to P/D ${pdKey}: ${toTake.fail}` };
      const off = forkliftBackOut(take, 2.0 + FL_MARGIN + 0.25, [], true, upHit(true));
      if (off.fail) return { fail: `backing off P/D ${pdKey} with the pallet: ${off.fail}` };
      const back = await forkliftLeg(site, off.poses[off.poses.length - 1], inCarL, [], true, upHit(true));
      if (back.fail) return { fail: `on floor ${f} back into the lift: ${back.fail}` };
      const { sources } = forkliftPartsSpots({ id: 'north-delivery', site: {} });
      let why = 'no source';
      for (const src of sources) {
        const drop = flPoseForLoad(src, src.ry), stage = flLoadAt(drop);
        if (base.some(c => Math.hypot(c.x - stage.x, c.z - stage.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const toBay = await forkliftLeg(site, inCarL, drop, [], true, flSiteHit(base, world1, true));
        if (toBay.fail) { why = `from the lift to parking bay 1: ${toBay.fail}`; continue; }
        const out = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, base, false);
        if (out.fail) { why = `backing away from the pallet in the hangar: ${out.fail}`; continue; }
        const home = await forkliftLeg(site, out.poses[out.poses.length - 1], start, [...base, { x: stage.x, z: stage.z, r: FL_SIZE.loadHalf.x }], false);
        if (home.fail) { why = `home from parking bay 1: ${home.fail}`; continue; }
        return { start, here, stage: at, stageRy: take.ry, floorY: yF, from: `P/D ${pdKey} on floor ${f} of the north building`, drop: stage, pd: pdKey, floor: f, down: true, place: 'his north building', legs: [
          { kind: 'ride', from: null, to: 1, carry: false, say: 'Calling the freight lift down to floor 1' },
          { kind: 'drive', poses: [here, ...toCar.poses], loaded: false, say: 'Through door 5, out of the rear door, across the road, in at the south door and into the freight lift', outside: true },
          { kind: 'ride', from: 1, to: f, carry: true, say: `Up in the freight lift to floor ${f}` },
          { kind: 'drive', poses: toTake.poses, loaded: false, say: `Out of the lift on floor ${f} to P/D ${pdKey}`, y: yF },
          { kind: 'lift', take: { floor: f }, say: `Picking up the ${what} at P/D ${pdKey}` },
          { kind: 'back', poses: off.poses, loaded: true, say: 'Backing off with the pallet', y: yF },
          { kind: 'drive', poses: back.poses, loaded: true, say: `Back into the freight lift on floor ${f}`, y: yF },
          { kind: 'ride', from: f, to: 1, carry: true, say: 'Down in the freight lift to floor 1' },
          { kind: 'drive', poses: toBay.poses, loaded: true, say: 'Out of the south door, across the road, in at the rear door to parking bay 1', outside: true },
          { kind: 'lower', y: y1, say: `Setting the ${what} down in parking bay 1` },
          { kind: 'back', poses: out.poses, loaded: false, say: 'Backing away from the pallet' },
          { kind: 'drive', poses: home.poses, loaded: false, say: 'Through door 5 to the charger' }
        ],
        diaryText: (pl, tv) => `Dear Diary, I brought the ${what} down from P/D ${pdKey} on floor ${f} of the north building with the forklift: down in the 20 t freight lift, out of its south door, across the forklift road and into the hangar, where it ${flAre(what) === 'are' ? 'wait' : 'waits'} on a pallet in parking bay 1 (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving, ${pl.used}% of the battery). Battery at ${Math.round(tv.charge)}%.`,
        doneSay: (pl, tv) => [`Forklift: the ${what} ${flAre(what)} in the hangar`, `The ${what} ${flAre(what)} down in parking bay 1 in the hangar. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
      }
      return { fail: why };
    }

// A floor-1 P/D (the GM-2-5AX's A1: the finished part on its skid, js/workshopnorth.js northJibUnloadPart): out
// of door 5 and the rear door, across the road, in at the north building's south door to the skid, forks under it,
// backed off; back out of the south door, across the road, in at the rear door to parking bay 1, set down; home
// to the charger. Every pose checked as for the run that brought the casting (the hangar's walls and machines in
// the Workshop, the world's walls, door gaps, columns and ground everywhere else). The skid standing there is the
// one the forklift lifts (it waits for it: flStagePallet).
async function flNorthDownFloor1(site, v, pd, what, c) {
      const S = WORKSHOP_SITE, B = NORTH_BUILDING, { here, start, base, world1 } = c;
      const pw = northBuildingToWorld(pd.x, pd.z), spot = { x: pw.x - S.x, z: pw.z - S.z };
      const take = flPoseForLoad(spot, pd.ry);
      let at = flLoadAt(take), ry = take.ry;
      const sk = typeof northSkidNear === 'function' ? northSkidNear(S.x + at.x, S.z + at.z) : null;
      if (sk) {
        // (one drawn again after a reload stands by itself: on the forks it rides in a pallet's frame, like the
        // forklift's own, palletModel)
        let o = sk.obj;
        if (o === sk.skid) {
          const wrap = new THREE.Group();
          wrap.position.copy(o.position); wrap.rotation.y = o.rotation.y; wrap.scale.setScalar(FORKLIFT_SCALE);
          wrap.userData = { isPallet: true, skid: o, record: o.userData.record };
          scene.remove(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1 / FORKLIFT_SCALE);
          wrap.add(o); scene.add(wrap); o = wrap;
        }
        at = { x: o.position.x - S.x, z: o.position.z - S.z }; ry = o.rotation.y;
        o.userData.waitingAt = { x: at.x, z: at.z };
        forkliftPartsPallet = o;
      }
      const yF = WORKSHOP_PAD_Y + B.floors[0], y1 = typeof wsGroup !== 'undefined' && wsGroup ? wsGroup.position.y + WS_F1 : undefined;
      const toTake = await forkliftLeg(site, start, take, [], false, flSiteHit(base, world1, false));
      if (toTake.fail) return { fail: `to P/D ${pd.key}: ${toTake.fail}` };
      const off = forkliftBackOut(take, 2.0 + FL_MARGIN + 0.25, [], true, flSiteHit(base, world1, true));
      if (off.fail) return { fail: `backing off P/D ${pd.key} with the skid: ${off.fail}` };
      const { sources } = forkliftPartsSpots({ id: 'north-delivery', site: {} });
      let why = 'no source';
      for (const src of sources) {
        const drop = flPoseForLoad(src, src.ry), stage = flLoadAt(drop);
        if (base.some(q => Math.hypot(q.x - stage.x, q.z - stage.z) < q.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const toBay = await forkliftLeg(site, off.poses[off.poses.length - 1], drop, [], true, flSiteHit(base, world1, true));
        if (toBay.fail) { why = `from P/D ${pd.key} to parking bay 1: ${toBay.fail}`; continue; }
        const out = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, base, false);
        if (out.fail) { why = `backing away from the skid in the hangar: ${out.fail}`; continue; }
        const home = await forkliftLeg(site, out.poses[out.poses.length - 1], start, [...base, { x: stage.x, z: stage.z, r: FL_SIZE.loadHalf.x }], false);
        if (home.fail) { why = `home from parking bay 1: ${home.fail}`; continue; }
        return { start, here, stage: at, stageRy: ry, floorY: yF, from: `P/D ${pd.key} in the north building`, drop: stage, pd: pd.key, floor: 1, down: true, place: 'his north building', legs: [
          { kind: 'drive', poses: [here, ...toTake.poses], loaded: false, say: `Through door 5, out of the rear door, across the road and in at the south door to P/D ${pd.key}`, outside: true },
          { kind: 'lift', take: { floor: 1 }, say: `Picking up the ${what} at P/D ${pd.key}` },
          { kind: 'back', poses: off.poses, loaded: true, say: 'Backing off with the pallet', outside: true },
          { kind: 'drive', poses: toBay.poses, loaded: true, say: 'Out of the south door, across the road, in at the rear door to parking bay 1', outside: true },
          { kind: 'lower', y: y1, say: `Setting the ${what} down in parking bay 1` },
          { kind: 'back', poses: out.poses, loaded: false, say: 'Backing away from the pallet' },
          { kind: 'drive', poses: home.poses, loaded: false, say: 'Through door 5 to the charger' }
        ],
        diaryText: (pl, tv) => `Dear Diary, I took the ${what} from P/D ${pd.key} in the north building to the hangar with the forklift: on its pallet out of the south door, across the forklift road and in at the rear door to parking bay 1, where finished parts wait (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving, ${pl.used}% of the battery). Battery at ${Math.round(tv.charge)}%.`,
        doneSay: (pl, tv) => [`Forklift: the ${what} ${flAre(what)} in the hangar`, `The ${what} ${flAre(what)} in parking bay 1 in the hangar. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
      }
      return { fail: why };
    }

// He fetches a heavy finished part from a P/D upstairs and sets it down in parking bay 1 (the visit and its
// clean-up as for build parts). True when it is down.
async function forkliftNorthPartDown(pdKey, what = 'part', opts = {}) {
      const w = String(opts.what || what);
      const p = { id: 'north-down:' + pdKey, bom: { name: 'north building' }, site: {} };
      // (a part on a skid: planned with the skid's size on the forks, refused if over the derated capacity)
      const restore = flUseLoad(w);
      if (!restore) return false;
      try {
        return await forkliftCarryBuildParts(p, { name: what }, (site, v) => forkliftNorthDownPlan(site, v, pdKey, w), { failSay: `It waits on the pallet at P/D ${pdKey} for the next run.`, ...opts, what: w, title: `Bringing the ${w} down with the forklift` });
      } finally { restore(); }
    }

// --- A sheet onto a CNC router's bed (for js/cnc.js, the coordinator's order 2026-12-21) ---------------
// The sheet stock waits on its pallet at the router's P/D on floor 4 (wsLiftHeavySupplies left it there). The
// forklift comes up in the 20 t lift, takes the pallet, raises it until its deck is level with the bed (bedY:
// the bed's height in metres above the floor; the routers' 0.88 m), creeps forward until the pallet's far edge
// is FL_SHEET_BED_GAP off the machine's loading end and waits there, mast level, while he gets down and slides
// the sheet across onto the bed by hand (pushing it along its back edge, never lifting it). Then it backs the
// empty pallet to the P/D, sets it down and goes home. opts.what: the load's words; opts.onBed(sheet): the
// drawn sheet as it lies on the bed (world), for the machine's own code; without it workshopTrip.sheetOnBed.
const FL_SHEET_BED_GAP = 0.05 * 1.6;      // 5 cm between the pallet's far edge and the bed's loading end
const FL_PALLET_DECK = 0.1525;            // the pallet's deck top above its foot (palletModel's own units)
async function forkliftSheetToBed(pdKey, bedY = 0.88, opts = {}) {
      const what = String(opts.what || 'sheet stock');
      // (opts.sheet { w, d, t, material } in metres: the real sheet, drawn on the pallet from the start and the
      // same mesh handed to onBed; real plywood 2440 x 1220 x 18 mm by default)
      const sheet = flSheetSpec(opts.sheet);
      const p = { id: 'north-sheet:' + pdKey, bom: { name: 'north building' }, site: {} };
      const planFn = async (site, v) => {
        const plan = await forkliftSheetBedPlan(site, v, pdKey, bedY, what, sheet);
        if (!plan.fail) plan.onBed = opts.onBed || null;
        return plan;
      };
      return forkliftCarryBuildParts(p, { name: what }, planFn, { failSay: `The ${what} waits on the pallet at P/D ${pdKey}.`, ...opts, what, title: `Loading the ${what} onto the bed with the forklift` });
    }
// The machine a P/D serves, as its footprint box (north building local), and how far the pallet may creep
// forward from the P/D pose `take` (heading pd.ry) before its far edge is FL_SHEET_BED_GAP off the machine
function flBedCreep(pd, take) {
      const def = typeof WORKSHOP_MACHINES !== 'undefined' && WORKSHOP_MACHINES[pd.machine];
      if (!def || !def.at || !def.size) return null;
      const S = WORKSHOP_SITE, B = NORTH_BUILDING, f = flFwd(take.ry), c = flLoadAt(take);
      if (Math.abs(f.z) > 0.01) return null;   // (the rows face the main aisle: the forks point east or west)
      const across = Math.abs(Math.sin(def.at.ry || 0)) > 0.7, hx = (across ? def.size.d : def.size.w) / 2;
      const face = B.x + def.at.x - Math.sign(f.x) * hx;                     // the loading end (world x)
      const edge = S.x + c.x + Math.sign(f.x) * FL_SIZE.loadHalf.x;          // the pallet's far edge now
      return { def, face, creep: Math.sign(f.x) * (face - edge) - FL_SHEET_BED_GAP, what: `the ${def.short || def.name}` };
    }
// How he pushes the sheet across (world points on the floor, on the side of the forks given: +1 right of them,
// flSide, -1 left): down off the truck beside its seat (off), then two pushes. First his hands on the sheet's side
// edge near its back (he walks beside the pallet, past the truck's front corner) until he is near the machine; then
// he steps back to its back edge and walks it the rest of the way, his hands on that edge by the corner, until the
// edge is at the bed's loading end. k: how far the sheet has gone along the push (0..len); grip(k): his hands.
// The sheet (opts.sheet { w, d, t } in metres, material): real plywood 2440 x 1220 x 18 mm by default, at 1.6 u/m.
// Its length w lies along the forks (the push), d across them. On the pallet its back edge is 5 cm ahead of the
// fork face (a sheet longer than the pallet overhangs its front, as sheet goods do), or it sits in the pallet's
// middle when that is clear of the fork face. halfL/halfW/tU and back0 (the back edge, forward of the truck's
// pose) are in world units.
const FL_SHEET_DEFAULT = { w: 2.44, d: 1.22, t: 0.018, material: 'plywood', across: true };
const FL_SHEET_COLORS = { plywood: 0xd8b98a, mdf: 0xa47e58, osb: 0xc9a36a, aluminium: 0xc9ced4, aluminum: 0xc9ced4, steel: 0x9ca3af, acrylic: 0xdbeafe, polycarbonate: 0xe0f2fe };
function flSheetSpec(sheet) {
      if (sheet && sheet.halfL) return sheet;
      const o = { ...FL_SHEET_DEFAULT, ...(sheet || {}) };
      const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d);
      const w = num(o.w, FL_SHEET_DEFAULT.w), d = num(o.d, FL_SHEET_DEFAULT.d), t = num(o.t, FL_SHEET_DEFAULT.t);
      // (across: its length w across the forks, d along them)
      const across = Boolean(o.across), halfL = (across ? d : w) * 1.6 / 2, halfW = (across ? w : d) * 1.6 / 2;
      return { w, d, t, across, material: String(o.material || 'plywood').toLowerCase(), halfL, halfW, tU: t * 1.6,
        back0: Math.max(FL_SIZE.load - halfL, FL_SIZE.bodyFront + 0.05) };
    }
// The sheet as one mesh in the pallet's own units (the pallet is drawn at FORKLIFT_SCALE), lying on the deck
function flSheetMesh(spec) {
      const k = FORKLIFT_SCALE, col = FL_SHEET_COLORS[spec.material] || FL_SHEET_COLORS.plywood;
      const metal = /alumin|steel/.test(spec.material);
      const m = mesh(new THREE.BoxGeometry(spec.halfL * 2 / k, spec.tU / k, spec.halfW * 2 / k), col, metal ? { metalness: 0.8, roughness: 0.3 } : { roughness: 0.85 });
      m.position.set((spec.back0 + spec.halfL - FL_SIZE.load) / k, FL_PALLET_DECK + spec.tU / k / 2, 0);
      m.userData.sheet = { w: spec.w, d: spec.d, t: spec.t, material: spec.material, ...(spec.across ? { across: true } : {}) };
      return m;
    }
// A pallet whose load is not yet that sheet gets it (the caller's pallet standing at the P/D, drawn by an
// earlier delivery without opts.sheet); one already carrying it is left as it is
function flPalletSheet(pallet, spec) {
      if (!pallet || !pallet.children) return false;
      const g = pallet.children[8], u = g && g.userData && g.userData.sheet;
      if (u && u.w === spec.w && u.d === spec.d && u.t === spec.t && u.material === spec.material && Boolean(u.across) === spec.across && pallet.children.length === 9) return false;
      pallet.children.slice(8).forEach(c => pallet.remove(c));
      pallet.add(flSheetMesh(spec));
      return true;
    }
function flSheetPush(pose, side, sheet) {
      const S = WORKSHOP_SITE, f = flFwd(pose.ry), sd = flSide(pose.ry), c = flLoadAt(pose), H = flSheetSpec(sheet);
      const at = (u, l) => ({ x: S.x + pose.x + f.x * u + sd.x * l, z: S.z + pose.z + f.z * u + sd.z * l });
      // (he walks 0.3 outside whichever is wider, the pallet or the sheet)
      const lat = side * (Math.max(FL_SIZE.loadHalf.z, H.halfW) + 0.3), back0 = H.back0, face = FL_SIZE.load + FL_SIZE.loadHalf.x + FL_SHEET_BED_GAP;
      const len = face - back0;
      const a1 = FL_SIZE.bodyFront + 0.27, b1 = face - 0.3, k1 = b1 - a1;
      const a2 = back0 + k1 - 0.25, b2 = face - 0.25;
      const grip1 = k => [at(a1 + k + 0.2, side * H.halfW), at(a1 + k, side * H.halfW)];
      const grip2 = k => [at(back0 + k, side * (H.halfW - 0.16)), at(back0 + k, side * (H.halfW - 0.04))];
      return { off: at(0, side * (FL_SIZE.halfW + 0.45)), c: { x: S.x + c.x, z: S.z + c.z }, len, f, side,
        stages: [{ from: at(a1, lat), to: at(b1, lat), k0: 0, k1, grip: grip1 }, { from: at(a2, lat), to: at(b2, lat), k0: k1, k1: len, grip: grip2 }] };
    }
// The sheet's outline on the forks at pose q (world points round its edge, every 0.25 u): the first obstacle of
// list it is inside, or null
function flSheetHit(q, sheet, list) {
      const S = WORKSHOP_SITE, f = flFwd(q.ry), sd = flSide(q.ry), H = flSheetSpec(sheet);
      const at = (u, l) => ({ x: S.x + q.x + f.x * u + sd.x * l, z: S.z + q.z + f.z * u + sd.z * l });
      const pts = [], nL = Math.ceil(H.halfL * 2 / 0.25), nW = Math.ceil(H.halfW * 2 / 0.25);
      for (let i = 0; i <= nL; i++) { const u = H.back0 + H.halfL * 2 * i / nL; pts.push(at(u, -H.halfW), at(u, H.halfW)); }
      for (let j = 0; j <= nW; j++) { const l = -H.halfW + H.halfW * 2 * j / nW; pts.push(at(H.back0, l), at(H.back0 + H.halfL * 2, l)); }
      for (const o of list) if (pts.some(p => obstacleProbe(o, p.x, p.z).d <= 0)) return o.flWhat || o.name || 'an obstacle';
      return null;
    }
async function forkliftSheetBedPlan(site, v, pdKey, bedY, what, sheet) {
      sheet = flSheetSpec(sheet);
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, B = NORTH_BUILDING, L = B.lift, car = northLiftCar();
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      const pd = northBuildingPD().find(q => q.key === pdKey);
      if (!pd) return { fail: `no P/D point ${pdKey}` };
      const f = pd.floor || 1;
      if (f < 2) return { fail: `P/D ${pdKey} is not upstairs` };
      const world1 = flWorldPrep([...flWorldObstacles(v), northLiftCounterweight()]);
      const yF = WORKSHOP_PAD_Y + B.floors[f - 1];
      const upObst = northFloorObstacles(f);
      const upHit = (loaded, list = upObst) => { const prep = flWorldPrep(list), on = northFloorOn(f); return q => forkliftWorldHit(q, prep, loaded, on); };
      const carPose = loaded => {
        const hit = flSiteHit(base, world1, loaded);
        const front = car.x0 + FL_MARGIN + (loaded ? flLoadFront() : FL_SIZE.forkTip) + 0.13;
        for (let k = 0; k < 4; k++) {
          const q = flSnap({ x: B.x + front + k * FL_GRID - S.x, z: B.z + L.z - S.z }, Math.PI);
          if (S.x + q.x - FL_SIZE.back > B.x + car.x1) break;
          if (!hit(q)) return q;
        }
        return null;
      };
      const inCarU = carPose(false);
      if (!inCarU) return { fail: 'the forklift does not fit in the lift car' };
      const pw = northBuildingToWorld(pd.x, pd.z), spot = { x: pw.x - S.x, z: pw.z - S.z };
      const take = flPoseForLoad(spot, pd.ry), at = flLoadAt(take);
      const bed = flBedCreep(pd, take);
      if (!bed || !(bed.creep > 0)) return { fail: `P/D ${pdKey} has no machine bed in front of it` };
      // (creeping up to the bed: clear of everything but the machine it is loading, whose own gap is kept here)
      const others = upObst.filter(o => o.flWhat !== bed.what);
      const fw = flFwd(take.ry), nC = Math.max(1, Math.ceil(bed.creep / 0.25)), creep = [];
      for (let i = 0; i <= nC; i++) creep.push({ x: take.x + fw.x * bed.creep * i / nC, z: take.z + fw.z * bed.creep * i / nC, ry: take.ry });
      const hitOthers = upHit(true, others);
      for (const q of creep) { const h = hitOthers(q); if (h) return { fail: `up to the bed of ${bed.what}: ${h}` }; }
      // (the sheet's own outline where it is wider or longer than the pallet: clear of all but that machine)
      for (const q of creep) { const h = flSheetHit(q, sheet, others); if (h) return { fail: `up to the bed of ${bed.what}, the sheet: ${h}` }; }
      const atBed = creep[creep.length - 1];
      // (he pushes the sheet from the side of the forks with room for him all the way: on the deck, his middle 0.3
      // off every obstacle's walking footprint, 0.2 off the machine he loads, whose loading end he stands at)
      const onF = northFloorOn(f);
      const clearAt = p => onF(p.x, p.z) && upObst.every(o => obstacleProbe(o, p.x, p.z).d > (o.flWhat === bed.what ? 0.2 : 0.3));
      const clearFor = w => clearAt(w.off) && w.stages.every(st => [0, 0.25, 0.5, 0.75, 1].every(k => clearAt({ x: st.from.x + (st.to.x - st.from.x) * k, z: st.from.z + (st.to.z - st.from.z) * k })));
      const side = [1, -1].find(sg => clearFor(flSheetPush(atBed, sg, sheet)));
      if (!side) return { fail: `no room beside the forks at ${bed.what} to push the sheet` };
      const off = forkliftBackOut(take, 2.0 + FL_MARGIN + 0.25, [], false, upHit(false));
      if (off.fail) return { fail: `backing off P/D ${pdKey}: ${off.fail}` };
      const outside = flSiteHit(base, world1, false);   // (there and back: the same ground, checked once)
      const toCar = await forkliftLeg(site, start, inCarU, [], false, outside);
      if (toCar.fail) return { fail: `into the lift: ${toCar.fail}` };
      const toTake = await forkliftLeg(site, inCarU, take, [], false, upHit(false));
      if (toTake.fail) return { fail: `on floor ${f} to P/D ${pdKey}: ${toTake.fail}` };
      const set = { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the empty pallet' };
      const back = await forkliftLeg(site, off.poses[off.poses.length - 1], inCarU, [], false, upHit(false, [...upObst, set]));
      if (back.fail) return { fail: `on floor ${f} back into the lift: ${back.fail}` };
      const home = await forkliftLeg(site, inCarU, start, [], false, outside);
      if (home.fail) return { fail: `home from the lift: ${home.fail}` };
      // (the pallet standing at the P/D is the one the forks take: the one the delivery run set down there)
      let mine = null;
      if (typeof scene !== 'undefined' && scene && Array.isArray(scene.children)) {
        mine = scene.children.find(o => o && o.userData && o.userData.isPallet && Math.hypot(o.position.x - S.x - at.x, o.position.z - S.z - at.z) < 0.3) || null;
      }
      return { start, here, stage: at, stageRy: take.ry, floorY: yF, pallet: mine, sheet, from: `P/D ${pdKey} on floor ${f} of the north building`, pd: pdKey, floor: f, place: 'his north building',
        bed: { y: yF + bedY * 1.6, machine: bed.what, side, pose: atBed }, legs: [
        { kind: 'ride', from: null, to: 1, carry: false, say: 'Calling the freight lift down to floor 1' },
        { kind: 'drive', poses: [here, ...toCar.poses], loaded: false, say: 'Through door 5, out of the rear door, across the road, in at the south door and into the freight lift', outside: true },
        { kind: 'ride', from: 1, to: f, carry: true, say: `Up in the freight lift to floor ${f}` },
        { kind: 'drive', poses: toTake.poses, loaded: false, say: `Out of the lift on floor ${f} to P/D ${pdKey}`, y: yF },
        { kind: 'lift', take: { floor: f }, say: `Picking up the ${what} at P/D ${pdKey}` },
        { kind: 'mast', deckY: yF + bedY * 1.6, tilt: 0, say: `Raising the ${what} level with the bed` },
        { kind: 'drive', poses: creep, loaded: true, say: `Creeping up to the bed of ${bed.what}`, y: yF },
        { kind: 'slide', say: `Sliding the ${what} onto the bed` },
        { kind: 'back', poses: creep.slice().reverse(), loaded: true, say: 'Backing the empty pallet off the bed', y: yF },
        { kind: 'mast', h: 0.25, tilt: 0.08, say: 'Forks down' },
        { kind: 'lower', y: yF, floor: f, what: 'an empty pallet', say: `Setting the empty pallet down at P/D ${pdKey}` },
        { kind: 'back', poses: off.poses, loaded: false, say: 'Backing away from the pallet', y: yF },
        { kind: 'drive', poses: back.poses, loaded: false, say: `Back into the freight lift on floor ${f}`, y: yF },
        { kind: 'ride', from: f, to: 1, carry: true, say: 'Down in the freight lift to floor 1' },
        { kind: 'drive', poses: home.poses, loaded: false, say: 'Out of the lift, back across the road and through door 5 to the charger', outside: true }
      ],
      diaryText: (pl, tv) => `Dear Diary, I loaded the ${what} onto the bed of ${bed.what} with the forklift: up in the 20 t freight lift to floor ${f}, the pallet off P/D ${pdKey}, raised level with the bed, and I slid the sheet across onto it by hand (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving, ${pl.used}% of the battery). Battery at ${Math.round(tv.charge)}%.`,
      doneSay: (pl, tv) => [`Forklift: the ${what} ${flAre(what)} on the bed`, `The ${what} ${flAre(what)} on the bed of ${bed.what}; the empty pallet is back at P/D ${pdKey}. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
    }
// The forks' mast height that puts the pallet's deck at world height y (read off the model, as projectMastFor), with the
// mast at the tilt it will have there: read while the forks were still tilted back to carry, the deck came out 10 cm
// off the router's bed once the mast stood level, and the sheet lay in the air over it
function flMastForDeck(v, pallet, y, tilt = null) {
      const m = vehicleMeshes[v.id], car = m && m.userData.carriage, mast = m && m.userData.mast;
      if (!car || !pallet || !pallet.localToWorld) return null;
      const t0 = mast ? mast.rotation.z : 0;
      if (mast && Number.isFinite(tilt)) mast.rotation.z = tilt;
      const h0 = car.position.y, at = h => { car.position.y = h; m.updateMatrixWorld(true); return pallet.localToWorld(new THREE.Vector3(0, FL_PALLET_DECK, 0)).y; };
      const y0 = at(0), y1 = at(1);
      if (mast) mast.rotation.z = t0;
      car.position.y = h0; m.updateMatrixWorld(true);
      return Math.abs(y1 - y0) < 1e-6 ? null : (y - y0) / (y1 - y0);
    }
// He gets down, walks round to the side of the forks and walks the sheet across onto the bed in two pushes
// (flSheetPush); the sheet moves only as far as he has walked with his hands on it, never without him. Then back
// to the truck's side. The sheet stays on the bed.
async function flSlideSheet(v, plan, pallet, say) {
      const B = plan.bed, y = plan.floorY, w = flSheetPush(B.pose, B.side, plan.sheet), f = w.f;
      const goods = pallet && pallet.children ? pallet.children.slice(8) : [];
      const tU = plan.sheet ? flSheetSpec(plan.sheet).tU : 0.2 * FORKLIFT_SCALE;
      say('Forklift: sliding the sheet onto the bed', 'Mast level, handbrake on. Down off the truck, round to the side of the forks, and walk the sheet across onto the bed.');
      indoorTrip.pose = null;
      const startPos = goods.map(g => g.position.x);
      // (his hands on its top face: its middle plus half its thickness)
      const sheetTop = () => { const g = goods[0]; return g ? g.getWorldPosition(new THREE.Vector3()).y + tU / 2 : B.y; };
      const reach = { l: new THREE.Vector3(), r: new THREE.Vector3() };
      let k = 0, grip = null;
      const hands = () => {
        if (!grip) return null;
        const [inner, outer] = grip(k), yy = sheetTop();
        // (which hand is the inner one: js/kelo-ik.js keloReachSides gives each point to the arm on its side)
        reach.l.set(inner.x, yy, inner.z); reach.r.set(outer.x, yy, outer.z);
        return reach;
      };
      const place = () => goods.forEach((g, i) => { g.position.x = startPos[i] + k / FORKLIFT_SCALE; });
      // (held: his hands stay on it while he walks it across; a plain reach is let go of as he walks, 67 cm off, BUG-87)
      if (typeof setKeloReach === 'function') setKeloReach(hands, 600000, { held: true });
      try {
        await tripWalk([{ x: w.off.x, y, z: w.off.z }]);
        for (const st of w.stages) {
          grip = null;
          await tripWalk([{ x: st.from.x, y, z: st.from.z }]);
          tripFace({ x: st.from.x + f.x * 5, z: st.from.z + f.z * 5 });
          grip = st.grip;
          await tripPause(500);
          const walking = tripWalk([{ x: st.to.x, y, z: st.to.z }], INDOOR_WALK_SPEED * 0.35);
          let done = false;
          walking.then(() => { done = true; });
          const step = () => {
            const p = indoorTrip.pos;
            k = Math.max(k, Math.min(st.k1, st.k0 + (p.x - st.from.x) * f.x + (p.z - st.from.z) * f.z));
            place();
          };
          while (!done) { step(); await keloNextFrame(); }
          k = st.k1; place();
          await tripPause(400);
        }
      } finally { grip = null; if (typeof clearKeloReach === 'function') clearKeloReach(hands); }
      // (on the bed now: off the pallet, where it lies)
      const lying = goods.map(g => { scene.attach(g); return g; });
      const sheet = lying[0] || null;
      if (plan.onBed) { try { plan.onBed(sheet, lying); } catch (e) { console.warn('sheet on bed', e); } }
      else workshopTrip.sheetOnBed = sheet;
      say('Sheet on the bed', `The sheet is on the bed of ${B.machine}, its back edge at the loading end. Back to the forklift.`);
      await tripWalk([{ x: w.off.x, y, z: w.off.z }]);
    }
// He takes a pallet to a P/D point in the north building (the visit and its clean-up as for build parts).
// opts as for forkliftCarryBuildParts.
async function forkliftNorthBuildingDelivery(pdKey, what = 'parts', opts = {}) {
      const p = { id: 'north-delivery:' + pdKey, bom: { name: 'north building' }, site: {} };
      return forkliftCarryBuildParts(p, { name: what }, async (site, v) => {
        const plan = await forkliftNorthBuildingPlan(site, v, pdKey, String(opts.what || what).toLowerCase());
        if (opts.sheet && plan && !plan.fail) plan.sheet = flSheetSpec(opts.sheet);
        return plan;
      }, opts);
    }

// Heavy stock for a machine upstairs (Jeremiah's rule via the coordinator, 2026-12-15: sheet, blanks and
// powder go up by the forklift and the 20 t lift; light things he carries up the stair). He brings what he
// took off the Storehouse shelves to parking bay 1 in the hangar, puts it on the pallet there (setDown: the
// moment it leaves his hands), then drives it to the machine's P/D. True when it is there.
// (setDown null: it is in the hangar already, from a run that could not go)
// opts.sheet { w, d, t, material } (m): the stock is that sheet, drawn real size on the pallet from the moment it is
// loaded, overhanging the pallet's front; every loaded pose of the run is checked with its outline (flUseSheet)
async function forkliftSupplyDelivery(pdKey, what, setDown = null, opts = {}) {
      const restore = flUseLoad(what);
      if (!restore) return false;   // (too heavy for the truck at that load centre)
      const sheet = opts && opts.sheet ? flSheetSpec(opts.sheet) : null, unSheet = flUseSheet(sheet);
      try { return await flSupplyDeliveryRun(pdKey, what, setDown, sheet); } finally { unSheet(); restore(); }
    }
async function flSupplyDeliveryRun(pdKey, what, setDown, sheet = null) {
      const S = WORKSHOP_SITE, park = typeof workshopHangarBays === 'function' && workshopHangarBays('parking')[0];
      if (!park) return false;
      // (he stands on the bay's north side, where the forks come in, a pallet's half length and a step off it)
      const stand = { x: park.x - S.x, z: park.z - S.z - (FL_SIZE.loadHalf.x + 0.7) };
      const before = [{ stand, floor: 1, act: async ctx => {
        // (the pallet is drawn in the bay under the load from this moment, and is the one the forklift lifts)
        flWaitingPallet(what, sheet);
        const carrier = flSkidLoad(what) ? 'skid' : 'pallet';
        if (setDown) { ctx.say(`Loading the ${what} onto the ${carrier}`, `Putting the ${what} on the ${carrier} in parking bay 1 for the forklift.`); setDown(); }
        else ctx.say(`The ${what} on the ${carrier}`, `The ${what} ${flAre(what) === 'are' ? 'have' : 'has'} been waiting in the hangar by parking bay 1. On the ${carrier} with it, and up it goes.`);
        if (typeof tripPause === 'function') await tripPause(1500);
        return true;
      } }];
      return forkliftNorthBuildingDelivery(pdKey, what, { what, before, sheet });
    }

// --- Out along the haul road to the big hangar ---------------------------------------------------------
// Jeremiah (2026-12-08), step (a): the shop forklift carries the parts for a plane built in the big hangar's
// bay 3 or 4 from the Workshop out along the haul road (up the east side, through the pass, into the north
// yard), in at the big hangar's back door, sets them down beside the build and drives home to its charger.
// Inside the Workshop the manoeuvre planner and its walls; outside, the game's own route for a land vehicle
// (js/driving.js drvFindPath: roads first, no slopes, nothing parked in the way) turned into poses with the
// same turning model; in the big hangar the planner again. Every pose is checked against the world's own
// obstacles (walls, buildings, trees, parked vehicles, the builds) and its ground (paved yard, no steeper
// than the forklift's 12% limit) before it moves.
// Battery: a 2 t electric counterbalance truck runs about a working shift on a charge; 5.5 hours of driving
// (at the 1 m/s here) empties it. The run's driving time is taken off the charge.
const FL_BATTERY_HOURS = 5.5;

function flRects(loaded) {
      const r = [[FL_SIZE.back, FL_SIZE.bodyFront, FL_SIZE.halfW], [FL_SIZE.bodyFront, FL_SIZE.forkTip, FL_SIZE.forkHalfW]];
      if (loaded) r.push(...flLoadedRects());
      return r;
    }

// The world's obstacles (and anything else given) bucketed on a 2-unit grid in world coordinates
function flWorldPrep(list) {
      const B = 2, buckets = new Map(), reach = 4.4;
      list.forEach(o => {
        const r = (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r) + reach;
        for (let i = Math.floor((o.x - r) / B); i <= Math.floor((o.x + r) / B); i++) for (let j = Math.floor((o.z - r) / B); j <= Math.floor((o.z + r) / B); j++) {
          const k = i * 100003 + j;
          if (!buckets.has(k)) buckets.set(k, []);
          buckets.get(k).push(o);
        }
      });
      return { list, near: (x, z) => buckets.get(Math.floor(x / B) * 100003 + Math.floor(z / B)) || [] };
    }

// Paved ground the forklift may drive on outside: the Workshop's levelled land (its pad, the lane, the
// haul road, the pass and the north yard) and the campus yard
function flPaved(x, z) {
      if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, 0.5)) return true;
      return typeof SITE !== 'undefined' && SITE.campus && x > SITE.campus.minX && x < SITE.campus.maxX && z > SITE.campus.minZ && z < SITE.campus.maxZ;
    }
// (for the clear cells, flClearCells: is a whole disk on it, and the box round the Workshop's land)
flPaved.disk = (x, z, r) => {
      if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, 0.5 - r)) return true;
      const c = typeof SITE !== 'undefined' && SITE.campus;
      return !!c && x - r > c.minX && x + r < c.maxX && z - r > c.minZ && z + r < c.maxZ;
    };
Object.defineProperty(flPaved, 'box', { get() {
      if (typeof WORKSHOP_LAND_RECTS === 'undefined' || !WORKSHOP_LAND_RECTS.length) return null;
      return { x0: Math.min(...WORKSHOP_LAND_RECTS.map(r => r.minX)) - 1, x1: Math.max(...WORKSHOP_LAND_RECTS.map(r => r.maxX)) + 1,
        z0: Math.min(...WORKSHOP_LAND_RECTS.map(r => r.minZ)) - 1, z1: Math.max(...WORKSHOP_LAND_RECTS.map(r => r.maxZ)) + 1 };
    } });

// The ground's height for the slope test, sooner (getIslandGroundHeight, js/scene.js: the analytical ground,
// the drawn ground if higher, and a raycast down onto the few other things lying on the ground, the house's
// floor boards). The raycast can only hit inside one of their boxes, so outside all of them the height is the
// first two alone, the same number without the raycast; inside one (or with no boxes) the full function.
function flGroundBoxes() {
      if (typeof terrainSwapGroup === 'undefined' || !terrainSwapGroup || typeof THREE === 'undefined' || !THREE.Box3) return null;
      if (typeof getAnalyticalGroundHeight !== 'function' || typeof terrainMeshHeightAt !== 'function') return null;
      try {
        return terrainSwapGroup.children.filter(c => typeof terrainGroundMesh === 'undefined' || c !== terrainGroundMesh).map(c => {
          const b = new THREE.Box3().setFromObject(c);
          if (!b || !b.min || !Number.isFinite(b.min.x) || !Number.isFinite(b.max.x)) throw new Error('no box');
          return [b.min.x - 0.01, b.max.x + 0.01, b.min.z - 0.01, b.max.z + 0.01];
        });
      } catch (e) { return null; }
    }
function flGroundHeight(x, z, boxes) {
      if (!boxes || boxes.some(b => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3])) return getIslandGroundHeight(x, z);
      const y = getAnalyticalGroundHeight(x, z), m = terrainMeshHeightAt(x, z);
      return m !== null && m > y ? m : y;
    }

// What a pose (on the Workshop's grid) hits in the world: null when clear
function forkliftWorldHit(q, prep, loaded, onFloor = flPaved) {
      const S = WORKSHOP_SITE, f = flFwd(q.ry), sd = flSide(q.ry);
      const near = prep.near(S.x + q.x, S.z + q.z);
      const cells = onFloor.disk ? flClearCells(prep, onFloor) : null;
      const hwAll = Math.max(FL_SIZE.halfW, FL_SIZE.forkHalfW, loaded ? flLoadHalfW() : 0), uHi = Math.max(FL_SIZE.forkTip, loaded ? flLoadFront() : -1e9);
      if (!flHullOnCells(cells, S.x + q.x, S.z + q.z, f, sd, FL_SIZE.back, uHi, hwAll)) for (const [u0, u1, hw] of flRects(loaded)) {
        const nu = Math.max(1, Math.ceil((u1 - u0) / 0.25)), nv = Math.max(1, Math.ceil(2 * hw / 0.25));
        for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
          const u = u0 + (u1 - u0) * a / nu, v = -hw + 2 * hw * b / nv;
          const wx = S.x + q.x + f.x * u + sd.x * v, wz = S.z + q.z + f.z * u + sd.z * v;
          if (cells && flCellOk(cells, wx, wz)) continue;
          if (!onFloor(wx, wz)) return `off the paved ground at (${wx.toFixed(1)}, ${wz.toFixed(1)})`;
          // (the margin: within FL_MARGIN of an obstacle counts as touching it; obstacleProbe's d is the
          // distance outside it, so the footprint's edge samples cover the band round the truck)
          for (const o of near) if (obstacleProbe(o, wx, wz).d < (a === 0 || a === nu || b === 0 || b === nv ? FL_MARGIN : 0)) return `${o.flWhat || (o.hw !== undefined ? 'a wall or building' : 'something in the way')} at (${wx.toFixed(1)}, ${wz.toFixed(1)})`;
        }
      }
      // (on a deck upstairs the ground under the building is not what it stands on)
      if (!onFloor.deck && typeof getIslandGroundHeight === 'function') {
        const boxes = prep.groundBoxes === undefined ? (prep.groundBoxes = flGroundBoxes()) : prep.groundBoxes;
        const hs = [[FL_SIZE.back, -FL_SIZE.halfW], [FL_SIZE.back, FL_SIZE.halfW], [FL_SIZE.bodyFront, -FL_SIZE.halfW], [FL_SIZE.bodyFront, FL_SIZE.halfW]]
          .map(([u, v]) => flGroundHeight(S.x + q.x + f.x * u + sd.x * v, S.z + q.z + f.z * u + sd.z * v, boxes));
        const span = Math.hypot(FL_SIZE.bodyFront - FL_SIZE.back, 2 * FL_SIZE.halfW);
        if ((Math.max(...hs) - Math.min(...hs)) / span > 0.12) return `ground steeper than 12% at (${(S.x + q.x).toFixed(1)}, ${(S.z + q.z).toFixed(1)})`;
      }
      return null;
    }

// Poses along a list of axle points (Workshop grid): at each bend it turns on the spot (5 degree steps),
// forwards or backing, whichever is the smaller turn, then drives straight in 0.25-unit steps; at the end
// it turns to endRy (when given). { poses } or { fail } (every pose checked with hit).
function flPosesAlong(start, points, endRy, hit) {
      const poses = [start];
      let cur = flAxle(start), ry = start.ry;
      const push = () => poses.push(flFromAxle(cur, ry));
      const turnTo = h => {
        const d = Math.atan2(Math.sin(h - ry), Math.cos(h - ry)), n = Math.ceil(Math.abs(d) / FL_TURN_STEP), r0 = ry;
        for (let i = 1; i <= n; i++) { ry = r0 + d * i / n; push(); }
      };
      for (const p of points) {
        const dx = p.x - cur.x, dz = p.z - cur.z, L = Math.hypot(dx, dz);
        if (L < 0.05) continue;
        const h = Math.atan2(-dz, dx), turn = a => Math.abs(Math.atan2(Math.sin(a - ry), Math.cos(a - ry)));
        turnTo(turn(h) <= turn(h + Math.PI) ? h : h + Math.PI);
        const s0 = { ...cur }, n = Math.ceil(L / 0.25);
        for (let i = 1; i <= n; i++) { cur = { x: s0.x + dx * i / n, z: s0.z + dz * i / n }; push(); }
      }
      if (Number.isFinite(endRy)) turnTo(endRy);
      for (const q of poses) { const h = hit(q); if (h) return { fail: h, poses }; }
      return { poses };
    }

// The game's own route for the forklift between two world points (as if he were driving it)
function flRoadRoute(v, from, to) {
      if (typeof drvFindPath !== 'function') return null;
      const was = { riding: state.riding, mode: state.ridingMode };
      state.riding = v.id; state.ridingMode = 'land';
      let path = null;
      try { path = drvFindPath(from, to); } catch (e) { path = null; }
      state.riding = was.riding; state.ridingMode = was.mode;
      return path && path.length && Math.hypot(path[path.length - 1].x - to.x, path[path.length - 1].z - to.z) < 1 ? path : null;
    }

// The game's route between two world points made into checked poses. Where a pose touches something
// (its route keeps vehicles off buildings by the cell, not by this truck's width), a waypoint is put in
// 1.5 units out from what it touched and the route planned again through it (up to 6 times).
function flRoadPoses(v, startPose, fromW, toW, endAxleLocal, endRy, hit, prep) {
      const S = WORKSHOP_SITE, vias = [];
      let last = null;
      for (let tries = 0; tries < 7; tries++) {
        const stops = [fromW, ...vias, toW], pts = [];
        for (let i = 0; i < stops.length - 1; i++) {
          const r = flRoadRoute(v, stops[i], stops[i + 1]);
          if (!r) return { fail: 'no road route for the forklift' };
          pts.push(...r.slice(1));
        }
        const local = [...pts.map(q => ({ x: q.x - S.x, z: q.z - S.z })), endAxleLocal];
        const res = flPosesAlong(startPose, local, endRy, hit);
        if (!res.fail) return { ...res, vias: vias.length, pts: local };
        last = res;
        // where it touched: the first pose that hits, and the obstacle there
        const bad = res.poses.find(q => hit(q));
        const a = flAxle(bad), wx = S.x + a.x, wz = S.z + a.z;
        let best = null;
        for (const o of prep.near(wx, wz)) { const pr = obstacleProbe(o, wx, wz); if (!best || pr.d < best.d) best = { d: pr.d, nx: pr.nx, nz: pr.nz }; }
        if (!best) break;
        const via = { x: wx + best.nx * 1.5, z: wz + best.nz * 1.5 };
        // (in order along the route: before the stops after it)
        const along = q => { const d = (q.x - fromW.x) ** 2 + (q.z - fromW.z) ** 2; return d; };
        vias.push(via);
        vias.sort((p, q) => along(p) - along(q));
      }
      return last || { fail: 'no road route for the forklift' };
    }

// Everything the forklift must keep clear of outside and in the big hangar: the world's obstacles, the
// vehicles parked (not itself) and the builds in the big hangar, as world circles and boxes
function flWorldObstacles(v) {
      const out = (typeof worldObstacles !== 'undefined' ? worldObstacles : []).slice();
      const box = (obj, what) => {
        if (!obj || typeof THREE === 'undefined' || !THREE.Box3) return;
        // (what is solid of it: not a headlight's hidden beam cone, workshopbuilding.js wsSolidBox)
        let b = null;
        if (typeof wsSolidBox === 'function') b = wsSolidBox(obj);
        else try { b = new THREE.Box3().setFromObject(obj); } catch (e) { b = null; }
        if (!b || !b.min || !Number.isFinite(b.min.x) || !Number.isFinite(b.max.x)) return;
        out.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, hw: (b.max.x - b.min.x) / 2, hd: (b.max.z - b.min.z) / 2, rot: 0, flWhat: what });
      };
      if (typeof vehicleMeshes !== 'undefined') (state.vehicles || []).forEach(o => { if (o.id !== v.id) box(vehicleMeshes[o.id], `the parked ${String(o.name).replace(/^(an?|the)\s+/i, '').toLowerCase()}`); });
      if (typeof assemblyMeshes !== 'undefined') Object.values(assemblyMeshes).forEach(m => box(m, 'a build'));
      return out;
    }

// The big hangar's floor for the forklift: inside its walls, its back door and the yard just outside it
function flNorthFloor(x, z) {
      const H = NORTH_HANGAR;
      if (Math.abs(x - H.x) < H.w / 2 - 0.35 && Math.abs(z - H.z) < H.d / 2 - 0.35) return true;
      // the back door (4.4 wide, at the middle of the south wall) and the yard south of it
      if (Math.abs(x - H.x) < 2.2 - 0.1 && z > H.z + H.d / 2 - 0.6 && z < H.z + H.d / 2 + 0.6) return true;
      return z >= H.z + H.d / 2 + 0.6 && flPaved(x, z);
    }

// The whole run planned, legs as in forkliftPartsPlan; or { fail }
async function forkliftHaulPlan(site, v, p) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, H = NORTH_HANGAR;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      // (the freight elevator's edges only matter when its platform is away from floor 1)
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      const world = flWorldPrep(flWorldObstacles(v));
      const outHit = loaded => q => forkliftWorldHit(q, world, loaded);
      const northHit = loaded => q => forkliftWorldHit(q, world, loaded, flNorthFloor);
      // Layout 1: the way out is the hangar's rear door and the forklift road behind the hangar and the wing,
      // to the haul road. Inside, the Workshop's walls and machines (forkliftPoseHit, its floor plan includes
      // the rear doorway and the road); once outside the buildings, the world's obstacles and ground as well.
      const both = loaded => { const w = flPrep(base); return q => forkliftPoseHit(q, w, loaded) || (workshopAreaAt(S.x + q.x, S.z + q.z) ? null : forkliftWorldHit(q, world, loaded)); };
      // 1. the parts pallet, staged in the hangar's parking bay 1 (the same spot as for a build in bay 1)
      const { sources } = forkliftPartsSpots(p);
      const HG = WORKSHOP_HANGAR, RD = WORKSHOP_LAND.road, g = x => Math.round(x / FL_GRID) * FL_GRID;
      // (on the road's centre line: its 7.7 units are the loaded truck's 2.66-unit swing and the margin each side)
      const roadPose = flFromAxle({ x: g(HG.x + HG.rearDoor.x - S.x), z: g((RD.minZ + RD.maxZ) / 2 - S.z) }, 0);
      let toPick = null, out1 = null, toRoad = null, pick = null, stage = null, why = 'no source';
      for (const src of sources) {
        const pk = flPoseForLoad(src, src.ry), st = flLoadAt(pk);
        if (base.some(c => Math.hypot(c.x - st.x, c.z - st.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const a = await forkliftLeg(site, start, pk, base, false);
        if (a.fail) { why = `to the parts pallet: ${a.fail}`; continue; }
        const b = forkliftBackOut(pk, 2.0, base, true);
        if (b.fail) { why = `backing out with the pallet: ${b.fail}`; continue; }
        // 2. down the lane, out of the rear door onto the forklift road, heading east
        const c = await forkliftLeg(site, b.poses[b.poses.length - 1], roadPose, [], true, both(true));
        if (c.fail) { why = `out of the rear door with the pallet: ${c.fail}`; continue; }
        toPick = a; out1 = b; toRoad = c; pick = pk; stage = st; break;
      }
      if (!toRoad) return { fail: why };
      // 3. the haul road: the game's own route from the lane to just outside the big hangar's back door
      const doorOut = { x: H.x, z: H.z + H.d / 2 + 3.0 };
      // (east along the forklift road to its end in the pass first: the game's own route would cut north
      // across the slope behind the hangar)
      // (it turns north just past the road's end, on the pass's levelled ground, where its loaded swing and the
      // margin are clear of the wing's back corner by about a unit)
      const roadEnd = { x: g(RD.maxX + 1.5 - S.x), z: flAxle(roadPose).z };
      // (and on north into the pass, so the game's route carries on up it rather than back round the wing)
      const passIn = { x: roadEnd.x, z: g(RD.minZ - 8 - S.z) };
      const alongRoad = flPosesAlong(roadPose, [roadEnd, passIn], null, outHit(true));
      if (alongRoad.fail) return { fail: `along the forklift road: ${alongRoad.fail}` };
      const endPose = alongRoad.poses[alongRoad.poses.length - 1];
      const roadEndW = { x: S.x + passIn.x, z: S.z + passIn.z };
      const atDoor = flSnap({ x: doorOut.x - S.x, z: doorOut.z - S.z + FL_SIZE.axle }, Math.PI / 2);
      const haulUp = flRoadPoses(v, endPose, roadEndW, doorOut, flAxle(atDoor), Math.PI / 2, outHit(true), world);
      if (haulUp.fail) return { fail: `on the haul road: ${haulUp.fail}` };
      const haulOut = { poses: [...alongRoad.poses, ...haulUp.poses.slice(1)], pts: [roadEnd, passIn, ...haulUp.pts] };
      const atDoor2 = haulOut.poses[haulOut.poses.length - 1];
      // 4. in at the back door to beside the build, forks at it
      const { drops } = forkliftPartsSpots(p);
      let inside = null, drop = null, at = null, out2 = null;
      for (const d of drops) {
        const dp = flPoseForLoad(d, d.ry), la = flLoadAt(dp);
        if (!flNorthFloor(S.x + la.x, S.z + la.z)) continue;
        const leg = await forkliftLeg(site, flSnap(atDoor2, atDoor2.ry), dp, [], true, northHit(true));
        if (leg.fail) continue;
        const back = forkliftBackOut(dp, 2.0 + FL_MARGIN + 0.25, [], false, northHit(false));
        if (back.fail) continue;
        inside = leg; drop = dp; at = la; out2 = back; break;
      }
      if (!inside) return { fail: 'no clear way in the big hangar to beside the build' };
      // 5. back out of the big hangar, the haul road home, in at the hangar's rear door and back to the charger
      const withPallet = flWorldPrep([...flWorldObstacles(v), { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the parts pallet' }]);
      const outDoor = flSnap({ x: doorOut.x - S.x, z: doorOut.z - S.z + FL_SIZE.axle }, -Math.PI / 2);
      const toDoorOut = await forkliftLeg(site, out2.poses[out2.poses.length - 1], outDoor, [], false, q => forkliftWorldHit(q, withPallet, false, flNorthFloor));
      if (toDoorOut.fail) return { fail: `back out of the big hangar: ${toDoorOut.fail}` };
      // (home the same way it came: the corridor already checked with a pallet on, which is the wider load)
      const back = haulOut.pts.slice(0, -1).reverse();
      const haulHome = flPosesAlong(outDoor, [...back, flAxle(roadPose)], Math.PI, q => forkliftWorldHit(q, withPallet, false));
      if (haulHome.fail) return { fail: `on the haul road home: ${haulHome.fail}` };
      const atRoad = flSnap(haulHome.poses[haulHome.poses.length - 1], Math.PI);
      const home = await forkliftLeg(site, atRoad, start, [], false, both(false));
      if (home.fail) return { fail: `back in to the charger: ${home.fail}` };
      return { start, here, stage, from: 'parking bay 1 in the hangar', drop: at, north: true, legs: [
        { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: 'Through door 5 to the parts pallet in the hangar' },
        { kind: 'lift' },
        { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the pallet' },
        { kind: 'drive', poses: toRoad.poses, loaded: true, say: 'Down the lane and out of the rear door onto the forklift road', outside: true },
        { kind: 'drive', poses: haulOut.poses, loaded: true, say: 'Along the forklift road and up the haul road to the big hangar', outside: true },
        { kind: 'drive', poses: inside.poses, loaded: true, say: 'In at the big hangar\'s back door to the build', outside: true },
        { kind: 'lower' },
        { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the pallet', outside: true },
        { kind: 'drive', poses: toDoorOut.poses, loaded: false, say: 'Out of the big hangar', outside: true },
        { kind: 'drive', poses: haulHome.poses, loaded: false, say: 'Down the haul road home', outside: true },
        { kind: 'drive', poses: home.poses, loaded: false, say: 'In at the rear door, through door 5 and back to the charger', outside: true }
      ] };
    }

// How long a list of poses takes to drive (seconds), as forkliftDrivePoses times it
function flPosesSeconds(poses) {
      let t = 0;
      for (let i = 1; i < poses.length; i++) {
        const a = poses[i - 1], b = poses[i];
        t += Math.max(Math.hypot(b.x - a.x, b.z - a.z) / FL_SPEED, Math.abs(Math.atan2(Math.sin(b.ry - a.ry), Math.cos(b.ry - a.ry))) / FL_TURN_SPEED);
      }
      return t;
    }

// --- Step (b): a forklift and charger of the big hangar's own ------------------------------------------
// Jeremiah (2026-12-08): big-hangar jobs get their own forklift, so the shop's stays in the shop. It is not
// given: he buys it from his own wallet through the Post Office (a used 2 t electric counterbalance truck
// with its charger), it comes in the mail like anything else, and once he has picked it up he goes to the
// big hangar and puts the charger up on the back wall before it is used.
// Price: used 2 t (4,000 lb) electric counterbalance trucks are listed at about $13,000-$23,000; Machinio
// lists the Toyota 8FBE20U this one is sized on at $20,950-$23,400. $21,500 with its charger.
const FORKLIFT_NORTH_PRICE = 21500;
const FORKLIFT_NORTH_SELLER = 'Okanagan Lift Truck Sales';
const FORKLIFT_NORTH_DELIVERY_HOURS = 4;          // world hours from the order to the Post Office

function theNorthForklift() {
      return (state.vehicles || []).find(v => FORKLIFT_RE.test(v.name) && FORKLIFT_NORTH_RE.test(v.name)) || null;
    }

// Its charger: on the big hangar's back (south) wall at parking 3, the truck parked in that bay facing east
// (world coordinates; the big hangar is js/workshopnorth.js, loaded later, so worked out when asked)
function forkliftNorthCharger() {
      const H = NORTH_HANGAR, S = WORKSHOP_SITE;
      // (facing east: he gets on from the north side, the open floor, not from against the wall; the charger
      // is behind it, at its counterweight)
      const park = flSnap({ x: H.x + 17.5 - S.x, z: H.z + H.d / 2 - 3.4 - S.z }, 0);
      return { x: H.x + 14.6, z: H.z + H.d / 2 - 0.45, ry: -Math.PI / 2, park: { x: S.x + park.x, z: S.z + park.z, rotY: 0 } };
    }
const FORKLIFT_NORTH_CHARGER = { get park() { return forkliftNorthCharger().park; } };

let forkliftNorthChargerGroup = null;
function buildForkliftNorthCharger3D() {
      if (forkliftNorthChargerGroup || typeof scene === 'undefined' || !scene || typeof NORTH_HANGAR === 'undefined') return;
      const C = forkliftNorthCharger(), y = WORKSHOP_PAD_Y + 0.12;
      const g = forkliftNorthChargerGroup = new THREE.Group();
      g.position.set(C.x, y, C.z);
      g.rotation.y = C.ry;
      g.userData.isWorkshop = true;
      mmRBox(g, 0.25, 0.8, 0.55, 'lightGrey', 0, 1.0, 0, { r: 0.03 });
      const bar = mmBox(g, 0.02, 0.5, 0.08, mmGlow('window'), -0.13, 1.15, 0.15);
      bar.material.emissive.setHex(0x22c55e);
      mmBox(g, 0.05, 1.6, 0.05, 'steel', 0.08, 1.8, -0.2);
      const cable = mmCable(g, [[-0.13, 1.0, -0.1], [-0.3, 0.7, -0.05], [-0.25, 0.85, -0.12], [-0.4, 0.4, -0.1], [-0.42, 0.32, -0.1]], 0.02, 'rubber');
      const plug = mmRBox(g, 0.12, 0.1, 0.16, 'red', -0.42, 0.25, -0.1, { r: 0.02 });
      g.userData = { bar, cable, plug, isWorkshop: true };
      const pk = new THREE.Group();
      pk.position.set(C.park.x, y, C.park.z);
      pk.rotation.y = C.park.rotY;
      [[0, -1.25, 4.0, 0.08], [0, 1.25, 4.0, 0.08], [-2.0, 0, 0.08, 2.5], [2.0, 0, 0.08, 2.5]].forEach(([dx, dz, w, d]) => mmBox(pk, w, 0.01, d, 'stripe', dx, 0.006, dz));
      mmLabel(pk, 'FORKLIFT 2 CHARGING', 1.6, 0.3, 0, 0.02, 0.6, { bg: '#b9bab5', fg: '#1d4ed8' }).rotation.x = -Math.PI / 2;
      scene.add(g, pk);
      g.userData.pk = pk;
      addObstacle({ x: C.x, z: C.z, r: 0.4, workshop: true, north: true });
    }

// The order: placed once he needs it (a part for a build in the big hangar, no forklift of its own) and can
// pay for it; paid from his wallet then and there; the mail comes FORKLIFT_NORTH_DELIVERY_HOURS later
function forkliftNorthOrder() {
      if (theNorthForklift() || (state.workshop && state.workshop.northForkliftOrder)) return false;
      if (typeof walletCanAfford !== 'function' || !walletCanAfford(FORKLIFT_NORTH_PRICE)) {
        const said = 'forklift-north-saving';
        if (typeof activityCoolingDown !== 'function' || !activityCoolingDown(said)) {
          state.speechBubble = `The big hangar needs a forklift of its own. A good used one is about $${FORKLIFT_NORTH_PRICE.toLocaleString('en-US')} with its charger; I have ${typeof walletMoney === 'function' ? walletMoney(walletBalance()) : 'less than that'}. I'll save up.`;
          if (typeof coolDownActivity === 'function') coolDownActivity(said, 6 * 60 * 60 * 1000);
        }
        return false;
      }
      if (!walletSpend(FORKLIFT_NORTH_PRICE, `A used electric forklift and charger for the big hangar (${FORKLIFT_NORTH_SELLER})`, 'workshop')) return false;
      const hourMs = (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 12 * 3600000) / 24;
      state.workshop.northForkliftOrder = { at: Date.now(), price: FORKLIFT_NORTH_PRICE, arrivesAt: Date.now() + FORKLIFT_NORTH_DELIVERY_HOURS * hourMs, posted: false };
      state.speechBubble = `I bought a used electric forklift and its charger for the big hangar: $${FORKLIFT_NORTH_PRICE.toLocaleString('en-US')} from my own earnings. It comes to the Post Office in about ${FORKLIFT_NORTH_DELIVERY_HOURS} hours.`;
      state.diaryEntries.unshift({ time: 'At the Workshop', location: 'his Workshop', mood: '🏗️ Bought a second forklift',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, my big hangar's builds need heavy parts moved, and the shop's forklift should stay in the shop. I bought a used electric forklift with its charger from ${FORKLIFT_NORTH_SELLER} for $${FORKLIFT_NORTH_PRICE.toLocaleString('en-US')}, paid from my wallet. It comes by mail.` });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      if (typeof renderAllUI === 'function') renderAllUI();
      return true;
    }

// Every so often: a paid order whose time has come goes to the Post Office; a forklift picked up from
// there gets its charger put up in the big hangar
function forkliftNorthTick() {
      const O = state.workshop && state.workshop.northForkliftOrder;
      if (O && !O.posted && Date.now() >= O.arrivesAt && typeof postMail === 'function') {
        const e = postMail({ kind: 'gift', from: FORKLIFT_NORTH_SELLER, name: FORKLIFT_NORTH_NAME, category: 'vehicle', emoji: '🏗️', note: `Paid in full from Kelo-1's wallet ($${O.price.toLocaleString('en-US')}): a used 2 t electric forklift with its charger, for the big hangar.` });
        if (e) { O.posted = true; O.mailId = e.id; if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
      }
      const v = theNorthForklift();
      if (v && !v.setUp && !forkliftBusy && !(state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping)) {
        if (typeof doWhenFree === 'function') doWhenFree(() => forkliftNorthSetUp(), { key: 'forklift-north-setup' });
        else forkliftNorthSetUp();
      }
      if (v && v.setUp) buildForkliftNorthCharger3D();
    }
if (typeof perfEvery === 'function') perfEvery(5000, forkliftNorthTick);

// He walks to the big hangar, puts the charger up on the back wall by parking 3 and plugs the new forklift in
async function forkliftNorthSetUp() {
      const v = theNorthForklift();
      if (!v || v.setUp || forkliftBusy) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      forkliftBusy = true;
      state.isPracticing = true;
      try {
        const C = forkliftNorthCharger();
        const spot = { x: C.x, z: C.z - 1.2 };
        state.moodEmoji = '🔌';
        state.moodTitle = 'Putting up the big hangar\'s forklift charger';
        state.speechBubble = 'The new forklift is here. Its charger goes on the big hangar\'s back wall, by parking 3.';
        if (typeof renderAllUI === 'function') renderAllUI();
        if (Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) > 14 && typeof travelTo === 'function') await travelTo(spot, 'Heading to the big hangar');
        state.targetPos = { ...spot };
        await waitForArrival(90000);
        if (Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) > 2.5) return false;
        state.botRotY = Math.atan2(C.x - state.botPos.x, C.z - state.botPos.z);
        state.moodTitle = 'Mounting the charger, running the cable, plugging the forklift in';
        if (typeof renderAllUI === 'function') renderAllUI();
        await new Promise(r => setTimeout(r, 6000));
        buildForkliftNorthCharger3D();
        // (the truck into its charging box)
        Object.assign(v, { x: C.park.x, z: C.park.z, rotY: C.park.rotY, plugged: true, setUp: Date.now() });
        if (!Number.isFinite(v.charge)) v.charge = 60;
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        forkliftChargerShow(v, forkliftNorthChargerGroup);
        state.diaryEntries.unshift({ time: 'In the big hangar', location: 'his big hangar', mood: '🔌 Set up forklift 2',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: 'Dear Diary, I picked up the big hangar\'s new forklift at the Post Office, put its charger up on the back wall by parking 3 and plugged it in. Big-hangar jobs use it now; the shop\'s forklift stays in the shop.' });
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        return true;
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
      }
    }

// A run in the big hangar: the parts pallet (delivered in at the back door, waiting in parking 4) to beside
// the build, and back to the charger, all on the big hangar's floor
async function forkliftNorthPlan(site, v, p) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, H = NORTH_HANGAR;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      const others = flWorldObstacles(v);
      const hit = loaded => { const w = flWorldPrep(others); return q => forkliftWorldHit(q, w, loaded, flNorthFloor); };
      const park4 = northHangarBays('parking').find(b => b.key === 'park4') || northHangarBays('parking')[1];
      const stageW = { x: park4.x - S.x, z: park4.z - S.z - 0.6 };
      const { drops } = forkliftPartsSpots(p);
      let why = 'no source';
      for (const ry of [-Math.PI / 2, Math.PI / 2, 0, Math.PI]) {
        const pick = flPoseForLoad(stageW, ry), stage = flLoadAt(pick);
        const toPick = await forkliftLeg(site, start, pick, [], false, hit(false));
        if (toPick.fail) { why = `to the parts pallet: ${toPick.fail}`; continue; }
        const out1 = forkliftBackOut(pick, 2.0, [], true, hit(true));
        if (out1.fail) { why = `backing out with the pallet: ${out1.fail}`; continue; }
        for (const d of drops) {
          const drop = flPoseForLoad(d, d.ry), at = flLoadAt(drop);
          if (!flNorthFloor(S.x + at.x, S.z + at.z)) continue;
          const toDrop = await forkliftLeg(site, out1.poses[out1.poses.length - 1], drop, [], true, hit(true));
          if (toDrop.fail) { why = `to the build: ${toDrop.fail}`; continue; }
          const out2 = forkliftBackOut(drop, 2.0 + FL_MARGIN + 0.25, [], false, hit(false));
          if (out2.fail) continue;
          const withPallet = flWorldPrep([...others, { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the parts pallet' }]);
          const home = await forkliftLeg(site, out2.poses[out2.poses.length - 1], start, [], false, q => forkliftWorldHit(q, withPallet, false, flNorthFloor));
          if (home.fail) { why = `back to the charger: ${home.fail}`; continue; }
          return { start, here, stage, from: 'parking 4 in the big hangar', drop: at, floorY: WORKSHOP_PAD_Y + 0.12, charger: forkliftNorthChargerGroup, place: 'his big hangar',
            story: 'I drove the big hangar\'s own forklift from its charger, picked the pallet up, set it down beside the build and plugged the forklift back in', legs: [
            { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: 'To the parts pallet in parking 4', outside: true },
            { kind: 'lift' },
            { kind: 'back', poses: out1.poses, loaded: true, say: 'Backing out with the pallet', outside: true },
            { kind: 'drive', poses: toDrop.poses, loaded: true, say: 'Carrying the parts to the build bay', outside: true },
            { kind: 'lower' },
            { kind: 'back', poses: out2.poses, loaded: false, say: 'Backing away from the pallet', outside: true },
            { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger', outside: true }
          ] };
        }
      }
      return { fail: why };
    }

// The big-hangar run itself: he walks to the forklift there, sits in, and drives the planned run (the
// Workshop's driving seat and pose, without a trip into the Workshop); afterwards he steps off beside it
async function forkliftNorthCarry(p, sub) {
      const v = theNorthForklift();
      forkliftNorthCarry.why = null;
      if (!v || !v.setUp || forkliftBusy || typeof vehicleMeshes === 'undefined' || !vehicleMeshes[v.id]) { forkliftNorthCarry.why = 'not set up, busy, or not drawn'; return false; }
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) { forkliftNorthCarry.why = 'he has not learned to drive it'; return false; }
      if (forkliftCharge(v) < 15) { forkliftNorthCarry.why = 'battery low'; return false; }
      const what = `${String(sub.name || 'build').toLowerCase()} parts`;
      forkliftBusy = true;
      const board = boardingSpot(v);
      let seated = false;
      try {
        if (Math.hypot(state.botPos.x - board.x, state.botPos.z - board.z) > 14 && typeof travelTo === 'function') await travelTo(board, 'Heading to the big hangar\'s forklift');
        // (the last steps to its seat side; kept to that spot if something else tries to send him elsewhere)
        for (let i = 0; i < 6 && Math.hypot(state.botPos.x - board.x, state.botPos.z - board.z) > 1; i++) {
          state.targetPos = { x: board.x, z: board.z };
          state.moodTitle = 'Walking to the big hangar\'s forklift';
          await waitForArrival(30000);
        }
        if (Math.hypot(state.botPos.x - board.x, state.botPos.z - board.z) > 2.5) { forkliftNorthCarry.why = `could not walk to the forklift (at ${state.botPos.x.toFixed(1)}, ${state.botPos.z.toFixed(1)}; its seat side ${board.x.toFixed(1)}, ${board.z.toFixed(1)})`; return false; }
        // (in the seat: the Workshop's ride code places him on the truck every frame)
        seated = true;
        // (the trip's building is the big hangar itself: his feet find its floor)
        const hangarGroup = typeof wnBuilt !== 'undefined' && wnBuilt.hangar ? wnBuilt.hangar : null;
        if (!hangarGroup) { forkliftNorthCarry.why = 'the big hangar is not built'; return false; }
        Object.assign(indoorTrip, { active: true, site: { group: hangarGroup }, pos: { x: state.botPos.x, y: getIslandGroundHeight(state.botPos.x, state.botPos.z), z: state.botPos.z },
          rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0 });
        Object.assign(workshopTrip, { active: true, vehicle: v, floor: 1 });
        const say = (title, speech) => { state.moodTitle = String(title).slice(0, 80); if (speech) state.speechBubble = speech; if (typeof renderAllUI === 'function') renderAllUI(); };
        say('Forklift 2: working out the way', `Working out a clear way for the big hangar's forklift with the ${what}.`);
        const plan = await forkliftNorthPlan(null, v, p);
        workshopTrip.forkliftPlan = plan;
        if (plan.fail) { say('The forklift does not fit that way', `I can't get the forklift through with the ${what}: ${plan.fail}. I'll carry them by hand.`); return false; }
        await forkliftRunPlan(v, plan, p, what, say);
        return true;
      } finally {
        if (seated) {
          // (he climbs off beside the truck, where it now stands)
          const b2 = boardingSpot(v);
          Object.assign(workshopTrip, { active: false, vehicle: null, vehPose: null, forkliftLeg: null });
          indoorTrip.active = false; indoorTrip.site = null; indoorTrip.pose = null;
          state.botPos = { x: v.x, z: v.z };
          vehClimbStart(v, 'out', state.botPos, b2); await vehWaitClimb();
          state.targetPos = { ...state.botPos };
        }
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        forkliftBusy = false;
      }
    }

// After a reload: a pallet the forklift set down with a sheet still on it (its record's .sheet; an old save's record
// of plywood or MDF sheet stock, without one, gets the real 2440 x 1220 x 18 mm sheet) is drawn again where it
// stands, sheet and all, when the north building is built (at load, before anything is shown). The bed run's
// pallet search (forkliftSheetBedPlan) finds it there, so nothing is drawn or swapped in front of him later.
function flRestoreSheetPallets(g) {
      const recs = (state.workshop && Array.isArray(state.workshop.pallets)) ? state.workshop.pallets : [];
      if (typeof scene === 'undefined' || !scene || typeof NORTH_BUILDING === 'undefined') return 0;
      const B = NORTH_BUILDING;
      let n = 0;
      recs.forEach(r => {
        if (!r || !Number.isFinite(r.x) || !Number.isFinite(r.z)) return;
        const words = String(r.what || '').toLowerCase();
        const sheet = r.sheet || (/(plywood|\bmdf\b).*sheet|sheet stock/.test(words) && !/empty/.test(words) ? { ...FL_SHEET_DEFAULT, material: /mdf/.test(words) ? 'mdf' : 'plywood' } : null);
        if (!sheet) return;
        if (!inNorthBuilding(r.x, r.z)) return;
        if (scene.children.some(o => o && o.userData && o.userData.isPallet && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.3)) return;
        const f = r.floor || 1, pal = palletModel(words, { sheet });
        pal.scale.setScalar(FORKLIFT_SCALE);
        pal.userData.isPallet = true; pal.userData.record = r;
        pal.position.set(r.x, (g && g.position ? g.position.y : WORKSHOP_PAD_Y) + B.floors[f - 1], r.z);
        pal.rotation.y = Number.isFinite(r.ry) ? r.ry : 0;
        scene.add(pal);
        n++;
      });
      return n;
    }
if (typeof northRestoreSkids === 'function') {
  const baseRestoreSkids = northRestoreSkids;
  northRestoreSkids = function (g) {
    const r = baseRestoreSkids(g);
    try { flRestoreSheetPallets(g); } catch (e) { console.warn('north sheet pallets', e); }
    return r;
  };
}
