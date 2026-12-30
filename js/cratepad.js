// Kelo-bot-1 — js/cratepad.js
// Loaded after escooter.js. The Post Office's crate staging pad (Jeremiah, 2026-12-15): heavy deliveries
// the forklift handles are set down here in a crate on a pallet, beside the Post Office on the yard side,
// so the forklift never drives into the Post Office or the town. It comes in along the yard's aisle
// (SITE.poCratePad.aisle: no bays there) from a turning circle east of the yard, takes the crate and
// goes where it is needed (the run itself: js/forklift.js, the driving-and-hauling machine).
//
// Both are real-size Blender models (tools/blender/buildings/po_crate_pad.py, shipping_crate.py; CC0):
// a 1.6 x 1.56 m slab with one spot for a 1200 x 1000 mm pallet and two guard bollards on the Post
// Office side, and a 1150 x 950 x 900 mm plywood crate on its pallet. Their colliders are the models'
// own footprints (js/buildingfootprints.js, from the Blender pieces), there from the start, not only
// once the file has loaded; a drawn slab and box stand in if a file fails.
//
// state.poCrate: the crate waiting on the pad ({ what, at, name }) or null; name: the thing of his in it.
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
      const conc = floorMaterial('concrete', { size: null, color: 0xaaa69d });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 1.56), conc);
      slab.position.y = 0.03 - 0.09;
      slab.receiveShadow = true;
      g.add(slab);
      return g;
    }
function poCrateDrawnBox() {
      const g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0xd2b48c, roughness: 0.85 });
      const pallet = palletModel('an empty pallet');   // (js/forklift.js, drawn in its units: the openings the forks go in)
      pallet.scale.setScalar(FORKLIFT_SCALE / PO_CRATE_SCALE);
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
        if (!tmpl || (!group.parent && !group.userData.poCrate)) return;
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

// The crate as a thing of its own (on the forks, or standing in the hangar): the same model as on the pad
function poCrateModel() {
      const f = typeof theForklift === 'function' ? theForklift() : null;
      if (f && f.flLine) return lineForkLoadBack(f.flLine);   // (a machine of floor 2's line, out of its crate: js/electronicscrate.js)
      const g = new THREE.Group();
      g.name = 'poCrate';
      g.scale.setScalar(PO_CRATE_SCALE);
      const drawn = poCrateDrawnBox();
      g.add(drawn);
      g.userData.drawn = drawn;
      poCrateMark(g);
      poCrateUseModel(g, PO_CRATE_FILE, 'crate');
      return g;
    }
// (js/forklift.js flUnder: the forks bear on its pallet's boards, 100 mm over its foot, shipping_crate.py)
function poCrateMark(g) { g.userData.poCrate = true; g.userData.isPallet = true; g.userData.forkUnder = 0.1 * PO_CRATE_SCALE / FORKLIFT_SCALE; }

