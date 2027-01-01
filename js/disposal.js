// Kelo-bot-1 — js/disposal.js
// Loaded after vehicles.js. The Disposal Pit: a deep hole north of the Town bypass where Kelo-1
// throws whatever he no longer wants, and where the dump truck tips the dirt from his digs.
// Anything that goes in is gone for good: off his shelves, out of his hands, out of the yard.

// (2026-12-15: moved out of town, north of the Town bypass, where the dump truck reaches it without
// entering town; it was at 20, -9, where the bypass now runs)
const DISPOSAL_PIT = { x: 0, z: -35, r: 2.3, depth: 2.6 };
const PIT_EDGE = { x: DISPOSAL_PIT.x - DISPOSAL_PIT.r - 0.9, z: DISPOSAL_PIT.z };
const JUNK_FINDS = ['an oddly round pebble', 'a rusty bolt', 'a smooth river stone', 'a chunk of mica that sparkles', 'an old bottle cap'];

let pitGroup = null;

// How far the pit lowers the ground at a point (used by getAnalyticalGroundHeight): steep walls, flat floor
function pitDepressionAt(x, z) {
      const d = Math.hypot(x - DISPOSAL_PIT.x, z - DISPOSAL_PIT.z);
      if (d >= DISPOSAL_PIT.r) return 0;
      const t = d / DISPOSAL_PIT.r;
      return DISPOSAL_PIT.depth * (1 - Math.pow(t, 4));
    }

function buildDisposalPit3D() {
      if (!scene || pitGroup) return;
      const { x, z, r } = DISPOSAL_PIT;
      refreshTerrainAround(x, z, r + 0.8);
      pitGroup = new THREE.Group();
      // A ring of boulders around the rim
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8b8f98, roughness: 0.95, flatShading: true });
      const stones = 16;
      for (let i = 0; i < stones; i++) {
        const a = (i / stones) * Math.PI * 2;
        const sx = x + Math.cos(a) * (r + 0.25), sz = z + Math.sin(a) * (r + 0.25);
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (i % 3) * 0.06, 0), stoneMat);
        s.position.set(sx, getAnalyticalGroundHeight(sx, sz) + 0.08, sz);
        s.rotation.set(i, i * 1.7, 0);
        s.castShadow = true;
        pitGroup.add(s);
      }
      // A warning sign on a post at the near edge
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
      const sx = x - r - 0.6, sz = z - 1.6;
      const sy = getAnalyticalGroundHeight(sx, sz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), wood);
      post.position.set(sx, sy + 1.2, sz);
      const sign = makeSignMesh('DISPOSAL PIT', { bg: '#facc15', fg: '#1c1917', width: 1.8, height: 0.38 });
      sign.position.set(sx, sy + 2.15, sz + 0.08);
      sign.rotation.y = -0.5;
      pitGroup.add(post, sign);
      scene.add(pitGroup);
      worldObstacles.push({ x, z, r: r + 0.2 });
    }

// --- The dirt tip (BUG-502) ---------------------------------------------------------------------------
// With LA the railway and its stations shut the way round, and a loaded dump truck, 5 u wide, got from the digs in the field beside the
// Workshop to the pit only through the 5.9 u behind it, along its wall, or stuck there. So that field has a tip of its own, in its corner by
// Valley Station and the bridge: a heap of dug earth and a sign, the open side to the field. It is there while LA is, in an old save too.
// spots: the second where one of his builds stands on the first. base: the heap it has from the start; full: the most it grows to, the rest
// he spreads (its toe, 3.7 u off the middle, stays inside r)
const DIRT_TIP = { spots: [[101, -81], [101, -60]], r: 4.2, base: 2.5, full: 14, clear: 9 };
let dirtTipAt = null, dirtTipGroup = null, dirtTipObstacle = null;
function dirtTipDirt() { return Math.min(DIRT_TIP.full, DIRT_TIP.base + (Number(state.dirtTipped) || 0)); }
function dirtTipRaiseAt(x, z) {
      const T = dirtTipAt;
      return !T || Math.abs(x - T.x) > T.r || Math.abs(z - T.z) > T.r ? 0 : pileRaise(pileShape({ dirt: dirtTipDirt() }), Math.hypot(x - T.x, z - T.z));
    }
