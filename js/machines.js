// Kelo-bot-1 — js/machines.js
// Loaded after workshopbuilding.js. Using the machines in his Workshop for real.
//   - Every machine has to be learned first: he reads up on it at NetNode (researchMachine), the
//     way js/groundwork.js does groundwork. That tells him the consumables, tooling, workholding
//     and safety gear it really takes.
//   - Then he asks for what he's missing (one request card each, never twice), and once it has
//     come he goes in and runs the job, step by step, at the machine (goIntoWorkshop).
//   - Consumables are used up with useUpItem (js/itemuse.js): resin, IPA, powders, gas, wire,
//     stock, coolant... Tooling wears out the same way (an end mill lasts a few jobs).
//   - What he makes is a real thing in his inventory ('made' parts are build materials, gadgets
//     work), and every machine is a skill he gets better at (gainSkill).
// The machines themselves (models, positions, steps) are in js/additive.js, js/cnc.js,
// js/electronics.js and js/garage.js.

// --- What the machines need -------------------------------------------------------------------------
// kind: consumable (used up), tooling (wears out over jobs), workholding, safety, stock (used up)
const WORKSHOP_SUPPLIES = {
  // Printing
  filament: { ask: 'A spool of PLA filament', re: /filament/i, kind: 'consumable', special: 'filament' },
  resin: { ask: 'A 1 L bottle of grey photopolymer resin', re: /photopolymer resin|\bresin\b(?!.*cartridge)/i, kind: 'consumable', per: 4, unit: 'prints', label: 'photopolymer resin for SLA, DLP and MSLA printers', uses: ['print'] },
  ipa: { ask: 'A 4 L jug of 99% isopropyl alcohol (IPA)', re: /isopropyl|\bIPA\b/i, kind: 'consumable', per: 6, unit: 'washes', label: 'isopropyl alcohol for washing resin prints', uses: ['print', 'clean'] },
  gloves: { ask: 'A box of nitrile gloves', re: /nitrile gloves/i, kind: 'safety', per: 10, unit: 'jobs', label: 'nitrile gloves (one pair a job)', uses: ['wear', 'print'] },
  pa12: { ask: 'A 10 kg bag of PA12 nylon powder', re: /PA ?12|nylon powder/i, kind: 'consumable', per: 4, unit: 'builds', label: 'nylon PA12 powder for SLS and MJF printers', uses: ['print'] },
  steelPowder: { ask: 'A 10 kg flask of 316L stainless steel powder', re: /316L[^,]*powder|stainless steel powder|metal powder/i, kind: 'consumable', per: 3, unit: 'builds', label: 'metal powder for DMLS/SLM printing', uses: ['print'] },
  argonHP: { ask: 'A cylinder of high-purity argon', re: /high-purity argon|argon 5\.0/i, kind: 'consumable', per: 4, unit: 'builds', label: 'inert argon gas for metal printing', uses: ['print'] },
  respirator: { ask: 'A P100 half-face respirator', re: /respirator/i, kind: 'safety', label: 'a respirator for fine powders', uses: ['wear'] },
  edmWire: { ask: 'A spool of brass EDM wire', re: /EDM wire/i, kind: 'consumable', per: 4, unit: 'cuts', label: 'brass wire for the wire EDM', uses: ['cut'] },
  bandsawBlade: { ask: 'A bi-metal bandsaw blade', re: /bandsaw blade/i, kind: 'tooling', per: 8, unit: 'cuts', label: 'a bandsaw blade', uses: ['cut'] },
  fusingAgent: { ask: 'An HP 3D600 fusing agent cartridge', re: /fusing agent/i, kind: 'consumable', per: 3, unit: 'builds', label: 'fusing agent for the MJF printer', uses: ['print'] },
  detailingAgent: { ask: 'An HP 3D600 detailing agent cartridge', re: /detailing agent/i, kind: 'consumable', per: 3, unit: 'builds', label: 'detailing agent for the MJF printer', uses: ['print'] },
  polyjetCart: { ask: 'A PolyJet VeroWhite model cartridge', re: /vero(white|clear)|polyjet[^,]*model cartridge/i, kind: 'consumable', per: 3, unit: 'builds', label: 'PolyJet photopolymer cartridges', uses: ['print'] },
  supportCart: { ask: 'A PolyJet SUP706 support cartridge', re: /SUP70\d|support (material )?cartridge/i, kind: 'consumable', per: 3, unit: 'builds', label: 'PolyJet support material', uses: ['print'] },
  bjPowder: { ask: 'A 5 kg tub of 17-4PH binder-jet powder', re: /binder-?jet powder|17-4 ?PH/i, kind: 'consumable', per: 3, unit: 'builds', label: 'metal powder for binder jetting', uses: ['print'] },
  binder: { ask: 'A jug of binder-jet liquid binder', re: /liquid binder/i, kind: 'consumable', per: 4, unit: 'builds', label: 'liquid binder for binder jetting', uses: ['print'] },
  dedWire: { ask: 'A spool of 316L stainless welding wire', re: /stainless welding wire|316L[^,]*wire|DED wire/i, kind: 'consumable', label: 'metal wire feedstock for DED', uses: ['print', 'weld'] },
  shieldGas: { ask: 'A cylinder of argon shielding gas', re: /shielding gas/i, kind: 'consumable', label: 'argon shielding gas', uses: ['weld', 'print'] },
  weldHelmet: { ask: 'An auto-darkening welding helmet', re: /welding (helmet|hood)|auto-darkening/i, kind: 'safety', label: 'a welding helmet', uses: ['wear'] },
  tiPowder: { ask: 'A 10 kg flask of Ti-6Al-4V titanium powder', re: /titanium powder|Ti-?6Al-?4V/i, kind: 'consumable', per: 3, unit: 'builds', label: 'titanium powder for EBM', uses: ['print'] },
  lomPaper: { ask: 'A ream of LOM paper sheets', re: /LOM paper|paper sheets/i, kind: 'consumable', per: 4, unit: 'builds', label: 'paper sheets for the LOM printer', uses: ['print'] },
  lomGlue: { ask: 'A bottle of LOM adhesive', re: /LOM adhesive/i, kind: 'consumable', per: 4, unit: 'builds', label: 'adhesive for laminating', uses: ['print', 'build'] },
  lomBlade: { ask: 'A pack of LOM knife blades', re: /knife blades/i, kind: 'tooling', per: 6, unit: 'builds', label: 'knife blades for the LOM cutter', uses: ['cut'] },
  blastMedia: { ask: 'A bag of glass bead blasting media', re: /blasting media|glass beads?/i, kind: 'consumable', per: 5, unit: 'jobs', label: 'glass beads for the blast cabinet', uses: ['clean'] },
  // CNC
  endMills: { ask: 'A set of carbide end mills', re: /end mills?/i, kind: 'tooling', per: 6, unit: 'jobs', label: 'carbide end mills', uses: ['machine'] },
  vbit: { ask: 'A 60-degree V-bit', re: /v-?bit/i, kind: 'tooling', per: 8, unit: 'jobs', label: 'a V-bit for carving and signs', uses: ['machine'] },
  compBit: { ask: 'A 1/4 inch compression bit', re: /compression bit/i, kind: 'tooling', per: 8, unit: 'jobs', label: 'a compression bit for clean sheet edges', uses: ['machine'] },
  faceMill: { ask: 'A 3 inch face mill with carbide inserts', re: /face ?mill/i, kind: 'tooling', per: 6, unit: 'jobs', label: 'a face mill', uses: ['machine'] },
  plywood: { ask: 'A 4x8 sheet of Baltic birch plywood', re: /plywood/i, kind: 'stock', label: 'plywood sheet stock', uses: ['machine', 'build'], sheet: { w: 2.44, d: 1.22, t: 0.018, material: 'plywood', across: true } },
  mdf: { ask: 'A 4x8 sheet of MDF', re: /\bMDF\b(?!.*spoilboard)/i, kind: 'stock', per: 1, unit: 'job', label: 'MDF sheet stock', uses: ['machine', 'build'], sheet: { w: 2.44, d: 1.22, t: 0.018, material: 'mdf', across: true } },
  aluStock: { ask: 'A block of 6061 aluminium', re: /6061|block of [^,]*alumin|alumin(i)?um (block|bar|billet)/i, kind: 'stock', per: 1, unit: 'job', label: 'aluminium bar stock', uses: ['machine', 'build'] },
  steelStock: { ask: 'A block of 1018 steel', re: /1018|block of [^,]*\bsteel\b|steel (block|billet|bar stock)/i, kind: 'stock', per: 1, unit: 'job', label: 'steel bar stock', uses: ['machine', 'build'] },
  tiStock: { ask: 'A plate of Grade 5 titanium', re: /titanium (plate|bar|block|stock)|plate of [^,]*titanium|Ti-?6Al-?4V.*plate/i, kind: 'stock', per: 1, unit: 'job', label: 'titanium plate stock', uses: ['machine', 'cut', 'build'] },
  brassStock: { ask: 'A bar of 360 free-machining brass', re: /360[^,]*brass|brass (bar|block|rod|stock)/i, kind: 'stock', per: 1, unit: 'job', label: 'brass bar stock for machining and turning', uses: ['machine', 'build'] },
  opticalLens: { ask: 'A pack of borosilicate optical lens blanks', re: /optical lens|lens blanks?|borosilicate lens/i, kind: 'consumable', per: 4, unit: 'builds', label: 'optical lens blanks for instruments and lamps', uses: ['build', 'machine'] },
  carbonSheet: { ask: 'A sheet of 3 mm carbon fibre plate', re: /carbon fib(re|er) (sheet|plate)|carbon sheet/i, kind: 'stock', per: 2, unit: 'jobs', label: 'carbon fibre sheet stock for lightweight frames', uses: ['machine', 'build'] },
  bigCasting: { ask: 'A large bronze propeller casting', re: /propeller casting|large casting|wing spar blank/i, kind: 'stock', per: 1, unit: 'job', label: 'a big casting for the gantry mill', uses: ['machine'] },
  clamps: { ask: 'A set of hold-down clamps', re: /hold-?down clamps|t-?track clamps|\bclamps\b/i, kind: 'workholding', label: 'hold-down clamps', uses: ['fix', 'build'] },
  spoilboard: { ask: 'A sacrificial MDF spoilboard', re: /spoilboard/i, kind: 'workholding', per: 8, unit: 'jobs', label: 'a spoilboard (resurfaced as it wears)', uses: ['machine'] },
  vacuumPump: { ask: 'A vacuum table pump', re: /vacuum (table )?pump/i, kind: 'workholding', label: 'a vacuum pump for the vacuum table', uses: ['machine'] },
  vise: { ask: 'A 6 inch Kurt machining vise', re: /\bvise\b|machining vice/i, kind: 'workholding', label: 'a machining vise', uses: ['machine'] },
  fixturePlate: { ask: 'A modular fixture plate set', re: /fixture plate|modular fixture/i, kind: 'workholding', label: 'fixtures for big parts', uses: ['machine'] },
  dustHose: { ask: 'A 4 inch dust collection hose', re: /dust (collection )?hose/i, kind: 'workholding', label: 'a hose to the dust collector', uses: ['clean'] },
  coolant: { ask: 'A 5 gal pail of water-soluble coolant', re: /coolant/i, kind: 'consumable', per: 5, unit: 'jobs', label: 'flood coolant concentrate', uses: ['machine'] },
  safetyGlasses: { ask: 'A pair of safety glasses', re: /safety (glasses|goggles|spectacles)/i, kind: 'safety', label: 'safety glasses', uses: ['wear'] },
  earDefenders: { ask: 'A pair of ear defenders', re: /ear defenders|ear muffs|earmuffs|hearing protection/i, kind: 'safety', label: 'ear defenders', uses: ['wear'] },
  // Electronics
  solderPaste: { ask: 'A jar of SAC305 solder paste', re: /solder paste/i, kind: 'consumable', per: 4, unit: 'boards', label: 'solder paste', uses: ['solder'] },
  stencil: { ask: 'A laser-cut stainless stencil', re: /stencil/i, kind: 'tooling', label: 'a solder paste stencil', uses: ['solder'] },
  reels: { ask: 'A kit of SMD component reels', re: /component reels?|SMD (component|parts)|reels of/i, kind: 'consumable', per: 4, unit: 'boards', label: 'components on reels', uses: ['solder'] },
  pcbs: { ask: 'A pack of bare FR-4 circuit boards', re: /FR-?4|copper-clad|bare [^,]*(pcb|circuit board)s?/i, kind: 'consumable', per: 4, unit: 'boards', label: 'bare circuit boards', uses: ['solder'] },
  flux: { ask: 'A bottle of no-clean flux', re: /no-clean flux|\bflux\b(?!.?core)/i, kind: 'consumable', per: 6, unit: 'boards', label: 'flux', uses: ['solder'] },
  solderBar: { ask: 'A bar of SAC305 wave solder', re: /solder bar|wave solder|bar of [^,]*solder/i, kind: 'consumable', per: 4, unit: 'boards', label: 'solder bar for the wave', uses: ['solder'] },
  acrylic: { ask: 'A sheet of clear acrylic', re: /acrylic sheet|sheet of [^,]*acrylic/i, kind: 'stock', per: 2, unit: 'panels', label: 'acrylic sheet for laser-cut panels', uses: ['machine', 'build'] },
  millBits: { ask: 'A set of PCB milling bits', re: /pcb (milling )?bits|milling bits|engraving bits/i, kind: 'tooling', per: 6, unit: 'boards', label: 'PCB milling bits', uses: ['machine'] },
  esdStrap: { ask: 'An ESD wrist strap', re: /\bESD\b|wrist strap/i, kind: 'safety', label: 'an ESD wrist strap', uses: ['wear'] },
  // Garage
  engineOil: { ask: 'A 5 L jug of 5W-30 engine oil', re: /engine oil|motor oil|5W-?30/i, kind: 'consumable', per: 1, unit: 'oil change', label: 'engine oil', uses: ['service'] },
  oilFilter: { ask: 'An oil filter', re: /oil filter/i, kind: 'consumable', per: 1, unit: 'oil change', label: 'an oil filter', uses: ['service'] },
  brakePads: { ask: 'A set of brake pads', re: /brake pads?/i, kind: 'consumable', per: 1, unit: 'brake job', label: 'brake pads', uses: ['service'] },
  tires: { ask: 'A set of four truck tires', re: /\b(truck |new )?tires\b|\btyres\b/i, kind: 'consumable', per: 1, unit: 'tire change', label: 'tires', uses: ['service'] },
  wheelWeights: { ask: 'A box of wheel weights', re: /wheel weights?/i, kind: 'consumable', per: 8, unit: 'wheels', label: 'wheel balancing weights', uses: ['service'] },
  brakeCleaner: { ask: 'A can of brake cleaner', re: /brake cleaner/i, kind: 'consumable', per: 4, unit: 'jobs', label: 'brake cleaner', uses: ['service', 'clean'] },
  solvent: { ask: 'A drum of parts washer solvent', re: /parts washer solvent|washer solvent/i, kind: 'consumable', per: 6, unit: 'jobs', label: 'parts washer solvent', uses: ['clean'] },
  gasketSet: { ask: 'An engine gasket set', re: /gasket set/i, kind: 'consumable', per: 1, unit: 'engine job', label: 'a gasket set for an engine pull', uses: ['service'] },
  plasmaKit: { ask: 'A plasma torch consumables kit', re: /plasma (torch )?consumables/i, kind: 'tooling', per: 5, unit: 'cuts', label: 'plasma electrodes and nozzles', uses: ['cut'] },
  steelPlate: { ask: 'A sheet of 10-gauge steel plate', re: /steel plate|10-gauge steel/i, kind: 'stock', per: 1, unit: 'job', label: 'steel plate', uses: ['cut', 'build'] },
  migWire: { ask: 'A spool of ER70S-6 welding wire', re: /ER70S|mild steel welding wire|mig wire/i, kind: 'consumable', label: 'MIG welding wire', uses: ['weld'] },
  airToolOil: { ask: 'A bottle of air tool oil', re: /air tool oil/i, kind: 'consumable', per: 6, unit: 'jobs', label: 'air tool oil', uses: ['service'] },
  jackStands: { ask: 'A pair of jack stands', re: /jack stands?/i, kind: 'safety', label: 'jack stands', uses: ['service'] }
};

// What each kind of thing is for (js/itemuse.js): the most specific rules go first
if (typeof ITEM_KINDS !== 'undefined') {
  const rules = [
    { kind: 'made part', label: 'a part he made in his Workshop, for builds and repairs', re: /\b(FDM|SLA|DLP|MSLA|SLS|DMLS|MJF|PolyJet|binder-jetted|DED|EBM|LOM)-(printed|built)\b|\b(Haas|Taurus|gantry|Avid|AltMill|ShopSaber|Laguna|PCB|plasma|wire-EDM)-(machined|routed|milled|cut)\b/i, uses: ['build', 'fix', 'display'], per: 1, unit: 'build' },
    { kind: 'homemade gadget', label: 'a gadget he built in his Workshop', re: /homemade (weather station|FM radio|radio|robot-friend controller|game console)/i, uses: ['gadget', 'listen', 'play', 'measure'] }
  ];
  Object.entries(WORKSHOP_SUPPLIES).forEach(([key, s]) => {
    if (!s.label || s.special || ['dedWire', 'shieldGas', 'migWire', 'plywood'].includes(key)) return; // these keep their usual kind
    rules.push({ kind: 'ws ' + key, label: s.label, re: s.re, uses: s.uses || ['machine'], ...(s.per ? { per: s.per, unit: s.unit } : {}) });
  });
  ITEM_KINDS.unshift(...rules);
}
if (typeof ITEM_CATEGORY_KINDS !== 'undefined') {
  ITEM_CATEGORY_KINDS.made = { kind: 'made part', label: 'a part he made in his Workshop', uses: ['build', 'fix', 'display'], per: 1, unit: 'build' };
}
if (typeof PURPOSE_INFO !== 'undefined') {
  Object.assign(PURPOSE_INFO, { machine: { say: 'machining', ask: null }, solder: { say: 'soldering circuit boards', ask: null }, service: { say: 'servicing vehicles', ask: null },
    gadget: { say: 'using a gadget', ask: null }, clean: { say: 'cleaning parts', ask: null } });
}

// "An SLA-printed resin figure" -> "SLA-printed resin figure" (keeps acronyms and brand names as they are)
function wsThing(name) {
      const t = plainItem(name);
      return /^[A-Z][a-z]+\b(?!-)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
    }

// "An SLA-printed resin miniature figure" -> "a resin miniature figure", for plain job titles
function wsWhat(name) {
      const t = plainItem(name).replace(/^\S+-(printed|built|machined|routed|milled|cut|jetted|fabricated)\s+/i, '');
      const low = /^[A-Z][a-z]+\b(?!-)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
      return (/^[aeiou]/i.test(low) ? 'an ' : 'a ') + low;
    }

