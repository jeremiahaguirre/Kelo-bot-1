// Kelo-bot-1 — js/naturemodels.js
// Loaded after scatter.js. Plants, growth and ground detail modelled in Blender (tools/blender/nature/,
// files in assets/models/nature/, original work, CC0: assets/LICENSES.md).
//
// How a model goes in: the tree (or plant) code still builds its own drawn model first, so nothing changes
// if a file is missing or slow. When the file has loaded, only the GEOMETRY of the drawn meshes is replaced;
// the meshes, their materials, groups, ids, obstacles and positions stay. So the seasons (they turn the
// materials: js/seasons.js), the wind (the keloSway attribute, written here for the new geometry), chopping
// and felling (they move the tree's group), the birds' perches and old saves are all unchanged. Every tree
// of one shape shares one geometry.
//
// Files load once, when the first thing that uses them is built (the valley's trees are built around the
// camera at the start), at most NATURE_LOADS_AT_ONCE at a time.

const NATURE_DIR = 'assets/models/nature/';
const NATURE_UPM = 1.6;               // game units a metre
const NATURE_LOADS_AT_ONCE = 2;
// Each file: the shapes in it, and the real thing's height in metres (tools/blender/nature/*.py say where
// the sizes come from)
const NATURE_MODELS = {
  broadleaf: { file: 'broadleaf.glb', shapes: ['a', 'b', 'c'], metres: 8 },
  fir: { file: 'fir.glb', shapes: ['a', 'b'], metres: 14 },
  // the young spruces and birches on the farm's uncleared land (js/farmtrees.js)
  farmtrees: { file: 'farmtrees.glb', shapes: [''], metres: 3.56, custom: true },
  // boulders 1.0 m long, pebbles 0.5 m (each rock is scaled to the length its own code gives it)
  boulder: { file: 'rocks.glb', shapes: ['a', 'b', 'c'], metres: 1.0, lengthwise: true },
  pebble: { file: 'rocks.glb', shapes: ['a', 'b'], metres: 0.5, lengthwise: true },
  // the farm's tall-spindle orchard tree (one shape, instanced; js/naturefarm.js)
  orchard: { file: 'orchard.glb', shapes: [''], metres: 3.1 },
  // the farm's crop clumps, one per crop and growth look (js/naturefarm.js); metres: corn, the tallest
  crops: { file: 'crops.glb', shapes: [''], metres: 2.66, clumps: true },
  // meadow shrubs (1.56 m) and lakeside reeds (cattails to 1.7 m)
  plants: { file: 'plants.glb', shapes: [''], metres: 1.56, custom: true },
  // LA's Mexican fan palms (trunk section and crown; each palm keeps its own 15-22 m height)
  palm: { file: 'palm.glb', shapes: [''], metres: 1, custom: true },
  // the potted fiddle-leaf fig of LA's lobbies, lounge and penthouse (js/latowerrooms.js ltrPlant)
  fig: { file: 'fig.glb', shapes: [''], metres: 1.8, custom: true }
};
// The drawn trees' own heights in their model units (js/realism.js): a broadleaf is about 3.2 tall before
// js/scatter.js varies it; a fir is as tall as its builder was asked (2nd argument).
const NATURE_DRAWN_BROADLEAF_H = 3.2;

const natureFiles = new Map();        // kind -> { parts: Map(name -> geometry), promise, failed }
const naturePending = new Map();      // kind -> [ swap functions waiting for the file ]
const natureQueue = [];
let natureLoading = 0, natureLoader = null;

function natureLoadDone() { natureLoading = Math.max(0, natureLoading - 1); natureStartLoads(); }
function natureStartLoads() {
      while (natureLoading < NATURE_LOADS_AT_ONCE && natureQueue.length) { natureLoading++; natureQueue.shift()(); }
    }

// Load a kind's file once; later calls share the promise. Resolves to its parts (or null if it failed).
function natureLoad(kind) {
      const def = NATURE_MODELS[kind];
      let rec = natureFiles.get(kind);
      if (rec) return rec.promise;
      // kinds kept in one file share its load
      const twin = def && Object.keys(NATURE_MODELS).find(k => k !== kind && NATURE_MODELS[k].file === def.file && natureFiles.has(k));
      if (twin) {
        rec = natureFiles.get(twin);
        natureFiles.set(kind, rec);
        rec.promise.then(parts => { const w = naturePending.get(kind) || []; naturePending.delete(kind); if (parts) w.forEach(fn => { try { fn(parts); } catch (err) { console.warn('nature model swap', err); } }); });
        return rec.promise;
      }
      rec = { parts: null, failed: false, promise: null };
      natureFiles.set(kind, rec);
      if (!def || typeof THREE.GLTFLoader !== 'function' || typeof window === 'undefined' || window.KELO_NATURE_MODELS_OFF) {
        rec.failed = true; rec.promise = Promise.resolve(null); return rec.promise;
      }
      if (!natureLoader) natureLoader = new THREE.GLTFLoader();
      rec.promise = new Promise(resolve => {
        natureQueue.push(() => natureLoader.load(NATURE_DIR + def.file, gltf => {
          try { rec.parts = natureParts(gltf.scene); } catch (err) { rec.failed = true; }
          resolve(rec.parts);
          natureLoadDone();
          const waiting = naturePending.get(kind) || [];
          naturePending.delete(kind);
          if (rec.parts) waiting.forEach(fn => { try { fn(rec.parts); } catch (err) { console.warn('nature model swap', err); } });
          document.dispatchEvent(new CustomEvent('kelo-nature-model', { detail: { kind } }));
        }, undefined, () => { rec.failed = true; naturePending.delete(kind); resolve(null); natureLoadDone(); }));
        natureStartLoads();
      });
      return rec.promise;
    }