function dirtTipCovers(x, z, pad = 0) { return Boolean(dirtTipAt) && Math.hypot(x - dirtTipAt.x, z - dirtTipAt.z) < dirtTipAt.r + pad; }
// Where the truck tips a load from a dig: the pit, or with LA, from east of the gap behind the Workshop, the tip
function dirtTipFor(truck) { return dirtTipAt && truck && truck.x > (typeof DIG_GAP !== 'undefined' ? DIG_GAP.x : 50) ? dirtTipAt : null; }
function dirtTipHeap3D() {
      const T = dirtTipAt, G = dirtTipGroup, dirt = dirtTipDirt();
      if (!T || !scene || !G) return;
      for (const old of G.userData.heap || []) { G.remove(old); old.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      G.userData.heap = [dirtTipBody3D(T, dirt), dirtClods3D(T, dirt, 'dirt-tip')];
      G.add(...G.userData.heap);
    }
// Its body: the drawn ground does not reach out there as a dig's pile has it (js/scene.js refreshTerrainAround ends before it), so it is a
// heap of its own, on the same shape he and the wheels stand on, its edge a little way into the ground
let dirtTipMat = null;
function dirtTipBody3D(T, dirt) {
      const S = pileShape({ dirt }), R = 14, N = 40, pos = [], col = [], idx = [], rng = makeRng('dirt-tip-heap'), c = new THREE.Color();
      const put = (d, a, sink) => {
        const x = T.x + Math.cos(a) * d, z = T.z + Math.sin(a) * d;
        pos.push(x, getAnalyticalGroundHeight(x, z) - sink + (d > 0 && !sink ? (rng() - 0.5) * 0.07 : 0), z);
        c.setHex(0x6b4a2e).multiplyScalar(0.82 + rng() * 0.3); col.push(c.r, c.g, c.b);
      };
      put(0, 0, 0);
      for (let r = 1; r <= R; r++) for (let n = 0; n < N; n++) put(S.r * r / R * (r === R ? 1.04 : 1), (n + (r % 2) / 2) / N * Math.PI * 2, r === R ? 0.12 : 0);
      for (let n = 0; n < N; n++) idx.push(0, 1 + (n + 1) % N, 1 + n);
      for (let r = 1; r < R; r++) for (let n = 0; n < N; n++) {
        const i = 1 + (r - 1) * N + n, j = 1 + (r - 1) * N + (n + 1) % N, k = i + N, l = j + N;
        if (r % 2) idx.push(i, j, k, j, l, k); else idx.push(i, l, k, i, j, l);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      if (!dirtTipMat) { dirtTipMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); if (typeof finishMaterial === 'function') finishMaterial(dirtTipMat, 'soil'); }
      const heap = new THREE.Mesh(geo, dirtTipMat);
      heap.castShadow = heap.receiveShadow = true; heap.name = 'dirt tip';
      return heap;
    }
// It comes and goes with the railway (js/railway.js railSync)
function dirtTipSync(on) {
      if (Boolean(dirtTipAt) === Boolean(on)) return;
      if (!on) {
        dirtTipAt = null;
        if (dirtTipGroup) { scene.remove(dirtTipGroup); dirtTipGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); dirtTipGroup = null; }
        const i = worldObstacles.indexOf(dirtTipObstacle); if (i >= 0) worldObstacles.splice(i, 1);
        return;
      }
      const built = (x, z) => (state.projects || []).some(p => p.status === 'built' && Math.hypot(p.x - x, p.z - z) < DIRT_TIP.clear) || (state.worldEdits || []).some(e => e.type !== 'plant' && Number.isFinite(e.x) && Math.hypot(e.x - x, e.z - z) < DIRT_TIP.r + (e.r || 2));
      const spot = DIRT_TIP.spots.find(([x, z]) => !built(x, z));
      if (!spot) return;
      dirtTipAt = { x: spot[0], z: spot[1], r: DIRT_TIP.r, tip: true };
      dirtTipMakeRoom();
      if (!scene) return;
      const { x, z, r } = dirtTipAt;
      dirtTipGroup = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.9 });
      // (the sign behind the heap, by the bridge's wall, readable from the field: nothing where the truck backs up)
      const sx = x + 1, sz = z - r + 0.2, sy = getAnalyticalGroundHeight(sx, sz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6), wood);
      post.position.set(sx, sy + 1.8, sz); post.castShadow = true;
      const sign = makeSignMesh('DIRT TIP', { bg: '#facc15', fg: '#1c1917', width: 1.8, height: 0.45 });
      sign.position.set(sx, sy + 3.3, sz + 0.08);
      dirtTipGroup.add(post, sign);
      scene.add(dirtTipGroup);
      dirtTipHeap3D();
      dirtTipObstacle = { x, z, r };
      worldObstacles.push(dirtTipObstacle);
    }
