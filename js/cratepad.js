// Kelo-bot-1 — js/cratepad.js
// Loaded after escooter.js. The Post Office's crate staging pad (Jeremiah, 2026-12-15): heavy deliveries
// the forklift handles are set down here in a crate on a pallet, beside the Post Office on the yard side,
// so the forklift never drives into the Post Office or the town. It comes in along the yard's middle row
// (SITE.poCratePad.aisle: no bays there) from a turning circle east of the yard, takes the crate and
// goes where it is needed (the run itself: js/forklift.js, the driving-and-hauling machine).
//
// Both are real-size Blender models (tools/blender/buildings/po_crate_pad.py, shipping_crate.py; CC0):
// a 1.6 x 1.56 m slab with one spot for a 1200 x 1000 mm pallet and two guard bollards on the Post
// Office side, and a 1150 x 950 x 900 mm plywood crate on its pallet. Their colliders are the models'
// own footprints (js/buildingfootprints.js, from the Blender pieces), there from the start, not only
// once the file has loaded; a drawn slab and box stand in if a file fails.
//
// state.poCrate: the crate waiting on the pad ({ what, at }) or null.
const PO_CRATE_PAD_FILE = 'po-crate-pad.glb';
const PO_CRATE_FILE = 'shipping-crate.glb';
const PO_CRATE_SCALE = 1.6;          // the models are in metres
let poCratePadGroup = null, poCrateGroup = null;
let poCratePadObstacles = [], poCrateObstacles = [];

// Where the pallet sits and the way the forklift faces to take it (flFwd(ry) points its forks west)
function poCratePadSpot() {
      const C = SITE.poCratePad;
      return { x: C.x + C.spotDx, z: C.z, ry: C.ry, y: poCratePadTopY() };
    }

// The slab rests on the drawn ground: its top is 0.03 m over the highest of its corners and middle, and
// it goes 0.18 m down, so a slope under it leaves no gap (measured in tests/po-crate-pad.test.js)
let poCratePadBaseY = null;
function poCratePadGroundY() {
      if (poCratePadBaseY !== null) return poCratePadBaseY;
      const C = SITE.poCratePad, hx = 0.8 * PO_CRATE_SCALE, hz = 0.78 * PO_CRATE_SCALE;
      const at = (x, z) => {
        const y = typeof terrainMeshHeightAt === 'function' ? terrainMeshHeightAt(x, z) : null;
        return typeof y === 'number' && isFinite(y) ? y : (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : 0);
      };
      const ys = [[0, 0], [-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].map(([dx, dz]) => at(C.x + dx, C.z + dz));
      if (ys.some(y => typeof y !== 'number' || !isFinite(y))) return 0;
      poCratePadBaseY = Math.max(...ys);
      return poCratePadBaseY;
    }
function poCratePadTopY() { return poCratePadGroundY() + 0.03 * PO_CRATE_SCALE; }

// A model's footprint boxes (metres, from its origin) as obstacles at (x, z), turned ry about the vertical
function poCrateFootprintObstacles(file, x, z, ry, extra) {
      const boxes = typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[file] : null;
      if (!boxes || typeof obstacleBox !== 'function') return [];
      const c = Math.cos(ry), s = Math.sin(ry), k = PO_CRATE_SCALE;
      return boxes.map(([x0, z0, x1, z1]) => {
        let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
        [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([px, pz]) => {
          // three.js rotation about y: x' = x cos + z sin, z' = -x sin + z cos
          const wx = x + (px * c + pz * s) * k, wz = z + (-px * s + pz * c) * k;
          a = Math.min(a, wx); b = Math.min(b, wz); cc = Math.max(cc, wx); d = Math.max(d, wz);
        });
        return obstacleBox((a + cc) / 2, (b + d) / 2, (cc - a) / 2, (d - b) / 2, { footprint: true, placeR: -Infinity, ...extra });
      });
    }

function poCratePadDrawnSlab() {
      const g = new THREE.Group();
      const conc = new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.92 });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 1.56), conc);
      slab.position.y = 0.03 - 0.09;
      slab.receiveShadow = true;
      g.add(slab);
      return g;
    }
