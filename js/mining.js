// Kelo-bot-1 — js/mining.js
// Loaded after hobbies.js. Kelo-1 can dig and mine anywhere on the island and the mountain,
// but only with the right equipment, which he has to ask visitors for:
//   - any digging needs a shovel or a pickaxe
//   - once a hole reaches bedrock he needs a jackhammer to keep going
//   - once the dirt pile gets big he needs a dump truck AND an excavator to haul it away
// Each session deepens a real hole in the terrain and grows the dirt pile beside it.
// Finds are hidden at fixed spots and depths in the mountain, waiting to be discovered.

const MAX_DIG_SITES = 6;
const ROCK_DEPTH = 1.6;        // below this he hits bedrock
const MAX_DEPTH = 6;
const PILE_LIMIT = 6;          // dirt pile size at which he needs a truck and excavator

const TOOL_NEEDS = {
  dig: { re: /^(?!.*(\b(snow|toy|sand|beach)\b|\b(bucket|pail) and\b)).*(shovel|spade|pick ?axe|mattock)/i, ask: 'A sturdy shovel', why: 'I want to dig, but I have nothing to dig with.' },
  rock: { re: /jack ?hammer|rock breaker|demolition hammer/i, ask: 'A jackhammer', why: 'I hit solid rock. My shovel just bounces off it.' },
  truck: { re: /dump ?truck/i, ask: 'A dump truck', why: 'The dirt pile is taller than me. I need something to haul it away.' },
  excavator: { re: /excavator|digger|backhoe/i, ask: 'An excavator', why: 'The pile is too big to move by hand; an excavator could load it.' }
};

// Hidden in the ground, the same every time (seeded), never shown until dug up
const HIDDEN_FINDS = (() => {
  const rng = makeRng('kelo1-mountain-secrets');
  const kinds = [
    ['Amethyst geode', '💜'], ['Quartz crystal cluster', '💎'], ['Gold nugget', '🪙'], ['Ammonite fossil', '🐚'],
    ['Dinosaur rib bone', '🦴'], ['Old miner\'s lantern', '🏮'], ['Meteorite fragment', '☄️'], ['Jade pebble', '🟢'],
    ['Buried time capsule', '📦'], ['Silver coin from 1898', '🥈'], ['Trilobite fossil', '🪲'], ['Garnet vein sample', '🔴'],
    ['Petrified wood', '🪵'], ['Obsidian arrowhead', '🗿']
  ];
  // These five came out under the town, the Workshop's or the Museum's grounds, where digging is refused: the same
  // finds (id and depth), on open ground
  // (the second came out behind the Storehouse, its dirt pile on the gas cylinder's place whichever side it went: BUG-532)
  const moved = { 1: [-32, -37], 2: [-36, -19], 3: [-24, -37], 5: [8, -37], 8: [-40, -36] };
  return kinds.map(([name, emoji], i) => ({
    id: `find-${i}`,
    name,
    emoji,
    x: Math.round((-40 + rng() * 80) * 10) / 10,
    z: Math.round((i < 4 ? -8 - rng() * 8 : -16 - rng() * 22) * 10) / 10, // a few in the foothills, most in the mountain
    depth: Math.round((0.6 + rng() * (i % 3 === 0 ? 4.5 : 2.5)) * 10) / 10
  })).map((f, i) => (moved[i] ? { ...f, x: moved[i][0], z: moved[i][1] } : f));
})();

const dirtPileMeshes = {};

function hasEquipment(kind) {
      // A snapped or bent tool doesn't count (js/materials.js)
      return ownedItemNames().some(n => TOOL_NEEDS[kind].re.test(n) && !(typeof isBrokenItem === 'function' && isBrokenItem(n)));
    }

// Depth of the ground lowered by all dig sites at a point (used by getAnalyticalGroundHeight)
function digDepressionAt(x, z) {
      let total = 0;
      for (const site of state.digSites) {
        if (!site.depth) continue;
        const radius = 1.1 + site.depth * 0.35;
        const d = Math.hypot(x - site.x, z - site.z);
        if (d < radius) total += site.depth * (1 - (d / radius) * (d / radius));
      }
      return total;
    }

function siteNear(x, z) {
      return state.digSites.find(s => Math.hypot(s.x - x, s.z - z) < 2.5) || null;
    }

// The spoil pile sits beside the hole, far enough out that it doesn't slide back in
// (site.pile, when set, is the side chosen so the pile stays off buildings and their grounds)
function pileOffset(site) {
      if (site.pile && Number.isFinite(site.pile.dx)) return { x: site.x + site.pile.dx, z: site.z + site.pile.dz };
      return { x: site.x + 4.2, z: site.z + 0.8 };
    }

// --- Never in or against a building -------------------------------------------------------------
// Pins that are just places (the summit, the cliff, the shore...) may be dug; buildings, their
// grounds (Workshop pad, north wing, hangar, the plant) and the town may not
const DIG_OPEN_PINS = ['mountain_peak', 'east_cliff', 'meadow', 'shoreline'];
const DIG_HOLE_R = 1.6, DIG_PILE_R = 2.6;
// Nor where one of his heavy goods stands, or the next will, and he comes up to it with a truck (js/heavygoods.js, the places are filled
// from one end): his dirt pile lay 1.2 high behind the gas cylinder's place, and it never got home (BUG-532). Only those, not the
// whole row: treasure is buried along it
function digGoodsNear(x, z, r) {
      if (typeof heavyState !== 'function') return false;
      const near = (P, by, w, z0, z1) => { const mine = heavyState().filter(q => q && heavyRow(q) === by).map(q => q.home); return P.some((p, i) => (mine.includes(i) || i === heavyFree(P, 'home', by)) && Math.hypot(Math.max(0, Math.abs(x - p.x) - w), Math.max(p.z + z0 - z, 0, z - p.z - z1)) < r); };
      return near(HEAVY_HOME, 'yard', 0.9, -4.2, 1.6) || near(HEAVY_PALLETS, 'pallets', 1.3, -2, 4.5);
    }