// What an old save has standing there goes beside it: his vehicles, his flowers and trees; a dig there is filled in
function dirtTipMakeRoom() {
      const T = dirtTipAt, open = q => (typeof openGroundNear === 'function' ? openGroundNear({ x: T.x - 14, z: T.z }, 1.5, {}) : null) || { x: T.x - 14, z: q.z };
      for (const v of state.vehicles || []) {
        if (v.id === state.riding || v.load && v.kind === 'lowloader' || (typeof llRec === 'function' && llRec(v) && llRec(v).onLowloader)) continue;
        const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, half = m && m.isObject3D && typeof drvSize === 'function' ? drvSize(v, m).len / 2 : 4, at = T.r + half + 0.5;
        if (Math.hypot(v.x - T.x, v.z - T.z) >= at) continue;
        const p = typeof manOpenPoseNear === 'function' && m ? manOpenPoseNear(v, T, at + 1, at + 25) : null;
        if (p) Object.assign(v, { x: p.x, z: p.z, rotY: p.h - Math.PI / 2 }); else Object.assign(v, { x: T.x - at - 4 });
      }
      for (const q of [...(state.plantings || []), ...(state.worldEdits || []).filter(e => e.type === 'plant')]) if (dirtTipCovers(q.x, q.z, 1)) { const p = open(q); q.x = p.x; q.z = p.z; }
      if (typeof tidyEarthworksInBuildings === 'function' && (state.digSites || []).some(s => dirtTipCovers(s.x, s.z, 4))) tidyEarthworksInBuildings();
    }

function findOwnedName(name) {
      const want = String(name || '').trim().toLowerCase().replace(/^(an?|the|my)\s+/, '');
      if (!want) return null;
      const names = ownedItemNames();
      return names.find(n => n.toLowerCase() === String(name).trim().toLowerCase())
        || names.find(n => n.toLowerCase().replace(/^(an?|the|my)\s+/, '') === want)
        || null;
    }

// Gone for good: one copy out of every list he keeps things in, its shelf spot and its parking spot
function forgetItem(name) {
      const drop = (arr, match) => {
        const i = arr.findIndex(match);
        if (i >= 0) arr.splice(i, 1);
        return i >= 0;
      };
      drop(state.toolInventory, n => n === name)
        || drop(state.toys, t => t.name === name)
        || drop(state.belongings, b => b.name === name);
      drop(state.unstoredItems, n => n === name);
      drop(state.vehicles, v => v.name === name);
      state.hobbies.forEach(h => { if (h.tool === name) delete h.tool; });
      // Gone from every list on screen too: the opened-gifts log, his finds, and the letters he wrote for it
      // (finds keep their id so he never digs the same one up twice)
      drop(state.giftLog, g => g.name === name);
      const find = state.foundItems.find(f => f.name === name && !f.disposed);
      if (find) find.disposed = true;
      drop(state.requestsToUser, r => r.fulfilled && !r.declined && r.requestedGear === name);
      if (typeof renderStorehouseShelves3D === 'function') renderStorehouseShelves3D();
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
    }

