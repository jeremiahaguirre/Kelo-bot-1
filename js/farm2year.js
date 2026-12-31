// Kelo-bot-1 — js/farm2year.js
// Loaded after farm2.js. The mixed farm's year (agenda kind farmmixed, ref farm:mixedyear:<year>). Each
// time the task comes up he looks at the whole farm and does the chore that matters most right now
// (farm2Chores: each candidate has an urgency; the animals' feed and health come first), then the next.
// The task's four steps are the seasons; it is done when the next spring comes and a new year begins.
// Field passes on the plots and the hay field use stage 1's farmWorkField (js/farm.js): the same strips,
// hitching, fuel and parking. What each pass does to a plot is farm2OpDone below.

const FARM2_PLURAL = { apple: 'apples', cherry: 'cherries' };
const FARM2_YEAR_STEPS = [['spring', 'Spring: prune, plant the plots, calving'], ['summer', 'Summer: hay, water, weeds, cherries'], ['autumn', 'Autumn: apples, dig, feed up for winter'], ['winter', 'Winter: feed, milk, plan next year']];
function farm2SeasonIndex(d = farmDayNow()) { const s = farmDayInfo(d).season; return { Spring: 0, Summer: 1, Autumn: 2, Winter: 3 }[s]; }
function farm2StartYear(why = '') {
      const yr = worldNow().year, ref = 'farm:mixedyear:' + yr;
      if (agendaGet(ref)) return agendaGet(ref);
      const open = farm2YearTask();
      if (open) return open;
      return agendaAdd({ ref, kind: 'farmmixed', title: `Run the mixed farm (year ${yr})`, emoji: '🐄', priority: 4, why: why || 'The orchard, the plots, the hay and the animals, day by day',
        steps: FARM2_YEAR_STEPS.map(s => s[1]), data: { year: yr, startedSeason: farm2SeasonIndex(), chores: 0 } });
    }

// --- What each pass does to a plot or the hay field ---------------------------------------------------------
const FARM2_OPS = new Set(['till', 'plant', 'cultivate', 'dig', 'orchardspray', 'mow', 'ted', 'rake', 'bale', 'balesq']);
function farm2OpDone(f, opKey) {
      const X = farm2State(), d = Math.floor(farmDayNow());
      if (opKey === 'till') { f.soil = 'harrowed'; f.w = Math.max(0.02, f.w * 0.3); f.n = Math.min(220, f.n + 25); }
      if (opKey === 'plant') { f.soil = 'seeded'; f.g = 0; f.yp = 1; f.seededDay = d; f.pest = null; f.p = 0; f.w = Math.min(f.w, 0.05); f.harvestedT = 0; f.ripeDay = null; }
      if (opKey === 'cultivate') { f.w = Math.max(0.02, f.w * 0.2); f.cultivated = d; }
      if (opKey === 'dig') {
        const C = FARM_CROPS[f.crop], t = farmExpectedYield(f);
        const kg = Math.round(t * 1000);
        f.toPack = { crop: f.crop, kg };
        X.harvests = X.harvests || [];
        if (typeof bumpLifeStat === 'function') bumpLifeStat('harvests');
        X.harvests.unshift({ plot: f.name, crop: f.crop, kg, day: d, year: worldNow().year, tPerHa: Math.round(t / farmFieldHa(f) * 10) / 10 });
        if (X.harvests.length > 30) X.harvests.length = 30;
        f.history.push(f.crop); if (f.history.length > 6) f.history.shift();
        f.lastCrop = f.crop; f.crop = null; f.soil = 'stubble'; f.g = 0; f.lastKg = kg;
        X.irrigating[f.id] = false;
        farmLog(`Harvested ${kg} kg ${C ? C.label.toLowerCase() : ''} from the ${f.name.toLowerCase()}`);
      }
      if (opKey === 'mow') {
        f.swath = { t: Math.round(farm2HayYieldT(f) * 100) / 100, m: FARM_CROPS.hay.mowMoisture, q: Math.min(1, f.q || 1) * (f.g > 1.1 ? 0.85 : 1), stage: 'swath', day: d, days: 0, n: f.op ? f.op.n : 20 };
        f.g = 0.06; f.ripeDay = null; f.q = 1; f.cutsThisYear = (f.cutsThisYear || 0) + 1; f.w = Math.max(0.02, f.w * 0.8);
      }
      if (opKey === 'ted' && f.swath) f.swath.stage = 'tedded';
      if (opKey === 'rake' && f.swath) f.swath.stage = 'windrow';
      if ((opKey === 'bale' || opKey === 'balesq') && f.swath) {
        const S = f.swath, kg = S.t * 1000 * (1 - Math.max(0, S.m - 15) / 100);
        const n = opKey === 'bale' ? Math.max(1, Math.round(kg / 450)) : Math.max(1, Math.round(kg / 25));
        X.fieldBales = X.fieldBales || { round: 0, square: 0, q: 1, field: f.id };
        if (opKey === 'bale') X.fieldBales.round += n; else X.fieldBales.square += n;
        X.fieldBales.q = S.q; X.fieldBales.field = f.id;
        farmUse(opKey === 'bale' ? 'netwrap' : 'twine', n);
        X.hayLog = X.hayLog || [];
        X.hayLog.unshift({ day: d, cut: f.cutsThisYear, bales: n, kind: opKey === 'bale' ? 'round' : 'square', m: Math.round(S.m), q: Math.round(S.q * 100) });
        if (X.hayLog.length > 20) X.hayLog.length = 20;
        f.swath = null;
      }
      f.op = null;
      farmLog(`${FARM_OPS[opKey] ? FARM_OPS[opKey].label : opKey} done: ${f.name}`);
      farmRefreshFieldLook(f);
      farm2Refresh3D(true);
    }
if (typeof farmFieldOpDone === 'function') {
  const farm2OrigOpDone = farmFieldOpDone;
  farmFieldOpDone = function (f, opKey) { return FARM2_OPS.has(opKey) ? farm2OpDone(f, opKey) : farm2OrigOpDone(f, opKey); };
}
// The crop is gone behind the mower and the digger, strip by strip (as behind the combine)
if (typeof farmHarvestedAt === 'function') {
  const farm2OrigHarvestedAt = farmHarvestedAt;
  farmHarvestedAt = function (f, x, z) {
      const op = f.op;
      if (op && (op.key === 'mow' || op.key === 'dig')) {
        const n = op.n, i = Math.max(0, Math.min(n - 1, Math.floor((f.z1 - z) / ((f.z1 - f.z0) / n))));
        return Boolean(op.done[i] || (op.cur === i && farmStripPartDone(f, op, i, x)));
      }
      return farm2OrigHarvestedAt(f, x, z);
    };
}
// A field pass on one of his plots (or the hay field, or the orchard alleys)
async function farm2Pass(f, opKey) {
      const O = FARM_OPS[opKey];
      if (['mow', 'ted', 'rake', 'bale', 'balesq', 'plant', 'orchardspray'].includes(opKey) && typeof isRaining === 'function' && isRaining()) return { type: 'weather', label: `dry weather to ${O.verb}`, until: Date.now() + 15 * 60000 / farmFastK() };
      if (farmDayInfo(farmDayNow()).frozen && opKey !== 'dig') return { type: 'season', label: `the ground to thaw (${farmDateText(FARM_THAW_DOY)})` };
      return farmWorkField(f, opKey);
    }
// The orchard as a "field" of alleys for the airblast sprayer (rows run east-west, 3.5 m apart)
function farm2OrchardField() {
      const X = farm2State();
      if (!X.orchardField) { const r = farm2RectWorld(FARM2_LAYOUT.orchard); X.orchardField = { id: 'orch', name: 'Orchard', use: 'orchard', ...r, soil: 'sod', crop: null, g: 0, w: 0, p: 0, history: [], op: null }; }
      return X.orchardField;
    }

// --- The chores: every candidate with its urgency -------------------------------------------------------------
function farm2Chores() {
      const X = farm2State(), F = farmState(), d = farmDayNow(), w = farmDayInfo(d), doy = w.doy, yr = worldNow().year, day = Math.floor(d);
      const out = [], add = (score, key, label, run) => out.push({ score, key, label, run });
      // Rank only field jobs that can start now. Passes still recheck after travel.
      const workable = op => farmFieldWorkable(op, d).ok;
      const cattle = farm2Cattle(), B = farm2FeedBudget(d);
      // a machine of his he can't drive yet: he learns it first (nothing on the plots happens without it)
      const unlearned = state.vehicles.find(v => FARM_VEHICLE_KINDS.has((vehicleTypeFor(v.name) || {}).kind) && knowHowRule(v.name) && !state.knowHow[knowHowRule(v.name).key]);
      if (unlearned) add(72, 'learn', `Learn to drive the ${farmPlain(unlearned.name).replace(/ with .*$/, '')}`, () => farm2Learn(unlearned));
      // what is on its way or waiting to go: the hauler with bought animals, sold ones, supplies at the Post Office
      if (typeof farm2Incoming === 'function' && farm2Incoming().length && farm2PlanStepNow() >= FARM2_PLAN.length) add(98, 'receive', 'Meet the livestock hauler', farm2ReceiveAnimals);
      if (typeof farm2ShipDepartures === 'function' && X.departures.some(q => q.why !== 'dead')) add(86, 'ship', 'Load the sold cattle on the hauler', farm2ShipDepartures);
      if (typeof farmHaulWaits === 'function' && farmHaulWaits()) add(88, 'supplies', 'Haul the farm supplies out from the Post Office', farmHaulSupplies);
      if (typeof farmTruckAstray === 'function' && farmTruckAstray()) add(39, 'truckhome', 'Put the grain truck in its place', async () => { const t = farmTruckAstray(); return !t || (await farmHaulPark(t)) || farmRouteWait('getting the grain truck home'); });
      if (X.flock.dead > 0) add(70, 'deadhens', 'Pick up the dead hens', farm2PickUpDeadHens);
      // the animals: feed and water first
      if (cattle.length && B.bunkDays < 1.2) add(B.bunkDays < 0.5 ? 100 : 66 - B.bunkDays * 5, 'feedcattle', 'Mix and feed the cattle ration', farm2FeedCattle);
      if (X.flock.n && B.feederDays < 2) add(B.feederDays < 0.7 ? 95 : 60, 'feedhens', 'Grind layer mash and fill the hen feeder', farm2FeedHens);
      const sick = X.herd.find(a => a.sick);
      if (sick) add(90, 'sick', `Treat ${sick.name} (${sick.sick})`, () => farm2Treat(sick));
      // (a birth he missed by days is past checking: the calf is up and about by then)
      X.births.forEach(b => { if (!b.checked && d - b.day > 5) b.checked = true; });
      const newborn = X.births.find(b => !b.checked);
      if (newborn) add(84, 'newborn', `Check ${newborn.dam}'s new calf`, () => farm2CheckCalf(newborn));
      const dueSoon = farm2Adults('dairy').concat(farm2Adults('beef')).find(a => a.due != null && a.due - d < 2 && !a.inPen);
      if (dueSoon) add(80, 'calving', `Move ${dueSoon.name} to the calving pen`, () => farm2CalvingPen(dueSoon));
      // milk and eggs
      if (X.tankL >= 120 || (X.tankL > 20 && (X.tankDays || 0) >= 2)) add((X.tankDays || 0) >= 2 || X.tankL > 800 ? 78 : 45, 'milk', 'Pasteurize and bottle the milk', farm2BottleMilk);
      if (X.flock.nestEggs >= 36 || (X.flock.nestEggs >= 12 && day - (X.lastEggs || 0) >= 2)) add(day - (X.lastEggs || day) >= 2 || X.flock.nestEggs >= 120 ? 58 : 40, 'eggs', 'Collect, wash and pack the eggs', farm2CollectEggs);
      if (typeof farmCoopOpen === 'function' && farmCoopOpen() && X.flock.n > 0 && farmCoopDirt() >= 1) add(37, 'coop:muck', 'Clean the hen house', farmCoopClean);
      if (typeof farmCoopOpen === 'function' && farmCoopOpen() && X.flock.n > 0 && farmCoopTendDue()) add(33, 'coop:tend', 'Give the hens fresh water and straw', farmCoopTend);
      // herd out on grass in the season, back to the pen for winter
      if (cattle.length && X.pasture.fenced >= 1) {
        // (with a margin each way, so they are not walked back and forth: out once the grass has come back,
        // in once it is grazed down, or at the end of the season. The paddock is small for the herd, so the bunk
        // tops them up while they are out.)
        const ha = farm2PastureHa(), season = farm2GrazingSeason(d);
        const want = X.herdOut ? season && X.pasture.kg > 200 * ha : season && X.pasture.kg > 600 * ha;
        if (want !== Boolean(X.herdOut)) add(52, 'moveherd', want ? 'Turn the herd out on the pasture' : 'Bring the herd in off the pasture', () => farm2MoveHerd(want));
      }
      if (cattle.length && day - (X.lastCheck || 0) >= 3) add(30 + (day - (X.lastCheck || 0)), 'healthcheck', 'Walk through the herd: condition, feet, eyes', farm2HealthCheck);
      // fresh straw in the stalls, about once a week in the season they lie there
      if (farm2Done('stalls') && cattle.length && farmStock('bedding') >= 3 * 0.15 && (!X.herdOut || !farm2GrazingSeason(d)) && day - (X.lastBedding || 0) >= 7 && typeof farmBarnOpen === 'function' && farmBarnOpen()) add(27, 'bedstalls', 'Fork fresh straw into the stalls', farm2BedStalls);
      // the hay chain
      farm2ClaimHayField();
      const H = farm2HayField();
      // A saved pass keeps its strip list. Resume only the operation for this soil stage.
      const hayStep = H && (H.soil === 'harrowed' ? 'seed' : 'disc');
      if (H && H.soil !== 'seeded' && (!H.op || H.op.key === hayStep) && ((doy >= 105 && doy <= 165) || (doy >= 215 && doy <= 240)) && workable('seed')) add(64, 'sowhay', `Sow the ${H.name.toLowerCase()} to hay`, () => farm2SowHay(H));
      if (H && H.soil === 'seeded') {
        const S = H.swath;
        if (!S && doy < 275 && (H.g >= 0.97 || (H.g >= 0.8 && doy >= 245)) && (H.cutsThisYear || 0) < FARM_CROPS.hay.cuts && !(X.fieldBales && (X.fieldBales.round + X.fieldBales.square) > 0) && workable('mow')) add(70, 'mow', `Mow the ${H.name.toLowerCase()}`, () => farm2Pass(H, 'mow'));
        if (S && S.stage === 'swath' && S.days >= 1 && S.m > 45 && workable('ted')) add(58, 'ted', 'Ted the hay', () => farm2Pass(H, 'ted'));
        if (S && (S.stage === 'swath' || S.stage === 'tedded') && S.m <= 42 && workable('rake')) add(62, 'rake', 'Rake the hay into windrows', () => farm2Pass(H, 'rake'));
        if (S && S.stage === 'windrow' && S.m <= FARM_CROPS.hay.baleMoisture + 2 && workable('bale')) add(76, 'bale', 'Bale the hay', () => farm2Bale(H));
      }
      if (X.fieldBales && (X.fieldBales.round + X.fieldBales.square) > 0) add(54, 'haulhay', typeof farmBarnOpen === 'function' && farmBarnOpen() ? (!X.fieldBales.round ? 'Haul the small squares to the barn loft' : X.fieldBales.square ? 'Haul the bales to the hay shed and the barn loft' : 'Haul the bales to the hay shed') : 'Haul the bales to the hay shed', farm2HaulBales);
      // the plots
      farm2Veg().forEach(p => {
        if (p.toPack) { add(81, 'pack:' + p.id, 'Pack the harvested vegetables', () => farm2PackPlot(p)); return; }
        const C = FARM_CROPS[p.plan || p.planned], win = C && C.window;
        if (!p.crop && C && !w.frozen && doy >= win[0] - 12 && doy <= win[1] && p.soil !== 'harrowed' && p.soil !== 'seeded') add(60, 'till:' + p.id, `Till the ${p.name.toLowerCase()}`, () => farm2Pass(p, 'till'));
        // Planting sets crop before the first pass, so a mid-pass save already has it.
        const canPlant = p.op ? p.op.key === 'plant' && (!p.crop || p.crop === (p.plan || p.planned)) : !p.crop;
        if (canPlant && C && p.soil === 'harrowed' && doy >= win[0] && doy <= win[1] && workable('plant')) add(63, 'plant:' + p.id, `Plant the ${p.name.toLowerCase()}`, () => farm2Plant(p));
        if (p.crop && p.soil === 'seeded') {
          if (p.m < 0.35 && !X.irrigating[p.id] && farm2Done('well') && !w.frozen) add(66, 'water:' + p.id, `Open the drip on the ${p.name.toLowerCase()}`, () => farm2Irrigate(p, true));
          if (p.w > 0.22 && p.g < 0.65 && workable('cultivate')) add(46 + p.w * 20, 'weed:' + p.id, `Cultivate the weeds in the ${p.name.toLowerCase()}`, () => farm2Pass(p, 'cultivate'));
          if (p.g >= 1) add(68 + (p.crop === 'bean' ? 8 : 0), 'harvest:' + p.id, `Harvest the ${p.name.toLowerCase()}`, () => farm2HarvestPlot(p));
        }
        if (X.irrigating[p.id] && (p.m > 0.75 || !p.crop)) add(40, 'water:' + p.id, `Close the drip on the ${p.name.toLowerCase()}`, () => farm2Irrigate(p, false));
      });
      // the orchard
      const O = X.orchard;
      if (X.orchardLater && !farm2OrchardWait()) add(65, 'plantorchard', 'Plant the orchard', async () => { const r = await farm2PlantOrchard(); if (r === true) delete X.orchardLater; return r; });
      ['apple', 'cherry'].forEach(c => {
        const Bk = O.blocks[c];
        if (Bk.toPack) { add(82, 'pack:' + c, 'Pack the picked fruit', () => farm2PackFruit(c)); return; }
        if (!O.planted[c]) return;
        if (doy >= 32 && doy <= 105 && Bk.prunedYear !== yr && farm2TreeAge(c) > 0.4) add(44, 'prune:' + c, `Prune the ${c} trees`, () => farm2Prune(c));
        if (Bk.pest && Bk.p > 0.05 && Bk.fruitKg > 0 && workable('orchardspray')) add(64, 'spray:' + c, `Spray the ${FARM2_PLURAL[c]} for ${Bk.pest}`, () => farm2SprayOrchard(c));
        if (Bk.ripe && Bk.fruitKg > 3 && doy <= FARM_CROPS[c].window[1] + 8) add(c === 'cherry' ? 82 : 74, 'pick:' + c, `Pick the ${FARM2_PLURAL[c]}`, () => farm2Pick(c));
      });
      // selling and the books
      const stock = Object.keys(X.store).filter(k => FARM_RETAIL[k] && farm2StoreUnits(k) >= (k === 'beef' ? 1 : 4));
      if (stock.length && day - (X.lastSell || 0) >= 3) add(34 + stock.length, 'sell', 'Stock the stand and list produce on the website', farm2Sell);
      if (cattle.length && ((doy >= 235 && X.budgetYear !== yr) || (B.hayShortKg > 0 && day - (X.budgetDay || 0) >= 30))) add(57, 'budget', 'Work out the winter feed budget', async () => { const r = await farm2FeedReview(); if (r === true && typeof farmHouseDesk === 'function' && farmLifeHere()) await farmHouseDesk('The winter feed budget: what the herd needs, what I have, what I still have to buy.'); return r; });
      if (doy >= 60 && doy <= 120 && X.seedYear !== yr && X.plots.length) add(53, 'seedorder', 'Order seed and supplies for the year', farm2YearOrder);
      // calves and steers: dairy bull calves go to a neighbour at a week; beef steers at about 18 months
      const bull = X.herd.find(a => a.calf && a.kind === 'dairy' && a.sex === 'm' && d - a.born >= 7);
      if (bull) add(38, 'sellcalf', `Sell ${bull.name}`, () => farm2SellCalf(bull));
      // the barn has twelve stalls: past that, the youngest grown heifer (or the oldest cow) is sold
      const grown = X.herd.filter(a => !a.calf);
      if (grown.length > FARM2_STALLS) add(41, 'sellcow', 'Sell a cow: the stalls are full', farm2SellSurplus);
      const steer = X.herd.find(a => a.calf && a.kind === 'beef' && a.sex === 'm' && d - a.born >= FARM_ANIMALS.beef.sellDays && a.kg >= FARM_ANIMALS.beef.sellKg * 0.9);
      if (steer) add(42, 'beef', `Send ${steer.name} for beef`, () => farm2Beef(steer));
      if (typeof farmHouseChores === 'function') farmHouseChores(add); if (typeof farmShedChores === 'function') farmShedChores(add); if (typeof farmMilkChores === 'function') farmMilkChores(add); if (typeof farmPackChores === 'function') farmPackChores(add); if (typeof farmHayChores === 'function') farmHayChores(add);   // (his meal and the stove in the farmhouse)
      return out.sort((a, b) => b.score - a.score);
    }
