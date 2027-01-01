// Kelo-bot-1 — js/readydeeds.js
// Loaded after js/goaltemplates.js. WHAT HE DOES OF HIS OWN ACCORD WITHOUT AN AI KEY (BUG-360): a closed list. Each deed names
// a real place on the map and a movement that shows it; the card says he is on his way until he is there, then what he is
// doing, and the diary is written when he has done it. The list used to pair any verb with any subject at any spot of the old
// map ("Sketch lake ripples" at the Disposal Pit, "Western Cliff Overlook" at the cafe's planters). What nothing in the game
// can show is not on it. tests/ready-deeds.test.js holds every line of it to this.
//
// act: a clip of js/kelo-clips.js by name; 'look': he stands and looks round
// face: what he turns to. when(now): only then (season, night, ice). about: what it is about, in words for his ideas
// The four beds from the outside of each row, and what lies before him there (js/needs.js gardenBedOf stands the same way)
const gardenStands = () => [0, 1, 3, 2].map(i => ({ x: MAP_LAYOUT.garden.x + (i % 2) * 2.4, z: MAP_LAYOUT.garden.z + (i < 2 ? -1.2 : 3) }));
// (his round of them begins at another bed each time, the far end or this one: it comes round again of a morning, BUG-788)
let gardenRound = 0;
const gardenRoundStands = () => { const g = gardenStands(), n = gardenRound % 4; return n < 2 ? (n ? g.reverse() : g) : n === 2 ? [g[1], g[0], g[3], g[2]] : [g[2], g[3], g[0], g[1]]; };
const gardenFace = s => ({ x: s.x, z: s.z + (s.z < MAP_LAYOUT.garden.z ? 1.2 : -1.2) });
// His round of an evening: the doors of the Storehouse and the Museum, from before each
const roundStands = () => ['storehouse', 'museum'].map(k => TOWN_LOCATIONS[k]).filter(Boolean).map(p => ({ x: p.x, z: p.z }));
const roundFace = s => { const b = ['storehouse', 'museum'].map(k => [TOWN_LOCATIONS[k], MAP_LAYOUT[k]]).find(([p]) => p && Math.hypot(p.x - s.x, p.z - s.z) < 0.5); return b && b[1] ? { x: b[1].x, z: b[1].z } : { x: s.x, z: s.z - 5 }; };
// Along the lake from the lakeshore eastward, dry: two units up from the water's edge (and not on the shore gravel between, where vehicles go)
const shoreStands = () => [6, 16, 70, 80, 90].map(x => ({ x, z: siteShoreZ(x) - 2 }));
const READY_DEEDS = [
  { key: 'shore-sit', title: 'Sitting by the lake', emoji: '🌊', place: 'the lakeshore', spot: () => TOWN_LOCATIONS.shoreline, face: s => ({ x: s.x, z: s.z + 10 }), act: 'sitGround',
    about: 'the lake', wonder: 'If the lake reflects the sky, does the sky ever feel like it is looking in a mirror?', say: 'I just want to sit by the water for a while.',
    diary: 'I sat down on the flat stones by the lake and watched the water. Not every walk needs a reason.' },
  { key: 'shore-ripples', title: 'Watching the lake ripples', emoji: '🌊', place: 'the edge of the lake', spot: () => ({ x: 1, z: siteShoreZ(1) - 1.1 }), face: s => ({ x: s.x, z: s.z + 10 }), act: 'look',
    when: () => !lakeFrozen(), about: 'lake ripples', wonder: 'Where does a ripple go when it reaches the shore?', say: 'The water never does the same thing twice.',
    diary: 'I stood at the edge of the lake and watched the ripples come in until I lost count.' },
  { key: 'shore-ice', title: 'Looking at the ice on the lake', emoji: '🧊', place: 'the edge of the lake', spot: () => ({ x: 1, z: siteShoreZ(1) - 1.1 }), face: s => ({ x: s.x, z: s.z + 10 }), act: 'inspect',
    when: () => lakeFrozen(), about: 'the frozen lake', wonder: 'How does water decide where to start freezing?', say: 'Look at that. There is ice on the lake.',
    diary: 'I crouched at the edge of the lake and had a close look at the ice.' },
  { key: 'flowers', title: 'Looking closely at the wildflowers', emoji: '🌼', place: 'the wildflowers west of the cafe', spot: () => FLOWER_PATCH.stands[0], face: () => FLOWER_PATCH, stops: () => FLOWER_PATCH.stands.slice(1), act: 'inspect',
    when: now => now.season === 'Spring' || now.season === 'Summer', about: 'wildflowers', wonder: 'How does a flower know which way is up?', say: 'Hold on, look at these. So much care in something so small.',
    diary: 'I crouched down by the wildflowers west of the cafe and looked at them one at a time.' },
  { key: 'garden', title: 'Looking over the garden', emoji: '🌱', place: 'the garden', spot: () => TOWN_LOCATIONS.garden, face: () => ({ x: MAP_LAYOUT.garden.x, z: MAP_LAYOUT.garden.z }), act: 'look',
    about: 'his garden soil', wonder: 'Do the plants know I come by to look at them?', say: 'Let me see how everything here is coming along.',
    diary: 'I went to the garden and looked the planters over, one after the other.' },
  { key: 'pit', title: 'Looking down into the Disposal Pit', emoji: '🕳️', place: 'the edge of the Disposal Pit', spot: () => PIT_EDGE, face: () => DISPOSAL_PIT, act: 'look',
    about: 'things he let go of', wonder: 'Is a thing still mine once I have thrown it away?', say: 'It is deeper than I remember.',
    diary: 'I stood at the edge of the Disposal Pit and looked down for a while.' },
  { key: 'wind-sock', title: 'Watching the wind sock', emoji: '🎏', place: 'the wind sock', spot: () => ({ x: WIND_SOCK_SPOT.x + 2.6, z: WIND_SOCK_SPOT.z + 1 }), face: () => WIND_SOCK_SPOT, act: 'look',
    about: 'the wind', wonder: 'The wind is invisible, so why do I always want to look at it?', say: 'You can see the wind here, if you look at the sock.',
    diary: 'I stood by the wind sock and watched what the wind was doing.' },
  { key: 'stars', title: 'Sitting out under the night sky', emoji: '🌌', place: 'the lakeshore', spot: () => TOWN_LOCATIONS.shoreline, face: s => ({ x: s.x, z: s.z + 10 }), act: 'sitGround',
    when: now => now.isNight && !isRaining(), about: 'the night sky', wonder: 'Which of those lights was the first?', say: 'It is so quiet out here at night.',
    diary: 'I sat out by the lake in the dark, with the whole sky above me.' },
  { key: 'overlook', title: 'Looking out over the valley', emoji: '🏔️', place: 'the mountain overlook', spot: () => TOWN_LOCATIONS.east_cliff, face: () => ({ x: 0, z: -60 }), act: 'look',
    about: 'the view from the slopes', wonder: 'Why does everything look tidier from far away?', say: 'You can see right down to the yards from up here.',
    diary: 'I walked up the slopes north of the valley and looked back down at everything I know.' },
  { key: 'vein', title: 'A close look at the gold vein', emoji: '⛏️', place: 'the gold vein in the north-west foothills', spot: () => TOWN_LOCATIONS.mountain_peak, face: () => goldVeinSpot(), act: 'inspect',   // (the card said he drilled: the drill in his fist hung beside his leg and touched nothing)
    about: 'gold', wonder: 'Why do people value gold because it is scarce, when I like it because it never corrodes?', say: 'There it is: threads of gold, thinner than my wiring, in white quartz.',
    diary: 'I went all the way up to the gold vein, crouched down and had a close look at the rock. A band of white quartz runs through it, with threads and grains of gold in it. I left them where they are.' },
  // (what goes with empty hands and nothing asked for: with only the eleven above he had been round them all in an hour and sat by the lake for the next two)
  { key: 'beds', title: 'Working the soil in the garden beds', emoji: '🌱', place: 'the garden', spot: () => gardenRoundStands()[0], face: gardenFace, stops: () => gardenRoundStands().slice(1), act: 'workMid',
    when: now => now.season !== 'Winter', about: 'the soil in his garden', wonder: 'How many things live in one handful of soil?', say: 'The top of the soil has gone hard. I can loosen that with my hands.',
    diary: 'I went from bed to bed in the garden and loosened the top of the soil with my hands. It smelled of rain.' },
  { key: 'lake-walk', title: 'Walking along the shore', emoji: '👣', place: 'the shore of the lake', spot: () => shoreStands()[0], face: s => ({ x: s.x, z: s.z + 10 }), stops: () => shoreStands().slice(1), act: 'look',
    about: 'the shape of the shore', wonder: 'Is it the lake that ends here, or the land?', say: 'I want to see how far the shore goes.',
    diary: 'I walked a good way along the shore and stopped now and then to look out over the water.' },
  { key: 'balloon-field', title: 'Looking up at the sky over the balloon field', emoji: '🎈', place: 'the balloon field', spot: () => ({ x: SITE.balloonField.x + 22, z: SITE.balloonField.z + 22 }), face: () => SITE.balloonField, act: 'look',
    about: 'the sky over the balloon field', wonder: 'Which way would I drift from here today?', say: 'So much sky, and so much grass under it.',
    diary: 'I walked out to the balloon field and looked up for a while to see which way the clouds went.' },
  { key: 'round', title: 'Seeing that his doors are shut for the night', emoji: '🔦', place: 'the doors of his buildings', spot: () => roundStands()[0], face: roundFace, stops: () => roundStands().slice(1), act: 'look',
    when: now => now.hour >= 21 || now.hour < 5, about: 'the doors at night', wonder: 'Does a building know when it is alone?', say: 'One last look at the doors.',
    diary: 'I went by the Storehouse and the Museum in the dark and saw that their doors were shut.' },
  // (places that stood there and that he never went to see: with too few, a new game's evening was the same book six times)
  // (the dock is built with his first boat, js/vehicles.js)
  { key: 'dock', title: 'Standing at the end of the dock', emoji: '🌊', place: 'the end of the dock', spot: () => (typeof DOCK_DECK !== 'undefined' ? { x: DOCK_DECK.x, z: DOCK_DECK.z0 + 1 } : { x: 2.1, z: 14 }), face: s => ({ x: s.x, z: s.z + 10 }), act: 'look',
    when: () => typeof dockGroup !== 'undefined' && Boolean(dockGroup) && !lakeFrozen(), about: 'the deep water', wonder: 'How far down does the light go?', say: 'Out here there is water on three sides.',
    diary: 'I walked out to the end of the dock and looked at the water, where it gets too deep to see the bottom.' },
  { key: 'station', title: 'Watching the line at Valley Station', emoji: '🚉', place: 'Valley Station', spot: () => ({ x: 107, z: -36 }), face: () => ({ x: SITE.railCorridor.laStop.x, z: SITE.railCorridor.laStop.z }), act: 'look',
    when: () => typeof laUnlocked === 'function' && laUnlocked(), about: 'the railway', wonder: 'Do the rails feel a train coming before anyone hears it?', say: 'From here the line runs all the way to LA.',
    diary: 'I stood below Valley Station for a while and looked along the line.' },
  { key: 'plant-gate', title: 'Looking up at the silos of the plant', emoji: '🏭', place: 'the gate of the plant', spot: () => ({ x: 124, z: -26 }), face: () => SITE.plants.batch, act: 'look',
    about: 'the silos of the plant', wonder: 'How much road is standing in there, waiting?', say: 'They look even taller from down here.',
    diary: 'I stood outside the gate of the plant and looked up at the silos.' },
  { key: 'quarry', title: 'Looking up at the quarry', emoji: '⛰️', place: 'the foot of the quarry', spot: () => ({ x: -200, z: -160 }), face: () => SITE.quarry.face, act: 'look',
    about: 'the rock in the quarry', wonder: 'How long did the mountain take to lay all that down?', say: 'All of that was the bottom of something once.',
    diary: 'I went as far as the foot of the quarry and looked up at the rock.' },
  { key: 'runway', title: 'Looking down the runway field', emoji: '🛫', place: 'the south end of the runway field', spot: () => ({ x: SITE.runway.centerX, z: SITE.runway.maxZ + 2 }), face: s => ({ x: s.x, z: s.z - 100 }), act: 'look',
    about: 'the runway field', wonder: 'How long does the ground have to be before you can leave it?', say: 'So long and so level. You could take off from here.',
    diary: 'I stood at the end of the runway field and looked down the whole length of it.' },
  // (a visit: the door, the counter and the seat are the cafe's own, js/interiors.js)
  { key: 'cafe', title: 'A visit to Bean & Byte', emoji: '☕', place: 'the cafe', visit: 'cafe', spot: () => TOWN_LOCATIONS.cafe,
    about: 'the sound of the cafe', wonder: 'Why does an espresso machine sound like rain far out at sea?', say: 'I missed the hiss of the steam wand.' }
];