// --- State ------------------------------------------------------------------------------------------
function workshopState() {
      if (!state.workshop || typeof state.workshop !== 'object') state.workshop = {};
      const w = state.workshop;
      if (!w.known || typeof w.known !== 'object') w.known = {};
      if (!Array.isArray(w.made)) w.made = [];
      if (!Number.isFinite(w.jobs)) w.jobs = 0;
      if (!w.programs || typeof w.programs !== 'object') w.programs = {};
      if (!Array.isArray(w.log)) w.log = [];
      if (!w.asked || typeof w.asked !== 'object') w.asked = {};
      if (!Array.isArray(w.queue)) w.queue = [];
      // Supplies he has carried over from the Storehouse and set down in the Workshop: { lower-case name: copies }
      if (!w.kept || typeof w.kept !== 'object' || Array.isArray(w.kept)) w.kept = {};
      // Machine cycles running on the world clock (wsCycleStart): [{ id, key, job, product, title, startAt, durMs, ... }]
      if (!Array.isArray(w.cycles)) w.cycles = [];
      if (Array.isArray(w.downWait) && w.downWait.some(d => !d || !d.kept)) wsMigrateDownWait(w);
      return w;
    }
// Old saves (fix/std-workshop builds before 8d98ff8): a heavy part waiting on the pallet at an upper P/D was
// still on his put-away list. It is kept where it is (kept, upstairs, off the list); an entry whose part is
// already on a shelf or gone waits for nothing and goes. Every entry is marked kept, so this runs once.
function wsMigrateDownWait(w) {
      if (!w.upstairs || typeof w.upstairs !== 'object' || Array.isArray(w.upstairs)) w.upstairs = {};
      const list = Array.isArray(state.unstoredItems) ? state.unstoredItems : [];
      w.downWait = w.downWait.filter(d => {
        if (!d || typeof d.name !== 'string' || !d.name || !d.pd) return false;
        if (d.kept) return true;
        const k = d.name.toLowerCase(), i = list.findIndex(n => String(n).toLowerCase() === k);
        if (i < 0) return false;
        list.splice(i, 1);
        w.kept[k] = (Number(w.kept[k]) || 0) + 1;
        w.upstairs[k] = (Number(w.upstairs[k]) || 0) + 1;
        d.kept = true;
        return true;
      });
      if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
    }

// --- Real cycle times, on the world clock --------------------------------------------------------------
// Jeremiah (2026-12-07): Workshop jobs take game time. One world day is 12 real hours (js/worldclock.js
// WORLD_DAY_MS), so one world hour is 30 real minutes. Each machine's main step (step: its title) takes the
// real time below, counted on the wall clock (Date.now()), so it goes on in a hidden tab and while the page
// is closed. alone: the machine runs by itself once started (he sets it up, starts it, goes off and comes
// back to collect); otherwise it is hands-on work and he stays for all of it. Times are typical figures for a
// small part like the ones he makes (a bracket, a pedal, a dash mount, a gear, a small sign).
const WS_CYCLES = {
  // Prusa MK4: a ~40 g PETG part at 0.2 mm layers, PrusaSlicer estimate about 2.5-3.5 h
  fdm: { step: /^Printing /, hours: 3, alone: true, collect: 'Taking the print off the steel sheet' },
  // Formlabs Form 3 (SLA, 50 um layers, ~5 cm tall part): about 4 h; DLP and MSLA expose a whole layer at once: about 2 h
  sla: { step: /layer by layer$/, hours: 4, alone: true, collect: 'Lifting the platform off and draining it' },
  dlp: { step: /layer by layer$/, hours: 2, alone: true, collect: 'Lifting the platform off and draining it' },
  msla: { step: /layer by layer$/, hours: 2, alone: true, collect: 'Lifting the platform off and draining it' },
  // EOS Formiga P 110 (SLS): a build plus the slow cool in the chamber, about 12 h
  sls: { step: /^Sintering /, hours: 12, alone: true, collect: 'Taking the cooled build cake out' },
  // EOS M 290 (DMLS/SLM, 316L at 40 um layers): a small part about 16 h
  dmls: { step: /^Laser-melting /, hours: 16, alone: true, collect: 'Opening the chamber and lifting the build plate out' },
  // HP Jet Fusion 5200 (MJF): a build about 11 h, then it cools in the build unit
  mjf: { step: /^Fusing /, hours: 11, alone: true, collect: 'Rolling the build unit out' },
  // Stratasys J850 (PolyJet): a small multi-material part about 6 h
  polyjet: { step: /^Jetting /, hours: 6, alone: true, collect: 'Taking the part off the tray' },
  // ExOne InnoventX (binder jetting): printing a small job about 4 h
  binder: { step: /^Binder jetting /, hours: 4, alone: true, collect: 'Lifting the box out of the printer' },
  // Arcam Q10 (EBM, Ti-6Al-4V): a build about 15 h
  ebm: { step: /^EBM melting /, hours: 15, alone: true, collect: 'Venting the chamber and taking the build out' },
  // Mcor LOM (paper laminate): a small model about 5 h
  lom: { step: /^Gluing and cutting sheet/, hours: 5, alone: true, collect: 'Lifting the block off the plate' },
  // Sodick wire EDM: a 10 mm steel gear, a rough cut and two skim passes, about 1.5 h (it runs lights-out)
  edm: { step: /out of the plate$/, hours: 1.5, alone: true, collect: 'Taking the part out of the tank' },
  // Haas VS-1/VS-3: a small aluminium part, facing plus profile and pockets, a cycle of about 30 min
  haasvs1: { step: /^Cutting with flood coolant/, hours: 0.5, alone: true, collect: 'Opening the doors, blowing the chips off' },
  haasvs3: { step: /^Cutting with flood coolant/, hours: 0.5, alone: true, collect: 'Opening the doors, blowing the chips off' },
  // GM-2-5AX gantry mill: roughing and finishing a big casting, about 6 h
  // (JOB_TIMES taurus: 30 game min, unattended; Jeremiah's short times, 2026-12-21)
  taurus: { step: /^Milling /, hours: 0.5, alone: true, collect: 'Stopping the gantry and checking the part' },
  // LPKF ProtoMat: milling the traces of a small two-layer board, about 45 min
  pcbmill: { step: /^Milling the traces/, hours: 0.75, alone: true, collect: 'Taking the board off the mill' },
  // PCB line: pick-and-place of a small board runs by itself, about 15 min
  pcbline: { step: /^Placing the components/, hours: 0.25, alone: true, collect: 'Taking the board off the placer' },
  // CNC routers run unattended (Jeremiah, 2026-12-21: he starts it, leaves, comes back to unload): about 45 min for a
  // sign or a part (the hours are set from js/cnc.js by its owner; plan.collect there does the unloading)
  avid4896: { step: /^Routing /, hours: 0.75, alone: true, collect: 'Vacuuming the chips and lifting the part off the spoilboard' },
  avid60120: { step: /^Routing /, hours: 0.75, alone: true, collect: 'Vacuuming the chips and lifting the part off the spoilboard' },
  altmill: { step: /^Routing /, hours: 0.75, alone: true, collect: 'Vacuuming the chips and lifting the part off the spoilboard' },
  shopsaber: { step: /^Routing /, hours: 0.75, alone: true, collect: 'Vacuuming the chips and lifting the part off the spoilboard' },
  laguna: { step: /^Routing /, hours: 0.75, alone: true, collect: 'Vacuuming the chips and lifting the part off the spoilboard' },
  // A laser cutter is never left alone: cutting an acrylic enclosure, about 15 min
  laser: { step: /^Laser cutting /, hours: 4 / 60 },   // (JOB_TIMES laser: 4 game min)
  // DED robot cell, watched while it deposits: a small part about 3 h
  // (JOB_TIMES ded: unattended, Jeremiah 2026-12-21: he starts it and comes back to take the part off)
  ded: { step: /^Depositing /, hours: 3, alone: true, collect: 'Taking the part off the build plate' },
  // Fabricating a trailer hitch: its parts cut on the plasma table (the welding is a job of its own at the welding table;
  // the second step is an old save's, half way through it)
  migtig: { steps: [[/out of the plate$/, 4 / 60], [/^Tacking and MIG welding/, 1]], hours: 1 },   // (JOB_TIMES plasma: 4 game min, hitchMig: 60)
  // CNC plasma: cutting a few brackets out of a sheet, about 15 min
  plasma: { step: /out of the plate$/, hours: 4 / 60 },   // (JOB_TIMES plasma: 4 game min)
  // Glass: shaping a small piece at the bench, about 30 min of the work
  glassstudio: { step: /^Shaping at the bench/, hours: 0.5 },
  // Woodshop: sanding a small piece of furniture through four grits by hand, about 45 min
  woodshop: { step: /^Sanding through/, hours: 5 / 60 },   // (JOB_TIMES sanding: 5 game min)
  // Five game minutes on either lathe. Setup and finishing are separate.
  woodturning: { step: /^Turning the bowl/, hours: 5 / 60 },
  // Garage services, hands-on, each its usual shop time (flat-rate manual figures for a car or light truck)
  garage: { steps: [
    [/^Demounting the old tire/, 10 / 60],       // (JOB_TIMES 'garage.tyre.swap': 10 game min. It was still 45: 22 minutes of play standing at the tire changer)
    [/^Turning the brake rotors/, 5 / 60],         // rotors turned on the brake lathe
    [/^Calipers cleaned, new pads in/, 0.25],    // pads and hardware, both axles (JOB_TIMES calipers: 15 game min)
    [/^Old oil draining/, 3 / 60],               // the rest of the oil change is his own steps (js/oilchange.js, about 15 min in all)
    [/^Hydraulic oil draining/, 3 / 60],         // (its other steps are his own too, js/trackservice.js. Without this line no job was saved: a reload lost it)
    // (JOB_TIMES engine: the three engine steps 3 game h in all, was 6.5 h, each cut in the same proportion)
    [/^Pulling the engine with the hoist/, 0.7], // engine out
    [/^Pressing new bearings in/, 1.4],          // bottom-end rebuild work
    [/^New gaskets, engine back in/, 0.9],       // engine in, gaskets, everything reconnected
    [/^Heads off, pistons and liners out/, 0.7], // the same three game hours for a big engine done in its frame
    [/^New liners, pistons and gaskets in/, 0.9],
    [/^MIG welding the cracked frame/, 0.25],    // a frame crack ground out and welded (JOB_TIMES frameWeld: 15 game min)
    [/^Terminals cleaned, new battery in/, 10 / 60]   // (JOB_TIMES battery: 10 game min)
  ] }
};
// Post-processing stations (by the station a stop is at), as above: alone ones run while he does other
// things and he comes back to take the parts out
const WS_STATION_CYCLES = {
  // Formlabs Form Wash: 10-20 min in IPA; Form Cure: 30-60 min at 60 C
  wash: { hours: 0.25, alone: true, collect: 'Lifting the basket out of the IPA' },
  cure: { hours: 0.5, alone: true, collect: 'Taking the parts off the turntable' },
  // depowdering and bead blasting by hand: about 30 and 15 min
  depowder: { hours: 0.5 }, beadblast: { hours: 0.25 },
  // wire EDM taking a metal print off its build plate: about 1 h, unattended
  edm: { hours: 1, alone: true, collect: 'Taking the part and the plate out of the tank' },
  // a 316L stress relief (about 4-6 h at 650 C with the cool-down) and a binder-jet sinter (about 24 h)
  furnace: { steps: [[/^Stress-relief/, 5], [/^Sintering it in the furnace/, 24]], alone: true, collect: 'Opening the furnace once it has cooled' },
  // MJF unpacking and sieving, and PolyJet support removal at the waterjet: about 30 min each by hand
  // the garage's spray-cabinet parts washer: a 20 min hot wash on its timer, unattended
  partswasher: { step: /^Washing the parts/, hours: 20 / 60, alone: true, collect: 'Taking the clean parts out of the cabinet' },
  mjfstation: { hours: 0.5 }, waterjet: { hours: 0.5 },
  // glass: the annealer ramps down overnight, about 12 h
  annealer: { step: /^Annealing/, hours: 12, alone: true, collect: 'Opening the annealer: it cooled slowly overnight' }
};
// The cycle (if any) this step is: { hours, alone, collect } for the job's machine or for the station
function wsCycleFor(jobKey, stopKey, title) {
      const pick = c => {
        if (!c) return null;
        if (c.steps) { const s = c.steps.find(([re]) => re.test(title)); return s ? { ...c, hours: s[1] } : null; }
        if (c.step) return c.step.test(title) ? c : null;
        return c;   // a station with one main step
      };
      const main = WS_CYCLES[jobKey];
      if (main) { const c = pick(main); if (c) return c; }
      if (stopKey && stopKey !== jobKey && WS_STATION_CYCLES[stopKey]) return pick(WS_STATION_CYCLES[stopKey]);
      return null;
    }
function wsWorldHourMs() { return (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 12 * 3600000) / 24; }
// Real milliseconds as game time: "2 h 10 min", "25 min"
function wsGameTime(ms) {
      const min = Math.max(0, Math.round(ms / (wsWorldHourMs() / 60)));
      if (min < 60) return `${Math.max(1, min)} min`;
      const h = Math.floor(min / 60), m = min % 60;
      return m ? `${h} h ${m} min` : `${h} h`;
    }
function wsCycleLeft(rec, now = Date.now()) {
      return rec.alone ? Math.max(0, rec.startAt + rec.durMs - now) : Math.max(0, rec.durMs - (rec.doneMs || 0));
    }
// The machine a cycle runs on or his work is at, for the words on the card and in the lists (rec.key is the job's own machine,
// for finding its plan: the board job's mill was called the PCB line, BUG-357). The board line running as a whole keeps the
// line's name, so does a save without stopKey. called: a bench with more machines than the one that runs
function wsCycleNames(rec) {
      const at = !/^The line runs/.test(rec.title || '') && rec.stopKey && WORKSHOP_MACHINES[rec.stopKey] || null, def = at || WORKSHOP_MACHINES[rec.key];
      return def ? { name: def.called || def.name, short: def.called || def.short || def.name } : { name: rec.key, short: rec.key };
    }
// The job being worked right now (set by runMachineJob and wsCollectCycle for one visit)
let wsCycleRun = null;
// Plans of cycles started this session (after a reload the plan is made again from the saved job)
const wsCyclePlans = new Map();
// Cycles being worked in a visit right now (an attended one is resumed only if nobody is at it)
const wsCycleLive = new Set();

// --- A job goes on after a reload (BUG-249) ---------------------------------------------------------
// From its start until its first long step has a record of its own (w.cycles above), the job under way is w.going: which
// stop he is at (at; -1: not begun, still fetching), what each stop has used up (used), and the dice its plan was made
// with (seed), so the same plan comes out again. After a reload he goes back to that stop and does it again from its start:
// what it had used up already is not taken a second time, and the job is booked once. A long step's own record takes used
// and at over, for the stops after it.
let wsGoingNextAt = 0;   // (not saved: loaded again, he tries at once)
let wsGoingLive = null;   // (the one being worked in this session)
function wsPlanOf(def, job, seed) {
      if (!Number.isFinite(seed)) return def.plan(job);
      const dice = Math.random; let q = seed >>> 0;
      Math.random = () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      try { return def.plan(job); } finally { Math.random = dice; }
    }
function wsGoingStart(key, job, plan, origin, seed) {
      const kept = { ...job };
      if (kept.vehicle) kept.vehicle = { id: kept.vehicle.id, name: kept.vehicle.name, kind: kept.vehicle.kind };   // (his own one is looked up by its id)
      wsGoingLive = workshopState().going = { id: 'job-' + Date.now().toString(36) + Math.floor(Math.random() * 1000), key, job: kept, product: plan.product || null, title: plan.title || '', origin, seed, begunAt: Date.now(), at: -1, used: {} };
      savePersistentBrainState();
      return wsGoingLive;
    }
function wsGoingEnd(rec) {
      const w = workshopState();
      if (rec && w.going === rec) delete w.going;
      if (wsGoingLive === rec) wsGoingLive = null;
    }
// A job a reload cut off, not taken up again yet
function wsGoingWaits() {
      const g = state.workshop && state.workshop.going;
      return g && typeof g === 'object' && g.key && g !== wsGoingLive ? g : null;
    }
// What the stop he is at (run.slot) had used up of this before the reload: { n, ... } is taken off, and handed back as used
function wsPaidTake(key, amount) {
      const run = wsCycleRun, had = run && run.paid && run.paid[run.slot] && run.paid[run.slot][key];
      if (!had || !(had.n > 0)) return null;
      const n = Math.min(had.n, amount);
      had.n -= n;
      return { ...had, n };
    }
function wsPaidNote(key, r) {
      const run = wsCycleRun, L = run && run.ledger;
      if (!L || !r || !(r.used > 0)) return;
      const slot = (L.used = L.used || {})[run.slot] = L.used[run.slot] || {}, e = slot[key] = slot[key] || { n: 0 };
      e.n += r.used;
      if (r.color) Object.assign(e, { color: r.color, material: r.material });
    }
// The stops, each noting where the job is as it begins and once it is done
function wsNotedStops(stops) {
      return stops.map((st, i) => {
        const idx = Number.isFinite(st.origIdx) ? st.origIdx : i;
        return { ...st, act: async ctx => {
          const run = wsCycleRun;
          if (run) { run.slot = st.slot || String(idx); if (run.ledger && !st.slot) run.ledger.at = idx; }
          savePersistentBrainState();
          const res = await st.act(ctx);
          if (run && run === wsCycleRun && run.ledger && res !== false && !run.leave) { run.ledger.at = idx + 1; savePersistentBrainState(); }
          return res;
        } };
      });
    }
// The stops still to do from stop i on. Some need what the one before left in his hands or got ready: the plan names those to do
// again (plan.goFrom(i): the stops' numbers, in order)
// (electronics: the blank or the sheet he took at the bench goes to the mill or the laser in his hands)
const WS_GO_FROM = { pcbmill: i => (i === 1 ? 0 : i), pcbline: i => (i === 1 ? 0 : i), laser: i => (i === 1 ? 0 : i) };
function wsStopsFrom(plan, i, key = null) {
      const all = (plan.stops || []).map((st, k) => ({ ...st, origIdx: k })), at = Math.max(0, i || 0);
      if (at >= all.length) return [];
      const pick = plan.goFrom || WS_GO_FROM[key], list = pick ? pick(at) : null;
      return Array.isArray(list) ? list.map(k => all[k]).filter(Boolean) : all.slice(Number.isFinite(list) ? list : at);
    }
