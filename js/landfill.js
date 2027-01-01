// Kelo-bot-1 — js/landfill.js
// Loaded after vehicles.js. Kelo-1 can make new land: instead of the Disposal Pit, he tips the dirt
// he digs into the lake off the beach. Dumped dirt settles on the lake bed as a mound with slopes at
// the angle loose soil rests at. It stays under water until enough has gone in to reach above the
// surface, so deep water takes many more truckloads than shallow water. Once a patch breaks the
// surface it is solid ground he can walk and drive on, and the next patch starts further out.

const FILL_RADIUS = 2.0;
const LAND_TOP = WATER_LEVEL + 0.3;        // finished land stands this high
const FILL_SLOPE = 1.0; // packed fill under water holds a 45° bank
const bedGrids = new Map(); // fill id -> sampled lake bed around it (sampled once)
const fillLevelCache = new Map();          // fill id + volume -> the height its top has reached

function activeLandFill() {
      const f = state.landFills.find(f => !f.done) || null;
      // (one begun where the new shore lies now, 2026-12-22: its dirt goes on in front of the beach there)
      if (f && f.z < siteShoreZ(f.x) + 1) { f.z = Math.round(siteLakeZ(f.x, 10.6) * 10) / 10; f.needed = 0; bedGrids.delete(f.id); }
      return f;
    }

// Where the dump truck stands to tip into a fill: on the shore, 3.2 u short of the patch's near edge
function landFillTipSpot(f) {
      return { x: f.x - 1.0, z: f.z - f.r - 3.2 };
    }
// The truck's heading there (its rotY) with the tailgate toward the fill (js/disposal.js tipDirtIntoPit's convention)
function landFillTipRotY(f, at) {
      return Math.atan2(f.z - at.z, -(f.x - at.x));
    }
// No vehicles in the home town (GEMINI.md 3, js/roads.js inTownNoVehicles): a fill whose tipping spot is in the
// town can't be reached by the truck (the route planner refuses the goal: 'The way is blocked'). 2.5 u of pad: half
// the dump truck's width (2.5 m) and a little more, so the whole truck stands outside.
function landFillTipInTown(f) {
      const t = landFillTipSpot(f);
      return typeof inTownNoVehicles === 'function' && inTownNoVehicles(t.x, t.z, 2.5);
    }
// Lake columns a loaded dump truck reaches from the digs, outside the town (route planner, live 2026-12-15:
// x -38 and 24 have a way to the shore spot and lake water, about 1.3 deep, where the fill goes; x -42 and -50
// had no way through, x 30 and further east have no lake there, ground 0.05 above the water)
const LAND_FILL_COLUMNS = [-38, 24];

// The lake bed, ignoring every fill (sampled straight from the terrain function)
function bedWithoutFills(x, z) {
      const saved = state.landFills;
      state.landFills = [];
      const y = getAnalyticalGroundHeight(x, z);
      state.landFills = saved;
      return y;
    }

// The surface of a fill whose flat top is at height F: flat over the patch, sloping away beyond it
function fillSurface(f, F, x, z) {
      const d = Math.hypot(x - f.x, z - f.z);
      return d <= f.r ? F : F - (d - f.r) * FILL_SLOPE;
    }

// How much dirt it takes for the top to reach height F (summed over a grid of the lake bed)
function bedGrid(f) {
      if (bedGrids.has(f.id)) return bedGrids.get(f.id);
      const pts = [], reach = f.r + 6;
      for (let x = f.x - reach; x <= f.x + reach; x += 0.5) {
        for (let z = f.z - reach; z <= f.z + reach; z += 0.5) pts.push([x, z, bedWithoutFills(x, z)]);
      }
      bedGrids.set(f.id, pts);
      return pts;
    }

function volumeToLevel(f, F) {
      let v = 0;
      for (const [x, z, bed] of bedGrid(f)) {
        const s = fillSurface(f, F, x, z);
        if (s > bed) v += (s - bed) * 0.25;
      }
      return v;
    }

// The height the top of a fill has reached with the dirt dumped so far (cached; bisection on volume)
function fillLevel(f) {
      const key = `${f.id}:${f.volume.toFixed(2)}`;
      if (fillLevelCache.has(key)) return fillLevelCache.get(key);
      let lo = bedWithoutFills(f.x, f.z), hi = LAND_TOP;
      if (volumeToLevel(f, hi) <= f.volume) lo = hi;
      else for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        if (volumeToLevel(f, mid) < f.volume) lo = mid; else hi = mid;
      }
      fillLevelCache.set(key, lo);
      return lo;
    }