function poCrateDrawnBox() {
      const g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.85 });
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.144, 1.0), wood);
      pallet.position.y = 0.072;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.95), wood);
      box.position.y = 0.144 + 0.45;
      box.castShadow = true;
      g.add(pallet, box);
      return g;
    }

// The file's model takes the drawn stand-in's place once it has loaded (the stand-in stays if it fails)
function poCrateUseModel(group, file, part) {
      if (typeof buildingModelFile !== 'function') return;
      buildingModelFile(file).then(tmpl => {
        if (!tmpl || !group.parent) return;
        const node = tmpl.getObjectByName(part);
        if (!node) return;
        const copy = node.clone();
        copy.position.set(0, 0, 0);
        copy.userData.buildingModel = file;
        group.userData.drawn.visible = false;
        group.add(copy);
        group.userData.model = copy;
      });
    }

function buildPoCratePad3D() {
      if (poCratePadGroup || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return poCratePadGroup;
      const C = SITE.poCratePad;
      const g = new THREE.Group();
      g.name = 'poCratePad';
      g.position.set(C.x, poCratePadGroundY(), C.z);
      g.scale.setScalar(PO_CRATE_SCALE);
      const drawn = poCratePadDrawnSlab();
      g.add(drawn);
      g.userData.drawn = drawn;
      scene.add(g);
      poCratePadGroup = g;
      poCrateUseModel(g, PO_CRATE_PAD_FILE, 'pad');
      poCratePadObstacles = poCrateFootprintObstacles(PO_CRATE_PAD_FILE, C.x, C.z, 0, { poCratePad: true });
      if (poCratePadObstacles.length && typeof addObstacle === 'function') addObstacle(poCratePadObstacles);
      poCrateShow();
      return g;
    }

// Show the waiting crate (state.poCrate) on the pad, with its collider, or take both away
function poCrateShow() {
      if (!poCratePadGroup) return;
      const want = Boolean(state.poCrate);
      if (want && !poCrateGroup) {
        const S = poCratePadSpot();
        const g = new THREE.Group();
        g.name = 'poCrate';
        g.position.set(S.x, S.y, S.z);
        g.scale.setScalar(PO_CRATE_SCALE);
        const drawn = poCrateDrawnBox();
        g.add(drawn);
        g.userData.drawn = drawn;
        scene.add(g);
        poCrateGroup = g;
        poCrateUseModel(g, PO_CRATE_FILE, 'crate');
        poCrateObstacles = poCrateFootprintObstacles(PO_CRATE_FILE, S.x, S.z, 0, { poCrate: true });
        if (poCrateObstacles.length && typeof addObstacle === 'function') addObstacle(poCrateObstacles);
      } else if (!want && poCrateGroup) {
        scene.remove(poCrateGroup);
        poCrateGroup = null;
        if (poCrateObstacles.length && typeof worldObstacles !== 'undefined') {
          worldObstacles = worldObstacles.filter(o => !poCrateObstacles.includes(o));
          if (typeof obstacleVersion !== 'undefined') obstacleVersion++;
        }
        poCrateObstacles = [];
      }
      return poCrateGroup;
    }

// A delivery sets a crate down on the pad (false if one is already waiting); the forklift takes it
function poCratePadPut(what) {
      if (state.poCrate) return false;
      state.poCrate = { what: String(what || 'a delivery').slice(0, 80), at: Date.now() };
      poCrateShow();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
function poCratePadTake() {
      const c = state.poCrate || null;
      if (!c) return null;
      state.poCrate = null;
      poCrateShow();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return c;
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try {
      if (state.poCrate && (typeof state.poCrate !== 'object' || Array.isArray(state.poCrate))) state.poCrate = null;
      buildPoCratePad3D();
    } catch (e) { console.warn('crate pad init', e); }
  }, 900));
}
