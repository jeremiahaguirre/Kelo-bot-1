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
        if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(tg);
        const t = trolleys[bay.id] = { id: bay.id, group: tg, obstacles: [], pushing: false, loaded: false, tool: TROLLEY_TOOL };
        loadingBayModel(tg, TROLLEY_FILE, ['body', 'wheels', 'load'], () => trolleyLoad(t, t.loaded));
        trolleyPark(bay);
      });
      buildToteShelf();
      // (its model first: it is never a stand-in that changes)
      const tote = () => { try { trolleyToteRestore(); } catch (e) { console.warn('tote', e); } };
      if (typeof preloadRealModel === 'function') preloadRealModel(TROLLEY_TOTE).then(tote, tote); else tote();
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
      // (where it is goes with the save: read again in the middle of the way, it stands there)
      if (!state.trolleyAt || typeof state.trolleyAt !== 'object') state.trolleyAt = {};
      if (t.id) Object.assign(state.trolleyAt[t.id] || (state.trolleyAt[t.id] = {}), { x, z, ry });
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

// Where he stands behind the handle of a trolley at P: `extra` from it
function trolleyBehind(P, extra) { return { x: P.x - Math.cos(P.ry) * (TROLLEY_HANDLE + extra), z: P.z + Math.sin(P.ry) * (TROLLEY_HANDLE + extra) }; }
function trolleyClear(t) {
      if (!t.obstacles.length) return;
      worldObstacles = worldObstacles.filter(o => !t.obstacles.includes(o));
      obstacleVersion++;
      t.obstacles = [];
    }
// He takes it by the handle where it stands: walks up behind it (the parked deck is an obstacle), both hands on, and only
// then does it move. True once it is in his hands; else it stands where it stood.
async function trolleyTake(bay) {
      const t = trolleys[bay.id], at = { x: t.group.position.x, z: t.group.position.z, ry: t.group.rotation.y };
      if (t.pushing || !(await loadingBayWalk(trolleyBehind(at, 0.95)))) return false;
      trolleyClear(t);
      const hold = trolleyBehind(at, TROLLEY_HOLD - 0.12);   // (as with the barrow, js/pushtools.js pushToolTake)
      if (!(await choreStand(hold.x, hold.z, at.ry + Math.PI / 2, 0.2))) { trolleyPark(bay, true); return false; }
      choreReach(() => trolleyGrips(t));
      await sleep(700);
      for (let i = 0; i < 40 && trolleyPalmsOff(t) > 0.12; i++) await sleep(40);
      if (trolleyPalmsOff(t) > 0.32) { choreLetGo(); trolleyPark(bay, true); return false; }   // (something walked him off meanwhile)
      state.ridingSpeed = 0.6;               // (a loaded trolley at a walk)
      t.heading = state.botRotY || 0; t.lastFrame = 0; t.pull = undefined;
      t.easeFrom = { x: at.x, z: at.z, ry: at.ry, ran: keloClock() };
      t.pushing = true;
      trolleyFollow(t);
      await sleep(TROLLEY_EASE_MS + 50);     // (it is all in his hands before he sets off)
      return t.pushing;
    }
// Let go of it where it stands: it is never moved without him
function trolleyLeave(bay) {
      const t = trolleys[bay.id];
      if (!t || !t.pushing) return;
      choreLetGo();
      state.ridingSpeed = 1;
      trolleyPark(bay, true);
    }
// Pushed so that its deck comes to stand at P
async function trolleyPushTo(P) { const s = trolleyBehind(P, TROLLEY_HOLD); return choreStand(s.x, s.z, P.ry + Math.PI / 2, 0.2); }
async function trolleyBackToBay(bay) {
      const t = trolleys[bay.id];
      if (!(await trolleyPushTo(bay.trolley)) || !t.pushing) return false;
      t.pushing = false;
      await trolleyRollHome(bay);
      choreLetGo();
      state.ridingSpeed = 1;
      trolleyHome(bay);
      return true;
    }