// A queued job that was cut off and is now done (or failed): off the queue, or back in it
function wsQueueSettle(job, ok) {
      const q = job && job.queued, w = workshopState(), item = q && w.queue.find(x => x.id === q.id && x.status === 'running');
      if (!item) return false;
      if (!ok || (item.batchCount || 1) > 1) { if (ok) item.batchCount -= 1; item.status = 'queued'; }
      else w.queue.splice(w.queue.indexOf(item), 1);
      return true;
    }
// Back to a job a reload cut off. He couldn't get to it: tried again, five times at most, then it is let go
async function wsGoOn(rec) {
      const w = workshopState();
      if (!rec || w.going !== rec || rec === wsGoingLive) return false;
      const def = WORKSHOP_MACHINES[rec.key];
      if (!def || !def.plan) { wsGoingEnd(rec); wsQueueSettle(rec.job, false); savePersistentBrainState(); return false; }
      if (workshopJobRunning || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || !wsHandsFree()) return false;
      if (Date.now() < wsGoingNextAt) return false;
      rec.tries = (rec.tries || 0) + 1;
      wsGoingNextAt = Date.now() + rec.tries * 60000;   // (whatever is in the way has time to go)
      const r = await runMachineJob(rec.key, { ...rec.job }, rec.origin || 'In the Workshop', rec);
      if (w.going === rec && rec.tries < 5) { savePersistentBrainState(); return false; }
      wsGoingEnd(rec);
      wsQueueSettle(rec.job, r === true || r === 'running');
      savePersistentBrainState();
      return r;
    }

// --- Supplies kept in the Workshop -----------------------------------------------------------------
// A delivery goes onto a Storehouse shelf. Before a job he takes what the machine needs off the shelf and
// carries it into the Workshop; it stays there (and off the shelves) until it is used up.
function wsOwnedCount(name) {
      const k = String(name).toLowerCase();
      return ownedItemNames().filter(n => n.toLowerCase() === k).length;
    }
// Never more kept than he still owns (a used-up block is gone from the Workshop too)
function wsKeptSync() {
      const kept = workshopState().kept;
      Object.keys(kept).forEach(k => {
        const n = Math.min(Number(kept[k]) || 0, wsOwnedCount(k));
        if (n > 0) kept[k] = n; else delete kept[k];
      });
      // (never more upstairs than are kept: a used-up sheet is gone from floor 4 too)
      const up = workshopState().upstairs;
      if (up && typeof up === 'object') Object.keys(up).forEach(k => { const n = Math.min(Number(up[k]) || 0, Number(kept[k]) || 0); if (n > 0) up[k] = n; else delete up[k]; });
      return kept;
    }
// How many copies of this name are in the Workshop (js/storehouse.js leaves that many off the shelves)
function keptInWorkshop(name) {
      const w = state.workshop;
      return w && w.kept && typeof w.kept === 'object' ? Number(w.kept[String(name).toLowerCase()]) || 0 : 0;
    }
// The owned thing that answers a supply key (filament: one of his spools)
function wsSupplyItemName(key) {
      const s = WORKSHOP_SUPPLIES[key];
      if (!s) return null;
      if (s.special === 'filament') return ownedItemNames().find(n => /filament/i.test(n) && !isMadeThing(n)) || null;
      return supplyOwned(key);
    }
// Take this job's supplies off the Storehouse shelves (one AS/RS trip each). True when every one he
// needs is now in his hands or already in the Workshop. What he took: wsFetched (names), set down
// at the machine by wsSetDownSupplies.
async function wsFetchSupplies(def, job = {}) {
      wsKeptSync();
      const fetched = [];
      if (typeof fetchFromStorehouse !== 'function' || typeof storedItems !== 'function') return { ok: true, fetched };
      // (what is not shelved yet is on its shelf as far as anyone can see, js/jobtools.js jobToolFetch: he takes it from there)
      if (typeof storePlaceNewCopy === 'function') jobNeeds(def, job).map(wsSupplyItemName).forEach(n => {
        const loose = n && !(typeof heavyKey === 'function' && heavyKey(n)) && !(keptInWorkshop(n) > 0) && !storedItems().some(i => i.name.toLowerCase() === n.toLowerCase()) && state.unstoredItems.find(q => String(q).toLowerCase() === n.toLowerCase());
        if (loose && !(typeof jobToolInHand === 'function' && jobSameName(jobToolInHand(), loose))) storePlaceNewCopy(loose);
      });
      // (several things off the shelves: on the trolley, js/loadingbays.js; trolleyCarryIn takes them from there)
      const shelf = typeof trolleySupplies !== 'function' ? [] : jobNeeds(def, job).map(wsSupplyItemName).filter((n, i, all) => n && all.indexOf(n) === i && !(keptInWorkshop(n) > 0) && !heavyKey(n) && (trolleyHas(n) || storedItems().some(q => q.name.toLowerCase() === n.toLowerCase())));
      const rides = shelf.length > 1 && Boolean(trolleyYard() && trolleys[trolleyYard().id]);
      const rode = rides && trolleyFree() ? await trolleySupplies(shelf) : [];
      if (rides && rode.length < shelf.length) return { ok: false, fetched: rode };
      fetched.push(...rode);
      for (const k of jobNeeds(def, job)) {
        const name = wsSupplyItemName(k);
        if (!name || keptInWorkshop(name) > 0 || rode.includes(name)) continue;
        const key = name.toLowerCase();
        const onShelf = storedItems().some(i => i.name.toLowerCase() === key);
        const inHand = state.unstoredItems.some(n => String(n).toLowerCase() === key);
        // (over 25 kg: from the yard to the hangar door on his hand truck or pallet truck, js/heavygoods.js)
        if (typeof heavyKey === 'function' && heavyKey(name)) {
          if (await heavyBring(name, WORKSHOP_SITE.x, WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 4)) fetched.push(name);   // (no way through with the truck: it stays in the yard)
          else if (heavyWaits(name)) return { ok: false, fetched };   // (still with the post)
          continue;
        }
        if (!onShelf && !inHand) continue;
        if (onShelf) {
          const got = await fetchFromStorehouse(name);
          if (!got) return { ok: false, fetched };
        } else {
          // Not shelved yet (still with the rest of a delivery): he takes it straight from there
          const at = state.unstoredItems.findIndex(n => String(n).toLowerCase() === key);
          if (at >= 0) state.unstoredItems.splice(at, 1);
        }
        fetched.push(name);
      }
      return { ok: true, fetched };
    }
// --- Heavy stock upstairs in the north building ----------------------------------------------------
// A machine on an upper floor of the north building (floor 4: the routers, the east row) gets its heavy
// stock (sheet and plate, blanks and castings, bags and flasks of powder) by the forklift up the 20 t lift to
// its P/D (js/forklift.js forkliftSupplyDelivery); light things come up the stair in his hands. Only stock he
// already has: what the Storehouse gave him for this job, or a copy already in the Workshop. The job waits
// until it is there. workshopState().upstairs: copies of each such thing on an upper floor ({ name: n }).
function wsHeavySupply(key) {
      const s = WORKSHOP_SUPPLIES[key];
      if (!s) return false;
      if (Number.isFinite(s.kg)) return s.kg > 25;   // (its weight is known: by hand up to 25 kg)
      return (s.kind === 'stock' && /sheet|plate|blank|billet|casting/i.test(s.ask)) || /\b\d+ ?kg\b[^,]*(powder|flask)|powder[^,]*\b\d+ ?kg\b/i.test(s.ask);
    }
function wsUpstairs() {
      const w = workshopState();
      if (!w.upstairs || typeof w.upstairs !== 'object') w.upstairs = {};
      return w.upstairs;
    }
// A router's sheet that counts as upstairs is on that router's bed or its P/D's pallet (js/cnc.js routerSheetHere); one
// that is neither has to come up again (BUG-137)
function wsSheetReallyUp(def, k) {
      return !(def && def.kind === 'cnc' && (k === 'plywood' || k === 'mdf') && typeof routerSheetHere === 'function') || routerSheetHere(def.key, k === 'mdf');
    }
// What this job's machine needs brought by the forklift to its P/D: [{ key, name }]. Every machine in the north
// building has a P/D: on floor 1 (the GM-2-5AX's casting and plate, the heavy powder) the forklift sets the pallet
// there straight from the hangar; upstairs it goes up the 20 t lift. (.upstairs counts what waits at a north
// building machine, floor 1 included.) None for the Workshop's own machines.
function wsHeavyForJob(def, job = {}) {
      if (!def || def.building !== 'north') return [];
      const up = wsUpstairs();
      return jobNeeds(def, job).filter(wsHeavySupply).map(k => ({ key: k, name: wsSupplyItemName(k) }))
        .filter(n => n.name && (!((Number(up[n.name.toLowerCase()]) || 0) > 0) || !wsSheetReallyUp(def, n.key)));
    }
// Bring them up before the job starts. fetched: what he just took off the shelves (heavy ones are set down
// on the pallet, the rest stay in his hands). { ok, light } (light: what he still carries)
async function wsLiftHeavySupplies(key, def, job, fetched) {
      // (a sheet counted as upstairs that is not at this router goes up again: the lost one off the count)
      if (def) jobNeeds(def, job).filter(k => wsHeavySupply(k) && !wsSheetReallyUp(def, k)).forEach(k => {
        const n = String(wsSupplyItemName(k) || '').toLowerCase(), up = wsUpstairs();
        if (n && Number(up[n]) > 0) { if (up[n] > 1) up[n]--; else delete up[n]; }
      });
      const heavy = wsHeavyForJob(def, job);
      if (!heavy.length) return { ok: true, light: fetched };
      const names = heavy.map(h => h.name), low = names.map(n => n.toLowerCase());
      // (in his hands: each heavy thing not already in the Workshop, fetched off the shelves just now or owned
      // and never shelved; light: the rest of what he fetched)
      const inHand = names.filter(n => !keptInWorkshop(n)), light = fetched.filter(n => !low.includes(n.toLowerCase()));
      const pd = wsHeavyPD(key);
      const what = names.length === 1 ? String(WORKSHOP_SUPPLIES[heavy[0].key].label || names[0]).replace(/^an? /i, '') : 'heavy stock';
      const setDown = () => wsSetDownSupplies(inHand);
      // (heavy stock on its own skid, in the skid bay by the crate pad or still on the pad: the forklift brings it from
      // there to the P/D; it is never in his hands, js/workshopnorth.js wsSkidRun)
      const skid = pd && typeof wsSkidRecFor === 'function' ? wsSkidRecFor(names) : null;
      if (skid) {
        const done = await wsSkidRun(skid, pd.key);
        if (!done) return { ok: false, light, what };
        return { ok: true, light };
      }
      // (one sheet of stock, WORKSHOP_SUPPLIES[k].sheet: it goes up real size, drawn on the pallet from the moment it is loaded)
      const sheet = heavy.length === 1 && WORKSHOP_SUPPLIES[heavy[0].key] && WORKSHOP_SUPPLIES[heavy[0].key].sheet || null;
      // (it came on the trolley: off it and into his hands first, the rest waits there in the tote)
      const rode = typeof trolleyHas === 'function' ? inHand.filter(trolleyHas) : [];
      for (const n of rode) if (!(await trolleyTakeOut(n))) return { ok: false, light, what };
      const ok = pd && typeof forkliftSupplyDelivery === 'function' ? await forkliftSupplyDelivery(pd.key, what, inHand.length ? setDown : null, sheet ? { sheet } : {}) : false;
      // (whatever happened, nothing heavy is left in his hands: on the pallet in the hangar, or set down there)
      if (inHand.some(n => !keptInWorkshop(n))) setDown();
      if (!ok) return { ok: false, light, what };
      const up = wsUpstairs();
      low.forEach(n => { up[n] = (Number(up[n]) || 0) + 1; });
      savePersistentBrainState();
      return { ok: true, light };
    }

// --- Heavy finished parts come down by the forklift -----------------------------------------------------
// A job upstairs in the north building whose stock went up by the forklift (sheet, plate, blanks, castings,
// powder) makes a part too heavy to carry down the stair: he puts it on the pallet at the machine's P/D and
// the forklift brings it down in the 20 t lift to parking bay 1 in the hangar (js/forklift.js
// forkliftNorthPartDown). One that could not go waits there (workshopState().downWait) and goes with the
// next part from that P/D. Such a part is never carried by hand, not even to the Storehouse: it is kept where
// it is (workshopState().kept, which the Storehouse leaves off its shelves; .upstairs while it is still on
// the pallet up there) and stays on its pallet in the hangar once down.
// (not one whose job ends back in the Workshop, the metal and MJF prints on north floor 2: he has carried it down to
// the printer bench himself by then, and the forklift would go up for a part that is no longer there)
const wsEndsAtBench = {};
function wsCarriedDown(def, job) {
      if (!def || typeof def.plan !== 'function' || typeof wsStopBuilding !== 'function') return false;
      if (wsEndsAtBench[def.key] === undefined) {
        try { const st = def.plan(job || {}).stops || []; wsEndsAtBench[def.key] = st.length > 1 && !wsStopBuilding(st[st.length - 1]); } catch (e) { return false; }
      }
      return wsEndsAtBench[def.key];
    }
function wsHeavyMade(def, job = {}) {
      if (def && typeof def.heavyMade === 'function') return Boolean(def.heavyMade(job));   // (it knows its pieces: a box or a side table goes down in his hands)
      return !wsCarriedDown(def, job) && Boolean(def && def.building === 'north' && ((def.floor || 1) >= 2 || wsSkidJob(def, job)) && jobNeeds(def, job).some(wsHeavySupply));
    }
// A job whose stock travels on its own skid (the GM-2-5AX's 650 kg casting, WORKSHOP_SUPPLIES.bigCasting.skid): its
// finished part is as heavy to carry. The jib takes it off the table onto that skid at the P/D and the forklift
// takes it from there to parking bay 1 in the hangar, as for a part made upstairs.
function wsSkidJob(def, job = {}) {
      return Boolean(def && jobNeeds(def, job).some(k => WORKSHOP_SUPPLIES[k] && WORKSHOP_SUPPLIES[k].skid));
    }
function wsHeavyPD(key) {
      // (def.pdAt: a job of several machines whose stock goes to one of them, the woodshop's to the lumber rack)
      const at = WORKSHOP_MACHINES[key] && WORKSHOP_MACHINES[key].pdAt || key;
      return typeof northBuildingPD === 'function' ? northBuildingPD().find(q => q.machine === at) || null : null;
    }
// The name of the part a job's finish just made (addMadeThing logs it), or the plan's own name for it
function wsMadeSince(t0, fallback) {
      const m = workshopState().made[0];
      return m && m.at >= t0 && m.name ? m.name : fallback;
    }
// A heavy part stays where it is: off his list of things to carry to the Storehouse, kept in the Workshop
// (upstairs: on the pallet at its P/D). True when it was his to keep.
function wsKeepHeavyInPlace(name, upstairs) {
      const k = String(name || '').toLowerCase();
      if (!k) return false;
      const i = state.unstoredItems.findIndex(n => String(n).toLowerCase() === k);
      if (i >= 0) state.unstoredItems.splice(i, 1);
      else if (wsOwnedCount(k) <= keptInWorkshop(name)) return false;
      const kept = workshopState().kept;
      kept[k] = (Number(kept[k]) || 0) + 1;
      if (upstairs) { const up = wsUpstairs(); up[k] = (Number(up[k]) || 0) + 1; }
      if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
      return true;
    }
async function wsBringHeavyDown(key, def, job, product) {
      const pd = wsHeavyPD(key);
      if (!product || !pd || !wsHeavyMade(def, job)) return null;
      const w = workshopState();
      // (a skid job's part still on the machine's table, not on its skid: nothing for the forklift yet)
      if (wsSkidJob(def, job) && w.gmTable) return null;
      if (!Array.isArray(w.downWait)) w.downWait = [];
      // (on the pallet upstairs now: never in his hands on the stair, nor on the Storehouse run)
      wsKeepHeavyInPlace(product, true);
      w.downWait.push({ name: product, pd: pd.key, at: Date.now(), kept: true });
      const here = w.downWait.filter(d => d && d.pd === pd.key);
      const what = here.length === 1 ? String(here[0].name).replace(/^(an?|the)\s+/i, '') : `${here.length} finished parts`;
      const ok = typeof forkliftNorthPartDown === 'function' ? await forkliftNorthPartDown(pd.key, what) : false;
      if (ok) {
        // down in the hangar on its pallet (parking bay 1): still kept in the Workshop, no longer upstairs
        const up = wsUpstairs();
        here.forEach(d => { const k = String(d.name).toLowerCase(), n = (Number(up[k]) || 0) - 1; if (n > 0) up[k] = n; else delete up[k]; });
        w.downWait = w.downWait.filter(d => !(d && d.pd === pd.key));
      }
      else state.speechBubble = `The ${what} ${typeof flAre === 'function' && flAre(what) === 'are' ? 'wait' : 'waits'} on the ${wsSkidJob(def, job) ? 'skid' : 'pallet'} at P/D ${pd.key}${(pd.floor || 1) > 1 ? ' upstairs' : ''}; the forklift ${(pd.floor || 1) > 1 ? 'brings' : 'takes'} ${here.length === 1 ? 'it' : 'them'} ${(pd.floor || 1) > 1 ? 'down' : 'to the hangar'} on the next run.`;
      savePersistentBrainState();
      return ok;
    }

// The stops of a job whose part is too heavy for the stair, the last one ending with it set on the pallet at
// the P/D (unchanged when there is no such part, or the job is left running by itself)
function wsPalletAtEnd(stops, pd, product) {
      if (!pd || !product || !stops.length) return stops;
      const last = stops[stops.length - 1];
      return [...stops.slice(0, -1), { ...last, act: async ctx => {
        const r = await last.act(ctx);
        if (r === false || (wsCycleRun && wsCycleRun.leave)) return r;
        const what = String(product).replace(/^(an?|the)\s+/i, '');
        // (on floor 1, a part on a skid: the jib lifts it off the table onto the skid at the P/D)
        if ((pd.floor || 1) === 1 && typeof northJibUnloadPart === 'function') {
          const m = typeof northMachineModel === 'function' ? northMachineModel(pd.machine) : null;
          if (m) await northJibUnloadPart(ctx, m.userData, m, what);
          return r;
        }
        ctx.say(`Onto the pallet at P/D ${pd.key}`, `The ${what} ${typeof flAre === 'function' ? flAre(what) : 'is'} too heavy for the stair: onto the pallet at P/D ${pd.key} for the forklift.`);
        if (typeof tripPause === 'function') await tripPause(1200);
        return r;
      } }];
    }