// One blocked job must not erase another job's retry time.
function farm2RetryTimes(X) {
      const retry = X.retryAfter || (X.retryAfter = {});
      if (X.failKey) {
        if (X.failWait?.type !== 'weather') retry[X.failKey] = (X.failAt || 0) + 8 * 60000 / farmFastK();
        delete X.failKey; delete X.failAt; delete X.failWait;
      }
      const now = Date.now();
      for (const key of Object.keys(retry)) if (retry[key] <= now) delete retry[key];
      return retry;
    }
// What a chore lacks (its answer's `needs`): kept with the farm, and the chore rests until that is there. It was tried again every few minutes, the
// cracked gate hinge 1503 times in a year without steel or wire (BUG-661). A need: { stock, n } in the farm's store, { item } a tool or a material of his
// (the source of its pattern), { know } a trade read up on, { own } an implement, { hay } or { grain } kg of his own, { fuel }
// the vehicle that is dry. any: one of them is enough
function farm2NeedThere(n) {
      if (n.stock) return farmStock(n.stock) >= n.n;
      if (n.item) return Boolean(hasItem(new RegExp(n.item, 'i')));
      if (n.know) return jobKnown(n.know);
      if (n.own) return Boolean(farmState().owned[n.own]);
      if (n.fuel) { const v = state.vehicles.find(q => q.id === n.fuel); return !v || fuelLeft(v) > 5 || farmStock('diesel') >= 40; }
      if (n.hay) return farm2HayKg() >= n.hay;
      if (n.grain) { const b = farmState().bins; return (((b.corn || {}).t || 0) + Math.max(0, ((b.wheat || {}).t || 0) - farmMillBatchT(farmState()))) * 1000 >= n.grain; }
      return true;
    }
// Asked for and still to come: 'coming'; you said no: 'refused'; else ''
function farm2NeedAsked(n) {
      const Q = state.requestsToUser || [];
      if (n.stock) return farmToHaul()[n.stock] > 0 || farm2AskedLines(n.stock).length ? 'coming' : Q.some(q => q.category === 'joblist' && q.farm && q.declined && (q.lines || []).some(l => l.key === n.stock)) ? 'refused' : '';
      if (!n.item) return '';
      const re = new RegExp(n.item, 'i');
      if ((state.mailbox || []).some(q => re.test(q.name || '')) || Q.some(q => !q.fulfilled && !q.declined && re.test(q.requestedGear || '')) || (state.unstoredItems || []).some(q => re.test(String(q)))) return 'coming';
      return Q.some(q => q.declined && re.test(q.requestedGear || '')) ? 'refused' : '';
    }
// Does this chore still wait for what it lacks? What is on its way is waited for; what he could not ask for yet (too many open requests) he sees to
// once a farm day, what you said no to after 20. The animals' feed: once a farm day whatever is on its way
function farm2Lacks(key) {
      const X = farm2State(), L = (X.lacks || {})[key]; if (!L) return false;
      const miss = L.needs.filter(n => !farm2NeedThere(n));
      if (!miss.length || (L.any && miss.length < L.needs.length)) { delete X.lacks[key]; return false; }
      const open = miss.map(farm2NeedAsked).filter(q => q !== 'coming');
      if (!open.length && !L.any) return true;
      return farmDayNow() - L.day < (!L.any && open.every(q => q === 'refused') ? 20 : 1);
    }
function farm2NextChore() {
      const retry = farm2RetryTimes(farm2State());
      return farm2Chores().find(c => !retry[c.key] && !farm2Lacks(c.key)) || null;
    }
// For the farm's card: what waits for something, one line each
function farm2LackNotes() {
      const X = farm2State(); if (!X.lacks || !Object.keys(X.lacks).length) return [];
      return farm2Chores().filter(c => farm2Lacks(c.key)).map(c => `${c.label}: waiting for ${X.lacks[c.key].label}`);
    }
function farm2ChoreCheck() { farm2Simulate(); return Boolean(farm2NextChore()); }

// --- The year task ---------------------------------------------------------------------------------------------
async function farm2RunYear(t) {
      if (farmBusy || !t || agendaClosed(t)) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      farm2Simulate();
      const X = farm2State(), si = farm2SeasonIndex();
      // a new year starts with the next spring
      const yr = worldNow().year;
      if (yr > t.data.year && si === 0) {
        agendaDone(t.id, `Year ${t.data.year} on the mixed farm: ${farm2YearSummary(t.data.year)}`);
        farmDiary(`A year on the mixed farm`, '🐄', farm2YearSummary(t.data.year));
        farm2StartYear('A new year on the mixed farm');
        return true;
      }
      const step = (si - (t.data.startedSeason || 0) + 4) % 4;
      if (step !== t.step && step > t.step) agendaStep(t.id, step, '');
      const chore = farm2NextChore();
      if (!chore) { agendaWait(t.id, { type: 'time', label: 'the next chore on the mixed farm', test: 'farm2ChoreCheck', quiet: true }); return 'waiting'; }
      return farm2DoChore(t, chore);
    }
async function farm2DoChore(t, chore) {
      const X = farm2State();
      const r = await farm2Locked(async () => { if (typeof farmHouseChoreStart === 'function') await farmHouseChoreStart(chore.key); return chore.run(); });
      if (r === true && typeof farmHouseChoreDone === 'function') farmHouseChoreDone(chore.key);
      // (it could not even begin: the others have their turn first. The hinge he had yet to read up on kept every lesser job waiting behind it)
      if (r === false) { farm2RetryTimes(X)[chore.key] = Date.now() + 8 * 60000 / farmFastK(); return false; }
      X.lastChore = { key: chore.key, label: chore.label, day: Math.floor(farmDayNow()), ok: r === true };
      if (r === true) { if (X.lacks) delete X.lacks[chore.key]; t.data.chores = (t.data.chores || 0) + 1; return true; }
      // it could not be done now (a delivery, the weather, know-how): note it, and wait on it if nothing else is pressing
      const retry = farm2RetryTimes(X);
      if (r?.type !== 'weather') retry[chore.key] = Date.now() + 8 * 60000 / farmFastK();
      const had = (X.lacks || {})[chore.key], said = had && had.label === (r && r.label);
      if (r && r.needs) (X.lacks || (X.lacks = {}))[chore.key] = { label: r.label, needs: r.needs, any: Boolean(r.any), day: farmDayNow() }; else if (had) delete X.lacks[chore.key];
      if (!said) farm2Log(`Could not ${chore.label.toLowerCase()}: waiting for ${r && r.label || 'something'}`);
      const other = farm2Chores().find(c => c.key !== chore.key && !retry[c.key] && !farm2Lacks(c.key));
      if (other) return true;
      agendaWait(t.id, { ...r, until: (r && r.until) || (Date.now() + 30000 / farmFastK()), test: 'farm2ChoreCheck', retry: true });
      return 'waiting';
    }
function farm2YearBlocker(t) {
      if (t.status !== 'waiting') return null;
      return farm2ChoreCheck() ? null : (t.waitingFor || { type: 'time', label: 'the next chore on the mixed farm' });
    }
agendaRegisterKind('farmmixed', { label: 'mixed farm year', check: t => { const b = farm2YearBlocker(t); return b ? { waitingFor: b } : true; }, resume: t => farm2RunYear(t) });
function farm2YearSummary(year) {
      const X = farm2State(), H = (X.hayLog || []).filter(h => h.bales);
      const veg = (X.harvests || []).filter(h => h.year === year).map(h => `${Math.round(h.kg)} kg ${h.crop}`).join(', ');
      const died = X.deaths.length ? `${X.deaths.length} death${X.deaths.length > 1 ? 's' : ''} on the books (${X.deaths.slice(0, 3).map(x => x.what).join('; ')})` : 'no deaths';
      return `${X.births.filter(b => b).length} calves born so far, ${died}, ${farm2Cattle().length} cattle and ${X.flock.n} hens now; hay: ${H.map(h => `${h.bales} ${h.kind}`).join(', ') || 'none baled yet'}; plots: ${veg || 'nothing dug yet'}; the mixed farm has earned ${farm2Money(X.earned || 0)}.`;
    }

async function farm2Learn(v) {
      // (the chore lock marks him busy; learning at NetNode wants him free)
      state.isPracticing = false;
      const ok = await netAtOnce(() => learnToUse(v.name, 'Learning the Farm Machines'));
      state.isPracticing = true;
      const rule = knowHowRule(v.name);
      return ok || (rule && state.knowHow[rule.key]) ? true : { type: 'skill', label: `learning to drive the ${farmPlain(v.name)}` };
    }

// --- Feeding: his own hay and grain, mixed -------------------------------------------------------------------------
function farm2Spot(key, dx = 0, dz = 0) { const r = farmBuildingRect(key); return { x: r.x + dx * FARM_U, z: r.z + r.hd + 2.5 * FARM_U + dz * FARM_U }; }
// Where he takes the hens' feed: on the open floor of the machine shed (by its front wall, where the workshop's door was, the bag went 22 cm into the wall)
function farmFeedSpot() { return typeof farmShedOpen === 'function' && farmShedOpen() ? farmShedSpot(2.1, 1.5, 0, -1) : farm2Spot('workshop', 0, -3); }
// With the mixer from the hay to the mill. The row of tools stands across the way south, and there is no room to turn between it and the hay shed (he
// stood there backing to and fro till the time was up, 2026-12-23): on round the shed's back, out to the field road, and to the front of the machine shed
function farm2MillWay() { const H = farmBuildingRect('hayshed'), W = farmBuildingRect('workshop'); return [{ x: H.x - H.hw - 6, z: H.z }, { x: H.x, z: H.z - H.hd - 5 }, { x: W.x, z: W.z + 30 }]; }
// (outside the pen's east gate, on the field road: the feed alley side)
function farm2PenSpot() { const p = farmWorld(FARM2_LAYOUT.pen.x1 + 2.5, 44); return { x: p.x, z: p.z }; }
// Where he stands while the herd goes by: beside the pen's east gate and beside the pasture's, 3.5 m off the way they walk
// (FARM2_SPOKES.pasture). He stood in the gateways, and the cows walked through him
const FARM2_HERD_SIDE = { pen: [74, 40.6], pasture: [42.5, 110] };
function farm2HerdSpot(k) { const p = farmWorld(...FARM2_HERD_SIDE[k]); return { x: p.x, z: p.z }; }
// Is the herd in the big barn now, so that his work with it is in there (js/farmbarnwork.js)
function farm2InBarn() { return typeof farmBarnReady === 'function' && farmBarnHerdIn().length > 0; }
async function farm2FeedCattle() {
      farm2StackBought();
      const X = farm2State(), dem = farm2CattleDemand(), days = 3;
      const want = Math.round(dem.tmr * days), hayKg = want * FARM_FEED.tmr.hay, cornKg = want * FARM_FEED.tmr.corn, wheatKg = want * FARM_FEED.tmr.wheat;
      const haveHay = farm2HayKg(), corn = ((farmState().bins.corn || {}).t || 0) * 1000, wheat = Math.max(0, (farmState().bins.wheat?.t || 0) - farmMillBatchT(farmState())) * 1000;
      if (haveHay < 50 && corn + wheat < 50) {
        farm2OrderHay(Math.max(10, Math.ceil(dem.hay * 30 / 450)), 'The stack is empty and so are the bins');
        return { type: 'delivery', label: 'hay for the cattle', any: true, needs: [{ hay: 50 }, { grain: 50 }] };
      }
      const tractor = farmMachineOf('tractor');
      const useMixer = tractor && farmState().owned.mixer && (!farmVehicleBlock(tractor));
      // what goes in: as much of the recipe as there is; short on one part, more of the other
      let hayUse = Math.min(haveHay, hayKg + Math.max(0, cornKg + wheatKg - corn - wheat) * 0.8);
      let cornUse = Math.min(corn, cornKg + Math.max(0, hayKg - haveHay) * 0.5), wheatUse = Math.min(wheat, wheatKg);
      let mineralUse = Math.min(farmStock('mineral'), want * FARM_FEED.tmr.mineral);
      let mixer = useMixer, cut = false;
      // no diesel (or he can't drive it yet): the cattle are fed by hand rather than not at all
      if (mixer && !(await farmFuelUp(tractor))) { mixer = false; farmLog('No diesel for the tractor: feeding the cattle by hand'); }
      if (mixer) {
        farmSay('Getting feed for the cows', '🐄');
        if (!(await farmHitch(tractor, 'mixer'))) return farmRouteWait('reaching the feed mixer');
        if (!(await farmDrive(tractor, farm2Spot('hayshed', 0, 1)))) return farmRouteWait('reaching the hay');
        farmSay('Loading the mixer', '🌾', `Bale spear on the loader: ${Math.ceil(hayUse / 450)} round bale${hayUse > 450 ? 's' : ''} into the TMR mixer, the knives cutting it short.`);
        await farmPause(jobMinutesMs(1 + Math.ceil(hayUse / 450)));
        farmSay('Driving the mixer to the mill', '🚜');
        for (const q of farm2MillWay()) if (!(await farmDrive(tractor, q))) return farmRouteWait('reaching the roller mill');
        farmSay('Rolling the grain', '🌽', `${Math.round(cornUse)} kg of my corn and ${Math.round(wheatUse)} kg of wheat through the roller mill, then mineral, all on the mixer's scale.`);
        await farmPause(jobMinutesMs(1 + (cornUse + wheatUse) / 100));
        farmSay('Driving the feed to the cows', '🚜');
        if (!(await farmDrive(tractor, farm2PenSpot()))) return farmRouteWait('reaching the feeding alley');
        farmSay('Feeding the cows', '🐄', `${Math.round(hayUse + cornUse + wheatUse)} kg of ration down the feed alley; the cows come up to the headlocks.`);
        farmImplState.working = 'mixer'; await farmPause(jobMinutesMs(1 + (hayUse + cornUse + wheatUse) / 300)); farmImplState.working = null;
        await farmUnhitch(); await farmPark(tractor);
        // (the herd in the barn: what lies in the alley there goes back to the headlocks by hand)
        if (farm2InBarn() && (await farmBarnReady())) await farmBarnPushUp();
      } else {
        farmSay('Getting feed for the cows', '🐄');
        // (the herd in the barn: small squares down from its loft; hay only, the grain waits for the mixer)
        let fork = false; const fed = X.hay.square >= 1 && farm2InBarn() && (await farmBarnReady()) ? await farmBarnFeed(hayUse) : 0;
        if (fed) { hayUse = fed; cornUse = wheatUse = mineralUse = 0; } else {
        if (!(await farmGo(farm2Spot('hayshed'), 240000))) return farmRouteWait('reaching the hay shed');
        farmSay('Feeding hay by hand', '🌾', 'No mixer yet: I fork hay into the bunk and scoop rolled grain over it.');
        fork = typeof farmHayOpen === 'function' && farmHayOpen() && Boolean(farmHay.open && farmHay.open.visible);
        if (fork) {
          if (!(await farmHayFeed(hayUse, jobMinutesMs(2 + hayUse / 40), farm2InBarn() ? 'barn' : 'pen', () => farmSay('Taking hay to the cows', '🌾', 'A good forkful, over to the herd.')))) {
            // (broken off: the forkfuls they have before them already are eaten and come off the stack, the rest he owes them)
            const part = farmHayFed.part || 0; if (!part) return farmRouteWait('reaching the cows with the hay'); cut = true; hayUse *= part; cornUse = wheatUse = mineralUse = 0;
          }
        } else {
          await farmPause(jobMinutesMs(2 + hayUse / 40)); const there = farmSay('Taking hay to the cows', '🌾');
          if (!(await farmGo(farm2PenSpot(), 240000))) return farmRouteWait('reaching the pen'); there(); await farmPause(jobMinutesMs(2));
        }
        }
      }
      // take it from the stack and the bins
      const H = X.hay, fromLoose = Math.min(H.loose || 0, hayUse);
      let need = hayUse - fromLoose;
      H.loose = (H.loose || 0) - fromLoose;
      while (need > 0 && (H.round > 0 || H.square > 0)) { if (H.square > 0 && need < 200) { H.square--; need -= 25; } else if (H.round > 0) { H.round--; need -= 450; } else { H.square--; need -= 25; } }
      // what is left of an opened bale stays by the bunk for next time
      H.loose = Math.max(0, Math.round((H.loose - need) * 10) / 10);
      farmTakeGrain('corn', cornUse / 1000); farmTakeGrain('wheat', wheatUse / 1000); farmUse('mineral', mineralUse);
      X.bunk = Math.round((X.bunk + hayUse + cornUse + wheatUse + mineralUse) * 10) / 10;
      if (typeof farmHayFedBook === 'function') farmHayFedBook();   // (the heap before them: js/farmhay.js)
      if (cut) return farmRouteWait('reaching the cows with the hay');
      X.lastFeed = Math.floor(farmDayNow());
      farmLog(`Fed the cattle ${Math.round(hayUse + cornUse + wheatUse)} kg`);
      // low on hay: the decision is made now, not when it runs out
      const b = farm2FeedBudget();
      if (b.hayShortKg > 0 && farm2HayKg() < dem.hay * 21) farm2OrderHay(Math.ceil(Math.min(b.hayShortKg, dem.hay * 60) / 450), `Only ${Math.round(farm2HayKg() / Math.max(1, dem.hay))} days of hay left in the shed`);
      return true;
    }
