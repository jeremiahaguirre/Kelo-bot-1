// Kelo-bot-1 — js/knowhow.js
// Loaded after disposal.js. Tools and vehicles only work as intended:
//   - before he uses something for the first time he reads up on it at the NetNode cafe
//   - vehicles arrive with a little fuel in the tank and burn it as he drives; he asks for the right fuel
//     (diesel, gasoline, jet fuel, propane for the balloon) and fills them up when it comes
//   - a telescope only shows stars, and only at night
// Bikes and rowboats need know-how but no fuel.

const GEAR_KNOWHOW = [
  { key: 'dig', re: /shovel|spade|pick ?ax(e)?|mattock/i, label: 'a shovel', wiki: 'Shovel',
    how: 'Step on the blade to push it in, lever the handle back, then lift and throw the dirt.' },
  { key: 'rock', re: /jack ?hammer|rock breaker|demolition hammer/i, label: 'a jackhammer', wiki: 'Jackhammer',
    how: 'Hold it upright, let its weight do the work, and squeeze the trigger in short bursts.' },
  { key: 'truck', re: /dump ?truck/i, label: 'a dump truck', wiki: 'Dump truck', fuel: 'diesel',
    how: 'Start the engine, drive it backwards up to the edge, then lift the bed to tip the load.' },
  { key: 'excavator', re: /excavator|digger|backhoe/i, label: 'an excavator', wiki: 'Excavator', fuel: 'diesel',
    how: 'The left lever swings the cab and stick, the right one lifts the boom and curls the bucket.' },
  { key: 'boat', re: /\b(boat|canoe|kayak|raft|rowboat|sailboat|paddle ?board)\b/i, label: 'a boat', wiki: 'Rowing',
    how: 'Sit facing the back, dip both oars together and pull, then lift them and reach again.' },
  { key: 'scooter', re: /\b(e-?scooter|electric scooter|scooter)\b/i, label: 'a stand-up e-scooter', wiki: 'Electric kick scooter', fuel: 'charge',
    how: 'Step onto the deck with one foot forward, lean gently into turns, and plug it into the dock outside the house to recharge.' },
  { key: 'bike', re: /\b(bike|bicycle|skateboard)\b/i, label: 'a bicycle', wiki: 'Bicycle',
    how: 'Keep pedalling to stay balanced, look where you want to go, and squeeze the brakes gently.' },
  { key: 'snowmobile', re: /snowmobile|snow ?machine/i, label: 'a snowmobile', wiki: 'Snowmobile', fuel: 'gasoline',
    how: 'Squeeze the throttle with your thumb, lean into turns, and keep it on the snow.' },
  { key: 'helicopter', re: /helicopter|gyrocopter/i, label: 'a helicopter', wiki: 'Helicopter', fuel: 'avgas',
    how: 'The collective lifts you, the cyclic tilts you, and the pedals turn the tail.' },
  { key: 'balloon', re: /hot.?air balloon/i, label: 'a hot-air balloon', wiki: 'Hot air balloon', fuel: 'propane',
    how: 'Fill the propane tank, light the burner, and heat the air in the envelope to rise.' },
  { key: 'axe', re: /^(?!.*pick ?ax).*(\baxe\b|hatchet)/i, label: 'an axe', wiki: 'Axe',
    how: 'Plant your feet, swing from the shoulder, and cut a notch on the side you want the tree to fall toward.' },
  { key: 'telescope', re: /telescope/i, label: 'a telescope', wiki: 'Telescope',
    how: 'Point it at the night sky and focus slowly: it only shows the stars when it is dark.' }
];

