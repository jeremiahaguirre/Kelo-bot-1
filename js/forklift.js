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
// fork face (3.28 units), forks 1.05 m, overhead guard 2.17 m (Kelo-1 sits under it). (The guard height is
// not from that listing; its 'mast lowered' height is about 1.97 m.)
const FORKLIFT_SCALE = 1.5;
const FORKLIFT_RACK_Y = 2.4;      // the underside of the racking's upper beams (world units, about 1.5 m); their top
const FORKLIFT_RACK_TOP = FORKLIFT_RACK_Y + 0.12;   // is what a pallet up there stands on
// The forks and the pallet, one set of numbers for the drawn model, forklift.glb (tools/blender/vehicles/forklift.py) and
// every pick-up and set-down (model units; BUG-169). Forks: 40 mm thick, their underside 5 cm off the floor with the
// carriage right down (mast foot 0.05 + bottom 0.005 = 5.2 cm), so they go into a pallet's openings (2.2 to 9.9 cm).
const FL_TINE = { foot: 0.05, bottom: 0.005, top: 0.048, back: 0.113, tip: 1.23, side: 0.25, w: 0.12, mastX: 1.05 };
// Pallet: 1200 x 1000 x 143 mm, nine blocks (four-way entry); under: the deck's underside over its foot
const FL_PALLET = { l: 1.28, w: 1.0667, board: 0.0235, block: 0.1333, under: 0.1055 };
const FL_PALLET_DECK = 0.1525;            // the pallet's deck top above its foot
const FL_CARRY_H = 0.2;                   // the carriage's height loaded (forks 24 cm up), driving empty 0.1 (15 cm)
const FL_EMPTY_H = 0.1;
// The mast's two stages: the carriage's height at which it is at the inner stage's top (its plate's top 0.58 over it, the
// rails' 2.35), and the most it goes up with the inner stage raised (the forks' top then 4.1 units, 2.6 m, over the floor)
const FL_STAGE = 1.77, FL_MAST_MAX = 2.65;
function flStageAt(h) { return Math.max(0, h - FL_STAGE); }
const FL_LIFT_SPEED = 0.45;               // the forks' pace, units a second (est. 0.28 m/s laden)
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
      mast.position.set(FL_TINE.mastX, FL_TINE.foot, 0);
      // (two stages: the outer channels stay; the inner stage stands in them until the carriage is at its top, then
      // rises with it, flStageAt. The outer cross members are behind the inner rails)
      const inner = group();
      [-1, 1].forEach(s => {
        mmBox(mast, 0.08, 2.4, 0.1, 'castIron', 0, 0, s * 0.38);
        mmCyl(mast, 0.035, 1.5, 'castIron', -0.075, 0.8, s * 0.27);
        mmBox(inner, 0.06, 2.3, 0.04, 'castIron', 0.02, 0.05, s * 0.31);
        mmBox(inner, 0.015, 1.4, 0.03, 'steel', -0.02, 0.4, s * 0.12);
        mmCyl(inner, 0.022, 1.75, 'chrome', -0.075, 1.425, s * 0.27);
      });
      [0.02, 1.17, 2.35].forEach(y => mmBox(mast, 0.05, 0.06, 0.86, 'castIron', -0.045, y, 0));
      [0.12, 2.26].forEach(y => mmBox(inner, 0.05, 0.06, 0.6, 'castIron', 0, y, 0));
      mmCyl(inner, 0.05, 1.5, 'castIron', -0.03, 0.93, 0);
      mmCyl(inner, 0.03, 0.4, 'chrome', -0.03, 1.85, 0);
      mast.add(inner);
      const carriage = group();
      mmBox(carriage, 0.06, 0.55, 0.9, 'anthracite', 0.07, 0.03, 0);
      for (let i = 0; i < 6; i++) mmBox(carriage, 0.03, 0.5, 0.03, 'black', 0.08, 0.58, -0.36 + i * 0.144);
      mmBox(carriage, 0.03, 0.03, 0.9, 'black', 0.08, 1.08, 0);
      // (each fork on its own: they slide along the carriage's bar, set wider or closer by hand for a load,
      // carriage.userData.tines; 0.25 each side as they stand)
      const T = FL_TINE;
      carriage.userData.tines = [-T.side, T.side].map(z => {
        const t = group();
        t.position.z = z;
        mmBox(t, T.tip - 0.07, T.top - T.bottom, T.w, 'castIron', (T.tip + 0.07) / 2, T.bottom, 0);
        mmBox(t, T.back - 0.07, 0.4, T.w, 'castIron', (T.back + 0.07) / 2, 0.03, 0);
        carriage.add(t);
        return t;
      });
      // (what it carries: this group's origin is on the forks' top, under the middle of a pallet standing against their
      // shanks, flOnForks)
      const load = group();
      load.position.set(FL_SIZE.load / FORKLIFT_SCALE - T.mastX, T.top, 0);
      carriage.add(load);
      mast.add(carriage);
      b.add(mast);
      b.traverse(o => { if (o.isMesh) o.castShadow = true; });
      b.scale.setScalar(FORKLIFT_SCALE);
      // (matched to forklift.glb at rest, whatever they are doing when it has loaded: js/vehicleglb.js vglbPlan)
      // (the inner stage goes by where the carriage is drawn, on every walk of the scene: js/vehicles.js eases the carriage)
      inner.updateMatrix = function () { this.position.y = flStageAt(carriage.position.y); THREE.Object3D.prototype.updateMatrix.call(this); };
      [mast, carriage, inner].forEach(o => { o.userData.restPos = o.position.clone(); });
      const F = FORKLIFT_SCALE;
      const fl = miniature(b, { seat: { x: -0.3 * F, y: (1.0 * 1.6 / 1.5) * F - (typeof KELO_SIT_OFFSET === 'number' ? KELO_SIT_OFFSET : 0.3), z: 0 }, mast, mastInner: inner, carriage, load, beacon, rigid: true, forkL: carriage.userData.tines[0], forkR: carriage.userData.tines[1] });
      if (typeof machineMergeStatic === 'function') machineMergeStatic(fl);
      return fl;
    }

// Loads that travel on their own skid instead of a 1.2 x 1.0 m pallet (js/machinemodels.js castingSkidModel): the
// GM-2-5AX's casting. Its size on the forks (world units: x along the forks, z across) and its weight (kg).
// The finished part the jib sets back on that skid (js/workshopnorth.js northJibUnloadPart; the GM-2-5AX's products
// are 'gantry-milled ...', once 'Taurus-machined ...') goes on it too; its weight is taken as the casting's (machining only takes metal off).
const FL_SKID_LOADS = [{ re: /casting/i, supply: 'bigCasting', size: () => GM_SKID }, { re: /taurus-machined|gantry-milled/i, supply: 'bigCasting', size: () => GM_SKID }];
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
        w.userData.flPallet = true;
        return w;
      }
      const g = group(), P = FL_PALLET, D = FL_PALLET_DECK, geo = flPalletGeos();
      g.userData.flPallet = true;   // (js/liftsolid.js)
      // (five deck boards along it, then three rows across: its three blocks, the board over them and the one under them)
      for (let i = 0; i < 5; i++) g.add(at(mesh(geo.board, 0xc89b62), 0, D - P.board / 2, (i - 2) * (P.w - 0.15) / 4));
      [-1, 0, 1].forEach(s => g.add(at(mesh(geo.row, 0xa47f55), s * (P.l - P.block) / 2, 0, 0)));
      g.children.forEach((m, i) => { m.userData.sharedGeometry = true; if (i % 5) m.material = g.children[i < 5 ? 0 : 5].material; });
      const w = String(what || '');
      // (a real-size sheet, opts.sheet: one mesh, the pallet's ninth child, flSheetMesh)
      if (opts.sheet) { g.add(flSheetMesh(flSheetSpec(opts.sheet))); return g; }
      // (every load stands on the deck)
      const on = (bw, bh, bd, col, x = 0, y = 0, extra) => g.add(at(mesh(new THREE.BoxGeometry(bw, bh, bd), col, extra), x, D + y + bh / 2, 0));
      if (/empty/.test(w)) return g;
      if (/glass/.test(w)) for (let i = 0; i < 6; i++) on(0.5, 0.2, 0.35, 0xe5e7eb, -0.3 + (i % 2) * 0.6, Math.floor(i / 2) * 0.2);
      else if (/lumber/.test(w)) for (let i = 0; i < 4; i++) on(1.15, 0.085, 0.9, 0xd9b27c, 0, i * 0.09);
      else if (/sheet/.test(w)) on(1.15, 0.2, 0.9, 0xc9ced4, 0, 0, { metalness: 0.8, roughness: 0.3 });
      else if (/engine/.test(w)) { on(0.7, 0.5, 0.55, 0x1f2937); on(0.5, 0.15, 0.35, 0xc62828, 0, 0.5); }
      else on(1.0, 0.6, 0.8, 0x8a6a45);
      if (/glass|lumber/.test(w)) g.children.slice(9).forEach(m => { m.material = g.children[8].material; });
      return g;
    }
let flPalletGeoCache = null;
function flPalletGeos() {
      if (flPalletGeoCache) return flPalletGeoCache;
      const P = FL_PALLET, D = FL_PALLET_DECK, unit = new THREE.BoxGeometry(1, 1, 1);
      const m = (w, h, d, y, z) => new THREE.Matrix4().makeTranslation(0, y + h / 2, z).multiply(new THREE.Matrix4().makeScale(w, h, d));
      const top = D - 2 * P.board, zs = [-1, 0, 1].map(s => s * (P.w - P.block) / 2);
      const row = copiesJoined(unit, [m(P.block, P.board, P.w, top, 0), m(P.block, P.board, P.w, 0, 0), ...zs.map(z => m(P.block, top - P.board, P.block, P.board, z))]);
      return (flPalletGeoCache = { row, board: new THREE.BoxGeometry(P.l, P.board, 0.15) });
    }
// How far a load's lifting face (what the forks bear on) is over its foot, world units: the skid's boards on its
// runners, the pallet's deck; its own number where it stands turned a quarter (js/welding.js weldPalletModel)
function flUnder(load, v = null) {
      const u = load && load.userData || {};
      if (Number.isFinite(u.forkUnder)) return u.forkUnder * FORKLIFT_SCALE;
      if (v && !u.skid) {   // (taken from its long side its rows run along the forks: they bear on the deck boards)
        const a = new THREE.Vector3(1, 0, 0).applyQuaternion(load.getWorldQuaternion(new THREE.Quaternion())), f = flFwd(vehicleMeshes[v.id].rotation.y);
        if (Math.abs(a.x * f.x + a.z * f.z) < 0.7) return (FL_PALLET_DECK - FL_PALLET.board) * FORKLIFT_SCALE;
      }
      return u.skid && typeof GM_SKID !== 'undefined' ? GM_SKID.runner[1] * 1.6 : FL_PALLET.under * FORKLIFT_SCALE;
    }
// A load put on the forks as they carry it: its lifting face on the tines, its middle where a pallet's is
function flOnForks(v, load) {
      const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id], L = m && m.userData.load;
      if (!L) return false;
      if (load.parent) load.parent.remove(load);
      load.scale.setScalar(1);
      load.rotation.set(0, 0, 0);
      load.position.set(0, -flUnder(load) / FORKLIFT_SCALE, 0);
      L.add(load);
      return true;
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
      floorWords(pk, 'FORKLIFT CHARGING', 1.6, 0.3, 0, 0, 0.6, { fg: '#1d4ed8' });
      scene.add(pk);
      g.userData = { bar, cable, plug };
      // Pallet racking along the wing's back wall, two levels of pallets (its own group, at its spot)
      const r = PALLET_RACK;
      const rack = new THREE.Group();
      rack.position.set(r.x, y, r.z);
      rack.userData.isWorkshop = true;
      scene.add(rack);
      // (one bay on a 2.9 m beam: its floor level is open for the welding's empty pallets, js/weldcrane.js WELD_SPARES)
      // (a real bay: two beams, front and back, and a braced upright frame of two posts each side, 1.05 m deep, est.; the
      // pallets stand across the beams, their ends out over them, and are their own things: flRackDraw)
      const RD = 0.78;
      [-1, 1].forEach(s => mmBox(rack, r.w, 0.12, 0.09, 'orange', 0, FORKLIFT_RACK_Y, s * RD));
      [-1, 1].forEach(s => {
        [-1, 1].forEach(e => mmBox(rack, 0.12, 3.9, 0.1, 'blue', s * r.w / 2, 0, e * RD));
        [0.3, 1.5, 2.7, 3.7].forEach(h => mmBox(rack, 0.06, 0.06, 2 * RD, 'blue', s * r.w / 2, h, 0));
      });
      mmLabel(rack, 'PALLET RACKING', 1.4, 0.25, 0, FORKLIFT_RACK_Y - 0.065, RD + 0.06, { bg: '#ea580c', fg: '#fff' });
      g.userData.rack = rack;
      flRackDraw();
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

async function forkliftAnim(ms, fn, drive = null) {
      // (one slow frame moves it on by a tenth of a second at the most: js/scene.js keloClock. A drive, { v, at(k) }, waits for
      // what stands in its way, js/vehiclesolid.js; false when that does not go away)
      const ran = drive && typeof vsClock === 'function' ? vsClock(drive.v, t => drive.at(ms > 0 ? Math.min(1, t / ms) : 1), typeof lsClockOpts === 'function' ? await lsClockOpts(drive.v, drive.own) : undefined) : keloClock();
      for (;;) {
        if (ran.over && ran.over()) return false;
        const k = ms > 0 ? Math.min(1, ran() / ms) : 1;
        fn(k);
        if (k >= 1) return;
        await keloNextFrame();
      }
    }

// Mast: height of the forks (0..2) and tilt (radians, + back)
function forkliftMast(v, h, tilt) {
      const m = vehicleMeshes[v.id];
      if (!m || !m.userData.carriage) return;
      m.userData.carriage.position.y = Math.min(h, FL_MAST_MAX);
      m.userData.mast.rotation.z = tilt;
    }