// Walk goods for a shop in from its loading bay on the trolley and bring the trolley back. Nothing calls
// this on its own yet: the shops' deliveries (and the crate pad's) are another machine's routines.
async function loadingBayRun(shopKey, what = 'the shop\'s goods') {
      const bay = (SITE.loadingBays || []).find(b => b.shops.includes(shopKey));
      const door = typeof TOWN_LOCATIONS !== 'undefined' ? TOWN_LOCATIONS[shopKey] : null;
      const t = bay && trolleys[bay.id];
      if (!bay || !door || !t || t.pushing || state.isBusy || state.isPracticing || state.riding) return false;
      state.isBusy = true;
      try {
        state.moodEmoji = '📦';
        state.moodTitle = `Fetching ${what} from the ${bay.name.toLowerCase()}`;
        state.speechBubble = `Picking up ${what} at the ${bay.name.toLowerCase()}.`;
        if (typeof renderAllUI === 'function') renderAllUI();
        trolleyLoad(t, true);
        if (!(await trolleyTake(bay))) return false;
        state.moodTitle = `Wheeling ${what} in on the trolley`;
        if (typeof renderAllUI === 'function') renderAllUI();
        if (!(await loadingBayWalk({ x: door.x, z: door.z + 2.0 }))) return false;
        state.speechBubble = `Unloading ${what}.`;
        await sleep(2500);
        trolleyLoad(t, false);
        state.moodTitle = 'Taking the trolley back';
        return await trolleyBackToBay(bay);
      } finally {
        trolleyLeave(bay);                   // (a walk that failed leaves the trolley where it stands)
        state.ridingSpeed = 1;
        state.isBusy = false;
      }
    }

// --- Supplies for a machine job (BUG-104) ----------------------------------------------------------------------
// More than one thing off the Storehouse shelves for one job (js/machines.js wsFetchSupplies): the yard's trolley stands
// close by with a tote on it. He brings out one thing after the other and puts it in, wheels it all to the Workshop's front
// door, and carries the tote in. The empty trolley he takes back when he is free.
const TROLLEY_DECK_Y = 0.27;               // metres: the top of its deck
function trolleyYard() { return (SITE.loadingBays || []).find(b => b.id === 'east') || null; }
// (nobody has it in his hands; where it and the tote have got to he sees to himself, trolleyReady)
function trolleyFree() {
      const b = trolleyYard(), t = b && trolleys[b.id];
      return Boolean(t && !t.pushing && !trolleyHeld() && !(typeof pushHeld !== 'undefined' && pushHeld));
    }
const TROLLEY_TOTE = 'A tote of workshop supplies';
// The tote is one real thing (BUG-240). It lives on its shelf beside the trolley's park (SITE.toteShelf): he takes it from there onto
// the deck, carries it in to the machine, sets it down there, comes for it afterwards and puts it back on its shelf. Where it is
// goes with the save: state.trolleyTote is null (on its shelf) or { names, held, down }. names: what lies in it; held: in his
// arms; down: { x, y, z, ry, stand, yaw, stop }, where it stands (stop: the stop of a Workshop visit he gets to it by);
// neither: on the trolley's deck. (Older saves have names and held only, or null, and mean the same.)
const TOTE_SHELF_FILE = 'tote-shelf.glb', TOTE_SHELF_Y = 0.68, TOTE_SHELF_OUT = 0.03;   // metres: its board's top (tote_shelf.py); the tote a little to the front
const toteAt = { shelf: null, down: null, stop: null };   // the drawn one on its shelf or where it stands (on the deck: trolleys.east.tote)
const toteIs = o => Boolean(o && o.userData.itemName === TROLLEY_TOTE && o.userData.box);
const toteInArms = () => typeof carriedObject !== 'undefined' && toteIs(carriedObject);
function toteMake() {
      const box = lifeSize(buildItemModel3D(TROLLEY_TOTE, { label: false })), tote = new THREE.Group();
      if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(tote);
      // (the model's own few supplies: what lies in this one is drawn thing by thing)
      box.traverse(o => { if (o.isMesh && o.material && /^(red|white|card|rag)$/.test(o.material.name)) o.visible = false; });
      tote.add(box);
      Object.assign(tote.userData, { itemName: TROLLEY_TOTE, ownSize: true, box });
      box.position.y -= new THREE.Box3().setFromObject(tote, true).min.y;
      return tote;
    }
