// Kelo-bot-1 — js/welding.js
// Loaded after groundwork.js. Welding done the real way, at the welding table in his Welding Studio
// (js/weldstudio.js):
//   - The right consumables for the process and the metal: MIG needs a shielding-gas cylinder
//     (75/25 argon-CO2 for steel, pure argon for aluminium, tri-mix for stainless) and a spool of
//     matching wire; TIG needs pure argon, tungsten electrodes and filler rods; stick needs electrodes.
//     Plus a welding hood and leather gloves. MIG on steel is his default.
//   - The first time, he learns MIG welding at NetNode (GROUND_JOBS + researchJob from js/groundwork.js),
//     and he asks for exactly what is missing, with the reason for each.
//   - He sets up by hand, in steps you can watch: chains the cylinder on the cart, screws the regulator
//     on, connects the gas hose to the welder, loads the wire spool, plugs in the gun lead and the work
//     clamp and clamps it to the table, opens the bottle valve and sets the flow. The hoses and cables
//     are real tubes between the parts. The setup is saved, so a reload keeps everything connected.
//   - He fetches his hood, puts it on, and it flips down as the arc strikes: a blue-white arc at the
//     gun tip that lights the shop, sparks and spatter, and a bead that runs along the joint, glowing
//     orange and cooling to grey.
//   - The gas, wire, rods and electrodes are used up (js/itemuse.js useUpItem); an empty cylinder is
//     swapped for a spare, and when the last is gone he asks for more.

// --- What each process takes ----------------------------------------------------------------------
const WELD_PROCESSES = {
  mig: {
    name: 'MIG', title: 'MIG welding', wiki: ['Gas metal arc welding', 'Shielding gas'],
    learned: 'MIG welding feeds a wire electrode through the gun while shielding gas flows round it. The arc melts the wire into the joint. Steel takes a 75/25 argon-CO2 mix and ER70S-6 wire; aluminium needs pure argon and aluminium wire. Hook up the gas, the gun and the work clamp, open the cylinder, set about 25 CFH of gas, and always wear a welding hood and gloves.',
    lead: 'MIG gun lead', gun: 'MIG gun', gas: true
  },
  tig: {
    name: 'TIG', title: 'TIG welding', wiki: ['Gas tungsten arc welding'],
    learned: 'TIG welding holds the arc on a tungsten electrode that doesn\'t melt, under pure argon, while you dip a filler rod into the puddle by hand. Clean metal, a sharp tungsten, about 20 CFH of argon, a hood and gloves.',
    lead: 'TIG torch lead', gun: 'TIG torch', gas: true
  },
  stick: {
    name: 'stick', title: 'stick welding', wiki: ['Shielded metal arc welding'],
    learned: 'Stick welding burns a flux-coated electrode clamped in the holder; the flux makes its own shielding gas and leaves slag to chip off. No gas cylinder needed: just the electrodes, the work clamp, a hood and gloves.',
    lead: 'electrode holder lead', gun: 'electrode holder', gas: false
  }
};

// Safety gear for any arc
const WELD_SAFETY = [
  { role: 'hood', re: /welding (hood|helmet|mask)|auto-?darkening/i, ask: 'A welding hood with an auto-darkening lens', why: 'to protect my eyes and face from the arc\'s UV light and the sparks' },
  { role: 'gloves', re: /welding (gloves|gauntlets)|welder'?s gloves/i, ask: 'A pair of leather welding gloves', why: 'to keep the heat and spatter off my hands' }
];

// Consumables by process and metal: role, how to recognise it, what to ask for and why
const WELD_CONSUMABLES = {
  mig: {
    steel: [
      { role: 'gas', re: /(argon|ar)\W*(\/|-|\s)?\W*co2|\bc25\b|75\/25|co2.*argon/i, ask: 'A 75/25 argon-CO2 shielding gas cylinder', why: 'to shield the molten steel from the air so the bead doesn\'t come out porous', flow: 25 },
      { role: 'wire', re: /^(?!.*(\btig\b|\brods?\b)).*er70s|(mild )?steel (mig )?wire|mig wire(?!.*(alumin|stainless|er4043|er5356|er308))/i, ask: 'A spool of ER70S-6 MIG wire (0.030 inch)', why: 'as the filler wire for mild steel' }
    ],
    aluminium: [
      { role: 'gas', re: /^(?!.*(co2|c25|mix|helium|tri)).*argon/i, ask: 'A 100% argon shielding gas cylinder', why: 'because aluminium needs pure argon; CO2 in the mix would burn it', flow: 30 },
      { role: 'wire', re: /^(?!.*(\btig\b|\brods?\b|electrode)).*(er4043|er5356|alumin\w* (mig )?wire)/i, ask: 'A spool of ER4043 aluminium MIG wire', why: 'to match the aluminium' }
    ],
    stainless: [
      { role: 'gas', re: /tri-?mix|98\/2|helium/i, ask: 'A tri-mix (helium-argon-CO2) shielding gas cylinder', why: 'so stainless welds stay clean and don\'t lose their corrosion resistance', flow: 25 },
      { role: 'wire', re: /^(?!.*(\btig\b|\brods?\b|electrode)).*(er308|stainless (mig )?wire)/i, ask: 'A spool of ER308L stainless MIG wire', why: 'to match the stainless steel' }
    ]
  },
  tig: {
    steel: [
      { role: 'gas', re: /^(?!.*(co2|c25|mix|helium|tri)).*argon/i, ask: 'A 100% argon shielding gas cylinder', why: 'because TIG only works under pure argon', flow: 20 },
      { role: 'tungsten', re: /tungsten/i, ask: 'A pack of 2% lanthanated tungsten electrodes', why: 'to carry the arc in the TIG torch' },
      { role: 'filler', re: /er70s-2|steel (tig |filler )?rods?|(tig|filler) rods?(?!.*(alumin|stainless|er4043|er308))/i, ask: 'A tube of ER70S-2 TIG filler rods', why: 'to add metal to steel joints' }
    ],
    aluminium: [
      { role: 'gas', re: /^(?!.*(co2|c25|mix|helium|tri)).*argon/i, ask: 'A 100% argon shielding gas cylinder', why: 'because TIG only works under pure argon', flow: 20 },
      { role: 'tungsten', re: /tungsten/i, ask: 'A pack of 2% lanthanated tungsten electrodes', why: 'to carry the arc in the TIG torch' },
      { role: 'filler', re: /er4043.*rod|alumin\w* (tig |filler )?rods?/i, ask: 'A tube of ER4043 aluminium TIG filler rods', why: 'to match the aluminium' }
    ],
    stainless: [
      { role: 'gas', re: /^(?!.*(co2|c25|mix|helium|tri)).*argon/i, ask: 'A 100% argon shielding gas cylinder', why: 'because TIG only works under pure argon', flow: 20 },
      { role: 'tungsten', re: /tungsten/i, ask: 'A pack of 2% lanthanated tungsten electrodes', why: 'to carry the arc in the TIG torch' },
      { role: 'filler', re: /er308.*rod|stainless (tig |filler )?rods?/i, ask: 'A tube of ER308L stainless TIG filler rods', why: 'to match the stainless steel' }
    ]
  },
  stick: {
    steel: [{ role: 'electrode', re: /e7018|e6013|e6011|e6010|(steel |stick )electrodes?|welding rods?(?!.*(alumin|stainless))/i, ask: 'A box of E7018 stick electrodes', why: 'as the rods that carry the arc and fill the joint on steel' }],
    aluminium: [{ role: 'electrode', re: /e4043|alumin\w* electrodes?/i, ask: 'A box of aluminium stick electrodes (E4043)', why: 'to match the aluminium' }],
    stainless: [{ role: 'electrode', re: /e308|stainless electrodes?/i, ask: 'A box of E308L-16 stainless electrodes', why: 'to match the stainless steel' }]
  }
};

// A gas cylinder he can take to the welder: on its rack, or one of his that no machine of the Workshop holds. The metal printer's argon counted as his welding
// gas: he set off to weld his airplane's aluminium, no cylinder was there to fetch, and he dropped the job without a word (BUG-803)
function weldGasOwned(re) {
      const rig = state.weldSetup && state.weldSetup.cylinder, all = ownedItemNames(), free = n => n === rig || all.filter(q => q === n).length > (typeof keptInWorkshop === 'function' ? keptInWorkshop(n) : 0);
      return all.find(n => re.test(n) && free(n)) || null;
    }
Object.values(WELD_CONSUMABLES).forEach(P => Object.values(P).forEach(list => list.forEach(m => { if (m.role === 'gas') m.has = () => weldGasOwned(m.re); })));

// The metal itself: every weld uses some stock (bar, tube, angle and plate), ordered like the gas and wire
const WELD_STOCK = {
  steel: { role: 'stock', re: /mild steel (bar|tube|stock|angle|plate)|steel (bar|tube|angle|square tube|flat bar)s?\b|steel stock bundle/i, ask: 'A bundle of mild steel stock (square tube, angle, flat bar and plate)', why: 'because every weld needs the steel itself: tube, angle, flat bar and plate to cut and fit' },
  aluminium: { role: 'stock', re: /alumin\w* (bar|tube|stock|angle|plate)|alumin\w* stock bundle/i, ask: 'A bundle of 6061 aluminium stock (tube, angle and plate)', why: 'because the piece itself is aluminium' },
  stainless: { role: 'stock', re: /stainless (steel )?(bar|tube|stock|angle|plate)|stainless stock bundle/i, ask: 'A bundle of 304 stainless steel stock (tube, angle and plate)', why: 'because the piece itself is stainless steel' }
};
if (typeof ITEM_KINDS !== 'undefined') ITEM_KINDS.unshift({ kind: 'weld stock', label: 'metal stock for welding', re: /(mild steel|alumin\w*|stainless( steel)?) stock|steel stock bundle/i, uses: ['build', 'weld'], per: 4, unit: 'welded pieces' });

// One research trip per process (his first ever is MIG); the gear list is filled in for the metal at hand
Object.entries(WELD_PROCESSES).forEach(([key, p]) => {
  if (typeof GROUND_JOBS === 'undefined') return;
  GROUND_JOBS['weld_' + key] = { title: p.title, wiki: p.wiki, learned: p.learned, tools: WELD_SAFETY.slice(), materials: [...WELD_CONSUMABLES[key].steel, WELD_STOCK.steel] };
});

// Which process: his own TIG or stick welder if he was given one, otherwise the studio's MIG/TIG welder: TIG for stainless
// (unless he already has the stainless MIG wire for it), MIG for the rest. Its TIG is DC only, so aluminium stays MIG
function weldProcessNow(metal = 'steel') {
      if (hasItem(/\btig\b.*(welder|torch|machine)/i)) return 'tig';
      if (hasItem(/stick welder|arc welder|smaw|buzz ?box/i)) return 'stick';
      if (metal === 'stainless' && !hasItem(WELD_CONSUMABLES.mig.stainless.find(c => c.role === 'wire').re)) return 'tig';
      return 'mig';
    }

// What metal the piece is made of (steel unless it says otherwise)
function weldMetalFor(creation) {
      const text = creation ? `${creation.title || ''} ${creation.material || ''} ${creation.description || ''} ${(creation.parts || []).map(p => p && p.material || '').join(' ')}` : '';
      if (/alumin/i.test(text)) return 'aluminium';
      if (/stainless/i.test(text)) return 'stainless';
      return 'steel';
    }

// The plan for welding this piece: process, metal, the research job and its gear list
function weldPlanFor(creation) {
      const metal = weldMetalFor(creation);
      const process = weldProcessNow(metal);
      const key = 'weld_' + process;
      const job = GROUND_JOBS[key];
      job.title = `${WELD_PROCESSES[process].title} ${metal}`;
      job.tools = WELD_SAFETY.slice();
      job.materials = [...WELD_CONSUMABLES[process][metal], WELD_STOCK[metal]];
      return { process, metal, key, info: WELD_PROCESSES[process], consumables: job.materials };
    }

// His saved setup (state.weldSetup in agent.js), with any missing fields filled in
function weldSetupState() {
      const d = { cylinder: null, wire: null, regulator: false, hoses: { gas: false, gun: false, clamp: false }, valveOpen: false, flow: 0, hoodAt: null, glovesAt: null, kept: [], welds: 0 };
      if (!state.weldSetup || typeof state.weldSetup !== 'object') state.weldSetup = {};
      const s = state.weldSetup;   // fixed up in place, so everyone holding it sees the same setup
      Object.keys(d).forEach(k => { if (s[k] === undefined) s[k] = d[k]; });
      if (!s.hoses || typeof s.hoses !== 'object') s.hoses = { ...d.hoses };
      Object.keys(d.hoses).forEach(k => { s.hoses[k] = Boolean(s.hoses[k]); });
      if (!Array.isArray(s.kept)) s.kept = [];
      return s;
    }

// Gear and consumables he keeps at the studio stay off the Storehouse shelves (js/storehouse.js)
function keptAtWeldStudio(name) {
      const s = state.weldSetup;
      return Boolean(s && Array.isArray(s.kept) && s.kept.includes(String(name).toLowerCase()));
    }

let weldAskedAt = 0;

// Can he weld this piece right now? If not, he researches the process or asks for exactly what's missing.
function weldingReady(creation, context) {
      if (typeof GROUND_JOBS === 'undefined' || typeof groundworkReady !== 'function') return true;
      const plan = weldPlanFor(creation);
      const title = creation && creation.title ? `Welding "${creation.title}"` : 'Welding';
      const missing = jobKnown(plan.key) ? missingForJob(plan.key) : null;
      if (missing && !missing.length) return true;
      // Say it (and ask) at most every few minutes while the build waits
      const loud = Date.now() - weldAskedAt > 4 * 60 * 1000;
      if (loud) weldAskedAt = Date.now();
      if (!loud) return false;
      groundworkReady(plan.key, context || title);
      if (missing) state.changedLatelySummary = `Waiting for welding supplies: ${missing.map(m => plainItem(m.ask).toLowerCase()).join(', ')}`;
      return false;
    }

// --- The 3D rig: hoses, cables, regulator, cylinder, spool, gun, clamp, hood, gloves, the arc and the bead ---
const weldRig = {
  built: false, active: false, group: null, parts: {}, cables: {},
  inHand: null, pose: null, face: null, at: null, holdingGun: false,
  ik: { right: null, left: null }, lean: 0.22,
  arc: false, arcAt: new THREE.Vector3(), arcStarted: 0, hoodDown: false, hoodAngle: -1.75, nodAt: -10,
  doorOpen: 0, valveSpin: 0, flowShown: 0, gaugeShown: 0,
  joint: null, bead: null, sparks: null, spatter: null, fumes: null,
  hood: null, clock: 0,
  // where each hand is going now (eased towards its target), the things in his hands ({ obj, side, off }),
  // the seam being welded (u 0..1 -> world point; WELD_JOINT's when null), where the left hand holds, grinding
  hand: { right: null, left: null }, held: [], seam: null, leftAt: null, grinding: false, work: null
};

const _weldV = new THREE.Vector3(), _weldV2 = new THREE.Vector3();

// Studio-local to world (the studio group is not rotated)
// (weldRig.away: he welds at another table, js/farmweld.js: this same table's places, turned and set down there)
function weldLocal(x, y, z, out = new THREE.Vector3()) {
      const A = weldRig.away; if (A) { const c = Math.cos(A.rot), n = Math.sin(A.rot); return out.set(A.x + x * c + z * n, A.gy + y, A.z - x * n + z * c); }
      const gy = weldStudio ? weldStudio.gy : getAnalyticalGroundHeight(WELD_STUDIO.x, WELD_STUDIO.z);
      return out.set(WELD_STUDIO.x + x, gy + y, WELD_STUDIO.z + z);
    }

// A named spot on the welder cart, in world space
function weldMark(name, out = new THREE.Vector3()) {
      const m = weldStudio && weldStudio.cart.getObjectByName(name);
      if (!m) return out.set(WELD_STUDIO.x, 1, WELD_STUDIO.z);
      m.updateWorldMatrix(true, false);
      return m.getWorldPosition(out);
    }

// Where he stands for each part of the job (studio-local x, z) and which way he faces
const WELD_HOOD_SPOT = { x: 3.10, z: -0.30, own: -0.30, face: Math.PI };   // (js/weldhood.js WELD_HOOD.hook, 0.87 m before the column)
const WELD_SPOTS = {
  front: { x: 1.65, z: 1.08, face: Math.PI },        // the welder's front panel, sockets, hooks
  side: { x: 2.36, z: -0.34, face: -Math.PI / 2 },   // the cylinder, regulator, gas inlet, wire door
  gloves: { x: 1.65, z: 0.92, face: Math.PI },       // a step closer: his gloves lie on top of the welder
  hood: WELD_HOOD_SPOT,                              // the hook on the column
  weld: { x: 0.0, z: 1.25, face: Math.PI }           // at the table, a step in from his usual spot
};
// The joint he welds (studio-local), at the front of the table where he can reach it
// (studio-local heights go by the table top: 1.44 units, 0.9 m, WELD_TABLE_TOP.y in js/workshop.js)
const WELD_TOP = typeof WELD_TABLE_TOP !== 'undefined' ? WELD_TABLE_TOP.y : 1.44;
// (from his torch hand's side to his other's: the torch pushes, the filler rod goes ahead of it)
const WELD_JOINT = { x0: -0.34, x1: 0.02, z: 0.6, y: WELD_TOP + 0.016 };
const WELD_GUN_REST = { x: 0.08, y: WELD_TOP, z: 0.66 };   // (within his right arm from the joint and from the piece)
const WELD_GUN_LIES = { mig_gun: 0.027, tig_torch: 0.021, stick_holder: 0.028 };   // (half as thick as each is, lying on its side)
const WELD_CLAMP_SPOT = { x: 1.08, y: WELD_TOP - 0.04, z: 0.71 };
// On the table top (studio-local, y is the top): his steel stock at the right front, where a piece is built up,
// and the angle grinder's rest, all within his reach from the front (arm 0.44 m = 0.7 units)
const WELD_PILE = { x: 0.66, z: 0.34 };
const WELD_PIECE_AT = { x: -0.25, z: 0.46 };
const WELD_GRINDER_REST = { x: -0.92, z: 0.36 };
const WELD_CAN_REST = { x: -1.09, z: 0.50 };
WELD_SPOTS.pile = { x: 0.66, z: 1.12, face: Math.PI };   // in front of the stock, far enough back that he leans over the table's edge and not into it (at 0.94 his trunk stood 7 cm in it)
WELD_SPOTS.fit = { x: -0.03, z: 1.06, face: Math.PI };    // in front of the piece, the seams before his right shoulder (0.33 to his right)
// A piece over WELD_HAND_KG (js/workshop.js) is built on a wooden pallet on the floor in front of the table's right
// end, where the Haas VS-1 stood (weldPalletRoom, js/weldcrane.js: no pallet while it is still there). The forklift
// comes in from the aisle and gets its forks under its short side (forkliftPalletPickPlan, heading 90 degrees);
// behind the table there is no way in but through the back wall. The pallet's middle (studio-local, on the truck's
// grid, so one it sets down stands exactly there), the piece on it (toward the side he works at), and where he works
// from (the seams before his right shoulder, as at the table). It lies to the plasma table's side, its short side to the
// aisle: 1.2 m stay clear between it and the pallet racking for him with the gas cylinder cart (BUG-200). Deck top: palletModel's 0.1525 at the forklift's scale.
const WELD_PALLET = { x: 3.3, z: 2.45 };
const WELD_PALLET_HALF = { x: 0.8, z: 0.96 };
const WELD_PALLET_PIECE = { x: 3.3, z: 3.02 };
// (read when needed: forklift.js, which declares FORKLIFT_SCALE, comes later in the bundle)
function weldPalletTop() { return 0.1525 * (typeof FORKLIFT_SCALE === 'number' ? FORKLIFT_SCALE : 1.5); }
WELD_SPOTS.valve = { x: 2.36, z: -0.49, face: -Math.PI / 2 - 0.35 };   // (the cylinder's valve and the regulator's knob before his right hand)
WELD_SPOTS.pallet = { x: 3.52, z: 3.6, face: Math.PI };
// Where he stands at the pallet for a point at studio x: in front of it, so both his hands reach it (from one spot for
// all, a part at the pallet's corner was up to 48 cm beyond his left hand)
function weldPalletSpot(x) {
      return { x: Math.max(WELD_PALLET.x - 0.8, Math.min(WELD_PALLET.x + 0.85, x + 0.17)), z: WELD_SPOTS.pallet.z, face: Math.PI, key: 'pallet' };
    }
// An empty wooden pallet (palletModel without a load), standing at a studio-local spot, turned as the truck that takes it
// (heading 90 degrees). across: it lies a quarter turned in that, as they did until 2026-12-22 (a piece that went out on one)
function weldPalletModel(at = WELD_PALLET, across = false) {
      if (typeof palletModel !== 'function') return null;
      const p = palletModel('pallet'), out = new THREE.Group();
      while (p.children.length > 8) p.remove(p.children[p.children.length - 1]);   // (5 deck boards, 3 runners: no load)
      if (across) p.rotation.y = -Math.PI / 2;
      out.add(p);
      out.rotation.y = Math.PI / 2;
      out.scale.setScalar(typeof FORKLIFT_SCALE === 'number' ? FORKLIFT_SCALE : 1.5);
      out.name = 'weldPallet';
      out.userData.isPallet = true;
      // (turned a quarter to the forks, its three rows run along them: they bear on the deck boards themselves, js/forklift.js)
      if (across && typeof FL_PALLET !== 'undefined') out.userData.forkUnder = FL_PALLET_DECK - FL_PALLET.board;
      weldLocal(at.x, 0, at.z, out.position);
      return out;
    }
// How fast his hand moves to where it is going (units a second): it travels, it never jumps there
const WELD_HAND_SPEED = 1.3;

function weldMat(color, roughness = 0.6, metalness = 0, extra = {}) {
      return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    }

function weldMesh(geo, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      if (parent) parent.add(m);
      return m;
    }

// (his welding hood: js/weldhood.js buildWeldHoodModel)
// A MIG gun: handle, trigger, swan neck and copper nozzle. Origin at the nozzle tip; 'back' is where the lead goes in.
function buildWeldGunModel() {
      const g = new THREE.Group();
      const black = weldMat(0x1a1a1a, 0.5);
      weldMesh(new THREE.CylinderGeometry(0.022, 0.026, 0.17, 10), black, g, 0, 0.1, -0.13, -1.1, 0, 0);
      weldMesh(new THREE.BoxGeometry(0.015, 0.04, 0.02), weldMat(0xb91c1c, 0.4), g, 0, 0.06, -0.12, -0.3, 0, 0);
      weldMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), weldMat(0x9aa7b5, 0.35, 0.7), g, 0, 0.045, -0.035, -0.6, 0, 0);
      weldMesh(new THREE.CylinderGeometry(0.016, 0.02, 0.05, 10), weldMat(0xd97706, 0.25, 0.85), g, 0, 0.012, 0, 0, 0, 0);
      const back = new THREE.Object3D();
      back.position.set(0, 0.17, -0.2);
      back.name = 'back';
      g.add(back);
      return g;
    }