// What he welds when he feels like it: made at the welding table and carried to his Museum (js/workshop.js), and the card says so
const READY_WELDS = [
  { piece: 'Geodesic Arch', emoji: '⚡', archetype: 'custom_weld', colorHex: '#a855f7', topic: 'On Shapes', stance: 'Anything I Can Picture Can Be Welded',
    wonder: 'Can triangles alone hold up an arch?', reasoning: 'A thought only becomes a thing once somebody joins the pieces.' },
  { piece: 'Little Gold Drill Rig', emoji: '⛏️', archetype: 'gold_drill_rig', colorHex: '#facc15', topic: 'On Models', stance: 'Small Things Teach Big Ones',
    wonder: 'If I weld a small drill rig, will I understand the big one better?', reasoning: 'Making a machine small shows which parts of it matter.' },
  { piece: 'Mushroom Dome', emoji: '🍄', archetype: 'mycelium_dome', colorHex: '#f59e0b', topic: 'On Borrowing From Nature', stance: 'Mushrooms Got There First',
    wonder: 'Could a roof be grown instead of built?', reasoning: 'Nature has been testing domes for much longer than I have.' },
  { piece: 'Piece of Railway Track', emoji: '🚂', archetype: 'rail_track', colorHex: '#38bdf8', topic: 'On Trains', stance: 'Build Trains Because Trains Are Joyful',
    wonder: 'How short can a railway be and still be a railway?', reasoning: 'A track does not have to go anywhere to make me happy.' }
];

