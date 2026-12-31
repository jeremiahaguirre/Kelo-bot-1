// Kelo-bot-1 — js/projects.js
// Loaded after landscape.js. Real builds: Kelo-1 comes across a real thing online (a birdhouse, a
// picnic table...), reads how it's made, and asks visitors for exactly the materials and tools it
// takes. When everything has arrived he builds it at the welding table, using the materials up,
// and sets the finished piece out in the valley at its real size.
// Firewood logs from trees he has chopped (js/landscape.js) can stand in for bought lumber: with a
// saw he rips them into rough boards first, so a wooden build can come straight from the valley.

// Wood he can saw out of his own firewood logs
const FIREWOOD_RE = /firewood|\blogs?\b/i;
// Split firewood (the loads from a felled tree, js/landscape.js) is stove wood: too short and split to saw into boards
const SPLIT_FIREWOOD_RE = /split firewood/i;

const BUILD_PLANS = [
  { key: 'birdhouse', name: 'Birdhouse', wiki: 'Nest box', emoji: '🐦',
    materials: [{ ask: 'Cedar boards', re: /cedar|board|plank|lumber|timber/i, lumber: true }, { ask: 'A box of nails', re: /nail/i }],
    tools: ['hammer', 'saw'], build: () => birdhouseModel() },
  { key: 'picnic', name: 'Picnic table', wiki: 'Picnic table', emoji: '🧺', heavyKg: 80,
    materials: [{ ask: 'Pine planks', re: /plank|board|lumber|timber/i, lumber: true }, { ask: 'A box of wood screws', re: /screw/i }],
    tools: ['saw', 'drill', 'forklift'], build: () => picnicTableModel() },
  { key: 'bench', name: 'Garden bench', wiki: 'Bench (furniture)', emoji: '🪑',
    materials: [{ ask: 'Oak planks', re: /plank|board|lumber|timber/i, lumber: true }, { ask: 'A box of wood screws', re: /screw/i }, { ask: 'A tin of wood stain', re: /stain|varnish|wood oil/i }],
    tools: ['saw', 'drill'], build: () => gardenBenchModel() },
  { key: 'raisedbed', name: 'Raised garden bed', wiki: 'Raised-bed gardening', emoji: '🥕',
    materials: [{ ask: 'Cedar boards', re: /cedar|board|plank|lumber|timber/i, lumber: true }, { ask: 'Bags of garden soil', re: /soil|compost/i }, { ask: 'A box of nails', re: /nail/i }],
    tools: ['hammer', 'saw'], build: () => raisedBedModel() },
  { key: 'feeder', name: 'Bird feeder', wiki: 'Bird feeder', emoji: '🌻',
    materials: [{ ask: 'Cedar boards', re: /cedar|board|plank|lumber|timber/i, lumber: true }, { ask: 'A bag of birdseed', re: /bird ?seed/i }],
    tools: ['saw', 'drill'], build: () => birdFeederModel() },
  { key: 'windchime', name: 'Wind chime', wiki: 'Wind chime', emoji: '🎐',
    materials: [{ ask: 'Copper pipes', re: /copper|pipe|tubing/i }, { ask: 'A spool of fishing line', re: /fishing line|string|cord|twine/i }],
    tools: ['saw'], build: () => windChimeModel() },
  { key: 'doghouse', name: 'Doghouse', wiki: 'Doghouse', emoji: '🐕', r: 1.0, heavyKg: 45,
    materials: [{ ask: 'Cedar boards', re: /cedar|board|plank|lumber|timber/i, lumber: true }, { ask: 'A bundle of asphalt roof shingles', re: /shingle|roofing/i }, { ask: 'A box of nails', re: /nail/i }],
    tools: ['hammer', 'saw', 'forklift'], build: () => doghouseModel() },
  { key: 'kayakrack', name: 'Kayak rack', wiki: 'Kayak', reads: /kayak|canoe/i, emoji: '🛶', r: 1.5, beach: true, heavyKg: 40,
    materials: [{ ask: 'Pressure-treated 4x4 posts', re: /4x4|post|lumber|timber|plank|board/i, lumber: true }, { ask: 'A bag of carriage bolts', re: /bolt/i }, { ask: 'A length of foam pipe insulation', re: /foam|pool noodle|padding|insulation/i }],
    tools: ['saw', 'drill', 'forklift'], build: () => kayakRackModel() },
  { key: 'treehouse', name: 'Treehouse platform', wiki: 'Tree house', reads: /tree ?house/i, emoji: '🌳', r: 1.7, inTree: true, heavyKg: 120,
    materials: [{ ask: 'Pressure-treated 2x8 joists', re: /joist|2x8|2x6|lumber|timber|beam/i, lumber: true }, { ask: 'Cedar decking boards', re: /deck|cedar|board|plank|lumber/i, lumber: true }, { ask: 'A box of structural lag screws', re: /lag|screw/i }, { ask: 'A coil of rope', re: /\brope\b/i }],
    tools: ['saw', 'drill', 'hammer', 'forklift'], build: () => treehousePlatformModel() }
];

const BUILD_TOOLS = {
  hammer: { ask: 'A claw hammer', re: /^(?!.*jack ?hammer).*(hammer|mallet)/i },
  saw: { ask: 'A hand saw', re: /\bsaw\b|handsaw/i },
  drill: { ask: 'A cordless drill', re: /drill(?! bits?)/i },
  // (a big project's stage with a pallet or more of something: Jeremiah, 8 Dec, "he should ask for a forklift
  // if he doesn't already have one"; js/forklift.js drives it)
  // (the same letter as the Workshop's own forklift wish, js/forklift.js forkliftWanted: one forklift system,
  // the shop's truck, which drives out to a site over the roads; a second shop truck is never registered)
  forklift: { ask: 'An electric workshop forklift', re: /fork ?lift|lift truck/i }
};

// --- Big projects in stages (the Life panel's "Ideas & Plans": lighthouse, observatory, ferry pier...) ---
// Each one is built a stage at a time, through the same project machinery as a birdhouse: he reads how it is
// done, asks at the Post Office for the stage's materials and tools (only his human supplies them), walks
// out to the site once everything has arrived and builds that stage there, using the materials up. Only
// this code writes the progress the Life panel and the world read (megaProgress / megaCompleted in
// js/longterm-data.js); a landmark shows only once its last stage is built.
// `work` is where he stands to build: on land, at the shore end of the pier and the boathouse. (The
// landmarks themselves are placed by js/longterm-world.js; keep these in step if they move.)
// Each stage asks for what a real build of the landmark as drawn takes (Jeremiah, 8 Dec: real quantities).
// A bulk material says how it is moved (haul): n units, so many to a pallet (the forklift takes a pallet a
// trip), to a wheelbarrow load, or in his hands. Quantities worked out from js/longterm-world.js at 1.6 units
// a metre: bagged concrete 0.017 m³ an 80 lb bag, 56 bags a pallet; 12.5 concrete blocks a m², 90 a pallet;
// masonry paint about 30 m² a gallon a coat; deck and siding boards 140 mm wide; shingles 3 bundles a 9.3 m² square.
const MEGA_BUILDS = [
  // (js/longterm-world.js: the rock and the tower, then the red band and the gallery, then the lantern room
  // and its cap, then the beam)
  { id: 'lighthouse', title: 'Okanagan Island Lighthouse', wiki: 'Lighthouse', emoji: '🗼', work: { x: -50, z: 3.2 }, stages: [
    // the rock: about 26 m³ of concrete; the 14 m tower: about 140 m² of blockwork
    { name: 'rock plinth and tower', materials: [
      { ask: '1,530 bags of concrete mix (80 lb)', re: /concrete mix/i, haul: { n: 1530, unit: 'bags', pallet: 56, barrow: 2, hand: 1 } },
      { ask: '1,750 concrete blocks', re: /concrete block|cinder block|\bcmu\b/i, haul: { n: 1750, unit: 'blocks', pallet: 90, barrow: 6, hand: 2 } }], tools: ['hammer'] },
    // the band: 24 m², two coats; the gallery's railing: 10.7 m round
    { name: 'red band and gallery', materials: [{ ask: '2 gallons of red exterior masonry paint', re: /paint/i }, { ask: '7 steel railing sections (1.5 m)', re: /railing|steel/i }], tools: ['drill'] },
    { name: 'lantern room and cap', materials: [{ ask: '8 tempered glass panels', re: /glass/i }, { ask: 'A red steel lantern cap', re: /cap|roof/i }], tools: ['drill'] },
    { name: 'beacon', materials: [{ ask: 'A marine LED beacon light', re: /beacon|led light|lantern/i }, { ask: 'A small solar panel kit', re: /solar/i }], tools: ['drill'] }
  ] },
  // (the concrete plinth, the drum, the dome, the door; the telescope pier inside)
  { id: 'observatory', title: 'Hilltop Solar Observatory', wiki: 'Observatory', emoji: '🔭', work: { x: -28, z: -26.5 }, stages: [
    // a 5.75 m plinth 0.3 m thick: about 7.8 m³; rebar both ways at 0.3 m: about 220 m in 6 m lengths
    { name: 'concrete plinth', materials: [
      { ask: '460 bags of concrete mix (80 lb)', re: /concrete mix/i, haul: { n: 460, unit: 'bags', pallet: 56, barrow: 2, hand: 1 } },
      { ask: '37 lengths of rebar (6 m)', re: /rebar/i }], tools: ['hammer'] },
    // the drum 15.7 m round and 3 m high: studs at 0.4 m, 47 m² of sheathing
    { name: 'round walls', materials: [{ ask: '40 pressure-treated 2x6 studs', re: /2x6|stud|lumber|timber/i, lumber: true }, { ask: '16 sheets of plywood', re: /plywood|sheathing/i }], tools: ['saw', 'hammer'] },
    // 12 ribs; about 40 m² of panels at 2.9 m² each
    { name: 'dome', materials: [{ ask: '12 steel tube lengths', re: /tube|tubing|steel/i }, { ask: '14 aluminium sheet panels', re: /alumin|sheet metal/i }], tools: ['drill'] },
    { name: 'door', materials: [{ ask: 'A steel observatory door', re: /door/i }, { ask: 'A bag of hex bolts', re: /bolt/i }], tools: ['drill'] },
    // 0.1 m³ in the form
    { name: 'telescope pier (inside)', materials: [{ ask: 'A cardboard pier form tube', re: /form|sonotube/i }, { ask: '6 bags of concrete mix (80 lb)', re: /concrete mix/i }], tools: ['saw'] }
  ] },
  // (four bents of two pilings, one at a time, then the deck: js/longterm-world.js)
  { id: 'ferry_pier', title: 'Okanagan Ferry Pier', wiki: 'Pier', emoji: '⛴️', work: { x: 10.5, z: 7.9 }, stages: [
    { name: 'first bent', materials: [{ ask: '2 pressure-treated pilings', re: /piling|post|4x4|lumber|timber/i, lumber: true }, { ask: 'A bag of galvanized carriage bolts', re: /bolt/i }], tools: ['saw', 'drill'] },
    { name: 'second bent', materials: [{ ask: '2 pressure-treated pilings', re: /piling|post|4x4|lumber|timber/i, lumber: true }, { ask: 'A bag of galvanized carriage bolts', re: /bolt/i }], tools: ['saw', 'drill'] },
    { name: 'third bent', materials: [{ ask: '2 pressure-treated pilings', re: /piling|post|4x4|lumber|timber/i, lumber: true }, { ask: 'A bag of galvanized carriage bolts', re: /bolt/i }], tools: ['saw', 'drill'] },
    { name: 'fourth bent', materials: [{ ask: '2 pressure-treated pilings', re: /piling|post|4x4|lumber|timber/i, lumber: true }, { ask: 'A bag of galvanized carriage bolts', re: /bolt/i }], tools: ['saw', 'drill'] },
    // 3 m boards across a 10 m deck
    { name: 'deck', materials: [
      { ask: '69 cedar decking boards (3 m)', re: /deck|cedar|board|plank|lumber/i, lumber: true, haul: { n: 69, unit: 'boards', pallet: 69, barrow: 6, hand: 3 } },
      { ask: '2 boxes of deck screws', re: /screw/i }], tools: ['saw', 'drill'] }
  ] },
  // (a steel footbridge: the east tower, the west tower, the span, the railings)
  { id: 'foothill_bridge', title: 'Foothill Scenic Footbridge', wiki: 'Footbridge', emoji: '🌉', work: { x: -134, z: -111.8 }, stages: [
    { name: 'east tower', materials: [{ ask: '2 steel columns and a steel stair', re: /column|stair|steel/i }, { ask: 'A bag of structural bolts', re: /bolt/i }], tools: ['drill'] },
    { name: 'west tower', materials: [{ ask: '2 steel columns and a steel stair', re: /column|stair|steel/i }, { ask: 'A bag of structural bolts', re: /bolt/i }], tools: ['drill'] },
    // a 16 m span 1.5 m wide
    { name: 'span', materials: [{ ask: '2 steel edge girders (16 m)', re: /girder|beam|steel/i }, { ask: '16 steel deck grating panels', re: /grating|deck/i }], tools: ['drill'] },
    // two 16 m sides in 1.5 m sections
    { name: 'railings', materials: [{ ask: '22 steel railing sections (1.5 m)', re: /railing|steel/i }, { ask: 'A bag of structural bolts', re: /bolt/i }], tools: ['drill'] }
  ] },
  // (the piles, the deck, the walls, the roof and both doors)
  { id: 'boathouse_restore', title: 'Old Boathouse Restoration', wiki: 'Boathouse', emoji: '🏚️', work: { x: -61, z: -1.5 }, stages: [
    { name: 'piles', materials: [{ ask: '8 pressure-treated pilings', re: /piling|post|lumber|timber/i, lumber: true }, { ask: 'A bag of galvanized carriage bolts', re: /bolt/i }], tools: ['saw', 'drill'] },
    // about 17 m² of deck
    { name: 'deck', materials: [
      { ask: '40 cedar decking boards (3 m)', re: /deck|cedar|board|plank|lumber/i, lumber: true, haul: { n: 40, unit: 'boards', pallet: 40, barrow: 6, hand: 3 } },
      { ask: 'A box of deck screws', re: /screw/i }], tools: ['saw', 'drill'] },
    // about 60 m² of siding at 0.5 m² a 3.6 m board
    { name: 'walls', materials: [
      { ask: '120 cedar siding boards (3.6 m)', re: /siding|cedar|board|plank|lumber/i, lumber: true, haul: { n: 120, unit: 'boards', pallet: 120, barrow: 8, hand: 4 } },
      { ask: 'A box of siding nails', re: /nail/i }], tools: ['saw', 'hammer'] },
    // about 30 m² of roof: 3.2 squares
    { name: 'roof and doors', materials: [
      { ask: '10 bundles of asphalt roof shingles', re: /shingle|roofing/i, haul: { n: 10, unit: 'bundles', pallet: 42, barrow: 2, hand: 1 } },
      { ask: '3 pairs of heavy barn door hinges', re: /hinge/i }], tools: ['hammer', 'drill'] }
  ] }
];
// Where he stands to build: the world's own landmark table (js/longterm-world.js window.keloLandmarkSites,
// its work spot outside each footprint, on dry ground), or the spot above when the world is not built yet
function megaWorkSpot(g) {
      const sites = typeof window !== 'undefined' && typeof window.keloLandmarkSites === 'function' ? window.keloLandmarkSites() : null;
      const s = Array.isArray(sites) ? sites.find(x => x.id === g.id) : null;
      return s && s.workSpot && Number.isFinite(s.workSpot.x) ? { x: s.workSpot.x, z: s.workSpot.z } : { x: g.work.x, z: g.work.z };
    }
// How long each stage really takes one person, in world hours of work (h), and how long it must then be
// left before the next stage is built on it (cure, world hours). Worked out from the landmark as drawn
// (js/longterm-world.js, 1.6 units a metre) and common one-worker rates:
//   concrete mixed from bags and placed by hand: about 0.25 m³ an hour (15 bags of 80 lb, 0.017 m³ each);
//     cured 7 days before it is loaded or built on (ACI 308R, ordinary portland cement)
//   concrete blockwork: about 1.1 m² an hour for one mason (about 14 blocks, 12.5 blocks to the m²)
//   new masonry is left 28 days before it is painted (masonry paint makers' rule for fresh mortar)
//   exterior masonry paint: about 10 m² an hour a coat with a roller, two coats
//   timber framing about 0.25 h a stud; sheathing about 0.5 h a 1.2 x 2.4 m sheet
//   decking about 1 m² an hour (RSMeans: 0.85 labour-hours a m²); siding about 1.5 m² an hour;
//   asphalt shingles about 2.5 m² an hour (a 9.3 m² square in 3-4 hours)
//   bolted steel: a railing section of 1.5 m in about an hour; a glazing panel about 1.5 h for one person
const MEGA_STAGE_WORK = {
  // the rock: about 26 m³ (5.8 m across, 1 m deep) = 104 h; the 14 m tower: about 140 m² of blockwork = 127 h
  lighthouse_1: { h: 231, cure: 672 },
  // the red band: 24 m², two coats, 5 h; scaffold up and down 8 h; the gallery's railing (10.7 m) 7 h, its deck 4 h
  lighthouse_2: { h: 24, cure: 0 },
  // eight glazing panels 12 h; their frame 6 h; the cap 6 h
  lighthouse_3: { h: 24, cure: 0 },
  // the beacon mounted, the solar kit fixed and wired
  lighthouse_4: { h: 8, cure: 0 },
  // forms 6 h, rebar 6 h, 7.8 m³ of concrete 31 h, finishing 3 h; cured 7 days before the walls go on it
  observatory_1: { h: 46, cure: 168 },
  // the drum, 15.7 m round and 3 m high: 40 studs and plates 14 h; 16 sheets of sheathing 8 h
  observatory_2: { h: 22, cure: 0 },
  // 12 steel ribs at 1.5 h; about 40 m² of aluminium panels at 0.5 h a m²
  observatory_3: { h: 38, cure: 0 },
  // the steel door hung on its frame
  observatory_4: { h: 6, cure: 0 },
  // the pier form set and filled (0.1 m³); cured 7 days before the telescope is mounted on it
  observatory_5: { h: 4, cure: 168 },
  // each pair of pilings jetted into the bed (3 h each) and its cap beam bolted on (2 h)
  ferry_pier_1: { h: 8, cure: 0 }, ferry_pier_2: { h: 8, cure: 0 }, ferry_pier_3: { h: 8, cure: 0 }, ferry_pier_4: { h: 8, cure: 0 },
  // stringers 8 h; about 43 m² of decking at 1 m² an hour
  ferry_pier_5: { h: 52, cure: 0 },
  // each tower: two columns, the landing and the stair bolted up (by hand: a crane would do it in a day)
  foothill_bridge_1: { h: 24, cure: 0 }, foothill_bridge_2: { h: 24, cure: 0 },
  // the 16 m span: two edge girders and the deck grating
  foothill_bridge_3: { h: 32, cure: 0 },
  // two 16 m railings at 1.5 m an hour
  foothill_bridge_4: { h: 22, cure: 0 },
  // eight piles at 3 h
  boathouse_restore_1: { h: 24, cure: 0 },
  // about 17 m² of deck at 1 m² an hour, its framing 6 h
  boathouse_restore_2: { h: 23, cure: 0 },
  // about 60 m² of siding at 1.5 m² an hour
  boathouse_restore_3: { h: 40, cure: 0 },
  // about 30 m² of shingles at 2.5 m² an hour; the two doors hung 6 h
  boathouse_restore_4: { h: 18, cure: 0 }
};
// The hours above are what one person really takes. Jeremiah (8 Dec): real quantities, but shorter build
// hours, so a landmark is finished in a playable span of game time: a stage takes a tenth of its real
// hours of work and of its cure (lighthouse stage 1: 231 real hours of work, 23.1 world hours here, about
// 11.5 real hours of his working sessions). He still does every step on site; only the hours are shortened.
const MEGA_TIME_SCALE = 0.1;
function megaScaledHours(h) { return Math.round(h * MEGA_TIME_SCALE * 10) / 10; }
// One project plan per stage, keyed 'mega_<id>_<stage>' (planFor finds them; the random picks and the
// valley-builds list use BUILD_PLANS only, so he starts these on purpose: js/longterm-ui.js)
const MEGA_BUILD_PLANS = MEGA_BUILDS.flatMap(b => b.stages.map((s, i) => ({
  key: `mega_${b.id}_${i + 1}`, name: `${b.title}: ${s.name}`, wiki: b.wiki, emoji: b.emoji,
  materials: s.materials, tools: s.materials.some(m => m.haul && m.haul.n >= m.haul.pallet) ? s.tools.concat('forklift') : s.tools,
  mega: { id: b.id, stage: i + 1, steps: b.stages.length, title: b.title, stageName: s.name, work: b.work,
    realHours: (MEGA_STAGE_WORK[`${b.id}_${i + 1}`] || { h: 8 }).h, realCureHours: (MEGA_STAGE_WORK[`${b.id}_${i + 1}`] || { cure: 0 }).cure,
    hours: megaScaledHours((MEGA_STAGE_WORK[`${b.id}_${i + 1}`] || { h: 8 }).h), cureHours: megaScaledHours((MEGA_STAGE_WORK[`${b.id}_${i + 1}`] || { cure: 0 }).cure) }
})));
// The work runs on the world clock (js/worldclock.js: a world day is 12 real hours, so a world hour is 30
// real minutes). He works in sessions of up to MEGA_SESSION_H world hours in daylight (MEGA_DAY_START to
// MEGA_DAY_END), stopping for sleep, a meal, a low battery or anything else he has to do, and comes back
// to it; what he has done is kept on the project (p.work), so a reload or a hidden tab loses nothing.
const MEGA_HOUR_MS = (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000) / 24;
const MEGA_SESSION_H = 4, MEGA_BREAK_H = 0.5, MEGA_DAY_START = 7, MEGA_DAY_END = 19;
const MEGA_TICK_MS = 3000, MEGA_MAX_STEP_MS = 10 * 60000;   // a step longer than this (a sleeping computer) is not counted as work
function megaNow() { return Date.now(); }
function megaWorldHour(t) {
      return typeof worldNow === 'function' ? worldNow(t).hour : 12;
    }
// What has been done on a stage so far (kept on the project; old saves start at nothing)
function megaWork(p) {
      if (!p.work || typeof p.work !== 'object') p.work = {};
      const w = p.work;
      w.workedMs = Math.max(0, Number(w.workedMs) || 0);
      w.sessions = Math.max(0, Number(w.sessions) || 0);
      w.restUntil = Number(w.restUntil) || 0;
      w.carried = Boolean(w.carried);
      return w;
    }
// How far along a stage is (0..1) and the world hours of work left
function megaStageProgress(p, plan) {
      const need = plan.mega.hours * MEGA_HOUR_MS, w = megaWork(p);
      return { frac: Math.min(1, w.workedMs / need), leftH: Math.max(0, (need - w.workedMs) / MEGA_HOUR_MS), needH: plan.mega.hours };
    }
// Why he would not work on a stage right now (null when he can): the dark, a break, sleep, his needs
function megaWhyNotNow(p, t = megaNow()) {
      // (the papers of a machine of the board line lie at the Post Office: he goes for them first. They lay there 1.1 clock hours while he built on, BUG-536)
      if (typeof lineMailCome === 'function' && lineMailCome()) return 'a machine for floor 2 has come';
      const hr = megaWorldHour(t);
      if (hr < MEGA_DAY_START || hr >= MEGA_DAY_END) return 'it is dark: I build in daylight';
      if (megaWork(p).restUntil > t) return 'I am taking a break';
      if (state.isSleeping) return 'I am asleep';
      // (before the needs routine takes him off to eat or drink at 35, js/needs.js needsTick: he stops first)
      if ((Number.isFinite(Number(state.fullness)) ? Number(state.fullness) : 100) < 45) return 'I need to eat first';
      if ((Number.isFinite(Number(state.hydration)) ? Number(state.hydration) : 100) < 45) return 'I need a drink first';
      // (his charge is state.health, drained as he goes and filled by sleep; js/needs.js puts him to bed below 30.
      // It read state.energy, which nothing sets: BUG-25)
      if ((Number.isFinite(Number(state.health)) ? Number(state.health) : 100) < 40) return 'I need to recharge first';
      return null;
    }