// The file's meshes as plain geometries in metres, y up, named as in Blender. glTF's texture v runs down,
// the game's painted card textures run up (flipY), so v is turned back.
function natureParts(root) {
      const parts = new Map();
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        const uv = g.attributes.uv;
        if (uv) { for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); uv.needsUpdate = true; }
        ['color', 'tangent', 'uv1', 'uv2'].forEach(k => { if (g.attributes[k]) g.deleteAttribute(k); });
        g.computeBoundingBox();
        parts.set(o.name, g);
      });
      return parts;
    }

// One shared, scaled copy of a part per (part, scale, sway rule); sway(yFraction) -> keloSway
const natureShaped = new Map();
function natureShapedPart(parts, name, key, scale, sway) {
      const id = name + '|' + key;
      if (natureShaped.has(id)) return natureShaped.get(id);
      const src = parts.get(name);
      if (!src) return null;
      const g = src.clone();
      g.scale(scale, scale, scale);
      g.computeBoundingBox();
      const top = g.boundingBox.max.y || 1, p = g.attributes.position, a = new Float32Array(p.count);
      if (sway) for (let i = 0; i < p.count; i++) a[i] = sway(Math.max(0, p.getY(i)) / top);
      g.setAttribute('keloSway', new THREE.BufferAttribute(a, 1));
      g.computeBoundingSphere();
      g.userData.natureShared = true;
      natureShaped.set(id, g);
      return g;
    }

const NATURE_KEEPS_PLACE = new WeakSet();  // meshes placed in the world on their own (rocks): they keep their spot
// The mesh takes the shared geometry at `scale` (the joined meshes sit at the tree's origin; a part that
// was not joined, like a fir's trunk, is put back there)
function natureSetGeometry(mesh, geo, scale = 1) {
      if (!mesh || !geo || mesh.geometry === geo) return;
      const old = mesh.geometry;
      mesh.geometry = geo;
      if (!NATURE_KEEPS_PLACE.has(mesh)) { mesh.position.set(0, 0, 0); mesh.rotation.set(0, 0, 0); }
      mesh.scale.setScalar(scale);
      mesh.userData.natureModel = true;
      mesh.userData.sharedGeometry = true;   // shared by every tree of the shape: never thrown away with one tree
      if (old && !(old.userData && old.userData.natureShared)) old.dispose();
    }

// After a tree changed shape: the birds' crown and the chunk's box are worked out again
function natureRefit(tree) {
      if (typeof valleyTrees !== 'undefined') valleyTrees.forEach(t => { if (t.group === tree || (t.group && tree.parent === t.group)) delete t._wildCrown; });
      if (typeof chunkEntries !== 'undefined' && typeof chunkRefreshBox === 'function') {
        for (const e of chunkEntries) {
          let o = tree, hit = false;
          while (o) { if (o === e.obj) { hit = true; break; } o = o.parent; }
          if (hit) { e.box.setFromObject(e.obj); if (e.chunk) { chunkRefreshBox(e.chunk); if (typeof chunkDirty === 'function') chunkDirty(e.chunk); } break; }
        }
      }
    }

function natureShapeFor(kind, n) { const s = NATURE_MODELS[kind].shapes; return s[Math.abs(n) % s.length]; }

// Swap now if the file is in, else when it arrives
function natureWhenLoaded(kind, fn) {
      const rec = natureFiles.get(kind);
      if (rec && rec.parts) { fn(rec.parts); return; }
      if (rec && rec.failed) return;
      if (!naturePending.has(kind)) naturePending.set(kind, []);
      naturePending.get(kind).push(fn);
      natureLoad(kind);
    }