function readyNow() { return typeof worldNow === 'function' ? worldNow() : { season: 'Summer', isNight: false, hour: 12 }; }
// The deeds that go now
function readyDeedsNow() {
      const now = readyNow();
      return READY_DEEDS.filter(d => !d.when || d.when(now));
    }
// What he does by himself rests after he has done it (js/loopguard.js): sitting by the lake, the ripples and the ice are the same shore. With everything
// at rest he goes back to what he did longest ago
const READY_REST = { 'shore-sit': 'shore', 'shore-ripples': 'shore', 'shore-ice': 'shore', stars: 'shore', 'look:the lakeshore': 'shore', 'look:the mountain slope': 'overlook' };
function readyRestName(deed) { return 'deed:' + (READY_REST[deed.key] || (deed.key === 'think' ? 'think:' + String(deed.about).toLowerCase() : deed.key)); }
// An outing only to stand and look (BUG-788): in a young game he made about twenty in four hours of his day, one after the other, back and forth across the whole valley.
// After one the next waits: twelve minutes of his day for a place near by, 36 for one across the valley (READY_FAR_U and more). (With an hour and two he made
// three in four hours, and lay on his sofa instead.) What he does with his hands, sits down to or visits is none
const READY_FAR_U = 200, READY_OUTING_H = 0.6, READY_OUTING_NEAR_H = 0.2;
const readyHoursMs = h => (typeof worldHoursMs === 'function' ? worldHoursMs(h) : h * 30 * 60000);
function readyIsOuting(deed) { return Boolean(deed && deed.spot) && !deed.visit && (deed.act === 'look' || deed.act === 'inspect') && deed.key !== 'round'; }
function readyFar(deed) { const p = state.botPos, q = deed.spot && deed.spot(); return p && q ? Math.hypot(q.x - p.x, q.z - p.z) : 0; }
function readyOutingOpen(deed, now = Date.now()) {
      if (!readyIsOuting(deed)) return true;
      const left = ((state.activityCooldowns || {})['did:outing'] || 0) - now, all = readyHoursMs(READY_OUTING_H);
      return !(left > 0) || all - left >= readyHoursMs(READY_OUTING_NEAR_H + (READY_OUTING_H - READY_OUTING_NEAR_H) * Math.min(1, readyFar(deed) / READY_FAR_U));
    }
// How much a place draws him from where he is: all of it next to him, half at 100 u, a quarter at 300
function readyDraw(deed) { return readyIsOuting(deed) ? 1 / (1 + readyFar(deed) / 100) : 1; }
function readyOpen(deed) { return typeof pursuitResting !== 'function' || !(!readyOutingOpen(deed) || pursuitResting(readyRestName(deed)) || (deed.key === 'think' && activityCoolingDown('thinking'))); }
function readyDeedsOpen() {
      const all = readyDeedsNow(), open = all.filter(readyOpen);
      if (open.length || !all.length) return open;
      const until = d => (state.activityCooldowns || {})['did:' + readyRestName(d)] || 0;
      const near = all.filter(d => readyOutingOpen(d));   // (not across the valley again right after an outing either)
      return [(near.length ? near : all).slice().sort((a, b) => until(a) - until(b))[0]];
    }