// Set down on the floor at the machine: he goes down to it first (standing, his hands stopped 21 cm off the box, BUG-166)
async function wsSetDownLow(ctx, fetched, stop = null) {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null, trip = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos;
      if (!o || !trip || typeof garageBendTo !== 'function' || typeof keloHandoffSettled !== 'function') { wsSetDownSupplies(fetched, stop); return; }
      await keloHandoffSettled();
      // (beside the vehicle on the lift: behind him, not between him and its side, where he steps up to it next and stood in the tote, BUG-521)
      const car = typeof garageCarSide === 'function' && garageTripVehicle() ? garageCarSide(0.75) : null;
      if (car && Math.hypot(car.x - trip.x, car.z - trip.z) < 2) await garageTurnTo({ x: 2 * trip.x - car.x, z: 2 * trip.z - car.z });
      const f = indoorTrip.rotY, up = await garageBendTo({ x: trip.x + Math.sin(f) * 0.55, y: trip.y, z: trip.z + Math.cos(f) * 0.55 }, o);
      try { wsSetDownSupplies(fetched, stop); await keloHandoffSettled(); } finally { if (up) await up(); }
    }
function wsSetDownSupplies(fetched, stop = null) {
      // (what still waits in the tote on the trolley is not here: it stays his to bring, or goes back in, js/loadingbays.js)
      if (fetched && typeof trolleyHas === 'function' && trolleys[trolleyYard()?.id]?.tote) fetched = fetched.filter(n => !trolleyHas(n));
      if (!fetched || !fetched.length) return;
      const toteStays = typeof toteDeliver === 'function' && toteDeliver(fetched, stop);
      const kept = workshopState().kept;
      fetched.forEach(n => {
        const k = n.toLowerCase();
        kept[k] = (Number(kept[k]) || 0) + 1;
        // its shelf record (taken out for this trip) goes: the copy lives in the Workshop now, its slot is free
        if (Array.isArray(state.storeCopies)) {
          const i = state.storeCopies.findIndex(c => c && c.out && typeof c.name === 'string' && c.name.toLowerCase() === k);
          if (i >= 0) state.storeCopies.splice(i, 1);
        }
      });
      if (!toteStays && typeof setCarriedObject === 'function') setCarriedObject(null);
      if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
      savePersistentBrainState();
    }

const WS_PRIORITY_RANK = { high: 0, normal: 1, low: 2 };
function wsNormalizePriority(p) {
      return p === 'high' || p === 'low' ? p : 'normal';
    }
function wsJobSignature(job) {
      const j = job && typeof job === 'object' ? job : {};
      const veh = j.vehicle && typeof j.vehicle === 'object' ? (j.vehicle.id || j.vehicle.name || '') : (j.vehicle || '');
      return JSON.stringify({
        make: String(j.make || '').trim().toLowerCase(),
        service: String(j.service || '').trim().toLowerCase(),
        vehicle: String(veh).trim().toLowerCase()
      });
    }
function wsIsOutsideShop(key) {
      return typeof MAKER_OUTSIDE_SHOPS !== 'undefined' && Boolean(MAKER_OUTSIDE_SHOPS[key]);
    }
function workshopQueueJob(machine, job = {}, opts = {}) {
      const isOut = wsIsOutsideShop(machine);
      const def = typeof WORKSHOP_MACHINES !== 'undefined' ? WORKSHOP_MACHINES[machine] : null;
      if (!def && !isOut) return null;
      const w = workshopState();
      const priority = wsNormalizePriority(opts.priority);
      const batch = opts.batch !== false;
      const cleanJob = job && typeof job === 'object' ? { ...job } : {};
      const sig = wsJobSignature(cleanJob);
      if (batch) {
        const existing = w.queue.find(q => q.status === 'queued' && q.machine === machine && wsJobSignature(q.job) === sig);
        if (existing) {
          existing.batchCount = (existing.batchCount || 1) + Math.max(1, Number(opts.batchCount) || 1);
          if (WS_PRIORITY_RANK[priority] < WS_PRIORITY_RANK[wsNormalizePriority(existing.priority)]) existing.priority = priority;
          savePersistentBrainState();
          renderWorkshopBrain();
          if (typeof showToast === 'function') showToast(`📦 Batched ${def ? (def.short || def.name) : machine} job (×${existing.batchCount})`);
          return existing;
        }
      }
      const item = {
        id: 'wq-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
        machine,
        job: cleanJob,
        priority,
        status: 'queued',
        batchCount: Math.max(1, Number(opts.batchCount) || 1),
        addedAt: Date.now()
      };
      // (two jobs queued in the same millisecond could share an id: cancelling one then took the other)
      while (w.queue.some(q => q && q.id === item.id)) item.id += 'x';
      w.queue.push(item);
      savePersistentBrainState();
      renderWorkshopBrain();
      if (typeof showToast === 'function') showToast(`📋 Queued ${def ? (def.short || def.name) : (typeof makerShopName === 'function' ? makerShopName(machine) : machine)}`);
      return item;
    }
function workshopCancelJob(id) {
      const w = workshopState();
      const idx = w.queue.findIndex(q => q.id === id);
      if (idx < 0) return false;
      w.queue.splice(idx, 1);
      savePersistentBrainState();
      renderWorkshopBrain();
      return true;
    }
function workshopMoveJob(id, dir) {
      const w = workshopState();
      const i = w.queue.findIndex(q => q.id === id);
      if (i < 0) return false;
      if ((dir === 'up' || dir === -1) && i > 0) {
        [w.queue[i - 1], w.queue[i]] = [w.queue[i], w.queue[i - 1]];
      } else if ((dir === 'down' || dir === 1) && i < w.queue.length - 1) {
        [w.queue[i + 1], w.queue[i]] = [w.queue[i], w.queue[i + 1]];
      } else if (dir === 'top' && i > 0) {
        const [item] = w.queue.splice(i, 1);
        w.queue.unshift(item);
      } else if (dir === 'bottom' && i < w.queue.length - 1) {
        const [item] = w.queue.splice(i, 1);
        w.queue.push(item);
      } else {
        return false;
      }
      savePersistentBrainState();
      renderWorkshopBrain();
      return true;
    }
function workshopSetJobPriority(id, priority) {
      const w = workshopState();
      const item = w.queue.find(q => q.id === id);
      if (!item) return false;
      item.priority = wsNormalizePriority(priority);
      savePersistentBrainState();
      renderWorkshopBrain();
      return true;
    }
function workshopBatchGroups() {
      const groups = new Map();
      workshopState().queue.filter(q => q.status === 'queued').forEach(q => {
        if (!groups.has(q.machine)) groups.set(q.machine, { machine: q.machine, count: 0, totalRuns: 0, items: [] });
        const g = groups.get(q.machine);
        g.count += 1;
        g.totalRuns += (q.batchCount || 1);
        g.items.push(q);
      });
      return [...groups.values()];
    }

function machineKnown(key) {
      const def = WORKSHOP_MACHINES[key];
      const known = workshopState().known;
      if (known[key]) return true;
      const k = def && def.learnAs ? def.learnAs : key;
      return Boolean(known[k]) || (key === 'woodlathe' && Boolean(known.woodturning));
    }

function supplyOwned(key) {
      const s = WORKSHOP_SUPPLIES[key];
      if (!s) return null;
      if (s.special === 'filament') {
        if (typeof pruneSpools === 'function') pruneSpools();
        if (typeof totalFilament === 'function') return totalFilament() > 0 ? 'filament' : null;
      }
      return ownedItemNames().find(n => s.re.test(n) && !isMadeThing(n)) || null;
    }

// Things he made himself ("An SLA-printed resin miniature") are never mistaken for supplies
const MADE_THING_RE = /\b(FDM|SLA|DLP|MSLA|SLS|DMLS|MJF|PolyJet|binder-jetted|DED|EBM|LOM)-(printed|built)\b|\b(Haas|Taurus|gantry|Avid|AltMill|ShopSaber|Laguna|PCB|plasma|wire-EDM)-(machined|routed|milled|cut)\b|\bhomemade\b|3-?D-printed|\bgarage-fabricated\b|\bwelded (steel|aluminium|stainless)\b|\bcast concrete\b/i;
function isMadeThing(name) {
      return MADE_THING_RE.test(String(name || ''));
    }

// Waiting on it already (asked, or it's at the post office)?
function supplyAwaited(key) {
      const s = WORKSHOP_SUPPLIES[key];
      if (!s) return false;
      return state.requestsToUser.some(r => !r.fulfilled && s.re.test(r.requestedGear || ''))
        || state.mailbox.some(m => s.re.test(m.name || ''))
        || (typeof filamentRequested === 'function' && s.special === 'filament' && filamentRequested());
    }

function wsExtraNeeds(def, job = {}) {
      const k = def && def.key;
      const make = String((job && (job.make || job.product || job.metal)) || '');
      const extra = [];
      if (k === 'taurus' && (!make || /brass|bronze|propeller/i.test(make))) extra.push('brassStock');
      if (k === 'edm' && /brass/i.test(make)) extra.push('brassStock');
      if (k === 'laser') extra.push('opticalLens');
      if (k === 'waterjet' && /lens|optic/i.test(make)) extra.push('opticalLens');
      if ((k === 'fdm' || k === 'haasvs1' || k === 'haasvs3' || k === 'avid4896' || k === 'shopsaber') && /carbon|drone|quadcopter/i.test(make)) extra.push('carbonSheet');
      if (k === 'bandsaw' || k === 'ded') extra.push('bandsawBlade');   // (the robot's part is sawn off its base plate)
      if (k === 'garage') extra.push('jackStands');
      return extra;
    }

// Everything this job needs: the machine's own list plus the extras the job adds
function jobNeeds(def, job = {}) {
      const list = [...(def.needsFor ? def.needsFor(job || {}) : def.needs || []), ...wsExtraNeeds(def, job), ...(job.needs || [])];
      return [...new Set(list.map(n => (typeof n === 'string' ? n : n.key)))];
    }

function missingSupplies(def, job = {}) {
      return jobNeeds(def, job).filter(k => !supplyOwned(k));
    }

// Ready to run? If not, he goes and learns it, or asks for what's missing. Returns true when ready.
function machineReady(key, job = {}, { quiet = false, context = 'Workshop' } = {}) {
      const def = WORKSHOP_MACHINES[key];
      if (!def) return false;
      if (!machineKnown(key)) {
        if (!quiet) {
          state.speechBubble = `I've never used the ${def.name}. I'll read up on how it's really done at NetNode before I touch it.`;
          renderAllUI();
          doWhenFree(typeof netKeep === 'function' ? netKeep(() => researchMachine(key)) : () => researchMachine(key), { key: 'research-machine:' + key });
        }
        return false;
      }
      const missing = missingSupplies(def, job);
      if (missing.length) {
        if (!quiet) requestSupplies(def, missing, context);
        return false;
      }
      return true;
    }

function requestSupplies(def, missing, context = 'Workshop') {
      const w = workshopState();
      const asked = [];
      missing.forEach(k => {
        const s = WORKSHOP_SUPPLIES[k];
        if (!s || supplyAwaited(k)) return;
        if (s.special === 'filament' && typeof requestFilament === 'function') { if (requestFilament(`The ${def.name} needs filament to print.`)) asked.push(s.ask); return; }
        const why = `${def.name}: I need ${s.label || plainItem(s.ask).toLowerCase()}${s.kind === 'safety' ? ' to work safely' : s.kind === 'workholding' ? ' to hold the work down' : ''}.`;
        addItemRequest(s.ask, s.kind === 'stock' || s.kind === 'consumable' ? 'material' : 'tool', why, `${context}: ${def.name}`);
        w.asked[k] = Date.now();
        asked.push(s.ask);
      });
      const names = missing.map(k => WORKSHOP_SUPPLIES[k] ? plainItem(WORKSHOP_SUPPLIES[k].ask).toLowerCase() : k);
      state.speechBubble = clipSaid(`For the ${def.name} I still need ${names.join(', ')}.${asked.length ? ` I asked for ${asked.length === 1 ? 'it' : 'them'}.` : ' I\'m waiting for them to come.'}`, 380);
      if (asked.length) showToast(`🏭 Kelo-1 asked for what the ${def.name} needs`);
      savePersistentBrainState();
      renderAllUI();
      return asked;
    }

// Use up some of a supply (the right owned thing for it). Filament comes off printer.js spools.
function useWorkshopSupply(key, amount = 1, why = '') {
      const s = WORKSHOP_SUPPLIES[key];
      if (!s) return null;
      // (this stop had used it before the reload that cut it off)
      const had = wsPaidTake(key, amount);
      if (had) {
        if (had.n < amount) useWorkshopSupply(key, amount - had.n, why);
        return { used: amount, name: supplyOwned(key) || s.ask, color: had.color, material: had.material };
      }
      if (s.special === 'filament') {
        if (typeof loadSpool !== 'function') return null;
        const spool = loadSpool();
        if (!spool) return null;
        const grams = Math.min(spool.grams, amount);
        spool.grams = Math.max(0, Math.round((spool.grams - grams) * 10) / 10);
        if (spool.grams <= 0 && typeof finishSpool === 'function') finishSpool(spool);
        if (typeof refreshPrinterSpool === 'function') refreshPrinterSpool();
        const out = { used: grams, color: spool.color, material: spool.material };
        wsPaidNote(key, out);
        return out;
      }
      const name = supplyOwned(key);
      if (!name) return null;
      // Things that don't get used up (a respirator, a vise) are simply used
      if (typeof isConsumableItem === 'function' && !isConsumableItem(name)) return { used: 0, name };
      const r = useUpItem(name, amount, { why });
      wsPaidNote(key, r);
      wsKeptSync();
      // The last of it: he'll need more for this machine, so he asks (once)
      if (r && r.ranOut && !supplyOwned(key) && !supplyAwaited(key)) {
        if (addItemRequest(s.ask, s.kind === 'stock' || s.kind === 'consumable' ? 'material' : 'tool', `I used up the last of my ${wsThing(name)}${why ? ` (${why})` : ''}, and my Workshop needs more.`, 'Workshop')) workshopState().asked[key] = Date.now();
      }
      return { ...r, name };
    }

// --- Learning a machine at NetNode -----------------------------------------------------------------
async function researchMachine(key, originLabel = 'Reading Up on a Machine') {
      const def = WORKSHOP_MACHINES[key];
      if (!def || machineKnown(key)) return false;
      if (state.isBusy || state.isBrowsing || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof netLater === 'function' && netLater('machine:' + key, () => researchMachine(key, originLabel))) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.moodEmoji = '📘';
        state.moodTitle = `Researching the ${def.name}`.slice(0, 80);
        state.speechBubble = `Before I run the ${def.name} I want to know how it's really done, and what it needs.`;
        renderAllUI();
        if (typeof keloToNetNode === 'function') keloToNetNode();
        if ((await waitForArrival(60000)) === false || !(await workAtPoint(cafe, 5, atResearchDesk))) return false;
        const hops = [];
        for (const title of def.wiki || []) {
          let article = null;
          try { article = typeof wikiSummary === 'function' ? await wikiSummary(title) : null; } catch (e) {}
          if (article) hops.push({ title: article.title, url: article.url, extract: String(article.extract || '').slice(0, 280) });
        }
        if (!atResearchDesk(cafe)) return false;
        const w = workshopState();
        const learnKey = def.learnAs || key;
        const needs = jobNeeds(def).map(k => WORKSHOP_SUPPLIES[k] ? plainItem(WORKSHOP_SUPPLIES[k].ask).toLowerCase() : k);
        w.known[learnKey] = { at: Date.now(), from: hops.map(h => h.title), needs };
        // Learning a printer or a line teaches its post-processing stations too
        (def.teaches || []).forEach(k => { if (!w.known[k]) w.known[k] = { at: Date.now(), from: [def.name] }; });
        state.webHistory.unshift({ query: `How to use a ${def.name}`, time: 'Just now', verdict: def.learned, hops });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        state.moodTitle = `Learned how the ${def.name} works`.slice(0, 80);
        state.speechBubble = clipSaid(`${def.learned} ${needs.length ? `It takes: ${needs.join(', ')}.` : ''}`, 400);
        state.changedLatelySummary = `Researched the ${def.name} at NetNode`;
        state.wonderLevel = Math.min(100, state.wonderLevel + 5);
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: `📘 Learned the ${def.name}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I read up on the ${def.name}${hops.length ? ` (${hops.map(h => h.title).join(', ')})` : ''}. ${def.learned}${needs.length ? ` To run it properly I need: ${needs.join(', ')}.` : ''}`
        });
        if (typeof gainSkill === 'function') gainSkill('ws-' + key, def.skill || def.name, 2);
        showToast(`📘 Kelo-1 researched the ${def.name}`);
        savePersistentBrainState();
        renderAllUI();
        setTimeout(() => machineReady(key, {}, { context: 'Getting ready' }), 1500);
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// --- Running a job ---------------------------------------------------------------------------------
let workshopJobRunning = null;

// key: the machine; job: { make: product idea, vehicle, service ... } (each machine file reads it)
// again: the record of a job a reload cut off (wsGoOn), gone on with at the stop it was at
// The cycle a machine is busy with: it runs by itself, or its part still waits in it to be collected (at a station of another machine's
// job, the station's). Before, a second Jet Fusion job was set up in the printer in the middle of the first one's build (BUG-271)
function wsMachineTaken(key) {
      const w = state.workshop;
      return w && Array.isArray(w.cycles) ? w.cycles.find(c => c.alone && (c.stopKey || c.key) === key) || null : null;
    }