function earthworkBlocked(x, z, r = DIG_HOLE_R, goods = true) {
      if (goods && digGoodsNear(x, z, Math.min(r, DIG_HOLE_R))) return 'the place where my heavy goods stand';
      if (typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function') {
        for (const o of worldObstacles) if (o.hw !== undefined && obstacleProbe(o, x, z).d < r) return o.building && TOWN_LOCATIONS[o.building] ? 'the ' + TOWN_LOCATIONS[o.building].name : 'a building';
      }
      if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, r)) return 'the Workshop';
      if (typeof inTown === 'function' && inTown(x, z)) return 'town';
      const why = typeof offLimits === 'function' ? offLimits(x, z, Math.max(0, r - 1.2)) : null;
      if (why && !DIG_OPEN_PINS.some(k => TOWN_LOCATIONS[k] && TOWN_LOCATIONS[k].name === why) && why !== 'the lake') return why;
      return null;
    }

// On a road, the island's or one he built or is building, or its shoulder? A pile of radius r there lies on it (while his new asphalt cured he dug beside it and
// left the spoil on it, BUG-618)
const DIG_ROAD_EDGE = 0.8;   // units
function digOnRoad(x, z, r) {
      if (typeof keloRoadAt === 'function' && keloRoadAt(x, z, r)) return true;
      return typeof segDist === 'function' && (state.worldEdits || []).some(e => e.type === 'road' && Number.isFinite(e.toX) && segDist(x, z, e) < (e.width || 5.6) / 2 + DIG_ROAD_EDGE + r);
    }
// Which side of the hole the spoil goes: the first side with room for the pile
const PILE_SIDES = [[4.2, 0.8], [-4.2, 0.8], [0.8, 4.2], [0.8, -4.2], [3.2, 3.2], [-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2]];
function pileSideFor(x, z) {
      let onRoad = null;   // (beside something buried close by a road there may be no other: that side then, or it could never be dug up)
      for (const [dx, dz] of PILE_SIDES) {
        if (earthworkBlocked(x + dx, z + dz, DIG_PILE_R) || (typeof pointBlocked === 'function' && pointBlocked(x + dx, z + dz, { x: 999, z: 999 }))) continue;
        if (!digOnRoad(x + dx, z + dz, DIG_PILE_R)) return { dx, dz };
        onRoad = onRoad || { dx, dz };
      }
      return onRoad;
    }
// A side for the pile that is off every road (a place he picks for himself has one)
function pileOffRoad(x, z) { const s = pileSideFor(x, z); return Boolean(s) && !digOnRoad(x + s.dx, z + s.dz, DIG_PILE_R); }