// --- The hens by hand: feed out of the sack into the hopper on the coop's wall, eggs out of the tray under the nest boxes ----------------------
// (he stood 2.5 m off the coop with hanging arms and empty hands, 87 and 104 seconds, BUG-294)
// The hopper hangs between the door and the window; the tray lies along the foot of the nest-box bank on the west wall (js/farm2models.js)
const FARM2_HOPPER = { h: 0.12, stand: 0.8 }, FARM2_EGG_TRAY = { h: 0.66, out: 0.6, stand: 0.4, cells: 20 };   // (metres: their foot over the coop's ground, how far he stands off)
function farm2CoopAt(x, z) { const r = farmBuildingRect('coop'), y = getAnalyticalGroundHeight(r.x, r.z); return { x: r.x + x, z: r.z + z, y, r }; }
function farm2HopperSpot() { if (typeof farmCoopOpen === 'function' && farmCoopOpen()) return farmCoopSpot(FARM_COOP.feeder.stand, FARM_COOP.feeder.z, 1, 0); const r = farmBuildingRect('coop'); return { x: r.x, z: r.z + r.hd + FARM2_HOPPER.stand * FARM_U, face: Math.PI }; }
function farm2EggSpot() { const r = farmBuildingRect('coop'); return { x: r.x - r.hw - (FARM2_EGG_TRAY.out + FARM2_EGG_TRAY.stand) * FARM_U, z: r.z, face: Math.PI / 2 }; }
const farm2CoopGear = { tray: null };
// Both, at the finished coop (js/farm2view.js, with its run)
// Hopper and tray are of the same galvanised sheet, each file with its own copy of it: one material for both, the same picture for one surface less
function farm2OneSheet(g) {
      const same = (a, b) => a !== b && a.name === b.name && a.color.equals(b.color) && a.roughness === b.roughness && a.metalness === b.metalness && a.map === b.map && a.normalMap === b.normalMap && a.side === b.side; let first = null;
      g.traverse(o => { const m = o.isMesh && o.material; if (!m || m.name !== 'galv') return; if (!first) first = m; else if (same(first, m)) o.material = first; });
    }
function farm2CoopGearModel() {
      const g = new THREE.Group(), r = farmBuildingRect('coop'), y = getAnalyticalGroundHeight(r.x, r.z), one = n => lifeSize(buildItemModel3D(n, { label: false }), Infinity);
      const hop = one('hen feed hopper'), tray = one('nest egg tray');
      // (its back against the wall, as the model really stands once it is in: a model's own middle is not where its file has it)
      const put = (m, x, h, z, turn, back) => {
        const set = () => { m.rotation.y = turn; m.position.set(0, 0, 0); m.updateMatrixWorld(true); const p = m.parent; if (p) p.remove(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m); if (p) p.add(m);
          m.position.set(back === 'x' ? x - b.max.x : x, y + h * FARM_U - b.min.y, back === 'z' ? z - b.min.z : z); };
        set(); const w = realModelsPending(m), one = () => { set(); farm2OneSheet(g); }; if (w) w.then(one); else one();
      };
      g.add(hop, tray); put(hop, r.x, FARM2_HOPPER.h, r.z + r.hd + 0.04 * FARM_U, 0, 'z');
      put(tray, r.x - r.hw - FARM2_EGG_TRAY.out * FARM_U, FARM2_EGG_TRAY.h, r.z, -Math.PI / 2, 'x');
      g.name = 'coopGear'; farm2CoopGear.tray = tray; farm2CoopGear.shown = -1;
      return g;
    }
// The eggs of a tray or a flat: so many of them to be seen (once its model is in)
function farm2ShowEggs(m, n) {
      let k = 0; m.traverse(o => { const q = /^egg_(\d+)/.exec(o.name || ''); if (q) { o.visible = +q[1] < n; k++; } });
      return k > 0;
    }
function farm2EggTrayFrame() {
      const G = farm2CoopGear, X = state.farm && state.farm.mixed; if (!G.tray || !G.tray.parent || !X || !X.flock || G.busy) return;
      const c = camera.position, t = G.tray.position, n = Math.hypot(c.x - t.x, c.z - t.z) > 45 ? 0 : Math.min(FARM2_EGG_TRAY.cells, X.flock.nestEggs || 0);   // (an egg is under a pixel from there, and each a draw of its own)
      if (n !== G.shown && farm2ShowEggs(G.tray, n)) G.shown = n;
    }
// In his hands, in a group that tips forward
function farm2InHands(name, from = null) {
      const item = lifeSize(buildItemModel3D(name, { label: false }), Infinity), tilt = new THREE.Group(), obj = new THREE.Group(); tilt.add(item); obj.add(tilt);
      Object.assign(obj.userData, { itemName: name, ownSize: true, jobTool: true, ownHands: true });   // (ownHands: its step tips it and puts his hands on it. Turned round into one fist as a watering can is elsewhere, it poured on the floor a metre beside the hens' drinker)
      if (!from && typeof keloHandoffFront === 'function' && !(typeof indoorTrip !== 'undefined' && indoorTrip.active)) from = keloHandoffFront(new THREE.Vector3());   // (still on his last step there it was in his arms at once: he stops and takes it up)
      setCarriedObject(obj, 0, from ? { from } : null);
      return { obj, tilt, item };
    }
// To the spot, and turned to what he works at
async function farm2StandAt(q) {
      if (!(await farmGo(q, 240000))) return false;
      // (farmGo ends short of it, he is still walking: he walks on. Set there in one step from 90 cm off, js/solid.js held him back every other time and his work began out of his reach)
      const off = () => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z);
      if (off() > 0.2) { state.targetPos = { x: q.x, z: q.z }; if (!(await farmUntil(() => off() <= 0.2, 3000)) && !(await keloGoTo(q))) return false; }
      await farmFaceTo(q.face);   // (js/farmbarnwork.js)
      return true;
    }
// The sack goes up in both hands, over the hopper's lip, and is tipped further and further as it empties; then down again
async function farm2PourFeed(sack, ms) {
      const ground = farm2CoopAt(0, 0).y + (typeof farmCoopOpen === 'function' && farmCoopOpen() ? 0.12 * FARM_U : 0), floor = ground + (FARM2_HOPPER.h + 0.5) * FARM_U, at = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3(), clock = keloClock(), T = sack.tilt; let on = true;
      const src = () => { if (!on || !sack.obj.parent || T.rotation.x < 1.2) return null; T.updateWorldMatrix(true, false); at.set(0, 0.62 * FARM_U, 0).applyMatrix4(T.matrixWorld); return { pos: at, dir: new THREE.Vector3(0, -1, 0), speed: 0.6, spread: 0.12, rate: 90, floorY: floor, splash: false }; };
      const inn = typeof farmCoopOpen === 'function' && farmCoopOpen(), lip = inn ? farmBuildingMeshes.coop.position.y + FARM_COOP.floor + 0.82 * FARM_U : 0;
      // (a hand at either side of it, a third up)
      const reach = () => { T.updateWorldMatrix(true, false); return { l: L.set(-0.2 * FARM_U, 0.2 * FARM_U, 0).applyMatrix4(T.matrixWorld), r: R.set(0.2 * FARM_U, 0.2 * FARM_U, 0).applyMatrix4(T.matrixWorld) }; };
      if (typeof pcGrain !== 'undefined' && pcGrain) pcGrain.source = src;
      if (typeof setKeloReach === 'function') setKeloReach(reach, ms + 60000, { held: true });
      const e = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); }, w = new THREE.Vector3(), up = Math.min(2500, ms / 4);
      try {
        while (clock() < ms && !state.riding) {
          const t = clock(), k = t / ms, a = e(t / up) * e((ms - t) / up); sack.obj.getWorldPosition(w);
          if (inn) { const q = 1.95 + 0.35 * k; T.rotation.x = a * q; T.position.y = a * (lip - 0.62 * Math.cos(q) * FARM_U - w.y); T.position.z = -a * 0.13 * FARM_U; }   // (in the coop: its mouth down into the tube, short of the chain it hangs on)
          else { T.position.y = a * (ground + (0.86 + 0.16 * k) * FARM_U - w.y); T.position.z = -a * 0.13 * FARM_U; T.rotation.x = a * (1.3 + 0.55 * k); }
          await keloNextFrame();
        }
      } finally { on = false; if (typeof pcGrain !== 'undefined' && pcGrain && pcGrain.source === src) pcGrain.source = null; if (typeof clearKeloReach === 'function') clearKeloReach(reach); T.rotation.x = 0; T.position.set(0, 0, 0); }
    }
// One egg after another out of the tray into the flat on his other hand: down, picked up, over, laid in. (He stands close, and takes them
// where they lie before him: 56 cm off and 35 cm to either side his hand stopped up to 37 cm short of them)
async function farm2GatherEggs(flat, eggs, ms) {
      const G = farm2CoopGear, clock = keloClock(), S = farm2EggSpot(), lie = Math.min(FARM2_EGG_TRAY.cells, eggs), full = Math.min(30, eggs), trips = Math.max(1, Math.round(ms / 2600)), y = farm2CoopAt(0, 0).y + (FARM2_EGG_TRAY.h + 0.2) * FARM_U;
      const A = new THREE.Vector3(), B = new THREE.Vector3(), H = new THREE.Vector3(), egg = new THREE.Mesh(new THREE.SphereGeometry(0.0215 * FARM_U, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb5714a, roughness: 0.55 }));
      egg.scale.set(1.3, 1, 1); egg.castShadow = true; scene.add(egg); G.busy = true;
      const hand = () => {
        const t = Math.min(0.9999, clock() / ms) * trips, i = Math.floor(t), k = t - i, e = q => q * q * (3 - 2 * q);
        A.set(S.x + (FARM2_EGG_TRAY.stand - 0.04) * FARM_U, y, S.z + (((i * 7) % 9) / 8 - 0.5) * 0.3 * FARM_U); flat.obj.getWorldPosition(B); B.y += 0.1 * FARM_U; B.x += 0.02;
        const f = k < 0.34 ? 1 - e(k / 0.34) : k < 0.52 ? 0 : k < 0.84 ? e((k - 0.52) / 0.32) : 1; H.lerpVectors(A, B, f); H.y += Math.sin(Math.PI * f) * 0.12 * FARM_U;
        egg.visible = k >= 0.48 && k < 0.96;
        const got = (i + (k >= 0.48 ? 1 : 0)) / trips, inn = (i + (k >= 0.96 ? 1 : 0)) / trips; farm2ShowEggs(flat.item, Math.round(full * inn)); if (G.tray) farm2ShowEggs(G.tray, Math.round(lie * (1 - got)));
        return H;
      };
      const reach = () => ({ l: null, r: hand() });
      // (the egg is in his palm, wherever that is: drawn where the hand was meant to be, it flew up to 37 cm before it)
      const inPalm = () => { const [p, q] = [keloLeftHand, keloRightHand].map((h, i) => h.localToWorld((i ? A2 : A1).set(0, -KELO_PALM, 0))); egg.position.copy(p.distanceToSquared(H) < q.distanceToSquared(H) ? p : q); egg.position.y -= 0.02 * FARM_U; };
      const A1 = new THREE.Vector3(), A2 = new THREE.Vector3();
      if (typeof setKeloReach === 'function') setKeloReach(reach);
      try { while (clock() < ms) { await keloNextFrame(); inPalm(); if (state.riding) break; } }
      finally { if (typeof clearKeloReach === 'function') clearKeloReach(reach); scene.remove(egg); egg.geometry.dispose(); egg.material.dispose(); farm2ShowEggs(flat.item, full); if (G.tray) farm2ShowEggs(G.tray, 0); G.busy = false; G.shown = -1; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farm2EggTrayFrame);