// How much the fills raise the ground at a point whose ground (without fills) is `ground`
function landFillRaiseAt(x, z, ground) {
      let raise = 0;
      for (const f of state.landFills) {
        if (!(f.volume > 0) || Math.hypot(x - f.x, z - f.z) > f.r + 6.5) continue;
        const s = fillSurface(f, fillLevel(f), x, z);
        if (s > ground + raise) raise = s - ground;
      }
      return raise;
    }

function totalVolumeNeeded(f) {
      if (!f.needed) f.needed = Math.round(volumeToLevel(f, LAND_TOP) * 10) / 10;
      return f.needed;
    }

// Start a new patch of land: next to the last finished one, or off the beach at x
function startLandFill(x = null, why = '') {
      if (activeLandFill()) return activeLandFill();
      const last = state.landFills[state.landFills.length - 1];
      let fx = x !== null && Number.isFinite(Number(x)) ? Number(x) : last ? last.x : pick(LAND_FILL_COLUMNS);
      // Keep clear of the dock and the swimming beach in front of town
      if (fx > -5 && fx < 10) fx = fx < 2.5 ? -6 : 11;
      fx = Math.round(clampNumber(fx, WORLD_MIN_X + 4, WORLD_MAX_X - 4, -18) * 10) / 10;
      // and off the town's shore, which no truck may drive to: the reachable column nearest to it
      if (landFillTipInTown({ x: fx, z: 10.6, r: FILL_RADIUS })) fx = LAND_FILL_COLUMNS.reduce((a, b) => Math.abs(b - fx) < Math.abs(a - fx) ? b : a);
      const sameColumn = state.landFills.filter(f => f.done && Math.abs(f.x - fx) < 1);
      const fz = Math.max(siteLakeZ(fx, 10.6), ...sameColumn.map(f => f.z + FILL_RADIUS * 1.6));
      const f = { id: 'fill-' + Date.now().toString(36), x: fx, z: Math.round(fz * 10) / 10, r: FILL_RADIUS, volume: 0, done: false, startedAt: Date.now(), why: String(why).slice(0, 160) };
      state.landFills.push(f);
      totalVolumeNeeded(f);
      const depth = WATER_LEVEL - bedWithoutFills(f.x, f.z);
      state.diaryEntries.unshift({
        time: 'Making New Land', location: 'the lake shore', mood: '🏝️ Planning new land',
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, instead of throwing my dirt away I'm going to fill in a patch of the lake and make new land. ${why ? why + ' ' : ''}The water there is about ${depth.toFixed(1)} deep, so it will take roughly ${Math.ceil(f.needed / (4 * PILE_FLUFF))} truckloads before it breaks the surface.`
      });
      savePersistentBrainState();
      return f;
    }