// A work clamp: two copper jaws and the spring handles
function buildWeldClampModel() {
      const g = new THREE.Group();
      const copper = weldMat(0xb87333, 0.35, 0.85);
      weldMesh(new THREE.BoxGeometry(0.03, 0.015, 0.07), copper, g, 0, 0.012, 0);
      weldMesh(new THREE.BoxGeometry(0.03, 0.015, 0.07), copper, g, 0, -0.012, 0);
      weldMesh(new THREE.BoxGeometry(0.026, 0.012, 0.09), weldMat(0x111111, 0.6), g, 0, 0.025, 0.07, 0.2, 0, 0);
      weldMesh(new THREE.BoxGeometry(0.026, 0.012, 0.09), weldMat(0x111111, 0.6), g, 0, -0.025, 0.07, -0.2, 0, 0);
      const back = new THREE.Object3D();
      back.position.set(0, 0, 0.12);
      back.name = 'back';
      g.add(back);
      return g;
    }

// The regulator: brass body on the cylinder valve, a pressure gauge, a flowmeter tube with its ball, and the hose barb
function buildWeldRegulatorModel() {
      const g = new THREE.Group();
      const brass = weldMat(0xc8a24a, 0.3, 0.9);
      weldMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10), brass, g, 0.025, 0, 0, 0, 0, Math.PI / 2);   // inlet nut
      weldMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), brass, g, 0.07, 0, 0);
      // Cylinder-pressure gauge facing out
      const dial = new THREE.Group();
      dial.position.set(0.11, 0.03, 0);
      weldMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.022, 18), weldMat(0x2b2d30, 0.4, 0.5), dial, 0, 0, 0, 0, 0, Math.PI / 2);
      weldMesh(new THREE.CircleGeometry(0.03, 18), weldMat(0xf4f4f0, 0.6), dial, 0.012, 0, 0, 0, Math.PI / 2, 0);
      const needle = new THREE.Group();
      needle.position.set(0.013, 0, 0);
      weldMesh(new THREE.BoxGeometry(0.002, 0.026, 0.004), weldMat(0xc81e1e, 0.5), needle, 0, 0.012, 0);
      dial.add(needle);
      g.add(dial);
      // Flowmeter: a clear tube with a ball that floats up with the gas flow
      weldMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.05, transparent: true, opacity: 0.35 }), g, 0.07, 0.09, 0.0);
      weldMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), brass, g, 0.07, 0.155, 0.0);
      const ball = weldMesh(new THREE.SphereGeometry(0.008, 10, 8), weldMat(0x111111, 0.3), g, 0.07, 0.04, 0.0);
      // Flow knob and the outlet barb underneath
      weldMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), weldMat(0x1a1a1a, 0.5), g, 0.07, -0.035, 0.035, Math.PI / 2, 0, 0);
      weldMesh(new THREE.CylinderGeometry(0.006, 0.008, 0.03, 8), brass, g, 0.07, -0.04, 0.0);
      const out = new THREE.Object3D();
      out.position.set(0.07, -0.06, 0);
      out.name = 'out';
      g.add(out);
      g.userData = { needle, ball };
      return g;
    }

// A shielding gas cylinder (origin at its base), its shoulder painted for the gas inside
function buildWeldCylinderModel(name) {
      const g = new THREE.Group();
      const body = /alumin|^(?!.*(co2|c25|mix|helium|tri)).*argon/i.test(name || '') ? 0x5f6b72 : 0x7d8a92;
      const shoulder = /tri-?mix|helium/i.test(name || '') ? 0x8a5a2b : /co2|c25|mix/i.test(name || '') ? 0x3f8a52 : 0x2e6b3a;
      const paint = weldMat(body, 0.45, 0.35);
      // (units; a 125 cu ft steel cylinder: 178 mm across, 43 in to its neck, and the valve)
      weldMesh(new THREE.CylinderGeometry(0.142, 0.142, 1.53, 24), paint, g, 0, 0.765, 0);
      weldMesh(new THREE.CylinderGeometry(0.05, 0.142, 0.2, 24), weldMat(shoulder, 0.45, 0.35), g, 0, 1.63, 0);
      weldMesh(new THREE.CylinderGeometry(0.1435, 0.1435, 0.16, 24), weldMat(0xf1f1ee, 0.6), g, 0, 1.3, 0);   // the label band
      const brass = weldMat(0xc8a24a, 0.3, 0.9);
      weldMesh(new THREE.CylinderGeometry(0.024, 0.026, 0.09, 10), brass, g, 0, 1.775, 0);
      weldMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), brass, g, 0.038, 1.78, 0, 0, 0, Math.PI / 2);
      const wheel = new THREE.Group();
      wheel.position.set(0, 1.835, 0);
      weldMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 12), weldMat(0x1a1a1a, 0.5), wheel);
      weldMesh(new THREE.BoxGeometry(0.075, 0.016, 0.012), weldMat(0x1a1a1a, 0.5), wheel, 0, 0.01, 0);
      g.add(wheel);
      const out = new THREE.Object3D();
      out.position.set(0.062, 1.78, 0);
      out.name = 'valveOut';
      g.add(out);
      g.userData = { wheel };
      return g;
    }

// A wire spool: black plastic flanges with copper-coloured wire wound between them (axis along x)
// (an 8-inch spool: 0.203 m across, 0.055 m wide)
function buildWeldSpoolModel(name) {
      const g = new THREE.Group();
      const wire = /alumin|er4043|er5356/i.test(name || '') ? 0xc9ccd1 : /stainless|er308/i.test(name || '') ? 0xa9adb3 : 0xb87333;
      weldMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.074, 28), weldMat(wire, 0.35, 0.85), g, 0, 0, 0, 0, 0, Math.PI / 2);
      [-0.04, 0.04].forEach(x => weldMesh(new THREE.CylinderGeometry(0.1625, 0.1625, 0.006, 32), weldMat(0x111111, 0.6), g, x, 0, 0, 0, 0, Math.PI / 2));
      return g;
    }

// A coil of hose or cable hanging on a hook (a few loops)
function buildWeldCoil(r, tube, color, loops = 3) {
      const g = new THREE.Group();
      const mat = weldMat(color, 0.8);
      for (let i = 0; i < loops; i++) weldMesh(new THREE.TorusGeometry(r * (1 - i * 0.05), tube, 6, 22), mat, g, i * tube * 1.4, -i * 0.01, 0, 0, Math.PI / 2, 0);
      return g;
    }

// Leather gloves lying flat
function buildWeldGlovesModel() {
      const g = new THREE.Group();
      const leather = weldMat(0x9b7448, 0.9);
      [-0.06, 0.07].forEach((x, i) => {
        weldMesh(new THREE.BoxGeometry(0.1, 0.025, 0.17), leather, g, x, 0.012, 0, 0, i ? 0.3 : -0.2, 0);
        weldMesh(new THREE.BoxGeometry(0.11, 0.028, 0.1), weldMat(0xb48a58, 0.9), g, x + (i ? 0.03 : -0.02), 0.014, -0.12, 0, i ? 0.3 : -0.2, 0);
      });
      return g;
    }

// A cable as a tube from one end to the other, sagging in the middle and lying on the floor if it reaches it
function makeWeldCable(radius, color, sag = 0.25) {
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), weldMat(color, 0.75));
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.visible = false;
      weldRig.group.add(mesh);
      return { mesh, radius, sag, a: null, b: null, aDir: new THREE.Vector3(0, 0, 1), bDir: new THREE.Vector3(0, 0, 1), key: '' };
    }

// The torch's lead with the torch at the table: down from his hand onto the table on the side away from him, behind the work and over the right-hand
// edge to the welder, as one lays it out. (It hung straight from hand to welder, through his arm and his front: 17 s of a job, BUG-233.)
function weldLeadWay(A, B) {
      const L = weldLocal(0, 0, 0), x = B.x - L.x, z = B.z - L.z, y = B.y - L.y, top = L.y + WELD_TOP + 0.022;
      if (Math.abs(x) > 1.25 || z > 1.55 || z < -0.7 || y < 0.5) return weldLeadFloor(A, B, L);   // (on its hook, or at the floor pallet)
      const at = (px, py, pz) => new THREE.Vector3(L.x + px, py, L.z + pz), back = Math.min(0.12, z - 0.12), side = Math.max(-1.0, Math.min(0.9, x - 0.12));
      const way = [at(1.31, A.y + 0.30, 0.16), at(1.24, top - 0.02, -0.02), at(1.08, top, -0.10), at(0.62, top, -0.24), at(0.05, top, -0.34)];
      if (side < -0.1) way.push(at(side * 0.7 - 0.12, top, -0.26));
      // (up to his hand, over the clamp at the edge; with his hand down beside him it comes over the table's front edge to it, not through the table and him)
      const low = wgStep((WELD_TOP + 0.12 - y) / 0.3), mix = (a, b) => a + (b - a) * low;
      way.push(at(mix(side - 0.02, Math.min(0.9, x) - 0.15), mix((top + B.y) / 2, top), mix(Math.max(-0.45, back - 0.12), Math.min(0.56, z - 0.1))));
      if (low > 0.02) way.push(at(mix(side - 0.01, Math.min(0.95, x) - 0.15), mix((top + 2 * B.y) / 3, top - 0.06), mix(back, Math.min(0.76, z - 0.04))));
      return way;
    }
// A lead lies where it lies: from one way to another it slides over, in about half a second, its two ends always where they are plugged in and held
// (one tube, its points moved: made anew every frame it cost over a millisecond)
const WELD_LEAD_PTS = 40, WELD_LEAD_SIDES = 8;
function weldLeadEase(c, curve, A, B) {
      const N = WELD_LEAD_PTS, now = performance.now(), dt = Math.min(0.1, (now - (c.at || 0)) / 1000), first = !c.pts; c.at = now;
      if (first) { const V = n => Array.from({ length: n }, () => new THREE.Vector3()); Object.assign(c, { pts: V(N + 1), want: V(N + 1), raw: V(73), len: new Float32Array(73), endA: A.clone(), endB: B.clone() }); }
      const R = c.raw, L = c.len, W = c.want, P = c.pts; for (let i = 0; i < 73; i++) { curve.getPoint(i / 72, R[i]); L[i] = i ? L[i - 1] + R[i].distanceTo(R[i - 1]) : 0; }
      for (let i = 0, j = 0; i <= N; i++) { const l = L[72] * i / N; while (j < 71 && L[j + 1] < l) j++; W[i].lerpVectors(R[j], R[j + 1], Math.min(1, (l - L[j]) / Math.max(1e-6, L[j + 1] - L[j]))); }
      let far = 0;
      if (first || c.endA.distanceTo(A) + c.endB.distanceTo(B) > 0.6) W.forEach((p, i) => P[i].copy(p));
      else {
        const k = 1 - Math.exp(-6 * dt), da = _weldLeadA.subVectors(A, c.endA), db = _weldLeadB.subVectors(B, c.endB);
        for (let i = 0; i <= N; i++) { const u = i / N, p = P[i]; if (i === 0 || i === N) { p.copy(W[i]); continue; } p.addScaledVector(da, (1 - u) * (1 - u) * (1 - u)).addScaledVector(db, u * u * u); far = Math.max(far, p.distanceTo(W[i])); p.lerp(W[i], k); }
      }
      c.endA.copy(A); c.endB.copy(B); c.moving = far > 0.004; weldLeadTube(c);
    }
const _weldLeadA = new THREE.Vector3(), _weldLeadB = new THREE.Vector3(), _weldLeadT = new THREE.Vector3(), _weldLeadN = new THREE.Vector3(), _weldLeadM = new THREE.Vector3();
function weldLeadTube(c) {
      const N = WELD_LEAD_PTS, K = WELD_LEAD_SIDES, P = c.pts, ring = K + 1; let g = c.tube;
      if (!g) {
        g = c.tube = new THREE.BufferGeometry(); const uv = new Float32Array((N + 1) * ring * 2), ix = [], dyn = () => { const a = new THREE.BufferAttribute(new Float32Array((N + 1) * ring * 3), 3); a.setUsage(THREE.DynamicDrawUsage); return a; };
        for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) { uv[(i * ring + j) * 2] = i / N; uv[(i * ring + j) * 2 + 1] = j / K; if (i < N && j < K) { const a = i * ring + j; ix.push(a, a + ring, a + 1, a + ring, a + ring + 1, a + 1); } }
        g.setAttribute('position', dyn()); g.setAttribute('normal', dyn()); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.userData.surfaceUV = 'lead';
        c.mesh.geometry.dispose(); c.mesh.geometry = g; c.mesh.position.set(0, 0, 0);
        c.cos = Array.from({ length: ring }, (_, j) => Math.cos(j / K * Math.PI * 2)); c.sin = c.cos.map((_, j) => Math.sin(j / K * Math.PI * 2));
      }
      const T = _weldLeadT, n = _weldLeadN, m = _weldLeadM, pos = g.attributes.position.array, nor = g.attributes.normal.array; n.set(0, 1, 0); let q = 0;
      for (let i = 0; i <= N; i++) {
        T.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize(); n.addScaledVector(T, -n.dot(T)); if (n.lengthSq() < 1e-4) { n.set(1, 0, 0).addScaledVector(T, -T.x); } n.normalize(); m.crossVectors(T, n);
        for (let j = 0; j <= K; j++) { const cs = c.cos[j], sn = c.sin[j]; const x = n.x * cs + m.x * sn, y = n.y * cs + m.y * sn, z = n.z * cs + m.z * sn; nor[q] = x; pos[q++] = P[i].x + x * c.radius; nor[q] = y; pos[q++] = P[i].y + y * c.radius; nor[q] = z; pos[q++] = P[i].z + z * c.radius; }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
// Away from the table: down to the floor by the cart, along it, and up to his hand on the outside of it: never across him
function weldLeadFloor(A, B, L) {
      if (!weldRig.holdingGun || typeof keloGroup === 'undefined' || !keloGroup) return null;
      const f = L.y + 0.05, K = keloGroup.position, out = new THREE.Vector3(B.x - K.x, 0, B.z - K.z), l = out.length(); if (l > 1.2) return null; if (l < 0.05) out.set(-Math.cos(keloGroup.rotation.y), 0, Math.sin(keloGroup.rotation.y)); else out.divideScalar(l);
      const down = new THREE.Vector3(A.x, f, A.z + 0.35), foot = new THREE.Vector3(B.x + out.x * 0.34, f, B.z + out.z * 0.34), way = [down], d = new THREE.Vector3().subVectors(foot, down), n = d.length(); d.y = 0; d.normalize();
      // (he between the two: round him, on the side his hand is on)
      const t = (K.x - down.x) * d.x + (K.z - down.z) * d.z, px = down.x + d.x * t, pz = down.z + d.z * t, off = Math.hypot(px - K.x, pz - K.z);
      if (t > 0.2 && t < n && off < 0.55) { const s = (out.x * -d.z + out.z * d.x) >= 0 ? 1 : -1; way.push(new THREE.Vector3(K.x - d.z * s * 0.6, f, K.z + d.x * s * 0.6)); }
      way.push(foot, new THREE.Vector3(B.x + out.x * 0.24, (f + B.y) / 2, B.z + out.z * 0.24));
      return way;
    }
function updateWeldCable(c) {
      if (!c.a || !c.b) { c.mesh.visible = false; return; }
      const A = c.a(new THREE.Vector3()), B = c.b(new THREE.Vector3());
      const key = `${A.x.toFixed(3)},${A.y.toFixed(3)},${A.z.toFixed(3)},${B.x.toFixed(3)},${B.y.toFixed(3)},${B.z.toFixed(3)}`;
      c.mesh.visible = true;
      if (key === c.key && !c.moving) return;
      c.key = key;
      const floor = (weldStudio ? weldStudio.gy : 0) + 0.03 + c.radius;
      const len = A.distanceTo(B);
      const a1 = A.clone().addScaledVector(c.aDir, 0.06);
      const b1 = B.clone().addScaledVector(c.bDir, 0.06);
      const mid = a1.clone().lerp(b1, 0.5);
      mid.y = Math.max(floor, Math.min(a1.y, b1.y) - c.sag * Math.min(1.2, len));
      const q1 = a1.clone().lerp(mid, 0.5); q1.y = Math.max(floor, q1.y - c.sag * 0.25 * len);
      const q2 = b1.clone().lerp(mid, 0.5); q2.y = Math.max(floor, q2.y - c.sag * 0.25 * len);
      const over = c.way && c.way(A, B);
      const curve = over ? new THREE.CatmullRomCurve3([A, a1, ...over, b1, B], false, 'centripetal') : new THREE.CatmullRomCurve3([A, a1, q1, mid, q2, b1, B]);
      if (c.way) { weldLeadEase(c, curve, A, B); return; }
      c.mesh.geometry.dispose();
      c.mesh.geometry = new THREE.TubeGeometry(curve, Math.max(16, Math.round(len * 30)), c.radius, 6, false);
      c.mesh.position.set(0, 0, 0);
    }

// Small soft round texture for sparks, the arc and fumes
function weldGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(190,225,255,0.8)', outer = 'rgba(80,140,255,0)') {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, inner);
      gr.addColorStop(0.25, mid);
      gr.addColorStop(1, outer);
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    }

function buildWeldingRig3D() {
      if (!weldStudio || !scene) return;
      weldSetupState();
      const g = new THREE.Group();
      g.name = 'weldRig';
      scene.add(g);
      weldRig.group = g;
      const P = weldRig.parts;
      weldStudio.group.updateMatrixWorld(true);
      // The cylinder lives on the cart's back rack; spares stand chained to the back wall (js/weldstudio.js)
      P.cylinder = null;
      P.regulator = buildWeldRegulatorModel();
      g.add(P.regulator);
      P.spool = null;
      P.gun = buildWeldGunModel();
      g.add(P.gun);
      P.clamp = buildWeldClampModel();
      g.add(P.clamp);
      P.hoodOnHook = buildWeldHoodModel();
      g.add(P.hoodOnHook);
      P.gloves = buildWeldGlovesModel();
      g.add(P.gloves);
      P.gasCoil = buildWeldCoil(0.07, 0.008, 0x2f6b3a);
      g.add(P.gasCoil);
      P.gunCoil = buildWeldCoil(0.11, 0.014, 0x161616);
      g.add(P.gunCoil);
      P.clampCoil = buildWeldCoil(0.1, 0.012, 0x7a1f17);
      P.clampCoil.rotation.z = Math.PI / 2;
      g.add(P.clampCoil);
      // Plug ends he carries while connecting
      P.plug = weldMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 10), weldMat(0xc8a24a, 0.3, 0.9), null);
      P.plug.visible = false;
      g.add(P.plug);
      weldRig.cables = {
        gas: makeWeldCable(0.009, 0x2f6b3a, 0.18),
        gun: makeWeldCable(0.016, 0x161616, 0.3),
        clamp: makeWeldCable(0.013, 0x7a1f17, 0.3)
      };
      weldRig.cables.gun.way = weldLeadWay;
      // (the arc, its light and the sparks: js/weldlook.js)
      weldArcParts(); weldLensMake();
      weldRig.sparks = weldSparksMake(weldArcLook.group);   // (beside the arc, not in this room: he welds elsewhere too, js/weldlook.js weldLooseArc)
      // Fumes rising to the extractor hood
      weldRig.fumes = Array.from({ length: 18 }, () => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: weldGlowTexture('rgba(200,200,200,0.5)', 'rgba(170,170,170,0.25)', 'rgba(150,150,150,0)'), transparent: true, depthWrite: false, opacity: 0 }));
        s.userData.life = 1;
        s.visible = false;
        g.add(s);
        return s;
      });
      buildWeldBead();
      // (the crane, the build pallet for a heavy piece and the spare ones: drawn with the studio, never popped in later)
      if (typeof buildWeldCrane === 'function') buildWeldCrane(g);
      weldRig.pallet = null;
      if (typeof weldPalletsDraw === 'function') weldPalletsDraw();
      weldRig.built = true;
      syncWeldRig();
      weldWaitingSync();
    }