async function farm2FeedHens() {
      const X = farm2State(), n = X.flock.n, kg = Math.round(n * FARM_ANIMALS.hen.feedKg * 14);
      const corn = ((farmState().bins.corn || {}).t || 0) * 1000, wheat = Math.max(0, (farmState().bins.wheat?.t || 0) - farmMillBatchT(farmState())) * 1000;
      if (farmStock('premix') < kg * FARM_FEED.layer.premix * 0.5) { farm2SupplyOrder(['premix', 'oyster'], 'The hens\' premix is nearly gone'); }
      // no grain of his own left for mash: bought layer ration instead (ordered when it runs low)
      if (corn + wheat < kg * 0.5) {
        if (farmStock('layerfeed') < kg) farm2SupplyOrder(['layerfeed'], 'The bins are empty and the hens need feed');
        if (farmStock('layerfeed') < 1) return { type: 'supply', label: 'layer ration for the hens', any: true, needs: [{ stock: 'layerfeed', n: 1 }, { grain: kg * 0.5 }] };
        farmSay('Going to feed the hens', '🐔');
        if (!(await farmGo(farmFeedSpot(), 240000))) return farmRouteWait('fetching the feed');
        const sack = farm2InHands('A bag of layer ration');
        if (!(await farm2StandAt(farm2HopperSpot()))) { setCarriedObject(null); return farmRouteWait('reaching the coop'); }
        const got = Math.min(kg, farmStock('layerfeed'));
        farmSay('Filling the hen feeder', '🐔', `My own grain is gone, so it is bought layer ration this time: ${Math.round(got)} kg in the feeder.`);
        await farm2PourFeed(sack, Math.max(60, jobMinutesMs(1 + got / 25) / farmFastK())); setCarriedObject(null);
        const used = farmUse('layerfeed', got);
        X.feeder = Math.round((X.feeder + used) * 10) / 10;
        return true;
      }
      const mill = farmState().owned.rollermill;
      farmSay('Getting feed for the hens', '🐔');
      if (!(await farmGo((mill && typeof farmShedRollSpot === 'function' && farmShedRollSpot()) || farmFeedSpot(), 240000))) return farmRouteWait('reaching the mill');
      farmSay('Grinding layer mash', '🐔', mill ? `${Math.round(kg * 0.55)} kg corn and ${Math.round(kg * 0.2)} kg wheat through the hammer mill, the premix and oyster shell mixed in.` : 'No mill yet: cracking the grain by hand and mixing in the premix.');
      { const go = () => farmPause(jobMinutesMs(1 + kg / (mill ? 20 : 5))); await (mill && typeof farmShedMash === 'function' ? farmShedMash(go) : go()); }
      const c = Math.min(corn, kg * FARM_FEED.layer.corn + Math.max(0, kg * FARM_FEED.layer.wheat - wheat)), wh = Math.min(wheat, kg - c - kg * 0.25);
      farmSay('Taking the mash to the hens', '🐔');
      const sack = farm2InHands('A bag of layer ration');
      if (!(await farm2StandAt(farm2HopperSpot()))) { setCarriedObject(null); return farmRouteWait('reaching the coop'); }
      farmSay('Filling the hen feeder', '🐔', 'Layer mash into the feeder, fresh water and a look at the flock.');
      await farm2PourFeed(sack, Math.max(60, jobMinutesMs(1 + kg / 25) / farmFastK())); setCarriedObject(null);
      const grain = farmTakeGrain('corn', c / 1000) + farmTakeGrain('wheat', Math.max(0, wh) / 1000);
      const pm = farmUse('premix', kg * FARM_FEED.layer.premix), oy = farmUse('oyster', kg * FARM_FEED.layer.oyster);
      const made = grain * 1000 + pm + oy;
      X.feeder = Math.round((X.feeder + made) * 10) / 10;
      return true;
    }
function farm2OrderHay(bales, why) {
      const X = farm2State(), d = Math.floor(farmDayNow());
      if (farmListRequest('mixed-hay-' + (X.hayOrderDay || 0)) && d - (X.hayOrderDay || 0) < 20) return null;
      X.hayOrderDay = d;
      const lines = [farm2Line('hay_bought', Math.max(1, Math.ceil(bales / 10)), `${bales} round bales: ${why.toLowerCase()}`)];
      const req = farm2SendList('mixed-hay-' + d, 'Farm list: hay for the cattle', '🌾', `${why}. My own hay won't last until the next cut, so I'm buying some from a neighbour.`, lines);
      farm2Log(`Ordered ${bales} round bales of hay: ${why}`);
      return req;
    }
function farm2AskedLines(key) { return (state.requestsToUser || []).filter(r => r.category === 'joblist' && r.farm && !r.declined).flatMap(r => (r.lines || []).filter(l => l.fk === 'supply' && l.key === key && farmLineGot(l) < l.qty)); }
// How much of a supply he asks for at a time, in the sizes the store sells (three cows fill a case of bottles in six days)
const FARM2_CASES = { bottles: 20, cartons: 2, mineral: 8 };
function farm2RunsLow() {
      const X = farm2State(), out = [], low = (k, n) => { if (farmStock(k) < n) out.push(k); };
      if (farm2Adults('dairy').length) low('bottles', 1000);
      if (farm2Cattle().length) { low('mineral', 40); low('vetkit', 0.5); }
      if (X.flock.n) { low('cartons', 120); if (farm2FeedDays().hens < 60) out.push('layerfeed'); }
      return out;
    }
function farm2SupplyOrder(keys, why) {
      const X = farm2State(), d = Math.floor(farmDayNow()), key = 'mixed-sup-' + keys.join('-'), soon = (X.supOrders || {})[key] && d - X.supOrders[key] < 20;
      // Not asked for twice: what stands on a list not sent yet, is on its way, or lies at the Post Office. The 20 days count only for what is on its way or was
      // refused (an old save had them running for a line that was never put on the list)
      const refused = k => (state.requestsToUser || []).some(r => r.category === 'joblist' && r.farm && r.declined && (r.lines || []).some(l => l.key === k));
      keys = keys.filter(k => !(farmToHaul()[k] > 0) && !farm2AskedLines(k).some(l => soon || !((l.sent || 0) >= l.qty)) && !(soon && refused(k)));
      if (!keys.length) return null;
      X.supOrders = X.supOrders || {}; X.supOrders[key] = d;
      // What else runs low in the next two months goes on the same list, and of each enough for months
      farm2RunsLow().forEach(k => { if (!keys.includes(k) && !(farmToHaul()[k] > 0) && !farm2AskedLines(k).length) keys.push(k); });
      const lines = keys.map(k => farm2Line(k, FARM2_CASES[k] || 1, FARM_SUPPLIES[k].label));
      // One open supplies list at a time: anything new goes onto the list you already have
      const open = (state.requestsToUser || []).find(r => r.category === 'joblist' && r.farm && /^mixed-sup-/.test(String(r.farmList || '')) && !r.declined && !r.fulfilled && (r.lines || []).some(l => farmLineGot(l) < l.qty));
      if (open && Array.isArray(open.lines)) {
        // (sent in part: what came and is used up is asked for again on the same line. It counted as asked for, and the hens starved for one vet kit not sent)
        const again = open.lines.filter(o => lines.some(l => l.id === o.id) && farmLineGot(o) >= o.qty);
        again.forEach(o => { o.sent = 0; o.got = 0; o.qty = lines.find(l => l.id === o.id).qty; });
        const added = lines.filter(l => !open.lines.some(o => o.id === l.id) && farmLineGot({ ...l, got: 0 }) < l.qty).map(l => ({ ...l, sent: 0, got: 0 }));
        if (added.length || again.length) { open.lines.push(...added); open.listRev = Date.now(); savePersistentBrainState(); }
        return open;
      }
      return farm2SendList(key + '-' + d, 'Farm list: supplies for the animals', '🧰', why, lines);
    }

// Days of feed left. The hens: the feeder, the bought ration and their share of the grain; the cattle: the bunk and the stack (99 while they graze)
function farm2FeedDays(d = farmDayNow()) {
      const X = farm2State(), F = farmState(), dem = farm2CattleDemand(d), hen = X.flock.n * FARM_ANIMALS.hen.feedKg;
      const grain = (((F.bins.corn || {}).t || 0) + Math.max(0, ((F.bins.wheat || {}).t || 0) - farmMillBatchT(F))) * 1000;
      const hens = hen ? Math.floor((X.feeder + farmStock('layerfeed')) / hen + grain / (hen * 0.75 + dem.grain)) : 99;
      return { hens, cattle: dem.tmr && !(X.herdOut && farm2GrazingSeason(d)) ? Math.floor(X.bunk / dem.tmr + (farm2HayKg() + farmStock('hay_bought') * 450) / Math.max(1, dem.hay)) : 99 };
    }
// Feed that is getting short and stands on a list nobody has sent: said on the farm's card from 30 days before it is gone
function farm2FeedNotes(d = farmDayNow()) {
      const D = farm2FeedDays(d), out = [];
      [['hens', 'layerfeed', 'The hens', 'the layer ration'], ['cattle', 'hay_bought', 'The cattle', 'the hay']].forEach(([who, key, name, what]) => {
        if (D[who] < 30 && farm2AskedLines(key).some(l => (l.sent || 0) < l.qty)) out.push(`${name} have feed for ${D[who]} more day${D[who] === 1 ? '' : 's'}. Please send ${what} on my farm list.`);
      });
      return out;
    }
// Every new day: the hens' ration is ordered a month ahead, and a list left lying is asked for again every five days
function farm2FeedWatch(day) {
      const X = farm2State();
      if (X.flock.n && farm2FeedDays(day).hens < 30) farm2SupplyOrder(['layerfeed'], 'The hens\' feed runs out within a month');
      const notes = farm2FeedNotes(day);
      if (!notes.length || day - (X.feedAsked ?? -99) < 5) return;
      X.feedAsked = day;
      notes.forEach(t => { showToast('🌾 ' + t); state.chatLog.push({ sender: 'Kelo-1', text: t, time: 'Just now', isBot: true }); });
    }

// --- Health, calving and the daily look ------------------------------------------------------------------------
function farm2AnimalSpot(a) { const R = farm2Rects(); const r = a.inPen || !R.herdOut ? R.pen : R.pasture; return a.x != null ? { x: a.x, z: a.z } : { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }; }
// Up to a cow or a calf, to her side: she stands for him, his hands on her flank. (He went for a spot 1.7 u from her middle whichever way she stood, inside
// her as often as not: solid, he never got there and gave the sick one up.) From the barn or the milk house, where he does not go in, she comes out to the
// pen for it and goes back after (he treated her from outside the wall, 21 u off). a.outFor, saved: she is in the pen for this only. A function that lets her go
// again, or null
async function farm2Beside(a) {
      const s0 = farm2Sprite(a.id), back = () => { if (a.outFor) { a.outFor = false; a.inPen = false; farm2Place3D(); } };
      // (in the barn with him able to go in: she eats at her headlock and stands there for him, a calf or a cow in a pen where she is)
      if (s0 && s0.area === 'barn' && farm2InBarn() && (await farmBarnReady())) {
        const done = farmBarnToFeed(s0); await farmUntil(() => !(s0.path.length > s0.pi), 60000);
        const letGo = await farm2BesideHer(a); if (letGo) return () => { letGo(); done(); };
        done();
      }
      if (s0 && !a.inPen && (s0.area === 'barn' || s0.area === 'milk')) {
        a.inPen = a.outFor = true; farm2Place3D();
        farmSay(`Bringing ${a.name || 'her'} out to the pen`, '🐄');
        const t0 = Date.now(); while (s0.path.length > s0.pi && Date.now() - t0 < 240000 / farmFastK()) await farmPause(500);
      }
      const letGo = await farm2BesideHer(a);
      if (!letGo) { back(); return null; }
      return () => { letGo(); back(); };
    }
async function farm2BesideHer(a) {
      for (let n = 0; n < 3; n++) {
        const s = farm2Sprite(a.id), at = s || farm2AnimalSpot(a);
        if (Math.hypot(at.x - state.botPos.x, at.z - state.botPos.z) > 14 && !(await farmGo(at, 240000, 12))) { if (n > 1) return null; continue; }
        if (!s) return () => {};
        s.held = Date.now() + 90000;
        const B = FARM2_BREEDS[s.kind] || FARM2_BREEDS.dairy, r = cattleHalf(s) * FARM_U, d = r + (typeof SOLID !== 'undefined' ? SOLID.R : 0.4) + (a.calf ? 0.15 : 0.27), nx = Math.sin(s.h), nz = Math.cos(s.h);
        const sides = [1, -1].map(k => ({ k, x: s.x + nx * d * k, z: s.z + nz * d * k })).sort((p, q) => Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) - Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z));
        for (const q of sides) {
          if (!(await farm2StandAt({ x: q.x, z: q.z, face: Math.atan2(-nx * q.k, -nz * q.k) }))) continue;
          s.held = Date.now() + 30 * 60000;
          // (on her own skin, wherever that is as she gets up and stands)
          const y = B.bodyY + (a.calf ? 0.42 : 0.1), ux = Math.cos(s.h), uz = -Math.sin(s.h), l = new THREE.Vector3(), rr = new THREE.Vector3(); let was = '';
          const hand = (k, o) => { if (!cattleTouch(s, q.k, k / FARM_U, s.lie > 0.5 ? 0.5 : y * s.sc, o)) o.set(s.x + nx * r * q.k + ux * k, s.y + y * s.sc * FARM_U, s.z + nz * r * q.k + uz * k); };
          const reach = () => { const key = [s.x, s.z, s.y, s.h, s.lie].map(v => v.toFixed(2)).join(); if (key !== was) { was = key; hand(0.3 * s.sc, l); hand(-0.3 * s.sc, rr); } return { l, r: rr }; };
          if (typeof setKeloReach === 'function') setKeloReach(reach, 30 * 60000, { held: true });
          return () => { s.held = 0; if (typeof clearKeloReach === 'function') clearKeloReach(reach); };
        }
        s.held = 0;   // (she stands against a rail or another one: again, from where she is then)
      }
      return null;
    }
// The syringe out of his pack, in his fist at her side, and back into the pack (BUG-689: he stood by her for two and a half minutes with empty hands)
const FARM_SYRINGE = { file: 'items/vet-syringe.glb', metres: 0.225 };
async function farm2TreatHands(ms, own) {
      const t0 = Date.now(), m = own && typeof loadRealModelFile === 'function' ? await Promise.race([loadRealModelFile(FARM_SYRINGE), farmPause(6000)]) : null, left = () => Math.max(60, ms - (Date.now() - t0));
      if (!m || !m.isObject3D || (typeof carriedObject !== 'undefined' && carriedObject)) return farmPause(left());
      const o = realSize(new THREE.Group()); o.add(copyRealModel(m));
      Object.assign(o.userData, { itemName: 'A livestock syringe', realModelFile: FARM_SYRINGE.file, fist: { at: [0, 0.05, 0], thick: 0.012, tilt: [0, -Math.PI / 2] } });
      o.children[0].rotation.y = -Math.PI / 2;   // (its needle before him)
      o.userData.fist.tilt = [0, 0];
      try {
        setCarriedObject(o, 0, { inHand: true, fromPack: true });   // (out of his pack, and back into it)
        await farmPause(1800);
        keloDoing('machine');
        await farmPause(Math.max(60, left() - 1500));
      } finally { keloDoing(null); if (carriedObject === o) { setCarriedObject(null, 0, { pack: true }); if (typeof keloHandoffSettled === 'function') await keloHandoffSettled(); } }
    }
async function farm2Treat(a) {
      const X = farm2State();
      farmSay(`Going to see to ${a.name}`, '🩺');
      const letGo = await farm2Beside(a);
      if (!letGo) return farmRouteWait('reaching the animal');
      const T = { mastitis: 'Strip the quarter, a CMT paddle: clinical mastitis. Intramammary antibiotic, her milk kept out of the tank for the withdrawal days.',
        lameness: 'Lift the foot, trim it, a block on the good claw.', 'foot rot': 'Swollen between the claws: clean, a long-acting antibiotic, dry bedding.',
        pinkeye: 'A cloudy eye: a patch and an antibiotic shot.', scours: 'Weak and loose: electrolytes in a bottle twice a day, kept warm.' }[a.sick] || 'Temperature, a look, the right treatment.';
      const kit = farmStock('vetkit') >= 0.1;
      farmSay(`Treating ${a.name}`, '🩺', kit ? T : `I have no vet supplies left, so I call the vet out for ${a.name}.`);
      try { await farm2TreatHands(jobMinutesMs(kit ? 5 : 10), Boolean(kit)); } finally { letGo(); }
      if (kit) farmUse('vetkit', 0.15);
      else { farm2Earn(-180, `Vet call for ${a.name}`); farm2SupplyOrder(['vetkit'], 'The vet kit is used up'); }
      X.vet.unshift({ day: Math.floor(farmDayNow()), who: a.name, what: a.sick, by: kit ? 'him' : 'the vet' });
      farmLog(`Treated ${a.name} for ${a.sick}`);
      a.sick = null; a.health = Math.min(100, a.health + 15);
      return true;
    }
async function farm2CheckCalf(b) {
      const X = farm2State(), calf = X.herd.find(a => a.id === b.id);
      if (!calf) return farmRouteWait('finding the calf');
      const letGo = await farm2Beside(calf);
      if (!letGo) return farmRouteWait('reaching the calf');
      farmSay('A new calf', '🐮', `${b.dam}'s ${b.sex === 'm' ? 'bull' : 'heifer'} calf: up and sucking, navel dipped in iodine, an ear tag in. Colostrum in the first hours is everything.`);
      try { await farmPause(jobMinutesMs(4)); } finally { letGo(); }
      if (farmStock('vetkit') > 0.05) farmUse('vetkit', 0.05);
      b.checked = true;
      const dam = X.herd.find(a => a.name === b.dam); if (dam) dam.inPen = false;
      farmDiary(`${b.dam} had a calf`, '🐮', `${b.dam} the ${FARM_ANIMALS[b.kind].breed} had a ${b.sex === 'm' ? 'bull' : 'heifer'} calf on her own in the night. I dipped the navel, tagged it, and watched it drink. ${b.kind === 'dairy' ? 'She is milking again: the robot will find her.' : 'It will run with its mother all summer.'}`);
      return true;
    }