// --- Broadleaf trees (valley, planted trees, LA's street trees) -------------------------------------------
// js/scatter.js has joined each tree into a bark mesh and a leaf-card mesh (inside a leaning inner group)
function natureSwapBroadleaf(tree, shape, parts) {
      const M = naturalTreeMaterials();
      let bark = null, leaves = null;
      tree.traverse(o => {
        if (!o.isMesh) return;
        if (o.material === M.bark) bark = o;
        else if (o.material && o.material.userData && o.material.userData.scatCard) leaves = o;
      });
      if (!bark || !leaves) return false;
      const sc = NATURE_DRAWN_BROADLEAF_H / NATURE_MODELS.broadleaf.metres;
      // crowns sway from about the fork up (as js/scatter.js's), the trunk and limbs stay put
      const leafGeo = natureShapedPart(parts, 'broadleaf_' + shape + '_leaves', 'drawn', sc, f => Math.pow(Math.max(0, Math.min(1, (f - 0.3) / 0.7)), 1.5) * 0.85);
      const barkGeo = natureShapedPart(parts, 'broadleaf_' + shape + '_bark', 'drawn', sc, null);
      if (!leafGeo || !barkGeo) return false;
      natureSetGeometry(bark, barkGeo);
      natureSetGeometry(leaves, leafGeo);
      tree.userData.natureModel = 'broadleaf_' + shape;
      natureRefit(tree);
      return true;
    }

// --- Douglas firs (the mountain) ---------------------------------------------------------------------------
// After js/scatter.js: a bark mesh, the needle cores (sway material) and the bough-card skirts
function natureSwapFir(tree, shape, height, parts) {
      const M = naturalTreeMaterials();
      let bark = null, core = null, boughs = null;
      tree.traverse(o => {
        if (!o.isMesh) return;
        if (o.material === M.firBark) bark = o;
        else if (o.material && o.material.userData && o.material.userData.scatCard) boughs = o;
        else if (M.needles.includes(o.material)) core = o;
      });
      if (!bark || !boughs) return false;
      // one geometry per shape, 1 unit tall; each tree's mesh is scaled to its own height
      const parts3 = [[bark, 'bark', null], [core, 'core', f => f * f], [boughs, 'boughs', f => f * f * 0.6]];
      const geos = parts3.map(([m, n, sw]) => (m ? natureShapedPart(parts, 'fir_' + shape + '_' + n, 'unit', 1 / NATURE_MODELS.fir.metres, sw) : null));
      if (!geos[0] || !geos[2]) return false;
      parts3.forEach(([m], i) => { if (m && geos[i]) natureSetGeometry(m, geos[i], height); });
      tree.userData.natureModel = 'fir_' + shape;
      natureRefit(tree);
      return true;
    }

(function natureHookTrees() {
      if (typeof buildNaturalLeafyTree === 'function') {
        const drawnLeafy = buildNaturalLeafyTree;
        let n = 0;
        buildNaturalLeafyTree = function () {
          const tree = drawnLeafy.apply(this, arguments);
          const shape = natureShapeFor('broadleaf', n++);
          natureWhenLoaded('broadleaf', parts => natureSwapBroadleaf(tree, shape, parts));
          return tree;
        };
      }
      if (typeof buildNaturalFir === 'function') {
        const drawnFir = buildNaturalFir;
        let n = 0;
        buildNaturalFir = function (rng, height = 4) {
          const tree = drawnFir.apply(this, arguments);
          const shape = natureShapeFor('fir', n++);
          natureWhenLoaded('fir', parts => natureSwapFir(tree, shape, height, parts));
          return tree;
        };
      }
    })();

// --- Rocks: the valley's boulders and the lakeside pebbles (js/scene.js) ------------------------------------
// The rock keeps its mesh, stone material, spot, turn and obstacle; it takes a Blender rock's shape at the
// length its code gave it (`len`, units), sitting on the ground at `groundY` (in its parent's frame).
function natureRock(mesh, kind, n, len, groundY) {
      if (!mesh || !NATURE_MODELS[kind]) return;
      const shape = natureShapeFor(kind, n);
      natureWhenLoaded(kind, parts => {
        const geo = natureShapedPart(parts, kind + '_' + shape, 'm', 1, null);
        if (!geo) return;
        NATURE_KEEPS_PLACE.add(mesh);
        const k = len / NATURE_MODELS[kind].metres;
        const turn = mesh.rotation.y || (n * 2.39996) % (Math.PI * 2);
        natureSetGeometry(mesh, geo, k);
        mesh.rotation.set(0, turn, 0);
        mesh.position.y = groundY - 0.03 * len;   // bedded in a little, as a real rock lies
        mesh.userData.natureModel = kind + '_' + shape;
        natureRefit(mesh);
      });
    }

