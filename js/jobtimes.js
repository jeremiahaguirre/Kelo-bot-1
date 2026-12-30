// Job times: how long each job, machine cycle and activity takes, in GAME time (Jeremiah: "working on the lathe
// should be only a few mins of game time, building the farm can take days"). One table for home and LA; the
// basis for every value is in docs/JOB_TIMES.md. Game clock: js/worldclock.js (1 game hour = 30 real minutes),
// so durations are turned into real ms with worldHoursMs at call time, never at load.
//
// Values are game MINUTES. Keys ending in ".per" are per unit (per item, per metre, per km...); multiply with
// jobMs(key, scale, units). Long jobs (hours to days) keep their progress in state with jobWork* below, so it
// only grows while Kelo is working on it and survives save/load across game days.

const JOB_MIN_H = 60, JOB_MIN_D = 24 * 60;
// Jeremiah (2026-12-21): realistic but SHORT. Minutes for anything done at a bench or a machine, hours for a day's
// work at most, days only for big builds (farm buildings, the fence, mega stages). A machine that runs on its own
// keeps its real run time here; Kelo's own minutes for it are only the set-up and unload in JOB_UNATTENDED below.
const JOB_TIMES = Object.freeze({
  // --- Workshop machines (one operation each; set-up, cut and clean-up together) ---
  'woodshop.lathe.bowl': 5,           // turning a small bowl (Jeremiah: lathe ~5 game min)
  'woodshop.lathe.spindle': 3,        // a chair leg / spindle
  'woodshop.tablesaw.rip': 1,         // one cut incl. fence set-up
  'woodshop.tablesaw.crosscut': 1,
  'woodshop.mitersaw.cut': 1,
  'woodshop.bandsaw.cut': 1,
  'woodshop.planer.board': 2,         // a few passes on one board
  'woodshop.jointer.board': 1,
  'woodshop.router.edge': 2,
  'woodshop.drillpress.hole': 1,
  'woodshop.sander.panel': 5,
  'woodshop.glueup': 10,              // glue, clamp (cure time is waiting, not work)
  'woodshop.finish.coat': 10,
  'garage.oilchange': 15,
  'garage.tyre.swap': 10,             // one wheel
  'garage.brakes.axle': 30,
  'garage.service': 45,
  'garage.plasma.cut': 4,             // CAM plus a few brackets from one sheet
  'welding.tack': 1,
  'welding.joint': 2,                 // one joint, prep and bead
  'welding.frame': 60,                // a small frame / gate
  'laser.cut': 4,                     // a laser-cut part set
  'cnc.carve': 30,                    // CNC router carve (runs on its own)
  'cnc.cut.part': 10,                 // a CNC part (runs on its own)
  'glass.blow.piece': 10,             // gather, shape, transfer a small cup (annealing is waiting)
  'glass.fuse.panel': 10,             // lay-up only; the kiln fires on its own
  'glass.kiln.fire': 8 * JOB_MIN_H,   // fusing kiln cycle (runs on its own)
  'electronics.solder.board': 15,
  'electronics.repair': 20,
  'electronics.pcb.mill': 45,         // PCB mill (runs on its own)
  'electronics.pickplace': 10,        // pick-and-place machine (runs on its own)
  'electronics.reflow': 8,            // reflow oven (runs on its own)
  'additive.print.small': 2 * JOB_MIN_H,  // FDM print, small part (real machine time; runs on its own)
  'additive.print.large': 8 * JOB_MIN_H,
  'printer.page': 0.2,                // paper printer, one page (~12 s)
  'printer.job': 2,
  'paint.canvas': JOB_MIN_H,          // one painting at the easel
  'forklift.pallet.move': 3,
  'assembly.small': 15,
  'assembly.vehicle': 6 * JOB_MIN_H,  // a kit vehicle, all its steps
  'workbench.fix.item': 10,
  'project.step': 15,                 // one bench step of an ordinary project (saw / assemble / finish)
  'woodshop.mill.parts': 15,          // joint, plane, rip and crosscut a project's parts
  'woodshop.furniture.small': JOB_MIN_H,      // a stool / small table (glue cure is waiting)
  'woodshop.furniture.heavy': 150,            // a table, a wardrobe
  'garage.engine.rebuild': 3 * JOB_MIN_H,
  'electronics.gadget': 20,           // prototype board: Kelo's part (paste, place, reflow and test run on machines)
  'glass.anneal': 12 * JOB_MIN_H,     // annealer runs on its own overnight
  'assembly.step': 10,                // one sub-assembly step of a kit build
  'assembly.inspect': 5,
  'concrete.batch': 10,               // batch one ready-mix load at the plant
  'asphalt.batch': 10,
  'asphalt.bitumen.heat': 5,          // the asphalt plant's tank from cold to 160 °C (the hot-oil heater, on its own)
  'concrete.pour.small': JOB_MIN_H,   // forms, pour, screed of a path or pad
  'concrete.cure': 7 * JOB_MIN_D,     // a slab to working strength (on its own)
  'asphalt.cure': 2 * JOB_MIN_H,      // (on its own)

  // --- Home building and land ---
  'build.shed': 2 * JOB_MIN_D,
  'build.house': 30 * JOB_MIN_D,
  'build.workshop': 10 * JOB_MIN_D,
  'build.stage.small': 4 * JOB_MIN_H, // one visible stage of a small build
  'build.stage.large': JOB_MIN_D,     // one visible stage of a large build
  'farm.build': 5 * JOB_MIN_D,        // fences, gates, field layout, barn fit-out
  'farm.fence.per': 0.4,              // per metre of post-and-wire fence: 2 min a post every 5 m, a minute of play (a farm's fence is days of his, BUG-696)
  'farm.plough.ha': 30,               // per field at work speed (fix/std-job-timing: 25 passes in about 30 min)
  'farm.sow.ha': 20,
  'farm.mow.ha': 20,
  'farm.bale.ha': 25,
  'farm.harvest.ha': 30,
  'farm.spray.ha': 10,
  'farm.tree.plant.per': 1,           // one bare-root tree (js/farm2.js farm2PlantOrchard)
  'crop.grow': 90 * JOB_MIN_D,        // a field crop, sowing to ripe (~3 months, on its own)
  'crop.grow.fast': 45 * JOB_MIN_D,   // salad / radish class
  'tree.grow.fruit': 3 * 365 * JOB_MIN_D,  // first fruit
  'hay.dry': 3 * JOB_MIN_D,           // cut hay drying in the swath (on its own)
  'plant.water.per': 1,               // one pot / bed
  'plant.prune.per': 3,
  'plant.repot.per': 5,
  'firewood.split.per': 1,            // one round split
  'firewood.pile': JOB_MIN_H,         // a day's pile
  'road.lay.per': 2,                  // per metre of gravel road incl. grading
  'dig.basement': 2 * JOB_MIN_D,
  'farm.survey': 12,                  // walking the corners, pegging out (3 min a corner)
  'farm.foundation.pour': JOB_MIN_H,  // forms, pour, screed (fix/std-job-timing: 20 min + 4.5 min a m3)
  'farm.barn.stage': 2 * JOB_MIN_D,   // frame / walls / roof of the barn, one each
  'farm.house.stage': 3 * JOB_MIN_D,
  'farm.shed.stage': 6 * JOB_MIN_H,
  'farm.small.stage': 4 * JOB_MIN_H,  // bins, stand, coop, fuel tank...
  'farm.unload': 3,                   // combine unload / tip a cart
  'farm.dryer.run': 4 * JOB_MIN_H,    // grain dryer batch (13 t/h), runs on its own
  'farm.mill.run': 10 * JOB_MIN_H,    // stone mill, 400 kg of wheat at 40 kg/h, runs on its own
  'farm.feed.cattle': 15,
  'farm.feed.hens': 5,
  'farm.milk.bottle': 30,             // bottling a day's milk
  'farm.eggs': 5,
  'farm.orchard.row': 30,             // plant and stake one orchard row (its trellis and a minute a tree)
  'farm.prune.row': 4,
  'farm.pick.row': 5,
  'farm.handharvest.strip': 3,
  'firewood.fell': 5,                 // fell and limb one tree
  'firewood.split.load': 5,           // buck and split 0.1 m3 by hand
  'veg.bed.grow': 60 * JOB_MIN_D,     // a vegetable bed, sowing to harvest (on its own)
  'mine.dig.session': 15,             // five cuts: 1 min each in soil, 3 in rock
  'blast.rock': 20,                   // drill, charge, clear the area, fire
  'quarry.strip': 20,                 // strip the topsoil off a bench with the excavator
  'quarry.load.truck': 3,             // excavator loads one dump truck

  // --- Home life ---   (what he stands or sits at himself is a few minutes: realistic but short, Jeremiah 2026-12-21, BUG-252)
  'home.cook.meal': 6,
  'home.eat.meal': 5,
  'home.tidy.room': 10,
  'home.laundry': 60,                 // washer cycle (on its own)
  'home.oven.bake': 40,               // a dish in the oven (on its own)
  'home.charge.full': 8 * JOB_MIN_H,  // a battery on the charger (on its own)
  'home.sleep': 5,                    // a robot's sleep: a few minutes (Jeremiah 2026-12-21), not a night
  'home.doze': 2,                     // collapsed where he stood until he can go on
  'home.drink': 0.8,                  // (seven or eight handfuls of water: the crouch of a minute, BUG-689)
  'home.eat.snack': 3,
  'home.warm.fire': 5,
  'hobby.practice': 6,
  'pastime.look': 2,                  // sitting by the lake, a look at the flowers (js/readydeeds.js)
  'pastime.fishing': 6,
  'pastime.music': 20,
  'pastime.swim': 5,
  'pastime.campfire': 6,
  'pastime.stars': 20,
  'companion.chat': 3,
  'companion.pet': 2,
  'companion.fetch': 5,
  'maint.tow.hookup': 5,
  'shop.list.item': 5,
  'shopmaker.cast.pour': 10,
  'shopmaker.cook.ingredient': 2,
  'shopmaker.sit': 10,
  'shopmaker.flowers': 10,
  'upgrade.build': 20,
  'home.read': 30,
  'farm.shower': 4,                   // in the farmhouse (js/farmhouselife.js): a shower, the papers at the desk, a short rest with a book
  'farm.papers': 8,
  'farm.rest': 8,
  'home.hobby.session': 30,
  'shop.serve.customer': 3,
  'shop.restock': 10,
  'shopmaker.item': 30,

  'trade.counter.sell': 1,            // his surplus weighed and paid for at the Trade Counter (js/lawallet.js)

  // --- Los Angeles ---
  // (Jeremiah, short: at one spot 4 at most, a thing that moves 8, surfing 12, a studio day 20)
  'la.shop.browse': 4,
  'la.shop.tryon': 2,                 // one outfit in the fitting room
  'la.shop.pay': 0.5,
  'la.cafe.order': 1,
  'la.cafe.meal': 4,
  'la.cafe.coffee': 4,
  'la.stall.meal': 4,
  'la.snack': 3,                      // ice cream, pretzel, lemonade
  'la.office.shift': 7,               // the longest office job (ladowntown.js LA_OFFICE_JOBS: 5-7 min), one a day
  'la.atm': 1,
  'la.park': 4,
  'la.penthouse.visit': 6,            // lift, coffee, sofa, lift (the sofa under 4)
  'la.penthouse.viewing': 6,
  'la.skylounge': 6,                  // lift, binoculars, chair, lift (the chair under 4)
  'la.viewpoint': 3,                  // pier end, observation deck
  'la.ride.wheel': 8,
  'la.ride.coaster': 5,
  'la.ride.carousel': 4,
  'la.arcade': 4,
  'la.shop.tackle': 3,
  'la.bike.rental': 8,
  'la.surf.session': 12,
  'la.audition': 4,
  'la.costume': 4,
  'la.walkoffame': 4,
  'la.studio.take': 2,                // one film take incl. reset
  'la.studio.day': 20,               // a shooting day at most: audition, costume, three takes, no filler
  'la.helicopter': 4,                 // a round over LA from his own pad (js/lahelitour.js)
  'la.penthouse.rest': 4,
  'la.penthouse.swim': 4,             // lengths of his pool
  'la.penthouse.lounger': 3,
  'la.penthouse.fire': 4,
  'la.penthouse.room': 2,             // one thing he does in one of its rooms
  'la.penthouse.pad': 3,              // the view from his helipad
  'la.beach.swim': 8,
  'la.pier.stroll': 8,
  'la.dealer.testdrive': 8,
  'la.dealer.lounge': 3,              // sitting in a showroom car
  'la.kuber.wait': 3,                 // pickup wait
  'la.kuber.km.per': 2,               // city driving ~30 km/h incl. lights
  'la.train.board': 2
});

