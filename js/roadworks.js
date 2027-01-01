// Kelo-bot-1 — js/roadworks.js
// Loaded after plantmodels.js. Building a real road (and, later, the runway) the way a road crew does:
//   research at NetNode -> one parts list to his human for the machines, tools and materials (js/bom.js
//   style list card in the Post tab: send all, send some, copy) -> survey and stake out -> clear and grub
//   (bulldozer) -> rough grade (motor grader) -> drainage (excavator, a culvert, concrete headwalls from
//   his own batch plant) -> compact the subgrade (single-drum vibratory roller) -> aggregate base (bulk
//   gravel delivered to his stockpile, hauled out in his dump truck, spread by the grader) -> compact the
//   base -> prime coat (asphalt distributor) -> pave (hot mix from his own plant, hauled in the dump
//   truck, laid by the asphalt paver) -> finish rolling (tandem roller) -> curing -> line marking (line
//   striper, traffic paint and glass beads).
// Every road is one task on his agenda (js/agenda.js): it keeps its step through interruptions and
// reloads, waits on deliveries, plant output, fuel and the weather, and resumes. Materials are a real
// ledger (state.roadworks.stock) that each step uses up; the machines are vehicles with fuel and
// know-how (js/knowhow.js), parked by the plant.
// The runway job (bottom of this file) uses the same machinery on RUNWAY_FIELD (another branch adds it);
// it does nothing until that exists.

const RW_UNITS_PER_M = 1.6;                  // world units a metre (js/agent.js town scale)
const RW_LANE_UNITS = 5.6;                   // a 3.5 m lane
const RW_MAX_UNITS = 36;                     // one road task is at most about 22 m
const RW_BASE_DEPTH_M = 0.15, RW_BASE_T_PER_M3 = 2.2, RW_BASE_LOAD_T = 15;
const RW_HMA_DEPTH_M = 0.05, RW_HMA_T_PER_M3 = 2.4;
const RW_PRIME_L_PER_M2 = 0.9;
const RW_PAINT_L_PER_M = 0.04;               // a 100 mm line at about 0.4 mm wet film
const RW_CURE_MS = 2 * (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000) / 24;   // 2 world hours
let rwTimeScale = 1;                         // tests shorten the waits

// --- The machines and tools (requestable, each with its own know-how) -------------------------------------
// kind 'vehicle' is driven (js/vehicles.js VEHICLE_TYPES below), 'tool' is pushed or carried.
const RW_GEAR = {
  survey: { ask: 'A survey kit: total station, tripod and prism pole', re: /total station|survey(ing)? kit/i, kind: 'tool', wiki: 'Total station',
    how: 'Set the tripod over a known point, level it, sight the prism on the pole and read off distance and angle; stake each offset.', skill: ['surveying', 'surveying and staking out'] },
  dozer: { ask: 'A crawler bulldozer with a six-way blade', re: /bull ?dozer|crawler dozer/i, kind: 'vehicle', wiki: 'Bulldozer', fuel: 'diesel',
    how: 'Lower the blade to just below the topsoil, walk it forward in low gear, and push the spoil off to the side in overlapping passes.', skill: ['bulldozer', 'driving the bulldozer'] },
  grader: { ask: 'A motor grader with a 14 ft moldboard', re: /motor grader|road grader/i, kind: 'vehicle', wiki: 'Grader', fuel: 'diesel',
    how: 'Angle the moldboard, set the cutting edge to the grade stakes, and make long slow passes, crowning the road so water runs off.', skill: ['grader', 'driving the motor grader'] },
  soilroller: { ask: 'A single-drum vibratory soil compactor', re: /single.?drum|soil compactor|vibratory soil/i, kind: 'vehicle', wiki: 'Road roller', fuel: 'diesel',
    how: 'Vibration on, overlap each pass by a third of the drum, and keep rolling until it stops leaving a mark.', skill: ['soilroller', 'driving the soil compactor'] },
  tandemroller: { ask: 'A tandem vibratory asphalt roller', re: /tandem (vibratory )?(asphalt )?roller/i, kind: 'vehicle', wiki: 'Road roller', fuel: 'diesel',
    how: 'Roll hot asphalt right behind the paver, drive wheel first, water on the drums so nothing sticks; finish with static passes.', skill: ['tandemroller', 'driving the tandem roller'] },
  paver: { ask: 'A tracked asphalt paver with a heated screed', re: /asphalt paver|paving machine|road paver/i, kind: 'vehicle', wiki: 'Paver (vehicle)', fuel: 'diesel',
    how: 'Tip the hot mix into the hopper, keep the augers full, and crawl at a steady speed so the heated screed lays an even mat.', skill: ['paver', 'running the asphalt paver'] },
  distributor: { ask: 'An asphalt distributor (emulsion sprayer cart)', re: /asphalt distributor|emulsion sprayer|tack (coat )?sprayer/i, kind: 'tool', wiki: 'Prime coat',
    how: 'Heat the emulsion, open the spray bar at a walking pace, and lay an even film; let it break to black before paving.', skill: ['distributor', 'spraying prime and tack coat'] },
  striper: { ask: 'A walk-behind line striper (airless)', re: /line striper|striping machine|line marking machine/i, kind: 'tool', wiki: 'Road surface marking',
    how: 'Snap a string line, set the gun to a 100 mm line, walk at a steady pace and drop glass beads into the wet paint.', skill: ['striper', 'line marking'] },
  truck: { ask: 'A dump truck', re: /dump ?truck/i, kind: 'vehicle', existing: true },
  excavator: { ask: 'An excavator', re: /excavator|digger|backhoe/i, kind: 'vehicle', existing: true }
};
// What each step of the job takes (gear keys; truck and excavator are the ones he may already have)
const RW_STEP_GEAR = { survey: ['survey'], clear: ['dozer'], grade: ['grader'], drain: ['excavator'], subgrade: ['soilroller'], base: ['truck', 'grader'],
  compactbase: ['soilroller'], prime: ['distributor'], pave: ['truck', 'paver'], roll: ['tandemroller'], cure: [], stripe: ['striper'], lights: ['truck'] };

// --- The materials: a ledger in state.roadworks.stock, used up as he works ---------------------------
// per: how much one delivered unit holds. need(job) is worked out from the road's real size.
const RW_SUPPLIES = {
  stakes: { label: 'grade stakes', ask: 'A bundle of 100 wooden grade stakes and lath', re: /grade stakes|stakes and lath/i, unit: 'stakes', per: 100,
    need: j => Math.ceil(j.lenM / 7.5 + 1) * 2 + 2 },
  markpaint: { label: 'marking paint', ask: 'A case of 12 cans of inverted marking paint', re: /marking paint/i, unit: 'cans', per: 12, need: j => Math.max(2, Math.ceil(j.lenM / 15)) },
  culvert: { label: 'culvert pipe', ask: 'A corrugated HDPE culvert pipe, 450 mm × 6 m', re: /culvert/i, unit: 'pipes', per: 1, need: j => (j.runway ? Math.ceil(j.lenM / 400) : 1) },
  base: { label: 'crushed aggregate base', ask: 'A dump-truck load of crushed aggregate base course, 3/4 in. minus (15 t)', re: /crushed (aggregate )?base|road base|base course/i, unit: 't', per: RW_BASE_LOAD_T,
    need: j => Math.ceil(j.areaM2 * RW_BASE_DEPTH_M * RW_BASE_T_PER_M3) },
  prime: { label: 'asphalt prime emulsion', ask: 'A 205 L drum of asphalt prime emulsion (MS-2 / SS-1h)', re: /prime emulsion|asphalt emulsion|tack coat emulsion/i, unit: 'L', per: 205,
    need: j => Math.ceil(j.areaM2 * RW_PRIME_L_PER_M2) },
  paintyellow: { label: 'yellow traffic paint', ask: 'A 5 gal pail of yellow traffic paint', re: /yellow traffic paint/i, unit: 'L', per: 19, need: j => (j.runway ? 0 : Math.ceil(j.lenM * RW_PAINT_L_PER_M * 0.5 + 1)) },
  paintwhite: { label: 'white traffic paint', ask: 'A 5 gal pail of white traffic paint', re: /white traffic paint/i, unit: 'L', per: 19, need: j => (j.runway ? Math.ceil(j.areaM2 * 0.012) : 0) },
  rwycoarse: { label: 'runway-mix coarse aggregate', ask: 'A 30 t load of runway-mix coarse aggregate', re: /runway-mix coarse/i, unit: 't', per: 30, need: j => (j.runway ? Math.ceil(rwHma(j) * (1 - RW_BINDER) * 0.6) : 0) },
  rwyfine: { label: 'runway-mix fine aggregate', ask: 'A 30 t load of runway-mix fine aggregate (crusher dust)', re: /runway-mix fine/i, unit: 't', per: 30, need: j => (j.runway ? Math.ceil(rwHma(j) * (1 - RW_BINDER) * 0.4) : 0) },
  rwybinder: { label: 'polymer-modified runway binder', ask: 'A 30 t tanker of polymer-modified runway binder', re: /polymer-modified runway binder/i, unit: 't', per: 30, need: j => (j.runway ? Math.ceil(rwHma(j) * RW_BINDER) : 0) },
  edgelight: { label: 'runway edge lights', ask: 'An elevated LED runway edge light (white)', re: /runway edge light/i, unit: 'lights', per: 1, need: j => (j.runway ? 2 * (Math.ceil(j.lenM / 60) + 1) : 0) },
  thrlight: { label: 'threshold and end lights', ask: 'A runway threshold and end light (green / red)', re: /threshold and end light/i, unit: 'lights', per: 1, need: j => (j.runway ? 16 : 0) },
  rwysign: { label: 'runway signs', ask: 'A lighted runway designation sign', re: /runway designation sign/i, unit: 'signs', per: 1, need: j => (j.runway ? 2 : 0) },
  windsock: { label: 'windsock', ask: 'A lit windsock on an 18 ft mast', re: /windsock/i, unit: '', per: 1, need: j => (j.runway ? 1 : 0) },
  beads: { label: 'glass beads', ask: 'A 50 lb bag of reflective glass beads', re: /glass beads/i, unit: 'kg', per: 22.7, need: j => Math.ceil((j.runway ? j.areaM2 * 0.002 : j.lenM * 0.025) + 1) }
};
const RW_STEP_SUPPLY = { survey: ['stakes', 'markpaint'], drain: ['culvert'], base: ['base'], prime: ['prime'], pave: ['rwycoarse', 'rwyfine', 'rwybinder'], stripe: ['paintyellow', 'paintwhite', 'beads'], lights: ['edgelight', 'thrlight', 'rwysign', 'windsock'] };
const RW_BINDER = 0.055;
function rwHma(j) { return j.areaM2 * RW_HMA_DEPTH_M * 2 * RW_HMA_T_PER_M3; }   // a runway: two 50 mm lifts

function rwState() {
      if (!state.roadworks || typeof state.roadworks !== 'object' || Array.isArray(state.roadworks)) state.roadworks = {};
      const r = state.roadworks;
      if (!r.stock || typeof r.stock !== 'object') r.stock = {};
      if (!r.used || typeof r.used !== 'object') r.used = {};
      return r;
    }
function rwStock(key) { return Number(rwState().stock[key]) || 0; }
function rwUse(key, amount) {
      const r = rwState();
      const take = Math.min(rwStock(key), amount);
      r.stock[key] = Math.round((rwStock(key) - take) * 100) / 100;
      r.used[key] = Math.round(((Number(r.used[key]) || 0) + take) * 100) / 100;
      return take;
    }
function rwFmt(key, v) { const s = RW_SUPPLIES[key]; const n = Math.round(v * 10) / 10; return `${n.toLocaleString()} ${s ? s.unit : ''}`.trim(); }
function rwPlain(s) { return String(s || '').replace(/^(an?|some|the)\s+/i, '').toLowerCase(); }

// A supply that arrived as an ordinary item (a gift, a single request) goes into the ledger
function rwAbsorbSupplies() {
      let got = false;
      Object.entries(RW_SUPPLIES).forEach(([key, s]) => {
        const lists = [state.belongings, state.toolInventory];
        lists.forEach(list => {
          if (!Array.isArray(list)) return;
          for (let i = list.length - 1; i >= 0; i--) {
            const n = typeof list[i] === 'string' ? list[i] : list[i] && list[i].name;
            if (!n || !s.re.test(n)) continue;
            // The quarry's own box of blasting explosives (js/quarry.js) stays in its locked box for the quarry
            if (key === 'dynamite' && /blasting explosives/i.test(n)) continue;
            list.splice(i, 1);
            state.unstoredItems = (state.unstoredItems || []).filter(u => u !== n);
            rwState().stock[key] = rwStock(key) + s.per;
            got = true;
          }
        });
      });
      return got;
    }

// --- Machines are vehicles: types, know-how, fuel, skills, parking ------------------------------------
if (typeof VEHICLE_TYPES !== 'undefined') {
  VEHICLE_TYPES.unshift(
    { kind: 'dozer', re: RW_GEAR.dozer.re, mode: 'land', speed: 0.8, scale: 1, seatY: 1.2 },
    { kind: 'grader', re: RW_GEAR.grader.re, mode: 'land', speed: 1.2, scale: 1, seatY: 1.6 },
    { kind: 'soilroller', re: RW_GEAR.soilroller.re, mode: 'land', speed: 0.9, scale: 1, seatY: 1.3 },
    { kind: 'tandemroller', re: RW_GEAR.tandemroller.re, mode: 'land', speed: 0.9, scale: 1, seatY: 1.3 },
    { kind: 'paver', re: RW_GEAR.paver.re, mode: 'land', speed: 0.6, scale: 1, seatY: 1.5 }
  );
}
if (typeof GEAR_KNOWHOW !== 'undefined') {
  Object.entries(RW_GEAR).forEach(([key, g]) => {
    if (g.existing || GEAR_KNOWHOW.some(r => r.key === 'rw-' + key)) return;
    const label = { survey: 'a survey kit', dozer: 'a bulldozer', grader: 'a motor grader', soilroller: 'a soil compactor', tandemroller: 'a tandem roller', paver: 'an asphalt paver', distributor: 'an asphalt distributor', striper: 'a line striper' }[key];
    GEAR_KNOWHOW.unshift({ key: 'rw-' + key, re: g.re, label, wiki: g.wiki, how: g.how, ...(g.fuel ? { fuel: g.fuel } : {}) });
  });
}
if (typeof SKILL_WORDS !== 'undefined') {
  SKILL_WORDS.unshift(
    { kind: 'grader', re: /\bmotor grader|road grader\b/i, verb: 'driving', noun: 'motor grader' },
    { kind: 'dozer', re: /\bbull ?dozer\b/i, verb: 'driving', noun: 'bulldozer' },
    { kind: 'paver', re: /\basphalt paver\b/i, verb: 'running', noun: 'asphalt paver' }
  );
}
// Road machines park in a row by the asphalt plant, so they're near the work
const RW_PARK_KINDS = new Set(['dozer', 'grader', 'soilroller', 'tandemroller', 'paver']);
function rwParkingSlots() {
      if (typeof AGGREGATE_PLANT_SITE === 'undefined') return null;
      const S = AGGREGATE_PLANT_SITE;
      // Along the plant's east side, nose to tail along z. (The yard strip on its west side is the haul
      // road up to the pass and the north yard, KELO_ROADS in js/roads.js, so nothing parks there.)
      const x = S.x + S.w / 2 + 1.6;
      return [-5.5, -1.5, 2.5, 6.5, 10.0].map(dz => [x, Math.min(typeof PLANT_DRY_Z === 'number' ? PLANT_DRY_Z - 1 : 11, S.z + dz)]);
    }
if (typeof parkingSlotsFor === 'function') {
  const rwOrigSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name = '') {
      if (type && RW_PARK_KINDS.has(type.kind)) { const s = rwParkingSlots(); if (s) return s; }
      return rwOrigSlots(type, name);
    };
}

// --- The research (GROUND_JOBS, js/groundwork.js: researchJob does the NetNode visit) -----------------
if (typeof GROUND_JOBS !== 'undefined') {
  GROUND_JOBS.roadworks = {
    title: 'building a proper paved road', wiki: ['Road construction', 'Grader', 'Road roller', 'Paver (vehicle)', 'Road surface marking'],
    learned: 'A real road is surveyed and staked first, then cleared and grubbed with a dozer, rough-graded with a motor grader and given ditches and a culvert so water drains away. The subgrade is compacted with a vibratory roller, then about 150 mm of crushed aggregate base is trucked in, spread with the grader and compacted. A prime coat seals the base, hot-mix asphalt is laid with a paver and rolled with a tandem roller while it is hot, left to cool and cure, and finally the lines are painted with a striper and glass beads.',
    tools: [], materials: []
  };
  GROUND_JOBS.runway = {
    title: 'building a paved runway', wiki: ['Runway', 'Runway edge lights', 'Windsock', 'Airport pavement'],
    learned: 'A runway is built like a heavy-duty road, only wider, flatter and thicker: the strip is surveyed, cleared, graded to a gentle cross-fall with drainage along the sides, compacted, given a deep crushed base and paved in lanes. Then it gets aviation markings in white (threshold "piano keys", the runway numbers from its magnetic heading, a dashed centre line, aiming points and edge lines), white edge lights along both sides, green and red threshold lights at each end, signs, and a windsock pilots can see.',
    tools: [], materials: []
  };
}

// --- Models (world units at real size next to Kelo-1, +x forward, then shrunk with miniature()) -------
const RW_YELLOW = 0xf2b705, RW_DARK = 0x1f2937, RW_STEEL = 0x6b7280;
function rwCab(b, x, y, z, w, h, d, roofColor = RW_YELLOW, seatUp = 0) {
      // A ROPS cab: glass box on a painted floor, four posts, a roof with work lights
      b.add(at(glass(new THREE.BoxGeometry(w, h, d)), x, y + h / 2, z));
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => b.add(at(mesh(new THREE.BoxGeometry(0.1, h, 0.1), RW_DARK), x + sx * (w / 2 - 0.05), y + h / 2, z + sz * (d / 2 - 0.05))));
      b.add(at(mesh(new THREE.BoxGeometry(w + 0.2, 0.14, d + 0.2), roofColor), x, y + h + 0.07, z));
      [-0.3, 0.3].forEach(dz => b.add(at(mesh(new THREE.BoxGeometry(0.1, 0.12, 0.18), 0xfffbeb, { emissive: 0xfef3c7, emissiveIntensity: 0.5 }), x + w / 2 + 0.06, y + h - 0.05, z + dz * d)));
      b.add(at(mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.6 }), x, y + h + 0.2, z));   // the beacon
      // The seat and controls inside
      // (seatUp raises the seat on its base: a roller's seat sits 0.42 m over its floor)
      b.add(at(mesh(new THREE.BoxGeometry(0.6, 0.18, 0.6), RW_DARK), x - 0.1, y + 0.3 + seatUp, z));
      b.add(at(mesh(new THREE.BoxGeometry(0.14, 0.75, 0.6), RW_DARK), x - 0.42, y + 0.7 + seatUp, z));
      if (seatUp > 0) b.add(at(mesh(new THREE.BoxGeometry(0.5, seatUp, 0.5), RW_DARK), x - 0.1, y + 0.21 + seatUp / 2, z));
      [-0.32, 0.32].forEach(dz => {
        const stick = rod([x + 0.25, y + 0.3, z + dz], [x + 0.4, y + 0.85, z + dz], 0.025, 0x111827);
        stick.userData.cabStickPlaceholder = true;
        b.add(stick);
      });
    }
function rwTrack(b, x, z, len, h, w) {
      // A crawler track: the shoe belt round two idlers, with rollers and grousers
      const belt = mesh(new THREE.BoxGeometry(len, h, w), 0x26282c, { roughness: 0.95 });
      b.add(at(belt, x, h / 2, z));
      [-1, 1].forEach(s => { const idler = mesh(new THREE.CylinderGeometry(h / 2, h / 2, w + 0.02, 16), 0x3f3f46, { metalness: 0.5 }); idler.rotation.x = Math.PI / 2; b.add(at(idler, x + s * (len / 2), h / 2, z)); });
      for (let i = 0; i < Math.floor(len / 0.32); i++) b.add(at(mesh(new THREE.BoxGeometry(0.08, 0.06, w + 0.04), 0x18181b), x - len / 2 + 0.16 + i * 0.32, 0.03, z));
      for (let i = 0; i < 5; i++) { const r = mesh(new THREE.CylinderGeometry(0.12, 0.12, w * 0.6, 10), RW_STEEL, { metalness: 0.6 }); r.rotation.x = Math.PI / 2; b.add(at(r, x - len * 0.35 + i * len * 0.175, h * 0.32, z + Math.sign(z) * 0.05)); }
    }
function rwDrum(radius, width, color = 0x9ca3af) {
      const g = group();
      const shell = mesh(new THREE.CylinderGeometry(radius, radius, width, 28), color, { metalness: 0.75, roughness: 0.35 });
      shell.rotation.x = Math.PI / 2;
      g.add(shell);
      [-1, 1].forEach(s => { const cap = mesh(new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, 0.06, 16), RW_DARK); cap.rotation.x = Math.PI / 2; cap.position.z = s * width / 2; g.add(cap); });
      g.userData.wheelRadius = radius;   // rolls with the ground (js/vehicles.js)
      return g;
    }