// --- The meadows' far broadleafs (js/siteterrain.js): hundreds, instanced (one crown and one trunk mesh) ------
// They take the light Blender tree (broadleaf_far: a solid lumpy crown on a trunk with limbs). Each instance keeps
// its spot, turn, size (6-12 m: already real) and shade; the crown keeps the game's leaf material and sway.
const NATURE_MEADOW_CROWN_TOP = 6.9;   // the drawn crown's top (units, before each tree's own scale)
if (typeof buildMeadowTrees3D === 'function') {
  const natureDrawnMeadow = buildMeadowTrees3D;
  buildMeadowTrees3D = function () {
      const crowns = natureDrawnMeadow.apply(this, arguments);
      const trunks = crowns && crowns.parent ? crowns.parent.children[crowns.parent.children.indexOf(crowns) + 1] : null;
      if (crowns && trunks && trunks.isInstancedMesh) {
        natureWhenLoaded('broadleaf', parts => {
          const src = parts.get('broadleaf_far_crown');
          if (!src) return;
          const sc = NATURE_MEADOW_CROWN_TOP / (src.boundingBox.max.y || 1);
          const crown = natureShapedPart(parts, 'broadleaf_far_crown', 'meadow', sc, f => Math.max(0, (f - 0.35) / 0.65) * 0.45);
          const trunk = natureShapedPart(parts, 'broadleaf_far_bark', 'meadow', sc, null);
          if (!crown || !trunk) return;
          crowns.geometry = crown; trunks.geometry = trunk;
          [crowns, trunks].forEach(m => { m.userData.natureModel = 'broadleaf_far'; perfInstanceBounds(m); });
        });
      }
      return crowns;
    };
}

// --- Meadow shrubs and field rocks (js/meadowlife.js): instanced per cell -----------------------------------------
// Shrubs take the Blender shrub at real size (1.56 m tall and 2.4 m across before each one's own 0.6-1.5x size:
// the drawn ones were about 0.3-0.9 m tall); field rocks take the Blender boulder at the drawn rock's size (2 units
// across before each one's size). Materials, spots, sizes, turns and colours stay.
if (typeof buildMeadowLife3D === 'function') {
  const natureDrawnMeadowLife = buildMeadowLife3D;
  buildMeadowLife3D = function () {
      const out = natureDrawnMeadowLife.apply(this, arguments);
      const cells = typeof meadowLife !== 'undefined' && meadowLife.cells ? meadowLife.cells.map(c => c.mesh) : [];
      const swap = (name, kind, make) => {
        const list = cells.filter(m => m && m.name === name);
        if (list.length) natureWhenLoaded(kind, parts => { const g = make(parts); if (g) list.forEach(m => { m.geometry = g; m.userData.natureModel = name; perfInstanceBounds(m); }); });
      };
      swap('meadowShrubs', 'plants', parts => natureShapedPart(parts, 'shrub', 'meadow', NATURE_UPM, f => f * 0.35));
      swap('meadowRocks', 'boulder', parts => natureShapedPart(parts, 'boulder_a', 'meadow', 2 / NATURE_MODELS.boulder.metres, null));
      return out;
    };
}

// --- Lakeside reeds (js/scene.js): a cattail clump at real size in place of each drawn reed stalk ---------------
let natureReedHeadMat = null;
function natureReed(mesh, groundY) {
      if (!mesh) return;
      natureWhenLoaded('plants', parts => {
        const leaves = natureShapedPart(parts, 'reeds_leaves', 'u', NATURE_UPM, f => f * f * 0.5);
        const heads = natureShapedPart(parts, 'reeds_heads', 'u', NATURE_UPM, f => f * f * 0.5);
        if (!leaves || !heads) return;
        NATURE_KEEPS_PLACE.add(mesh);
        natureSetGeometry(mesh, leaves, 1);
        mesh.rotation.set(0, mesh.rotation.z * 10, 0);
        mesh.position.y = groundY;
        if (!natureReedHeadMat) natureReedHeadMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.9 });
        const h = new THREE.Mesh(heads, natureReedHeadMat);
        h.userData.sharedGeometry = true;
        mesh.add(h);
        mesh.userData.natureModel = 'reeds';
        natureRefit(mesh);
      });
    }