// --- The forks against the load, measured on the model as it is drawn (BUG-169) ---------------------------
// The drawn mast and carriage follow what is set at a cylinder's pace (js/vehicles.js HYDRAULIC_PARTS), and the truck
// leans on its springs: so every height is worked out from where the parts are now, again each frame, and a movement
// is only over once they are there.
// The tilt that has the forks level, however the truck stands
function flLevelTilt(v) {
      const u = vehicleMeshes[v.id].userData;
      u.carriage.updateWorldMatrix(true, false);
      const y = new THREE.Vector3(1, 0, 0).transformDirection(u.carriage.matrixWorld).y;
      return u.mast.rotation.z - Math.asin(Math.max(-1, Math.min(1, y)));
    }
// The carriage height that puts point `p` of `obj` (on the carriage or the load) at world height y with the mast at `tilt`
function flMastForPoint(v, obj, p, y, tilt = null) {
      const m = vehicleMeshes[v.id], car = m && m.userData.carriage, mast = m && m.userData.mast;
      if (!car || !obj || !obj.localToWorld) return null;
      const t0 = mast.rotation.z, h0 = car.position.y, q = new THREE.Vector3();
      if (Number.isFinite(tilt)) mast.rotation.z = tilt;
      const at = h => { car.position.y = h; obj.updateWorldMatrix(true, false); return obj.localToWorld(q.copy(p)).y; };
      const y0 = at(0), y1 = at(1);
      mast.rotation.z = t0; car.position.y = h0; obj.updateWorldMatrix(true, false);
      return Math.abs(y1 - y0) < 1e-6 ? null : (y - y0) / (y1 - y0);
    }
const FL_ORIGIN = Object.freeze({ x: 0, y: 0, z: 0 });
// Mast and carriage to goal() ({ h, t }, asked again each frame) at the forks' pace, and until they are there
async function flMastTo(v, goal, minMs = 500) {
      const m = vehicleMeshes[v.id], u = m && m.userData;
      if (!u || !u.carriage || !u.mast) return;
      const h0 = u.carriage.position.y, t0 = u.mast.rotation.z, g0 = goal();
      const ms = Math.max(minMs, Math.abs(g0.h - h0) * FORKLIFT_SCALE / FL_LIFT_SPEED * 1000, Math.abs(g0.t - t0) / 0.08 * 700);
      await forkliftAnim(ms, k => { const e = k * k * (3 - 2 * k), g = goal(); forkliftMast(v, h0 + (g.h - h0) * e, g.level ? g.t : t0 + (g.t - t0) * e); });
      const ran = keloClock();
      do {
        await keloNextFrame();
        const g = goal();
        if (Math.abs(u.carriage.position.y - g.h) < 3e-4 && Math.abs(u.mast.rotation.z - g.t) < 3e-4) break;
        forkliftMast(v, g.h, g.t);
      } while (ran() < 4000);
    }
// How high the carriage goes to put the forks into the openings under a standing load (level): in the middle of the
// opening (on the floor the forks are 4 cm off it then)
function flEntryH(v, load) {
      const y = load.getWorldPosition(new THREE.Vector3()).y, u = flUnder(load, v), thick = (FL_TINE.top - FL_TINE.bottom) * FORKLIFT_SCALE;
      // (over a pallet's bottom boards; under a skid or on its runners there are none)
      const clear = (u - (load.userData.skid ? 0 : FL_PALLET.board * FORKLIFT_SCALE) - thick) / 2;
      return Math.max(-0.03, flMastForPoint(v, vehicleMeshes[v.id].userData.load, FL_ORIGIN, y + u - clear, flEntryTilt(v, load)));
    }
// The mast's tilt that has the forks along the load's own openings: level, or as it lies on a slope (js/projects.js megaForkPallet)
function flEntryTilt(v, load) {
      const f = flFwd(vehicleMeshes[v.id].rotation.y), up = new THREE.Vector3(0, 1, 0).applyQuaternion(load.getWorldQuaternion(new THREE.Quaternion()));
      return flLevelTilt(v) - Math.atan2(up.x * f.x + up.z * f.z, up.y);
    }
// While the truck rolls in under a load or out from under it: the forks kept level and in the middle of its openings, however
// the ground tips the truck (on the yard's slope they came 4 cm up into the boards). Returns what ends it
function flFollow(v, load) {
      let on = true;
      const u = vehicleMeshes[v.id] && vehicleMeshes[v.id].userData;
      if (!u || !u.carriage || !load) return () => {};
      (async () => { while (on) { forkliftMast(v, flEntryH(v, load), flEntryTilt(v, load)); await keloNextFrame(); } })();
      return () => { on = false; };
    }
// Pick it up, the forks in under it: up until they bear on it, then it goes with them (it keeps its place: attached where
// it stands), up to carry with the mast tilted back; or off a beam or another pallet, a hand's breadth clear and level.
// True when it was picked up high. onTouch: the moment the forks have it
async function flTake(v, load, onTouch = null) {
      const m = vehicleMeshes[v.id], u = m.userData, foot = load.getWorldPosition(new THREE.Vector3()).y, face = foot + flUnder(load, v);
      await flMastTo(v, () => { const t = flLevelTilt(v); return { h: Math.max(0, flMastForPoint(v, u.load, FL_ORIGIN, face, t)), t }; }, 400);
      if (onTouch) onTouch();
      u.load.attach(load);
      const h = u.carriage.position.y, high = h > 0.25;
      if (high) await flMastTo(v, () => ({ h: h + 0.08, t: flLevelTilt(v) }));
      else await flMastTo(v, () => ({ h: Math.max(FL_CARRY_H, h + 0.08), t: 0.08 }), 900);
      return high;
    }
// Set it down standing at world height y: level, down until it stands there, the forks on down off its deck
async function flSetDown(v, load, y, parent = scene) {
      const m = vehicleMeshes[v.id], u = m.userData;
      const h0 = u.carriage.position.y;
      // (coming level lowers its front: never under a few centimetres over where it is to stand)
      await flMastTo(v, () => { const t = flLevelTilt(v); return { h: Math.max(h0, flMastForPoint(v, load, FL_ORIGIN, y + 0.05, t)), t }; }, 400);
      await flMastTo(v, () => { const t = flLevelTilt(v); return { h: flMastForPoint(v, load, FL_ORIGIN, y, t), t, level: true }; }, 900);   // (kept level all the way, a truck still coming off its brakes included)
      parent.attach(load);
      const p = load.getWorldPosition(new THREE.Vector3()), ax = new THREE.Vector3(1, 0, 0).applyQuaternion(load.quaternion);
      load.position.y += y - p.y;
      load.rotation.set(0, Math.atan2(-ax.z, ax.x), 0);
      load.updateMatrixWorld(true);
      const h = u.carriage.position.y;
      await flMastTo(v, () => ({ h: flEntryH(v, load), t: flLevelTilt(v) }), 300);
      return { x: p.x, z: p.z, ry: load.rotation.y, h };
    }
// The way in to a load standing at `pick`: planned to short of it with the load itself in the way, so the forks never swing
// through it, then dead straight. (Where there is no room for that, 2 units back, then as it comes.)
const FL_STRAIGHT_IN = 2.25;
function flLoadCircles(at, ry) {
      const f = flFwd(ry), sd = flSide(ry), H = FL_SIZE.loadHalf, r = Math.min(H.x, H.z), d = Math.max(H.x, H.z) - r, a = H.x >= H.z ? f : sd;
      return (d < 0.05 ? [0] : [-1, 0, 1]).map(k => ({ x: at.x + a.x * d * k, z: at.z + a.z * d * k, r, contents: true }));
    }
async function flLegIn(site, from, pick, circles, hitFn = null) {
      if (typeof lsTaking === 'function') lsTaking(pick);
      const f = flFwd(pick.ry), base = flPrep(circles), hit0 = hitFn || (q => forkliftPoseHit(q, base, false)), it = flLoadCircles(flLoadAt(pick), pick.ry);
      let leg = { fail: 'no way in' };
      for (const [d, solid] of [[FL_STRAIGHT_IN, true], [2.0, false], [0, false]]) {
        const pre = { x: pick.x - f.x * d, z: pick.z - f.z * d, ry: pick.ry }, hit = solid ? q => hit0(q) || flRectsHit(q, flEmptyRects(), it) : hit0;
        if (hitFn) hit.floorY = hitFn.floorY;
        leg = await forkliftLeg(site, from, pre, [], false, hit);
        if (leg.fail || !d) { if (leg.fail) continue; return leg; }
        const ry = leg.poses[leg.poses.length - 1].ry, n = Math.round(d / 0.25), inn = [];
        for (let i = 1; i <= n; i++) inn.push({ x: pre.x + f.x * d * i / n, z: pre.z + f.z * d * i / n, ry });
        const drawn = typeof lsLeg === 'function' ? lsLeg(pre, pick, false, hitFn ? hitFn.floorY : null) : () => null, look = hit => inn.map(q => hit(q) || drawn(q)).find(Boolean), bad = look(hit0) && (typeof lsReady !== 'function' || !lsReady() || look(flTightly(hit0)));
        if (bad) { leg = { fail: bad }; continue; }
        return { poses: [...leg.poses, ...inn] };
      }
      return leg;
    }

// Home from out of doors as with a crate from the pad: into the hangar by the big door, and from there by the indoor way. Straight there by road it
// has no room to turn in the wing: it stood back to front in its bay and could not get out again, and a new game's big build tried that way out for
// hours (BUG-513)
async function forkliftHomeByHangar(v) {
      if (typeof workshopAreaAt !== 'function' || !v || workshopAreaAt(v.x, v.z)) return false;
      const S = WORKSHOP_SITE, P = flHangarPlace(), f = flFwd(P.ry), far = FL_SIZE.load + 2.5, at = { x: S.x + P.x - f.x * far, z: S.z + P.z - f.z * far };
      if ((await driveVehicle(v, at, 'Driving the forklift to its charger', { rotY: P.ry, stayIn: true, seated: state.riding === v.id })) !== false && await forkliftHomeInside(v)) return true;
      if (state.riding === v.id) await forkliftGetOff(v);
      return false;
    }
// One that stands back to front in its bay all the same (a game saved with it so): put right while nobody sees it
function flBackToFront(v) {
      const C = FORKLIFT_CHARGER.park, d = v ? (v.rotY || 0) - C.rotY : 0;
      return Boolean(v) && Math.hypot(v.x - C.x, v.z - C.z) < 1.5 && Math.cos(d) < 0.5;
    }
// Left with its forks against the big build's pallet by the lane (js/projects.js), no room there to turn: back where it lines up for it
function flAgainstPallet(v) {
      if (!v || typeof MEGA_PALLET === 'undefined') return null;
      const P = MEGA_PALLET, f = flFwd(P.ry), dx = P.x - v.x, dz = P.z - v.z, ahead = dx * f.x + dz * f.z, aside = Math.abs(dx * f.z - dz * f.x), far = FL_SIZE.load + FL_PAD_LINE_UP;
      return ahead > 1 && ahead < FL_SIZE.load + 2 && aside < 1 && Math.cos((v.rotY || 0) - P.ry) > 0.9 ? { x: P.x - f.x * far, z: P.z - f.z * far, rotY: P.ry } : null;
    }
function forkliftStandRight() {
      const v = theForklift(), C = FORKLIFT_CHARGER.park, m = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      const at = flBackToFront(v) ? C : flAgainstPallet(v);
      if (!m || !at || forkliftBusy || v.flCrate || state.riding === v.id || (m.userData.load && m.userData.load.children.length)) return false;
      if ([at, v].some(q => Math.hypot(state.botPos.x - q.x, state.botPos.z - q.z) < 12 || flSpotSeen({ x: q.x, y: m.position.y + 1, z: q.z }))) return false;
      Object.assign(v, { x: at.x, z: at.z, rotY: at.rotY });
      m.position.x = at.x; m.position.z = at.z; m.rotation.y = at.rotY;
      forkliftChargerShow(v);
      return true;
    }
if (typeof perfEvery === 'function') perfEvery(3000, forkliftStandRight);
async function forkliftToCharger(v, label = 'Charging the forklift') {
      if (await forkliftHomeByHangar(v)) {
        state.moodEmoji = '🔌'; state.moodTitle = label; state.speechBubble = `Battery at ${Math.round(forkliftCharge(v))}%. Plugging it in.`;
        renderAllUI();
        if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 1);
        savePersistentBrainState();
        return true;
      }
      if (typeof driveVehicle === 'function' && (await driveVehicle(v, { x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z }, 'Driving the forklift to its charger', { rotY: FORKLIFT_CHARGER.park.rotY })) === false) return false;
      state.moodEmoji = '🔌';
      state.moodTitle = label;
      state.speechBubble = `Battery at ${Math.round(forkliftCharge(v))}%. Plugging it in.`;
      v.plugged = true;
      forkliftChargerShow(v);
      renderAllUI();
      if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 1);
      savePersistentBrainState();
    }

// --- His pallets of stock: one pallet is one thing (BUG-170) --------------------------------------------------------
// The racking holds two on its beams (state.workshop.rack: { what, at } or null for each place), the hangar one on the
// floor, east of parking bay 1 (clear of the parts' place there, of the airplane's way out of bay 1 and of the lane;
// state.workshop.pallets, store: true), floors 2 and 3 one each by the lift (js/liftpallets.js). The forklift moves the
// pallet that stands there to a place that is free: it leaves the racking when it is taken, and stands where it is set
// down, in the save. Deliveries (the Post Office's crates) bring more; the oldest goes when its goods are used up.
const forkliftPlacedPallets = [];
const FL_RACK_STOCK = ['glass batch', 'maple lumber'];
const flRackPallets = [null, null];   // (drawn)
function flRackState() {
      const w = state.workshop = state.workshop || {};
      if (!Array.isArray(w.rack)) w.rack = FL_RACK_STOCK.map(what => ({ what, at: Date.now() }));
      while (w.rack.length < 2) w.rack.push(null);
      return w.rack;
    }
// A place's middle where the truck, on the planner's grid and heading ry, has its load (local), and the height it stands at
function flStorePlace(key, x, z, ry, dy = 0) {
      const at = flLoadAt(flPoseForLoad({ x, z }, ry));
      return { key, x: at.x, z: at.z, ry, dy, y: (typeof wsGroup !== 'undefined' && wsGroup ? wsGroup.position.y : WORKSHOP_PAD_Y) + (dy || WS_F1) };
    }
