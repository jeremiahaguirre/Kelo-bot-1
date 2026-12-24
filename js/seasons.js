// Kelo-bot-1 — js/seasons.js
// Loaded after knowhow.js. The valley changes with Kelo-1's seasons (js/worldclock.js): fresh green
// in spring, deep green in summer, orange in autumn, and in winter snow covers the ground, frosts
// the trees and falls from the sky. High on the mountain there is snow for most of the year.
// Without gear he sinks into deep snow and gets stuck; he works out why, reads up at NetNode and
// asks for snowshoes, skis or a snowmobile. With them he gets around again.

const SNOW_LINE = { Winter: -10, Spring: 6.5, Summer: 11, Autumn: 7.5 }; // ground height above which snow lies
const SNOW_SINK = 0.45;                 // units: how far he sinks into the deep snow of the open ground
const SNOW_STREET_PACE = 0.8;           // his pace through the 6 cm on an uncleared street (js/snowwork.js SNOW_DEEP)

const SEASON_LEAF = { Spring: 0x86efac, Summer: null, Autumn: 0xf59e0b, Winter: 0xe2e8f0 };
const SNOW_COLOR = new THREE.Color(0xeef1f5);

let seasonApplied = null;
let terrainBaseColors = null;
let snowfall = null;
let lastStuckAt = 0;

function currentSeason() {
      return typeof worldNow === 'function' ? worldNow().season : 'Summer';
    }

// Off the home valley: in LA (js/latrip.js, loaded later: guarded) or anywhere past the home map's edges
function snowOffHomeMap(p) {
      if (typeof laTripPhase === 'function' && ['la', 'leaving-la'].includes(laTripPhase())) return true;
      if (typeof WORLD_MIN_X === 'undefined') return false;
      return p.x < WORLD_MIN_X - 60 || p.x > WORLD_MAX_X + 60 || p.z < WORLD_MIN_Z - 60;
    }
// The drawn snow past the home map (quarry, plants, farm: js/realism.js lays it there): his feet go into it and leave prints as at home. Only
// the look: his pace, his snowshoes and every trip go by inSnow, which stays at home (wading out there would make each winter trip longer)
function snowFar(p) {
      if (typeof SEASON_SNOW === 'undefined' || SEASON_SNOW.value < 0.5 || typeof laTripPhase === 'function' && ['la', 'leaving-la'].includes(laTripPhase())) return false;
      if (!snowOffHomeMap(p) || !siteInBox(SITE.valley, p.x, p.z) || siteSnowHolds(p.x, p.z) < 0.5 || snowUnderRoof(p) || snowBareAt(p.x, p.z)) return false;
      if (typeof groundPaved === 'function' && groundPaved(p.x, p.z)) return false;
      const y = getAnalyticalGroundHeight(p.x, p.z), at = (a, b) => Math.abs(getAnalyticalGroundHeight(p.x + a, p.z + b) - y);
      if (at(1, 0) > 0.7 || at(0, 1) > 0.7) return false;                    // (rock faces: none stays on them)
      return typeof keloFloorAt !== 'function' || Math.abs(keloFloorAt(p.x, p.z) - y) < 0.06;   // (a slab, a deck, the ice: he stands on that)
    }
// A strip of snow narrower than this between clear ground on both sides (the lake's edge along the promenade, z 8) is a trodden rim,
// not deep snow: he waded to his shins there right beside bare ground (BUG-453)
const SNOW_STRIP = 1.2;
function snowStripAt(p) {
      const deep = (dx, dz) => { const q = { x: p.x + dx, z: p.z + dz }; return inSnow(q) && !snowOnStreet(q.x, q.z); };
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        let room = 0;
        for (let k = 1; k <= 4 && deep(dx * k * SNOW_STRIP / 4, dz * k * SNOW_STRIP / 4); k++) room++;
        for (let k = 1; k <= 4 && deep(-dx * k * SNOW_STRIP / 4, -dz * k * SNOW_STRIP / 4); k++) room++;
        if (room < 4) return true;
      }
      return false;
    }