// --- Real size (Jeremiah, 2026-12-14: "real size") -------------------------------------------------------------
// The valley's broadleafs were drawn about 3.2 units (2 m) tall. They are shown at the real tree's size instead:
// NATURE_TREE_REAL_K times the drawn size (a broadleaf about 8 m). Set NATURE_TREE_REAL_K = 1 to go back.
// A tree standing close to a building is kept younger and smaller (its crown stops short of the wall), never
// under NATURE_TREE_MIN_K: at the time of writing four valley trees, 3.4-6.4 m tall, which for a young bigleaf
// maple is about 4-9 years (my estimate from its fast early growth, Silvics of North America vol. 2; not a
// figure printed there). Sources for the sizes: tools/blender/nature/trees.py. Spots, ids, obstacles and chopped trees in saves are unchanged; only the scale is.
const NATURE_TREE_REAL_K = NATURE_MODELS.broadleaf.metres * NATURE_UPM / NATURE_DRAWN_BROADLEAF_H;   // 4.0
const NATURE_TREE_MIN_K = 1.8;
const NATURE_CROWN_R_DRAWN = 1.45;   // the broadleaf model's crown radius at the drawn size (units)
// Every building's real footprint: the minimap's buildings, plus every box obstacle the world holds for a
// building (the Workshop and its north wing, the north hangar, the museum, town, farm and Kelo's own builds,
// each tagged `building`/`workshop`, or a box at least 2 units across both ways: not a fence or a wall) and every big round build (r >= 1.2: his
// projects and assembly builds). Trees' own obstacles (r 0.75) and rocks are not buildings.
function natureBuildingFootprints() {
      const out = [];
      const mm = typeof minimapBuildings === 'function' ? minimapBuildings() : [];
      mm.forEach(b => { if (Number.isFinite(b.x) && b.w && b.d) out.push({ x: b.x, z: b.z, w: b.w, d: b.d }); });
      const trees = new Set(typeof valleyTrees !== 'undefined' ? valleyTrees.map(t => t.obstacle) : []);
      (typeof worldObstacles !== 'undefined' && Array.isArray(worldObstacles) ? worldObstacles : []).forEach(o => {
        if (!o || trees.has(o) || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return;
        if (o.hw !== undefined) {
          if (o.building || o.workshop || Math.min(o.hw, o.hd) >= 1) out.push({ x: o.x, z: o.z, w: 2 * o.hw, d: 2 * o.hd });
        } else if (o.r >= 1.2 || o.building) out.push({ x: o.x, z: o.z, r: o.r });
      });
      return out;
    }
// How far a spot is from the nearest building's footprint (units)
function natureBuildingClearance(x, z) {
      let best = Infinity;
      natureBuildingFootprints().forEach(b => {
        const d = b.r !== undefined ? Math.hypot(x - b.x, z - b.z) - b.r : Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(z - b.z) - b.d / 2));
        best = Math.min(best, d);
      });
      return best;
    }
function natureRealTreeK(x, z) {
      if (NATURE_TREE_REAL_K <= 1) return 1;
      const room = natureBuildingClearance(x, z) - 0.6;
      return Math.max(Math.min(NATURE_TREE_MIN_K, NATURE_TREE_REAL_K), Math.min(NATURE_TREE_REAL_K, room / NATURE_CROWN_R_DRAWN));
    }
function natureRealSizeValleyTrees() {
      if (typeof valleyTrees === 'undefined') return 0;
      let n = 0;
      valleyTrees.forEach(t => {
        if (!t.group || t.removed) return;
        // (a tree already at real size is set again if a building has come up near it since: the Workshop, a
        // build of his; scaled by the change, so a treehouse's tree keeps its own size relative to it)
        const k = natureRealTreeK(t.x, t.z), was = t.group.userData.natureRealK || 1;
        if (Math.abs(k - was) < 0.01 && t.group.userData.natureRealK) return;
        t.group.scale.multiplyScalar(k / was);
        t.group.userData.natureRealK = k;
        natureRefit(t.group);
        n++;
      });
      return n;
    }
// Buildings come and go after the valley is built (the Workshop, his builds): look again when the world's
// obstacles change
let natureObstacleSig = '';
function natureRecheckRealSize() {
      if (typeof worldObstacles === 'undefined' || typeof valleyTrees === 'undefined') return;
      const sig = worldObstacles.length + '|' + natureBuildingFootprints().length;
      if (sig === natureObstacleSig) return;
      natureObstacleSig = sig;
      natureRealSizeValleyTrees();
    }
if (typeof buildValleyScenery3D === 'function') {
  const natureDrawnValley = buildValleyScenery3D;
  buildValleyScenery3D = function () {
      const out = natureDrawnValley.apply(this, arguments);
      try { natureRealSizeValleyTrees(); } catch (err) { console.warn('nature real size', err); }
      return out;
    };
}

// The hills' Douglas firs (js/realism.js buildDistantForest, spots from js/scene.js): drawn 7.5-15 m tall, real
// forest firs 20-35 m (the spot list's own note says 13-27 m). NATURE_FOREST_REAL_K brings them to 13.5-27 m; 1 reverts.
const NATURE_FOREST_REAL_K = 1.8;
if (typeof buildDistantForest === 'function') {
  const natureDrawnForest = buildDistantForest;
  buildDistantForest = function (spots) {
      if (Array.isArray(spots) && NATURE_FOREST_REAL_K !== 1) spots = spots.map(s => (Array.isArray(s) ? [s[0], s[1], s[2], s[3] * NATURE_FOREST_REAL_K].concat(s.slice(4)) : s));
      return natureDrawnForest.call(this, spots);
    };
}