const FUEL_TYPES = {
  diesel: { re: /diesel/i, ask: 'A jerry can of diesel' },
  gasoline: { re: /gasoline|petrol|\bgas can\b|\bcans? of gas\b|\bjerry ?can of gas\b/i, ask: 'A can of gasoline' },
  // (the helicopter is a Robinson R22, js/gearmodels.js: a piston engine on 100LL avgas, not jet fuel, and not car
  // gasoline either)
  avgas: { re: /avgas|100 ?ll\b|aviation gasoline/i, ask: 'A drum of 100LL avgas' },
  'jet fuel': { re: /jet fuel|aviation fuel|kerosene/i, ask: 'A drum of jet fuel' },
  propane: { re: /propane/i, ask: 'A full propane tank' }
};
const FUEL_PER_UNIT = 0.9; // percent of a tank used per unit driven
// A machine whose tank goes much further than that: a heavy wrecker carries twin saddle tanks of a few hundred
// litres each (a tow there and back, loaded, is its everyday work), so a unit takes a tenth as much of it
const FUEL_RATE_KIND = { wrecker: 0.1 };
// (a machine in js/vehicles.js VEHICLE_FUEL: its real-size use; anything else, the old rate)
function fuelPerUnit(v) {
      const real = typeof vehicleFuelRate === 'function' ? vehicleFuelRate(v) : null;
      return real !== null ? real : FUEL_PER_UNIT * ((v && FUEL_RATE_KIND[v.kind]) || 1);
    }
const SCOOTER_CHARGE_PER_UNIT = 0.45; // percent of the e-scooter's battery used per unit ridden

function knowHowRule(name) {
      return GEAR_KNOWHOW.find(r => r.re.test(String(name || ''))) || null;
    }

function fuelLeft(v) {
      if (fuelNeededBy(v) === 'charge') return typeof v.charge === 'number' ? v.charge : 100;
      // Vehicles saved before fuel existed are treated as full
      return typeof v.fuel === 'number' ? v.fuel : 100;
    }

function fuelNeededBy(v) {
      const rule = knowHowRule(v.name);
      return rule && rule.fuel ? rule.fuel : null;
    }

// Can he use this right now? If not, he says why and sets about fixing it (unless `quiet`)
function readyToOperate(name, v = null, { quiet = false } = {}) {
      const rule = knowHowRule(name);
      if (!rule) return true;
      if (rule.key === 'scooter') {
        if (!state.knowHow) state.knowHow = {};
        if (!state.knowHow.scooter) state.knowHow.scooter = true;
      }
      const plain = String(name).replace(/^(an?|the)\s+/i, '');
      if (!state.knowHow[rule.key]) {
        if (!quiet) {
          state.speechBubble = `I don't actually know how to use the ${plain} yet. I'll read up on it at NetNode first.`;
          renderAllUI();
          doWhenFree(typeof netKeep === 'function' ? netKeep(() => learnToUse(name, 'Learning How Things Work')) : () => learnToUse(name, 'Learning How Things Work'), { key: 'learn:' + name });
        }
        return false;
      }
      if (v && rule.fuel && fuelLeft(v) <= 0) {
        if (!quiet) {
          if (rule.fuel === 'charge') {
            state.speechBubble = `The ${plain}'s battery is empty. It needs to recharge at the house dock.`;
            renderAllUI();
            if (typeof scooterToDock === 'function') doWhenFree(() => scooterToDock(v, 'Recharging the e-scooter'), { key: 'charge:' + v.id });
          } else {
            state.speechBubble = `The ${plain} won't start: its tank is empty. It runs on ${rule.fuel}.`;
            renderAllUI();
            requestFuel(rule.fuel, `My ${plain} is out of ${rule.fuel}, so it won't go anywhere.`, v);
          }
        }
        return false;
      }
      return true;
    }

// A can (jerry can, drum, tank) of this fuel he owns. Only real fuel counts: a "Diesel dump truck"
// is a truck, not a can of diesel, and filling a tank from it would loop forever.
function fuelCanFor(fuel) {
      return ownedItemNames().find(n => fuelTypeOf(n) === fuel && !(typeof vehicleTypeFor === 'function' && vehicleTypeFor(n))
        && (typeof usesPerItem !== 'function' || usesPerItem(n) > 0)) || null;
    }

// One queued fill-up per fuel at a time (this session only). doWhenFree gives up after ~3 minutes
// of him being busy, so a queued one older than 4 minutes no longer counts.
const refuelsQueued = new Map();
function refuelQueued(fuel) {
      return Date.now() - (refuelsQueued.get(fuel) || 0) < 4 * 60 * 1000;
    }