// What he broke a big build off for: he sees to it now (js/needs.js needsTick). It took him to drink and eat only below 35, and he builds no more
// below 45: he said he needed a drink and went about without one for half an hour, the build standing still
function megaStoppedFor() {
      const p = activeProject(), plan = p && planFor(p.key);
      if (!plan || !plan.mega || !megaWork(p).sessions) return '';
      const why = megaWhyNotNow({ work: { ...p.work, restUntil: 0 } });
      return why === 'I need a drink first' ? 'water' : why === 'I need to eat first' ? 'food' : '';
    }
// A big project's in-progress stage, for the landmark on its site to show how far it has got
function megaStageWorkFrac(id) {
      const p = (state.projects || []).find(q => q.status === 'gathering' && typeof q.key === 'string' && q.key.startsWith(`mega_${id}_`));
      const plan = p && planFor(p.key);
      return plan && plan.mega ? { stage: plan.mega.stage, frac: megaStageProgress(p, plan).frac } : null;
    }
const MEGA_AT_SITE = 3;                          // how close to the work spot he must be to build a stage
const MEGA_SELF_PLAN_EVERY_MS = 6 * 3600000;     // he plans a stage on his own at most this often
const MEGA_REPLAN_AFTER_MS = 24 * 3600000;       // an abandoned stage is not planned again before this

// A big project's stage takes exactly what he asked the Post Office for (the parcel carries the name he
// asked for), never something else that only looks like it, and never his firewood
function megaAskName(n) { return String(n || '').trim().replace(/^(an?|the|some)\s+/i, '').toLowerCase(); }
function megaAllocate(plan) {
      const pool = ownedItemNames().slice();
      return plan.materials.map(m => {
        const i = pool.findIndex(n => megaAskName(n) === megaAskName(m.ask));
        return { m, item: i >= 0 ? pool.splice(i, 1)[0] : null, fromLogs: false };
      });
    }


const projectMeshes = {};
const buildsQueued = new Map(); // project id -> when it was queued to wait for him to be free

function planFor(key) {
      return BUILD_PLANS.find(p => p.key === key) || MEGA_BUILD_PLANS.find(p => p.key === key) || null;
    }

function activeProject() {
      return state.projects.find(p => p.status === 'gathering') || null;
    }

// Which of his things go into each material of a plan. Every thing is used once: a plan that needs
// two lots of lumber takes two. Bought lumber goes first; with a saw, a stack of his own firewood logs
// stands in for any lumber that is still missing (he rips the logs into rough boards).
function allocateMaterials(plan) {
      if (plan.mega) return megaAllocate(plan);
      // Only things meant for building count (no food or toys: js/itemuse.js); logs can stand in for lumber
      // Anything the plan itself asks for counts too (a coil of rope is for climbing and tying, but the
      // treehouse plan needs exactly that), as long as it is the same kind of thing as what was asked for
      const asked = n => typeof itemKindOf === 'function' && plan.materials.some(m => m.re.test(n) && itemKindOf(n) && itemKindOf(m.ask) && itemKindOf(n).kind === itemKindOf(m.ask).kind);
      const pool = ownedItemNames().filter(n => FIREWOOD_RE.test(n) || typeof usableFor !== 'function' || usableFor(n, 'build') || asked(n));
      // Exclude firewood/lumber stock already claimed by active/paused assembly builds
      (state.buildProjects || []).forEach(b => {
        if (b.status === 'finished' || b.status === 'abandoned' || !b.bom) return;
        b.bom.subs.forEach(s => {
          if (!s.built) s.lines.forEach(l => {
            if (l.fromLogs) { const idx = pool.indexOf(l.fromLogs); if (idx >= 0) pool.splice(idx, 1); }
          });
        });
      });
      const take = re => {
        const i = pool.findIndex(n => re.test(n) && !FIREWOOD_RE.test(n));
        return i >= 0 ? pool.splice(i, 1)[0] : null;
      };
      const canSaw = pool.some(n => BUILD_TOOLS.saw.re.test(n));
      const out = plan.materials.map(m => ({ m, item: take(m.re), fromLogs: false }));
      out.forEach(a => {
        if (a.item || !a.m.lumber || !canSaw) return;
        const i = pool.findIndex(n => FIREWOOD_RE.test(n) && !SPLIT_FIREWOOD_RE.test(n));
        if (i >= 0) { a.item = pool.splice(i, 1)[0]; a.fromLogs = true; }
      });
      return out;
    }

// What is still missing for a plan: materials and tools he doesn't have yet
function missingFor(plan) {
      // (his vehicles count too: a forklift he has is in his yard, not among his things)
      const owned = (typeof buildableOwnedNames === 'function' ? buildableOwnedNames() : ownedItemNames()).concat((state.vehicles || []).map(v => v && v.name).filter(Boolean));
      return {
        materials: allocateMaterials(plan).filter(a => !a.item).map(a => a.m),
        tools: plan.tools.filter(t => !owned.some(n => BUILD_TOOLS[t].re.test(n)))
      };
    }

// Firewood logs are build stock, not clutter: spare stacks are never thrown out as duplicates (js/disposal.js)
function isLumberStock(name) {
      return FIREWOOD_RE.test(String(name || ''));
    }

// Asks for what is missing. miss.asked: what has a letter out for it now (sent now or still open);
// miss.unsent: what he could not ask for (too many letters waiting, or no room for more things)
function requestMissing(plan) {
      const miss = missingFor(plan);
      const out = a => hasOpenRequest(r => r.requestedGear === a);
      const ask = (a, cat, why) => { addItemRequest(a, cat, why, `Building a ${plan.name.toLowerCase()}`); (out(a) ? miss.asked : miss.unsent).push(a); };
      miss.asked = []; miss.unsent = [];
      miss.materials.forEach(m => ask(m.ask, 'material', `For the ${plan.name.toLowerCase()} I'm building.`));
      miss.tools.forEach(t => ask(BUILD_TOOLS[t].ask, t === 'forklift' ? 'vehicle' : 'tool', t === 'forklift' ? (plan.heavyKg ? `A ${plan.name.toLowerCase()} is too heavy to carry by hand: about ${plan.heavyKg} kg.` : `The ${plan.name.toLowerCase()} takes pallets I can't carry by hand.`) : `I need it to build the ${plan.name.toLowerCase()}.`));
      return miss;
    }