// Something tumbles from (x, y, z) over the rim and down to the bottom, then vanishes.
// Given the item's name, it hits the bottom as what it's made of (js/materials.js) and returns what happened.
async function dropIntoPit(object3d, from, itemName = null) {
      const { x, z, depth } = DISPOSAL_PIT;
      const bottom = getAnalyticalGroundHeight(x, z) - depth + 0.2;
      const tx = x + randRange(-0.6, 0.6), tz = z + randRange(-0.6, 0.6);
      object3d.position.set(from.x, from.y, from.z);
      scene.add(object3d);
      // Anything wider than the pit (a truck, say) is swallowed: it shrinks as it drops into the dark
      const size = new THREE.Vector3();
      new THREE.Box3().setFromObject(object3d).getSize(size);
      const startScale = object3d.scale.x;
      const endScale = startScale * Math.min(1, (DISPOSAL_PIT.r * 1.2) / Math.max(size.x, size.z, 0.01));
      // About a second, drawn every frame (js/scene.js keloTween); it tumbles at the same rate at any fps
      await keloTween(990, (t, dt) => {
        object3d.position.set(from.x + (tx - from.x) * t, from.y + (bottom - from.y) * t + Math.sin(t * Math.PI) * 1.2, from.z + (tz - from.z) * t);
        object3d.scale.setScalar(startScale + (endScale - startScale) * Math.min(1, t * 1.6));
        object3d.rotation.x += 6.4 * dt;
        object3d.rotation.z += 3.6 * dt;
      });
      const impact = itemName && typeof pitImpact === 'function' ? pitImpact(itemName, object3d, from.y - bottom) : null;
      await new Promise(r => setTimeout(r, impact && impact.outcome === 'shatters' ? 1800 : 400));
      scene.remove(object3d);
      object3d.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      return impact;
    }

// A vehicle he no longer wants: he drives it to the edge and it rolls over the rim
async function sinkVehicleIntoPit(v) {
      if ((await driveVehicle(v, { x: PIT_EDGE.x - 3.4, z: PIT_EDGE.z }, `Driving the ${v.name.replace(/^(an?|the)\s+/i, '')} to the Disposal Pit`)) === false) return false;
      // He climbs out and stands well back before giving it a push
      state.targetPos = { x: PIT_EDGE.x - 3.4, z: PIT_EDGE.z + 3.2 };
      await waitForArrival(20000);
      const m = vehicleMeshes[v.id];
      if (m) {
        // (its headlight pool and wake rings are the scene's, not the mesh's: they go now too)
        if (typeof releaseVehicleSceneExtras === 'function') releaseVehicleSceneExtras(m);
        scene.remove(m);
        delete vehicleMeshes[v.id];
        m.rotation.set(0, 0, 0);
        await dropIntoPit(m, { x: m.position.x, y: m.position.y + 0.3, z: m.position.z });
      }
    }