function rwExhaust(b, x, y, z, h = 1.0) {
      b.add(at(mesh(new THREE.CylinderGeometry(0.07, 0.08, h, 10), 0x52525b, { metalness: 0.8 }), x, y + h / 2, z));
      b.add(at(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 10), 0x27272a), x, y + h + 0.04, z));
    }

function rwDozerModel() {
      const b = group();
      [-1.15, 1.15].forEach(z => rwTrack(b, -0.2, z, 4.0, 0.9, 0.62));
      b.add(at(mesh(new THREE.BoxGeometry(3.6, 0.5, 1.7), RW_DARK), -0.2, 1.0, 0));                 // the main frame
      b.add(at(mesh(new THREE.BoxGeometry(2.0, 1.15, 1.9), RW_YELLOW), 0.85, 1.7, 0));             // the engine hood
      for (let i = 0; i < 6; i++) b.add(at(mesh(new THREE.BoxGeometry(0.06, 0.6, 1.5), 0x3f3f46), 1.88, 1.6, -0.6 + i * 0.24));   // grille bars
      b.add(at(mesh(new THREE.BoxGeometry(1.3, 0.5, 2.4), RW_YELLOW), -1.2, 1.4, 0));             // the fenders and deck
      rwCab(b, -1.2, 1.65, 0, 1.4, 1.5, 1.5);
      rwExhaust(b, 1.3, 2.25, 0.55, 0.9);
      // The six-way blade on push arms, with lift and tilt cylinders
      const blade = at(group(), 2.75, 0.75, 0);
      const plate = mesh(new THREE.CylinderGeometry(0.75, 0.75, 3.5, 16, 1, true, Math.PI * 0.75, Math.PI * 0.5), RW_YELLOW, { side: THREE.DoubleSide, metalness: 0.3 });
      plate.rotation.x = Math.PI / 2;
      blade.add(at(plate, -0.5, 0.1, 0));
      blade.add(at(mesh(new THREE.BoxGeometry(0.14, 0.12, 3.5), 0x52525b, { metalness: 0.8 }), 0.04, -0.6, 0));   // the cutting edge
      [-1.65, 1.65].forEach(z => blade.add(at(mesh(new THREE.BoxGeometry(0.4, 1.3, 0.08), RW_YELLOW), -0.2, 0.05, z)));
      b.add(blade);
      [-1.0, 1.0].forEach(z => {
        b.add(rod([-0.4, 0.55, z * 1.15], [2.45, 0.45, z * 1.2], 0.09, RW_YELLOW));
        b.add(rod([1.6, 1.85, z * 0.8], [2.45, 1.05, z * 0.9], 0.06, 0xd4d4d8, { metalness: 0.9 }));
      });
      // A ripper at the back
      b.add(at(mesh(new THREE.BoxGeometry(0.3, 0.3, 1.6), RW_YELLOW), -2.6, 1.0, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.16, 0.9, 0.14), 0x3f3f46, { metalness: 0.6 }), -2.75, 0.55, 0));
      return miniature(b, { seat: { x: -1.3, y: 1.95 - KELO_SIT_OFFSET, z: 0 }, blade });
    }

function rwGraderModel() {
      const b = group();
      // Tandem rear wheels, a long arched frame forward to the steered front axle
      [-2.4, -3.6].forEach(x => [-1.15, 1.15].forEach(z => b.add(at(wheel(0.62, 0.5), x, 0.62, z))));
      [-1.05, 1.05].forEach(z => b.add(at(wheel(0.58, 0.42), 3.9, 0.58, z)));
      b.add(at(mesh(new THREE.BoxGeometry(2.6, 1.1, 1.6), RW_YELLOW), -3.0, 1.5, 0));             // engine
      for (let i = 0; i < 5; i++) b.add(at(mesh(new THREE.BoxGeometry(0.05, 0.7, 1.3), 0x3f3f46), -4.32, 1.45, -0.5 + i * 0.25));
      b.add(at(mesh(new THREE.BoxGeometry(1.6, 0.45, 2.3), RW_YELLOW), -1.2, 1.25, 0));
      rwCab(b, -1.2, 1.5, 0, 1.4, 1.6, 1.7);
      rwExhaust(b, -2.6, 2.05, 0.45, 0.9);
      const arch = slab([[-0.6, 1.1], [0.4, 1.9], [3.0, 2.0], [4.1, 1.2], [4.1, 0.85], [3.0, 1.6], [0.4, 1.55], [-0.6, 0.8]], 0.5, RW_YELLOW);
      b.add(arch);
      b.add(at(mesh(new THREE.BoxGeometry(0.5, 0.3, 2.0), RW_YELLOW), 3.9, 1.05, 0));             // front axle beam
      // The circle and the moldboard under the frame, angled across the road
      const circle = mesh(new THREE.TorusGeometry(0.8, 0.07, 8, 24), RW_DARK, { metalness: 0.6 });
      circle.rotation.x = Math.PI / 2;
      b.add(at(circle, 1.2, 1.05, 0));
      const board = at(group(), 1.2, 0.45, 0);
      const mold = mesh(new THREE.CylinderGeometry(0.42, 0.42, 4.2, 16, 1, true, Math.PI * 0.8, Math.PI * 0.45), RW_YELLOW, { side: THREE.DoubleSide, metalness: 0.3 });
      mold.rotation.x = Math.PI / 2;
      board.add(mold);
      board.add(at(mesh(new THREE.BoxGeometry(0.1, 0.08, 4.2), 0x52525b, { metalness: 0.8 }), 0.25, -0.36, 0));
      board.rotation.y = 0.45;
      b.add(board);
      [-0.6, 0.6].forEach(z => b.add(rod([2.4, 1.9, z], [1.4, 0.75, z * 1.4], 0.05, 0xd4d4d8, { metalness: 0.9 })));   // lift cylinders
      return miniature(b, { seat: { x: -1.3, y: 1.8 - KELO_SIT_OFFSET, z: 0 }, blade: board });
    }

function rwRollerModel(tandem = false) {
      const b = group(), drums = [];
      if (tandem) {
        // Cat CB2.7: drums 1.2 m wide and 0.72 m across on pivots 1.80 m apart, 2.56 m long and 1.31 m wide overall
        [1.44, -1.44].forEach(x => {
          const yoke = mesh(new THREE.BoxGeometry(1.15, 0.7, 2.1), RW_YELLOW);
          b.add(at(yoke, x, 1.0, 0));
          const dr = at(rwDrum(0.576, 1.92), x, 0.576, 0);
          drums.push(dr); b.add(dr);
          b.add(at(mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 6), 0x60a5fa), x + (x > 0 ? 0.5 : -0.5), 1.0, 0));   // the water spray bar
        });
        b.add(at(mesh(new THREE.BoxGeometry(1.45, 1.0, 1.45), RW_YELLOW), 0, 1.45, 0));
        b.add(at(mesh(new THREE.BoxGeometry(1.0, 0.5, 1.6), 0x60a5fa, { roughness: 0.4 }), -0.6, 2.15, 0));   // water tank, behind the seat back
        rwCab(b, 0.55, 1.95, 0, 1.3, 2.4, 1.5, RW_YELLOW, 0.27);   // canopy 2.72 m up; cushion 0.40 m over the 1.23 m platform, adult Kelo fits
        rwExhaust(b, -1.0, 1.95, 0.6, 0.8);
        return miniature(b, { seat: { x: 0.45, y: 2.61 - KELO_SIT_OFFSET, z: 0 }, drums });
      }
      // Single smooth drum at the front in its yoke, articulated to the tyred engine unit
      const dr = at(rwDrum(0.78, 2.1), 2.3, 0.78, 0);
      drums.push(dr); b.add(dr);
      b.add(at(mesh(new THREE.BoxGeometry(1.2, 0.35, 2.4), RW_YELLOW), 2.3, 1.65, 0));
      [-1.2, 1.2].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(1.2, 1.1, 0.12), RW_YELLOW), 2.3, 1.05, z)));
      b.add(at(mesh(new THREE.BoxGeometry(0.6, 0.5, 0.8), RW_DARK), 1.4, 1.1, 0));                  // articulation joint
      [-1.0, 1.0].forEach(z => b.add(at(wheel(0.7, 0.6), -1.3, 0.7, z)));
      b.add(at(mesh(new THREE.BoxGeometry(3.0, 1.1, 1.7), RW_YELLOW), -2.0, 1.65, 0));   // the engine unit, back to 2.25 m behind the drum's pivot (Cat CS34: 4.2 m long)
      rwCab(b, -0.1, 1.5, 0, 1.25, 2.37, 1.5, RW_YELLOW, 0.39);   // ROPS roof 2.5 m up (Cat CS34); the seat 0.42 m over the floor, adult Kelo fits
      rwExhaust(b, -2.6, 2.2, 0.5, 0.8);
      const door = group(); at(door, -0.575 * RW_UNITS_PER_M, 0, -0.712 * RW_UNITS_PER_M); b.add(door);   // (the cab's left door on its hinges, roller.glb's own; js/boarding.js opens it for him)
      return miniature(b, { seat: { x: -0.2, y: 2.19 - KELO_SIT_OFFSET, z: 0 }, drums, door, doorOpen: 1.95, doorHold: 2800 });   // (wide open, back over the tyre, till he is in: he stands and climbs where it swings)
    }

// The asphalt paver: a Cat AP555 track paver (dealer spec sheets: 5.9 m long paving, 3.2 m high, 2.59 m wide for
// transport (here the 2.55 m basic screed), truck entry 0.567 m). Metres in PAVER_DIM, drawn at 1.6 units a metre;
// the track length, the hopper's and the platform's split along it and the seat are est. from pictures.
const PAVER_DIM = { front: 2.75, rear: -3.15, halfW: 1.275, roof: 3.2, hopperX: [1.0, 2.65], hopperY: 0.567, trackX: 0.05, trackLen: 2.6,
  trackH: 0.62, trackW: 0.4, trackZ: 0.95, deckX: [-0.75, -1.95], deckY: 1.55, cushion: 2.0, seatX: -1.35, seatZ: -0.75, augerX: -1.95, screedX: -2.45 };
function rwPaverModel() {
      const b = group(), M = 1.6, D = PAVER_DIM;
      [-1, 1].forEach(z => rwTrack(b, D.trackX * M, z * D.trackZ * M, D.trackLen * M, D.trackH * M, D.trackW * M));
      // The hopper at the front with its wings (opened out, 3.2 m over them), the truck's push rollers, the tractor
      const hx = (D.hopperX[0] + D.hopperX[1]) / 2, hl = D.hopperX[1] - D.hopperX[0];
      const hopper = at(group(), hx * M, D.hopperY * M, 0);
      hopper.add(at(mesh(new THREE.BoxGeometry(hl * M, 0.15 * M, 2.5 * M), RW_DARK), 0, 0, 0));
      [-1, 1].forEach(s => { const wing = mesh(new THREE.BoxGeometry(hl * M, 0.7 * M, 0.06 * M), RW_YELLOW); wing.rotation.x = s * 0.45; hopper.add(at(wing, 0, 0.3 * M, s * (D.halfW + 0.1) * M)); });
      hopper.add(at(mesh(new THREE.BoxGeometry(0.06 * M, 0.45 * M, 2.5 * M), RW_YELLOW), (hl / 2) * M, 0.2 * M, 0));
      const hopperMix = at(mesh(new THREE.BoxGeometry((hl - 0.2) * M, 0.3 * M, 2.2 * M), 0x1f242b, { roughness: 0.95 }), 0, 0.22 * M, 0);
      hopperMix.visible = false;
      hopper.add(hopperMix);
      b.add(hopper);
      [-1, 1].forEach(z => { const r = mesh(new THREE.CylinderGeometry(0.11 * M, 0.11 * M, 0.3 * M, 12), RW_DARK); r.rotation.x = Math.PI / 2; b.add(at(r, (D.front - 0.11) * M, 0.55 * M, z * 0.75 * M)); });
      b.add(at(mesh(new THREE.BoxGeometry(1.75 * M, 1.45 * M, 2.3 * M), RW_YELLOW), 0.12 * M, 1.33 * M, 0));       // the tractor (engine, tunnel)
      // The operator platform (deck 1.55 m up), two seats and the console, the canopy on four posts
      const dx = (D.deckX[0] + D.deckX[1]) / 2, dl = D.deckX[0] - D.deckX[1];
      b.add(at(mesh(new THREE.BoxGeometry(dl * M, 0.1 * M, 2 * D.halfW * M), RW_DARK), dx * M, (D.deckY - 0.05) * M, 0));
      [-1, 1].forEach(z => [D.deckX[0] - 0.05, D.deckX[1] + 0.05].forEach(x => b.add(at(mesh(new THREE.BoxGeometry(0.08 * M, (D.roof - 0.1 - D.deckY) * M, 0.08 * M), RW_DARK), x * M, ((D.roof - 0.1 + D.deckY) / 2) * M, z * (D.halfW - 0.1) * M))));
      b.add(at(mesh(new THREE.BoxGeometry((dl + 0.4) * M, 0.1 * M, 2 * D.halfW * M), RW_YELLOW), dx * M, (D.roof - 0.05) * M, 0));   // the canopy
      [-1, 1].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.5 * M, (D.cushion - D.deckY) * M, 0.5 * M), RW_DARK), D.seatX * M, ((D.cushion + D.deckY) / 2) * M, z * Math.abs(D.seatZ) * M)));   // seats
      b.add(at(mesh(new THREE.BoxGeometry(0.4 * M, 0.75 * M, 0.7 * M), 0x334155), (D.seatX + 0.55) * M, (D.deckY + 0.375) * M, D.seatZ * M));   // console
      rwExhaust(b, 0.5 * M, 2.05 * M, 0.75 * M, 0.9 * M);
      // The augers spreading the mix and the heated screed behind (the 2.55 m basic screed), its walkway
      const auger = mesh(new THREE.CylinderGeometry(0.17 * M, 0.17 * M, 2 * D.halfW * M, 12), 0x9ca3af, { metalness: 0.8 });
      auger.rotation.x = Math.PI / 2;
      b.add(at(auger, D.augerX * M, 0.3 * M, 0));
      const screed = mesh(new THREE.BoxGeometry(0.6 * M, 0.45 * M, 2 * D.halfW * M), RW_YELLOW);
      b.add(at(screed, D.screedX * M, 0.28 * M, 0));
      screed.userData.baseY = screed.position.y;
      b.add(at(mesh(new THREE.BoxGeometry(0.65 * M, 0.06 * M, 2 * D.halfW * M), 0x52525b, { metalness: 0.8 }), D.screedX * M, 0.03 * M, 0));
      b.add(at(mesh(new THREE.BoxGeometry(0.4 * M, 0.08 * M, 2 * D.halfW * M), 0x3f3f46), (D.rear + 0.2) * M, 0.55 * M, 0));   // screed walkway
      [-1, 1].forEach(z => b.add(rod([-0.4 * M, 0.85 * M, z * 1.2 * M], [(D.screedX + 0.25) * M, 0.45 * M, z * 1.2 * M], 0.05 * M, RW_DARK)));   // tow arms
      return miniature(b, { seat: { x: D.seatX * M, y: D.cushion * M - KELO_SIT_OFFSET, z: D.seatZ * M }, screed, auger, hopperMix });
    }
// The machine he rides works only while it moves: roller drums vibrate, the paver's auger turns (about
// 4.8 rad/s, whatever the frame rate) and its screed floats. The hot mix shows in the hopper only while
// a load tipped into it is being laid (rwHopperLoaded, in the paving steps).
function rwHopperLoaded(paver, on) {
      const m = paver && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[paver.id] : null;
      if (!m || !m.userData) return;
      m.userData.hopperLoaded = Boolean(on);
      if (m.userData.hopperMix) m.userData.hopperMix.visible = Boolean(on);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(now => {
  if (!state.riding || typeof vehicleMeshes === 'undefined') return;
  const m = vehicleMeshes[state.riding], u = m && m.userData;
  if (!u || !(u.drums || u.auger || u.screed)) return;
  const dt = u.rwLastT ? Math.min(0.1, (now - u.rwLastT) / 1000) : 0;
  const moved = u.rwLastT ? Math.abs(m.position.x - u.rwLastX) + Math.abs(m.position.z - u.rwLastZ) > 1e-4 : false;
  u.rwLastT = now; u.rwLastX = m.position.x; u.rwLastZ = m.position.z;
  if (u.drums && u.drums.length) {
    const vib = moved ? Math.sin(now * 0.08) * 0.01 : 0;
    u.drums.forEach((d, i) => { d.position.y = (d.userData.wheelRadius || 0.62) + (i % 2 ? -vib : vib); });
  }
  if (u.auger && u.screed && moved) u.auger.rotation.y += 4.8 * dt;   // (the paver's: the combine's unloading spout has the same name, and swung out to its side over the roofs whenever it drove)
  if (u.screed) u.screed.position.y = (u.screed.userData.baseY != null ? u.screed.userData.baseY : 0.22) + (moved ? Math.sin(now * 0.07) * 0.008 : 0);
  if (u.hopperMix) u.hopperMix.visible = Boolean(u.hopperLoaded);
});

// Tools and materials, in item units (about a metre), like the other groundwork tools
function rwSurveyKitModel() {
      const g = group();
      [0, 2.1, 4.2].forEach(a => g.add(rod([0, 1.2, 0], [Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35], 0.015, 0xeab308)));
      g.add(at(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12), RW_DARK), 0, 1.22, 0));
      g.add(at(mesh(new THREE.BoxGeometry(0.16, 0.22, 0.14), 0xfacc15), 0, 1.36, 0));
      const scope = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 10), RW_DARK);
      scope.rotation.z = Math.PI / 2;
      g.add(at(scope, 0.02, 1.42, 0));
      g.add(rod([0.6, 0, 0.2], [0.6, 1.6, 0.2], 0.012, 0xe5e7eb));                                    // the prism pole
      g.add(at(mesh(new THREE.SphereGeometry(0.05, 10, 8), 0xf97316, { metalness: 0.6 }), 0.6, 1.62, 0.2));
      return g;
    }
function rwDistributorModel() {
      const g = group();
      const tank = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16), 0x111827, { metalness: 0.4, roughness: 0.4 });
      tank.rotation.z = Math.PI / 2;
      g.add(at(tank, 0, 0.6, 0));
      [-0.3, 0.3].forEach(z => g.add(at(wheel(0.2, 0.08), 0, 0.2, z)));
      g.add(rod([-0.5, 0.25, -0.5], [-0.5, 0.25, 0.5], 0.015, 0x9ca3af, { metalness: 0.8 }));         // the spray bar
      g.add(rod([0.45, 0.6, 0], [0.9, 0.9, 0], 0.02, RW_DARK));
      g.add(at(mesh(new THREE.BoxGeometry(0.2, 0.18, 0.2), 0xdc2626), 0.2, 0.95, 0));                  // the burner box
      return g;
    }
function rwStriperModel() {
      const g = group();
      g.add(at(mesh(new THREE.BoxGeometry(0.5, 0.18, 0.36), 0xdc2626), 0, 0.32, 0));
      g.add(at(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 14), 0xfacc15), 0.05, 0.56, 0));       // the paint hopper
      [[0.22, -0.2], [0.22, 0.2], [-0.22, 0]].forEach(([x, z]) => g.add(at(wheel(0.1, 0.05), x, 0.1, z)));
      g.add(rod([-0.2, 0.4, 0], [-0.62, 0.95, 0], 0.016, RW_DARK));
      g.add(rod([-0.62, 0.95, -0.18], [-0.62, 0.95, 0.18], 0.018, RW_DARK));
      g.add(at(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), 0x9ca3af, { metalness: 0.8 }), 0.18, 0.12, 0.28));   // the spray gun
      return g;
    }
function rwPailModel(color) {
      const g = group();
      g.add(at(mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.36, 16), 0xf8fafc), 0, 0.18, 0));
      g.add(at(mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.03, 16), color), 0, 0.37, 0));
      return g;
    }
if (typeof ITEM_MODEL_RULES !== 'undefined') {
  ITEM_MODEL_RULES.unshift(
    [/bull ?dozer|crawler dozer/, () => rwDozerModel()],
    [/motor grader|road grader/, () => rwGraderModel()],
    [/tandem (vibratory )?(asphalt )?roller/, () => rwRollerModel(true)],
    [/single.?drum|soil compactor|vibratory soil/, () => rwRollerModel(false)],
    [/asphalt paver|paving machine|road paver/, () => rwPaverModel()],
    [/total station|survey(ing)? kit/, () => rwSurveyKitModel()],
    [/asphalt distributor|emulsion sprayer|tack (coat )?sprayer/, () => rwDistributorModel()],
    [/line striper|striping machine|line marking machine/, () => rwStriperModel()],
    [/yellow traffic paint/, () => rwPailModel(0xfacc15)],
    [/^(?!.*drum).*(white traffic paint|prime emulsion)/, () => rwPailModel(0xf8fafc)]
  );
}

