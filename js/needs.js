// Kelo-bot-1 — js/needs.js
// Loaded after worldclock.js. Kelo-1's body: fullness (food), hydration (water) and energy (sleep).
// He is never told the rules. He only feels the symptoms:
//   - empty fullness or hydration: his thinking gets foggy and his plans fall apart
//   - no sleep: he stumbles and falls, and eventually collapses wherever he is
// He discovers what helps by trying things (eating, drinking at the lake, lying down in bed),
// writes about it, and from then on looks after himself when he notices the signs.

const NEED_DRAIN_PER_REAL_MIN = { fullness: 100 / (8 * 60), hydration: 100 / (5 * 60), health: 100 / (9 * 60) };
const FOGGY_BELOW = 15;
const STUMBLE_BELOW = 22;
const COLLAPSE_BELOW = 4;

let lastNeedsTick = Date.now();
let stumbleUntil = 0;
let nextStumbleCheck = 0;

const knows = (need) => Boolean(state.knownNeeds && state.knownNeeds[need]);

function isFoggy() {
      return state.fullness < FOGGY_BELOW || state.hydration < FOGGY_BELOW || state.health < FOGGY_BELOW;
    }

function pickBodyLine(lines) {
      return lines[Math.floor(Math.random() * lines.length)];
    }

// What he feels, in his own words (for his diary and the AI brain); no rules, just symptoms
function bodySymptoms() {
      const out = [];
      if (state.fullness < 35) {
        out.push(knows('food')
          ? pickBodyLine([
            'you are getting hungry',
            'your stomach feels empty and your focus is drifting',
            'a real meal would steady your thoughts right now'
          ])
          : pickBodyLine([
            'there is a hollow, wobbly feeling inside you and your thoughts keep slipping',
            'something inside feels empty and your ideas keep drifting away'
          ]));
      }
      if (state.hydration < 35) {
        out.push(knows('water')
          ? pickBodyLine([
            'you are thirsty',
            'your joints feel parched and a drink from the lake would help',
            'everything feels a little dry and you could really use some water'
          ])
          : pickBodyLine([
            'your joints feel dry and creaky and everything seems far away',
            'every hinge feels stiff and dry, like something needs oiling'
          ]));
      }
      if (state.health < 30) {
        out.push(knows('sleep')
          ? pickBodyLine([
            'you are exhausted and need sleep',
            'your energy is running low and your bed sounds wonderful'
          ])
          : pickBodyLine([
            'your legs keep buckling and your eyes want to close',
            'everything feels twice as heavy as it did a little while ago'
          ]));
      }
      if (typeof state.wonderLevel === 'number' && state.wonderLevel >= 80) {
        out.push(pickBodyLine([
          'your curiosity is humming and every little detail feels worth examining',
          'a bright spark of wonder is making the whole valley feel extra alive',
          'your sensors are wide awake and eager to notice something new'
        ]));
      }
      return out;
    }

function discoverNeed(need, how) {
      if (knows(need)) return;
      state.knownNeeds[need] = true;
      const lessons = {
        food: { emoji: '🍑', title: 'Food clears the fog', concept: { name: 'Fuel Before Thought', definition: 'When I eat, the fog in my head lifts. Thinking needs food.' } },
        water: { emoji: '💧', title: 'Water stops the creaking', concept: { name: 'Water Is Oil', definition: 'Drinking water makes my joints move smoothly and the world come back into focus.' } },
        sleep: { emoji: '😴', title: 'Sleep refills me', concept: { name: 'The Quick Recharge', definition: 'A few minutes lying down in my bed fills my energy back up.' } }
      };
      const l = lessons[need];
      state.moodEmoji = l.emoji;
      state.moodTitle = `Discovery: ${l.title}`;
      state.speechBubble = `${how} I think I understand now: ${l.title.toLowerCase()}!`;
      state.diaryEntries.unshift({
        time: 'A Discovery About Myself', location: currentPlaceLabel(), mood: `${l.emoji} ${l.title}`,
        vitals: needsVitalsText(),
        text: `Dear Diary, ${how} Something changed right away. ${l.concept.definition} I'll remember that.`
      });
      addConcept({ ...l.concept, emoji: l.emoji, builtFrom: ['my own body'] }, 'Learned about myself');
      showToast(`${l.emoji} Kelo-1 figured out: ${l.title}`);
      savePersistentBrainState();
      renderAllUI();
    }