// Show the waiting crate (state.poCrate) on the pad, with its collider, or take both away
function poCrateShow() {
      if (!poCratePadGroup) return;
      // (a machine of floor 2's line has a crate of its own: js/electronicscrate.js)
      const line = typeof lineCrateShow === 'function' && lineCrateShow(), want = Boolean(state.poCrate) && !line;
      if (want && !poCrateGroup) {
        const S = poCratePadSpot();
        const g = new THREE.Group();
        g.name = 'poCrate';
        g.position.set(S.x, S.y, S.z);
        g.scale.setScalar(PO_CRATE_SCALE);
        const drawn = poCrateDrawnBox();
        g.add(drawn);
        g.userData.drawn = drawn;
        poCrateMark(g);
        scene.add(g);
        poCrateGroup = g;
        poCrateUseModel(g, PO_CRATE_FILE, 'crate');
        poCrateObstacles = poCrateFootprintObstacles(PO_CRATE_FILE, S.x, S.z, 0, { poCrate: true });
        if (poCrateObstacles.length && typeof addObstacle === 'function') addObstacle(poCrateObstacles);
      } else if (want) {
        poCrateGroup.userData.emptied = false;   // (the next delivery set down while the emptied one still stood there: a full crate again, gone from the pad when the forks take it)
      } else if (poCrateGroup) {
        // (he has just emptied it by hand: it stands there until he is well away, and is not gone from under his hands)
        if (poCrateGroup.userData.emptied && !line && Math.hypot(state.botPos.x - poCrateGroup.position.x, state.botPos.z - poCrateGroup.position.z) < 24) { setTimeout(poCrateShow, 1500); return poCrateGroup; }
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
function poCratePadPut(what, name = null) {
      if (state.poCrate) return false;
      if (state.workshop && state.workshop.line) delete state.workshop.line.empty;   // (the empty crate goes back with it)
      state.poCrate = { what: String(what || 'a delivery').slice(0, 80), at: Date.now(), name };
      poCrateShow();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return true;
    }
function poCratePadTake() {
      const c = state.poCrate || null;
      if (!c) return null;
      state.poCrate = null;
      if (c.name) workshopState().crateOnForks = c.name;
      poCrateShow();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      return c;
    }

// --- Heavy goods he asked for come in a crate ------------------------------------------------------------
// Powder in 10 kg flasks, a 50 lb bag of cullet, a titanium plate or a steel block is not carried through town: the supplier sets it down on the
// pad in its crate, he takes only the delivery slip at the Post Office, and the forklift brings it to the hangar.
// It counts as kept in the Workshop (so it never goes on a Storehouse shelf), but no job uses it before it is
// there. Sheets don't fit this crate and castings have their own skid (js/workshopnorth.js). Without a forklift,
// or with a crate on the pad already, it comes as any other parcel.
const PO_CRATE_SUPPLIES = ['pa12', 'steelPowder', 'tiPowder', 'bjPowder', 'glassBatch', 'tiStock', 'steelStock'];
function poCrateLabel(name) {
      if (typeof WORKSHOP_SUPPLIES === 'undefined') return null;
      const key = PO_CRATE_SUPPLIES.find(k => WORKSHOP_SUPPLIES[k] && WORKSHOP_SUPPLIES[k].re.test(String(name || '')));
      const s = key && WORKSHOP_SUPPLIES[key];
      if (!s || (typeof isMadeThing === 'function' && isMadeThing(name))) return null;
      return String(s.label || name).replace(/^an?\s+/i, '');
    }
function poCrateTakes(name) {
      return Boolean(!state.poCrate && typeof theForklift === 'function' && theForklift() && poCrateLabel(name));
    }
function poCrateFetchSoon() {
      if (typeof doWhenFree === 'function' && typeof forkliftFetchPoCrate === 'function') doWhenFree(() => forkliftFetchPoCrate(), { key: 'po-crate' });
    }
function poCrateDeliver(name) {
      const at = state.unstoredItems.indexOf(name);
      if (at < 0 || !poCrateTakes(name) || !poCratePadPut(poCrateLabel(name), name)) return false;
      state.unstoredItems.splice(at, 1);
      const w = workshopState(), k = String(name).toLowerCase();
      if (!w.kept || typeof w.kept !== 'object') w.kept = {};
      w.kept[k] = (Number(w.kept[k]) || 0) + 1;
      if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
      poCrateFetchSoon();
      return true;
    }
// Still on its way: on the pad, or in the crate on the forks
function poCrateAway(name) {
      const n = String(name || '').toLowerCase(), v = typeof theForklift === 'function' ? theForklift() : null;
      const w = workshopState();
      return Boolean((state.poCrate && String(state.poCrate.name || '').toLowerCase() === n) || (v && v.flCrate && String(w.crateOnForks || '').toLowerCase() === n));
    }
if (typeof receiveItem === 'function') {
  const crateBaseReceive = receiveItem;
  receiveItem = function (name, category, from, note = '', extra = {}) {
      if (extra.type !== 'request' || !poCrateLabel(name)) return crateBaseReceive(name, category, from, note, extra);
      return crateBaseReceive(name, category, from, note, { ...extra, onReceived: () => { poCrateDeliver(String(name).trim().slice(0, 80)); extra.onReceived?.(); } });
    };
}
// A job that needs what is in the crate waits until the forklift has brought it
if (typeof wsFetchSupplies === 'function') {
  const crateBaseFetch = wsFetchSupplies;
  wsFetchSupplies = async function (def, job = {}) {
      const away = jobNeeds(def, job).map(k => wsSupplyItemName(k)).find(n => n && poCrateAway(n) && keptInWorkshop(n) <= 1);
      if (away) { poCrateFetchSoon(); return { ok: false, fetched: [] }; }
      return crateBaseFetch(def, job);
    };
}
// Up to the crate, both hands along the edge of its lid while he works it open (he stood a step off with hanging arms and the crate was gone)
async function poCrateOpenByHand(c) {
      const g = poCrateGroup; if (!g || typeof setKeloReach !== 'function' || typeof keloGroup === 'undefined' || !keloGroup) return;
      const b = new THREE.Box3().setFromObject(g), p = state.botPos, m = b.getCenter(new THREE.Vector3()), side = Math.abs(p.x - m.x) / (b.max.x - b.min.x) > Math.abs(p.z - m.z) / (b.max.z - b.min.z), sx = Math.sign(p.x - m.x) || 1, sz = Math.sign(p.z - m.z) || 1;
      await keloGoTo(side ? { x: (sx > 0 ? b.max.x : b.min.x) + sx * 0.5, z: m.z } : { x: m.x, z: (sz > 0 ? b.max.z : b.min.z) + sz * 0.5 }, 8000, 0.2);
      state.botRotY = Math.atan2(side ? -sx : 0, side ? 0 : -sz); const l = new THREE.Vector3(), r = new THREE.Vector3(), t0 = Date.now(), y = Math.min(b.max.y + 0.03, keloGroup.position.y + 1.75);
      const at = (o, k, t) => { const h = keloGroup.rotation.y, a = k * (0.22 + 0.1 * Math.sin(t / 1300)); o.set(side ? (sx > 0 ? b.max.x : b.min.x) : keloGroup.position.x + Math.cos(h) * a, y + 0.03 * Math.max(0, Math.sin(t / 380 + k)), side ? keloGroup.position.z - Math.sin(h) * a : (sz > 0 ? b.max.z : b.min.z)); return o; };
      const fn = () => { const t = Date.now() - t0; return { l: at(l, 1, t), r: at(r, -1, t) }; };
      setKeloReach(fn, 9000, { held: true }); try { await sleep(7000); } finally { clearKeloReach(fn); }
      g.userData.emptied = true;
    }
// The forklift can't get to it three times running: he fetches it himself, as he would any parcel
const PO_CRATE_TRIES = 3;
async function poCrateCarryByHand() {
      const c = state.poCrate;
      if (!c || !c.name || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      const S = poCratePadSpot();
      state.isPracticing = true;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = "the Post Office's crate pad";
        state.moodEmoji = '📦';
        state.moodTitle = `Unpacking the crate of ${c.what}`.slice(0, 80);
        state.speechBubble = `The forklift can't get to the crate of ${c.what}. I'll open it here and take it in myself.`;
        state.targetPos = { x: S.x + 1.6, z: S.z };
        renderAllUI();
        if ((await waitForArrival(90000)) === false || Math.hypot(state.botPos.x - S.x, state.botPos.z - S.z) > 3 || state.poCrate !== c) return false;
        await poCrateOpenByHand(c);
        if (state.poCrate !== c) return false;
        const w = workshopState(), k = c.name.toLowerCase();
        if (w.kept && w.kept[k] > 1) w.kept[k] -= 1; else if (w.kept) delete w.kept[k];
        state.poCrate = null;
        poCrateShow();
        state.unstoredItems.push(c.name);
        if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
        savePersistentBrainState();
        if (typeof putAwayItems === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
        return true;
      } finally { state.isPracticing = false; renderAllUI(); }
    }
if (typeof forkliftFetchPoCrate === 'function') {
  const crateBaseFetchRun = forkliftFetchPoCrate;
  forkliftFetchPoCrate = async function (...args) {
      const c = state.poCrate, v = theForklift();
      if ((c && c.line) || (v && v.flLine)) return lineBringIn();
      if (c && c.name && (c.tries || 0) >= PO_CRATE_TRIES) return poCrateCarryByHand();
      const free = forkliftPoCrateWaiting() && !forkliftBusy && !(state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping);
      const r = await crateBaseFetchRun(...args);
      // (it only made room for it, or waits for room: no try lost, and straight on when there is some)
      if (r === 'made room') { poCrateFetchSoon(); return false; }
      if (r === 'no room') {
        // (every place holds goods of his: it waits there; asked for again and again, he opens it on the pad and takes it in himself)
        if (c && c.name && state.poCrate === c && (c.noRoom = (c.noRoom || 0) + 1) >= PO_CRATE_TRIES) return poCrateCarryByHand();
        return false;
      }
      if (r === false && free && c && state.poCrate === c) c.tries = (c.tries || 0) + 1;
      if (r === true) delete workshopState().crateOnForks;
      return r;
    };
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try {
      if (state.poCrate && (typeof state.poCrate !== 'object' || Array.isArray(state.poCrate))) state.poCrate = null;
      buildPoCratePad3D();
      if (state.poCrate && forkliftPoCrateWaiting()) poCrateFetchSoon();
    } catch (e) { console.warn('crate pad init', e); }
  }, 900));
}
