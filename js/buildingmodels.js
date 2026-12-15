// Kelo-bot-1 — js/buildingmodels.js
// Loaded after interiors.js. Real 3D models of the buildings, made in Blender (the scripts that make
// them are in tools/blender/buildings/, the files in assets/models/buildings/, all original work, CC0).
//
// The building the game draws itself stays the fallback and keeps everything that works: its group,
// its doors that slide or swing, signs, flags, lamps that light, the room inside and every obstacle,
// door spot and walk path (those are data, not meshes, so a model never changes where he can walk).
// buildingModelAttach() is called by the building's own build function once it is made. It moves the
// building's plain static shell (walls, roof, trims, windows) of each part into its own group, and
// when the camera comes near, the model file loads and each of its parts takes the place of that
// shell: the model's front and roof go into the building's front and roof groups, so they still come
// off while he is inside (js/interiors.js). If the file is missing or fails, the drawn shell stays.
//
// The model is in real metres (1.6 units a metre); the building's group may be scaled (the town
// buildings are drawn in model units and scaled by TOWN_BLDG_SCALE), so each part is scaled back by
// 1.6 / the group's scale. Its materials are named for the game's own: 'bld:<name>' is the shared
// bldKit() material (lit windows and lamps follow the dusk), 'fin:<key>' gets finishMaterial(<key>)
// (procedural textures, normal detail) in the model's colour, with texture coordinates at real size.
const BUILDING_MODEL_DIR = 'assets/models/buildings/';
const BUILDING_MODEL_FILES = {
  post_office: 'post-office.glb',
  cafe: 'cafe.glb',
  cyber: 'netnode.glb',
  house: 'house.glb',
  storehouse: 'storehouse.glb',
  museum: 'museum.glb'
};
const BUILDING_MODEL_NEAR = 260;        // world units from the camera before a building's file loads
const BUILDING_MODEL_LOADS_AT_ONCE = 2;
// Texture tile per finish, in metres (the drawn buildings use 2 units = 1.25 m, wood 1 unit)
const BUILDING_MODEL_TILE = { wood: 0.625, paintedwood: 0.625, siding: 1.25, plaster: 1.25, brick: 1.25, stone: 1.25, metalroof: 1.25, shingles: 1.25, cladding: 1.25, painted: 1.25 };

const buildingModelSites = [];          // { key, file, root, parts: { name: { host, shell } }, state }
const buildingModelFiles = new Map();   // file -> { promise, scene, failed }
const buildingModelQueue = [];
let buildingModelLoader = null;
let buildingModelLoading = 0;
let buildingModelTimer = null;

// Hand a building's drawn shell over to its model. `hosts` names the groups the parts go in
// ({ body: root, front: frontGroup, roof: roofGroup }); everything in `keep` stays as drawn.
// opts (all optional):
//   only      the objects that make up the shell (else every mesh in the hosts but `keep`); they go
//             into one shell group in the first host
//   mats      { '<material name in the file>': [material, tile in metres] }: the building's own
//             material instances (so its cutaway fades, night glow and so on carry on)
//   hooks     { '<material name>': fn }: onBeforeRender for the model's meshes with that material
//   mergeSkip a function giving objects the shell's merge must leave alone (e.g. cutaway roofs)
//   onPart    fn(partName, node) once a part of the model is in place
function buildingModelAttach(key, root, hosts, keep, opts = {}) {
      const file = BUILDING_MODEL_FILES[key];
      if (!file || !root || !hosts || typeof THREE === 'undefined') return null;
      const keepSet = new Set();
      (keep || []).forEach(o => { if (o && o.isObject3D) o.traverse(c => keepSet.add(c)); });
      const hostSet = new Set(Object.values(hosts).filter(Boolean));
      root.updateMatrixWorld(true);
      const site = { key, file, root, parts: {}, state: 'waiting', opts };
      const makeShell = (host, meshes) => {
        const shell = new THREE.Group();
        shell.userData.buildingShell = key;
        host.add(shell);
        meshes.forEach(m => shell.attach(m));
        // The shell is joined per material as before (it no longer sits where the host's own join looks)
        if (typeof mergeStaticMeshesSoon === 'function') mergeStaticMeshesSoon(shell, opts.mergeSkip || []);
        return shell;
      };
      if (opts.only) {
        const first = Object.values(hosts).find(Boolean);
        const shell = makeShell(first, opts.only.filter(o => o && o.isObject3D && !keepSet.has(o)));
        Object.entries(hosts).forEach(([part, host]) => { if (host) site.parts[part] = { host, shell }; });
      } else {
        Object.entries(hosts).forEach(([part, host]) => {
          if (!host) return;
          const meshes = [];
          const walk = o => o.children.forEach(c => {
            if (keepSet.has(c) || hostSet.has(c) || (c.userData && c.userData.buildingShell)) return;
            if (c.isMesh) meshes.push(c);
            else walk(c);
          });
          walk(host);
          site.parts[part] = { host, shell: makeShell(host, meshes) };
        });
      }
      buildingModelSites.push(site);
      buildingFootprintObstacles(site, hosts.body || root);
      if (!buildingModelTimer) {
        buildingModelTimer = typeof perfEvery === 'function' ? perfEvery(700, buildingModelCheck) : setInterval(buildingModelCheck, 700);
      }
      return site;
    }

