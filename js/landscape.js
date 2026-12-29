// Kelo-bot-1 — js/landscape.js
// Loaded after seasons.js. Kelo-1 shapes the valley himself:
//   - chops trees with an axe (a stump stays, he keeps the firewood)
//   - plants seeds he asked for, which grow into saplings and young trees over his days
//   - lays gravel roads with a shovel and a load of gravel
//   - raises hills with a shovel
// He can undo anything he added (plantings, roads, hills). Buildings, the yard and the pit are off limits.
// Every change is kept in state.worldEdits and rebuilt when the page loads.

const HILL_RADIUS = 2.4, HILL_HEIGHT = 1.0;
const GROW_DAYS = 6; // world days for a seedling to grow to full size
const editMeshes = {};
let landscapeGroup = null;

function hasItem(re) {
      return ownedItemNames().find(n => re.test(n)) || null;
    }

// Hills he has raised lift the ground here (used by getAnalyticalGroundHeight)
function landscapeRaiseAt(x, z) {
      let h = 0;
      for (const e of state.worldEdits) {
        if (e.type !== 'hill') continue;
        const d = Math.hypot(x - e.x, z - e.z);
        if (d < e.r) {
          const t = 1 - (d / e.r) * (d / e.r);
          h += e.h * t * t;
        }
      }
      return h;
    }

// Buildings, the yard, the dock and the pit are never touched
// (path: a footpath may cross the West Meadow's open grass, which is a place on the map but no building)
function offLimits(x, z, pad = 0, path = false) {
      const building = Object.values(TOWN_LOCATIONS).find(l => !(path && l === TOWN_LOCATIONS.meadow) && !String(l.id).startsWith('dyn_') && Math.hypot(x - l.x, z - l.z) < 3.4 + pad);
      if (building) return building.name;
      if (Math.abs(x - STOREHOUSE.x) < STOREHOUSE.w / 2 + 1 + pad && Math.abs(z - STOREHOUSE.z) < STOREHOUSE.d / 2 + 2 + pad) return 'the Storehouse';
      const tb = typeof townBuildingAt === 'function' ? townBuildingAt(x, z, 1 + pad) : null;
      if (tb) return TOWN_LOCATIONS[tb.building] ? TOWN_LOCATIONS[tb.building].name : 'a building';
      if (typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, pad)) return 'the Workshop';
      if (typeof HOUSE !== 'undefined' && Math.abs(x - HOUSE.x) < HOUSE.w / 2 + 1.5 + pad && Math.abs(z - HOUSE.z) < HOUSE.d / 2 + 2.5 + pad) return 'my house';
      if (typeof MUSEUM !== 'undefined' && Math.abs(x - MUSEUM.x) < MUSEUM.w / 2 + 1 + pad && Math.abs(z - MUSEUM.z) < MUSEUM.d / 2 + 2.6 + pad) return 'the Museum';
      if (typeof inTown === 'function' && inTown(x, z)) return 'town';
      if (typeof BALLOON_SLOTS !== 'undefined' && BALLOON_SLOTS.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < PAD_RADIUS + pad)) return 'the balloon field';
      if (typeof inParkingArea === 'function' && inParkingArea(x, z, pad)) return 'the vehicle yard';
      if (Math.hypot(x - DISPOSAL_PIT.x, z - DISPOSAL_PIT.z) < DISPOSAL_PIT.r + 1 + pad) return 'the Disposal Pit';
      if (typeof dirtTipCovers === 'function' && dirtTipCovers(x, z, 1 + pad)) return 'the dirt tip';
      if (z > 9.2) return 'the lake';
      // His roads and paths stay clear (js/roads.js)
      if (typeof keloRoadAt === 'function') { const road = keloRoadAt(x, z, pad); if (road) return road.name; }
      // The runway field and its taxiway are kept for the runway (only a runway job may work on them)
      if (typeof onRunwayReserve === 'function' && onRunwayReserve(x, z, pad) && !runwayJobActive) return 'the runway field';
      // Map 2026 (js/sitedata.js): the railway's reserved corridor is never built on (it must stay free
      // for the LA expansion), and the plants', quarry's, helipad's and balloon field's ground is theirs
      if (typeof onRailCorridor === 'function' && onRailCorridor(x, z, pad)) return 'the reserved strip';   // (no mention of a railway while the LA expansion is off)
      if (typeof onReservedSite === 'function' && onReservedSite(x, z, pad) && !(typeof quarryJobActive !== 'undefined' && quarryJobActive)) return 'a works site';
      return null;
    }
// Set by a runway job (future) while it works the field, so offLimits lets it clear, grade and pave
let runwayJobActive = false;

function newEditId(type) {
      return `${type}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    }

function sayAndLog(title, emoji, speech, diaryText, originLabel) {
      state.moodEmoji = emoji;
      state.moodTitle = title.slice(0, 80);
      state.speechBubble = speech;
      state.changedLatelySummary = title;
      state.diaryEntries.unshift({
        time: originLabel, location: currentPlaceLabel(), mood: `${emoji} ${title}`.slice(0, 80),
        vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
        text: `Dear Diary, ${diaryText}`
      });
      savePersistentBrainState();
      renderAllUI();
    }

// Start a physical job: refuses if he is busy, or if the spot is off limits
function startJob(x, z, path = false) {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const blocked = offLimits(x, z, 0, path);
      if (blocked) {
        state.speechBubble = blocked === 'town' ? "That's in town. Town isn't mine to build in, so I'll find a spot outside it, or on the beach."
          : `That's right next to ${blocked}. I leave buildings and their grounds the way they are.`;
        renderAllUI();
        return false;
      }
      state.isPracticing = true;
      return true;
    }

// --- Meshes for each kind of change ----------------------------------------------------------------
function stumpRadii(e) {
      const S = e && Number.isFinite(e.stumpS) && e.stumpS > 0 ? e.stumpS : 0;
      return S ? [0.08 * S, 0.115 * S] : [0.2, 0.26];
    }
function stumpMesh(e) {
      const g = new THREE.Group();
      // Bark round the sides and growth rings on the cut top (js/materials.js)
      // (as wide as the trunk it was: the Blender broadleaf's trunk has a 0.08-unit radius per unit of the tree's
      // scale at stump height, 0.115 at the flared foot; trees chopped in older saves keep the old 0.2-0.26 stump)
      const [rTop, rBot] = stumpRadii(e);
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 }));
      stump.position.y = 0.15;
      const rings = new THREE.Mesh(new THREE.CircleGeometry(rTop - 0.01, 18), new THREE.MeshStandardMaterial({ color: 0xe0b77a }));
      rings.rotation.x = -Math.PI / 2;
      rings.position.y = 0.301;
      g.add(stump, rings);
      if (typeof finishMaterial === 'function') {
        finishMaterial(stump.material, 'bark');
        finishMaterial(rings.material, 'rings');
        // A few chips of fresh wood from the axe
        const chipMat = finishMaterial(new THREE.MeshStandardMaterial({ color: 0xe8c48c }), 'wood');
        const rng = makeRng(e.id || 'chips');
        const chips = [];
        for (let i = 0; i < 6; i++) {
          const chip = new THREE.Object3D();
          const a = rng() * Math.PI * 2, r = 0.32 + rng() * 0.3;
          chip.position.set(Math.cos(a) * r, 0.01, Math.sin(a) * r);
          chip.rotation.set(0, rng() * 3, (rng() - 0.5) * 0.4);
          chips.push(chip);
        }
        // All six chips in one draw call (js/perf.js)
        g.add(perfInstances(new THREE.BoxGeometry(0.07, 0.012, 0.04), chipMat, chips));
      }
      g.position.set(e.x, getIslandGroundHeight(e.x, e.z), e.z);
      return g;
    }