// Kelo-1 decides something has to go. `why` is his own reason, in his words.
async function disposeItem(name, why = '', originLabel = 'Clearing Things Out') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // A sculpture or painting in his Museum is fetched from there first (js/takeout.js)
      if (!findOwnedName(name) && typeof findMuseumPiece === 'function' && findMuseumPiece(name)) return takeOutOfMuseum(name, 'dispose', why, originLabel);
      const item = findOwnedName(name);
      if (!item) return false;
      // (whoever asks: an animal does not go into a pit, BUG-538)
      if (livingAnimal(item)) {
        state.speechBubble = `The ${item.replace(/^(an?|the)\s+/i, '')}? That's a friend, not a thing. I won't throw a living animal away.`;
        renderAllUI();
        return false;
      }
      state.isPracticing = true;
      const plain = item.replace(/^(an?|the)\s+/i, '');
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the Disposal Pit';
        state.microPose = 'normal';
        state.moodEmoji = '🗑️';
        state.moodTitle = `Taking the ${plain} to the Disposal Pit`.slice(0, 80);
        state.speechBubble = why || `I don't need the ${plain} any more.`;
        renderAllUI();
        const vehicle = state.vehicles.find(v => v.name === item);
        let impact = null;
        if (vehicle) {
          if ((await sinkVehicleIntoPit(vehicle)) === false) return false;   // (he could not get to it: it stays)
        } else if (typeof heavyKey === 'function' && heavyKey(item)) {
          // Over 25 kg: on the hand truck or the pallet truck to the edge, and over it from there (js/heavygoods.js)
          state.moodEmoji = '🗑️';
          const H = await heavyBring(item, PIT_EDGE.x, PIT_EDGE.z);
          if (!H) return false;   // (it stays his)
          impact = await dropIntoPit(heavyGiveUp(H), H.group.position.clone());
        } else {
          // Off the shelf if it's put away, otherwise it's already in his hands
          const shelved = typeof storedItems === 'function' && storedItems().some(i => i.name === item);
          if (shelved && typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(item);
          else if (typeof setCarriedObject === 'function') setCarriedObject(buildItemModel3D(item, { label: false }));
          state.moodEmoji = '🗑️';
          state.moodTitle = `Taking the ${plain} to the Disposal Pit`.slice(0, 80);
          renderAllUI();
          await travelTo(PIT_EDGE, `Riding out to the Disposal Pit`);
          if (Math.hypot(state.botPos.x - PIT_EDGE.x, state.botPos.z - PIT_EDGE.z) > 2 && !(await walkThere(PIT_EDGE, 'the Disposal Pit'))) return false;   // (it stays his)
          state.botRotY = Math.atan2(DISPOSAL_PIT.x - state.botPos.x, DISPOSAL_PIT.z - state.botPos.z);
          state.moodTitle = `Throwing the ${plain} into the pit`.slice(0, 80);
          renderAllUI();
          if (typeof setCarriedObject === 'function') setCarriedObject(null);
          const thrown = buildItemModel3D(item, { label: false });
          lifeSize(thrown, 1.4);
          impact = await dropIntoPit(thrown, { x: state.botPos.x + Math.sin(state.botRotY) * 0.6, y: getIslandGroundHeight(state.botPos.x, state.botPos.z) + 1.1, z: state.botPos.z + Math.cos(state.botRotY) * 0.6 }, item);
        }
        forgetItem(item);
        state.disposedItems.unshift({ name: item, at: Date.now(), why: String(why || '').slice(0, 160) });
        const landed = impact && impact.text ? impact.text + ' ' : '';
        state.speechBubble = landed + pick([`Down it goes. Goodbye, ${plain}.`, `The ${plain} is gone for good. That feels lighter.`, `No more ${plain}. There's room for something new.`]);
        state.moodTitle = `Threw away the ${plain}`.slice(0, 80);
        state.changedLatelySummary = `Threw the ${plain} into the Disposal Pit.`;
        state.calmLevel = Math.min(100, state.calmLevel + 5);
        state.diaryEntries.unshift({
          time: originLabel, location: 'the Disposal Pit', mood: `🗑️ Let go of the ${plain}`.slice(0, 80),
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I threw the ${plain} into the Disposal Pit. ${why ? why + ' ' : ''}${landed}Once something goes down there, it never comes back.`
        });
        showToast(`🗑️ Kelo-1 threw away: ${plain}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }

// The dump truck tips its load over the rim: the dirt is gone, the pit stays a pit. Or onto the dirt tip (tip: dirtTipFor), whose heap grows
async function tipDirtIntoPit(truck, tip3 = null) {
      const tMesh = vehicleMeshes[truck.id];
      const bed = tMesh && tMesh.userData.bed;
      // (the drive backed it up to the rim, tailgate to the pit, js/vehicles.js haulDirt; it is not spun round here:
      // that was a jump of up to 180 degrees in one frame)
      const tip = (a) => { if (bed) bed.rotation.z = a; else if (tMesh) tMesh.rotation.z = -a * 0.4; };
      await keloTween(1080, k => tip(k * 0.84));
      const load = truck.load || 0;
      truck.load = 0;
      renderVehicles3D();
      if (tMesh) {
        const clump = (typeof truckLoose === 'function' && truckLoose('earth')) || new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 1, flatShading: true }));   // (loose lumps, js/roadworks.js)
        if (clump.name !== 'loose load falling') clump.scale.set(1.4, 0.7, 1.0); else { clump.scale.set(1.6, 0.9, 1); clump.rotation.y = tMesh.rotation.y; }
        // the tailgate, behind the truck's middle (half its measured length; 3.6 for a truck not yet measured)
        const back = typeof drvSize === 'function' ? drvSize(truck, tMesh).len / 2 : 3.6;
        const from = { x: tMesh.position.x - Math.cos(tMesh.rotation.y) * back, y: tMesh.position.y + 1.4, z: tMesh.position.z + Math.sin(tMesh.rotation.y) * back };
        if (tip3) {
          // (down on the near flank of the heap, and lies there as part of it)
          const d = Math.hypot(tip3.x - from.x, tip3.z - from.z) || 1, k = Math.max(0, d - tip3.r * 0.55) / d, tx = from.x + (tip3.x - from.x) * k, tz = from.z + (tip3.z - from.z) * k, ty = getAnalyticalGroundHeight(tx, tz) + 0.2;
          clump.castShadow = true; scene.add(clump);
          await keloTween(700, t => { clump.position.set(from.x + (tx - from.x) * t, from.y + (ty - from.y) * t * t, from.z + (tz - from.z) * t); clump.rotation.z = t * 1.4; });
          scene.remove(clump); clump.geometry.dispose();
          state.dirtTipped = Math.round(((state.dirtTipped || 0) + load) * 10) / 10;
          dirtTipHeap3D();
        } else await dropIntoPit(clump, from);
        await keloTween(720, k => tip((1 - k) * 0.84));
      } else if (tip3) state.dirtTipped = Math.round(((state.dirtTipped || 0) + load) * 10) / 10;
      if (!tip3) state.dirtDisposed = Math.round(((state.dirtDisposed || 0) + load) * 10) / 10;
      return load;
    }

