// Kelo-bot-1 — js/farm2.js
// Loaded after farm2models.js. Stage 2 of his farm: a mixed farm round the grain. One long plan on his
// agenda ("Grow a mixed farm", ref farm:mixed): read up, lay out the orchard, the vegetable plots, the
// pasture and the hay field, order and build the new buildings (pump house, packing shed and cooler, hay
// shed, coop, barn stalls, milk house with a robot milker), fence the pasture, get the compact tractor and
// the hay and garden implements, plant the orchard and bring the animals home. Then every year a task
// (kind farmmixed, ref farm:mixedyear:<year>) in which he picks the most urgent chore himself each time:
// feeding (his own hay and grain, mixed), sick animals, eggs, milk, the hay chain (mow, ted, rake, bale,
// haul), the plots (till, plant, water, weed, dig, wash and pack), the orchard (prune, spray, pick), the
// pasture, selling (stand and website) and, every autumn, the feed budget that drives what he orders or
// sells. Supplies come through the Post Office on the same list cards as stage 1. Numbers: js/farmlife.js.

// --- What he learns, drives and parks ---------------------------------------------------------------------
if (typeof GROUND_JOBS !== 'undefined') {
  GROUND_JOBS.mixedfarm = {
    title: 'running a mixed farm: orchard, market garden, livestock and hay', wiki: ['Orchard', 'Market garden', 'Dairy cattle', 'Hay'],
    learned: 'A mixed farm feeds itself: hay cut at first flower, dried, raked and baled, grain rolled into the cows\' ration, manure back on the land. Fruit trees bear after a few years if they are pruned each winter; vegetables want water, clean rows and a cool room after harvest. Animals need feed, water and a look every day.',
    tools: [], materials: []
  };
}
if (typeof GEAR_KNOWHOW !== 'undefined' && !GEAR_KNOWHOW.some(r => r.key === 'farmcompact')) GEAR_KNOWHOW.unshift({ key: 'farmcompact', re: FARM_MACHINES.compact.re, label: 'a compact tractor', wiki: 'Tractor', how: 'Low and narrow for the orchard alleys and the beds; the loader for bales and bins, the PTO for the tiller and the sprayer fan.', fuel: 'diesel' });
if (typeof VEHICLE_TYPES !== 'undefined') VEHICLE_TYPES.unshift({ kind: 'farmcompact', re: FARM_MACHINES.compact.re, mode: 'land', speed: FARM_MACHINES.compact.speed, scale: 1, seatY: 1.6 });
if (typeof VEHICLE_KIND_WORDS !== 'undefined') VEHICLE_KIND_WORDS.farmcompact = 'compact tractor';
if (typeof VEHICLE_TERRAIN !== 'undefined') VEHICLE_TERRAIN.farmcompact = { max: 0.55, road: 0.6, text: 'orchard alleys, the plots, the yard and the lane' };
FARM_VEHICLE_KINDS.add('farmcompact');
// The compact tractor lives on the open strip behind the packing shed, up the gap from its tools. (Between the grain bins and the
// hens' run, by the well, it had 2.5 m to get in: from the row of tools it went all the way round the machine shed and jammed at the
// ditch, 2026-12-23. Before that its bay was in the first grain bin.)
// (behind the packing shed, not the hay shed: there it stood in the feed mixer's way to the mill)
const FARM2_COMPACT_BAY = [12, 97.5];
if (typeof parkingSlotsFor === 'function') {
  const farm2OrigSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name = '') {
      if (type && type.kind === 'farmcompact' && farmSite()) {
        const p = farmWorld(...FARM2_COMPACT_BAY);
        return [[p.x, p.z]];
      }
      return farm2OrigSlots(type, name);
    };
}
// Stage 2 implements stand in a row north of the machine shed; the roller mill sits in the workshop corner
// (each by its own width, 0.6 m between them: 3.6 m apart the tedder, the rake and the baler stood in one another)
// (the tiller after the root lifter: at 7.6 it stood in the mouth of the lane beside the machine shed, whoever came out of it was held by it and gave a
// turn up, and no way back into the lane was found, BUG-490. It, the orchard sprayer and the round baler stood behind the barn for a day: there the hay
// wagon had to shunt round them, 50 s each way, and the row had a gap of 20 m, 2026-12-24)
// (the tedder and the rake, 5.2 and 6.6 m wide, in the front yard by the field road: from behind the machine shed the ways out are 4.5 m wide)
const FARM2_IMPL_ROW = { tiller: 21, planter: 10.9, cultivator: 14.2, digger: 17.4, squarebaler: 20, mower: 11, tedder: 39.2, rake: 45.9, baler: 29.8, airblast: 24.6, balewagon: 27, mixer: 37 };
// (the compact tractor's tools and the mower nearer the machine shed: 6 m before the packing shed's wall there was no lining up square
// to them, he set the tiller down crosswise and it jumped round 4 u (BUG-380); nearer still and the sprayer stands in the shed's wall)
// (and the hay tools as near to it as each is deep: before the hay shed there was no way back with the tedder on, it jumped 5.8 u into its place, BUG-420)
const FARM2_IMPL_DM = { tiller: 75.5, planter: 75.5, cultivator: 75.5, digger: 75.5, airblast: 76, mower: 41.2, tedder: 22, rake: 22.5, baler: 76.4, squarebaler: 41.2, balewagon: 41.2, mixer: 77 };   // (they stood so close together once that the tractor could not stand square before any of them)
// (the mower, the square baler and the hay wagon, the longest, in the row before the machine shed, 14 m before them to turn in; the feed mixer behind it.
// All of these places were looked for with the way out and the way back in of each tool as tractor and tool are drawn, 2026-12-24)
function farm2ImplSpot(key) {
      if (key === 'rollermill') { const w = farmBuildingRect('workshop'); return { x: w.x - 1.5 * FARM_U * (farmSite().id === 'west' ? -1 : 1), z: w.z - 2 * FARM_U, rot: 0 }; }
      const keys = Object.keys(FARM_IMPLEMENTS).filter(k => FARM_IMPLEMENTS[k].stage2 && k !== 'rollermill'), i = Math.max(0, keys.indexOf(key));
      const p = farmWorld(FARM2_IMPL_ROW[key] || 8 + i * 3.6, FARM2_IMPL_DM[key] || 78);
      return { x: p.x, z: p.z, rot: 0 };
    }