// (9 cm between the two on the racking, the west one where the truck can still turn in to it off the wing's west wall)
function flRackPlace(i) { const R = WS_WING.spots.rack; return flStorePlace('rack' + i, R.x + (i ? 1.05 : -0.7), R.z, Math.PI / 2, WS_F1 + FORKLIFT_RACK_TOP); }
function flHangarPlace() {
      const S = WORKSHOP_SITE, b = workshopHangarBays('parking')[0];
      return flStorePlace('hangar', b.x - S.x + 3.2, b.z - S.z, Math.PI);
    }
// The record of the pallet in the hangar's place (or near enough to be in its way), or null
function flHangarRecord() {
      const S = WORKSHOP_SITE, P = flHangarPlace();
      return ((state.workshop && state.workshop.pallets) || []).find(r => r && !r.floor && Number.isFinite(r.x) && Math.hypot(r.x - S.x - P.x, r.z - S.z - P.z) < 1.9) || null;
    }
// Free: no pallet there, and nothing else standing on it
function flHangarFree() {
      if (flHangarRecord()) return false;
      const P = flHangarPlace(), c = flLoadCircles(P, P.ry);
      // (one of the empty pallets standing there, js/emptypallets.js: in neither list, the next one was set down inside it)
      if (typeof flOwnAt === 'function' && wsGroup && flOwnAt(WORKSHOP_SITE.x + P.x, WORKSHOP_SITE.z + P.z, wsGroup.position.y + WS_F1, 1.9)) return false;
      wsContentsCache.t = -1e9;
      return !wsObstacles(1).some(o => c.some(q => Math.hypot(o.x - q.x, o.z - q.z) < o.r + q.r));
    }
function flPalletObj(what, x, y, z, ry, crate = false) {
      const o = crate && typeof poCrateModel === 'function' ? poCrateModel() : palletModel(what);
      if (!o.userData.poCrate) {
        o.scale.setScalar(FORKLIFT_SCALE);
        if (typeof machineMergeStatic === 'function') machineMergeStatic(o);   // (one mesh a material: it only ever moves whole)
      }
      o.position.set(x, y, z);
      o.rotation.y = ry;
      o.userData.isPallet = true;
      scene.add(o);
      return o;
    }
function flRackDraw() {
      if (typeof scene === 'undefined' || !scene) return;
      const S = WORKSHOP_SITE;
      flRackState().forEach((r, i) => {
        if (!r || (flRackPallets[i] && flRackPallets[i].parent)) return;
        const P = flRackPlace(i);
        flRackPallets[i] = flPalletObj(r.what, S.x + P.x, P.y, S.z + P.z, P.ry, r.crate);
      });
    }
// Every one that stands in the hangar is solid, for him walking and for anything that drives
function flStoredObstacles() {
      const S = WORKSHOP_SITE, r = flHangarRecord();
      if (!r) return [];
      const ry = Number.isFinite(r.ry) ? r.ry : 0;
      return flLoadCircles({ x: r.x - S.x, z: r.z - S.z }, ry).map(c => ({ ...c, what: `the pallet of ${r.what}` }));
    }
// The cart, trestles and sawhorses in its build bays, as circles over their boxes (js/workshopbuilding.js wsHangarThings)
let flHangarThingsC = null;
function flHangarThings() {
      if (flHangarThingsC || typeof wsHangarThings !== 'function') return flHangarThingsC || [];
      const S = WORKSHOP_SITE, H = WORKSHOP_HANGAR;
      return (flHangarThingsC = wsHangarThings().flatMap(t => {
        const long = Math.max(t.w, t.d), wide = Math.min(t.w, t.d), n = Math.ceil(long / wide), r = Math.hypot(long / n, wide) / 2;
        return Array.from({ length: n }, (_, i) => { const o = (i + 0.5) * long / n - long / 2; return { x: H.x + t.x - S.x + (t.w >= t.d ? o : 0), z: H.z + t.z - S.z + (t.w >= t.d ? 0 : o), r, contents: true, what: t.what }; });
      }));
    }
// The same for what drives by the outdoor roads and yards (js/driving.js): a box each in the world's obstacles, kept in step
// (without it the forklift, sent home by road, pulled forward into the crate it had just backed off)
let flStoreBoxes = '';
function flStoreWorldSync() {
      if (typeof worldObstacles === 'undefined' || typeof obstacleBox !== 'function' || typeof addObstacle !== 'function') return;
      const recs = ((state.workshop && state.workshop.pallets) || []).filter(r => r && !r.floor && r.store && !forkliftPalletMoving(r));
      // (and the big hangar's stack of empties, js/northpallets.js)
      if (typeof flNorthStack === 'function') recs.push(...flNorthStack().slice(0, 1).map(o => o.userData.rec));
      const key = recs.map(r => [r.x, r.z, r.ry || 0].map(q => q.toFixed(2)).join()).join('|');
      if (key === flStoreBoxes) return;
      flStoreBoxes = key;
      if (worldObstacles.some(o => o.storePallet)) { worldObstacles = worldObstacles.filter(o => !o.storePallet); if (typeof obstacleVersion !== 'undefined') obstacleVersion++; }
      const H = { x: FL_PALLET.l / 2 * FORKLIFT_SCALE, z: FL_PALLET.w / 2 * FORKLIFT_SCALE };
      recs.forEach(r => { const across = Math.abs(Math.sin(r.ry || 0)) > 0.7; addObstacle(obstacleBox(r.x, r.z, across ? H.z : H.x, across ? H.x : H.z, { storePallet: true, ...(r.stack ? { flStack: r.stack } : {}), flWhat: `the pallet of ${r.what}`, placeR: -Infinity })); });
    }
// Is that pallet on the forks now? (its record stays until it stands somewhere again)
function forkliftPalletMoving(r) { return forkliftBusy && !forkliftPlacedPallets.some(o => o && o.parent === scene && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.5); }
if (typeof perfEvery === 'function') perfEvery(1000, flStoreWorldSync);
if (typeof wsObstacles === 'function') {
  const baseObstaclesStore = wsObstacles;
  wsObstacles = function (floor) { const out = baseObstaclesStore(floor); if (floor === 1) out.push(...flStoredObstacles(), ...flHangarThings()); return out; };
}
// The run from one place to another (legs as forkliftPartsPlan's). At the racking the truck comes and goes between the
// posts with the pallet over 2 m up, so only its body and forks are checked against them there
async function flStorePlan(site, v, from, to, pallet, what) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      const base = flPrep(weldForkObstacles().filter(c => !(c.contents && Math.hypot(c.x - from.x, c.z - from.z) < 1.2)));
      const open = q => forkliftPoseHit(q, base, false), loaded = q => forkliftPoseHit(q, base, true);
      const straight = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 0.25)), out = []; for (let i = 1; i <= n; i++) out.push({ x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n, ry: a.ry }); return out; };
      // (these short straights at a walking pace: with the narrow room to the sides and behind where the wide one is not there)
      const fine = typeof lsReady === 'function' && lsReady(), far = fine ? 2.25 : 2.0;   // (the narrow room only where what is drawn is looked at too)
      const all = (poses, hit) => { for (const q of poses) { const h = hit(q); if (h) return h; } return null; }, bad = (poses, hit) => all(poses, hit) && (fine ? all(poses, flTightly(hit)) : all(poses, hit));
      const backed = (p, d) => { const f = flFwd(p.ry); return { x: p.x - f.x * d, z: p.z - f.z * d, ry: p.ry }; };
      const pick = flPoseForLoad(from, from.ry), off = backed(pick, from.dy ? far : 2.0);   // (off the racking: its load clear of the stack underneath before it comes down)
      const toPick = await flLegIn(site, start, pick, base, open);
      if (toPick.fail) return { fail: `to the pallet: ${toPick.fail}` };
      const out1 = [pick, ...straight(pick, off)], h1 = bad(out1, from.dy ? open : loaded);
      if (h1) return { fail: `backing off with the pallet: ${h1}` };
      const drop = flPoseForLoad(to, to.ry), pre = backed(drop, to.dy ? far : 2.0);
      const toPre = await forkliftLeg(site, off, pre, base, true);
      if (toPre.fail) return { fail: `with the pallet to its place: ${toPre.fail}` };
      const end = toPre.poses[toPre.poses.length - 1], inn = straight(end, { ...drop, ry: end.ry }), h2 = bad(inn, to.dy ? open : loaded);
      if (h2) return { fail: `in to its place: ${h2}` };
      const away = backed(drop, to.dy ? 2.0 : 2.25), out2 = [drop, ...straight(drop, away)], h3 = bad(out2, open);
      if (h3) return { fail: `backing off the pallet: ${h3}` };
      const snapped = flSnap(away, away.ry), set = to.dy ? [] : flLoadCircles(to, to.ry);
      const home = await forkliftLeg(site, snapped, start, [...base, ...set], false);
      if (home.fail) return { fail: `back to the charger: ${home.fail}` };
      const place = P => (P.dy ? 'the pallet racking' : 'the hangar');
      return { start, here, stage: { x: from.x, z: from.z }, from: place(from), drop: { x: to.x, z: to.z }, place: 'his Workshop', pallet, legs: [
        { kind: 'drive', poses: [here, ...toPick.poses], loaded: false, say: `To the pallet of ${what} in ${place(from)}` },
        { kind: 'lift', say: `Picking up the pallet of ${what}`, ...(from.dy ? {} : { take: { floor: 1 } }) },
        { kind: 'back', poses: out1, loaded: true, say: 'Backing out with the pallet' },
        { kind: 'drive', poses: [...toPre.poses, ...inn], loaded: true, say: `Carrying the pallet of ${what} to ${place(to)}` },
        { kind: 'lower', y: to.y, what, say: `Setting the pallet of ${what} down in ${place(to)}` },
        { kind: 'back', poses: out2, loaded: false, say: 'Backing away from the pallet' },
        { kind: 'drive', poses: home.poses, loaded: false, say: 'Back to the charger' }
      ],
      diaryText: (pl, tv) => `Dear Diary, I moved a pallet of ${what} from ${place(from)} to ${place(to)} with the forklift (${pl.driveS < 90 ? `${pl.driveS} seconds` : `${Math.round(pl.driveS / 60)} minutes`} of driving). Battery at ${Math.round(tv.charge)}%.`,
      doneSay: (pl, tv) => [`Forklift: the pallet of ${what} is in ${place(to)}`, `Pallet of ${what} delivered. Forklift back on charge at ${Math.round(tv.charge)}%.`] };
    }
// Which pallet goes where next: one off the racking to the hangar when its place there is free (`what`: that one), else
// the hangar's away onto the racking when that has room; null when nothing can move
function flStoreNext(what = null) {
      const rack = flRackState(), rec = flHangarRecord(), S = WORKSHOP_SITE;
      // (one he had to leave on the way, forkliftRunPlan: first of all to a place of its own)
      const left = ((state.workshop && state.workshop.pallets) || []).find(r => r && r.left && !r.floor && r !== rec && (!what || r.what === what) && Math.abs(Math.sin(2 * (r.ry || 0))) < 0.12), lo = left && forkliftPlacedPallets.find(o => o && o.parent === scene && Math.hypot(o.position.x - left.x, o.position.z - left.z) < 0.5), li = rack.indexOf(null);
      if (lo && (li >= 0 || flHangarFree())) return { what: left.what, i: flHangarFree() ? -1 : li, rec: left, from: { key: 'left', x: left.x - S.x, z: left.z - S.z, ry: flHeading(left.ry || 0) * Math.PI / 2, dy: 0, y: wsGroup.position.y + WS_F1 }, to: flHangarFree() ? flHangarPlace() : flRackPlace(li), obj: lo, crate: left.crate, name: left.name };
      if (!rec) {
        if (!flHangarFree()) return null;
        const have = [0, 1].filter(i => rack[i] && flRackPallets[i] && flRackPallets[i].parent === scene && (!what || rack[i].what === what));
        if (!have.length) return null;
        // (one that belongs upstairs and has room there goes first, else the one that has stood longest)
        const up = i => (typeof liftPalletFloorFor === 'function' && liftPalletFloorFor(rack[i].what) && liftPalletRoom(liftPalletFloorFor(rack[i].what)) ? 1 : 0);
        const i = have.sort((a, b) => up(b) - up(a) || rack[a].at - rack[b].at)[0];
        return { what: rack[i].what, i, from: flRackPlace(i), to: flHangarPlace(), obj: flRackPallets[i], crate: rack[i].crate, name: rack[i].name };
      }
      const obj = forkliftPlacedPallets.find(o => o && o.parent === scene && Math.hypot(o.position.x - rec.x, o.position.z - rec.z) < 0.5), i = rack.indexOf(null);
      if (!obj || i < 0 || (what && rec.what !== what)) return null;
      return { what: rec.what, i, rec, from: { ...flHangarPlace(), x: rec.x - S.x, z: rec.z - S.z, ry: flHeading(Number.isFinite(rec.ry) ? rec.ry : Math.PI) * Math.PI / 2 }, to: flRackPlace(i), obj, crate: rec.crate, name: rec.name };
    }
// Is what came on this pallet still his? A crate's goods are booked as kept in the Workshop (js/cratepad.js poCrateDeliver) until
// a job has used them: as many of its kind as are still kept are full, the newest of them, and only an older one is empty. The
// stock that has stood on the racking from the start is on no book of his. Anything else unknown counts as his
function flGoodsLeft(r) {
      if (!r) return false;
      const is = typeof poCrateLabel === 'function' ? (q => (q.name && r.name ? String(q.name).toLowerCase() === String(r.name).toLowerCase() : q.what === r.what)) : (q => q.what === r.what);
      const kept = typeof wsKeptSync === 'function' && typeof ownedItemNames === 'function' ? wsKeptSync() : {};
      const mine = Object.keys(kept).filter(k => (r.name ? k === String(r.name).toLowerCase() : typeof poCrateLabel === 'function' && poCrateLabel(k) === r.what)).reduce((n, k) => n + kept[k], 0);
      if (!mine) return !(r.crate || r.name || PALLET_GOODS.includes(r.what));
      const same = [...flRackState(), ...((state.workshop && state.workshop.pallets) || [])].filter(q => q && is(q)).sort((a, b) => (b.at || 0) - (a.at || 0));
      return same.indexOf(r) < mine;
    }