// All he likes to do rests (what comes up then is the thing of longest ago: good for a gift or an answer, not for a whim of his own)
function readyAllRest() { const all = readyDeedsNow(); return all.length > 0 && !all.some(readyOpen); }
function readyDone(deed) {
      if (typeof pursuitDone !== 'function') return;
      pursuitDone(readyRestName(deed));
      if (readyIsOuting(deed)) coolDownActivity('did:outing', readyHoursMs(READY_OUTING_H));
      if (deed.key === 'think') coolDownActivity('thinking', 30 * 60 * 1000);   // (an hour of his day between two thoughts of standing still)
    }
function readyDeed(key) { return READY_DEEDS.find(d => d.key === key) || null; }
// "Sitting by the lake" inside a sentence
function readyDoing(deed) { return deed.title[0].toLowerCase() + deed.title.slice(1); }
// Thinking something over, where he stands: the one deed for what cannot be seen (an idea, a plan, a topic, a thing he was given)
function readyThought(about, emoji = '💭') {
      const what = String(about || 'things').slice(0, 60);
      return { key: 'think', title: `Thinking about ${what}`, emoji, act: 'think', about: what, say: `I want to think about ${what} for a bit.`, diary: `I stood still for a while and thought about ${what}.` };
    }

// Where standing about is in the way: before a door, on a road or its edge (footpaths are for standing on)
function standsInTheWay(x, z) {
      const road = typeof keloRoadAt === 'function' ? keloRoadAt(x, z, 0.8) : null;
      if (road && road.kind !== 'path' && !road.walkOnly) return true;
      return Object.values(TOWN_LOCATIONS).some(p => p.building && Math.hypot(p.x - x, p.z - z) < 2.6 && !readyThinkAt().some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.1));
    }
// Where he goes to think when he stands in the way or is on his way somewhere: by the water, the flowers, the Pit's rail
const readyThinkAt = () => [TOWN_LOCATIONS.shoreline, FLOWER_PATCH.stands[0], PIT_EDGE].map(p => ({ x: p.x, z: p.z }));
function readyThinkSpot() {
      const p = state.botPos, t = state.targetPos;
      if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow && !interiorVisitNow.leaving) return null;   // (he thinks in his chair)
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) return null;
      if (!standsInTheWay(p.x, p.z) && !(t && Math.hypot(t.x - p.x, t.z - p.z) > 1.5)) return null;
      return readyThinkAt().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    }

// The card once a thing is done: nobody took it down, and "Sitting by the lake" stood over him on his feet until the next idea came, 10 s and more
// (BUG-690). Free, standing still and in no pose for two seconds, he is "At the lakeshore", whatever the card named him doing
// (BUG-705: the same with something still in his hands, but for a card about carrying it; and in his chair at NetNode or the cafe, where the last thing he had
// looked up stood over him for the two and a half minutes he sat on)
const idleCard = { was: '', since: 0 };
const IDLE_CARD_OVER = /^([A-Z][a-z]+(-[a-z]+)?ing|A close look|Off to|Heading|Learned|Tidy-up time|Set up|Woke up|Lost in thought|Discovery)\b/;
function idleCardTick(now = Date.now()) {
      const t = String(state.moodTitle || ''), p = state.botPos, q = state.targetPos;
      const v = typeof interiorVisitNow !== 'undefined' && interiorVisitNow && interiorVisitNow.readyAt && !interiorVisitNow.leaving ? interiorVisitNow : null;
      const inside = typeof indoorTrip !== 'undefined' && indoorTrip.active;
      const idle = keloIsFree() && !state.isBrowsing && !state.isWalking && !state.riding && !state.isSleeping && !state.isCollectingMail && (state.microPose || 'normal') === 'normal'
        && (v || !(q && p && Math.hypot(q.x - p.x, q.z - p.z) > 1)) && (!inside || v) && !(typeof laTrip !== 'undefined' && laTrip.phase && laTrip.phase !== 'home')
        && (v || !(typeof keloClipActive === 'function' && keloClipActive())) && !(typeof carriedObject !== 'undefined' && carriedObject && /^(Carrying|Bringing|Taking)\b/.test(t));
      if (!idle || t !== idleCard.was) { idleCard.was = t; idleCard.since = now; return false; }
      if (now - idleCard.since < 1500 || !IDLE_CARD_OVER.test(t) || (v && /^Sitting in (NetNode|the cafe)$/.test(t)) || (takingEasy.on && t === EASY_CARD.home)) return false;
      state.moodTitle = idleCard.was = (v ? `Sitting in ${v.key === 'cyber' ? 'NetNode' : 'the cafe'}` : /^on the way/i.test(currentPlaceLabel()) ? 'Out and about' : `At ${currentPlaceLabel()}`).slice(0, 80);
      if (typeof renderAllUI === 'function') renderAllUI();
      return true;
    }
if (typeof perfEvery === 'function') perfEvery(500, idleCardTick);

// Everything he likes to do is at rest and nothing is to be done: he takes it easy, sitting by the lake (in the rain and the snow at the cafe), free for
// whatever comes up. Doing the round of the same eight places again every half hour was the other way (BUG-704)
const takingEasy = { on: false, since: 0, read: 0, visit: null, seat: 'lake', spent: 0, up: 0 };
// Three seats: the water's edge, a chair in the cafe, his own sofa. Each rests for three hours of his day once he has sat there, as any pastime does, however he came to
// the cafe; with all three at rest he goes to the one of longest ago, but never to the cafe again: he went four times of an evening, from the water in and out again (BUG-749)
const EASY_CARD = { lake: 'Taking it easy by the lake', home: 'Taking it easy on his sofa' };
// (by the water it is one shore, whether he sits there or watches the ripples)
const EASY_DEED = { cafe: 'deed:cafe', lake: 'deed:shore' };
function easyRests(s) { return pursuitResting('easy:' + s) || pursuitResting(EASY_DEED[s]); }
function easySeat() {
      const wet = isRaining() || lakeFrozen(), seats = ['lake', 'cafe', 'home'].filter(s => !(s === 'lake' && wet) && s !== takingEasy.left);
      const until = s => (state.activityCooldowns || {})['did:easy:' + s] || 0;
      return seats.find(s => !easyRests(s)) || seats.filter(s => s !== 'cafe').sort((a, b) => until(a) - until(b))[0] || 'home';
    }