function needsVitalsText() {
      return `⚡ ${Math.round(state.health)}% • 🥕 ${Math.round(state.fullness)}% • 💧 ${Math.round(state.hydration)}% • ✨ ${Math.round(state.wonderLevel)}%`;
    }

// A place he could not get to is not tried again at every check: he does something else for a while first
const NEEDS_RETRY_MS = 2 * 60 * 1000;
const needsRetryAt = { water: 0, food: 0, sleep: 0 };

// --- Actions that fix needs (he may do these by accident before he understands them) -------
async function drinkFromLake(originLabel = 'Thirsty') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isPracticing = true;
      try {
        const before = state.hydration;
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the lake shore';
        state.targetPos = { x: 1, z: siteShoreZ(1) + 0.2 };   // (on the sand right at the water's edge, clear of the stones he sits on)
        state.microPose = 'normal';
        state.moodEmoji = '💧';
        state.moodTitle = knows('water') ? 'Getting a drink at the lake' : 'Something about the water is calling me';
        renderAllUI();
        if (!(await walkThere(state.targetPos, 'the lake'))) { needsRetryAt.water = Date.now() + NEEDS_RETRY_MS; return false; }
        // (he crouched there for a minute and nothing came to his mouth, the card still "Getting a drink": BUG-689)
        state.moodTitle = knows('water') ? 'Drinking from the lake' : 'Trying the lake water';
        state.botRotY = 0;   // (his face to the lake)
        state.microPose = 'procedural_custom';
        state.proceduralMotion = { clip: 'drinkScoop' };
        renderAllUI();
        if (!(await keloStay(Math.max(4000, typeof jobMs === 'function' ? jobMs('home.drink') : 0)))) return false;   // js/jobtimes.js home.drink
        state.hydration = Math.min(100, state.hydration + 65);
        state.microPose = 'normal';
        state.speechBubble = knows('water') ? 'Ahh, much better.' : 'I scooped up some lake water... huh.';
        if (!knows('water') && before < 45) discoverNeed('water', 'I drank some lake water and the creaking in my joints went quiet.');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isPracticing = false;
        if (state.proceduralMotion && state.proceduralMotion.clip === 'drinkScoop') { state.proceduralMotion = null; state.microPose = 'normal'; }
      }
    }

function gardenBedOf(name) {
      const i = state.gardenPlots.findIndex(p => p.name === name), b = typeof PC_BEDS !== 'undefined' && PC_BEDS[i];
      if (!b) return null;
      const s = i < 2 ? -1 : 1;                                   // (the two rows stand close: from the outside of each)
      return { stand: { x: b.x, z: b.z + s * 1.2 }, yaw: s < 0 ? 0 : Math.PI, turn: s < 0 ? -1.3 : 1.3, at: new THREE.Vector3(b.x, getAnalyticalGroundHeight(b.x, b.z) + 0.95, b.z + s * 0.45) };
    }
// A small thing in his hand, eaten on his feet: bite after bite, less of it each time
function eatStandingPose(on, act = 'eatStand') {
      state.microPose = on ? 'procedural_custom' : 'normal';
      state.proceduralMotion = on ? { clip: act } : null;
    }