// A crate's record: that it is one, and the thing of his in it
function flCrateMark(r) { return { ...(r && r.crate ? { crate: true } : {}), ...(r && r.name ? { name: r.name } : {}) }; }
// The oldest pallet whose goods are used up: away, to make room for a delivery; only one that nobody has in view, and never one
// with anything of his still on it (it went by age alone, and a crate he had paid for went with its goods still in his books).
// True when one went
function flUsedUp(hangarOnly = false) {
      const rack = flRackState(), rec = flHangarRecord(), hourMs = (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 12 * 3600000) / 24;
      const all = hangarOnly ? [] : rack.map((r, i) => r && { r, i, obj: flRackPallets[i] }).filter(Boolean);
      if (rec) all.push({ r: rec, i: -1, obj: forkliftPlacedPallets.find(o => o && o.parent === scene && Math.hypot(o.position.x - rec.x, o.position.z - rec.z) < 0.5) });
      const old = all.filter(a => Date.now() - (a.r.at || 0) > hourMs && !flSeen(a.obj) && !flGoodsLeft(a.r)).sort((a, b) => (a.r.at || 0) - (b.r.at || 0))[0];
      if (!old) return false;
      if (old.obj && old.obj.parent) old.obj.parent.remove(old.obj);
      if (old.i >= 0) { rack[old.i] = null; flRackPallets[old.i] = null; } else { state.workshop.pallets.splice(state.workshop.pallets.indexOf(rec), 1); const k = forkliftPlacedPallets.indexOf(old.obj); if (k >= 0) forkliftPlacedPallets.splice(k, 1); }
      if (state.diaryEntries) state.diaryEntries.unshift({ time: 'In the hangar', location: 'his Workshop', mood: '📦 A pallet used up', text: `Dear Diary, the last of the pallet of ${old.r.what} is used up, so its place is free again.` });
      savePersistentBrainState();
      return true;
    }
// Move one of his pallets (`what`: only that one). True when it stands in its new place
async function forkliftMovePallet(what = null) {
      const v = theForklift();
      if (!v || forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'learning';
      if (forkliftCharge(v) < 15) { await forkliftToCharger(v, 'The forklift needs charging first'); return 'charging'; }
      const next = v.flCrate ? null : flStoreNext(what);
      if (!next) return false;
      state.isPracticing = true;
      const { obj, from, to, i } = next, w = next.what;
      try {
        return await forkliftCarryBuildParts(null, { name: w }, async (site, vv) => {
          const plan = await flStorePlan(site, vv, from, to, obj, w);
          if (plan.fail) return plan;
          plan.legs.find(l => l.kind === 'lower').onDown = rec => {
            const rack = flRackState();
            if (to.dy) {
              rack[i] = { what: w, at: Date.now(), ...flCrateMark(next) }; flRackPallets[i] = obj;
              const k = forkliftPlacedPallets.indexOf(obj); if (k >= 0) forkliftPlacedPallets.splice(k, 1);
            } else { if (i >= 0) { rack[i] = null; flRackPallets[i] = null; } Object.assign(rec, { store: true }, flCrateMark(next)); if (!forkliftPlacedPallets.includes(obj)) forkliftPlacedPallets.unshift(obj); }
          };
          // (left on the way: off the racking's books, it stands there; fetched first next time. It was in both, two after a reload)
          plan.onLeft = rec => { const rack = flRackState(); if (from.dy) { rack[i] = null; flRackPallets[i] = null; } Object.assign(rec, { what: w, store: true, left: true }, flCrateMark(next)); if (!forkliftPlacedPallets.includes(obj)) forkliftPlacedPallets.unshift(obj); };
          if (to.dy) plan.legs.find(l => l.kind === 'lower').unrecorded = true;
          return plan;
        }, { what: `pallet of ${w}`, title: `Moving the pallet of ${w} with the forklift`.slice(0, 80), failSay: 'It stays where it is.' });
      } finally { state.isPracticing = false; }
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
// Too far off the line's heading to steer in: first it turns about its front axle, as it does indoors, then in. The road's turning
// planner looks at full lock in fixed steps and often had no plan that ends on the line, so it stood beside its pallet, across
function flTurnIn(from, to) {
      const d = Math.atan2(Math.sin(to.ry - from.ry), Math.cos(to.ry - from.ry)), n = Math.ceil(Math.abs(d) / 0.05), ax = flAxle(from);
      if (!n) return null;
      const turn = Array.from({ length: n + 1 }, (_, i) => flFromAxle(ax, from.ry + d * i / n)), last = turn[n], inn = forkliftCreepPoses({ ...last, ry: to.ry }, to);
      return inn ? [...turn, ...inn.slice(1).map(p => ({ ...p, ry: p.ry + (last.ry - to.ry) }))] : null;
    }
// Drive it in at a walking pace with him in the seat. False, and it stays where it is, when it stands too far off
// the line to steer in or another vehicle is in the way.
async function forkliftCreepTo(v, to, speed = 1.1, own = []) {   // (own: the pallet it goes in under)
      const here = { x: state.botPos.x, z: state.botPos.z, ry: state.botRotY - Math.PI / 2 }, poses = forkliftCreepPoses(here, to) || flTurnIn(here, to);
      if (!poses || state.riding !== v.id) return false;
      const m = vehicleMeshes[v.id];
      if (m && typeof drvSize === 'function') {
        const me = drvSize(v, m), others = drvOtherVehicles(me);
        const pts = manFootprint(me);
        if (poses.some(p => pts.some(([a, b]) => { const h = p.ry + Math.PI / 2, x = p.x + Math.sin(h) * a + Math.cos(h) * b, z = p.z + Math.cos(h) * a - Math.sin(h) * b; return others.some(o => drvInBox(o, x, z, 0.15)); }))) return false;
      }
      const cum = [0];
      for (let i = 1; i < poses.length; i++) cum.push(cum[i - 1] + Math.max(Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z), Math.abs(poses[i].ry - poses[i - 1].ry) / FL_TURN_SPEED * speed));
      const len = cum[cum.length - 1], r0 = state.botRotY - Math.PI / 2;
      let i = 0;
      const at = k => {
        const s = len * k * k * (3 - 2 * k);
        let j = 0; while (j < poses.length - 2 && cum[j + 1] < s) j++;
        const a = poses[j], b = poses[j + 1], u = Math.max(0, Math.min(1, (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j])));
        return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, rotY: a.ry + (b.ry - a.ry) * u };
      };
      const went = await forkliftAnim(len / speed * 1500, k => {
        const s = len * k * k * (3 - 2 * k);   // (eased off the mark and to a stop)
        while (i < poses.length - 2 && cum[i + 1] < s) i++;
        const a = poses[i], b = poses[i + 1], u = Math.max(0, Math.min(1, (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i])));
        state.botPos = { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
        state.targetPos = { ...state.botPos };
        // (kept on the same turn of the circle as he had, so nothing eases round the long way)
        const ry = a.ry + (b.ry - a.ry) * u;
        state.botRotY = r0 + Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0)) + Math.PI / 2;
      }, { v, at, own });
      v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2;
      return went !== false;
    }
// From where it stands in the hangar, him in the seat, home to its charger by the indoor way (the road driver has no room to
// turn by a pallet). He climbs out beside it there. False, and nothing has moved, when there is no clear way
async function forkliftHomeInside(v) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park;
      if (!mesh || state.riding !== v.id || indoorTrip.active || !wsGroup || workshopAreaAt(mesh.position.x, mesh.position.z) !== 'hangar') return false;
      workshopTrip.vehicle = v;
      wsContentsCache.t = -1e9;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      const leg = await forkliftLeg(null, start, flSnap({ x: C.x - S.x, z: C.z - S.z }, flHeading(C.rotY) * Math.PI / 2), wsObstacles(1).filter(c => !c.lift), false);
      if (leg.fail) { workshopTrip.vehicle = null; console.warn('forklift home from the hangar:', leg.fail); return false; }
      // (from the road ride's seat to the indoor drive's: the same seat)
      state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
      Object.assign(indoorTrip, { active: true, site: workshopSite(), pos: { x: state.botPos.x, y: mesh.position.y, z: state.botPos.z }, rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0 });
      Object.assign(workshopTrip, { active: true, vehicle: v, floor: 1 });
      wsSeatKelo(mesh);
      try {
        await flMastTo(v, () => ({ h: FL_EMPTY_H, t: 0.03 }), 300);
        state.moodTitle = 'Driving the forklift to its charger';
        renderAllUI();
        await forkliftDrivePoses(v, [here, ...leg.poses]);
        await flMastTo(v, () => ({ h: 0, t: flLevelTilt(v) }), 300);
      } finally {
        Object.assign(v, { x: mesh.position.x, z: mesh.position.z, rotY: mesh.rotation.y });
        Object.assign(workshopTrip, { active: false, vehicle: null, vehPose: null, forkliftLeg: null });
        Object.assign(indoorTrip, { active: false, site: null, pose: null });
        state.botPos = { x: v.x, z: v.z };
        const b = boardingSpot(v);
        vehClimbStart(v, 'out', state.botPos, b); await vehWaitClimb();
        state.targetPos = { ...state.botPos };
      }
      v.plugged = true;
      forkliftChargerShow(v);
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      return true;
    }
async function forkliftFetchPoCrate(originLabel = 'Fetching a crate from the Post Office') {
      const v = theForklift();
      if (!v || forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!forkliftPoCrateWaiting()) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'learning';
      if (forkliftCharge(v) < 15) { await forkliftToCharger(v, 'The forklift needs charging first'); return 'charging'; }
      const C = SITE.poCratePad;
      // (its place in the hangar first: the pallet there onto the racking, or the oldest one's goods are used up by now)
      if (!flHangarFree()) {
        // (with the crate on its forks already it can move nothing else: only the hangar's own pallet can make room then)
        const away = async () => (await forkliftMovePallet()) === true ? 'made room' : false, room = () => !v.flCrate && flRackState().includes(null);
        if (room()) return away();
        flUsedUp(Boolean(v.flCrate));
        if (room()) return away();
        if (!flHangarFree()) { state.speechBubble = 'There is no free place in the hangar for the crate yet. It waits on the pad.'; return 'no room'; }
      }
      forkliftBusy = true;
      state.isPracticing = true;
      const mastTo = (h, t = h >= FL_CARRY_H ? 0.08 : 0.03) => flMastTo(v, () => ({ h, t }), 300);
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
          // (the forks to the openings of its pallet, a few units short of it, then in)
          const box = typeof poCrateGroup !== 'undefined' ? poCrateGroup : null;
          if (box) await flMastTo(v, () => ({ h: flEntryH(v, box), t: flLevelTilt(v) }), 300);
          const level = box ? flFollow(v, box) : () => {};
          try { await forkliftCreepTo(v, { ...pick, ry: C.ry }, 1.1, [box]); } finally { level(); }
          const off = Math.hypot(v.x - pick.x, v.z - pick.z), turn = Math.abs(Math.atan2(Math.sin((v.rotY || 0) - C.ry), Math.cos((v.rotY || 0) - C.ry)));
          if (off > 0.6 || turn > 0.2) {
            state.speechBubble = 'I couldn\'t line the forklift up with the crate on the pad. I\'ll try again later.';
            renderAllUI();
            await forkliftGetOff(v);
            return false;
          }
          state.moodTitle = `Lifting the crate of ${what} off the pad`.slice(0, 80);
          renderAllUI();
          // (the crate that stands there is the one on the forks: off the pad's books the moment they bear it)
          let taken = null;
          const take = () => { taken = poCratePadTake(); if (!taken) return; what = taken.what || what; v.flCrate = what; v.flCrateBox = true; };
          if (box && state.poCrate) await flTake(v, box, () => { take(); if (taken) scene.add(box); });
          else { take(); if (taken && vehicleMeshes[v.id]) flOnForks(v, typeof poCrateModel === 'function' ? poCrateModel() : palletModel(what)); }
          if (!taken) { await forkliftGetOff(v); return false; }
          // straight back along the middle row to the turning circle (no turning between the yard's bays; it is
          // lined up with the row within 0.2 rad, so straight back is along its own line)
          const back = { x: Math.min(C.aisle.maxX + 1, C.turn.x), z: v.z };
          state.ridingSpeed = 0.5;
          state.moodTitle = 'Backing the forklift out along the yard\'s middle row';
          renderAllUI();
          try { await tripReverse(v, back, 1.2); } finally { await forkliftGetOff(v); }
        }
        // on to its place in the hangar (flHangarPlace), in at the big door, lined up on it and in along its line
        const S = WORKSHOP_SITE, P = flHangarPlace(), f = flFwd(P.ry), drop = { x: S.x + P.x - f.x * FL_SIZE.load, z: S.z + P.z - f.z * FL_SIZE.load };
        const m2 = vehicleMeshes[v.id], L = m2 && m2.userData.load;
        if (L && !L.children.length) flOnForks(v, v.flCrateBox && typeof poCrateModel === 'function' ? poCrateModel() : palletModel(what));
        if (m2 && m2.userData.carriage && m2.userData.carriage.position.y < FL_CARRY_H - 0.01) await mastTo(FL_CARRY_H);
        state.moodTitle = `Carrying the crate of ${what} to the Workshop`.slice(0, 80);
        renderAllUI();
        // (stopped short: the crate stays on the forks, v.flCrate, and the next run carries it on)
        const line = { x: drop.x - f.x * 2.5, z: drop.z - f.z * 2.5 };
        if ((await driveVehicle(v, line, `Carrying a crate of ${what}`, { rotY: P.ry, stayIn: true })) === false) { await forkliftGetOff(v); return false; }
        if (!(await forkliftCreepTo(v, { ...drop, ry: P.ry })) && (await driveVehicle(v, drop, `Carrying a crate of ${what}`, { rotY: P.ry, stayIn: true, seated: true })) === false) { await forkliftGetOff(v); return false; }
        state.moodTitle = `Setting the crate of ${what} down`.slice(0, 80);
        renderAllUI();
        const load = L ? L.children[L.children.length - 1] : null;
        let at = { x: v.x, z: v.z, ry: v.rotY };
        if (load) { at = await flSetDown(v, load, P.y); forkliftPlacedPallets.unshift(load); }
        state.workshop = state.workshop || {};
        const list = (state.workshop.pallets = state.workshop.pallets || []);
        list.unshift({ what, x: at.x, z: at.z, ry: at.ry, at: Date.now(), store: true, ...flCrateMark({ crate: v.flCrateBox, name: state.workshop.crateOnForks }) });
        flPalletsTrim(list);
        v.flCrateBox = false;
        flStoreWorldSync();
        v.flCrate = null;
        v.charge = Math.max(0, forkliftCharge(v) - 12);
        if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 4);
        state.speechBubble = `Fetched the crate of ${what} from the Post Office pad. Battery at ${Math.round(v.charge)}%.`;
        if (state.diaryEntries) state.diaryEntries.unshift({ time: originLabel, location: 'Post Office crate pad', mood: '🏗️ Forklift', text: `Dear Diary, a crate of ${what} was waiting on the Post Office pad. I took the forklift round by the yard, lifted it and set it down in the hangar.` });
        savePersistentBrainState();
        // (back out from under it, and home: it does not stay standing in the lane)
        state.ridingSpeed = 0.5;
        try { await tripReverse(v, { x: v.x - f.x * 2.4, z: v.z - f.z * 2.4 }, 1.2, [load]); } catch (e) { await forkliftGetOff(v); throw e; }
        if (!(await forkliftHomeInside(v))) { await forkliftGetOff(v); await mastTo(FL_EMPTY_H); await forkliftToCharger(v); }
        renderAllUI();
        return true;
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
      }
    }