// Attended (A) or unattended (U). An unattended job's JOB_TIMES value is the machine's (or nature's) run time;
// Kelo's own minutes are only [set-up, unload]: he starts it, goes off to do other things, and comes back to
// unload. Every key not listed here is attended: Kelo's minutes are the whole time.
const JOB_UNATTENDED = Object.freeze({
  'cnc.carve': [3, 2], 'cnc.cut.part': [3, 2],
  'additive.print.small': [3, 2], 'additive.print.large': [5, 5],
  'electronics.pcb.mill': [3, 2], 'electronics.pickplace': [2, 1], 'electronics.reflow': [1, 1],
  'glass.anneal': [1, 2], 'glass.kiln.fire': [2, 2],
  'home.oven.bake': [2, 2], 'home.laundry': [3, 5], 'home.charge.full': [1, 1],
  'crop.grow': [0, 0], 'crop.grow.fast': [0, 0], 'tree.grow.fruit': [0, 0], 'veg.bed.grow': [0, 0],
  'hay.dry': [0, 0], 'concrete.cure': [0, 0], 'asphalt.cure': [0, 0], 'asphalt.bitumen.heat': [1, 0],
  'farm.dryer.run': [5, 5], 'farm.mill.run': [5, 5]
});
// Attended jobs at a machine: the machine runs the whole time he works at it (Kelo's minutes = machine minutes)
const JOB_AT_MACHINE = Object.freeze(['woodshop.lathe.bowl', 'woodshop.lathe.spindle', 'woodshop.tablesaw.rip',
  'woodshop.tablesaw.crosscut', 'woodshop.mitersaw.cut', 'woodshop.bandsaw.cut', 'woodshop.planer.board',
  'woodshop.jointer.board', 'woodshop.router.edge', 'woodshop.drillpress.hole', 'woodshop.sander.panel',
  'garage.plasma.cut', 'laser.cut', 'welding.tack', 'welding.joint', 'welding.frame', 'glass.blow.piece',
  'printer.page', 'printer.job', 'forklift.pallet.move', 'concrete.batch', 'asphalt.batch', 'farm.plough.ha',
  'farm.sow.ha', 'farm.mow.ha', 'farm.bale.ha', 'farm.harvest.ha', 'farm.spray.ha', 'farm.unload',
  'quarry.strip', 'quarry.load.truck']);