// Drive the loaded truck to the edge of the water, back up, and tip the load in
async function dumpIntoLake(truck, amount) {
      const f = activeLandFill();
      if (!f) return false;
      // (backed up to the water: the drive ends lined up, tailgate to the fill, js/manoeuvre.js; the truck is never
      // spun round where it stands, that was a jump of up to 180 degrees in one frame)
      // (where the whole truck stands on ground it may drive, its tailgate toward the fill: the shore right at the
      // water is too steep for it, live at x 24 'stop-slope' 2.5 u short of the old spot; as at the pit, js/vehicles.js)
      const tkLen = typeof drvSize === 'function' && vehicleMeshes[truck.id] ? drvSize(truck, vehicleMeshes[truck.id]).len : 7;
      const rimR = f.r + tkLen / 2 + 0.4;
      const pose = typeof manOpenPoseNear === 'function' ? manOpenPoseNear(truck, f, rimR, rimR + 5, (x, z) => Math.atan2(x - f.x, z - f.z), truck) : null;
      const at = pose ? { x: pose.x, z: pose.z } : landFillTipSpot(f);
      if ((await driveVehicle(truck, at, 'Driving the dirt down to the lake to make new land', { rotY: pose ? pose.h - Math.PI / 2 : landFillTipRotY(f, at), stayIn: true })) === false) return false;
      const tipped = await workFromSeat(truck, async () => {
        const tMesh = vehicleMeshes[truck.id];
        const bed = tMesh && tMesh.userData.bed;
        const tip = (a) => { if (bed) bed.rotation.z = a; };
        await keloTween(1080, k => tip(k * 0.84));
        const load = truck.load || amount;
        truck.load = 0;
        renderVehicles3D();
        // A splash of dirt into the water, then the bed settles
        if (tMesh) {
          const clump = (typeof truckLoose === 'function' && truckLoose('earth')) || new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 1, flatShading: true }));   // (loose lumps, js/roadworks.js)
          if (typeof finishMaterial === 'function') clump.name !== 'loose load falling' && finishMaterial(clump.material, 'soil');
          if (clump.name !== 'loose load falling') clump.scale.set(1.4, 0.7, 1.0); else { clump.scale.set(1.6, 0.9, 1); clump.rotation.y = tMesh.rotation.y; }
          clump.position.set(tMesh.position.x - Math.cos(tMesh.rotation.y) * 3.6, tMesh.position.y + 1.4, tMesh.position.z + Math.sin(tMesh.rotation.y) * 3.6);
          scene.add(clump);
          // Eases into the water (0.18 of the way every 50 ms, as a curve of time)
          const c0 = clump.position.clone(), c1 = new THREE.Vector3(f.x, WATER_LEVEL - 0.8, f.z);
          await keloTween(750, k => { clump.position.copy(c1).addScaledVector(c0.clone().sub(c1), Math.pow(0.82, k * 15)); });
          scene.remove(clump);
          clump.geometry.dispose();
        }
        f.volume = Math.round((f.volume + load * PILE_FLUFF) * 100) / 100;
        refreshTerrainAround(f.x, f.z, f.r + 7);
        if (typeof refreshTerrainColors === 'function') refreshTerrainColors(f);
        await keloTween(720, k => tip((1 - k) * 0.84));
        return true;
      }, 'Tipping the dirt into the lake');
      if (tipped === false) return false;
      const needed = totalVolumeNeeded(f);
      const pct = Math.min(100, Math.round(f.volume / needed * 100));
      if (f.volume >= needed) {
        f.done = true;
        f.doneAt = Date.now();
        state.moodEmoji = '🏝️';
        state.moodTitle = 'Made new land!';
        state.speechBubble = 'It broke the surface! There is solid ground where the lake used to be. I made land!';
        state.wonderLevel = Math.min(100, state.wonderLevel + 15);
        state.diaryEntries.unshift({
          time: 'Making New Land', location: 'the new land', mood: '🏝️ Made new land',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, after ${(f.loads || 0) + 1} truckloads the dirt finally rose above the water. I can stand where the lake used to be. Next time I'll keep going further out.`
        });
        showToast('🏝️ Kelo-1 made new land in the lake!');
        if (typeof playEmote === 'function') playEmote('cheer');
      } else {
        const truckloads = Math.ceil((needed - f.volume) / (4 * PILE_FLUFF));
        state.speechBubble = `Splash! The dirt sinks under the water. That patch is ${pct}% filled: about ${truckloads} more truckload${truckloads === 1 ? '' : 's'} before it breaks the surface.`;
      }
      f.loads = (f.loads || 0) + 1;
      savePersistentBrainState();
      renderAllUI();
      return true;
    }

// Sand on the new land, darker wet mud where it is still under water
function refreshTerrainColors(f) {
      if (!terrainGroundMesh) return;
      const geo = terrainGroundMesh.geometry, pos = geo.attributes.position, col = geo.attributes.color;
      const sand = new THREE.Color(0xd9b97a), mud = new THREE.Color(0x5b4128);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        if (Math.hypot(x - f.x, z - f.z) > f.r + 7) continue;
        const ground = bedWithoutFills(x, z);
        if (landFillRaiseAt(x, z, ground) <= 0.02) continue;
        const c = (pos.getY(i) > WATER_LEVEL + 0.05 ? sand : mud).clone();
        // Sand isn't one flat colour: drier and wetter patches, darker grains
        if (typeof mottleGround === 'function') mottleGround(c, x, z, 0.07);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }

function landFillSummaryForAI() {
      const f = activeLandFill();
      const done = state.landFills.filter(x => x.done).length;
      if (f) return `filling the lake at x ${f.x}: ${Math.round(f.volume / totalVolumeNeeded(f) * 100)}% of the way to new land${done ? `; ${done} patches already made` : ''}`;
      return done ? `${done} patches of new land made so far` : 'none yet (you could tip your dug dirt into the lake to make land instead of throwing it away)';
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    state.landFills.forEach(f => { refreshTerrainAround(f.x, f.z, f.r + 7); refreshTerrainColors(f); });
  }, 200);
});