// (jobs somebody asked for are kept in the queue until then; a shop order or a build asks again by itself)
const WS_ASKED_ONCE = new Set(['A Visitor Asked', 'Decided to Use a Machine', 'Shop Visit', 'Requested by Human']);
async function runMachineJob(key, job = {}, originLabel = 'In the Workshop', again = null) {
      const def = WORKSHOP_MACHINES[key];
      if (!def || !def.plan) return false;
      if (workshopJobRunning || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // (the one a reload cut off comes first)
      if (!again && wsGoingWaits()) { const g = wsGoingWaits(); doWhenFree(() => wsGoOn(g), { key: 'ws-go-on:' + g.id }); return false; }
      const taken = again ? null : wsMachineTaken(key);
      if (taken) {
        const left = wsCycleLeft(taken), what = plainItem(taken.product || 'a part');
        if (WS_ASKED_ONCE.has(originLabel)) workshopQueueJob(key, job);
        state.speechBubble = clipSaid(`The ${def.name} still has the ${what} in it${left > 0 ? `, about ${wsGameTime(left)} to go` : ', done and waiting for me'}. The next job goes in after that.`, 380);
        renderAllUI();
        return 'waiting';
      }
      if (typeof buildWorkshop3D === 'function') buildWorkshop3D();
      // (once he was at the first stop its supplies were there, and some are used up by now)
      const begun = Boolean(again && again.at >= 0);
      if (!begun && !machineReady(key, job, { context: originLabel })) { if (again) wsGoingEnd(again); return 'not-ready'; }
      if (typeof gloveHomeNeeded === 'function' && gloveHomeNeeded()) {   // (his leather pair never comes near a machine that turns)
        await gloveHomeFirst();
        if (workshopJobRunning || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      }
      const seed = again && Number.isFinite(again.seed) ? again.seed : Math.floor(Math.random() * 4294967296);
      const plan = wsPlanOf(def, job, seed);
      if (!plan) return false;
      // (the plan's clean-up runs once, however the job ends: refused before it starts, or after the visit)
      let cleaned = false;
      const cleanup = async () => {
        if (cleaned || !plan.cleanup) return;
        cleaned = true;
        try { await plan.cleanup(); } catch (e) { console.warn('job clean-up', e); }
      };
      // plan.before(ctx): work done (and awaited) before the job takes the busy state, e.g. the forklift
      // loading a sheet onto the router bed (js/cnc.js): a forklift trip started from inside the job would wait
      // for the job, and the job for the trip. false: the job does not start
      if (typeof plan.before === 'function') {
        let pre;
        try { pre = await plan.before({ key, def, job, origin: originLabel, plan }); }
        catch (e) { console.warn('job before', e); pre = false; }
        if (pre === false || workshopJobRunning || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) {
          await cleanup();
          return false;
        }
      }
      if (again) plan.product = again.product || plan.product;
      const going = again || wsGoingStart(key, job, plan, originLabel, seed), paid = again ? JSON.parse(JSON.stringify(again.used || {})) : null;
      wsGoingLive = going;
      let reached = !again;   // (gone on with, and he couldn't get there: the record stays)
      workshopJobRunning = { key, at: Date.now(), title: plan.title || '', product: plan.product || '' };
      state.isPracticing = true;
      let home = null;   // (what he made, still in his hands when the job is booked)
      try {
        // First the supplies: off the Storehouse shelves and into his hands (they come with him)
        // (gone on with after a reload: not again what a stop has used up already)
        const spent = new Set(Object.values(paid || {}).flatMap(o => Object.keys(o))), supDef = spent.size ? { ...def, needsFor: j => jobNeeds(def, j).filter(k => !spent.has(k)) } : def;
        const sup = await wsFetchSupplies(supDef, job);
        if (!sup.ok) {
          const pal = typeof flFetchText === 'function' ? flFetchText('shop') : null;
          state.speechBubble = pal ? `The job on the ${def.name} waits for ${pal}.` : `I couldn't get what the ${def.name} needs out of the Storehouse just now. I'll try later.`;
          if (sup.fetched.length && typeof setCarriedObject === 'function') setCarriedObject(null);
          return false;
        }
        // Heavy stock for a machine upstairs goes up by the forklift first; the job waits for it
        const lift = await wsLiftHeavySupplies(key, supDef, job, sup.fetched);
        if (!lift.ok) {
          wsSetDownSupplies(lift.light);
          const many = typeof flAre === 'function' && flAre(lift.what) === 'are';
          state.speechBubble = `The ${lift.what} for the ${def.short || def.name} ${many ? 'have' : 'has'} to go up by the forklift first; ${many ? 'they wait' : 'it waits'} in the hangar until ${many ? 'they' : 'it'} can. I'll start the job when ${many ? 'they are' : 'it is'} upstairs.`;
          renderAllUI();
          return 'waiting';
        }
        sup.fetched = lift.light;
        // plan.afterLift(ctx): work once the heavy stock is upstairs (the supply delivery's forklift run has ended),
        // before the visit, e.g. the sheet off its pallet onto the router bed (js/cnc.js forkliftSheetToBed). The job
        // holds the busy state here, as the delivery did. false or a throw: what he carries is set down, the job does
        // not start (the plan's clean-up still runs once, below)
        if (again && typeof plan.goOn === 'function' && plan.goOn(spent)) { /* (its stock is on the machine already) */ } else if (typeof plan.afterLift === 'function') {
          let post;
          try { post = await plan.afterLift({ key, def, job, origin: originLabel, plan, fetched: sup.fetched.slice() }); }
          catch (e) { console.warn('job afterLift', e); post = false; }
          if (post === false) { wsSetDownSupplies(sup.fetched); return false; }
        }
        // (what came on the trolley: the tote off its deck, js/loadingbays.js)
        if (typeof trolleyCarryIn === 'function' && !(await trolleyCarryIn(sup.fetched))) return false;
        state.currentLocKey = 'workshop';
        state.customPlaceName = "his Workshop";
        state.moodEmoji = def.emoji || '🏭';
        state.moodTitle = plan.visit ? wsBadgeTitle(plan.title || `Using the ${def.name}`) : `Heading to the Workshop`;
        state.speechBubble = sup.fetched.length
          ? `Carrying ${sup.fetched.length === 1 ? wsThing(sup.fetched[0]) : `${sup.fetched.length} things`} over to the ${def.name}.`
          : plan.speech || `Off to the Workshop to use the ${def.name}.`;
        renderAllUI();
        // He sets them down at the machine, at the first stop, before he starts
        let stops = (again ? wsStopsFrom(plan, again.at, key) : plan.stops || []).map((st, i) => (i === 0 && sup.fetched.length ? { ...st, act: async ctx => { await wsSetDownLow(ctx, sup.fetched, st); return st.act(ctx); } } : st));
        // A heavy part made upstairs: at the end of the last stop he puts it on the pallet at the machine's P/D
        const heavyPD = plan.product && wsHeavyMade(def, job) ? wsHeavyPD(key) : null;
        stops = placeTakeAlong(wsPalletAtEnd(stops, heavyPD, plan.product), plan.product, Boolean(heavyPD) || placeStays(plan.product));   // (js/realplaces.js)
        // (every step of it done before the reload: only driven out, or only booked)
        const over = !again ? '' : (plan.over && plan.over()) || (!plan.visit && !stops.length ? 'book' : '');
        if (over === 'drive') stops = [{ key, floor: 1, origIdx: (plan.stops || []).length - 1, act: async () => true }];
        // (a plan with its own visit, like the garage hall's, goes there instead of into the Workshop)
        wsCycleRun = { key, job, plan, rec: null, leave: false, ledger: going, paid, slot: 'visit' };
        if (again) { state.speechBubble = `I was in the middle of this. Back to it.`; renderAllUI(); }
        const results = over === 'book' ? [] : plan.visit ? await plan.visit() : await goIntoWorkshop({ vehicle: job.vehicle || null, stops: wsNotedStops(stops), ...(again ? { stepCount: (plan.stops || []).length } : {}), leave: () => Boolean(wsCycleRun && wsCycleRun.leave) });
        const started = wsCycleRun && wsCycleRun.leave && wsCycleRun.rec;
        if (results) reached = true;
        if (wsCycleRun && wsCycleRun.rec) {
          wsCycleLive.delete(wsCycleRun.rec.id);
          // a hands-on cycle finished in this visit is done with; one left half done is resumed later
          if (!started && wsCycleRun.rec.done) { const w0 = workshopState(); w0.cycles = w0.cycles.filter(c => c !== wsCycleRun.rec); }
        }
        wsCycleRun = null;
        if (started && results) {
          // An unattended cycle is running: the product comes when he collects it (wsCollectCycle)
          const on = wsCycleNames(started);
          state.moodTitle = wsBadgeTitle(`Left the ${on.short} running`);
          state.speechBubble = `The ${on.name} is running: about ${wsGameTime(started.durMs)} to go. I'll come back for ${wsThing(started.product || 'it')}.`;
          savePersistentBrainState();
          renderAllUI();
          return 'running';
        }
        if (plan.visit && results) wsSetDownSupplies(sup.fetched);
        if (!results) {
          state.speechBubble = `I couldn't get into the Workshop just now. I'll try the ${def.name} later.`;
          return false;
        }
        state.moodTitle = wsBadgeTitle(plan.title || `Using the ${def.name}`);
        const ok = results.every(r => r !== false);
        const w = workshopState();
        wsGoingEnd(going);   // (booked from here on, in one go)
        w.jobs += 1;
        w.log.unshift({ key, at: Date.now(), ok, what: plan.product || plan.title || def.name });
        if (w.log.length > 30) w.log.length = 30;
        const t0 = Date.now();
        if (ok && plan.finish) { if (again) wsFinishAs(plan, again.product); else plan.finish(); }
        if (ok && !heavyPD) home = wsMadeSince(t0, plan.product);
        // (a heavy part made upstairs: down by the forklift to the hangar, under the name it was made as)
        if (ok && heavyPD) await wsBringHeavyDown(key, def, job, wsMadeSince(t0, plan.product));
        else if (!ok && plan.failed) plan.failed();
        savePersistentBrainState();
        renderAllUI();
        return ok;
      } finally {
        wsCycleRun = null;
        workshopJobRunning = null;
        if (reached) wsGoingEnd(going); else if (wsGoingLive === going) wsGoingLive = null;
        // (a plan's own clean-up: what a job stopped part way left in his hands is set down, js/garage.js)
        await cleanup();
        state.isPracticing = false;
        if (home) await placeProductHome(plan.product, home);
      }
    }

// A step at a machine: say what's happening, animate, and earn some skill in it
// Titles fit the status badge (about 40 characters): a long one loses its "on the <machine>" tail,
// then is cut at a word
function wsBadgeTitle(t, max = 42) {
      let s = String(t || '');
      if (s.length > max) s = s.replace(/\s+(on|in|with|at) the [^,]+$/i, '');
      if (s.length > max) s = s.slice(0, max).replace(/\s+\S*$/, '');
      return s;
    }

async function machineStep(ctx, title, ms, anim = null, speech = null) {
      // An unattended cycle was just started in this visit: the rest of this stop waits for the collection
      if (wsCycleRun && wsCycleRun.leave) return;
      const stopNow = typeof workshopTrip !== 'undefined' && workshopTrip.stop ? workshopTrip.stop : null;
      const cyc = wsCycleRun && !wsCycleRun.collecting ? wsCycleFor(wsCycleRun.key, stopNow && stopNow.key, title) : null;
      const isCycle = Boolean(cyc);
      title = wsBadgeTitle(title);
      ctx.say(title, speech);
      if (ctx.def) ctx.work();
      // Machine-specific live workpiece + moving toolhead + chips/sparks/shavings + hand reach IK
      let liveWp = null, toolHead = null, wpMat = null, chipPts = null, chipGeo = null, chipMat = null, reachFn = null;
      const prevReachFn = typeof keloReach !== 'undefined' ? keloReach.fn : null;
      // (put back as it was: a tool in his hands stays held, or after the step his hands eased after the lathe gouge
      // and let go of it while he walked, 43 cm live)
      const prevReach = prevReachFn ? { until: keloReach.until, held: keloReach.held } : null;
      const host = ctx && (ctx.model || ctx.group || (ctx.station && ctx.station.group));
      const mKey = String((ctx && ((ctx.def && ctx.def.key) || (ctx.stop && ctx.stop.key) || ctx.key)) || (workshopJobRunning && workshopJobRunning.key) || title || '').toLowerCase();
      const isLathe = /lathe/.test(mKey);
      const isWood = /wood|planer|bandsaw|router|jointer|table ?saw/.test(mKey);
      const isGrinder = /grinder|cutoff|chop|sander/.test(mKey);
      const hasCustomAnimModel = /fdm|sla|dlp|msla|sls|dmls|mjf|polyjet|binder|ded|ebm|lom|haas|avid|altmill|shopsaber|laguna|taurus|woodlathe|tablesaw|laser|pcbmill|pcbline|paste|pnp|reflow|aoi|wave|encbench|glass|gloryhole|annealer|marver|plasma|edm/.test(mKey)
        || Boolean(host && host.userData && (host.userData.head || host.userData.gantry || host.userData.platform || host.userData.doors || host.userData.work || host.userData.inner));
      // The stand-in workpiece and tool only on a machine that says where its work surface is
      // (userData.worktopY, model units): elsewhere (the garage's lifts, compressor, press...) they floated
      // in mid-air over the machine
      const worktopY = host && host.userData ? host.userData.worktopY : undefined;
      if (host && typeof THREE !== 'undefined' && !hasCustomAnimModel && Number.isFinite(worktopY)) {
        const geo = isLathe
          ? new THREE.CylinderGeometry(0.085, 0.085, 0.48, 12).rotateZ(Math.PI / 2)
          : isWood
            ? new THREE.BoxGeometry(0.46, 0.08, 0.24)
            : new THREE.BoxGeometry(0.32, 0.18, 0.24);
        wpMat = new THREE.MeshStandardMaterial({
          color: isWood ? 0xc28550 : 0x64748b,
          roughness: isWood ? 0.85 : 0.75,
          metalness: isWood ? 0.05 : 0.45
        });
        liveWp = new THREE.Mesh(geo, wpMat);
        liveWp.position.set(0, worktopY + (isLathe ? 0.12 : 0.05), 0);
        host.add(liveWp);

        // Moving spindle quill / lathe carriage toolhead
        toolHead = new THREE.Mesh(
          isLathe ? new THREE.BoxGeometry(0.08, 0.12, 0.14) : new THREE.CylinderGeometry(0.03, 0.015, 0.28, 8),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 })
        );
        toolHead.position.set(0, isLathe ? worktopY + 0.12 : worktopY + 0.4, isLathe ? 0.14 : 0);
        host.add(toolHead);

        const cCount = 12;
        const cPos = new Float32Array(cCount * 3);
        chipGeo = new THREE.BufferGeometry();
        chipGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
        chipMat = new THREE.PointsMaterial({
          color: isGrinder ? 0xff9f1c : isWood ? 0xe7c697 : 0xcbd5e1,
          size: isGrinder ? 0.055 : 0.04,
          transparent: true, opacity: 0.85, depthWrite: false
        });
        chipPts = new THREE.Points(chipGeo, chipMat);
        chipPts.position.set(0, worktopY + 0.05, 0);
        chipPts.frustumCulled = false;
        host.add(chipPts);

        if (typeof setKeloReach === 'function') {
          const wpVec = new THREE.Vector3();
          reachFn = () => {
            if (!liveWp || !liveWp.parent) return null;
            liveWp.getWorldPosition(wpVec);
            return { x: wpVec.x, y: wpVec.y + 0.04, z: wpVec.z + 0.08 };
          };
          setKeloReach(reachFn, ms + 2000);
        }
      }
      const wrappedAnim = (k, tt) => {
        const p = Math.max(0, Math.min(1, k));
        if (liveWp && wpMat) {
          if (isLathe) {
            liveWp.rotation.x = tt * 16;
            liveWp.scale.set(1, 1.15 - p * 0.32, 1.15 - p * 0.32);
          } else {
            liveWp.scale.set(1.12 - p * 0.28, 1.08 - p * 0.16, 1.12 - p * 0.24);
            liveWp.rotation.y = p * 0.35 + Math.sin(tt * 28) * 0.015;
          }
          if (!isWood) {
            wpMat.roughness = 0.75 - p * 0.48;
            wpMat.metalness = 0.45 + p * 0.42;
            wpMat.color.setRGB(0.4 + p * 0.32, 0.44 + p * 0.34, 0.48 + p * 0.34);
          }
        }
        if (toolHead) {
          if (isLathe) toolHead.position.x = -0.2 + p * 0.4;
          else {
            toolHead.position.y = worktopY + 0.4 - Math.sin(p * Math.PI) * 0.24;
            toolHead.rotation.y = tt * 18;
          }
        }
        if (chipGeo) {
          const arr = chipGeo.attributes.position.array;
          for (let i = 0; i < 12; i++) {
            const ph = ((tt * (isGrinder ? 3.2 : 1.8) + i * 0.27) % 1);
            const ang = i * 1.7 + tt * 2;
            arr[i * 3] = Math.cos(ang) * ph * (isGrinder ? 0.55 : 0.28);
            arr[i * 3 + 1] = ph * (isGrinder ? 0.25 : 0.14) - ph * ph * 0.35;
            arr[i * 3 + 2] = Math.sin(ang) * ph * (isGrinder ? 0.55 : 0.28);
          }
          chipGeo.attributes.position.needsUpdate = true;
        }
        if (anim) anim(k, tt);
      };
      try {
        // (for screenshots and debugging: window.__wsHold = 'a title pattern' holds that step mid-way)
        if (window.__wsHold && new RegExp(window.__wsHold, 'i').test(title)) {
          window.__wsHeld = title;
          const t0 = performance.now();
          while (window.__wsHold && performance.now() - t0 < 600000) {
            const tt = (performance.now() - t0) / 1000;
            try { wrappedAnim(0.35 + 0.3 * ((tt / 6) % 1), tt); } catch (e) {}
            await new Promise(r => setTimeout(r, 30));
          }
          window.__wsHeld = null;
        }
        if (isCycle) await wsCycleStep(ctx, cyc, title, Object.assign(wrappedAnim, { byClock: Boolean(anim && anim.byClock) }));
        else if (anim || liveWp) await ctx.animate(ms, wrappedAnim);
        else await ctx.wait(ms);
      } finally {
        if (reachFn && typeof clearKeloReach === 'function') clearKeloReach(reachFn);
        if (prevReachFn && typeof setKeloReach === 'function') setKeloReach(prevReachFn, Math.max(1000, prevReach.until - Date.now()), { held: prevReach.held });
        if (toolHead && toolHead.parent) toolHead.parent.remove(toolHead);
        if (toolHead && toolHead.geometry) toolHead.geometry.dispose();
        if (toolHead && toolHead.material) toolHead.material.dispose();
        if (liveWp && liveWp.parent) liveWp.parent.remove(liveWp);
        if (liveWp && liveWp.geometry) liveWp.geometry.dispose();
        if (wpMat) wpMat.dispose();
        if (chipPts && chipPts.parent) chipPts.parent.remove(chipPts);
        if (chipGeo) chipGeo.dispose();
        if (chipMat) chipMat.dispose();
      }
    }