// He has found a real thing he wants to make: read how it's built, then ask for what it takes
async function startProject(key, originLabel = 'Found Something to Build') {
      const plan = planFor(key);
      if (!plan || activeProject() || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // a big project's stages go in order, each once
      if (plan.mega && !megaStageOpen(plan)) return false;
      const what = plan.mega ? `the ${plan.mega.stageName} of the ${plan.mega.title}` : `a ${plan.name.toLowerCase()}`;
      const toolsText = plan.tools.length ? `, and a ${plan.tools.join(' and a ')}` : '';
      if (typeof netLater === 'function' && netLater('project', () => startProject(key, originLabel))) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.moodEmoji = plan.emoji;
        state.moodTitle = `Reading how to build ${what}`;
        state.speechBubble = plan.mega ? `Next for the ${plan.mega.title}: stage ${plan.mega.stage} of ${plan.mega.steps}, the ${plan.mega.stageName}. Let me read how it is done.`
          : `I found a real ${plan.name.toLowerCase()} online. I want to build one myself, properly.`;
        renderAllUI();
        if (!(await walkThere(cafe, 'NetNode'))) return false;
        await new Promise(r => setTimeout(r, 2500));
        let article = null;
        try { article = typeof wikiSummary === 'function' ? await wikiSummary(plan.wiki) : null; } catch (e) {}
        state.webHistory.unshift({
          query: `How to build ${what}`, time: 'Just now',
          verdict: `It takes ${plan.materials.map(m => m.ask.toLowerCase()).join(', ')}${toolsText}.`,
          hops: article ? [{ title: article.title, url: article.url, extract: article.extract.slice(0, 280) }] : []
        });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        state.projects.unshift({ id: 'proj-' + Date.now().toString(36), key, status: 'gathering', startedAt: Date.now() });
        const miss = requestMissing(plan);
        const asked = miss.asked.map(a => a.toLowerCase()), unsent = miss.unsent.map(a => a.toLowerCase());
        const ownLogs = allocateMaterials(plan).some(a => a.fromLogs);
        state.moodTitle = `Planning ${what}`;
        state.speechBubble = ((asked.length ? `To build it I need ${asked.join(', ')}. I've written letters asking for them.` : unsent.length ? '' : 'I already have everything it takes!')
          + (unsent.length ? ` I couldn't ask for ${unsent.join(', ')} yet: too many of my letters are still waiting.` : '')
          + (ownLogs ? " For the lumber I'll saw up my own firewood logs." : '')).trim();
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: `${plan.emoji} Planning ${what}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I read about ${article ? article.title.toLowerCase() : `${plan.name.toLowerCase()}s`} and decided to build ${plan.mega ? what : 'a real one'}. It takes ${plan.materials.map(m => m.ask.toLowerCase()).join(', ')}${plan.tools.length ? `, and I'll need a ${plan.tools.join(' and a ')}` : ''}.${asked.length ? ` I asked for ${asked.join(', ')}.` : ''}${unsent.length ? ` I couldn't ask for ${unsent.join(', ')} yet.` : ''}${ownLogs ? ' Instead of buying lumber, I can saw the logs from a tree I chopped into rough boards.' : ''}`
        });
        showToast(`${plan.emoji} Kelo-1 is planning ${what}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// Somewhere open near home to set a finished build down: a kayak rack goes on the beach, and a
// treehouse platform goes up around the trunk of a standing valley tree
function buildSpot(plan = null) {
      const taken = (x, z, pad) => state.projects.some(q => q.status === 'built' && Number.isFinite(q.x) && Math.hypot(q.x - x, q.z - z) < pad);
      if (plan && plan.inTree && typeof valleyTrees !== 'undefined') {
        const home = { x: HOUSE.x, z: HOUSE.z };
        const tree = valleyTrees
          // Room round it for the platform and the ladder: clear of buildings, gardens and other things
          .filter(t => !t.removed && !t.hosting && !(typeof offLimits === 'function' && offLimits(t.x, t.z, 2)) && !taken(t.x, t.z, 4)
            && !Object.values(TOWN_LOCATIONS).some(l => Math.hypot(l.x - t.x, l.z - t.z) < 7)
            && !worldObstacles.some(o => o !== t.obstacle && Math.hypot(o.x - t.x, o.z - t.z) < o.r + 2.4))
          .sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z))[0];
        if (tree) return { x: tree.x, z: tree.z, treeId: tree.id };
      }
      let ways = 0;   // (at most two looks at the way in one frame)
      for (let i = 0; i < 60; i++) {
        // Anywhere outside town: the meadows, woods, mountain slopes, along the beach, or land he made
        const r = (plan && plan.r) || 1.2;
        const beach = (plan && plan.beach) || Math.random() < 0.25;
        const free = !beach && typeof openGroundSpot === 'function' ? openGroundSpot(r, Math.random() < 0.5 ? state.botPos : null) : null;
        const x = free ? free.x : Math.round(randRange(-30, 30) * 10) / 10, z = free ? free.z : Math.round(randRange(8.0, 8.8) * 10) / 10;
        if (typeof offLimits === 'function' && offLimits(x, z, r)) continue;
        if (pointBlocked(x, z, { x: 999, z: 999 }) || worldObstacles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r + 0.2) || taken(x, z, r + 1.5)) continue;
        // (and he can walk up to it from his front door)
        if (ways < 2 && typeof walkReaches === 'function') { ways++; if (!walkReaches({ x: x - r - 1.3, z })) continue; }
        return { x, z };
      }
      return (typeof openGroundNear === 'function' && openGroundNear({ x: -30, z: 2 }, ((plan && plan.r) || 1.2) + 1.3, { offLimits: true })) || { x: -30, z: 2 };
    }

// A treehouse platform's tree is an old giant: taller and broader than the young valley trees, so the
// deck sits under its crown. It can't be chopped while the treehouse is in it (js/landscape.js).
const TREEHOUSE_TREE_SCALE = { xz: 2.8, y: 4.2 };
function hostTree(p) {
      if (!p.treeId || typeof valleyTrees === 'undefined') return null;
      const tree = valleyTrees.find(t => t.id === p.treeId && !t.removed);
      if (!tree) return null;
      tree.hosting = p.id;
      // (never smaller than it already is: a valley tree shown at its real size, js/naturemodels.js, is already
      // bigger than the old giant's scale; the birds' crown and the chunk's bounds follow the change)
      const g = tree.group.scale;
      g.set(Math.max(g.x, TREEHOUSE_TREE_SCALE.xz), Math.max(g.y, TREEHOUSE_TREE_SCALE.y), Math.max(g.z, TREEHOUSE_TREE_SCALE.xz));
      if (typeof natureRefit === 'function') natureRefit(tree.group);
      else delete tree._wildCrown;
      return tree;
    }

function placeProjectMesh(p) {
      const plan = planFor(p.key);
      if (!plan || projectMeshes[p.id] || !Number.isFinite(p.x)) return;
      const m = lifeSize(realSize(plan.build()));
      const tree = hostTree(p);
      // The ground under a tree's trunk can sit a little lower than its edge, so the posts reach the lowest corner
      m.position.set(p.x, tree ? tree.group.position.y : getIslandGroundHeight(p.x, p.z), p.z);
      m.rotation.y = p.rotY || 0;
      m.traverse(o => { if (o.isMesh) o.castShadow = true; });
      finishBuildModel(m, plan, p);
      scene.add(m);
      projectMeshes[p.id] = m;
      const obstacle = { x: p.x, z: p.z, r: plan.r || (p.key === 'picnic' ? 1.6 : p.key === 'bench' || p.key === 'raisedbed' ? 1.2 : 0.6) };
      worldObstacles.push(obstacle);
      m.userData.obstacle = obstacle;
    }

// "two stacks of my firewood logs (sawn into boards for the joists and the decking) and the box of nails"
function usedUpText(alloc) {
      const plain = n => n.replace(/^(an?|the)\s+/i, '').toLowerCase();
      const logs = alloc.filter(a => a.fromLogs), rest = alloc.filter(a => a.item && !a.fromLogs);
      const parts = [];
      if (logs.length) parts.push(`${logs.length === 1 ? 'a stack' : `${logs.length === 2 ? 'two' : logs.length} stacks`} of my firewood logs (sawn into rough boards instead of the ${logs.map(a => plain(a.m.ask)).join(' and the ')})`);
      rest.forEach(a => parts.push(`the ${plain(a.m.ask)}`));
      return parts.join(', ').replace(/, ([^,]*)$/, ' and $1');
    }

// --- At the bench: the piece put together part by part, his hands on each ------------------------------------
// (Jeremiah: "his hands are empty ... you should be able to see his progress". It was the finished piece popping
// onto the bench, scaled up 0.4, 0.7, 1.0 as the progress, then a new copy in his hands)
let projBenchSpeed = 1;   // (tests run the bench work faster)
// One build step at the bench (a piece, or a big build's section): 15 game minutes (Jeremiah's short times,
// 2026-12-21; JOB_TIMES project.step in fix/job-times js/jobtimes.js), real time by the world clock (worldHoursMs,
// js/worldclock.js: a game minute is 30 real seconds). After the parts are on, the rest is filled with the work
// itself, his hands over the piece: measured and squared, sanded, every joint checked (projectStepFill).
const PROJECT_STEP_MIN = 15;
function projectStepMs() { return typeof worldHoursMs === 'function' ? worldHoursMs(PROJECT_STEP_MIN / 60) : 0; }
const PROJECT_FILL_PASS_MS = 24000;   // one pass of that work, real ms
function projAnimate(ms, fn) {
      ms /= projBenchSpeed;
      return new Promise(res => {
        const ran = keloClock();
        const step = () => {
          const k = Math.min(1, ran() / ms);
          try { fn(k); } catch (e) { console.warn(e); }
          if (k >= 1) { res(); return; }
          if (typeof document === 'undefined' || document.hidden || typeof requestAnimationFrame !== 'function') setTimeout(step, 50); else requestAnimationFrame(step);
        };
        step();
      });
    }
// The piece's parts in the order they go on: from the bottom up, then left to right (each mesh, as its parent holds it)
function projectPartsInOrder(wip) {
      const parts = [], b = new THREE.Box3(), c = new THREE.Vector3(), key = new Map();
      wip.updateMatrixWorld(true);
      wip.traverse(o => { if (o.isMesh && !(o.userData && o.userData.isLabel)) parts.push(o); });
      parts.forEach(o => { b.setFromObject(o); key.set(o, [b.min.y, b.getCenter(c).x]); });
      return parts.sort((a, z) => (key.get(a)[0] - key.get(z)[0]) || (key.get(a)[1] - key.get(z)[1]));
    }
// The same parts in the order a builder working from one open side (its edge at frontZ) puts them in: a part goes
// in once every part under it that it stands over is in (lower down and overlapping it seen from above), and of
// those, the one farthest from the open side first, so nothing put in is in the way of reaching past it (a picnic
// table's tabletop before its front seat: the seat put in first had his hands 80 cm short of the far boards, live)
function projectPartsFarFirst(parts, frontZ) {
      const b = new THREE.Box3(), box = new Map();
      parts.forEach(o => { b.setFromObject(o); box.set(o, b.clone()); });
      const dir = parts.length && (box.get(parts[0]).min.z + box.get(parts[0]).max.z) / 2 < frontZ ? -1 : 1;
      const far = o => dir * ((box.get(o).min.z + box.get(o).max.z) / 2 - frontZ);
      const under = (a, o) => { const p = box.get(a), q = box.get(o); return p.min.y < q.min.y - 0.02 && p.min.x < q.max.x && p.max.x > q.min.x && p.min.z < q.max.z && p.max.z > q.min.z; };
      const left = parts.slice(), out = [];
      while (left.length) {
        const ready = left.filter(o => !left.some(a => a !== o && under(a, o)));
        const pick = (ready.length ? ready : left).reduce((a, o) => (far(o) > far(a) + 0.02 ? o : a));
        out.push(pick); left.splice(left.indexOf(pick), 1);
      }
      return out;
    }
// The materials out of his hands: long ones (planks) are laid down across in front of him (they stood on their end on the bench, and he sawed over his head).
// at: where he works on them; past: a side (world x) they must not reach over, the piece's own end. Gives where he works on them, and done(o) as they lie
async function projectStackDown(at, done, past = null) {
      const len = projectStackLong(), long = len > 0, o = typeof carriedObject !== 'undefined' ? carriedObject : null, ends = long && o.userData.hoH * o.scale.y > o.userData.hoW;   // (ends: a model that stands on its end by itself, turned as it is laid down)
      setCarriedObject(null, 0, { to: long && past !== null ? { ...at, x: Math.max(at.x, past + len / 2) } : at, flat: long, placed: g => { g.userData.projLies = long; g.userData.projLaid = ends; g.userData.projFoot = at.y; done(g); } });
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
    }
// (how long what he carries is, units, when that is long and thin; else 0)
function projectStackLong() {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null, u = o && typeof keloHandoffMeasure === 'function' ? keloHandoffMeasure(o) : null; if (!u) return 0;
      const h = u.hoH * o.scale.y, w = u.hoW, len = Math.max(h, w); return len > 1.3 && (h > 1.3 * w || typeof keloLongKind === 'function' && keloLongKind(o)) ? len : 0;
    }
// (how far along the bench a stack that long lies: its right end at most 0.3 past the bench's)
function projectStackX(top) { const len = projectStackLong(); return top.x + (len ? Math.max(0.1, Math.min(0.75, 1.9 - len / 2)) : 0.75); }
// (less of it: thinner, its foot where it lay)
function projectStackLess(stack, k) {
      const f = stack.userData.projLaid ? 'z' : 'y'; stack.scale[f] = k * (stack.userData.projY || (stack.userData.projY = stack.scale[f]));
      if (f === 'z') { const b = new THREE.Box3().setFromObject(stack); stack.position.y += stack.userData.projFoot - b.min.y; }
    }
// The materials stack used up: off the bench and freed
function projectStackGone(stack) {
      if (!stack) return;
      if (stack.parent) stack.parent.remove(stack);
      stack.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
// His saw, rule and sanding block (js/woodtools.js, real size): out of the pack on his back into his hands, and back into it when the step is done. (The card
// said "Sawing", "Measuring", "Sanding" and his hands went to and fro with nothing in them, BUG-689.) Gives null while the models are not there; else
// { out(kind, pose), pose(...), away() }: pose(t) lays the tool where it works, out and away take it from the pack there and back again
async function projectTools(reach) {
      if (typeof woodToolMake !== 'function' || typeof woodGlb !== 'function' || typeof keloGroup === 'undefined' || !keloGroup || typeof woodOwnPoint !== 'function') return null;
      try { const rec = woodGlb(WOOD_TOOL_FILE); if (!rec.scene) await Promise.race([rec.promise, new Promise(q => setTimeout(q, 5000))]); if (!rec.scene) return null; } catch (e) { return null; }
      const T = {}, A = new THREE.Vector3(), PACK = [-0.17, 1.0, -0.27], ROUND = [[-0.52, 0.95, -0.25], [-0.46, 1.0, 0.32]], B = [0, 1, 2].map(() => new THREE.Vector3()), pq = new THREE.Quaternion(), pp = new THREE.Vector3(); let on = null;
      // (one hand on its handle, the other on its second grip or, held, on the work)
      const hands = held => { const g = on.userData.grips; on.updateWorldMatrix(true, true); g.r.getWorldPosition(reach.l); if (g.l) g.l.getWorldPosition(reach.r); else if (held) reach.r.copy(held); woodToolGrips(on, reach); };
      const swing = async (pose, back, ms) => projAnimate(ms, q => {
        const k = back ? 1 - q : q, e = k * k * (3 - 2 * k), grow = Math.min(1, k / 0.3); const held = pose(); pp.copy(on.position); pq.copy(on.quaternion); woodToolAt(on, woodOwnPoint(...PACK, A), keloGroup.rotation.y - Math.PI / 2, -1.2);
        // (round his side, not through him: straight from his back to the work the rule went 14 cm through his head, the block 11 cm through his body)
        const [b0, b1, b2] = B, f = 1 - e; b0.copy(on.position); woodOwnPoint(...ROUND[0], b1); woodOwnPoint(...ROUND[1], b2);
        on.position.set(0, 0, 0).addScaledVector(b0, f * f * f).addScaledVector(b1, 3 * f * f * e).addScaledVector(b2, 3 * f * e * e).addScaledVector(pp, e * e * e); on.quaternion.slerp(pq, e); on.scale.setScalar(WOOD_U * Math.max(0.02, grow)); hands(held);
      });
      return {
        async out(kind, pose) { on = T[kind] || (T[kind] = woodToolMake(kind)); if (!on || !on.userData.grips.r) { on = null; return false; } on.userData.solidPass = 'in his hands'; scene.add(on); if (typeof keloHeldTool !== 'undefined') keloHeldTool.obj = on; await swing(pose, false, 900); return true; },
        work(pose) { hands(pose()); },
        async away(pose) { if (!on) return; await swing(pose, true, 800); this.gone(); },
        now: () => on,
        gone() { if (!on) return; if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj === on) keloHeldTool.obj = null; if (on.parent) on.parent.remove(on); on = null; delete reach.gl; delete reach.gr; delete reach.al; delete reach.ar; delete reach.nr; delete reach.nl; }
      };
    }
// One log of the heap on the bench before him, rolled out of it to the edge in the first moment (js/projects.js projectSawStack)
function projectLogBefore(at, stack = null) {
      const mats = []; if (stack) stack.traverse(o => { if (o.isMesh && !(o.userData && o.userData.isLabel)) mats.push(Array.isArray(o.material) ? o.material[0] : o.material); });   // (in the bark of the heap it comes from: its darkest)
      const dark = mats.filter(m => m && m.color).sort((a, b) => a.color.r + a.color.g - b.color.r - b.color.g)[0] || new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.95 }), bark = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.92, 14), dark);
      const g = new THREE.Group(), end = new THREE.MeshStandardMaterial({ color: 0xd2a76d, roughness: 0.8 }), y = keloGroup.rotation.y; bark.rotation.z = Math.PI / 2; g.add(bark);
      for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.006, 14), end); e.rotation.z = Math.PI / 2; e.position.x = k * 0.462; g.add(e); }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.rotation.y = y; g.userData.solidPass = 'under his saw'; woodOwnPoint(0, 0, 0.36, g.position); g.position.y = at.y + 0.1; g.userData.top = at.y + 0.2; scene.add(g);
      const to = g.position.clone(), from = new THREE.Vector3(at.x, at.y + 0.3, at.z); g.userData.heap = from; g.position.copy(from); projAnimate(700, k => { g.position.lerpVectors(from, to, k * (2 - k)); g.children.forEach(c => { c.rotation.x = -3 * (1 - k); }); }); return g;
    }
async function projectLogGone(g) { const a = g.position.clone(); await projAnimate(600, k => { g.position.lerpVectors(a, g.userData.heap, k); }); if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
const _prSaw = new THREE.Vector3(), _prHold = new THREE.Vector3();
// The boards (or his own logs) cut to length on the stack: a saw stroke back and forth under his hands
async function projectSawStack(p, stackAt, stackTop, fromLogs, hands, tools = null, stack = null) {
      state.moodTitle = fromLogs ? 'Sawing logs into rough boards' : 'Sawing the pieces to length';
      state.speechBubble = fromLogs ? 'Rip... rip... my own logs, turning into planks!' : 'Zzzt, zzzt, zzzt...';
      renderAllUI();
      // (his own logs lie in a heap as high as his head: the one he saws lies before it, on the bench's edge)
      const log = fromLogs && typeof keloGroup !== 'undefined' && keloGroup ? projectLogBefore(stackAt, stack) : null;
      const y0 = log ? log.userData.top : stackTop(), sawAt = w => () => { woodToolAt(tools.t, _wtP.copy(woodOwnPoint(-0.16, 0, 0.58 + 0.1 * w, _prSaw)).setY(y0 + 0.004), keloGroup.rotation.y - Math.PI / 2); return woodOwnPoint(0.1, 0, 0.34, _prHold).setY(y0 + 0.02); };
      if (tools && await tools.out('saw', () => { tools.t = tools.now(); return sawAt(0)(); })) {
        await projAnimate(fromLogs ? 7000 : 6500, k => tools.work(sawAt(Math.sin(k * Math.PI * (fromLogs ? 14 : 12)))));
        await tools.away(sawAt(0)); if (log) await projectLogGone(log); return;
      }
      if (log) await projectLogGone(log);
      await projAnimate(fromLogs ? 4400 : 2600, k => { const s = Math.sin(k * Math.PI * 12) * 0.12; hands(stackAt.x + s, stackTop() + 0.04, stackAt.z + 0.1, 0.14); });
    }
// Sawing on the stack, each part off the stack and into its place with both hands on it, then finishing it all over.
// True when done; false when the project was paused or dropped (the stack is gone, the piece left to the caller)
// stepTo(x): he steps along the bench's front to world x, facing it (none: he stays where he is)
// (opts.saw false: the parts were already sawn, at the bench, and carried over)
async function projectBenchWork(p, plan, wip, stack, stackAt, fromLogs, stepTo = null, opts = {}) {
      const stopped = () => p.status === 'paused' || p.status === 'abandoned';
      const reach = { l: new THREE.Vector3(), r: new THREE.Vector3() }, c = new THREE.Vector3(), b = new THREE.Box3();
      // (no target until his hands are first put on something, and none while he walks back empty-handed: the
      // hands were sent to the world's origin, 23 m off, and to the last part's place as he walked away)
      const tools = await projectTools(reach);
      let reachNow = null, reachOff = true;
      const reachFn = () => (reachOff ? null : reachNow ? reachNow() : reach);
      const hands = (x, y, z, half) => { reach.l.set(x - half, y, z); reach.r.set(x + half, y, z); reachOff = false; };
      // (on a part: each hand where the part is nearest that shoulder, at least 0.3 apart, as he takes a board)
      const sh = new THREE.Vector3(), handsOn = box => {
        box.getCenter(c);
        const half = Math.max(0.06, Math.min(0.2, (box.max.x - box.min.x) * 0.35));
        hands(c.x, box.max.y + 0.02, c.z, half);
        if (typeof keloLeftArm === 'undefined' || !keloLeftArm || !keloRightArm) return;
        // (a tall part, a bench's back, is held where it is nearest him, not over its top)
        // (from the piece's end, a part lying along x: each hand on its near end, the two apart across it)
        keloLeftArm.getWorldPosition(sh); const lx = sh.x, lz = sh.z; keloRightArm.getWorldPosition(sh);
        const sx = (lx + sh.x) / 2;
        // (only when he faces along it: a narrow board held in front of him, his middle a little past its side, was
        // taken for one from its end and back again as he walked, his hands 38 cm off it, live)
        const ry = keloGroup.rotation.y;
        if ((sx < box.min.x || sx > box.max.x) && Math.abs(Math.sin(ry)) > Math.abs(Math.cos(ry))) {
          const ex = sx < box.min.x ? box.min.x + 0.05 : box.max.x - 0.05, hz = Math.max(0.04, Math.min(0.2, (box.max.z - box.min.z) * 0.35)), cz = (box.min.z + box.max.z) / 2;
          const lLow = lz < sh.z;
          reach.l.set(ex, 0, cz + (lLow ? -hz : hz)); reach.r.set(ex, 0, cz + (lLow ? hz : -hz));
          [[reach.l, keloLeftArm], [reach.r, keloRightArm]].forEach(([q, arm]) => { arm.getWorldPosition(sh); q.y = Math.max(box.min.y, Math.min(box.max.y + 0.02, sh.y - 0.25)); });
          return;
        }
        [[reach.l, keloLeftArm], [reach.r, keloRightArm]].forEach(([q, arm]) => { arm.getWorldPosition(sh); q.z = Math.max(box.min.z, Math.min(box.max.z, sh.z)); q.x = Math.max(box.min.x, Math.min(box.max.x, q.x)); q.y = Math.max(box.min.y, Math.min(box.max.y + 0.02, sh.y - 0.25)); });
      };
      let atX = null, atSide = null, atZ = null;
      // (z: where the work is; a stepTo with sideFor(z) works a far part from the piece's other side)
      // (no z, the passes along the piece: from its open side again)
      const near = async (x, z, box = null) => {
        const side = stepTo && stepTo.sideFor ? (Number.isFinite(z) ? stepTo.sideFor(z, box) : 'front') : atSide;
        if (stepTo && (atX === null || Math.abs(x - atX) > 0.3 || side !== atSide || (side !== 'front' && Number.isFinite(z) && !(Math.abs(z - atZ) <= 0.3)))) { await stepTo(x, side, z, box); atX = x; atSide = side; atZ = z; }
      };
      // A stack on the floor (in the hangar bay): he squats and leans in to take a part off it, his hands on it, and
      // stands up as it rises (standing, his hands stopped 1 m short of a part 0.29 u off the floor, live). How deep:
      // as far as his shoulder must come down for his arm to reach it, leaning in, at most 0.8 of his leg.
      const LEAN = 0.7;
      const squatFor = y => {
        if (typeof indoorTrip === 'undefined' || !indoorTrip.active || !indoorTrip.pos || typeof KELO_SHOULDER === 'undefined') return 0;
        const arm = KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM, torso = KELO_SHOULDER.y - KELO_HIP_Y;
        const need = KELO_SHOULDER.y - torso * (1 - Math.cos(LEAN)) - (y - indoorTrip.pos.y) - arm * 0.9;
        // (down to 0.8 of his leg, as deep as keloSquat bends, and leaning in 0.7 rad: at 0.7 and 0.55 his hands stopped 23 cm over a part on a stack on the floor, live)
        return need > 0 ? Math.min(0.8 * (KELO_THIGH + KELO_SHIN), need) : 0;
      };
      let squat = 0;
      const squatPose = () => { if (typeof keloSquat === 'function') keloSquat(indoorTrip.crouch); if (typeof keloBody !== 'undefined' && keloBody) keloBody.rotation.x = squat > 0 ? LEAN * Math.min(1, indoorTrip.crouch / squat) : 0; };
      const squatTo = d => { if (typeof indoorTrip === 'undefined' || !indoorTrip.active) return; indoorTrip.crouchTarget = d; indoorTrip.pose = d > 0 || indoorTrip.crouch > 0.01 ? squatPose : null; };
      const say = (title, line) => { state.moodTitle = title; state.speechBubble = line; renderAllUI(); };
      const stackTop = () => { if (stack && stack.parent) { b.setFromObject(stack); return b.isEmpty() ? stackAt.y : b.max.y; } return stackAt.y; };
      const parts = stepTo && Number.isFinite(stepTo.frontZ) ? projectPartsFarFirst(projectPartsInOrder(wip), stepTo.frontZ) : projectPartsInOrder(wip);
      const t0 = performance.now(), spent = () => (performance.now() - t0) * projBenchSpeed;
      const home = parts.map(o => o.position.clone());
      parts.forEach(o => { o.visible = false; o.userData.projPlaced = false; });
      if (typeof setKeloReach === 'function') setKeloReach(reachFn, 600000);
      try {
        // the boards (or his own logs) cut to length on the stack: a saw stroke back and forth under his hands
        if (opts.saw !== false) {
          await near(stackAt.x);
          await projectSawStack(p, stackAt, stackTop, fromLogs, (x, y, z, h) => hands(x, y, z, h), tools && { ...tools, out: async (...a) => { reachOff = false; return tools.out(...a); } }, stack);
          if (stopped()) return false;
          if (opts.sawOnly) return true;
        }
        // each part taken off the stack and set in its place
        say('Putting it together', plan.welded ? 'Tack, tack... it holds!' : 'Tap, tap... it holds!');
        state.proceduralMotion = { ...(state.proceduralMotion || {}), sparkBurst: Boolean(plan.welded) };
        const per = Math.max(300, Math.min(800, 12000 / Math.max(1, parts.length)));
        const from = new THREE.Vector3(), to = new THREE.Vector3(), held = new THREE.Vector3(), off = new THREE.Vector3(), w = new THREE.Vector3();
        // (the part's place for this frame, run as his IK reads where his hands go: placed after it, they lagged it)
        let pose = null;
        reachNow = () => { if (pose) pose(); return reach; };
        for (let i = 0; i < parts.length; i++) {
          const o = parts[i];
          // where it goes, and its middle relative to its origin (to hold it by its middle)
          o.position.copy(home[i]); o.parent.updateMatrixWorld(true); b.setFromObject(o);
          const placeX = (b.min.x + b.max.x) / 2, placeZ = (b.min.z + b.max.z) / 2, placeBox = b.clone();
          b.getCenter(off).sub(o.getWorldPosition(w));
          // off the stack: he stands at it (his hands down on the way)
          reachOff = true;
          await near(stackAt.x);
          if (stopped()) return false;
          from.set(stackAt.x, stackTop() + 0.05, stackAt.z).sub(off);
          to.copy(home[i]);
          o.parent.updateMatrixWorld(true);
          const at = v => { w.copy(v); o.parent.worldToLocal(w); o.position.copy(w); o.parent.updateMatrixWorld(true); b.setFromObject(o); handsOn(b); };
          // (down to it, his hands on it where it lies, before it moves)
          squat = squatFor(stackTop());
          if (squat > 0) {
            o.visible = true;
            pose = () => at(from);
            squatTo(squat);
            await projAnimate(600, () => {});
          }
          // (held in front of his chest while he walks it over, 0.45 in front, 1.1 up)
          const chest = v => { const f = keloGroup.rotation.y; return v.set(keloGroup.position.x + Math.sin(f) * 0.45, keloGroup.position.y + 1.1, keloGroup.position.z + Math.cos(f) * 0.45).sub(off); };
          // (the stack goes down as the parts come off it)
          if (stack) projectStackLess(stack, Math.max(0.15, 1 - (i + 1) / parts.length));
          o.visible = true;
          // (placeZ, placeBox: where it goes, taken before b follows the part onto the stack)
          const far = stepTo && (Math.abs(placeX - stackAt.x) > 0.3 || (stepTo.sideFor && stepTo.sideFor(placeZ, placeBox) !== atSide));
          if (far) {
            let k = 0;
            pose = () => { const e = k * k * (3 - 2 * k); at(chest(held).sub(from).multiplyScalar(e).add(from)); if (squat > 0) indoorTrip.crouchTarget = squat * (1 - e); };
            await projAnimate(Math.max(per * 0.6, squat > 0 ? 700 : 0), q => { k = q; pose(); });
            if (squat > 0) { squat = 0; squatTo(0); }
            pose = () => at(chest(held));
            if (typeof setKeloReach === 'function') setKeloReach(reachFn, 600000, { held: true });
            await near(placeX, placeZ, placeBox);
            if (typeof setKeloReach === 'function') setKeloReach(reachFn, 600000);
            chest(from);
          }
          // into its place
          let k = 0;
          const start = from.clone();
          o.parent.localToWorld(to.copy(home[i]));
          // (a part that goes in low, a picnic table's feet on the floor: he squats and leans in as it goes down,
          // from the squat he took it off the stack in or from standing; standing, his hands stayed 80 cm over it, live)
          const s0 = squat, s1 = squatFor((placeBox.min.y + placeBox.max.y) / 2);
          if (s1 > 0) { squat = Math.max(s0, s1); if (!(s0 > 0)) squatTo(0.001); }
          pose = () => { const e = k * k * (3 - 2 * k); at(w.copy(start).lerp(to, e)); if (squat > 0) indoorTrip.crouchTarget = s0 * (1 - e) + s1 * e; };
          await projAnimate(Math.max(per, squat > 0 ? 700 : 0), q => { k = q; pose(); });
          // (down there: held a moment, his hands on it, until the squat has caught up with it)
          if (s1 > 0) await projAnimate(400, () => pose());
          if (squat > 0) { squat = 0; squatTo(0); }
          pose = null;
          o.position.copy(home[i]);
          o.userData.projPlaced = true;
          if (stopped()) return false;
        }
        reachNow = null;
        state.proceduralMotion = { ...(state.proceduralMotion || {}), sparkBurst: false };
        projectStackGone(stack); stack = null;
        // finishing: both hands over the whole piece, end to end
        say('Finishing it off', 'Smooth edges, square corners.');
        b.setFromObject(wip);
        const mid = (b.min.x + b.max.x) / 2;
        // (his hands off the last part while he steps to the middle: kept on it, they trailed 1.4-1.7 m behind, live)
        reachOff = true;
        await near(mid);
        // (what he reaches from where he stands: 0.3 each way)
        // (over its surface nearest him: the height there found by looking down onto the piece)
        // (the side he stands on: the bench's front is its +z side, a piece in the hangar bay is worked from -z)
        // (a stepTo that says where its open side is, stepTo.frontZ, is believed over where he is drawn this frame:
        // back from the piece's end, the far side was taken for his, 137 cm off live)
        const nearMax = stepTo && Number.isFinite(stepTo.frontZ) ? stepTo.frontZ > (b.min.z + b.max.z) / 2
          : typeof keloGroup === 'undefined' || !keloGroup || keloGroup.position.z > (b.min.z + b.max.z) / 2;
        const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), surf = (x, z) => { ray.set(c.set(x, b.max.y + 1, z), down); const h = ray.intersectObject(wip, true)[0]; return h ? h.point.y : b.max.y; };
        // (his hands along the near side, on a surface that is there along the piece: 0.15 in from its edge was past a
        // picnic table's seat, onto a leg's foot on the floor, 63 cm under his hand, live; in from there, 5 cm at a
        // time, until it is the same height along it, up to 0.6)
        const w0 = Math.max(b.min.x, mid - 0.3), w1 = Math.min(b.max.x, mid + 0.3), zIn = d => (nearMax ? Math.max(b.min.z, b.max.z - d) : Math.min(b.max.z, b.min.z + d));
        let zc = zIn(0.15);
        // (nothing there along all of it, a slim post with a house at its end: down its middle)
        { const z = (b.min.z + b.max.z) / 2, on = q => [b.min.x + 0.1, mid, b.max.x - 0.1].every(x => { ray.set(c.set(x, b.max.y + 1, q), down); return ray.intersectObject(wip, true).length > 0; }); if (!on(zc) && on(z)) zc = z; }
        for (let d = 0.15; d <= 0.6 + 1e-6; d += 0.05) {
          // (a ray that hits nothing is no surface: run 5 took the air past the seat's edge for one)
          const z = zIn(d), ys = [b.min.x + 0.1, mid, b.max.x - 0.1].map(x => { ray.set(c.set(x, b.max.y + 1, z), down); const h = ray.intersectObject(wip, true)[0]; return h ? h.point.y : NaN; });
          if (ys.every(Number.isFinite) && Math.max(...ys) - Math.min(...ys) < 0.05 && ys[0] > b.min.y + 0.25) { zc = z; break; }
        }
        // (a low surface, a picnic seat half a metre up: he squats and leans in to it, as for the stack, and
        // stands to step along; standing, his hands stayed 22-36 cm over it, live)
        const sLow = squatFor(surf(mid, zc));
        const crouchIn = () => { if (sLow > 0) { squat = sLow; squatTo(sLow); } }, standUp = () => { if (squat > 0) { squat = 0; squatTo(0); } };
        crouchIn();
        await projAnimate(2600, k => { const u = 0.5 + 0.5 * Math.sin(k * Math.PI * 4), x = w0 + (w1 - w0) * u; hands(x, 0, zc, 0.1); reach.l.y = surf(reach.l.x, zc) + 0.02; reach.r.y = surf(reach.r.x, zc) + 0.02; });
        // the rest of the step's time: pass after pass over the piece, end to end, a stand at a time (he steps along
        // it), his hands on its near side
        const want = (opts.stepMs !== undefined ? opts.stepMs : projectStepMs());
        const xs = [];
        // (where he can step along it; else from where he stands)
        if (stepTo) for (let x = b.min.x + 0.3; x <= b.max.x - 0.3 + 1e-6; x += 0.6) xs.push(x);
        if (!xs.length) xs.push(mid);
        const passes = [
          ['Measuring and squaring it', 'Tape corner to corner, both ways: the diagonals match.', (x, k) => { hands(x - 0.12 + 0.24 * (0.5 - 0.5 * Math.cos(k * Math.PI * 2)), 0, zc, 0.12); return 0; }],
          ['Sanding it smooth', 'With the grain, every face, edges eased.', (x, k) => { hands(x + 0.15 * Math.sin(k * Math.PI * 6), 0, zc, 0.1); return 0; }],
          ['Checking every joint', 'Each joint pressed: tight, no gaps, no wobble.', (x, k) => { hands(x, 0, zc, 0.18); return -0.01 * Math.abs(Math.sin(k * Math.PI * 8)); }]
        ];
        let n = 0;
        while (spent() < want - 500 && !stopped() && n < 200) {
          const [title, line, move] = passes[n % passes.length];
          say(title, n < passes.length ? line : `${title}, pass ${Math.floor(n / passes.length) + 1}.`);
          const passMs = Math.max(1500, Math.min(PROJECT_FILL_PASS_MS, want - spent())), each = passMs / xs.length;
          const order = n % 2 ? xs.slice().reverse() : xs, kind = tools && ['rule', 'block', null][n % passes.length];
          // (the rule laid along the piece and moved on, both hands on it; the block to and fro with the grain, his other hand on the piece)
          const toolAt = (x, k) => () => {
            const f = keloGroup.rotation.y, c = Math.cos(f), u = kind === 'rule' ? 0.16 * (0.5 - 0.5 * Math.cos(k * Math.PI * 2)) : 0.15 * Math.sin(k * Math.PI * 2 * Math.max(3, Math.round(each / 1500))), tx = Math.max(b.min.x, Math.min(b.max.x, x + u)); woodToolAt(tools.now(), _prSaw.set(tx, surf(tx, zc) + 0.004, zc), Math.abs(c) > 0.7 ? f : 0);
            if (kind === 'rule') return null; const hx = Math.max(b.min.x, Math.min(b.max.x, x + (c < 0 ? -0.36 : 0.36))); return _prHold.set(hx, surf(hx, zc) + 0.004, zc);
          };
          for (const x of order) {
            if (stopped()) return false;
            // (his hands come off the piece while he steps along it)
            reachOff = true;
            if (stepTo && atX !== null && Math.abs(x - atX) > 0.3) standUp();
            await near(x);
            crouchIn();
            reachOff = false;
            if (kind && await tools.out(kind, toolAt(x, 0))) { await projAnimate(Math.max(1200, each - 1700), k => tools.work(toolAt(x, k))); await tools.away(toolAt(x, 1)); continue; }
            await projAnimate(each, k => { const dy = move(x, k); reach.l.y = surf(reach.l.x, zc) + 0.02 + dy; reach.r.y = surf(reach.r.x, zc) + 0.02 + dy; });
          }
          n++;
        }
        return !stopped();
      } finally {
        if (typeof clearKeloReach === 'function') clearKeloReach(reachFn);
        if (tools) tools.gone();
        if (squat > 0 || (typeof indoorTrip !== 'undefined' && indoorTrip.pose === squatPose)) { squat = 0; squatTo(0); }
        parts.forEach((o, i) => { o.position.copy(home[i]); o.visible = true; });
        if (!opts.sawOnly) projectStackGone(stack);
        state.proceduralMotion = { ...(state.proceduralMotion || {}), sparkBurst: false };
      }
    }

// --- Heavy pieces out on the forklift ------------------------------------------------------------------
// A picnic table, a doghouse, a kayak rack or a treehouse section (plan.heavyKg) is too heavy for him to lift
// (standing rule: heavy things go by forklift, never by hand). It is put together on the floor of the hangar's
// parking bay 1, where the forklift can get at it from three sides (his bench in the wing has machines 1.7 units
// in front of it), and the forklift takes it from there: forks slid in under it, lifted, driven out to its spot
// and set down. A piece built but not yet out (the run stopped) waits where it is for the next try.
const projectWaitingOut = {};
// A tall slim piece (a birdhouse on its post, 1.75 m) is made lying along the bench, not standing on it: its roof was 2.65 m up and he sanded the air under it.
// Its middle stays over the spot it was put on, its foot to his right
const PROJECT_LIES = 1.3;   // (units: taller than this over the bench and more than twice as tall as it is wide)
function projectLayOnBench(wip) {
      const y = wip.position.y, b = new THREE.Box3().setFromObject(wip), h = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
      if (!(h >= PROJECT_LIES) || h < 2 * w) return false;
      wip.rotation.z = Math.PI / 2; wip.updateMatrixWorld(true);
      const l = new THREE.Box3().setFromObject(wip), to = k => (b.min[k] + b.max[k] - l.min[k] - l.max[k]) / 2; wip.position.x += to('x'); wip.position.z += to('z'); wip.position.y += y - l.min.y; projectRestOn(wip, y); return true;
    }
// Lying on its widest end alone, a birdhouse on its post hung level over the bench, 30 cm in the air: it leans until its thin end lies on the bench too
function projectRestOn(wip, y) {
      wip.updateMatrixWorld(true); const P = [], v = new THREE.Vector3(), o = wip.position;
      wip.traverse(m => { const a = m.isMesh && !(m.userData && m.userData.isLabel) && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); P.push([v.x - o.x, v.y - o.y]); } });
      if (!P.length) return; const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), third = (x1 - x0) / 3;
      const low = (a, f) => { const c = Math.cos(a), s = Math.sin(a); let m = Infinity; for (const p of P) if (!f || f(p)) m = Math.min(m, p[0] * s + p[1] * c); return m; }, L = p => p[0] < x0 + third, R = p => p[0] > x1 - third, d = low(0, R) - low(0, L);
      if (Math.abs(d) < 0.03) return; const dir = d > 0 ? -1 : 1, up = d > 0 ? R : L; let a = 0, b = 0.45;   // (the end that is up comes down)
      if (low(dir * b, up) > low(dir * b) + 1e-4) return; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (low(dir * m, up) > low(dir * m) + 1e-4) a = m; else b = m; }
      wip.rotation.z += dir * b; wip.position.y = y - low(dir * b); wip.updateMatrixWorld(true);
    }
// Where the forks go in under a piece standing on its floor, the forks heading along f ({ x, z }, unit; the
// truck square to the world's axes): the height (world y of the forks' underside) at which both tines slide
// through without touching it and have a member of it close above them to lift it by, and the truck's
// sideways shift (along the forks' side) that finds one. null when there is no such height.
// (the forks as js/forklift.js models them, FL_TINE and FL_SIZE, world units: tines 0.375 each side of the middle as they
// stand (set by hand anywhere from 0.15 to 0.585 along the carriage's bar); back and front: from the load's middle to the
// fork face and to the tips)
function projectForks() {
      const T = FL_TINE, k = FORKLIFT_SCALE;
      return { side: T.side * k, sides: [0.375, 0.3, 0.28, 0.45, 0.2, 0.585], half: T.w / 2 * k, thick: (T.top - T.bottom) * k, back: FL_SIZE.load - FL_SIZE.bodyFront, front: FL_SIZE.forkTip - FL_SIZE.load, lift: 0.12 };
    }
function projectForkFit(wip, f, floorY) {
      const boxes = [];
      wip.updateMatrixWorld(true);
      wip.traverse(o => { if (o.isMesh && o.visible !== false && !(o.userData && o.userData.isLabel)) { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) boxes.push(b); } });
      if (!boxes.length) return null;
      const all = new THREE.Box3().setFromObject(wip), c = all.getCenter(new THREE.Vector3());
      const sx = -f.z, sz = f.x, F = projectForks();
      // (a tine's footprint, world x/z box, for the middle of the load at c shifted by sh along the side)
      const tine = (o, sh) => {
        const mx = c.x + sx * (o + sh), mz = c.z + sz * (o + sh);
        const xs = [mx - f.x * F.back + sx * F.half, mx - f.x * F.back - sx * F.half, mx + f.x * F.front + sx * F.half, mx + f.x * F.front - sx * F.half];
        const zs = [mz - f.z * F.back + sz * F.half, mz - f.z * F.back - sz * F.half, mz + f.z * F.front + sz * F.half, mz + f.z * F.front - sz * F.half];
        return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
      };
      const over = (b, t) => b.max.x > t.x0 && b.min.x < t.x1 && b.max.z > t.z0 && b.min.z < t.z1;
      let best = null;
      for (const side of F.sides) for (const sh of [0, -0.2, 0.2, -0.4, 0.4]) {
        // (its middle between the tines, 0.1 inside each: it does not tip off one side)
        if (best || Math.abs(sh) > side - 0.1) continue;
        const ts = [tine(-side, sh), tine(side, sh)];
        for (let y = floorY + 0.01; y < floorY + 1.2; y += 0.01) {
          const top = y + F.thick;
          if (boxes.some(b => b.min.y < top && b.max.y > y && ts.some(t => over(b, t)))) continue;
          // (a member right above each tine: what it lifts the piece by)
          const gaps = ts.map(t => Math.min(...boxes.filter(b => over(b, t) && b.min.y >= top - 1e-6).map(b => b.min.y - top), Infinity));
          if (gaps.every(g => g <= F.lift)) { best = { y, shift: sh, side, gap: Math.max(...gaps), c: { x: c.x, z: c.z } }; break; }
        }
      }
      return best;
    }
// The forks' underside in world y for a mast height h (the carriage's own model units), read off the model
function projectForkY(v, h) {
      const m = vehicleMeshes[v.id], car = m && m.userData.carriage;
      if (!car) return null;
      const h0 = car.position.y;
      car.position.y = h; m.updateMatrixWorld(true);
      const y = car.localToWorld(new THREE.Vector3(0.6, FL_TINE.bottom, 0.25)).y;
      car.position.y = h0; m.updateMatrixWorld(true);
      return y;
    }
function projectMastFor(v, y) {
      const y0 = projectForkY(v, 0), y1 = projectForkY(v, 1);
      return y0 === null || Math.abs(y1 - y0) < 1e-6 ? 0 : (y - y0) / (y1 - y0);
    }
// The forks slid along the carriage's bar to `side` (world units each side of the middle), by hand: he walks to the
// front of the forks, his hands on each tine as it slides, and back to the seat's side
// (false: he could not get to the fork tips, or back to the cab: nothing is lifted then)
async function projectSetForks(v, side, ry) {
      const m = vehicleMeshes[v.id], car = m && m.userData.carriage, tines = car && car.userData.tines;
      if (!tines || tines.length !== 2) return true;
      const want = side / FORKLIFT_SCALE, now = Math.abs(tines[1].position.z);
      if (Math.abs(want - now) < 0.01) return true;
      const f = flFwd(ry);
      state.moodTitle = want > now ? 'Sliding the forks wider' : 'Sliding the forks closer';
      state.speechBubble = 'Forks to the width of the load, then a tug on each to check the pin is down.';
      renderAllUI();
      if (!(await walkThere({ x: v.x + f.x * (FL_SIZE.forkTip + 0.6), z: v.z + f.z * (FL_SIZE.forkTip + 0.6) }, 'the fork tips'))) return false;
      const reach = { l: new THREE.Vector3(), r: new THREE.Vector3() }, fn = () => reach;
      const tip = t => t.localToWorld(new THREE.Vector3(FL_TINE.tip - 0.05, FL_TINE.top, 0));
      if (typeof setKeloReach === 'function') setKeloReach(fn, 600000);
      try {
        for (const t of tines) {
          const z0 = t.position.z, z1 = Math.sign(z0 || 1) * want;
          await projAnimate(1400, k => { t.position.z = z0 + (z1 - z0) * k * k * (3 - 2 * k); m.updateMatrixWorld(true); const p = tip(t); reach.l.copy(p); reach.r.copy(p); reach.l.y += 0.02; });
        }
      } finally { if (typeof clearKeloReach === 'function') clearKeloReach(fn); }
      const b = boardingSpot(v);
      return walkThere(b, "the forklift's step");
    }
// Back in the seat of the truck beside him (along the climb, js/vehicles.js), or out of it
async function projectSeat(v) {
      if (typeof vehClimbStart === 'function') { vehClimbStart(v, 'in', state.botPos, { x: v.x, z: v.z }); if (typeof vehWaitClimb === 'function') await vehWaitClimb(); }
      state.riding = v.id; state.ridingMode = 'land'; state.ridingSpeed = 0.5;
      state.botPos = { x: v.x, z: v.z }; state.botRotY = (v.rotY || 0) + Math.PI / 2;
    }
async function projectUnseat(v) {
      state.riding = null; state.ridingMode = null; state.ridingSpeed = 1;
      if (typeof vehClimbOut === 'function') await vehClimbOut(v);
      state.targetPos = { ...state.botPos };
    }
// The truck's place for the load's middle at c, heading ry (flFwd), shifted sh along its side
// Where a forklifted piece goes: open, level ground within 20 u of `from` (the bay's door outside, which the loaded
// truck drives out through first: { x, z, via }), with a straight run there clear by `clear` u of everything and a
// little room round it. A random spot across the valley had the loaded truck give up turning in a gap west of the
// Workshop yard ('no-room-to-turn', live), and the yard itself is off-limits. None found: buildSpot's
function projectForkliftSpots(plan, from, clear = 1.8) {
      const r = (plan && plan.r) || 1.2, found = [];
      const taken = (x, z) => state.projects.some(q => q.status === 'built' && Number.isFinite(q.x) && Math.hypot(q.x - x, q.z - z) < r + 1.5);
      const probe = typeof obstacleProbe === 'function' ? obstacleProbe : (o, x, z) => ({ d: Math.hypot(o.x - x, o.z - z) - (o.r || 0) });
      const blocked = (x, z, c) => worldObstacles.some(o => probe(o, x, z).d < c);
      const lim = typeof WORLD_MIN_X !== 'undefined' ? [WORLD_MIN_X + 3, WORLD_MAX_X - 3, WORLD_VALLEY_MIN_Z + 3, 8.8] : [-Infinity, Infinity, -Infinity, 8.8];
      for (let gx = -20; gx <= 20 && from; gx += 0.5) for (let gz = -20; gz <= 20; gz += 0.5) {
        const x = Math.round((from.x + gx) * 10) / 10, z = Math.round((from.z + gz) * 10) / 10, d = Math.hypot(gx, gz);
        if (d < 3 || d > 20 || x < lim[0] || x > lim[1] || z < lim[2] || z > lim[3]) continue;
        if ((typeof offLimits === 'function' && offLimits(x, z, r + 1)) || taken(x, z) || blocked(x, z, r + 2.6)) continue;
        if (typeof getAnalyticalGroundHeight === 'function') {
          const slope = Math.abs(getAnalyticalGroundHeight(x + 1, z) - getAnalyticalGroundHeight(x - 1, z)) + Math.abs(getAnalyticalGroundHeight(x, z + 1) - getAnalyticalGroundHeight(x, z - 1));
          if (slope > 0.8) continue;
        }
        let ok = true;
        for (let t = 0.5; t < d && ok; t += 0.5) ok = !blocked(from.x + gx * t / d, from.z + gz * t / d, clear);
        if (ok) found.push({ x, z, d });
      }
      return found.sort((a, b) => a.d - b.d);
    }
function projectForkliftSpot(plan, from, clear = 1.8) {
      const found = projectForkliftSpots(plan, from, clear);
      if (!found.length) return buildSpot(plan);
      // (one of the nearer ones)
      const sp = found[Math.floor(Math.random() * Math.min(6, found.length))];
      return { x: sp.x, z: sp.z, via: { x: from.x, z: from.z } };
    }
// The forklift stands somewhere out there with the load and has no room to turn for the spot it was going to: the nearest free one that lies ahead of it
// (the picnic table was given up 4 u from its spot, in two of six plays: three times the same turn, BUG-745)
function projectForkliftSpotAhead(plan, v) {
      const f = flFwd(v.rotY || 0), off = q => Math.abs(Math.atan2(f.x * (q.z - v.z) - f.z * (q.x - v.x), f.x * (q.x - v.x) + f.z * (q.z - v.z)));
      let best = null, cost = Infinity;
      for (const q of projectForkliftSpots(plan, { x: v.x, z: v.z })) { const a = off(q), c = q.d + a * 12; if (q.d > FL_SIZE.load + 1 && a < 0.7 && c < cost) { cost = c; best = q; } }
      return best && { x: best.x, z: best.z };
    }
function projectTruckAt(c, ry, back = 0, sh = 0) {
      const f = flFwd(ry);
      return { x: c.x - f.x * (FL_SIZE.load + back) - f.z * sh, z: c.z - f.z * (FL_SIZE.load + back) + f.x * sh };
    }
// The load on the forks (`load`: a piece, or a pallet with something on it) carried to `to` ({ x, z, via }: its
// middle there; via, a point it drives out through first), set down standing on the ground and backed off from.
// Kelo drives (driveVehicle). True once it stands there; false when the drive failed or stopped() (the load stays
// on the forks). Used by projectForkliftOut and for a pallet brought out of the Workshop (js/forklift.js
// forkliftPalletPickPlan, then this, at projectForkliftSpot)
async function projectForkliftCarryTo(v, load, to, name, stopped = () => false, plan = null) {
      const wip = load;
      const say = (t, line) => { state.moodTitle = t.slice(0, 80); if (line) state.speechBubble = line; renderAllUI(); };
      // 3. out to its spot, the load's middle over it, coming in the way it drives there (a fixed heading had it
      // give up turning 23 u short, 'no-room-to-turn'); still no room to line up: driven there unposed, and set
      // down the way it stands (the placed piece keeps that turn)
      say(`Carrying the ${name} out on the forklift`, `Slow and low with the ${name} on the forks.`);
      // (out through the bay's door first when there is one: to.via)
      const o1 = to.via || v, ry1 = Math.atan2(-(to.z - o1.z), to.x - o1.x), drop = projectTruckAt(to, ry1, 0, 0);
      let got = await driveVehicle(v, drop, `Carrying the ${name} on the forklift`, to.via ? { rotY: ry1, via: to.via } : { rotY: ry1 });
      if (got === false && !stopped()) got = await driveVehicle(v, drop, `Carrying the ${name} on the forklift`);
      // (plan: what it is may stand on any free spot, a treehouse's sections may not)
      for (let i = 0; i < 3 && got === false && plan && !stopped() && !v.broken; i++) {
        const on = (i === 0 && projectForkliftSpotAhead(plan, v)) || buildSpot(plan);
        state.speechBubble = `No room to turn there with the ${name} on the forks. I'll take it to another spot.`;
        got = await driveVehicle(v, projectTruckAt(on, Math.atan2(-(on.z - v.z), on.x - v.x), 0, 0), `Carrying the ${name} on the forklift`);
        if (typeof maintNote === 'function') maintNote('forklift-other-spot', { to: [on.x, on.z], got });
      }
      if (got === false || stopped()) return false;
      const ry2 = Number.isFinite(v.rotY) ? v.rotY : ry1, f2 = flFwd(ry2);
      await projectSeat(v);
      try {
        // 4. down until it stands on the ground, the forks on down out of it, back off
        say(`Setting the ${name} down`);
        const m = vehicleMeshes[v.id], car = m.userData.carriage, h0 = car.position.y;
        const b = new THREE.Box3().setFromObject(wip), g = getIslandGroundHeight((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2);
        // (the forks lowered by the height of its underside over the ground: it stands on its feet)
        // (level first, then down: until the mast is there, js/forklift.js flMastTo, so it does not drop the last of it)
        const rest = () => new THREE.Box3().setFromObject(wip).min.y - g;
        await flMastTo(v, () => ({ h: h0, t: flLevelTilt(v) }), 500);
        for (let i = 0; i < 2; i++) { const h1 = Math.max(-0.03, m.userData.carriage.position.y - rest() / FORKLIFT_SCALE); await flMastTo(v, () => ({ h: h1, t: flLevelTilt(v) }), 400); }
        scene.attach(wip);
        wip.position.y += g - new THREE.Box3().setFromObject(wip).min.y;
        await flMastTo(v, () => ({ h: 0, t: flLevelTilt(v) }), 600);
        const back = { x: v.x - f2.x * 2.5, z: v.z - f2.z * 2.5 };
        await tripReverse(v, back, 0.6);
      } finally {
        await projectUnseat(v);
      }
      return true;
    }