if (typeof farmImplParkSpot === 'function') {
  const farm2OrigImplSpot = farmImplParkSpot;
  farmImplParkSpot = function (key) { return FARM_IMPLEMENTS[key] && FARM_IMPLEMENTS[key].stage2 ? farm2ImplSpot(key) : farm2OrigImplSpot(key); };
}
// Stage 1's machine list keeps to stage 1's implements; stage 2's have their own list
if (typeof farmMachineListLines === 'function') {
  const farm2OrigMachineLines = farmMachineListLines;
  farmMachineListLines = function () { return farm2OrigMachineLines().filter(l => !(l.fk === 'impl' && FARM_IMPLEMENTS[l.key] && FARM_IMPLEMENTS[l.key].stage2)); };
}

// --- Small helpers ------------------------------------------------------------------------------------------
function farm2W(xm, dm) { return farmWorld(xm, dm); }
function farm2RectWorld(R) {
      const a = farmWorld(R.x0, R.d0), b = farmWorld(R.x1, R.d1);
      return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) };
    }
function farm2Fmt(n, unit) { return `${n >= 100 ? Math.round(n) : Math.round(n * 10) / 10}${unit ? ' ' + unit : ''}`; }
function farm2Money(n) { return typeof formatCAD === 'function' ? formatCAD(n) : '$' + Math.round(n); }
function farm2Task() { return agendaGet('farm:mixed'); }
function farm2YearTask() { return agendaOpenTasks().find(t => t.kind === 'farmmixed') || null; }
function farm2Earn(amount, what) {
      const F = farmState(), X = farm2State();
      F.earnings = Math.round((F.earnings + amount) * 100) / 100;
      X.earned = Math.round(((X.earned || 0) + amount) * 100) / 100;
      F.sold.unshift({ what: String(what).slice(0, 80), price: Math.round(amount * 100) / 100, day: Math.floor(farmDayNow()) });
      if (F.sold.length > 40) F.sold.length = 40;
    }
// Work that runs a field pass on a plot needs the shared farm lock, like stage 1's jobs
async function farm2Locked(fn) {
      if (farmBusy) return false;
      farmBusy = 'mixed'; state.isPracticing = true;
      try { return await fn(); }
      finally { farmBusy = null; state.isPracticing = false; state.microPose = 'normal'; if (typeof setCarriedObject === 'function') setCarriedObject(null); if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding)); }
    }

// --- Parts lists (the same Post Office list card as stage 1: farm: true joblist requests) -----------------
function farm2Line(key, qty, why) { const s = FARM_SUPPLIES[key]; return { id: 's-' + key, fk: 'supply', key, name: s.ask, qty: Math.max(1, Math.ceil(qty)), unit: '×', kind: 'c', why }; }
function farm2SendList(listKey, title, icon, question, lines) {
      const req = farmSendList(listKey, title, icon, question, lines);
      const t = farm2Task(), y = farm2YearTask();
      if (req) [t, y].filter(Boolean).forEach(x => { x.data.reqIds = [...new Set([...(x.data.reqIds || []), req.id])]; });
      return req;
    }
function farm2BuildListLines() {
      const lines = [];
      FARM2_BUILD_ORDER.forEach(k => FARM_BUILDINGS[k].parts.forEach(([name, qty, kind], i) => lines.push({ id: `p-${k}-${i}`, fk: 'part', b: k, key: k, name, qty, unit: '×', kind: kind === 'c' ? 'c' : 'tool', why: FARM_BUILDINGS[k].label })));
      const P = FARM2_LAYOUT.pasture, perM = 2 * ((P.x1 - P.x0) + (P.d1 - P.d0));
      lines.push(farm2Line('posts', perM / 3 / 50 + 0.4, `${Math.round(perM)} m of pasture fence, a post every 3 m`));
      lines.push(farm2Line('wire', perM * 3 / 330, 'three strands of high-tensile wire round the pasture'));
      lines.push(farm2Line('gates', 2, 'the pasture gate and the hen-run gate'));
      lines.push({ id: 't-trough', fk: 'tool', name: 'A 1100 L galvanized stock tank with a float valve', re: 'stock tank', qty: 1, unit: '', kind: 'tool', why: 'water in the pasture' });
      return lines;
    }
function farm2MachineListLines() {
      const lines = [{ id: 'm-compact', fk: 'machine', key: 'compact', name: FARM_MACHINES.compact.ask, qty: 1, unit: '', kind: 'vehicle', why: 'narrow enough for the orchard alleys and the beds; the loader moves bales and bins' }];
      Object.entries(FARM_IMPLEMENTS).filter(([, I]) => I.stage2).forEach(([k, I]) => lines.push({ id: 'i-' + k, fk: 'impl', key: k, name: I.ask, qty: 1, unit: '', kind: 'tool',
        why: FARM_OPS[I.op] ? FARM_OPS[I.op].label.toLowerCase() : { haulhay: 'hauls the bales to the hay shed', mix: 'mixes hay and rolled grain into the cows\' ration', grind: 'rolls corn and wheat for the cattle, grinds layer mash for the hens' }[I.op] || I.op }));
      lines.push({ id: 't-prune', fk: 'tool', name: 'Bypass pruning shears, loppers and a pruning saw', re: 'pruning shears|loppers', qty: 1, unit: '', kind: 'tool', why: 'winter pruning' });
      lines.push({ id: 't-pick', fk: 'tool', name: 'An orchard tripod ladder and four picking bags', re: 'tripod ladder|picking bag', qty: 1, unit: '', kind: 'tool', why: 'picking fruit' });
      lines.push({ id: 't-hmt', fk: 'tool', name: 'A hay moisture tester', re: 'hay moisture tester', qty: 1, unit: '', kind: 'tool', why: 'so I bale at 18% and not wetter' });
      return lines;
    }