// --- LA's street palms (js/lacity.js laPalms: one instanced trunk mesh, one instanced crown mesh) -------------
// LA loads later (js/laloader.js), so its world is looked for once a second. The palms keep their spots, heights,
// leans, tints, materials and GPU sway; the trunk takes the Blender trunk's section (flared foot, leaf-base rings)
// and the crown the Blender fan-leaf crown with its skirt of dead leaves. No winter in LA: nothing seasonal here.
const NATURE_PALM_GREEN = 0x465c33, NATURE_PALM_TIP = 0x8c935c, NATURE_PALM_DEAD = 0x6e695f, NATURE_PALM_PALE = 0x99938a;   // (a fan palm's dusty green; its dead leaves grey-brown, bleached at the ends: they were rust red)
function naturePalmGeometries(parts) {
      const U = NATURE_UPM, src = parts.get('palm_trunk'), fans = parts.get('palm_fans'), skirt = parts.get('palm_skirt');
      if (!src || !fans || !skirt || typeof farmJoinGeos !== 'function') return null;
      // trunk: 1 tall (stretched per palm), metres across to units, the same bend as the drawn trunk, UVs round it
      const trunk = src.index ? src.toNonIndexed() : src.clone();
      const p = trunk.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) * U, z = p.getZ(i) * U, y = p.getY(i);
        p.setXYZ(i, x + y * y * 0.9 * U, y, z);
        uv[i * 2] = Math.atan2(z, x) / (Math.PI * 2) + 0.5; uv[i * 2 + 1] = y;
      }
      trunk.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      trunk.computeVertexNormals();
      // crown: green fans toward yellow-green tips, brown skirt; sway grows toward the tips (as js/lacity.js)
      const colour = (g, a, b) => {
        const q = g.index ? g.toNonIndexed() : g.clone();
        q.scale(U, U, U);
        const P = q.attributes.position, col = new Float32Array(P.count * 3), ca = new THREE.Color(a), cb = new THREE.Color(b), c = new THREE.Color();
        let far = 0; for (let i = 0; i < P.count; i++) far = Math.max(far, Math.hypot(P.getX(i), P.getZ(i)));
        for (let i = 0; i < P.count; i++) { c.copy(ca).lerp(cb, Math.pow(Math.hypot(P.getX(i), P.getZ(i)) / (far || 1), 2)); col.set([c.r, c.g, c.b], i * 3); }
        q.setAttribute('color', new THREE.BufferAttribute(col, 3));
        if (!q.attributes.normal) q.computeVertexNormals();
        ['uv', 'keloSway'].forEach(k => { if (q.attributes[k]) q.deleteAttribute(k); });
        return q;
      };
      const crown = farmJoinGeos([colour(fans, NATURE_PALM_GREEN, NATURE_PALM_TIP), colour(skirt, NATURE_PALM_DEAD, NATURE_PALM_PALE)]);
      const cp = crown.attributes.position, sw = new Float32Array(cp.count);
      let far = 0; for (let i = 0; i < cp.count; i++) far = Math.max(far, Math.hypot(cp.getX(i), cp.getZ(i)));
      for (let i = 0; i < cp.count; i++) sw[i] = Math.pow(Math.min(1, Math.hypot(cp.getX(i), cp.getZ(i)) / (far || 1)), 1.4) * 2.4;
      crown.setAttribute('keloSway', new THREE.BufferAttribute(sw, 1));
      natureRoundUV(trunk);
      [trunk, crown].forEach(g => { g.computeBoundingSphere(); g.userData.natureShared = true; });
      return { trunk, crown };
    }
// The picture goes once round a trunk: on its last side from 0.94 on to 1.06, not back to 0.06, or the whole bark lies on that one side again,
// squeezed and the wrong way round (it read as a seam). For triangles with corners of their own
function natureRoundUV(g) {
      const U = g.attributes.uv; if (!U || g.index) return g;
      for (let t = 0; t + 2 < U.count; t += 3) { const u = [0, 1, 2].map(k => U.getX(t + k)); if (Math.max(...u) - Math.min(...u) > 0.5) u.forEach((v, k) => { if (v < 0.5) U.setX(t + k, v + 1); }); }
      U.needsUpdate = true; return g;
    }