// Forks under the piece where it stands, lift it, out to `to` ({ x, z, ry }: the load's middle there and the
// heading), set it down on the ground, back off, and the forklift home to its charger. True once it stands there
async function projectForkliftOut(p, plan, wip, to) {
      const v = typeof theForklift === 'function' ? theForklift() : null;
      if (!v || typeof driveVehicle !== 'function' || !vehicleMeshes[v.id]) return false;
      if (typeof forkliftBusy !== 'undefined' && forkliftBusy) return false;
      const name = plan.name.toLowerCase(), stopped = () => p.status === 'paused' || p.status === 'abandoned';
      const say = (t, line) => { state.moodTitle = t.slice(0, 80); if (line) state.speechBubble = line; renderAllUI(); };
      forkliftBusy = true;
      try {
        v.plugged = false;
        if (typeof forkliftChargerShow === 'function') forkliftChargerShow(v);
        const box = new THREE.Box3().setFromObject(wip), floorY = box.min.y;
        const ry0 = Number.isFinite(wip.userData.forkRy) ? wip.userData.forkRy : -Math.PI / 2, f0 = flFwd(ry0);
        const fit = projectForkFit(wip, { x: f0.x, z: f0.z }, floorY);
        if (!fit) { say(`The forklift can't get under the ${name}`, `There's nothing on the ${name} the forks can lift it by.`); return false; }
        // 1. to the piece, square to it, 2.5 units short
        say(`Driving the forklift to the ${name}`, `Beacon on. The ${name} is about ${plan.heavyKg} kg: forks, not arms.`);
        const near = projectTruckAt(fit.c, ry0, 2.5, fit.shift), at = projectTruckAt(fit.c, ry0, 0, fit.shift);
        // (there but not square to it, live 1.9 u off and 70 degrees out: the manoeuvre again from where it stands)
        const lined = () => Math.hypot(v.x - near.x, v.z - near.z) <= 0.6 && Math.abs(Math.atan2(Math.sin((v.rotY || 0) - ry0), Math.cos((v.rotY || 0) - ry0))) <= 0.2;
        for (let i = 0; i < 3 && !lined(); i++) {
          if ((await driveVehicle(v, near, `Driving the forklift to the ${name}`, { rotY: ry0 })) === false && i === 0) return false;
          if (stopped()) return false;
        }
        if (!lined()) {
          say(`Couldn't line the forklift up`, `I couldn't line the forklift up with the ${name}. It waits in the bay for now.`); return false;
        }
        // (the forks set to the load's width by hand, at the fork tips, if they are not already)
        if (!(await projectSetForks(v, fit.side, ry0)) || stopped()) return false;
        await projectSeat(v);
        const hIn = projectMastFor(v, fit.y);
        try {
          // 2. forks up to the gap under it, in, lift it a few centimetres, back out with it
          say(`Forks under the ${name}`);
          await flMastTo(v, () => ({ h: hIn, t: flLevelTilt(v) }), 900);
          await tripReverse(v, at, 0.6);
          // (to the member above the tines, then on up 0.15: it is carried with its underside that far off the floor)
          const hUp = projectMastFor(v, fit.y + fit.gap + 0.15);
          const m = vehicleMeshes[v.id];
          // (taken where the forks reach the member above them, then on up with it)
          const hOn = projectMastFor(v, fit.y + fit.gap);
          await flMastTo(v, () => ({ h: hOn, t: flLevelTilt(v) }), 300);
          if (m.userData.load) m.userData.load.attach(wip);
          await flMastTo(v, () => ({ h: hUp, t: 0.08 }), 900);
          say(`Backing out with the ${name}`);
          await tripReverse(v, near, 0.6);
        } finally {
          await projectUnseat(v);
        }
        if (stopped()) return false;
        // 3-4. out to its spot and set down (projectForkliftCarryTo)
        if (!(await projectForkliftCarryTo(v, wip, to, name, stopped, plan.inTree ? null : plan))) return false;
        if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 3);
        state.diaryEntries.unshift({ time: 'With the forklift', location: currentPlaceLabel(), mood: `🏗️ Forklifted the ${name} out`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, the ${name} weighs about ${plan.heavyKg} kg, far too much for my arms. I slid the forklift's forks in under it in the hangar, lifted it a few centimetres and drove it out, slow and low, and set it down on its spot.` });
        return true;
      } finally {
        forkliftBusy = false;
        if (v.charge !== undefined && typeof forkliftCharge === 'function') v.charge = Math.max(0, forkliftCharge(v) - 3);
      }
    }

async function buildProject(id, originLabel = 'Building Something Real') {
      const p = state.projects.find(q => q.id === id && q.status === 'gathering');
      const plan = p && planFor(p.key);
      if (!plan) return false;
      const miss = missingFor(plan);
      if (miss.materials.length || miss.tools.length) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // a big project's stage is built out at its site, not at the bench
      if (plan.mega) return buildMegaStage(p, plan, originLabel);
      // A heavy piece goes out on the forklift, never in his arms: not started unless it can go now
      if (plan.heavyKg) {
        const fl = typeof theForklift === 'function' ? theForklift() : null;
        const why = !fl ? 'I have no forklift' : typeof forkliftBusy !== 'undefined' && forkliftBusy ? 'the forklift is busy'
          : typeof forkliftCharge === 'function' && forkliftCharge(fl) < 20 ? `the forklift battery is at ${Math.round(forkliftCharge(fl))}%`
          : typeof readyToOperate === 'function' && readyToOperate(fl.name, fl) !== true ? "I don't know how to drive the forklift yet" : null;
        if (why) { state.speechBubble = `A ${plan.name.toLowerCase()} is about ${plan.heavyKg} kg, too heavy to carry by hand, and ${why}. It waits.`; renderAllUI(); return false; }
      }
      state.isPracticing = true;
      let wip = null;
      try {
        // Pick the materials up from the Storehouse, then over to the bench
        const alloc = allocateMaterials(plan);
        const fromLogs = alloc.some(a => a.fromLogs);
        const material = (alloc.find(a => a.fromLogs) || alloc[0]).item;
        // (a heavy piece already built and waiting in the bay for the forklift: no new stack)
        const waiting = plan.heavyKg && projectWaitingOut[p.id] && projectWaitingOut[p.id].parent ? projectWaitingOut[p.id] : null;
        const bench = typeof projectBenchFor === 'function' ? projectBenchFor(plan) : TOWN_LOCATIONS.weld;
        if (!waiting && material && typeof heavyKey === 'function' && heavyKey(material)) await heavyBring(material, bench.x, bench.z);
        else if (!waiting && typeof fetchFromStorehouse === 'function' && material) await fetchFromStorehouse(material);
        if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        state.currentLocKey = bench.locKey || 'weld';
        state.customPlaceName = null;
        state.targetPos = { x: bench.x, z: bench.z };
        state.moodEmoji = '🔨';
        state.moodTitle = `Building a ${plan.name.toLowerCase()}`;
        state.speechBubble = 'Measure twice, cut once.';
        renderAllUI();
        // (at the bench, he himself: set the stack down, build it, lift the piece off. True once it is in his hands)
        const atBench = async (stepTo = null) => {
          if (p.status === 'paused' || p.status === 'abandoned') return false;
          // What he carried from the Storehouse goes down on the bench's right end: the stack he works from
          const benchTop = typeof projectBenchTop === 'function' ? projectBenchTop(bench) : { x: bench.x, y: getIslandGroundHeight(bench.x, bench.z) + 0.8, z: bench.z - 1.4 };
          // (the stack and the piece on the front half of the top, where his arms reach: the top's centre is 0.9 m
          // in front of where he stands)
          // The piece at its real size on the bench, put together from its parts one by one (big builds, a treehouse
          // platform, in sections that fit on the bench)
          const piece = finishBuildModel(lifeSize(realSize(plan.build()), 2.8), plan, { fromLogs });
          piece.position.set(benchTop.x - 0.3, benchTop.y, benchTop.z + 0.1);
          const lies = projectLayOnBench(piece);   // (a long one before the boards, which lie behind it, and an arm's length off his chest)
          const stackAt = { x: projectStackX(benchTop), y: benchTop.y, z: benchTop.z + (fromLogs || lies ? -0.2 : 0.2) };
          let stack = null;
          if (typeof setCarriedObject === 'function') {
            await projectStackDown(stackAt, o => { stack = o; });
          }
          if (p.status === 'paused' || p.status === 'abandoned') { projectStackGone(stack); return false; }
          wip = piece;
          scene.add(wip);
          const r = await projectBenchWork(p, plan, wip, stack, stackAt, fromLogs, stepTo);
          stack = null;
          if (r !== true) return false;
          // Carry it out and set it down: the piece off the bench in his hands, at its size (it leaves the bench as his
          // hands take it; no new copy)
          if (typeof setCarriedObject === 'function') {
            const carry = wip.clone();
            carry.userData = { ...wip.userData };
            setCarriedObject(carry, 0, { from: wip, turned: true });   // (one that lay down comes up in his hands)
            if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
          }
          return true;
        };
        // His work bench stands in the Workshop: he walks in to it (js/workshopbuilding.js goIntoWorkshop), works
        // there and walks out with the piece
        const inWs = bench === (typeof WORK_BENCH !== 'undefined' ? WORK_BENCH : null) && typeof goIntoWorkshop === 'function'
          && typeof wsGroup !== 'undefined' && wsGroup && typeof workshopStationStandLocal === 'function' && workshopStationStandLocal('bench')
          && !(typeof workshopTrip !== 'undefined' && workshopTrip.active);
        let atIt = false, heavyAt = null;
        if (plan.heavyKg && (waiting || inWs)) {
          // Heavy: sawn at the bench, the cut stack carried over by hand to the hangar's parking bay 1, put together
          // on its floor there, and out on the forklift
          if (waiting) wip = waiting;
          else {
            const S = WORKSHOP_SITE, stand = workshopStationStandLocal('bench'), top = projectBenchTop(bench);
            let stack = null;
            const benchStop = { stand, act: async ctx => {
              const frontZ = top.z + 0.45 + 0.32;
              const sx = projectStackX(top); await ctx.walk(sx - S.x, frontZ - S.z);
              ctx.face(sx - S.x, top.z - S.z);
              if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
              const stackAt = { x: sx, y: top.y, z: top.z + (fromLogs ? -0.2 : 0.2) };
              await projectStackDown(stackAt, o => { stack = o; });
              if (!stack) return true;   // (cut to size in the woodshop: nothing here to saw, and he sawed the air)
              const sawn = await projectBenchWork(p, plan, new THREE.Group(), stack, stackAt, fromLogs, null, { sawOnly: true });
              if (!sawn) { projectStackGone(stack); stack = null; return false; }
              state.moodTitle = 'Carrying the cut pieces to the bay'; state.speechBubble = 'All cut to length. Over to the hangar floor with them.'; renderAllUI();
              // (the cut stack back into his arms, to carry over to the bay; nothing set down: nothing to carry)
              if (stack && stack.userData.projLies) {   // (it itself, up from where it lies)
                const o = stack; stack = null; setCarriedObject(o, 0, { lies: true }); await keloHandoffSettled();
              } else if (stack) {
                const armful = stack.clone(); armful.userData = { ...stack.userData };
                setCarriedObject(armful, 0, { from: stack });
                await keloHandoffSettled();
                projectStackGone(stack); stack = null;
              }
              return true;
            } };
            const bay = workshopHangarBays('parking')[0], ry = -Math.PI / 2;
            const stage = flLoadAt(flPoseForLoad({ x: bay.x - S.x, z: bay.z - S.z }, ry));
            // (the piece at its real size; a treehouse in sections that fit the bay)
            wip = finishBuildModel(lifeSize(realSize(plan.build()), plan.inTree ? 2.8 : Infinity), plan, { fromLogs });
            wip.userData.forkRy = ry;
            const floorY = Number.isFinite(bay.y) ? bay.y : wsGroup.position.y + WS_F1;
            wip.position.set(S.x + stage.x, floorY, S.z + stage.z);
            scene.add(wip);
            const b0 = new THREE.Box3().setFromObject(wip), c0 = b0.getCenter(new THREE.Vector3());
            wip.position.x += S.x + stage.x - c0.x; wip.position.z += S.z + stage.z - c0.z; wip.position.y += floorY - b0.min.y;
            wip.traverse(o => { if (o.isMesh) o.visible = false; });
            const wb = new THREE.Box3().setFromObject(wip);
            // (he works from the open side, the forks' side: 0.35 off its edge, facing it)
            const frontZ = wb.min.z - 0.35;
            const bayStop = { stand: { x: c0.x - S.x, z: frontZ - S.z }, act: async ctx => {
              // (a part whose place is past his reach from the open side, the far bench of a picnic table 1.3-1.7 m from
              // him live, he puts on from the piece's left end (the stack is at its right): he walks round to the end, in
              // line with the part, and slides it in along its length, his hands on its near end. Only when the way
              // there is clear; else from the open side as before)
              const endX = wb.min.x - 0.35, L = (x, z) => ({ x: x - S.x, z: z - S.z });
              let side = 'front';
              const endOk = z => { try { return typeof routeInsideOrNull === 'function' && Boolean(routeInsideOrNull(ctx.site, L(endX, frontZ), L(endX, z))); } catch (e) { return false; } };
              // (or, the parts in front of it not in yet, he steps in off the open side to just short of its near
              // face and works it from there: inAt(box), where he stands, when that spot and the way in straight from
              // the open side are clear of every part already in by his half width)
              const KELO_HALF = 0.3;
              const inAt = box => {
                if (!box) return null;
                const x = Math.max(wb.min.x + 0.1, Math.min(wb.max.x - 0.1, (box.min.x + box.max.x) / 2)), z = box.min.z - 0.35;
                if (z - frontZ < 0.3) return null;
                const q = new THREE.Box3();
                let clear = true;
                wip.traverse(o => { if (!clear || !o.isMesh || !o.visible || !(o.userData && o.userData.projPlaced)) return; q.setFromObject(o);
                  if (q.min.x < x + KELO_HALF && q.max.x > x - KELO_HALF && q.min.z < z + KELO_HALF && q.max.z > frontZ) clear = false; });
                return clear ? { x, z } : null;
              };
              let inX = null;
              const stepTo = async (x, want = 'front', z = null, box = null) => {
                // (back out to the open side first, the way he came in)
                if (side === 'in' && !(want === 'in' && inAt(box) && Math.abs(inAt(box).x - inX) < 0.05)) { await ctx.walk(inX - S.x, frontZ - S.z); side = 'front'; }
                const at = want === 'in' ? inAt(box) : null;
                if (at) {
                  if (side === 'end') await ctx.walk(endX - S.x, frontZ - S.z);
                  if (side !== 'in') await ctx.walk(at.x - S.x, frontZ - S.z);
                  await ctx.walk(at.x - S.x, at.z - S.z);
                  ctx.face(at.x - S.x, wb.max.z - S.z);
                  side = 'in'; inX = at.x;
                } else if (want === 'end' && Number.isFinite(z)) {
                  if (side !== 'end') await ctx.walk(endX - S.x, frontZ - S.z);
                  await ctx.walk(endX - S.x, z - S.z);
                  ctx.face(wb.max.x - S.x, z - S.z);
                  side = 'end';
                } else {
                  if (side === 'end') await ctx.walk(endX - S.x, frontZ - S.z);
                  await ctx.walk(x - S.x, frontZ - S.z);
                  ctx.face(x - S.x, wb.max.z - S.z);
                  side = 'front';
                }
                if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
              };
              // (only a part whose near end comes within his reach of the end: live, a far part starting 2.3 u in from
              // the end was 128 cm off from there; such a part is put on from the open side)
              stepTo.sideFor = (z, box) => (z - frontZ > 0.9 && inAt(box) ? 'in' : z - frontZ > 0.9 && box && box.min.x - endX < 0.75 && endOk(z) ? 'end' : 'front');
              stepTo.frontZ = frontZ;
              // the stack down on the floor at the piece's right end, then each part off it into its place
              // (0.4 in front of where he stands: at 0.55 his hands, squatting and leaning, stopped 0.2 short of it, live)
              const stackAt = { x: wb.max.x + 0.45, y: floorY, z: frontZ + 0.4 };
              await stepTo(stackAt.x);
              let bayStack = null;
              await projectStackDown(stackAt, o => { bayStack = o; }, wb.max.x + 0.15);
              const r = await projectBenchWork(p, plan, wip, bayStack, stackAt, fromLogs, stepTo, { saw: false });
              return r === true;
            } };
            const res = await goIntoWorkshop({ title: `Building a ${plan.name.toLowerCase()}`, stops: [benchStop, bayStop] });
            if (!(Array.isArray(res) && res.length === 2 && res.every(r => r === true))) return 'interrupted';
            projectWaitingOut[p.id] = wip;
          }
          // out on the forklift to its spot (a treehouse's sections beside its tree)
          // (a treehouse's sections beside its tree; anything else on open ground near the hangar, with a clear run)
          const door = typeof workshopAssemblyBay === 'function' && workshopAssemblyBay(1) ? workshopAssemblyBay(1).outside : null;
          const sp = plan.inTree ? buildSpot(plan) : projectForkliftSpot(plan, door || { x: wip.position.x, z: wip.position.z });
          const to = { x: sp.x, z: plan.inTree ? sp.z - (plan.r || 1.7) - 1.6 : sp.z, via: sp.via || null, ry: Number.isFinite(wip.userData.forkRy) ? wip.userData.forkRy : -Math.PI / 2 };
          const out = await projectForkliftOut(p, plan, wip, to);
          if (!out) { wip = null; return 'interrupted'; }
          delete projectWaitingOut[p.id];
          // (the piece as set down is the placed build: same model, same place; a treehouse goes up in its tree)
          heavyAt = plan.inTree ? { x: sp.x, z: sp.z, treeId: sp.treeId } : { x: wip.position.x, z: wip.position.z, rotY: Math.round(wip.rotation.y * 100) / 100 };
          scene.remove(wip);
          wip = null;
          atIt = true;
        } else if (inWs) {
          const S = WORKSHOP_SITE, stand = workshopStationStandLocal('bench'), top = projectBenchTop(bench);
          await goIntoWorkshop({ title: `Building a ${plan.name.toLowerCase()}`, stops: [{ stand, act: async ctx => {
            // (up to the bench's front edge, 0.2 m off it, and along it to each part)
            const frontZ = top.z + 0.45 + 0.32;
            const stepTo = async x => {
              await ctx.walk(x - S.x, frontZ - S.z);
              ctx.face(x - S.x, top.z - S.z);
              if (typeof woodTurnedRound === 'function') await woodTurnedRound(ctx);
            };
            await stepTo(top.x);
            atIt = await atBench(stepTo);
            return atIt;
          } }] });
        } else {
          if (!(await walkThere(bench, 'the bench'))) return false;
          atIt = await atBench();
        }
        if (!atIt) return 'interrupted';
        let spot = heavyAt || buildSpot(plan);
        if (!heavyAt) {
        scene.remove(wip);
        wip = null;
        state.currentLocKey = 'custom';
        state.customPlaceName = `a spot for the ${plan.name.toLowerCase()}`;
        state.moodTitle = `Carrying the ${plan.name.toLowerCase()} out`;
        renderAllUI();
        // A spot he can't get to is swapped for another; with none he can reach nothing is set down, and the materials are kept
        let there = false;
        for (let i = 0; i < 3 && !there; i++) {
          if (i) spot = buildSpot(plan);
          there = await walkThere({ x: spot.x - (plan.r || 0) - 1.3, z: spot.z }, `a spot for the ${plan.name.toLowerCase()}`);
          if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        }
        if (!there) return false;
        // (he sets it down on its spot and lets go; the placed build takes over there: js/kelo-handoff.js)
        if (typeof setCarriedObject === 'function') setCarriedObject(null, 0, { to: { x: spot.x, y: getIslandGroundHeight(spot.x, spot.z), z: spot.z }, real: true });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
        if (p.status === 'paused' || p.status === 'abandoned') return 'interrupted';
        }
        Object.assign(p, { status: 'built', builtAt: Date.now(), x: spot.x, z: spot.z, rotY: heavyAt && Number.isFinite(heavyAt.rotY) ? heavyAt.rotY : Math.round(randRange(-0.6, 0.6) * 100) / 100 });
        // The materials are used up once it is set down (a reload on the way out keeps them): one of each (one stack of logs for each lot of lumber they stood in
        // for), plus a squeeze of glue if he has some (js/itemuse.js)
        alloc.forEach(a => {
          if (!a.item) return;
          if (!a.fromLogs && typeof useUpItem === 'function') useUpItem(a.item, 1, { why: `on the ${plan.name.toLowerCase()}` });
          else if (typeof forgetItem === 'function') forgetItem(a.item);
        });
        const glue = typeof itemKindOf === 'function' ? ownedItemNames().find(n => itemKindOf(n).kind === 'glue') : null;
        if (glue) useUpItem(glue, 1, { why: `on the ${plan.name.toLowerCase()}` });
        if (spot.treeId) p.treeId = spot.treeId;
        if (fromLogs) p.fromLogs = true;
        // A kayak rack faces the water
        if (plan.beach && !heavyAt) p.rotY = Math.round(randRange(-0.2, 0.2) * 100) / 100;
        placeProjectMesh(p);
        if (typeof bumpLifeStat === 'function') bumpLifeStat('builds');
        state.happiness = Math.min(100, state.happiness + 12);
        state.wonderLevel = Math.min(100, state.wonderLevel + 6);
        state.moodEmoji = plan.emoji;
        state.moodTitle = `Built a real ${plan.name.toLowerCase()}!`;
        state.speechBubble = fromLogs ? `I built a real ${plan.name.toLowerCase()} from the logs of a tree I chopped. Rough boards, but they're mine!`
          : `I built a real ${plan.name.toLowerCase()} from real materials. It's not a sculpture: it actually works!`;
        state.changedLatelySummary = `Built a ${plan.name.toLowerCase()} and set it out in the valley`;
        state.diaryEntries.unshift({
          time: originLabel, location: currentPlaceLabel(), mood: `${plan.emoji} Built a ${plan.name.toLowerCase()}`,
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, everything for the ${plan.name.toLowerCase()} arrived, so I built it at the bench and set it out ${spot.treeId ? 'in a big old tree' : plan.beach ? 'on the beach' : 'in the valley'}. I used up ${usedUpText(alloc)}.${fromLogs ? ' The wood came from a tree I chopped myself, which makes it feel even more mine.' : ''} It's something real that does a real job.`
        });
        showToast(`${plan.emoji} Kelo-1 built a ${plan.name.toLowerCase()}!`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (wip) scene.remove(wip); // half-built piece left on the bench if something went wrong
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }

// Now and then he goes looking for something real to build (only one project at a time)
function projectChance() {
      if (activeProject()) return 0;
      // A pile of his own firewood logs gets him thinking about what he could make from them
      if (ownedItemNames().some(isLumberStock)) return 0.07;
      return state.projects.length ? 0.03 : 0.05;
    }

function projectInventoryScore(plan) {
      if (!plan) return -999;
      // (his vehicles count too: a forklift he has is in his yard, not among his things)
      const owned = (typeof buildableOwnedNames === 'function' ? buildableOwnedNames() : ownedItemNames()).concat((state.vehicles || []).map(v => v && v.name).filter(Boolean));
      const alloc = allocateMaterials(plan);
      const haveMat = alloc.filter(a => a.item).length;
      const missMat = alloc.length - haveMat;
      const haveTools = plan.tools.filter(t => owned.some(n => BUILD_TOOLS[t].re.test(n))).length;
      const missTools = plan.tools.length - haveTools;
      const hasLogs = ownedItemNames().some(isLumberStock);
      const woodBonus = hasLogs && plan.materials.some(m => m.lumber) ? 10 : 0;
      return haveMat * 12 + haveTools * 8 + woodBonus - missMat * 4 - missTools * 3;
    }

function pickNewProject() {
      if (Array.isArray(state.buildQueue) && state.buildQueue.length) {
        const prioRank = { high: 0, normal: 1, low: 2 };
        const planItems = state.buildQueue
          .map((q, idx) => ({ q, idx }))
          .filter(({ q }) => q && q.kind === 'plan' && q.key && planFor(q.key));
        if (planItems.length) {
          planItems.sort((a, b) => (prioRank[a.q.priority || 'normal'] ?? 1) - (prioRank[b.q.priority || 'normal'] ?? 1) || (a.q.addedAt || 0) - (b.q.addedAt || 0));
          const chosen = planItems[0];
          state.buildQueue.splice(chosen.idx, 1);
          savePersistentBrainState();
          if (typeof renderBuildPlanner === 'function') renderBuildPlanner();
          return chosen.q.key;
        }
      }
      const done = new Set(state.projects.map(p => p.key));
      let fresh = BUILD_PLANS.filter(p => !done.has(p.key));
      if (!fresh.length) fresh = BUILD_PLANS.slice();
      // A treehouse needs a standing tree to go in
      if (typeof valleyTrees !== 'undefined' && !valleyTrees.some(t => !t.removed && !t.hosting)) fresh = fresh.filter(p => !p.inTree);
      if (!fresh.length) fresh = BUILD_PLANS.slice();
      const scored = fresh.map(p => ({ p, score: projectInventoryScore(p) })).sort((a, b) => b.score - a.score);
      const topScore = scored[0] ? scored[0].score : 0;
      const topPool = scored.filter(x => x.score >= topScore - 4).map(x => x.p);
      return (topPool.length ? pick(topPool) : pick(fresh)).key;
    }

// Reading at NetNode can spark a project when an article is about one of these things
function maybeProjectFromReading(text) {
      if (activeProject()) return;
      const plan = BUILD_PLANS.find(p => (p.reads || new RegExp(p.name.split(' ').slice(-1)[0], 'i')).test(String(text || '')));
      if (plan && Math.random() < 0.5) doWhenFree(() => startProject(plan.key, 'Read About It Online'), { key: 'project:' + plan.key });
    }

function projectsSummaryForAI() {
      const cur = activeProject();
      const built = state.projects.filter(p => p.status === 'built').map(p => planFor(p.key)?.name.toLowerCase()).filter(Boolean);
      const parts = [];
      if (cur) {
        const plan = planFor(cur.key), miss = missingFor(plan);
        parts.push(`building a ${plan.name.toLowerCase()}, still waiting for ${[...miss.materials.map(m => m.ask.toLowerCase()), ...miss.tools.map(t => BUILD_TOOLS[t].ask.toLowerCase())].join(', ') || 'nothing'}`);
      }
      if (built.length) parts.push(`already built: ${built.join(', ')}`);
      parts.push(`real things you know how to build: ${BUILD_PLANS.map(p => p.key).join(', ')} (a treehouse goes up in a standing tree, a kayak rack on the beach)`);
      const logs = ownedItemNames().filter(isLumberStock).length;
      parts.push(logs ? `you have ${logs} stack${logs === 1 ? '' : 's'} of firewood logs from chopped trees; with a saw they can stand in for the lumber in any wooden build` : 'firewood logs from trees you chop with an axe can stand in for lumber in wooden builds');
      return parts.join('; ');
    }

function pauseProject(id) {
      const p = (state.projects || []).find(q => q.id === id && q.status === 'gathering');
      if (!p) return false;
      p.status = 'paused';
      p.pausedAt = Date.now();
      savePersistentBrainState();
      renderProjectsList();
      if (typeof renderBuildPlanner === 'function') renderBuildPlanner();
      return true;
    }

function resumeProject(id) {
      const p = (state.projects || []).find(q => q.id === id && q.status === 'paused');
      if (!p) return false;
      if (activeProject()) { showToast('Pause or finish the active project first.'); return false; }
      p.status = 'gathering';
      delete p.pausedAt;
      savePersistentBrainState();
      renderProjectsList();
      if (typeof renderBuildPlanner === 'function') renderBuildPlanner();
      return true;
    }

let showAllProjects = false;

// The Post Office letters still open for a plan's materials and tools are closed (a project that is
// abandoned or closed no longer waits for them, and they no longer count toward the cap on open letters)
function projectCloseLetters(plan, answer) {
      if (!plan || !Array.isArray(state.requestsToUser)) return 0;
      const asks = new Set([
        ...plan.materials.map(m => m.ask),
        ...plan.tools.map(t => BUILD_TOOLS[t] && BUILD_TOOLS[t].ask).filter(Boolean)
      ]);
      const ctx = `Building a ${plan.name.toLowerCase()}`;
      let n = 0;
      state.requestsToUser.forEach(r => {
        if (!r.fulfilled && r.isToolRequest && asks.has(r.requestedGear) && (!r.question || r.question.includes(ctx))) {
          Object.assign(r, { fulfilled: true, declined: true, userAnswer: answer || 'Abandoned' });
          n++;
        }
      });
      return n;
    }

function abandonProject(id) {
      const p = (state.projects || []).find(q => q.id === id && (q.status === 'gathering' || q.status === 'paused'));
      if (!p) return false;
      p.status = 'abandoned';
      p.abandonedAt = Date.now();
      buildsQueued.delete(id);
      if (Array.isArray(state.makerOrders)) {
        state.makerOrders.forEach(o => {
          if ((o.projectId === id || o.buildId === id) && o.status !== 'done' && o.status !== 'cancelled') {
            o.status = 'cancelled';
            o.cancelledAt = Date.now();
          }
        });
      }
      projectCloseLetters(planFor(p.key), 'Abandoned');
      savePersistentBrainState();
      renderProjectsList();
      if (typeof renderBuildPlanner === 'function') renderBuildPlanner();
      if (typeof renderWorkshopBrain === 'function') renderWorkshopBrain();
      if (typeof renderAllUI === 'function') renderAllUI();
      return true;
    }

// His real builds: the one he is gathering for first, with a bar and what he is still waiting for
function renderProjectsList() {
      const el = document.getElementById('projectsListContainer');
      if (!el) return;
      if (!el.dataset.bound) {
        el.dataset.bound = '1';
        el.addEventListener('click', e => {
          const btn = e.target.closest('button[data-proj-act]');
          if (!btn) return;
          const act = btn.getAttribute('data-proj-act'), id = btn.getAttribute('data-proj-id');
          if (act === 'pause') pauseProject(id);
          else if (act === 'resume') resumeProject(id);
          else if (act === 'abandon') abandonProject(id);
          else if (act === 'toggle-all') { showAllProjects = !showAllProjects; renderProjectsList(); }
        });
      }
      const owned = ownedItemNames();
      const order = { gathering: 0, paused: 1, built: 2, abandoned: 3 };
      const sorted = state.projects.slice().sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
      const list = showAllProjects ? sorted : sorted.slice(0, 8);
      const toggleBtn = sorted.length > 8
        ? `<div class="pt-1"><button type="button" data-proj-act="toggle-all" class="ui-btn ui-btn-sm ui-btn-quiet w-full">${showAllProjects ? 'Show fewer' : `Show all (${sorted.length})`}</button></div>`
        : '';
      perfSetHtml(el, list.map(p => {
        const plan = planFor(p.key);
        if (!plan) return '';
        if (p.status === 'built') {
          return `<div class="brain-card brain-row"><span class="brain-card-icon" aria-hidden="true">${escapeHtml(plan.emoji)}</span><span class="brain-card-title flex-1 truncate">${escapeHtml(plan.name)}</span><span class="brain-pill brain-pill-done">Built${p.fromLogs ? ' from his logs' : ''}</span></div>`;
        }
        if (p.status === 'abandoned') {
          return `<div class="brain-card brain-row opacity-70"><span class="brain-card-icon" aria-hidden="true">${escapeHtml(plan.emoji)}</span><span class="brain-card-title flex-1 truncate">${escapeHtml(plan.name)}</span><span class="brain-pill">Set aside</span></div>`;
        }
        const paused = p.status === 'paused';
        const needs = [...allocateMaterials(plan).map(a => [a.fromLogs ? `${a.m.ask} (from his logs)` : a.m.ask, Boolean(a.item)]), ...plan.tools.map(t => [BUILD_TOOLS[t].ask, owned.some(n => BUILD_TOOLS[t].re.test(n))])];
        const have = needs.filter(n => n[1]).length, pct = needs.length ? Math.round(have / needs.length * 100) : 100;
        const waiting = needs.filter(n => !n[1]).map(n => n[0]);
        return `<div class="brain-card space-y-1.5">
          <div class="flex items-center gap-2"><span class="brain-card-icon" aria-hidden="true">${escapeHtml(plan.emoji)}</span><span class="brain-card-title flex-1 truncate">${escapeHtml(plan.name)}</span><span class="brain-pill">${paused ? 'Paused' : `${have} of ${needs.length} ready`}</span></div>
          <div class="brain-bar brain-bar-orange" role="progressbar" aria-label="${escapeHtml(plan.name)}: ${have} of ${needs.length} things ready" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>
          <div class="brain-card-meta">${paused ? 'Paused — resume when ready' : waiting.length ? `Waiting for ${waiting.length} ${waiting.length === 1 ? 'thing' : 'things'} (○ below)` : 'Has everything; building as soon as he is free'}</div>
          <div class="flex flex-wrap gap-1">${needs.map(([label, ok]) => `<span class="brain-chip ${ok ? 'brain-chip-ok' : ''}">${ok ? '✓' : '○'} ${escapeHtml(label)}</span>`).join('')}</div>
          <div class="flex gap-1.5 pt-0.5">
            <button type="button" data-proj-act="${paused ? 'resume' : 'pause'}" data-proj-id="${escapeHtml(p.id)}" class="ui-btn ui-btn-sm">${paused ? 'Resume' : 'Pause'}</button>
            <button type="button" data-proj-act="abandon" data-proj-id="${escapeHtml(p.id)}" class="ui-btn ui-btn-sm ui-btn-quiet">Abandon</button>
          </div>
        </div>`;
      }).join('') + toggleBtn);
    }

// Real materials for a finished build: the parts tagged with a finish get it, the rest are worked out
// from their colours and what the plan is made of (cedar boards, copper pipes...)
// Boards he ripped from his own logs are rough-sawn: a little greyer, duller and more uneven.
function finishBuildModel(m, plan, opts = {}) {
      if (typeof applyFinish !== 'function') return m;
      m.traverse(o => { if (o.isMesh && o.userData.finish) finishMaterial(o.material, o.userData.finish, { texture: /wood/.test(o.userData.finish) ? woodTextureFor(o.geometry) : undefined }); });
      const words = plan.materials.map(x => (opts.fromLogs && x.lumber ? 'rough-sawn pine' : x.ask)).join(' ');
      applyMaterialLook(m, `${words} ${plan.name}`);
      // Wood from the same stack still differs a little board to board
      let n = 0;
      const rough = new THREE.Color(0x9a7b55);
      m.traverse(o => {
        if (!o.isMesh || !o.material.userData.material || MATERIALS[o.material.userData.material].family !== 'wood') return;
        if (opts.fromLogs) {
          o.material.color.lerp(rough, 0.35);
          o.material.roughness = Math.min(1, o.material.roughness + 0.12);
        }
        varyColor(o.material.color, n++, opts.fromLogs ? 0.09 : 0.04);
      });
      return m;
    }

// --- Models of the finished builds (real size, metres) --------------------------------------------
function birdhouseModel() {
      const wood = 0xc8955a, roof = 0x9a3412;
      const house = group(
        at(mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), wood), 0, 0.1, 0),
        withFinish(at(mesh(new THREE.CircleGeometry(0.025, 14), 0x1f2937, { roughness: 1 }), 0, 0.13, 0.081), 'soil'),
        rod([0, 0.08, 0.08], [0, 0.08, 0.13], 0.005, 0x8a5a2b)
      );
      [-1, 1].forEach(s => {
        const panel = withFinish(at(mesh(new THREE.BoxGeometry(0.13, 0.012, 0.22), roof), s * 0.055, 0.235, 0), 'paintedwood');
        panel.rotation.z = -s * 0.7;
        house.add(panel);
      });
      return group(at(mesh(new THREE.BoxGeometry(0.06, 1.5, 0.06), 0x8a5a2b), 0, 0.75, 0), at(house, 0, 1.5, 0));
    }

function picnicTableModel() {
      const wood = 0xb7793e, dark = 0x8a5a2b;
      const g = group();
      for (let i = 0; i < 5; i++) g.add(at(mesh(new THREE.BoxGeometry(1.8, 0.04, 0.14), wood), 0, 0.75, -0.3 + i * 0.15));
      [-1, 1].forEach(s => {
        for (let i = 0; i < 2; i++) g.add(at(mesh(new THREE.BoxGeometry(1.8, 0.04, 0.13), wood), 0, 0.45, s * (0.62 + i * 0.14)));
        [-0.7, 0.7].forEach(x => {
          g.add(rod([x, 0, s * 0.85], [x, 0.74, s * 0.12], 0.035, dark));
          g.add(at(mesh(new THREE.BoxGeometry(0.06, 0.06, 1.9), dark), x, 0.42, 0));
        });
      });
      return g;
    }

function gardenBenchModel() {
      const wood = 0x9a6b3f, metal = 0x1f2937;
      const g = group();
      for (let i = 0; i < 4; i++) g.add(at(mesh(new THREE.BoxGeometry(1.5, 0.035, 0.1), wood), 0, 0.45, -0.18 + i * 0.12));
      for (let i = 0; i < 3; i++) {
        const back = at(mesh(new THREE.BoxGeometry(1.5, 0.09, 0.03), wood), 0, 0.6 + i * 0.13, -0.27 - i * 0.025);
        back.rotation.x = -0.2;
        g.add(back);
      }
      [-0.7, 0.7].forEach(x => {
        g.add(withFinish(slab([[-0.25, 0], [-0.22, 0.45], [-0.3, 0.9], [-0.26, 0.9], [-0.18, 0.45], [0.2, 0.45], [0.22, 0.62], [0.26, 0.62], [0.25, 0.42], [0.25, 0], [0.2, 0], [0.2, 0.4], [-0.2, 0.4], [-0.2, 0]], 0.05, metal, { metalness: 0.6, roughness: 0.4 }), 'iron'));
        g.children[g.children.length - 1].rotation.y = Math.PI / 2;
        g.children[g.children.length - 1].position.x = x;
      });
      return g;
    }

function raisedBedModel() {
      const wood = 0xc8955a;
      const g = group(withFinish(at(mesh(new THREE.BoxGeometry(1.16, 0.26, 0.56), 0x5a3a20, { roughness: 1 }), 0, 0.14, 0), 'soil'));
      [-1, 1].forEach(s => {
        g.add(at(mesh(new THREE.BoxGeometry(1.24, 0.3, 0.04), wood), 0, 0.15, s * 0.3));
        g.add(at(mesh(new THREE.BoxGeometry(0.04, 0.3, 0.6), wood), s * 0.6, 0.15, 0));
      });
      for (let i = 0; i < 6; i++) {
        const sprout = withFinish(at(mesh(new THREE.ConeGeometry(0.04, 0.12, 5), 0x22c55e), -0.45 + i * 0.18, 0.33, (i % 2 ? 0.1 : -0.1)), 'leaf');
        g.add(sprout);
      }
      return g;
    }

function birdFeederModel() {
      const wood = 0xc8955a;
      const feeder = group(
        at(mesh(new THREE.BoxGeometry(0.3, 0.02, 0.3), wood), 0, 0, 0),
        withFinish(at(mesh(new THREE.BoxGeometry(0.22, 0.03, 0.22), 0xd9a441), 0, 0.02, 0), 'seed')
      );
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => feeder.add(rod([a * 0.13, 0, b * 0.13], [a * 0.13, 0.18, b * 0.13], 0.008, wood)));
      [-1, 1].forEach(s => {
        const panel = withFinish(at(mesh(new THREE.BoxGeometry(0.2, 0.012, 0.36), 0x15803d), s * 0.085, 0.23, 0), 'paintedwood');
        panel.rotation.z = -s * 0.55;
        feeder.add(panel);
      });
      return group(at(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.6, 8), 0x8a5a2b), 0, 0.8, 0), at(feeder, 0, 1.6, 0));
    }