// --- The job: its size, its route and its edit in the world -------------------------------------------
const RW_STEPS = [
  ['research', 'Research how a road is built'], ['order', 'Send the parts list'], ['survey', 'Survey and stake out'], ['clear', 'Clear and grub (bulldozer)'],
  ['grade', 'Rough grade (motor grader)'], ['drain', 'Ditches, culvert and headwalls'], ['subgrade', 'Compact the subgrade (soil roller)'],
  ['base', 'Haul and spread the aggregate base'], ['compactbase', 'Compact the base'], ['prime', 'Prime coat (distributor)'],
  ['pave', 'Pave with my own hot mix'], ['roll', 'Finish rolling (tandem roller)'], ['cure', 'Let it cool and cure'], ['stripe', 'Paint the lines (line striper)']
];
function rwStepList(t) { return t && t.data && t.data.runway ? RWY_STEPS : RW_STEPS; }
function rwStepKey(t) { const s = rwStepList(t)[t.step || 0]; return s ? s[0] : 'done'; }
function rwStepName(t, i = t.step || 0) { const s = rwStepList(t)[i]; return s ? s[1] : ''; }

function rwJobSize(J) {
      const lenU = Math.hypot(J.toX - J.x, J.toZ - J.z);
      const lenM = lenU / RW_UNITS_PER_M, widthM = J.width / RW_UNITS_PER_M;
      return { lenU, lenM, widthM, areaM2: lenM * widthM, runway: Boolean(J.runway) };
    }
function rwNeeds(J) {
      const size = rwJobSize(J);
      const out = {};
      Object.entries(RW_SUPPLIES).forEach(([k, s]) => { const n = s.need(size); if (n > 0) out[k] = n; });
      out.hma = Math.ceil(J.runway ? rwHma(size) : size.areaM2 * RW_HMA_DEPTH_M * RW_HMA_T_PER_M3);   // tonnes from his own plant
      return out;
    }

// Is a corridor this wide clear (buildings, town, water, steep ground, other roads and pours)?
// (and room past both its ends for half a machine: the grader, 14 u long, could not stand at the start of one laid out 2 u from a wall, BUG-572)
const RW_END_ROOM = 5;
// Is any of the line, or of the ground its longest machine stands on past both ends, steeper than his machines drive (js/driving.js DRV_MAX_GRADE)?
// The farm's road was laid out over such ground, and the grader stopped 5 u before its end at every try (BUG-572)
// (blasts: rock there is blasted away first, js/blasting.js, so it is not looked at round them)
const RW_NOSE_ROOM = 8, RW_BLAST_LEVELS = 5;
function rwLineSteep(x, z, toX, toZ, w = RW_LANE_UNITS, blasts = null) {
      if (typeof drvBadGround !== 'function' || typeof drvTerrain !== 'function') return false;
      const len = Math.hypot(toX - x, toZ - z) || 1, dx = (toX - x) / len, dz = (toZ - z) / len, land = drvTerrain();
      for (let d = -RW_NOSE_ROOM; d <= len + RW_NOSE_ROOM; d += 0.8) for (const o of [-w / 2, -w / 4, 0, w / 4, w / 2]) {
        const px = x + dx * d + dz * o, pz = z + dz * d - dx * o;
        if (drvBadGround(px, pz, land) && !(blasts || []).some(b => Math.hypot(b.x - px, b.z - pz) < RW_BLAST_LEVELS)) return true;
      }
      return false;
    }
function rwRouteOk(x, z, toX, toZ, w = RW_LANE_UNITS, ends = RW_END_ROOM) {
      const len = Math.hypot(toX - x, toZ - z);
      if (len < 8) return false;
      const dx = (toX - x) / len, dz = (toZ - z) / len;
      for (let d = -ends; d <= len + ends; d += 1.2) {
        for (const o of [-w / 2 - 0.8, 0, w / 2 + 0.8]) {
          const px = x + dx * d + dz * o, pz = z + dz * d - dx * o;
          if (pz > 8.4 || offLimits(px, pz, 0.5)) return false;
          if (typeof pointBlocked === 'function' && pointBlocked(px, pz, { x: 999, z: 999 })) return false;
          const slope = Math.abs(getAnalyticalGroundHeight(px + 1, pz) - getAnalyticalGroundHeight(px - 1, pz)) + Math.abs(getAnalyticalGroundHeight(px, pz + 1) - getAnalyticalGroundHeight(px, pz - 1));
          if (slope > 1.1) return false;
        }
      }
      if (rwLineSteep(x, z, toX, toZ, w)) return false;
      // Not across his other roads or concrete
      const near = (state.worldEdits || []).some(e => e.type === 'road' && typeof segDist === 'function' && [0, 0.5, 1].some(f => segDist(x + (toX - x) * f, z + (toZ - z) * f, e) < (e.width || 1.5) / 2 + w / 2 + 1));
      return !near;
    }
function rwPickRoute(near = null) {
      for (let i = 0; i < 80; i++) {
        const a = openGroundSpot(4, near && i < 40 ? near : null);
        const ang = Math.random() * Math.PI * 2, len = 22 + Math.random() * (RW_MAX_UNITS - 22);
        const b = { x: Math.round((a.x + Math.cos(ang) * len) * 10) / 10, z: Math.round((a.z + Math.sin(ang) * len) * 10) / 10 };
        // (none found with room past its ends: the last looks take one without)
        if (rwRouteOk(a.x, a.z, b.x, b.z, RW_LANE_UNITS, i < 60 ? RW_END_ROOM : 0)) return { from: a, to: b };
      }
      return null;
    }

// Can his road machines get to both ends of this line? With LA the railway bridge's long ramp shuts the meadow west of the Workshop off from the
// yard the machines stand in: a road laid out there was staked and then waited for ever (BUG-572). (Not known, no machine or no planner: yes)
async function rwMachinesReach(J) {
      const v = ['dozer', 'grader', 'truck', 'excavator'].map(k => rwGearOwned(k)).find(q => q && q.id && !(q.llHaul && q.llHaul.onLowloader));
      if (!v || typeof drvPlanFor !== 'function') return true;
      if (rwLineSteep(J.x, J.z, J.toX, J.toZ, J.width || RW_LANE_UNITS, J.blasts)) return false;
      for (const p of [{ x: J.x, z: J.z }, { x: J.toX, z: J.toZ }]) if (Math.hypot(v.x - p.x, v.z - p.z) > 6 && (await drvPlanFor(v, p)) === null) return false;
      return true;
    }
// The road's line, looked at before the first stake and again when a machine did not get there while there are only stakes: another line where they
// do get to. true: this line stays or a new one is found
async function rwReachableLine(t) {
      const J = t.data;
      if (J.runway || (await rwMachinesReach(J))) return true;
      for (let i = 0; i < 12; i++) {
        const r = rwPickRoute(null);
        if (!r) return false;
        const at = { x: r.from.x, z: r.from.z, toX: r.to.x, toZ: r.to.z };
        if (!(await rwMachinesReach({ ...at, blasts: typeof blastLastCheck !== 'undefined' && blastLastCheck ? blastLastCheck.blasts : null }))) continue;
        const c = typeof blastRouteCheck === 'function' ? blastRouteCheck(at.x, at.z, at.toX, at.toZ, J.width || RW_LANE_UNITS) : null;
        const e = rwEdit(t);
        if (e) { removeEditMesh(e.id); state.worldEdits = state.worldEdits.filter(q => q !== e); }
        Object.assign(J, at, { editId: null, replaces: null, blasts: c ? c.blasts.map(p => ({ x: p.x, z: p.z })) : [], blastsChecked: Boolean(c), blastsRules: c && typeof BLAST_RULES_V !== 'undefined' ? BLAST_RULES_V : 0 });
        t.title = `Build a ${Math.round(rwJobSize(J).lenM)} m paved road`;
        rwSay(t, t.title, 'My machines can\'t get to the line I had in mind, so the road goes where they can.');
        return true;
      }
      return false;
    }

function rwEdit(t) { return (state.worldEdits || []).find(e => e.id === t.data.editId) || null; }
function rwRender(e) { if (!e) return; removeEditMesh(e.id); renderEdit(e); }
// Move the road on to a new stage; `prog` is how far along the new stage has reached (0..1)
function rwSetStage(e, stage, prog = 1) {
      if (!e) return;
      if (e.stage !== stage) { e.prev = e.stage || null; e.stage = stage; }
      else if (prog < (e.prog ?? 0)) prog = e.prog;   // the next section carries on where the last one stopped
      e.prog = Math.max(0, Math.min(1, prog));
      rwRender(e);
    }

// --- The parts list: one card for the whole job, sent from the Post tab ----------------------------------
function rwListLines(t) {
      const J = t.data, need = rwNeeds(J);
      const lines = [];
      const gearKeys = [...new Set(Object.values(RW_STEP_GEAR).flat())];
      gearKeys.forEach(k => {
        const g = RW_GEAR[k];
        lines.push({ id: 'g-' + k, key: k, name: g.ask, qty: 1, unit: '', kind: g.kind, why: g.how ? g.how.split(',')[0] : (k === 'truck' ? 'hauls the base and the hot mix' : 'digs the ditches and sets the culvert') });
      });
      Object.entries(RW_SUPPLIES).forEach(([k, s]) => {
        if (!need[k]) return;
        const units = Math.ceil(Math.max(0, need[k] - rwStock(k)) / s.per);
        lines.push({ id: 's-' + k, key: k, name: s.ask, qty: Math.max(1, units), unit: units === 1 ? '' : '×', kind: 'c', why: `${rwFmt(k, need[k])} for the job`, supply: true });
      });
      (J.extraLines || []).forEach(l => lines.push({ ...l }));
      return lines;
    }
function rwLineGot(l) {
      if (l.supply) return Math.min(l.qty, l.got || 0);
      const g = RW_GEAR[l.key];
      if (g) return (g.kind === 'vehicle' ? state.vehicles.some(v => g.re.test(v.name)) || hasItem(g.re) : hasItem(g.re)) ? 1 : 0;
      return l.got || 0;
    }
function rwListRequest(t) { return (state.requestsToUser || []).find(r => r.category === 'joblist' && r.jobTask === t.id) || null; }

// Write the list and send it as a letter (only what he doesn't have yet)
function rwSendList(t) {
      let req = rwListRequest(t);
      const lines = rwListLines(t).map(l => ({ ...l, sent: 0, got: 0 })).filter(l => rwLineGot(l) < l.qty);
      if (req && !req.declined) return req;
      if (!lines.length) return null;
      req = {
        id: 'req-job-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
        category: 'joblist', icon: t.data.runway ? '🛫' : '🚧', urgency: 'Parts list',
        title: `${t.data.runway ? 'Runway' : 'Roadwork'} list: ${t.title.replace(/^Build /, '')}`.slice(0, 80),
        question: `I read up on how ${t.data.runway ? 'a runway' : 'a proper road'} is built, step by step. These are the machines, tools and materials the job really takes (${Math.round(rwJobSize(t.data).lenM)} m × ${Math.round(rwJobSize(t.data).widthM * 10) / 10} m). The hot mix and the concrete I'll make in my own plants. Send all of it or just some; I'll start each step as soon as what it needs is here.`,
        jobTask: t.id, lines, listRev: Date.now(), fulfilled: false, declined: false, userAnswer: ''
      };
      state.requestsToUser.unshift(req);
      t.data.reqIds = [...new Set([...(t.data.reqIds || []), req.id])];
      showToast(`${req.icon} Kelo-1 sent you his ${t.data.runway ? 'runway' : 'roadwork'} parts list`);
      savePersistentBrainState();
      return req;
    }

function roadworkListCardHtml(req) {
      const id = escapeHtml(req.id);
      const kindTag = { vehicle: 'machine', tool: 'tool', c: 'material' };
      const rows = (req.lines || []).map(l => {
        const got = rwLineGot(l) >= l.qty, sent = (l.sent || 0) >= l.qty;
        return `<label class="flex items-start gap-2 px-2 py-1 rounded-lg ${got ? 'bg-emerald-500/10' : sent ? 'bg-sky-500/10' : 'hover:bg-slate-800/60'} cursor-pointer">
          <input type="checkbox" class="rw-line-cb mt-0.5 accent-amber-400" data-req-id="${id}" data-line-id="${escapeHtml(l.id)}" ${sent || got ? 'disabled' : 'checked'} />
          <span class="flex-1 text-[11px] text-slate-200 leading-snug">${escapeHtml(l.name)} <span class="font-mono font-bold text-amber-300">× ${escapeHtml(String(l.qty))}</span> <span class="text-[9px] uppercase text-slate-500">${kindTag[l.kind] || ''}</span>${l.why ? `<span class="block text-[10px] text-slate-400 italic">${escapeHtml(l.why)}</span>` : ''}</span>
          <span class="text-[10px] font-mono shrink-0 ${got ? 'text-emerald-300' : sent ? 'text-sky-300' : 'text-slate-500'}">${got ? '✓ here' : sent ? '📮 sent' : 'needed'}</span>
        </label>`;
      }).join('');
      const done = req.fulfilled || (!req.declined && (req.lines || []).every(l => (l.sent || 0) >= l.qty || rwLineGot(l) >= l.qty));   // (nothing left to send: no buttons that send nothing)
      const left = (req.lines || []).filter(l => (l.sent || 0) < l.qty && rwLineGot(l) < l.qty).length;
      return `<div class="p-4 rounded-2xl border ${done ? 'bg-slate-950/60 border-emerald-500/30' : 'bg-slate-950 border-amber-500/50 shadow-lg'} space-y-2.5" data-rw-card="${id}">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-white flex items-center gap-1.5"><span class="text-lg">${escapeHtml(req.icon)}</span><span>${escapeHtml(req.title)}</span></span>
          <span class="text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${done && !req.declined ? 'bg-emerald-500/20 text-emerald-300' : req.declined ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/25 text-amber-300 border border-amber-400/40'}">${req.declined ? '✗ Not now' : req.fulfilled ? '📮 All sent' : done ? '✓ All here' : `${(req.lines || []).length - left}/${(req.lines || []).length} sent`}</span>
        </div>
        <p class="text-xs text-slate-200 leading-relaxed font-serif italic">"${escapeHtml(req.question)}"</p>
        <div class="max-h-72 overflow-y-auto space-y-0.5 rounded-xl bg-slate-900/70 border border-slate-800 p-1">${rows}</div>
        <div class="flex flex-wrap gap-1.5">
          ${!done && !req.declined ? `<button data-req-id="${id}" class="rw-send-sel flex-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-bold text-xs">📦 Send checked</button>
          <button data-req-id="${id}" class="rw-send-all flex-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">📦 Send all (${left})</button>` : ''}
          <button data-req-id="${id}" class="rw-copy-text px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs">📋 Copy as text</button>
          ${!done && !req.declined ? `<button data-req-id="${id}" class="rw-decline px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 text-xs">✗ Not now</button>` : ''}
        </div>
      </div>`;
    }
function roadworkListText(req) {
      return [`${req.title} (parts list from Kelo-1)`, ...(req.lines || []).map(l => `[${rwLineGot(l) >= l.qty ? 'x' : ' '}] ${l.name} × ${l.qty}${l.why ? ` (${l.why})` : ''}`)].join('\n');
    }
function bindRoadworkListButtons(list) {
      const visitor = () => ((document.getElementById('visitorNameInput') || {}).value || 'curiousWanderer').trim();
      const reqOf = btn => state.requestsToUser.find(r => r.id === btn.getAttribute('data-req-id'));
      list.querySelectorAll('.rw-send-sel').forEach(btn => { btn.onclick = () => {
        const ids = [...list.querySelectorAll(`.rw-line-cb[data-req-id="${btn.getAttribute('data-req-id')}"]`)].filter(cb => cb.checked && !cb.disabled).map(cb => cb.getAttribute('data-line-id'));
        if (!ids.length) { showToast('Tick what you want to send first.'); return; }
        sendRoadworkList(btn.getAttribute('data-req-id'), ids, visitor());
      }; });
      list.querySelectorAll('.rw-send-all').forEach(btn => { btn.onclick = () => sendRoadworkList(btn.getAttribute('data-req-id'), null, visitor()); });
      list.querySelectorAll('.rw-copy-text').forEach(btn => { btn.onclick = () => { const r = reqOf(btn); if (r && typeof copyToClipboard === 'function') { copyToClipboard(roadworkListText(r)); showToast('📋 Copied the list as text'); } }; });
      list.querySelectorAll('.rw-decline').forEach(btn => { btn.onclick = () => {
        const r = reqOf(btn);
        if (!r || r.fulfilled) return;
        Object.assign(r, { fulfilled: true, declined: true, declinedAt: Date.now(), userAnswer: 'Not now', listRev: Date.now() });
        state.speechBubble = "That's okay. I'll keep the job on my list and ask again later.";
        savePersistentBrainState();
        renderAllUI();
      }; });
    }

// The human sends some or all of the list: one kit at the Post Office
function sendRoadworkList(reqId, lineIds = null, visitor = 'curiousWanderer') {
      const req = state.requestsToUser.find(r => r.id === reqId && r.category === 'joblist');
      if (!req || req.fulfilled) return null;
      const lines = (req.lines || []).filter(l => (l.sent || 0) < l.qty && rwLineGot(l) < l.qty && (!lineIds || lineIds.includes(l.id)));
      if (!lines.length) {
        if (typeof showToast === 'function') showToast('All remaining items on this list are already sent.');
        return null;
      }
      const entry = postMail({ kind: 'jobkit', from: visitor, name: `${req.icon === '🛫' ? 'Runway' : 'Roadwork'} kit (${lines.length} line${lines.length === 1 ? '' : 's'})`, category: 'material', emoji: req.icon,
        note: lines.slice(0, 5).map(l => `${l.name} × ${l.qty}`).join('; ') + (lines.length > 5 ? '…' : '') });
      if (!entry) return null;
      entry.jobKit = { reqId, lines: lines.map(l => [l.id, l.qty]) };
      lines.forEach(l => { l.sent = l.qty; });
      req.listRev = Date.now();
      if ((req.lines || []).every(l => (l.sent || 0) >= l.qty || rwLineGot(l) >= l.qty)) { req.fulfilled = true; req.userAnswer = 'Sent'; }
      if (typeof recordVisitorMemory === 'function') recordVisitorMemory(visitor, `Sent me ${lines.length} line${lines.length === 1 ? '' : 's'} of my roadwork list.`);
      savePersistentBrainState();
      renderAllUI();
      return entry;
    }

// He opens the kit at the Post Office: machines are parked, tools shelved, materials go on his ledger
async function openRoadworkKit(parcel) {
      const req = state.requestsToUser.find(r => r.id === parcel.jobKit.reqId);
      const got = [];
      (parcel.jobKit.lines || []).forEach(([id, qty]) => {
        const l = req && req.lines.find(x => x.id === id);
        if (!l) return;
        if (l.supply) {
          const s = RW_SUPPLIES[l.key];
          rwState().stock[l.key] = rwStock(l.key) + qty * s.per;
          l.got = Math.min(l.qty, (l.got || 0) + qty);
          got.push(`${rwFmt(l.key, qty * s.per)} of ${s.label}`);
          return;
        }
        const g = RW_GEAR[l.key];
        if (!g) return;
        if (g.kind === 'vehicle') { state.belongings.unshift({ name: g.ask, category: 'vehicle', emoji: '🚜', from: parcel.from }); if (typeof registerVehicle === 'function') (typeof vehicleArrives === 'function' ? vehicleArrives : registerVehicle)(g.ask); }
        else { state.toolInventory.unshift(g.ask); state.unstoredItems.push(g.ask); }
        if (typeof noteSupplyArrived === 'function') noteSupplyArrived(g.ask);
        got.push(rwPlain(g.ask));
      });
      if (!got.length) return false;
      if (req) req.listRev = Date.now();
      state.giftLog.unshift({ type: 'request', name: parcel.name, category: 'material', emoji: parcel.emoji, from: parcel.from, note: String(parcel.note || '').slice(0, 200), time: parcel.time, reaction: '' });
      if (typeof finishMailDelivery === 'function') finishMailDelivery(parcel);
      if (state.giftLog.length > 30) state.giftLog.length = 30;
      state.moodEmoji = parcel.emoji || '🚧';
      state.moodTitle = `Unpacked ${parcel.name.toLowerCase()}`.slice(0, 80);
      state.speechBubble = clipSaid(`From my list: ${got.slice(0, 5).join(', ')}${got.length > 5 ? ` and ${got.length - 5} more` : ''}. Thank you, ${parcel.from}!`, 400);
      state.giftLog[0].reaction = state.speechBubble;
      state.chatLog.push({ sender: 'Kelo-1', text: state.speechBubble, time: 'Just now', isBot: true });
      savePersistentBrainState();
      renderAllUI();
      if (typeof sleepPace === 'function') await sleepPace(1200);
      return true;
    }
if (typeof openParcel === 'function') {
  const rwOrigOpenParcel = openParcel;
  openParcel = async function (parcel) {
      if (parcel && parcel.kind === 'jobkit' && parcel.jobKit) return openRoadworkKit(parcel);
      return rwOrigOpenParcel(parcel);
    };
}

// --- What stops the current step (null: nothing, he can work) ----------------------------------------
function rwGearOwned(k) {
      const g = RW_GEAR[k];
      if (!g) return null;
      if (g.kind === 'vehicle') return state.vehicles.find(v => g.re.test(v.name)) || null;
      return hasItem(g.re) || null;
    }
function rwWeatherOk(key) {
      if (!['prime', 'pave', 'roll', 'stripe'].includes(key)) return null;
      if (typeof isRaining === 'function' && isRaining()) return { type: 'weather', label: 'dry weather (prime, asphalt and paint go down on a dry surface)' };
      const w = typeof worldNow === 'function' ? worldNow() : null;
      if (w && w.season === 'Winter') return { type: 'season', label: 'spring: asphalt and line paint are not laid in freezing weather' };
      return null;
    }
// act: also set about fixing it (ask, learn, fuel up). Quiet checks only look.
function rwStepBlocker(t, act = false) {
      const key = rwStepKey(t), J = t.data;
      if (key === 'research') return jobKnown(J.runway ? 'runway' : 'roadworks') ? null : { type: 'skill', label: `researching ${J.runway ? 'runways' : 'road building'} at NetNode` };
      if (key === 'order' || key === 'cure' || key === 'done') return null;
      const req = rwListRequest(t);
      for (const k of RW_STEP_GEAR[key] || []) {
        const have = rwGearOwned(k);
        if (!have) {
          if (act && (!req || req.declined) && (k === 'truck' || k === 'excavator')) addItemRequest(RW_GEAR[k].ask, 'vehicle', `For ${t.title.toLowerCase()} I need ${rwPlain(RW_GEAR[k].ask)}.`, t.title);
          return { type: 'delivery', label: `${rwPlain(RW_GEAR[k].ask).replace(/ with .*$|:.*$/, '')} (on my parts list)`, items: [RW_GEAR[k].re.source] };
        }
        const name = typeof have === 'string' ? have : have.name;
        if (typeof readyToOperate === 'function' && !readyToOperate(name, typeof have === 'object' ? have : null, { quiet: !act })) {
          const v = typeof have === 'object' ? have : null;
          const rule = typeof knowHowRule === 'function' ? knowHowRule(name) : null;
          const known = rule && state.knowHow && state.knowHow[rule.key];
          return known && v ? { type: 'supply', label: `${typeof fuelNeededBy === 'function' ? fuelNeededBy(v) || 'fuel' : 'fuel'} for the ${rwPlain(name).replace(/ with .*$/, '')}` } : { type: 'skill', label: `learning to use the ${rwPlain(name).replace(/ with .*$|:.*$/, '')}` };
        }
      }
      const need = rwNeeds(J);
      for (const k of RW_STEP_SUPPLY[key] || []) {
        if (!need[k]) continue;
        const left = need[k] - (Number((J.usedFor || {})[k]) || 0);
        const min = J.runway ? Math.min(left, need[k] / RWY_SECTIONS) : k === 'base' ? Math.min(left, RW_BASE_LOAD_T) : left;
        if (left > 0 && rwStock(k) + 1e-6 < min) {
          if (act && (!req || req.declined || req.fulfilled) && !(req && req.lines.some(l => l.key === k && (l.sent || 0) < l.qty))) addItemRequest(RW_SUPPLIES[k].ask, 'material', `For ${t.title.toLowerCase()} I still need ${rwFmt(k, min - rwStock(k))} more ${RW_SUPPLIES[k].label}.`, t.title);
          return { type: 'delivery', label: `${rwFmt(k, min - rwStock(k))} more ${RW_SUPPLIES[k].label}`, items: [] };
        }
      }
      if (key === 'pave') {
        if (!jobKnown('asphaltPlant')) { if (act) groundworkReady('asphaltPlant', 'Getting my asphalt plant ready for the road'); return { type: 'skill', label: 'learning to run my asphalt plant' }; }
        const short = typeof plantShortfall === 'function' ? plantShortfall('asphalt') : [];
        if (short.length && !hasItem(/hot.?mix asphalt/i)) { if (act) requestPlantMaterials('asphalt', short, t.title); return { type: 'plant', label: `materials for my asphalt plant (${short.map(m => m.label).slice(0, 3).join(', ')})` }; }
        const heat = typeof bitumenHeatLeftMs === 'function' && !hasItem(/hot.?mix asphalt/i) ? bitumenHeatLeftMs() : 0;
        if (heat > 0) return { type: 'time', label: 'the bitumen to heat up (it does that by itself)', until: Date.now() + heat };
        if (!J.runway && !rwGearOwned('tandemroller')) return { type: 'delivery', label: 'the tandem roller (breakdown rolling right behind the paver)', items: [RW_GEAR.tandemroller.re.source] };
      }
      if (key === 'drain' && !J.runway && !J.headwalls) {
        if (!jobKnown('batchPlant')) { if (act) groundworkReady('batchPlant', 'Concrete headwalls for the culvert'); return { type: 'skill', label: 'learning to run my concrete plant (culvert headwalls)' }; }
        const truck = findVehicle('mixer');
        if (!truck && !hasItem(/ready.?mix/i)) { if (act) addItemRequest('A concrete mixer truck', 'vehicle', 'The culvert headwalls take ready-mix from my own plant, carried in a mixer truck.', t.title); return { type: 'delivery', label: 'a concrete mixer truck (for the headwalls)', items: [/concrete mixer truck|cement mixer truck|ready.?mix truck|transit mixer/i.source] }; }
        const short = typeof plantShortfall === 'function' ? plantShortfall('batch', 'pad') : [];
        if (short.length && !hasItem(/ready.?mix/i)) { if (act) requestPlantMaterials('batch', short, t.title); return { type: 'plant', label: `materials for my concrete plant (${short.map(m => m.label).slice(0, 3).join(', ')})` }; }
      }
      return rwWeatherOk(key);
    }

// --- Doing it ---------------------------------------------------------------------------------------------
function rwAlong(e, f, side = 0) {
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len;
      return { x: e.x + (e.toX - e.x) * f + dz * side, z: e.z + (e.toZ - e.z) * f - dx * side };
    }
function rwProgressOf(e) {
      const len2 = (e.toX - e.x) ** 2 + (e.toZ - e.z) ** 2 || 1;
      return Math.max(0, Math.min(1, ((state.botPos.x - e.x) * (e.toX - e.x) + (state.botPos.z - e.z) * (e.toZ - e.z)) / len2));
    }
// While he works along the road, the new stage grows behind him
function rwWatch(e, stage, from = 0, to = 1) {
      let last = -1;
      rwSetStage(e, stage, from);
      const timer = setInterval(() => {
        const f = Math.max(from, Math.min(to, rwProgressOf(e)));
        if (f - last > 0.08) { last = f; e.prog = f; if (stage === 'raked') rwHeapsSpread(e, f); rwRender(e); }
      }, 700);
      // (done false: the pass stopped short, and only what he really covered shows)
      return (done = true) => { clearInterval(timer); e.prog = done ? to : Math.max(from, last); if (stage === 'raked') rwHeapsSpread(e, e.prog, done); rwRender(e); };
    }
// A drive for the road works: true only when the machine really got there (within RW_ARRIVE of the spot). A
// drive that gave up on the way (driveVehicle returns true once he is in the cab, and false where he never got
// to it) counts as not done: nothing is used, laid or drawn for it
const RW_ARRIVE = 4;
// Not got there, and another of his machines that has no part in this step stands by where it stopped: that one goes to its own place (the low-loader, which has
// no way home, out of the way), and once more. (The mixer stood behind the low-loader for good, BUG-588)
let rwKeepAt = [];   // (ids: the machines of the step he is at)
const RW_HELD_BY = 5;
function rwHeldBy(v) {
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m || typeof drvOtherVehicles !== 'function' || typeof drvSize !== 'function' || typeof drvInBox !== 'function') return null;
      const d = drvSize(v, m), a = v.rotY || 0, at = [0.5, 0, -0.5].map(k => ({ x: v.x + Math.cos(a) * ((d.cx || 0) + d.len * k), z: v.z - Math.sin(a) * ((d.cx || 0) + d.len * k) }));
      const b = drvOtherVehicles({ v }).find(q => q.v && q.v.id !== v.id && !q.v.broken && !q.v.load && !rwKeepAt.includes(q.v.id) && !(q.v.llHaul && q.v.llHaul.onLowloader) && (vehicleTypeFor(q.v.name) || {}).mode === 'land' && at.some(p => drvInBox(q, p.x, p.z, d.half + RW_HELD_BY)));
      return b ? b.v : null;
    }
async function rwDrive(v, to, label, opts = undefined, near = RW_ARRIVE) {
      if (await rwDriveOnce(v, to, label, opts, near)) return true;
      const by = v && !v.broken ? rwHeldBy(v) : null, bay = by && typeof homeBayFor === 'function' ? homeBayFor(by) : null;
      if (!bay || Math.hypot(by.x - bay.x, by.z - bay.z) < 2.5) return false;
      const name = rwPlain(by.name).replace(/ with .*$/, '').replace(/:.*$/, ''), x0 = by.x, z0 = by.z;
      if (typeof maintNote === 'function') maintNote('road-held-by', { id: v.id, by: by.id, at: [+v.x.toFixed(1), +v.z.toFixed(1)] });
      state.speechBubble = `The ${name} stands in the way here. That one first.`;
      if (by.kind === 'lowloader' && typeof llRigHome === 'function') await llRigHome(by);
      else await driveVehicle(by, { x: bay.x, z: bay.z }, `Taking the ${name} back to its place`, { rotY: bay.rotY, ownPower: true });
      return Math.hypot(by.x - x0, by.z - z0) > 2 && rwDriveOnce(v, to, label, opts, near);
    }
// (given up, but he sits by it and it stands within that of the spot: there. The paver stopped 1.2 u short of the joint and the road was left, BUG-572)
async function rwDriveOnce(v, to, label, opts = undefined, near = RW_ARRIVE) {
      if (!v) return false;
      const x0 = v.x || 0, z0 = v.z || 0, r = await (opts ? driveVehicle(v, to, label, opts) : driveVehicle(v, to, label)), off = Math.hypot((v.x || 0) - to.x, (v.z || 0) - to.z);
      // (near more than RW_ARRIVE: the roller need only be up behind the paver. 4.3 u off and held there it counted as not got to, and the hot mix was not laid, BUG-572)
      if (r === false && !(off <= near && !v.broken && (near > RW_ARRIVE || Math.hypot((v.x || 0) - x0, (v.z || 0) - z0) > 1))) return false;
      return off <= near;
    }
// Account for the actual time spent on the working pass. The drive to the
// start and tool collection are separate. Long or slow drives need no top-up.
// What is left of it he spends on one spot, so never more than RW_STAND_MIN: at the end of a long ditch he sat for minutes, BUG-696
const RW_STAND_MIN = 2.5;
async function rwWorkMinutes(minutes, started = null) {
      const remaining = Math.min(jobMinutesMs(RW_STAND_MIN) * rwTimeScale, jobMinutesMs(minutes) * rwTimeScale - (started === null ? 0 : Date.now() - started));
      if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
    }
function rwSectionMinutes(e, from, to, unitsPerMinute) {
      return Math.max(1, Math.hypot(e.toX - e.x, e.toZ - e.z) * Math.abs(to - from) / unitsPerMinute);
    }
function rwSecRange(t) {
      if (!t.data.runway) return [0, 1];
      const s = t.data.sec || 0;
      return [s / RWY_SECTIONS, (s + 1) / RWY_SECTIONS];
    }
// The machines whose turn it is now: they stay on the line, the others of the step off it too. (The grader that spreads the base stood in the middle
// of the line, and the dump truck did not get to where the next load was to go; the truck then stood in the grader's way, BUG-572)
function rwTurnOf(t, key) {
      const J = t.data;
      if (key === 'base' && !J.runway) return [(J.baseLoads || 0) < Math.ceil(rwNeeds(J).base / RW_BASE_LOAD_T) ? 'truck' : 'grader'];
      if (key === 'pave' && !J.runway) return J.hmaDone ? ['paver', 'tandemroller'] : ['paver'];   // (between two loads both stand at the joint)
      return RW_STEP_GEAR[key] || [];
    }
// Is there room for all of this machine at p, facing h: nothing built, planted or drawn there, no ground it can't stand on, and none of the other
// vehicles? Only the middle was asked for and only of what is built: the dump truck was sent to where the mixer stood (BUG-572)
// (aside: a place it is to drive away from by itself again: well inside the route planner's grid. At its west edge the farm's dump truck found no way out)
// (and with room beside it for him to walk up to its door: the compactor stood 0.7 u from the excavator, he did not get into it again, and the road was left)
const RW_GRID_EDGE = 6, RW_DOOR_ROOM = 2.4;
function rwRoomFor(v, p, h, aside = false) {
      if (aside && typeof pathOffGrid === 'function' && [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(q => pathOffGrid({ x: p.x + q[0] * RW_GRID_EDGE, z: p.z + q[1] * RW_GRID_EDGE }))) return false;
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, d = m && typeof drvSize === 'function' ? drvSize(v, m) : { half: 1.5, len: 7, cx: 0 };
      const others = typeof drvOtherVehicles === 'function' ? drvOtherVehicles({ v }) : [], G = typeof vsNearGrid === 'function' && typeof drvCell === 'function' ? vsNearGrid(vsHigh(v)) : null;
      const hx = Math.cos(h), hz = -Math.sin(h), n = Math.ceil(d.len / 1.5);
      for (let i = 0; i <= n; i++) {
        const t = (d.cx || 0) + d.len * (i / n - 0.5), x = p.x + hx * t, z = p.z + hz * t, c = G ? drvCell(x, z) : -1;
        if ((typeof offLimits === 'function' && offLimits(x, z, 0.5)) || (typeof obstacleClearAt === 'function' && !obstacleClearAt(x, z, d.half + (aside ? RW_DOOR_ROOM : 0.5))) || (c >= 0 && G[c] < d.half + 0.3)) return false;
        if (typeof drvBadGround === 'function' && drvBadGround(x, z)) return false;
        if (others.some(b => drvInBox(b, x, z, d.half + (aside ? RW_DOOR_ROOM : 0.8)))) return false;
      }
      return true;
    }
// A machine of his still standing on the line (the dozer at the end of its clearing, the truck where it tipped) is driven off it first, to beside
// the road: the grader stopped behind it, 13 to 25 u short of the end, at every try (BUG-572). keep: the machines this work is done with
async function rwClearLine(e, keep = [], ditches = false) {
      if (!e || typeof segDist !== 'function' || typeof vehicleMeshes === 'undefined') return;
      const half = (e.width || RW_LANE_UNITS) / 2, ry = Math.atan2(-(e.toZ - e.z), e.toX - e.x), len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1;
      for (const v of [...(state.vehicles || [])]) {
        const m = vehicleMeshes[v.id], type = vehicleTypeFor(v.name);
        if (keep.includes(v.id) || !m || !type || type.mode !== 'land' || v.broken || state.riding === v.id || (v.llHaul && v.llHaul.onLowloader)) continue;
        const size = typeof drvSize === 'function' ? drvSize(v, m) : { half: 1.5, len: 7 };
        const near = half + (ditches ? 9 + size.half : size.len / 2 + 1);   // (the ditches and the heaps beside them too)
        if (segDist(v.x, v.z, e) > near) continue;
        const f = Math.max(0, Math.min(1, ((v.x - e.x) * (e.toX - e.x) + (v.z - e.z) * (e.toZ - e.z)) / (len * len)));
        let done = false;
        // (beyond where the ditches are dug and their earth lies, 8.4 u from the road's edge)
        for (const more of [0, 5, 12, 20]) for (const g of [f, 1 - f, 0.5, 0.25, 0.75]) for (const s of [1, -1]) {
          if (done) break;
          const off = half + 11 + size.half + more;
          const p = rwAlong(e, g, s * off);
          if (!rwRoomFor(v, p, ry, true)) continue;
          state.speechBubble = `The ${rwPlain(v.name).replace(/ with .*$/, '')} stands on the line. Off it goes, beside the road.`;
          done = (await driveVehicle(v, p, `Moving the ${rwPlain(v.name).replace(/ with .*$/, '')} off the road line`, { rotY: ry, ownPower: true, oneOf: true })) !== false || segDist(v.x, v.z, e) > near;
        }
        // (no room beside it, the other machines and the ditches take it all: home to its own place then. The mixer stayed in the middle of the road where it
        // had poured the headwalls, and no load of gravel got past it, BUG-572)
        const bay = !done && typeof homeBayFor === 'function' ? homeBayFor(v) : null;
        if (bay && segDist(bay.x, bay.z, e) > near) {
          state.speechBubble = `The ${rwPlain(v.name).replace(/ with .*$/, '')} is done here. Back to its place with it.`;
          await driveVehicle(v, { x: bay.x, z: bay.z }, `Taking the ${rwPlain(v.name).replace(/ with .*$/, '')} back to its place`, { rotY: bay.rotY, ownPower: true });
        }
      }
    }
// Shut in by a machine he has parked himself, no way on for him but with it gone: that machine. (He got out of the mixer between it and the
// bridge's ramp and stood there for good: no hot mix was made, BUG-572)
const RW_OUT = 14;
function rwShutInBy() {
      if (state.riding || typeof findPath !== 'function' || typeof worldObstacles === 'undefined') return null;
      const p = { x: state.botPos.x, z: state.botPos.z }, keep = worldObstacles, part = currentPathPartial;
      const near = (state.vehicles || []).filter(v => !v.broken && keep.some(o => o.parkedMachine === v.id && obstacleProbe(o, p.x, p.z).d < 3));
      if (!near.length) return null;
      const outs = Array.from({ length: 8 }, (_, i) => ({ x: p.x + Math.cos(i * 3 * Math.PI / 4) * RW_OUT, z: p.z + Math.sin(i * 3 * Math.PI / 4) * RW_OUT })).filter(q => !pointBlocked(q.x, q.z, { x: 999, z: 999 }));
      const out = L => { worldObstacles = L; return outs.some(q => { findPath(p, q); return !currentPathPartial; }); };
      try { return !outs.length || out(keep) ? null : near.find(v => out(keep.filter(o => o.parkedMachine !== v.id))) || null; }
      finally { worldObstacles = keep; currentPathPartial = part; currentPathKey = ''; }
    }
async function rwLetHimOut() {
      const v = rwShutInBy(), bay = v && typeof homeBayFor === 'function' ? homeBayFor(v) : null;
      if (!bay) return;
      const name = rwPlain(v.name).replace(/ with .*$/, '');
      state.speechBubble = `The ${name} shuts me in here. Back in, and home with it.`;
      await driveVehicle(v, { x: bay.x, z: bay.z }, `Taking the ${name} back to its place`, { rotY: bay.rotY, ownPower: true });
    }
async function rwPass(t, gearKey, stage, say, { from = rwSecRange(t)[0], to = rwSecRange(t)[1], back = false } = {}) {
      const e = rwEdit(t), v = rwGearOwned(gearKey);
      if (!e || !v) return false;
      const name = rwPlain(v.name).replace(/ with .*$/, '');
      state.speechBubble = say;
      const a = rwAlong(e, from), b = rwAlong(e, to);
      // (he could not get to the machine: nothing of the pass is done, and no practice for it)
      if (!(await rwDrive(v, a, `Bringing the ${name} to the start`))) return 'unreachable';
      const stop = rwWatch(e, stage, from, to), started = Date.now();
      let drove = false;
      try { drove = await rwDrive(v, b, `${rwStepName(t)}: the ${name}`); }
      finally { stop(drove); }
      if (!drove) return 'unreachable';
      if (back && !(await rwDrive(v, rwAlong(e, from, -RW_LANE_UNITS * 0.3), `A second pass with the ${name}`))) return 'unreachable';
      const rate = { dozer: 8, grader: 16, soilroller: 20, tandemroller: 24 }[gearKey] || 16;
      await rwWorkMinutes(rwSectionMinutes(e, from, to, rate) * (back ? 2 : 1), started);
      const g = RW_GEAR[gearKey];
      if (g && g.skill && typeof gainSkill === 'function') gainSkill(g.skill[0], g.skill[1], 5);
      return true;
    }
// The survey kit lies by the line from one stretch to the next: every one of eight he took it out of the Storehouse and back again. It comes in when the
// staking is over, when the work has to wait, or when the day ends (js/storehouse.js asks before it is put away)
function rwKeepsOut(name, h = worldNow().hour) {
      if (h >= 21 || h < 5 || typeof jobLaidFind !== 'function' || !RW_GEAR.survey.re.test(name) || !jobLaidFind(name)) return false;
      return agendaOpenTasks().some(t => t.kind === 'roadwork' && rwStepKey(t) === 'survey' && t.status !== 'waiting' && rwEdit(t));
    }
async function rwWalkWith(t, gearKey, stage, say, pose = 'normal') {
      const e = rwEdit(t);
      if (!e) return false;
      // Fetch it from his shelves (never longer than 90 s: a tool not on a shelf yet is taken from where it is)
      // (what lies here from the stretch before he picks up, holdJobTool)
      if (typeof fetchFromStorehouse === 'function' && !(typeof jobLaidFind === 'function' && jobLaidFind(rwGearOwned(gearKey)))) await Promise.race([fetchFromStorehouse(rwGearOwned(gearKey)), new Promise(r => setTimeout(r, 90000))]);
      const inHand = await holdJobTool(RW_GEAR[gearKey].re, pose);
      // (the striper and the sprayer cart are wheeled there and pushed along the road, js/pushtools.js)
      const pushed = typeof pushHeld !== 'undefined' && Boolean(pushHeld);
      if (!inHand && typeof pushToolKey === 'function' && pushToolKey(rwGearOwned(gearKey))) return false;
      state.speechBubble = say;
      const [f0, f1] = rwSecRange(t);
      const start = rwAlong(e, f0, RW_LANE_UNITS * 0.25), end = rwAlong(e, f1, RW_LANE_UNITS * 0.25);
      let stop, reached = false;
      try {
        // (the Storehouse's last word, "A survey kit ... arrived at pickup!", stood over him for the twelve minutes of every section: BUG-705)
        state.moodTitle = `Off to the next stretch: ${rwStepName(t)}`.slice(0, 80); renderAllUI();
        state.targetPos = { ...start };
        if (pushed) await pushWalk(start.x, start.z); else await waitForArrival(60000);
        if (Math.hypot(state.botPos.x - start.x, state.botPos.z - start.z) > 1) return false;
        state.moodTitle = String(rwStepName(t)).slice(0, 80); renderAllUI();
        stop = rwWatch(e, stage, f0, f1);
        const started = Date.now(), minutes = rwSectionMinutes(e, f0, f1, gearKey === 'survey' ? 6 : 12);
        state.targetPos = { ...end };
        // (pushed at the pace the work takes, the engine running)
        if (pushed) { pushWork(true, Math.hypot(end.x - start.x, end.z - start.z) / (jobMinutesMs(minutes) * rwTimeScale / 1000)); await pushWalk(end.x, end.z, 600000); pushWork(false); } else await waitForArrival(90000);
        if (Math.hypot(state.botPos.x - end.x, state.botPos.z - end.z) > 1) return false;
        await rwWorkMinutes(minutes, started);
        reached = true;
      } finally {
        if (stop) stop(reached);
        // (beside the end of this stretch: he went to the far end of the runway with it each time, 600 u, and back)
        const at = rwAlong(e, f1), here = { ...e, toX: at.x, toZ: at.z };
        // (and the sprayer: the truck, the paver and the roller come next)
        if (reached && pushed && typeof pushAside === 'function') await pushAside(here, (e.width || RW_LANE_UNITS) / 2 + 8);
        // (the survey kit out of the way of the machines that come next)
        if (reached && !pushed && gearKey === 'survey' && typeof jobToolAside === 'function') await jobToolAside(here, null, (e.width || RW_LANE_UNITS) / 2 + 8);
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
      }
      const g = RW_GEAR[gearKey];
      if (g && g.skill && typeof gainSkill === 'function') gainSkill(g.skill[0], g.skill[1], 5);
      return true;
    }
function rwSay(t, title, speech) {
      state.currentLocKey = 'custom';
      state.customPlaceName = t.data.runway ? 'the runway' : 'his new road';
      state.moodEmoji = t.data.runway ? '🛫' : '🚧';
      state.moodTitle = String(title).slice(0, 80);
      state.speechBubble = speech;
      renderAllUI();
    }
function rwShare(J, need, k) { return J.runway ? (need[k] || 0) / RWY_SECTIONS : (need[k] || 0); }
function rwUsedFor(J, k, amount) { J.usedFor = J.usedFor || {}; J.usedFor[k] = Math.round(((Number(J.usedFor[k]) || 0) + amount) * 100) / 100; }
async function rwTipTruck(v, hot = false) {   // (hot: the plant's mix into the paver; else the base, on the ground)
      const m = v && vehicleMeshes[v.id];
      if (m && m.userData.bed) { m.userData.bed.rotation.z = 0.55; await new Promise(r => setTimeout(r, 1500)); m.userData.bed.rotation.z = 0; }
    }
function rwStockpileSpot() {
      if (typeof plantPileStop === 'function') return plantPileStop('asphalt');   // (on the lane beside it, js/plantsite.js)
      if (typeof plantSpot === 'function') { const p = plantSpot('asphalt', 'stockpile'); return { x: p.x, z: p.z }; }
      return { x: state.botPos.x, z: state.botPos.z };
    }

// Each step: does one piece of work and returns true when the whole step is done (then the task moves on)
const RW_STEP_RUN = {
  async survey(t) {
    const J = t.data, need = rwNeeds(J);
    rwSay(t, `${t.title}: surveying`, 'Total station on the tripod, prism on the pole. A stake every 7.5 m along both edges, the offsets marked in paint.');
    const ok = await rwWalkWith(t, 'survey', 'staked', 'Sight, measure, drive the stake, paint the offset. Next one.');
    if (!ok) return false;
    ['stakes', 'markpaint'].forEach(k => { const a = rwShare(J, need, k); rwUse(k, a); rwUsedFor(J, k, a); });
    return true;
  },
  async clear(t) {
    rwSay(t, `${t.title}: clearing and grubbing`, 'The dozer strips the turf and topsoil and grubs out the roots, so nothing rots under the road.');
    return rwPass(t, 'dozer', 'cleared', 'Blade down just below the topsoil, push it to the side.');
  },
  async grade(t) {
    rwSay(t, `${t.title}: rough grading`, 'The grader cuts it to the grade stakes, with a crown in the middle so rain runs off to the sides.');
    return rwPass(t, 'grader', 'graded', 'Moldboard angled, cutting to the stakes.', { back: true });
  },
  async drain(t) {
    const J = t.data, e = rwEdit(t), need = rwNeeds(J);
    rwSay(t, `${t.title}: drainage`, 'Ditches along both sides, and a culvert under the road where the water wants to cross.');
    const ex = rwGearOwned('excavator');
    if (ex && !J.ditched) {
      const [d0, d1] = rwSecRange(t), off = (J.width / 2 + 2.5);
      // (he could not get to the excavator, or it stopped short: no ditches, no culvert used)
      if (!(await rwDrive(ex, rwAlong(e, d0, off), 'Bringing the excavator to dig the ditches'))) return 'unreachable';
      const stop = rwWatch(e, 'graded', d0, d1), started = Date.now();
      let dug;
      try { dug = await rwDrive(ex, rwAlong(e, d1, off), 'Digging the side ditches'); } finally { stop(dug === true); }
      if (!dug) return 'unreachable';
      // (out of the cab beside it for what is left of the time: up to 100 s with the card still saying he digs)
      state.moodTitle = 'Looking the side ditches over'; state.speechBubble = 'Even sides, and falling the way the water should go.'; if (typeof renderAllUI === 'function') renderAllUI();
      await rwWorkMinutes(rwSectionMinutes(e, d0, d1, 4), started);
      e.ditches = true;
      // (a road's own drain is dug, laid and shut next, js/roaddrain.js: its pipe lies there beside where the trench goes, brought with the excavator)
      e.culvert = e.culvert && e.culvert.open ? e.culvert : J.runway || typeof rwLayDrain !== 'function' ? { d: 0.5 } : { d: 0.5, open: true, k: rwDrainSide(e, findVehicle('mixer')) };
      rwRender(e);
      if (!e.culvert.open) { const a = rwShare(J, need, 'culvert'); rwUse('culvert', a); rwUsedFor(J, 'culvert', a); }
      if (J.runway) return true;   // a runway section: ditches and its culverts; no headwalls
      J.ditched = true;
      if (typeof gainSkill === 'function') gainSkill('excavator', 'driving the excavator', 4);
      savePersistentBrainState();
      return false;   // the headwalls next time
    }
    if (!J.headwalls) {
      // Concrete headwalls at both ends of the culvert, from his own batch plant
      const pour = async () => (hasItem(/ready.?mix/i) ? true : rwFreeFor(() => runBatchPlant('pad', 'For the culvert headwalls on my road.', 'Concrete for the Road')));
      if (e.culvert && e.culvert.open) {
        const truck = findVehicle('mixer');
        if (!truck && (e.culvert.pipe || 0) >= 1) { rwSay(t, `${t.title}: the culvert headwalls wait`, 'The ready-mix needs the mixer truck to get to the culvert, and I don\'t have one here.'); return false; }
        return rwLayDrain(t, e, truck, pour);
      }
      // (a culvert an older save has under the ground already)
      const r = await pour();
      if (r !== true) return r;
      const mixer = findVehicle('mixer');
      // (no mixer truck, or he could not get to it: no headwalls poured, nothing used)
      if (!mixer) { rwSay(t, `${t.title}: the culvert headwalls wait`, 'The ready-mix needs the mixer truck to get to the culvert, and I don\'t have one here.'); return false; }
      await rwClearLine(e, [mixer.id]);
      // (on the graded road over the pipe, its chute reaches both ends: beside the road it was sent into the ditch he had just dug, and stopped 8 u off)
      if (!(await rwDrive(mixer, rwAlong(e, 0.5), 'Taking the ready-mix to the culvert'))) return 'unreachable';
      rwSay(t, `${t.title}: pouring the headwalls`, 'Forms at each end of the pipe, chute down, pour. The headwalls hold the fill and stop the water washing it out.');
      await rwWorkMinutes(RW_STAND_MIN);
      if (typeof useReadyMixFor === 'function') useReadyMixFor('the culvert headwalls');
      J.headwalls = true;
      e.headwalls = true;
      rwRender(e);
    }
    return true;
  },
  async subgrade(t) {
    rwSay(t, `${t.title}: compacting the subgrade`, 'Vibration on, overlapping passes until the drum stops leaving a mark.');
    return rwPass(t, 'soilroller', 'subgrade', 'Rolling the subgrade.', { back: true });
  },
  async base(t) {
    const J = t.data, e = rwEdit(t), need = rwNeeds(J);
    if (J.runway) return rwyBaseSection(t);
    const loads = Math.ceil(need.base / RW_BASE_LOAD_T);
    J.baseLoads = J.baseLoads || 0;
    if (J.baseLoads < loads) {
      const truck = rwGearOwned('truck');
      const tonnes = Math.min(RW_BASE_LOAD_T, need.base - (Number((J.usedFor || {}).base) || 0));
      rwSay(t, `${t.title}: aggregate base, load ${J.baseLoads + 1} of ${loads}`, `Loading ${Math.round(tonnes)} t of crushed base at my stockpile, then out to the road.`);
      if (!(await rwDrive(truck, rwStockpileSpot(), 'Loading crushed base at the stockpile'))) return 'unreachable';
      await rwWorkMinutes(1 + tonnes / 3);
      rwStoneIn(truck);
      const f0 = J.baseLoads / loads, f1 = (J.baseLoads + 1) / loads;
      if (!(await rwDrive(truck, rwAlong(e, f0, -RW_LANE_UNITS * 0.1), 'Hauling crushed base to the road'))) return 'unreachable';
      rwSay(t, `${t.title}: tipping the base`, 'Bed up: the gravel goes down in a windrow for the grader.');
      if ((await rwTipTruck(truck, false, e)) === false) return 'unreachable';
      rwStoneOut(truck);
      rwUse('base', tonnes); rwUsedFor(J, 'base', tonnes);
      J.baseLoads += 1;
      rwSetStage(e, 'loose', f1);
      savePersistentBrainState();
      return false;
    }
    rwSay(t, `${t.title}: spreading the base`, 'The grader spreads the windrows into an even 150 mm layer.');
    return rwPass(t, 'grader', 'raked', 'Spreading and trimming the base course.');
  },
  async compactbase(t) {
    rwSay(t, `${t.title}: compacting the base`, 'A bit of water and the vibratory roller, until the base is hard as rock.');
    return rwPass(t, 'soilroller', 'basecompact', 'Rolling the base course.', { back: true });
  },
  async prime(t) {
    const J = t.data, need = rwNeeds(J);
    rwSay(t, `${t.title}: prime coat`, `About ${RW_PRIME_L_PER_M2} L of emulsion per square metre seals the base and makes the asphalt stick.`);
    const ok = await rwWalkWith(t, 'distributor', 'primed', 'Spray bar open, a steady walking pace.');
    if (!ok) return false;
    { const a = rwShare(J, need, 'prime'); rwUse('prime', a); rwUsedFor(J, 'prime', a); }
    return true;
  },
  async pave(t) {
    const J = t.data, e = rwEdit(t), need = rwNeeds(J);
    J.hmaDone = J.hmaDone || 0;
    if (J.runway) return rwyPaveSection(t);
    if (!hasItem(/hot.?mix asphalt/i)) {
      const r = await rwFreeFor(() => runAsphaltPlant(`For my ${J.runway ? 'runway' : 'road'} (${Math.round(J.hmaDone)} of ${need.hma} t laid).`, J.runway ? 'Hot Mix for the Runway' : 'Hot Mix for the Road'));
      if (r !== true) return r;
    }
    const truck = rwGearOwned('truck'), paver = rwGearOwned('paver');
    const f0 = Math.min(1, J.hmaDone / need.hma), f1 = Math.min(1, (J.hmaDone + HMA_TONNES) / need.hma);
    rwSay(t, `${t.title}: paving`, 'The truck backs up to the paver and tips the hot mix into the hopper.');
    // (the truck ahead of the paver, its tail to the hopper, the roller behind it: all three were sent to the one spot, and the truck never got
    // to the paver, BUG-572)
    const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, rot = Math.atan2(-(e.toZ - e.z), e.toX - e.x), long = v => (typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id] && typeof drvSize === 'function' ? drvSize(v, vehicleMeshes[v.id]).len : 9);
    const aheadOf = f => rwAlong(e, f + ((long(paver) + long(truck)) / 2 + 1.5) / len);
    // (no room for the truck past the road's end: the hopper is filled further back on the road, and the paver goes up to the joint with it full)
    const fills = [0, 3, 6, 9, 12, 15].map(d => f0 - d / len), fill = fills.find(f => f >= 0 && rwRoomFor(truck, aheadOf(f), rot)) ?? f0;
    // (he could not get to the paver or the truck: no mat laid, no hot mix counted as used)
    if (!(await rwDrive(paver, rwAlong(e, fill), 'Setting the paver at the joint'))) return 'unreachable';
    if (!(await rwDrive(truck, aheadOf(fill), 'Backing the hot mix up to the paver', { rotY: rot }))) return 'unreachable';
    // (the roller is brought up behind the paver before the mat goes down: a hot mat is never laid that it can't
    // get to, so whatever is laid is rolled, used and counted together)
    const roller = rwGearOwned('tandemroller');
    const behind = roller && rwAlong(e, fill - ((long(paver) + long(roller)) / 2 + 1.5) / len);
    if (roller && !(await rwDrive(roller, behind, 'Bringing the roller up behind the paver', undefined, RW_ARRIVE * 2))) return 'unreachable';
    if ((await rwTipTruck(truck, true)) === false) return 'unreachable';
    rwHopperLoaded(paver, true);
    await rwClearLine(e, [paver.id, ...(roller ? [roller.id] : [])]);   // (the empty truck out of the paver's way)
    const stop = rwWatch(e, 'hot', f0, f1);
    let laid;
    // (a mat that stopped short shows only as far as it really went, as in rwPass)
    try { laid = await rwDrive(paver, rwAlong(e, f1), 'Laying the mat with the paver'); } finally { stop(laid === true); rwHopperLoaded(paver, false); }
    if (!laid) return 'unreachable';
    const name = hotMixName && hotMixName();
    if (name) useUpItem(name, 1, { quiet: true, why: 'paving my road' });
    if (typeof plantReconcileLoads === 'function') plantReconcileLoads();
    // Breakdown rolling right behind the paver, while it's hot (the mat is laid and counted; if the roller
    // stops short he says so: the rest gets rolled on the next pass)
    J.hmaDone += HMA_TONNES;
    // (more to come: the paver stays at the joint for the next load and he rolls up to behind it. Sent off the line, and home where there was no room
    // beside it, it had to be hauled in again for every load, BUG-572)
    const more = J.hmaDone + 1e-6 < need.hma, up = more ? Math.max(0, f1 - ((long(paver) + long(roller || paver)) / 2 + 1.5) / len) : f1;
    if (roller && !more) await rwClearLine(e, [roller.id]);
    if (roller && !(await rwDrive(roller, rwAlong(e, up), 'Breakdown rolling while it is hot'))) state.speechBubble = 'The roller didn\'t get all the way along the new mat. I\'ll roll the rest on the next pass.';
    if (RW_GEAR.paver.skill) gainSkill(RW_GEAR.paver.skill[0], RW_GEAR.paver.skill[1], 5);
    savePersistentBrainState();
    if (J.hmaDone + 1e-6 < need.hma) return false;
    J.pavedAt = Date.now();
    return true;
  },
  async roll(t) {
    rwSay(t, `${t.title}: finish rolling`, 'Static passes with the tandem roller to iron out the marks.');
    const ok = await rwPass(t, 'tandemroller', 'asphalt', 'Finish rolling, vibration off.', { back: true });
    if (ok === true) t.data.pavedAt = Date.now();
    return ok;
  },
  async cure(t) {
    const J = t.data;
    const until = (J.pavedAt || Date.now()) + RW_CURE_MS * rwTimeScale;
    if (Date.now() < until) { agendaWait(t.id, { type: 'time', label: 'the new asphalt to cool and cure before the lines go on', until }); return 'waiting'; }
    return true;
  },
  async stripe(t) {
    const J = t.data, e = rwEdit(t), need = rwNeeds(J);
    rwSay(t, `${t.title}: line marking`, 'String line, then the striper: a dashed yellow centre line and white edge lines, glass beads dropped into the wet paint so they shine in headlights.');
    const ok = await rwWalkWith(t, 'striper', 'asphalt', 'Steady pace, 100 mm lines.');
    if (!ok) return false;
    if (J.runway) e.markedTo = rwSecRange(t)[1]; else e.marked = true;
    rwRender(e);
    ['paintyellow', 'paintwhite', 'beads'].forEach(k => { if (need[k]) { const a = rwShare(J, need, k); rwUse(k, a); rwUsedFor(J, k, a); } });
    return true;
  }
};

// The plants run only when he is free (js/plants.js plantFree): the job lets go of him for the run
async function rwFreeFor(fn) {
      const was = state.isPracticing;
      state.isPracticing = false;
      try { return await fn(); } finally { state.isPracticing = was; }
    }

let rwJobRunning = null;
// One piece of the current step. Returns true (did work), a reason string (waiting), or false.
async function rwRunTask(t) {
      if (rwJobRunning || !t || agendaClosed(t)) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      const key = rwStepKey(t), J = t.data;
      if (key === 'research') {
        const job = J.runway ? 'runway' : 'roadworks';
        if (!jobKnown(job)) {
          const r = await researchJob(job, J.runway ? 'Reading Up on Runways' : 'Reading Up on Road Building');
          if (!jobKnown(job)) return r === false ? false : 'researching';
          rwLearnGear();
        }
        agendaStep(t.id, 1, `I read how ${J.runway ? 'a runway' : 'a road'} is really built. Now the list of what it takes.`);
        return true;
      }
      if (key === 'order') {
        const req = rwSendList(t);
        state.speechBubble = req ? `I wrote out everything the job takes and sent it: ${req.lines.length} lines. I'll start each step when its machines and materials are here.` : 'I already have everything on the list!';
        rwSay(t, `${t.title}: parts list sent`, state.speechBubble);
        agendaStep(t.id, 2, req ? `I sent my human the parts list for ${t.title.toLowerCase()}: ${req.lines.slice(0, 4).map(l => rwPlain(l.name).replace(/ with .*$|:.*$|\(.*$/, '').trim()).join(', ')} and the rest.` : '');
        return true;
      }
      const block = rwStepBlocker(t, true);
      if (block) { agendaWait(t.id, block); return 'waiting'; }
      if (key === 'survey' && !J.reached) {
        // (survey: before the first stake; a line that was staked and is shut to the machines: below, back to the survey)
        if (!(await rwReachableLine(t))) { agendaWait(t.id, { type: 'machine', label: 'a place for the road my machines can get to', until: Date.now() + 5 * 60000 }); return 'waiting'; }
        J.reached = true;
      }
      if (!rwEdit(t)) {
        // The road's line on the ground, from the first stake on
        const e = { id: newEditId('road'), type: 'road', pro: true, surface: 'works', stage: null, prog: 0, x: J.x, z: J.z, toX: J.toX, toZ: J.toZ, width: J.width, at: Date.now(), why: String(t.why || '').slice(0, 160), task: t.id, runway: Boolean(J.runway) };
        state.worldEdits.push(e);
        J.editId = e.id;
      }
      const run = RW_STEP_RUN[key];
      if (!run) return false;
      rwJobRunning = t.id;
      if (J.runway && typeof runwayJobActive !== 'undefined') runwayJobActive = true;
      state.isPracticing = true;
      let r;
      try {
        await rwLetHimOut();
        rwKeepAt = [...new Set([...(RW_STEP_GEAR[key] || []), ...rwTurnOf(t, key)])].map(k => rwGearOwned(k)).filter(v => v && v.id).map(v => v.id);
        if (!J.runway) await rwClearLine(rwEdit(t), rwTurnOf(t, key).map(k => rwGearOwned(k)).filter(v => v && v.id).map(v => v.id), key === 'drain');
        r = await run(t);
      } finally {
        state.isPracticing = false;
        rwJobRunning = null;
        if (J.runway && typeof runwayJobActive !== 'undefined') runwayJobActive = false;
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
      }
      if (r === true) {
        // A runway is worked a section at a time: the step is done when the last section is
        if (J.runway && RWY_SECTIONED.has(key) && (J.sec || 0) + 1 < RWY_SECTIONS) { J.sec = (J.sec || 0) + 1; savePersistentBrainState(); return true; }
        J.sec = 0;
        // The field's own progress stage (agent/runway: field -> cleared -> graded -> base -> paved -> marked -> lit)
        const rwyStage = RWY_STEP_STAGE[key];
        if (J.runway && rwyStage && typeof RUNWAY_FIELD !== 'undefined' && RUNWAY_FIELD) RUNWAY_FIELD.stage = rwyStage;
        const label = rwStepName(t);
        if (t.step >= rwStepList(t).length - 1) { rwFinish(t); return true; }
        agendaStep(t.id, t.step + 1, `Done: ${label.toLowerCase()}. Next: ${rwStepName(t, t.step + 1).toLowerCase()}.`);
        if (typeof gainSkill === 'function') gainSkill('road building', J.runway ? 'building a runway' : 'building roads the proper way', 4);
        savePersistentBrainState();
        return true;
      }
      if (r === 'unreachable' && t.status === 'active') {
        // (only stakes so far and no way there for the machines at all: surveyed anew somewhere they can get to)
        const e = rwEdit(t);
        if (key === 'clear' && !J.runway && e && (!e.stage || e.stage === 'staked') && !(await rwMachinesReach(J)) && (await rwReachableLine(t))) {
          J.reached = true;
          agendaStep(t.id, RW_STEPS.findIndex(s => s[0] === 'survey'), 'My machines can\'t get to that line. I\'ll stake the road out somewhere they can.');
          savePersistentBrainState();
          return true;
        }
        // (he could not get a machine there: no materials were used; it waits, then he tries again)
        agendaWait(t.id, { type: 'machine', label: 'a clear way through for the machines', until: Date.now() + 5 * 60000 });
        savePersistentBrainState();
        return r;
      }
      if (typeof r === 'string' && t.status === 'active') {
        const b = rwStepBlocker(t, false);
        agendaWait(t.id, b || { type: 'plant', label: `my plant (${r.replace(/-/g, ' ')})`, until: Date.now() + 3 * 60000 });
      }
      savePersistentBrainState();
      return r === false ? true : r;   // a piece of a step done: carry on next time
    }

function rwLearnGear() {
      if (!state.knowHow) state.knowHow = {};
      Object.entries(RW_GEAR).forEach(([k, g]) => {
        if (g.existing) return;
        const rule = typeof knowHowRule === 'function' ? knowHowRule(g.ask) : null;
        if (rule && !state.knowHow[rule.key]) state.knowHow[rule.key] = { at: Date.now(), from: GROUND_JOBS.roadworks.wiki[0], how: rule.how };
      });
    }

function rwFinish(t) {
      const J = t.data, e = rwEdit(t);
      if (e) { e.surface = 'asphalt'; e.stage = null; e.prog = 1; e.marked = true; e.pavedAt = Date.now(); rwRender(e); }
      // A hand-built gravel path he rebuilt properly is replaced by the new road
      if (J.replaces) { const old = (state.worldEdits || []).find(x => x.id === J.replaces); if (old) { removeEditMesh(old.id); state.worldEdits = state.worldEdits.filter(x => x !== old); } }
      const need = rwNeeds(J), size = rwJobSize(J);
      const used = Object.keys(J.usedFor || {}).map(k => `${rwFmt(k, J.usedFor[k])} of ${RW_SUPPLIES[k] ? RW_SUPPLIES[k].label : k}`);
      agendaDone(t.id, `${J.runway ? 'The runway' : 'My road'} is finished: ${Math.round(size.lenM)} m surveyed, cleared, graded, drained, compacted, based, primed, paved with ${Math.round(J.hmaDone || need.hma)} t of hot mix from my own plant, rolled, cured and striped. Used up: ${used.join(', ')}.`);
      sayAndLog(J.runway ? 'Finished the runway' : 'Finished a proper road', J.runway ? '🛫' : '🛣️', J.runway ? 'Markings, lights and the windsock: the runway is done!' : 'A real road: crowned, drained, paved and striped.',
        `I built ${J.runway ? 'the runway' : 'a proper road'} the way a road crew would, one step after another, with the right machine for each. ${t.why || ''}`, J.runway ? 'Runway Finished' : 'Road Finished');
      if (J.runway && typeof RUNWAY_FIELD !== 'undefined') { RUNWAY_FIELD.developed = true; RUNWAY_FIELD.stage = 'lit'; }
      savePersistentBrainState();
    }

// --- Starting a road: an agenda task --------------------------------------------------------------------
function startRoadworks(from = null, to = null, why = '', opts = {}) {
      const open = agendaOpenTasks().filter(t => t.kind === 'roadwork' && !t.data.runway);
      if (open.length) return open[0];   // one road at a time: finish that one first
      let a = from, b = to;
      if (a && b) {
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len > RW_MAX_UNITS) b = { x: a.x + (b.x - a.x) * RW_MAX_UNITS / len, z: a.z + (b.z - a.z) * RW_MAX_UNITS / len };
        if (!opts.force && !rwRouteOk(a.x, a.z, b.x, b.z)) { const r = rwPickRoute(a); if (!r) return null; a = r.from; b = r.to; }
      } else {
        const r = rwPickRoute(state.botPos);
        if (!r) return null;
        a = r.from; b = r.to;
      }
      const data = { x: a.x, z: a.z, toX: b.x, toZ: b.z, width: RW_LANE_UNITS, replaces: opts.replaces || null };
      // (the rock on the line is planned now, from the line itself (js/blasting.js); if it can't be checked at the
      // moment (someone or something in the way) it is left unchecked and checked again at the clearing step)
      if (typeof blastRouteCheck === 'function') {
        const c = blastRouteCheck(a.x, a.z, b.x, b.z, RW_LANE_UNITS);
        if (c) Object.assign(data, { blasts: c.blasts.map(p => ({ x: p.x, z: p.z })), blastsChecked: true, blastsRules: typeof BLAST_RULES_V !== 'undefined' ? BLAST_RULES_V : 0 });
      }
      const lenM = Math.round(rwJobSize(data).lenM);
      const t = agendaAdd({ ref: 'road:' + Date.now().toString(36), kind: 'roadwork', title: `Build a ${lenM} m paved road`, emoji: '🛣️', why: why || 'A real road, built properly', priority: 3,
        steps: RW_STEPS.map(s => s[1]), step: jobKnown('roadworks') ? 1 : 0, data });
      state.speechBubble = `I want to build a real ${lenM} m road, the proper way: survey, grade, drain, base, pave, stripe.`;
      renderAllUI();
      return t;
    }

agendaRegisterKind('roadwork', {
  label: 'roadwork',
  check: t => {
    if (rwStepKey(t) === 'cure') return Date.now() >= ((t.data.pavedAt || 0) + RW_CURE_MS * rwTimeScale) ? true : { waitingFor: { type: 'time', label: 'the new asphalt to cool and cure before the lines go on' } };
    const b = rwStepBlocker(t, false);
    return b ? { waitingFor: b } : true;
  },
  resume: t => rwRunTask(t)
});

// --- The crushed base he tips (BUG-820) --------------------------------------------------------------------
// It is the same stone everywhere: in the box, falling out of it, as the heap and spread (RW_STAGE_LOOK.loose). It was brown earth till the grader came
// (still: false, the picture goes with the truck)
function rwStoneMat(hot = false) { const o = hot ? { color: 0x1b1b1e, rough: 0.6, scale: 1.6 } : { color: RW_STAGE_LOOK.loose.color, ...RW_STONE }; return typeof floorMaterial === 'function' ? floorMaterial(hot ? 'gravel' : 'ballast', { ...o, still: false }) : new THREE.MeshStandardMaterial({ color: o.color, roughness: o.rough || 1 }); }
function rwStoneIn(truck) { truck.load = 1; truck.stone = true; delete truck.rock; if (typeof renderVehicles3D === 'function') renderVehicles3D(); }
function rwStoneOut(truck) { truck.load = 0; delete truck.stone; if (typeof renderVehicles3D === 'function') renderVehicles3D(); }
// The load in the box is stone, hot mix ('hot': black, the dust on the earth's material made it a light grey) or, null, earth again (js/plants.js asks every frame)
function rwStoneLoad(mesh, kind) {
      const D = mesh.userData; if (kind === (D.loadKind || null)) return;
      if (!D.earthMat) D.earthMat = mesh.material;
      mesh.material = kind ? rwStoneMat(kind === 'hot') : D.earthMat; D.loadKind = kind; if (!kind) D.earthMat = null;
    }
// What falls from the box's tail: loose stones or lumps of its own kind, each on its own, never one lump. One mesh a kind, used again for every shovelful
const TRUCK_LOOSE = { stone: { color: 0x9a948a, dust: 0xa9a7a2, n: 110, r: [0.022, 0.05] }, earth: { color: 0x7a4b2a, dust: 0x7d5a38, n: 90, r: [0.025, 0.11] }, hot: { color: 0x1d1d20, dust: 0x3a3a3e, n: 110, r: [0.022, 0.055] } };
const truckLooseMade = {};
const rwDice = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5; return s - Math.floor(s); };
function rwStonesAt(at, color, name) {
      const m = shotRockMesh(at, name), C = m.geometry.attributes.color, c = new THREE.Color(color), k = [c.r, c.g, c.b].map((v, j) => v / SHOT_ROCK_RGB[j]);
      for (let i = 0; i < C.count; i++) { const t = 0.72 + 0.56 * rwDice(Math.floor(i / 60), 9); C.setXYZ(i, C.getX(i) * k[0] * t, C.getY(i) * k[1] * t, C.getZ(i) * k[2] * t); }   // (60: the corners of one stone; some light, some dark)
      m.castShadow = false; m.userData.castLocked = true; return m;
    }
function truckLoose(kind) {
      const K = TRUCK_LOOSE[kind]; if (typeof shotRockMesh !== 'function') return null;
      if (!truckLooseMade[kind]) truckLooseMade[kind] = rwStonesAt(Array.from({ length: K.n }, (_, i) => [(rwDice(i, 1) - 0.5) * 0.45, (rwDice(i, 2) - 0.5) * 0.9, (rwDice(i, 3) - 0.5) * 2.9, K.r[0] + (K.r[1] - K.r[0]) * rwDice(i, 4) ** 2]), K.color, 'loose load falling');
      return truckLooseMade[kind].clone();
    }
function truckPour(kind, from, to, turn) {
      if (typeof scene === 'undefined' || !scene || typeof keloTween !== 'function') return;
      const s = truckLoose(kind); if (!s) return;
      const y1 = getIslandGroundHeight(to.x, to.z) + 0.1, drop = Math.max(0.2, from.y - y1), side = Math.random() < 0.5 ? Math.PI : 0, off = (Math.random() - 0.5) * 0.3; s.rotation.y = turn + side; s.position.copy(from); scene.add(s);
      keloTween(Math.sqrt(2 * drop / 16) * 1000, k => { s.position.set(from.x + (to.x - from.x) * k + off * k, from.y - drop * k * k, from.z + (to.z - from.z) * k + off * k); s.scale.set(1 + 0.8 * k, 0.7 + 0.9 * k, 1 + 0.12 * k); }).then(() => scene.remove(s));
    }
// Its heap: the ground is raised there (js/earthworks.js) and the road remembers by how much, cell by cell (c: x, z, hundredths of a unit in turn), so that the
// grader takes it down again to the very ground there was. k: how much of it still lies there
function rwHeapAdd(e, at, r, vol) {
      const n = Math.ceil(r / EARTH_CELL) + 1, gx = Math.floor(at.x / EARTH_CELL), gz = Math.floor(at.z / EARTH_CELL), was = [];
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) was.push([gx + i, gz + j, Math.round(earthCell(gx + i, gz + j) * 100)]);
      const h = vol * 3 / (Math.PI * r * r); earthAdd(at.x, at.z, r, h);
      if (!e) return;
      const H = e.heaps || (e.heaps = []); let L = H.find(q => q.k === 1 && Math.hypot(q.x - at.x, q.z - at.z) < 0.05);
      if (!L) H.push(L = { x: Math.round(at.x * 100) / 100, z: Math.round(at.z * 100) / 100, r, k: 1, c: [] });
      const sum = new Map(); for (let i = 0; i < L.c.length; i += 3) sum.set(L.c[i] + ',' + L.c[i + 1], L.c[i + 2]);
      for (const [x, z, w] of was) { const d = Math.round(earthCell(x, z) * 100) - w; if (d) sum.set(x + ',' + z, (sum.get(x + ',' + z) || 0) + d); }
      L.c = [...sum].flatMap(([q, d]) => [...q.split(',').map(Number), d]);
      rwRender(e);
    }
// The grader has come as far as f: what lay behind its blade is down
function rwHeapsSpread(e, f, done = false) {
      if (!e.heaps || !e.heaps.length) return;
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, at = f * len; let moved = false;
      for (const L of e.heaps) {
        const s = ((L.x - e.x) * (e.toX - e.x) + (L.z - e.z) * (e.toZ - e.z)) / len;
        const k = done && (f >= 1 || s < at + L.r) ? 0 : Math.max(0, Math.min(L.k, (s + L.r - at) / (2 * L.r)));
        if (L.k - k < 0.02 && k > 0) continue;
        for (let i = 0; i < L.c.length; i += 3) earthSet(L.c[i], L.c[i + 1], earthCell(L.c[i], L.c[i + 1]) - (Math.round(L.c[i + 2] * L.k) - Math.round(L.c[i + 2] * k)) / 100);
        L.k = k; moved = true; earthVersion++; earthDirty(L.x, L.z, L.r + 1); earthFlush(true);
      }
      if (moved) { e.heaps = e.heaps.filter(L => L.k > 0); if (!e.heaps.length) delete e.heaps; }
    }
// Single stones all over it, at its foot and a little way round it, light and dark: it ends as poured stone does, not at a line (one mesh, one draw)
const RW_HEAP_STONES = 1100; let rwHeapStone = null;
function rwHeapStones(L) {
      if (typeof THREE.InstancedMesh !== 'function') return null;
      if (!rwHeapStone) { const g = new THREE.IcosahedronGeometry(1, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.8 + 0.35 * rwDice(Math.round(P.getX(i) * 50 + P.getY(i) * 170 + P.getZ(i) * 330), 2); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.75, P.getZ(i) * k); } g.computeVertexNormals(); rwHeapStone = { g, m: new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }) }; }
      const q = new THREE.InstancedMesh(rwHeapStone.g, rwHeapStone.m, RW_HEAP_STONES), o = new THREE.Object3D(), c = new THREE.Color(), pale = new THREE.Color(0xbab3a8), dark = new THREE.Color(0x6c675f);
      for (let i = 0; i < RW_HEAP_STONES; i++) {
        const a = rwDice(i, 5) * Math.PI * 2, u = rwDice(i, 6), on = i < 720, d = L.r * (on ? Math.sqrt(u) : 0.92 + 0.38 * u * u), x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d, r = 0.022 + 0.04 * rwDice(i, 7) ** 2;
        o.position.set(x, getIslandGroundHeight(x, z) + (d < L.r * 0.97 ? 0.085 : 0.03) + r * 0.3, z); o.rotation.set(rwDice(i, 8) * 0.8, rwDice(i, 9) * 6, rwDice(i, 10) * 0.8); o.scale.setScalar(r); o.updateMatrix();
        q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.copy(dark).lerp(pale, rwDice(i, 11)));
      }
      q.name = 'road bed'; q.receiveShadow = true; q.userData.castLocked = true; q.userData.solidPass = 'loose stones'; q.userData.keepShared = true; if (q.computeBoundingSphere) q.computeBoundingSphere(); return q;
    }
// The stone over the raised ground, its rim a little uneven and down in the ground round it
function rwHeapGeo(L) {
      const rings = 9, n = 28, pos = [L.x, getIslandGroundHeight(L.x, L.z) + 0.09, L.z], idx = [];
      for (let i = 1; i <= rings; i++) for (let j = 0; j < n; j++) {
        const a = j / n * Math.PI * 2, d = L.r * 1.0 * i / rings * (1 + 0.07 * i / rings * Math.sin(a * 5 + L.x) + 0.04 * i / rings * Math.sin(a * 11 + L.z)), x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d;
        pos.push(x, getIslandGroundHeight(x, z) + (i === rings ? -0.04 : 0.085 + 0.022 * Math.sin(i * 7.3 + j * 4.1)), z);
        const o = 1 + (i - 1) * n + j, p = 1 + (i - 1) * n + (j + 1) % n;
        if (i === 1) idx.push(0, p, o); else idx.push(o - n, p - n, o, p - n, p, o);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }

// --- Drawing his road at each stage ------------------------------------------------------------------------
// floor: which ground it is (js/floors.js: real size, wet in the rain, snow on it in winter)
const RW_SHOULDER = 0.6;                     // the gravel past the asphalt on each side, 37 cm: the base is laid that much wider
// (crushed stone of 20 to 40 mm: every stone seen, light and dark ones)
const RW_STONE = { scale: 0.95, contrast: 1.6, relief: 2.6, stains: 0.1 };
const RW_STAGE_LOOK = {
  staked: null,
  cleared: { color: 0x6b4a2b, lift: 0.01, wide: 1.2, floor: 'soil' },
  graded: { color: 0x8a6a45, lift: 0.015, wide: 1.2, floor: 'soil' },
  subgrade: { color: 0x7a5c3c, rough: 0.92, lift: 0.02, wide: 1.2, floor: 'soil' },
  loose: { color: 0x857f76, lift: 0.05, wide: 1.2, floor: 'ballast', more: RW_STONE, bumpy: true },
  raked: { color: 0x857f76, lift: 0.04, wide: 1.2, floor: 'ballast', more: RW_STONE },
  basecompact: { color: 0x9a948e, rough: 0.92, lift: 0.04, wide: 1.2, floor: 'gravel' },
  primed: { color: 0x3a2a1c, rough: 0.35, lift: 0.045, wide: 0, floor: 'asphalt' },
  hot: { color: 0x161618, rough: 0.55, lift: 0.07, wide: 0, floor: 'asphalt' },
  asphalt: { color: 0x3a3a3c, rough: 0.92, lift: 0.07, wide: 0, floor: 'asphalt' }
};
const rwMatCache = {};
// The earth and gravel beside his roads: the floors' own pictures (js/surfaces.js) and the snow of the season, one look at the picture a pixel (its edge is
// ragged by the same look, not see-through). Laid as floors (js/floors.js) and as a layer over the ground they cost 7 to 12 % of a frame beside the road.
// How wet it is every lit material knows (js/matterstate.js)
function rwEarthMat(surface, drifted = false, color = 0xffffff) {
      const S = SURFACES[surface], D = surfaceDrawn(S.drawn), m = new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 1 });
      const U = { rwPic: { value: D.map }, rwMean: { value: D.mean }, rwTile: { value: 1 / (S.tile * 1.6) }, keloSnow: typeof SEASON_SNOW !== 'undefined' ? SEASON_SNOW : { value: 0 } };
      const photo = P => { U.rwPic.value = P.map; U.rwMean.value = S.mean ? (S.mean[0] + S.mean[1] + S.mean[2]) / 3 : 0.5; };
      if (typeof surfacePhoto === 'function') { const P = surfacePhoto(surface, photo); if (P) photo(P); }
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRwXZ;').replace('#include <project_vertex>', '#include <project_vertex>\nvRwXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRwXZ; uniform sampler2D rwPic; uniform float rwMean; uniform float rwTile; uniform float keloSnow;')
          .replace('#include <color_fragment>', `float rwLum = dot(texture2D(rwPic, vRwXZ * rwTile).rgb, vec3(0.3333)) / rwMean;
  #ifdef USE_COLOR_ALPHA
  if (vColor.a < 0.98 && vColor.a < rwLum * 0.62) discard;
  #endif
  diffuseColor.rgb *= vColor.rgb * clamp(rwLum, 0.35, 1.9);
  if (keloSnow > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.85, 0.91), keloSnow * ${drifted ? 'min(1.0, 0.78 + 0.25 * rwLum)' : 'smoothstep(0.7, 1.5, rwLum) * 0.8'});`);
      };
      m.customProgramCacheKey = () => 'rw-earth' + (drifted ? '-drifted' : '');
      Object.assign(m.userData, { floor: surface, finish: 'floor', lookWear: true, lookWeather: 'none (a floor)', keepLook: true });
      return m;
    }
function rwMat(key, look) {
      if (rwMatCache[key]) return rwMatCache[key];
      // (new asphalt has no cracks, stains or patches yet)
      const m = look.earth ? rwEarthMat(look.earth, look.drifted, look.color) : look.floor && typeof floorMaterial === 'function' ? floorMaterial(look.floor, { color: look.color, snow: true, ...look.more, ...(look.rough ? { rough: look.rough } : {}), ...(look.floor === 'asphalt' ? { wear: 0.15, stains: 0, cracks: 0 } : {}), ...(look.plain ? { size: null } : {}), ...(look.drifted ? { drifted: true } : {}), ...(look.extra ? { extra: look.extra } : {}) })
        : new THREE.MeshStandardMaterial({ color: look.color, roughness: look.rough || 1, ...look.extra });
      rwMatCache[key] = m;
      return m;
    }
// Along both sides of his road: strips at `cols` [out from the asphalt's edge, height over the ground, colour, how much of it is there 0..1], as one
// mesh. at(side, d) may bend a row: { out, up, on } (pushed out, times its height, times how much is there). steep: its sides are lit that much steeper
function rwVergeGeo(e, W, cols, step, at = null, steep = 1) {
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z), dx = (e.toX - e.x) / (len || 1), dz = (e.toZ - e.z) / (len || 1), n = Math.max(1, Math.round(len / step)), pos = [], up = [], col = [], idx = [], c = new THREE.Color(), J = cols.length;
      for (const s of [-1, 1]) {
        let prev = -1;
        for (let i = 0; i <= n; i++) {
          const d = len * i / n, mid = (W / 2 + cols[J >> 1][0]) * s;
          if (offLimits(e.x + dx * d + dz * mid, e.z + dz * d - dx * mid, -0.6)) { prev = -1; continue; }
          const base = pos.length / 3, q = at ? at(s, d, len) : null;
          cols.forEach(([o, y, hex, on], j) => {
            const w = (W / 2 + o + (q ? q.out * j / (J - 1) : 0)) * s, x = e.x + dx * d + dz * w, z = e.z + dz * d - dx * w, lift = y * (q && y < 0 ? q.up : 1);
            pos.push(x, getIslandGroundHeight(x, z) + lift * steep, z); up.push(lift * (1 - steep)); c.setHex(hex); col.push(c.r, c.g, c.b, on * (q ? q.on : 1));
          });
          if (prev >= 0) for (let j = 0; j < J - 1; j++) { const a = prev + j, b = base + j; if (s > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); }
          prev = base;
        }
      }
      if (!idx.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
      const p = g.attributes.position; for (let i = 0; i < up.length; i++) p.setY(i, p.getY(i) + up[i]);
      return g;
    }
// Where his road ends in the grass its gravel goes on a little past the asphalt, its edge uneven (not where it meets one of the valley's roads)
function rwEndGeo(e, W) {
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len, pos = [], col = [], idx = [], c = new THREE.Color(), rows = [[-0.12, 0.036, 0xa59a86, 1], [0.05, 0.05, 0xa59a86, 1], [0.45, 0.03, 0x9a8f7c, 1], [0.9, 0.004, 0x877c69, 0]], n = 12;
      for (const s of [-1, 1]) {
        const X = s < 0 ? e.x : e.toX, Z = s < 0 ? e.z : e.toZ; if (offLimits(X + dx * s, Z + dz * s, -0.6) || (typeof roadSurfaceTopAt === 'function' && roadSurfaceTopAt(X + dx * s * 0.6, Z + dz * s * 0.6) !== null)) continue;
        const base = pos.length / 3;
        for (let i = 0; i <= n; i++) rows.forEach(([o, y, hex, on], j) => {
          const w = (i / n * 2 - 1) * (W / 2 + RW_SHOULDER * (1 - 0.35 * Math.max(0, j - 1))), d = (o + (j > 1 ? rwWaver(w * 1.7, s) * 0.13 : 0)) * s, x = X + dx * d + dz * w, z = Z + dz * d - dx * w;
          pos.push(x, getIslandGroundHeight(x, z) + y, z); c.setHex(hex); col.push(c.r, c.g, c.b, on);
        });
        for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = base + i * 4 + j, b = a + 4; if (s > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
      }
      if (!idx.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
    }
// A ditch: from the gravel's edge down to its floor, 9 cm under the ground, and up into the grass, the earth's edge uneven and thinning out; its two
// ends run out. (Only drawn so deep: what his machines and he stand on is the ground beside it)
const RW_DITCH = [[0.5, 0.004, 0x5f5446, 1], [0.78, -0.03, 0x665a4a, 0.75], [1.05, -0.13, 0x463b2f, 1], [1.3, -0.145, 0x3a3027, 1], [1.55, -0.12, 0x4a3f33, 1], [1.85, -0.03, 0x665a4a, 0.66], [2.15, 0.006, 0x665a4a, 0]];
const rwWaver = (d, s) => Math.sin(d * 1.1 + s * 2) * 0.5 + Math.sin(d * 2.7 + s * 5 + 1.3) * 0.3 + Math.sin(d * 6.1 + s) * 0.2;
function rwDitchAt(s, d, len) { const r = Math.max(0, Math.min(1, Math.min(d, len - d) / 1.4)), k = r * r * (3 - 2 * r); return { out: rwWaver(d, s) * 0.16, up: k, on: k * (0.9 + 0.1 * rwWaver(d * 1.7, s + 3)) }; }
// The culvert's end in the ditch's side: a straight block of concrete at one height (every point of it laid on the dug ground, it bent like cloth), its top
// level with the highest ground along it, its face down the slope with the pipe's mouth in it, its ends and foot down in the soil, that lies against it
const RW_HEADWALL = { half: 0.8, back: 0.62, front: 0.81, foot: 1.16, top: 0.062, face: -0.125, deep: 0.7 };
function rwCulvertGeo(e, W) {
      const H = RW_HEADWALL, len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len, pos = [], col = [], nor = [], idx = [], c = new THREE.Color();
      for (const s of [-1, 1]) {
        const at = (o, u) => { const w = (W / 2 + o) * s, d = e.culvert.d * len + u; return [e.x + dx * d + dz * w, e.z + dz * d - dx * w]; };
        const high = o => Math.max(...[-1, -0.5, 0, 0.5, 1].map(u => getIslandGroundHeight(...at(o, u * H.half)))), top = Math.max(high(H.back), high(H.front)) + H.top, foot = high(H.foot) + H.face;
        // (a flat face: its corners [out, along, height] in turn round it, the way it looks; its ends and foot take some of the sky's light: straight sideways they were black)
        const face = (Q, out, up, along, hex) => { const n0 = pos.length / 3, n = [dz * s * out + dx * along, up, -dx * s * out + dz * along]; for (const [o, u, y] of Q) { const [x, z] = at(o, u); pos.push(x, y, z); c.setHex(hex); col.push(c.r, c.g, c.b); nor.push(...n); }
          const [A, B, C] = [0, 1, 2].map(i => new THREE.Vector3(...pos.slice((n0 + i) * 3, (n0 + i) * 3 + 3))), flip = B.sub(A).cross(C.sub(A)).dot(new THREE.Vector3(...n)) < 0; for (let i = 1; i < Q.length - 1; i++) flip ? idx.push(n0, n0 + i + 1, n0 + i) : idx.push(n0, n0 + i, n0 + i + 1); };
        const h = H.half, low = Math.min(top, foot) - H.deep, run = H.foot - H.front, slope = Math.hypot(run, top - foot) || 1, fo = (top - foot) / slope, fu = run / slope;
        face([[H.back, -h, top], [H.back, h, top], [H.front, h, top], [H.front, -h, top]], 0, 1, 0, 0xffffff);
        face([[H.front, -h, top], [H.front, h, top], [H.foot, h, foot], [H.foot, -h, foot]], fo, fu, 0, 0x9a948a);
        face([[H.foot, -h, foot], [H.foot, h, foot], [H.foot, h, low], [H.foot, -h, low]], 0.8, 0.6, 0, 0x837d72);
        face([[H.back, -h, top], [H.back, h, top], [H.back, h, low], [H.back, -h, low]], -1, 0, 0, 0xa39d92);
        for (const k of [-1, 1]) face([[H.back, k * h, top], [H.front, k * h, top], [H.foot, k * h, foot], [H.foot, k * h, low], [H.back, k * h, low]], 0, 0.6, k * 0.8, 0xa39d92);
        // (the mouth: 45 cm across, in the face, a hair before it)
        const mid = 0.985, r = Math.min(0.12, run / 2 - 0.04), y = o => top + (foot - top) * (o - H.front) / run + 0.006;
        face(Array.from({ length: 16 }, (_, k) => { const a = k / 16 * Math.PI * 2, o = mid + r * Math.cos(a); return [o, Math.sin(a) * 0.3, y(o)]; }), fo, fu, 0, 0x070707);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
    }
// A survey stake stands in the ground at `at`; pushed over by a machine it leans the way it was pushed, bent: [that way, how far] (radians), and
// stays so (e.bent in the road's edit, saved with it). BUG-568: the compactor drove straight through them as it turned onto its road and off it
const RW_STAKE = 0.6, rwStakeRows = new Map(), _rwStakeAxis = { v: null };
function rwStakeLean(at, bent) {
      const { o, f } = at, a = bent ? bent[1] : 0, dx = bent ? Math.sin(bent[0]) : 0, dz = bent ? Math.cos(bent[0]) : 0, up = Math.cos(a), out = Math.sin(a), on = (q, h) => {
        q.position.set(at.x + dx * out * h, at.y + Math.max(up * h, 0.025 * out), at.z + dz * out * h);
        q.quaternion.setFromAxisAngle((_rwStakeAxis.v || (_rwStakeAxis.v = new THREE.Vector3())).set(dz, 0, -dx), a);
      };
      on(o, RW_STAKE / 2); on(f, 0.58);
    }
// How far a machine's side stands past the stake, and which way it pushes it: out over its nearest side. l: the stake in the machine's frame, size: drvSize
function rwStakePush(size, a, b) {
      const L = size.len / 2 - Math.abs(a - (size.cx || 0)), W = size.half - Math.abs(b);
      return L <= 0 || W <= 0 ? null : L < W ? { in: L, a: Math.sign(a - (size.cx || 0)) || 1, b: 0 } : { in: W, a: 0, b: Math.sign(b) || 1 };
    }
function rwStakesFrame() {
      if (!rwStakeRows.size || !state.riding) return;
      const v = state.vehicles.find(q => q.id === state.riding), m = v && vehicleMeshes[v.id]; if (!m || (m.userData.alt || 0) > 1) return;
      const size = drvSize(v, m), C = Math.cos(m.rotation.y), S = Math.sin(m.rotation.y), far = size.len / 2 + Math.abs(size.cx || 0) + size.half;
      for (const [id, g] of rwStakeRows) {
        if (!g.parent) { rwStakeRows.delete(id); continue; }
        const R = g.userData.stakes; let moved = false;
        for (let i = 0; i < R.stakes.length; i++) {
          const at = R.stakes[i], x = at.x - m.position.x, z = at.z - m.position.z; if (Math.abs(x) > far || Math.abs(z) > far) continue;
          const push = rwStakePush(size, x * C - z * S, x * S + z * C); if (!push) continue;
          const lean = push.in >= RW_STAKE ? Math.PI / 2 : Math.asin(push.in / RW_STAKE), was = (R.e.bent || {})[i]; if (was && was[1] >= lean - 0.01) continue;
          const way = was ? was[0] : Math.atan2(push.a * C + push.b * S, -push.a * S + push.b * C);
          (R.e.bent || (R.e.bent = {}))[i] = [+way.toFixed(2), +lean.toFixed(2)]; rwStakeLean(at, R.e.bent[i]);
          at.o.updateMatrix(); at.f.updateMatrix(); R.lath.setMatrixAt(i, at.o.matrix); R.tape.setMatrixAt(i, at.f.matrix); moved = true;
        }
        if (moved) R.lath.instanceMatrix.needsUpdate = R.tape.instanceMatrix.needsUpdate = true;
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(rwStakesFrame);
// The drawn ground stays under the bed as it is really drawn, straight from one of its points to the next (js/roads.js). Kept under another strip, with its
// points elsewhere, a ridge between two ditches stood through the graded bed as a patch of grass. Again when the ground was dug since, or it lies lower
const rwBeds = new Map();
function rwBedKeepsGround(e, look, geo) {
      if (typeof groundStaysUnder !== 'function') return;
      const p = geo.attributes.position; let sum = 0; for (let i = 0; i < p.count; i++) sum += (p.getY(i) - look.lift) * (1 + (i * 7919 % 97) / 97);
      const id = `bed:${e.id}:${look.wide}:${p.count}:${sum.toFixed(1)}`, low = rwBeds.get(id);
      if (low !== undefined && low <= look.lift + 0.005) return;
      rwBeds.set(id, look.lift); groundStaysUnder(`${id}:${look.lift}`, geo);
    }
// The ground was moved there (js/earthworks.js earthFlush): the roads he is building on it are laid on it as it is now, once it has been still for a
// second. Until something else drew them anew, the grass stood through the bed along the ditches he had just dug, a minute long
const rwMoved = { ids: new Set(), at: 0 };
function rwGroundMoved(x, z, r) {
      for (const e of state.worldEdits || []) {
        if (e.type !== 'road' || !e.pro || !editMeshes[e.id]) continue;
        const dx = e.toX - e.x, dz = e.toZ - e.z, k = Math.max(0, Math.min(1, ((x - e.x) * dx + (z - e.z) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(e.x + dx * k - x, e.z + dz * k - z) < r + (e.width || RW_LANE_UNITS) / 2 + 2) { rwMoved.ids.add(e.id); rwMoved.at = performance.now(); }
      }
    }
function rwMovedFrame() {
      if (!rwMoved.ids.size || performance.now() - rwMoved.at < 1000) return;
      const ids = [...rwMoved.ids]; rwMoved.ids.clear();
      for (const id of ids) { const e = (state.worldEdits || []).find(q => q.id === id); if (e && editMeshes[id]) rwRender(e); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(rwMovedFrame);
function proRoadMesh(e) {
      const g = new THREE.Group();
      const W = e.width || RW_LANE_UNITS, len = Math.hypot(e.toX - e.x, e.toZ - e.z);
      // (a whole number of steps: the asphalt stopped up to 0.6 short of its own end, bare grass between it and the gravel)
      const about = len > 200 ? 4 : 0.6, step = len / Math.max(1, Math.round(len / about)) || about;
      const done = e.surface === 'asphalt';
      const cur = done ? 'asphalt' : e.stage, prev = done ? null : e.prev, prog = done ? 1 : (e.prog ?? 1);
      const strip = (stage, from, to) => {
        const look = RW_STAGE_LOOK[stage];
        if (!look || to <= from) return;
        const geo = roadRibbon(e, W + look.wide, d => look.lift + (look.bumpy ? 0.03 + Math.sin(d * 5) * 0.025 : 0), step, d => d >= from * len - 1e-6 && d <= to * len + 1e-6);
        if (!geo) return;
        if (from <= 0 && to >= 1) rwBedKeepsGround(e, look, geo);
        const m = new THREE.Mesh(geo, rwMat(stage, look));
        m.receiveShadow = true;
        m.name = 'road bed';   // (ground to drive and walk on: js/solid.js)
        g.add(m);
      };
      strip(cur, 0, prog);
      if (prev) strip(prev, prog, 1);
      for (const L of e.heaps || []) { const m = new THREE.Mesh(rwHeapGeo(L), rwMat('loose', RW_STAGE_LOOK.loose)); m.name = 'road bed'; m.receiveShadow = true; g.add(m); const q = rwHeapStones(L); if (q) g.add(q); }   // (the base he has tipped: stone)
      // The gravel shoulders beside the asphalt, down to the ground (before it the base lies as wide, RW_STAGE_LOOK)
      const paved = ['primed', 'hot', 'asphalt'].includes(cur) || ['primed', 'hot', 'asphalt'].includes(prev), side = (geo, key, look, name) => { if (geo) g.add(Object.assign(new THREE.Mesh(geo, rwMat(key, look)), { name, receiveShadow: true, renderOrder: -2, userData: { castLocked: true, noShadow: true } })); };   // (drawn before the ground (js/roads.js: -1) and solid, its edge a grain, not a haze: the ground under it is not worked out as well. As a layer over it, it cost 7 to 12 % of a frame)
      if (paved && !e.runway) side(rwVergeGeo(e, W, [[-0.12, 0.036, 0xa59a86, 1], [0.05, 0.05, 0xa59a86, 1], [0.4, 0.034, 0x9a8f7c, 1], [RW_SHOULDER + 0.06, 0.004, 0x877c69, 1]], 1.1, (s, d) => ({ out: rwWaver(d * 2.1, s) * 0.07, up: 1, on: 1 })), 'shoulder', { floor: 'gravel', color: 0xffffff, extra: { vertexColors: true } }, 'road shoulder');
      if (cur === 'asphalt' && !e.runway) side(rwEndGeo(e, W), 'end', { earth: 'gravel' }, 'road shoulder');
      // Drainage: the side ditches and the culvert with its headwalls
      if (e.ditches) {
        const geo = rwVergeGeo(e, W, RW_DITCH, len > 200 ? step : 0.9, rwDitchAt, 1.7);
        // (the drawn ground lies under it, at every level: js/roads.js)
        if (geo && typeof groundStaysUnder === 'function') groundStaysUnder(`ditch:${e.id}:${e.x},${e.z},${e.toX},${e.toZ}`, geo);
        side(geo, 'ditch', { earth: 'soil', drifted: true }, 'road ditch');
      }
      // (the pipe and the walls themselves are under the ground, where nobody sees them: a real headwall's top is level with the shoulder. Drawn as
      // solid blocks 5 and 10 cm under it his machines, that turn off the road over them, went through them: BUG-572)
      if (typeof rwDrainOpen === 'function' && rwDrainOpen(e)) g.add(rwDrainMesh(e));
      if (e.culvert && e.headwalls && !e.runway) side(rwCulvertGeo(e, W), 'culvert', { earth: 'floorconcrete', color: 0xb4b2ab }, 'road culvert top');
      // Survey stakes with orange flagging along both edges (gone once the base is down)
      const staked = ['staked', 'cleared', 'graded', 'subgrade'].includes(cur) || ['staked', 'cleared', 'graded', 'subgrade'].includes(prev);
      if (staked && typeof perfInstances === 'function') {
        const posts = [], flags = [], stakes = [];
        const reach = cur === 'staked' ? prog : 1;
        for (let d = 0; d <= len * reach; d += Math.max(4.8, len / 60)) {
          [-1, 1].forEach(s => {
            const p = rwAlong(e, d / (len || 1), s * (W / 2 + 0.35));
            const y = getIslandGroundHeight(p.x, p.z);
            const o = new THREE.Object3D(), f = new THREE.Object3D(), at = { x: p.x, y, z: p.z, o, f };
            rwStakeLean(at, (e.bent || {})[stakes.length] || null); stakes.push(at); posts.push(o); flags.push(f);
          });
        }
        if (posts.length) {
          const lath = perfInstances(new THREE.BoxGeometry(0.05, 0.6, 0.05), new THREE.MeshStandardMaterial({ color: 0xd6b98c, roughness: 0.9 }), posts, { castShadow: true });
          const tape = perfInstances(new THREE.BoxGeometry(0.12, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }), flags);
          lath.userData.pushedOver = tape.userData.pushedOver = true;   // (by any machine, js/vehiclesolid.js)
          lath.name = 'survey stake'; tape.name = 'survey flag';
          g.add(lath, tape); g.userData.stakes = { e, stakes, lath, tape }; rwStakeRows.set(e.id, g);
        }
      }
      // Lines: a dashed yellow centre line and white edge lines (a road), or runway markings
      if (e.marked && !e.runway) {
        const lift = RW_STAGE_LOOK.asphalt.lift + 0.012, top = roadRibbonTop(e, W + RW_STAGE_LOOK.asphalt.wide, step);
        const dash = 3 * RW_UNITS_PER_M, gap = 6 * RW_UNITS_PER_M;
        const c = roadRibbon(e, 0.16, () => lift, step / 2, d => d % (dash + gap) < dash, top);
        if (c) g.add(Object.assign(new THREE.Mesh(c, rwMat('yellow', { color: 0xf2bf1d, rough: 0.7, floor: 'asphalt' })), { name: 'road lines' }));
        [-1, 1].forEach(s => {
          const off = (W / 2 - 0.25) * s, dx = (e.toX - e.x) / (len || 1), dz = (e.toZ - e.z) / (len || 1);
          const side = { ...e, x: e.x + dz * off, z: e.z - dx * off, toX: e.toX + dz * off, toZ: e.toZ - dx * off };
          const geo = roadRibbon(side, 0.16, () => lift, step / 2, null, top);
          if (geo) g.add(Object.assign(new THREE.Mesh(geo, rwMat('white', { color: 0xf1efe8, rough: 0.7, floor: 'asphalt' })), { name: 'road lines' }));
        });
      }
      if (e.runway && typeof runwayDressing === 'function') runwayDressing(e, g);
      return g;
    }
if (typeof roadMesh === 'function') {
  const rwOrigRoadMesh = roadMesh;
  roadMesh = function (e) { return e && e.pro ? proRoadMesh(e) : rwOrigRoadMesh(e); };
}

// --- Where his whims and the AI start roads: a real roadworks task instead of a quick gravel path ------
if (typeof shapeTheValleyOnMyOwn === 'function') {
  const rwOrigShape = shapeTheValleyOnMyOwn;
  shapeTheValleyOnMyOwn = function () {
      const open = agendaOpenTasks().some(t => t.kind === 'roadwork' && !t.data.runway);
      // An old hand-built gravel path he may now want rebuilt as a proper road
      const gravel = (state.worldEdits || []).find(e => e.type === 'road' && !e.pro && e.surface !== 'asphalt');
      if (!open && gravel && Math.random() < 0.25) return startRoadworks({ x: gravel.x, z: gravel.z }, { x: gravel.toX, z: gravel.toZ }, 'The gravel path keeps washing out. I want a real road there.', { replaces: gravel.id }) ? true : false;
      if (!open && Math.random() < 0.3) return startRoadworks(null, null, 'I keep driving this way, and it should have a proper road.') ? true : false;
      return rwOrigShape();
    };
}
if (typeof applyShapeDecision === 'function') {
  const rwOrigApplyShape = applyShapeDecision;
  applyShapeDecision = function (shape) {
      const act = shape && String(shape.action || '').toLowerCase();
      if (act === 'road' || act === 'pave') {
        const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
        const x = n(shape.x, state.botPos.x), z = n(shape.z, state.botPos.z);
        const old = act === 'pave' ? (state.worldEdits || []).find(e => e.type === 'road' && !e.pro && e.surface !== 'asphalt' && (!shape.id || e.id === shape.id)) : null;
        if (old) startRoadworks({ x: old.x, z: old.z }, { x: old.toX, z: old.toZ }, String(shape.why || '').slice(0, 160), { replaces: old.id });
        else startRoadworks({ x, z }, { x: n(shape.toX, x + 24), z: n(shape.toZ, z) }, String(shape.why || '').slice(0, 160));
        return;
      }
      return rwOrigApplyShape(shape);
    };
}
// The hand paving and the plant's own paving leave his proper roads alone
if (typeof unpavedRoad === 'function') unpavedRoad = function () { return (state.worldEdits || []).filter(e => e.type === 'road' && !e.pro && e.surface !== 'asphalt').pop() || null; };

function roadworksSummaryForAI() {
      const t = agendaOpenTasks().find(x => x.kind === 'roadwork');
      const stock = Object.keys(RW_SUPPLIES).filter(k => rwStock(k) > 0).map(k => `${rwFmt(k, rwStock(k))} ${RW_SUPPLIES[k].label}`);
      const gear = Object.keys(RW_GEAR).filter(k => rwGearOwned(k)).map(k => k);
      return `${t ? `${t.title}: step ${t.step + 1}/${rwStepList(t).length} ${rwStepName(t)}` : 'no road job open'}${typeof runwayFieldReady === 'function' && runwayFieldReady() && !agendaOpenTasks().some(x => x.kind === 'roadwork' && x.data.runway) ? '; the runway field is ready for a runway (shape action "runway" starts that job: research first, then the parts list)' : ''}; machines: ${gear.join(', ') || 'none'}; stock: ${stock.join(', ') || 'none'}`;
    }

const rwAbsorbTick = () => { try { if (rwAbsorbSupplies()) savePersistentBrainState(); } catch (e) {} };
if (typeof perfEvery === 'function') perfEvery(10000, rwAbsorbTick); else setInterval(rwAbsorbTick, 10000);

// --- The runway (task 7b's RUNWAY_FIELD, added on another branch) ---------------------------------------
// One long agenda task: the same crew work as a road, done a section at a time along the strip, then
// aviation markings (white: threshold "piano keys", runway numbers, dashed centre line, aiming points,
// edge lines), edge lights, green/red threshold lights, designation signs and a windsock. Dormant until
// RUNWAY_FIELD exists; it only works the field while a step runs (runwayJobActive, js/landscape.js).
const RWY_SECTIONS = 8;
const RWY_SECTIONED = new Set(['survey', 'clear', 'grade', 'drain', 'subgrade', 'base', 'compactbase', 'prime', 'pave', 'roll', 'stripe', 'lights']);
const RWY_STEPS = [
  ['research', 'Research how a runway is built'], ['order', 'Send the runway parts list'], ['survey', 'Survey and stake the strip'], ['clear', 'Clear and grub the strip (bulldozer)'],
  ['grade', 'Grade to a gentle cross-fall (motor grader)'], ['drain', 'Side drains and culverts'], ['subgrade', 'Compact the subgrade'], ['base', 'Deep aggregate base'],
  ['compactbase', 'Compact the base'], ['prime', 'Prime coat'], ['pave', 'Pave in lanes with my own hot mix'], ['roll', 'Finish rolling'], ['cure', 'Let it cool and cure'],
  ['stripe', 'Runway markings (threshold, numbers, centre line)'], ['lights', 'Edge lights, threshold lights, signs and windsock']
];
// RUNWAY_FIELD is not saved: on load `developed` comes back from his runway edit in state.worldEdits,
// which is finished (asphalt, marked) only when the runway job's last step ran (rwFinish), and `stage`
// from the steps his open runway job has done (the same step -> stage map as the job uses)
const RWY_STEP_STAGE = { clear: 'cleared', grade: 'graded', compactbase: 'base', roll: 'paved', stripe: 'marked', lights: 'lit' };
function runwaySyncFromEdits() {
      if (typeof RUNWAY_FIELD === 'undefined' || !RUNWAY_FIELD) return false;
      const built = (state.worldEdits || []).some(e => e && e.runway && e.type === 'road' && e.surface === 'asphalt' && e.marked);
      RUNWAY_FIELD.developed = built;
      if (built) { RUNWAY_FIELD.stage = 'lit'; return true; }
      const tasks = state.agenda && Array.isArray(state.agenda.tasks) ? state.agenda.tasks : [];
      const t = tasks.find(x => x && x.kind === 'roadwork' && x.data && x.data.runway && x.status !== 'done' && x.status !== 'abandoned');
      let stage = 'field';
      if (t) RWY_STEPS.slice(0, Math.max(0, t.step || 0)).forEach(([key]) => { if (RWY_STEP_STAGE[key]) stage = RWY_STEP_STAGE[key]; });
      RUNWAY_FIELD.stage = stage;
      return false;
    }
function runwayFieldReady() {
      return typeof RUNWAY_FIELD !== 'undefined' && RUNWAY_FIELD && typeof RUNWAY_FIELD === 'object' && !RUNWAY_FIELD.developed
        && [RUNWAY_FIELD.minX, RUNWAY_FIELD.maxX, RUNWAY_FIELD.minZ, RUNWAY_FIELD.maxZ].every(Number.isFinite);
    }
// The strip: along the field's long axis on its centre line, a margin at each end, 45 m wide (or less on a small field)
function runwayStripGeometry() {
      const F = RUNWAY_FIELD, upm = F.unitsPerMetre || RW_UNITS_PER_M;
      const pt = (along, across) => (typeof runwayFieldPoint === 'function' ? runwayFieldPoint(along, across)
        : { x: (F.centerX ?? (F.minX + F.maxX) / 2) + across * (F.maxX - F.minX) / 2, z: F.maxZ - along * (F.maxZ - F.minZ) });
      const lenU = F.maxZ - F.minZ, margin = Math.min(100 * upm, lenU * 0.05);
      const a = pt(margin / lenU, 0), b = pt(1 - margin / lenU, 0);
      const width = Math.min(45 * upm, (F.maxX - F.minX) * 0.45);
      return { x: a.x, z: a.z, toX: b.x, toZ: b.z, width };
    }
// Runway numbers from the strip's heading (magnetic, to the nearest 10°: 16/34 for a north-south strip near Kelowna)
function runwayNumbers(e) {
      const hdg = (Math.atan2(e.toX - e.x, -(e.toZ - e.z)) * 180 / Math.PI + 360 - 15) % 360;   // magnetic = true - Kelowna's ~15° east variation
      const n = Math.round(hdg / 10) % 36 || 36, back = (n + 18) % 36 || 36;
      const two = v => String(v).padStart(2, '0');
      return [two(n), two(back)];
    }
function startRunwayJob(why = '') {
      if (!runwayFieldReady()) return null;
      const open = agendaOpenTasks().find(t => t.kind === 'roadwork' && t.data.runway);
      if (open) return open;
      const g = runwayStripGeometry();
      const data = { ...g, runway: true, sec: 0 };
      const size = rwJobSize(data);
      const [n1, n2] = runwayNumbers(g);
      const t = agendaAdd({ ref: 'runway', kind: 'roadwork', title: `Build runway ${n1}/${n2} (${Math.round(size.lenM)} m)`, emoji: '🛫', why: why || 'A real paved runway on the field, for my airplane', priority: 4,
        steps: RWY_STEPS.map(s => s[1]), step: jobKnown('runway') ? 1 : 0, data });
      state.speechBubble = `The runway field is waiting. Before I touch it I'll read how a runway is really built, and work out everything it takes.`;
      renderAllUI();
      return t;
    }
async function rwyBaseSection(t) {
      const J = t.data, e = rwEdit(t), need = rwNeeds(J);
      const [f0, f1] = rwSecRange(t), share = need.base / RWY_SECTIONS;
      const truck = rwGearOwned('truck');
      rwSay(t, `${t.title}: base course, section ${(J.sec || 0) + 1} of ${RWY_SECTIONS}`, `${Math.round(share).toLocaleString()} t of crushed base for this section: the bulk loads are tipped along the strip, and I haul from my stockpile to fill in.`);
      // (he could not get the truck loaded or to the runway: nothing tipped, nothing used, the section not started;
      // once it is tipped the base is used and lies loose there, whether or not the grader pass then gets done)
      // (a section whose base is already tipped, its grader pass cut short, is only spread on the retry: never
      // hauled and used a second time)
      const sec = J.sec || 0;
      J.baseTipped = J.baseTipped || {};
      if (!J.baseTipped[sec]) {
        if (!truck) return false;
        if (!(await rwDrive(truck, rwStockpileSpot(), 'Loading crushed base at the stockpile'))) return 'unreachable';
        await rwWorkMinutes(1 + Math.min(share, RW_BASE_LOAD_T) / 3);
        rwStoneIn(truck);
        if (!(await rwDrive(truck, rwAlong(e, f0, -J.width * 0.3), 'Hauling crushed base to the runway'))) return 'unreachable';
        if ((await rwTipTruck(truck, false, e)) === false) return 'unreachable';
        rwStoneOut(truck);
        rwUse('base', share); rwUsedFor(J, 'base', share);
        rwSetStage(e, 'loose', f1);
        J.baseTipped[sec] = true;
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      const spread = await rwPass(t, 'grader', 'raked', 'Spreading the base in lifts and trimming it to the stakes.');
      if (spread === true) delete J.baseTipped[sec];
      return spread;
    }
async function rwyPaveSection(t) {
      const J = t.data, e = rwEdit(t), need = rwNeeds(J);
      const [f0, f1] = rwSecRange(t), share = need.hma / RWY_SECTIONS;
      // A real batch from his plant starts the shift; the rest of the section's mix runs through it on the bulk feeds
      if (!hasItem(/hot.?mix asphalt/i)) {
        const r = await rwFreeFor(() => runAsphaltPlant(`Production shift for runway section ${(J.sec || 0) + 1}.`, 'Hot Mix for the Runway'));
        if (r !== true) return r;
      }
      const truck = rwGearOwned('truck'), paver = rwGearOwned('paver'), roller = rwGearOwned('tandemroller');
      rwSay(t, `${t.title}: paving section ${(J.sec || 0) + 1} of ${RWY_SECTIONS}`, `${Math.round(share).toLocaleString()} t of hot mix for this section, in lanes, the trucks shuttling from my plant to the paver.`);
      // (he could not get to the paver or the truck: no section laid, nothing counted as used)
      if (!(await rwDrive(paver, rwAlong(e, f0), 'Setting the paver at the joint'))) return 'unreachable';
      if (!(await rwDrive(truck, rwAlong(e, Math.max(0, f0 - 0.01), -0.3), 'Hauling hot mix from my plant to the paver'))) return 'unreachable';
      // (the roller up behind the paver first: nothing laid that it can't get to)
      if (roller && !(await rwDrive(roller, rwAlong(e, f0), 'Bringing the roller up behind the paver'))) return 'unreachable';
      if ((await rwTipTruck(truck, true)) === false) return 'unreachable';
      rwHopperLoaded(paver, true);
      const stop = rwWatch(e, 'hot', f0, f1);
      let laid;
      try { laid = await rwDrive(paver, rwAlong(e, f1), 'Laying the runway mat'); } finally { stop(laid === true); rwHopperLoaded(paver, false); }
      if (!laid) return 'unreachable';
      ['rwycoarse', 'rwyfine', 'rwybinder'].forEach(k => { const a = rwShare(J, need, k); rwUse(k, a); rwUsedFor(J, k, a); });
      const name = hotMixName && hotMixName();
      if (name) useUpItem(name, 1, { quiet: true, why: 'paving the runway' });
      if (typeof plantReconcileLoads === 'function') plantReconcileLoads();
      J.hmaDone = (J.hmaDone || 0) + share;
      if (roller && !(await rwDrive(roller, rwAlong(e, f1), 'Breakdown rolling'))) state.speechBubble = 'The roller didn\'t get all the way along this section. I\'ll roll the rest on the next pass.';
      if (RW_GEAR.paver.skill) gainSkill(RW_GEAR.paver.skill[0], RW_GEAR.paver.skill[1], 5);
      if ((J.sec || 0) + 1 >= RWY_SECTIONS) J.pavedAt = Date.now();
      return true;
    }
RW_STEP_RUN.lights = async function (t) {
      const J = t.data, e = rwEdit(t), need = rwNeeds(J);
      const [f0, f1] = rwSecRange(t);
      const truck = rwGearOwned('truck');
      rwSay(t, `${t.title}: lights, section ${(J.sec || 0) + 1} of ${RWY_SECTIONS}`, 'Elevated white edge lights every 60 m along both edges, set just outside the pavement and wired in.');
      if (truck && (await driveVehicle(truck, rwAlong(e, f0, J.width / 2 + 4), 'Bringing the lights out on the truck')) === false) return 'unreachable';
      const end = rwAlong(e, f1, J.width / 2 + 2);
      if (!(await walkToJobSpot(end, 90000))) return 'unreachable';
      await rwWorkMinutes(rwSectionMinutes(e, f0, f1, 6));
      if (!atJobSpot(end)) return 'unreachable';
      ['edgelight'].forEach(k => { const a = rwShare(J, need, k); rwUse(k, a); rwUsedFor(J, k, a); });
      e.litTo = f1;
      if ((J.sec || 0) + 1 >= RWY_SECTIONS) {
        ['thrlight', 'rwysign', 'windsock'].forEach(k => { rwUse(k, need[k]); rwUsedFor(J, k, need[k]); });
        e.lit = true;
        state.speechBubble = 'Green threshold lights at each end, the signs, and the windsock where pilots can see it. Done!';
      }
      rwRender(e);
      return true;
    };

// Runway markings and lights on his runway edit (called from proRoadMesh)
function runwayDressing(e, g) {
      const W = e.width, len = Math.hypot(e.toX - e.x, e.toZ - e.z), upm = RW_UNITS_PER_M;
      const lift = RW_STAGE_LOOK.asphalt.lift + 0.015, white = rwMat('white', { color: 0xf1efe8, rough: 0.7, floor: 'asphalt' });
      const ang = Math.atan2(e.toX - e.x, e.toZ - e.z);
      const quad = (along, across, l, w, mat = white) => {
        // A flat marking `l` long (along the runway) and `w` wide, centred at (along, across) in world units
        const p = rwAlong(e, along / len, across);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
        m.rotation.order = 'YXZ'; m.rotation.y = ang; m.rotation.x = -Math.PI / 2;
        m.position.set(p.x, getIslandGroundHeight(p.x, p.z) + lift, p.z);
        g.add(m);
      };
      const markTo = e.marked || e.surface === 'asphalt' && e.lit ? 1 : (e.markedTo || 0);
      if (markTo > 0) {
        const reach = markTo * len;
        // Edge lines and the dashed centre line (30 m stripes, 20 m gaps)
        [-1, 1].forEach(s => { for (let d = 0; d < reach; d += 60 * upm) { const end = Math.min(reach, d + 60 * upm); quad((d + end) / 2, s * (W / 2 - 1.5 * upm), end - d, 0.9 * upm); } });
        for (let d = 150 * upm; d < Math.min(reach, len - 150 * upm); d += 50 * upm) quad(d + 15 * upm, 0, 30 * upm, 0.9 * upm);
        // Threshold piano keys and the numbers at each end, aiming points 400 m in
        const [n1, n2] = runwayNumbers(e);
        [[0, 1, n1], [len, -1, n2]].forEach(([d0, dir, num]) => {
          if (dir > 0 ? reach < 80 * upm : reach < len) return;
          for (let k = 0; k < 8; k++) [-1, 1].forEach(s => quad(d0 + dir * 30 * upm, s * (W * 0.08 + k * W * 0.05), 30 * upm, 1.8 * upm));
          runwayDigits(num, d0 + dir * 80 * upm, dir, quad, upm);
          [-1, 1].forEach(s => quad(d0 + dir * 400 * upm, s * W * 0.2, 45 * upm, 6 * upm));
        });
      }
      const litTo = e.lit ? 1 : (e.litTo || 0);
      if (litTo > 0 && typeof perfInstances === 'function') {
        const edge = [], ends = [];
        for (let d = 0; d <= litTo * len + 1e-6; d += 60 * upm) [-1, 1].forEach(s => {
          const p = rwAlong(e, d / len, s * (W / 2 + 1.5 * upm)), o = new THREE.Object3D();
          o.position.set(p.x, getIslandGroundHeight(p.x, p.z) + 0.25, p.z); edge.push(o);
        });
        g.add(perfInstances(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef9c3, emissiveIntensity: 0.9 }), edge));
        if (e.lit) {
          [0, len].forEach(d0 => { for (let k = -3.5; k <= 3.5; k += 1) { const p = rwAlong(e, d0 / len, k * W / 8), o = new THREE.Object3D(); o.position.set(p.x, getIslandGroundHeight(p.x, p.z) + 0.2, p.z); ends.push(o); } });
          g.add(perfInstances(new THREE.BoxGeometry(0.3, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.0 }), ends));
          // The windsock beside the south threshold, and a designation sign at each end
          const w = rwAlong(e, 120 * upm / len, -(W / 2 + 25 * upm)), wy = getIslandGroundHeight(w.x, w.z);
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.5, 10), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.6 }));
          mast.position.set(w.x, wy + 2.75, w.z); g.add(mast);
          const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.12, 2.4, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide, roughness: 0.8 }));
          sock.rotation.z = Math.PI / 2 - 0.25; sock.position.set(w.x + 1.2, wy + 5.2, w.z); g.add(sock);
          [[0, runwayNumbers(e).join('-')], [len, runwayNumbers(e).reverse().join('-')]].forEach(([d0]) => {
            const p = rwAlong(e, Math.min(1, Math.max(0, (d0 + (d0 ? -1 : 1) * 40 * upm) / len)), W / 2 + 8 * upm);
            const sign = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.4 }));
            sign.position.set(p.x, getIslandGroundHeight(p.x, p.z) + 0.7, p.z); sign.rotation.y = ang; g.add(sign);
          });
        }
      }
    }