// The main step of a job, in real time. Unattended: the cycle is started and saved, he leaves (the rest of
// this visit is skipped) and comes back to collect it when it is done (wsCycleTick). Hands-on: he stays and
// works the whole time; how much is done is saved, so after a reload he goes back and does the rest.
async function wsCycleStep(ctx, cyc, title, anim) {
      const w = workshopState();
      const run = wsCycleRun;
      const stop = typeof workshopTrip !== 'undefined' && workshopTrip.stop ? workshopTrip.stop : { key: null, i: 0 };
      const stopIdx = Number.isFinite(stop.origIdx) ? stop.origIdx : stop.i;
      let rec = run.rec;
      // the cycle being collected or resumed is at its own stop; a cycle at a later stop (washing after
      // printing, a furnace after the build) is a new one
      if (rec && (rec.alone || rec.done || rec.stopIdx !== stopIdx)) {
        // (hands-on work that is done is finished with once the next cycle stands for the job: left in the list, a
        // reload sent him back to it and the thing was made again)
        if (rec.done && !rec.alone) w.cycles = w.cycles.filter(c => c !== rec);
        if (rec.alone || rec.done) { run.prevRec = run.prevRec || rec; rec = null; }
        else rec = null;
      }
      if (!rec) {
        const planStop = run.plan && run.plan.stops ? run.plan.stops[stopIdx] : null;
        rec = run.rec = {
          id: 'cyc-' + Date.now().toString(36) + Math.floor(Math.random() * 1000), key: run.key,
          job: { ...(run.job || {}), product: run.plan && run.plan.product || (run.job && run.job.product) || null },
          product: run.plan && run.plan.product || null, title, alone: Boolean(cyc.alone),
          startAt: Date.now(), durMs: Math.round(cyc.hours * wsWorldHourMs()), doneMs: 0,
          seed: run.ledger ? run.ledger.seed : undefined, at: stopIdx, used: run.ledger && run.ledger.used || {},
          stopIdx, stopKey: stop.key || run.key, floor: planStop && planStop.floor || 1, collect: cyc.collect || null
        };
        if (cyc.alone && run.fail) rec.fail = run.fail;   // (it goes wrong while he is away: he finds it when he collects)
        // (and the one just collected is over: still in the list as he set the next machine going, a reload before he was out of the building
        // sent him back to collect it again, and there were two parts and the material gone twice, BUG-238)
        if (run.prevRec) w.cycles = w.cycles.filter(c => c !== run.prevRec);
        w.cycles.push(rec);
        // (its own record stands for the job from here on)
        if (run.ledger && run.ledger === w.going) wsGoingEnd(run.ledger);
        run.ledger = rec;
        wsCycleLive.add(rec.id);
        if (run.plan) wsCyclePlans.set(rec.id, run.plan);
        savePersistentBrainState();
      }
      const { name, short } = wsCycleNames(rec);
      if (rec.alone) {
        // Started: a few seconds to see it go, then he leaves it to run
        ctx.say(wsBadgeTitle(title), `The ${name} runs by itself now: about ${wsGameTime(rec.durMs)}. I'll come back for it.`);
        const t0 = performance.now(), ran = keloClock();
        while (performance.now() - t0 < (ctx.watchMs || 2500)) {   // (watchMs: a start he stays longer for)
          // (byClock: as far as it really is, so it goes on from there when he leaves, BUG-320)
          try { anim(anim.byClock ? Math.min(1, (Date.now() - rec.startAt) / rec.durMs) : 0.02 * Math.min(1, ran() / (ctx.watchMs || 2500)), ran() / 1000); } catch (e) {}
          await new Promise(r => setTimeout(r, document.hidden ? 500 : 33));
        }
        run.leave = true;
        state.moodTitle = wsBadgeTitle(`Left the ${short} running`);
        renderAllUI();
        return;
      }
      // Hands-on: real time, counted only while he is at it
      let last = Date.now(), lastSay = 0, lastSave = Date.now();
      const ran = keloClock();
      while ((rec.doneMs || 0) < rec.durMs) {
        const now = Date.now();
        rec.doneMs = Math.min(rec.durMs, (rec.doneMs || 0) + Math.max(0, now - last));
        last = now;
        try { anim(rec.doneMs / rec.durMs, ran() / 1000); } catch (e) {}
        if (now - lastSay > 5000) {
          lastSay = now;
          state.moodTitle = wsBadgeTitle(`${title} · ${wsGameTime(wsCycleLeft(rec))} left`, 60);
          renderAllUI();
        }
        if (now - lastSave > 15000) { lastSave = now; savePersistentBrainState(); }
        await new Promise(r => setTimeout(r, document.hidden ? 1000 : 33));
      }
      rec.done = true;
      savePersistentBrainState();
    }

// A finished job's product, under the name it was started with (a plan made again after a reload may
// otherwise pick a different name)
function wsFinishAs(plan, product) {
      if (!plan || !plan.finish) return;
      if (!product) return plan.finish();
      const orig = addMadeThing;
      addMadeThing = (name, ...rest) => orig(product, ...rest);
      try { plan.finish(); } finally { addMadeThing = orig; }
    }