function windChimeModel() {
      const g = group();
      // A shepherd's-hook stand with the chime hanging from the hook
      g.add(withFinish(rod([0, 0, 0], [0, 1.8, 0], 0.012, 0x1f2937, { metalness: 0.6 }), 'iron'));
      g.add(withFinish(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6 })), 'iron'));
      g.children[1].position.set(0.12, 1.8, 0);
      const chime = group(at(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 16), 0xa16207), 0, 0, 0));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2, len = 0.25 + i * 0.05;
        chime.add(rod([Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], [Math.cos(a) * 0.05, -0.06, Math.sin(a) * 0.05], 0.002, 0xe2e8f0));
        chime.add(at(mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 10), 0xc2773a, { metalness: 0.85, roughness: 0.25 }), Math.cos(a) * 0.05, -0.06 - len / 2, Math.sin(a) * 0.05));
      }
      g.add(at(chime, 0.24, 1.62, 0));
      g.add(rod([0.24, 1.8, 0], [0.24, 1.63, 0], 0.002, 0xe2e8f0));
      return g;
    }

// A doghouse: a raised floor on skids, red lap siding, a gable roof of asphalt shingles with an
// arched door in the front, white corner trim, and a steel water bowl by the door
function doghouseModel() {
      const paint = 0xa3201c, trim = 0xf5f5f4, shingle = 0x3f3f46, frame = 0xb7793e;
      const W = 0.8, D = 1.0, wallH = 0.55, rise = 0.3, base = 0.09;
      const g = group();
      // Two pressure-treated skids and the plywood floor
      [-0.28, 0.28].forEach(x => g.add(at(mesh(new THREE.BoxGeometry(0.07, 0.06, D + 0.04), 0x7c5a3a), x, 0.03, 0)));
      g.add(at(mesh(new THREE.BoxGeometry(W + 0.04, 0.03, D + 0.04), frame), 0, 0.075, 0));
      // Side walls: five lapped boards each, every board tipped out a little at the bottom
      [-1, 1].forEach(s => {
        for (let i = 0; i < 5; i++) {
          const board = withFinish(at(mesh(new THREE.BoxGeometry(0.018, 0.125, D), paint), s * (W / 2 + 0.006), base + 0.06 + i * 0.11, 0), 'paintedwood');
          board.rotation.z = s * 0.06;
          g.add(board);
        }
      });
      // Gable ends: the front one has the arched doorway cut out of it
      const gable = [[-W / 2, 0], [W / 2, 0], [W / 2, wallH], [0, wallH + rise], [-W / 2, wallH]];
      const door = new THREE.Path();
      door.moveTo(-0.16, 0.03); door.lineTo(0.16, 0.03); door.lineTo(0.16, 0.3);
      door.absarc(0, 0.3, 0.16, 0, Math.PI, false);
      door.lineTo(-0.16, 0.03);
      g.add(at(withFinish(slab(gable, 0.02, paint, {}, [door]), 'paintedwood'), 0, base, D / 2));
      g.add(at(withFinish(slab(gable, 0.02, paint), 'paintedwood'), 0, base, -D / 2));
      // White trim round the doorway and up the corners
      const arch = withFinish(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: trim })), 'paintedwood');
      g.add(at(arch, 0, base + 0.3, D / 2 + 0.012));
      [-0.17, 0.17].forEach(x => g.add(withFinish(at(mesh(new THREE.BoxGeometry(0.024, 0.27, 0.012), trim), x, base + 0.165, D / 2 + 0.012), 'paintedwood')));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(withFinish(at(mesh(new THREE.BoxGeometry(0.035, wallH, 0.035), trim), a * (W / 2 + 0.008), base + wallH / 2, b * (D / 2 + 0.002)), 'paintedwood')));
      // The roof: a sheathing panel each side with rows of shingles stepped down it, and a ridge cap
      const slope = Math.atan2(rise, W / 2), L = (W / 2 + 0.08) / Math.cos(slope), ridgeY = base + wallH + rise + 0.02;
      [-1, 1].forEach(s => {
        const side = group(at(mesh(new THREE.BoxGeometry(L, 0.016, D + 0.14), frame), 0, 0, 0));
        for (let r = 0; r < 5; r++) {
          const row = withFinish(at(mesh(new THREE.BoxGeometry(L / 5 + 0.03, 0.012, D + 0.16), shingle, { roughness: 0.95 }), -L / 2 + L / 10 + r * L / 5, 0.012 + r * 0.002, 0), 'gravel');
          row.rotation.z = -0.03;
          side.add(row);
        }
        side.position.set(s * (L / 2) * Math.cos(slope), ridgeY - (L / 2) * Math.sin(slope), 0);
        side.rotation.z = -s * slope;
        g.add(side);
      });
      g.add(withFinish(at(mesh(new THREE.BoxGeometry(0.07, 0.03, D + 0.16), shingle, { roughness: 0.95 }), 0, ridgeY + 0.012, 0), 'gravel'));
      // A steel water bowl by the door
      const bowl = new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.1, 0.05], [0.095, 0.05], [0.075, 0.008], [0, 0.008]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
      g.add(withFinish(at(mesh(bowl, 0xcbd5e1, { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }), 0.3, 0, D / 2 + 0.22), 'steel'));
      g.add(at(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.004, 18), 0x60a5fa, { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.7 }), 0.3, 0.035, D / 2 + 0.22));
      return g;
    }