let jobTimesWarned = null;
// Game minutes for a key (unknown keys: 1 minute and one console warning, never NaN)
function jobMinutes(key) {
  const v = JOB_TIMES[key];
  if (typeof v === 'number' && isFinite(v) && v >= 0) return v;
  if (!jobTimesWarned) jobTimesWarned = new Set();
  if (!jobTimesWarned.has(key)) { jobTimesWarned.add(key); try { console.warn('jobtimes: unknown key', key); } catch (e) {} }
  return 1;
}
// Real ms for a job: game minutes -> real ms on the world clock. scale shortens it (tests, LA_TIME_SCALE,
// 1/farmFastK()); units multiplies a ".per" key.
function jobMs(key, scale = 1, units = 1) {
  const s = Number(scale), u = Number(units);
  return Math.max(0, worldHoursMs(jobMinutes(key) / 60) * (isFinite(s) ? s : 1) * (isFinite(u) ? Math.max(0, u) : 1));
}
// Split a job's time over its visible steps by weight (so the steps fill the whole time, nothing idle)
function jobStepsMs(key, weights, scale = 1, units = 1) {
  const w = (Array.isArray(weights) && weights.length ? weights : [1]).map(x => Math.max(0, Number(x) || 0));
  const sum = w.reduce((a, b) => a + b, 0) || 1, total = jobMs(key, scale, units);
  return w.map(x => total * x / sum);
}
// "about 30 min", "2 h", "3 days" for UI text
function jobLabel(key, units = 1) {
  const m = jobMinutes(key) * Math.max(0, Number(units) || 0);
  if (m < 1) return 'under a minute';
  if (m < 90) return `about ${Math.round(m)} min`;
  if (m < 36 * 60) { const h = Math.round(m / 30) / 2; return `about ${h} h`; }
  const d = Math.round(m / JOB_MIN_D * 2) / 2;
  return `about ${d} day${d === 1 ? '' : 's'}`;
}