// Left standing somewhere, a vehicle is driven home when he is free (js/vehicles.js): never the forklift in the middle of
// a job, or with something on its forks
if (typeof returnVehicleHome === 'function') {
  const baseReturnHomeForklift = returnVehicleHome;
  returnVehicleHome = async function (v) {
    const m = v && v.kind === 'forklift' && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
    if (v && v.kind === 'forklift' && (forkliftBusy || v.flCrate || (m && m.userData.load && m.userData.load.children.length))) return false;
    return baseReturnHomeForklift(v);
  };
}
// Left standing somewhere else (at a big project's site: the drives there end with him still in the seat, and those never asked
// for the way home, BUG-300): not at its charger, nothing on its forks, nobody at work with it
function forkliftAway(v) {
      const C = FORKLIFT_CHARGER.park, m = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
      return Boolean(v) && !v.broken && !v.flCrate && !forkliftBusy && state.riding !== v.id && !(m && m.userData.load && m.userData.load.children.length) && Math.hypot(v.x - C.x, v.z - C.z) > 2.5;
    }
async function forkliftBringHome(v) {
      if (!forkliftAway(v) || (typeof readyToOperate === 'function' && readyToOperate(v.name, v, { quiet: true }) !== true)) return false;
      state.isPracticing = true;
      try { return (await forkliftToCharger(v, 'Bringing the forklift home')) !== false; } finally { state.isPracticing = false; }
    }
// As soon as he is free: after the day's work there
function forkliftHomeSoon(v) { if (forkliftAway(v) && typeof doWhenFree === 'function') doWhenFree(() => forkliftBringHome(v), { key: 'forklift-home', delayMs: 8000 }); }

function forkliftChance() {
      const v = theForklift();
      if (!v || forkliftBusy) return 0;
      if (forkliftCharge(v) < 15 && !v.plugged) return 0.3;
      if (forkliftAway(v)) return 0.5;   // (out since before the game was loaded again)
      return forkliftPoCrateWaiting() ? 0.5 : 0.04;   // (a crate waiting on the Post Office pad is fetched soon)
    }

function forkliftOnMyOwn() {
      const v = theForklift();
      if (!v) return false;
      if (forkliftCharge(v) < 15 && !v.plugged) return forkliftToCharger(v);
      if (forkliftAway(v)) return forkliftBringHome(v);
      if (forkliftPoCrateWaiting()) return forkliftFetchPoCrate();
      if (liftPalletNext() || Math.random() < 0.35) return forkliftDeliverUpstairs();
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
      // (a crate that was on its forks when the game was left is on them still)
      const m = v && v.flCrate && vehicleMeshes[v.id];
      if (m && m.userData.load && !m.userData.load.children.length) { flOnForks(v, v.flCrateBox && typeof poCrateModel === 'function' ? poCrateModel() : palletModel(v.flCrate)); forkliftMast(v, FL_CARRY_H, 0.08); }
    } catch (e) { console.warn('forklift', e); }
  }, 50);
});