// A free-standing two-tier kayak rack: two narrow end towers of 4x4 posts on long feet, joined by
// rails, with arms cantilevered out both sides (a kayak rests on each pair), padded in black foam
// pipe insulation and with a small lip at the tip so a hull can't slide off
function kayakRackModel() {
      const wood = 0xa9865b, foam = 0x18181b, bolt = 0x9ca3af;
      const span = 1.6, gap = 0.15, reach = 0.62, H = 1.5;
      const g = group();
      // A 4x4 (or 2x6) laid from point a to point b
      const beam = (a, b, w, d) => {
        const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), dir = to.clone().sub(from);
        const m = mesh(new THREE.BoxGeometry(w, dir.length(), d), wood);
        m.position.copy(from).add(to).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        return m;
      };
      [-1, 1].forEach(e => {
        const x = e * span / 2;
        g.add(at(mesh(new THREE.BoxGeometry(0.09, 0.09, 2 * (gap + reach) - 0.1), wood), x, 0.045, 0)); // the long foot
        [-1, 1].forEach(s => {
          g.add(at(mesh(new THREE.BoxGeometry(0.09, H, 0.09), wood), x, H / 2 + 0.09, s * gap)); // post
          g.add(beam([x, 0.09, s * (gap + 0.42)], [x, 0.62, s * (gap + 0.04)], 0.06, 0.06)); // brace from the foot up to the post
          // Two tiers of arms reaching out, tipped up slightly, padded, with a lip and a bolt through the post
          [0.68, 1.26].forEach(y => {
            g.add(beam([x, y, s * (gap - 0.05)], [x, y + 0.05, s * (gap + reach)], 0.045, 0.14));
            const pad = rod([x, y + 0.085, s * (gap + 0.1)], [x, y + 0.115, s * (gap + reach - 0.06)], 0.04, foam, { roughness: 0.95 });
            g.add(pad);
            g.add(at(mesh(new THREE.BoxGeometry(0.045, 0.12, 0.04), wood), x, y + 0.13, s * (gap + reach - 0.02)));
            const head = at(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), bolt, { metalness: 0.8 }), x + 0.05, y, s * gap);
            head.rotation.z = Math.PI / 2;
            g.add(withFinish(head, 'steel'));
          });
        });
        // A board across the two posts at the top caps each tower
        g.add(at(mesh(new THREE.BoxGeometry(0.09, 0.14, 2 * gap + 0.09), wood), x, H + 0.02, 0));
      });
      // Rails along the length tie the two towers together, low and high
      [0.32, H - 0.1].forEach(y => [-1, 1].forEach(s => g.add(at(mesh(new THREE.BoxGeometry(span + 0.09, 0.09, 0.045), wood), 0, y, s * (gap - 0.068)))));
      return g;
    }

// A treehouse platform round the trunk of a big tree (the trunk is at the middle): four posts with
// knee braces, two beams, joists, a deck with the trunk coming up through an opening, a railing
// with rope strung between the posts, and a ladder up one side
function treehousePlatformModel() {
      const wood = 0xb08a5c, deck = 0xc89a64, post = 0x8f6b45, rope = 0xd6c39a;
      const half = 1.0, deckY = 1.2, railH = 0.95, hole = 0.5;
      const g = group();
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      corners.forEach(([a, b]) => {
        g.add(at(mesh(new THREE.BoxGeometry(0.1, deckY + railH, 0.1), post), a * (half - 0.05), (deckY + railH) / 2, b * (half - 0.05)));
        g.add(withFinish(at(mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 12), 0x9ca3af, { roughness: 0.9 }), a * (half - 0.05), 0.04, b * (half - 0.05)), 'stone')); // concrete footing
        // Knee brace from the post up to the beam
        g.add(rod([a * (half - 0.05), deckY - 0.55, b * (half - 0.05)], [a * (half - 0.45), deckY - 0.12, b * (half - 0.05)], 0.03, post));
      });
      // Beams run along x under each edge, joists across them (stopping short of the trunk)
      [-1, 1].forEach(b => g.add(at(mesh(new THREE.BoxGeometry(2 * half, 0.19, 0.08), wood), 0, deckY - 0.12, b * (half - 0.05))));
      for (let x = -half + 0.1; x <= half - 0.09; x += 0.4) {
        if (Math.abs(x) < hole + 0.05) {
          [-1, 1].forEach(b => g.add(at(mesh(new THREE.BoxGeometry(0.045, 0.19, half - hole - 0.05), wood), x, deckY - 0.12, b * (hole + (half - hole - 0.05) / 2))));
        } else g.add(at(mesh(new THREE.BoxGeometry(0.045, 0.19, 2 * half - 0.1), wood), x, deckY - 0.12, 0));
      }
      // Decking boards with small gaps, cut around the trunk
      for (let z = -half + 0.07; z < half; z += 0.145) {
        const y = deckY - 0.01, k = Math.round((z + half) / 0.145);
        if (Math.abs(z) < hole) {
          [-1, 1].forEach(s => {
            const len = half - hole;
            g.add(withFinish(at(mesh(new THREE.BoxGeometry(len, 0.03, 0.13), deck), s * (hole + len / 2), y, z), 'wood'));
          });
        } else {
          const board = withFinish(at(mesh(new THREE.BoxGeometry(2 * half + 0.06, 0.03, 0.13), deck), 0, y, z), 'wood');
          board.rotation.y = (k % 3 - 1) * 0.004;
          g.add(board);
        }
      }
      // Railing: a top rail all round except the ladder gap, and two strands of rope below it
      const top = deckY + railH;
      corners.forEach(([a, b], i) => {
        const [c, d] = corners[(i + 1) % 4];
        const from = [a * (half - 0.05), top, b * (half - 0.05)], to = [c * (half - 0.05), top, d * (half - 0.05)];
        const ladderSide = b === 1 && d === 1; // the +z edge
        if (ladderSide) {
          // Leave a gap in the middle for the ladder
          [[from, [-0.3, top, half - 0.05]], [[0.3, top, half - 0.05], to]].forEach(([p, q]) => {
            g.add(rod(p, q, 0.035, wood));
            [0.35, 0.65].forEach(f => g.add(rod([p[0], deckY + railH * f, p[2]], [q[0], deckY + railH * f, q[2]], 0.012, rope)));
          });
          [-0.3, 0.3].forEach(x => g.add(at(mesh(new THREE.BoxGeometry(0.08, railH, 0.08), post), x, deckY + railH / 2, half - 0.05)));
        } else {
          g.add(rod(from, to, 0.035, wood));
          [0.35, 0.65].forEach(f => g.add(rod([from[0], deckY + railH * f, from[2]], [to[0], deckY + railH * f, to[2]], 0.012, rope)));
        }
      });
      // A wooden ladder leaning up to the gap
      const foot = half + 0.55;
      [-0.22, 0.22].forEach(x => g.add(rod([x, 0, foot], [x, deckY + 0.35, half - 0.02], 0.03, post)));
      for (let i = 1; i <= 5; i++) {
        const f = i / 6.3, z = foot + (half - 0.02 - foot) * f, y = (deckY + 0.35) * f;
        g.add(rod([-0.22, y, z], [0.22, y, z], 0.02, wood));
      }
      return g;
    }

// A stack of firewood logs: bark round the outside, growth rings on the sawn ends (metres)
function firewoodModel() {
      const g = group();
      const real = typeof finishMaterial === 'function';
      const bark = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.95 });
      const ends = new THREE.MeshStandardMaterial({ color: 0xd9b07a, roughness: 0.85 });
      if (real) { finishMaterial(bark, 'bark'); finishMaterial(ends, 'rings'); }
      const rows = [[-0.13, 0, 0.13], [-0.065, 0.065], [0]];
      rows.forEach((row, r) => row.forEach((z, i) => {
        const rad = 0.06 + ((r * 3 + i) % 3) * 0.006;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, 0.42, 12), [bark, ends, ends]);
        log.rotation.z = Math.PI / 2;
        log.rotation.x = ((r + i) % 2 ? 0.05 : -0.04);
        log.position.set(((r + i) % 2 ? 0.015 : -0.01), 0.062 + r * 0.108, z);
        log.castShadow = true;
        g.add(log);
      }));
      return realSize(g);
    }

// A project still waiting for things is not forgotten: every 20 minutes he checks what is missing, asks
// again for anything that has no open request (a request can be answered, trimmed or lost), and now and
// then says out loud what he is waiting for so it stays on his mind and in his diary.
function projectNudge(p, plan) {
      const now = Date.now();
      if (now - (p.nudgedAt || p.startedAt || 0) < 20 * 60 * 1000) return;
      p.nudgedAt = now;
      const miss = missingFor(plan);
      const wants = [...miss.materials.map(m => m.ask), ...miss.tools.map(t => BUILD_TOOLS[t].ask)];
      if (!wants.length) return;
      const before = state.requestsToUser.length;
      requestMissing(plan);
      const asked = state.requestsToUser.length > before;
      if (!asked && now - (p.remindedAt || 0) < 2 * 60 * 60 * 1000) return;
      p.remindedAt = now;
      const list = wants.map(w => w.replace(/^(an?|some|the)\s+/i, '').toLowerCase()).slice(0, 4).join(', ');
      if (!(state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping)) {
        state.speechBubble = `I haven't forgotten my ${plan.name.toLowerCase()}. I'm still waiting for ${list}.`;
        renderAllUI();
      }
      state.diaryEntries.unshift({
        time: 'Still Planning', location: currentPlaceLabel(), mood: `${plan.emoji} Waiting to build a ${plan.name.toLowerCase()}`,
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, my ${plan.name.toLowerCase()} is still on my mind. I'm waiting for ${list}.${asked ? ' I asked for it again in case my letter got lost.' : ''}`
      });
      savePersistentBrainState();
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    state.projects.filter(p => p.status === 'built').forEach(placeProjectMesh);
    renderProjectsList();
    // Once everything for the current project has arrived, he gets building
    const projectsTick = () => {
      megaCloseStale();
      renderProjectsList();
      const p = activeProject();
      const plan = p && planFor(p.key);
      if (plan) projectNudge(p, plan);
      // doWhenFree gives up after about 3 minutes, so an older entry is queued again
      if (plan && Date.now() - (buildsQueued.get(p.id) || 0) > 240000) {
        const miss = missingFor(plan);
        if (!miss.materials.length && !miss.tools.length && !(plan.mega && megaWhyNotNow(p))) {
          buildsQueued.set(p.id, Date.now());
          doWhenFree(async () => {
            try { await buildProject(p.id); } finally { buildsQueued.delete(p.id); }
          }, { key: 'build-project:' + p.id });
        }
      }
    };
    if (typeof perfEvery === 'function') perfEvery(8000, projectsTick); else setInterval(projectsTick, 8000);
  }, 500);
});

// --- Big projects: planning and building a stage (registry above, after BUILD_TOOLS) ---------------
function megaLongTerm() {
      const api = globalThis.keloLongTermApi;
      return api && typeof window !== 'undefined' ? { api, lt: api.loadLongTerm(window.localStorage) } : null;
    }