function farm2OrchardTrees() {
      const L = FARM2_LAYOUT.orchard, len = L.x1 - L.x0 - 2;
      return { apple: L.rows.apple * Math.floor(len / L.treeM.apple), cherry: L.rows.cherry * Math.floor(len / L.treeM.cherry), rows: L.rows.apple + L.rows.cherry };
    }
function farm2OrchardListLines() {
      const T = farm2OrchardTrees();
      return [farm2Line('trees_apple', T.apple / 25, `${T.apple} Ambrosia trees, 11 rows at 1.2 m`), farm2Line('trees_cherry', T.cherry / 10, `${T.cherry} Sweetheart trees, 3 rows at 2.5 m`),
        farm2Line('trellis', T.rows, `${T.rows} rows of trellis, posts every 10 m`), farm2Line('guards', (T.apple + T.cherry) / 50, 'a guard on every trunk against voles'),
        farm2Line('driptape', 1, 'drip along every row'), farm2Line('compost', 1, 'in the planting holes')];
    }
function farm2PlotHa(p) { return farmFieldHa(p); }
function farm2PlotListLines(withHay) {
      const X = farm2State(), lines = [], need = {};
      FARM2_LAYOUT.plots.forEach(L => { const p = X.plots.find(q => q.id === L.id); const ha = p ? farm2PlotHa(p) : (L.x1 - L.x0) * (L.d1 - L.d0) / 10000; const C = FARM_CROPS[L.crop]; need['seed_' + L.crop] = (need['seed_' + L.crop] || 0) + C.seed * ha; });
      if (withHay) { const f = farmState().fields.find(x => x.id === FARM2_LAYOUT.hayField) || farm2HayField(); if (f) need.seed_hay = FARM_CROPS.hay.seed * farmFieldHa(f); }
      Object.entries(need).forEach(([k, amt]) => { const short = amt - farmStock(k); if (short > 0.01) lines.push(farm2Line(k, short / FARM_SUPPLIES[k].per, `${farmFmt(k, amt)} of ${FARM_SUPPLIES[k].label}`)); });
      if (farmStock('compost') < 5) lines.push(farm2Line('compost', 1, 'worked into the beds'));
      if (farmStock('driptape') < 1500) lines.push(farm2Line('driptape', 1, 'a line down every bed'));
      if (farmStock('boxes') < 100) lines.push(farm2Line('boxes', 1, 'to pack what I harvest'));
      return lines;
    }
function farm2AnimalListLines() {
      const S = FARM2_STOCKING, lines = [];
      ['dairy', 'beef', 'hen'].forEach(k => lines.push({ id: 'a-' + k, fk: 'animal', key: k, name: FARM_ANIMALS[k].ask, qty: S[k], unit: '×', kind: 'vehicle', why: { dairy: 'milk, bottled in the milk house', beef: 'calves raised for grass-fed beef', hen: 'eggs for the stand' }[k] }));
      [['mineral', 2, 'free-choice and in the ration'], ['premix', 4, 'the protein in the layer mash'], ['oyster', 1, 'shells for the eggs'], ['vetkit', 1, 'for whoever gets sick'],
       ['bedding', 1, 'stalls and nest boxes'], ['cartons', 1, 'eggs'], ['bottles', 1, 'milk'], ['netwrap', 1, 'round bales'], ['twine', 1, 'small squares']].forEach(([k, q, why]) => lines.push(farm2Line(k, q, why)));
      // a new farm has no hay of its own and little grain: the first month's feed comes with the animals (they stood before empty bunks till he had ordered it)
      const bins = farmState().bins, grain = ((bins.corn?.t || 0) + (bins.wheat?.t || 0)) * 1000, hay = (S.dairy * FARM_ANIMALS.dairy.hayKg + S.beef * FARM_ANIMALS.beef.hayKg) * 30, mash = S.hen * FARM_ANIMALS.hen.feedKg * 30;
      if (farm2HayKg() + farmStock('hay_bought') * 450 < hay) lines.push(farm2Line('hay_bought', hay / 4500, 'hay till my own first cut'));
      if (grain + farmStock('layerfeed') < mash) lines.push(farm2Line('layerfeed', mash / 500, 'feed for the hens till my own grain is in'));
      return lines;
    }
// Opening a mixed-farm kit: the parcel holds the bill of sale and the haul booking; the animals themselves come
// on the livestock hauler to the farm (js/farmhaul.js), and he meets it there (the rest is stage 1's code)
if (typeof farmOpenKit === 'function') {
  const farm2OrigOpenKit = farmOpenKit;
  farmOpenKit = async function (parcel, req) {
      const animals = [];
      (parcel.jobKit.lines || []).forEach(([id, qty]) => { const l = req.lines.find(x => x.id === id); if (l && l.fk === 'animal') animals.push([l, qty]); });
      const r = await farm2OrigOpenKit(parcel, req);
      animals.forEach(([l, qty]) => { farm2AnimalsArrive(l.key, qty); l.got = Math.min(l.qty, (l.got || 0) + qty); });
      return r;
    };
}
function farm2AnimalsArrive(kind, qty) {
      const X = farm2State();
      X.incoming.push({ kind, qty, day: Math.floor(farmDayNow()) });
      farm2Log(`${qty} ${FARM_ANIMALS[kind].label.toLowerCase()}${qty > 1 ? 's' : ''} bought: they come on the livestock hauler`);
    }