// Standing by a machine it is drawn when that machine is (the floors above are built and shown only while he is up there)
function toteDownSeen(stop) {
      const def = stop && WORKSHOP_MACHINES[stop.key];
      if (!stop) return true;
      if (!def) return !(stop.floor > 1) || wsViewFloor >= stop.floor;
      const m = (def.building === 'hall' ? hallModels : def.building ? wnModels : wsModels)[stop.key];   // (never built for this)
      if (!m) return false;
      for (let o = m; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; }
      return false;
    }
function toteDownShow(tote) {
      toteAt.down = tote;
      const step = () => {
        if (toteAt.down !== tote) { tote.visible = true; return; }
        const T = state.trolleyTote;
        if (T && T.down) tote.visible = toteDownSeen(T.down.stop);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
function toteShelfSpot() {
      const S = SITE.toteShelf, k = TOTE_SHELF_OUT * 1.6;
      return new THREE.Vector3(S.x + Math.sin(S.ry) * k, loadingBayGround(S.x, S.z) + TOTE_SHELF_Y * 1.6, S.z + Math.cos(S.ry) * k);
    }
function toteOnShelf(tote = toteMake()) {
      state.trolleyTote = null;
      if (tote.parent !== scene) { scene.add(tote); tote.position.copy(toteShelfSpot()); tote.rotation.set(0, SITE.toteShelf.ry, 0); }
      toteAt.shelf = tote;
      return tote;
    }
function buildToteShelf() {
      const S = SITE.toteShelf, g = new THREE.Group();
      g.name = 'toteShelf';
      g.position.set(S.x, loadingBayGround(S.x, S.z), S.z);
      g.rotation.y = S.ry;
      g.scale.setScalar(1.6);
      const drawn = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.4), new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.8 }));
      drawn.position.y = TOTE_SHELF_Y - 0.015;
      g.add(drawn); g.userData.drawn = drawn;
      scene.add(g);
      loadingBayGroups.push(g);
      loadingBayModel(g, TOTE_SHELF_FILE, ['body']);
      const obs = typeof poCrateFootprintObstacles === 'function' ? poCrateFootprintObstacles(TOTE_SHELF_FILE, S.x, S.z, S.ry, { toteShelf: true }) : [];
      if (obs.length && typeof addObstacle === 'function') addObstacle(obs);
    }
// What lies in the tote (lower case), wherever it is
function trolleyToteNames() {
      const b = trolleyYard(), t = b && trolleys[b.id], T = state.trolleyTote;
      return t && T && Array.isArray(T.names) && (t.tote || toteAt.down || (T.held && toteInArms())) ? T.names.map(n => String(n).toLowerCase()) : [];
    }
function trolleyHas(name) { return trolleyToteNames().includes(String(name).toLowerCase()); }
// Read from a save: the tote where it was, with what was in it (only what is really off its shelf)
function trolleyToteRestore() {
      const b = trolleyYard(), t = b && trolleys[b.id];
      let T = state.trolleyTote;
      if (!t) return;
      if (T && typeof T === 'object') {
        const out = storeCopiesOut().map(c => c.name);
        T.names = (Array.isArray(T.names) ? T.names : []).filter(n => { const i = out.indexOf(n); if (i >= 0) out.splice(i, 1); return i >= 0; });
        // (it stands by a machine that has another place now, or nowhere at all: nobody could get to it)
        const D = T.down, m = D && D.stop && typeof WORKSHOP_MACHINES === 'object' ? WORKSHOP_MACHINES[D.stop.key] : null;
        if (D && (![D.x, D.y, D.z].every(Number.isFinite) || (D.stop && !D.stop.stand && !m) || (m && m.at && D.spot && Math.hypot(m.at.x - D.spot.x, m.at.z - D.spot.z) > 0.5))) T = null;
      } else T = null;
      if (!T) { toteOnShelf(); return; }
      state.trolleyTote = T;
      if (T.held) return;                    // (into his arms: trolleyToteAtLoad)
      let tote;
      if (T.down) {
        tote = toteMake();
        scene.add(tote); tote.position.set(T.down.x, T.down.y, T.down.z); tote.rotation.y = T.down.ry || 0;
        toteDownShow(tote);
      } else tote = trolleyToteOn(t, T.names.slice());
      toteFill(tote);
    }