// A stage still listed as under way that can no longer be built in order is closed: already counted
// (built), or out of order (an earlier stage is not built: it is set aside so the right one can be planned)
function megaCloseStale() {
      const L = megaLongTerm();
      if (!L) return 0;
      let n = 0;
      (state.projects || []).forEach(p => {
        if (p.status !== 'gathering' && p.status !== 'paused') return;
        const plan = planFor(p.key);
        if (!plan || !plan.mega || megaStageOpen(plan)) return;
        const counted = L.lt.megaCompleted.includes(plan.mega.id) || (Number(L.lt.megaProgress[plan.mega.id]) || 0) >= plan.mega.stage;
        if (counted) Object.assign(p, { status: 'built', builtAt: p.builtAt || Date.now(), closedStale: true });
        else Object.assign(p, { status: 'abandoned', abandonedAt: Date.now(), closedStale: true });
        buildsQueued.delete(p.id);
        projectCloseLetters(plan, 'No longer needed');
        n++;
      });
      if (n && typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return n;
    }

// The stage he could plan next for a big project (null when it is built, that stage is already under way,
// or it was abandoned less than a day ago)
function megaNextStagePlan(id) {
      const b = MEGA_BUILDS.find(x => x.id === id), L = megaLongTerm();
      if (!b || !L || L.lt.megaCompleted.includes(id)) return null;
      const plan = planFor(`mega_${id}_${(Number(L.lt.megaProgress[id]) || 0) + 1}`);
      if (!plan) return null;
      if (megaCuringUntil(id) > megaNow()) return null;
      if ((state.projects || []).some(p => p.key === plan.key && (p.status === 'gathering' || p.status === 'paused'))) return null;
      if ((state.projects || []).some(p => p.key === plan.key && p.status === 'abandoned' && !p.closedStale && Date.now() - (Number(p.abandonedAt) || 0) < MEGA_REPLAN_AFTER_MS)) return null;
      return plan;
    }

// Until when the last stage built must be left to cure (0: nothing curing)
function megaCuringUntil(id) {
      const c = state.megaCureUntil && typeof state.megaCureUntil === 'object' ? Number(state.megaCureUntil[id]) || 0 : 0;
      return c;
    }
// World hours as he says them ("about 3 days and 4 hours", "about 5 hours", "about 20 minutes")
function megaHoursText(h) {
      if (h < 1) { const m = Math.max(1, Math.round(h * 60)); return `${m} minute${m === 1 ? '' : 's'}`; }
      if (h < 24) { const r = Math.round(h); return `${r} hour${r === 1 ? '' : 's'}`; }
      const d = Math.floor(h / 24), r = Math.round(h - d * 24);
      return `${d} day${d === 1 ? '' : 's'}${r ? ` and ${r} hour${r === 1 ? '' : 's'}` : ''}`;
    }
// A bulk material out to a site, load by load (its haul: n units, so many to a pallet, to a wheelbarrow, in
// his hands). With his forklift (js/forklift.js, as at home: charged and one he can drive) a pallet a trip;
// without it a wheelbarrow load a trip, or what he can carry. Every trip is driven or walked, out from the
// Storehouse and back. What is already out is kept on the project (p.work.hauled), so if he stops (the dark,
// sleep, a meal) he carries on from there. True once it is all at the site; 'stopped for now' or 'interrupted'.
function megaHaulTrips(h, how) { return Math.ceil(h.n / Math.max(1, how === 'forklift' ? h.pallet : how === 'barrow' ? h.barrow : h.hand)); }
async function megaHaul(p, g, a, idx, work) {
      try { return await megaHaulLoads(p, g, a, idx, work); } finally { megaPalletWant = null; if (typeof pushToolLetGo === 'function') pushToolLetGo(); if (typeof forkliftHomeSoon === 'function') forkliftHomeSoon(theForklift()); }
    }
// The pallet of it that the forklift fetches: it stands in the meadow by the lane behind the Storehouse, north of the town's
// no-vehicle zone, before he comes for it (BUG-216: it was made up in front of the forks). True when one stands there; false
// while that place is in the picture
const MEGA_PALLET = { x: 10, z: -35, ry: Math.PI / 2 };
let megaPallet = null;   // { obj, what }
// (while a haul is on, the next one is put there the first moment nobody looks, whatever he is carrying just then)
let megaPalletWant = null;
if (typeof perfEvery === 'function') perfEvery(1000, () => { if (megaPalletWant && !(typeof forkliftBusy !== 'undefined' && forkliftBusy) && !megaPalletMoving) megaPalletPut(megaPalletWant.plain, megaPalletWant.n); });
let megaPalletMoving = false;   // (he is at it with the truck)
// (n of them really on it: bags and blocks at their own size, course on course, js/heavygoods.js HEAVY_STACKS)
function megaPalletGoods(o, plain, n) {
      const W = n > 0 && typeof heavyWeigh === 'function' ? heavyWeigh(`${n} ${plain}`) : null, T = W && W.stack;
      if (!T || T.round || T.l > 1.2) return;
      const L = FL_PALLET.l * FORKLIFT_SCALE / 1.6 + 0.04, D = FL_PALLET.w * FORKLIFT_SCALE / 1.6 + 0.04, fit = (a, b) => [Math.floor(L / a), Math.floor(D / b), a, b], [nx, nz, a, b] = [fit(T.l, T.w), fit(T.w, T.l)].sort((p, q) => q[0] * q[1] - p[0] * p[1])[0];
      if (!(nx * nz)) return;
      const k = 1.6 / FORKLIFT_SCALE, mat = new THREE.MeshStandardMaterial({ color: T.c, roughness: 0.88 }), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry((a - 0.008) * k, (T.t - 0.003) * k, (b - 0.008) * k), mat, n), M = new THREE.Matrix4(), col = new THREE.Color();
      if (typeof finishMaterial === 'function' && T.m === 'stone') try { finishMaterial(mat, T.m); } catch (e) {}
      for (let i = 0; i < n; i++) {
        const c = Math.floor(i / (nx * nz)), j = i % (nx * nz), off = ((i * 37) % 11 - 5) * 0.0015;
        mesh.setMatrixAt(i, M.makeTranslation(((j % nx) - (nx - 1) / 2) * a * k + off, FL_PALLET_DECK + (c + 0.5) * T.t * k, (Math.floor(j / nx) - (nz - 1) / 2) * b * k - off));
        mesh.setColorAt(i, col.setScalar(0.9 + ((i * 53) % 17) / 85));
      }
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingBox(); mesh.computeBoundingSphere();
      o.children.slice(8).forEach(q => { o.remove(q); q.geometry.dispose(); });
      o.add(mesh);
    }
function megaPalletPut(plain, n = 0) {
      if (megaPallet && megaPallet.obj.parent === scene && megaPallet.what === plain && megaPallet.n === n) return true;
      if (typeof palletModel !== 'function' || typeof flSpotSeen !== 'function' || typeof scene === 'undefined' || !scene) return false;
      const y = getIslandGroundHeight(MEGA_PALLET.x, MEGA_PALLET.z);
      // (one with more on it than is left to fetch will do while it is in the picture)
      if (flSpotSeen({ x: MEGA_PALLET.x, y: y + 0.6, z: MEGA_PALLET.z })) return Boolean(megaPallet && megaPallet.obj.parent === scene && megaPallet.what === plain && megaPallet.n >= n);
      megaPalletTaken(true);
      const o = palletModel(plain), hx = FL_PALLET.w / 2 * FORKLIFT_SCALE, hz = FL_PALLET.l / 2 * FORKLIFT_SCALE;
      megaPalletGoods(o, plain, n);
      o.scale.setScalar(FORKLIFT_SCALE);
      const lie = megaPalletLie(MEGA_PALLET.x, MEGA_PALLET.z, MEGA_PALLET.ry);
      o.position.copy(lie.p);
      o.quaternion.copy(lie.q);
      scene.add(o);
      const box = obstacleBox(MEGA_PALLET.x, MEGA_PALLET.z, hx, hz, { flWhat: `the pallet of ${plain}` });
      addObstacle(box);
      megaPallet = { obj: o, what: plain, n, box };
      return true;
    }
// Off its place: on the forks, or (away) another material is wanted there now
function megaPalletTaken(away = false) {
      const P = megaPallet;
      if (!P) return;
      worldObstacles = worldObstacles.filter(o => o !== P.box);
      if (typeof obstacleVersion !== 'undefined') obstacleVersion++;
      if (away && P.obj.parent === scene) scene.remove(P.obj);
      megaPallet = null;
    }
// Where the next one is set down at the site: clear, level, a truck's width from what stands there, and not on his work
// spot; the forks pointing the way he comes (ry). { x, z, ry } of the pallet, or null
// Where the loaded truck gets to round a site, from the road (or, with none near, from the side it comes from): squares of 1 u, each with
// room for its width and some over. Its places lie behind trees too, and a straight one it could not get to left it standing between them
const MEGA_WAY = { r: 30, half: 1.5, turn: 3.2, line: 4.5 };   // (line: from there it goes straight in; turn: there, with its load, it can turn about whichever way it came)
async function megaTruckGets(work, from, near, down) {
      // (what it can drive on: no water, nothing steep, not the town where nothing drives; a road is no place for a pallet, but the way to one)
      const land = typeof drvTerrain === 'function' && typeof drvCell === 'function' ? drvTerrain() : null, shut = (x, z) => { const c = land ? drvCell(x, z) : -1; return inTownNoVehicles(x, z, 1) || (land ? c < 0 || Boolean(land[c]) : Boolean(offLimits(x, z, 1.2))); };
      const R = MEGA_WAY.r, N = 2 * R + 1, state0 = new Uint8Array(N * N), at = (i, j) => [work.x + i - R, work.z + j - R], open = (i, j) => { const k = j * N + i; if (!state0[k]) { const [x, z] = at(i, j); state0[k] = Math.hypot(i - R, j - R) > R || shut(x, z) || near.some(o => obstacleProbe(o, x, z).d < MEGA_WAY.half) || down.some(q => Math.hypot(q.x - x, q.z - z) < MEGA_WAY.half + 0.9) ? 1 : 2; } return state0[k] === 2; };
      const roads = typeof drvRoads === 'function' && typeof drvCell === 'function' ? drvRoads() : null, got = new Set(), todo = [];
      const start = test => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [x, z] = at(i, j); if (test(x, z, i, j) && open(i, j)) { got.add(j * N + i); todo.push([i, j]); } } };
      if (roads) start((x, z) => { const c = drvCell(x, z); return c >= 0 && Boolean(roads[c]); });
      if (!todo.length) { const a = Math.atan2(from.z - work.z, from.x - work.x); start((x, z, i, j) => Math.hypot(i - R, j - R) > R - 2 && Math.cos(Math.atan2(z - work.z, x - work.x) - a) > 0.7); }
      while (todo.length) {
        if (typeof flSliceAt === 'number' && performance.now() - flSliceAt > FL_SLICE_MS) await flBreath();
        const [i, j] = todo.pop();
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, w = j + b, k = w * N + u; if (u >= 0 && w >= 0 && u < N && w < N && !got.has(k) && open(u, w)) { got.add(k); todo.push([u, w]); } }
      }
      return (x, z) => { const i = Math.round(x - work.x) + R, j = Math.round(z - work.z) + R; return got.size === 0 || Math.hypot(i - R, j - R) > R || got.has(j * N + i); };
    }
const megaNoWay = [];   // (places the truck did not get to with its pallet: the next one goes elsewhere)
async function megaPalletDrop(work, from, fl = null) {   // (fl: the truck it goes with, whose own shape is to fit there)
      const come = Math.atan2(-(work.z - from.z), work.x - from.x), h = (x, z) => pushGround(x, z), down = megaSetDown.filter(o => o.parent).map(o => { const e = o.matrixWorld && o.userData && o.userData.flPallet && o.matrixWorld.elements, L = e && Math.hypot(e[0], e[2]); return { x: o.position.x, z: o.position.z, ux: L > 0.1 ? e[0] / L : 1, uz: L > 0.1 ? e[2] / L : 0, hl: FL_SIZE.loadHalf.x, hw: L > 0.1 ? FL_SIZE.loadHalf.z : FL_SIZE.loadHalf.x }; });   // (as each lies)
      const near = worldObstacles.filter(o => Math.hypot(o.x - work.x, o.z - work.z) < 62 + (o.r || 0));
      const gets = await megaTruckGets(work, from, near, down), up = FL_SIZE.load + MEGA_WAY.line, clear = up - FL_SIZE.back + 0.2;   // (up: where it lines up, with room to turn; clear all the way from there)
      let best = null;
      for (let r = 3.6; r <= 52 && !(best && best.cost < r); r += 1.2) {
        for (let k = 0; k < 20; k++) {
          if (typeof flSliceAt === 'number' && performance.now() - flSliceAt > FL_SLICE_MS) await flBreath();   // (a few ms a frame)
          const a = k * Math.PI / 10, x = work.x + Math.cos(a) * r, z = work.z + Math.sin(a) * r;
          if (down.some(p => Math.hypot(p.x - x, p.z - z) < 1.75) || megaNoWay.some(p => Math.hypot(p.x - x, p.z - z) < 1.8) || offLimits(x, z, 2.6) || inTownNoVehicles(x, z, 2)) continue;
          for (const t of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
            const ry = come + t, f = flFwd(ry), sd = flSide(ry), me = { x, z, ux: f.x, uz: f.z, hl: FL_SIZE.loadHalf.x, hw: FL_SIZE.loadHalf.z };
            if (down.some(p => vsInto(me, p, 0.15) > 0)) continue;   // (15 cm between two pallets)
            const at = (u, w) => [x + f.x * u + sd.x * w, z + f.z * u + sd.z * w];
            // (even too, no kerb or bump under it: how far the ground is off one plane, over the whole pallet)
            const g = [-1, 0, 1].flatMap(u => [-0.85, 0, 0.85].map(w => [u, w / 0.85, h(...at(u, w))])), ys = g.map(q => q[2]), tilt = Math.max(...ys) - Math.min(...ys), mean = ys.reduce((n, y) => n + y, 0) / 9, gu = g.reduce((n, q) => n + q[0] * q[2], 0) / 6, gw = g.reduce((n, q) => n + q[1] * q[2], 0) / 6;
            const bump = Math.max(...g.map(q => Math.abs(q[2] - mean - gu * q[0] - gw * q[1]))), cost = r + tilt * 60 + bump * 200 + Math.abs(t);
            if (tilt > 0.3 || bump > 0.03 || (best && cost >= best.cost)) continue;
            // (room for it, for the truck behind it and for its way in)
            let ok = true;
            for (let u = -clear; ok && u <= 1.2; u += 0.8) for (const w of [-1.08, 0, 1.08]) { const [qx, qz] = at(u, w); if (near.some(o => obstacleProbe(o, qx, qz).d < 0.25)) { ok = false; break; } }
            if (ok) { const [mx, mz] = at(-clear / 2, 0), lane = { x: mx, z: mz, ux: f.x, uz: f.z, hl: clear / 2, hw: FL_SIZE.halfW + 0.05 }; ok = !down.some(p => vsInto(lane, p, 0.2) > 0); }   // (past the pallets that stand there, as they lie)
            if (ok) { const [lx, lz] = at(-up, 0); ok = gets(lx, lz) && !near.some(o => obstacleProbe(o, lx, lz).d < MEGA_WAY.turn) && !down.some(q => Math.hypot(q.x - lx, q.z - lz) < MEGA_WAY.turn + 0.9); }   // (the pallets that stand there already, too)
            // (and in what is drawn: the whole way in, and turned about where it lines up)
            if (ok && fl && typeof lsRoomAt === 'function') {
              const way = Array.from({ length: 11 }, (_, i) => { const [px, pz] = at(-FL_SIZE.load - MEGA_WAY.line * i / 10, 0); return { x: px, z: pz, ry }; }), end = way[10], ax = flAxle(end);
              ok = await lsRoomAt(fl, [...way, ...Array.from({ length: 11 }, (_, i) => flFromAxle(ax, ry + (i + 1) * Math.PI / 6))]);
            }
            if (ok) best = { x, z, ry, cost };
          }
        }
      }
      return best;
    }
// How it lies on the ground there: its long side along the slope as js/heavygoods.js heavyLie lays a pallet (BUG-217); q for ours,
// which is long along its own x
function megaPalletLie(x, z, ry) {
      const L = heavyLie({ by: 'pallettruck', w: FL_PALLET.w * FORKLIFT_SCALE / 1.6, d: FL_PALLET.l * FORKLIFT_SCALE / 1.6 }, x, z, ry + Math.PI / 2);
      return { p: L.p, q: L.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2)) };
    }
// Down level until its highest foot stands, then over onto the slope, the forks going with it
async function megaPalletDown(fl, pal) {
      const w = pal.getWorldPosition(new THREE.Vector3()), ax = new THREE.Vector3(1, 0, 0).applyQuaternion(pal.getWorldQuaternion(new THREE.Quaternion())), L = megaPalletLie(w.x, w.z, Math.atan2(-ax.z, ax.x));
      const hx = FL_PALLET.l / 2 * FORKLIFT_SCALE, hz = FL_PALLET.w / 2 * FORKLIFT_SCALE, c = new THREE.Vector3();
      const high = Math.max(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => c.set(a * hx, 0, b * hz).applyQuaternion(L.q).y));
      await flSetDown(fl, pal, L.p.y + high);
      const y0 = pal.position.y, q0 = pal.quaternion.clone(), level = flFollow(fl, pal);
      try { await forkliftAnim(500, k => { const e = k * k * (3 - 2 * k); pal.position.y = y0 + (L.p.y - y0) * e; pal.quaternion.slerpQuaternions(q0, L.q, e); }); } finally { level(); }
    }
// One pallet of it from the lane to the site: in under it from the lane, off with it, down at a clear place, and back out
// from under it. True when it stands at the site; false when the truck did not get through (what is on the forks is set down)
async function megaForkPallet(p, fl, plain, work, words) {
      const F = f => ({ x: MEGA_PALLET.x - f.x * FL_SIZE.load, z: MEGA_PALLET.z - f.z * FL_SIZE.load }), f = flFwd(MEGA_PALLET.ry), pick = F(f);
      const m = vehicleMeshes[fl.id], pal = megaPallet && megaPallet.obj;
      // (where it goes first: with no place for it there it is not fetched)
      let to = m && pal ? await megaPalletDrop(work, MEGA_PALLET, fl) : null;
      if (!to) return false;
      megaPalletMoving = true;
      const on = () => m.userData.load.children.includes(pal), down = async () => { await megaPalletDown(fl, pal); megaSetDown.push(pal); };
      const back = async d => { const g = flFwd(m.rotation.y); state.ridingSpeed = 0.5; const level = flFollow(fl, pal); try { await tripReverse(fl, { x: state.botPos.x - g.x * d, z: state.botPos.z - g.z * d }, 1.2, [pal]); } finally { level(); } };
      try {
        const line = { x: pick.x - f.x * FL_PAD_LINE_UP, z: pick.z - f.z * FL_PAD_LINE_UP };
        if (fl.plugged) { fl.plugged = false; if (typeof forkliftChargerShow === 'function') forkliftChargerShow(fl); }   // (it went on charging out there, and nobody brought it home)
        if ((await driveVehicle(fl, line, 'Driving the forklift to the pallet by the lane', { rotY: MEGA_PALLET.ry, stayIn: true })) === false || p.status !== 'gathering') return false;
        state.moodTitle = 'Forks low, straight in under the pallet';
        renderAllUI();
        await flMastTo(fl, () => ({ h: flEntryH(fl, pal), t: flEntryTilt(fl, pal) }), 300);
        // (held short of it: back out to where it lined up, and once more. Never left standing with its forks against the pallet: from there it had no room
        // to turn, not for the next pallet nor for the way home, and the haul stood still, BUG-513)
        for (let go = 0; ; go++) {
          const level = flFollow(fl, pal);
          try { await forkliftCreepTo(fl, { ...pick, ry: MEGA_PALLET.ry }, 1.1, [pal]); } finally { level(); }
          const turn = Math.abs(Math.atan2(Math.sin((fl.rotY || 0) - MEGA_PALLET.ry), Math.cos((fl.rotY || 0) - MEGA_PALLET.ry)));
          if (Math.hypot(fl.x - pick.x, fl.z - pick.z) <= 0.3 && turn <= 0.1) break;
          console.warn('pallet by the lane: the forklift stands', (fl.x - pick.x).toFixed(2), (fl.z - pick.z).toFixed(2), turn.toFixed(2), typeof vsHeld !== 'undefined' && vsHeld.by ? String(vsHeld.by.name || vsHeld.by.id || '') : '');
          const u = Math.max(0, (fl.x - line.x) * f.x + (fl.z - line.z) * f.z);
          if (state.riding !== fl.id || p.status !== 'gathering') return false;
          if (u > 0.3) await back(u);
          if (go || p.status !== 'gathering' || (await driveVehicle(fl, line, 'Driving the forklift to the pallet by the lane', { rotY: MEGA_PALLET.ry, stayIn: true, seated: true })) === false) return false;
          await flMastTo(fl, () => ({ h: flEntryH(fl, pal), t: flEntryTilt(fl, pal) }), 300);
        }
        await flTake(fl, pal, () => megaPalletTaken());
        state.moodTitle = words;
        renderAllUI();
        // (lined up on the clear straight behind the place, then in at a walking pace: the turns are made there, not between the
        // trees beside it, where the last check stopped it with its load and it stood fast for good. No way there: to another place)
        let there = false;
        for (let n = 0; n < 3 && to && !there && p.status === 'gathering'; n++) {
          const g = flFwd(to.ry), end = { x: to.x - g.x * FL_SIZE.load, z: to.z - g.z * FL_SIZE.load }, by = { x: end.x - g.x * MEGA_WAY.line, z: end.z - g.z * MEGA_WAY.line };
          const lined = await driveVehicle(fl, by, words, { rotY: to.ry, stayIn: true, seated: true });
          if (lined !== false && p.status === 'gathering') await forkliftCreepTo(fl, { ...end, ry: to.ry }, 1.1, [pal]);
          // (what counts is where it stands: a truck that stopped a little short has it at the site all the same)
          const at = pal.getWorldPosition(new THREE.Vector3());
          there = Math.hypot(at.x - to.x, at.z - to.z) < 4;
          if (there) break;
          console.warn('pallet to the site: no way for the forklift', `to ${to.x.toFixed(1)}, ${to.z.toFixed(1)}`, 'from', state.botPos.x.toFixed(1), state.botPos.z.toFixed(1));
          megaNoWay.push({ x: to.x, z: to.z });
          to = await megaPalletDrop(work, MEGA_PALLET, fl);
        }
        await down();
        await back(there ? MEGA_WAY.line : 2.4);   // (all the way to where it lined up: there it can turn, further in it cannot)
        // (and there it turns about and faces the way out, when that is free: left to the road's planner it went back into the lane to turn)
        if (there && state.riding === fl.id && typeof lsRoomAt === 'function') {
          const here = { x: state.botPos.x, z: state.botPos.z, ry: state.botRotY - Math.PI / 2 }, out = here.ry + Math.PI, g = flFwd(out), a = flFromAxle(flAxle(here), out), to = { x: a.x + g.x * 2.6, z: a.z + g.z * 2.6, ry: out }, way = flTurnIn(here, to);
          if (way && await lsRoomAt(fl, way)) await forkliftCreepTo(fl, to, 1.1, [pal]);
        }
        return there;
      } finally {
        megaPalletMoving = false;
        if (on()) await down();
        await flMastTo(fl, () => ({ h: FL_EMPTY_H, t: 0.03 }), 300);
        await forkliftGetOff(fl);
      }
    }