// The building parts of stage 2 are on their own list
if (typeof farmPartsHere === 'function') {
  const farm2OrigPartsHere = farmPartsHere;
  farmPartsHere = function (key, concreteOnly = false) {
      if (!(FARM_BUILDINGS[key] && FARM_BUILDINGS[key].stage2)) return farm2OrigPartsHere(key, concreteOnly);
      const req = (state.requestsToUser || []).filter(r => r.farm && r.farmList === 'mixed-buildings').sort((a, b) => b.listRev - a.listRev)[0];
      if (!req) return false;
      return req.lines.filter(l => l.b === key && (!concreteOnly || l.kind === 'c')).every(l => farmLineGot(l) >= l.qty);
    };
}
if (typeof farmBuildingDone === 'function') {
  const farm2OrigBuildingDone = farmBuildingDone;
  farmBuildingDone = function (key) {
      const say = {
        well: 'The well is drilled, 60 m, and the pump house is up over it: pump, pressure tank, the drip manifold with its filter and timer. Water for the orchard, the plots and the animals.',
        packshed: 'The packing shed is finished: a walk-in cooler at 1 °C, the barrel washer, stainless sinks and a packing table. Fruit and vegetables keep for months in there.',
        hayshed: 'The hay shed is up: twelve poles and a steel roof. Hay stacked under it stays dry all winter.',
        coop: 'The chicken coop is built: nest boxes, roosts, a pop door that opens with the light, and a fenced run.',
        stalls: 'The barn is fitted out for cows: free stalls with rubber mats, headlocks along the feed alley, frost-free waterers and a calving pen.',
        milkhouse: 'The milk house is done: the milking robot, a 1000 L cooled bulk tank, a 100 L pasteurizer and the bottle filler. The cows can milk themselves when they like.'
      }[key];
      if (!say) return farm2OrigBuildingDone(key);
      farmDiary(`Finished the ${FARM_BUILDINGS[key].label.toLowerCase()}`, FARM_BUILDINGS[key].emoji, say);
      farm2Refresh3D(true);
    };
}

// --- The plan: "Grow a mixed farm" ------------------------------------------------------------------------
const FARM2_PLAN = [
  ['research', 'Read up on orchards, market gardens, livestock and hay'], ['layout', 'Lay out the orchard, plots, pasture and hay field'],
  ['buildlist', 'Send the list for the new buildings and the pasture fence'],
  ...FARM2_BUILD_ORDER.map(k => ['b:' + k, { well: 'Drill the well and build the pump house', packshed: 'Build the packing shed and cooler', hayshed: 'Put up the hay shed', coop: 'Build the chicken coop', stalls: 'Fit stalls into the barn', milkhouse: 'Build the milk house' }[k]]),
  ['pasture', 'Fence the pasture and set the water tank'], ['machinelist', 'Send the list for the compact tractor and the implements'],
  ['orchardlist', 'Order the fruit trees and the trellis'], ['orchard', 'Plant the orchard'], ['plotlist', 'Order seed for the plots and the hay'],
  ['animallist', 'Order the cows and the hens'], ['animals', 'Bring the animals home'], ['year', 'Start the first year of the mixed farm']
];
const FARM2_GOAL = { id: 'farm2', title: 'Grow a mixed farm: orchard, vegetables, livestock and hay', emoji: '🐄',
  why: 'Grain is only half a farm. I want fruit trees, a vegetable garden, cows and hens, and hay and feed from my own fields for them.',
  steps: FARM2_PLAN.map(s => s[1]) };
window.KELO_FARM2_GOAL = FARM2_GOAL;
function farm2Ready() { const t = agendaState().tasks.find(x => x.ref === 'farm:main'); return Boolean(t && t.status === 'done'); }
function farm2StartGoal(why = '') {
      const X = farm2State();
      if (farm2Task()) return farm2Task();
      if (!farm2Ready()) return null;
      if (X.startedAt && agendaState().tasks.find(t => t.ref === 'farm:mixed' && t.status === 'done')) return null;
      X.startedAt = X.startedAt || Date.now();
      X.lastDay = Math.floor(farmDayNow());
      const t = agendaAdd({ ref: 'farm:mixed', kind: 'farm2', title: FARM2_GOAL.title, emoji: FARM2_GOAL.emoji, priority: 3, why: why || FARM2_GOAL.why, steps: FARM2_GOAL.steps, data: {} });
      farm2GoalAdopt();
      farmDiary('The next part of the farm', '🐄', `The grain is growing, and the north-west corner of the farm is still empty. I want a real mixed farm: an orchard of apples and cherries, a market garden, a few Jersey and Angus cows and a flock of hens, and hay from the north field to feed them, with my own corn and wheat rolled into their ration. ${FARM2_PLAN.length} steps on my list.`);
      return t;
    }