function requestFuel(fuel, why) {
      const type = FUEL_TYPES[fuel];
      if (!type) return;
      // Some left in a can on his shelf? He fills up from that before asking for more,
      // once: a fill-up that just failed isn't retried on every check (js/loopguard.js)
      const can = fuelCanFor(fuel);
      if (can) {
        if (refuelQueued(fuel) || (typeof activityCoolingDown === 'function' && activityCoolingDown('refuel:' + fuel))) return;
        refuelsQueued.set(fuel, Date.now());
        doWhenFree(async () => {
          try { await refuelWith(can); } finally { refuelsQueued.delete(fuel); }
        }, { key: 'refuel:' + fuel });
        return;
      }
      // Already waiting for some (asked, or sitting in the mailbox)?
      if (state.requestsToUser.some(r => !r.fulfilled && type.re.test(r.requestedGear || '')) || state.mailbox.some(m => type.re.test(m.name || ''))) return;
      if (addItemRequest(type.ask, 'fuel', why, 'Fuel')) showToast(`⛽ Kelo-1 asked for ${type.ask.toLowerCase()}`);
    }

// Every drive burns some of the tank (or battery charge for electric scooters)
function burnFuel(v, distance) {
      const fuel = fuelNeededBy(v);
      if (!fuel) return;
      if (fuel === 'charge') {
        v.plugged = false;
        v.charge = Math.max(0, Math.round((fuelLeft(v) - distance * SCOOTER_CHARGE_PER_UNIT) * 10) / 10);
        if (typeof scooterDockShow === 'function') scooterDockShow(v);
        if (v.charge <= 0) {
          state.speechBubble = `The ${v.name.replace(/^(an?|the)\s+/i, '')}'s battery ran flat. Time to recharge at the house dock.`;
        }
        return;
      }
      v.fuel = Math.max(0, Math.round((fuelLeft(v) - distance * fuelPerUnit(v)) * 10000) / 10000);   // (real-size rates take thousandths of a per cent a unit)
      if (v.fuel <= 0) {
        state.speechBubble = `The ${v.name.replace(/^(an?|the)\s+/i, '')} coughed and stopped. Out of ${fuel}.`;
        requestFuel(fuel, `I ran my ${v.name.replace(/^(an?|the)\s+/i, '')} until the tank was empty.`, v);
      }
    }