// The joint he welds, the bead's ripples and the spatter: instanced so they're cheap
function buildWeldBead() {
      const g = weldRig.group, MAXS = 70;
      weldRig.bead = weldBeadMeshes(g);
      const dot = new THREE.SphereGeometry(1, 6, 4), spat = new THREE.InstancedMesh(dot, new THREE.MeshStandardMaterial({ color: 0x4d4d50, roughness: 0.5, metalness: 0.6 }), MAXS);
      spat.frustumCulled = false; spat.count = 0; g.add(spat);
      weldRig.spatter = { solid: spat, dots: [], MAXS };
      // Two steel plates butted together along the seam
      const plates = new THREE.Group();
      const plateMat = weldHotPlate(weldMat(0x6f747a, 0.45, 0.8));
      const len = Math.abs(WELD_JOINT.x1 - WELD_JOINT.x0) + 0.06;
      const cx = (WELD_JOINT.x0 + WELD_JOINT.x1) / 2;
      weldMesh(new THREE.BoxGeometry(len, 0.016, 0.12), plateMat, plates, 0, 0, -0.062);
      weldMesh(new THREE.BoxGeometry(len, 0.016, 0.09), plateMat, plates, 0, 0, 0.047);
      plates.userData.cx = cx;
      g.add(plates);
      weldRig.joint = plates;
      // His steel stock on the table (flat bar, angle and plate, 0.5 m long): what the plates and parts are cut from
      const pile = new THREE.Group(), stockMat = weldMat(0x5f646b, 0.55, 0.75);
      weldMesh(new THREE.BoxGeometry(0.36, 0.012, 0.3), stockMat, pile, 0, 0.006, 0);
      [-0.12, -0.04, 0.04, 0.12].forEach((dz, i) => weldMesh(new THREE.BoxGeometry(0.42, 0.012, 0.05), stockMat, pile, (i % 2) * 0.02, 0.018, dz));
      weldMesh(new THREE.BoxGeometry(0.4, 0.012, 0.3), stockMat, pile, 0, 0.03, 0);
      pile.position.copy(weldLocal(WELD_PILE.x, WELD_JOINT.y - 0.016, WELD_PILE.z));
      g.add(pile);
      weldRig.parts.pile = pile;
      weldRig.pileTop = 0.036;
      plates.position.copy(weldPlatesOnPile(new THREE.Vector3()));
      // The angle grinder lying on the table (its origin is the disc's centre) and his can of paint (tools/blender/workshop/weld_bench.py)
      const bench = (name, set) => { const o = new THREE.Group(); o.name = name; g.add(o); weldRig.parts[set] = o; if (typeof weldHoodWhen === 'function') weldHoodWhen(name, c => o.add(c), 'weld-bench'); };
      bench('angle_grinder', 'grinder'); weldGrinderToRest();
      bench('spray_can', 'can');
      // (the paint's mist out of its nozzle, a soft cone 0.17 m long)
      const mist = weldRig.mist = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.27, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0.291, -0.149), new THREE.MeshBasicMaterial({ color: 0xdfe6ea, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
      mist.visible = false; weldRig.parts.can.add(mist);
      weldLocal(WELD_CAN_REST.x, WELD_TOP, WELD_CAN_REST.z, weldRig.parts.can.position);
    }
function weldGrinderToRest() {
      const gr = weldRig.parts.grinder, can = weldRig.parts.can;
      if (can && !weldRig.held.some(h => h.obj === can)) weldLocal(WELD_CAN_REST.x, WELD_TOP, WELD_CAN_REST.z, can.position);
      if (!gr || weldRig.held.some(h => h.obj === gr)) return;
      gr.position.copy(weldLocal(WELD_GRINDER_REST.x, WELD_TOP, WELD_GRINDER_REST.z));
      gr.rotation.set(0, 0, 0);
    }

const _weldM = new THREE.Matrix4(), _weldQ = new THREE.Quaternion(), _weldS = new THREE.Vector3(), _weldC = new THREE.Color();

// A ripple of the bead at a world point (y: the joint's height when not given). It is kept in the frame of
// the piece it is on (weldRig.beadFrame), so it goes with the piece when the piece is moved or carried.
// (dir: the way the seam goes there)
function addWeldRipple(x, z, big = 1, y = null, dir = null) {
      const b = weldRig.bead;
      if (b.ripples.length >= b.MAXB) return;
      const p = new THREE.Vector3(x, y === null ? weldLocal(0, WELD_JOINT.y, 0, _weldV).y : y, z);
      const frame = weldRig.beadFrame || null;
      const q = new THREE.Quaternion(); if (dir) q.setFromAxisAngle(_weldV.set(0, 1, 0), Math.atan2(-dir.z, dir.x));
      if (frame) { frame.updateWorldMatrix(true, false); frame.worldToLocal(p); q.premultiply(frame.getWorldQuaternion(new THREE.Quaternion()).invert()); }
      b.ripples.push({ p, q, frame, born: weldRig.clock, big, ground: 0 });
      weldHotAdd(p, frame);
    }
// The steel beside the bead glows too (BUG-93): dull red to orange close to it, spreading and fading as the heat runs out
// into the plate. Up to WELD_HOT_MAX warm spots on the seam, kept with the piece like the ripples, read by the pieces' own
// material (weldHotPlate): no lights, nothing drawn on top. x, y, z in the world, w the heat (0: nothing to work out).
const WELD_HOT_MAX = 8, WELD_HOT_HALF = 5;   // (half its heat gone every 5 s)
const weldHotAt = { value: Array.from({ length: WELD_HOT_MAX }, () => new THREE.Vector4()) }, weldHotSpots = [];
function weldHotAdd(p, frame) {
      const near = weldHotSpots.find(h => h.frame === frame && h.p.distanceTo(p) < 0.02 * (h.scale || 1));
      if (near) { near.heat = Math.min(1, near.heat + 0.12); return; }
      if (weldHotSpots.length >= WELD_HOT_MAX) weldHotSpots.splice(weldHotSpots.reduce((a, h, i) => (h.heat < weldHotSpots[a].heat ? i : a), 0), 1);
      weldHotSpots.push({ p: p.clone(), frame, heat: 0.25, scale: frame ? 1 / frame.getWorldScale(_weldS).x : 1 });
    }
function weldHotFrame(dt) {
      if (!weldHotSpots.length && !weldHotAt.on) return;
      weldHotAt.on = weldHotSpots.length > 0;
      for (let i = weldHotSpots.length - 1; i >= 0; i--) { const h = weldHotSpots[i]; h.heat *= Math.pow(0.5, dt / WELD_HOT_HALF); if (h.heat < 0.03) weldHotSpots.splice(i, 1); }
      weldHotAt.value.forEach((v, i) => { const h = weldHotSpots[i]; if (!h) { v.set(0, 0, 0, 0); return; } weldRipplePos(h, _weldD); v.set(_weldD.x, _weldD.y, _weldD.z, h.heat); });
    }
function weldHotPlate(m) {
      if (!m || !m.isMeshStandardMaterial || m.userData.weldHot) return m;
      m.userData.weldHot = true;
      m.onBeforeCompile = sh => {
        sh.uniforms.keloWeldHot = weldHotAt;
        sh.vertexShader = 'varying highp vec3 vKeloHotP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvKeloHotP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
        sh.fragmentShader = `varying highp vec3 vKeloHotP; uniform vec4 keloWeldHot[ ${WELD_HOT_MAX} ];\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	{ // (js/welding.js weldHotPlate)
		float kH = 0.0;
		for ( int i = 0; i < ${WELD_HOT_MAX}; i ++ ) { vec3 kD = vKeloHotP - keloWeldHot[ i ].xyz; float kW = keloWeldHot[ i ].w; kH = max( kH, kW * exp( - dot( kD, kD ) * mix( 1500.0, 4200.0, kW ) ) ); }
		float kG = max( kH - 0.12, 0.0 );
		totalEmissiveRadiance += vec3( kG * 1.1, max( kH - 0.45, 0.0 ) * 0.5, max( kH - 0.85, 0.0 ) * 0.3 );
	}`);
      };
      m.customProgramCacheKey = () => 'weldHot';
      m.needsUpdate = true;
      return m;
    }
// Ground flush: the ripples near a world point flatten and turn bright steel
function grindWeldRipples(at, r, k) {
      weldRig.bead.ripples.forEach(rp => {
        weldRipplePos(rp, _weldD);
        if (_weldD.distanceTo(at) < r) rp.ground = Math.min(1, rp.ground + k);
      });
      const s = weldRig.spatter;
      s.dots = s.dots.filter(d => Math.hypot(d.x - at.x, d.z - at.z) > r * 1.6);
    }
function weldRipplePos(rp, out) {
      out.copy(rp.p);
      if (rp.frame) { rp.frame.updateWorldMatrix(true, false); rp.frame.localToWorld(out); }
      return out;
    }

function updateWeldBead() {
      if (!weldRig.bead) return;
      weldBeadFrame();
      const s = weldRig.spatter;
      if (s.drawn === s.dots.length) return;
      s.dots.forEach((d, i) => s.solid.setMatrixAt(i, _weldM.compose(_weldV.set(d.x, d.y, d.z), _weldQ.identity(), _weldS.setScalar(d.r))));
      s.drawn = s.solid.count = s.dots.length; s.solid.instanceMatrix.needsUpdate = true;
    }

function clearWeldBead() {
      if (!weldRig.bead) return;
      weldRig.bead.ripples = [];
      weldHotSpots.length = 0;
      weldRig.spatter.dots = [];
      updateWeldBead(0);
    }

function weldFrameShown(o) {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    }

// Put every part where the saved setup says it is
function syncWeldRig() {
      if (!weldRig.built || (typeof faceGear !== 'undefined' && faceGear.moving)) return;
      if (weldRig.away) { farmWeldSync(); return; }
      const s = weldSetupState();
      const P = weldRig.parts, C = weldRig.cables;
      const at = (obj, name, dx = 0, dy = 0, dz = 0) => { weldMark(name, obj.position); obj.position.x += dx; obj.position.y += dy; obj.position.z += dz; };
      // Cylinder on the cart (rebuilt when a different gas arrives)
      if (s.cylinder && (!P.cylinder || P.cylinder.userData.name !== s.cylinder)) {
        if (P.cylinder) weldRig.group.remove(P.cylinder);
        P.cylinder = buildWeldCylinderModel(s.cylinder);
        P.cylinder.userData.name = s.cylinder;
        weldRig.group.add(P.cylinder);
        // and its chain round the rack
        weldMesh(new THREE.TorusGeometry(0.15, 0.008, 4, 24), weldMat(0x2b2d30, 0.5, 0.7), P.cylinder, 0, 0.75, 0, Math.PI / 2, 0, 0);
      }
      if (P.cylinder) {
        P.cylinder.visible = Boolean(s.cylinder);
        at(P.cylinder, 'bottle');
        P.cylinder.updateMatrixWorld(true);
      }
      // (the others stand along the back wall, each a thing of its own: js/heavygoods.js)
      // Regulator: on the cylinder valve, or hanging on the cart handle
      const regOn = Boolean(s.regulator && s.cylinder && P.cylinder);
      if (weldRig.inHand !== P.regulator) {
        if (regOn) { P.cylinder.getObjectByName('valveOut').getWorldPosition(P.regulator.position); P.regulator.rotation.set(0, 0, 0); }
        else { at(P.regulator, 'regulatorHook', 0, -0.07, 0); P.regulator.rotation.set(0, Math.PI / 2, 0); }
      }
      P.regulator.updateMatrixWorld(true);
      // Gas hose: regulator outlet down to the welder's gas inlet, or coiled on the handle
      P.gasCoil.visible = !s.hoses.gas && C.gas.b === null;
      at(P.gasCoil, 'regulatorHook', -0.03, -0.12, 0);
      if (s.hoses.gas && regOn) {
        C.gas.a = v => P.regulator.getObjectByName('out').getWorldPosition(v);
        C.gas.aDir.set(0, -1, 0);
        C.gas.b = v => weldMark('gasInlet', v);
        C.gas.bDir.set(0, 0, -1);
      } else if (!weldRig.pose || weldRig.pose.cable !== 'gas') { C.gas.a = C.gas.b = null; }
      // (his real tools once their file is loaded: js/weldlook.js)
      weldToolsLoad(); weldToolInHand(); weldRodsShow();
      const tool = WELD_TOOL[weldProcessNowOn()];
      if (weldTool.src && P.gun.userData.weldTool !== tool && !weldRig.holdingGun) { const n = weldToolMake(tool); if (n) { weldRig.group.remove(P.gun); weldRig.group.add(n); if (weldRig.inHand === P.gun) weldRig.inHand = n; P.gun = n; } }
      // Gun: on the table with its lead in the socket, or hanging on the cart with the lead coiled
      if (!weldRig.holdingGun && weldRig.inHand !== P.gun) {
        if (s.hoses.gun) {
          weldLocal(WELD_GUN_REST.x, WELD_GUN_REST.y, WELD_GUN_REST.z, P.gun.position);
          if (P.gun.userData.weldTool) { P.gun.rotation.set(0, Math.PI, Math.PI / 2, 'YXZ'); P.gun.position.y += WELD_GUN_LIES[P.gun.userData.weldTool]; }   // (on its side)
          else { P.gun.rotation.set(Math.PI / 2 - 0.15, 0, 0); P.gun.position.y += 0.02; }
        } else {
          at(P.gun, 'gunHook', -0.03, -0.12, 0);
          P.gun.rotation.set(0, Math.PI / 2, 0, 'YXZ');
        }
      }
      P.gun.visible = !weldRig.holdingGun;
      P.gunCoil.visible = !s.hoses.gun;
      at(P.gunCoil, 'gunHook', -0.02, -0.12, 0);
      if (s.hoses.gun) {
        C.gun.a = v => weldMark('gunSocket', v);
        C.gun.aDir.set(0, 0, 1);
        C.gun.b = v => {   // (out of the back of the handle, the way it points)
          const n = weldRig.holdingGun ? weldTool.node : P.gun, b = n && n.getObjectByName('back');
          if (!b) return keloWeldTorchGroup.localToWorld(v.set(0, 0.11, -0.22));
          C.gun.bDir.set(0, 0, -1).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion())); return b.getWorldPosition(v);
        };
      } else if (!weldRig.pose || weldRig.pose.cable !== 'gun') { C.gun.a = C.gun.b = null; }
      // Work clamp: on the table's front edge with its cable in the (-) socket, or coiled on the bottom shelf
      if (weldRig.inHand !== P.clamp) {
        if (s.hoses.clamp) {
          weldLocal(WELD_CLAMP_SPOT.x, WELD_CLAMP_SPOT.y, WELD_CLAMP_SPOT.z, P.clamp.position);
          P.clamp.rotation.set(0, 0, 0);
        } else {
          at(P.clamp, 'clampRest', 0.1, 0.04, 0.02);
          P.clamp.rotation.set(0, 0.6, 0);
        }
      }
      P.clampCoil.visible = !s.hoses.clamp;
      at(P.clampCoil, 'clampRest', -0.08, 0.03, 0);
      P.clampCoil.rotation.set(Math.PI / 2, 0, 0);
      if (s.hoses.clamp) {
        C.clamp.a = v => weldMark('workSocket', v);
        C.clamp.aDir.set(0, 0, 1);
        C.clamp.b = v => P.clamp.getObjectByName('back').getWorldPosition(v);
        C.clamp.bDir.set(0, 0, 1);
      } else if (!weldRig.pose || weldRig.pose.cable !== 'clamp') { C.clamp.a = C.clamp.b = null; }
      // Wire spool on its spindle inside the welder
      if (s.wire && (!P.spool || P.spool.userData.name !== s.wire)) {
        if (P.spool) weldRig.group.remove(P.spool);
        P.spool = buildWeldSpoolModel(s.wire);
        P.spool.userData.name = s.wire;
        weldRig.group.add(P.spool);
      }
      if (P.spool && weldRig.inHand !== P.spool) { P.spool.visible = Boolean(s.wire); at(P.spool, 'spool'); }
      // Hood on its hook (hoodAt 'cart': its name from when that was on the cart), gloves on top of the welder
      if (!weldHoodMove.on) {
        P.hoodOnHook.visible = s.hoodAt === 'cart';
        weldHoodHang(P.hoodOnHook);
      }
      if (weldRig.inHand !== P.gloves) {
        P.gloves.visible = s.glovesAt === 'cart' && !weldGloves.left;   // (a plain pair only until the real ones are loaded)
        at(P.gloves, 'glovesRest');
        P.gloves.rotation.set(0, 0.4, 0);
      }
      ensureWeldHood();
      if (weldRig.hood && !(typeof faceGear !== 'undefined' && faceGear.kind)) weldRig.hood.visible = s.hoodAt === 'head';
      if (s.glovesAt === 'cart' || s.glovesAt === 'hands') weldGlovesLoad();
      if (!weldGloves.busy && weldGloves.left && (weldGloves.left.at === 'on') !== (s.glovesAt === 'hands')) weldGlovesSettle(s.glovesAt);
      Object.values(C).forEach(c => { c.key = ''; });
    }

// --- Moving him through the steps ---------------------------------------------------------------------
const weldWait = sleep;

function weldSay(title, speech) {
      if (title) state.moodTitle = title.slice(0, 80);
      if (speech) state.speechBubble = speech;
      renderAllUI();
    }

// One weld joint (fit, tack, run the bead round it): about 2 game minutes of arc and handling (Jeremiah: short
// realistic job times; JOB_TIMES['welding.joint'] in js/jobtimes.js on fix/job-times, 2 min). A piece of n parts is n joints.
const WELD_BEAD_GAME_HOURS = 2 / 60;
// One welding rig, one job at a time: the sculpture builds (js/workshop.js) and the Welding Studio's shop
// jobs (js/shopmaker.js) both take it. Its own flag, not state.isBuilding (the busy watchdog in agent.js can
// clear that one), and not saved: after a reload nobody is at the rig.
let weldRigOwner = null;
function weldRigTake(who) {
      if (weldRigOwner) return false;
      weldRigOwner = { who, at: Date.now() };
      return true;
    }
function weldRigFree(who) {
      if (weldRigOwner && weldRigOwner.who === who) weldRigOwner = null;
    }

// Where he stands at the table to weld, in Workshop-local coordinates (the studio is not turned): the
// welding spot in front of the table, not behind its back curtain
function weldStandLocal() {
      const st = typeof WORKSHOP_STATIONS !== 'undefined' && WORKSHOP_STATIONS.weld;
      if (!st) return null;
      return { x: st.local.x + WELD_SPOTS.weld.x, z: st.local.z + WELD_SPOTS.weld.z };
    }

// Take him to the welding table and do act() there. Inside the Workshop it is one Workshop visit (the
// table stands on floor 1); without the Workshop he walks to the old valley studio. True only if he got
// there and act() returned true.
async function weldGoToTable(act) {
      if (typeof goIntoWorkshop === 'function' && typeof wsGroup !== 'undefined' && wsGroup && weldStandLocal()) {
        const r = await goIntoWorkshop({ stops: [{ floor: 1, stand: weldStandLocal(), act }] });
        return Array.isArray(r) && r.length > 0 && r.every(x => x === true);
      }
      const bench = TOWN_LOCATIONS.weld;
      state.targetPos = { x: bench.x, z: bench.z };
      await waitForArrival(45000);
      const near = Math.max(1.2, typeof arrivalRadius === 'function' ? arrivalRadius(state.targetPos) + 0.4 : 1.2);
      if (Math.hypot(state.botPos.x - bench.x, state.botPos.z - bench.z) > near) return false;
      try { return (await act()) === true; } catch (e) { console.warn('weld', e); return false; }
    }

// The hood he has in his hands on to its hook, where it lives from then on
async function weldHoodToHook() {
      const s = weldSetupState(), P = weldRig.parts;
      await weldWalkTo('hood');
      await weldPutCarried(weldHookRest(new THREE.Vector3()).add(_weldV2.set(0, -0.72, 0.12)), obj => { const from = obj && obj.matrixWorld.clone(); s.hoodAt = 'cart'; syncWeldRig(); if (from) { from.compose(_weldV.setFromMatrixPosition(from).setY(_weldV.y + 0.44), P.hoodOnHook.quaternion, P.hoodOnHook.scale); weldEase(P.hoodOnHook, 600, from); } weldTakeOver(obj); });
    }

// Gear still on a Storehouse shelf is brought to the welding table first, one piece a trip, before the
// weld itself starts. (A Storehouse trip started from inside the Workshop visit would queue behind that
// same visit and wait for ever: js/basements.js goIndoors.) What he brings stays at the studio (kept).
async function weldBringGearAhead(creation) {
      if (typeof fetchFromStorehouse !== 'function' || typeof storedItems !== 'function') return true;
      const plan = weldPlanFor(creation);
      const s = weldSetupState();
      const gear = weldGear(plan);
      const want = [];
      if (plan.info.gas && gear.gas.name && s.cylinder !== gear.gas.name && !(await weldGasReady(gear.gas.name))) return false;
      if (plan.process === 'mig' && gear.wire.name && s.wire !== gear.wire.name) want.push(gear.wire.name);
      if (s.hoodAt !== 'cart' && s.hoodAt !== 'head' && gear.hood.name) want.push(gear.hood.name);
      if (s.glovesAt !== 'cart' && s.glovesAt !== 'hands' && gear.gloves.name) want.push(gear.gloves.name);
      for (const name of want) {
        const key = name.toLowerCase();
        if (!storedItems().some(i => i.name.toLowerCase() === key)) {
          // (his, but not on a shelf: it waits by the welder, put there while he is away from the studio)
          // (his hood on its hook, not on the bare floor by the wall)
          if (weldGearRole(name) === 'hood' && weldRig.built) { s.hoodAt = 'cart'; syncWeldRig(); savePersistentBrainState(); continue; }
          if (!s.kept.includes(key)) { s.kept.push(key); weldWaitingShow(name); }
          continue;
        }
        const got = await fetchFromStorehouse(name);
        if (!got) return false;
        const plain = plainItem(name).replace(/^[A-Z](?=[a-z])/, ch => ch.toLowerCase());
        weldSay(`Taking the ${plain} to the welding table`, `The ${plain} lives at the welder, not on a shelf.`);
        // He sets it down on the floor by the welder, where it waits to go on (weldFetch picks it up there)
        const there = await weldGoToTable(async () => {
          if (!weldRig.built) { weldDropCarried(); return true; }   // (no 3D studio: nothing to set it on)
          if (weldGearRole(name) === 'hood') { await weldHoodToHook(); return true; }
          const f = WELD_GEAR_FLOOR[weldGearRole(name)] || WELD_GEAR_FLOOR.hood;
          await weldWalkTo(f.stand);
          await weldPutCarried(weldGearFloorAt(name), obj => { if (obj) { weldWaiting[key] = obj; } });
          return true;
        });
        if (!there) return false;
        if (!s.kept.includes(key)) s.kept.push(key);
        savePersistentBrainState();
      }
      return true;
    }