// The roofs of the valley, [x0, x1, z0, z1]: no snow lies under them (BUG-97: he waded through his own house, up to his
// shins in the floor). Doorways and porches count, up to the edge of their roof.
let snowRoofList = null;
function snowRoofs() {
      if (snowRoofList) return snowRoofList;
      const R = [], add = (o, w, d, ...more) => { if (o) R.push([o.x - w / 2, o.x + w / 2, o.z - d / 2, o.z + d / 2]); more.forEach(m => R.push([o.x + m[0], o.x + m[1], o.z + m[2], o.z + m[3]])); };
      const T = TOWN_BUILDINGS, c = T.cafe, p = T.post_office, s = c.scale;
      add(HOUSE, HOUSE.w, HOUSE.d, [-2.2, 2.2, HOUSE.d / 2 - 0.5, HOUSE.d / 2 + 1.72]);
      add(STOREHOUSE, STOREHOUSE.w, STOREHOUSE.d);
      add(MUSEUM, MUSEUM.w, MUSEUM.d);
      add(c, c.w, c.d, [-1.89 * s, 1.89 * s, 1.1 * s, 2.17 * s]);                // (its awning)
      add(T.cyber, T.cyber.w, T.cyber.d);
      add(p, p.w, p.d, [-1.05 * p.scale, 1.05 * p.scale, 1.35 * p.scale, 2.39 * p.scale]);   // (the slab over its door)
      const e = 0.35;                                                            // (their concrete plinths stand out this far)
      for (const b of [WORKSHOP_SITE, WORKSHOP_HANGAR, NORTH_BUILDING, NORTH_HANGAR, GARAGE_HALL]) add(b, b.w + 2 * e, b.d + 2 * e);
      const N = NORTH_BUILDING, Y = N.bay, S = WORKSHOP_SITE;                    // the VS-3's bay at its back (BUG-187), the Workshop's wing
      R.push([N.x + Y.x0 - e, N.x + Y.x1 + e, N.z + Y.z0 - e, N.z + Y.z1], [S.x - S.w / 2 - e, S.x + S.w / 2 + e, S.z + WS_WING.z - WS_WING.d / 2 - e, S.z]);
      if (typeof CHORE_SHELTER !== 'undefined') add(CHORE_SHELTER, 3.04, 3.2);
      return (snowRoofList = R);
    }
// The farm's own buildings, each from the day its roof is on (js/farmdata.js: `at` from the site's south-west corner)
const SNOW_FARM_ROOFS = ['farmhouse', 'barn', 'shed', 'workshop', 'stand', 'packshed', 'hayshed', 'coop', 'milkhouse', 'stalls'];
function snowFarmRoof(x, z) {
      const S = typeof farmSite === 'function' && farmSite(), F = S && state.farm.buildings;
      if (!F || x < S.minX || x > S.maxX || z < S.minZ || z > S.maxZ) return false;
      const west = S.id === 'west', fx = (west ? S.maxX - x : x - S.minX) / FARM_U, fz = (S.maxZ - z) / FARM_U;
      for (const key of SNOW_FARM_ROOFS) {
        const B = FARM_BUILDINGS[key], b = F[key];
        if (!B || !B.w || !b || !(b.stage === 'done' || (b.stage === 'roof' && (b.prog || 0) >= 1))) continue;
        if (Math.abs(fx - B.at[0]) < B.w / 2 && Math.abs(fz - B.at[1]) < B.d / 2) return true;
      }
      return false;
    }
function snowUnderRoof(p) {
      for (const r of snowRoofs()) if (p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3]) return true;
      if (snowFarmRoof(p.x, p.z)) return true;
      return typeof matterUnderRoof === 'function' && matterUnderRoof(p.x, getAnalyticalGroundHeight(p.x, p.z) + 1, p.z);   // (js/matterstate.js)
    }
// Ground that is drawn bare in winter: the roads and tracks (js/roads.js), the paved yard and helipad, and the concrete
// slabs. No snow to wade in there: he sank 28 cm into the asphalt and the concrete (BUG-187). The town's streets have
// their own sheet of snow (js/snowwork.js), so they are not bare.
function snowPavedAt(x, z) {
      return typeof inParkingArea === 'function' && inParkingArea(x, z) && !BALLOON_SLOTS.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < PAD_RADIUS);
    }
let snowSlabList = null;
function snowSlabs() {
      if (snowSlabList) return snowSlabList;
      const R = [], add = (x, z, hw, hd) => R.push([x - hw, x + hw, z - hd, z + hd]);
      const F = FUEL_DEPOT, G = GARAGE_HALL, H = NORTH_HANGAR, g = G.d / 2, h = H.d / 2, P = SITE.poCratePad, W = WORKSHOP_SITE;
      add(F.x, F.z - 6, F.bund.hw, F.bund.hd + 6);                                // the fuel depot and the trucks' apron north of it
      // the two halls' aprons (the garage hall's doors are to the south, the big hangar's to the north)
      add(G.x, G.z + g + 3.5, G.w / 2 + 1, 3.5);
      add(G.x + HALL_BACK_APRON.x, G.z - g - 3.5, HALL_BACK_APRON.w / 2, 3.5);
      add(H.x, H.z - h - 3, H.door.w / 2 + 2, 3);
      add(H.x, H.z + h + 2.25, 4, 2.25);
      add(H.x + 8.5, H.z + h + 0.8, 6.5, 0.8);
      add(W.x, W.z + W.d / 2 + 0.6, W.w / 2 + 1.2, 0.5);                          // before the Workshop's doors
      add(STOREHOUSE.x, STOREHOUSE.z + STOREHOUSE.d / 2 + 0.7, 2.7, 0.8);          // before the Storehouse's door
      add(P.x, P.z, 1.28, 1.25);                                                  // the Post Office's crate pad
      add(WS_SKID_BAY.x, WS_SKID_BAY.z, 1.51, 1.62);
      for (const b of SITE.loadingBays) if (b.model) add(b.x, b.z, 5.6, 2.8);
      return (snowSlabList = R);
    }
function snowBareAt(x, z) {
      if (snowOnStreet(x, z)) return false;
      if (snowPavedAt(x, z) || workshopSlabTopAt(x, z) !== null) return true;
      for (const r of snowSlabs()) if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return true;
      if (typeof railFloorAt === 'function' && railFloorAt(x, z) !== null) return true;   // (the railway's ballast, js/railway.js)
      return roadSurfaceTopAt(x, z) !== null;
    }
// The thin sheet of a town street (js/snowwork.js), not the deep snow of the open ground?
function snowOnStreet(x, z) { return typeof snowKind === 'function' && snowKind(x, z) === 'street'; }
// Snow he walks through here? (none under a roof, none on ground that is drawn bare)
function inSnow(p) { return snowLies(p) && !snowUnderRoof(p) && !snowBareAt(p.x, p.z); }
// Deep snow, that he sinks into? (js/snowwork.js wraps inSnow: what he has cleared is out of both)
function inDeepSnow(p) { return inSnow(p) && !snowOnStreet(p.x, p.z) && !snowStripAt(p); }
// Snow on the open ground round here? (not on the beach or in the lake; for a snowmobile parked in a hall, too)
function snowLies(p) {
      if (!p || siteSnowHolds(p.x, p.z) < 0.5) return false;
      // (no snow lies under the Workshop's roof: its shop, wing and hangar floors, js/workshopbuilding.js)
      if (typeof workshopAreaAt === 'function' && workshopAreaAt(p.x, p.z)) return false;
      // (not in Los Angeles: its streets lie far off the home map, about x 11,721, where the valley's ground height was
      // asked and he waded through "snow" on the walk to LA Station, BUG-59)
      if (snowOffHomeMap(p)) return false;
      return getAnalyticalGroundHeight(p.x, p.z) > SNOW_LINE[currentSeason()];
    }

function ownsGear(re) {
      return ownedItemNames().some(n => re.test(n));
    }

function snowGear() {
      if (ownsGear(/\bskis?\b/i)) return 'skis';
      if (ownsGear(/snow ?shoes?/i)) return 'snowshoes';
      return null;
    }
// What is on his feet now (js/snowgear.js): owning them alone does not hold him up (BUG-210)
function snowWorn() { return typeof gearWorn === 'function' ? gearWorn() : snowGear(); }

// Multiplies his walking step: crawling through deep snow, steady on snowshoes, gliding on skis
function snowWalkFactor(p) {
      if (state.riding || !inSnow(p)) return 1;
      const gear = snowWorn();
      if (snowOnStreet(p.x, p.z) || snowStripAt(p)) return gear === 'skis' ? 1.15 : SNOW_STREET_PACE;
      return gear === 'skis' ? 1.15 : gear === 'snowshoes' ? 0.8 : 0.28;
    }

// How fast the clock of a walk runs (js/postoffice.js waitForArrival): wading at 0.28 of his pace, a walk may take that
// much longer before it counts as given up
function snowWalkClock() { return typeof snowGearBusy === 'function' && snowGearBusy() ? 0 : state.riding || !state.isWalking ? 1 : Math.min(1, snowWalkFactor(state.botPos)); }

// How deep he is in it now: the snow slopes down to a cleared or bare edge, so he comes up out of it before he steps on
// the road and goes in over a few steps (he dropped 28 cm in one frame there). Once a frame, from the loop below.
const SNOW_SLOPE_S = 0.35;              // about how long he takes from the top of the snow to its full depth
const snowStep = { v: 0, on: false };
function snowStepFrame(dt) {
      const S = snowStep, p = state.botPos;
      // (a scripted walk, js/basements.js indoorTrip, puts him on the ground itself: he goes in after it, not all at once)
      const wading = state.isWalking && !(typeof indoorTrip !== 'undefined' && indoorTrip.active);
      let want = wading ? snowDepthFor(p) : 0;
      if (want && typeof keloMotion !== 'undefined') {
        const far = Math.max(0.5, (keloMotion.speed || 0) * SNOW_SLOPE_S), h = keloMotion.heading || 0;
        snowAhead.x = p.x + Math.sin(h) * far; snowAhead.z = p.z + Math.cos(h) * far;
        want = Math.min(want, snowDepthFor(snowAhead));
      }
      const most = SNOW_SINK / SNOW_SLOPE_S * dt;
      S.v += Math.max(-most, Math.min(most, want - S.v));
      if (!wading) S.v = 0;                                              // (standing, he is on top of it: js/scene.js)
      S.on = true;
    }
const snowAhead = { x: 0, z: 0 };
function snowSink(p) { return snowStep.on && p === state.botPos ? snowStep.v : snowDepthFor(p); }
function snowDepthFor(p) {
      // (a street's sheet lies on the road he walks on: his soles are on the road, the snow round his feet)
      if (state.riding || snowWorn() || !(inDeepSnow(p) || snowFar(p))) return 0;
      return SNOW_SINK;
    }

// --- Getting stuck, and working out what to do about it ------------------------------------------
function checkSnowStuck() {
      if (!state.isWalking || state.riding || state.isSleeping || snowWorn() || !inDeepSnow(state.botPos)) return;
      // (indoors, in any building he walks through on a trip: no snow to wade in, and his step titles stay)
      if (typeof indoorTrip !== 'undefined' && indoorTrip && indoorTrip.active) return;
      if (Date.now() - lastStuckAt < 90000) return;
      lastStuckAt = Date.now();
      getStuckInSnow();
    }

// A walk he is on for a reason: any job, practice, build, errand or drive holding him (keloIsFree, js/agent.js),
// browsing, a trip (tripGoTo) or an indoor walk. Only on a free walk does he stop for a moment. (isPracticing was missing:
// fuel walks, welding probes and the glass cross-build check were stopped and turned round every 90 s, and each
// walk's retry walked him back into it; 40+ min wading near the glass shop, 2026-12-21)
let walksAwaited = 0;   // walks something is waiting for right now (js/postoffice.js waitForArrival)
function snowWalkAwaited(n) { walksAwaited += n; }
function snowOnDeliberateWalk() {
      if (typeof keloIsFree === 'function' && !keloIsFree()) return true;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isBrowsing || state.isCollectingMail) return true;
      // (something waits for him to arrive, whatever flags it set: a Workshop visit was turned round in its yard, BUG-187)
      if (walksAwaited > 0) return true;
      return (typeof tripGoToDepth !== 'undefined' && tripGoToDepth > 0) || (typeof indoorTrip !== 'undefined' && indoorTrip.active);
    }

async function getStuckInSnow() {
      const firstTime = !state.knowsSnow;
      const wasGoing = { ...state.targetPos };
      // On a trip or a job (a walk to a vehicle, a visit) he wades on where he was going, slowly (snowWalkFactor): the
      // turn-back below took over the trip's walk and sent him off the other way (a Workshop visit from the north yard
      // went to (127, -70), then tripBoard put him on the scooter from there; found 2026-12-21)
      const onTrip = snowOnDeliberateWalk();
      // He stops dead, up to his knees
      const stopped = onTrip ? null : (state.targetPos = { ...state.botPos });
      const was = { moodEmoji: state.moodEmoji, moodTitle: state.moodTitle, speechBubble: state.speechBubble };
      const title = !firstTime ? 'Wading through snow again' : onTrip ? 'Wading through deep snow' : 'Stuck in deep snow!';
      state.moodEmoji = '🥶';
      state.moodTitle = title;
      const said = state.speechBubble = firstTime
        ? onTrip ? 'My legs sink right in! Every step is hard work.' : "My legs sink right in! Every step I take, I go deeper. I'm stuck!"
        : "Snow again. Without snowshoes I'm just wading in up to my knees.";
      state.calmLevel = Math.max(5, state.calmLevel - (firstTime ? 15 : 5));
      if (typeof playEmote === 'function') playEmote('shiver', 3500);
      renderAllUI();
      await new Promise(r => setTimeout(r, 3500));
      // (a job may have begun in these seconds and sent him somewhere: that walk is the job's. Turned back here, it
      // stopped in the snow and the job gave up, BUG-187)
      const goOn = Boolean(stopped) && !snowOnDeliberateWalk() && state.targetPos.x === stopped.x && state.targetPos.z === stopped.z;
      const mine = state.speechBubble === said;
      // (and what he is doing gets its own title back)
      if (state.moodTitle === title && was.moodTitle) { state.moodEmoji = was.moodEmoji; state.moodTitle = was.moodTitle; if (mine) state.speechBubble = was.speechBubble; }
      if (firstTime) {
        state.knowsSnow = true;
        if (mine) state.speechBubble = "I'll wade on, slowly. Snow is soft, so my feet push straight through it. I need something wider to stand on.";
        state.diaryEntries.unshift({
          time: 'Stuck in the Snow', location: currentPlaceLabel(), mood: '🥶 Stuck in deep snow',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: 'Dear Diary, I walked into deep snow and sank up to my knees. The more I pushed, the deeper I went. My feet are too small for snow: I need to find out how people get around on it.'
        });
        if (typeof addConcept === 'function') addConcept({ name: 'Weight Over Width', emoji: '❄️', definition: 'Soft snow holds you up only if your weight is spread out wide.', builtFrom: ['getting stuck in snow'] }, 'Learned the hard way');
        savePersistentBrainState();
        doWhenFree(() => researchSnowTravel(), { key: 'research-snow' });
      } else {
        askForSnowGear();
      }
      // A free walk goes on where it was going, by the way that is quickest through the snow (js/scene.js pathSnowCosts):
      // he turned back every 90 s and never got there
      if (goOn) state.targetPos = wasGoing;
      renderAllUI();
    }

function askForSnowGear() {
      if (snowGear()) return;
      addItemRequest('A pair of snowshoes', 'tool', 'I keep sinking into the snow. Snowshoes would spread my weight so I can walk on top.', 'Snow');
      addItemRequest('A pair of cross-country skis', 'tool', 'Skis would let me glide over the snow instead of wading through it.', 'Snow');
      if (!state.vehicles.some(v => v.kind === 'snowmobile')) addItemRequest('A snowmobile', 'vehicle', 'For long trips up the snowy mountain, something with a motor and a track.', 'Snow');
    }

async function researchSnowTravel(originLabel = 'Reading About Snow') {
      if (state.isBusy || state.isBrowsing || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isBusy = true;
      state.isBrowsing = true;
      try {
        const cafe = TOWN_LOCATIONS.cyber;
        state.currentLocKey = 'cyber';
        state.customPlaceName = null;
        state.targetPos = { x: cafe.x, z: cafe.z };
        state.moodEmoji = '📘';
        state.moodTitle = 'Looking up how to travel on snow';
        state.speechBubble = 'There must be a way to walk on snow without sinking. Someone has figured this out.';
        renderAllUI();
        if (!(await walkThere(cafe, 'NetNode'))) return false;
        await new Promise(r => setTimeout(r, 2500));
        let article = null;
        try { article = typeof wikiSummary === 'function' ? await wikiSummary('Snowshoe') : null; } catch (e) {}
        state.webHistory.unshift({
          query: 'How to walk on snow', time: 'Just now',
          verdict: 'Snowshoes spread your weight over a wide frame; skis let you glide; a snowmobile rides on a track.',
          hops: article ? [{ title: article.title, url: article.url, extract: article.extract.slice(0, 280) }] : []
        });
        if (state.webHistory.length > 12) state.webHistory.length = 12;
        askForSnowGear();
        state.moodTitle = 'Learned how to travel on snow';
        state.speechBubble = "Snowshoes! Wide frames that spread your weight so you stay on top of the snow. Or skis to glide. I've asked for some.";
        state.diaryEntries.unshift({
          time: originLabel, location: 'NetNode Cyber Cafe', mood: '📘 How to walk on snow',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: "Dear Diary, I read that people strap wide frames called snowshoes to their feet so they don't sink, or glide on skis. For long trips there are snowmobiles, or you can fly over it all in a helicopter. I wrote letters asking for snowshoes and skis."
        });
        showToast('❄️ Kelo-1 asked for snow gear');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isBusy = false;
        state.isBrowsing = false;
      }
    }

// The land past the town takes its snow from the ground's shader (js/realism.js keloSnow): it comes and goes over some
// seconds, and lies at once when the game starts in winter
const SEASON_SNOW_S = 8;
let seasonSnowSeen = false;
function seasonSnowStep(dt) {
      if (typeof SEASON_SNOW === 'undefined') return;
      const want = currentSeason() === 'Winter' ? 1 : 0, d = want - SEASON_SNOW.value;
      if (!seasonSnowSeen) { seasonSnowSeen = true; SEASON_SNOW.value = want; return; }
      if (d) SEASON_SNOW.value = Math.max(0, Math.min(1, SEASON_SNOW.value + Math.sign(d) * Math.min(Math.abs(d), dt / SEASON_SNOW_S)));
    }

// --- How the valley looks in each season ---------------------------------------------------------
function applySeasonLook(season = currentSeason()) {
      if (!scene || !terrainGroundMesh) return;
      const geo = terrainGroundMesh.geometry, pos = geo.attributes.position, col = geo.attributes.color, nrm = geo.attributes.normal;
      if (!terrainBaseColors) terrainBaseColors = Float32Array.from(col.array);
      const line = SNOW_LINE[season];
      const c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        // Leave dug holes and the paved yard and helipad as they are (the balloon field is just grass)
        const paved = snowPavedAt(x, z);
        if ((typeof groundDugAt === 'function' && groundDugAt(x, z) > 0.05) || (typeof dirtPileRaiseAt === 'function' && dirtPileRaiseAt(x, z) > 0.03) || paved) continue;
        c.setRGB(terrainBaseColors[i * 3], terrainBaseColors[i * 3 + 1], terrainBaseColors[i * 3 + 2]);
        const lies = y > line ? siteSnowHolds(x, z) : 0;   // (none on the beach, thinning out toward it)
        if (lies > 0 && !snowUnderRoof({ x, z })) {
          // A soft edge where the snow thins out; cliff faces keep only a dusting and read as rock
          const holds = nrm && typeof snowHoldsOn === 'function' ? 0.18 + 0.82 * snowHoldsOn(nrm.getY(i)) : 1;
          c.lerp(SNOW_COLOR, Math.min(1, (y - line) / 0.6 + 0.35) * holds * lies);
        } else if (season === 'Spring') c.lerp(new THREE.Color(0x5f8a2e), 0.25);
        else if (season === 'Autumn' && c.g > c.r) c.lerp(new THREE.Color(0x8e8442), 0.35);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
      // Leaves and needles
      scene.traverse(o => {
        const m = o.material;
        if (!m || !m.userData || !m.userData.seasonal) return;
        if (!m.userData.baseColor) m.userData.baseColor = m.color.getHex();
        const base = new THREE.Color(m.userData.baseColor);
        if (m.userData.seasonal === 'needle') m.color.copy(season === 'Winter' ? base.lerp(SNOW_COLOR, 0.45) : base);
        else if (m.userData.autumn) {
          // The realistic trees (js/realism.js): each turns its own shade in autumn and drops its leaves for winter
          m.visible = season !== 'Winter';
          m.color.copy(season === 'Autumn' ? base.lerp(new THREE.Color(m.userData.autumn), 0.8) : season === 'Spring' ? base.lerp(new THREE.Color(0x7fa83f), 0.35) : base);
        } else m.color.copy(SEASON_LEAF[season] ? base.lerp(new THREE.Color(SEASON_LEAF[season]), season === 'Winter' ? 0.7 : 0.55) : base);
      });
      // Snow falls in winter
      if (snowfall) snowfall.visible = season === 'Winter';
      seasonApplied = season;
    }

const snowDry = { at: { value: new THREE.Vector3() }, size: { value: new THREE.Vector3() } };   // a roof's middle at the ground, half its width, its ridge's height, half its length (js/farminside.js; 0: none)
function buildSnowfall() {
      const count = 1400;
      const pts = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pts[i * 3] = (Math.random() - 0.5) * 60;
        pts[i * 3 + 1] = Math.random() * 25;
        pts[i * 3 + 2] = (Math.random() - 0.5) * 60;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const matOpts = { color: 0xffffff, size: 0.14, transparent: true, opacity: 0.85, depthWrite: false };
      if (typeof roundPointTexture === 'function') matOpts.map = roundPointTexture();
      const mat = new THREE.PointsMaterial(matOpts);
      // (none under the big barn's roof: the flakes fall round the camera, wherever it is)
      mat.onBeforeCompile = sh => {
        sh.uniforms.dryAt = snowDry.at; sh.uniforms.drySize = snowDry.size;
        sh.vertexShader = 'uniform vec3 dryAt;\nuniform vec3 drySize;\n' + sh.vertexShader.replace(/}\s*$/, 'vec3 dw = abs((modelMatrix * vec4(position, 1.0)).xyz - dryAt), dq = dw / max(drySize, vec3(0.001));\nif (drySize.x > 0.0 && dq.x < 1.0 && dq.z < 1.0 && (modelMatrix * vec4(position, 1.0)).y - dryAt.y < drySize.y * min(1.0 - 0.13 * dq.x * 2.0, 1.52 - dq.x)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }\n}');
      };
      snowfall = new THREE.Points(geo, mat);
      snowfall.frustumCulled = false;
      snowfall.visible = false;
      scene.add(snowfall);
    }

// Every frame: flakes drift down around wherever the camera is looking
let snowfallLastT = null;
function updateSnowfall(t) {
      // Real seconds since the last frame: 2.7 units a second down, at any frame rate
      const dt = snowfallLastT === null ? 1 / 60 : Math.max(0, Math.min(0.1, t - snowfallLastT));
      snowfallLastT = t;
      if (!snowfall || !snowfall.visible) return;
      const fall = 0.045 * 60 * dt, sway = 0.004 * 60 * dt;
      const c = controls ? controls.target : { x: 0, y: 0, z: 0 };
      snowfall.position.set(c.x, c.y - 3, c.z);
      const p = snowfall.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) - fall;
        if (y < 0) y += 25;
        p.setY(i, y);
        p.setX(i, p.getX(i) + Math.sin(t + i) * sway);
      }
      p.needsUpdate = true;
    }

function seasonSummaryForAI() {
      const s = currentSeason();
      const gear = snowGear();
      if (s === 'Winter') return `winter: snow covers the whole valley${state.knowsSnow ? (gear ? `, and you have ${gear}` : ', and you sink in it without snowshoes or skis') : ''}`;
      return `${s.toLowerCase()}: snow only high on the mountain`;
    }

window.addEventListener('DOMContentLoaded', () => {
  // After the yard, pit and dig holes have coloured the ground
  setTimeout(() => {
    buildSnowfall();
    applySeasonLook();
    let was = performance.now();
    const frame = now => { const dt = Math.max(0, Math.min(0.1, (now - was) / 1000)); updateSnowfall(now / 1000); seasonSnowStep(dt); snowStepFrame(dt); was = now; };
    if (typeof keloEveryFrame === 'function') keloEveryFrame(frame);
    else (function loop(now) { frame(now); requestAnimationFrame(loop); })(performance.now());
    const seasonTick = () => {
      if (currentSeason() !== seasonApplied) applySeasonLook();
      checkSnowStuck();
    };
    if (typeof perfEvery === 'function') perfEvery(2000, seasonTick);
    else setInterval(seasonTick, 2000);
  }, 400);
});