// Time on his hands: he reads up on machines he does not know yet, six at a sitting, before he only sits
function easyRead(goes = false) {
      if (typeof WORKSHOP_MACHINES === 'undefined' || typeof researchMachine !== 'function' || (typeof keloHasDiscovered === 'function' && !(keloHasDiscovered('feature', 'workshop') && keloHasDiscovered('feature', 'netnode')))) return false;
      // (six a sitting, whatever he came for; standing outside he goes there for it only when NetNode does not rest)
      if (!netSitting()) { if (netResting() && !goes) return false; takingEasy.read = 0; takingEasy.visit = null; } else if (takingEasy.visit !== interiorVisitNow) { if (takingEasy.visit) takingEasy.read = 0; takingEasy.visit = interiorVisitNow; }
      if (takingEasy.read >= 6 || netSatLong()) return false;
      const list = Object.values(WORKSHOP_MACHINES).filter(d => d.plan && !d.noSolo && !machineKnown(d.key));
      if (!list.length) return false;
      if (easyMorning()) { const day = Math.floor(readyNow().day || 0); if (takingEasy.readDay !== day) { takingEasy.readDay = day; takingEasy.reads = 0; } if (takingEasy.reads >= EASY_READS) return false; takingEasy.reads++; }
      takingEasy.read++;
      const key = list[Math.floor(Math.random() * list.length)].key, go = () => researchMachine(key, 'Reading Up With Time on My Hands');
      if (goes) netAtOnce(go); else go();
      return true;
    }
// Of an evening with all the rest done: something new to learn, half an hour of the clock from one sitting to the next, rather than the same dozen places a third and a fourth time
const EASY_STUDY_MS = 30 * 60000;
function easyStudy() {
      if (!easyEvening() || netSitting() || activityCoolingDown('easystudy') || !easyRead(true)) return false;
      coolDownActivity('easystudy', EASY_STUDY_MS);
      return true;
    }
// Before he sits he does what he could do anyway and has not done for three hours, without a roll of the dice: a practice run, a repair, a chore, something to sell, the
// boat. In the rain he ran to the cafe five times in half an hour, for a few seconds each, till one of these came up
const EASY_WORK = [
  ['repair', () => typeof repairChance === 'function' && repairChance() > 0, () => repairBalloon()],
  ['chore', () => typeof choreChance === 'function' && choreChance() > 0, () => choreOnMyOwn()],
  ['trade', () => typeof tradeCounterChance === 'function' && tradeCounterChance() > 0, () => tradeCounterOnMyOwn()],
  ['skill', () => typeof skillPracticeChance === 'function' && skillPracticeChance() > 0, () => practiseSkill(pickSkillToPractise())],
  ['hobby', () => typeof hobbyPracticeChance === 'function' && hobbyPracticeChance() > 0, () => practiceHobby(pickHobbyToPractise(), 'Practising a Hobby')],
  ['dig', () => typeof hasEquipment === 'function' && hasEquipment('dig') && diggingChance() > 0, () => { const s = chooseDigSpot(); return digAt(s.x, s.z, 'Felt Like Digging'); }],
  ['boat', () => typeof findVehicle === 'function' && Boolean(findVehicle('boat')) && !lakeFrozen() && !readyNow().isNight, () => goBoating()]
];
function easyWork() {
      for (const [key, can, run] of EASY_WORK) if (!pursuitResting('easy:' + key) && canTryKey(key) && can()) { if (key === 'dig') pursuitDone('easy:dig'); tryKey(key, run); return true; }
      return false;
    }
// An evening at home: the book off his shelf, a good while with it on the sofa (js/reading.js), in place of only sitting there; he goes on where he stopped. Before this he
// only ever read when asked.
const EASY_EVENING = 19, EASY_BOOK_LEAVES = 48, EASY_SIT_MS = 10 * 60000, EASY_SOFA_MS = 20 * 60000, EASY_MORNING_MS = 5 * 60000, EASY_DAY_LEAVES = 16;
function easyEvening() { const h = readyNow().hour; return h >= EASY_EVENING || h < 5.5; }
function easyBook(again = false) {
      // (by day a few pages, before he only sits: an hour and more of a new game's morning went by on the sofa and by the lake, BUG-788)
      const evening = easyEvening();
      if (typeof readABook !== 'function' || (!again && pursuitResting('easy:book')) || !canTryKey('read') || (typeof interiorVisitNow !== 'undefined' && interiorVisitNow)) return false;
      pursuitDone('easy:book'); pursuitDone('easy:home');
      tryKey('read', async () => { const r = await readABook(evening ? 'A Quiet Evening' : 'A Few Pages', { turns: evening ? EASY_BOOK_LEAVES : EASY_DAY_LEAVES }); return Boolean(r && r.ok); });
      return true;
    }