// Old saves: a hole or a pile inside a building's footprint (from before these checks) is put right:
// a hole there is filled back in with its own dirt; a pile there moves to a free side of its hole.
function tidyEarthworksInBuildings() {
      let fixed = 0;
      const before = state.digSites.length;
      // (filled in with its own dirt)
      const fill = site => {
        const p = pileOffset(site);
        if (dirtPileMeshes[site.id]) { scene.remove(dirtPileMeshes[site.id]); delete dirtPileMeshes[site.id]; }
        site.dirt = 0;
        refreshTerrainAround(site.x, site.z, 1.6 + site.depth * 0.45);
        refreshTerrainAround(p.x, p.z, 6);
        fixed++;
      }, back = [];
      state.digSites = state.digSites.filter(site => {
        if (!earthworkBlocked(site.x, site.z, 0.8, false)) return true;   // (a hole among his goods stays his; its pile moves, below)
        fill(site);
        return false;
      });
      state.digSites.forEach(site => {
        const p = pileOffset(site);
        if (!(site.dirt > 0) || !(earthworkBlocked(p.x, p.z, 1.2) || digOnRoad(p.x, p.z, 0))) return;
        const side = pileSideFor(site.x, site.z);
        // (a side on a road again is none for it: put there at every load)
        if (side && !digOnRoad(site.x + side.dx, site.z + side.dz, 0)) site.pile = side;
        else {
          const spot = typeof openGroundNear === 'function' ? openGroundNear(p, DIG_PILE_R, {}) : null;
          // (no room for it anywhere round that hole: from the place of his heavy goods it goes back into the hole, BUG-535. The gas
          // cylinder never got home for it, ten tries)
          if ((!spot || earthworkBlocked(spot.x, spot.z, DIG_PILE_R)) && digGoodsNear(p.x, p.z, 1.2)) { back.push(site); return; }
          if (!spot || earthworkBlocked(spot.x, spot.z, DIG_PILE_R) || digOnRoad(spot.x, spot.z, DIG_PILE_R)) return;
          site.pile = { dx: spot.x - site.x, dz: spot.z - site.z };
        }
        refreshTerrainAround(p.x, p.z, 6);
        updateDirtPile3D(site);
        fixed++;
      });
      if (back.length) { state.digSites = state.digSites.filter(site => !back.includes(site)); back.forEach(fill); }
      if (fixed) {
        state.diaryEntries.unshift({ time: 'Tidying Up', location: 'around my buildings', mood: '🧹 Tidied the dirt', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I tidied the dirt out of my Workshop and away from my buildings: ${before - state.digSites.length ? 'I filled in a hole that had no business inside a building' : ''}${before - state.digSites.length && fixed > before - state.digSites.length ? ' and ' : ''}${fixed > before - state.digSites.length ? 'I shovelled a dirt pile out onto open ground beside its hole' : ''}. Holes and piles belong outside.` });
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
      return fixed;
    }

// Loose dirt heaps up at its angle of repose (about 35°), so the pile's shape follows from how much
// was dug: a cone of height h has radius h / tan 35° and volume about 2.14 h³. Dug soil fluffs up,
// so each unit of site.dirt is about 2.7 cubic units of loose dirt.
const PILE_FLUFF = 2.7;
const REPOSE_SLOPE = Math.tan(35 * Math.PI / 180);

function pileShape(site) {
      const volume = Math.max(0, site.dirt || 0) * PILE_FLUFF;
      const h = Math.cbrt(volume / 2.14);
      return { h, r: h / REPOSE_SLOPE };
    }

// How much the dirt piles raise the ground here (used by getAnalyticalGroundHeight), so a pile
// settles onto slopes, fills dips and grows with every shovelful
function dirtPileRaiseAt(x, z) {
      let total = typeof dirtTipRaiseAt === 'function' ? dirtTipRaiseAt(x, z) : 0;   // (his dirt tip, js/disposal.js)
      for (const site of state.digSites) {
        if (!(site.dirt > 0)) continue;
        const p = pileOffset(site);
        total += pileRaise(pileShape(site), Math.hypot(x - p.x, z - p.z));
      }
      return total;
    }
// The height of a heap of that shape d from its middle: a cone with a softly rounded top and toe
function pileRaise({ h, r }, d) {
      const t = r > 0 ? d / r : 1;
      return t < 1 ? h * (1 - t) * (1 + 0.35 * t) * (t > 0.85 ? (1 - t) / 0.15 * 0.5 + 0.5 : 1) : 0;
    }

// The circles he walks round on foot (js/scene.js digsOnFoot): holes and heaps deeper or higher than a step, each to a little inside its edge.
// The same circle as long as nothing changes, so its cells of the path grid are worked out once
const DIG_STEP = 0.4, DIG_WAY_IN = 0.4, digWayKept = new Map();
function digWayRounds() {
      const out = [], add = (id, x, z, r) => {
        const o = digWayKept.get(id);
        if (o && o.x === x && o.z === z && o.r === r) { out.push(o); return; }
        const n = { x, z, r, dig: true };
        digWayKept.set(id, n); out.push(n);
      };
      for (const s of state.digSites || []) {
        if (s.depth >= DIG_STEP) add('hole ' + s.id, s.x, s.z, 1.1 + s.depth * 0.35 - DIG_WAY_IN);
        if (s.dirt > 0) { const p = pileOffset(s), q = pileShape(s); if (q.h >= DIG_STEP) add('heap ' + s.id, p.x, p.z, q.r - DIG_WAY_IN); }
      }
      if (digWayKept.size > 4 * MAX_DIG_SITES) digWayKept.clear();
      return out;
    }

function updateDirtPile3D(site) {
      if (!scene) return;
      const old = dirtPileMeshes[site.id];
      if (old) {
        scene.remove(old);
        old.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      }
      const p = pileOffset(site);
      // The pile is the ground itself: reshape the terrain around it (wide enough to cover it shrinking too)
      refreshTerrainAround(p.x, p.z, Math.max(4.5, pileShape(site).r + 1));
      if (!(site.dirt > 0)) return;
      const clods = dirtClods3D(p, site.dirt, site.id);
      scene.add(clods);
      dirtPileMeshes[site.id] = clods;
    }
// A few clods and stones resting on the slope of a pile of that much dirt at p
function dirtClods3D(p, dirt, id) {
      const { r } = pileShape({ dirt });
      const clods = new THREE.Group();
      const dirtMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 1, flatShading: true });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a8f9c, roughness: 0.9, flatShading: true });
      // Crumbly soil and real rock (js/materials.js)
      if (typeof finishMaterial === 'function') { finishMaterial(dirtMat, 'soil'); finishMaterial(stoneMat, 'stone'); }
      const rng = makeRng(`${id}-clods`);
      for (let i = 0; i < Math.min(16, 4 + Math.floor(dirt * 2)); i++) {
        const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * r * 0.85;
        const cx = p.x + Math.cos(a) * rr, cz = p.z + Math.sin(a) * rr;
        const clodGeo = new THREE.DodecahedronGeometry(0.07 + rng() * 0.12, 1);
        if (typeof roughenGeometry === 'function') roughenGeometry(clodGeo, 0.22, i + 1);
        const clod = new THREE.Mesh(clodGeo, rng() < 0.3 ? stoneMat : dirtMat);
        clod.position.set(cx, getAnalyticalGroundHeight(cx, cz) + 0.04, cz);
        clod.rotation.set(rng() * 3, rng() * 3, 0);
        clod.castShadow = true;
        clods.add(clod);
      }
      return clods;
    }

// Ask for missing equipment once (no duplicate letters)
function equipmentAsked(kind) {
      const need = TOOL_NEEDS[kind];
      return state.requestsToUser.some(r => !r.fulfilled && need.re.test(r.requestedGear || '')) || state.mailbox.some(m => need.re.test(m.name || ''));
    }
function requestEquipment(kind) {
      const need = TOOL_NEEDS[kind];
      if (!equipmentAsked(kind)) addItemRequest(need.ask, kind === 'dig' || kind === 'rock' ? 'tool' : 'vehicle', need.why, 'Digging');
      return need;
    }

// What is stopping him from digging at this site right now, if anything
function missingEquipmentFor(site) {
      if (!hasEquipment('dig')) return 'dig';
      if (site && site.depth >= ROCK_DEPTH && !hasEquipment('rock')) return 'rock';
      if (site && site.dirt >= PILE_LIMIT) {
        if (!hasEquipment('truck')) return 'truck';
        if (!hasEquipment('excavator')) return 'excavator';
      }
      return null;
    }

function digToolModelName(site) {
      if (site.depth >= ROCK_DEPTH && hasEquipment('rock')) return 'jackhammer';
      return ownedItemNames().find(n => /pick ?axe/i.test(n)) ? 'pickaxe' : 'shovel';
    }

// He goes to an old hole and shovels its pile back in, a layer at a time, until the ground is as it was; then the
// site is off his list. False when he could not get there (the hole stays, and stays on the list).
const DIG_FILL_STEPS = 5;
async function fillDigSite(site) {
      const p = pileOffset(site);
      state.currentLocKey = 'custom';
      state.customPlaceName = 'an old dig site';
      state.microPose = 'normal';
      state.moodEmoji = '⛏️';
      state.moodTitle = 'Going to fill in his oldest hole';
      state.speechBubble = 'I have enough holes open. The oldest one gets filled in before I start another.';
      renderAllUI();
      if (typeof holdJobTool === 'function') await holdJobTool(/shovel|spade|pick ?axe/i, 'normal');
      if (!(await walkThere({ x: site.x - 0.9, z: site.z }, 'my old dig site'))) return false;
      state.botRotY = Math.atan2(p.x - state.botPos.x, p.z - state.botPos.z);
      // (the shovel in his hands as he begins, whatever came between: without it the auger built into his fist turned in the hole)
      if (typeof holdJobTool === 'function') await holdJobTool(/shovel|spade|pick ?axe/i, 'digging');
      state.moodTitle = 'Filling in an old hole';
      state.microPose = 'digging';
      renderAllUI();
      const depth = site.depth, dirt = site.dirt;
      for (let left = DIG_FILL_STEPS - 1; left >= 0; left--) {
        await new Promise(r => setTimeout(r, jobMinutesMs(1)));
        const reach = 1.6 + site.depth * 0.45;
        site.depth = Math.round(depth * left / DIG_FILL_STEPS * 100) / 100;
        site.dirt = Math.round(dirt * left / DIG_FILL_STEPS * 100) / 100;
        refreshTerrainAround(site.x, site.z, reach);
        updateDirtPile3D(site);
        state.botAltitudeY = getIslandGroundHeight(state.botPos.x, state.botPos.z);
        savePersistentBrainState();
      }
      delete dirtPileMeshes[site.id];   // (its last clods went with the last of the dirt, updateDirtPile3D)
      state.digSites = state.digSites.filter(s => s !== site);
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      state.microPose = 'normal';
      savePersistentBrainState();
      return true;
    }

// Kelo-1 goes to a spot and digs. Returns what happened.
let digWorkActive = false;
// opts.asked: a place somebody (or he) just named. Where he may not dig, or his machines would not get to the pile, he says at once why not
// and digs at the nearest place that will do (BUG-503)
// Out of the hole with the tool still in his hands: set down inside it, it lay behind a drop he does not step over, and he never got to it
// again (BUG-529). Straight back from the middle past the hole's edge (as wide as digAt makes it), or slanting where something stands
async function digStepOut(site) {
      const p = state.botPos, out = 1.6 + site.depth * 0.45 + 0.7, a0 = Math.atan2(p.x - site.x, p.z - site.z);
      if (!(typeof jobToolInHand === 'function' && jobToolInHand()) || site.depth < 0.6 || Math.hypot(p.x - site.x, p.z - site.z) >= out - 0.4) return true;
      state.microPose = 'normal';
      for (const turn of [0, 0.8, -0.8, 1.6, -1.6]) {
        const q = { x: site.x + Math.sin(a0 + turn) * out, z: site.z + Math.cos(a0 + turn) * out };
        if (pointBlocked(q.x, q.z, { x: 999, z: 999 }) || getIslandGroundHeight(q.x, q.z) < -0.3) continue;   // (nor into another hole)
        if (await choreGo(q.x, q.z, 0.4, 20000)) { state.targetPos = { x: state.botPos.x, z: state.botPos.z }; return true; }
      }
      return false;
    }
async function digAt(x, z, originLabel = 'Digging', opts = {}) {
      if (state.isBusy || state.isBuilding || state.isPracticing) return 'busy';
      x = Math.round(clampNumber(x, WORLD_MIN_X + 1, WORLD_MAX_X - 1, 0) * 10) / 10;
      z = Math.round(clampNumber(z, WORLD_VALLEY_MIN_Z + 1, 7, -20) * 10) / 10;
      let instead = '';
      if (opts.asked) {
        const why = await digWhyNot(x, z), at = why ? await digInstead(x, z) : null;
        if (state.isBusy || state.isBuilding || state.isPracticing) return 'busy';
        if (at) {
          instead = `Not at (${x}, ${z}): ${why}. I'll dig at (${at.x}, ${at.z}) instead.`;
          state.speechBubble = instead; renderAllUI(); if (typeof showToast === 'function') showToast(`⛏️ ${instead}`);
          x = at.x; z = at.z;
        }
      }
      // Town isn't his to dig up
      if (typeof inTown === 'function' && inTown(x, z)) {
        state.speechBubble = "That's in town. I'll dig somewhere open instead.";
        renderAllUI();
        return 'town';
      }
      // Not inside buildings or on top of other things
      if (typeof pointBlocked === 'function' && pointBlocked(x, z, { x: 999, z: 999 })) {
        state.speechBubble = 'Something is already standing there. I will dig somewhere else.';
        renderAllUI();
        return 'blocked';
      }
      let site = siteNear(x, z);
      // Never in, against or beside a building (its footprint, its grounds, or where the pile would go)
      const nearBuilding = !site && (earthworkBlocked(x, z) || (!pileSideFor(x, z) && 'its walls'));
      if (nearBuilding) {
        state.speechBubble = `That's too close to ${nearBuilding}. I'll dig somewhere open instead.`;
        renderAllUI();
        return 'blocked';
      }

      const missing = missingEquipmentFor(site);
      if (missing) {
        // (asked for already: it comes when it comes, and he thinks no more of it. And no card of it: he does nothing about it now, and it stood over
        // a walk of 300 m to somewhere else, there and back with empty hands, BUG-690)
        const asked = equipmentAsked(missing), need = requestEquipment(missing);
        if (asked && !opts.asked) return 'needs-' + missing;
        state.speechBubble = `${need.why} I wrote a letter asking for ${need.ask.toLowerCase()}.`;
        state.diaryEntries.unshift({
          time: originLabel, location: currentPlaceLabel(), mood: '📝 Waiting for equipment',
          vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
          text: `Dear Diary, ${need.why} So I asked for ${need.ask.toLowerCase()}. Until it arrives, the digging waits.`
        });
        savePersistentBrainState();
        renderAllUI();
        showToast(`✉️ Kelo-1 needs ${need.ask.toLowerCase()} to dig`);
        return 'needs-' + missing;
      }

      // He has to know how a tool works before he picks it up (js/knowhow.js)
      const toolKind = site && site.depth >= ROCK_DEPTH && hasEquipment('rock') ? 'rock' : 'dig';
      const toolName = ownedItemNames().find(n => TOOL_NEEDS[toolKind].re.test(n) && !(typeof isBrokenItem === 'function' && isBrokenItem(n)));
      if (toolName && typeof readyToOperate === 'function' && !readyToOperate(toolName)) return 'learning';

      state.isPracticing = true; // a physical activity: nothing else interrupts it
      digWorkActive = true;
      try {
        // Grab the right tool off the Storehouse shelf first
        if (typeof fetchFromStorehouse === 'function') {
          await fetchFromStorehouse(site && site.depth >= ROCK_DEPTH && hasEquipment('rock') ? TOOL_NEEDS.rock.re : TOOL_NEEDS.dig.re);
        }
        // Room for one more? The oldest hole is filled back in first, with its own dirt
        while (!site && state.digSites.length >= MAX_DIG_SITES) if (!(await fillDigSite(state.digSites[state.digSites.length - 1]))) return 'blocked';
        if (!site) {
          site = { id: 'dig-' + Date.now(), x, z, depth: 0, dirt: 0, finds: [], startedAt: Date.now(), pile: pileSideFor(x, z) || undefined };
          state.digSites.unshift(site);
        }
        const placeLabel = `the dig site (${site.x}, ${site.z})`;
        state.currentLocKey = 'custom';
        state.customPlaceName = placeLabel;
        state.targetPos = { x: site.x - 0.9, z: site.z };
        state.microPose = 'normal';
        state.moodEmoji = '⛏️';
        state.moodTitle = 'Heading out to dig';
        state.speechBubble = `${instead ? instead + ' ' : ''}Grabbing my ${digToolModelName(site)} and heading to ${placeLabel}.`;
        renderAllUI();
        if (!(await walkThere({ x: site.x - 0.9, z: site.z }, 'the dig site')) || Math.hypot(state.botPos.x - (site.x - 0.9), state.botPos.z - site.z) > 1.5) {
          state.moodTitle = 'Could not reach the dig site';
          return 'blocked';
        }

        // Dig: the tool he brought in hand, debris flying, hole deepening in steps
        if (typeof holdJobTool === 'function') await holdJobTool(site.depth >= ROCK_DEPTH && hasEquipment('rock') ? TOOL_NEEDS.rock.re : TOOL_NEEDS.dig.re, 'digging');
        state.botRotY = Math.atan2(site.x - state.botPos.x, site.z - state.botPos.z);
        state.moodTitle = site.depth >= ROCK_DEPTH ? 'Jackhammering through rock' : 'Digging';
        state.microPose = 'digging';
        renderAllUI();

        const machines = hasEquipment('excavator');
        const stepDepth = (site.depth >= ROCK_DEPTH ? 0.12 : 0.2) * (machines ? 1.6 : 1);
        const steps = 5;
        let rockStrike = null;
        for (let i = 0; i < steps && site.depth < MAX_DEPTH; i++) {
          // Five cuts per session. Hard rock takes longer than loose soil.
          const minutes = site.depth >= ROCK_DEPTH ? 3 : 1;
          await new Promise(r => setTimeout(r, jobMinutesMs(minutes)));
          site.depth = Math.round(Math.min(MAX_DEPTH, site.depth + stepDepth) * 100) / 100;
          site.dirt = Math.round((site.dirt + stepDepth * 1.6) * 100) / 100;
          refreshTerrainAround(site.x, site.z, 1.6 + site.depth * 0.45);
          updateDirtPile3D(site);
          // Stand in the hole as it deepens
          state.botAltitudeY = getIslandGroundHeight(state.botPos.x, state.botPos.z);
          if (site.depth >= ROCK_DEPTH && !hasEquipment('rock')) {
            // He forces the tool against the bedrock anyway: a wooden handle can snap (js/materials.js)
            if (typeof forceToolOnRock === 'function') rockStrike = forceToolOnRock(toolName);
            break;
          }
        }

        // Haul the pile away if he has both machines
        // He drives the excavator and the dump truck to the pile, loads the truck and hauls it off
        let hauled = 0;
        if (site.dirt >= PILE_LIMIT * 0.7 && hasEquipment('truck') && hasEquipment('excavator') && typeof haulDirt === 'function') {
          if (typeof setCarriedObject === 'function') setCarriedObject(null);
          hauled = await haulDirt(site);
        }

        await digStepOut(site);

        // Anything buried here at this depth?
        const found = HIDDEN_FINDS.filter(f => !state.foundItems.some(g => g.id === f.id)
          && Math.hypot(f.x - site.x, f.z - site.z) < 3.2 && site.depth >= f.depth);
        found.forEach(f => {
          state.foundItems.unshift({ id: f.id, name: f.name, emoji: f.emoji, at: Date.now(), siteId: site.id, depth: site.depth });
          state.belongings.unshift({ name: f.name, category: 'find', emoji: f.emoji, from: 'a hole he dug' });
          state.unstoredItems.push(f.name);
          site.finds.push(f.id);
        });
        // Small everyday finds keep it rewarding
        const pebble = found.length === 0 && Math.random() < 0.3 ? pick(JUNK_FINDS) : null;
        if (pebble) {
          state.belongings.unshift({ name: pebble, category: 'junk', emoji: '🪨', from: 'a dig' });
          state.unstoredItems.push(pebble);
        }

        site.sessions = (site.sessions || 0) + 1;
        if (typeof bumpLifeStat === 'function') bumpLifeStat('digSessions');
        const layer = site.depth >= ROCK_DEPTH ? 'bedrock' : 'soil';
        let result = `Dug down to ${site.depth.toFixed(1)} m (${layer}). The dirt pile is ${site.dirt.toFixed(1)} high.`;
        if (rockStrike && rockStrike.broken) result += ` ${rockStrike.text}`;
        if (hauled) result += ` The excavator loaded ${hauled.toFixed(1)} into the dump truck and I hauled it off.`;
        if (found.length) result += ` I FOUND ${found.map(f => `${f.emoji} ${f.name}`).join(' and ')}!`;
        else if (pebble) result += ` Only found ${pebble}, but I kept it.`;
        const next = missingEquipmentFor(site);
        if (next) {
          const need = requestEquipment(next);
          result += ` ${need.why} I asked for ${need.ask.toLowerCase()}.`;
        }

        state.moodEmoji = found.length ? found[0].emoji : '⛏️';
        state.moodTitle = found.length ? `Found ${found[0].name}!` : `Digging at ${placeLabel}`.slice(0, 80);
        state.speechBubble = result;
        state.changedLatelySummary = result.slice(0, 200);
        state.wonderLevel = Math.min(100, state.wonderLevel + (found.length ? 15 : 3));
        state.fullness = Math.max(5, state.fullness - 4);
        state.health = Math.max(5, state.health - 3);
        state.diaryEntries.unshift({
          time: originLabel, location: placeLabel, mood: `${state.moodEmoji} ${state.moodTitle}`,
          vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
          text: `Dear Diary, ${result}`
        });
        if (found.length) {
          found.forEach(f => showToast(`${f.emoji} Kelo-1 dug up: ${f.name}!`));
          if (typeof playEmote === 'function') playEmote('celebrate');
          if (Math.random() < 0.7) addConcept(blendNewConcept(found[0].name, pick(state.concepts)?.name || 'the mountain'), `Dug up: ${found[0].name}`);
        }
        savePersistentBrainState();
        renderAllUI();
        if (found.length && typeof putAwayItems === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
        return found.length ? 'found' : 'dug';
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        digWorkActive = false;
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// Where he feels like digging: an existing site, near a hunch, or somewhere new on the mountain
// May he dig here (the same rules as digAt)?
function canDigAt(x, z) {
      if (z > 7 || (typeof inTown === 'function' && inTown(x, z))) return false;
      if (typeof pointBlocked === 'function' && pointBlocked(x, z, { x: 999, z: 999 })) return false;
      return Boolean(siteNear(x, z)) || (!earthworkBlocked(x, z) && Boolean(pileSideFor(x, z)));
    }
// Why he will not dig there, in his words, or null: what stands there, or that neither the excavator nor the truck gets to its pile
async function digWhyNot(x, z) {
      const site = siteNear(x, z), blocked = !site && (typeof inTown === 'function' && inTown(x, z) ? 'town' : earthworkBlocked(x, z) || (!canDigAt(x, z) && 'what stands there'));
      if (blocked) return blocked === 'town' ? 'that is in town' : `that is too close to ${blocked}`;
      if (site && site.dirt < PILE_LIMIT * 0.7) return null;
      return typeof digNoHaul === 'function' ? digNoHaul(x, z, site ? site.pile : pileSideFor(x, z)) : null;
    }
// The nearest place to it that will do
async function digInstead(x, z) {
      const shut = (a, b) => typeof digRigShut === 'function' && digRigShut(a, b);
      const no = [];   // (looked at: nothing within 5 u of one that will not do)
      for (let r = 4; r <= 100; r += 4) for (let k = 0, n = Math.max(8, Math.round(r / 2)); k < n; k++) {
        const a = Math.round((x + Math.cos(k / n * Math.PI * 2) * r) * 10) / 10, b = Math.round((z + Math.sin(k / n * Math.PI * 2) * r) * 10) / 10;
        if (a < WORLD_MIN_X + 6 || a > WORLD_MAX_X - 3 || b < WORLD_VALLEY_MIN_Z + 1 || no.some(q => Math.hypot(q.a - a, q.b - b) < 5) || siteNear(a, b) || !canDigAt(a, b) || shut(a, b)) continue;
        if (!(await digWhyNot(a, b))) return { x: a, z: b };
        if (no.push({ a, b }) >= 20) return null;
      }
      return null;
    }
// The nearest place to dig that still uncovers something buried at f (a hole within 3.2 of it does), or null
function digSpotFor(f) {
      let best = null;
      for (let dx = -3; dx <= 3; dx += 0.5) for (let dz = -3; dz <= 3; dz += 0.5) {
        const d = Math.hypot(dx, dz), x = Math.round((f.x + dx) * 10) / 10, z = Math.round((f.z + dz) * 10) / 10;
        if (d <= 3 && (!best || d < best.d) && canDigAt(x, z)) best = { x, z, d };
      }
      return best;
    }

function chooseDigSpot() {
      // (none whose pile can't be hauled off: no low-loader gets the excavator near it, js/vehicles.js digBringExcavator, BUG-496)
      const shut = (x, z) => typeof digRigShut === 'function' && digRigShut(x, z);
      const unfinished = state.digSites.filter(s => s.depth < MAX_DEPTH && !digGoodsNear(s.x, s.z, DIG_HOLE_R) && !(s.dirt >= PILE_LIMIT && shut(s.x, s.z)));
      if (unfinished.length && Math.random() < 0.6) return pick(unfinished);
      // Somewhere open: off every building, its grounds, and with room for the pile beside it
      // (with LA and his machines: in the field beside the Workshop, the one place they get to, BUG-502. Of the whole valley it was all but never hit)
      let x, z;
      const field = typeof digNoWay === 'function' && digNoWay(0);
      // (forty tries were not always enough, and the last one counted even where he may not dig: now and then the pile lay on his goods' place, BUG-719. None: null, he does not dig now)
      for (let i = 0; i < 400; i++) {
        x = Math.round((field ? randRange(76, WORLD_MAX_X - 3) : randRange(WORLD_MIN_X + 6, WORLD_MAX_X - 6)) * 10) / 10;
        z = Math.round((field ? randRange(WORLD_VALLEY_MIN_Z + 1, TOWN.minZ - 0.5) : randRange(-36, TOWN.minZ - 0.5)) * 10) / 10;
        if (!shut(x, z) && !earthworkBlocked(x, z) && !digOnRoad(x, z, DIG_HOLE_R) && pileOffRoad(x, z) && !(typeof pointBlocked === 'function' && pointBlocked(x, z, { x: 999, z: 999 }))) return { x, z };
      }
      return unfinished.length ? pick(unfinished) : null;
    }

function diggingChance() {
      // He has to discover that digging is a thing first
      if (!state.knowsDigging) return 0;
      // (nor in the dark for want of anything better: he dug three times between nine and half past ten, BUG-749)
      if (typeof worldNow === 'function' && worldNow().isNight) return 0;
      if (!hasEquipment('dig') && equipmentAsked('dig')) return 0;   // (he waits for the shovel he wrote for)
      // More likely once he owns digging tools; occasionally he wants to dig (and will ask) anyway
      return hasEquipment('dig') ? 0.16 : 0.05;
    }

// --- Discovering digging --------------------------------------------------------------------
// Kelo-1 starts out not knowing he can dig. He finds out by noticing something glint in the
// ground while exploring, by reading about mining/gems/fossils, or by being given a shovel.
let glintSprite = null;
let lastGlintCheck = 0;
let glintCooldownUntil = 0;

function discoverDigging(how) {
      if (state.knowsDigging) return;
      state.knowsDigging = true;
      // Mid-job (carrying a sculpture, building) he keeps doing it; the discovery goes in his diary
      if (!(state.isBusy || state.isBuilding || state.isPracticing)) {
        state.moodEmoji = '✨';
        state.moodTitle = 'Discovered something under the ground';
        state.speechBubble = `${how} I think things are buried in this island. I could dig for them!`;
      }
      state.diaryEntries.unshift({
        time: 'A Discovery', location: currentPlaceLabel(), mood: '✨ Things are buried here',
        vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
        text: `Dear Diary, ${how} So the ground isn't just ground; there are things hidden in it. I want to dig. ${hasEquipment('dig') ? 'Good thing I have something to dig with.' : 'I will need something to dig with, so I am writing a letter.'}`
      });
      addConcept({ name: 'Buried Treasure Theory', emoji: '⛏️', definition: 'The island keeps secrets under its surface, and patience with a shovel reveals them.', builtFrom: [how.slice(0, 50)] }, 'Discovered digging');
      queueCuriosity('Geology');
      if (!hasEquipment('dig')) requestEquipment('dig');
      state.wonderLevel = Math.min(100, state.wonderLevel + 10);
      savePersistentBrainState();
      renderAllUI();
      showToast('✨ Kelo-1 discovered that things are buried on the island');
    }

// Article titles or text about mining or the underground can teach him about digging
const DIG_TOPICS = /\b(mining|mine|miner|quarry|excavation|archaeolog|geode|gemstone|gem|fossil|ore|prospect|gold rush|geology|mineral|spelunk|cave|bedrock|tunnel)/i;

function noticeDiggingInReading(hops) {
      if (state.knowsDigging || !Array.isArray(hops)) return;
      const hit = hops.find(h => DIG_TOPICS.test(h.title) || DIG_TOPICS.test(h.extract));
      if (hit) discoverDigging(`I read about ${hit.title} at the NetNode cafe and realised people dig into the ground to find things.`);
    }

function showGlint(find) {
      if (!scene) return;
      if (!glintSprite) {
        const c = document.createElement('canvas');
        c.width = c.height = 64;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.3, 'rgba(255,236,150,0.9)');
        g.addColorStop(1, 'rgba(255,220,100,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(32, 4); ctx.lineTo(32, 60); ctx.moveTo(4, 32); ctx.lineTo(60, 32); ctx.stroke();
        glintSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
        scene.add(glintSprite);
      }
      glintSprite.position.set(find.x, getAnalyticalGroundHeight(find.x, find.z) + 0.35, find.z);
      glintSprite.userData.until = Date.now() + 6000;
      glintSprite.visible = true;
    }

// Checked about once a second: is he near something buried that he hasn't found yet?
function checkForGlints() {
      const now = Date.now();
      if (glintSprite && glintSprite.visible) {
        const left = glintSprite.userData.until - now;
        glintSprite.visible = left > 0;
        const pulse = 0.6 + Math.abs(Math.sin(now / 180)) * 0.7;
        glintSprite.scale.set(pulse, pulse, pulse);
      }
      if (now - lastGlintCheck < 1000 || now < glintCooldownUntil) return;
      lastGlintCheck = now;
      const away = f => Math.hypot(f.x - state.botPos.x, f.z - state.botPos.z);
      const near = HIDDEN_FINDS.filter(f => !state.foundItems.some(g => g.id === f.id) && away(f) < 7).sort((a, b) => away(a) - away(b))[0];
      if (!near || Math.random() > 0.35) return;
      glintCooldownUntil = now + 45000;
      showGlint(near);
      if (!state.knowsDigging) {
        discoverDigging('While I was exploring, something glinted between the rocks and then disappeared.');
      } else if (!state.isBusy && !state.isBuilding && !state.isPracticing && Math.random() < 0.5) {
        const at = digSpotFor(near);   // (the ground right over it may be a road: beside it then)
        if (!at) return;
        state.speechBubble = 'Did something just glint over there? I want to dig and see.';
        renderAllUI();
        doWhenFree(() => digAt(at.x, at.z, 'Saw Something Glint'), { key: `dig:${at.x},${at.z}` });
      }
    }

function renderMiningUI() {
      const el = document.getElementById('digSitesContainer');
      if (!el) return;
      if (!state.knowsDigging) {
        el.innerHTML = '<p class="text-2xs text-slate-500 italic">He hasn\'t discovered that things are buried here yet. Walking about, reading at NetNode, or a shovel might teach him.</p>';
        return;
      }
      const sites = state.digSites.map(s => {
        const missing = missingEquipmentFor(s);
        return `
          <div class="p-2.5 rounded-xl bg-slate-900/90 border border-amber-700/40 text-xs space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-amber-200">⛏️ ${s.z < -14 ? 'Mountain dig' : 'Valley dig'}</span>
              <span class="text-2xs tabular-nums text-slate-400">${escapeHtml(s.sessions || 0)} sessions</span>
            </div>
            <div class="text-2xs tabular-nums text-slate-300">Depth ${escapeHtml(s.depth.toFixed(1))} m (${s.depth >= ROCK_DEPTH ? 'bedrock' : 'soil'}) • Dirt pile ${escapeHtml(s.dirt.toFixed(1))}/${PILE_LIMIT}</div>
            ${missing ? `<div class="text-2xs text-rose-300">Needs ${escapeHtml(TOOL_NEEDS[missing].ask.toLowerCase())} to continue</div>` : ''}
          </div>`;
      }).join('');
      const finds = state.foundItems.filter(f => !f.disposed).map(f => `<span class="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-100 text-2xs">${escapeHtml(f.emoji)} ${escapeHtml(f.name)}</span>`).join('');
      const gear = ['dig', 'rock', 'truck', 'excavator'].map(k => `<span class="px-2 py-0.5 rounded-lg text-2xs tabular-nums ${hasEquipment(k) ? 'bg-emerald-500/15 text-emerald-200' : 'bg-slate-800 text-slate-500'}">${hasEquipment(k) ? '✓' : '✗'} ${escapeHtml(TOOL_NEEDS[k].ask.replace(/^an? (sturdy )?/i, ''))}</span>`).join('');
      el.innerHTML = `
        <div class="flex flex-wrap gap-1">${gear}</div>
        ${sites || '<p class="text-2xs text-slate-500 italic">No digs yet.</p>'}
        <div class="text-2xs font-bold text-amber-300 pt-1">Finds (${state.foundItems.length} of ${HIDDEN_FINDS.length} hidden treasures)</div>
        <div class="flex flex-wrap gap-1">${finds || '<span class="text-2xs text-slate-500 italic">Nothing found yet. Things are buried all over the valley.</span>'}</div>`;
    }

window.addEventListener('DOMContentLoaded', () => {
  // After main.js has loaded his state and built the terrain: restore holes and dirt piles
  const restore = () => {
    const sites = state.digSites.slice();
    let idx = 0;
    const step = () => {
      if (idx < sites.length) {
        const site = sites[idx++];
        refreshTerrainAround(site.x, site.z, 1.6 + site.depth * 0.45);
        updateDirtPile3D(site);
      }
      if (idx < sites.length) setTimeout(step, 0);
      else setTimeout(renderMiningUI, 0);
    };
    step();
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(restore, { timeout: 1000 });
  else setTimeout(restore, 150);
  // Once the Workshop, hangar and plant stand (their footprints are known), old holes and piles
  // inside them are put right
  setTimeout(() => { try { if (tidyEarthworksInBuildings()) renderMiningUI(); } catch (e) { console.warn('tidy digs', e); } }, 2500);
});