const MEGA_HAUL_TRIES = 3;
async function megaHaulLoads(p, g, a, idx, work) {
      const h = a.m.haul, W = megaWork(p), plain = megaAskName(a.m.ask).replace(/^[\d,]+\s+/, ''), pile = typeof heavyPile === 'function' ? heavyPile(a.item) : null, store = pile || TOWN_LOCATIONS.storehouse || { x: 6.4, z: -4.0 };
      W.hauled = W.hauled && typeof W.hauled === 'object' ? W.hauled : {};
      const fl = typeof theForklift === 'function' ? theForklift() : null;
      const flReady = () => fl && !(typeof forkliftBusy !== 'undefined' && forkliftBusy) && (typeof forkliftCharge !== 'function' || forkliftCharge(fl) >= 25)
        && (typeof readyToOperate !== 'function' || readyToOperate(fl.name, fl) === true) && typeof driveVehicle === 'function';
      let barrow = typeof pushToolOwned === 'function' ? Boolean(pushToolOwned('barrow')) : ownedItemNames().some(n => /wheelbarrow/i.test(n));
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      let forkOut = 0;
      while ((Number(W.hauled[idx]) || 0) < h.n) {
        const done = Number(W.hauled[idx]) || 0;
        // (bags of 36 kg are not for his arms, nor for lifting into a barrow: a pallet of them at a time on his pallet truck)
        const heavy = typeof heavyKey === 'function' && a.item && heavyKey(a.item) ? heavyLoadOf(a.item) : 0;
        // (the forklift only when its pallet stands there: it is never put there while anybody looks)
        megaPalletWant = flReady() ? { plain, n: Math.min(h.pallet, h.n - done) } : null;
        const next = () => megaPalletPut(plain, Math.min(h.pallet, h.n - done));
        // (only the picture keeps the next pallet away: he sets off for the pile, and it stands there as soon as nobody sees the place)
        if (heavy && !forkOut && flReady() && !next()) {
          state.moodTitle = `Back for the next pallet of ${h.unit}`.slice(0, 80);
          renderAllUI();
          for (let i = 0; i < 120 && p.status === 'gathering' && !next() && Math.hypot(store.x - state.botPos.x, store.z - state.botPos.z) > 1.2; i++) { if (state.targetPos.x !== store.x || state.targetPos.z !== store.z) state.targetPos = { x: store.x, z: store.z }; await new Promise(q => setTimeout(q, 250)); }
          state.targetPos = { x: state.botPos.x, z: state.botPos.z };
          if (p.status !== 'gathering') return 'interrupted';
        }
        const how = !forkOut && flReady() && next() ? 'forklift' : heavy ? 'truck' : barrow && h.barrow ? 'barrow' : 'hand';
        const per = how === 'forklift' ? h.pallet : how === 'truck' ? heavy : how === 'barrow' ? h.barrow : h.hand, load = Math.min(per, h.n - done);
        const trips = Math.ceil((h.n - done) / per), label = `${load} of the ${h.n.toLocaleString('en-US')} ${h.unit}`;
        if (done > 0 && megaWhyNotNow(p)) return 'stopped for now';
        if (how === 'forklift') {
          state.moodTitle = `Fetching a pallet of ${h.unit} with the forklift (${trips} pallet${trips === 1 ? '' : 's'} to go)`.slice(0, 80);
          renderAllUI();
          const got = await megaForkPallet(p, fl, plain, work, `Carrying ${label} to the ${g.title} site on the forklift`.slice(0, 80));
          if (p.status !== 'gathering') return 'interrupted';
          if (!got) { forkOut = 4; continue; }   // (a few loads the way he has without it, then it is tried again)
          if (typeof forkliftCharge === 'function') fl.charge = Math.max(0, forkliftCharge(fl) - 2);
        } else if (how === 'truck') {
          const H = await heavyBring(a.item, work.x, work.z, true);
          if (p.status !== 'gathering') return 'interrupted';
          if (!H) {
            // (three loads running that did not get there: a rest from it, and other work meanwhile, not the same try for hours, BUG-513)
            W.haulFails = (Number(W.haulFails) || 0) + 1;
            state.speechBubble = `I couldn't get the ${h.unit} out to the ${g.title} site, so nothing was built today.`;
            if (W.haulFails >= MEGA_HAUL_TRIES) { W.haulFails = 0; return 'stopped for now'; }
            return 'interrupted';
          }
          megaSetDown.push(heavyLeavePallet(H));
        } else {
          if (done > 0) {
            state.moodTitle = `Back to the Storehouse for more ${h.unit} (${trips} trip${trips === 1 ? '' : 's'} to go)`.slice(0, 80);
            renderAllUI();
            await megaWalkTo(store);
            if (p.status !== 'gathering') return 'interrupted';
          }
          if (how === 'barrow') {
            // (his own barrow, wheeled out with the goods in its tray and back for the next, js/pushtools.js)
            if (typeof pushToolTake === 'function' && !(await pushToolTake('barrow'))) { barrow = false; continue; }
            if (typeof pushCargo === 'function') pushCargo(buildItemModel3D(plain, { label: false }));
          } else if (typeof setCarriedObject === 'function' && typeof buildItemModel3D === 'function') setCarriedObject(buildItemModel3D(plain, { label: false }));
          state.moodTitle = `Taking ${label} out ${how === 'barrow' ? 'in the wheelbarrow' : 'by hand'} (${trips} trip${trips === 1 ? '' : 's'} to go)`.slice(0, 80);
          renderAllUI();
          await megaWalkTo(work);
          if (p.status !== 'gathering') return 'interrupted';
          const bp = state.botPos || {};
          if (Math.hypot((Number(bp.x) || 0) - work.x, (Number(bp.z) || 0) - work.z) > MEGA_AT_SITE) { state.speechBubble = `I couldn't get to the ${g.title} site, so nothing was built today.`; return 'interrupted'; }
          if (how === 'barrow') {
            const out = typeof pushTip === 'function' ? await pushTip(0) : null;
            if (out && out.isObject3D) { if (done + load >= h.n) megaSetDown.push(out); else keloHand.ghosts.push({ obj: out, at: Date.now() }); }
          } else if (typeof setCarriedObject === 'function') setCarriedObject(null, 0, done + load >= h.n ? { placed: o => megaSetDown.push(o) } : undefined);
          await new Promise(r => setTimeout(r, 800));
        }
        if (how !== 'forklift' && forkOut) forkOut--;
        W.hauled[idx] = done + load; W.haulFails = 0;
        if (pile && how !== 'truck') heavyTaken(a.item, done + load, work);
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      return true;
    }
// What of his is out at a big project's site, set down there for the stage under way (it stays there until
// it is built in: the Storehouse tidy-up does not take it back, js/storehouse.js putAwayItems)
function megaItemsAtSite() {
      const out = [];
      (state.projects || []).forEach(p => {
        if (p.status !== 'gathering' || !p.work || !p.work.hauled) return;
        const plan = planFor(p.key);
        if (!plan || !plan.mega) return;
        allocateMaterials(plan).forEach((a, i) => { const h = p.work.hauled[i]; if (a.item && (h === 'set' || (a.m.haul && Number(h) > 0))) out.push(a.item); });
      });
      return out;
    }
// What he set down at a site (the materials, until they are built in or he takes them back)
const megaSetDown = [];
// After a reload the materials he set down are no longer drawn: lay them out again where he left them
function megaShowSetDown(alloc, work) {
      if (megaSetDown.length || typeof buildItemModel3D !== 'function' || typeof scene === 'undefined' || !scene) return;
      alloc.forEach((a, i) => {
        if (!a.item) return;
        if (typeof heavyKey === 'function' && heavyKey(a.item) && !a.m.haul) return;   // (it stands there itself, js/heavygoods.js)
        let m = null;
        try { m = buildItemModel3D(a.item, { label: false }); } catch (e) { m = null; }
        if (!m) return;
        const ang = i * 1.3 + 0.6, x = work.x + Math.cos(ang) * 1.4, z = work.z + Math.sin(ang) * 1.4;
        m.position.set(x, typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(x, z) : 0, z);
        scene.add(m);
        megaSetDown.push(m);
      });
    }
function megaClearSetDown() {
      megaNoWay.length = 0;
      megaSetDown.splice(0).forEach(o => {
        if (o.userData.obstacles) { worldObstacles = worldObstacles.filter(q => !o.userData.obstacles.includes(q)); obstacleVersion++; }
        if (o.parent) o.parent.remove(o);
        o.traverse(m => { if (m.geometry) m.geometry.dispose(); (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); });
      });
    }
// Walk there, waiting as long as he is still getting closer (a long walk is not cut off at a fixed time)
// (what he brought may stand right on it, steel or a bundle of bars: then to the nearest free place beside it, near enough to work there)
function megaFreeSpot(at) {
      const shut = (x, z) => pointBlocked(x, z, { x: 999, z: 999 });
      if (typeof pointBlocked !== 'function' || !shut(at.x, at.z)) return at;
      const p = state.botPos;
      for (let r = 0.5; r <= MEGA_AT_SITE - 0.5; r += 0.5) {
        const free = Array.from({ length: 16 }, (_, k) => ({ x: at.x + Math.cos(k * Math.PI / 8) * r, z: at.z + Math.sin(k * Math.PI / 8) * r })).filter(q => !shut(q.x, q.z));
        if (free.length) return free.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      }
      return at;
    }
async function megaWalkTo(at) {
      const spot = megaFreeSpot(at), near = spot === at ? MEGA_AT_SITE * 0.5 : 0.4;
      state.targetPos = { x: spot.x, z: spot.z };
      let best = Infinity, gain = Date.now();
      const t0 = Date.now();
      while (Date.now() - t0 < 10 * 60000) {
        await waitForArrival(4000);
        const d = Math.hypot(spot.x - state.botPos.x, spot.z - state.botPos.z);
        if (d <= near) return true;
        if (d < best - 0.3) { best = d; gain = Date.now(); } else if (Date.now() - gain > 30000) return false;
        if (state.targetPos.x !== spot.x || state.targetPos.z !== spot.z) state.targetPos = { x: spot.x, z: spot.z };
      }
      return false;
    }

// Only the stage after the last one built may be started
function megaStageOpen(plan) {
      const L = megaLongTerm();
      if (!L || L.lt.megaCompleted.includes(plan.mega.id)) return false;
      return (Number(L.lt.megaProgress[plan.mega.id]) || 0) + 1 === plan.mega.stage;
    }

// Plan the next stage of a big project through the build planner (it starts once he is free). From the
// Ideas & Plans tab, or now and then on his own when he has no other project.
function megaPlanNextStage(id, why = 'Requested by Human') {
      const plan = megaNextStagePlan(id);
      if (!plan) return false;
      if (Array.isArray(state.buildQueue) && state.buildQueue.some(q => q && q.key === plan.key)) return false;
      if (typeof startOrQueueBuild === 'function') return startOrQueueBuild({ kind: 'plan', key: plan.key, name: plan.name, emoji: plan.emoji, why });
      return typeof doWhenFree === 'function' ? doWhenFree(() => startProject(plan.key, why), { key: 'project:' + plan.key }) : false;
    }
function megaPlanOnMyOwn() {
      megaCloseStale();
      if (activeProject() || (Array.isArray(state.buildQueue) && state.buildQueue.some(q => q && q.kind === 'plan'))) return false;
      if ((typeof keloRequestsCapped === 'function' && keloRequestsCapped()) || (typeof keloInventoryCrowded === 'function' && keloInventoryCrowded())) return false;
      if (Date.now() - (Number(state.megaSelfPlannedAt) || 0) < MEGA_SELF_PLAN_EVERY_MS) return false;
      // a stage he (or his human) abandoned is not one he picks up again by himself
      const dropped = new Set((state.projects || []).filter(p => p.status === 'abandoned' && !p.closedStale).map(p => p.key));
      const open = MEGA_BUILDS.map(b => megaNextStagePlan(b.id)).filter(p => p && !dropped.has(p.key));
      if (!open.length) return false;
      // a project already begun comes first
      const L = megaLongTerm();
      open.sort((a, b) => (Number(L.lt.megaProgress[b.mega.id]) || 0) - (Number(L.lt.megaProgress[a.mega.id]) || 0));
      const ok = megaPlanNextStage(open[0].mega.id, 'My Big Project');
      if (ok) state.megaSelfPlannedAt = Date.now();
      return ok;
    }

// Build one stage on site: fetch the materials, walk out, work through the stage, use the materials up,
// and only then record the stage (and the landmark, when it was the last)
async function buildMegaStage(p, plan, originLabel) {
      const g = plan.mega;
      if (!megaStageOpen(plan)) return false;
      const why = megaWhyNotNow(p);
      if (why) return 'not now';
      // (the stage before it may still be curing: nothing is built on fresh concrete)
      if (megaCuringUntil(g.id) > megaNow()) return 'not now';
      state.isPracticing = true;
      try {
        const alloc = allocateMaterials(plan);
        const work = megaWorkSpot(g);
        const W = megaWork(p);
        const atSite = () => { const bp = state.botPos || {}; return Math.hypot((Number(bp.x) || 0) - work.x, (Number(bp.z) || 0) - work.z) <= MEGA_AT_SITE; };
        state.moodEmoji = plan.emoji;
        // (glass or sheet metal in it: his cut-resistant gloves before he takes the first of it, js/leathergloves.js)
        if (typeof gloveJob === 'function' && gloveJob(alloc.map(a => a.item || a.m.ask))) await gloveJobOn();
        if (p.status !== 'gathering') return 'interrupted';
        if (!W.carried) {
          state.speechBubble = `Stage ${g.stage} of ${g.steps}: the ${g.stageName}. Everything I asked for has arrived.`;
          // Each material out of the Storehouse and carried to the site in his hands, set down there (one trip each)
          W.hauled = W.hauled && typeof W.hauled === 'object' ? W.hauled : {};
          for (const a of alloc) {
            if (!a.item) continue;
            // (already out at the site before he stopped last time)
            const idx = alloc.indexOf(a);
            if (W.hauled[idx] === 'set' || (a.m.haul && W.hauled[idx] >= a.m.haul.n)) continue;
            // (too big for his truck and still with the post: it comes while he is away and nobody looks, js/heavygoods.js)
            if (typeof heavyKey === 'function' && heavyKey(a.item) && !heavyMoves({ name: a.item }) && !heavyLongOne(a.item) && heavyWaits(a.item)) {
              state.speechBubble = `The ${megaAskName(a.item)} for the ${g.title} site is still on its way with the post truck.`;
              return 'interrupted';
            }
            // (over 25 kg in all: the whole stack on his pallet truck in one trip, or it was set down out there with a crane, js/heavygoods.js)
            if (typeof heavyKey === 'function' && heavyKey(a.item) && (heavyMoves({ name: a.item }) || heavyLongOne(a.item))) {
              state.currentLocKey = 'custom';
              state.customPlaceName = `the ${g.title} site`;
              const there = heavyLongOne(a.item) ? heavyOutThere(a.item, work) : await heavyBring(a.item, work.x, work.z);
              if (p.status !== 'gathering') return 'interrupted';
              // (no way through for the long truck: from the pile load by load, no load over 25 kg)
              if (!there) {
                const h = heavyWaits(a.item) || heavyLongOne(a.item) ? null : a.m.haul || heavyArmfuls(a.item);   // (still with the post: another day)
                const r = h ? await megaHaul(p, g, { ...a, m: { ...a.m, haul: h } }, idx, work) : 'interrupted';
                if (r !== true) {
                  if (r === 'stopped for now') W.restUntil = megaNow() + MEGA_BREAK_H * MEGA_HOUR_MS;
                  else state.speechBubble = `I couldn't get the ${megaAskName(a.item)} out to the ${g.title} site, so nothing was built today.`;
                  return r;
                }
                heavyCarriedOut(a.item, work);
              }
              W.hauled[idx] = 'set';
              savePersistentBrainState();
              continue;
            }
            // (a pallet or a stack of boards never comes out in his arms: the forklift or the barrow gets it, below)
            if (a.m.haul && typeof storeTakeOut === 'function') storeTakeOut(a.item);
            else if (typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(a.item);
            if (p.status !== 'gathering') return 'interrupted';
            // a bulk material (a pallet is about a tonne) is never carried out at once: the forklift, or load by load
            if (a.m.haul) {
              const r = await megaHaul(p, g, a, alloc.indexOf(a), work);
              if (r !== true) {
                if (r === 'stopped for now') { W.restUntil = megaNow() + MEGA_BREAK_H * MEGA_HOUR_MS; state.speechBubble = `I'm stopping for now (${megaWhyNotNow(p) || 'a break'}). The ${megaAskName(a.m.ask)} are ${W.hauled[alloc.indexOf(a)] || 0} out at the site; I'll bring the rest.`; renderAllUI(); }
                return r;
              }
              continue;
            }
            if (typeof setCarriedObject === 'function' && typeof buildItemModel3D === 'function' && typeof carriedObject !== 'undefined' && !carriedObject) setCarriedObject(buildItemModel3D(a.item, { label: false }));
            state.currentLocKey = 'custom';
            state.customPlaceName = `the ${g.title} site`;
            state.moodTitle = `Carrying the ${megaAskName(a.item)} to the ${g.title} site`.slice(0, 80);
            renderAllUI();
            await megaWalkTo(work);
            if (p.status !== 'gathering') return 'interrupted';
            if (!atSite()) {
              state.speechBubble = `I couldn't get to the ${g.title} site, so nothing was built today.`;
              return 'interrupted';
            }
            // set down at the site, where it stays until it is built in
            if (typeof setCarriedObject === 'function') setCarriedObject(null, 0, { placed: o => megaSetDown.push(o) });
            W.hauled[idx] = 'set';
            await new Promise(r => setTimeout(r, 1200));
          }
          W.carried = true;
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        } else {
          // back to it: the materials are where he left them at the site
          state.speechBubble = `Back to the ${g.stageName} of the ${g.title}: ${Math.round(megaStageProgress(p, plan).frac * 100)}% done.`;
          state.currentLocKey = 'custom';
          state.customPlaceName = `the ${g.title} site`;
          megaShowSetDown(alloc, work);
        }
        if (!atSite()) { await megaWalkTo(work); if (!atSite()) { state.speechBubble = `I couldn't get to the ${g.title} site, so nothing was built today.`; return 'interrupted'; } }
        // (checked before he starts and again before it counts)
        function megaStillHas() {
          const still = ownedItemNames().slice();
          const gone = alloc.filter(a => { const i = a.item ? still.indexOf(a.item) : -1; if (i >= 0) still.splice(i, 1); return i < 0; });
          if (!gone.length && megaStageOpen(plan)) return true;
          state.speechBubble = gone.length ? `Some of what the ${g.stageName} takes is gone (${gone.map(a => megaAskName(a.m.ask)).join(', ')}), so it isn't built.` : `The ${g.stageName} isn't the next stage any more, so I stopped.`;
          return false;
        }
        if (!megaStillHas()) return 'interrupted';
        // The work itself, on the world clock: a session of up to MEGA_SESSION_H world hours, the time he
        // spends added to the stage as it passes (so the landmark grows on site), until it is done or he stops
        const metal = plan.materials.some(m => /steel|alumin|rivet|bolt|beacon/i.test(m.ask));
        const sessionStart = megaNow();
        let last = sessionStart, savedAt = sessionStart;
        W.sessions++;
        let stop = null;
        while (true) {
          const prog = megaStageProgress(p, plan);
          if (prog.frac >= 1) break;
          const phase = prog.frac < 0.05 ? 0 : prog.frac < 0.95 ? 1 : 2;
          const steps = [[`Setting out the ${g.stageName}`, 'Measure, mark, check it is level.'], [`Building the ${g.stageName}`, metal ? 'Drill, bolt, tighten.' : 'Cut, fit, fix.'], ['Checking the work', 'Square, plumb and solid.']];
          state.moodTitle = `${steps[phase][0]} (${Math.round(prog.frac * 100)}%)`.slice(0, 80);
          if (!state.speechBubble || /^(Measure|Drill|Cut|Square)/.test(state.speechBubble)) state.speechBubble = `${steps[phase][1]} About ${megaHoursText(prog.leftH)} of work left on it.`;
          state.microPose = 'procedural_custom';
          state.proceduralMotion = { headPitch: 0.35, headYawSpeed: 0.6, headTiltAmp: 0.08, armWaveAmp: phase === 1 ? 0.55 : 0.25, armRaiseOffset: -0.6, bodyBounceAmp: 0.03, spinSpeed: 0, crouchOffset: phase === 0 ? 0.2 : 0, sparkBurst: phase === 1 && metal };
          renderAllUI();
          await new Promise(r => setTimeout(r, MEGA_TICK_MS));
          const now = megaNow();
          if (p.status !== 'gathering') { stop = 'interrupted'; break; }
          if (!atSite()) {
            // He is off his spot. If something else sent him (his hunger or thirst, a research trip, the cafe:
            // their own routines run while he works and set where he goes) he lets them: the session stops with
            // the work kept, and he comes back to it. Only if nothing else moved him (his target is still
            // the work spot and he did not get there) does he walk back to it, once.
            const bp = state.botPos || {}, tp = state.targetPos || work;
            const sentAway = Math.hypot(tp.x - work.x, tp.z - work.z) > 1;
            W.lastOff = { at: now, bot: [Math.round(bp.x * 10) / 10, Math.round(bp.z * 10) / 10], target: [Math.round(tp.x * 10) / 10, Math.round(tp.z * 10) / 10], sentAway, mood: String(state.moodTitle || '').slice(0, 60), say: String(state.speechBubble || '').slice(0, 60) };
            if (sentAway) { stop = `something else came up (${String(state.moodTitle || 'another job').slice(0, 40)})`; break; }
            await megaWalkTo(work);
            last = megaNow();
            if (!atSite() || p.status !== 'gathering') { stop = 'interrupted'; break; }
            continue;
          }
          // (time passes on the world clock whether the tab is seen or not; a gap longer than a working step
          // is the computer asleep, not work)
          const step = Math.max(0, Math.min(now - last, MEGA_MAX_STEP_MS));
          W.workedMs = Math.min(plan.mega.hours * MEGA_HOUR_MS, W.workedMs + step);
          last = now;
          if (now - savedAt > 60000 && typeof savePersistentBrainState === 'function') { savedAt = now; savePersistentBrainState(); }
          if (megaStageProgress(p, plan).frac >= 1) break;
          const why = megaWhyNotNow(p, now);
          if (why) { stop = why; break; }
          if (now - sessionStart >= MEGA_SESSION_H * MEGA_HOUR_MS) { stop = 'a break after a long session'; break; }
        }
        if (stop) {
          // he stops: what he did is kept, the materials stay at the site, and he comes back to it
          W.restUntil = megaNow() + MEGA_BREAK_H * MEGA_HOUR_MS;
          const prog = megaStageProgress(p, plan);
          if (stop !== 'interrupted') {
            state.moodTitle = `Stopped work on the ${g.title} ${g.stageName}`.slice(0, 80);
            state.speechBubble = `I'm stopping for now (${stop}). The ${g.stageName} is ${Math.round(prog.frac * 100)}% done, about ${megaHoursText(prog.leftH)} of work left.`;
          }
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
          renderAllUI();
          return stop === 'interrupted' ? 'interrupted' : 'stopped for now';
        }
        // Everything for the stage must still be his, and the stage still the next one, or nothing counts
        if (!megaStillHas()) return 'interrupted';
        // used up for real: a supply counted in uses gives one use (useUpItem); anything else, the delivery
        // itself (the rebar, the glass panels, the beacon), is built in and leaves his things (forgetItem)
        const copies = n => ownedItemNames().filter(x => x === n).length;
        alloc.forEach(a => {
          const had = copies(a.item);
          if (typeof useUpItem === 'function') useUpItem(a.item, 1, { why: `on the ${g.title}` });
          if (copies(a.item) >= had && typeof forgetItem === 'function') forgetItem(a.item);
        });
        megaClearSetDown();   // (built in: no longer lying at the site)
        // The stage is built: now (and only now) it counts
        const L = megaLongTerm();
        let finished = false;
        if (L) {
          L.lt.megaProgress[g.id] = g.stage;
          if (g.stage >= g.steps && !L.lt.megaCompleted.includes(g.id)) {
            L.lt.megaCompleted.push(g.id);
            L.lt.townEra = 1 + L.lt.megaCompleted.length;
            finished = true;
          }
          L.api.saveLongTerm(L.lt, window.localStorage);
        }
        Object.assign(p, { status: 'built', builtAt: Date.now() });
        // concrete cures before the next stage goes on it (MEGA_STAGE_WORK: cure)
        if (g.cureHours > 0) {
          state.megaCureUntil = state.megaCureUntil && typeof state.megaCureUntil === 'object' ? state.megaCureUntil : {};
          state.megaCureUntil[g.id] = megaNow() + g.cureHours * MEGA_HOUR_MS;
        }
        if (typeof bumpLifeStat === 'function') bumpLifeStat('builds');
        state.happiness = Math.min(100, state.happiness + (finished ? 20 : 10));
        state.moodEmoji = plan.emoji;
        state.moodTitle = finished ? `Finished the ${g.title}!` : `Built the ${g.title} ${g.stageName}`;
        state.speechBubble = finished ? `The ${g.title} is finished. Every stage, built with my own hands.` : `Stage ${g.stage} of ${g.steps} is done. Next I'll need the materials for the next stage.`;
        state.changedLatelySummary = state.moodTitle;
        state.diaryEntries.unshift({
          time: originLabel, location: `the ${g.title} site`, mood: `${plan.emoji} ${state.moodTitle}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I built the ${g.stageName} of the ${g.title} today (stage ${g.stage} of ${g.steps}) and used up ${usedUpText(alloc) || 'what I had'}.${finished ? ' That was the last stage: it is finished, and it is part of Kelowna now.' : ''}`
        });
        showToast(`${plan.emoji} ${state.moodTitle}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (typeof gloveJobDone === 'function') gloveJobDone();
        if (state.microPose === 'procedural_custom') state.microPose = 'normal';
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }
