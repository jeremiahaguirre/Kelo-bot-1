// Kelo-bot-1 — js/loadingbays.js
// Loaded after cratepad.js. Loading bays at each end of Main Street and a platform trolley at each
// (2026-12-15). No vehicle drives down Main Street (TOWN_NO_VEHICLES), so goods for the shops are
// unloaded at the edge of town, the west bay on West Road or the yard in the east (where the Post
// Office's crate pad takes the heavy goods), and Kelo walks them in on the trolley (loadingBayRun).
//
// Real-size Blender models (tools/blender/buildings/loading_bay.py, trolley.py; CC0): a 7 x 3.5 m bay
// for a 6 m box van with its sign and trolley park, and a 1200 x 600 mm platform trolley with a load
// of cartons. Colliders are the models' own footprints (js/buildingfootprints.js): the sign post, and
// the parked trolley's deck (taken away while he pushes it). The bay's painted lines follow the drawn
// ground. Drawn stand-ins stay if a file fails.
const LOADING_BAY_FILE = 'loading-bay.glb';
const TROLLEY_FILE = 'trolley.glb';
const TROLLEY_HANDLE = 0.6 * 1.6;       // the handle's distance behind the deck's middle (units)
const TROLLEY_GRIP = [0.2, 0.9];         // his hands on its handle: metres to each side of its middle, and up
const TROLLEY_HOLD = 0.45;              // from the middle of him to the handle while he pushes
// (for js/pushroute.js: from his middle to the handle in units; from the handle on, metres)
const TROLLEY_TOOL = { hold: TROLLEY_HOLD, long: 1.2, wide: 0.6, turn: Math.PI / 2, round: 1.3 };
const loadingBayGroups = [];
const trolleys = {};                    // bay id -> { group, obstacles, pushing }

function loadingBayGround(x, z) {
      const y = typeof terrainMeshHeightAt === 'function' ? terrainMeshHeightAt(x, z) : null;
      return typeof y === 'number' && isFinite(y) ? y : (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : 0);
    }

// Paint on the ground: each vertex of the bay's lines goes to the drawn ground under it (plus 1 cm)
function loadingBayDrape(node, group) {
      group.updateMatrixWorld(true);
      const v = new THREE.Vector3(), inv = new THREE.Matrix4();
      node.traverse(o => {
        if (!o.isMesh) return;
        o.geometry = o.geometry.clone();
        const pos = o.geometry.attributes.position;
        o.updateMatrixWorld(true);
        inv.copy(o.matrixWorld).invert();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          const lift = v.y - group.position.y;          // the line's own thickness above its base
          v.y = loadingBayGround(v.x, v.z) + 0.01 * 1.6 + Math.max(0, lift - 0.008 * 1.6);
          v.applyMatrix4(inv);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        pos.needsUpdate = true;
        o.geometry.computeBoundingSphere();
        if (typeof groundStaysUnder === 'function') groundStaysUnder(`bay:${group.position.x},${group.position.z}:${o.name}`, o.geometry, o.matrixWorld);   // (js/roads.js)
        o.receiveShadow = true;
        o.castShadow = false;
      });
    }

function loadingBayModel(group, file, parts, after) {
      if (typeof buildingModelFile !== 'function') return;
      buildingModelFile(file).then(tmpl => {
        if (!tmpl || !group.parent) return;
        const got = {};
        parts.forEach(p => {
          const node = tmpl.getObjectByName(p);
          if (!node) return;
          const copy = node.clone();
          copy.position.set(0, 0, 0);
          copy.userData.buildingModel = file;
          group.add(copy);
          got[p] = copy;
        });
        if (!Object.keys(got).length) return;
        if (group.userData.drawn) group.userData.drawn.visible = false;
        group.userData.model = got;
        if (after) after(got);
      });
    }

function trolleyDrawn() {
      const g = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.6), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }));
      deck.position.y = 0.255;
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.63, 0.58), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.8 }));
      handle.position.set(-0.58, 0.585, 0);
      g.add(deck, handle);
      return g;
    }

// Park the trolley: at its bay's park, or (here) where it stands now, e.g. when a walk back failed; it is
// never moved without him. Where it stands is saved (state.trolleyAt), so it is there after a reload.
function trolleyPark(bay, here = false) {
      const t = trolleys[bay.id];
      if (!t) return;
      t.pushing = false;
      if (!state.trolleyAt || typeof state.trolleyAt !== 'object') state.trolleyAt = {};
      const saved = state.trolleyAt[bay.id];
      const P = here ? { x: t.group.position.x, z: t.group.position.z, ry: t.group.rotation.y }
        : (saved && [saved.x, saved.z, saved.ry].every(v => typeof v === 'number' && isFinite(v)) ? saved : bay.trolley);
      if (here) state.trolleyAt[bay.id] = P;
      else if (P === bay.trolley) delete state.trolleyAt[bay.id];
      t.group.position.set(P.x, loadingBayGround(P.x, P.z), P.z);
      t.group.rotation.y = P.ry;
      trolleyLoad(t, false);
      if (t.obstacles.length && typeof worldObstacles !== 'undefined') {
        worldObstacles = worldObstacles.filter(o => !t.obstacles.includes(o));
        obstacleVersion++;
      }
      t.obstacles = typeof poCrateFootprintObstacles === 'function' ? poCrateFootprintObstacles(TROLLEY_FILE, P.x, P.z, P.ry, { trolley: bay.id }) : [];
      if (t.obstacles.length && typeof addObstacle === 'function') addObstacle(t.obstacles);
    }
// Back at its bay's park: the saved spot goes
function trolleyHome(bay) {
      if (state.trolleyAt) delete state.trolleyAt[bay.id];
      trolleyPark(bay);
    }

function trolleyLoad(t, on) {
      t.loaded = on;
      const m = t.group.userData.model;
      if (m && m.load) m.load.visible = on;
    }