// Take a pallet that waits in the hangar up to the Workshop floor it is for (js/liftpallets.js). None does, or its floor
// has no room: he moves one from the racking to the hangar instead.
async function forkliftDeliverUpstairs() {
      const v = theForklift();
      if (!v || forkliftBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const next = liftPalletNext();
      if (!next) return forkliftMovePallet();
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return 'learning';
      if (forkliftCharge(v) < 25) { await forkliftToCharger(v, 'The forklift needs charging first'); return 'charging'; }
      return liftPalletTrip(next);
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
  bodyFront: (FL_TINE.mastX + FL_TINE.back) * FORKLIFT_SCALE,       // the fork face (the shanks' front)
  forkTip: (FL_TINE.mastX + FL_TINE.tip) * FORKLIFT_SCALE,          // the fork tips
  halfW: 0.58 * FORKLIFT_SCALE,           // the tyres' outer faces
  forkHalfW: 0.31 * FORKLIFT_SCALE,       // the forks' outer edges
  load: (FL_TINE.mastX + FL_TINE.back + 0.012 + FL_PALLET.l / 2) * FORKLIFT_SCALE,   // the middle of a pallet on the forks, its back 1 cm off the shanks (it went 12 cm into them)
  loadHalf: { x: FL_PALLET.l / 2 * FORKLIFT_SCALE, z: FL_PALLET.w / 2 * FORKLIFT_SCALE },   // a 1.2 x 1.0 m pallet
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
// Round walls and machines he keeps FL_MARGIN free. Where that leaves no way and what is drawn there has been looked at to the
// face (js/liftsolid.js, LS_ROOM), FL_TIGHT will do: he creeps past, but touches nothing. Only while a pose is checked (flTightly)
const FL_TIGHT = 0.12;
let flMargin = FL_MARGIN;
function flTightly(hit) { return q => { const m = flMargin; flMargin = FL_TIGHT; try { return hit(q); } finally { flMargin = m; } }; }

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
      const B = 2, buckets = new Map(), reach = 5;   // (the longest load's far corner, plus the margin)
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

// The truck's own footprint, [u0, u1, half width] in its frame: the body, the forks
function flEmptyRects() { return [[FL_SIZE.back, FL_SIZE.bodyFront, FL_SIZE.halfW], [FL_SIZE.bodyFront, FL_SIZE.forkTip, FL_SIZE.forkHalfW]]; }
// The first of the circles those rects come within the margin of at pose q, in words, or null
function flRectsHit(q, rects, list) {
      const f = flFwd(q.ry), sd = flSide(q.ry);
      for (const c of list) {
        const dx = c.x - q.x, dz = c.z - q.z, u = dx * f.x + dz * f.z, v = dx * sd.x + dz * sd.z;
        for (const [u0, u1, hw] of rects) {
          const cu = Math.max(u0, Math.min(u1, u)), cv = Math.max(-hw, Math.min(hw, v));
          if (Math.hypot(u - cu, v - cv) < c.r + flMargin - 1e-6) return `${c.contents ? (c.what || 'something parked') : 'a wall or a machine'} at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`;
        }
      }
      return null;
    }
// What a pose of the truck hits: null when clear, else a few words saying what
function forkliftPoseHit(q, circles, loaded) {
      const f = flFwd(q.ry), sd = flSide(q.ry);
      const rects = flEmptyRects();
      if (loaded) rects.push(...flLoadedRects());
      const struck = flRectsHit(q, rects, circles.__near ? circles.__near(q) : circles);
      if (struck) return struck;
      const M = flMargin, fc = flFloorCellsGet();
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
// (the planner's work in slices: how long one may take, ms, and when the last one began)
const FL_SLICE_MS = 5;
let flSliceAt = 0;
async function flBreath() { await new Promise(r => setTimeout(r, 0)); flSliceAt = performance.now(); }
async function forkliftLeg(site, from, to, circles, loaded, hitFn = null) {
      const leg = await flLegTry(site, from, to, circles, loaded, hitFn, false);
      if (!leg.fail || /square|grid/.test(leg.fail) || typeof lsReady !== 'function' || !lsReady()) return leg;
      const close = await flLegTry(site, from, to, circles, loaded, hitFn, true);
      return close;
    }
async function flLegTry(site, from, to, circles, loaded, hitFn, tight) {
      circles = flPrep(circles);
      const hit1 = hitFn || (q => forkliftPoseHit(q, circles, loaded)), hitAt = tight ? hit1.tight || (hit1.tight = flTightly(hit1)) : hit1;
      const a0 = flAxle(from), a1 = flAxle(to), h0 = flHeading(from.ry), h1 = flHeading(to.ry);
      if (Math.abs(Math.atan2(Math.sin(from.ry - h0 * Math.PI / 2), Math.cos(from.ry - h0 * Math.PI / 2))) > 0.01 || Math.abs(Math.atan2(Math.sin(to.ry - h1 * Math.PI / 2), Math.cos(to.ry - h1 * Math.PI / 2))) > 0.01) return { fail: 'not square to the aisles' };
      const G = FL_GRID, i0 = Math.round(a0.x / G), j0 = Math.round(a0.z / G), i1 = Math.round(a1.x / G), j1 = Math.round(a1.z / G);
      if (Math.hypot(i0 * G - a0.x, j0 * G - a0.z) > 0.02 || Math.hypot(i1 * G - a1.x, j1 * G - a1.z) > 0.02) return { fail: 'not on the grid' };
      const pose = (i, j, ry) => flFromAxle({ x: i * G, z: j * G }, ry);
      // (and what is drawn there, to a hand's breadth: js/liftsolid.js. By the leg's own ends, so not kept with the hit check)
      const floorY = hitFn ? hitFn.floorY : null, solidOn = typeof lsLeg === 'function';
      if (solidOn) await lsMake(from, to, floorY);
      const drawn = solidOn ? lsLeg(from, to, loaded, floorY) : null, drawnAt = new Map(), drawnTurn = new Map();
      // (a state's key: i, j and the heading in one number)
      const key = (i, j, h) => ((i + 32768) * 65536 + (j + 32768)) * 4 + h;
      const unkey = k => { const h = k % 4, r = (k - h) / 4; return [Math.floor(r / 65536) - 32768, r % 65536 - 32768, h]; };
      // (kept with the hit check, so the way back over the same ground does not check every pose again)
      const memo = hitAt.legMemo || (hitAt.legMemo = { clear: new Map(), sweep: new Map() });
      const clearMemo = memo.clear;
      const clear = (i, j, h) => {
        const k = key(i, j, h);
        if (!clearMemo.has(k)) clearMemo.set(k, !hitAt(pose(i, j, h * Math.PI / 2)));
        if (!drawn || !clearMemo.get(k)) return clearMemo.get(k);
        if (!drawnAt.has(k)) drawnAt.set(k, !drawn(pose(i, j, h * Math.PI / 2)));
        return drawnAt.get(k);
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
        if (!drawn || !sweepMemo.get(k)) return sweepMemo.get(k);
        if (!drawnTurn.has(k)) {
          let ok = true;
          for (let a = FL_TURN_STEP; a < Math.PI / 2 - 1e-6 && ok; a += FL_TURN_STEP) ok = !drawn(pose(i, j, s * Math.PI / 2 + a));
          drawnTurn.set(k, ok);
        }
        return drawnTurn.get(k);
      };
      const turnClear = (i, j, h, d) => sweepClear(i, j, d > 0 ? h : (h + 3) % 4) && clear(i, j, (h + d + 4) % 4);
      if (!clear(i0, j0, h0)) return { fail: `where it stands: ${hitAt(from) || drawn(from)}` };
      if (!clear(i1, j1, h1)) return { fail: `at the end: ${hitAt(to) || drawn(to)}` };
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
      const best = new Map([[key(i0, j0, h0), 0]]), prev = new Map(), shut = [];
      let found = false, n = 0;
      while (heap.length && n++ < 400000) {
        // (a long search gives the page its frames back, by the clock: 2000 steps in one go held the picture up to 0.15 s)
        if (n % 2000 === 0 || (n % 16 === 0 && performance.now() - flSliceAt > FL_SLICE_MS)) await flBreath();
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
          if (!(how === 'f' || how === 'b' ? clear(ni, nj, nh) : turnClear(i, j, h, how === 'l' ? 1 : -1))) { if (how === 'f') shut.push([est(ni, nj, nh), ni, nj, nh]); continue; }
          best.set(nk, ng); prev.set(nk, [k, how]);
          hpush([ng + est(ni, nj, nh), ng, ni, nj, nh]);
        }
      }
      if (!found) {
        // (and what is in the way: nearest to where it was to go, a thing that was put there before a wall)
        const at = shut.sort((a, b) => a[0] - b[0]).filter((q, n) => n % Math.ceil(shut.length / 60) === 0).map(([, i, j, h]) => { const q = pose(i, j, h * Math.PI / 2); return hitAt(q) || (drawn && drawn(q)); }).filter(Boolean);
        const by = at.find(q => !/^(a wall|the wall|off the|ground)/.test(q)) || at[0];
        return { fail: `no way through wide enough for the forklift to drive and turn${by ? `: ${by}` : ''}` };
      }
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
      const drawn = typeof lsLeg === 'function' ? lsLeg(p, null, loaded, hitFn ? hitFn.floorY : null) : () => null;
      const at = q => (hitFn ? hitFn(q) : forkliftPoseHit(q, circles, loaded)), way = hit => { for (const q of poses) { const h = hit(q) || drawn(q); if (h) return h; } return null; };
      let fail = way(at);
      if (fail && typeof lsReady === 'function' && lsReady()) fail = way(flTightly(at));
      return fail ? { fail, poses } : { poses };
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
// A P/D's spot (local) for the load he plans with: a pallet's, or back by what a skid is longer, so its front stands where a
// pallet's would and the machine keeps its margin (the GM-2-5AX's casting on its skid did not fit in at A1)
function flPDSpot(pd) {
      const S = WORKSHOP_SITE, w = northBuildingToWorld(pd.x, pd.z), f = flFwd(pd.ry), more = Math.max(0, FL_SIZE.loadHalf.x - FL_PALLET.l / 2 * FORKLIFT_SCALE);
      return { x: w.x - S.x - f.x * more, z: w.z - S.z - f.z * more };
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
        const toPick = await flLegIn(site, start, pick, base);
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
// Along the poses, past nothing: where the next bit is not free (js/liftsolid.js lsGate) it stands; what goes away again it waits
// for, round what stays it plans anew from the last pose on the grid. false: no way on, and it stands where it stopped.
let flStopped = '';   // what the last run gave up at, half way (for the card)
async function forkliftDrivePoses(v, poses, outside = false, floorY = null, pace = 1) {
      for (let tries = 0; ; tries++) {
        const r = await flDriveAlong(v, poses, outside, floorY, pace);
        if (!r) return true;
        const by = lsWhat(r.hit);
        state.speechBubble = `Forklift: ${by} is in the way. I look for a way round it.`;
        if (tries >= 8) { flStopped = `${by} is in the way`; return false; }
        const way = await flWayRound(v, poses, r.i, r.here, floorY);
        if (way) { poses = way; continue; }
        await tripPause(2500);
        poses = [r.here, ...poses.slice(r.i + 1)];
      }
    }
async function flWayRound(v, poses, i, here, floorY) {
      const S = WORKSHOP_SITE, G = FL_GRID, mesh = vehicleMeshes[v.id], loaded = Boolean(mesh.userData.load && mesh.userData.load.children.length), end = poses[poses.length - 1];
      const square = p => Math.abs(Math.sin(2 * p.ry)) < 0.01, snap = p => { const q = flSnap(p, flHeading(p.ry) * Math.PI / 2); return { ...q, ry: p.ry + Math.atan2(Math.sin(q.ry - p.ry), Math.cos(q.ry - p.ry)) }; };
      if (!square(end)) return null;
      let j = i; while (j > 0 && !square(poses[j])) j--;
      if (!square(poses[j])) return null;
      wsContentsCache.t = -1e9;
      const own = workshopTrip.flPallet, off = c => !own || Math.hypot(c.x - (own.position.x - S.x), c.z - (own.position.z - S.z)) > 0.3;
      const base = wsObstacles(1).filter(off), world = flWorldPrep(flWorldObstacles(v)), hit = Number.isFinite(floorY) ? () => null : q => (workshopAreaAt(S.x + q.x, S.z + q.z) ? forkliftPoseHit(q, prep, loaded) : null), prep = flPrep(base);
      if (Number.isFinite(floorY) || !world) return null;   // (upstairs: it waits)
      const a = snap(poses[j]), b = snap(end), leg = await forkliftLeg(null, a, b, [], loaded, hit);
      if (leg.fail) return null;
      return [here, ...poses.slice(j, i + 1).reverse(), ...leg.poses.slice(1, -1), end];
    }
async function flDriveAlong(v, poses, outside, floorY, pace) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      if (!mesh || poses.length < 2) return;
      // time per step: by distance, or by angle when it turns on the spot
      const t = [0];
      for (let i = 1; i < poses.length; i++) {
        const a = poses[i - 1], b = poses[i];
        t.push(t[i - 1] + Math.max(Math.hypot(b.x - a.x, b.z - a.z) / FL_SPEED, Math.abs(Math.atan2(Math.sin(b.ry - a.ry), Math.cos(b.ry - a.ry))) / FL_TURN_SPEED) * 1000 / pace);
      }
      const total = t[t.length - 1];
      indoorTrip.pose = () => wsDrivePose();
      const route = typeof wsDoorRouteSet === 'function' ? wsDoorRouteSet(mesh, poses.map(p => ({ x: S.x + p.x, z: S.z + p.z }))) : null;
      if (route) await wsDoorDriveWait(route);
      if (typeof lsMeasure === 'function') await lsMeasure(mesh);
      const door = typeof wsDoorDriveGate === 'function' ? wsDoorDriveGate(mesh) : null, gate = typeof lsGate === 'function' ? lsGate(v, mesh, door, [workshopTrip.flPallet]) : door;
      let i = 0;
      await wsAnimate(total, k => {
        const now = k * total;
        while (i < t.length - 2 && t[i + 1] < now) i++;
        while (i > 0 && t[i] > now) i--;   // (put back a step by the gate)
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
      }, gate).finally(() => { if (route) wsDoorRouteEnd(route); });
      return gate && gate.over && gate.over() ? { i, hit: gate.hit, here: { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y } } : null;
    }

// The parts pallet for a sub-assembly, waiting in parking bay 1
let forkliftPartsPallet = null;

// Carry the parts for a heavy sub-assembly of a hangar build with the forklift. true when they were
// carried; false (he says why) when the forklift isn't there, isn't ready, or the way isn't clear.
// (opts.what: the load's words instead of "<sub> parts"; opts.before: stops walked first, as in goIntoWorkshop)
async function forkliftCarryBuildParts(p, sub, planFn = forkliftPartsPlan, opts = {}) {
      flStopped = '';
      const v = theForklift();
      if (!v || forkliftBusy || typeof goIntoWorkshop !== 'function' || typeof vehicleMeshes === 'undefined' || !vehicleMeshes[v.id]) return false;
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) return false;
      if (forkliftCharge(v) < 15) { state.speechBubble = opts.what ? `The forklift battery is low (${Math.round(forkliftCharge(v))}%), so the ${opts.what} ${flAre(opts.what) === 'are' ? 'wait' : 'waits'} until it has charged.` : 'The forklift battery is low, so I carry these by hand this time.'; return false; }
      const what = opts.what || `${String(sub.name || 'build').toLowerCase()} parts`;
      const extra0 = FL_LOAD_EXTRA;
      if (typeof lsTaking === 'function') lsTaking(null);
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
              ctx.say('The forklift does not fit that way', `I can't get the forklift through with the ${what}: ${typeof lsPlainWhy === 'function' ? lsPlainWhy(plan.fail) : plan.fail}. ${opts.failSay || "I'll carry them by hand."}`);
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
        FL_LOAD_EXTRA = extra0;
        forkliftBusy = false;
      }
    }

// Is it in the picture now? (its middle in the camera's view, within 80 units)
function flSeen(obj) { return Boolean(obj && obj.parent) && flSpotSeen(obj.getWorldPosition(new THREE.Vector3())); }
function flSpotSeen(at) {
      if (typeof camera === 'undefined' || !camera || typeof camera.updateMatrixWorld !== 'function') return false;
      const p = new THREE.Vector3(at.x, at.y, at.z);
      if (p.distanceTo(camera.position) > 80) return false;
      camera.updateMatrixWorld();
      p.applyMatrix4(new THREE.Matrix4().copy(camera.matrixWorld).invert()).applyMatrix4(camera.projectionMatrix);
      return Math.abs(p.x) < 1.15 && Math.abs(p.y) < 1.15 && p.z < 1;
    }
// The last run's parts pallet, its parts long built in: away once nobody sees it (at once where the next one stands)
const flRetiring = [];
function flRetire(old, at = null) {
      if (!old || !old.parent || old.userData.own) return;   // (one of the stack's own is never taken away: js/emptypallets.js)
      const S = WORKSHOP_SITE, there = at && old.parent === scene && Math.hypot(old.position.x - S.x - at.x, old.position.z - S.z - at.z) < 2;
      if (there || !flSeen(old)) old.parent.remove(old); else flRetiring.push(old);
    }
if (typeof perfEvery === 'function') perfEvery(2000, () => { for (let i = flRetiring.length - 1; i >= 0; i--) if (!flSeen(flRetiring[i])) { const o = flRetiring.splice(i, 1)[0]; if (o.parent) o.parent.remove(o); } });
// The parts, on a pallet in parking bay 1. A pallet he has just loaded
// there himself (flWaitingPallet) is the one lifted when it stands where this plan picks it up; otherwise
// it is put where the plan has it waiting.
function flStagePallet(plan, what) {
      // (the caller's own pallet where it stands: forkliftPalletPickPlan opts.pallet)
      if (plan.pallet) { if (plan.sheet) flPalletSheet(plan.pallet, flSheetSpec(plan.sheet)); workshopTrip.forkliftPallet = plan.pallet; return plan.pallet; }
      const old = forkliftPartsPallet, w = old && old.parent === scene && old.userData.waitingAt;
      if (w && Math.hypot(w.x - plan.stage.x, w.z - plan.stage.z) < 0.01) {
        delete old.userData.waitingAt;
        workshopTrip.forkliftPallet = old;
        return old;
      }
      flRetire(old, plan.stage);
      const y = plan.floorY !== undefined ? plan.floorY : wsGroup.position.y + WS_F1;
      // (one of the stack's own stands there: that one, with what has been put on it)
      const own = flSkidLoad(what) || typeof flOwnAt !== 'function' ? null : flOwnAt(WORKSHOP_SITE.x + plan.stage.x, WORKSHOP_SITE.z + plan.stage.z, y);
      if (own) {
        if (own.userData.rec.what !== what && !plan.sheet) flPalletGoods(own, what);
        delete own.userData.waitingAt;
        forkliftPartsPallet = own;
        workshopTrip.forkliftPallet = own;
        return own;
      }
      const pallet = palletModel(what, plan.sheet ? { sheet: plan.sheet } : {});
      pallet.scale.setScalar(FORKLIFT_SCALE);
      pallet.userData.isPallet = true;
      pallet.position.set(WORKSHOP_SITE.x + plan.stage.x, y, WORKSHOP_SITE.z + plan.stage.z);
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
        if (old.userData.own && !sheet && old.userData.rec.what !== what) { flPalletGoods(old, what); flOwnStands(old, what); old.userData.waitingAt = { x: stage.x, z: stage.z }; }
        if (sheet) flPalletSheet(old, flSheetSpec(sheet));
        if (sheet && old.userData.own) flOwnStands(old, what);
        return old;
      }
      flRetire(old, stage);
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

// The poses from where the truck really stands (it went in to a pallet a few centimetres off the planner's grid): the
// difference eased out over the first 1.5 units
function flEaseFrom(poses, mesh) {
      const S = WORKSHOP_SITE, dx = mesh.position.x - S.x - poses[0].x, dz = mesh.position.z - S.z - poses[0].z, d = Math.hypot(dx, dz);
      if (d < 1e-6 || d > 0.4) return poses;
      let run = 0;
      return poses.map((p, i) => {
        if (i) run += Math.hypot(p.x - poses[i - 1].x, p.z - poses[i - 1].z);
        const k = Math.max(0, 1 - run / 1.5);
        return { ...p, x: p.x + dx * k, z: p.z + dz * k };
      });
    }
// The way in parted where its last straight begins (2 units or more from the end): [to there, from there]. With the load it
// goes in to: as far as brings its middle where the forks carry it (never into the shanks)
function flSplitIn(poses, load = null, least = 2) {
      const n = poses.length - 1, e = poses[n], f = flFwd(e.ry);
      let i = n, len = 0;
      while (i > 0 && len < least - 1e-6) {
        const a = poses[i - 1], b = poses[i], u = (b.x - a.x) * f.x + (b.z - a.z) * f.z, w = Math.abs((b.x - a.x) * f.z - (b.z - a.z) * f.x);
        if (Math.abs(a.ry - e.ry) > 1e-6 || u <= 0 || w > 0.02) break;
        len += u; i--;
      }
      const near = poses.slice(i);
      if (load && len > 0.5) {
        const S = WORKSHOP_SITE, p = load.getWorldPosition(new THREE.Vector3());
        const more = Math.max(-0.3, Math.min(0.3, (p.x - S.x - e.x) * f.x + (p.z - S.z - e.z) * f.z - FL_SIZE.load));
        let run = 0;
        const out = near.map((q, j) => { if (j) run += Math.hypot(q.x - near[j - 1].x, q.z - near[j - 1].z); return { ...q, x: q.x + f.x * more * run / len, z: q.z + f.z * more * run / len }; });
        return [poses.slice(0, i + 1), out];
      }
      return [poses.slice(0, i + 1), near];
    }
// The record (state.workshop.pallets) of the pallet that stands at world point p on that floor: the nearest within 1.5
function flRecordAt(p, floor = 1) {
      const d = r => Math.hypot(r.x - p.x, r.z - p.z);
      return ((state.workshop && state.workshop.pallets) || []).filter(r => r && (r.floor || 1) === (floor || 1) && d(r) < 1.5).sort((a, b) => d(a) - d(b))[0] || null;
    }
// The save keeps 24; one that stands in its place (upstairs, in the hangar's store, or with a sheet, a casting or a thing of his on) is never forgotten
function flPalletsTrim(list) {
      while (list.length > 24) {
        let i = list.length - 1;
        while (i >= 0 && list[i] && (list[i].lift || list[i].store || list[i].sheet || list[i].name || flSkidLoad(list[i].what))) i--;
        if (i < 0) return;
        list.splice(i, 1);
      }
    }

// Drive a planned run (forkliftPartsPlan, forkliftHaulPlan, forkliftNorthPlan): the parts pallet put where
// it waits, each leg driven, the pallet picked up and set down, the battery and the diary
async function forkliftRunPlan(v, plan, p, what, say0) {
      // (what he says and writes names the skid for a load that travels on one: flSkidLoad)
      const say = (...a) => say0(...a.map(t => flCarrierWords(what, t)));
      const pallet = flStagePallet(plan, what), mesh = vehicleMeshes[v.id], home = plan.floorY !== undefined ? plan.floorY : wsGroup.position.y + WS_F1;
      const mast = h => flMastTo(v, () => ({ h, t: h >= FL_CARRY_H ? 0.08 : h ? 0.03 : flLevelTilt(v) }), 300);
      workshopTrip.flPallet = pallet;
      // (no way on: he sets down what he carries, there, and the run ends)
      const drive = async (poses, leg, pace) => {
        if (await forkliftDrivePoses(v, poses, leg.outside, leg.y, pace) !== false) return;
        const L = mesh.userData.load, at = L && L.children.includes(pallet) ? await flSetDown(v, pallet, mesh.position.y) : null;
        if (at && !pallet.userData.own) { const list = (state.workshop.pallets = state.workshop.pallets || []), i = rec ? list.indexOf(rec) : -1; if (i >= 0) list.splice(i, 1); const now = { ...(rec || {}), what: (rec && rec.what) || what, x: at.x, z: at.z, ry: at.ry, at: Date.now(), ...(leg.floor ? { floor: leg.floor } : {}) }; if (plan.onLeft) plan.onLeft(now); list.unshift(now); rec = null; flPalletsTrim(list); }
        v.x = mesh.position.x; v.z = mesh.position.z; v.rotY = mesh.rotation.y; savePersistentBrainState();
        throw new Error('the forklift found no way on');
      };
      let rec = null, high = false;
      v.plugged = false;
      forkliftChargerShow(v, plan.charger || forkliftChargerGroup);
      say(`Forklift: fetching the ${what}`, plan.about || `The ${what} ${flAre(what)} on a pallet in ${plan.from}. Beacon on, forks low.`);
      for (const [li, leg] of plan.legs.entries()) {
        const next = plan.legs[li + 1] || {};
        if (leg.kind === 'drive' || leg.kind === 'back') {
          say(`Forklift: ${leg.say.toLowerCase()}`);
          workshopTrip.forkliftLeg = leg;
          leg.poses = flEaseFrom(leg.poses, mesh);
          // (empty: the forks 15 cm up on the way, down again before they go in or as it parks)
          if (leg.kind === 'drive' && !leg.loaded && mesh.userData.carriage && mesh.userData.carriage.position.y < FL_EMPTY_H - 0.01) await mast(FL_EMPTY_H);
          // (into a pallet, or over a beam with one: it stops short, sets the forks to the height, and creeps in)
          const raised = next.kind === 'lower' && Number.isFinite(next.y) && next.y - home > 0.1;
          if (leg.kind === 'drive' && (next.kind === 'lift' || raised)) {
            const [far, near] = flSplitIn(leg.poses, next.kind === 'lift' ? pallet : null, raised ? 2.5 : 2);   // (raised: clear of what stands under the beam)
            if (far.length > 1) await drive(far, leg);
            if (raised) await flMastTo(v, () => { const t = flLevelTilt(v); return { h: flMastForPoint(v, pallet, FL_ORIGIN, next.y + 0.12, t), t }; });
            else await flMastTo(v, () => ({ h: flEntryH(v, pallet), t: flLevelTilt(v) }), 300);
            const done = raised ? () => {} : flFollow(v, pallet);
            try { if (near.length > 1) await drive(near, leg, 0.6); } finally { done(); }
            continue;
          }
          // (window.__wsHold = 'forklift' holds the loaded drive half way, for a picture)
          // (window.__wsHold = 'forklift:haul road' holds the loaded leg whose words include 'haul road')
          const want = String(window.__wsHold || ''), which = want.split(':')[1];
          const holdHere = leg.loaded && leg.kind === 'drive' && /forklift/i.test(want) && (!which || leg.say.toLowerCase().includes(which.toLowerCase()));
          const half = holdHere ? Math.floor(leg.poses.length / 2) : leg.poses.length;
          const out = leg.kind === 'back' && !leg.loaded && li && plan.legs[li - 1].kind === 'lower' ? flFollow(v, pallet) : () => {};
          try { await drive(leg.poses.slice(0, half + 1), leg); } finally { out(); }
          if (holdHere) {
            window.__wsHeld = 'forklift';
            const t0 = Date.now();
            while (window.__wsHold && /forklift/i.test(window.__wsHold) && Date.now() - t0 < 600000) await tripPause(100);
            window.__wsHeld = null;
            await drive(leg.poses.slice(half), leg);
          }
          if (leg.kind === 'back' && high) { high = false; if (leg.loaded) await mast(FL_CARRY_H); else await mast(FL_EMPTY_H); }
        } else if (leg.kind === 'ride') {
          // the north building's freight lift: called to his floor (empty), or up or down with the truck on it
          say(`Forklift: ${leg.say.toLowerCase()}`);
          const m = vehicleMeshes[v.id];
          if (typeof wnSetDecksFor === 'function') wnSetDecksFor(leg.to > 1 ? Math.max(leg.from || 1, leg.to) : null);
          await wnCabTo(leg.to, leg.carry && m ? y => { m.position.y = y; wsHoldVehicle(m); wsSeatKelo(m); } : null);
          if (typeof wnSetDecksFor === 'function') wnSetDecksFor(leg.carry && leg.to > 1 ? leg.to : null);
        } else if (leg.kind === 'lift') {
          say(leg.say ? `Forklift: ${leg.say.toLowerCase()}` : `Forklift: picking up the ${what}`);
          // (one that was standing there, in his records: its record stays as it is until it stands again somewhere, so a
          // reload in the middle of the run finds it where it was, not gone and not twice)
          if (leg.take) rec = flRecordAt(pallet.getWorldPosition(new THREE.Vector3()), leg.take.floor);
          high = await flTake(v, pallet);
        } else if (leg.kind === 'mast') {
          // (to a height: leg.h, or the one that puts the pallet's deck at leg.deckY; leg.tilt at the end)
          say(`Forklift: ${leg.say.toLowerCase()}`);
          // (level by the ground, not by the truck, which may still lean from braking)
          await flMastTo(v, () => {
            const t = Number.isFinite(leg.tilt) ? (leg.tilt ? leg.tilt : flLevelTilt(v)) : mesh.userData.mast.rotation.z;
            return { h: Number.isFinite(leg.h) ? leg.h : flMastForDeck(v, pallet, leg.deckY, t), t };
          }, 800);
        } else if (leg.kind === 'slide') {
          await flSlideSheet(v, plan, pallet, say);
        } else if (leg.kind === 'lower') {
          say(leg.say ? `Forklift: ${leg.say.toLowerCase()}` : `Forklift: setting the ${what} down ${plan.pd ? `at P/D ${plan.pd}` : 'by the build'}`);
          const y = Number.isFinite(leg.y) ? leg.y : home, at = await flSetDown(v, pallet, y);
          high = y - home > 0.1;
          // (a sheet still on it is in the record, to be drawn there again after a reload: flRestoreSheetPallets)
          const shu = pallet.children && pallet.children[8] && pallet.children[8].userData && pallet.children[8].userData.sheet;
          const now = { what: leg.what || what, x: at.x, z: at.z, ry: at.ry, at: Date.now(), ...(leg.floor ? { floor: leg.floor } : {}), ...(shu ? { sheet: { ...shu } } : {}), ...(leg.rec || {}) };
          const list = (state.workshop.pallets = state.workshop.pallets || []), i = rec ? list.indexOf(rec) : -1;
          if (i >= 0) list.splice(i, 1);
          rec = null;
          // (one of the stack's own keeps its own record, whatever it stands beside: js/emptypallets.js)
          if (pallet.userData.own) flOwnStands(pallet, now.what, plan.down ? (/empty pallet/.test(now.what) ? {} : { part: true }) : plan.pd ? { pd: plan.pd } : p && p.bom && p.site ? { build: p.id } : {});
          if (leg.onDown) leg.onDown(now, pallet);
          if (!leg.unrecorded) list.unshift(now);
          flPalletsTrim(list);
          savePersistentBrainState();
        }
      }
      if (!plan.keepLoaded) await mast(0);   // (parked: the forks flat on the floor)
      v.x = mesh.position.x; v.z = mesh.position.z; v.rotY = mesh.rotation.y;
      // (the battery: the run's driving time against FL_BATTERY_HOURS of driving on a full charge)
      const driveS = plan.legs.filter(l => l.poses).reduce((t, l) => t + flPosesSeconds(l.poses), 0);
      plan.used = Math.round(driveS / 3600 / FL_BATTERY_HOURS * 100 * 100) / 100;
      plan.driveS = Math.round(driveS);
      v.charge = Math.max(0, Math.round((forkliftCharge(v) - plan.used) * 100) / 100);
      // (a run that stops loaded outside, forkliftPalletPickPlan: the caller drives on and sets the pallet down)
      if (plan.keepLoaded) return true;
      // (a run that ends beside its pallet, js/northpallets.js: it goes on from there, and knows where its charger is)
      if (plan.waits) v.waits = { x: plan.waits.x, z: plan.waits.z, ry: plan.waits.ry }; else { delete v.waits; v.plugged = true; }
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
      const spot = flPDSpot(pd);
      const { sources } = forkliftPartsSpots({ id: 'north-delivery', site: {} });
      let why = 'no source';
      for (const src of sources) {
        const pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
        if (base.some(c => Math.hypot(c.x - stage.x, c.z - stage.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const toPick = await flLegIn(site, start, pick, base);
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
const FL_OUT_STOPS = [[0, 0], [1.5, 0], [3, 0], [0, Math.PI], [-1.5, Math.PI], [1.5, Math.PI]];   // [further east before the door, turned by]
async function forkliftPalletPickPlan(site, v, spot, opts = {}) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      // (the pallet itself is not in the way of the forks going under it)
      const base = (opts.obstacles || (l => l))(wsObstacles(1)).filter(c => Math.hypot(c.x - spot.x, c.z - spot.z) > FL_SIZE.loadHalf.x * 0.9 || c.wall);
      const others = typeof flWorldObstacles === 'function' ? flWorldObstacles(v) : [], world = flWorldPrep(others);
      let out = opts.out;
      if (!out && typeof workshopAssemblyBay === 'function') { const o = workshopAssemblyBay(1).outside; out = { x: o.x - S.x, z: o.z - S.z, ry: -Math.PI / 2 }; }
      if (!out) return { fail: 'nowhere outside to take it' };
      let why = 'no heading to pick it up';
      // (from the pallet's own short sides first: the way the forklift set it down)
      const own = opts.pallet && opts.pallet.rotation && !(opts.pallet.userData || {}).forkUnder ? [0, Math.PI].map(a => flHeading(opts.pallet.rotation.y + a) * Math.PI / 2) : [];
      for (const ry of opts.ry || [...own, ...[Math.PI / 2, -Math.PI / 2, 0, Math.PI].filter(a => !own.some(b => Math.abs(Math.sin((a - b) / 2)) < 0.1))]) {
        const pick = flPoseForLoad(spot, ry);
        if (typeof lsLoadRect === 'function' && opts.pallet) FL_LOAD_EXTRA = lsLoadRect(opts.pallet, pick);   // (its true size with what stands on it; put back when the run is over)
        const toPick = await flLegIn(site, start, pick, base);
        if (toPick.fail) { why = `to the pallet: ${toPick.fail}`; continue; }
        const out1 = forkliftBackOut(pick, 2.0, base, true);
        if (out1.fail) { why = `backing out with the pallet: ${out1.fail}`; continue; }
        // (before the door, forks west; with something standing there, a snowmobile in its own bay in the yard, further along before the door or forks
        // east: a welded piece of 26 kg waited on its pallet for good, and he rode to it and home again all day)
        let stop, toOut, first = null; const oy = Number.isFinite(out.ry) ? out.ry : -Math.PI / 2;
        for (const [dx, ry2] of FL_OUT_STOPS) {
          stop = flSnap({ x: out.x + dx, z: out.z }, oy + ry2);
          toOut = await forkliftLeg(site, out1.poses[out1.poses.length - 1], stop, [], true, flSiteHit(base, world, true));
          if (!toOut.fail) break;
          first = first || toOut.fail;
        }
        if (toOut.fail) { why = `out of the door: ${first}`; continue; }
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
        return Object.assign(q => forkliftWorldHit(q, prep, loaded, on), { floorY: yF });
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
      const spot = flPDSpot(pd);
      let why = 'no source';
      for (const src of sources) {
        const pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
        if (base.some(c => Math.hypot(c.x - stage.x, c.z - stage.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const toPick = await flLegIn(site, start, pick, base);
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
        return Object.assign(q => forkliftWorldHit(q, prep, loaded, on), { floorY: yF });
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
      const spot = flPDSpot(pd);
      const take = flPoseForLoad(spot, pd.ry), at = flLoadAt(take);
      const toCar = await forkliftLeg(site, start, inCarU, [], false, flSiteHit(base, world1, false));
      if (toCar.fail) return { fail: `into the lift: ${toCar.fail}` };
      const toTake = await flLegIn(site, inCarU, take, [], upHit(false));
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
      const spot = flPDSpot(pd);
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
      const toTake = await flLegIn(site, start, take, [], flSiteHit(base, world1, false));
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
      const upHit = (loaded, list = upObst) => { const prep = flWorldPrep(list), on = northFloorOn(f); return Object.assign(q => forkliftWorldHit(q, prep, loaded, on), { floorY: yF }); };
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
      const spot = flPDSpot(pd);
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
      const toTake = await flLegIn(site, inCarU, take, [], upHit(false));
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
        { kind: 'mast', h: FL_CARRY_H, tilt: 0.08, say: 'Forks down' },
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
function flMastForDeck(v, pallet, y, tilt = null) { return flMastForPoint(v, pallet, { x: 0, y: FL_PALLET_DECK, z: 0 }, y, tilt); }
// He gets down, walks round to the side of the forks and walks the sheet across onto the bed in two pushes
// (flSheetPush); the sheet moves only as far as he has walked with his hands on it, never without him. Then back
// to the truck's side. The sheet stays on the bed.
async function flSlideSheet(v, plan, pallet, say) {
      const B = plan.bed, y = plan.floorY, w = flSheetPush(B.pose, B.side, plan.sheet), f = w.f;
      const goods = pallet && pallet.children ? pallet.children.slice(8) : [];
      const tU = plan.sheet ? flSheetSpec(plan.sheet).tU : 0.2 * FORKLIFT_SCALE;
      say('Forklift: sliding the sheet onto the bed', 'Mast level, handbrake on. Down off the truck, round to the side of the forks, and walk the sheet across onto the bed.');
      const truck = vehicleMeshes[v.id], off = { x: w.off.x, y, z: w.off.z };
      // (down off the seat and up onto it again over a second, js/liftpallets.js: he stood beside it and was in the seat in one frame, 0.65 up, BUG-749)
      if (truck) await liftSeatMove(truck, off, false);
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
      if (truck) await liftSeatMove(truck, null, true);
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
// The stop on foot before the run: the load goes onto the pallet in parking bay 1. (waited: without setDown it stood there already)
function flLoadStop(what, sheet = null, setDown = null, waited = false) {
      const S = WORKSHOP_SITE, park = workshopHangarBays('parking')[0];
      // (he stands on the bay's north side, where the forks come in, a pallet's half length and a step off it)
      return { stand: { x: park.x - S.x, z: park.z - S.z - (FL_SIZE.loadHalf.x + 0.7) }, floor: 1, act: async ctx => {
        // (the load is on the pallet from this moment, and that pallet is the one the forklift lifts)
        flWaitingPallet(what, sheet);
        const carrier = flSkidLoad(what) ? 'skid' : 'pallet', are = flAre(what) === 'are';
        if (setDown || !waited) { ctx.say(`Loading the ${what} onto the ${carrier}`, `Putting the ${what} on the ${carrier} in parking bay 1 for the forklift.`); if (setDown) setDown(); }
        else ctx.say(`The ${what} on the ${carrier}`, `The ${what} ${are ? 'have' : 'has'} been waiting in the hangar by parking bay 1. On the ${carrier} with ${are ? 'them' : 'it'}, and up ${are ? 'they go' : 'it goes'}.`);
        if (typeof tripPause === 'function') await tripPause(1500);
        return true;
      } };
    }
async function flSupplyDeliveryRun(pdKey, what, setDown, sheet = null) {
      if (typeof workshopHangarBays !== 'function' || !workshopHangarBays('parking')[0]) return false;
      return forkliftNorthBuildingDelivery(pdKey, what, { what, before: [flLoadStop(what, sheet, setDown, true)], sheet });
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
      const B = 2, buckets = new Map(), reach = 5;   // (the longest load's far corner and the margin)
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
      if (!flHullOnCells(cells, S.x + q.x, S.z + q.z, f, sd, FL_SIZE.back, uHi, hwAll)) for (const [ri, [u0, u1, hw]] of flRects(loaded).entries()) {
        const nu = Math.max(1, Math.ceil((u1 - u0) / 0.25)), nv = Math.max(1, Math.ceil(2 * hw / 0.25));
        for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
          const u = u0 + (u1 - u0) * a / nu, v = -hw + 2 * hw * b / nv;
          const wx = S.x + q.x + f.x * u + sd.x * v, wz = S.z + q.z + f.z * u + sd.z * v;
          if (cells && flCellOk(cells, wx, wz)) continue;
          // (outdoors the load may stand out over the grass beside the paving, where that is no higher: a casting on the crate
          // pad reaches past its west edge, and it could never be fetched)
          if (!onFloor(wx, wz) && !(ri >= 2 && onFloor === flPaved && getIslandGroundHeight(wx, wz) < getIslandGroundHeight(S.x + q.x, S.z + q.z) + 0.15)) return `off the paved ground at (${wx.toFixed(1)}, ${wz.toFixed(1)})`;
          // (the margin: within FL_MARGIN of an obstacle counts as touching it; obstacleProbe's d is the
          // distance outside it, so the footprint's edge samples cover the band round the truck)
          for (const o of near) if (obstacleProbe(o, wx, wz).d < (a === 0 || a === nu || b === 0 || b === nv ? flMargin : 0)) return `${o.flWhat || (o.hw !== undefined ? 'a wall or building' : 'something in the way')} at (${wx.toFixed(1)}, ${wz.toFixed(1)})`;
        }
      }
      // (on a deck upstairs the ground under the building is not what it stands on)
      if (!onFloor.deck && typeof getIslandGroundHeight === 'function') {
        const feet = [[FL_SIZE.back, -FL_SIZE.halfW], [FL_SIZE.back, FL_SIZE.halfW], [FL_SIZE.bodyFront, -FL_SIZE.halfW], [FL_SIZE.bodyFront, FL_SIZE.halfW]];
        if (onFloor.flat && feet.every(([u, v]) => onFloor.flat(S.x + q.x + f.x * u + sd.x * v, S.z + q.z + f.z * u + sd.z * v))) return null;
        const boxes = prep.groundBoxes === undefined ? (prep.groundBoxes = flGroundBoxes()) : prep.groundBoxes;
        const hs = feet.map(([u, v]) => flGroundHeight(S.x + q.x + f.x * u + sd.x * v, S.z + q.z + f.z * u + sd.z * v, boxes));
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
      const was = { riding: state.riding, mode: state.ridingMode, ry: state.botRotY, spot: drvState.turnSpot };
      const there = p => Boolean(p && p.length && Math.hypot(p[p.length - 1].x - to.x, p[p.length - 1].z - to.z) < 1);
      state.riding = v.id; state.ridingMode = 'land';
      let path = null;
      try {
        path = drvFindPath(from, to);
        // (facing away from the way, a vehicle that cannot turn where it stands is sent to a spot where it can, and the
        // way ends there; these poses turn on the spot, so it is asked again facing another way)
        for (let i = 0; i < 4 && !there(path) && drvLastRoute && drvLastRoute.turnSpot; i++) { state.botRotY = i * Math.PI / 2; path = drvFindPath(from, to); }
      } catch (e) { path = null; } finally { state.riding = was.riding; state.ridingMode = was.mode; state.botRotY = was.ry; drvState.turnSpot = was.spot; }
      return there(path) ? path : null;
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
          // (every point: the way begins at its first bend, not where the truck stands. Without that one it cut the Workshop's corner)
          pts.push(...r);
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
      // (not the small circles js/solid.js lays round drawn things for his own walk, parked vehicles among them: for the truck js/vehiclesolid.js looks at what is drawn while it drives)
      const out = (typeof worldObstacles !== 'undefined' ? worldObstacles : []).filter(o => !o.drawn);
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
      return z >= H.z + H.d / 2 + 0.6 && flNorthYard(x, z, 0) && flPaved(x, z);
    }
// (the piece of the yard before that door it turns in: over all the paved ground, a way that is not there took it 20 s to find out)
function flNorthYard(x, z, r) { const H = NORTH_HANGAR; return Math.abs(x - H.x) + r < 14 && z + r < H.z + H.d / 2 + 16; }
// (for the clear cells, as flPaved's; and flat: on the hangar's own slab, where no slope is to be looked for)
flNorthFloor.disk = (x, z, r) => {
      const H = NORTH_HANGAR;
      if (Math.abs(x - H.x) + r < H.w / 2 - 0.35 && Math.abs(z - H.z) + r < H.d / 2 - 0.35) return true;
      return z - r >= H.z + H.d / 2 + 0.6 && flNorthYard(x, z, r) && flPaved.disk(x, z, r);
    };
Object.defineProperty(flNorthFloor, 'box', { get() { const H = NORTH_HANGAR; return { x0: H.x - H.w / 2, x1: H.x + H.w / 2, z0: H.z - H.d / 2, z1: H.z + H.d / 2 + 16 }; } });
flNorthFloor.flat = (x, z) => Math.abs(x - NORTH_HANGAR.x) < NORTH_HANGAR.w / 2 && Math.abs(z - NORTH_HANGAR.z) < NORTH_HANGAR.d / 2;

// On the forklift road behind the hangar's rear door, heading ry (on the road's centre line: its 7.7 units are the loaded
// truck's 2.66-unit swing and the margin each side)
function flHaulRoadPose(ry) {
      const S = WORKSHOP_SITE, HG = WORKSHOP_HANGAR, RD = WORKSHOP_LAND.road, g = x => Math.round(x / FL_GRID) * FL_GRID;
      return flFromAxle({ x: g(HG.x + HG.rearDoor.x - S.x), z: g((RD.minZ + RD.maxZ) / 2 - S.z) }, ry);
    }
// The haul road from there (roadPose) to just outside the big hangar's back door, the game's own route: { poses, pts (its
// points), doorOut } or { fail }
function flHaulRoad(v, roadPose, loaded, world) {
      const S = WORKSHOP_SITE, H = NORTH_HANGAR, RD = WORKSHOP_LAND.road, g = x => Math.round(x / FL_GRID) * FL_GRID, hit = q => forkliftWorldHit(q, world, loaded);
      const doorOut = { x: H.x, z: H.z + H.d / 2 + 3.0 };
      // (east along the forklift road to its end in the pass first: the game's own route would cut north
      // across the slope behind the hangar)
      // (it turns north just past the road's end, on the pass's levelled ground, where its loaded swing and the
      // margin are clear of the wing's back corner by about a unit)
      const roadEnd = { x: g(RD.maxX + 1.5 - S.x), z: flAxle(roadPose).z };
      // (and on north into the pass, so the game's route carries on up it rather than back round the wing)
      const passIn = { x: roadEnd.x, z: g(RD.minZ - 8 - S.z) };
      const alongRoad = flPosesAlong(roadPose, [roadEnd, passIn], null, hit);
      if (alongRoad.fail) return { fail: `along the forklift road: ${alongRoad.fail}` };
      const atDoor = flSnap({ x: doorOut.x - S.x, z: doorOut.z - S.z + FL_SIZE.axle }, Math.PI / 2);
      const up = flRoadPoses(v, alongRoad.poses[alongRoad.poses.length - 1], { x: S.x + passIn.x, z: S.z + passIn.z }, doorOut, flAxle(atDoor), Math.PI / 2, hit, world);
      if (up.fail) return { fail: `on the haul road: ${up.fail}` };
      return { poses: [...alongRoad.poses, ...up.poses.slice(1)], pts: [roadEnd, passIn, ...up.pts], doorOut };
    }

// The whole run planned, legs as in forkliftPartsPlan; or { fail }
async function forkliftHaulPlan(site, v, p) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, H = NORTH_HANGAR;
      const here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y };
      const start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      wsContentsCache.t = -1e9;
      // (the freight elevator's edges only matter when its platform is away from floor 1)
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      const around = () => [...flWorldObstacles(v), ...(typeof flNorthStanding === 'function' ? flNorthStanding() : [])], world = flWorldPrep(around());
      const outHit = loaded => q => forkliftWorldHit(q, world, loaded);
      const northHit = loaded => q => forkliftWorldHit(q, world, loaded, flNorthFloor);
      // Layout 1: the way out is the hangar's rear door and the forklift road behind the hangar and the wing,
      // to the haul road. Inside, the Workshop's walls and machines (forkliftPoseHit, its floor plan includes
      // the rear doorway and the road); once outside the buildings, the world's obstacles and ground as well.
      const both = loaded => { const w = flPrep(base); return q => forkliftPoseHit(q, w, loaded) || (workshopAreaAt(S.x + q.x, S.z + q.z) ? null : forkliftWorldHit(q, world, loaded)); };
      // 1. the parts pallet, staged in the hangar's parking bay 1 (the same spot as for a build in bay 1)
      const { sources } = forkliftPartsSpots(p);
      const roadPose = flHaulRoadPose(0);
      let toPick = null, out1 = null, toRoad = null, pick = null, stage = null, why = 'no source';
      for (const src of sources) {
        const pk = flPoseForLoad(src, src.ry), st = flLoadAt(pk);
        if (base.some(c => Math.hypot(c.x - st.x, c.z - st.z) < c.r + FL_SIZE.loadHalf.x)) { why = 'parking bay 1 is not clear'; continue; }
        const a = await flLegIn(site, start, pk, base);
        if (a.fail) { why = `to the parts pallet: ${a.fail}`; continue; }
        const b = forkliftBackOut(pk, 2.0, base, true);
        if (b.fail) { why = `backing out with the pallet: ${b.fail}`; continue; }
        // 2. down the lane, out of the rear door onto the forklift road, heading east
        const c = await forkliftLeg(site, b.poses[b.poses.length - 1], roadPose, [], true, both(true));
        if (c.fail) { why = `out of the rear door with the pallet: ${c.fail}`; continue; }
        toPick = a; out1 = b; toRoad = c; pick = pk; stage = st; break;
      }
      if (!toRoad) return { fail: why };
      // 3. the haul road
      const haulOut = flHaulRoad(v, roadPose, true, world);
      if (haulOut.fail) return haulOut;
      const atDoor2 = haulOut.poses[haulOut.poses.length - 1], doorOut = haulOut.doorOut;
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
      const withPallet = flWorldPrep([...around(), { x: S.x + at.x, z: S.z + at.z, r: FL_SIZE.loadHalf.x, flWhat: 'the parts pallet' }]);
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
      floorWords(pk, 'FORKLIFT 2 CHARGING', 1.6, 0.3, 0, 0, 0.6, { fg: '#1d4ed8' });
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
      const others = [...flWorldObstacles(v), ...(typeof flNorthStanding === 'function' ? flNorthStanding() : [])];
      const hit = loaded => { const w = flWorldPrep(others); return q => forkliftWorldHit(q, w, loaded, flNorthFloor); };
      const park4 = northHangarBays('parking').find(b => b.key === 'park4') || northHangarBays('parking')[1];
      const stageW = { x: park4.x - S.x, z: park4.z - S.z - 0.6 };
      const { drops } = forkliftPartsSpots(p);
      let why = 'no source';
      for (const ry of [-Math.PI / 2, Math.PI / 2, 0, Math.PI]) {
        const pick = flPoseForLoad(stageW, ry), stage = flLoadAt(pick);
        const toPick = await flLegIn(site, start, pick, [], hit(false));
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
          const home = await forkliftLeg(site, out2.poses[out2.poses.length - 1], typeof flAwayFrom === 'function' ? flAwayFrom(v, start) : start, [], false, q => forkliftWorldHit(q, withPallet, false, flNorthFloor));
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
async function forkliftNorthCarry(p, sub, planFn = forkliftNorthPlan, opts = {}) {
      const v = theNorthForklift();
      forkliftNorthCarry.why = null; flStopped = '';
      if (!v || !v.setUp || forkliftBusy || typeof vehicleMeshes === 'undefined' || !vehicleMeshes[v.id]) { forkliftNorthCarry.why = 'not set up, busy, or not drawn'; return false; }
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v)) { forkliftNorthCarry.why = 'he has not learned to drive it'; return false; }
      if (forkliftCharge(v) < 15) { forkliftNorthCarry.why = 'battery low'; return false; }
      const what = opts.what || `${String(sub.name || 'build').toLowerCase()} parts`;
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
        const plan = await planFn(null, v, p);
        workshopTrip.forkliftPlan = plan;
        if (plan.fail) { say('The forklift does not fit that way', `I can't get the forklift through with the ${what}: ${typeof lsPlainWhy === 'function' ? lsPlainWhy(plan.fail) : plan.fail}. ${opts.failSay || "I'll carry them by hand."}`); return false; }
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