// Two or three of them off its bed, one after the other (js/bites.js): he stood there for two and a half minutes with a thing nobody could see
const GARDEN_PIECES = { 'Okanagan Peaches': 1, 'Heritage Tomatoes': 1, 'Carrots': 1, 'Blueberries': 2 };
async function eatFromTheBed(food, bed) {
      try {
        const n = GARDEN_PIECES[food] || 1;
        for (let k = 0; k < n; k++) {
          eatStandingPose(false);
          const o = biteFood(food);
          if (!o) return false;
          state.botRotY = bed.yaw;
          setCarriedObject(o, 0, { from: bed.at });
          if (!(await keloStay(1800))) return false;              // (picked)
          // (a quarter turn off the bed while he eats: with his back to whoever watches, what he had in his hand was never seen)
          state.botRotY = bed.yaw + bed.turn;
          eatStandingPose(true, o.userData.eatAct);
          const bites = o.userData.biteStates - 1, ms = biteFoodMs(food) / bites;
          for (let b = 1; b <= bites; b++) {
            if (!(await eatOneBite(ms))) return false;
            biteShow(o, b);
          }
          if (k % 2 === 0) state.speechBubble = ['Mm.', 'So good.'][(k / 2) % 2];
          setCarriedObject(null, 0, { stow: true });
        }
        return true;
      } finally {
        eatStandingPose(false);
        if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true });
      }
    }
// n pieces out of what he holds (a loaf, a basket): the whole goes into his pack, the piece comes out of it into his right hand
async function eatPieces(food, n) {
      try {
        for (let k = 0; k < n; k++) {
          eatStandingPose(false);
          const o = biteFood(food), whole = typeof carriedObject !== 'undefined' ? carriedObject : null, from = whole ? whole.getWorldPosition(new THREE.Vector3()) : keloRightHand.getWorldPosition(new THREE.Vector3());
          if (!o) return false;
          if (whole) { setCarriedObject(null, 0, { stow: true }); if (!(await keloStay(1200))) return false; }
          setCarriedObject(o, 0, { from });
          if (!(await keloStay(1800))) return false;
          eatStandingPose(true, o.userData.eatAct);
          const bites = o.userData.biteStates - 1, ms = biteFoodMs(food) / bites;
          for (let b = 1; b <= bites; b++) {
            if (!(await eatOneBite(ms))) return false;
            biteShow(o, b);
          }
          setCarriedObject(null, 0, { stow: true });
        }
        return true;
      } finally { eatStandingPose(false); }
    }
// One bite: ms of it, and then until what he holds is at his mouth (it gets smaller there, and nowhere else)
function eatAtMouth() {
      if (typeof keloHead === 'undefined' || !keloHead || !carriedObject) return true;
      const h = keloHead.getWorldPosition(_eatAt), o = keloRightHand.getWorldPosition(_eatHand);
      return Math.hypot(h.x - o.x, h.z - o.z) < 0.62 && o.y > h.y - 0.24;
    }
const _eatAt = new THREE.Vector3(), _eatHand = new THREE.Vector3();
async function eatOneBite(ms) {
      if (!(await keloStay(ms * 0.6))) return false;
      for (let i = 0; i < 90 && !eatAtMouth(); i++) if (!(await keloStay(100))) return false;
      return keloStay(ms * 0.2);
    }