function plantingMesh(e) {
      const g = new THREE.Group();
      const real = typeof finishMaterial === 'function';
      if (e.kind === 'tree' && typeof buildNaturalLeafyTree === 'function') {
        // The same kind of broadleaf tree as the valley's own (js/realism.js), shaped by its id
        g.add(buildNaturalLeafyTree(makeRng(e.id || 'planted-tree'), 2));
      } else if (e.kind === 'tree') {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 10), new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.9 }));
        trunk.position.y = 0.7;
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x4cc93b, roughness: 0.8 });
        leafMat.userData.seasonal = 'leaf';
        // A lumpy, leafy crown rather than a perfect ball
        const crownGeo = new THREE.SphereGeometry(0.85, 16, 12);
        if (real) roughenGeometry(crownGeo, 0.05, 3);
        const crown = new THREE.Mesh(crownGeo, leafMat);
        crown.position.y = 1.75;
        g.add(trunk, crown);
        [[0.45, 1.5, 0.2, 0.45], [-0.4, 1.6, -0.25, 0.5]].forEach(([x, y, z, r]) => {
          const clump = new THREE.Mesh(crownGeo, leafMat);
          clump.position.set(x, y, z);
          clump.scale.setScalar(r / 0.85);
          g.add(clump);
        });
        if (real) {
          finishMaterial(trunk.material, 'bark');
          finishMaterial(leafMat, 'leaf');
        }
      } else {
        const colors = [0xff5d8f, 0xffd23f, 0xffffff, 0xa78bfa, 0xff8c42];
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f9e44 });
        const heartMat = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.9 });
        if (real) { finishMaterial(stemMat, 'leaf'); finishMaterial(heartMat, 'seed'); }
        // Every stem, bloom, middle and leaf of the clump is drawn together, one draw call each (js/perf.js);
        // the blooms share one material and get their colours per flower
        const bloomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x222222 });
        if (real) finishMaterial(bloomMat, 'petal');
        const stems = [], blooms = [], hearts = [], leaves = [], bloomColors = [];
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4, r = 0.15 + (i % 3) * 0.2;
          const x = Math.cos(a) * r, z = Math.sin(a) * r;
          const stem = new THREE.Object3D();
          stem.position.set(x, 0.17, z);
          // An open flower: a flat ring of petals around a seed-heavy middle
          const bloom = new THREE.Object3D();
          bloom.scale.set(1, 0.35, 1);
          bloom.position.set(x, 0.36, z);
          const heart = new THREE.Object3D();
          heart.position.set(x, 0.375, z);
          const leaf = new THREE.Object3D();
          leaf.scale.set(1, 0.2, 0.4);
          leaf.position.set(x + 0.04, 0.1, z);
          leaf.rotation.z = 0.5;
          stems.push(stem); blooms.push(bloom); hearts.push(heart); leaves.push(leaf);
          bloomColors.push(colors[i % colors.length]);
        }
        g.add(
          perfInstances(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 4), stemMat, stems),
          perfInstances(new THREE.SphereGeometry(0.075, 10, 6), bloomMat, blooms, { colors: bloomColors }),
          perfInstances(new THREE.SphereGeometry(0.025, 6, 4), heartMat, hearts),
          perfInstances(new THREE.SphereGeometry(0.06, 8, 4), stemMat, leaves)
        );
      }
      // A little ring of turned soil around it
      const soil = new THREE.Mesh(new THREE.CircleGeometry(e.kind === 'tree' ? 0.45 : 0.75, 16), new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 1 }));
      if (real) finishMaterial(soil.material, 'soil');
      soil.rotation.x = -Math.PI / 2;
      soil.position.y = 0.02;
      g.add(soil);
      g.position.set(e.x, getIslandGroundHeight(e.x, e.z), e.z);
      g.userData.growing = true;
      return g;
    }

function growthOf(e) {
      // Water, nutrients and care decide it (js/plantcare.js)
      if (typeof plantGrowthOf === 'function') return plantGrowthOf(e);
      // Spring rain gives it a head start on top of its own days (js/weather.js)
      const days = (Date.now() - e.at + (e.rainMs || 0)) / (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000);
      return Math.min(1, 0.15 + days / GROW_DAYS);
    }

function roadMesh(e) {
      const g = new THREE.Group();
      const real = typeof finishMaterial === 'function';
      // Packed gravel (the texture carries the pebbles' colours) edged with rough fieldstones
      // Stages while he works: 'bed' dug-out soil, 'loose' heaped gravel, 'raked' even gravel, then packed.
      // Paved roads: 'hot' fresh dark asphalt, then rolled asphalt with a dashed centre line.
      const stage = e.stage || null;
      const asphalt = e.surface === 'asphalt' || stage === 'hot';
      const gravel = new THREE.MeshStandardMaterial({ color: asphalt ? (stage === 'hot' ? 0x161618 : 0x2a2a2d) : stage === 'bed' ? (real ? 0xffffff : 0x7a4b2a) : real ? 0xffffff : 0xa8a29e, roughness: asphalt ? (stage === 'hot' ? 0.55 : 0.92) : 1 });
      if (real && !asphalt) finishMaterial(gravel, stage === 'bed' ? 'soil' : 'gravel');
      const line = asphalt && stage !== 'hot' ? new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 }) : null;
      const edges = [0x8a8580, 0x78716c, 0x9c9488].map((c, i) => {
        const m = new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
        return real ? finishMaterial(m, 'stone', { seed: i }) : m;
      });
      const stoneGeos = [1, 2, 3].map(k => {
        const geo = new THREE.DodecahedronGeometry(0.1, 0);
        return real ? roughenGeometry(geo, 0.25, k) : geo;
      });
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z);
      const ang = Math.atan2(e.toX - e.x, e.toZ - e.z);
      const lift = stage === 'bed' ? 0.01 : asphalt ? 0.05 : 0.03;
      // The surface is one continuous ribbon that follows the ground (both edges sampled), broken only
      // where the road stops short of a building; the centre line is a dashed ribbon just above it
      const surface = roadRibbon(e, 1.5, d => lift + (stage === 'loose' ? 0.03 + Math.sin(d * 5) * 0.025 : 0), 0.3);
      if (surface) {
        const m = new THREE.Mesh(surface, gravel);
        m.receiveShadow = true;
        g.add(m);
      }
      if (line) {
        const dashes = roadRibbon(e, 0.07, () => lift + 0.012, 0.3, d => Math.floor(d / 0.6) % 2 === 0);
        if (dashes) g.add(new THREE.Mesh(dashes, line));
      }
      // Edge stones (once the road is finished), all of each shape in one draw call (js/perf.js)
      const stones = [[], [], []];
      let n = 0;
      if (!stage) for (let d = 0; d < len; d += 0.6) {
        const x = e.x + Math.sin(ang) * d, z = e.z + Math.cos(ang) * d;
        if (offLimits(x, z, -0.6)) continue;
        [-0.8, 0.8].forEach(side => {
          [-0.2, 0.05, 0.25].forEach(along => {
            n++;
            if ((n * 7) % 5 === 0) return;
            const stone = new THREE.Object3D();
            const s = 0.8 + ((n * 37) % 10) / 20;
            stone.scale.set(s * 1.2, s * 0.75, s);
            const sx = x + Math.cos(ang) * side + Math.sin(ang) * along, sz = z - Math.sin(ang) * side + Math.cos(ang) * along;
            stone.position.set(sx, getIslandGroundHeight(sx, sz) + 0.05, sz);
            stone.rotation.y = ang + n;
            stones[n % 3].push(stone);
          });
        });
      }
      stones.forEach((list, k) => {
        if (list.length) g.add(perfInstances(stoneGeos[k], edges[(k * 5) % 3], list, { castShadow: true }));
      });
      return g;
    }