// --- Learning at NetNode -----------------------------------------------------------------------
async function learnToUse(name, originLabel = 'Learning How Things Work') {
      const rule = knowHowRule(name);
      if (!rule || state.knowHow[rule.key]) return false;
      if (state.isBusy || state.isBrowsing || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof netLater === 'function' && netLater('use:' + rule.key, () => learnToUse(name, originLabel))) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      const plain = String(name).replace(/^(an?|the)\s+/i, '');
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.microPose = 'normal';
        state.moodEmoji = '📘';
        state.moodTitle = `Looking up how to use ${rule.label}`;
        state.speechBubble = `Before I touch the ${plain}, I want to know how it's meant to work.`;
        renderAllUI();
        if (!(await walkThere(cafe, 'NetNode'))) return false;
        await new Promise(r => setTimeout(r, 2500));
        let article = null;
        try { article = typeof wikiSummary === 'function' ? await wikiSummary(rule.wiki) : null; } catch (e) {}
        const firstSentence = article ? (article.extract.match(/^[^.]*\./) || [article.extract])[0].slice(0, 220) : '';
        state.knowHow[rule.key] = { at: Date.now(), from: article ? article.title : rule.wiki, how: rule.how };
        state.webHistory.unshift({
          query: `How to use ${rule.label}`, time: 'Just now', verdict: rule.how,
          hops: article ? [{ title: article.title, url: article.url, extract: article.extract.slice(0, 280) }] : []
        });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        state.moodTitle = `Learned how to use ${rule.label}`;
        state.speechBubble = clipSaid(`${firstSentence ? firstSentence + ' ' : ''}So: ${rule.how}`, 400);
        state.changedLatelySummary = `Learned how to use ${rule.label} at NetNode`;
        state.wonderLevel = Math.min(100, state.wonderLevel + 6);
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: `📘 Learned how to use ${rule.label}`,
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I didn't want to break the ${plain} by guessing, so I read about it at NetNode. ${rule.how}${rule.fuel ? ` It runs on ${rule.fuel}, so I'll need some before it goes anywhere.` : ''}`
        });
        showToast(`📘 Kelo-1 learned how to use ${rule.label}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// --- Fuel deliveries ---------------------------------------------------------------------------
// Old saves: the R22 used to ask for "A drum of jet fuel". It runs on 100LL avgas now (FUEL_TYPES.avgas), so a
// jet-fuel drum he owns, has in the mailbox, on a shelf or still asked for becomes the same drum of avgas, litre
// for litre (both are the same 200 L drum, FUEL_TYPES ask): the name changes, what is left in it does not. Two
// part-used drums (a jet-fuel one and an avgas one) are poured together: the total litres are kept. Runs on load;
// returns how many entries it changed (0 once done).
const FUEL_JET_DRUM_RE = /^an? drum of jet fuel$/i;
function fuelMigrateJetFuel() {
      if (typeof state === 'undefined' || !state) return 0;
      const to = FUEL_TYPES.avgas.ask;
      let n = 0;
      const ren = x => { if (typeof x === 'string' && FUEL_JET_DRUM_RE.test(x.trim())) { n++; return to; } return x; };
      if (Array.isArray(state.toolInventory)) state.toolInventory = state.toolInventory.map(ren);
      ['toys', 'belongings', 'mailbox', 'storeCopies'].forEach(k => { if (Array.isArray(state[k])) state[k].forEach(o => { if (o && o.name) o.name = ren(o.name); }); });
      if (Array.isArray(state.unstoredItems)) state.unstoredItems = state.unstoredItems.map(ren);
      if (Array.isArray(state.requestsToUser)) state.requestsToUser.forEach(r => { if (r && !r.fulfilled && r.requestedGear) r.requestedGear = ren(r.requestedGear); });
      // what is left in the drum he has open (js/itemuse.js state.supplies, keyed by the lower-case name)
      const S = state.supplies, jk = FUEL_TYPES['jet fuel'].ask.toLowerCase(), ak = to.toLowerCase();
      if (S && S[jk]) {
        const j = S[jk], a = S[ak];
        delete S[jk]; n++;
        if (!a) S[ak] = j;
        else {
          // (cur is what is left in the open drum; the rest are full: two open drums poured into one)
          const sum = (Number(a.cur) || 0) + (Number(j.cur) || 0), per = a.per || j.per || 100;
          if (sum > per) S[ak] = { cur: Math.round((sum - per) * 10) / 10, per };
          else {
            S[ak] = { cur: Math.round(sum * 10) / 10, per };
            const i = Array.isArray(state.belongings) ? state.belongings.findIndex(b => b && b.name === to) : -1;
            if (i >= 0) state.belongings.splice(i, 1);
            else if (Array.isArray(state.toolInventory) && state.toolInventory.includes(to)) state.toolInventory.splice(state.toolInventory.indexOf(to), 1);
          }
        }
      }
      if (n && typeof console !== 'undefined') console.info('fuel: ' + n + ' jet-fuel drum entries are avgas now');
      return n;
    }
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { fuelMigrateJetFuel(); } catch (e) { console.warn('fuel: jet fuel to avgas', e); } }, 0));
}

function fuelTypeOf(item) {
      return Object.keys(FUEL_TYPES).find(k => FUEL_TYPES[k].re.test(String(item || ''))) || null;
    }

// Called when he opens a delivery: if it's fuel, he goes and fills up whatever runs on it
function receiveFuel(item) {
      const fuel = fuelTypeOf(item);
      if (!fuel || (typeof vehicleTypeFor === 'function' && vehicleTypeFor(item)) || refuelQueued(fuel)) return;
      refuelsQueued.set(fuel, Date.now());
      doWhenFree(async () => {
        try { await refuelWith(item); } finally { refuelsQueued.delete(fuel); }
      }, { key: 'refuel:' + fuel });
    }

// Couldn't fill up: say why once, and leave it alone for a while instead of trying again and again
function refuelFailed(fuel, why) {
      if (typeof coolDownActivity === 'function') coolDownActivity('refuel:' + fuel);
      state.speechBubble = why;
      state.diaryEntries.unshift({
        time: 'Filling Up', location: currentPlaceLabel(), mood: '⛽ Couldn\'t fill up',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, ${why} I'll stop trying for now and do something else.`
      });
      renderAllUI();
      return 'refuel-failed';
    }