function farm2PlanStepIndex(key) { return FARM2_PLAN.findIndex(s => s[0] === key); }
async function farm2RunPlan(t) {
      if (farmBusy || !t || agendaClosed(t)) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      const key = FARM2_PLAN[t.step][0], X = farm2State();
      if (key === 'research') {
        if (!jobKnown('mixedfarm')) { const r = await researchJob('mixedfarm', 'Reading Up on Mixed Farming'); if (!jobKnown('mixedfarm')) return r === false ? false : 'researching'; }
        agendaStep(t.id, 1, 'I read how orchards, market gardens, cows, hens and hay fit together. Next: where each goes.');
        return true;
      }
      farmBusy = t.id; state.isPracticing = true;
      try {
        if (key === 'layout') return await farm2DoLayout(t);
        if (key === 'buildlist') {
          const req = farm2SendList('mixed-buildings', 'Farm list: mixed-farm buildings and fence', '🏗️', 'Six buildings for the mixed farm: a well and pump house, a packing shed with a walk-in cooler, a hay shed, a chicken coop, stalls in the barn and a milk house with a milking robot. And the pasture fence. These are the real parts.', farm2BuildListLines());
          farmSay('Farm list: the mixed farm', '📮', req ? `I sent the list for the new buildings: ${req.lines.length} lines.` : 'Everything for the new buildings is here already.');
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key.startsWith('b:')) {
          const b = key.slice(2);
          const r = await farmBuildStep(b);
          if (r === true) { agendaStep(t.id, t.step + 1, `${FARM_BUILDINGS[b].label} done.`); farm2Refresh3D(true); return true; }
          if (r && typeof r === 'object') { agendaWait(t.id, { ...r, test: 'farmPlanCheck' }); return 'waiting'; }
          return true;
        }
        if (key === 'pasture') {
          const r = await farm2FencePasture();
          if (r === true) { agendaStep(t.id, t.step + 1, 'The pasture is fenced and watered.'); return true; }
          agendaWait(t.id, { ...r, test: 'farmPlanCheck' }); return 'waiting';
        }
        if (key === 'machinelist') {
          if (!farmListRequest('mixed-machines')) farm2SendList('mixed-machines', 'Farm list: compact tractor and implements', '🚜', 'A compact tractor for the orchard and the plots, the hay line (mower-conditioner, tedder, rake, round and square balers, a hay wagon), the garden implements, an airblast sprayer, a TMR mixer and a roller mill for the feed.', farm2MachineListLines());
          if (!farmListDone('mixed-machines') || heavyArrivalsDue()) { agendaWait(t.id, { type: 'delivery', label: 'the compact tractor and the implements', test: 'farmPlanCheck' }); return 'waiting'; }
          const v = farmMachineOf('compact');
          if (v && !state.knowHow[(knowHowRule(v.name) || {}).key]) doWhenFree(() => learnToUse(v.name, 'Learning the Compact Tractor'), { key: 'learn:' + v.name });
          farmDiary('The mixed-farm machines are here', '🚜', 'The compact tractor with its loader, the mower-conditioner, the tedder, the wheel rake, both balers, the hay wagon, the tiller, the planter, the cultivator, the digger, the orchard sprayer, the TMR mixer and the roller mill. A whole second fleet.');
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'orchardlist') {
          farm2SendList('mixed-orchard', 'Farm list: fruit trees and trellis', '🍎', `${farm2OrchardTrees().apple} apple and ${farm2OrchardTrees().cherry} cherry trees for a tall-spindle orchard, with the trellis, guards and drip.`, farm2OrchardListLines());
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'orchard') {
          const r = await farm2PlantOrchard();
          if (r === true) { agendaStep(t.id, t.step + 1, 'The orchard is planted.'); return true; }
          // (the cows and hens do not wait for it: a farm finished in winter had its stalls and coop empty for eighty days. The trees go in from the year's chores, js/farm2year.js)
          if (r && !r.retry) { X.orchardLater = true; agendaStep(t.id, t.step + 1, `The orchard has to wait for ${r.label}. The animals come first.`); return true; }
          agendaWait(t.id, { ...r, test: 'farmPlanCheck' }); return 'waiting';
        }
        if (key === 'plotlist') {
          const lines = farm2PlotListLines(true);
          if (lines.length) farm2SendList('mixed-plots-first', 'Farm list: seed for the plots and the hay', '🥕', 'Yukon Gold seed potatoes, carrot, squash and bean seed for the four plots, alfalfa-grass seed for the north field, compost, drip tape and produce boxes.', lines);
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'animallist') {
          if (!farmListRequest('mixed-animals')) farm2SendList('mixed-animals', 'Farm list: cows, hens and their supplies', '🐄', `${FARM2_STOCKING.dairy} bred Jersey cows, ${FARM2_STOCKING.beef} bred Angus cows and ${FARM2_STOCKING.hen} laying hens, with mineral, premix, oyster shell, vet supplies, bedding, cartons and bottles. The stalls and the coop are ready.`, farm2AnimalListLines());
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'animals') {
          if (!farmListDone('mixed-animals', l => l.fk === 'animal')) { agendaWait(t.id, { type: 'delivery', label: 'the cows and the hens', test: 'farmPlanCheck' }); return 'waiting'; }
          const wr = await farm2WelcomeAnimals();
          if (wr && wr !== true && typeof wr === 'object') { agendaWait(t.id, { ...wr, test: 'farmPlanCheck' }); return 'waiting'; }
          agendaStep(t.id, t.step + 1, '');
          return true;
        }
        if (key === 'year') {
          farm2StartYear('The mixed farm is set up: now its first year');
          agendaDone(t.id, `The mixed farm is set up: ${X.orchardLater ? 'the orchard to be planted in its season' : `an orchard of ${X.orchard.planted.apple + X.orchard.planted.cherry} trees`}, four plots, ${farm2Cattle().length} cattle and ${X.flock.n} hens, the north field going to hay.`);
          farmDiary('The mixed farm is set up', '🐄', `${X.orchardLater ? 'The orchard goes in when its time comes' : 'Orchard planted'}, plots laid out, the pasture fenced, ${farm2Cattle().length} cows in the barn and ${X.flock.n} hens in the coop. From now on I decide each day what needs doing most: the animals first, then whatever the season and the weather call for.`);
          return true;
        }
        return false;
      } finally { farmBusy = null; state.isPracticing = false; state.microPose = 'normal'; if (typeof setCarriedObject === 'function') setCarriedObject(null); if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding)); }
    }