// Its footprint (js/buildingfootprints.js, from the Blender model's own pieces below head height) as
// colliders, at the building's place: the model goes in at the body host's origin, 1.6 units a metre.
// They stand whether or not the file loads, so paths are the same either way; the drawn building's own
// obstacles stay too (the town buildings' solid boxes keep him out of the rooms except on a visit).
// Each model's front doors, as the centre of the opening along x in the model's metres (the town buildings'
// doors are INTERIOR_SPECS' door.x at 1.5 m a model unit, js/interiors.js; the house, Museum and Storehouse
// doors are centred). Each gets a walk-grid doorway (js/scene.js addPathDoorway): a line straight in through
// the opening, from 0.9 m in front of the model's front to 1.6 m inside its front wall, so his walks go
// through the real 1.125 m doors (and the Storehouse's 2.6 m bay) instead of finding no free cell there.
const BUILDING_MODEL_DOORS = { 'cafe.glb': [1.35], 'netnode.glb': [1.95], 'post-office.glb': [0], 'house.glb': [0], 'museum.glb': [0], 'storehouse.glb': [0] };
const BUILDING_DOOR_OUT_M = 0.9, BUILDING_DOOR_IN_M = 1.6;
function buildingFootprintObstacles(site, host) {
      const boxes = typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[site.file] : null;
      if (!boxes || typeof obstacleBox !== 'function' || typeof addObstacle !== 'function') return;
      host.updateWorldMatrix(true, false);
      const k = 1.6 / (Math.abs(site.root.scale.x) || 1), m = host.matrixWorld, v = new THREE.Vector3();
      site.footprint = boxes.map(([x0, z0, x1, z1]) => {
        let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
        [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([x, z]) => {
          v.set(x * k, 0, z * k).applyMatrix4(m);
          a = Math.min(a, v.x); b = Math.min(b, v.z); c = Math.max(c, v.x); d = Math.max(d, v.z);
        });
        const o = obstacleBox((a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, { building: site.key, footprint: true, placeR: -Infinity });
        addObstacle(o);
        return o;
      });
      // its doorways, in the same place (the line's ends: in front of the front, and inside the front wall)
      const front = Math.max(...boxes.map(q => q[3]));
      if (typeof addPathDoorway === 'function') site.doorways = (BUILDING_MODEL_DOORS[site.file] || []).map(x => {
        const a = v.set(x * k, 0, (front + BUILDING_DOOR_OUT_M) * k).applyMatrix4(m), ax = a.x, az = a.z;
        const b = v.set(x * k, 0, (front - BUILDING_DOOR_IN_M) * k).applyMatrix4(m);
        return addPathDoorway({ ax, az, bx: b.x, bz: b.z, building: site.key });
      });
    }

// Colliders from any object's own bounds, in BUILDING_FOOTPRINTS's format: each mesh that reaches between
// step height (0.35 m) and head height (2.0 m) over the ground under it becomes a box [minX, minZ, maxX,
// maxZ] (world units here); a box inside another is dropped. For props, structures and stands that are
// not building models (a patio table and its umbrella, a pad's bollards): `objs` is an object or a list.
// Returns the obstacles added (extra fields go on each).
const MODEL_FOOTPRINT_STEP_M = 0.35, MODEL_FOOTPRINT_HEAD_M = 2.0;
function modelFootprintBoxes(objs) {
      const list = (Array.isArray(objs) ? objs : [objs]).filter(o => o && o.isObject3D);
      if (!list.length || typeof THREE === 'undefined' || !THREE.Box3) return [];
      const box = new THREE.Box3(), out = [];
      list.forEach(root => {
        root.updateWorldMatrix(true, true);
        root.traverse(o => {
          if (!o.isMesh || o.visible === false || !o.geometry) return;
          box.setFromObject(o);
          if (box.isEmpty()) return;
          const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
          const g = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(cx, cz) : 0;
          if (box.max.y <= g + MODEL_FOOTPRINT_STEP_M * 1.6 || box.min.y >= g + MODEL_FOOTPRINT_HEAD_M * 1.6) return;
          out.push([box.min.x, box.min.z, box.max.x, box.max.z]);
        });
      });
      const E = 0.01, inside = (a, b) => a[0] >= b[0] - E && a[1] >= b[1] - E && a[2] <= b[2] + E && a[3] <= b[3] + E;
      const kept = [];
      out.sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1])).forEach(b => { if (!kept.some(k => inside(b, k))) kept.push(b); });
      return kept;
    }
function modelFootprintObstacles(objs, extra = {}) {
      if (typeof obstacleBox !== 'function' || typeof addObstacle !== 'function') return [];
      const obs = modelFootprintBoxes(objs).map(([a, b, c, d]) => obstacleBox((a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, { modelFootprint: true, ...extra }));
      if (obs.length) addObstacle(obs);
      return obs;
    }

// --- Props: small fixtures placed many times (the town lampposts) ----------------------------------
// A prop file (in metres) at each spot { x, y, z, ry, fallback: [drawn meshes] } in `parent`: the drawn
// meshes stay until the file is in, then hide. opts.mats { '<material name>': material }: the game's own
// material on those meshes (a lamp's globe keeps the material the game lights at dusk); opts.hooks
// { '<material name>': fn }: onBeforeRender for the first spot's first mesh of that material (a hook that
// drives a shared material runs once a frame, as the drawn one did). Returns the spots (each gets .model).
function buildingPropModel(file, parent, spots, opts = {}) {
      if (!parent || !spots || !spots.length || typeof THREE === 'undefined') return spots;
      const { mats = {}, hooks = {} } = opts;
      buildingModelFile(file).then(tmpl => {
        if (!tmpl) return;
        spots.forEach((sp, i) => {
          const copy = tmpl.clone();
          copy.scale.setScalar(1.6);
          copy.position.set(sp.x, sp.y, sp.z);
          copy.rotation.y = sp.ry || 0;
          copy.userData.buildingModel = file;
          const hooked = new Set();
          copy.traverse(o => {
            if (!o.isMesh || !o.material) return;
            const name = o.material.name || '';
            if (mats[name]) o.material = mats[name];
            o.castShadow = false;
            if (i === 0 && hooks[name] && !hooked.has(name)) { o.onBeforeRender = hooks[name]; hooked.add(name); }
          });
          parent.add(copy);
          sp.model = copy;
          (sp.fallback || []).forEach(m => { if (m) m.visible = false; });
        });
      });
      return spots;
    }
// A prop's colliders: its footprint boxes (js/buildingfootprints.js, metres from its origin) at (x, z),
// turned ry, as obstacles in world units. Empty if the footprint is not there.
function buildingPropObstacles(file, x, z, ry = 0, extra = {}) {
      const boxes = typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[file] : null;
      if (!boxes || typeof obstacleBox !== 'function') return [];
      const c = Math.cos(ry), s = Math.sin(ry), k = 1.6;
      return boxes.map(([x0, z0, x1, z1]) => {
        let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
        [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([px, pz]) => {
          const wx = x + (px * c + pz * s) * k, wz = z + (-px * s + pz * c) * k;
          a = Math.min(a, wx); b = Math.min(b, wz); cc = Math.max(cc, wx); d = Math.max(d, wz);
        });
        return obstacleBox((a + cc) / 2, (b + d) / 2, (cc - a) / 2, (d - b) / 2, { footprint: true, prop: file, ...extra });
      });
    }

// A building with a room inside (js/interiors.js): its front and roof groups take the model's front and roof
function buildingModelAttachRoom(key, root, keep) {
      const room = typeof interiorRooms !== 'undefined' ? interiorRooms[key] : null;
      return buildingModelAttach(key, root, { body: root, front: room && room.front, roof: room && room.roof }, keep);
    }

// Load the files of buildings the camera has come near
function buildingModelCheck() {
      if (typeof camera === 'undefined' || !camera) return;
      const p = camera.position;
      buildingModelSites.forEach(site => {
        if (site.state !== 'waiting') return;
        const r = site.root.position;
        if (Math.hypot(r.x - p.x, r.z - p.z) > BUILDING_MODEL_NEAR) return;
        site.state = 'loading';
        buildingModelFile(site.file).then(tmpl => {
          if (!tmpl) { site.state = 'failed'; return; }
          buildingModelApply(site, tmpl);
        });
      });
    }

function buildingModelFile(file) {
      let rec = buildingModelFiles.get(file);
      if (rec) return rec.promise;
      rec = { scene: null, failed: false, promise: null };
      buildingModelFiles.set(file, rec);
      if (typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!buildingModelLoader) buildingModelLoader = new THREE.GLTFLoader();
      rec.promise = new Promise(resolve => {
        const done = () => {
          buildingModelLoading = Math.max(0, buildingModelLoading - 1);
          buildingModelNext();
        };
        buildingModelQueue.push(() => buildingModelLoader.load(BUILDING_MODEL_DIR + file, gltf => {
          try {
            rec.scene = buildingModelMaterials(gltf.scene);
          } catch (e) {
            console.warn('building model', file, e);
            rec.failed = true;
          }
          resolve(rec.scene);
          done();
        }, undefined, () => {
          // A missing or blocked file just means the drawn building stays
          rec.failed = true;
          resolve(null);
          done();
        }));
        buildingModelNext();
      });
      return rec.promise;
    }

function buildingModelNext() {
      while (buildingModelLoading < BUILDING_MODEL_LOADS_AT_ONCE && buildingModelQueue.length) {
        buildingModelLoading++;
        buildingModelQueue.shift()();
      }
    }

// Swap the file's materials for the game's own (shared kit materials, finishes at real size)
const buildingModelFinished = new Map(); // 'fin:<key>|colour' -> material, shared by every model
function buildingModelMaterials(tmpl) {
      const K = typeof bldKit === 'function' ? bldKit() : null;
      tmpl.traverse(o => {
        if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
        const src = o.material, name = src.name || '';
        let m = src, tile = 1.25;
        if (name.startsWith('bld:') && K && K[name.slice(4)]) m = K[name.slice(4)];
        else if (name.startsWith('fin:')) {
          const key = name.slice(4), id = name + '|' + src.color.getHexString();
          tile = BUILDING_MODEL_TILE[key] || 1.25;
          m = buildingModelFinished.get(id);
          if (!m) {
            m = new THREE.MeshStandardMaterial({ color: src.color.clone(), roughness: src.roughness, metalness: src.metalness });
            m.name = name;
            if (typeof finishMaterial === 'function') finishMaterial(m, key);
            buildingModelFinished.set(id, m);
          }
        }
        if (src !== m) src.dispose();
        if ((m.map || m.bumpMap) && typeof worldScaleUVs === 'function') worldScaleUVs(o.geometry, tile);
        o.material = m;
        o.castShadow = true;
        o.receiveShadow = true;
      });
      return tmpl;
    }

// Put the model's parts in place of the drawn shell. A part the file lacks keeps its drawn shell.
function buildingModelApply(site, tmpl) {
      const k = 1.6 / (Math.abs(site.root.scale.x) || 1);
      const { mats = {}, hooks = {}, onPart } = site.opts || {};
      const placed = [];
      Object.entries(site.parts).forEach(([part, p]) => {
        const node = tmpl.getObjectByName(part);
        if (!node) return;
        const copy = node.clone();
        copy.position.set(0, 0, 0);
        copy.quaternion.identity();
        copy.scale.setScalar(k);
        copy.userData.buildingModel = site.file;
        copy.traverse(o => {
          if (!o.isMesh || !o.material) return;
          const name = o.material.name || '';
          if (mats[name]) {
            const [m, tile] = mats[name];
            if ((m.map || m.bumpMap) && typeof worldScaleUVs === 'function') worldScaleUVs(o.geometry, tile || 1.25);
            o.material = m;
          }
          if (hooks[name]) o.onBeforeRender = hooks[name];
        });
        p.host.add(copy);
        p.model = copy;
        placed.push([part, copy]);
      });
      if (!placed.length) { site.state = 'failed'; return; }
      // The drawn shell goes once the model is in (one shell can serve several parts)
      Object.values(site.parts).forEach(p => { if (p.model || site.opts.only) p.shell.visible = false; });
      site.state = 'shown';
      if (typeof onPart === 'function') placed.forEach(([part, copy]) => { try { onPart(part, copy); } catch (e) { console.warn('building model part', e); } });
      document.dispatchEvent(new CustomEvent('kelo-building-model', { detail: { key: site.key, file: site.file } }));
    }