// (the animal itself, "a tank of glowing jellyfish" too; not a hot dog, a dog bed, a bird box or a rubber duck)
function livingAnimal(name) {
      return /\b(goats?|dogs?|cats?|birds?|pigeons?|jellyfish|pets?|pupp(y|ies)|kittens?|chickens?|ducks?|rabbits?|hamsters?|turtles?)( (named|called) .+)?$/i.test(String(name || '').trim())
        && !/\bhot dogs?\b|\b(toy|plush|stuffed|rubber|wooden|clay|paper|origami|robot|inflatable|garden)\b/i.test(name) && typeof itemKindOf === 'function' && (itemKindOf(name) || {}).kind === 'companion';
    }
// Things he'd happily part with: junk from digging, and second copies of the same thing
function unwantedItem() {
      // (a living animal is nobody's spare copy: a second friendly goat went into the pit, BUG-538)
      const names = ownedItemNames().filter(n => !livingAnimal(n));
      const junk = state.belongings.find(b => b.category === 'junk');
      if (junk) return junk.name;
      // (spare cans, packets and boxes of things that get used up, and log stacks for lumber, are kept)
      const dupe = names.find((n, i) => names.indexOf(n) !== i && !vehicleTypeFor(n) && !(typeof isPrinterSupply === 'function' && isPrinterSupply(n))
        && !(typeof isConsumableItem === 'function' && isConsumableItem(n)) && !(typeof isLumberStock === 'function' && isLumberStock(n)));
      return dupe || null;
    }

// An animal he threw in as a spare copy comes back on loading, once: it stands on its shelf again as before (BUG-538). Only those: what went in for
// any other reason, somebody's wish above all, stays gone
const SPARE_WHY = 'I already have one of these.', SPARE_WHYS = /^(I already have one of these|I have more than one|I haven't touched it in \d+ days)\.$/;   // (the last two: js/tidyup.js)
function animalsBackFromPit() {
      const back = (state.disposedItems || []).filter(d => d && SPARE_WHYS.test(d.why) && typeof d.name === 'string' && livingAnimal(d.name));
      if (!back.length) return 0;
      state.disposedItems = state.disposedItems.filter(d => !back.includes(d));
      back.forEach(d => { state.belongings.unshift({ name: d.name, category: 'companion', from: 'the Disposal Pit' }); state.unstoredItems.push(d.name); storePlaceNewCopy(d.name); });
      state.diaryEntries.unshift({ time: 'At home', location: 'his Storehouse', mood: '🐐 Back where it belongs', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, an animal is never a spare. ${back.map(d => d.name).join(' and ')} ${back.length > 1 ? 'are' : 'is'} back with me, and I won't do that again.` });
      savePersistentBrainState();
      return back.length;
    }
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { animalsBackFromPit(); } catch (e) { console.warn('back from the pit', e); } }, 1100));

function disposeUnwanted() {
      const name = unwantedItem();
      if (!name) return false;
      const isJunk = state.belongings.some(b => b.name === name && b.category === 'junk');
      return disposeItem(name, isJunk ? pick(['It was just cluttering up my shelves.', 'I kept it, but I have no use for it.']) : SPARE_WHY);
    }

function disposalChance() {
      if (!unwantedItem()) return 0;
      // A cluttered Storehouse or crowded inventory makes him keener to clear out
      const crowded = (typeof keloInventoryCrowded === 'function' && keloInventoryCrowded())
        || (typeof shelfSlots !== 'undefined' && typeof storedItems === 'function' && storedItems().length > shelfSlots.length * 0.8);
      return crowded ? 0.35 : 0.06;
    }

function disposalSummaryForAI() {
      return state.disposedItems.length ? state.disposedItems.slice(0, 6).map(d => d.name).join(', ') : 'nothing yet';
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(buildDisposalPit3D, 0);
});