// A strip `width` wide along a road, its vertices on the ground (plus lift(d)) every `step`, shared
// between neighbouring pieces so the surface is continuous. keep(d) can leave gaps (dashes); the strip
// also breaks where the road stops short of a building. Returns a BufferGeometry, or null.
// How far apart across a road the points of its strip lie, -1 to 1 (at its two edges)
// A graded road has a crown (js/grading.js): more points across so the surface follows it
// (and a wide one bends with the ground: none of its strips over 1.4 units)
function roadRibbonCols(e, width) {
      const across = Math.ceil(width / 1.4);
      return e.grade && across < 5 ? [-1, -0.5, 0, 0.5, 1] : Array.from({ length: Math.min(across, 16) + 1 }, (_, j) => j / Math.min(across, 16) * 2 - 1);
    }
// The height of such a strip as it is drawn, between its points too: paint lies on the asphalt, not on the ground under it (laid on the ground
// the lines were gone wherever the asphalt went straight over a hollow)
function roadRibbonTop(e, width, step) {
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len, cols = roadRibbonCols(e, width), n = Math.floor((len + 1e-6) / step), seen = new Map();
      const at = (i, j) => { const k = i * 64 + j; let y = seen.get(k); if (y === undefined) { const d = Math.min(i * step, len), o = cols[j] * width / 2; seen.set(k, y = getIslandGroundHeight(e.x + dx * d + dz * o, e.z + dz * d - dx * o)); } return y; };
      return (x, z) => {
        const d = Math.max(0, Math.min(n * step, (x - e.x) * dx + (z - e.z) * dz)), sd = Math.max(-1, Math.min(1, ((x - e.x) * dz - (z - e.z) * dx) / (width / 2)));
        const i = Math.max(0, Math.min(n - 1, Math.floor(d / step))); let j = 0; while (j < cols.length - 2 && sd > cols[j + 1]) j++;
        const u = d / step - i, w = (sd - cols[j]) / (cols[j + 1] - cols[j]);
        // (its two triangles, cut from the near right to the far left)
        return u + w <= 1 ? at(i, j) + (at(i + 1, j) - at(i, j)) * u + (at(i, j + 1) - at(i, j)) * w : at(i + 1, j + 1) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - w) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - u);
      };
    }