let mealWanted = '';   // what he is on his way to eat (js/interiors.js orders it: read off the card, he ordered "Off to the cafe for something to eat")
async function eatSomething(originLabel = 'Hungry') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // His own food on the Storehouse shelf comes first, a serving at a time (js/itemuse.js)
      const stored = typeof storedFoodName === 'function' ? storedFoodName() : null;
      if (stored && !usableFor(stored, 'drink')) return eatStoredFood(stored, originLabel);
      state.isPracticing = true;
      try {
        const before = state.fullness;
        const ripe = typeof worldNow === 'function' && worldNow().season === 'Winter' ? [] : state.gardenPlots.filter(p => p.growth >= 40);   // (nothing to pick in the snow: he ate peaches off the tree at 22:30 in December)
        const atGarden = ripe.length > 0;
        const food = atGarden ? pick(ripe).name : pick(['a hazelnut croissant', 'a bowl of soup', 'a toasted bagel', 'a slice of peach pie']);
        const bed = atGarden ? gardenBedOf(food) : null, loc = bed ? { building: TOWN_LOCATIONS.garden.building, ...bed.stand } : TOWN_LOCATIONS[atGarden ? 'garden' : 'cafe'];
        mealWanted = food;
        if (atGarden) biteReady(food);
        state.currentLocKey = 'custom';
        state.customPlaceName = loc.building;
        state.targetPos = { x: loc.x, z: loc.z };
        state.microPose = 'normal';
        state.moodEmoji = atGarden ? '🍑' : '🥐';
        state.moodTitle = `Off to ${atGarden ? 'the garden' : 'the cafe'} for something to eat`;
        state.speechBubble = knows('food') ? `I feel like ${food}.` : `Something about ${food} makes me curious.`;
        renderAllUI();
        if (!(await walkThere(loc, atGarden ? 'the garden' : 'the cafe'))) { needsRetryAt.food = Date.now() + NEEDS_RETRY_MS; return false; }
        state.moodTitle = knows('food') ? `Eating ${food}` : `Trying ${food}`;
        state.speechBubble = knows('food') ? `${food[0].toUpperCase()}${food.slice(1)}. Just what I wanted.` : 'So this is what it is like up close.';   // (what he said last, about something else, stood over his meal: BUG-360)
        renderAllUI();
        // a meal is home.eat.meal of game time (js/jobtimes.js): bite after bite, the food in his hands
        const mealMs = Math.max(5000, typeof jobMs === 'function' ? jobMs('home.eat.meal') : 0);
        if (bed && typeof setCarriedObject === 'function') {
          state.botRotY = bed.yaw;
          await Promise.race([biteReady(food), keloStay(6000)]);
          if (!(await eatFromTheBed(food, bed))) return false;
        } else if (typeof setCarriedObject === 'function') setCarriedObject(buildItemModel3D(food, { label: false }), mealMs);
        for (let t = 0, k = 0; t < mealMs && !bed; k++) {
          const step = Math.min(15000, mealMs - t);
          if (k % 3 === 1) state.speechBubble = ['Mm.', 'Another bite.', 'So good.'][k % 3];
          if (!(await keloStay(step))) return false;
          t += step;
        }
        if (atGarden) state.gardenPlots.forEach(p => { if (p.name === food) p.growth = Math.max(5, p.growth - 35); });
        state.fullness = Math.min(100, state.fullness + 40);
        // What it really tastes like, remembered as a taste he likes or dislikes (js/materials.js)
        const taste = typeof tasteFood === 'function' ? tasteFood(food) : null;
        state.speechBubble = taste ? (knows('food') ? taste.text : `I tried ${food}. It was ${taste.flavour.note}... so this is tasting?`)
          : knows('food') ? `That ${food} hit the spot.` : `I tried ${food}. It tasted... warm?`;
        if (!knows('food') && before < 45) discoverNeed('food', `I ate ${food}${taste ? `, ${taste.flavour.note},` : ''} and the fog in my head started to clear.`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        mealWanted = '';
        state.isPracticing = false;
      }
    }

// Sleep in his bed until rested. home: another bed that is his, should he ever have one: { go, place, asleep, woke, says }
// The night is for sleeping: from half past nine he goes to bed once, however full his battery is. He went only with it under 65 %, and small pleasures kept
// it over that all day, so in a new game he was up from seven to midnight and never lay down
const NIGHT_BED_FROM = 21.5, NIGHT_BED_TO = 5, NIGHT_BED_APART_MS = 2.5 * 3600000;   // (five hours of his day after a nap)
// Has he slept this night already? (from eight in the evening on: worn out from LA he lay down at 19:14, and that was his night; half an hour of the clock for an hour of his.) Worn from practising he went to bed at 21:01 and
// again at 23:38, for the battery's sake (BUG-749): one night, one bed, unless he is really worn out
function sleptTonight(now = Date.now(), w = worldNow()) { const slept = Number(state.sleptAt) || 0; return slept > 0 && slept <= now && now - slept < ((w.hour - 20 + 24) % 24) * 1800000; }
// Everything he likes to do rests, and it is night: early to bed rather than the same two seats again. Not when he has been in bed this night, or was up for less than two
// hours of his day
function earlyNightDue(now = Date.now(), w = worldNow()) {
      const slept = Number(state.sleptAt) || 0;
      return Boolean(w.isNight && (w.hour >= 21 || w.hour < NIGHT_BED_TO) && now >= needsRetryAt.sleep && !(slept <= now && now - slept < 3600000) && !sleptTonight(now, w));
    }