// --- Long jobs: work time kept in state (rec is any plain object stored in the save) ---
// rec = { key, units, doneMin }: doneMin is GAME minutes of work done. Only jobWorkAdd moves it, and callers call
// it only while Kelo is actually doing the work, so the bar never runs while he stands still.
function jobWorkRec(key, units = 1) { return { key, units: Math.max(0, Number(units) || 1), doneMin: 0 }; }
function jobWorkTotalMin(rec) { return rec ? jobMinutes(rec.key) * (Number(rec.units) > 0 ? Number(rec.units) : 1) : 0; }
// Add real ms of work; returns the new fraction 0..1. Old or broken records are repaired, never thrown on.
function jobWorkAdd(rec, realMs) {
  if (!rec) return 0;
  const add = Math.max(0, Number(realMs) || 0) / worldHoursMs(1 / 60);
  rec.doneMin = Math.min(jobWorkTotalMin(rec), Math.max(0, Number(rec.doneMin) || 0) + add);
  return jobWorkFrac(rec);
}
function jobWorkFrac(rec) {
  const t = jobWorkTotalMin(rec);
  return t > 0 ? Math.max(0, Math.min(1, (Number(rec.doneMin) || 0) / t)) : 1;
}
// Which of n equal stages the job is in (0..n-1), for showing build stages
function jobWorkStage(rec, n) { const k = Math.max(1, n | 0); return Math.min(k - 1, Math.floor(jobWorkFrac(rec) * k)); }
// Real ms of work still to do (scale as in jobMs)
function jobWorkLeftMs(rec, scale = 1) {
  const left = Math.max(0, jobWorkTotalMin(rec) - (Number(rec && rec.doneMin) || 0));
  return worldHoursMs(left / 60) * (Number(scale) || 1);
}