function roadRibbon(e, width, lift, step = 0.3, keep = null, ground = null) {
      const len = Math.hypot(e.toX - e.x, e.toZ - e.z);
      if (len < 0.05) return null;
      const dx = (e.toX - e.x) / len, dz = (e.toZ - e.z) / len;
      const px = dz, pz = -dx; // across the road
      const cols = roadRibbonCols(e, width);
      const pos = [], uv = [], idx = [];
      let prev = -1;
      for (let d = 0; d <= len + 1e-6; d += step) {
        const dd = Math.min(d, len);
        const cx = e.x + dx * dd, cz = e.z + dz * dd;
        const on = !offLimits(cx, cz, -0.6) && (!keep || keep(dd));
        if (!on) { prev = -1; continue; }
        const base = pos.length / 3;
        cols.forEach(sd => {
          const x = cx + px * sd * width / 2, z = cz + pz * sd * width / 2;
          pos.push(x, (ground ? ground(x, z) : getIslandGroundHeight(x, z)) + lift(dd), z);
          uv.push((sd + 1) / 2, dd / 1.5);
        });
        if (prev >= 0) for (let j = 0; j < cols.length - 1; j++) idx.push(prev + j, prev + j + 1, base + j, prev + j + 1, base + j + 1, base + j);
        prev = base;
      }
      if (!idx.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      // Make sure it faces up
      if (geo.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
      return geo;
    }

function hillMesh() {
      return null; // a hill is the ground itself (landscapeRaiseAt)
    }

function renderEdit(e) {
      if (!landscapeGroup || editMeshes[e.id]) return;
      // (the drawn ground stays under his road, its verges and ditches, from the first shovel on: js/roads.js)
      if (e.type === 'road' && typeof groundStaysUnder === 'function') {
        const bed = roadRibbon(e, e.pro ? (e.width || RW_LANE_UNITS) + 2.8 : 1.8, () => 0.01, 0.5);
        if (bed) { groundStaysUnder(`road:${e.id}:${e.x},${e.z},${e.toX},${e.toZ}`, bed); bed.dispose(); }
      }
      const m = e.type === 'chop' ? stumpMesh(e) : e.type === 'plant' ? plantingMesh(e) : e.type === 'road' ? roadMesh(e) : hillMesh(e);
      if (!m) return;
      if (e.type === 'plant') (typeof plantcareLook === 'function' ? plantcareLook(e, m) : m.scale.setScalar(growthOf(e)));
      landscapeGroup.add(m);
      editMeshes[e.id] = m;
    }

function removeEditMesh(id) {
      const m = editMeshes[id];
      if (!m) return;
      landscapeGroup.remove(m);
      m.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      delete editMeshes[id];
    }

// A chopped tree is gone from the valley (and from the obstacles he walks around)
function removeValleyTree(treeId, x, z) {
      // (by where it stood when he chopped it, if that is known: the seeded trees' order can change when
      // the map's layout does, so an id alone may name a different tree in an older save)
      const at = Number.isFinite(x) && Number.isFinite(z) ? valleyTrees.find(t => !t.removed && Math.hypot(t.x - x, t.z - z) < 0.4) : null;
      const tree = at || (Number.isFinite(x) ? null : valleyTrees.find(t => t.id === treeId));
      if (!tree) return;
      scene.remove(tree.group);
      worldObstacles = worldObstacles.filter(o => o !== tree.obstacle);
      tree.removed = true;
    }

function hillTerrainRefresh(e) {
      if (typeof refreshTerrainAround === 'function') refreshTerrainAround(e.x, e.z, e.r + 0.6);
    }

// --- The jobs -----------------------------------------------------------------------------------
function nearestTree(x, z) {
      // A tree with his treehouse in it is never chopped (js/projects.js)
      return valleyTrees.filter(t => !t.removed && !t.hosting).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] || null;
    }

// --- Firewood from a felled tree, at its real wood volume ----------------------------------------------------
// One "Split firewood" item (FIREWOOD_LOAD_NAME) is one carried load: FIREWOOD_LOAD_M3 of split wood, stacked (an armload a strong
// worker carries, about 45-55 kg of seasoned hardwood). Older saves' "Firewood logs" items are one load each. Split
// firewood is for burning, not for building: it is never sawn into lumber (js/projects.js, js/assembly.js).
// The tree's wood: its stem as a cone-like solid, V = f x (pi/4) x D^2 x H (the standard stem-volume formula with
// a form factor f; Husch, Beers & Kershaw, "Forest Mensuration"), f = 0.45 for a young open-grown broadleaf, plus
// 15% for the limbs thick enough to burn, then x1.45 from solid to stacked (a cord, 128 ft^3 stacked, holds about
// 85-90 ft^3 of solid wood: USDA Forest Service). D (at chest height) grows with the tree: 0.35 m at 8 m tall
// (tools/blender/nature/trees.py). f, the limb share and the load are my estimates, not figures from those sources.
const FIREWOOD_LOAD_M3 = 0.1, FIREWOOD_FORM = 0.45, FIREWOOD_LIMBS = 1.15, FIREWOOD_STACK = 1.45;
function treeWood(heightM) {
      const H = Math.max(0, Number(heightM) || 0), D = 0.35 * H / 8;
      const solid = FIREWOOD_FORM * Math.PI / 4 * D * D * H * FIREWOOD_LIMBS, stacked = solid * FIREWOOD_STACK;
      return { heightM: H, dbhM: D, solidM3: solid, stackedM3: stacked, loads: H > 0 ? Math.max(1, Math.round(stacked / FIREWOOD_LOAD_M3)) : 0 };
    }
// How long it takes: the one table of job times (js/jobtimes.js firewood.fell, firewood.split.load). It had numbers of its own
// here, 20 minutes to fell and 25 a load, and a small tree took him 45 game minutes against 5 at the lathe (BUG-363)
// He works for `ms` with his pose and a tick each step (no bare wait: he is at it the whole time)
async function chopWorkFor(ms, pose, onStep) {
      const end = Date.now() + ms;
      let k = 0;
      handWorkActive++;
      try {
        while (Date.now() < end) {
          state.microPose = pose;
          if (onStep) onStep(k++);
          await new Promise(r => setTimeout(r, Math.min(700, Math.max(0, end - Date.now()))));
        }
      } finally { handWorkActive--; }
    }

// The standing tree's real height (metres) from its model, before it is felled
function treeHeightM(tree) {
      if (!tree || !tree.group) return 0;
      const box = new THREE.Box3().setFromObject(tree.group);
      return Math.max(0, (box.max.y - box.min.y) / (typeof SITE !== 'undefined' && SITE.unitsPerMetre ? SITE.unitsPerMetre : 1.6));
    }
// Wood waiting at a felled tree: { id, treeId, x, z, unsplit, split, heightM, stackedM3, carried } in
// state.firewoodPiles. It is saved after every load, so a reload in the middle of the job keeps the wood where it
// lies and he finishes it later (resumeFirewoodPiles). Older saves have no piles.
const FIREWOOD_LOAD_NAME = 'Split firewood';   // (older saves' "Firewood logs" stay as they are: one load each)
function firewoodPiles() {
      if (typeof state === 'undefined' || !state) return [];
      if (!Array.isArray(state.firewoodPiles)) state.firewoodPiles = [];
      return state.firewoodPiles;
    }
function saveFirewoodPiles() { if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
// Is he really at the spot (the same test waitForArrival uses), still heading for it?
function arrivedAt(spot) {
      if (!spot || !state.targetPos || state.targetPos.x !== spot.x || state.targetPos.z !== spot.z) return false;
      const near = Math.max(0.6, typeof arrivalRadius === 'function' ? arrivalRadius(spot) + 0.15 : 0);
      return Math.hypot(spot.x - state.botPos.x, spot.z - state.botPos.z) < near;
    }
// Walk to a spot, trying again (up to `tries` times) when the walk times out or is turned somewhere else
async function walkTo(spot, tries = 4) {
      for (let k = 0; k < tries; k++) {
        state.targetPos = { x: spot.x, z: spot.z };
        if ((await waitForArrival(60000)) !== false && arrivedAt(spot)) return true;
      }
      return false;
    }
// He splits what is left unsplit, then carries the split loads one at a time to the Storehouse door, where each one
// waits to be put away (putAwayItems). A load counts only when he is really at the door with it; one he could not
// get there stays on the pile, in his save, for later.
// One worker per pile: chopTree's own call and the pile tick (resumeFirewoodPiles) must never run the same pile at once,
// or a load is split twice (unsplit below 0, more loads than the tree gave).
const firewoodWorkers = new Set();
async function workFirewoodPile(pile) {
      if (!pile || firewoodWorkers.has(pile.id)) return 0;
      firewoodWorkers.add(pile.id);
      try { return await workFirewoodPileOnce(pile); } finally { firewoodWorkers.delete(pile.id); if (typeof splitDone === 'function') splitDone(); }
    }
async function workFirewoodPileOnce(pile) {
      const S = (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.storehouse) || null;
      if (!pile) return 0;
      let atPile = { x: pile.x - 1.2, z: pile.z };
      if (pile.unsplit > 0 && !(await walkTo(atPile))) return 0;
      if (pile.unsplit > 0 && typeof holdJobTool === 'function' && !(await holdJobTool(/^(?!.*pick ?ax).*(\baxe\b|hatchet)/i, 'normal'))) return 0;   // (with the axe in his hands, or later)
      if (pile.unsplit > 0) { const near = Math.hypot(pile.x - state.botPos.x, pile.z - state.botPos.z) < 1.8; atPile = near ? { ...state.botPos } : chopSpot(pile.x, pile.z); }
      if (pile.unsplit > 0 && !arrivedAt(atPile) && !(await walkTo(atPile))) return 0;
      state.botRotY = Math.atan2(pile.x - state.botPos.x, pile.z - state.botPos.z);
      state.moodTitle = 'Bucking and splitting the wood';
      while (pile.unsplit > 0) {   // (never below 0)
        state.speechBubble = `Splitting load ${pile.split + 1} of ${pile.split + pile.unsplit}...`;
        renderAllUI();
        await chopWorkFor(jobMs('firewood.split.load'), 'digging', k => { if (typeof splitStroke === 'function') splitStroke(k); }); // (js/breakage.js)
        if (pile.unsplit <= 0 || !arrivedAt(atPile)) break;
        pile.unsplit--; pile.split++;
        saveFirewoodPiles();
      }
      state.microPose = 'normal';
      if (!S) return 0;   // nowhere to take it: it stays split on the pile
      let carried = 0;
      while (pile.split > 0) {
        if (!(await walkTo(atPile))) break;
        if (typeof setCarriedObject === 'function' && typeof buildItemModel3D === 'function') setCarriedObject(buildItemModel3D(FIREWOOD_LOAD_NAME, { label: false }), 0, { inHand: true });
        const left = pile.split;
        state.moodTitle = `Carrying firewood (${left} load${left === 1 ? '' : 's'} left)`;
        state.speechBubble = 'Taking a load of firewood to the Storehouse.';
        renderAllUI();
        const there = await walkTo({ x: S.x, z: S.z });
        if (!there) break;   // (still in his hands; it goes back on the pile below)
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.belongings.unshift({ name: FIREWOOD_LOAD_NAME, category: 'material', emoji: '🪵', from: 'a tree I chopped' });
        state.unstoredItems.push(FIREWOOD_LOAD_NAME);
        pile.split--; pile.carried = (pile.carried || 0) + 1; carried++;
        saveFirewoodPiles();
      }
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      if (!pile.unsplit && !pile.split) { state.firewoodPiles = firewoodPiles().filter(p => p !== pile); saveFirewoodPiles(); }
      renderFirewoodPiles();
      return carried;
    }
// A pile of split and unsplit wood lies by each unfinished job's stump
const firewoodPileMeshes = new Map();
function renderFirewoodPiles() {
      if (typeof scene === 'undefined' || !scene || typeof buildItemModel3D !== 'function') return;
      const live = new Set(firewoodPiles().map(p => p.id));
      firewoodPileMeshes.forEach((m, id) => { if (!live.has(id)) { scene.remove(m); firewoodPileMeshes.delete(id); } });
      firewoodPiles().forEach(p => {
        if (firewoodPileMeshes.has(p.id)) return;
        const m = buildItemModel3D(FIREWOOD_LOAD_NAME, { label: false });
        m.position.set(p.x + 1.1, typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(p.x + 1.1, p.z) : 0, p.z + 0.6);
        scene.add(m);
        firewoodPileMeshes.set(p.id, m);
      });
    }
// After a reload (or a job cut short), he goes back for wood left on a pile when he is free
async function resumeFirewoodPiles() {
      const pile = firewoodPiles()[0];
      if (!pile || !startJob(pile.x, pile.z)) return false;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the wood from a tree I felled';
        state.moodEmoji = '🪵';
        const carried = await workFirewoodPile(pile);
        if (carried) sayAndLog('Brought in firewood', '🪵', `${carried} more load${carried === 1 ? '' : 's'} of firewood in from the woodpile.`, `I went back for the wood from a tree I had felled and carried ${carried} load${carried === 1 ? '' : 's'} to the Storehouse.`, 'Shaping the Valley');
        return carried > 0;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }
if (typeof window !== 'undefined') setTimeout(function firewoodPileTick() {
      try {
        renderFirewoodPiles();
        if (firewoodPiles().length && !state.isBusy && !state.isBuilding && !state.isPracticing && !state.isSleeping) resumeFirewoodPiles();
      } catch (e) { /* tried again next time */ }
      setTimeout(firewoodPileTick, 30000);
    }, 5000);   // (the pile shows soon after a load; he goes back for it every 30 s while it is there)

// Which way it falls: of 16 directions, the one that keeps the falling tree (its whole length) farthest from
// buildings, and never back toward where he stands
function fellDirection(tree, lengthU) {
      const bx = state.botPos.x - tree.x, bz = state.botPos.z - tree.z, toBot = Math.atan2(bz, bx);
      const boxes = typeof natureBuildingFootprints === 'function' ? natureBuildingFootprints() : [];
      let best = toBot + Math.PI, bestScore = -Infinity;
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(a - toBot), Math.cos(a - toBot)));
        if (off < Math.PI / 2) continue;   // not toward him, nor across him
        let clear = Infinity;
        for (let f = 0.25; f <= 1.001; f += 0.25) {
          const x = tree.x + Math.cos(a) * lengthU * f, z = tree.z + Math.sin(a) * lengthU * f;
          boxes.forEach(b => { clear = Math.min(clear, b.r !== undefined ? Math.hypot(x - b.x, z - b.z) - b.r : Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(z - b.z) - b.d / 2))); });
        }
        const score = Math.min(clear, 50) + off * 0.01;   // (ties: the most directly away from him)
        if (score > bestScore) { bestScore = score; best = a; }
      }
      return best;
    }