async function farm2CalvingPen(a) {
      if (typeof farmBarnReady === 'function' && farmBarnOpen() && farmStock('bedding') >= FARM_BALES.strawM3 && (await farmBarnReady()) && (await farmBarnBedPen(a.name))) {
        a.inPen = true; farm2Place3D();
        farmSay(`${a.name} is close to calving`, '🐄', 'Springing, restless, her tail raised: into the calving pen on clean straw. I will check her every few hours.');
        const s = farm2Sprite(a.id), at = farmInAt('barn', -1.2, 3); await farm2StandAt({ ...at, face: farmBarnYaw(0, -1) });
        await farmUntil(() => !s || !(s.path.length > s.pi), jobMinutesMs(3)); return true;
      }
      const pen = farm2PenSpot();
      if (!(await farmGo(pen, 240000))) return farmRouteWait('reaching the work site');
      farmSay(`${a.name} is close to calving`, '🐄', 'Springing, restless, her tail raised: into the calving pen with clean bedding. I will check her every few hours.');
      await farmPause(jobMinutesMs(3));
      a.inPen = true;
      if (farmStock('bedding') > 0.1) farmUse('bedding', 0.2);
      return true;
    }
async function farm2HealthCheck() {
      const X = farm2State(), C = farm2Cattle();
      const R = farm2Rects(), r = X.herdOut ? R.pasture : R.pen;
      const thin = C.filter(a => a.bcs < 2.6), low = farm2FeedBudget();
      farmSay('Going to look the herd over', '🔎');
      const say = (card = 'Looking the herd over from the alley') => farmSay(card, '🔎', `${C.length} head. Condition ${Math.round(C.reduce((s, a) => s + a.bcs, 0) / Math.max(1, C.length) * 10) / 10} on average${thin.length ? `, ${thin.map(a => a.name).join(' and ')} on the thin side` : ''}. Feet, eyes, manure all looked at. Bunk: ${low.bunkDays} days; ${X.flock.n} hens laying about ${X.flock.layToday} a day.`);
      const ms = jobMinutesMs(1 + C.length / 2);
      if (!(farm2InBarn() && (await farmBarnReady()) && (await farmBarnLook(say, ms)))) {
        if (!(await farmGo({ x: (r.x0 + r.x1) / 2, z: r.z1 + 1 }, 240000))) return farmRouteWait('reaching the work site');
        // (from one end of the fence to the other, a while at each place, his eyes on them: he stood with his arms hanging in one spot for two minutes, and the
        // card had him walking through them)
        const n = 4, w = (r.x1 - r.x0) / n, t0 = Date.now(), yaw = Math.PI;
        for (let i = 0; i < n; i++) {
          const at = { x: r.x0 + w * (i + 0.5), z: r.z1 + 1 };
          say(i ? 'Walking along the fence to the next ones' : 'Looking the herd over from the fence'); if (i || Math.abs(state.botPos.x - at.x) > 1) await farmGo(at, 30000);
          state.botRotY = yaw; say('Looking the herd over from the fence'); await farmPause(Math.max(1500, (ms - (Date.now() - t0)) / (n - i)));
        }
      }
      X.lastCheck = Math.floor(farmDayNow());
      return true;
    }
async function farm2BedStalls() {
      const X = farm2State(); if (!(await farmBarnReady())) return farmRouteWait('reaching the barn');
      const n = await farmBarnBedStalls(); if (!n) return farmRouteWait('bedding the stalls');
      X.lastBedding = Math.floor(farmDayNow()); farmLog(`Fresh straw in ${n} stalls`); return true;
    }
// Behind the herd at its own pace: to where the last one of them was some seconds ago, never nearer to any than a few steps. He ran past them on the field
// road and brushed a cow for 2 s, 16 cm deep. Up to where the last one turns in at the end: from there he goes to his own spot beside the gate
const FARM2_BEHIND = { back: 7, near: 4.5, step: 3, end: 2 };
async function farm2HerdBehind(out, on) {
      if (typeof farm2V === 'undefined') return; const B = FARM2_BEHIND, trail = [], cows = () => [...farm2V.sprites.values()].filter(s => s.kind !== 'hen' && !s.dead), left = s => s.path.length - s.pi, off = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      while (on()) {
        const L = cows().filter(s => left(s) > 0), last = L.sort((a, b) => left(b) - left(a))[0]; if (!last || (out && left(last) <= B.end)) return;
        trail.push({ x: last.x, z: last.z }); if (trail.length > B.back) { const q = trail.shift(); if (off(state.botPos, q) > B.step && !cows().some(s => off(s, q) < B.near)) await farmGo(q, 12000, 1.2); }
        await farmPause(1000);
      }
    }
async function farm2MoveHerd(out) {
      const X = farm2State();
      const pen = farm2HerdSpot('pen'), gate = farm2HerdSpot('pasture');
      // he opens the gate the herd leaves by, walks behind them, and shuts the other one after them
      // (they stand in the barn: he sends them out from its feed alley)
      farmSay(out ? 'Going to let the herd out' : 'Going to fetch the herd in', '🐄');
      // (to one side of it: in its middle he stood before the calves, whose way out of the calving pen goes down there, for as long as he waited for them)
      const inBarn = out && farm2InBarn() && (await farmBarnReady()) && (await farmBarnStand(1.9, 7.5, 0, 1));
      if (!inBarn && !(await farmGo(out ? pen : gate, 240000))) return farmRouteWait('reaching the pen');
      farmSay(out ? 'Turning the herd out' : 'Bringing the herd in', '🐄', out ? (inBarn ? 'Up and out, girls: they back out of their stalls one after another, out by the south doors and up the field road past the bins to the pasture gate.' : 'East gate open: the cows go up the field road past the bins, across the yard and in at the pasture gate.') : `The pasture is grazed down${farm2GrazingSeason() ? '' : ' and the season is over'}: back down the lane to the pen, the bunk, and the barn stalls at night.`);
      const wasOut = X.herdOut;
      X.herdOut = out;
      farm2Place3D();
      let t0 = Date.now();
      const walking = () => typeof farm2V !== 'undefined' && [...farm2V.sprites.values()].some(s => s.kind !== 'hen' && !s.dead && s.path.length - s.pi > (out ? 1 : 0));   // (out: the last one is through the pasture's gate; to her own spot in it she goes without him)
      if (inBarn) { const L = [...farm2V.sprites.values()].filter(s => s.kind !== 'hen'); await farmUntil(() => !L.some(farmBarnInside), 150000); t0 = Date.now(); }
      await farm2HerdBehind(out, () => walking() && Date.now() - t0 < 420000 / farmFastK());
      if (!(await farmGo(out ? gate : pen, 240000))) {
        X.herdOut = wasOut; farm2Place3D();
        return farmRouteWait('following the herd');
      }
      while (walking() && Date.now() - t0 < 480000 / farmFastK()) await farmPause(1000);   // (ten head with calves take up to four minutes from the far end, five were too few now and then: he sent them all back and began again an hour later)
      if (walking()) {
        X.herdOut = wasOut; farm2Place3D();
        return farmRouteWait('moving the whole herd');
      }
      if (!out && farm2InBarn() && (await farmBarnReady()) && (await farmBarnStand(0, 7.5, 0, 1))) { farmSay('Seeing the herd into the stalls', '🐄', 'Every one in her own stall, water running, the gates shut.'); await farmPause(jobMinutesMs(0.5)); }
      farmLog(out ? 'Herd out on pasture' : 'Herd in off the pasture');
      return true;
    }
async function farm2PickUpDeadHens() {
      const X = farm2State(), n = X.flock.dead;
      if (!n) return true;
      if (!(await farmGo(farm2Spot('coop', 1), 240000))) return farmRouteWait('reaching the coop');
      farmSay('A sad job', '🐔', `${n} dead hen${n > 1 ? 's' : ''} out of the run and the coop, into a bag for the deadstock bin.`);
      await farmPause(jobMinutesMs(1 + n));
      X.flock.dead = Math.max(0, X.flock.dead - n);
      if (typeof farm2Place3D === 'function') farm2Place3D();
      farmLog(`Picked up ${n} dead hen${n > 1 ? 's' : ''}`);
      return true;
    }

// --- Milk and eggs ---------------------------------------------------------------------------------------------------
async function farm2BottleMilk() {
      const X = farm2State();
      const indoors = typeof farmMilkOpen === 'function' && farmMilkOpen();   // (in by the door, to the vat and the bench: js/farmmilk.js)
      if (!(await farmGo(indoors ? farmMilkSpot(...FARM_MILK.vat.at, -1, 0) : farm2Spot('milkhouse'), 240000))) return farmRouteWait('reaching the milkhouse');
      const batch = X.tankL;
      const bottles = Math.floor(farmStock('bottles'));
      const L = Math.min(X.tankL, Math.max(0, bottles), 300);
      farmSay('Bottling milk', '🥛', `${Math.round(X.tankL)} L in the bulk tank at 3 °C. ${L ? `${Math.round(L)} L through the pasteurizer (63 °C for 30 minutes), cooled and bottled with the cream on top.` : 'No bottles left: it goes to the calves.'}`);
      if (L > 0 && indoors) { if (!(await farmMilkBottles(L))) return farmRouteWait('bottling the milk'); } else await farmPause(jobMinutesMs(L ? 30 + L / 30 : 1));
      if (L > 0) { farmUse('bottles', Math.floor(L)); farm2StoreAdd('milk', Math.floor(L)); }
      if (farmStock('bottles') < 160) farm2SupplyOrder(['bottles'], 'Running out of milk bottles');
      const rest = batch - L;
      X.calfMilkL = (X.calfMilkL || 0) + rest;
      X.tankL = Math.max(0, X.tankL - batch); if (!X.tankL) X.tankDays = 0;
      farmLog(`Bottled ${Math.floor(L)} L of milk`);
      return true;
    }
async function farm2CollectEggs() {
      const X = farm2State(), eggs = X.flock.nestEggs;
      if (typeof farmCoopOpen === 'function' && farmCoopOpen()) {   // (in by the door, to the nests)
        farmSay('Collecting eggs', '🥚', `${eggs} eggs in the nests, out of the straw into the basket, one at a time.`); if (!(await farmGo(farmCoopSpot(-0.45, 0, -1, -0.15), 240000)) || !(await farmCoopGather(eggs, Math.max(60, jobMinutesMs(1 + eggs / 24) / farmFastK())))) { setCarriedObject(null, 0, { stow: true }); return { type: 'time', label: 'getting to the coop' }; }
      } else {
      if (!(await farmGo(farm2EggSpot(), 240000))) return { type: 'time', label: 'getting to the coop' };
      const flat = farm2InHands('egg flat'); farm2ShowEggs(flat.item, 0); if (realModelsPending(flat.obj)) { await realModelsPending(flat.obj); farm2ShowEggs(flat.item, 0); }
      if (!(await farm2StandAt(farm2EggSpot()))) { setCarriedObject(null); return { type: 'time', label: 'getting to the coop' }; }
      farmSay('Collecting eggs', '🥚', `${eggs} eggs from the tray under the nest boxes into the flat.`);
      await farm2GatherEggs(flat, eggs, Math.max(60, jobMinutesMs(1 + eggs / 24) / farmFastK()));
      }
      if (X.flock.dead > 0) { const r = await farm2PickUpDeadHens(); if (r !== true) return r; }
      // he carries them to the packing shed (its cooler), or the farmhouse kitchen before the shed is built
      const cool = farm2Done('packshed');
      // (until he is there the eggs are in his hands, not in the cooler: nothing is booked)
      farmSay(`Taking the eggs to the ${cool ? 'packing shed' : 'kitchen'}`, '🥚');
      const inside = cool && typeof farmPackOpen === 'function' && farmPackOpen();
      if (!(await farmGo(inside ? farmPackSpot(...FARM_PACK.sill, 0, -1) : farm2Spot(cool ? 'packshed' : 'farmhouse'), 240000))) { if (typeof setCarriedObject === 'function') setCarriedObject(null); return { type: 'time', label: `getting the eggs to the ${cool ? 'cooler' : 'kitchen'}` }; }
      const dozen = Math.min(Math.floor(eggs / 12), Math.floor(farmStock('cartons'))), loose = eggs - dozen * 12;
      farmSay('Packing eggs', '🥚', `Washed, candled, sized: ${dozen} dozen into cartons and into the ${cool ? 'cooler' : 'kitchen fridge'}.${loose ? ` ${loose} left over${dozen * 12 + 12 <= eggs ? ' with no cartons for them' : ''}: they go in a flat for the kitchen.` : ''}`);
      const packed = inside ? await farmPackEggs(eggs, dozen, jobMinutesMs(1 + eggs / 12)) : null;   // (at the egg bench in there)
      if (packed === false) { if (typeof setCarriedObject === 'function') setCarriedObject(null); return { type: 'time', label: 'packing the eggs' }; }
      if (packed === null) await farmPause(jobMinutesMs(1 + eggs / 12));
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      farmUse('cartons', dozen);
      farm2StoreAdd('eggs', dozen);
      if (loose) { X.kitchenEggs = (X.kitchenEggs || 0) + loose; farmLog(`${loose} eggs not packed (${dozen * 12 + 12 <= eggs ? 'out of cartons' : 'less than a dozen'})`); }
      X.flock.nestEggs = Math.max(0, X.flock.nestEggs - eggs);
      X.lastEggs = Math.floor(farmDayNow());
      if (farmStock('cartons') < 30) farm2SupplyOrder(['cartons'], 'Nearly out of egg cartons');
      return true;
    }

// --- Hay ---------------------------------------------------------------------------------------------------------------
// The north field leaves the grain rotation once its grain is off (or straight away if nothing grows on it):
// from then on it is his hay field, one of his plots
function farm2ClaimHayField() {
      const X = farm2State(), F = farmState();
      if (!X.hayPlanned || X.hayId) return null;
      const f = F.fields.find(x => x.id === X.hayPlanned);
      if (!f || f.soil === 'seeded' || f.op || F.fields.length < 2 || (farmBusy && farmBusy !== 'mixed' && farmBusy !== (farm2Task() || {}).id)) return null;
      F.fields = F.fields.filter(x => x.id !== f.id);
      f.use = 'hay'; f.crop = null; f.planned = 'hay'; f.swath = null;
      X.plots.push(f); X.hayId = f.id;
      farm2Log(`The ${f.name.toLowerCase()} leaves the grain rotation: it will be hay`);
      return f;
    }
// Sowing it: disc the stubble, drill the alfalfa-grass mix
async function farm2SowHay(f) {
      const X = farm2State(), F = farmState(), ha = farmFieldHa(f), need = FARM_CROPS.hay.seed * ha;
      if (farmStock('seed_hay') < need) { farm2SendList('mixed-hayseed', 'Farm list: hay seed', '🌿', 'Alfalfa-grass seed for the north field.', [farm2Line('seed_hay', (need - farmStock('seed_hay')) / FARM_SUPPLIES.seed_hay.per, `${Math.round(need)} kg for ${Math.round(ha * 100) / 100} ha`)]); return { type: 'supply', label: 'hay seed', needs: [{ stock: 'seed_hay', n: need }] }; }
      if (f.soil !== 'harrowed') { const r = await farmWorkField(f, 'disc'); if (r !== true) return r; }
      f.crop = 'hay'; f.planned = 'hay';
      const r = await farmWorkField(f, 'seed');
      if (r !== true) { if (f.soil !== 'seeded') f.crop = null; return r; }
      f.use = 'hay'; f.q = 1; f.cutsThisYear = 0; f.swath = null; f.g = 0.02;
      farmDiary('Sowed the north field to hay', '🌿', `The north field is out of the grain rotation now: disced, then drilled with ${Math.round(need)} kg of alfalfa and orchardgrass. It will take a couple of months to establish; after that it gives three cuts a year for five years or more, and the alfalfa puts nitrogen back into the soil.`);
      return true;
    }
async function farm2Bale(f) {
      const X = farm2State(), sq = (X.hay.square || 0) + ((X.fieldBales || {}).square || 0) < 60 && FARM_CROPS.hay && (f.cutsThisYear || 0) >= 2;
      const key = sq ? 'balesq' : 'bale';
      if (!farmState().owned[FARM_OPS[key].impl]) return { type: 'delivery', label: `the ${FARM_IMPLEMENTS[FARM_OPS[key].impl].label.toLowerCase()}`, needs: [{ own: FARM_OPS[key].impl }] };
      if (farmStock(sq ? 'twine' : 'netwrap') < 1) { farm2SupplyOrder([sq ? 'twine' : 'netwrap'], 'Out of baling supplies'); return { type: 'supply', label: sq ? 'baler twine' : 'net wrap', needs: [{ stock: sq ? 'twine' : 'netwrap', n: 1 }] }; }
      const S = f.swath;
      farmSay('Checking the hay', '🌾', `Moisture tester into the windrow: ${Math.round(S.m)}%. ${sq ? 'Small squares this cut, for the stand and the hens.' : 'Round bales for the cows.'}`);
      if (!(await farmGo({ x: f.x0 - 2, z: (f.z0 + f.z1) / 2 }, 240000))) return farmRouteWait('reaching the windrow');
      await farmPause(jobMinutesMs(2));
      return farm2Pass(f, key);
    }