// Lay out: stakes at the orchard, plots and pasture corners; the four plots become fields of his; the north
// field is marked for hay (it goes over once its grain is off)
async function farm2DoLayout(t) {
      const X = farm2State(), F = farmState();
      const O = FARM2_LAYOUT.orchard, P = FARM2_LAYOUT.pasture;
      farmSay('Laying out the mixed farm', '📐', 'Tape and stakes: the orchard rows north of the yard, four vegetable plots beyond them, the pasture along the field road, and the north field for hay.');
      if (typeof holdJobTool === 'function') await holdJobTool(/total station|survey|tape/i, 'normal');
      for (const [xm, dm] of [[O.x0, O.d0], [O.x1, O.d1], [P.x0, P.d0], [P.x1, P.d1]].slice(0, farmFastK() > 1 ? 2 : 4)) { const p = farm2W(xm, dm); if (!(await farmGo({ x: p.x, z: p.z }, 240000))) return false; await farmPause(jobMinutesMs(3)); }
      FARM2_LAYOUT.plots.forEach(L => {
        if (X.plots.some(p => p.id === L.id)) return;
        const r = farm2RectWorld(L), p = farmNewField(L.id, L.name, r);
        p.use = 'vegetable'; p.planned = L.crop; p.plan = L.crop; p.w = 0.3;
        X.plots.push(p);
      });
      X.hayPlanned = FARM2_LAYOUT.hayField;
      X.laidOut = true;
      farm2ClaimHayField();
      farmBuildStakes();
      farm2Refresh3D(true);
      X.plots.forEach(p => farmRefreshFieldLook(p));
      farmDiary('Laid out the mixed farm', '📐', `Staked it all out. The orchard: ${farm2OrchardTrees().rows} rows, 3.5 m apart, east-west for the sun. Four plots of about ${Math.round(farm2PlotHa(X.plots[0]) * 10000)} m² each for potatoes, carrots, squash and beans. A ${Math.round(farm2PastureHa() * 100) / 100} ha pasture beside the field road. And the north field (${Math.round(farmFieldHa(F.fields.find(f => f.id === FARM2_LAYOUT.hayField) || F.fields[0] || { x0: 0, x1: 1, z0: 0, z1: 1 }) * 100) / 100} ha) goes to alfalfa-grass hay after this crop: the cows need it more than the bins do.`);
      agendaStep(t.id, t.step + 1, '');
      return true;
    }
// The pasture fence: a post every 3 m with the driver, three strands of wire, a gate and a water tank
async function farm2FencePasture() {
      const X = farm2State();
      if (!hasItem(/post driver/i)) return { type: 'delivery', label: 'the fence post driver' };
      if (farmStock('posts') < 1 || farmStock('wire') < 1) return { type: 'delivery', label: 'fence posts and wire for the pasture' };
      if (!hasItem(/stock tank/i)) return { type: 'delivery', label: 'the stock tank for the pasture' };
      const card = () => farmSay('Fencing the pasture', '🪵', 'A post every 3 m with the driver, three strands of high-tensile wire, the gate by the yard and a stock tank with a float.');
      card();
      if (typeof holdJobTool === 'function') await holdJobTool(/post driver/i, 'normal');
      const P = FARM2_LAYOUT.pasture, o = 0.7, corners = [[P.x0 - o, P.d0 - o], [P.x0 - o, P.d1 + o], [P.x1 + o, P.d1 + o], [P.x1 + o, P.d0 - o], [P.x0 - o, P.d0 - o]];   // (o: metres outside the wire: on its line the corner post stood in him)
      const k = farmFastK();
      // (post by post as the farm's own fence, js/farmfence.js, a game minute and a half each. He walked along a side and then stood at its end for as long as the whole
      // side takes, seventeen minutes of play, BUG-696. X.pasture.fenced, saved: the sides done and how far along this one, as farm2BuildFences draws it)
      const line = [[P.x0, P.d0], [P.x0, P.d1], [P.x1, P.d1], [P.x1, P.d0], [P.x0, P.d0]], gate = farm2W(P.gateX, P.d0), session = typeof worldHoursMs === 'function' ? worldHoursMs(2) : Infinity;
      let worked = 0;
      for (let i = Math.floor(X.pasture.fenced * 4 + 1e-6); i < 4; i++) {
        const a = farm2W(...line[i]), b = farm2W(...line[i + 1]), a1 = farm2W(...corners[i]), b1 = farm2W(...corners[i + 1]);
        if (k > 1) { if (i % 2 === 0 && (!(await farmGo(a1, 240000)) || !(await farmGo(b1, 240000)))) return farmRouteWait('reaching the pasture fence'); X.pasture.fenced = (i + 1) / 4; farm2Refresh3D(true); continue; }
        const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / (3 * FARM_U))), l1 = Math.hypot(b1.x - a1.x, b1.z - a1.z) || 1, dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
        const out = Math.sign((a1.x - a.x) * -dz + (a1.z - a.z) * dx) || 1, nx = -dz * out, nz = dx * out, open = f => Math.hypot(a.x + (b.x - a.x) * f - gate.x, a.z + (b.z - a.z) * f - gate.z) < 3.5;
        const had = Math.round((X.pasture.fenced * 4 - i) * n);
        for (let j = had || i ? had + 1 : 0; j <= n; j++) {
          if (worked >= session) return { type: 'time', label: 'a rest from the fence', until: Date.now() + 6 * 60000 };
          const f = j / n, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, ms = jobMinutesMs(1.5);
          if (!open(f)) {   // (none where the gate goes)
            if (!(await farmGo({ x: x + nx * o * FARM_U, z: z + nz * o * FARM_U }, 240000))) return farmRouteWait('reaching the pasture fence');
            card();   // (the way's card was still up: "Off to work on the farm" while he drove the post)
            await farmFaceTo(Math.atan2(-nx, -nz));
            const f0 = (j - 1) / n, back = j && !open((f + f0) / 2) && !open(f0) ? [a.x + (b.x - a.x) * f0, a.z + (b.z - a.z) * f0] : null;
            if (!(await farmPostWork({ x, z, nx, nz, from: back, h: 1.2 * FARM_U + 0.05, r: 0.07 * FARM_U, wires: [0.45, 0.85, 1.2].map(h => h * FARM_U), post: 0x7a5a3a, wire: 0x9aa0a6 }, ms))) await farmTimedWork(X.pasture, 'side' + i + ':' + j, ms);
            worked += ms;
          }
          X.pasture.fenced = Math.min(1, Math.max(1e-6, (i + f) / 4));
          farm2BuildFences(); farmPostDrop();
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
          if (typeof carriedObject !== 'undefined' && !carriedObject && typeof holdJobTool === 'function') await holdJobTool(/post driver/i, 'digging');
        }
        farm2Refresh3D(true);
      }
      const per = 2 * ((P.x1 - P.x0) + (P.d1 - P.d0));
      farmUse('posts', Math.ceil(per / 3)); farmUse('wire', Math.ceil(per * 3 / 330)); farmUse('gates', 2);
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      state.microPose = 'normal';
      farmDiary('Fenced the pasture', '🪵', `${Math.round(per)} m of three-strand fence round the pasture, a gate by the yard and an 1100 L stock tank on a float valve from the well. The cows can go out on grass in the summer.`);
      return true;
    }