// He goes back for a cycle: an unattended one that has finished (he collects it and runs the stops after it,
// like washing and curing), or a hands-on one a reload interrupted (he finishes the work, then collects)
async function wsCollectCycle(rec) {
      const w = workshopState();
      // (a stale rec: a queued doWhenFree collect that fires after this cycle was already collected. Live on
      // pcbline the board was collected twice, the second take pulled it off the pick-and-place)
      if (!rec || !(w.cycles || []).includes(rec)) return false;
      const def = WORKSHOP_MACHINES[rec.key];
      if (!def || !def.plan) { w.cycles = w.cycles.filter(c => c !== rec); savePersistentBrainState(); return false; }
      if (workshopJobRunning || wsCycleLive.has(rec.id) || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (rec.alone && wsCycleLeft(rec) > 0) return false;
      // (his hands first: nothing carried or held. It stays in w.cycles, so wsCycleTick queues it again)
      if (!wsHandsFree()) return false;
      const plan = wsCyclePlans.get(rec.id) || wsPlanOf(def, { ...(rec.job || {}) }, rec.seed);
      if (!plan) return false;
      const on = wsCycleNames(rec), stopDef = WORKSHOP_MACHINES[rec.stopKey];
      const collectTitle = (stopDef && stopDef.collectWords) || rec.collect || (WS_CYCLES[rec.key] && WS_CYCLES[rec.key].collect) || `Taking it off the ${on.short}`;
      workshopJobRunning = { key: rec.key, at: Date.now(), title: plan.title || '', product: rec.product || plan.product || '' };
      state.isPracticing = true;
      wsCycleLive.add(rec.id);
      let home = null;
      wsCycleRun = { key: rec.key, job: rec.job, plan, rec, leave: false, ledger: rec, paid: JSON.parse(JSON.stringify(rec.used || {})), slot: 'collect' };
      try {
        state.currentLocKey = 'workshop';
        state.customPlaceName = 'his Workshop';
        state.moodEmoji = def.emoji || '🏭';
        state.moodTitle = wsBadgeTitle(rec.alone ? `Going to collect from the ${on.short}` : `Back to finish at the ${on.short}`);
        state.speechBubble = rec.alone ? `The ${on.name} should be done. Let's see.` : `I left this half done. Back to it.`;
        renderAllUI();
        const collect = {
          key: rec.stopKey || rec.key, floor: rec.floor || 1, origIdx: rec.stopIdx || 0, slot: 'collect', act: async ctx => {
            // a hands-on job whose stop shows the work itself (the tool in his hands, the workpiece's progress:
            // js/woodshop.js's lathe) is carried on by that stop again; its step picks up the saved cycle
            const own = !rec.alone && plan.stops ? plan.stops[rec.stopIdx || 0] : null;
            // (rest: the timed step is not the end of that stop. A reload as the old oil had run out left out the filter and the
            // fresh oil, and booked the job as done)
            if (own && own.resumable && (own.rest || wsCycleLeft(rec) > 0)) { wsCycleRun.slot = String(rec.stopIdx || 0); return own.act(ctx); }
            if (!rec.alone && wsCycleLeft(rec) > 0) await machineStep(ctx, rec.title, 0);
            // (the collecting itself is never a new cycle)
            wsCycleRun.collecting = true;
            // (it went wrong while he was away: he finds it, and clears the bed)
            if (rec.fail) {
              wsCycleRun.collecting = false;
              ctx.say(rec.fail.title, rec.fail.speech);
              await ctx.wait(1800);
              if (typeof amClearFailed === 'function') await amClearFailed(ctx);
              return false;
            }
            // (a plan may collect in its own way: plan.collect(ctx, title, rec), e.g. js/electronics.js)
            try { if (typeof plan.collect === 'function') await plan.collect(ctx, collectTitle, rec); else await machineStep(ctx, collectTitle, 2500, null, rec.alone ? 'Done, and it came out right.' : null); } finally { wsCycleRun.collecting = false; }
            return true;
          }
        };
        // the stops after it (post-processing), each with its place in the plan (a later one may start a
        // cycle of its own: then he leaves again and comes back for that)
        // (a part made upstairs in the north building that is too heavy for the stair goes onto the pallet at
        // the machine's P/D at the end, and down by the forklift once collected, as a hands-on job's does)
        const product = rec.product || plan.product || '';
        const heavyPD = product && wsHeavyMade(def, rec.job || {}) ? wsHeavyPD(rec.key) : null;
        // (his own work at it done, and a later stop begun before the reload: on from that one)
        const later = !rec.alone && rec.done && rec.at > (rec.stopIdx || 0) ? wsStopsFrom(plan, rec.at, rec.key) : null;
        const stops = placeTakeAlong(wsPalletAtEnd(later || [collect, ...(plan.stops || []).map((st, i) => ({ ...st, origIdx: i })).slice((rec.stopIdx || 0) + 1)], heavyPD, product), product, Boolean(heavyPD) || placeStays(product));   // (js/realplaces.js)
        // (every step of it done before a reload: only driven out, or only booked)
        const over = (plan.over && plan.over()) || (later && !later.length ? 'book' : '');
        if (over) stops.splice(0, stops.length, { key: rec.key, floor: rec.floor || 1, origIdx: (plan.stops || []).length - 1, act: async () => true });
        const results = over === 'book' ? [] : await goIntoWorkshop({ vehicle: null, stops: wsNotedStops(stops), stepCount: (plan.stops || []).length || stops.length, leave: () => Boolean(wsCycleRun && wsCycleRun.leave) });
        if (!results) return false;
        const next = wsCycleRun && wsCycleRun.leave && wsCycleRun.rec && wsCycleRun.rec !== rec ? wsCycleRun.rec : null;
        w.cycles = w.cycles.filter(c => c !== rec);
        wsCyclePlans.delete(rec.id);
        if (next) {
          // a station's own cycle started (the wash, the furnace...): the job goes on when that is collected
          wsCyclePlans.set(next.id, plan);
          wsCycleLive.delete(next.id);
          state.speechBubble = `That's running now: about ${wsGameTime(next.durMs)} to go. I'll come back for it.`;
          savePersistentBrainState();
          renderAllUI();
          return 'running';
        }
        // (a hands-on station cycle done in this visit is finished with)
        if (wsCycleRun && wsCycleRun.rec && wsCycleRun.rec !== rec && wsCycleRun.rec.done) w.cycles = w.cycles.filter(c => c !== wsCycleRun.rec);
        const ok = results.every(r => r !== false);
        w.jobs += 1;
        w.log.unshift({ key: rec.key, at: Date.now(), ok, what: rec.product || plan.product || plan.title || def.name });
        if (w.log.length > 30) w.log.length = 30;
        const t0 = Date.now();
        if (ok) wsFinishAs(plan, rec.product);
        else { if (plan.failed) plan.failed(); if (!wsQueueSettle(rec.job, false)) wsQueueAgain(rec); }
        if (ok && !heavyPD) home = wsMadeSince(t0, product);
        if (ok) wsQueueSettle(rec.job, true);
        if (ok && heavyPD) await wsBringHeavyDown(rec.key, def, rec.job || {}, wsMadeSince(t0, product));
        savePersistentBrainState();
        renderAllUI();
        return ok;
      } finally {
        wsCycleLive.delete(rec.id);
        wsCycleRun = null;
        workshopJobRunning = null;
        // (the plan's own clean-up, as at the end of a job's first visit: once per visit)
        if (plan.cleanup) { try { await plan.cleanup(); } catch (e) { console.warn('job clean-up', e); } }
        state.isPracticing = false;
        if (home) await placeProductHome(rec.product || plan.product, home);
      }
    }

// Are his hands free for a collect visit? Nothing carried (setCarriedObject: a gift from the Post Office, a tote)
// and nothing held (a tool or part his hands are kept on, setKeloReach with held). WS electronics saw a collect
// start while he carried the Post Office gift 3D printer (2026-12-21).
function wsHandsFree() {
      if (typeof carriedObject !== 'undefined' && carriedObject) return false;
      if (typeof keloReach !== 'undefined' && keloReach && keloReach.fn && keloReach.held && Date.now() <= keloReach.until) return false;
      return true;
    }
// A queued job left the queue when its machine was started (workshopOnMyOwn). It didn't come out: back in the queue
// under its own number, so an order from the board still knows it. Not when that order is gone (filled, declined or
// out of time): the board pays when an order is filled, so there is nothing to give back.
function wsQueueAgain(rec) {
      const q = rec.job && rec.job.queued;
      if (!q || (q.board && !vorderEnsureState().open.some(o => o.id === q.board && !vorderIsExpired(o)))) return false;
      const w = workshopState(), more = w.queue.find(x => x.id === q.id);
      if (more) more.batchCount = (more.batchCount || 1) + 1;
      else w.queue.unshift({ id: q.id, machine: rec.key, job: q.job, priority: q.priority, status: 'queued', batchCount: 1, addedAt: Date.now() });
      return true;
    }

// A save from before BUG-238 may hold two cycles of one job: the one he had collected and the one he started after it. The
// first goes. (Of two jobs alike the one that is done first is always collected first, so a done one before a later step of
// the same job is that job's own.)
function wsCyclesTidy(w) {
      const list = w.cycles.filter(c => c && c.id), job = c => JSON.stringify({ ...(c.job || {}), product: 0 });   // (its plan, made again after a reload, may name the product anew)
      const gone = list.filter((a, i) => a.alone && !wsCycleLive.has(a.id) && wsCycleLeft(a) <= 0 && list.slice(i + 1).some(b => b.key === a.key && (b.stopIdx || 0) > (a.stopIdx || 0)
        && b.startAt >= a.startAt + a.durMs && job(a) === job(b)));
      if (!gone.length) return 0;
      w.cycles = w.cycles.filter(c => !gone.includes(c));
      savePersistentBrainState();
      return gone.length;
    }

// Every few seconds: a cycle that is done, or a hands-on job left half done (a reload), gets him back
// (not while his hands are full: it waits, queued, until they are free)
function wsCycleTick() {
      const w = state.workshop, cut = wsGoingWaits();
      if (cut && Date.now() >= wsGoingNextAt && typeof doWhenFree === 'function' && wsHandsFree()) { doWhenFree(() => wsGoOn(cut), { key: 'ws-go-on:' + cut.id }); return; }
      if (!w || !Array.isArray(w.cycles) || !w.cycles.length) return;
      wsCyclesTidy(w);
      const rec = w.cycles.find(c => !wsCycleLive.has(c.id) && !c.collecting && (c.alone ? wsCycleLeft(c) <= 0 : true));
      if (!rec || typeof doWhenFree !== 'function' || !wsHandsFree()) return;
      doWhenFree(() => wsCollectCycle(rec), { key: 'ws-collect:' + rec.id });
    }

// For the Workshop panel: what is running and when it is done (game time)
function wsCyclesSummary() {
      const w = state.workshop;
      if (!w || !Array.isArray(w.cycles)) return [];
      return w.cycles.map(c => {
        const left = wsCycleLeft(c);
        return { id: c.id, machine: wsCycleNames(c).short, product: c.product, alone: c.alone,
          text: c.alone ? (left > 0 ? `running, about ${wsGameTime(left)} left` : 'done, waiting to be collected')
            : (wsCycleLive.has(c.id) ? `${wsGameTime(left)} of work left` : `half done (${wsGameTime(left)} of work left), he'll go back to it`) };
      });
    }

function machineSkill(key, amount = 6) {
      const def = WORKSHOP_MACHINES[key];
      if (!def || typeof gainSkill !== 'function') return null;
      return gainSkill('ws-' + key, def.skill || def.name, amount);
    }

function machineLevel(key) {
      const def = WORKSHOP_MACHINES[key];
      const s = def && state.skills ? state.skills['ws-' + key] : null;
      return s ? s.level : 0;
    }

// A finished part goes into his things: a 'made' part (build material) or a gadget
function addMadeThing(name, from, { gadget = false, emoji = '⚙️' } = {}) {
      if (typeof name !== 'string' || !name.trim()) { console.warn('addMadeThing: a made thing needs a name', from); return null; }
      const w = workshopState();
      state.belongings.unshift({ name, category: gadget ? 'gadget' : 'made', emoji, from: `his Workshop (${from})` });
      state.unstoredItems.push(name);
      w.made.unshift({ name, from, at: Date.now() });
      if (w.made.length > 40) w.made.length = 40;
      state.diaryEntries.unshift({
        time: 'Made in the Workshop', location: "his Workshop", mood: `${emoji} Made ${wsThing(name)}`.slice(0, 80),
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, I made ${wsThing(name)} on the ${from}. ${gadget ? 'It works, and I can use it.' : 'It goes on the shelf until a build needs it.'}`
      });
      state.happiness = Math.min(100, state.happiness + 6);
      showToast(`${emoji} Kelo-1 made ${wsThing(name)}`);
      return name;
    }

// Hook for the assembly system (js/bom.js on its branch): a made part can count toward a parts list
function workshopPartToAssembly(name) {
      const hooks = ['bomReceivePart', 'bomAcceptPart', 'assemblyReceivePart', 'assemblyAcceptPart', 'bomPartArrived'];
      for (const h of hooks) {
        const fn = window[h];
        if (typeof fn === 'function') { try { fn(name, { from: 'workshop' }); } catch (e) { console.warn(h, e); } return true; }
      }
      return false;
    }

// --- On his own --------------------------------------------------------------------------------------
// Something sensible to do in the Workshop now: service a worn vehicle, learn an unlearned machine,
// or make something on a machine that's ready (and that he hasn't just used).
function wsQueueItemReady(q) {
      if (!q) return false;
      if (wsIsOutsideShop(q.machine)) {
        if (typeof makerShopKnown !== 'function' || typeof makerShopMissing !== 'function') return false;
        if (!makerShopKnown(q.machine, q.job || {})) return false;
        const miss = makerShopMissing(q.machine, q.job || {});
        return Array.isArray(miss) && miss.length === 0;
      }
      const def = WORKSHOP_MACHINES[q.machine];
      return Boolean(def && machineKnown(q.machine) && !wsMachineTaken(q.machine) && !missingSupplies(def, q.job || {}).length);
    }

function wsMachineInventoryScore(def) {
      let score = 100 - machineLevel(def.key) * 4;
      // (the share of its supplies he has, not how many kinds it uses: counting them made a machine that takes
      // six kinds, the table saw, always beat a fully stocked 3D printer that takes one)
      const needs = jobNeeds(def);
      const ownedCount = needs.filter(k => Boolean(supplyOwned(k))).length;
      score += needs.length ? Math.round(30 * ownedCount / needs.length) : 30;
      if (typeof state !== 'undefined' && Array.isArray(state.buildProjects)) {
        const activeB = state.buildProjects.find(b => b.status === 'gathering');
        if (activeB && activeB.bom && activeB.bom.subs.some(s => !s.built && s.lines.some(l => l.make === def.key && l.got < l.qty))) {
          score += 35;
        }
      }
      return score;
    }

// One plan of his own at a time: what he asked supplies for is made first once they are here, and until then (a day of his at most: nobody may answer) he
// thinks up nothing on another machine that needs asking for. What he can make right away, orders and services go on (state.workshop.plan { key, at, tries })
function wsPlanOpen(now = Date.now()) {
      const w = workshopState(), p = w.plan, def = p && WORKSHOP_MACHINES[p.key];
      if (!p) return null;
      const missing = def && machineKnown(p.key) ? missingSupplies(def) : null;
      if (missing && !missing.length && !(p.tries >= 3)) return { key: p.key, ready: true };
      if (missing && missing.length && missing.some(supplyAwaited) && now >= p.at && now - p.at < 24 * wsWorldHourMs()) return { key: p.key, ready: false };
      delete w.plan;
      return null;
    }
function pickWorkshopActivity() {
      const w = workshopState();
      const queued = w.queue.filter(q => q.status === 'queued');
      if (queued.length) {
        const lastMach = w.lastBatchMachine || (w.log[0] && w.log[0].key) || null;
        const sorted = queued.slice().sort((a, b) => {
          const pa = WS_PRIORITY_RANK[wsNormalizePriority(a.priority)];
          const pb = WS_PRIORITY_RANK[wsNormalizePriority(b.priority)];
          if (pa !== pb) return pa - pb;
          const aBatch = a.machine === lastMach ? 0 : 1;
          const bBatch = b.machine === lastMach ? 0 : 1;
          if (aBatch !== bBatch) return aBatch - bBatch;
          return (a.addedAt || 0) - (b.addedAt || 0);
        });
        const highReady = sorted.find(q => wsNormalizePriority(q.priority) === 'high' && wsQueueItemReady(q));
        if (highReady) return { key: highReady.machine, job: highReady.job || {}, queueId: highReady.id };
      }
      if (typeof garageServiceDue === 'function') {
        const due = garageServiceDue();
        if (due) return { key: due.key, job: due.job, why: due.why };
      }
      if (queued.length) {
        const lastMach = w.lastBatchMachine || (w.log[0] && w.log[0].key) || null;
        const sorted = queued.slice().sort((a, b) => {
          const pa = WS_PRIORITY_RANK[wsNormalizePriority(a.priority)];
          const pb = WS_PRIORITY_RANK[wsNormalizePriority(b.priority)];
          if (pa !== pb) return pa - pb;
          const aBatch = a.machine === lastMach ? 0 : 1;
          const bBatch = b.machine === lastMach ? 0 : 1;
          if (aBatch !== bBatch) return aBatch - bBatch;
          return (a.addedAt || 0) - (b.addedAt || 0);
        });
        const readyQ = sorted.find(wsQueueItemReady) || sorted.find(q => !wsMachineTaken(q.machine));
        if (readyQ) return { key: readyQ.machine, job: readyQ.job || {}, queueId: readyQ.id };
      }
      const machines = Object.values(WORKSHOP_MACHINES).filter(d => d.plan && !d.noSolo && !wsMachineTaken(d.key));
      const plan = wsPlanOpen();
      if (plan && plan.ready && machines.some(d => d.key === plan.key)) return { key: plan.key, job: {} };
      const recent = new Set(w.log.slice(0, 4).map(l => l.key));
      // Ready to go (known and stocked), scored by inventory & least practised
      const ready = machines.filter(d => machineKnown(d.key) && !missingSupplies(d).length && !recent.has(d.key))
        .sort((a, b) => wsMachineInventoryScore(b) - wsMachineInventoryScore(a));
      // (equally good ones: any of them, not always the first listed)
      const best = ready.length ? ready.filter(d => wsMachineInventoryScore(d) === wsMachineInventoryScore(ready[0])) : [];
      if (ready.length && Math.random() < 0.75) return { key: best[Math.floor(Math.random() * best.length)].key, job: {} };
      const unknown = machines.filter(d => !machineKnown(d.key));
      if (plan && !plan.ready && ready.length) return { key: best[Math.floor(Math.random() * best.length)].key, job: {} };
      // Known but waiting on supplies he hasn't asked for yet
      const short = plan ? [] : machines.filter(d => machineKnown(d.key) && missingSupplies(d).some(k => !supplyAwaited(k)));
      if (short.length && Math.random() < 0.5) return { key: short[Math.floor(Math.random() * short.length)].key, job: {} };
      // Something new to learn (reading asks for nothing: also while a plan waits)
      if (unknown.length) return { key: unknown[Math.floor(Math.random() * unknown.length)].key, job: {}, learn: true };
      return ready.length ? { key: ready[0].key, job: {} } : null;
    }

function workshopChance() {
      if (workshopJobRunning || typeof WORKSHOP_MACHINES === 'undefined') return 0;
      if (workshopState().queue.some(q => q.status === 'queued')) return 0.35;
      const due = typeof garageServiceDue === 'function' && garageServiceDue();
      if (due) return 0.2;
      if ((typeof keloInventoryCrowded === 'function' && keloInventoryCrowded()) || (typeof keloRequestsCapped === 'function' && keloRequestsCapped())) return 0;
      return 0.1;
    }

function workshopOnMyOwn(given = null) {   // (given: this very job of the queue, { key, job, queueId })
      const capped = (typeof keloInventoryCrowded === 'function' && keloInventoryCrowded()) || (typeof keloRequestsCapped === 'function' && keloRequestsCapped());
      // The forklift: charge it when it's low, move a pallet now and then, or ask for one
      if (!given && typeof forkliftOnMyOwn === 'function' && Math.random() < forkliftChance()) return forkliftOnMyOwn();
      if (!given && !capped && typeof forkliftWanted === 'function' && Math.random() < 0.08 && forkliftWanted()) return true;
      const pick = given || pickWorkshopActivity();
      if (!pick) return false;
      const isOrderOrService = Boolean(pick.queueId || (typeof garageServiceDue === 'function' && garageServiceDue()));
      if (capped && !isOrderOrService) return false;
      const w = workshopState();
      const qItem = pick.queueId ? w.queue.find(q => q.id === pick.queueId) : null;
      if (wsIsOutsideShop(pick.key)) {
        if (typeof makerShopKnown === 'function' && !makerShopKnown(pick.key, pick.job)) {
          if (typeof makerShopLearn === 'function') makerShopLearn(pick.key, pick.job, 'Curious About a Shop');
          return true;
        }
        const miss = typeof makerShopMissing === 'function' ? makerShopMissing(pick.key, pick.job) : [];
        if (miss && miss.length) {
          if (typeof makerShopAsk === 'function') makerShopAsk(pick.key, pick.job, miss, 'Planning a Workshop job');
          return 'needs-materials';
        }
        if (qItem) { qItem.status = 'running'; w.lastBatchMachine = qItem.machine; savePersistentBrainState(); renderWorkshopBrain(); }
        const finishQueue = ok => {
          if (!qItem) return;
          if (ok === true || ok === 'curing' || ok === 'running') {
            if ((qItem.batchCount || 1) > 1) { qItem.batchCount -= 1; qItem.status = 'queued'; }
            else { const i = w.queue.indexOf(qItem); if (i >= 0) w.queue.splice(i, 1); }
          } else {
            qItem.status = 'queued';
          }
          savePersistentBrainState();
          renderWorkshopBrain();
        };
        const p = typeof makerShopRun === 'function' ? makerShopRun(pick.key, pick.job, `Queued ${typeof makerShopName === 'function' ? makerShopName(pick.key) : pick.key} job`) : false;
        if (p && typeof p.then === 'function') return p.then(ok => { finishQueue(ok); return ok; }, () => { finishQueue(false); return false; });
        finishQueue(p);
        return p;
      }
      const def = WORKSHOP_MACHINES[pick.key];
      if (!def) return false;
      if (!machineKnown(pick.key)) return researchMachine(pick.key, 'Curious About a Machine');
      if (!machineReady(pick.key, pick.job, { context: 'Planning a Workshop job' })) {
        if (!given && !qItem && !pick.why && !wsPlanOpen()) { w.plan = { key: pick.key, at: Date.now() }; savePersistentBrainState(); }
        return 'needs-materials';
      }
      if (pick.why) state.speechBubble = pick.why;
      if (qItem) { qItem.status = 'running'; w.lastBatchMachine = qItem.machine; savePersistentBrainState(); renderWorkshopBrain(); }
      const board = qItem && typeof vorderForJob === 'function' ? vorderForJob(qItem) : null;
      const job = qItem ? { ...pick.job, queued: { id: qItem.id, priority: qItem.priority, job: pick.job, board: board ? board.id : null } } : pick.job;
      const p = runMachineJob(pick.key, job, qItem ? `Queued job on the ${def.name}` : `Felt like using the ${def.name}`);
      if (qItem && p && typeof p.then === 'function') {
        return p.then(ok => {
          if (ok === true || ok === 'running') {
            if ((qItem.batchCount || 1) > 1) { qItem.batchCount -= 1; qItem.status = 'queued'; }
            else { const i = w.queue.indexOf(qItem); if (i >= 0) w.queue.splice(i, 1); }
          } else {
            qItem.status = 'queued';
          }
          savePersistentBrainState();
          renderWorkshopBrain();
          return ok;
        }, () => { qItem.status = 'queued'; savePersistentBrainState(); renderWorkshopBrain(); return false; });
      }
      if (qItem && p === false) { qItem.status = 'queued'; savePersistentBrainState(); renderWorkshopBrain(); }
      if (!qItem && w.plan && w.plan.key === pick.key) {
        const plan = w.plan, over = ok => { if (w.plan === plan) { if (ok === false) plan.tries = (plan.tries || 0) + 1; else delete w.plan; savePersistentBrainState(); } return ok; };
        return p && typeof p.then === 'function' ? p.then(over, () => over(false)) : over(p);
      }
      return p;
    }

// The AI chose a machine: {"machine": "the Haas VS-1", "make": "a bracket", "why": "..."}
function findMachineByText(text) {
      const t = String(text || '').toLowerCase();
      if (!t) return null;
      const all = Object.values(WORKSHOP_MACHINES).filter(d => d.plan);
      return all.find(d => (d.words || []).some(re => re.test(t))) || all.find(d => t.includes(String(d.short || d.name).toLowerCase())) || null;
    }

function useMachineDecision(um) {
      if (!um || typeof um !== 'object') return false;
      const def = findMachineByText(um.machine) || findMachineByText(um.make);
      if (!def) return false;
      const job = { make: typeof um.make === 'string' ? um.make.slice(0, 80) : '' };
      if (def.key === 'garage' || def.kind === 'garage') job.service = typeof um.make === 'string' ? um.make : '';
      doWhenFree(() => {
        if (!machineKnown(def.key)) return researchMachine(def.key, 'Decided to Learn a Machine');
        return runMachineJob(def.key, job, 'Decided to Use a Machine');
      }, { key: `machine:${def.key}:${job.make}` });
      return true;
    }

// --- Visitors: "machine me a bracket on the Haas" ---------------------------------------------------------
const WORKSHOP_ASK_VERBS = /\b(machine|mill|print|3d.?print|route|rout|carve|cut|make|build|fabricate|weld|service|change|fix|solder|turn|plasma)\b/i;
function parseWorkshopAsk(message) {
      const m = String(message || '');
      if (!WORKSHOP_ASK_VERBS.test(m)) return null;
      const def = findMachineByText(m);
      if (!def) return null;
      const what = (m.match(/\b(?:me|us)\s+(?:an?|some|the)?\s*([a-z0-9 \-]{3,40}?)\s+(?:on|with|using|in)\b/i) || m.match(/\b(?:make|print|machine|mill|cut|route|build)\s+(?:me\s+)?(?:an?|some|the)?\s*([a-z0-9 \-]{3,40}?)(?:\s+(?:on|with|using|in)\b|[.!?]|$)/i) || [])[1] || '';
      return { def, what: what.trim() };
    }

function answerWorkshopAsk(ask, visitor) {
      const def = ask.def;
      const raw = ask.what || '';
      const what = raw ? (/^(an?|the|some|my)\s/i.test(raw) ? raw : `${/^[aeiou]/i.test(raw) ? 'an' : 'a'} ${raw}`) : (def.products ? wsWhat(def.products[0]) : 'something');
      const busy = workshopJobRunning || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping;
      let reply;
      if (!machineKnown(def.key)) reply = `I'd love to, ${visitor}! I haven't learned the ${def.name} yet, so first I'll read up on it at NetNode, then get what it needs.`;
      else if (missingSupplies(def, {}).length) reply = `Okay ${visitor}! The ${def.name} still needs ${missingSupplies(def).map(k => plainItem(WORKSHOP_SUPPLIES[k].ask).toLowerCase()).join(', ')}, so I'll ask for that first.`;
      else reply = busy ? `Okay ${visitor}! As soon as I'm free I'll make ${what} on the ${def.name}.` : `Okay ${visitor}! Off to the Workshop to make ${what} on the ${def.name}.`;
      if (typeof sayToVisitor === 'function') sayToVisitor(reply, visitor);
      workshopAsks.push({ key: def.key, job: { make: what, visitor } });
      setTimeout(takeWorkshopAsk, 1500);
    }

const workshopAsks = [];
function takeWorkshopAsk() {
      if (!workshopAsks.length || workshopJobRunning) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) { setTimeout(takeWorkshopAsk, 8000); return false; }
      const ask = workshopAsks.shift();
      if (!machineKnown(ask.key)) { netAtOnce(() => researchMachine(ask.key, 'A Visitor Asked')); workshopAsks.unshift(ask); setTimeout(takeWorkshopAsk, 20000); return true; }
      // Not ready yet (its supplies were just asked for): keep the ask and try again later, for about a day
      if (!machineReady(ask.key, ask.job, { context: 'A visitor asked', quiet: ask.tries > 0 })) {
        ask.tries = (ask.tries || 0) + 1;
        if (ask.tries < 300) { workshopAsks.push(ask); setTimeout(takeWorkshopAsk, 5 * 60000); }
        return true;
      }
      runMachineJob(ask.key, ask.job, 'A Visitor Asked');
      return true;
    }

// Hook js/skills.js's request parser if it's there: workshop requests are checked first
if (typeof parseUseRequest === 'function' && typeof answerUseRequest === 'function') {
  const baseParse = parseUseRequest, baseAnswer = answerUseRequest;
  parseUseRequest = function (message) {
    const ws = parseWorkshopAsk(message);
    if (ws) return { candidate: { workshop: true }, workshop: ws };
    return baseParse(message);
  };
  answerUseRequest = function (ask, visitor) {
    if (ask && ask.workshop) return answerWorkshopAsk(ask.workshop, visitor);
    return baseAnswer(ask, visitor);
  };
}

// --- For the AI and the Brain tab -------------------------------------------------------------------------
function workshopStatusLine() {
      const all = Object.values(WORKSHOP_MACHINES).filter(d => d.plan);
      const known = all.filter(d => machineKnown(d.key));
      const ready = known.filter(d => !missingSupplies(d).length);
      const w = workshopState();
      const worn = typeof garageServiceDue === 'function' ? garageServiceDue() : null;
      const outside = [];
      if (typeof MAKER_OUTSIDE_SHOPS !== 'undefined') {
        ['weldstudio', 'batchplant'].forEach(k => {
          const shop = MAKER_OUTSIDE_SHOPS[k];
          if (!shop) return;
          const kKnown = typeof makerShopKnown === 'function' && makerShopKnown(k, {});
          const miss = kKnown && typeof makerShopMissing === 'function' ? makerShopMissing(k, {}) : null;
          outside.push(`${shop.short}: ${!kKnown ? 'unlearned' : (miss && miss.length ? `needs ${miss.length}` : 'ready')}`);
        });
      }
      const queuedCount = w.queue.filter(q => q.status === 'queued').reduce((s, q) => s + (q.batchCount || 1), 0);
      return `${known.length} of ${all.length} machines learned; ready to use: ${ready.map(d => d.short || d.name).slice(0, 10).join(', ') || 'none yet'}`
        + `; waiting on supplies: ${known.filter(d => missingSupplies(d).length).map(d => d.short || d.name).slice(0, 6).join(', ') || 'none'}`
        + (outside.length ? `; outside shops: ${outside.join(', ')}` : '')
        + (queuedCount ? `; ${queuedCount} queued` : '')
        + (wsCyclesSummary().length ? `; running: ${wsCyclesSummary().map(c => `${c.machine} ${c.text}`).join(', ')}` : '')
        + `; ${w.jobs} jobs done${w.made.length ? `, last made ${w.made[0].name}` : ''}${worn ? `; ${worn.why}` : ''}`;
    }

function workshopPromptLine() {
      return `  "useMachine": null OR {"machine": "one of your Workshop machines (e.g. 'the Haas VS-1', 'the SLA printer', 'the Avid router', 'the garage lift')", "make": "what to make or which service (a bracket, a sign, a weather station, an oil change...)", "why": "1 sentence"} (you research a machine first and ask for its consumables, tooling and safety gear before using it),`;
    }

function renderWorkshopBrain() {
      const el = document.getElementById('workshopListContainer');
      if (!el) return;
      if (!el.dataset.bound) {
        el.dataset.bound = '1';
        el.addEventListener('click', e => {
          const wsBtn = e.target.closest('button[data-ws-act]');
          if (wsBtn) {
            const act = wsBtn.getAttribute('data-ws-act'), key = wsBtn.getAttribute('data-ws-key');
            if (act === 'learn') {
              if (wsIsOutsideShop(key) && typeof makerShopLearn === 'function') {
                makerShopLearn(key, {}, 'Learning a Shop');
              } else if (WORKSHOP_MACHINES[key]) {
                doWhenFree(() => netAtOnce(() => researchMachine(key, 'Requested by Human')), { key: 'research-machine:' + key });
              }
              if (typeof showToast === 'function') showToast(`📘 Kelo-1 will learn ${wsIsOutsideShop(key) ? makerShopName(key) : (WORKSHOP_MACHINES[key] ? WORKSHOP_MACHINES[key].name : key)} when free`);
            } else if (act === 'run') {
              if (wsIsOutsideShop(key) && typeof makerShopRun === 'function') {
                doWhenFree(() => makerShopRun(key, { make: key === 'weldstudio' ? 'steel bracket' : 'concrete paver' }, 'Requested by Human'), { key: 'outside-run:' + key });
              } else if (WORKSHOP_MACHINES[key]) {
                doWhenFree(() => runMachineJob(key, {}, 'Requested by Human'), { key: 'ws-run:' + key });
              }
              if (typeof showToast === 'function') showToast(`⚙️ Kelo-1 will run ${wsIsOutsideShop(key) ? makerShopName(key) : (WORKSHOP_MACHINES[key] ? WORKSHOP_MACHINES[key].name : key)} when free`);
            } else if (act === 'queue') {
              workshopQueueJob(key, wsIsOutsideShop(key) ? { make: key === 'weldstudio' ? 'steel bracket' : 'concrete paver' } : {});
            }
            return;
          }
          const wqBtn = e.target.closest('button[data-wq-act]');
          if (wqBtn) {
            const act = wqBtn.getAttribute('data-wq-act'), id = wqBtn.getAttribute('data-wq-id');
            if (act === 'up') workshopMoveJob(id, 'up');
            else if (act === 'down') workshopMoveJob(id, 'down');
            else if (act === 'rm') workshopCancelJob(id);
            return;
          }
          const flBtn = e.target.closest('button[data-ws-floor]');
          if (flBtn) {
            const area = flBtn.getAttribute('data-ws-floor');
            if (typeof shopVisitActive === 'function' && shopVisitActive() && typeof svGoArea === 'function') svGoArea(area);
            else if (typeof shopVisitStart === 'function') shopVisitStart(area);
            return;
          }
          const moBtn = e.target.closest('button[data-mo-act]');
          if (moBtn) {
            const act = moBtn.getAttribute('data-mo-act'), id = moBtn.getAttribute('data-mo-id');
            if (act === 'pause' && typeof makerPauseOrder === 'function') makerPauseOrder(id);
            else if (act === 'resume' && typeof makerResumeOrder === 'function') makerResumeOrder(id);
            else if (act === 'cancel' && typeof makerCancelOrder === 'function') makerCancelOrder(id);
          }
        });
        el.addEventListener('change', e => {
          const wqSel = e.target.closest('select[data-wq-prio]');
          if (wqSel) {
            workshopSetJobPriority(wqSel.getAttribute('data-wq-id'), wqSel.value);
            return;
          }
          const moSel = e.target.closest('select[data-mo-prio]');
          if (moSel && typeof makerSetOrderPriority === 'function') {
            makerSetOrderPriority(moSel.getAttribute('data-mo-id'), moSel.value);
          }
        });
      }
      const w = workshopState();
      const inShop = typeof workshopTrip !== 'undefined' && workshopTrip.active;
      const keloFloor = inShop ? (workshopTrip.floor || 1) : null;
      const routeHint = inShop && state && state.moodTitle && /stairs|steps|elevator|lift/i.test(state.moodTitle)
        ? ` · ${/stairs|steps/i.test(state.moodTitle) ? 'On stairs' : 'In lift'}` : '';
      const floorHudHtml = `
        <div class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-2xs">
          <span class="text-slate-300 font-semibold">${inShop ? `📍 Kelo: Floor ${keloFloor}${escapeHtml(routeHint)}` : '🏭 Workshop · Idle'}</span>
          <div class="flex flex-wrap gap-1">
            ${[['f1', 'F1'], ['f2', 'F2'], ['f3', 'F3'], ['wing', 'Wing'], ['hangar', 'Hangar']].map(([area, lbl]) =>
              `<button type="button" data-ws-floor="${area}" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/70">${lbl}</button>`
            ).join('')}
          </div>
        </div>`;
      const queuedByMachine = new Map();
      w.queue.forEach(q => {
        if (q.status === 'queued' || q.status === 'running') {
          queuedByMachine.set(q.machine, (queuedByMachine.get(q.machine) || 0) + (q.batchCount || 1));
        }
      });
      // Machines running on the world clock (WS_CYCLES): what, and how long to go in game time
      const cyc = wsCyclesSummary();
      const cyclesHtml = cyc.length ? `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1">⏱️ Running (game time)</div>` + cyc.map(c => `
          <div class="ui-row text-2xs flex items-center gap-2"><span class="flex-1 truncate">${escapeHtml(c.machine)}: ${escapeHtml(c.product || '')}</span><span class="${c.alone ? 'text-sky-300' : 'text-amber-300'}">${escapeHtml(c.text)}</span></div>`).join('') : '';
      const palWait = typeof flFetchText === 'function' ? flFetchText() : null;   // (js/emptypallets.js)
      const palHtml = palWait ? `<div class="ui-row text-2xs text-amber-300">Waiting for ${escapeHtml(palWait)}</div>` : '';
      const queueHtml = floorHudHtml + palHtml + cyclesHtml + (w.queue.length ? `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1">Workshop Queue (${w.queue.reduce((s, q) => s + (q.batchCount || 1), 0)})</div>`
        + w.queue.map((q, idx) => {
          const def = WORKSHOP_MACHINES[q.machine];
          const label = def ? (def.short || def.name) : (typeof makerShopName === 'function' ? makerShopName(q.machine) : q.machine);
          const emoji = def ? (def.emoji || '⚙️') : (q.machine === 'weldstudio' ? '🔥' : '🧱');
          const what = q.job && (q.job.make || q.job.service) ? ` · ${q.job.make || q.job.service}` : '';
          const prio = wsNormalizePriority(q.priority);
          const isRunning = q.status === 'running';
          return `<div class="px-2 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-2xs text-slate-200 flex items-center gap-1.5">
            <span>${emoji}</span>
            <span class="flex-1 truncate">${escapeHtml(label)}${escapeHtml(what)}${(q.batchCount || 1) > 1 ? ` <span class="text-amber-300 font-bold">×${q.batchCount}</span>` : ''}</span>
            <span class="${isRunning ? 'text-sky-300 font-bold' : 'text-slate-400'}">${escapeHtml(q.status)}</span>
            <select data-wq-prio="1" data-wq-id="${escapeHtml(q.id)}"${isRunning ? ' disabled' : ''} class="ui-input text-2xs py-0 px-1 bg-slate-950 border-slate-700" aria-label="Job priority">
              <option value="high"${prio === 'high' ? ' selected' : ''}>high</option>
              <option value="normal"${prio === 'normal' ? ' selected' : ''}>normal</option>
              <option value="low"${prio === 'low' ? ' selected' : ''}>low</option>
            </select>
            ${!isRunning && idx > 0 ? `<button type="button" data-wq-act="up" data-wq-id="${escapeHtml(q.id)}" class="ui-btn ui-btn-sm" title="Move up">↑</button>` : ''}
            ${!isRunning && idx < w.queue.length - 1 ? `<button type="button" data-wq-act="down" data-wq-id="${escapeHtml(q.id)}" class="ui-btn ui-btn-sm" title="Move down">↓</button>` : ''}
            ${!isRunning ? `<button type="button" data-wq-act="rm" data-wq-id="${escapeHtml(q.id)}" class="ui-btn ui-btn-sm ui-btn-quiet" title="Cancel">✕</button>` : ''}
          </div>`;
        }).join('') : '');

      const groups = [['🖨️ 3D printers', 'printer'], ['🧽 Post-processing', 'post'], ['🛠️ CNC', 'cnc'], ['🔌 Electronics (floor 2)', 'electronics'], ['🚗 Garage (north yard hall)', 'garage'], ['🔥 Glass studio (floor 3)', 'glass'], ['🪵 Woodshop (floor 3)', 'wood']];
      // (what he has of each supply is looked up once, not again for every machine that needs it: half of this panel's 20 ms, every 5 s)
      const has = new Map(), owned = k => { if (!has.has(k)) has.set(k, supplyOwned(k)); return has.get(k); }, notes = new Map();
      const html = groups.map(([title, kind]) => {
        const defs = Object.values(WORKSHOP_MACHINES).filter(d => d.kind === kind && d.key !== 'printbench');
        if (!defs.length) return '';
        return `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1">${title}</div>` + defs.map(d => {
          const known = machineKnown(d.key);
          const missing = known ? jobNeeds(d).filter(k => !owned(k)) : [];   // (missingSupplies)
          const lvl = machineLevel(d.key);
          const running = workshopJobRunning && workshopJobRunning.key === d.key;
          const qCount = queuedByMachine.get(d.key) || 0;
          const supplies = jobNeeds(d).map(k => {
            const s = WORKSHOP_SUPPLIES[k];
            const have = owned(k);
            if (have && have !== 'filament' && !notes.has(have)) notes.set(have, typeof supplyNote === 'function' ? supplyNote(have) : '');
            const note = have && have !== 'filament' ? notes.get(have) : have === 'filament' && typeof totalFilament === 'function' ? `${Math.round(totalFilament())} g` : '';
            return `<span class="${have ? 'text-emerald-300' : supplyAwaited(k) ? 'text-amber-300' : 'text-slate-500'}">${escapeHtml(plainItem(s ? s.ask : k).replace(/^(a|an)\s+/i, ''))}${note ? ` (${escapeHtml(note)})` : ''}</span>`;
          }).join(' · ');
          const status = running ? '<span class="text-sky-300 font-bold">running</span>' : !known ? '<span class="text-slate-400">not learned yet</span>' : !d.plan ? '<span class="text-sky-300">learned</span>' : missing.length ? `<span class="text-amber-300">needs ${missing.length} thing${missing.length > 1 ? 's' : ''}</span>` : '<span class="text-emerald-300 font-bold">ready</span>';
          const btns = `<div class="flex items-center gap-1 mt-1">
            ${!known ? `<button type="button" data-ws-act="learn" data-ws-key="${escapeHtml(d.key)}" class="ui-btn ui-btn-sm">Learn</button>` : ''}
            ${known && d.plan && !d.noSolo ? `<button type="button" data-ws-act="run" data-ws-key="${escapeHtml(d.key)}" class="ui-btn ui-btn-sm">Run</button>` : ''}
            ${d.plan && !d.noSolo ? `<button type="button" data-ws-act="queue" data-ws-key="${escapeHtml(d.key)}" class="ui-btn ui-btn-sm ui-btn-quiet">Queue</button>` : ''}
          </div>`;
          return `<div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border ${running ? 'border-sky-500/70' : 'border-slate-800'} text-2xs text-slate-200">
            <div class="flex items-center gap-2"><span class="flex-1">${d.emoji || '⚙️'} ${escapeHtml(d.name)}</span>${qCount ? `<span class="text-amber-300 font-semibold">${qCount} queued</span>` : ''}${known ? `<span class="text-amber-300 font-bold">Lv ${escapeHtml(lvl)}</span>` : ''} ${status}</div>
            ${known && supplies ? `<div class="text-2xs mt-0.5 leading-snug">${supplies}</div>` : ''}
            ${btns}
          </div>`;
        }).join('');
      }).join('');

      let outsideHtml = '';
      if (typeof MAKER_OUTSIDE_SHOPS !== 'undefined') {
        const outDefs = [
          { key: 'weldstudio', name: 'Welding Studio', emoji: '🔥' },
          { key: 'batchplant', name: 'Concrete batch plant', emoji: '🧱' }
        ];
        outsideHtml = `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1">🏗️ Outside shops</div>` + outDefs.map(d => {
          const known = typeof makerShopKnown === 'function' && makerShopKnown(d.key, {});
          const miss = known && typeof makerShopMissing === 'function' ? makerShopMissing(d.key, {}) : null;
          const running = typeof makerJob !== 'undefined' && makerJob && makerJob.order && makerJob.order.shop === d.key;
          const qCount = queuedByMachine.get(d.key) || 0;
          const missList = (miss && miss.length) ? `<div class="text-2xs mt-0.5 leading-snug">${miss.map(m => {
            const awaited = typeof makerShopAwaited === 'function' && makerShopAwaited(m);
            const lbl = typeof plainItem === 'function' ? plainItem(m.ask).replace(/^(a|an)\s+/i, '') : m.ask;
            return `<span class="${awaited ? 'text-amber-300' : 'text-slate-400'}">${escapeHtml(lbl)}</span>`;
          }).join(' · ')}</div>` : '';
          const status = running ? '<span class="text-sky-300 font-bold">running</span>' : !known ? '<span class="text-slate-400">not learned yet</span>' : (miss && miss.length) ? `<span class="text-amber-300">needs ${miss.length} thing${miss.length > 1 ? 's' : ''}</span>` : '<span class="text-emerald-300 font-bold">ready</span>';
          const btns = `<div class="flex items-center gap-1 mt-1">
            ${!known ? `<button type="button" data-ws-act="learn" data-ws-key="${escapeHtml(d.key)}" class="ui-btn ui-btn-sm">Learn</button>` : `<button type="button" data-ws-act="run" data-ws-key="${escapeHtml(d.key)}" class="ui-btn ui-btn-sm">Run</button>`}
            <button type="button" data-ws-act="queue" data-ws-key="${escapeHtml(d.key)}" class="ui-btn ui-btn-sm ui-btn-quiet">Queue</button>
          </div>`;
          return `<div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border ${running ? 'border-sky-500/70' : 'border-slate-800'} text-2xs text-slate-200">
            <div class="flex items-center gap-2"><span class="flex-1">${d.emoji} ${escapeHtml(d.name)}</span>${qCount ? `<span class="text-amber-300 font-semibold">${qCount} queued</span>` : ''} ${status}</div>
            ${missList}
            ${btns}
          </div>`;
        }).join('');
      }

      let ordersHtml = '';
      if (typeof state !== 'undefined') {
        const orders = Array.isArray(state.makerOrders) ? state.makerOrders.slice(0, 12) : [];
        const castings = Array.isArray(state.makerCastings) ? state.makerCastings : [];
        if (orders.length || castings.length) {
          const day = typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000;
          ordersHtml = `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1.5">🏭 Shop Orders &amp; Castings (${orders.filter(o => o.status !== 'done' && o.status !== 'cancelled').length} open · ${castings.length} curing)</div>`;
          ordersHtml += orders.map(o => {
            const ended = o.status === 'done' || o.status === 'cancelled';
            const paused = o.status === 'paused';
            const stages = Array.isArray(o.stages) && o.stages.length > 1 ? ` · ${o.stages.join(' → ')} (${(o.stageIdx || 0) + 1}/${o.stages.length})` : '';
            const prio = wsNormalizePriority(o.priority);
            const shopLabel = typeof makerShopName === 'function' ? makerShopName(o.shop) : o.shop;
            const controls = !ended ? `<div class="flex items-center gap-1 mt-1">
              <select data-mo-prio="1" data-mo-id="${escapeHtml(o.id)}" class="ui-input text-2xs py-0 px-1 bg-slate-950 border-slate-700" aria-label="Order priority">
                <option value="high"${prio === 'high' ? ' selected' : ''}>high</option>
                <option value="normal"${prio === 'normal' ? ' selected' : ''}>normal</option>
                <option value="low"${prio === 'low' ? ' selected' : ''}>low</option>
              </select>
              <button type="button" data-mo-act="${paused ? 'resume' : 'pause'}" data-mo-id="${escapeHtml(o.id)}" class="ui-btn ui-btn-sm">${paused ? 'Resume' : 'Pause'}</button>
              <button type="button" data-mo-act="cancel" data-mo-id="${escapeHtml(o.id)}" class="ui-btn ui-btn-sm ui-btn-quiet">Cancel</button>
            </div>` : '';
            return `<div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-2xs text-slate-200 ${ended ? 'opacity-65' : ''}">
              <div class="flex items-center gap-2"><span class="flex-1 truncate font-semibold">${escapeHtml(o.name)}</span><span class="text-slate-400">${escapeHtml(o.status)}</span></div>
              <div class="text-slate-400">${escapeHtml(shopLabel)}${escapeHtml(stages)}</div>
              ${controls}
            </div>`;
          }).join('');
          ordersHtml += castings.map(c => {
            const pct = Math.min(100, Math.round(((Date.now() - (c.castAt || Date.now())) / day) * 100));
            return `<div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-2xs text-slate-200">
              <div class="flex items-center gap-2"><span class="flex-1 truncate">🧱 ${escapeHtml(c.product || c.noun)}</span><span class="text-amber-300">curing ${pct}%</span></div>
            </div>`;
          }).join('');
        }
      }

      const made = w.made.length ? `<div class="text-2xs uppercase tracking-wide text-slate-500 mt-1">Made lately</div><div class="text-2xs text-slate-300">${w.made.slice(0, 6).map(m => escapeHtml(m.name)).join(', ')}</div>` : '';
      const vehicles = typeof garageConditionHtml === 'function' ? garageConditionHtml() : '';
      const badge = document.getElementById('workshopBadge');
      if (badge) {
        const qTotal = w.queue.filter(q => q.status === 'queued' || q.status === 'running').reduce((s, q) => s + (q.batchCount || 1), 0);
        const oOpen = typeof state !== 'undefined' && Array.isArray(state.makerOrders) ? state.makerOrders.filter(o => o.status !== 'done' && o.status !== 'cancelled').length : 0;
        const parts = [];
        if (workshopJobRunning) parts.push('running');
        if (qTotal) parts.push(`${qTotal} queued`);
        if (oOpen) parts.push(`${oOpen} orders`);
        badge.textContent = parts.length ? parts.join(' · ') : `${Object.values(WORKSHOP_MACHINES).filter(d => machineKnown(d.key)).length} learned`;
      }
      const out = queueHtml + html + outsideHtml + ordersHtml + made + vehicles || '<div class="text-2xs text-slate-500 italic">His Workshop is being built.</div>';
      if (typeof perfSetHtml === 'function') perfSetHtml(el, out); else el.innerHTML = out;
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const w = workshopState();
    let wasRunning = false;
    // (one that goes on after the reload, js/machines.js wsGoOn and wsCollectCycle, stays its own: queued again it was made twice)
    const goesOn = id => [w.going, ...w.cycles].find(c => c && c.job && c.job.queued && c.job.queued.id === id);
    w.queue.slice().forEach(q => { if (q.status !== 'running') return; const c = goesOn(q.id); if (c) { if (c.alone) wsQueueSettle(c.job, true); return; } q.status = 'queued'; wasRunning = true; });
    renderWorkshopBrain();
    if (typeof perfEvery === 'function') { perfEvery(5000, renderWorkshopBrain); perfEvery(5000, wsCycleTick); }
    else { setInterval(renderWorkshopBrain, 5000); setInterval(wsCycleTick, 5000); }
    if (wasRunning) {
      setTimeout(() => {
        if (typeof laState === 'function' && laState().resume) return;
        if (typeof workshopOnMyOwn === 'function' && typeof keloIsFree === 'function' && keloIsFree()) workshopOnMyOwn();
      }, 2200);
    }
  }, 0);
});