// The things in it drawn again after a load, one after the other as their models come
async function toteFill(tote) {
      try {
        for (const n of state.trolleyTote.names.slice()) {
          if (typeof preloadRealModel === 'function') await preloadRealModel(n).catch(() => null);
          if (!tote.parent || !trolleyHas(n)) continue;
          const o = lifeSize(buildItemModel3D(n, { label: false }));
          o.userData.itemName = n;
          scene.add(o); o.position.set(0, 0, 0);
          const b = new THREE.Box3().setFromObject(o, true), at = trolleyToteSpot(tote, b.getSize(new THREE.Vector3())), c = b.getCenter(new THREE.Vector3());
          o.position.set(at.x - c.x, at.y - b.min.y, at.z - c.z);
          tote.attach(o);
        }
      } catch (e) { console.warn('tote', e); }
    }
// js/jobtools.js jobHeldAtLoad: he had the tote in his arms
function trolleyToteAtLoad() {
      if (!state.trolleyTote || !state.trolleyTote.held) return false;
      const tote = toteMake();
      setCarriedObject(tote, 0, { inHand: true });
      toteFill(tote);
      return true;
    }
// js/kelo-handoff.js: the tote has just left his hands with no place of its own (at the machine, or because he needed his hands):
// there it stands until he comes for it. True: it is ours. `air`: it was not set down first.
function trolleyToteStays(obj, air = false) {
      if (!toteIs(obj)) return false;
      const T = state.trolleyTote, P = keloGroup.position, names = T && Array.isArray(T.names) ? T.names : [];
      if (obj.parent !== scene) scene.attach(obj);
      const to = air ? keloHandoffFront(new THREE.Vector3()) : obj.position.clone(), ry = new THREE.Euler().setFromQuaternion(obj.quaternion, 'YXZ').y;
      if (air) {
        if (!(typeof indoorTrip !== 'undefined' && indoorTrip.active) && typeof keloFloorAt === 'function') to.y = keloFloorAt(to.x, to.z);
        const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
        keloTween(350, k => { if (toteAt.down !== obj) return; obj.position.lerpVectors(p0, to, k * k); obj.quaternion.slerpQuaternions(q0, q1, k); });
      }
      let stop = null, spot = null;
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) {
        const s = toteAt.stop || (typeof workshopTrip !== 'undefined' && workshopTrip.active ? { key: workshopTrip.stop && workshopTrip.stop.key, floor: workshopTrip.floor, stand: { x: P.x - WORKSHOP_SITE.x, z: P.z - WORKSHOP_SITE.z } } : null);
        if (s) stop = JSON.parse(JSON.stringify({ key: s.key || undefined, floor: s.floor, building: s.building, stand: s.stand }));
        const m = stop && stop.key && WORKSHOP_MACHINES[stop.key];
        if (m && m.at) spot = { x: m.at.x, z: m.at.z };
      }
      toteAt.stop = null;
      toteDownShow(obj);
      state.trolleyTote = { names, held: false, down: { x: to.x, y: to.y, z: to.z, ry, stand: { x: P.x, z: P.z }, yaw: keloGroup.rotation.y, stop, spot } };
      trolleyHomeSoon();
      return true;
    }