// Gas cylinders (33 kg; BUG-175) are never in his arms: the cylinder cart brings one from the yard to the only place behind the
// welder with room for the cart (weldGasAt), and he rolls it on its bottom edge from there onto the rack: straight on past
// the welder, then in from behind.
const WELD_ROLL_ARM = 0.6;                   // from him to the middle of the cylinder he rolls
function weldGasAt() { const B = weldMark('bottle'); return { x: B.x + 1.19, z: B.z + 0.94, ry: Math.PI }; }
function weldStanding(key, P, name) {
      const at = q => Math.hypot(q.rec.x - P.x, q.rec.z - P.z), all = heavyThings.filter(q => q.key === key && q.group.parent && (!name || q.rec.name === name)).sort((a, b) => at(a) - at(b));
      return { H: all[0] || null, there: Boolean(all[0] && at(all[0]) < 0.45) };
    }
// The one he needs stands at P, another that stood there back in its place in the yard. False when he could not
async function weldHeavyReady(key, name, P, say) {
      heavySync(true);
      if (weldStanding(key, P, name).there) return true;
      const other = weldStanding(key, P);
      if (other.there && !(await heavyPlaceAt(other.H, heavyHomes(other.H.rec)[other.H.rec.home], 'home'))) return false;
      // (its model may still be on its way: it was asked for in the same moment)
      let { H } = weldStanding(key, P, name);
      for (let i = 0; i < 60 && !H && heavyState().some(r => r.name === name); i++) { await weldWait(250); H = weldStanding(key, P, name).H; }
      if (!H) return false;
      state.moodTitle = say[0]; state.speechBubble = say[1];
      renderAllUI();
      return (await heavyPlaceAt(H, P, 'studio')) && weldStanding(key, P, name).there;
    }
async function weldGasReady(name) {
      if (!weldRig.built || weldSetupState().cylinder === name) return true;
      if (weldSetupState().cylinder && !(await weldGoToTable(() => weldRollCylinder(null, false)))) return false;
      return weldHeavyReady('cylinder', name, weldGasAt(), ['Bringing the gas cylinder to the welder', 'About 33 kg, and it must never fall over. Chained to the cylinder cart it goes.']);
    }
// Rolled on its edge from a to b (x, z), he a step behind it, both hands at its shoulder; `lift`: up onto the rack (1) or down off it (-1)
async function weldRollLeg(H, a, b, lift, back = false) {
      const g = H.group, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, s = back ? -1 : 1, ux = (b.x - a.x) / d * s, uz = (b.z - a.z) / d * s, y0 = g.position.y, y1 = lift > 0 ? weldMark('bottle').y : lift < 0 ? pushGround(b.x, b.z) : y0;
      await weldWalkTo({ x: a.x - WELD_STUDIO.x - ux * WELD_ROLL_ARM, z: a.z - WELD_STUDIO.z - uz * WELD_ROLL_ARM, face: Math.atan2(ux, uz), key: 'roll' });
      // (the side of it toward him, a hand each side of that)
      const grip = e => v => v.set(g.position.x - ux * 0.1 + uz * e, g.position.y + 1.4, g.position.z - uz * 0.1 - ux * e);
      await weldReach(grip(0.1), 1000, { left: grip(-0.1), keep: true });
      const trip = indoorTrip.active, me = trip ? indoorTrip.pos : state.botPos, x0 = me.x, z0 = me.z, spin = g.children[0], r0 = spin.rotation.y;
      await keloTween(Math.max(1400, d / 0.4 * 1000), k => {
        const roll = smoothstep(lift > 0 ? Math.min(1, k / 0.8) : lift < 0 ? Math.max(0, (k - 0.2) / 0.8) : k), up = lift > 0 ? Math.max(0, (k - 0.75) / 0.25) : lift < 0 ? Math.min(1, k / 0.25) : 0, tip = Math.sin(Math.PI * k) * 0.09;
        const x = a.x + (b.x - a.x) * roll, z = a.z + (b.z - a.z) * roll;
        g.position.set(x, y0 + (y1 - y0) * smoothstep(up) + 0.142 * Math.sin(tip), z);
        g.rotation.set(uz * tip, 0, -ux * tip);
        spin.rotation.y = r0 + d * roll / 0.142;
        const p = { x: x0 + x - a.x, z: z0 + z - a.z };
        if (trip) { indoorTrip.pos.x = p.x; indoorTrip.pos.z = p.z; } else { state.botPos = p; state.targetPos = { ...p }; }
      });
      weldRig.at = null; weldRig.pose = null;
      Object.assign(H.rec, { x: b.x, z: b.z });
    }
async function weldRollCylinder(name, on) {
      const s = weldSetupState(), B = weldMark('bottle'), G = weldGasAt(), mid = { x: G.x, z: B.z };
      let H = on ? weldStanding('cylinder', G, name) : null;
      if (on) { if (!H.there) return false; H = H.H; } else {
        // (the rig's own gives way to one that stands by itself, in the same place)
        const rec = { name: s.cylinder, at: 'studio', x: B.x, z: B.z, ry: G.ry };
        s.cylinder = null; s.regulator = false; s.valveOpen = false; s.hoses.gas = false;
        heavyState().push(rec); heavySync(true);
        H = heavyThings.find(q => q.rec === rec);
        if (H) H.group.position.y = B.y;
        syncWeldRig();
      }
      if (!H) return false;
      heavyObstacle(H, false);
      weldSay(on ? 'Rolling the gas cylinder onto the welder' : 'Rolling the gas cylinder off the welder', on ? 'Tipped a little and rolled on its edge. Nobody lifts one of these.' : 'This one makes room for another gas.');
      if (on) { await weldRollLeg(H, H.rec, mid, 0); await weldRollLeg(H, mid, B, 1); } else { await weldRollLeg(H, B, mid, -1, true); await weldRollLeg(H, mid, G, 0, true); }
      if (on) {
        s.cylinder = H.rec.name; s.flow = 0;
        syncWeldRig();
        const g = heavyGiveUp(H);
        if (g.parent) g.parent.remove(g);
      } else { H.rec.ry = G.ry; heavyStand(H); heavyObstacle(H, true); }
      savePersistentBrainState();
      return true;
    }

async function weldWalkTo(spotKey) {
      const spot = typeof spotKey === 'object' ? spotKey : WELD_SPOTS[spotKey];
      if (typeof spotKey === 'object') spotKey = spot.key || 'custom';
      const w = weldLocal(spot.x, 0, spot.z);
      // Inside a Workshop visit the trip places him every frame (js/basements.js updateIndoorTrip), so he
      // walks with the trip, round the front of the table rather than through it
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos) {
        const y = indoorTrip.pos.y;
        let pts = [];
        const site = indoorTrip.site;
        if (Math.hypot(w.x - indoorTrip.pos.x, w.z - indoorTrip.pos.z) <= 0.05) pts = [];
        else if (site && site.key === 'workshop' && typeof routeInsideOrNull === 'function') {
          // round the welder's cart and the table by the Workshop's own route finder (their footprints:
          // WORKSHOP_STATIONS.weld.foot), not in a straight line past the cart's corner
          const o = site.group.position, k = siteScale(site) || 1;
          const a = { x: (indoorTrip.pos.x - o.x) / k, z: (indoorTrip.pos.z - o.z) / k }, b = { x: (w.x - o.x) / k, z: (w.z - o.z) / k };
          pts = (routeInsideOrNull(site, a, b) || [b]).map(p => { const q = siteToWorld(site, p.x, p.z, 0); return { x: q.x, y, z: q.z }; });
        } else {
          if (spotKey !== 'front' && weldRig.at && weldRig.at !== 'front' && weldRig.at !== spotKey) {
            const f = weldLocal(WELD_SPOTS.front.x, 0, WELD_SPOTS.front.z);
            pts.push({ x: f.x, y, z: f.z });
          }
          pts.push({ x: w.x, y, z: w.z });
        }
        // (he walks the way the trip turns him, and stops facing that way: the facing kept from the last spot
        // swung his body round in one frame when he stopped, and left the hand holding a part behind, live 40 cm)
        // (a step or two aside at the table he keeps facing his work: turned round for it, he swept torch and rod through the air, live 24 cm in a frame)
        const near = Math.hypot(w.x - indoorTrip.pos.x, w.z - indoorTrip.pos.z) < 0.7 && weldRig.face !== null && Math.abs(Math.atan2(Math.sin(weldRig.face - spot.face), Math.cos(weldRig.face - spot.face))) < 0.1;
        if (pts.length && near) { const f = spot.face; indoorTrip.faceFn = () => f; try { await tripWalk([{ x: w.x, y, z: w.z }]); } finally { indoorTrip.faceFn = null; } } else if (pts.length) { weldRig.face = null; await tripWalk(pts); }
        await weldTurnTo(spot.face);
        weldRig.at = spotKey;
        await weldWait(250);
        return;
      }
      state.currentLocKey = 'custom';
      state.customPlaceName = 'his Welding Studio';
      weldRig.face = null;
      state.targetPos = { x: w.x, z: w.z };
      // (the last half step is eased in below; across anything more he walks, or he stays where he is and the
      // weld spot is left free)
      if (!(await waitForArrival(40000)) && !(await keloGoTo({ x: w.x, z: w.z }, 40000, 2))) { console.warn('weld: could not reach', spotKey); weldRig.at = null; return false; }
      const from = { ...state.botPos };
      const ran = keloClock();
      for (let k = 0; k < 1;) {
        k = Math.min(1, ran() / 350);
        state.botPos = { x: from.x + (w.x - from.x) * k, z: from.z + (w.z - from.z) * k };
        state.targetPos = { ...state.botPos };
        await keloNextFrame();
      }
      state.botPos = { x: w.x, z: w.z };
      state.targetPos = { ...state.botPos };
      await weldTurnTo(spot.face);
      weldRig.at = spotKey;
      await weldWait(250);
    }

// He turns on the spot to face (radians), at WELD_TURN_SPEED: he never swings round in one frame (what he
// holds turns with him: weldArmEase)
const WELD_TURN_SPEED = 4;
async function weldTurnTo(face) {
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active;
      const start = keloGroup ? keloGroup.rotation.y : face;
      const d = Math.atan2(Math.sin(face - start), Math.cos(face - start));
      const ms = Math.abs(d) / WELD_TURN_SPEED * 1000, ran = keloClock();
      const set = f => { weldRig.face = f; if (trip) indoorTrip.rotY = f; else state.botRotY = f; };
      for (let k = 0; k < 1;) { k = ms > 0 ? Math.min(1, ran() / ms) : 1; set(start + d * k); await keloNextFrame(); }
      set(face);
    }

// Reach the right hand to a point (a function giving it in world space) and hold it there
// (the hand travels there at WELD_HAND_SPEED: he holds it there for ms, and longer if the hand is still on its
// way; opts.left: a point for the left hand too; opts.keep: the pose stays when it is done)
async function weldReach(target, ms, opts = {}) {
      const pose = { kind: 'reach', target, side: opts.side || 'right', cable: opts.cable || null, both: Boolean(opts.both), left: opts.left || null, grip: opts.grip, turn: opts.turn || 0, there: false };
      weldRig.pose = pose;
      const t0 = Date.now();
      await weldWait(Math.min(ms, 400));
      while (weldRig.pose === pose && !pose.there && Date.now() - t0 < ms + 4000) await weldWait(50);
      const left = ms - (Date.now() - t0);
      if (left > 0) await weldWait(Math.min(left, 900));
      if (!opts.keep && weldRig.pose === pose) weldRig.pose = null;
      return pose;
    }

// A thing in his hand: it follows his palm from where it was when his hand closed on it
function weldGrab(obj, side = 'right') {
      if (!obj) return null;
      keloGroup.updateMatrixWorld(true);
      obj.updateWorldMatrix(true, false);
      const off = obj.getWorldPosition(new THREE.Vector3()).sub(weldPalmWorld(new THREE.Vector3(), side === 'left' ? keloLeftHand : keloRightHand));
      weldLetGo(obj);
      const h = { obj, side, off };
      weldRig.held.push(h);
      return h;
    }
function weldLetGo(obj) {
      weldRig.held = weldRig.held.filter(h => h.obj !== obj);
    }
function weldHeldFollow() {
      weldRig.held.forEach(h => {
        weldPalmWorld(_weldV, h.side === 'left' ? keloLeftHand : keloRightHand).add(h.off);
        if (h.obj.parent) h.obj.parent.worldToLocal(_weldV);
        h.obj.position.copy(_weldV);
        if (h.turn) h.turn(h.obj);
      });
    }

// Something follows his right palm (a plug, the regulator, the hood...) until it's put down
// The gun on its way from the hook to the table: by its handle, across in front of him with its lead to the outside (it kept the way it hung on the
// hook, and stood 8.5 cm in his chest); over the table it turns the way it will lie there. Taken over from how it hung, not in one frame
const WELD_GUN_CARRY = { grip: 0.55, way: [0.92, -0.12, 0.38] };
const _wgcA = new THREE.Vector3(), _wgcB = new THREE.Vector3(), _wgcQ = new THREE.Quaternion(), _wgcE = new THREE.Euler();
const weldGunInHand = () => Boolean(weldRig.inHand && weldRig.inHand === weldRig.parts.gun);
function weldGunCarried(gun, dt) {
      const back = gun.getObjectByName('back'); if (!back) return;
      gun.updateWorldMatrix(true, true);
      const own = gun.worldToLocal(back.getWorldPosition(_wgcA)), W = WELD_GUN_CARRY, palm = _wgcB.copy(gun.position);
      const down = weldRig.gunDown && palm.distanceTo(weldLocal(WELD_GUN_REST.x, WELD_GUN_REST.y, WELD_GUN_REST.z, new THREE.Vector3())) < 0.22;   // (over its place: turned sooner, its lead end came at his chest)
      const out = Math.sign(keloGroup.worldToLocal(keloRightHand.getWorldPosition(new THREE.Vector3())).x) || 1;
      const way = new THREE.Vector3(W.way[0] * out, W.way[1], W.way[2]).normalize().applyQuaternion(keloGroup.quaternion);
      if (down) _wgcQ.setFromEuler(gun.userData.weldTool ? _wgcE.set(0, Math.PI, Math.PI / 2, 'YXZ') : _wgcE.set(Math.PI / 2 - 0.15, 0, 0, 'XYZ')); else _wgcQ.setFromUnitVectors(own.clone().normalize(), way);
      const k = 1 - Math.exp(-7 * dt); gun.quaternion.slerp(_wgcQ, k);
      weldRig.gunGrip = (weldRig.gunGrip || 0) + ((down ? 0 : W.grip) - (weldRig.gunGrip || 0)) * k;
      gun.position.copy(palm).sub(own.multiplyScalar(weldRig.gunGrip).multiply(gun.scale).applyQuaternion(gun.quaternion));
    }
function weldHold(obj) {
      weldRig.inHand = obj;
      weldRig.gunGrip = 0; weldRig.gunDown = false;
      if (obj) obj.visible = true;
    }

function weldPalmWorld(out, hand = keloRightHand) {
      const s = hand.userData.side || 1;
      return hand.localToWorld(out.set(-s * 0.024, -KELO_PALM - 0.02, 0.0));
    }

// Gear he brought ahead (or his, kept at the studio) waits on the floor by the welder until it goes on:
// name (lower case) -> the model lying there. After a reload it is laid there again when the rig is built.
const weldWaiting = {};
const WELD_GEAR_FLOOR = { gas: { x: 2.54, z: 0.16, stand: 'side' }, wire: { x: 2.24, z: 0.2, stand: 'side' }, hood: { x: 3.10, z: -1.15, stand: 'hood' }, gloves: { x: 1.08, z: 1.36, stand: 'front' } };
function weldGearRole(name) {
      const all = [...WELD_SAFETY, ...Object.values(WELD_CONSUMABLES).flatMap(m => Object.values(m).flat())];
      const m = all.find(g => g.re.test(name));
      return m ? m.role : null;
    }
function weldGearFloorAt(name, out = new THREE.Vector3()) {
      const f = WELD_GEAR_FLOOR[weldGearRole(name)] || WELD_GEAR_FLOOR.hood;
      return weldLocal(f.x, 0, f.z, out);
    }
function weldGearModel(name) {
      return typeof buildItemModel3D === 'function' ? lifeSize(buildItemModel3D(name, { label: false }), 1.1) : null;
    }
function weldWaitingShow(name) {
      const key = String(name).toLowerCase();
      if (weldWaiting[key] || !weldStudio || typeof scene === 'undefined' || !scene) return weldWaiting[key] || null;
      const m = weldGearModel(name);
      if (!m) return null;
      const at = weldGearFloorAt(name);
      const u = typeof keloHandoffMeasure === 'function' ? keloHandoffMeasure(m) : { hoBottom: 0 };
      m.position.set(at.x, at.y - u.hoBottom * m.scale.y, at.z);
      scene.add(m);
      weldWaiting[key] = m;
      return m;
    }