// The orchard put off (X.orchardLater): what it waits for, or null when he can plant it now
function farm2OrchardWait() {
      const O = farm2State().orchard, T = farm2OrchardTrees(), w = farmDayInfo(farmDayNow());
      if (farmStock('trees_apple') < 1 && O.planted.apple < T.apple) return { type: 'delivery', label: 'the apple trees' };
      if (farmStock('trees_cherry') < 1 && O.planted.cherry < T.cherry) return { type: 'delivery', label: 'the cherry trees' };
      if (farmStock('trellis') < 1 && O.trellisRows < T.rows) return { type: 'delivery', label: 'the orchard trellis' };
      // bare-root trees go in while they are dormant: early spring or late autumn, with the ground open
      if (w.frozen || (w.doy > 135 && w.doy < 280)) return { type: 'season', label: `planting time for bare-root trees, from ${farmDateText(w.doy > 135 && w.doy < 280 ? 280 : FARM_THAW_DOY)}`, until: Date.now() + 20 * 60000 / farmFastK() };
      return null;
    }
// Planting the orchard: trellis posts and wire, then a tree every 1.2 m (cherries 2.5 m), guards and drip
async function farm2PlantOrchard() {
      const X = farm2State(), O = X.orchard, L = FARM2_LAYOUT.orchard, T = farm2OrchardTrees();
      const held = farm2OrchardWait(); if (held) return held;
      const k = farmFastK();
      farmSay('Planting the orchard', '🌳', 'Trellis posts every 10 m, three wires, then the trees: graft union a hand above the soil, watered in, guard on, tied to the wire.');
      for (let r = 0; r < T.rows; r++) {
        const crop = r < L.rows.apple ? 'apple' : 'cherry', dm = L.d0 + 1.75 + r * L.rowM;
        const per = Math.floor((L.x1 - L.x0 - 2) / L.treeM[crop]);
        const rowStart = crop === 'apple' ? r * per : (r - L.rows.apple) * per;
        if (O.planted[crop] >= rowStart + per) continue;
        if (k <= 1 || r % k === 0 || r === T.rows - 1) {
          const a = farm2W(L.x0 + 1, dm), b = farm2W(L.x1 - 1, dm);
          if (k > 1 && (!(await farmGo({ x: a.x, z: a.z + 0.8 }, 240000)) ||
              !(await farmGo({ x: b.x, z: b.z + 0.8 }, 240000)))) return farmRouteWait('reaching the orchard row');
          // the row's trellis first, post by post with the driver
          if (k <= 1 && O.trellisRows <= r) {
            if (typeof holdJobTool === 'function') await holdJobTool(/post driver/i, 'normal');
            farmSay(`Planting the orchard: row ${r + 1} of ${T.rows}`, '🌳', 'The trellis first: the posts down, the wires tight.');
            const e0 = farm2W(L.x0 + 0.5, dm), e1 = farm2W(L.x1 - 0.5, dm), n = Math.max(1, Math.round(Math.hypot(e1.x - e0.x, e1.z - e0.z) / (10 * FARM_U)));
            for (let j = 0; j <= n; j++) {
              const x = e0.x + (e1.x - e0.x) * j / n;
              if (!(await farmGo({ x, z: e0.z + 1 }, 240000))) return farmRouteWait('reaching the orchard row');
              await farmFaceTo(Math.PI); state.microPose = 'digging';
              await farmTimedWork(O, 'trellis' + r + ':' + j, jobMinutesMs(2.5)); state.microPose = 'normal';
            }
            O.trellisRows = r + 1; farm2Refresh3D(true);
            if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
          }
          if (k <= 1 && typeof holdJobTool === 'function') await holdJobTool(/shovel|spade/i, 'normal');
        }
        farmSay(`Planting the orchard: row ${r + 1} of ${T.rows}`, '🌳');   // (the way's own card, "Off to work on the farm", stood through all five hours of it)
        const have = Math.floor(farmStock('trees_' + crop) + 1e-6);
        const remaining = rowStart + per - O.planted[crop], n = Math.min(remaining, have);
        // (tree by tree, a game minute each, he goes on along the row and it stands there when he has done it. He stood at the row's end for all of them together, up to
        // twenty-five minutes of play, BUG-696)
        for (let j = 0; j < (k > 1 ? 1 : n); j++) {
          const m = k > 1 ? n : 1;
          if (k <= 1) {
            const p = farm2W(L.x0 + 1 + (O.planted[crop] - rowStart + 0.5) * L.treeM[crop], dm);
            if (!(await farmGo({ x: p.x, z: p.z + 0.9 }, 240000))) return farmRouteWait('reaching the orchard row');
            await farmFaceTo(Math.PI); state.microPose = 'digging';
          }
          await farmTimedWork(O, 'plant' + r + ':' + O.planted[crop], jobMinutesMs(m)); state.microPose = 'normal';
          O.trellisRows = Math.max(O.trellisRows, r + 1);
          farmUse('trees_' + crop, m); farmUse('guards', m / 50);
          O.planted[crop] = Math.min(T[crop], O.planted[crop] + m);
          if (O.plantedDay[crop] == null) O.plantedDay[crop] = Math.floor(farmDayNow());
          farm2Refresh3D(true);
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        }
        if (n < remaining) return { type: 'delivery', label: `more ${crop} trees` };
      }
      farmUse('trellis', T.rows); farmUse('compost', 1); farmUse('driptape', 400);
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      if (typeof gainSkill === 'function') gainSkill('orcharding', 'orcharding', 5);
      farmDiary('Planted the orchard', '🌳', `${O.planted.apple} Ambrosia apple trees and ${O.planted.cherry} Sweetheart cherries in ${T.rows} rows on a trellis, every one guarded and on drip. Apples on M9 bear a little in their second year and fully by the fourth; the cherries take a year longer. Pruning every winter decides how good the fruit is.`);
      return true;
    }