// What was used up or put away from it at the machine is out of it the first moment nobody looks
function toteClear(tote, now = false) {
      const old = tote.children.filter(o => o.userData.done);
      if (!old.length || !(now || (!(typeof indoorTrip !== 'undefined' && indoorTrip.active) && (typeof farmHaulBoxUnseen !== 'function' || farmHaulBoxUnseen([tote.getWorldPosition(new THREE.Vector3())], 1, 1, true))))) return;
      old.forEach(o => tote.remove(o));
      delete tote.userData.top;
    }
if (typeof perfEvery === 'function') perfEvery(2000, () => {
  const t = trolleyYard() && trolleys[trolleyYard().id];
  for (const o of [toteAt.down, toteAt.shelf, t && t.tote, toteInArms() ? carriedObject : null]) if (o) toteClear(o);
});
// js/machines.js wsSetDownSupplies: these are at the machine now. True: he keeps the tote in his arms (there is
// more in it for later). stop: the stop of the visit he is at.
function toteDeliver(names, stop) {
      const T = state.trolleyTote, tote = toteInArms() ? carriedObject : toteAt.down;
      if (!T || !tote) return false;
      for (const n of names) {
        const i = T.names.findIndex(q => jobSameName(q, n)), o = tote.children.find(q => !q.userData.done && jobSameName(q.userData.itemName, n) && q !== tote.userData.box);
        if (i >= 0) T.names.splice(i, 1);
        if (o) o.userData.done = true;
      }
      toteAt.stop = stop || null;
      return toteInArms() && T.names.length > 0;
    }
// Beside the Workshop's front door, between the wall and the road
function trolleyAtWorkshop() { const S = WORKSHOP_SITE; return { x: S.x + WS_DOORS.person.x - 2.6, z: S.z + S.d / 2 + 1.0, ry: 0 }; }
// The next thing goes into the tote, or lies on top of it when it is too big: the point for the middle of its bottom, in the world
function trolleyToteSpot(t, size) {
      const tote = t.tote || t, b = new THREE.Box3().setFromObject(tote.userData.box, true), fits = Math.max(size.x, size.z) < Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.9 && size.y < (b.max.y - b.min.y);
      const y = fits ? b.min.y + 0.02 : b.max.y + (tote.userData.top || 0);
      if (!fits) tote.userData.top = (tote.userData.top || 0) + size.y;   // (how high they lie on it so far)
      return new THREE.Vector3((b.min.x + b.max.x) / 2, y, (b.min.z + b.max.z) / 2);
    }
function trolleyToteOn(t, names = [], tote = toteMake()) {
      state.trolleyTote = { names, held: false };
      if (tote.parent !== scene) {
        scene.add(tote);
        tote.position.copy(t.group.localToWorld(new THREE.Vector3(0.05, TROLLEY_DECK_Y, 0))); tote.rotation.y = t.group.rotation.y;
      }
      t.group.attach(tote);
      t.tote = tote;
      return tote;
    }
// What he holds, over the side of the deck and into the tote. True once it is in there.
async function trolleyPutIn(t) {
      const o = carriedObject, P = t.group.position, ry = t.group.rotation.y;
      if (!o) return false;
      // (from the side he comes from; else from the other one)
      const sides = [-1, 1].map(k => ({ x: P.x + Math.sin(ry) * 1.15 * k, z: P.z + Math.cos(ry) * 1.15 * k })).sort((a, b) => Math.hypot(a.x - state.botPos.x, a.z - state.botPos.z) - Math.hypot(b.x - state.botPos.x, b.z - state.botPos.z));
      const S = sides.find(q => !pointBlocked(q.x, q.z, q));
      if (!S || !(await trolleyStand(S.x, S.z, Math.atan2(P.x - S.x, P.z - S.z))) || carriedObject !== o) return false;
      const size = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
      let inIt = false;
      const name = o.userData.itemName;
      setCarriedObject(null, 0, { to: trolleyToteSpot(t, size), placed: q => { inIt = true; state.trolleyTote.names.push(name); if (q) { q.userData.itemName = name; t.tote.attach(q); } } });
      await keloHandoffSettled();
      savePersistentBrainState();
      return inIt;
    }