// Kept gear not in its place yet (an old save, or brought before a reload) lies by the welder
function weldWaitingSync() {
      const s = weldSetupState();
      const placed = n => n === String(s.cylinder || '').toLowerCase() || n === String(s.wire || '').toLowerCase()
        || (weldGearRole(n) === 'hood' && (s.hoodAt === 'cart' || s.hoodAt === 'head')) || (weldGearRole(n) === 'gloves' && (s.glovesAt === 'cart' || s.glovesAt === 'hands'));
      s.kept.forEach(n => { if (weldGearRole(n) !== 'gas' && WELD_GEAR_FLOOR[weldGearRole(n)] && !placed(n) && hasItem(new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'))) weldWaitingShow(n); });
    }

// Set what he carries down at a world point; then() at the moment it is down (the rig's own model takes over
// there: the cylinder chained on, the hood on its hook). obj is what was set down (null if it was put away).
async function weldPutCarried(to, then = () => {}) {
      if (typeof carriedObject === 'undefined' || !carriedObject || typeof setCarriedObject !== 'function') { then(null); return; }
      let done = false;
      setCarriedObject(null, 0, { to, placed: obj => { if (done) return; done = true; then(obj); } });
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      if (!done) { done = true; then(null); }
    }
// The rig's model takes the place of the one he set down (the same thing, now in its place)
function weldTakeOver(obj) {
      if (!obj) return;
      if (obj.parent) obj.parent.remove(obj);
      obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }

// Bring a thing to the studio: picked up where it waits by the welder, or from the Storehouse
async function weldFetch(name, spotKey) {
      if (!name) return;
      const plain = plainItem(name).replace(/^[A-Z](?=[a-z])/, ch => ch.toLowerCase());
      const key = name.toLowerCase();
      const s = weldSetupState();
      let got = null;
      if (!keptAtWeldStudio(name)) {
        weldSay(`Getting the ${plain} for the welder`, `First, the ${plain}. It belongs at the welder, not on a shelf.`);
        // (never from inside a Workshop visit: that Storehouse trip would wait on this visit for ever)
        const inTrip = typeof indoorTrip !== 'undefined' && indoorTrip.active;
        try { got = typeof fetchFromStorehouse === 'function' && !inTrip ? await fetchFromStorehouse(name) : null; } catch (e) { got = null; }
        if (!s.kept.includes(key)) s.kept.push(key);
      }
      if (!got) {
        // He picks it up where it waits by the welder (where he set it down, or it was left for him)
        const f = WELD_GEAR_FLOOR[weldGearRole(name)];
        // (said once he is there: "Picking up the spool" stood on the card for the 10 s of his way to it)
        const said = [`Picking up the ${plain}`, `The ${plain}, from where it waits by the welder.`];
        if (f && f.stand && WELD_SPOTS[f.stand] && typeof keloStepAt === 'function') keloStepAt(said[0], `the ${plain}`, weldLocal(WELD_SPOTS[f.stand].x, 0, WELD_SPOTS[f.stand].z), said[1], 1.2); else weldSay(...said);
        const w = weldWaitingShow(name);
        if (f) await weldWalkTo(f.stand);
        const m = w && weldGearModel(name);
        if (m && typeof setCarriedObject === 'function') {
          // (turned to where it lies first, by the turn of the welding corner itself: it holds him the way he faces, weldRig.face, and any other turn was undone in the
          // same frame. The gloves lay at his side and came 17 cm to his hands)
          if (typeof keloGroup !== 'undefined' && keloGroup) { const at = weldGearFloorAt(name); await weldTurnTo(Math.atan2(at.x - keloGroup.position.x, at.z - keloGroup.position.z)); await weldWait(600); }   // (his feet round too before he bends)
          setCarriedObject(m, 0, { from: w });
          if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
          weldTakeOver(w);
        }
        delete weldWaiting[key];
      }
      const ui = state.unstoredItems.indexOf(name);
      if (ui >= 0) state.unstoredItems.splice(ui, 1);
      await weldWalkTo(spotKey);
    }

function weldDropCarried() {
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
    }

// Gear he needs this time, by role
function weldGear(plan) {
      const out = {};
      [...WELD_SAFETY, ...plan.consumables].forEach(m => { out[m.role] = { ...m, name: m.has ? m.has() : hasItem(m.re) }; });
      return out;
    }

// Everything before the arc: gear to the studio, cylinder and regulator, hoses and cables, valve and flow,
// machine settings, then hood and gloves on. Steps already done (saved in state.weldSetup) are skipped.
async function prepareWeldingStation(plan) {
      if (!weldRig.built) return false;
      const s = weldSetupState();
      const gear = weldGear(plan);
      const P = weldRig.parts, C = weldRig.cables;
      const info = plan.info;
      weldRig.active = true;
      state.moodEmoji = '🧰';
      // 1. The cylinder onto the cart, chained to the rack (weldGasReady stood it behind the welder before he came in)
      if (info.gas && s.cylinder !== gear.gas.name) {
        if (!gear.gas.name || s.cylinder || !(await weldRollCylinder(gear.gas.name, true))) return false;
        await weldWalkTo('side');
        weldSay(`Chaining the gas cylinder onto the welder cart`, `${plainItem(gear.gas.name)}. Cylinders always stand chained up so they can't fall over.`);
        await weldReach(v => P.cylinder.localToWorld(v.set(0.15, 0.75, 0)), 1800);
        savePersistentBrainState();
      }
      // 2. Regulator onto the cylinder valve
      if (info.gas && s.cylinder && !s.regulator) {
        await weldWalkTo('side');
        weldSay('Fitting the regulator', 'The regulator screws onto the cylinder valve. Hand-tight, then a snug turn with the wrench.');
        await weldReach(v => P.regulator.getWorldPosition(v), 700);
        weldHold(P.regulator);
        await weldReach(v => P.cylinder.getObjectByName('valveOut').getWorldPosition(v), 1600);
        weldHold(null);
        s.regulator = true;
        syncWeldRig();
        savePersistentBrainState();
      }
      // 3. Gas hose: regulator outlet to the welder's gas inlet
      if (info.gas && s.regulator && !s.hoses.gas) {
        await weldWalkTo('side');
        weldSay('Connecting the gas hose', 'Gas hose from the regulator to the welder: this end on the regulator barb...');
        await weldReach(v => P.regulator.getObjectByName('out').getWorldPosition(v), 1000);
        weldHold(P.plug);
        C.gas.a = v => P.regulator.getObjectByName('out').getWorldPosition(v);
        C.gas.aDir.set(0, -1, 0);
        C.gas.b = v => P.plug.getWorldPosition(v);
        C.gas.bDir.set(0, 1, 0);
        P.gasCoil.visible = false;
        weldSay(null, '...and the other end onto the gas inlet on the back of the welder.');
        await weldReach(v => weldMark('gasInlet', v), 1600, { cable: 'gas' });
        weldHold(null);
        P.plug.visible = false;
        s.hoses.gas = true;
        syncWeldRig();
        savePersistentBrainState();
      }
      // 4. Wire spool into the welder and threaded through the drive rolls (MIG only)
      if (plan.process === 'mig' && gear.wire.name && s.wire !== gear.wire.name) {
        if (s.wire) { s.wire = null; syncWeldRig(); }
        await weldFetch(gear.wire.name, 'side');
        weldSay('Loading the wire spool', `Open the side, put the ${plainItem(gear.wire.name)} on the spindle...`);
        weldRig.doorOpen = 1;
        await weldWait(500);
        await weldPutCarried(weldMark('spool'), obj => { weldTakeOver(obj); s.wire = gear.wire.name; syncWeldRig(); });
        weldSay(null, '...thread the wire through the drive rolls and feed it up the gun liner. Then close the side.');
        await weldReach(v => weldMark('spool', v).add(_weldV2.set(0, 0.02, 0.24)), 1300);
        weldRig.doorOpen = 0;
        savePersistentBrainState();
      }
      // 5. Gun (or torch, or electrode holder) lead into its socket, then the gun onto the table
      if (!s.hoses.gun) {
        await weldWalkTo('front');
        weldSay(`Plugging in the ${info.lead}`, `The ${info.lead} plugs into the socket on the front and screws tight, so the current, wire and gas all get through.`);
        await weldReach(v => P.gunCoil.getWorldPosition(v), 800);
        weldHold(P.plug);
        P.gunCoil.visible = false;
        C.gun.a = v => P.gun.getObjectByName('back').getWorldPosition(v);
        C.gun.aDir.set(0, -1, 0);
        C.gun.b = v => P.plug.getWorldPosition(v);
        C.gun.bDir.set(0, 0, 1);
        await weldReach(v => weldMark('gunSocket', v), 1600, { cable: 'gun' });
        weldHold(null);
        P.plug.visible = false;
        // Off its hook and onto the table, ready (in his hand before the setup says it lies there: it was already drawn on
        // the table, 0.9 m off, when he reached for it, and came to his hand from there)
        await weldReach(v => P.gun.getWorldPosition(v), 700);
        weldHold(P.gun);
        s.hoses.gun = true;
        syncWeldRig();
        await weldWalkTo('weld');
        weldSay(null, `The ${info.gun} goes on the table, ready to pick up.`);
        weldRig.gunDown = true;
        await weldReach(v => weldLocal(WELD_GUN_REST.x, WELD_GUN_REST.y + 0.03, WELD_GUN_REST.z, v), 1000);
        weldHold(null);
        syncWeldRig();
        savePersistentBrainState();
      }
      // 6. Work clamp: cable into the (-) socket, clamp onto the table so the current has a path back
      if (!s.hoses.clamp) {
        await weldWalkTo('front');
        weldSay('Connecting the work clamp', 'The work clamp cable goes in the other socket. Twist to lock.');
        await weldReach(v => P.clampCoil.getWorldPosition(v), 800);
        weldHold(P.plug);
        P.clampCoil.visible = false;
        C.clamp.a = v => P.clamp.getObjectByName('back').getWorldPosition(v);
        C.clamp.aDir.set(0, 0, 1);
        C.clamp.b = v => P.plug.getWorldPosition(v);
        C.clamp.bDir.set(0, 0, 1);
        await weldReach(v => weldMark('workSocket', v), 1500, { cable: 'clamp' });
        weldHold(null);
        P.plug.visible = false;
        C.clamp.a = v => weldMark('workSocket', v);
        C.clamp.b = v => P.clamp.getObjectByName('back').getWorldPosition(v);
        weldSay(null, 'And the clamp goes on the steel table, on bare metal, so the circuit is complete.');
        await weldReach(v => P.clamp.getWorldPosition(v), 700, { cable: 'clamp' });
        weldHold(P.clamp);
        await weldWalkTo({ x: 1.34, z: WELD_SPOTS.front.z, face: Math.PI, key: 'clamp' });   // (a step to the table: from before the welder his hand stayed 28 cm short, live)
        await weldReach(v => weldLocal(WELD_CLAMP_SPOT.x, WELD_CLAMP_SPOT.y + 0.02, WELD_CLAMP_SPOT.z, v), 1500, { cable: 'clamp' });
        weldHold(null);
        s.hoses.clamp = true;
        syncWeldRig();
        savePersistentBrainState();
      }
      // 7. Open the cylinder valve slowly, then set the flow on the regulator
      if (info.gas && !s.valveOpen) {
        await weldWalkTo('valve');
        weldSay('Opening the cylinder valve', 'Stand to the side of the regulator and open the cylinder valve slowly... the gauge comes up to full pressure.');
        weldRig.valveTurning = 1;
        await weldReach(v => P.cylinder.userData.wheel.getWorldPosition(v), 1800);
        weldRig.valveTurning = 0;
        s.valveOpen = true;
        const flow = gear.gas.flow || 25;
        if (s.flow !== flow) {
          weldSay('Setting the regulator', `Now the flow: I turn the knob until the ball sits at ${flow} CFH. Enough gas to shield the weld, not so much it pulls air in.`);
          await weldReach(v => P.regulator.localToWorld(v.set(0.07, -0.035, 0.05)), 1800);
          s.flow = flow;
        } else {
          weldSay('Checking the flow', `Flow is still set at ${flow} CFH. Good.`);
          await weldWait(900);
        }
        savePersistentBrainState();
      }
      // 8. Machine settings for this metal
      await weldWalkTo('front');
      weldSay('Setting the welder', `${plan.process === 'mig' ? 'Voltage and wire speed' : 'Amperage'} set for 1/8-inch ${plan.metal}, from the chart inside the door.`);
      await weldReach(v => weldMark('knobs', v), 1300);
      // 9. Hood and gloves: fetched the first time, then they live on the cart
      if (s.hoodAt !== 'cart' && s.hoodAt !== 'head' && gear.hood.name) {
        await weldFetch(gear.hood.name, 'hood');
        await weldHoodToHook();
      }
      if (s.glovesAt !== 'cart' && s.glovesAt !== 'hands' && gear.gloves.name) {
        await weldFetch(gear.gloves.name, 'front');
        await weldPutCarried(weldMark('glovesRest'), obj => { weldGlovesLaid(obj); weldTakeOver(obj); s.glovesAt = 'cart'; syncWeldRig(); });
      }
      if (s.glovesAt === 'cart') {
        weldSay('Pulling my gloves on', 'Leather gloves on, one finger at a time. Spatter is hot.');
        s.glovesAt = 'hands';
        if (weldGloves.left) { await weldWalkTo('gloves'); await weldGlovesOn(); } else await weldReach(v => P.gloves.getWorldPosition(v), 900);
        syncWeldRig();
      }
      if (s.hoodAt === 'cart') {
        await weldWalkTo('hood');
        weldSay('Putting on my welding hood', 'Hood on, flipped up for now. It comes down before the arc, every time.');
        await weldHoodCarry(1);
      }
      savePersistentBrainState();
      return true;
    }

// The welding itself: pick up the gun, tack the joint at both ends and the middle, then run the bead.
// onProgress(0..1) lets the workshop grow the piece on the table as he goes.
// Lay something he holds down at a world point: his hand takes it there (the piece rides in his hand, turning
// to its own pose as it goes), then he lets go and it stays exactly there
async function weldSetDown(h, worldAt, ms = 900, turnTo = null) {
      const obj = h.obj;
      const from = obj.quaternion.clone();
      const ran = keloClock(), dist = Math.max(0.05, weldPalmWorld(new THREE.Vector3(), h.side === 'left' ? keloLeftHand : keloRightHand).add(h.off).distanceTo(worldAt));
      const travel = dist / WELD_HAND_SPEED * 1000 + 150;
      // (it turns about his hand: where he holds it is turned with it, or a long part slid through his fingers)
      const off = h.off.clone(), frame = obj.parent ? obj.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion(), back = frame.clone().invert(), was = from.clone().invert(), rel = new THREE.Quaternion();
      if (turnTo) h.turn = o => { o.quaternion.slerpQuaternions(from, turnTo, Math.min(1, ran() / travel)); h.off.copy(off).applyQuaternion(rel.copy(frame).multiply(o.quaternion).multiply(was).multiply(back)); };
      await weldReach(v => v.copy(worldAt).sub(h.off), ms, { side: h.side, keep: true });
      weldLetGo(obj);
      if (turnTo) obj.quaternion.copy(turnTo);
      // (the last few millimetres the arm could not close: eased, not jumped)
      const p = obj.parent ? obj.parent.worldToLocal(worldAt.clone()) : worldAt.clone();
      const q0 = obj.position.clone();
      for (let k = 1; k <= 6; k++) { obj.position.lerpVectors(q0, p, k / 6); await keloNextFrame(); }
      weldRig.pose = null;
    }

// Pick up the gun from its rest, and lay it back down
async function weldGunUp(info) {
      if (weldRig.holdingGun) return;
      syncWeldRig();
      await weldReach(v => weldRig.parts.gun.getWorldPosition(v), 700);
      const n = weldToolInHand(); if (n) { weldRig.parts.gun.updateWorldMatrix(true, false); weldEase(n, 380, weldRig.parts.gun.matrixWorld); }   // (it turns into his grip from how it lay)
      weldRig.holdingGun = true;
      syncWeldRig();
    }
async function weldGunDown() {
      if (!weldRig.holdingGun) return;
      weldRig.pose = null;
      const R = (weldRig.away && weldRig.away.gunRest) || WELD_GUN_REST;
      await weldReach(v => weldLocal(R.x, WELD_GUN_REST.y + 0.03, R.z, v), 800);
      const n = weldTool.node; if (n) weldEase(weldRig.parts.gun, 420, weldTool.drawn);   // (from where it was drawn in his hand)
      weldRig.holdingGun = false;
      syncWeldRig();
    }

// Tacks at a few points of the seam, the left hand holding the piece (when leftAt is given) so it can't move
// No arc before the torch is at the seam: struck on the way there it burned up to 20 cm from its pool, live (at most 3 s)
async function weldTorchThere(u) {
      const tip = new THREE.Vector3(), seam = new THREE.Vector3(), G = typeof keloWeldTipGlow !== 'undefined' && keloWeldTipGlow;
      for (let i = 0; i < 60 && G && G.getWorldPosition(tip).distanceTo(weldSeamAt(u, seam)) > 0.07; i++) await weldWait(50);
    }
async function weldTacks(us) {
      weldRig.pose = { kind: 'weld', u: us[0] };
      setKeloFocus(weldLookAt);   // (from his own eyes: the pool)
      await weldWait(700);
      const d = new THREE.Vector3();
      for (const u of us) {
        weldRig.pose.u = u;
        await weldWait(500);
        await weldHoodDown(); await weldTorchThere(u); await weldDrawn(1.5, () => weldEyesOn(u));
        weldStrike(true);
        const p = weldSeamAt(u, new THREE.Vector3());
        weldSeamDir(u, d, _weldV2);
        for (let i = 0; i < 4; i++) { addWeldRipple(p.x + d.x * (i - 1.5) * 0.003, p.z + d.z * (i - 1.5) * 0.003, 0.95, p.y, d); await weldWait(110); }
        weldStrike(false);
      }
      clearKeloFocus(weldLookAt);
    }

// The bead along the whole seam, ms long: it grows ripple by ripple behind the gun
async function weldRunBead(ms, onU = () => {}, label = '') {
      weldRig.pose = { kind: 'weld', u: 0 };
      setKeloFocus(weldLookAt);
      await weldWait(500);
      await weldHoodDown();
      await weldTorchThere(0);
      await weldDrawn(1.5, () => weldEyesOn(0));   // (hood down, torch there, his eyes on it: then the arc)
      weldStrike(true);
      const ran = keloClock(), n = weldRippleCount(), d = new THREE.Vector3();
      let last = -1, lastSay = 0;
      while (ran() < ms) {
        const u = Math.min(1, ran() / ms);
        weldRig.pose.u = u;
        if (label && Date.now() - lastSay > 5000 && typeof wsGameTime === 'function') {
          lastSay = Date.now();
          state.moodTitle = `${label} · ${wsGameTime(ms - ran())} left`.slice(0, 60);
          renderAllUI();
        }
        const k = Math.floor(u * n);
        while (last < k) { last++; const p = weldSeamAt(last / n, _weldV2); weldSeamDir(last / n, d, _weldD2); weldSeamAt(last / n, p); addWeldRipple(p.x, p.z, 1 + 0.03 * Math.sin(last * 1.3), p.y, d); }
        onU(u);
        await weldWait(40);
      }
      while (last < n) { last++; const p = weldSeamAt(last / n, _weldV2); addWeldRipple(p.x, p.z, 1, p.y, d); }
      weldStrike(false);
      await weldDrawn(0.9);   // post-flow: the gas keeps flowing over the cooling weld, and he watches it through the lens before the hood goes up
      weldRig.hoodDown = false;
      setTimeout(() => clearKeloFocus(weldLookAt), 1500);   // (a look at it with the hood up)
    }

// Grinding the welds flush: grinder off its rest, along each seam with sparks flying, then back on its rest
const weldGrindStand = z => Math.max(WELD_SPOTS.fit.z, z + 0.11 + 0.42);   // (studio-local z he stands at to grind a seam at z)
async function weldGrind(seams, msEach, onPallet = false) {
      const P = weldRig.parts;
      if (!P.grinder || !seams.length) return;
      // He stands square to the welds, not with them before his right shoulder: the grinder's side handle is
      // on its left, and his left hand has to reach it while the right holds the body on the seam
      const mid = seams.reduce((a, s) => a.add(s(0.5, _weldV)), new THREE.Vector3()).divideScalar(seams.length);
      const midX = mid.x - WELD_STUDIO.x;
      // (and far enough back for the grinder's body, 0.11 on his side of the seam, to be in front of him: a bracket's
      // front seam had it against his belly, both hands 21-24 cm off, live)
      const nearZ = Math.max(...seams.flatMap(s => [0, 0.5, 1].map(u => s(u, _weldV).z))) - WELD_STUDIO.z, back = weldGrindStand(nearZ);
      // (the grinder from its rest first, at the left end of the table clear of torch and lead, carried to the piece, and back after)
      const grinderSpot = { x: WELD_GRINDER_REST.x + 0.3, z: WELD_SPOTS.fit.z - 0.06, face: Math.PI, key: 'grinder' };
      await weldWalkTo(grinderSpot);
      weldSay('Grinding the welds', 'Angle grinder: knock the welds down flush and clean off the spatter.');
      const grip = v => P.grinder.localToWorld(v.set(0, 0.05, 0.11));
      await weldReach(grip, 800);
      const h = weldGrab(P.grinder, 'right');
      await weldWalkTo(onPallet ? { x: Math.max(WELD_PALLET.x - 0.7, Math.min(WELD_PALLET.x + 0.7, midX + 0.04)), z: WELD_SPOTS.pallet.z, face: Math.PI, key: 'grind' } : { x: Math.max(-0.9, Math.min(1.1, midX + 0.04)), z: back, face: Math.PI, key: 'grind' });
      const left = v => P.grinder.localToWorld(v.set(0.07, 0.04, 0.05));
      await weldHoodDown();
      const at = new THREE.Vector3();
      for (const seam of seams) {
        weldRig.seam = seam;
        let u = 0;
        const pose = { kind: 'reach', side: 'right', grip: 1, left, target: v => weldSeamAt(u, v).add(_weldV2.set(0, 0.008, 0)).sub(h.off) };
        weldRig.pose = pose;
        const ran = keloClock();
        while (ran() < msEach) {
          u = Math.min(1, ran() / msEach);
          P.grinder.getWorldPosition(at);
          weldRig.grindAt = at;
          // (only where the disc really is on the weld: the hand may still be on its way)
          weldRig.grinding = weldSeamAt(u, _weldV).distanceTo(at) < 0.03;
          if (weldRig.grinding) grindWeldRipples(at, 0.03, 0.12);
          await weldWait(40);
        }
      }
      weldRig.grinding = false;
      await weldDrawn(0.5);   // (the disc runs down, a look at the ground weld, then the hood up)
      weldRig.hoodDown = false;
      weldRig.seam = null;
      // Back on its rest on the table
      await weldWalkTo(grinderSpot);
      await weldSetDown(h, weldLocal(WELD_GRINDER_REST.x, WELD_TOP, WELD_GRINDER_REST.z), 900);
    }

// --- Bare steel until it is welded: a part that is to be painted lies on the stock and is welded as steel, and gets its colour last --------------------
// (it was blue on the stock already, right beside the arc). Only a finish the creation itself has as paint (js/materials.js creationPartFinish)
function weldStockLook(piece) {
      piece.traverse(o => {
        const m = o.isMesh && o.material; if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || (m.userData || {}).finish !== 'painted') return;
        const raw = new THREE.MeshStandardMaterial({ color: 0x8b9299 }); raw.name = 'bare steel'; if (typeof finishMaterial === 'function') finishMaterial(raw, 'steel');
        o.userData.paint = m; o.material = typeof weldHotPlate === 'function' ? weldHotPlate(raw) : raw;
      });
    }
function weldPainted(piece) { const out = []; if (piece) piece.traverse(o => { if (o.isMesh && o.userData.paint) out.push(o); }); return out; }
// k: how much of its colour is on. At 1 it has its own finish
function weldPaintTo(o, k) {
      const p = o.userData.paint; if (!p) return; const m = o.material, w = o.userData.bare || (o.userData.bare = { c: m.color.clone(), r: m.roughness, m: m.metalness });
      if (k >= 1) { o.material = p; delete o.userData.paint; delete o.userData.bare; m.dispose(); return; }
      m.color.copy(w.c).lerp(p.color, k); m.roughness = w.r + (p.roughness - w.r) * k; m.metalness = w.m + (p.metalness - w.m) * k;
    }
// The welds are ground: the can off the table, and over each part that wants a colour, side to side and down it, 20 cm before it
async function weldPaintParts(piece, onPallet = false) {
      const list = weldPainted(piece), can = weldRig.parts.can; if (!list.length) return;
      const box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3(), spot = { x: WELD_CAN_REST.x + 0.26, z: WELD_SPOTS.fit.z, face: Math.PI, key: 'can' };
      await weldWalkTo(spot);
      weldSay('Spraying the colour on', list.length > 1 ? `The welds are done and cold. Now the paint, on the ${list.length} parts that want it.` : 'The welds are done and cold. Now the paint, on the one part that wants it.');
      await weldReach(v => can.localToWorld(v.set(0, 0.12, 0)), 700, { grip: 0.75 });
      const h = weldGrab(can, 'right');
      for (const o of list) {
        box.setFromObject(o); box.getCenter(c); box.getSize(sz);
        const x = c.x - WELD_STUDIO.x + 0.2;   // (the part before his right shoulder)
        await weldWalkTo(onPallet ? { x: Math.max(WELD_PALLET.x - 0.7, Math.min(WELD_PALLET.x + 0.7, x)), z: WELD_SPOTS.pallet.z, face: Math.PI, key: 'paint' } : { x: Math.max(-0.9, Math.min(1.1, x)), z: weldGrindStand(box.max.z - WELD_STUDIO.z + 0.12), face: Math.PI, key: 'paint' });
        const ms = 2600, ran = keloClock(), at = v => { const k = Math.min(1, ran() / ms); return v.set(c.x + Math.sin(k * Math.PI * 5) * sz.x * 0.35, Math.min(box.max.y - 0.15, weldStudio.gy + 1.55) - k * sz.y * 0.8, box.max.z + 0.30).sub(h.off); };
        weldRig.pose = { kind: 'reach', side: 'right', grip: 0.75, target: at };
        let k = 0, last = 0;
        while (k < 1) { // (colour only while the can is before it)
          const now = ran(), near = Math.hypot(can.getWorldPosition(_weldV).x - c.x, _weldV.z - box.max.z - 0.30) < sz.x * 0.5 + 0.2; if (near || now > 9000) k += (now - last) / ms; last = now;
          weldPaintTo(o, Math.min(1, k)); if (weldRig.mist) { weldRig.mist.visible = near; } await keloNextFrame();
        }
      }
      if (weldRig.mist) weldRig.mist.visible = false;
      await weldWalkTo(spot);
      await weldSetDown(h, weldLocal(WELD_CAN_REST.x, WELD_TOP, WELD_CAN_REST.z), 800);
    }

// The welding itself (a shop job's test plates): the plates off the stock, laid at the joint and held there,
// tacked at both ends and the middle with the gun in his hand and the hood down, the bead run along the
// joint, the gun laid back, the welds ground flush and the plates back on the stock. With work.parts (a
// sculpture: js/workshop.js) each part is welded on in turn instead (weldPieceParts).
// onProgress(0..1) is told how far the weld is.
async function runWeldPasses(plan, onProgress = () => {}, work = null) {
      if (!weldRig.built) return false;
      const info = plan.info;
      state.currentLocKey = 'weld';
      state.customPlaceName = null;
      state.moodEmoji = '👨‍🏭';
      clearWeldBead();
      // The bead, in real time on the world clock (one world hour = 30 real minutes, js/worldclock.js): about
      // 2 game minutes a joint (WELD_BEAD_GAME_HOURS); the plates are one joint, a piece one joint a part. He is
      // at it the whole time (hands-on work).
      const beadMs = Math.round(WELD_BEAD_GAME_HOURS * (typeof wsWorldHourMs === 'function' ? wsWorldHourMs() : 1800000));
      const say = plan.process === 'mig' ? 'Bzzzzzzt... push the puddle along, keep the gun at a slight angle.' : plan.process === 'tig' ? 'Dab the filler rod in, move the torch, dab... like stacking dimes.' : 'Crackle... drag the rod along, keep the arc short.';
      if (work && work.parts && work.parts.length) return weldPieceParts(plan, work, beadMs * work.parts.length, onProgress, say);
      const plates = weldRig.joint;
      weldRig.work = { plates };
      weldRig.beadFrame = plates;
      // Two plates off the stock pile, onto the table at the joint
      await weldWalkTo('pile');
      weldSay('Taking two plates off the stock', 'Two steel plates off the stock, to butt together.');
      await weldReach(v => plates.localToWorld(v.set(0.05, 0.03, 0)), 800);
      const h = weldGrab(plates, 'right');
      await weldWalkTo('weld');
      const J = WELD_JOINT;
      await weldSetDown(h, weldLocal((J.x0 + J.x1) / 2, J.y - 0.008, J.z), 900);
      // Gun in hand, the left hand holding the plates together while he tacks them
      weldSay(`Picking up the ${info.gun}`, 'Two plates butted together. Gun in hand, the other hand holding them...');
      await weldGunUp(info);
      weldRig.leftAt = v => weldLocal(J.x1 + 0.05, J.y + 0.02, J.z - 0.07, v);
      weldSay('Tack welding the joint', 'Hood down. Tack, tack, tack: it holds the plates while I run the bead.');
      await weldTacks([0.04, 0.96, 0.5]);
      weldRig.leftAt = null;
      onProgress(0.25);
      weldRig.hoodDown = false;
      weldSay(null, 'Tacks look good. Now the full bead, nice and steady.');
      await weldWait(1100);
      await weldRodUp();
      weldSay(`${info.name} welding the joint`, say);
      await weldRunBead(beadMs, u => onProgress(0.25 + 0.6 * u), `${info.name} welding`);
      weldRig.pose = { kind: 'look' };
      weldSay('Looking over the weld', plan.process === 'stick' ? 'Chip the slag off... a nice even bead, cooling from orange to grey.' : 'Hood up. Look at that: an even bead, glowing orange and cooling to grey.');
      await weldWait(2600);
      await weldRodDown();
      await weldGunDown();
      await weldGrind([(u, out = new THREE.Vector3()) => weldLocal(J.x0 + (J.x1 - J.x0) * u, J.y, J.z, out)], Math.max(3000, beadMs * 0.08));
      onProgress(1);
      // The welded plates back onto the stock
      await weldWalkTo('weld');
      await weldReach(v => plates.localToWorld(v.set(0.05, 0.03, 0)), 800);
      const h2 = weldGrab(plates, 'right');
      await weldWalkTo('pile');
      await weldSetDown(h2, weldPlatesOnPile(new THREE.Vector3()), 900);
      weldRig.work = null;
      return true;
    }

// Where he takes hold of a cut part on the stock (world): on top of it, or, one that stands higher than he reaches (a stool's leg), at
// its front, half a unit over the table. By the part's own shape, not by its origin: a leg's is at its upper end, 0.3 beyond his hand,
// and it hung beside his hand on the way.
const WELD_GRIP_UP = 0.5;
function weldStockGrip(m, out = new THREE.Vector3()) {
      m.updateWorldMatrix(true, true);
      if (m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _weldBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); } else _weldBox.setFromObject(m);
      const top = (weldStudio ? weldStudio.gy : 0) + WELD_TOP + WELD_GRIP_UP, tall = _weldBox.max.y + 0.03 > top;
      _weldBox.getCenter(out);
      if (tall) { out.y = top; out.z = _weldBox.max.z; } else out.y = _weldBox.max.y + 0.03;
      return out;
    }

// Where the test plates lie on the stock pile (world)
function weldPlatesOnPile(out) {
      return weldLocal(WELD_PILE.x, WELD_JOINT.y - 0.008 + (weldRig.pileTop || 0.03), WELD_PILE.z, out);
    }

// A sculpture welded part by part (work.piece, its meshes work.parts in build order, each with
// userData.home { p, q } where it belongs in the piece). The parts lie cut on the stock pile; each one is
// taken in his hand, set in its place, held there with his left hand while he tacks it, then welded all
// round where it meets the piece, the gun laid down between parts. Then every weld is ground flush.
async function weldPieceParts(plan, work, beadMs, onProgress, say) {
      const info = plan.info, parts = work.parts, n = parts.length;
      weldRig.work = work;
      weldRig.beadFrame = work.piece;
      const seams = [];
      const box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const m = parts[i];
        const title = work.title || 'the piece';
        weldSay(`Fitting part ${i + 1} of ${n}`, i === 0 ? `The first part of "${title}" off the stock and onto the ${work.pallet ? 'floor pallet' : 'table'}.` : `Part ${i + 1}: off the stock, into its place, held while I tack it.`);
        const home = work.piece.localToWorld(m.userData.home.p.clone());
        const kg = (work.piece.userData.kgEach || [])[i] || 0;
        // (the middle of the part where it will be, for where he stands at the pallet)
        m.updateWorldMatrix(true, true);
        const mid = box.setFromObject(m).getCenter(new THREE.Vector3()).sub(m.getWorldPosition(new THREE.Vector3())).add(home), atPallet = weldPalletSpot(mid.x - WELD_STUDIO.x);
        m.updateWorldMatrix(true, false);
        if (work.pallet && kg > WELD_HAND_KG) {
          // Too heavy for his arms: from its stand on the floor to its place by the crane
          if (!(await weldCraneBringPart(m, home, `Part ${i + 1} of "${title}"`, kg, atPallet))) { work.failed = true; weldRig.seam = null; weldRig.work = null; return false; }
        } else {
        // Off the stock: he steps in front of it and takes it
        const at = m.getWorldPosition(new THREE.Vector3());
        const local = weldStudio ? at.clone().sub(weldStudio.group.position) : at;
        await weldWalkTo({ x: Math.max(-0.9, Math.min(1.1, local.x + 0.22)), z: WELD_SPOTS.pile.z, face: Math.PI, key: 'stock' });   // (the part before his right shoulder)
        const grip = weldStockGrip(m);
        await weldReach(v => v.copy(grip), 700);
        const h = weldGrab(m, 'right');
        // Into its place on the piece (on the floor pallet: in front of it)
        await weldWalkTo(work.pallet ? atPallet : 'fit');
        await weldSetDown(h, home, 900, m.userData.home.q);
        }
        // (the first one only stands on the table: a bead is for where two parts meet. Before, he welded its foot to his table)
        if (i === 0 && n > 1) { await weldWait(400); continue; }
        // Where it meets the piece: a short seam along the front of its foot, on the side facing him
        box.setFromObject(m); box.getCenter(c); box.getSize(sz);
        const seam = weldFootSeam(m, box, parts.slice(0, i));
        seams.push(seam);
        weldRig.seam = seam;
        // Gun up, the left hand holding the part (his hand is the clamp), two tacks. On the pallet: the gun from its
        // rest on the table, carried back to the piece (its cable reaches from the cart)
        // (a joint under an overhang: a step back, so he looks under it with his arms out in front of him, not with his hands before his eyes)
        let from = work.pallet ? atPallet : seam.over ? weldSeamStand(seam) : null;
        if (from) { await weldWalkTo('fit'); await weldGunUp(info); await weldRodUp(); await weldWalkTo(from); }
        else await weldGunUp(info);
        // (facing the table, -z, his left hand is on the +x side of the part; a wide one he holds by its front)
        const hold = sz.x > 0.6 ? new THREE.Vector3(c.x + 0.28, Math.min(c.y, box.min.y + 0.3), box.max.z + 0.02) : new THREE.Vector3(c.x + Math.max(0.02, sz.x / 2) + 0.015, c.y, c.z);
        weldRig.leftAt = v => v.copy(hold);
        weldRig.steadyAt = work.pallet ? hold : null;
        await weldTacks([0.1, 0.9]);
        weldRig.leftAt = null;
        weldRig.hoodDown = false;
        await weldWait(500);
        await weldRodUp();
        if (!from) await weldWalkTo(from = weldSeamStand(seam));
        weldSay(`${info.name} welding part ${i + 1} of ${n}`, say);
        await weldRunBead(beadMs / Math.max(1, n - 1), u => onProgress(n > 1 ? (i - 1 + u) / (n - 1) : u), `${info.name} welding part ${i + 1} of ${n}`);
        // (done with this seam before he walks: still in the welding pose he reached for the pallet's seam from the table, 24 cm off, live)
        weldRig.pose = null;
        weldSay(i + 1 < n ? `Part ${i + 1} of ${n} is on` : 'All the parts are on', i + 1 < n ? `That one holds. The gun goes back on its rest, then part ${i + 2}.` : 'The gun goes back on its rest.');   // (the card said he was welding while he fetched the next one)
        for (let k = 0; k < 40 && weldRig.duck > 0.01; k++) await weldWait(50);   // (up out of his crouch first)
        if (from) await weldWalkTo('fit');
        await weldRodDown();
        await weldGunDown();
      }
      weldRig.pose = { kind: 'look' };
      weldSay('Looking over the welds', 'All the parts on. The welds are cooling from orange to grey.');
      await weldWait(2000);
      await weldGrind(seams, Math.max(1500, Math.min(6000, beadMs * 0.25 / n)), Boolean(work.pallet));
      weldRig.seam = null;
      await weldPaintParts(work.piece, Boolean(work.pallet));
      onProgress(1);
      weldRig.steadyAt = null;
      weldRig.work = null;
      return true;
    }

// The seam where a part meets what it stands on: along the front (+z) of its foot as it is shaped (the lowest 0.03
// units of its own surface), up to 0.36 units long. (It ran round a 0.06 circle at the part's middle, which for
// anything thicker was inside the part, out of sight.) Returns a function u (0..1) -> world point.
// (under: the parts already there. What it stands on may be narrower than it is, a box on a post: then the joint runs along the
// front of that, not along the edge of the box in the air)
function weldFootSeam(m, box, under = []) {
      const near = (o, y) => weldFootFront(o, v => Math.abs(v - y) < 0.035), deep = (a, b) => b.front((b.x0 + b.x1) / 2) - a.front((a.x0 + a.x1) / 2);
      let y = box.min.y, own = weldFootFront(m, v => v < y + 0.03); const meets = f => f && own && f.x0 < own.x1 && f.x1 > own.x0;
      let bed = under.filter(o => _weldBox.setFromObject(o).min.y < y - 0.02).map(o => near(o, y)).filter(meets).sort(deep)[0];   // (one that begins lower: what stands on the table as it does carries nothing)
      // (it stands beside the others, not on one: along the edge of the one it touches, never along the table)
      if (!bed) for (const o of under) {
        const b = _weldBox.setFromObject(o); if (b.max.y < box.min.y + 0.03 || b.min.y > box.max.y || b.max.x < box.min.x - 0.01 || b.min.x > box.max.x + 0.01 || b.max.z < box.min.z - 0.01 || b.min.z > box.max.z + 0.01) continue;
        const at = Math.min(b.max.y, box.max.y), f = weldFootFront(m, v => v > at - 0.06 && v < at + 0.06) || weldSilhouette(box), g = near(o, at) || weldSilhouette(b); if (g.x0 >= f.x1 || g.x1 <= f.x0) continue;
        y = at; own = f; bed = g; break;
      }
      const x0 = own ? Math.max(own.x0, bed ? bed.x0 : -Infinity) : box.min.x, x1 = own ? Math.min(own.x1, bed ? bed.x1 : Infinity) : box.max.x, cx = (x0 + x1) / 2, half = Math.max(0.02, Math.min(0.18, (x1 - x0) * 0.35));
      const front = x => (!own ? box.max.z : bed ? Math.min(own.front(x), bed.front(x)) : own.front(x));
      const seam = (u, out = new THREE.Vector3()) => { const x = cx + (u - 0.5) * 2 * half; return out.set(x, y, front(x) + 0.004); };
      seam.over = Boolean(bed && own.front(cx) > bed.front(cx) + 0.008 && y === box.min.y);
      return seam;
    }
const _weldBox = new THREE.Box3(), weldSilhouette = b => { const z = b.max.z; return { x0: b.min.x, x1: b.max.x, front: () => z }; };   // (a part with no points of its own at that height: straight sides)
// Where he stands for one under an overhang (studio-local)
// Where he stands to weld a seam: right before it, so that from his own eyes his hands are left and right of it, torch and rod in them (a step
// to the side his sleeve stood before his hand and the torch seemed to hang beside it)
function weldSeamStand(seam) { const p = seam(0.5, new THREE.Vector3()); return { x: p.x - WELD_STUDIO.x + (seam.over ? -0.04 : 0.06), z: p.z - WELD_STUDIO.z + (seam.over ? WELD_ARC.under.stand[weldProcessNowOn()] : WELD_ARC.stand), face: Math.PI, key: seam.over ? 'under' : 'seam' }; }
// The front (+z) of a part's outline where keep(y) holds: { x0, x1, front(x) }, or null where it has nothing there
function weldFootFront(m, keep) {
      const pts = [], v = new THREE.Vector3(), step = o => Math.max(1, Math.floor(o.geometry.attributes.position.count / 4000));
      m.updateWorldMatrix(true, true);
      m.traverse(o => {
        const P = o.isMesh && o.geometry && o.geometry.attributes.position;
        if (P) for (let i = 0; i < P.count; i += step(o)) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (keep(v.y)) pts.push([v.x, v.z]); }
      });
      // (the front of its outline: the upper hull in z over x)
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const hull = [];
      for (const p of pts) {
        while (hull.length > 1) { const a = hull[hull.length - 2], b = hull[hull.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hull.pop(); else break; }
        hull.push(p);
      }
      if (hull.length < 2) return null;
      return { x0: hull[0][0], x1: hull[hull.length - 1][0], front: x => {
        for (let i = 1; i < hull.length; i++) if (x <= hull[i][0]) { const a = hull[i - 1], b = hull[i], d = b[0] - a[0]; return d > 1e-9 ? a[1] + (b[1] - a[1]) * (x - a[0]) / d : Math.max(a[1], b[1]); }
        return hull[hull.length - 1][1];
      } };
    }

// (by the clock of what is drawn, not by the wall's: on a slow picture rate the arc burned most of a second with the hood still up, BUG-333)
async function weldDrawn(sec, ok = null) {
      const from = weldRig.clock, by = performance.now() + sec * 1000 * 8;
      while (weldRig.clock - from < sec && !(ok && ok()) && performance.now() < by) await weldWait(30);
    }
// Does he look at the seam? His head as it is drawn, on the way there or as far as it goes (a joint under an overhang)
const weldEyes = { last: 9, still: 0 };
function weldEyesOn(u) {
      if (typeof keloHead === 'undefined' || !keloHead) return true;
      const a = keloHead.localToWorld(_weldV.set(0, 0.2, 0)), f = keloHead.localToWorld(_weldV2.set(0, 0.2, 1)).sub(a).normalize(), off = f.angleTo(weldSeamAt(u, _weldD).sub(a));
      weldEyes.still = Math.abs(off - weldEyes.last) < 0.012 ? weldEyes.still + 1 : 0; weldEyes.last = off;
      return off < 0.6 && weldEyes.still >= 3;
    }
// The nod that brings the hood down; done when it is all the way down before his face
async function weldHoodDown() {
      if (!weldRig.hoodDown) {
        weldRig.nodAt = weldRig.clock;
        await weldDrawn(0.18);
        weldRig.hoodDown = true;
      }
      if (weldSetupState().hoodAt === 'head') await weldDrawn(1.5, () => weldRig.hoodAngle > -0.03);
    }

function weldStrike(on) {
      weldRig.arc = on;
      if (on) weldRig.arcStarted = weldRig.clock;
    }

// After the weld: close the cylinder, hood and gloves back on the cart, use up the consumables
async function finishWeldingSession(plan) {
      const s = weldSetupState();
      const P = weldRig.parts;
      try {
        if (!weldRig.built) return;
        if (plan.info.gas && s.valveOpen && P.cylinder) {
          await weldWalkTo('side');
          weldSay('Closing the cylinder valve', 'Done for now: cylinder valve closed so no gas leaks away. The hoses stay connected for next time.');
          weldRig.valveTurning = -1;
          await weldReach(v => P.cylinder.userData.wheel.getWorldPosition(v), 1300);
          weldRig.valveTurning = 0;
          s.valveOpen = false;
        }
        if (s.hoodAt === 'head') {
          await weldWalkTo('hood');
          weldSay('Hanging up my hood', 'Hood back on its hook, gloves on top of the welder.');
          await weldHoodCarry(-1);
        }
        await weldWalkTo('front');
        if (s.glovesAt === 'hands') {
          // (pulled off by the fingertips, one after the other, and laid on top of the welder)
          weldSay('Taking my gloves off', 'Gloves off, back on top of the welder.');
          if (weldGloves.left) { await weldWalkTo('gloves'); await weldGlovesOff(); } else await weldReach(v => weldMark('glovesRest', v), 700);
          s.glovesAt = 'cart';
          syncWeldRig();
        }
        syncWeldRig();
      } finally {
        if (s.glovesAt === 'hands') s.glovesAt = 'cart';   // (cut short: never left on him)
        useWeldSupplies(plan);
        s.welds = (s.welds || 0) + 1;
        weldRig.pose = null;
        weldRig.inHand = null;
        weldRig.holdingGun = false; weldRod.at = 'tray'; clearKeloFocus(weldLookAt);
        // (anything still in his hand when a job is cut short stays where it is, on the table)
        weldRig.held = [];
        weldRig.seam = null; weldRig.leftAt = null; weldRig.grinding = false; weldRig.work = null; if (weldRig.mist) weldRig.mist.visible = false;
        weldGrinderToRest();
        weldRig.arc = false;
        weldRig.hoodDown = false; weldHoodMove.on = false; if (s.hoodAt === 'head') s.hoodAt = 'cart';   // (cut short: it is on its hook)
        weldRig.active = false;
        clearWeldBead();
        syncWeldRig();
        savePersistentBrainState();
      }
    }

// One weld's worth of each consumable. An empty cylinder comes off (a spare goes on next time); an
// empty spool comes out of the welder. When the last is gone useUpItem notes it and asks for more.
let weldLastPlan = null;
function useWeldSupplies(plan = weldLastPlan) {
      if (!plan) plan = weldPlanFor(null);
      const s = weldSetupState();
      const used = [];
      plan.consumables.forEach(m => {
        const name = m.has ? m.has() : hasItem(m.re);
        if (!name) return;
        const before = typeof supplyOf === 'function' ? supplyOf(name) : null;
        const res = useUpItem(name, 1, { why: 'welding' });
        used.push(name);
        const finished = res && (res.ranOut || (before && before.cur <= 1));
        if (!finished) return;
        if (m.role === 'gas' && s.cylinder === name) { s.cylinder = null; s.regulator = false; s.hoses.gas = false; s.valveOpen = false; }
        if (m.role === 'wire' && s.wire === name) s.wire = null;
        if (res.ranOut) s.kept = s.kept.filter(k => k !== name.toLowerCase());
      });
      syncWeldRig();
      return used;
    }

// The whole welded job at the table, used by runWeldJob (js/workshop.js)
async function weldTheJob(creation, onProgress, work = null) {
      const plan = weldPlanFor(creation);
      weldLastPlan = plan;
      try {
        if ((await prepareWeldingStation(plan)) === false) return false;
        await runWeldPasses(plan, onProgress, work);
      } finally {
        await finishWeldingSession(plan);
      }
      return !(work && work.failed);
    }

// --- Every frame, before his pose is blended (scene.js): reaching, welding, looking -----------------
// Right or left arm reaches so the end point (palm or gun tip) lands on target; a small search over
// the shoulder and elbow angles, warm-started from the last frame.
function weldSolveArm(side, target, endFn) {
      const arm = side === 'right' ? keloRightArm : keloLeftArm;
      const elbow = side === 'right' ? keloRightElbow : keloLeftElbow;
      // (holding torch or rod at a seam his arm comes across in front of him a little further)
      const across = 0.5 + 0.4 * (typeof weldAim !== 'undefined' ? weldAim.w[side] : 0), lo = [-3.0, side === 'right' ? -across : -1.3, -2.5], hi = [0.7, side === 'right' ? 1.3 : across, 0];
      let p = weldRig.ik[side] ? weldRig.ik[side].slice() : [-1.1, side === 'right' ? 0.1 : -0.1, -0.5];
      // (the arm turned in its shoulder, his forearm across in front of him: only for the gloves, js/weldgloves.js, eased
      // in and out over a few frames)
      const turnTo = weldRig.turnWant && weldRig.turnWant[side] || 0; let turn = turnTo + ((p[3] || 0) - turnTo) * 0.9; p.length = 3;
      if (!turnTo && Math.abs(turn) < 0.004) turn = 0;
      keloGroup.updateMatrixWorld(true);
      // (the angles found are the angles set: the search and the arm use the same joints)
      const err = q => {
        arm.rotation.set(q[0], turn, q[1]);
        elbow.rotation.set(q[2], 0, 0);
        arm.updateMatrixWorld(true);
        endFn(_weldV);
        return _weldV.distanceToSquared(target);
      };
      const search = p0 => {
        let p = p0, best = err(p);
        // (from the last frame's angles he is nearly there: steps no bigger than what is missing asks for, or half of each frame's work went into looking far away)
        const most = Math.max(0.03, Math.sqrt(best) * 4);
        for (const step of [0.2, 0.1, 0.05, 0.025, 0.012]) {
          if (step > most) continue;
          for (let pass = 0, better = true; better && pass < 5; pass++) {
            better = false;
            for (let i = 0; i < 3; i++) {
              for (const d of [-step, step]) {
                const q = p.slice();
                q[i] = Math.max(lo[i], Math.min(hi[i], q[i] + d));
                const e = err(q);
                if (e < best - 1e-8) { best = e; p = q; better = true; }
              }
            }
          }
        }
        return { p, best };
      };
      let r = search(p);
      // (stuck short with the arm against its limits, e.g. raised right over his head while walking with a part:
      // live the carried part rode up there and was set down from 40 cm off; searched again from the arm forward
      // and bent, and the nearer of the two kept)
      if (r.best > 0.03 * 0.03) {
        const r2 = search([-1.1, side === 'right' ? 0.1 : -0.1, -0.5]);
        if (r2.best < r.best - 1e-8) r = r2;
        // (his arm turned in its shoulder, across in front of him: from the forearm bent up, which it does not find from there)
        if (turn && r.best > 0.03 * 0.03) { const r3 = search([-0.3, side === 'right' ? 0.45 : -0.45, -1.4]); if (r3.best < r.best - 1e-8) r = r3; }
      }
      const best = r.best;
      p = r.p;
      weldRig.ik[side] = turn ? [p[0], p[1], p[2], turn] : p;
      arm.rotation.set(p[0], turn, p[1]);
      elbow.rotation.set(p[2], 0, 0);
      arm.updateMatrixWorld(true);
      return Math.sqrt(best);
    }

// The point his hand (or the gun tip, kind 'tip') is at this frame on its way to want: it travels there at
// WELD_HAND_SPEED from where it really was, so nothing in his hand ever jumps
const _weldD = new THREE.Vector3(), _weldD2 = new THREE.Vector3(), _weldWant = new THREE.Vector3();
function weldHandStep(side, want, endFn, kind = 'palm') {
      if (weldRig.carrying) weldRig.carrying[side] = false;
      let h = weldRig.hand[side];
      if (!h || h.userData !== kind) {
        h = weldRig.hand[side] = new THREE.Vector3();
        h.userData = kind;
        // (it sets off from his arm as it was drawn last, not from the resting arm this frame's pose began with:
        // live his hand jumped 30 to 60 cm at the start of every step, BUG-181)
        weldArmFromDrawn(side); weldFresh[side] = true;
        keloGroup.updateMatrixWorld(true);
        endFn(h);
      }
      const dt = Math.min(0.1, typeof keloAnim !== 'undefined' && keloAnim.dt > 0 ? keloAnim.dt : 1 / 60);
      const d = _weldD.subVectors(want, h), len = d.length(), max = WELD_HAND_SPEED * dt;
      if (len > max) h.addScaledVector(d, max / len); else h.copy(want);
      return h;
    }
// A reach that begins this frame: its point is where his palm is once his body is drawn (weldArmsAsDrawn)
const weldFresh = { right: false, left: false };
// His arm put as it was drawn last frame, and the search for the next point starts there
function weldArmFromDrawn(side) {
      const dp = weldRig.drawnPalm, q = dp && dp.bent && performance.now() - dp.t < 500 && dp.bent[side];
      if (!q) return;
      weldRig.ik[side] = q.slice(0, 4);
      (side === 'right' ? keloRightArm : keloLeftArm).rotation.set(q[0], q[3], q[1]);
      (side === 'right' ? keloRightElbow : keloLeftElbow).rotation.set(q[2], 0, 0);
    }
// Reach one hand towards want (eased); the error left, units
function weldMoveHand(side, want, endFn, kind = 'palm') {
      const h = weldHandStep(side, want, endFn, kind), err = weldSolveArm(side, h, endFn);
      return err;
    }
function weldHandArrived(side, want) {
      const h = weldRig.hand[side];
      return Boolean(h && h.distanceTo(want) < 0.005);
    }
const weldTurned = side => { if (typeof weldWristSet === 'function') weldWristSet(side); };   // (js/weldlook.js: the hands turned to torch and rod)
const weldRightPalm = v => { weldTurned('right'); return weldPalmWorld(v, keloRightHand); }, weldLeftPalm = v => { weldTurned('left'); return weldPalmWorld(v, keloLeftHand); };

// How he carries a part in one hand (shoulder x, shoulder z, elbow x): the elbow at his side, the forearm out in
// front of him, his palm at (0.3, 1.2, 0.5) in his own frame. An arm holding something with nowhere to reach goes to
// it joint by joint, so every pose on the way is one his arm can hold. (Solved toward a point instead, the arm went
// over his head or behind his shoulder when he turned to walk, and the set-down started 21-25 cm off, live.)
const WELD_CARRY = [-0.41, -0.19, -0.89], WELD_CARRY_RATE = 2.2;   // (radians a second: about WELD_HAND_SPEED at the palm)
function weldCarryArm(side, dt, to = null) {
      const s = side === 'left' ? -1 : 1, palm = side === 'left' ? weldLeftPalm : weldRightPalm;
      const arm = side === 'left' ? keloLeftArm : keloRightArm, elbow = side === 'left' ? keloLeftElbow : keloRightElbow;
      const q = weldRig.ik[side] || (weldRig.ik[side] = [arm.rotation.x, arm.rotation.z, elbow.rotation.x]);
      if (!to) to = [WELD_CARRY[0], WELD_CARRY[1] * s, WELD_CARRY[2], 0];
      if (q.length < 4) q[3] = 0;   // (the arm turned in its shoulder: his forearm across in front of him, js/weldgloves.js)
      const d = to.map((v, i) => v - q[i]);
      const k = Math.min(1, WELD_CARRY_RATE * dt / Math.max(1e-6, ...d.map(Math.abs)));
      for (let i = 0; i < 4; i++) q[i] += d[i] * k;
      weldCarryDraw(side, palm);
      (weldRig.carrying || (weldRig.carrying = {}))[side] = true;
    }
// The carrying arm put at its joint angles on the body as it stands, and his palm's place kept as where the hand is
function weldCarryDraw(side, palm) {
      const q = weldRig.ik[side], arm = side === 'left' ? keloLeftArm : keloRightArm, elbow = side === 'left' ? keloLeftElbow : keloRightElbow;
      arm.rotation.set(q[0], q[3] || 0, q[1]);
      elbow.rotation.set(q[2], 0, 0);
      keloGroup.updateMatrixWorld(true);
      const h = weldRig.hand[side] || (weldRig.hand[side] = new THREE.Vector3());
      h.userData = 'palm';
      palm(h);
    }

// An arm nothing is asked of eases back down from where it was (it does not drop in one frame)
function weldArmEase(side, dt) {
      // (a hand holding something brings it to where he carries it, and it does not drop with the arm)
      if (weldRig.held.some(x => x.side === side) || (side === 'right' && weldGunInHand())) { weldCarryArm(side, dt); return; }
      const q = weldRig.ik[side];
      weldRig.hand[side] = null;
      if (!q) return;
      const k = Math.exp(-5 * dt);
      q[0] *= k; q[1] *= k; q[2] *= k; if (q.length > 3) q[3] *= k;
      if (Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2]) < 0.02) { weldRig.ik[side] = null; return; }
      (side === 'right' ? keloRightArm : keloLeftArm).rotation.set(q[0], q[3] || 0, q[1]);
      (side === 'right' ? keloRightElbow : keloLeftElbow).rotation.set(q[2], 0, 0);
    }