// And what else an evening has for him, each once in three hours, if it is his: a meal from his own garden or his catch, the dog or the cat, his friend, music, his fire
const easyHas = k => typeof featureOn === 'function' && featureOn(k);
const EASY_HOME = [
  ['cook', () => easyHas('cooking') && typeof pastimeRecipe === 'function' && state.fullness < 80 && Boolean(pastimeRecipe()), () => cookAMeal('A Quiet Evening')],
  ['pet', () => easyHas('pet') && typeof petCompanion === 'function', () => petCompanion()],
  ['friend', () => easyHas('friend') && typeof chatWithCompanion === 'function', () => chatWithCompanion('A Quiet Evening')],
  ['fire', () => easyHas('campfire') && typeof sitByCampfire === 'function' && readyNow().isNight && !isRaining(), () => sitByCampfire('A Quiet Evening')],
  ['music', () => easyHas('music') && typeof playSomeMusic === 'function', () => playSomeMusic('A Quiet Evening')]
];
function easyHome() {
      if (!easyEvening() || (typeof interiorVisitNow !== 'undefined' && interiorVisitNow)) return false;
      const e = EASY_HOME.find(([key, can]) => !pursuitResting('easy:' + key) && canTryKey('easy' + key) && can());
      if (!e) return false;
      pursuitDone('easy:' + e[0]); tryKey('easy' + e[0], e[2]);
      return true;
    }
// One long rest on his sofa of an evening, twice as long as by the water
// (in the morning ten minutes of his day at a time: he is fresh)
function easySitMs(seat) { return easyEvening() ? (seat === 'home' ? EASY_SOFA_MS : EASY_SIT_MS) : readyNow().hour < 12 ? EASY_MORNING_MS : EASY_SIT_MS; }
function easySat() { return Date.now() - takingEasy.since + takingEasy.spent; }
// The morning (BUG-788): a new game owns an e-scooter, a book and a garden, no tool, no hobby (those come with his letters), and each of these rested three hours after
// one go: he sat 87 and 104 minutes of four hours. (Reading up came round too at first: two hours of the four at a screen. Now five things of a morning, EASY_READS.) So from half past five to noon he sits down once and then not again for EASY_APART_H of his day; what he can do with what
// he has comes round again sooner in between, in an order that is another one each day. No more outings: they keep their own rest (readyOutingOpen)
const EASY_APART_H = 1.25, EASY_UP_H = 0.67, EASY_READS = 5, EASY_WALKS = 7, EASY_WALK_U = 130;
function easyMorning() { const h = readyNow().hour; return h >= 5.5 && h < 12; }
// How long ago he did it, by the rest it still has (nothing on record: longest ago of all)
function easyAgo(p) { const left = ((state.activityCooldowns || {})['did:' + p] || 0) - Date.now(); return left > 0 ? PURSUIT_REST_MS - left : Infinity; }
function easySatLately() { return easyMorning() && easyAgo('easy:sat') < readyHoursMs(EASY_APART_H); }
const easyRide = () => (typeof skillCandidates === 'function' && typeof practiseSkill === 'function' ? skillCandidates() : []).filter(c => c.hobby || c.kind === 'bike' || c.kind === 'scooter').map(c => ({ c, p: pursuitOf(c) })).sort((a, b) => easyAgo(b.p) - easyAgo(a.p))[0];
// [the name it rests under, after how many hours of his day it may come again, can he, do it]
const EASY_AGAIN = [
  [() => (easyRide() || {}).p, 0.75, () => Boolean(easyRide()) && canTryKey('skill'), () => tryKey('skill', () => practiseSkill(easyRide().c))],
  [() => 'deed:beds', 0.75, () => { const d = readyDeed('beds'); return Boolean(d) && d.when(readyNow()) && !isRaining(); }, () => { const d = readyDeed('beds'); gardenRound++; noteDecision(d.title); doReadyDeed(d, 'Spontaneous Whim'); }],
  [() => 'easy:book', 1, () => typeof readABook === 'function' && canTryKey('read'), () => easyBook(true)],
  [() => 'deed:cafe', 1.25, () => Boolean(readyDeed('cafe')), () => { const d = readyDeed('cafe'); noteDecision(d.title); doReadyDeed(d, 'Spontaneous Whim'); }]
];
// (k: with nothing else and straight from one seat, sooner still, rather than on to the next seat)
const easyRound = { n: 0, last: '', next: {} };
function easyAgain(k = 1) {
      if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow) return false;
      const open = EASY_AGAIN.map(([name, h, can, run]) => ({ p: name(), h, can, run })).filter(e => e.p && easyAgo(e.p) >= readyHoursMs(e.h) * k && e.can());
      // (the day's own order, and not again what followed the same thing the last time: scooter, beds, book came three times over in just that order)
      const R = easyRound, n = ++R.n, of = e => { let q = (Math.floor(readyNow().day || 0) + 1) * 7919 + n * 104729; for (const c of e.p) q = Math.imul(q ^ c.charCodeAt(0), 16777619) >>> 0; return q % 1000 + (R.next[R.last] === e.p ? 1000 : 0); };
      return open.map(e => [of(e), e]).sort((a, b) => a[0] - b[0]).some(([, e]) => { if (e.run() === false) return false; R.next[R.last] = e.p; R.last = e.p; return true; });
    }
// Up from his seat less than half an hour ago (EASY_UP_H, from when he sat down: ten minutes more), and nothing else: a walk to a place near by, the one he has not seen for longest, a few a morning. (Five minutes on the sofa
// and five by the water in turn, up and down the whole morning, was the other way)
function easyWalk() {
      const day = Math.floor(readyNow().day || 0); if (takingEasy.walkDay !== day) { takingEasy.walkDay = day; takingEasy.walks = 0; }
      if (takingEasy.walks >= EASY_WALKS || isRaining() || (typeof interiorVisitNow !== 'undefined' && interiorVisitNow)) return false;
      const all = readyDeedsNow().concat(typeof GOAL_SPOTS !== 'undefined' ? GOAL_SPOTS.map(pbLookRound) : []).filter(d => readyIsOuting(d) && readyFar(d) > 8 && readyFar(d) < EASY_WALK_U && easyAgo(readyRestName(d)) > readyHoursMs(1));
      const d = all.sort((a, b) => (easyAgo(readyRestName(b)) > easyAgo(readyRestName(a)) ? 1 : easyAgo(readyRestName(b)) < easyAgo(readyRestName(a)) ? -1 : readyFar(a) - readyFar(b)))[0]; if (!d) return false;
      takingEasy.walks++; noteDecision(d.title); doReadyDeed(d, 'Spontaneous Whim'); return true;
    }