// The tote up into his arms from where it lies, in front of him
async function toteTake(tote) {
      toteAt.shelf = toteAt.down = null;
      tote.visible = true;
      const t = trolleys[trolleyYard().id];
      if (t.tote === tote) t.tote = null;
      state.trolleyTote = { names: state.trolleyTote ? state.trolleyTote.names : [], held: true };
      setCarriedObject(tote, 0, { lies: true });
      await keloHandoffSettled();
      return carriedObject === tote;
    }
// Come to a stand: while he still walks nothing can be set down on its place (js/kelo-handoff.js keloHandoffCan)
async function trolleyStand(x, z, face, tol = 0.2) {
      if (!(await choreStand(x, z, face, tol))) return false;
      for (let i = 0; i < 30 && state.isWalking; i++) await sleep(50);
      return !state.isWalking;
    }
// In front of its shelf: up to it, then the last step in, his toes under the board (it keeps a whole step's room round it
// otherwise, and his hands stopped 15 cm short of the tote). `fn` there; then a step back.
async function toteAtShelf(fn) {
      const S = SITE.toteShelf, out = d => [S.x + Math.sin(S.ry) * d, S.z + Math.cos(S.ry) * d, S.ry + Math.PI];
      if (!(await choreStand(...out(1.02), 0.12))) return false;
      const own = worldObstacles.filter(o => o.toteShelf);
      worldObstacles = worldObstacles.filter(o => !own.includes(o)); obstacleVersion++;
      try { return (await trolleyStand(...out(0.72), 0.06)) && await fn(); } finally {
        const back = out(1.02);
        await choreGo(back[0], back[1], 0.1, 8000);
        if (own.length) addObstacle(own);
      }
    }
async function toteShelve() {
      const o = carriedObject;
      if (!toteIs(o)) return false;
      const there = await toteAtShelf(async () => {
        let on = false;
        if (carriedObject !== o) return false;
        setCarriedObject(null, 0, { to: toteShelfSpot(), placed: q => { on = true; toteOnShelf(q); } });
        await keloHandoffSettled();
        return on;
      });
      savePersistentBrainState();
      return there;
    }
// Into his arms from wherever it stands: the shelf, a machine in the Workshop, the ground
async function toteFetch() {
      if (toteInArms()) return true;
      if (toteAt.shelf) return toteAtShelf(async () => Boolean(toteAt.shelf) && toteTake(toteAt.shelf));
      const D = state.trolleyTote && state.trolleyTote.down, tote = toteAt.down;
      if (!D || !tote) return false;
      if (D.stop) {
        const res = await goIntoWorkshop({ title: 'Fetching the empty tote', stops: [{ ...D.stop, act: async () => {
          const P = indoorTrip.pos;
          if (toteAt.down !== tote || Math.hypot(P.x - D.x, P.z - D.z) > 1.6) return false;
          const up = typeof garageBendTo === 'function' ? await garageBendTo({ x: D.x, y: P.y, z: D.z }, tote) : null;
          try { return await toteTake(tote); } finally { if (up) await up(); }
        } }] });
        return Array.isArray(res) && toteInArms();
      }
      const from = D.stand || { x: D.x, z: D.z + 0.6 };
      return (await trolleyStand(from.x, from.z, Math.atan2(D.x - from.x, D.z - from.z), 0.2)) && toteAt.down === tote && toteTake(tote);
    }
// The trolley at its park with the tote on it, ready for these things (or wherever it stands when they are all in it already)
async function trolleyReady(names) {
      const bay = trolleyYard(), t = trolleys[bay.id];
      if (t.tote && names.every(trolleyHas)) return true;
      if (carriedObject && !toteInArms()) { setCarriedObject(null); await keloHandoffSettled(); }
      if (!t.tote) {
        state.moodTitle = 'Getting the supply tote';
        renderAllUI();
        if (!(await toteFetch()) || !(await trolleyToteDown(t))) return false;
      }
      toteClear(t.tote, true);
      return !(state.trolleyAt && state.trolleyAt[bay.id]) || (await trolleyTake(bay) && await trolleyBackToBay(bay));
    }