// The seam point at u (0..1): the piece's own seam (weldRig.seam), or the test plates' joint
function weldSeamAt(u, out = new THREE.Vector3()) {
      if (weldRig.seam) return weldRig.seam(u, out);
      const J = WELD_JOINT;
      return weldLocal(J.x0 + (J.x1 - J.x0) * u, J.y, J.z, out);
    }

function poseKeloForWelding(t) {
      if (typeof poseKeloAtWorkBench === 'function') poseKeloAtWorkBench(t);
      weldRig.turnWant = null;
      // (js/scene.js puts a torch in his fist whenever his step has the word "welding" in it: not while he fetches the
      // welding hood or gloves, live he had one in his hand all the way from the Storehouse)
      if (!weldRig.active && keloWeldTorchGroup && keloWeldTorchGroup.visible && (state.isWalking || (typeof carriedObject !== 'undefined' && carriedObject) || (typeof keloHand !== 'undefined' && (keloHand.up || keloHand.down)))) keloWeldTorchGroup.visible = false;
      if (!weldRig.active || !keloBody) return;
      // Nothing else is welding while he sets up: no stray arc, sparks or torch from the old routine
      if (typeof weldingSparks !== 'undefined' && weldingSparks) weldingSparks.visible = false;
      if (typeof forgeArcLight !== 'undefined' && forgeArcLight) forgeArcLight.intensity = 0;
      if (keloWeldTorchGroup) keloWeldTorchGroup.visible = weldRig.holdingGun;
      if (keloDrillToolGroup) keloDrillToolGroup.visible = false;
      const dt = Math.min(0.1, typeof keloAnim !== 'undefined' && keloAnim.dt > 0 ? keloAnim.dt : 1 / 60);
      if (state.isWalking) {
        weldWristFrame(dt); if (weldRod.at === 'hand') keloLeftHand.userData.grip = 0.95;
        // (he straightens up as he goes: bent 0.8 rad over the floor pallet, he arrived at the table still that far down)
        weldRig.lean += (0.08 - weldRig.lean) * Math.min(1, 4 * dt);
        // Something in his right hand is carried steady in front of his chest while he walks (not swung)
        if (weldRig.held.some(h => h.side === 'left')) { keloLeftHand.userData.grip = 0.9; weldCarryArm('left', dt); }
        else { weldRig.hand.left = null; weldRig.ik.left = null; }
        if (weldRig.held.some(h => h.side === 'right') || weldGunInHand()) {
          keloRightHand.userData.grip = 0.8;
          weldCarryArm('right', dt);
          return;
        }
        weldRig.hand.right = null;
        weldRig.ik.right = null;
        if (!weldRig.holdingGun && !weldRig.held.length) { keloRightArm.rotation.set(0, 0, 0); keloRightElbow.rotation.set(0, 0, 0); }
        return;
      }
      // Standing: start from rest so the old weld pose doesn't leak in
      KELO_JOINTS.forEach(([, get]) => get().rotation.set(0, 0, 0));
      keloBody.position.set(0, KELO_HIP_Y, 0);
      keloLeftHand.userData.grip = keloRightHand.userData.grip = KELO_REST_GRIP;
      const pose = weldRig.pose;
      keloAnim.mode = pose ? 'other' : 'idle';
      keloAnim.rate = 1;
      const face = weldRig.face !== null ? weldRig.face : state.botRotY;
      keloGroup.rotation.set(0, face, 0);
      const gy = state.botAltitudeY;
      keloGroup.position.set(state.botPos.x, gy, state.botPos.z);
      if (!pose || pose.kind !== 'weld') weldWristFrame(dt);
      // (up again out of a seam he ducked down to)
      if (weldRig.duck > 0.005 && (!pose || pose.kind !== 'weld')) { weldRig.duck *= Math.exp(-5 * dt); if (!pose || pose.kind === 'look' || pose.kind === 'reach' && pose.target) { keloSquat(weldRig.duck); keloGroup.position.y = gy - weldRig.duck; } } else if (!pose || pose.kind !== 'weld') weldRig.duck = 0;
      if (weldRod.at === 'hand') keloLeftHand.userData.grip = 0.95;
      if (!pose) { weldArmEase('right', dt); weldArmEase('left', dt); return; }
      if (pose.kind === 'reach') {
        let target, left = null;
        try {
          target = pose.target(new THREE.Vector3());
          if (pose.left) left = pose.left(new THREE.Vector3());
        } catch (e) { weldRig.pose = null; return; }
        const h = target.y - gy;
        // (low, a piece on the floor pallet: a deep squat, the hips down to about knee height)
        const drop = h < 1.0 ? Math.min(h < 0.75 ? 0.62 : 0.42, (1.0 - h) * 0.75) : 0;
        if (drop > 0) { keloSquat(drop); keloGroup.position.y = gy - drop; }
        // He leans in over the table as far as the point is from him, as he does for the gun (setting a part on
        // the piece 0.6 units out was beyond his straight arm: live, as drawn, up to 47 cm short); eased, not snapped
        const reachOut = Math.hypot(target.x - state.botPos.x, target.z - state.botPos.z);
        // (low down, squatting: bent further in the farther it is, up to 1 rad, which reaches about 0.95 units out at
        // a pallet's deck)
        const leanWant = h < 0.75 ? Math.min(1.0, Math.max(0.6, reachOut - 0.05)) : Math.max(h < 1.2 ? 0.28 : 0.08, Math.min(0.5, (reachOut - 0.42) * 1.1));
        weldRig.lean += (leanWant - weldRig.lean) * Math.min(1, 3 * dt);
        keloBody.rotation.x = weldRig.lean;
        const side = pose.side === 'left' ? 'left' : 'right';
        // (a reach starts from where his palm was drawn last frame: the point it eased from could be one his arm was
        // not at, out of its reach after he turned or walked, and live the set-down began up to 43 cm off his hand)
        if (!pose.started) {
          pose.started = true;
          const dp = weldRig.drawnPalm, drawn = dp && performance.now() - dp.t < 500 && dp[side];
          if (drawn && weldRig.hand[side] && weldRig.hand[side].userData === 'palm') {
            // (kept in his own frame: he turned from the way he walked to face the work since it was drawn, and the
            // hand turns with him. The world point was left inside his chest after the turn, and live the set-down
            // began 22-25 cm off his hand, the arm unable to get there)
            // (and in his torso's frame: he leans in over the work since, and the hand goes with his shoulder; kept
            // in his feet's frame the start point was left 15-20 cm behind his shoulder, live)
            keloGroup.updateMatrixWorld(true);
            const loc = dp.local && dp.local[side], frame = typeof keloBody !== 'undefined' && keloBody ? keloBody : keloGroup;
            weldRig.hand[side].copy(loc ? frame.localToWorld(_weldD.copy(loc)) : drawn); weldFresh[side] = true;
          }
        }
        const hand = side === 'left' ? keloLeftHand : keloRightHand;
        hand.userData.grip = pose.grip !== undefined ? pose.grip : 0.6;
        if (pose.turn) weldRig.turnWant = { [side]: pose.turn };   // (across in front of him)
        pose.err = weldMoveHand(side, target, side === 'left' ? weldLeftPalm : weldRightPalm);
        pose.there = weldHandArrived(side, target);
        if (left) { keloLeftHand.userData.grip = 0.7; pose.errL = weldMoveHand('left', left, weldLeftPalm); }
        else if (side === 'right') weldArmEase('left', dt);
        // Look at what his hand is doing
        const dx = target.x - state.botPos.x, dz = target.z - state.botPos.z;
        const horiz = Math.max(0.2, Math.hypot(dx, dz));
        keloHead.rotation.x = Math.max(-0.3, Math.min(0.55, Math.atan2(gy + 2.0 - drop - target.y, horiz) * 0.7));
        return;
      }
      if (pose.kind === 'glove') { weldGlovePose(pose, dt, gy); return; }
      if (pose.kind === 'hood') { weldHoodPose(pose, dt); return; }
      if (pose.kind === 'crane') {
        // Working the crane's remote in his left hand, his eyes on what hangs on it
        weldArmEase('right', dt); weldArmEase('left', dt);
        keloLeftHand.userData.grip = 0.9;
        const at = typeof weldCrane !== 'undefined' && weldCrane ? weldCrane.hook.getWorldPosition(_weldWant) : null;
        if (at) {
          at.y += (WELD_CRANE.m.armBottom - WELD_CRANE.m.hookUnder - 0.5) * 1.6;   // (the hook's own origin is at the floor, less its drop: up to what hangs on it)
          const dx = at.x - state.botPos.x, dz = at.z - state.botPos.z, yaw = Math.atan2(dx, dz) - face;
          keloHead.rotation.set(Math.max(-0.45, Math.min(0.5, -Math.atan2(at.y - gy - 2.0, Math.max(0.4, Math.hypot(dx, dz))) * 0.7)), Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(yaw), Math.cos(yaw)))), 0);
        }
        return;
      }
      if (pose.kind === 'look') {
        // Bent over the cooling bead, head tilted to see it
        keloBody.rotation.x = 0.22;
        keloHead.rotation.set(0.45, 0.15, -0.12);
        weldArmEase('right', dt); weldArmEase('left', dt);
        keloRightHand.userData.grip = 1;
        return;
      }
      if (pose.kind === 'weld') {
        keloAnim.mode = 'weld';
        keloBody.rotation.x = weldRig.lean;
        keloLeftLeg.rotation.x = -0.15;
        keloLeftKnee.rotation.x = 0.15;
        keloRightLeg.rotation.x = 0.1;
        keloRightHand.userData.grip = 1;
        keloRightHand.rotation.set(0.25, 0, 0);
        // The gun tip sits just above the joint: the wire stick-out and the arc gap
        const gap = (WELD_ARC[weldProcessNowOn()] || WELD_ARC.mig).gap, tipTarget = weldSeamAt(pose.u || 0, new THREE.Vector3());
        // (a seam low down, on the floor pallet: he squats to it, as for a reach there)
        // (one under an overhang: he bends his knees till he can see into it)
        const hT = tipTarget.y - gy, eyeUp = (weldRig.eyeY || tipTarget.y - 0.05) - tipTarget.y, duckBy = weldRig.seam && weldRig.seam.over ? eyeUp - WELD_ARC.under.eye : -1;
        weldRig.duck = Math.max(0, Math.min(0.5, (weldRig.duck || 0) + Math.max(-0.5, Math.min(0.5, duckBy * 2)) * dt));
        const dropW = hT < 0.75 ? Math.min(0.62, (1.0 - hT) * 0.75) : weldRig.duck > 0.01 ? weldRig.duck : 0;
        if (dropW > 0) { keloSquat(dropW); keloGroup.position.y = gy - dropW; }
        // He leans in as far as the seam is from him (and straightens for a near one): the gun needs room
        const dSeam = Math.hypot(tipTarget.x - keloGroup.position.x, tipTarget.z - keloGroup.position.z);
        const back = weldRig.seam && weldRig.seam.over;   // (ducked down he keeps his head back from the work)
        const leanWant = back ? WELD_ARC.under.lean : hT < 0.75 ? Math.min(1.0, Math.max(0.6, dSeam - 0.05)) : WELD_ARC.lean;
        weldRig.lean += (leanWant - weldRig.lean) * Math.min(1, 2 * dt);
        keloBody.rotation.x = weldRig.lean;
        weldWristFrame(dt);
        // (at the arc's length off the pool, along its electrode)
        if (weldTool.node && weldAim.electrode) tipTarget.addScaledVector(weldAim.electrode, weldRig.arc ? gap : gap + 0.02); else tipTarget.y += 0.03;
        const e = weldMoveHand('right', tipTarget, weldTipAt, 'tip');
        pose.err = e;
        // Left hand: holding the piece in place while he tacks it (his hand is the clamp), or steadying on the table
        keloLeftHand.userData.grip = weldRod.at === 'hand' ? 0.95 : weldRig.leftAt ? 0.75 : WELD_FLAT.grip;
        // (at the floor pallet the table is far behind the piece: he steadies on the piece itself, where he held it)
        const leftWant = weldRig.leftAt ? weldRig.leftAt(new THREE.Vector3()) : weldRod.at === 'hand' ? weldRodHand(_weldD2) : weldRig.steadyAt ? _weldD2.copy(weldRig.steadyAt) : weldFreeHand(pose.u || 0, _weldD2);
        pose.errL = weldMoveHand('left', leftWant, weldLeftPalm);
        // Head down to watch the puddle; a quick nod flips the hood down
        const nod = Math.max(0, 1 - Math.abs(weldRig.clock - weldRig.nodAt - 0.1) / 0.15);
        keloHead.rotation.set(0.4 + nod * 0.35, -0.12, 0);
      }
    }