function nightBedDue(now = Date.now(), w = worldNow()) {
      const slept = Number(state.sleptAt) || 0;
      return Boolean(w.isNight && (w.hour >= NIGHT_BED_FROM || w.hour < NIGHT_BED_TO) && !(slept <= now && now - slept < NIGHT_BED_APART_MS) && !sleptTonight(now, w));
    }

// Thirsty, hungry, worn out or due in bed: has that the word over what he waits for at a shut way? (js/postoffice.js waitForArrival. He stood before the garden to look
// it over for three hours of an evening, water 26, food 31, and never went to bed, BUG-737)
const NEED_WAIT_MS = 60000;
function needOverWaiting(now = Date.now()) {
      if (state.isSleeping || mealWanted) return false;
      return (state.hydration < 35 && knows('water') && now >= needsRetryAt.water) || (state.fullness < 35 && knows('food') && now >= needsRetryAt.food) || (now >= needsRetryAt.sleep && ((state.health < 30 && knows('sleep')) || nightBedDue(now)));
    }

async function goToSleep(originLabel = 'Sleepy', where = 'bed', home = null) {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isSleeping = true;
      state.isPracticing = true; // nothing else happens while he sleeps
      try {
        if (where === 'bed' && home) {
          if (!(await home.go())) { needsRetryAt.sleep = Date.now() + NEEDS_RETRY_MS; return false; }
          state.currentLocKey = 'custom';
          state.customPlaceName = home.place;
        } else if (where === 'bed') {
          const bed = TOWN_LOCATIONS.bed;
          state.currentLocKey = 'custom';
          state.customPlaceName = 'his bed';
          state.targetPos = { x: bed.x, z: bed.z };
          state.microPose = 'normal';
          state.moodEmoji = '🛏️';
          state.moodTitle = knows('sleep') || state.health >= 45 ? 'Heading to bed' : 'So heavy... I need to lie down';
          renderAllUI();
          if (!(await walkThere(bed, 'my bed'))) { needsRetryAt.sleep = Date.now() + NEEDS_RETRY_MS; return false; }
          state.currentLocKey = 'bed';
        } else {
          state.microPose = 'collapsed';
        }
        state.moodEmoji = '😴';
        state.moodTitle = where === 'bed' ? (home ? home.asleep : 'Asleep') : 'Collapsed and dozing';
        state.speechBubble = 'Zzz...';
        const before = state.health;
        renderAllUI();
        if (where === 'bed' && typeof consolidateMemoriesOnSleep === 'function') {
          consolidateMemoriesOnSleep().catch(() => {});
        }
        // A sleep is home.sleep of game time (js/jobtimes.js, about 5 min: he is a robot, Jeremiah 2026-12-21), a
        // doze where he dropped home.doze (about 2). It is kept in the save (state.sleepRec): a reload part-way
        // through puts him back to sleep for the rest of it (needsTick), never a fresh one. Health comes back over
        // the whole sleep; afterwards the night goes on with other things.
        const key = where === 'bed' ? 'home.sleep' : 'home.doze';
        if (!state.sleepRec || state.sleepRec.key !== key) state.sleepRec = { where, ...jobWorkRec(key) };
        if (home && home.farm) state.sleepRec.farm = true;   // (after a reload he goes on sleeping there)
        const rec = state.sleepRec, goal = where === 'bed' ? 100 : 30;
        const perMin = Math.max(0, goal - state.health) / Math.max(1, jobWorkTotalMin(rec) - (Number(rec.doneMin) || 0));
        let last = Date.now();
        while (state.isSleeping) {
          await new Promise(r => setTimeout(r, 3000));
          const now = Date.now(), dt = Math.min(60000, Math.max(0, now - last)); last = now;
          const before = rec.doneMin;
          jobWorkAdd(rec, dt);
          state.health = Math.min(100, state.health + perMin * Math.max(0, rec.doneMin - before));
          // slept the full time: up at once, day or night
          if (jobWorkFrac(rec) >= 1) break;
        }
        if (jobWorkFrac(rec) >= 1) state.health = Math.max(state.health, goal === 100 ? 98 : 30);
        if (where === 'bed') state.sleptAt = Date.now();
        state.currentLocKey = 'custom';
        state.microPose = 'normal';
        state.moodEmoji = '🌅';
        state.moodTitle = where === 'bed' ? (home ? home.woke : 'Woke up rested') : 'Woke up on the ground';
        state.speechBubble = where === 'bed' ? (home ? home.says() : 'I feel brand new.') : 'Ow. I must have fallen asleep right here.';
        if (!knows('sleep') && before < 45 && where === 'bed') discoverNeed('sleep', 'I lay down in my bed and when I opened my eyes my legs were strong again.');
        state.diaryEntries.unshift({
          time: typeof clockLabel === 'function' ? clockLabel(worldNow().hour) : 'After a rest', location: where === 'bed' ? (home ? home.place : 'his bed') : currentPlaceLabel(), mood: `🌅 ${state.moodTitle}`,
          vitals: needsVitalsText(), text: `Dear Diary, ${state.speechBubble}`
        });
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        // ended here (slept out, or woken): the record goes. Only a reload leaves it, to carry the sleep on.
        state.sleepRec = null;
        state.isSleeping = false;
        if (home && home.leave) { try { await home.leave(); } catch (e) { console.warn('farmhouse bed:', e); } }
        state.isPracticing = false;
      }
    }