// Every planting laPalms (js/lacity.js) made: the streets', and the ones other builders asked for (js/lalook.js
// laLookExtraPalms: the beach shops' plaza, the display lot). Each is a trunk mesh with its crown right after it.
function natureLaPalms() {
      if (typeof laWorld === 'undefined' || !laWorld || !laWorld.group || laWorld.natureDone) return;
      const kids = laWorld.group.children, pairs = [];
      kids.forEach((o, i) => {
        if (i && o.isInstancedMesh && o.userData && o.userData.fx === 'palm fronds (GPU sway)' && kids[i - 1].isInstancedMesh) pairs.push([kids[i - 1], o]);
      });
      if (!pairs.length) return;
      laWorld.natureDone = true;
      natureWhenLoaded('palm', parts => {
        const G = naturePalmGeometries(parts), far = parts.get && parts.get('palm_fans_far') ? naturePalmGeometries(new Map(['trunk', 'fans', 'skirt'].map(k => ['palm_' + k, parts.get('palm_' + k + '_far')]))) : null;
        if (!G) return;
        if (far) pairs.forEach(([t, c]) => { t.userData.farGeo = far.trunk; c.userData.farGeo = far.crown; });
        pairs.forEach(([trunks, crowns]) => {
          // (the drawn ones are let go of: nothing else uses them, BUG-221)
          for (const [m, g] of [[trunks, G.trunk], [crowns, G.crown]]) { const was = m.geometry; m.geometry = g; if (was !== g && was && was.dispose) was.dispose(); }
          [trunks, crowns].forEach(m => { m.userData.natureModel = 'palm'; perfInstanceBounds(m); });
        });
      });
    }