// --- Short jobs done as a loop of visible steps ---
// Real ms still to fill for a job started at t0 (Date.now()): an activity repeats its working step (another
// look at the rack, another sip, another pass) while this is above zero, so the time is spent doing the work,
// never standing idle. Returns 0 once the job's time is used.
function jobFillLeftMs(key, t0, scale = 1, units = 1) {
  return Math.max(0, jobMs(key, scale, units) - Math.max(0, Date.now() - (Number(t0) || Date.now())));
}
// Repeat a visible step (await step(k, msLeft)) until a job started at t0 has had its time
async function jobFillLoop(key, t0, step, scale = 1, maxSteps = 80) {
  for (let k = 0; k < maxSteps && jobFillLeftMs(key, t0, scale) > 0; k++) await step(k, jobFillLeftMs(key, t0, scale));
}

// --- Attended / unattended ---
function jobIsUnattended(key) { return Object.prototype.hasOwnProperty.call(JOB_UNATTENDED, key); }
// { mode: 'A' | 'U', keloMin, machineMin, setupMin, unloadMin } in game minutes. A: Kelo's minutes are the whole
// job (machineMin the same when he works at a machine, else 0). U: the machine runs machineMin on its own and
// Kelo's minutes are only set-up plus unload.
function jobSplit(key) {
  const total = jobMinutes(key);
  if (jobIsUnattended(key)) {
    const [setupMin, unloadMin] = JOB_UNATTENDED[key];
    return { mode: 'U', keloMin: setupMin + unloadMin, machineMin: total, setupMin, unloadMin };
  }
  return { mode: 'A', keloMin: total, machineMin: JOB_AT_MACHINE.includes(key) ? total : 0, setupMin: 0, unloadMin: 0 };
}
// Real ms of Kelo's set-up / unload for an unattended job (0 for an attended one)
function jobSetupMs(key, scale = 1) { return worldHoursMs(jobSplit(key).setupMin / 60) * (Number(scale) > 0 ? Number(scale) : 1); }
function jobUnloadMs(key, scale = 1) { return worldHoursMs(jobSplit(key).unloadMin / 60) * (Number(scale) > 0 ? Number(scale) : 1); }
// A machine left running: a plain record for the save. It runs on the world clock (Date.now()), so it goes on
// while Kelo is away, and while the game is closed. ms overrides the table's run time (a batch's own size).
function jobMachineStart(key, scale = 1, units = 1, ms = null) {
  const run = Number.isFinite(ms) && ms >= 0 ? ms : jobMs(key, scale, units);
  return { key, startedAt: Date.now(), readyAt: Date.now() + run };
}
function jobMachineLeftMs(rec) { return rec && Number.isFinite(rec.readyAt) ? Math.max(0, rec.readyAt - Date.now()) : 0; }
function jobMachineReady(rec) { return !!rec && jobMachineLeftMs(rec) <= 0; }