// The things of these names, off the shelves and to the Workshop's front door on the trolley, in their tote. The names that are
// there; what went wrong on the way he still carries himself. (trolleyCarryIn takes the tote from there.)
async function trolleySupplies(names) {
      const bay = trolleyYard(), t = trolleys[bay.id], got = [];
      let there = false;
      try {
        if (!(await trolleyReady(names))) return [];
        for (const name of names) {
          if (trolleyHas(name)) { got.push(name); continue; }   // (in it already, from before he was interrupted)
          if (!(await fetchFromStorehouse(name))) break;
          got.push(name);
          state.moodTitle = `Loading the trolley, ${got.length} of ${names.length}`;
          renderAllUI();
          if (!(await trolleyPutIn(t))) break;
        }
        if (names.every(trolleyHas)) {
          state.moodTitle = 'Wheeling the supplies to the Workshop';
          state.speechBubble = `${got.length} things for this job. They ride on the trolley.`;
          renderAllUI();
          const W = trolleyAtWorkshop();
          there = Math.hypot(t.group.position.x - W.x, t.group.position.z - W.z) <= 1 || (await trolleyTake(bay) && await trolleyPushTo(W));
        }
      } finally {
        trolleyLeave(bay);
        trolleyHomeSoon();
      }
      // (not there with all of it: what is in the tote stays there, he takes it back in later)
      return there ? got : got.slice(0, names.length - 1);
    }
// One thing out of the tote into his hands (a sheet for the forklift's pallet, js/machines.js wsLiftHeavySupplies)
async function trolleyTakeOut(name) {
      const t = trolleys[trolleyYard().id], T = state.trolleyTote;
      if (!t.tote || !trolleyHas(name) || carriedObject || !(await trolleyBeside(t)) || !t.tote) return false;
      const o = t.tote.children.find(q => !q.userData.done && q !== t.tote.userData.box && jobSameName(q.userData.itemName, name)) || lifeSize(buildItemModel3D(name, { label: false })), lies = Boolean(o.parent);
      o.userData.itemName = T.names.splice(T.names.findIndex(q => jobSameName(q, name)), 1)[0];
      if (lies) scene.attach(o);
      setCarriedObject(o, 0, lies ? { lies: true } : { from: t.tote.getWorldPosition(new THREE.Vector3()) });
      await keloHandoffSettled();
      return true;
    }
// The tote off the deck and into his arms, for these things in it. True when there is nothing of them on the trolley, too.
async function trolleyCarryIn(names) {
      const t = trolleys[trolleyYard() && trolleyYard().id];
      if (!t || !t.tote || !names.some(trolleyHas)) return true;
      if (carriedObject) { setCarriedObject(null); await keloHandoffSettled(); }
      return (await trolleyBeside(t)) && Boolean(t.tote) && toteTake(t.tote);
    }
function trolleyHomeSoon(delayMs = 5000) { if (typeof doWhenFree === 'function' && (state.trolleyTote || (state.trolleyAt && Object.keys(state.trolleyAt).length))) doWhenFree(trolleyBringHome, { key: 'trolley-home', delayMs }); }
// Beside the trolley, facing it: true when he stands there
async function trolleyBeside(t) {
      const P = t.group.position, ry = t.group.rotation.y, S = [1, -1].map(k => ({ x: P.x + Math.sin(ry) * 1.15 * k, z: P.z + Math.cos(ry) * 1.15 * k })).find(q => !pointBlocked(q.x, q.z, q));
      return Boolean(S) && await trolleyStand(S.x, S.z, Math.atan2(P.x - S.x, P.z - S.z), 0.12);
    }
// The tote out of his arms onto the deck
async function trolleyToteDown(t) {
      const o = carriedObject, names = state.trolleyTote.names;
      if (!(await trolleyBeside(t)) || carriedObject !== o) return false;
      let down = false;
      setCarriedObject(null, 0, { to: t.group.localToWorld(new THREE.Vector3(0.05, TROLLEY_DECK_Y, 0)), placed: q => { down = true; trolleyToteOn(t, names, q); } });
      await keloHandoffSettled();
      return down;
    }
// What is still in the tote goes back on its shelf, one after the other, out of the tote and in at the Storehouse; then the empty
// tote onto its own
async function trolleyUnpack() {
      const bay = trolleyYard(), t = bay && trolleys[bay.id];
      if (!t || !t.tote || (state.trolleyAt && state.trolleyAt[bay.id])) return true;
      if (!keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || state.riding || trolleyHeld()) return false;
      if (storehouseHasPutAway()) await putAwayItems();      // (what he has in his hands first)
      const names = state.trolleyTote.names;
      let got = false;
      if (names.length && !carriedObject) {
        state.isBusy = true;
        try {
          state.moodEmoji = '📦';
          state.moodTitle = 'Taking the supplies out of the tote again';
          state.speechBubble = 'I never got to that job. These go back on their shelves.';
          renderAllUI();
          got = await trolleyTakeOut(names[names.length - 1]);
        } finally { state.isBusy = false; }
        if (got) await putAwayItems();
      }
      if (!names.length && t.tote && !carriedObject && !state.isBusy && !state.isPracticing) {
        state.isBusy = true;
        try {
          state.moodEmoji = '📦';
          state.moodTitle = 'Putting the tote back on its shelf';
          renderAllUI();
          if (await trolleyBeside(t) && t.tote && await toteTake(t.tote)) await toteShelve();
        } finally { state.isBusy = false; }
        if (toteInArms()) trolleyHomeSoon();
      }
      savePersistentBrainState();
      if (t.tote) doWhenFree(trolleyUnpack, { key: 'trolley-unpack', delayMs: got ? 500 : 60000 });
      return true;
    }
// The tote from where it stands and the trolley from where he left it, back to their places
async function trolleyBringHome() {
      const yard = trolleyYard(), away = () => (SITE.loadingBays || []).find(b => state.trolleyAt && state.trolleyAt[b.id] && trolleys[b.id]);
      if (!yard || !trolleys[yard.id]) return true;
      const t = trolleys[yard.id];
      if (state.trolleyTote && !t.tote && !toteAt.down && !toteInArms() && !toteAt.shelf) toteOnShelf();   // (lost sight of: it is where it belongs)
      if (!away() && !state.trolleyTote) return true;
      if (!keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || state.riding || trolleyHeld()) return false;
      state.isBusy = true;
      let done = false;
      const bay = away() || yard;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the yard';
        state.microPose = 'normal';
        state.moodEmoji = '🛒';
        if (carriedObject && !toteInArms() && !(t.tote && storehouseHasPutAway())) { setCarriedObject(null); await keloHandoffSettled(); }
        if (toteInArms() || toteAt.down) {
          state.moodTitle = 'Taking the empty tote back';
          state.speechBubble = 'The tote goes back on its shelf by the trolley.';
          renderAllUI();
          if (!(await toteFetch())) return false;
          // (empty and the trolley at home: straight onto the shelf; else it rides)
          if (!away() && !state.trolleyTote.names.length) return done = await toteShelve();
          if (!(await trolleyToteDown(t))) return false;
        }
        state.moodTitle = 'Taking the trolley back';
        state.speechBubble = 'The trolley goes back to its place by the Storehouse.';
        renderAllUI();
        done = !(state.trolleyAt && state.trolleyAt[bay.id]) || (await trolleyTake(bay) && await trolleyBackToBay(bay));
        savePersistentBrainState();
        return done;
      } finally {
        trolleyLeave(bay);
        state.isBusy = false;
        renderAllUI();
        if (!done) trolleyHomeSoon(120000); else if (t.tote) doWhenFree(trolleyUnpack, { key: 'trolley-unpack', delayMs: 1000 });
      }
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildLoadingBays3D(); trolleyHomeSoon(30000); } catch (e) { console.warn('loading bays init', e); }
  }, 900));
}