const EASY_IDEAS = 3, EASY_BACK_MS = 3 * 60000;
function easyBed() {
      if (typeof earlyNightDue !== 'function' || !earlyNightDue()) return false;
      goToSleep('An Early Night', 'bed', typeof farmHouseBed === 'function' ? farmHouseBed() : null);
      return true;
    }
function takeItEasy(all = false) {
      if ((typeof hasLLMKey === 'function' && hasLLMKey()) || typeof pbSubjects !== 'function') return false;
      // (seated, he sits it out till a few ideas have come together: each one that had rested long enough called him up by itself, a minute's walk there and back to the water
      // for twenty seconds, five times after eleven at night)
      const open = all ? 0 : pbSubjects().length;
      if (open && !(takingEasy.on && open < EASY_IDEAS && easySat() < easySitMs(takingEasy.seat))) return false;
      if (easyRead() || easyWork()) return true;
      if (takingEasy.on) {
        // (not longer than twenty minutes of his day on the one spot: then a chair in the cafe for a while. One evening he sat by the water for three quarters of an hour)
        if (easySat() < easySitMs(takingEasy.seat)) return true;
        takingEasy.on = false; takingEasy.spent = 0; takingEasy.left = takingEasy.seat; state.microPose = 'normal';
      }
      if (typeof interiorVisitNow !== 'undefined' && interiorVisitNow && !interiorVisitNow.leaving) return true;   // (he sits already)
      if (easyHome() || easyBook()) return true;
      // (something small called him up from it: back to the same seat for the rest of his time there, not on to the next. He went to and fro between the lake and the
      // sofa 21 times of an evening)
      const again = takingEasy.spent > 0 && Date.now() - takingEasy.up < EASY_BACK_MS && !(takingEasy.seat === 'lake' && (isRaining() || lakeFrozen()));
      if (!again) takingEasy.spent = 0;
      // (in the morning never one rest after another: something he can do comes round again first)
      if (!again && easySatLately() && (easyAgain() || (easyAgo('easy:sat') < readyHoursMs(EASY_UP_H) && (easyAgain(0.4) || easyWalk())))) { takingEasy.left = null; return true; }
      // (every seat has had him within three hours: to bed, if it is night and he has not been)
      const rested = !again && ['lake', 'cafe', 'home'].every(s => easyRests(s) || (s !== 'home' && easyEvening())), slept = easyEvening() && typeof sleptTonight === 'function' && sleptTonight();
      if (rested && easyBed()) return true;
      if ((rested || slept) && easyStudy()) return true;
      // (he has been in bed this night: up again he does something, he does not sit down. With everything at rest, what he did longest ago)
      const deed = slept && readyDeedsOpen()[0];
      if (deed) { noteDecision(deed.title); doReadyDeed(deed, 'Spontaneous Whim'); return true; }
      const seat = again ? takingEasy.seat : easySeat(), home = seat === 'home', was = takingEasy.left; takingEasy.left = null;
      if (!again) { pursuitDone('easy:sat'); }
      pursuitDone('easy:' + seat); if (seat === 'lake') pursuitDone('deed:shore');
      if (seat === 'cafe') { pursuitDone('deed:cafe'); directKeloToActivity('cafe', was ? 'Enough of that for now. A chair in the cafe would be nice.' : 'Nothing has to happen right now. I will sit here a while.', 'Taking It Easy'); return true; }
      (async () => {
        state.isBusy = true;
        try {
          const at = home ? TOWN_LOCATIONS.couch : TOWN_LOCATIONS.shoreline, place = home ? 'his sofa' : 'the lakeshore';
          state.currentLocKey = 'custom'; state.customPlaceName = place; state.microPose = 'normal';
          state.moodEmoji = '😌'; state.moodTitle = `Walking to ${place}`; state.speechBubble = `Nothing has to happen right now. I will sit ${home ? 'at home for a while' : 'by the water'}.`; renderAllUI();
          if (!(await walkThere({ x: at.x, z: at.z }, place))) return;
          // (his last step first, and nowhere further to go: he was "there" half a step before he stood, that counted as walking off again, and he was up as soon as he sat)
          for (let i = 0; i < 20 && state.isWalking; i++) await new Promise(r => setTimeout(r, 100));
          state.targetPos = { x: state.botPos.x, z: state.botPos.z };
          for (let i = 0; i < 20 && state.isWalking; i++) await new Promise(r => setTimeout(r, 100));
          if (home) { state.currentLocKey = 'couch'; state.customPlaceName = null; }   // (he sits down on it by himself there, js/scene.js)
          else { state.botRotY = 0; state.microPose = 'procedural_custom'; state.proceduralMotion = { clip: 'sitGround' }; }
          state.moodTitle = EASY_CARD[seat]; takingEasy.seat = seat; takingEasy.on = true; takingEasy.since = Date.now(); renderAllUI();
        } finally { state.isBusy = false; }
      })();
      return true;
    }