function farm2HayIn() { return farm2State().hay.square && typeof farmBarnOpen === 'function' && farmBarnOpen() ? 'Hay in the shed and the loft' : 'Hay in the shed'; }
// In from the fields with the wagon on: down the field road and in along the front of the yard. Straight for the hay shed it was sent in between the barn, the milk
// house and the dryer, 12 m long, and stood there for good. (Not from the barn or the shed: he is in the yard then)
async function farmHayYard(v) {
      const q = farmWorld(76, 28), l = farmLocalOf(state.botPos.x, state.botPos.z); if (l.xm < 62 || l.dm < 34 || (state.farm.hitch || {}).impl !== 'balewagon') return true;
      return farmDrive(v, q, 1, 120000, 4 * FARM_U);
    }
async function farm2HaulBales() {
      const X = farm2State(), B = X.fieldBales, v = farmMachineOf('compact') || farmMachineOf('tractor');
      if (!v) return { type: 'delivery', label: 'a tractor' };
      if (!(await farmFuelUp(v))) return farmFuelUp.why || { type: 'supply', label: 'diesel', needs: [{ fuel: v.id }] };
      const f = X.plots.find(p => p.id === B.field) || farm2HayField();
      const hs = farmWorld(28, 81.5);   // (the wagon, 12 m long with the tractor, along the hay shed's front; he backs out east from there)
      const trips = Math.max(1, Math.ceil(B.round / 8) + (B.square ? 1 : 0)), k = farmFastK();
      if (farmState().owned.balewagon && !(await farmHitch(v, 'balewagon'))) return farmRouteWait('reaching the bale wagon');
      for (let i = 0; i < trips; i++) {
        const load = Math.min(8, B.round);
        if (!f) return farmRouteWait('locating the bales');
        if (k <= 1 || i % k === 0 || i === trips - 1) {
          farmSay('Driving out to the bales', '🚜');
          // (a bale before the wheels a few steps short of the middle: he is among them, that will do. He came no nearer however often he tried, and the hay stayed out)
          const mid = { x: (f.x0 + f.x1) / 2, z: f.z0 + (f.z1 - f.z0) * ((i + 0.5) / trips) };
          if (!(await farmDrive(v, mid)) && !(state.riding === v.id && Math.hypot(state.botPos.x - mid.x, state.botPos.z - mid.z) < 5 * FARM_U)) return farmRouteWait('reaching the bales');
          farmSay('Loading bales', '🌾', B.round ? 'Bale spear into each bale, onto the wagon, eight to a load.' : 'Small squares onto the wagon, stacked tight.');
          const minutes = 1 + (load ? load / 2 : B.square / 6);
          await farmPause(jobMinutesMs(minutes));
          X.wagonBales = load || B.square; X.wagonSquare = !load;
          farm2Refresh3D(true); if (typeof vsAskLand === 'function') vsAskLand(f.x0, f.z0, f.x1, f.z1);
          // (the small squares go into the barn's loft: the wagon before its north door)
          if (!load && k <= 1 && typeof farmBarnHaulIn === 'function' && farmBarnOpen() && farmState().owned.balewagon) {
            farmSay('Hauling the small squares to the barn', '🚜');
            await farmHayYard(v); if (state.riding !== v.id) return farmRouteWait('reaching the barn');
            const there = await farmBarnWagonIn(v);
            if (there) { const n = B.square; await farmUnboard(v); const up = await farmBarnHaulIn(n); if (up < n) X.hay.square += B.square; B.square = 0; X.wagonBales = 0; X.wagonSquare = false; X.hay.q = Math.round(((X.hay.q || 0.8) * 0.6 + B.q * 0.4) * 100) / 100; break; }
          }
          farmSay('Hauling the hay to the shed', '🚜');
          if (farmState().owned.balewagon) await farmHayYard(v);
          if (!(await farmDrive(v, hs))) return farmRouteWait('reaching the hay shed');
          farmSay('Stacking hay in the shed', '🌾', 'Off the wagon and onto the stack, butt to butt, out of the rain.');
          await farmPause(jobMinutesMs(minutes));
        }
        B.round -= load; X.hay.round += load; X.wagonBales = 0; X.wagonSquare = false;
        if (i === trips - 1 && B.square) { X.hay.square += B.square; B.square = 0; }
        X.hay.q = Math.round(((X.hay.q || 0.8) * 0.6 + B.q * 0.4) * 100) / 100;
        farm2Refresh3D(true);
      }
      B.round = 0; B.square = 0;
      if (farmState().hitch) await farmUnhitch();
      await farmPark(v);
      farmDiary(farm2HayIn(), '🌾', `Another cut in: the stack is ${X.hay.round} round bales and ${X.hay.square} small squares, about ${Math.round(farm2HayKg() / 100) / 10} t, quality ${Math.round(X.hay.q * 100)}%. ${farm2FeedBudget().hayShortKg > 0 ? 'Still not enough for the winter at this rate.' : 'Enough for the winter if nothing goes wrong.'}`);
      return true;
    }

// --- The plots ------------------------------------------------------------------------------------------------------------
async function farm2Plant(p) {
      const crop = p.plan || p.planned, C = FARM_CROPS[crop], ha = farmFieldHa(p);
      const missing = farmOpUses({ ...p, crop }, 'plant').filter(([k, a]) => farmStock(k) < a);
      if (missing.length) {
        const lines = missing.map(([k, a]) => farm2Line(k, (a - farmStock(k)) / FARM_SUPPLIES[k].per,
          `${farmFmt(k, a)} of ${FARM_SUPPLIES[k].label}`));
        farm2SendList('mixed-seed-' + p.id + '-' + worldNow().year, `Supplies for the ${p.name.toLowerCase()}`,
          C.emoji, `I need these supplies to plant the ${p.name.toLowerCase()}.`, lines);
        return { type: 'supply', label: missing.map(([k]) => FARM_SUPPLIES[k].label).join(', '), needs: missing.map(([k, a]) => ({ stock: k, n: a })) };
      }
      p.crop = crop;
      const r = await farm2Pass(p, 'plant');
      if (r !== true) { if (p.soil !== 'seeded') p.crop = null; return r; }
      farmDiary(`Planted the ${p.name.toLowerCase()}`, C.emoji, `${C.variety} in the ${p.name.toLowerCase()}, ${Math.round(ha * 10000)} m², with drip tape down every bed. About ${C.days} days to harvest if the water holds.`);
      return true;
    }
async function farm2Irrigate(p, on) {
      const X = farm2State(), r = farmBuildingRect('well'); if (typeof farmPumpOpen === 'function' && farmPumpOpen()) return farmPumpIrrigate(p, on);   // (in the pump house, by its valve: js/farmpump.js)
      if (!(await farmGo({ x: r.x + r.hw + 1.5, z: r.z + r.hd + 1.5 }, 240000))) return farmRouteWait('reaching the work site');
      farmSay(on ? 'Opening the drip' : 'Closing the drip', '💧', on ? `The ${p.name.toLowerCase()} is down to ${Math.round(p.m * 100)}% soil moisture: valve open, the pump kicks on, 40 L a minute through the filter to the drip tape.` : `The ${p.name.toLowerCase()} is wet enough (${Math.round(p.m * 100)}%): valve closed.`);
      await farmPause(jobMinutesMs(1));
      X.irrigating[p.id] = on;
      return true;
    }
// Beans and squash by hand: a green crate from the packing shed down beside him at the plants, he on his knee, one hand holding the plant, the other from it to
// the crate and back, the crate fuller each time; up with it and on to the next place. (He stood at the end of the bed for minutes, both arms hanging)
function farmPickCrate(crop, k = 0) { try { return typeof farmPackCrate === 'function' && farmGlbScene('packshed') ? farmPackCrate(crop, k) : null; } catch (e) { return null; } }
// The handful he lets go of over the crate: down into it, turning a little (k: how far into its round since he opened his fingers, cyc: how long a round is, ms)
function farmPodsFall(o, one, k, cyc, crate) {
      const t = k * cyc / 1000; if (k < 0) { o.userData.y0 = null; o.visible = false; return; }
      if (o.userData.y0 === null || o.userData.y0 === undefined) { one.updateWorldMatrix(true, false); one.matrixWorld.decompose(o.position, o.quaternion, o.scale); o.userData.y0 = o.position.y; }
      o.position.x += (crate.position.x - o.position.x) * 0.06; o.position.z += (crate.position.z - o.position.z) * 0.06; const y = o.userData.y0 - 7.85 * t * t, low = crate.position.y + 0.09 * FARM_U; o.position.y = Math.max(low, y); o.visible = t < 0.5; if (y > low) o.rotation.x += 0.02;
    }
// The bare lane between two rows nearest to z (js/crops.js cropKit: the rows run along x, one a patch): there he kneels, a row before him and the crate beside him
function farmPickLane(p, z) { const n = Math.max(1, Math.round((p.z1 - p.z0) / CROP_PATCH_Z)), d = (p.z1 - p.z0) / n; return p.z0 + Math.max(1, Math.min(n - 1, Math.round((z - p.z0) / d))) * d; }
async function farmPickBed(p, crop, crate, k0, k1, ms, right) {
      state.targetPos = { ...state.botPos }; await farmFaceTo(right ? Math.PI : 0); await farmPause(300);
      const at = (ahead, side, h) => { const g = keloGroup.position, a = keloGroup.rotation.y, x = g.x + Math.sin(a) * ahead + Math.cos(a) * side, z = g.z + Math.cos(a) * ahead - Math.sin(a) * side; return new THREE.Vector3(x, keloFloorAt(x, z) + h, z); };
      const C0 = at(0.03, -0.82, 0);   // (4 cm further off than it was: 5 cm in his shin as he took it up; at the row's end beside the plot, not on the plants, which grew up through it, and on the side his leg is not stretched out to)
       if (carriedObject === crate) { let there = false; setCarriedObject(null, 0, { to: C0, placed: () => { there = true; } }); await farmUntil(() => there, 4000); await keloHandoffSettled(); }
      const pods = crop === 'bean', one = farmPackPiece(pods ? 'beans' : 'potato', crop), fall = pods && one ? one.clone() : null, L = new THREE.Vector3(), R = new THREE.Vector3(), CYC = 2600, clock = keloClock(), over = at(0, -0.77, 0.66), soft = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
      keloDoing('kneelOver'); await farmPause(1100);
      if (one) { one.scale.setScalar((pods ? FARM_U : 1.6) / (keloLeftHand.getWorldScale(new THREE.Vector3()).x || 1)); if (pods) one.position.set(-(keloLeftHand.userData.side || -1) * 0.036, -KELO_PALM - 0.012, 0); else one.position.set(0, -KELO_PALM - 0.03, 0.03); one.visible = false; one.name = 'picked'; keloLeftHand.add(one); }
      if (fall) { fall.visible = false; fall.name = 'falling'; scene.add(fall); }
      const t0 = clock(), hands = () => {
        const t = clock() - t0, n = Math.floor(t / CYC), u = (t % CYC) / CYC, go = soft((u - 0.3) / 0.25) * (1 - soft((u - 0.74) / 0.22)), w = 0.08 * Math.sin(n * 2.4);   // (a little further along each time)
        L.copy(at(0.62 + w, 0.2, 0.34)); R.copy(at(0.66 + w, -0.08, 0.3)).lerp(over, go); if (one) one.visible = u > 0.27 && u < 0.64; if (fall) farmPodsFall(fall, one, u - 0.64, CYC, crate); return { own: true, l: R, r: L, gr: 0.55, gl: u < 0.2 ? 0.1 : u < 0.27 ? 0.1 + 0.5 * soft((u - 0.2) / 0.07) : u < 0.62 ? (pods ? 0.75 : 0.45) : 0.1 };   // (one hand holds the plant, the other shuts on what it picks and opens over the crate)
      };
      setKeloReach(hands, ms + 60000, { held: true });
      try { const e = clock() + ms / farmFastK(); while (clock() < e) { if (crate.userData.fill) crate.userData.fill(k0 + (k1 - k0) * (1 - (e - clock()) * farmFastK() / ms)); await farmPause(400); } }
      finally { clearKeloReach(hands); keloDoing(null); if (one && one.parent) one.parent.remove(one); if (fall) scene.remove(fall); }
      await farmPause(1100); if (crate.parent && !carriedObject) { await farmFaceTo(Math.atan2(C0.x - state.botPos.x, C0.z - state.botPos.z));   // (it stands at his side: taken over his shoulder it jumped 18 cm into his hands)
        setCarriedObject(crate, 0, { lies: true }); await keloHandoffSettled(); }
    }
async function farm2HarvestPlot(p) {
      if (p.toPack) return farm2PackPlot(p);
      const crop = p.crop, C = FARM_CROPS[crop];
      let r = true;
      if (crop === 'potato' || crop === 'carrot') r = await farm2Pass(p, 'dig');
      else {
        // squash and beans are picked by hand, walking the beds with crates
        const k = farmFastK(), n = Math.max(2, Math.round((p.z1 - p.z0) / (1.8 * FARM_U)));
        // (a crate from the packing shed first)
        let crate = null; if ((farmState().buildings.packshed || {}).stage === 'done') { farmSay('Fetching a crate for the picking', '📦'); if (await farmGo(farm2Spot('packshed'), 240000)) { await farmUntil(() => farmGlbScene('packshed'), 4000); if ((crate = farmPickCrate(crop))) { setCarriedObject(crate); await keloHandoffSettled(); } } }
        const crateOff = () => { if (crate && carriedObject === crate) setCarriedObject(null); else if (crate && crate.parent) crate.parent.remove(crate); };
        farmSay(`Picking the ${C.label.toLowerCase()}`, C.emoji, crop === 'squash' ? 'Cutting each butternut with a bit of stem, into crates, to cure in the sun a few days.' : 'Down every bed picking beans into a crate: the long straight pods, the small ones left for next week.');
        for (let i = 0; i < n; i++) {
          if (k > 1 && i % k !== 0 && i !== n - 1) continue;
          const z = farmPickLane(p, p.z1 - (i + 0.5) * (p.z1 - p.z0) / n);
          if (!(await farmGo({ x: i % 2 ? p.x1 - 1 : p.x0 + 1, z }, 120000))) { crateOff(); return farmRouteWait('reaching the vegetable bed'); }
          const ms = jobMinutesMs(crop === 'bean' ? 3 : 2); if (crate) await farmStepIn({ x: i % 2 ? p.x1 - 0.3 : p.x0 + 0.3, z }); if (crate) await farmPickBed(p, crop, crate, i / n, (i + 1) / n, Math.max(4000, ms - 6000), Boolean(i % 2)); else await farmPause(ms);
        }
        if (crate) { farmSay(`Taking the ${C.label.toLowerCase()} to the packing shed`, '📦'); await farmGo(farm2Spot('packshed'), 240000); crateOff(); await keloHandoffSettled(); }
        farm2OpDone(p, 'dig');
      }
      if (r !== true) return r;
      return farm2PackPlot(p);
    }
async function farm2PackPlot(p) {
      if (!p.toPack) return true;
      const { crop, kg } = p.toPack, C = FARM_CROPS[crop];
      // to the packing shed: wash, grade and into the cooler
      farmSay(`Taking the ${C.label.toLowerCase()} to the packing shed`, '📦');
      const indoors = typeof farmPackOpen === 'function' && farmPackOpen();
      if (!(await farmGo(indoors ? farmPackSpot(...FARM_PACK.sill, 0, -1) : farm2Spot('packshed'), 240000))) return farmRouteWait('reaching the packing shed');
      farmSay('Washing and packing', '📦', `${kg} kg of ${C.label.toLowerCase()} through the ${crop === 'potato' || crop === 'carrot' ? 'barrel washer' : 'sorting table'}, graded, packed and into the cooler at ${crop === 'squash' ? '12' : '1'} °C.`);
      if (indoors) { if (!(await farmPackJob(p.toPack, 'vegetables', jobMinutesMs(1 + kg / 80), crop))) return farmRouteWait('packing the harvest'); } else await farmTimedWork(p.toPack, 'vegetables', jobMinutesMs(1 + kg / 80));
      farmUse('boxes', kg / 20);
      farm2StoreAdd(crop, kg);
      delete p.toPack;
      farmDiary(`Harvested the ${p.name.toLowerCase()}`, C.emoji, `${kg} kg of ${C.label.toLowerCase()} from the ${p.name.toLowerCase()} (${Math.round(kg / 1000 / farmFieldHa(p) * 10) / 10} t/ha). Washed, packed and in the cooler. ${kg / 1000 / farmFieldHa(p) >= C.yield * 0.75 ? 'A good crop.' : 'Not as much as I hoped: water and weeds, I think.'}`);
      // a second short crop of beans fits after the potatoes in a long summer
      const d = farmDayInfo(farmDayNow());
      p.plan = crop === 'potato' && d.doy < 200 ? 'bean' : FARM2_LAYOUT.plots.find(L => L.id === p.id).crop;
      p.planned = p.plan;
      return true;
    }