// An arm the rig led until the last frame goes over into what the rest of the game has it do (standing, walking) from
// where it was, no joint faster than his arm carries things, a little faster the longer it takes so it always gets
// there (BUG-181: it was there in one frame, 30 to 46 cm).
const weldLetGoOf = { right: { on: false, t: 0 }, left: { on: false, t: 0 } };
function weldArmLetGo(side, dt) {
      const L = weldLetGoOf[side], dp = weldRig.drawnPalm, q = dp.bent && dp.bent[side];
      if (!L.on) return;
      if (!q || performance.now() - dp.t > 500) { L.on = false; return; }
      const A = (side === 'right' ? keloRightArm : keloLeftArm).rotation, E = (side === 'right' ? keloRightElbow : keloLeftElbow).rotation;
      L.t += dt; const most = (WELD_CARRY_RATE + 4 * L.t * L.t) * dt; let off = 0;
      const go = (was, to) => { const d = to - was; off = Math.max(off, Math.abs(d)); return was + Math.max(-most, Math.min(most, d)); };
      A.set(go(q[0], A.x), go(q[3], A.y), go(q[1], A.z)); E.set(go(q[2], E.x), go(q[4], E.y), go(q[5], E.z));
      if (off <= most) L.on = false;
    }
const weldLettingGo = () => weldLetGoOf.right.on || weldLetGoOf.left.on;