async function farm2WelcomeAnimals() {
      const X = farm2State();
      if (typeof farm2ReceiveAnimals === 'function' && farm2Incoming().length) {
        const r = await farm2ReceiveAnimals();
        if (r !== true) return r;
      }
      farmSay('The animals are here', '🐄', `The hauler backed up to the pen: ${farm2Cattle().length} cows walked off the trailer into the pen, and I carried ${X.flock.n} hens to the run in their crates.`);
      await farmPause(jobMinutesMs(5));
      farmDiary('My cows and hens came home', '🐄', `${farm2Adults('dairy').map(a => a.name).join(', ')} are Jerseys, still milking; ${farm2Adults('beef').map(a => a.name).join(', ')} are Black Angus. All bred, due in the spring. ${X.flock.n} ISA Brown hens just at the point of lay. I gave each cow a look over${X.bunk > 0 ? ', filled the bunk' : ''}${X.feeder > 0 ? ' and the feeder' : ''}, and checked the waterers. They are mine to look after every day now.`);
    }
function farm2PlanBlocker(t) {
      const key = (FARM2_PLAN[t.step] || [])[0], F = farmState(), X = farm2State();
      if (!key) return null;
      if (key.startsWith('b:')) {
        const k = key.slice(2), B = FARM_BUILDINGS[k], b = F.buildings[k] || { stage: 'planned' };
        if (B.inside && (F.buildings[B.inside] || {}).stage !== 'done') return { type: 'machine', label: `the ${FARM_BUILDINGS[B.inside].label.toLowerCase()} to be finished first` };
        if ((b.stage === 'planned' || b.stage === 'staked') && B.concrete && !farmPartsHere(k, true)) return { type: 'delivery', label: `the ready-mix and rebar for the ${B.label.toLowerCase()}` };
        if (b.stage === 'curing' && !farmFoundationCured(k)) return { type: 'time', label: `the ${B.label.toLowerCase()} foundation to cure` };
        if (['planned', 'staked', 'frame', 'walls', 'roof'].includes(b.stage) && !B.concrete && !farmPartsHere(k)) return { type: 'delivery', label: `the parts for the ${B.label.toLowerCase()}` };
        if (['frame', 'walls', 'roof'].includes(b.stage) && !farmPartsHere(k)) return { type: 'delivery', label: `the parts for the ${B.label.toLowerCase()}` };
        return null;
      }
      if (key === 'pasture') {
        if (!hasItem(/post driver/i)) return { type: 'delivery', label: 'the fence post driver' };
        if (X.pasture.fenced < 1 && (farmStock('posts') < 1 || farmStock('wire') < 1)) return { type: 'delivery', label: 'fence posts and wire for the pasture' };
        if (!hasItem(/stock tank/i)) return { type: 'delivery', label: 'the stock tank for the pasture' };
        return null;
      }
      if (key === 'machinelist' && farmListRequest('mixed-machines') && (!farmListDone('mixed-machines') || heavyArrivalsDue())) return { type: 'delivery', label: 'the compact tractor and the implements' };
      // (key orchard: nothing holds it here. Not the time for it, or no trees yet: he goes on with the animals, a save made in that wait too)
      if (key === 'animals' && farmListRequest('mixed-animals') && !farmListDone('mixed-animals', l => l.fk === 'animal')) return { type: 'delivery', label: 'the cows and the hens' };
      return null;
    }
agendaRegisterKind('farm2', { label: 'mixed farm', check: t => { const b = farm2PlanBlocker(t); return b ? { waitingFor: b } : true; }, resume: t => farm2RunPlan(t) });