// --- The orchard -------------------------------------------------------------------------------------------------------------
async function farm2OrchardRows(crop, fn, stops = 1, off = 1.75) {   // (stops: how many times along a row fn is called, each its share of it; off: so far beside its trees he walks, m)
      const L = FARM2_LAYOUT.orchard, rows = crop === 'apple' ? [...Array(L.rows.apple).keys()] : [...Array(L.rows.cherry).keys()].map(i => i + L.rows.apple), k = farmFastK(), card = [state.moodTitle, state.moodEmoji, state.speechBubble];
      for (let j = 0; j < rows.length; j++) {
        if (k > 1 && j % k !== 0 && j !== rows.length - 1) continue;
        const dm = L.d0 + 1.75 + rows[j] * L.rowM + off, a = farm2W(L.x0 + 1, dm), b = farm2W(L.x1 - 1, dm);
        if (!(await farmGo(j % 2 ? { x: b.x, z: b.z } : { x: a.x, z: a.z }, 120000))) return false;
        // (the work along the row, a sixth of it at each stop; it was all done from its end, BUG-696)
        const [p, q] = j % 2 ? [b, a] : [a, b], n = fn && k <= 1 ? stops : 1;
        for (let s = 1; s <= n; s++) {
          if (!(await farmGo({ x: p.x + (q.x - p.x) * s / n, z: p.z + (q.z - p.z) * s / n }, 120000))) return false;
          farmSay(...card);   // (the way's card was up since the first row: "Off to work on the farm" while he pruned and picked)
          if (fn) await fn(j, rows.length, 1 / n);
        }
      }
      return true;
    }
// The young shoots he cuts: two to a tree, straight up off a limb on the side he walks by, at his height. Each its own number in one mesh; cut, it falls and lies in the row.
// Metres: long, how high they may stand (from, to), so far along its limb; dist: how far from his middle to the shoot he cuts, grip: the grips behind the bolt, cut: where
// the blades meet ahead of it, wide: how far each arm of the loppers opens (radians); back: ms he needs to be on his way along the row again, taken off the next stop
const FARM_LOP = { long: 0.34, from: 0.55, to: 1.22, along: 0.55, dist: 0.76, grip: 0.42, cut: 0.05, wide: 0.42, back: 2800 };
const farm2LopNow = { mesh: null, L: [], at: null, jaw: new THREE.Vector3(), open: 0 };
function farm2LopShoots(crop) {
      farm2LopClear(); if (typeof farm2TreeSpots !== 'function' || !farmGroup) return; const N = farm2LopNow, U = FARM_U, a = farm2W(0, 10), b = farm2W(0, 11), nz = Math.sign(b.z - a.z) || 1, size = (0.55 + 0.45 * Math.min(1, farm2TreeAge(crop) / 3)) * (crop === 'cherry' ? 1.15 : 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      for (const t of farm2TreeSpots()) {
        if (t.crop !== crop) continue; const y = getAnalyticalGroundHeight(t.x, t.z), P = [];
        for (let i = 0; i < 9; i++) { const l = (0.55 - i * 0.04) * FARM_LOP.along; v.set(Math.sin(1.15) * l, 0.7 + i * 0.2 + Math.cos(1.15) * l, 0).applyAxisAngle(up, i * 2.39996 + t.j * 6.28).multiplyScalar(size); if (v.z * nz > 0.05 && v.y > FARM_LOP.from && v.y < FARM_LOP.to) P.push(v.clone()); }   // (the limbs as js/farm2models.js farm2TreeGeometries builds them)
        P.sort((p, q) => q.z * nz - p.z * nz).slice(0, 2).forEach(p => N.L.push({ x: t.x + p.x * U, y: y + p.y * U, z: t.z + p.z * U, nz, turn: t.j * 40, cut: false }));
      }
      if (!N.L.length) return; const g = new THREE.CylinderGeometry(0.003 * U, 0.006 * U, FARM_LOP.long * U, 5); g.translate(0, FARM_LOP.long * U / 2, 0);
      const im = N.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x6f5a3c, roughness: 0.9 }), N.L.length); im.name = 'farm2Shoots'; im.userData.solidPass = 'young shoots'; im.frustumCulled = false; if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(im); N.L.forEach((s, i) => farm2LopPut(s, i, 0)); scene.add(im);
    }
const _lopM = new THREE.Matrix4(), _lopQ = new THREE.Quaternion(), _lopE = new THREE.Euler(), _lopP = new THREE.Vector3(), _lopS = new THREE.Vector3(1, 1, 1);
// (k: 0 as it grows, 1 fallen, lying on the ground before the tree)
function farm2LopPut(s, i, k) { const f = k * k, y0 = k ? keloFloorAt(s.x, s.z + s.nz * 0.35) + 0.02 : 0; _lopM.compose(_lopP.set(s.x, s.y + (y0 - s.y) * f, s.z + s.nz * 0.35 * k), _lopQ.setFromEuler(_lopE.set(0.12 * s.nz + k * 1.43 * s.nz, s.turn * k * 0.05, 0.1)), _lopS); farm2LopNow.mesh.setMatrixAt(i, _lopM); farm2LopNow.mesh.instanceMatrix.needsUpdate = true; }
function farm2LopClear() { const N = farm2LopNow, m = N.mesh; N.mesh = null; N.L = []; N.at = null; if (!m) return; const h = setInterval(() => { if (Math.hypot(camera.position.x - state.botPos.x, camera.position.z - state.botPos.z) < 60 && farmInSite(state.botPos.x, state.botPos.z, 0) && Math.hypot(state.botPos.x - m.userData.x, state.botPos.z - m.userData.z) < 40) return; clearInterval(h); scene.remove(m); m.geometry.dispose(); m.material.dispose(); }, 1000); m.userData.x = state.botPos.x; m.userData.z = state.botPos.z; }
// Cutting, ms of it at this stop: the loppers out of their carrying hold and open, a step to the next shoot, the blades round it, shut, and it falls. One fist on each grip
async function farm2Lop(ms) {
      const N = farm2LopNow, P = FARM_LOP, U = FARM_U, o = carriedObject, R = o && o.getObjectByName('right'), L = o && o.getObjectByName('left'), c = keloClock(), near = () => { let best = null, d = 3.2; N.L.forEach((s, i) => { const q = Math.hypot(s.x - state.botPos.x, s.z + s.nz * P.dist * U - state.botPos.z); if (!s.cut && q < d) { d = q; best = i; } }); return best; };
      if (!R || !L || !N.mesh || ms < 2400 || near() === null) return farmPause(ms);
      const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), was = { p: o.position.clone(), q: o.quaternion.clone(), u: { ...o.userData } }, k0 = R.getWorldScale(V()).x / U, l = V(), r = V(), al = V(), ar = V(), hold = () => { o.updateMatrixWorld(true); for (const [n, s, p, a] of [[R, 1, r, ar], [L, -1, l, al]]) { n.localToWorld(p.set(-P.grip, 0, s * 0.052).divideScalar(k0)); a.set(0.42, 0, -s * 0.052).normalize().transformDirection(n.matrixWorld); } return { l, r, al, ar, gl: 0.88, gr: 0.88 }; };
      const p0 = o.getWorldPosition(V()), q0 = o.getWorldQuaternion(Q()), rel = { p: V(), q: Q() }, B = V(), D = V(), M = new THREE.Matrix4(), q1 = Q(), p1 = V(); setKeloReach(hold, ms + 30000, { held: true }); keloReach.walk = true; carriedObject = null; carriedUntil = 0; scene.attach(o); o.userData.solidPass = 'in his hands';
      { o.updateMatrixWorld(true); M.copy(o.matrixWorld).invert().multiply(o.getObjectByName('bolt').matrixWorld); M.decompose(rel.p, rel.q, V()); }
      // the bolt at p, the blades along d, flat (a shoot stands up between them): in the world
      const put = (p, d, mix) => { D.copy(d).normalize(); const s = V().crossVectors(D, V().set(0, 1, 0)).normalize(), n = V().crossVectors(s, D); q1.setFromRotationMatrix(M.makeBasis(D, n, s)); p1.copy(rel.p).multiply(o.scale).applyQuaternion(q1).negate().add(p); if (mix < 1) { p1.lerp(p0, 1 - mix); q1.slerp(q0, 1 - mix); } o.position.copy(p1); o.quaternion.copy(q1); }, arms = w => { N.open = w; R.rotation.y = w * P.wide; L.rotation.y = -w * P.wide; };
      // (where he holds them while he goes: before his chest; and where they cut)
      const rest = p => { keloGroup.updateMatrixWorld(true); keloGroup.localToWorld(p.set(0, KELO_SHOULDER.y - 0.42, 0.45 + P.grip * U)); }, ahead = V(), aim = V(), from = V(); let mix = 0;
      const frame = async (t, f) => { const c1 = keloClock(); let k = 0; while (k < 1) { k = Math.min(1, c1() / t); f(farmLifeSmooth(k), k); o.updateMatrixWorld(true); N.jaw.set(P.cut, 0, 0).divideScalar(k0).applyMatrix4(o.getObjectByName('bolt').matrixWorld); if (k < 1) await keloNextFrame(); } }, way = () => ahead.set(Math.sin(keloGroup.rotation.y), 0, Math.cos(keloGroup.rotation.y));
      try {
        await frame(450, e => { mix = e; rest(from); put(from, way(), mix); arms(0.35 * e); });
        for (let i = near(); i !== null && (N.at === null && c() < 1200 || c() < ms - 2000); i = near()) {
          const s = N.L[i]; let there = false; farmPickStep({ x: s.x, z: s.z + s.nz * P.dist * U, face: Math.atan2(0, -s.nz) }).then(() => { there = true; }); while (!there) await frame(60, () => { rest(from); put(from, way(), 1); });
          const d = V(), tip = V().set(s.x, s.y + 0.05, s.z); N.at = tip; rest(from); d.copy(tip).sub(keloGroup.localToWorld(V().set(0, KELO_SHOULDER.y - 0.42, 0.40))).normalize();   // (from between his fists)
          aim.copy(tip).addScaledVector(d, -P.cut * U); const back = V().copy(aim).addScaledVector(d, -0.16 * U), h = way().clone();
          await frame(420, e => { put(B.copy(from).lerp(back, e), D.copy(h).lerp(d, e).clone(), 1); arms(0.35 + 0.65 * e); });
          await frame(330, e => { put(B.copy(back).lerp(aim, e), d, 1); });
          await frame(260, e => { put(aim, d, 1); arms(1 - e); }); s.cut = true; const c2 = keloClock(); (async () => { let k = 0; while (k < 1 && N.mesh) { k = Math.min(1, c2() / 520); farm2LopPut(s, i, Math.max(0.001, k)); if (k < 1) await keloNextFrame(); } })();
          await frame(450, e => { rest(from); put(B.copy(aim).lerp(from, e), d.clone().lerp(way(), e), 1); arms(0.35 * e); }); N.at = null;
        }
        while (c() < ms - 450) await frame(100, () => { rest(from); put(from, way(), 1); });
      } finally {
        N.at = null; const W = new THREE.Matrix4(), sc = V(); await frame(400, e => { keloGroup.updateMatrixWorld(true); W.compose(was.p, was.q, o.scale).premultiply(keloGroup.matrixWorld).decompose(p0, q0, sc); rest(from); put(from, way(), 1 - e); arms(0.35 * (1 - e)); });
        keloReach.walk = false; delete o.userData.solidPass; Object.assign(o.userData, was.u); keloGroup.attach(o); carriedObject = o; carriedUntil = 0; clearKeloReach(hold);
      }
      return 'cut';
    }
async function farm2Prune(crop) {
      const X = farm2State(), B = X.orchard.blocks[crop];
      if (!hasItem(/pruning shears|loppers/i)) return { type: 'delivery', label: 'the pruning shears and loppers', needs: [{ item: 'pruning shears|loppers' }] };
      farmSay(`Pruning the ${crop} trees`, '✂️', crop === 'apple' ? 'Tall spindle: the leader kept, any limb more than half its thickness cut back to a stub, nothing crowding the light.' : 'Cherries on Gisela: thin the tops, keep the fruiting spurs, open the middle to the sun.');
      if (typeof holdJobTool === 'function') await holdJobTool(/pruning shears|loppers/i, 'normal');
      farm2LopShoots(crop); let pruned = false; try { let over = 0; pruned = await farm2OrchardRows(crop, async (j, rows, part) => { const ms = jobMinutesMs(1) * part, t = Date.now(); const cut = await farm2Lop(Math.max(0, ms - over)); over = Math.max(0, over + Date.now() - t - ms + (cut === 'cut' ? FARM_LOP.back : 0)); }, 6, 1.08); } finally { farm2LopClear(); }
      if (!pruned) return farmRouteWait('reaching the pruning row');
      B.prunedYear = worldNow().year;
      if (typeof gainSkill === 'function') gainSkill('orcharding', 'orcharding', 3);
      farmLog(`Pruned the ${crop} trees`);
      return true;
    }
async function farm2SprayOrchard(crop) {
      const X = farm2State(), B = X.orchard.blocks[crop];
      if (farmStock('insecticide') < 0.5) { farm2SupplyOrder(['insecticide'], `${B.pest} in the ${FARM2_PLURAL[crop]} and no spray left`); return { type: 'supply', label: 'insecticide for the orchard', needs: [{ stock: 'insecticide', n: 0.5 }] }; }
      const r = await farm2Pass(farm2OrchardField(), 'orchardspray');
      if (r !== true) return r;
      farmUse('insecticide', 0.6);
      farmDiary(`Sprayed the ${FARM2_PLURAL[crop]}`, '💨', `${B.pest} had got into the ${FARM2_PLURAL[crop]} (${Math.round(B.p * 100)}% pressure). One airblast pass down every alley at label rate, in the still of the early morning.`);
      B.pest = null; B.p = 0; B.sprays = (B.sprays || 0) + 1; B.sprayedYear = worldNow().year;
      return true;
    }
async function farm2Pick(crop) {
      if (farm2State().orchard.blocks[crop].toPack) return farm2PackFruit(crop);
      const X = farm2State(), B = X.orchard.blocks[crop], C = FARM_CROPS[crop];
      if (!hasItem(/tripod ladder|picking bag/i)) return { type: 'delivery', label: 'the orchard ladder and picking bags', needs: [{ item: 'tripod ladder|picking bag' }] };
      farmSay(`Picking ${FARM2_PLURAL[crop]}`, C.emoji, crop === 'apple' ? 'Picking bag on, the ladder against the trellis, each apple lifted and twisted so the stem stays on. Into the bins.' : 'Cherries picked with the stems on, straight into lugs, into the cooler within the hour.');
      if (typeof holdJobTool === 'function') await holdJobTool(/tripod ladder|picking bag/i, 'normal');
      if (typeof realModelsPending === 'function' && carriedObject && realModelsPending(carriedObject)) await Promise.race([realModelsPending(carriedObject), farmPause(8000)]);
      const total = B.fruitKg, picks = typeof farmPickRow === 'function'; let all = false;
      try {
        // (the ladder up, the low fruit from the ground and the high from its steps, into the bag before his chest: js/farmpick.js)
        if (!(await farm2OrchardRows(crop, async (j, rows) => { if (!picks || !(await farmPickRow(crop, (j + 1) / rows))) await farmPause(jobMinutesMs(1)); }))) return farmRouteWait('reaching the picking row');
        all = true;
      } finally { if (picks) await farmPickOver(all); }
      // (the ladder lies at the row's end until the fruit is packed, then he takes it home: js/storehouse.js putAwayItems)
      if (typeof jobToolDown === 'function' && jobToolInHand()) { await jobToolDown(); doWhenFree(putAwayItems, { key: 'putaway' }); }
      const kg = Math.round(total * 0.96);
      B.pickedKg = (B.pickedKg || 0) + kg; B.fruitKg = 0; B.ripe = false;
      B.toPack = { kg };
      return farm2PackFruit(crop);
    }
async function farm2PackFruit(crop) {
      const X = farm2State(), B = X.orchard.blocks[crop], C = FARM_CROPS[crop];
      if (!B.toPack) return true;
      const { kg } = B.toPack;
      farmSay(`Taking the ${C.label.toLowerCase()} to the cooler`, '📦');
      const indoors = typeof farmPackOpen === 'function' && farmPackOpen();
      if (!(await farmGo(indoors ? farmPackSpot(...FARM_PACK.sill, 0, -1) : farm2Spot('packshed'), 240000))) return farmRouteWait('reaching the packing shed');
      if (typeof farmPickBagOff === 'function') await farmPickBagOff();
      farmSay('Into the cooler', '📦', `${kg} kg of ${C.label.toLowerCase()} sorted, the bruised ones out for the cows, the rest into the cooler.`);
      if (indoors) { if (!(await farmPackJob(B.toPack, 'fruit', jobMinutesMs(1 + kg / 60), crop))) return farmRouteWait('packing the fruit'); } else await farmTimedWork(B.toPack, 'fruit', jobMinutesMs(1 + kg / 60));
      farm2StoreAdd(crop, kg);
      delete B.toPack;
      X.fruitLog = X.fruitLog || []; X.fruitLog.unshift({ crop, kg, day: Math.floor(farmDayNow()), year: worldNow().year }); if (X.fruitLog.length > 20) X.fruitLog.length = 20;
      farmDiary(`Picked the ${FARM2_PLURAL[crop]}`, C.emoji, `${kg} kg of ${C.label.toLowerCase()} from ${X.orchard.planted[crop]} trees in their ${Math.floor(farm2TreeAge(crop) + 1)}${['st', 'nd', 'rd'][Math.floor(farm2TreeAge(crop))] || 'th'} year. ${B.prunedYear === worldNow().year ? 'Pruned in the winter, and it shows.' : 'I never got to pruning them this winter; the fruit is smaller.'}`);
      return true;
    }