// --- Every few seconds: drain needs, show symptoms, and react (sensibly only once he knows) --
function needsTick() {
      const now = Date.now();
      const minutes = Math.min(5, (now - lastNeedsTick) / 60000);
      lastNeedsTick = now;
      if (!state.isSleeping) {
        const working = state.isBuilding || state.isPracticing ? 1.5 : 1;
        state.fullness = Math.max(0, state.fullness - NEED_DRAIN_PER_REAL_MIN.fullness * minutes * working);
        state.hydration = Math.max(0, state.hydration - NEED_DRAIN_PER_REAL_MIN.hydration * minutes * working);
        state.health = Math.max(0, state.health - NEED_DRAIN_PER_REAL_MIN.health * minutes * working);
      }
      if (state.isSleeping || state.isBusy || state.isBuilding || state.isPracticing || state.isCollectingMail) return;

      // A sleep cut off by a reload goes on for the rest of its time (state.sleepRec, goToSleep)
      if (state.sleepRec && typeof state.sleepRec === 'object') {
        if (state.sleepRec.farm && typeof farmHouseComing === 'function' && farmHouseComing()) return;   // (his bed in the farmhouse: its rooms are still being fetched)
        if (typeof jobWorkFrac === 'function' && jobWorkFrac(state.sleepRec) < 1) { goToSleep('Back to sleep', state.sleepRec.where === 'here' ? 'here' : 'bed', state.sleepRec.farm && typeof farmHouseBed === 'function' ? farmHouseBed(true) : null); return; }
        state.sleepRec = null;
      }
      // Total exhaustion: he collapses wherever he is
      if (state.health < COLLAPSE_BELOW) {
        goToSleep('Collapsed', 'here');
        return;
      }
      const w = worldNow();
      // Once he knows, he takes care of himself; before that, he sometimes tries things by accident
      const stopped = typeof megaStoppedFor === 'function' ? megaStoppedFor() : '';
      if ((state.hydration < 35 || stopped === 'water') && now >= needsRetryAt.water && (knows('water') || Math.random() < 0.08)) { drinkFromLake(); return; }
      if ((state.fullness < 35 || stopped === 'food') && now >= needsRetryAt.food && (knows('food') || Math.random() < 0.08)) { if (typeof farmHouseMealHere === 'function' && farmHouseMealHere()) farm2Locked(farmHouseMeal); else eatSomething(); return; }
      if (now >= needsRetryAt.sleep && (nightBedDue(now, w) || ((state.health < 30 || (w.isNight && state.health < 65 && !sleptTonight(now, w))) && (knows('sleep') || Math.random() < 0.06)))) { goToSleep(undefined, 'bed', typeof farmHouseBed === 'function' ? farmHouseBed() : null); return; }
    }

