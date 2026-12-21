// Job times: how long each job, machine cycle and activity takes, in GAME time (Jeremiah: "working on the lathe
// should be only a few mins of game time, building the farm can take days"). One table for home and LA; the
// basis for every value is in docs/JOB_TIMES.md. Game clock: js/worldclock.js (1 game hour = 30 real minutes),
// so durations are turned into real ms with worldHoursMs at call time, never at load.
//
// Values are game MINUTES. Keys ending in ".per" are per unit (per item, per metre, per km...); multiply with
// jobMs(key, scale, units). Long jobs (hours to days) keep their progress in state with jobWork* below, so it
// only grows while Kelo is working on it and survives save/load across game days.

const JOB_MIN_H = 60, JOB_MIN_D = 24 * 60;
const JOB_TIMES = Object.freeze({
  // --- Workshop machines (one operation each; set-up, cut and clean-up together) ---
  'woodshop.lathe.bowl': 30,          // turning a small bowl: rough, shape, sand, finish
  'woodshop.lathe.spindle': 15,       // a chair leg / spindle
  'woodshop.tablesaw.rip': 2,         // one rip cut incl. fence set-up
  'woodshop.tablesaw.crosscut': 1,
  'woodshop.mitersaw.cut': 1,
  'woodshop.bandsaw.cut': 3,
  'woodshop.planer.board': 3,         // a few passes on one board
  'woodshop.jointer.board': 2,
  'woodshop.router.edge': 5,
  'woodshop.drillpress.hole': 1,
  'woodshop.sander.panel': 10,
  'woodshop.glueup': 20,              // glue, clamp (cure time is waiting, not work)
  'woodshop.finish.coat': 15,
  'garage.oilchange': 30,
  'garage.tyre.swap': 15,             // one wheel
  'garage.brakes.axle': 60,
  'garage.service': 90,
  'garage.plasma.cut': 15,            // CAM plus a few brackets from one sheet
  'welding.tack': 1,
  'welding.joint': 10,                // one full joint, prep and bead
  'welding.frame': 180,               // a small frame / gate
  'cnc.carve': 45,
  'cnc.cut.part': 15,
  'glass.blow.piece': 30,             // gather, shape, transfer a small cup (annealing overnight is waiting)
  'glass.fuse.panel': 30,             // lay-up only; the kiln fires on its own
  'electronics.solder.board': 30,
  'electronics.repair': 45,
  'additive.print.small': 2 * JOB_MIN_H,  // FDM print, small part
  'additive.print.large': 8 * JOB_MIN_H,
  'printer.page': 0.2,                // paper printer, one page (~12 s)
  'printer.job': 2,
  'paint.canvas': 3 * JOB_MIN_H,      // one painting session
  'forklift.pallet.move': 3,
  'assembly.small': 30,
  'assembly.vehicle': 3 * JOB_MIN_D,  // putting a kit vehicle together
  'workbench.fix.item': 20,
  'project.step': 45,                 // one bench step of an ordinary project (saw / assemble / finish)
  'woodshop.mill.parts': 60,          // joint, plane, rip and crosscut a project's parts
  'woodshop.furniture.small': 8 * JOB_MIN_H,  // a stool / small table, milling to finish (glue cure is waiting)
  'garage.engine.rebuild': 12 * JOB_MIN_H,
  'electronics.gadget': 3 * JOB_MIN_H,  // prototype board: design, paste, place, reflow, test, enclosure
  'glass.anneal': 12 * JOB_MIN_H,     // annealer runs on its own overnight
  'assembly.step': 30,                // one sub-assembly step of a kit build
  'assembly.inspect': 10,
  'concrete.batch': 10,               // batch one ready-mix load at the plant
  'asphalt.batch': 10,
  'concrete.pour.small': 2 * JOB_MIN_H,  // forms, pour, screed of a path or pad

  // --- Home building and land ---
  'build.shed': 2 * JOB_MIN_D,
  'build.house': 30 * JOB_MIN_D,
  'build.workshop': 10 * JOB_MIN_D,
  'build.stage.small': 4 * JOB_MIN_H, // one visible stage of a small build
  'build.stage.large': JOB_MIN_D,     // one visible stage of a large build
  'farm.build': 5 * JOB_MIN_D,        // fences, gates, field layout, barn fit-out
  'farm.fence.per': 3,                // per metre of post-and-wire fence
  'farm.plough.ha': 90,               // per hectare with a tractor
  'farm.sow.ha': 45,
  'farm.mow.ha': 40,
  'farm.bale.ha': 45,
  'farm.harvest.ha': 60,
  'farm.spray.ha': 20,
  'farm.tree.plant.per': 10,          // one bare-root tree
  'crop.grow': 90 * JOB_MIN_D,        // a field crop, sowing to ripe (~3 months)
  'crop.grow.fast': 45 * JOB_MIN_D,   // salad / radish class
  'tree.grow.fruit': 3 * 365 * JOB_MIN_D,  // first fruit
  'plant.water.per': 1,               // one pot / bed
  'plant.prune.per': 5,
  'plant.repot.per': 10,
  'firewood.split.per': 1,            // one round split
  'firewood.pile': 2 * JOB_MIN_H,     // a day's pile
  'road.lay.per': 6,                  // per metre of gravel road incl. grading
  'dig.basement': 2 * JOB_MIN_D,
  'farm.survey': 60,                  // walking the corners, pegging out
  'farm.foundation.pour': 4 * JOB_MIN_H,
  'farm.barn.stage': 2 * JOB_MIN_D,   // frame / walls / roof of the barn, one each
  'farm.house.stage': 3 * JOB_MIN_D,
  'farm.shed.stage': 6 * JOB_MIN_H,
  'farm.small.stage': 4 * JOB_MIN_H,  // bins, stand, coop, fuel tank...
  'farm.unload': 10,                  // combine unload / tip a cart
  'farm.dryer.run': 4 * JOB_MIN_H,    // grain dryer batch, runs on its own
  'farm.feed.cattle': 30,
  'farm.feed.hens': 15,
  'farm.milk.bottle': 20,
  'farm.eggs': 10,
  'farm.orchard.row': 60,             // plant and stake one orchard row
  'farm.prune.row': 30,
  'farm.pick.row': 30,
  'farm.handharvest.strip': 15,
  'firewood.fell': 20,                // fell and limb one tree
  'firewood.split.load': 25,          // buck and split 0.1 m3 by hand (landscape.js basis: 25 min)
  'veg.bed.grow': 60 * JOB_MIN_D,     // a vegetable bed, sowing to harvest
  'mine.dig.session': 2 * JOB_MIN_H,
  'blast.rock': 60,                   // drill, charge, clear the area, fire
  'quarry.strip': 60,                 // strip the topsoil off a bench with the excavator
  'quarry.load.truck': 5,             // excavator loads one dump truck

  // --- Home life ---
  'home.cook.meal': 40,
  'home.eat.meal': 20,
  'home.tidy.room': 15,
  'home.laundry': 60,
  'home.charge.full': 8 * JOB_MIN_H,
  'home.sleep': 8 * JOB_MIN_H,
  'home.doze': 60,                    // collapsed where he stood until he can go on
  'home.drink': 2,
  'home.eat.snack': 5,
  'home.warm.fire': 20,
  'hobby.practice': 60,
  'pastime.fishing': 60,
  'pastime.music': 30,
  'pastime.swim': 30,
  'pastime.campfire': 60,
  'pastime.stars': 30,
  'companion.chat': 3,
  'companion.pet': 2,
  'companion.fetch': 10,
  'maint.tow.hookup': 15,
  'shop.list.item': 5,
  'shopmaker.cast.pour': 30,
  'shopmaker.cook.ingredient': 3,
  'shopmaker.sit': 15,
  'shopmaker.flowers': 15,
  'upgrade.build': 30,
  'home.read': 60,
  'home.hobby.session': 90,
  'shop.serve.customer': 3,
  'shop.restock': 30,
  'shopmaker.item': 60,

  // --- Los Angeles ---
  'la.shop.browse': 15,
  'la.shop.tryon': 5,                 // one outfit in the fitting room
  'la.shop.pay': 2,
  'la.cafe.order': 3,
  'la.cafe.meal': 30,
  'la.cafe.coffee': 15,
  'la.stall.meal': 20,
  'la.snack': 5,                      // ice cream, pretzel, lemonade
  'la.office.shift': 4 * JOB_MIN_H,
  'la.atm': 2,
  'la.park': 30,
  'la.penthouse.visit': 90,
  'la.penthouse.viewing': 45,
  'la.skylounge': 60,
  'la.viewpoint': 10,                 // pier end, observation deck
  'la.ride.wheel': 15,
  'la.ride.coaster': 5,
  'la.ride.carousel': 5,
  'la.arcade': 15,
  'la.shop.tackle': 10,
  'la.bike.rental': 10,
  'la.surf.session': 60,
  'la.audition': 30,
  'la.costume': 30,
  'la.walkoffame': 10,
  'la.studio.take': 10,               // one film take incl. reset
  'la.studio.day': 10 * JOB_MIN_H,    // a shooting day
  'la.penthouse.rest': 60,
  'la.beach.swim': 30,
  'la.pier.stroll': 20,
  'la.dealer.testdrive': 20,
  'la.dealer.lounge': 10,             // sitting in a showroom car
  'la.kuber.wait': 5,                 // pickup wait
  'la.kuber.km.per': 2,               // city driving ~30 km/h incl. lights
  'la.train.board': 2
});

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