// LA's hillside chaparral (js/lacity.js: 900 instanced bushes, vertex-coloured, flat-shaded): the Blender shrub,
// sized as the drawn clump is (about 2.6 units across per unit of each bush's own size, so 1.6-4.7 m across and
// 1-3 m tall: chaparral shrubs are 1-4 m), its colour from dusky olive at the foot to dry sage on top.
function natureLaChaparral() {
      if (typeof laWorld === 'undefined' || !laWorld || !laWorld.group || laWorld.natureChaparral) return;
      // (they sit in a sub-group with their grass tufts, a cone each, right after them)
      let bushes = null;
      laWorld.group.traverse(o => {
        if (bushes || !o.isInstancedMesh || !o.material || !o.material.flatShading || !o.material.vertexColors || !o.parent) return;
        const next = o.parent.children[o.parent.children.indexOf(o) + 1];
        if (next && next.isInstancedMesh && next.geometry.type === 'ConeGeometry') bushes = o;
      });
      if (!bushes) return;
      laWorld.natureChaparral = true;
      natureWhenLoaded('plants', parts => {
        const src = parts.get('shrub');
        if (!src) return;
        const g = src.index ? src.toNonIndexed() : src.clone();
        g.computeBoundingBox();
        const w = Math.max(g.boundingBox.max.x - g.boundingBox.min.x, g.boundingBox.max.z - g.boundingBox.min.z) || 1, k = 2.6 / w;
        g.scale(k, k, k);
        const P = g.attributes.position, col = new Float32Array(P.count * 3), lo = new THREE.Color(0x5b6a3a), hi = new THREE.Color(0x8e865a), c = new THREE.Color();
        const top = 1.56 * k;
        for (let i = 0; i < P.count; i++) { c.copy(lo).lerp(hi, Math.min(1, Math.max(0, P.getY(i) / top)) * (0.8 + 0.2 * Math.sin(P.getX(i) * 5.1 + P.getZ(i) * 3.7))); col.set([c.r, c.g, c.b], i * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        ['uv', 'keloSway'].forEach(a => { if (g.attributes[a]) g.deleteAttribute(a); });
        g.computeVertexNormals(); g.computeBoundingSphere();
        if (bushes.geometry.dispose) bushes.geometry.dispose();
        bushes.geometry = g; bushes.userData.natureModel = 'chaparral'; perfInstanceBounds(bushes);
      });
    }

// Kelo's stepping-stone path (js/house.js: 15 seven-sided stone discs 0.45-0.55 m across): each takes a split
// flagstone's shape at its own size, bedded flush (its top 4 cm above the grass, as the drawn stone's)
let natureStonesDone = false;
function natureStepStones() {
      if (natureStonesDone || typeof scene === 'undefined' || !scene) return;
      const found = [];
      scene.children.forEach(o => {
        const p = o.isMesh && o.geometry && o.geometry.type === 'CylinderGeometry' ? o.geometry.parameters : null;
        if (p && p.radialSegments === 7 && p.height === 0.08 && p.radiusBottom === 0.4 && o.material && o.material.color && o.material.color.getHex() === 0xc9bfae) found.push(o);
      });
      if (!found.length) return;
      natureStonesDone = true;
      natureWhenLoaded('boulder', parts => {
        found.forEach((m, i) => {
          const shape = i % 2 ? 'flagstone_b' : 'flagstone_a', src = parts.get(shape);
          if (!src) return;
          const geo = natureShapedPart(parts, shape, 'm', 1, null), across = Math.max(src.boundingBox.max.x - src.boundingBox.min.x, src.boundingBox.max.z - src.boundingBox.min.z);
          const r = m.geometry.parameters.radiusTop, y = m.position.y;
          NATURE_KEEPS_PLACE.add(m);
          natureSetGeometry(m, geo, 2 * r / across);
          m.rotation.set(0, i * 1.3, 0);
          m.position.y = y - 0.04;
          m.userData.natureModel = shape;
          natureRefit(m);
        });
      });
    }
// Downtown LA's plaza planters (js/ladowntown.js: eight 4.5 x 0.8 x 4.5-unit green boxes round the fountain, and
// the south plaza's 15-unit round bed): raised concrete planters (2.8 m square / 9.4 m round, 0.5 m tall, the
// drawn size) planted round their edge with the Blender shrub at about 0.6 m tall and 0.9 m across (clipped
// boxwood-like shrubs), the trees left where they stand. Done just before Downtown joins its meshes
// (laMergeStatic), so it costs no draw calls; nothing else in LA uses the hedge colour on these shapes.
let natureLaPlanterMats = null;
function natureLaPlanters(root) {
      const rec = natureFiles.get('plants');
      if (!rec || !rec.parts || !rec.parts.get('shrub')) return 0;
      const shrubSrc = rec.parts.get('shrub'), w = Math.max(shrubSrc.boundingBox.max.x - shrubSrc.boundingBox.min.x, shrubSrc.boundingBox.max.z - shrubSrc.boundingBox.min.z);
      const shrub = natureShapedPart(rec.parts, 'shrub', 'la-planter', 0.9 * NATURE_UPM / w, null);
      const found = [];
      root.traverse(o => {
        if (!o.isMesh || !o.material || !o.material.color || o.material.color.getHex() !== 0x4d7c3a || o.userData.naturePlanter) return;
        const p = o.geometry.parameters || {};
        if (o.geometry.type === 'BoxGeometry' && p.width === 4.5 && p.height === 0.8 && p.depth === 4.5) found.push([o, 'box', 4.5, 0.8]);
        else if (o.geometry.type === 'CylinderGeometry' && p.radiusTop === 7.5 && p.height === 0.5) found.push([o, 'round', 15, 0.5]);
      });
      if (!found.length) return 0;
      if (!natureLaPlanterMats) natureLaPlanterMats = { concrete: laFloor('cast', { color: 0xb3ada1 }), soil: laFloor('soil', { color: 0x6b5744 }), shrub: new THREE.MeshStandardMaterial({ color: 0x51653d, roughness: 0.95 }) };
      found.forEach(([m, kind, size, h]) => {
        const top = m.position.y + h / 2;
        m.material = natureLaPlanterMats.concrete;           // the planter's wall
        m.userData.naturePlanter = true;
        const soil = new THREE.Mesh(kind === 'box' ? new THREE.BoxGeometry(size - 0.5, 0.04, size - 0.5) : new THREE.CylinderGeometry(size / 2 - 0.25, size / 2 - 0.25, 0.04, 24), natureLaPlanterMats.soil);
        soil.position.set(m.position.x, top + 0.01, m.position.z);
        m.parent.add(soil);
        // shrubs along the inside of the wall
        const spots = [];
        if (kind === 'box') { const e = size / 2 - 0.75; [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].forEach(([a, b]) => spots.push([a * e, b * e])); }
        else for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; spots.push([Math.cos(a) * (size / 2 - 0.8), Math.sin(a) * (size / 2 - 0.8)]); }
        spots.forEach(([dx, dz], k) => {
          const s = new THREE.Mesh(shrub, natureLaPlanterMats.shrub);
          s.position.set(m.position.x + dx, top, m.position.z + dz);
          s.rotation.y = k * 1.7;
          s.scale.set(1, 0.62, 1);
          s.castShadow = true; s.receiveShadow = true;
          s.userData.naturePlanter = true;
          m.parent.add(s);
        });
      });
      return found.length;
    }
function natureHookLaMerge() {
      if (typeof laMergeStatic !== 'function' || laMergeStatic.natureHooked) return;
      const drawnMerge = laMergeStatic;
      laMergeStatic = function (root) {
        try { if (root && root.name === 'la-downtown') natureLaPlanters(root); } catch (e) { /* the drawn planters stay */ }
        return drawnMerge.apply(this, arguments);
      };
      laMergeStatic.natureHooked = true;
      natureLoad('plants');
    }

setInterval(() => { try { natureRecheckRealSize(); natureHookLaMerge(); natureLaPalms(); natureLaChaparral(); natureStepStones(); } catch (e) { /* the drawn ones stay */ } }, 1000);

// For checks (tests and the browser): what has loaded and how many trees use it
function natureStats() {
      const out = {};
      NATURE_MODELS && Object.keys(NATURE_MODELS).forEach(k => {
        const r = natureFiles.get(k);
        out[k] = { loaded: Boolean(r && r.parts), failed: Boolean(r && r.failed), waiting: (naturePending.get(k) || []).length };
      });
      return out;
    }