// --- Animals sold ---------------------------------------------------------------------------------------------------------------
async function farm2SellCalf(a) {
      const X = farm2State();
      if (!(await farmGo(farm2PenSpot(), 240000))) return farmRouteWait('reaching the pen');
      farmSay(`Selling ${a.name}`, '🐮', 'A neighbour raises dairy bull calves for veal and beef: he takes him at a week old with a full belly of colostrum.');
      await farmPause(jobMinutesMs(8));
      farm2Earn(260, `${a.name} (dairy bull calf)`);
      X.sales.unshift({ day: Math.floor(farmDayNow()), what: a.name, price: 260 });
      farm2Remove([a.id], 'sold', 'a neighbour');
      if (typeof farm2ShipDepartures === 'function') await farm2ShipDepartures();
      return true;
    }
const FARM2_STALLS = 12;
async function farm2SellSurplus() {
      const X = farm2State(), grown = X.herd.filter(a => !a.calf), d = farmDayNow();
      const pick = grown.filter(a => d - a.born < 3 * DAYS_PER_YEAR).sort((a, b) => b.born - a.born)[0] || grown.sort((a, b) => a.born - b.born)[0];
      if (!pick) return true;
      if (!(await farmGo(farm2PenSpot(), 240000))) return farmRouteWait('reaching the pen');
      const price = pick.kind === 'dairy' ? 2600 : 2200;
      farmSay(`Selling ${pick.name}`, '🐄', `Twelve stalls and ${grown.length} grown cattle: ${pick.name} goes to a neighbour's herd, bred and sound.`);
      await farmPause(jobMinutesMs(8));
      farm2Earn(price, `${pick.name} (${FARM_ANIMALS[pick.kind].breed}, sold to a neighbour)`);
      X.sales.unshift({ day: Math.floor(d), what: pick.name, price });
      farm2Remove([pick.id], 'sold', 'a neighbour');
      if (typeof farm2ShipDepartures === 'function') await farm2ShipDepartures();
      return true;
    }
async function farm2Beef(a) {
      const X = farm2State();
      if (!farm2Done('packshed')) return { type: 'machine', label: 'a cooler to hang the beef in' };
      if (!(await farmGo(farm2PenSpot(), 240000))) return farmRouteWait('reaching the pen');
      farmSay(`${a.name} goes for beef`, '🥩', `${Math.round(a.kg)} kg, grass-fed and finished on my own rolled corn. He goes on the hauler to the licensed abattoir; the carcass hangs 14 days, then it is cut and wrapped.`);
      await farmPause(jobMinutesMs(15));
      const hanging = a.kg * 0.6, retail = hanging * 0.68, quarters = Math.max(1, Math.round(retail / FARM_RETAIL.beef.kg));
      farm2StoreAdd('beef', quarters);
      farm2Earn(-Math.round(hanging * 1.6), `Abattoir and butcher for ${a.name}`);
      X.sales.unshift({ day: Math.floor(farmDayNow()), what: `${a.name}: ${quarters} quarters of beef`, price: 0 });
      farm2Remove([a.id], 'beef', 'the abattoir');
      if (typeof farm2ShipDepartures === 'function') await farm2ShipDepartures();
      farmDiary('Beef from my own steer', '🥩', `${a.name}, born here, went for beef today: ${Math.round(hanging)} kg hanging, about ${Math.round(retail)} kg of cuts, ${quarters} quarters for my website. It is a strange feeling, raising an animal for this. I made sure he had a good life on grass.`);
      return true;
    }

// --- The feed budget: what the winter needs, what he has, and what he decides --------------------------------------------------
async function farm2FeedReview() {
      const X = farm2State(), b = farm2FeedBudget(), F = farmState(), d = Math.floor(farmDayNow());
      if (!(await farmGo(farm2Spot('hayshed'), 240000))) return farmRouteWait('reaching the hay shed');
      if (typeof farmHayOpen === 'function' && farmHayOpen()) { farmSay('Counting the bales', '📋', 'The bales in the stack against the list by the tools.'); if (!(await farmHayList(6000))) return farmRouteWait('reaching the bale list'); }
      const dem = farm2CattleDemand();
      const lines = [`Feed budget for the next ${b.days} days: ${Math.round(b.hayNeedKg / 1000 * 10) / 10} t of hay and ${Math.round(b.grainNeedKg / 100) / 10} t of grain`,
        `In the shed: ${Math.round(b.hayHaveKg / 100) / 10} t of hay${b.hayComingKg ? `, about ${Math.round(b.hayComingKg / 100) / 10} t still to cut` : ''}; in the bins: ${Math.round(b.grainHaveKg / 100) / 10} t of corn and wheat`];
      const decisions = [];
      // hay short: buy a little, or with too many mouths sell a cow before winter; a big gap puts another field to hay
      if (b.hayShortKg > 0) {
        const bales = Math.ceil(b.hayShortKg / 450);
        const cows = farm2Adults('beef').concat(farm2Adults('dairy'));
        if (b.hayShortKg > dem.hay * 120 && cows.length > 2) {
          const cull = cows.filter(a => a.kind === 'beef').sort((a, c) => (a.calved == null) - (c.calved == null) || a.born - c.born)[0] || cows[0];
          decisions.push(`sell ${cull.name}, ${cull.due == null ? 'the oldest open cow' : 'my oldest beef cow'}, rather than buy ${bales} bales`);
          farm2Earn(1900, `${cull.name} (cow sold before winter)`); X.sales.unshift({ day: d, what: cull.name, price: 1900 }); farm2Remove([cull.id], 'sold', 'a neighbour');
          const left = farm2FeedBudget();
          if (left.hayShortKg > 0) { farm2OrderHay(Math.ceil(left.hayShortKg / 450), 'The winter feed budget is still short'); decisions.push(`buy ${Math.ceil(left.hayShortKg / 450)} round bales`); }
        } else { farm2OrderHay(bales, 'The winter feed budget is short'); decisions.push(`buy ${bales} round bales from a neighbour`); }
        if (b.hayShortKg > dem.hay * 60 && F.fields.length > 1 && !X.secondHayPlanned) { X.secondHayPlanned = true; decisions.push('think about a second hay field next year'); }
      } else decisions.push('no hay to buy: the stack and the cuts to come cover it');
      // grain: keep enough back in the bins (the website listing leaves it), or buy feed
      if (b.grainShortKg > 0) decisions.push(`keep all the corn and wheat for feed (still ${Math.round(b.grainShortKg / 100) / 10} t short: the cows get more hay instead)`);
      else decisions.push(`keep ${Math.round(farm2GrainReserveT('corn') * 10) / 10} t of corn and ${Math.round(farm2GrainReserveT('wheat') * 10) / 10} t of wheat back from sale for feed and milling`);
      if (farmStock('mineral') < dem.tmr * b.days * FARM_FEED.tmr.mineral) { farm2SupplyOrder(['mineral'], 'Mineral for the winter'); decisions.push('order mineral'); }
      // the hens eat grain too: when the bins won't last the winter, a pallet of layer ration goes on the list now
      if (X.flock.n && b.grainShortKg > 0 && farmStock('layerfeed') < X.flock.n * FARM_ANIMALS.hen.feedKg * 60) { farm2SupplyOrder(['layerfeed'], 'Not enough of my own grain for the hens this winter'); decisions.push('buy layer ration for the hens'); }
      if (X.flock.n && farmStock('premix') < X.flock.n * FARM_ANIMALS.hen.feedKg * b.days * FARM_FEED.layer.premix) { farm2SupplyOrder(['premix', 'oyster'], 'Premix for the hens\' winter'); decisions.push('order layer premix'); }
      farmSay('The winter feed budget', '📋', `${lines.join('. ')}. So: ${decisions.join('; ')}.`);
      await farmPause(jobMinutesMs(3));
      X.budget = { day: d, ...b, decisions };
      X.budgetYear = worldNow().year; X.budgetDay = d;
      farm2Log(`Feed budget: ${decisions.join('; ')}`);
      farmDiary('Worked out the winter feed', '📋', `${lines.join('. ')}. I decided to ${decisions.join(', and to ')}.`);
      return true;
    }
// Spring: seed and supplies for the year (only what is short)
async function farm2YearOrder() {
      const X = farm2State(), lines = farm2PlotListLines(false);
      [['netwrap', 20], ['twine', 60], ['bedding', 3], ['vetkit', 0.3], ['cartons', 60], ['bottles', 60], ['insecticide', 1]].forEach(([k, min]) => { if (farmStock(k) < min) lines.push(farm2Line(k, 1, FARM_SUPPLIES[k].label)); });
      if (lines.length) farm2SendList('mixed-year-' + worldNow().year, `Farm list: seed and supplies (year ${worldNow().year})`, '🌱', 'Seed for the four plots and what the animals and the hay will use up this year.', lines);
      X.seedYear = worldNow().year;
      return true;
    }

// --- Selling: the stand and the website ------------------------------------------------------------------------------------------
const FARM2_CASE = { apple: 5, cherry: 5, potato: 4, carrot: 10, squash: 8, bean: 6, eggs: 6, milk: 6, beef: 1, hay: 20 };
function farm2StoreUnits(key) {
      const R = FARM_RETAIL[key];
      if (key === 'eggs' || key === 'milk' || key === 'beef') return farm2StoreHas(key);
      if (key === 'hay') return farm2State().hay.square;
      return farm2StoreHas(key) / (R.kg || 1);
    }
function farm2TakeUnits(key, n) {
      const R = FARM_RETAIL[key];
      if (key === 'hay') { const H = farm2State().hay; const got = Math.min(H.square, n); H.square -= got; return got; }
      if (key === 'eggs' || key === 'milk' || key === 'beef') return farm2StoreTake(key, n);
      return farm2StoreTake(key, n * (R.kg || 1)) / (R.kg || 1);
    }
async function farm2Sell() {
      const X = farm2State();
      if ((farmState().buildings.stand || {}).stage === 'done') {
        const r = farmBuildingRect('stand');
        if (!(await farmGo(farmStandSpot(r), 240000))) return farmRouteWait('reaching the work site');
        const have = Object.keys(FARM2_CASE).filter(k => farm2StoreUnits(k) >= 1);
        farmSay('Stocking the farm stand', '🧺', `On the stand today: ${have.map(k => `${FARM_RETAIL[k].label.toLowerCase()} ${farm2Money(FARM_RETAIL[k].price)}`).slice(0, 5).join(', ')}. Eggs and milk in the little cooler, the honesty box by the till.`);
        await farmStandStock(r);
        farmState().stand.open = true;
      }
      farm2ListOnWebsite();
      farm2SellWholesale();
      X.lastSell = Math.floor(farmDayNow());
      return true;
    }
// More than the stand can sell before it spoils: anything past half its keeping time goes to a wholesale
// buyer at 40% of the stand price; two cases of each stay back for the stand and the website
function farm2SellWholesale() {
      const X = farm2State(), d = Math.floor(farmDayNow()), cool = farm2Done('packshed'), sold = [];
      let total = 0;
      ['apple', 'cherry', 'potato', 'carrot', 'squash', 'bean', 'eggs', 'milk'].forEach(k => {
        const s = X.store[k], C = FARM_CROPS[k], R = FARM_RETAIL[k];
        if (!s || !(s.n > 0) || !R) return;
        const keep = C ? C.keepDays * (cool ? 1 : 0.2) : k === 'eggs' ? 35 : k === 'milk' ? 10 : 0;
        if (!keep || d - (s.day || d) < keep * 0.5) return;
        const extra = Math.floor(farm2StoreUnits(k) - FARM2_CASE[k] * 2);
        if (extra < 1) return;
        const got = farm2TakeUnits(k, extra), pay = Math.round(got * R.price * 0.4 * 100) / 100;
        if (!(got > 0)) return;
        total += pay; sold.push(`${Math.round(got)} × ${R.label.replace(/^(A|An)\s+/i, '').toLowerCase()}`);
      });
      if (!sold.length) return;
      total = Math.round(total * 100) / 100;
      farm2Earn(total, 'wholesale produce');
      farmLog(`Sold to the wholesale buyer before it spoils: ${sold.join(', ')} (${farm2Money(total)})`);
      farmSay('Selling the surplus', '🚚', `More than the stand can sell before it goes off, so the wholesale buyer takes ${sold.slice(0, 3).join(', ')}${sold.length > 3 ? ' and more' : ''} for ${farm2Money(total)}.`);
    }
function farm2ListOnWebsite() {
      const shop = typeof ensureShop === 'function' ? ensureShop() : null;
      if (!shop) return;
      Object.entries(FARM2_CASE).forEach(([k, n]) => {
        const R = FARM_RETAIL[k];
        if (farm2StoreUnits(k) < n * 1.5 || shop.listings.some(l => l.kind === 'farmgoods' && l.farm && l.farm.produce === k)) return;
        const name = n === 1 ? R.label : `${n} × ${R.label.replace(/^(A|An)\s+/, '').replace(/^\d[^ ]* /, m => m)}`;
        shop.listings.unshift({ id: 'farm-' + k + '-' + Date.now().toString(36), kind: 'farmgoods', name: `${name} (Kelo-1's farm)`.slice(0, 80),
          description: { apple: 'Ambrosia apples from his own young orchard, picked by hand and kept in his cooler.', cherry: 'Sweetheart cherries picked with the stems on, cooled within the hour.',
            potato: 'Yukon Gold potatoes dug, washed and cured on his farm.', carrot: 'Bolero carrots, sweet from the cool soil, washed and bagged.', squash: 'Butternut squash, cured in the sun, keeps for months.',
            bean: 'Provider green beans picked young.', eggs: 'Free-run brown eggs from his ISA Brown hens, washed, candled and graded.', milk: 'Cream-top whole milk from his Jersey cows, batch-pasteurized and bottled on the farm (bottle deposit extra).',
            beef: 'Grass-fed Black Angus raised on his pasture and finished on his own corn, from a licensed abattoir, cut and wrapped.', hay: 'Alfalfa-grass hay, small square bales, baled dry.' }[k],
          price: Math.round(R.price * n * 100) / 100, currency: 'CAD', image: '', listedAt: new Date().toISOString(), farm: { produce: k, units: n }, sales: 0 });
        farmLog(`Listed ${name} on the website`);
      });
      if (typeof renderAllUI === 'function') renderAllUI();
    }
// Sold on the website: the produce leaves the store; stage 1's own goods go on to its code
if (typeof removeSoldThing === 'function') {
  const farm2OrigRemoveSold = removeSoldThing;
  removeSoldThing = function (l) {
      if (l && l.kind === 'farmgoods' && l.farm && l.farm.produce) {
        const got = farm2TakeUnits(l.farm.produce, l.farm.units || 1);
        farm2Earn(Number(l.price) || 0, l.name);
        farmLog(`Sold on the website: ${l.name}${got < (l.farm.units || 1) ? ' (short)' : ''}`);
        return;
      }
      return farm2OrigRemoveSold(l);
    };
}
// Website grain listings leave the feed reserve in the bins
if (typeof farmListOnWebsite === 'function') {
  const farm2OrigListGrain = farmListOnWebsite;
  farmListOnWebsite = function () {
      const F = farmState(), saved = {};
      ['corn', 'wheat'].forEach(c => { const b = F.bins[c], r = farm2GrainReserveT(c); if (b && r > 0) { saved[c] = b.t; b.t = Math.max(0, b.t - r); } });
      try { farm2OrigListGrain(); } finally { Object.entries(saved).forEach(([c, t]) => { F.bins[c].t = t; }); }
    };
}
// The stand: a few customers a day buy produce, eggs and milk too
if (typeof farmStandTick === 'function') {
  const farm2OrigStand = farmStandTick;
  farmStandTick = function () {
      const F = state.farm;
      const before = F && F.stand ? F.stand.day : null;
      farm2OrigStand();
      if (!F || !F.stand || !F.stand.open || !F.mixed || !F.mixed.startedAt) return;
      const day = Math.floor(farmDayNow()), X = F.mixed;
      if (X.standDay === day) return;
      const days = Math.min(30, day - (X.standDay || before || day));
      X.standDay = day;
      for (let dd = 0; dd < days; dd++) {
        const w = farmDayInfo(day - dd), h = farm2Hash(5200000 + day - dd);
        const buyers = Math.floor(h * (w.season === 'Summer' ? 9 : w.season === 'Autumn' ? 7 : 3));
        for (let b = 0; b < buyers; b++) {
          const have = ['eggs', 'milk', 'apple', 'cherry', 'potato', 'carrot', 'squash', 'bean'].filter(k => farm2StoreUnits(k) >= 1);
          if (!have.length) break;
          const k = have[(b * 7 + day) % have.length];
          if (farm2TakeUnits(k, 1) >= 0.99) { F.earnings += FARM_RETAIL[k].price; X.earned = (X.earned || 0) + FARM_RETAIL[k].price; F.stand.sales++; X.standSales = (X.standSales || 0) + 1; }
        }
      }
      F.earnings = Math.round(F.earnings * 100) / 100; X.earned = Math.round((X.earned || 0) * 100) / 100;
    };
}