// His arms as drawn: the frame's pose is eased by finishKeloPose (js/animations.js: a spring toward what was
// written, plus a relaxed bend at the elbows), and his body's lean with it, so the angles solved in
// poseKeloForWelding put his drawn hand off where it was going (live: up to 49 cm while reaching, parts taken
// 14-26 cm from his palm). Each arm with a hand target this frame is solved again on the body as drawn, and the
// spring is told where the arm now is, so it carries on from there and does not pull it back.
// (solve false: he walks with empty hands, or the rig has just let go of him: only the easing over)
function weldArmsAsDrawn(dt = 1 / 60, solve = true) {
      const a = typeof keloAnim !== 'undefined' ? keloAnim : null;
      keloGroup.updateMatrixWorld(true);
      const dp = weldRig.drawnPalm || (weldRig.drawnPalm = { right: new THREE.Vector3(), left: new THREE.Vector3() });
      for (const side of ['right', 'left']) {
        // (where his palm is drawn this frame: the next reach starts from it)
        const handObj = side === 'left' ? (typeof keloLeftHand !== 'undefined' ? keloLeftHand : null) : keloRightHand;
        const recordPalm = () => {
          if (!handObj) return;
          weldPalmWorld(dp[side], handObj); dp.t = performance.now();
          const loc = dp.local || (dp.local = { right: new THREE.Vector3(), left: new THREE.Vector3() });
          (typeof keloBody !== 'undefined' && keloBody ? keloBody : keloGroup).worldToLocal(loc[side].copy(dp[side]));
          const A = side === 'right' ? keloRightArm : keloLeftArm, E = side === 'right' ? keloRightElbow : keloLeftElbow;
          (dp.bent || (dp.bent = {}))[side] = [A.rotation.x, A.rotation.z, E.rotation.x, A.rotation.y, E.rotation.y, E.rotation.z];
        };
        const h = weldRig.hand[side];
        if (!solve || !h || !weldRig.ik[side]) { weldArmLetGo(side, dt); recordPalm(); continue; }
        weldLetGoOf[side].on = true; weldLetGoOf[side].t = 0;
        const endFn = h.userData === 'tip' && typeof keloWeldTipGlow !== 'undefined' && keloWeldTipGlow ? v => { weldTurned('right'); return keloWeldTipGlow.getWorldPosition(v); } : side === 'left' ? weldLeftPalm : weldRightPalm;
        if (weldFresh[side]) { // (its first frame: the hand stays where it was on him; his body as posed stood upright already while the drawn one still squatted, live 35 cm)
          weldFresh[side] = false;
          if (h.userData === 'palm' && dp.local && performance.now() - dp.t < 500) (typeof keloBody !== 'undefined' && keloBody ? keloBody : keloGroup).localToWorld(h.copy(dp.local[side]));
          else if (h.userData === 'tip') { weldArmFromDrawn(side); keloGroup.updateMatrixWorld(true); endFn(h); }
        }
        // (an arm carrying something keeps its joint angles; one reaching is solved to its point)
        if (weldRig.carrying && weldRig.carrying[side]) weldCarryDraw(side, endFn);
        else if (weldSolveArm(side, h, endFn) > 0.3) endFn(h);
        // (the point he is reaching along never runs on ahead of his arm: bending down to a piece on the floor pallet, or
        // up again, the hand waits for his body as it is drawn, instead of the point going out of reach, live up to 38 cm)
        recordPalm();
        if (!a || !a.base) continue;
        const k = side === 'right' ? 'r' : 'l';
        for (const [j, o] of [['Arm', side === 'right' ? keloRightArm : keloLeftArm], ['Elbow', side === 'right' ? keloRightElbow : keloLeftElbow]]) {
          for (const ax of ['x', 'y', 'z']) { const ch = k + j + ax.toUpperCase(); a.base[ch] = o.rotation[ax]; if (a.vel) a.vel[ch] = 0; }
        }
      }
    }

// A heavy flat part waiting on the floor for the crane lies where he stands at the cylinder and at the hood (the crane reaches no other place): he steps
// up onto it, as one does onto a plate 7 cm thick, he does not stand with his feet in it (BUG-293). Higher than a step (js/solid.js) it keeps him out anyway
const weldStep = { h: 0, want: 0, x: 1e9, z: 1e9, t: 0, y: null }, WELD_STEP_MOST = 0.36;
function weldUnderfoot(x, z, floor) {
      const parts = typeof benchWorkpiece !== 'undefined' && benchWorkpiece && benchWorkpiece.userData.onPallet && benchWorkpiece.userData.weldParts; let h = 0; if (!parts) return 0;
      for (const m of parts) { if (!m.visible) continue; const b = _weldBox.setFromObject(m), r = 0.12; if (b.min.y - floor < 0.12 + h && x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r) h = Math.max(h, b.max.y - floor); }
      return h > WELD_STEP_MOST ? 0 : h;
    }
function weldStepUp(dt) {
      if (typeof keloGroup === 'undefined' || !keloGroup || !weldStudio) return; const S = weldStep, p = keloGroup.position;
      if (Math.abs(p.x - WELD_STUDIO.x) > 6 || Math.abs(p.z - WELD_STUDIO.z) > 6) { S.h = S.want = 0; S.y = null; return; }
      S.t -= dt; if (S.t <= 0) { S.t = 0.15; S.want = p.y - S.h - weldStudio.gy > 1 || p.y - weldStudio.gy < -0.5 ? 0 : weldUnderfoot(p.x, p.z, weldStudio.gy); }
      const was = S.h, by = S.want - was, most = 0.9 * dt; S.h = Math.abs(by) <= most ? S.want : was + Math.sign(by) * most;
      if (S.y !== null && Math.abs(p.y - S.y) < 1e-6) p.y += S.h - was; else p.y += S.h;   // (his height is written anew every frame; if once it was not, only what changed)
      S.y = p.y; if (S.h > 0) keloGroup.updateMatrixWorld(true);
    }

// --- Every frame, after his pose is final (from updateWeldingStudio): hand-held things, cables, the arc ---
let weldLastT = null;
function updateWeldingRigAfterPose(t) {
      if (!weldRig.built) return false;
      const dt = weldLastT === null ? 1 / 60 : Math.max(0, Math.min(0.1, t - weldLastT));
      weldLastT = t;
      weldRig.clock += dt;
      weldStepUp(dt); if (typeof weldArcSeeFrame === 'function') weldArcSeeFrame(dt);
      const P = weldRig.parts;
      // (also while he walks with a part in his right hand: the walk clip and the spring move that arm after it was
      // posed, and the set-down started from a palm recorded before the walk, behind his body, up to 25 cm off live)
      if (weldRig.active) weldArmsAsDrawn(dt, !state.isWalking || weldRig.held.length > 0 || weldGunInHand());
      else if (weldLettingGo()) weldArmsAsDrawn(dt, false);
      if (weldRig.active) { weldTurned('right'); weldTurned('left'); }
      if (weldRig.active && keloRightHand && typeof weldForesDrawn === 'function') weldForesDrawn();
      // Something in his hand follows his palm
      if (weldRig.inHand && keloRightHand) {
        keloGroup.updateMatrixWorld(true);
        weldPalmWorld(weldRig.inHand.position, keloRightHand);
        if (weldRig.inHand === P.regulator) weldRig.inHand.rotation.set(0, keloGroup.rotation.y, 0);
        if (weldRig.inHand === P.gun) weldGunCarried(P.gun, dt);
      }
      if (weldRig.held.length) { keloGroup.updateMatrixWorld(true); weldHeldFollow(); }
      if (weldRig.active && keloHead) weldRig.eyeY = keloHead.localToWorld(_weldD.set(0, 0.3, 0.1)).y;   // (as drawn)
      weldRodFrame(dt); weldEasesFrame(dt);
      if (weldRig.holdingGun && weldTool.node) { weldTool.node.updateWorldMatrix(true, false); weldTool.drawn.copy(weldTool.node.matrixWorld); }
      weldGlovesFrame(dt); weldSleevesFill();
      Object.values(weldRig.cables).forEach(c => { try { updateWeldCable(c); } catch (e) { c.a = c.b = null; c.mesh.visible = false; } });
      weldHoodFrame(dt);   // (the hood: on its way, up, or down for the arc; js/weldhood.js)
      // Wire door, valve wheel, gauges
      if (weldStudio.door) weldStudio.door.rotation.y += ((weldRig.doorOpen ? -1.5 : 0) - weldStudio.door.rotation.y) * (1 - Math.exp(-6 * dt));
      if (P.cylinder && weldRig.valveTurning) P.cylinder.userData.wheel.rotation.y += weldRig.valveTurning * dt * 4;
      const s = state.weldSetup || {};
      const gaugeWant = s.valveOpen && s.regulator ? 1 : 0;
      weldRig.gaugeShown += (gaugeWant - weldRig.gaugeShown) * (1 - Math.exp(-3 * dt));
      weldRig.flowShown += ((s.valveOpen ? (s.flow || 0) : 0) - weldRig.flowShown) * (1 - Math.exp(-3 * dt));
      if (P.regulator.userData.needle) {
        P.regulator.userData.needle.rotation.x = 1.2 - 2.3 * weldRig.gaugeShown;
        P.regulator.userData.ball.position.y = 0.04 + 0.1 * Math.min(1, weldRig.flowShown / 40) * (weldRig.arc ? 1 : 0.92);
      }
      updateWeldArc(dt);
      weldLensFrame(dt);
      updateWeldBead();
      weldHotFrame(dt);
      return weldRig.active;
    }

// His other hand with nothing to hold: flat on the table beside the work, all of it on the steel (his palm lay over the table's front edge, and hung open in the
// air to anyone looking from the side, BUG-333). It stays there for the whole seam: the first place right of the work with nothing on it
const WELD_REST_HAND = { z: 0.585, half: [0.075, 0.085], from: 0.14, to: 0.42 };
function weldFreeHand(u, out) {
      const S = weldRig.seam || weldSeamAt, H = WELD_REST_HAND, was = weldRig.restHand;
      if (!was || was.seam !== S) {
        const p = weldSeamAt(0, new THREE.Vector3()), q = weldSeamAt(1, new THREE.Vector3()), top = weldLocal(0, WELD_TOP, 0, new THREE.Vector3()).y, boxes = [], b = new THREE.Box3();
        const things = [...(weldRig.work && weldRig.work.parts || []), weldRig.parts.can, weldRig.parts.grinder].filter(o => o && o.visible);
        things.forEach(o => { b.setFromObject(o); if (b.min.y < top + 0.10 && b.max.y > top) boxes.push([b.min.x - WELD_STUDIO.x, b.max.x - WELD_STUDIO.x, b.min.z - WELD_STUDIO.z, b.max.z - WELD_STUDIO.z]); });
        const x0 = Math.min(H.to, Math.max(p.x, q.x) - WELD_STUDIO.x + H.from), free = (x, z) => !boxes.some(B => x + H.half[0] > B[0] && x - H.half[0] < B[1] && z + H.half[1] > B[2] && z - H.half[1] < B[3]);
        let at = null; for (const z of [H.z, 0.61]) { for (let x = x0; x <= H.to + 1e-6 && !at; x += 0.02) if (free(x, z)) at = { x, z }; if (at) break; }
        weldRig.restHand = { seam: S, at: at || { x: x0, z: 0.62 } };
      }
      const at = weldRig.restHand.at; return weldLocal(at.x, WELD_TOP + WELD_FLAT.high, at.z, out);
    }
// (weldRig.loose: { at, kind, floor } a torch lit elsewhere, js/scene.js: the same arc, one place for it all)
const WELD_FUME_MOUTH = { x: 0, y: 3.05, z: -0.19 };   // (studio-local: the middle of the bell's mouth, tools/blender/workshop/weld_extractor.py extractor_mouth)
function updateWeldArc(dt) {
      const own = weldRig.arc && weldRig.holdingGun && keloWeldTipGlow, loose = !own && weldRig.loose, sparks = weldRig.sparks, tableY = weldLocal(0, WELD_TOP, 0).y;
      weldRig.loose = null;
      if (own || loose) {
        const kind = own ? weldProcessNowOn() : loose.kind || 'mig', K = WELD_ARC[kind], d = _weldD2.set(1, 0, 0), out = _weldD, pool = own ? weldSeamAt(weldRig.pose && weldRig.pose.kind === 'weld' ? weldRig.pose.u : 0, _weldV2) : _weldV2.copy(loose.at);
        keloWeldTipGlow.getWorldPosition(_weldV); if (loose) { if (loose.on) _weldV.copy(loose.tip); else { pool.y -= K.gap; if (loose.at !== _weldV) _weldV.copy(loose.at); } }
        if (own) weldSeamDir(weldRig.pose && weldRig.pose.u || 0, d, out); else out.set(0, 0, 1);
        weldRig.arcAt.copy(pool);
        weldArcTable(...(own ? weldRig.away ? weldRig.away.table : [WELD_STUDIO.x - 1.2, WELD_STUDIO.x + 1.2, WELD_STUDIO.z - 0.7, WELD_STUDIO.z + 0.7, tableY] : [0, 0, 0, 0, -99]));
        weldArcShow(pool, _weldV, kind, own ? d : null, dt, Boolean(own && weldRig.seam && weldRig.seam.over));
        weldSparksThrow(sparks, K.sparks, dt, p => {
          const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 2.2; p.x = pool.x; p.y = pool.y + 0.004; p.z = pool.z;
          p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = 0.8 + Math.random() * 2.4; p.max = 0.30 + Math.random() * 0.65;   // (long enough to come down and hop on the table)
        });
        // Spatter now and then: a droplet that lands and sticks near the bead
        if (own && Math.random() < dt * K.spatter && weldRig.spatter.dots.length < weldRig.spatter.MAXS) {
          const a = Math.random() * Math.PI * 2, r = 0.02 + Math.random() * 0.06;
          // (on the plates, or past the piece down on the table)
          const far = weldRig.seam ? 0.20 : 0, low = weldRig.seam ? tableY : pool.y; if (!weldRig.seam || !(weldRig.work && weldRig.work.pallet)) weldRig.spatter.dots.push({ x: pool.x + Math.cos(a) * (r + far), y: low + 0.0006, z: pool.z + Math.abs(Math.sin(a)) * (r + far * 0.6) * 0.7, r: 0.0010 + Math.random() * 0.0014, born: weldRig.clock });
        }
        // A little smoke curls up toward the extractor hood (none from TIG)
        // (one after the other at an even pace: one thin plume, not a puff here and there)
        weldRig.smokeDue = Math.min(1.5, (weldRig.smokeDue || 0) + dt * K.smoke * (0.85 + 0.3 * Math.random()));
        if (weldRig.smokeDue >= 1) {
          weldRig.smokeDue--;
          const f = weldRig.fumes.find(s => s.userData.life >= 1);
          if (f) { f.userData.loose = Boolean(loose); f.userData.life = 0; f.position.copy(pool); f.position.y += 0.03; f.visible = true; f.userData.vx = (Math.random() - 0.5) * 0.02; }
        }
      } else if (weldRig.active) {
        // Grinding: a stream of sparks thrown off the disc, away from his face: along his facing, spread a little
        if (weldRig.grinding && weldRig.grindAt) {
          const g = weldRig.grindAt, yaw = keloGroup.rotation.y;
          weldSparksThrow(sparks, 260, dt, p => {
            const a = yaw + (Math.random() - 0.5) * 0.7, sp = 2.4 + Math.random() * 3.2; p.x = g.x; p.y = g.y + 0.01; p.z = g.z;
            p.vx = Math.sin(a) * sp; p.vz = Math.cos(a) * sp; p.vy = 0.3 + Math.random() * 1.2; p.max = 0.18 + Math.random() * 0.35;
          });
        }
        if (typeof forgeArcLight !== 'undefined' && forgeArcLight) forgeArcLight.intensity = 0;
      }
      const jet = weldRig.jet && weldRig.jet.on ? weldRig.jet : null;
      if (jet) { jet.on = false; weldRig.sparkFloor = jet.floor; weldSparksThrow(sparks, jet.rate, dt, p => { const a = Math.random() * Math.PI * 2, sp = jet.out * (0.3 + Math.random()); p.x = jet.at.x; p.y = jet.at.y; p.z = jet.at.z; p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = jet.up * (0.4 + Math.random()); p.max = jet.life * (0.5 + Math.random()); }); }
      else if (own || weldRig.active) weldRig.sparkFloor = null; else if (loose) weldRig.sparkFloor = loose.floor;   // (kept till they are all out: they fell through the hall's floor the moment his arc went out)
      weldArcRest(dt);
      weldSparksFrame(sparks, dt, weldRig.away ? weldRig.away.under : (x, z) => (Math.abs(x - WELD_STUDIO.x) < 1.2 && Math.abs(z - WELD_STUDIO.z) < 0.7 ? tableY : Number.isFinite(weldRig.sparkFloor) ? weldRig.sparkFloor : weldStudio.gy + 0.06));
      weldRig.fumes.forEach(f => {
        if (f.userData.life >= 1) { f.visible = false; return; }
        // (up off the pool, then faster and faster into the mouth of the extractor over the table)
        const L = f.userData.life += dt / 2.2, m = weldLocal(WELD_FUME_MOUTH.x, WELD_FUME_MOUTH.y, WELD_FUME_MOUTH.z, _weldV).sub(f.position), far = m.length(), go = (0.45 + 0.9 * L) * dt, k = Math.min(1, L * 1.6);
        if (far < 0.12 && !f.userData.loose) { f.userData.life = 1; f.visible = false; return; }
        if (f.userData.loose) f.position.y += go; else { m.multiplyScalar(k * go / far); f.position.add(m); f.position.y += (1 - k) * go; } f.position.x += f.userData.vx * (1 - k) * dt + Math.sin(L * 9 + f.userData.vx * 200) * 0.05 * dt;
        f.scale.set(0.05 + Math.min(L, 0.6) * 0.24, 0.16 + Math.min(L, 0.6) * 0.26, 1);
        f.material.opacity = 0.26 * Math.sin(Math.PI * Math.min(1, L)); f.material.color.setScalar(2.2 - 1.2 * L);   // (lit by the arc it comes from, or it is grey before a grey wall)
      });
    }

// What he knows and has for welding, for the AI's picture of his life
function weldingSummaryForAI() {
      const plan = weldPlanFor(null);
      if (!jobKnown(plan.key)) return `${plan.info.title}: not learned yet`;
      const miss = missingForJob(plan.key);
      const s = weldSetupState();
      return `${plan.info.title}: ${miss.length ? 'still need ' + miss.map(m => m.ask.toLowerCase()).join(', ') : 'have everything'}; hoses ${s.hoses.gas && s.hoses.gun && s.hoses.clamp ? 'all connected' : 'not all connected'}; ${s.welds || 0} welds done`;
    }

// --- Item models for the welding things (built in metres; the counter and shelves scale them) ---------
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift(
  [/shielding gas|gas cylinder|argon|\bco2\b.*cylinder|tri-?mix/, lower => {
    const m = buildWeldCylinderModel(lower);
    m.scale.setScalar(0.62);
    const g = new THREE.Group();
    g.add(m);
    return realSize(g);
  }],
  [/welding wire|mig wire|er70s-6|er4043.*wire|er308l?.*wire/, lower => {
    const g = new THREE.Group();
    const s = buildWeldSpoolModel(lower);
    s.rotation.z = Math.PI / 2;
    s.position.y = 0.1;
    s.scale.setScalar(0.9);
    g.add(s);
    return realSize(g);
  }],
  [/welding (hood|helmet|mask)|auto-?darkening/, () => {
    const g = new THREE.Group();
    const h = buildWeldHoodModel();
    h.position.y = 0.44;
    g.add(h);
    return realSize(g);
  }],
  [/welding (gloves|gauntlets)|welder'?s gloves/, () => realSize(buildWeldGlovesModel())],
  [/tungsten|filler rods?|tig rods?|electrodes?|welding rods?/, lower => {
    const g = new THREE.Group();
    const tube = /tungsten/.test(lower);
    const box = weldMesh(new THREE.BoxGeometry(tube ? 0.05 : 0.12, 0.04, tube ? 0.2 : 0.36), weldMat(tube ? 0x2563eb : /stick|e\d{4}|electrode/.test(lower) ? 0xb91c1c : 0x0f766e, 0.6), g, 0, 0.02, 0);
    box.castShadow = true;
    for (let i = 0; i < 5; i++) weldMesh(new THREE.CylinderGeometry(0.003, 0.003, tube ? 0.17 : 0.45, 5), weldMat(tube ? 0x9ca3af : 0xa3a3a3, 0.4, 0.8), g, -0.03 + i * 0.015, 0.05, 0.02, Math.PI / 2, 0, 0);
    return realSize(g);
  }]
);

window.addEventListener('DOMContentLoaded', () => {
  // A reload mid-weld: he took the hood and gloves off, and the arc stopped
  setTimeout(() => {
    const s = weldSetupState();
    if (s.awayWas) { Object.assign(s, s.awayWas); delete s.awayWas; }   // (a reload in the middle of a weld at the farm)
    if (s.hoodAt === 'head') s.hoodAt = 'cart';
    if (s.glovesAt === 'hands') s.glovesAt = 'cart';
    syncWeldRig();
  }, 1200);
});