// Big runway numbers painted from bars (a seven-segment style digit 18 m tall, 6 m wide)
const RWY_DIGIT_SEGS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function runwayDigits(num, d, dir, quad, upm) {
      const H = 18 * upm, Wd = 6 * upm, bar = 1.5 * upm;
      String(num).split('').forEach((ch, i) => {
        const cx = (i === 0 ? -1 : 1) * 5 * upm * dir;   // across
        const segs = RWY_DIGIT_SEGS[ch] || '';
        const along = (f) => d + dir * f * H;              // 0 bottom (nearest the threshold) .. 1 top
        const S = { a: [1, 0, Wd, bar], g: [0.5, 0, Wd, bar], d: [0, 0, Wd, bar], f: [0.75, -Wd / 2, bar, H / 2], b: [0.75, Wd / 2, bar, H / 2], e: [0.25, -Wd / 2, bar, H / 2], c: [0.25, Wd / 2, bar, H / 2] };
        segs.split('').forEach(k => { const [f, x, w, l] = S[k]; quad(along(f), cx + x * dir, k === 'a' || k === 'g' || k === 'd' ? bar : l, k === 'a' || k === 'g' || k === 'd' ? w : bar); });
      });
    }

// The field is reserved: rendering the runway's own geometry may sample it
if (typeof proRoadMesh === 'function') {
  const rwOrigProMesh = proRoadMesh;
  proRoadMesh = function (e) {
      if (!e || !e.runway || typeof runwayJobActive === 'undefined') return rwOrigProMesh(e);
      const was = runwayJobActive;
      runwayJobActive = true;
      try { return rwOrigProMesh(e); } finally { runwayJobActive = was; }
    };
}
// The AI's "runway" shape action, and now and then his own wish, once the field exists
if (typeof applyShapeDecision === 'function') {
  const rwOrigApplyShape2 = applyShapeDecision;
  applyShapeDecision = function (shape) {
      if (shape && /runway/i.test(String(shape.action || ''))) { startRunwayJob(String(shape.why || '').slice(0, 160)); return; }
      return rwOrigApplyShape2(shape);
    };
}
const rwRunwayWishTick = () => {
  try {
    if (!runwayFieldReady() || agendaOpenTasks().some(t => t.kind === 'roadwork' && t.data.runway)) return;
    // Once he has an airplane or has built a road properly, the empty field starts to call to him
    const plane = (state.buildProjects || []).some(p => p.bom && p.bom.vehicle === 'plane');
    const roads = (state.worldEdits || []).some(e => e.pro && !e.runway && e.surface === 'asphalt');
    if ((plane || roads) && Math.random() < 0.02) startRunwayJob(plane ? 'My airplane deserves a real runway.' : 'I know how to build a road properly now. A runway is the same craft, only bigger.');
  } catch (e) {}
};
if (typeof perfEvery === 'function') perfEvery(60000, rwRunwayWishTick); else setInterval(rwRunwayWishTick, 60000);