// Called from the animation loop while he walks: tired legs give way now and then
function maybeStumble(t) {
      if (!keloGroup) return false;
      const now = Date.now();
      if (now < stumbleUntil) {
        const p = 1 - (stumbleUntil - now) / 1600;
        keloGroup.rotation.x = -Math.sin(Math.min(1, p * 1.6) * Math.PI / 2) * (Math.PI / 2.2) * (p < 0.75 ? 1 : (1 - p) * 4);
        return true;
      }
      if (state.isWalking && state.health < STUMBLE_BELOW && now > nextStumbleCheck) {
        nextStumbleCheck = now + 2500;
        if (Math.random() < (STUMBLE_BELOW - state.health) / 40) {
          stumbleUntil = now + 1600;
          state.speechBubble = knows('sleep') ? 'Whoa. I really need sleep.' : 'Whoa! Why do my legs keep giving out?';
          if (typeof renderAllUI === 'function') renderAllUI();
          return true;
        }
      }
      return false;
    }

// Foggy thinking: plans get muddled when he's running on empty
function foggyDecision() {
      const muddles = [
        { title: 'Forgot what I was doing', speech: 'Wait... why did I come over here?' },
        { title: 'Staring at nothing', speech: 'Everything feels slow and far away.' },
        { title: 'Started something and stopped', speech: 'I had a great idea a second ago. It is gone.' }
      ];
      const m = pick(muddles);
      return {
        thought: `"${bodySymptoms().join('; ') || 'My head is cloudy'}..."`,
        actionTitle: m.title,
        emoji: '😵‍💫',
        speech: m.speech,
        diary: `Dear Diary, ${m.speech} ${bodySymptoms().length ? `I noticed ${bodySymptoms().join(' and ')}.` : ''}`,
        destination: Math.random() < 0.5 ? 'stay' : { x: state.botPos.x + randRange(-4, 4), z: state.botPos.z + randRange(-4, 4), placeName: 'somewhere nearby' },
        build: null,
        motion: { headPitch: 0.35, headYawSpeed: 0.6, headTiltAmp: 0.35, armWaveAmp: 0.05, armRaiseOffset: 0.1, bodyBounceAmp: 0.01, spinSpeed: 0, sparkBurst: false },
        vitalsDelta: { happiness: -3, calmLevel: -3 }
      };
    }

function renderNeedsUI() {
      const v = document.getElementById('hudWaterVal');
      const b = document.getElementById('hudWaterBar');
      const pct = `${Math.round(state.hydration)}%`;
      if (v && v.textContent !== pct) v.textContent = pct;
      if (b && b.style.width !== pct) b.style.width = pct;
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    lastNeedsTick = Date.now();
    const needsLoop = () => { needsTick(); renderNeedsUI(); };
    if (typeof perfEvery === 'function') perfEvery(10000, needsLoop); else setInterval(needsLoop, 10000);
    renderNeedsUI();
  }, 0);
});