function buildLoadingBays3D() {
      if (loadingBayGroups.length || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return;
      (SITE.loadingBays || []).forEach(bay => {
        if (bay.model) {
          const g = new THREE.Group();
          g.name = 'loadingBay:' + bay.id;
          g.position.set(bay.x, loadingBayGround(bay.x, bay.z), bay.z);
          g.rotation.y = bay.ry;
          g.scale.setScalar(1.6);
          scene.add(g);
          loadingBayGroups.push(g);
          loadingBayModel(g, LOADING_BAY_FILE, ['bay', 'sign'], got => { if (got.bay) loadingBayDrape(got.bay, g); });
          const obs = typeof poCrateFootprintObstacles === 'function' ? poCrateFootprintObstacles(LOADING_BAY_FILE, bay.x, bay.z, bay.ry, { loadingBay: bay.id }) : [];
          if (obs.length && typeof addObstacle === 'function') addObstacle(obs);
        }
        const tg = new THREE.Group();
        tg.name = 'trolley:' + bay.id;
        tg.scale.setScalar(1.6);
        const drawn = trolleyDrawn();
        tg.add(drawn);
        tg.userData.drawn = drawn;
        scene.add(tg);
        const t = trolleys[bay.id] = { group: tg, obstacles: [], pushing: false, loaded: false, tool: TROLLEY_TOOL };
        loadingBayModel(tg, TROLLEY_FILE, ['body', 'wheels', 'load'], () => trolleyLoad(t, t.loaded));
        trolleyPark(bay);
      });
    }

// While he pushes it the trolley goes ahead of him, its handle in his hands. When he takes it, it eases
// from where it stood into his hands (0.6 s) instead of jumping there.
const TROLLEY_EASE_MS = 600;
// Both his hands on the handle (BUG-104): the arm named "left" hangs at his -x side, js/kelo-body.js
const trolleyHands = { l: new THREE.Vector3(), r: new THREE.Vector3() };
function trolleyGrips(t) {
      const ry = t.group.rotation.y, fx = Math.cos(ry), fz = -Math.sin(ry), P = t.group.position, w = TROLLEY_GRIP[0] * 1.6;
      const x = P.x - fx * TROLLEY_HANDLE, z = P.z - fz * TROLLEY_HANDLE, y = P.y + TROLLEY_GRIP[1] * 1.6;
      trolleyHands.l.set(x - fz * w, y, z + fx * w);
      trolleyHands.r.set(x + fz * w, y, z - fx * w);
      return trolleyHands;
    }
function trolleyPalmsOff(t) {
      const g = trolleyGrips(t);
      if (typeof keloPalmLocal !== 'function' || typeof keloLeftHand === 'undefined' || !keloLeftHand) return 0;
      return Math.max(keloGroup.localToWorld(keloPalmLocal(keloLeftHand, pushV)).distanceTo(g.l), keloGroup.localToWorld(keloPalmLocal(keloRightHand, pushV)).distanceTo(g.r));
    }
// js/motion.js: he turns no faster with it than it swings round
function trolleyHeld() { for (const k in trolleys) if (trolleys[k].pushing) return trolleys[k]; return null; }
function trolleyTurnCap() { for (const k in trolleys) if (trolleys[k].pushing) return Math.PI / 2; return 0; }
const trolleyAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
function trolleyFollow(t) {
      if (!t.pushing) return;
      // its heading follows his (he turns at most 90 degrees a second with it, trolleyTurnCap), never jumping
      const now = performance.now(), dt = Math.min(0.1, (now - (t.lastFrame || now)) / 1000);
      t.lastFrame = now;
      const want = keloGroup ? keloGroup.rotation.y : state.botRotY || 0;
      t.heading = want;
      const r = t.heading, fx = Math.sin(r), fz = Math.cos(r);
      // (drawn in to him while a shoulder is out of reach, as with the mower, js/chores.js)
      const g = trolleyGrips(t), far = Math.max(keloLeftArm.getWorldPosition(pushV).distanceTo(g.l), keloRightArm.getWorldPosition(pushV).distanceTo(g.r));
      t.pull = typeof t.pull === 'number' ? t.pull : TROLLEY_HOLD;
      t.pull += (Math.max(0.3, Math.min(TROLLEY_HOLD, t.pull + 0.72 - far)) - t.pull) * (1 - Math.exp(-9 * dt));
      const d = t.pull + TROLLEY_HANDLE;
      let x = state.botPos.x + fx * d, z = state.botPos.z + fz * d, ry = r - Math.PI / 2;
      const F = t.easeFrom;
      if (F) {
        const k = Math.min(1, F.ran() / TROLLEY_EASE_MS), e = k * k * (3 - 2 * k);
        x = F.x + (x - F.x) * e; z = F.z + (z - F.z) * e; ry = F.ry + trolleyAngle(ry - F.ry) * e;
        if (k >= 1) t.easeFrom = null;
      }
      t.group.position.set(x, loadingBayGround(x, z), z);
      t.group.rotation.y = ry;
      requestAnimationFrame(() => trolleyFollow(t));
    }
// Roll it the last bit into its park (0.5 s), then park it there
function trolleyRollHome(bay) {
      const t = trolleys[bay.id], T = bay.trolley;
      const F = { x: t.group.position.x, z: t.group.position.z, ry: t.group.rotation.y }, ran = keloClock();
      return new Promise(res => {
        const step = () => {
          const k = Math.min(1, ran() / 500), e = k * k * (3 - 2 * k);
          const x = F.x + (T.x - F.x) * e, z = F.z + (T.z - F.z) * e;
          t.group.position.set(x, loadingBayGround(x, z), z);
          t.group.rotation.y = F.ry + trolleyAngle(T.ry - F.ry) * e;
          if (k < 1) requestAnimationFrame(step); else res();
        };
        step();
      });
    }

// Walk to a spot: true only when he is really there (walkTo, js/landscape.js, would also count a spot some
// other routine sent him to meanwhile)
async function loadingBayWalk(spot, tries = 4) {
      if (trolleyHeld()) return choreGo(spot.x, spot.z, 0.35, 240000);
      for (let k = 0; k < tries; k++) {
        state.targetPos = { x: spot.x, z: spot.z };
        await waitForArrival(60000);
        if (Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) < 1.0) return true;
      }
      return false;
    }

// Walk goods for a shop in from its loading bay on the trolley and bring the trolley back. Nothing calls
// this on its own yet: the shops' deliveries (and the crate pad's) are another machine's routines.
async function loadingBayRun(shopKey, what = 'the shop\'s goods') {
      const bay = (SITE.loadingBays || []).find(b => b.shops.includes(shopKey));
      const door = typeof TOWN_LOCATIONS !== 'undefined' ? TOWN_LOCATIONS[shopKey] : null;
      const t = bay && trolleys[bay.id];
      if (!bay || !door || !t || t.pushing || state.isBusy || state.isPracticing || state.riding) return false;
      state.isBusy = true;
      // He takes it by the handle where it stands (its park, or where a walk back left it) and brings it
      // home to the park; he walks up to a spot a little behind the handle (the parked deck is an obstacle)
      const handleOf = (P, extra) => ({ x: P.x - Math.cos(P.ry) * (TROLLEY_HANDLE + extra), z: P.z + Math.sin(P.ry) * (TROLLEY_HANDLE + extra) });
      const at = { x: t.group.position.x, z: t.group.position.z, ry: t.group.rotation.y };
      const unload = { x: door.x, z: door.z + 2.0 };
      let pushed = false;
      try {
        state.moodEmoji = '📦';
        state.moodTitle = `Fetching ${what} from the ${bay.name.toLowerCase()}`;
        state.speechBubble = `Picking up ${what} at the ${bay.name.toLowerCase()}.`;
        if (typeof renderAllUI === 'function') renderAllUI();
        if (!(await loadingBayWalk(handleOf(at, 0.95)))) return false;
        if (t.obstacles.length) {
          worldObstacles = worldObstacles.filter(o => !t.obstacles.includes(o));
          obstacleVersion++;
          t.obstacles = [];
        }
        trolleyLoad(t, true);
        // up to the handle, facing the way it stands, both hands on it; only then does it move
        const hold = handleOf(at, TROLLEY_HOLD - 0.12);   // (as with the barrow, js/pushtools.js pushToolTake)
        if (!(await choreStand(hold.x, hold.z, at.ry + Math.PI / 2, 0.2))) { trolleyPark(bay, true); return false; }
        choreReach(() => trolleyGrips(t));
        await new Promise(res => setTimeout(res, 700));
        for (let i = 0; i < 40 && trolleyPalmsOff(t) > 0.12; i++) await sleep(40);
        if (trolleyPalmsOff(t) > 0.32) { choreLetGo(); trolleyPark(bay, true); return false; }   // (something walked him off meanwhile)
        state.ridingSpeed = 0.6;               // (a loaded trolley at a walk)
        t.heading = state.botRotY || 0; t.lastFrame = 0;
        t.easeFrom = { x: t.group.position.x, z: t.group.position.z, ry: t.group.rotation.y, ran: keloClock() };
        t.pushing = pushed = true;
        trolleyFollow(t);
        await new Promise(res => setTimeout(res, TROLLEY_EASE_MS + 50));       // (it is all in his hands before he sets off)
        state.moodTitle = `Wheeling ${what} in on the trolley`;
        if (typeof renderAllUI === 'function') renderAllUI();
        if (!(await loadingBayWalk(unload))) return false;
        state.speechBubble = `Unloading ${what}.`;
        await new Promise(res => setTimeout(res, 2500));
        trolleyLoad(t, false);
        state.moodTitle = 'Taking the trolley back';
        const park = handleOf(bay.trolley, TROLLEY_HOLD);
        if (!(await choreStand(park.x, park.z, bay.trolley.ry + Math.PI / 2, 0.2))) return false;
        t.lastSnap = Math.hypot(t.group.position.x - bay.trolley.x, t.group.position.z - bay.trolley.z);
        t.pushing = false;
        await trolleyRollHome(bay);
        choreLetGo();
        trolleyHome(bay);
        pushed = false;
        return true;
      } finally {
        // a walk that failed leaves the trolley where it stands (never moved without him)
        if (pushed) { choreLetGo(); trolleyPark(bay, true); }
        state.ridingSpeed = 1;
        state.isBusy = false;
      }
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildLoadingBays3D(); } catch (e) { console.warn('loading bays init', e); }
  }, 900));
}