// Beside the trunk or the pile, a quarter turn from the way he comes: seen from behind, he swings the axe across the picture (straight on, his own
// back and the trunk hid it, BUG-689). r: how far off it, in units
function chopSpot(x, z, r = 1.2) {
      const dx = x - state.botPos.x, dz = z - state.botPos.z, L = Math.hypot(dx, dz);
      if (L < r * 1.5) return { x: x - r, z };
      const P = [1, -1].map(s => ({ x: x - s * dz / L * r, z: z + s * dx / L * r }));
      return P.find(p => typeof pointBlocked !== 'function' || !pointBlocked(p.x, p.z, { x: 999, z: 999 })) || { x: x - r, z };
    }

async function chopTree(x = state.botPos.x, z = state.botPos.z, why = '', originLabel = 'Shaping the Valley') {
      const axe = hasItem(/^(?!.*pick ?ax).*(\baxe\b|hatchet)/i);
      if (!axe) {
        addItemRequest('An axe', 'tool', 'I want to clear a tree, and I have nothing to cut it with.', 'Shaping the valley');
        state.speechBubble = 'I would need an axe to cut a tree down. I asked for one.';
        renderAllUI();
        return 'needs-axe';
      }
      if (typeof readyToOperate === 'function' && !readyToOperate(axe)) return 'learning';
      const tree = nearestTree(x, z);
      if (!tree || !startJob(tree.x, tree.z)) return false;
      try {
        if (typeof holdJobTool === 'function' && !(await holdJobTool({ test: n => n === axe }, 'normal'))) {   // (no axe in his hands, no tree felled: BUG-689)
          state.speechBubble = 'I can\'t get at my axe right now. The tree can wait.';
          return false;
        }
        state.currentLocKey = 'custom';
        state.customPlaceName = 'a tree in the valley';
        const stump = chopSpot(tree.x, tree.z);
        state.moodEmoji = '🪓';
        state.moodTitle = 'Walking over to chop a tree';
        renderAllUI();
        if (!(await walkToJobSpot(stump, 60000))) return false;
        state.botRotY = Math.atan2(tree.x - state.botPos.x, tree.z - state.botPos.z);
        state.moodTitle = 'Chopping down a tree';
        state.speechBubble = 'Thunk... thunk... thunk...';
        state.microPose = 'digging';
        renderAllUI();
        // the axe strokes: the tree shudders with each one, for as long as felling it takes
        await chopWorkFor(jobMs('firewood.fell'), 'digging', i => { tree.group.rotation.z = (i % 2 ? 0.03 : -0.03); });
        tree.group.rotation.z = 0;
        if (!atJobSpot(stump)) return false;
        state.microPose = 'normal';
        const wood = treeWood(treeHeightM(tree));
        state.speechBubble = 'Timber!';
        renderAllUI();
        // It topples away from him and from the buildings round it
        const fall = fellDirection(tree, wood.heightM * (typeof SITE !== 'undefined' && SITE.unitsPerMetre ? SITE.unitsPerMetre : 1.6));
        const standQ = tree.group.quaternion.clone(), tipAxis = new THREE.Vector3(Math.sin(fall), 0, -Math.cos(fall)), tipQ = new THREE.Quaternion();
        await keloTween(1020, k => { tipQ.setFromAxisAngle(tipAxis, k * (Math.PI / 2) * k); tree.group.quaternion.copy(tipQ).multiply(standQ); });
        await new Promise(r => setTimeout(r, 600));
        const stumpS = tree.group.scale.x;
        removeValleyTree(tree.id);
        const e = { id: newEditId('chop'), type: 'chop', treeId: tree.id, x: tree.x, z: tree.z, at: Date.now(), why: String(why).slice(0, 160), stumpS };
        state.worldEdits.push(e);
        renderEdit(e);
        // The wood lies on a pile (saved), is bucked and split one load at a time, then carried in load by load
        const pile = { id: e.id, treeId: tree.id, x: tree.x, z: tree.z, unsplit: wood.loads, split: 0, carried: 0, heightM: Math.round(wood.heightM * 10) / 10, stackedM3: Math.round(wood.stackedM3 * 100) / 100 };
        firewoodPiles().push(pile);
        saveFirewoodPiles();
        renderFirewoodPiles();
        state.microPose = 'digging';
        const carried = await workFirewoodPile(pile);
        e.firewood = { heightM: pile.heightM, stackedM3: pile.stackedM3, loads: wood.loads, carried };
        state.fullness = Math.max(5, state.fullness - 4 - carried);
        const left = wood.loads - carried;
        sayAndLog('Chopped down a tree', '🪓', `Down it came: ${wood.loads} load${wood.loads === 1 ? '' : 's'} of firewood${left ? `, ${left} still on the woodpile` : ''}, and the stump can stay as a seat.`,
          `I chopped down a tree with my axe, about ${Math.round(wood.heightM)} m tall. ${why ? why + ' ' : ''}I bucked and split it into about ${pile.stackedM3} m³ of stacked firewood and carried ${carried} load${carried === 1 ? '' : 's'} to the Storehouse${left ? `; ${left} more wait on the woodpile` : ''}. A stump is all that's left there now.`, originLabel);
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

async function plantSeeds(x, z, why = '', originLabel = 'Shaping the Valley') {
      const seeds = hasItem(/^(?!.*bird ?seed).*(seed|sapling|bulb)/i);
      if (!seeds) {
        addItemRequest('A packet of tree seeds', 'material', 'I want to plant something and watch it grow, but I have no seeds.', 'Shaping the valley');
        state.speechBubble = "I'd love to plant something, but I have no seeds. I asked for some.";
        renderAllUI();
        return 'needs-seeds';
      }
      if (typeof groundworkReady === 'function' && !groundworkReady('planting', 'Planting')) return 'getting-ready';
      x = Math.round(clampNumber(x, WORLD_MIN_X + 2, WORLD_MAX_X - 2, state.botPos.x) * 10) / 10;
      z = Math.round(clampNumber(z, WORLD_VALLEY_MIN_Z + 2, 9, state.botPos.z) * 10) / 10;
      if (!startJob(x, z)) return false;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'a patch of open ground';
        const spot = { x: x - 0.9, z };
        state.moodEmoji = '🌱';
        state.moodTitle = `Planting ${seeds.replace(/^(an?|the|some)\s+/i, '')}`.slice(0, 80);
        renderAllUI();
        // Dig the hole with the trowel or shovel, set the seed in, then water it in
        if (typeof holdJobTool === 'function') await holdJobTool(/trowel|shovel|spade/i, 'normal', { also: /watering can/i });
        if (!(await walkToJobSpot(spot, 60000))) return false;
        // (the can came along with it: both down, and the shovel up again)
        if (typeof jobBundleHas === 'function' && jobBundleHas(/watering can/i)) { await jobToolDown(); await holdJobTool(/trowel|shovel|spade/i, 'normal'); if (!(await walkToJobSpot(spot, 60000))) return false; }
        state.microPose = 'digging';
        state.speechBubble = 'A hole about twice as wide as the roots...';
        renderAllUI();
        if (!(await workAtPoint(spot, 3))) return false;
        if (typeof holdJobTool === 'function' && hasItem(/watering can|garden hose|\bhose\b/i)) {
          await holdJobTool(/watering can|garden hose|\bhose\b/i, 'normal');
          state.speechBubble = 'And a good long drink to settle it in.';
          renderAllUI();
          if (typeof waterInPlanting === 'function' && (await waterInPlanting(x, z)) === false) return false;
        }
        if (!atJobSpot(spot) || !useUpItem(seeds, 1, { why: 'planting' }).used) return false;
        const kind = /flower|bulb|wildflower|sunflower|tulip|daisy/i.test(seeds) ? 'flowers' : 'tree';
        const e = { id: newEditId('plant'), type: 'plant', kind, seed: seeds, x, z, at: Date.now(), why: String(why).slice(0, 160) };
        state.worldEdits.push(e);
        renderEdit(e);
        if (typeof seasonApplied !== 'undefined') seasonApplied = null; // let the new leaves match the season
        sayAndLog(`Planted ${kind === 'tree' ? 'a tree' : 'flowers'}`, '🌱', kind === 'tree' ? "A seedling! In a few days it'll be a young tree." : 'Flowers, right here. They should be up in no time.',
          `I planted the ${seeds.replace(/^(an?|the|some)\s+/i, '')} in the valley, then watered it in. ${why ? why + ' ' : ''}I'll watch it grow over the next few days.`, originLabel);
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

async function buildRoad(fromX, fromZ, toX, toZ, why = '', originLabel = 'Shaping the Valley') {
      if (typeof groundworkReady === 'function' && !groundworkReady('road', 'Building a road')) return 'getting-ready';
      const shovel = hasItem(/shovel|spade/i);
      const gravel = hasItem(/gravel|crushed stone|paving|road base/i);
      if (!shovel || !gravel) {
        if (!shovel) addItemRequest('A sturdy shovel', 'tool', 'To build a road I need a shovel to level the ground.', 'Shaping the valley');
        if (!gravel) addItemRequest('A load of gravel', 'material', 'A road needs gravel, or it turns to mud.', 'Shaping the valley');
        state.speechBubble = `To build a road I need ${!shovel ? 'a shovel' : ''}${!shovel && !gravel ? ' and ' : ''}${!gravel ? 'a load of gravel' : ''}. I asked for it.`;
        renderAllUI();
        return 'needs-materials';
      }
      if (typeof readyToOperate === 'function' && !readyToOperate(shovel)) return 'learning';
      const len = Math.hypot(toX - fromX, toZ - fromZ);
      if (len < 2) return false;
      // Long roads are built a stretch at a time
      if (len > 18) { toX = fromX + (toX - fromX) * 18 / len; toZ = fromZ + (toZ - fromZ) * 18 / len; }
      // The whole line must stay out of town, buildings and the lake: it stops short of the first spot that isn't
      const segLen = Math.min(len, 18);
      let clear = segLen, blockedBy = null;
      for (let d = 0.5; d <= segLen; d += 0.5) {
        const b = offLimits(fromX + (toX - fromX) * d / segLen, fromZ + (toZ - fromZ) * d / segLen);
        if (b) { clear = d - 0.5; blockedBy = b; break; }
      }
      if (blockedBy && clear >= 2) { toX = fromX + (toX - fromX) * clear / segLen; toZ = fromZ + (toZ - fromZ) * clear / segLen; }
      else if (blockedBy && !offLimits(fromX, fromZ)) {
        state.speechBubble = blockedBy === 'town' ? "That road would run into town. Town isn't mine to build in, so I'll lay it somewhere else."
          : `That road would run into ${blockedBy}. I'll lay it somewhere else.`;
        renderAllUI();
        return false;
      }
      if (!startJob(fromX, fromZ)) return false;
      let e;
      try {
        // (the shovel and the rake along in one go, laid down beside where the road begins, BUG-134)
        if (typeof fetchFromStorehouse === 'function') {
          const len = Math.hypot(toX - fromX, toZ - fromZ) || 1;
          await jobToolBring(/shovel|spade/i, fromX + (toZ - fromZ) / len * 2.1, fromZ - (toX - fromX) / len * 2.1, /\brake\b|lute/i);
        }
        state.currentLocKey = 'custom';
        state.customPlaceName = 'his new road';
        state.moodEmoji = '🛤️';
        state.moodTitle = 'Laying a gravel road';
        state.speechBubble = 'Level the ground, spread the gravel, tamp it down. One stretch at a time.';
        renderAllUI();
        e = { id: newEditId('road'), type: 'road', surface: 'gravel', x: Math.round(fromX * 10) / 10, z: Math.round(fromZ * 10) / 10, toX: Math.round(toX * 10) / 10, toZ: Math.round(toZ * 10) / 10, at: Date.now(), why: String(why).slice(0, 160) };
        // The real steps, each with its own tool, the road growing behind him as he works along it
        const stages = [
          { minutes: 12, stage: 'bed', tool: /shovel|spade/i, pose: 'digging', say: 'First dig out the roadbed and level it.' },
          { minutes: 8, stage: 'loose', tool: /wheelbarrow/i, pose: 'normal', say: 'Now wheel the gravel in, load by load.' },
          { minutes: 5, stage: 'raked', tool: /\brake\b|lute/i, pose: 'digging', say: 'Rake it out nice and even.' },
          { minutes: 5, stage: null, tool: /plate compactor|compactor|tamper|road roller/i, pose: 'normal', say: 'And pack it down hard so it never ruts.' }
        ];
        const steps = 4;
        for (const st of stages) {
          await jobToolAside(e, st.tool);
          await holdJobTool(st.tool, st.pose);
          const barrow = pushHeld === pushTools.barrow && pushHeld;
          if (barrow) pushHeap('gravel', 1);
          state.moodTitle = `Building a road: ${st.say.replace(/^(First|Now|And) /, '').replace(/\.$/, '')}`.slice(0, 80);
          state.speechBubble = st.say;
          renderAllUI();
          if (!(await pushWalk(e.x, e.z))) return false;
          if (!barrow) pushWork(true);
          const minutes = st.minutes * Math.hypot(e.toX - e.x, e.toZ - e.z) / (6 * steps);
          for (let i = 1; i <= steps; i++) {
            const part = { ...e, id: e.id + '-wip', stage: st.stage, toX: e.x + (e.toX - e.x) * i / steps, toZ: e.z + (e.toZ - e.z) * i / steps };
            const done = { ...e, id: e.id + '-wip0', stage: stages[stages.indexOf(st) - 1] ? stages[stages.indexOf(st) - 1].stage : 'none' };
            const point = { x: part.toX, z: part.toZ };
            if (!(await pushWalk(point.x, point.z))) return false;
            if (barrow) await pushTip(1 - i / steps);
            if (!(await workAtPoint(point, minutes))) return false;
            removeEditMesh(part.id);
            renderEdit(part);
            if (i === 1) { removeEditMesh(done.id); if (done.stage !== 'none') renderEdit(done); }
          }
          if (barrow) await pushAside(e);
          removeEditMesh(e.id + '-wip0');
          removeEditMesh(e.id + '-wip');
          if (st.stage) renderEdit({ ...e, id: e.id + '-wip0', stage: st.stage });
        }
        removeEditMesh(e.id + '-wip0');
        removeEditMesh(e.id + '-wip');
        if (!gravel || !useUpItem(gravel, 1, { why: 'on a road' }).used) return false;
        state.worldEdits.push(e);
        renderEdit(e);
        sayAndLog('Built a gravel road', '🛤️', 'A real road! Now nobody has to walk through the mud here.',
          `I built a gravel road about ${Math.round(Math.hypot(e.toX - e.x, e.toZ - e.z))} steps long, the proper way: dug out the bed, wheeled in the gravel, raked it even and packed it down. ${why ? why + ' ' : ''}It felt good to make something everyone can use.`, originLabel);
        return true;
      } finally {
        if (e) { removeEditMesh(e.id + '-wip'); removeEditMesh(e.id + '-wip0'); }
        state.microPose = 'normal';
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }

async function raiseHill(x, z, why = '', originLabel = 'Shaping the Valley', lower = false) {
      if (typeof groundworkReady === 'function' && !groundworkReady('earthwork', 'Shaping the land')) return 'getting-ready';
      const shovel = hasItem(/shovel|spade/i);
      if (!shovel) {
        addItemRequest('A sturdy shovel', 'tool', `I want to shape the land into a little ${lower ? 'hollow' : 'hill'}.`, 'Shaping the valley');
        return 'needs-shovel';
      }
      if (typeof readyToOperate === 'function' && !readyToOperate(shovel)) return 'learning';
      x = Math.round(clampNumber(x, WORLD_MIN_X + 3, WORLD_MAX_X - 3, state.botPos.x) * 10) / 10;
      z = Math.round(clampNumber(z, WORLD_VALLEY_MIN_Z + 3, 8.5, state.botPos.z) * 10) / 10;
      const full = lower ? -HILL_HEIGHT * 0.7 : HILL_HEIGHT;
      if (offLimits(x, z, HILL_RADIUS) || !startJob(x, z)) {
        if (offLimits(x, z, HILL_RADIUS)) { state.speechBubble = `${lower ? 'A hollow' : 'A hill'} there would spill onto ${offLimits(x, z, HILL_RADIUS)}. I'll leave it.`; renderAllUI(); }
        return false;
      }
      try {
        if (typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(shovel);
        state.currentLocKey = 'custom';
        state.customPlaceName = 'a spot he is reshaping';
        const spot = { x: x - HILL_RADIUS - 0.4, z };
        state.moodEmoji = lower ? '🕳️' : '⛰️';
        state.moodTitle = lower ? 'Digging out a little hollow' : 'Shaping a little hill';
        renderAllUI();
        if (!(await walkToJobSpot(spot, 60000))) return false;
        state.microPose = 'digging';
        const e = { id: newEditId('hill'), type: 'hill', x, z, r: HILL_RADIUS, h: 0, at: Date.now(), why: String(why).slice(0, 160) };
        state.worldEdits.push(e);
        for (let i = 1; i <= 5; i++) {
          // Dig a load, then wheel it to (or away from) the spot
          if (typeof holdJobTool === 'function') await holdJobTool(i % 2 ? /shovel|spade/i : /wheelbarrow/i, i % 2 ? 'digging' : 'normal');
          const barrow = pushHeld === pushTools.barrow && pushHeld;
          if (barrow) pushHeap('soil', 1);
          const point = i % 2 ? spot : { x: spot.x - 1, z: spot.z + 1 };
          const there = i === 1 || await pushWalk(point.x, point.z);
          if (there && barrow) await pushTip(0);
          if (!there || !(await workAtPoint(point, 6))) {
            // Keep earth already moved, but never leave a zero-height edit behind.
            if (!e.h) state.worldEdits = state.worldEdits.filter(w => w !== e);
            return false;
          }
          e.h = Math.round(full * i / 5 * 100) / 100;
          hillTerrainRefresh(e);
        }
        if (lower) sayAndLog('Dug out a little hollow', '🕳️', 'A soft hollow in the ground. It feels sheltered down here.',
          `I dug the ground out into a gentle hollow. ${why ? why + ' ' : ''}If I change my mind I can always fill it back in.`, originLabel);
        else sayAndLog('Raised a little hill', '⛰️', 'A hill of my own. I can see a bit further from the top.',
          `I shovelled the earth into a small hill. ${why ? why + ' ' : ''}If I change my mind I can always flatten it again.`, originLabel);
        return true;
      } finally {
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// Undo something he added: dig up a planting, pick up a road, flatten a hill.
// A chopped tree can't be un-chopped, but he can plant a new one.
async function undoEdit(id, why = '', originLabel = 'Changing His Mind') {
      const e = state.worldEdits.find(w => w.id === id) || (id === 'last' ? [...state.worldEdits].reverse().find(w => w.type !== 'chop' && !w.pro) : null);
      // A proper road (js/roadworks.js) is a job on his agenda: he finishes it or drops it on purpose, never undoes it on a whim
      if (!e || e.type === 'chop' || e.pro) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      state.isPracticing = true;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'something he made';
        const spot = { x: e.x - (e.type === 'hill' ? e.r + 0.4 : 1.0), z: e.z };
        state.moodEmoji = '↩️';
        state.moodTitle = `Undoing his ${e.type === 'plant' ? 'planting' : e.type}`;
        renderAllUI();
        if (!(await walkToJobSpot(spot, 60000))) return false;
        state.microPose = 'digging';
        if (e.type === 'hill') {
          const full = e.h;
          for (let i = 4; i >= 0; i--) {
            if (!(await workAtPoint(spot, 4))) return false;
            e.h = Math.round(full * i / 5 * 100) / 100;
            hillTerrainRefresh(e);
          }
        } else {
          const minutes = e.type === 'road' ? 2 * Math.hypot(e.toX - e.x, e.toZ - e.z) : 3;
          if (!(await workAtPoint(spot, minutes))) return false;
        }
        state.worldEdits = state.worldEdits.filter(w => w !== e);
        removeEditMesh(e.id);
        if (e.type === 'hill') hillTerrainRefresh(e);
        const what = e.type === 'plant' ? (e.kind === 'tree' ? 'the tree I planted' : 'the flowers I planted') : e.type === 'road' ? 'my road' : e.h < 0 ? 'my hollow' : 'my hill';
        sayAndLog(`Took away ${what}`, '↩️', `There. ${what[0].toUpperCase() + what.slice(1)} is gone, and the ground is the way it was.`,
          `I changed my mind and took away ${what}. ${why ? why + ' ' : ''}It's good to know nothing I make has to be forever.`, originLabel);
        return true;
      } finally {
        state.microPose = 'normal';
        state.isPracticing = false;
      }
    }

// Somewhere open anywhere in his world except town and the buildings' grounds: meadows, woods,
// the mountain, the beach, and land he has made. Too-steep slopes are skipped.
function openGroundSpot(pad = 1.5, near = null) {
      for (let i = 0; i < 60; i++) {
        const x = near && i < 30 ? near.x + randRange(-18, 18) : randRange(WORLD_MIN_X + 4, WORLD_MAX_X - 4);
        const z = near && i < 30 ? near.z + randRange(-18, 18) : randRange(WORLD_VALLEY_MIN_Z + 4, 8.8);
        if (x < WORLD_MIN_X + 3 || x > WORLD_MAX_X - 3 || z < WORLD_VALLEY_MIN_Z + 3 || z > 8.8) continue;
        if (offLimits(x, z, pad) || pointBlocked(x, z, { x: 999, z: 999 })) continue;
        if (typeof getAnalyticalGroundHeight === 'function') {
          const slope = Math.abs(getAnalyticalGroundHeight(x + 1, z) - getAnalyticalGroundHeight(x - 1, z)) + Math.abs(getAnalyticalGroundHeight(x, z + 1) - getAnalyticalGroundHeight(x, z - 1));
          if (slope > 1.6) continue;
        }
        return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
      }
      return { x: TOWN.minX - 6, z: 2 };
    }

// --- How he decides to shape things on his own -----------------------------------------------------
function landscapeChance() {
      if (hasItem(/^(?!.*bird ?seed).*(seed|sapling|bulb)/i)) return 0.12;
      if (hasItem(/gravel|crushed stone|paving/i) && hasItem(/shovel|spade/i)) return 0.08;
      if (hasItem(/^(?!.*pick ?ax).*(\baxe\b|hatchet)/i)) return 0.06;
      if (hasItem(/shovel|spade/i)) return 0.06;
      return 0.025;
    }

function shapeTheValleyOnMyOwn() {
      // Anywhere but town: half the time somewhere near where he already is
      const open = () => openGroundSpot(1.5, Math.random() < 0.5 ? state.botPos : null);
      if (hasItem(/^(?!.*bird ?seed).*(seed|sapling|bulb)/i)) { const p = open(); return plantSeeds(p.x, p.z, 'I wanted something living that I put there myself.', 'Felt Like Planting'); }
      // A gravel road he's had a while: he may want it paved, which means learning how and asking for asphalt
      const gravelRoad = state.worldEdits.find(e => e.type === 'road' && !e.pro && e.surface !== 'asphalt');
      if (gravelRoad && typeof paveRoad === 'function' && Math.random() < 0.3) return paveRoad(gravelRoad.id, 'The gravel keeps washing out, and asphalt would last for years.', 'Felt Like Paving');
      if (Math.random() < 0.35 || (hasItem(/gravel|crushed stone|paving/i) && hasItem(/shovel|spade/i))) {
        // The first road runs out west from the edge of town toward the Museum; later ones join places he likes
        if (!state.worldEdits.some(e => e.type === 'road')) return buildRoad(TOWN.minX - 1, -2, MUSEUM_DOOR.x + 6, MUSEUM_DOOR.z + 1, 'My feet keep wearing a muddy track out here.', 'Felt Like Building');
        const a = openGroundSpot(1.0), b = openGroundSpot(1.0, a);
        return buildRoad(a.x, a.z, b.x, b.z, 'I keep walking this way, so I gave it a proper path.', 'Felt Like Building');
      }
      if (hasItem(/^(?!.*pick ?ax).*(\baxe\b|hatchet)/i) && Math.random() < 0.5) { const p = open(); return chopTree(p.x, p.z, 'I wanted to open up a clearing.', 'Felt Like Chopping'); }
      if (Math.random() < 0.3 && state.worldEdits.some(e => e.type !== 'chop')) return undoEdit('last', 'It looked better before.');
      if (hasItem(/shovel|spade/i)) {
        const p = open();
        return Math.random() < 0.35 ? raiseHill(p.x, p.z, 'I wanted a sheltered spot to sit.', 'Felt Like Shaping', true)
          : raiseHill(p.x, p.z, 'I wanted a little lookout.', 'Felt Like Shaping');
      }
      return addItemRequest('A packet of tree seeds', 'material', 'I want to plant a tree of my own somewhere in the valley.', 'Shaping the valley');
    }

// From an AI decision: {"action": "chop"|"plant"|"road"|"hill"|"undo", "x", "z", "toX", "toZ", "id", "why"}
function applyShapeDecision(shape) {
      if (!shape || typeof shape !== 'object') return;
      const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
      const x = n(shape.x, state.botPos.x), z = n(shape.z, state.botPos.z), why = String(shape.why || '').slice(0, 160);
      const run = {
        chop: () => chopTree(x, z, why, 'Decided to Chop'),
        plant: () => plantSeeds(x, z, why, 'Decided to Plant'),
        road: () => buildRoad(x, z, n(shape.toX, x + 8), n(shape.toZ, z), why, 'Decided to Build a Road'),
        pave: () => (typeof paveRoad === 'function' ? paveRoad(String(shape.id || 'any'), why, 'Decided to Pave a Road') : false),
        hill: () => raiseHill(x, z, why, 'Decided to Shape the Land'),
        hollow: () => raiseHill(x, z, why, 'Decided to Shape the Land', true),
        undo: () => undoEdit(String(shape.id || 'last'), why, 'Changed His Mind')
      }[String(shape.action || '').toLowerCase()];
      if (run) doWhenFree(run, { key: `land:${String(shape.action).toLowerCase()}:${shape.id || ''}:${x},${z}` });
    }

function landscapeSummaryForAI() {
      const edits = state.worldEdits.slice(-8).map(e => e.type === 'road' ? `${e.id}: ${e.surface === 'asphalt' ? 'asphalt' : 'gravel'} road (${e.x}, ${e.z}) to (${e.toX}, ${e.toZ})`
        : e.type === 'plant' ? `${e.id}: ${e.kind} planted at (${e.x}, ${e.z})` : e.type === 'hill' ? `${e.id}: ${e.h < 0 ? 'hollow' : 'hill'} at (${e.x}, ${e.z})` : `${e.id}: stump at (${e.x}, ${e.z})`);
      return edits.length ? edits.join('; ') : 'nothing yet';
    }

// --- Brain tab list ----------------------------------------------------------------------------------
function renderLandscapeList() {
      const el = document.getElementById('landscapeListContainer');
      if (!el) return;
      const label = { chop: '🪓 Chopped a tree', plant: '🌱 Planted', road: '🛤️ Built a road', hill: '⛰️ Raised a hill' };
      el.innerHTML = state.worldEdits.slice().reverse().slice(0, 12).map(e => `
        <div class="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-2xs text-slate-200">
          ${escapeHtml(e.type === 'hill' && e.h < 0 ? '🕳️ Dug a hollow' : (label[e.type] || e.type))}${e.type === 'plant' ? ` ${escapeHtml(e.kind === 'tree' ? 'a tree' : 'flowers')} <span class="text-slate-500">(${typeof plantStageOf === 'function' ? escapeHtml(plantStageOf(e)) + ', ' : ''}${Math.round(growthOf(e) * 100)}% grown)</span>` : ''}
          ${e.why ? `<div class="text-slate-400 italic">${escapeHtml(e.why)}</div>` : ''}
        </div>`).join('');
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    landscapeGroup = new THREE.Group();
    scene.add(landscapeGroup);
    state.worldEdits.forEach(e => {
      if (e.type === 'chop') removeValleyTree(e.treeId, e.x, e.z);
      renderEdit(e);
    });
    if (state.worldEdits.some(e => e.type === 'hill')) state.worldEdits.filter(e => e.type === 'hill').forEach(hillTerrainRefresh);
    renderLandscapeList();
    // Plantings grow as his days pass
    const plantGrowthTick = () => {
      state.worldEdits.forEach(e => { if (e.type === 'plant' && editMeshes[e.id]) (typeof plantcareLook === 'function' ? plantcareLook(e, editMeshes[e.id]) : editMeshes[e.id].scale.setScalar(growthOf(e))); });
      renderLandscapeList();
      if (typeof renderSkillsList === 'function') renderSkillsList();
    };
    if (typeof perfEvery === 'function') perfEvery(5000, plantGrowthTick);
    else setInterval(plantGrowthTick, 5000);
  }, 300);
});