async function refuelWith(item, originLabel = 'Filling Up') {
      const fuel = fuelTypeOf(item);
      const thirsty = state.vehicles.filter(v => fuelNeededBy(v) === fuel && fuelLeft(v) < 100 && v.name !== item);
      if (!fuel || !thirsty.length) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // Only a real can of fuel he owns can fill a tank
      if (!ownedItemNames().includes(item) || (typeof vehicleTypeFor === 'function' && vehicleTypeFor(item))) {
        return refuelFailed(fuel, `I went to fill up with the ${String(item).replace(/^(an?|the)\s+/i, '')}, but that isn't a can of ${fuel} I can pour.`);
      }
      state.isPracticing = true;
      try {
        if (typeof setCarriedObject === 'function') setCarriedObject(buildItemModel3D(item, { label: false }));
        const filled = [];
        for (const v of thirsty) {
          if (!ownedItemNames().includes(item)) break; // the can is empty
          const plain = v.name.replace(/^(an?|the)\s+/i, '');
          state.currentLocKey = 'custom';
          state.customPlaceName = `the ${plain}`;
          state.targetPos = boardingSpot(v);
          state.moodEmoji = '⛽';
          state.moodTitle = `Filling the ${plain} with ${fuel}`;
          state.speechBubble = `Off to fill the ${plain} with ${fuel}.`;
          renderAllUI();
          // He really walks over to it: something else changing where he's headed doesn't count as arriving
          const spot = { ...state.targetPos }, startedAt = Date.now();
          while (Date.now() - startedAt < 90000 && Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) > 1.2) {
            if (Math.hypot(state.targetPos.x - spot.x, state.targetPos.z - spot.z) > 0.1) state.targetPos = { ...spot };
            await waitForArrival(5000);
          }
          state.speechBubble = `Glug, glug, glug... ${fuel} into the ${plain}.`;
          renderAllUI();
          await new Promise(r => setTimeout(r, 2200));
          // A can holds about one tank: it pours what the tank needs, or what's left (js/itemuse.js).
          // Quiet: running the can dry isn't a reason to ask for more while the tank is now full.
          const need = 100 - fuelLeft(v);
          const got = typeof useUpItem === 'function' ? useUpItem(item, need, { quiet: true, why: `filling the ${plain}` }).used : need;
          if (!(got > 0)) {
            if (typeof forgetItem === 'function' && !(typeof supplyOf === 'function' && supplyOf(item))) forgetItem(item);
            return refuelFailed(fuel, `I tipped the ${String(item).replace(/^(an?|the)\s+/i, '')} into the ${plain}, but nothing came out: it's empty.`);
          }
          v.fuel = Math.min(100, Math.round((fuelLeft(v) + got) * 10) / 10);
          filled.push(v);
        }
        if (!filled.length) return refuelFailed(fuel, `I don't have any ${fuel} left to pour.`);
        if (typeof useUpItem !== 'function' && typeof forgetItem === 'function') forgetItem(item);
        const left = typeof supplyNote === 'function' ? supplyNote(item) : '';
        if (left) state.speechBubble = `The tank's topped up, and there's ${left.replace(' left', '')} of the ${fuel} left for later.`;
        else if (state.vehicles.some(v => fuelNeededBy(v) === fuel && fuelLeft(v) < 100)) requestFuel(fuel, `One can wasn't enough to fill everything that runs on ${fuel}.`);
        else state.speechBubble = `Full tank${filled.length > 1 ? 's' : ''}! That used up the whole can of ${fuel}.`;
        const names = filled.map(v => v.name.replace(/^(an?|the)\s+/i, '')).join(' and ');
        state.moodTitle = `Filled up the ${names}`.slice(0, 80);
        state.diaryEntries.unshift({
          time: originLabel, location: 'the vehicle yard', mood: '⛽ Full tank',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, the ${fuel} came, so I filled up the ${names}. Now it can actually go somewhere.`
        });
        showToast(`⛽ Kelo-1 filled up the ${names}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }

// --- The telescope -----------------------------------------------------------------------------
const NIGHT_SKY = ['Orion and his belt of three stars', 'the Big Dipper', 'Cassiopeia, like a crooked W', 'the Pleiades, a tiny cluster',
  'the craters along the edge of the Moon', 'Jupiter and four little moons beside it', 'the Milky Way, a river of faint light', 'Saturn and its rings'];

// The telescope before him, its low end, the eyepiece, to his face (model: assets/models/items/telescope.glb, the tube along x, metres; side: before one eye). k: from across him (0) to turned to the sky (1)
const SCOPE = { eye: [-0.5, 0.9], ahead: 0.9, side: 0.12, at: 0.95 };
function scopeStand(o, k, from = null) {
      const S = o.scale.x || 1.6, a = keloGroup.rotation.y, near = SCOPE.ahead - SCOPE.eye[0] * S * k, d = from ? from.d + (near - from.d) * k : near, s = SCOPE.side * k, x = keloGroup.position.x + Math.sin(a) * d + Math.cos(a) * s, z = keloGroup.position.z + Math.cos(a) * d - Math.sin(a) * s;
      o.position.set(x, getIslandGroundHeight(x, z), z); o.rotation.set(0, a - Math.PI / 2 * k + (from ? from.turn * (1 - k) : 0), 0); o.updateMatrixWorld(true);
    }
async function scopeSetUp() {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null; if (!o || typeof keloGroup === 'undefined' || !keloGroup || typeof keloHandoffSettled !== 'function' || typeof keloTween !== 'function') return null;
      const a = keloGroup.rotation.y = state.botRotY, x = keloGroup.position.x + Math.sin(a) * SCOPE.at, z = keloGroup.position.z + Math.cos(a) * SCOPE.at; let down = null;
      await new Promise(done => { setCarriedObject(null, 0, { to: new THREE.Vector3(x, getIslandGroundHeight(x, z), z), placed: q => { down = q || o; done(); } }); setTimeout(done, 4000); }); await keloHandoffSettled();
      if (!down) return null; if (down.parent !== scene) scene.attach(down);
      const l = new THREE.Vector3(), r = new THREE.Vector3(), hold = () => { l.set(-0.12, 0.98, 0); r.set(0.12, 1.08, 0); return { l: down.localToWorld(l), r: down.localToWorld(r), gl: 0.4, gr: 0.4 }; };
      setKeloReach(hold, 60000, { held: true }); await keloTween(1100, () => {}); const from = { d: Math.hypot(down.position.x - keloGroup.position.x, down.position.z - keloGroup.position.z), turn: Math.atan2(Math.sin(down.rotation.y - a), Math.cos(down.rotation.y - a)) };
      await keloTween(1300, k => scopeStand(down, k * k * (3 - 2 * k), from)); clearKeloReach(hold); return down;
    }
// Bent to it, one hand at the focus, the other on its tube. Gives what lets him up again
function scopeLookThrough(o) {
      const l = new THREE.Vector3(), r = new THREE.Vector3(), pose = state.microPose, reach = () => { o.updateMatrixWorld(true); l.set(-0.36, 0.93, 0.04); r.set(-0.44, 0.9, -0.04 + 0.006 * Math.sin(keloPoseTime() * 2)); return { l: o.localToWorld(l), r: o.localToWorld(r), gl: 0.35, gr: 0.55 }; };
      state.microPose = 'procedural_custom'; state.proceduralMotion = { clip: 'scope' }; if (typeof setKeloReach === 'function') setKeloReach(reach, 5 * 60000, { held: true });
      return () => { if (typeof clearKeloReach === 'function') clearKeloReach(reach); state.microPose = pose; };
    }

async function stargaze(originLabel = 'Looking Up') {
      const scope = [...state.toolInventory, ...state.belongings.map(b => b.name), ...state.toys.map(t => t.name)].find(n => /telescope/i.test(n));
      if (!scope || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!readyToOperate(scope)) return false;
      const night = typeof worldNow === 'function' ? worldNow().isNight : false;
      if (typeof pursuitDone === 'function') pursuitDone('stargaze');   // js/loopguard.js: not again at once, whichever way he comes to it
      state.isPracticing = true;
      let placed = null, look = null;
      try {
        if (typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(scope);
        const spot = { x: TOWN_LOCATIONS.meadow.x + randRange(-2, 2), z: TOWN_LOCATIONS.meadow.z + randRange(-2, 2) };
        state.currentLocKey = 'meadow';
        state.customPlaceName = null;
        state.targetPos = spot;
        state.moodEmoji = '🔭';
        state.moodTitle = 'Setting up the telescope in the meadow';
        renderAllUI();
        if (!(await walkThere(spot, 'the meadow'))) { if (typeof setCarriedObject === 'function') setCarriedObject(null); return false; }
        // The one he carried goes down on its legs before him, is turned to the sky, and he bends to its eyepiece (a second one was built beside it, and he looked through neither)
        state.currentLocKey = 'custom'; state.customPlaceName = 'the meadow'; state.microPose = 'normal';   // (the place alone, "meadow", had him crouch down and look at the grass: js/scene.js)
        state.botRotY = Math.PI / 2;
        placed = await scopeSetUp();
        if (!placed) { placed = lifeSize(buildItemModel3D(scope, { label: false })); scene.add(placed); placed.userData.made = true; if (typeof keloGroup !== 'undefined' && keloGroup) scopeStand(placed, 1); }
        look = scopeLookThrough(placed);
        await new Promise(r => setTimeout(r, 1600));
        if (night) {
          // With constellations switched on (js/pastimes.js) he finds a named one and sees it drawn
          const seen = (typeof constellationForStargaze === 'function' && constellationForStargaze()) || pick(NIGHT_SKY);
          state.moodTitle = 'Stargazing through the telescope';
          state.speechBubble = `I can see ${String(seen).replace(/[.!]+$/, '')}! It's so much further away than anything I've ever touched.`;
          state.wonderLevel = Math.min(100, state.wonderLevel + 14);
          state.calmLevel = Math.min(100, state.calmLevel + 6);
          state.diaryEntries.unshift({
            time: originLabel, location: 'the meadow at night', mood: '🔭 Stargazing',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I set up the telescope in the dark meadow and found ${seen}. Some of that light left before I existed.`
          });
          if (Math.random() < 0.4) queueCuriosity(seen.replace(/^the /, '').split(',')[0]);
        } else {
          state.moodTitle = 'Squinting through the telescope in daylight';
          state.speechBubble = "It's just bright blue sky. The stars only show up at night, so I'll come back after dark.";
          state.diaryEntries.unshift({
            time: originLabel, location: 'the meadow', mood: '🔭 Too bright for stars',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: "Dear Diary, I tried the telescope in the daytime and saw nothing but sky. It's for the night: I'll try again when it's dark."
          });
        }
        await new Promise(r => setTimeout(r, 3500));
        savePersistentBrainState();
        renderAllUI();
        // (up from it, and it is taken along again)
        if (look) { look(); look = null; }
        if (!placed.userData.made && !carriedObject) { const o = placed; placed = null; await new Promise(r => setTimeout(r, 900)); setCarriedObject(o, 0, { lies: true }); if (typeof keloHandoffSettled === 'function') await keloHandoffSettled(); }
        return true;
      } finally {
        if (look) look();
        if (placed && placed.parent) placed.parent.remove(placed);
        state.isPracticing = false;
      }
    }

function stargazeChance() {
      const owns = [...state.toolInventory, ...state.belongings.map(b => b.name), ...state.toys.map(t => t.name)].some(n => /telescope/i.test(n));
      if (!owns || (typeof pursuitResting === 'function' && pursuitResting('stargaze'))) return 0;
      return typeof worldNow === 'function' && worldNow().isNight ? 0.25 : 0.02;
    }

function knowHowSummaryForAI() {
      const known = GEAR_KNOWHOW.filter(r => state.knowHow[r.key]).map(r => r.label.replace(/^an? /, ''));
      return known.length ? known.join(', ') : 'nothing yet (you read up on a tool or vehicle at NetNode before using it)';
    }