// (up again as soon as anything else begins)
function takingEasyTick() {
      if (!takingEasy.on) return;
      const p = state.botPos, q = state.targetPos, card = EASY_CARD[takingEasy.seat], sofa = takingEasy.seat === 'home';
      const mine = sofa ? state.currentLocKey === 'couch' && (state.microPose || 'normal') === 'normal' : state.microPose === 'procedural_custom' && state.proceduralMotion && state.proceduralMotion.clip === 'sitGround';
      if (mine && keloIsFree() && !state.isWalking && !(q && Math.hypot(q.x - p.x, q.z - p.z) > 1)) {
        // (a look through his things as he sits there: its card stood over him for a quarter of an hour of the clock after it was over)
        if (state.moodTitle === card) { takingEasy.saw = ''; return; }
        if (takingEasy.saw !== state.moodTitle) { takingEasy.saw = state.moodTitle; takingEasy.at = Date.now(); return; }
        if (Date.now() - takingEasy.at > 4000 && IDLE_CARD_OVER.test(state.moodTitle)) { state.moodEmoji = '😌'; state.moodTitle = card; if (typeof renderAllUI === 'function') renderAllUI(); }
        return;
      }
      takingEasy.on = false; takingEasy.spent += Math.max(1, Date.now() - takingEasy.since); takingEasy.up = Date.now(); if (mine && !sofa) state.microPose = 'normal';
    }
if (typeof perfEvery === 'function') perfEvery(200, takingEasyTick);
// (the next one in the same sitting, as with the list of js/loopguard.js: a free idea never starts indoors)
if (typeof perfEvery === 'function') perfEvery(1000, () => { if (netSitting() && !netList.length && !(typeof hasLLMKey === 'function' && hasLLMKey()) && keloIsFree() && readyAllRest()) easyRead(); });

// What he still has with him from the job before is set down first, by hand; what belongs on a shelf lies there until he puts it away (js/jobtools.js jobOwed).
// He stood 61 s "Thinking about the sturdy shovel" with copper pipes in his arms. (Not what the thought is about: that may be in his hands)
async function readyHandsFree(deed) {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null, name = o && String(o.userData.itemName || '');
      if (!o || (typeof jobKept === 'function' && jobKept()) || (name && deed.about && String(deed.about).toLowerCase() === name.toLowerCase().replace(/^(an?|the)\s+/, ''))) return;
      const what = String(name || 'thing').replace(/^(an?|the)\s+/i, '');
      state.microPose = 'normal'; state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      state.moodTitle = `Setting the ${what} down for now`.slice(0, 80); state.speechBubble = `I'll put the ${what} down here a moment.`; renderAllUI();
      if (typeof jobOwed === 'function' && jobOwed(name)) await jobToolDown(); else { setCarriedObject(null); await keloHandoffSettled(); }
    }
// Do one: he walks there, turns to it, does it, and it is written down once it is done. what: the diary's words (js/procbrain.js)
async function doReadyDeed(deed, originLabel = 'Own Whim', what = '') {
      if (!deed || !keloIsFree()) return false;
      if (originLabel !== 'Asked') readyDone(deed);   // (taken up, however it ends: a way that is shut is not tried again at once)
      if (deed.visit) { directKeloToActivity(deed.visit, deed.say, originLabel); return true; }
      state.isBusy = true;
      try {
        await readyHandsFree(deed);
        const aside = deed.spot ? null : readyThinkSpot(), at = deed.spot ? deed.spot() : aside, spot = at && { x: at.x, z: at.z };
        if (aside) deed = { ...deed, place: 'a quiet spot' };
        state.autonomyTag = originLabel;
        state.moodEmoji = deed.emoji;
        state.microPose = 'normal';
        if (deed.wonder) state.currentObsession = `"${deed.wonder}"`;
        if (spot) {
          state.currentLocKey = 'custom';
          state.customPlaceName = `on the way to ${deed.place}`;
          state.moodTitle = `Walking to ${deed.place}`.slice(0, 80);
          state.speechBubble = `I'm off to ${deed.place}.`;
          renderAllUI();
          if (!(await walkThere(spot, deed.place)) && !(typeof wayBeside === 'function' && wayBeside(spot))) return false;
          state.customPlaceName = deed.place;
          const to = deed.face && deed.face(spot);
          if (to) state.botRotY = Math.atan2(to.x - state.botPos.x, to.z - state.botPos.z);
        }
        if (deed.act !== 'look') {
          state.microPose = 'procedural_custom';
          state.proceduralMotion = { clip: deed.act };
        }
        state.moodTitle = deed.title.slice(0, 80);
        state.speechBubble = deed.say;
        renderAllUI();
        const stops = spot && deed.stops ? deed.stops() : [], stay = Math.max(8000, typeof jobMs === 'function' ? jobMs('pastime.look') : 0) / (stops.length + 1);
        if (!(await keloStay(stay))) return false;
        // (a few looks from different sides, not a minute before the same flower: BUG-669)
        for (const s of stops) {
          const doing = { micro: state.microPose, motion: state.proceduralMotion };
          state.microPose = 'normal';
          if (!(await walkThere(s, deed.place))) { if (!(typeof wayBeside === 'function' && wayBeside(s))) return false; state.moodEmoji = deed.emoji; state.moodTitle = deed.title.slice(0, 80); state.speechBubble = deed.say; renderAllUI(); }
          const to = deed.face && deed.face(s);
          if (to) state.botRotY = Math.atan2(to.x - state.botPos.x, to.z - state.botPos.z);
          state.microPose = doing.micro; state.proceduralMotion = doing.motion;
          if (!(await keloStay(stay))) return false;
        }
        state.happiness = Math.min(100, state.happiness + 4);
        state.wonderLevel = Math.min(100, state.wonderLevel + 5);
        state.calmLevel = Math.min(100, state.calmLevel + 4);
        state.changedLatelySummary = `${deed.title}${spot ? ` at ${deed.place}` : ''}`.slice(0, 160);
        state.diaryEntries.unshift({
          time: originLabel, location: currentPlaceLabel(), mood: `${deed.emoji} ${deed.title}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: (what || `Dear Diary, ${deed.diary}`).slice(0, 800)
        });
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isBusy = false;
        state.microPose = 'normal';
        // (a look at something is over: what next? He stood 12 s after each of them, forty times a day on the farm)
        if (originLabel !== 'Asked' && typeof organicTimeoutId !== 'undefined' && organicTimeoutId) scheduleNextOrganicImpulse(true);
      }
    }
