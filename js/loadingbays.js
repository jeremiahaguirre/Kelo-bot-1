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
        const t = trolleys[bay.id] = { id: bay.id, group: tg, obstacles: [], pushing: false, loaded: false, tool: TROLLEY_TOOL };
        loadingBayModel(tg, TROLLEY_FILE, ['body', 'wheels', 'load'], () => trolleyLoad(t, t.loaded));
        trolleyPark(bay);
      });
      trolleyToteRestore();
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
// (`names`: a tote with nothing but things for this job in it, left from before he was interrupted, is used wherever it stands)
function trolleyFree(names = []) {
      const b = trolleyYard(), t = b && trolleys[b.id], low = names.map(n => n.toLowerCase());
      if (!t || t.pushing || trolleyHeld() || (typeof pushHeld !== 'undefined' && pushHeld)) return false;
      return t.tote ? trolleyToteNames().every(n => low.includes(n)) : !(state.trolleyAt && state.trolleyAt[b.id]);
    }
const TROLLEY_TOTE = 'A tote of workshop supplies';
// What lies in the tote (lower case), on the trolley or in his arms: state.trolleyTote { names, held }
function trolleyToteNames() {
      const b = trolleyYard(), t = b && trolleys[b.id], T = state.trolleyTote;
      return t && T && Array.isArray(T.names) && (t.tote || (T.held && typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.itemName === TROLLEY_TOTE)) ? T.names.map(n => String(n).toLowerCase()) : [];
    }
function trolleyHas(name) { return trolleyToteNames().includes(String(name).toLowerCase()); }
// Read from a save: the tote stands on the trolley with what was in it (only what is really off its shelf)
function trolleyToteRestore() {
      const b = trolleyYard(), t = b && trolleys[b.id], T = state.trolleyTote;
      if (!t || !T) return;
      const out = storeCopiesOut().map(c => c.name);
      T.names = (Array.isArray(T.names) ? T.names : []).filter(n => { const i = out.indexOf(n); if (i >= 0) out.splice(i, 1); return i >= 0; });
      if (!T.names.length) { state.trolleyTote = null; return; }
      if (T.held) return;                    // (into his arms: trolleyToteAtLoad)
      const tote = trolleyToteOn(t, T.names.slice()), names = T.names.slice();
      (async () => {
        for (const n of names) {
          if (typeof preloadRealModel === 'function') await preloadRealModel(n).catch(() => null);
          if (t.tote !== tote || !trolleyHas(n)) continue;
          const o = lifeSize(buildItemModel3D(n, { label: false })), at = trolleyToteSpot(t, new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3()));
          o.userData.itemName = n;
          scene.add(o); o.position.set(0, 0, 0);
          o.position.copy(at).sub(new THREE.Box3().setFromObject(o, true).getCenter(new THREE.Vector3()));
          tote.attach(o);
        }
      })().catch(e => console.warn('tote', e));
    }
// js/jobtools.js jobHeldAtLoad: he had the tote in his arms
function trolleyToteAtLoad() {
      if (!state.trolleyTote || !state.trolleyTote.held || !state.trolleyTote.names.length) return false;
      setCarriedObject(buildItemModel3D(TROLLEY_TOTE, { label: false }), 0, { inHand: true });
      carriedObject.userData.itemName = TROLLEY_TOTE;
      return true;
    }
// Beside the Workshop's front door, between the wall and the road
function trolleyAtWorkshop() { const S = WORKSHOP_SITE; return { x: S.x + WS_DOORS.person.x - 2.6, z: S.z + S.d / 2 + 1.0, ry: 0 }; }
// The next thing goes into the tote, or lies on top of it when it is too big: the point for its middle, in the world
function trolleyToteSpot(t, size) {
      const b = new THREE.Box3().setFromObject(t.tote.userData.box, true), fits = Math.max(size.x, size.z) < Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.9 && size.y < (b.max.y - b.min.y);
      const y = fits ? b.min.y + 0.05 + size.y / 2 : (t.tote.userData.top || b.max.y) + size.y / 2;
      if (!fits) t.tote.userData.top = y + size.y / 2;
      return new THREE.Vector3((b.min.x + b.max.x) / 2, y, (b.min.z + b.max.z) / 2);
    }
function trolleyToteOn(t, names = []) {
      state.trolleyTote = { names, held: false };
      const box = lifeSize(buildItemModel3D('A tote of workshop supplies', { label: false })), tote = new THREE.Group();
      tote.add(box);
      Object.assign(tote.userData, { itemName: 'A tote of workshop supplies', ownSize: true, box });
      const b = new THREE.Box3().setFromObject(tote, true);
      box.position.y -= b.min.y;
      const at = t.group.localToWorld(new THREE.Vector3(0.05, TROLLEY_DECK_Y, 0));
      scene.add(tote);
      tote.position.copy(at); tote.rotation.y = t.group.rotation.y;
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
      if (!S || !(await choreStand(S.x, S.z, Math.atan2(P.x - S.x, P.z - S.z), 0.2)) || carriedObject !== o) return false;
      const size = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
      let inIt = false;
      const name = o.userData.itemName;
      setCarriedObject(null, 0, { to: trolleyToteSpot(t, size), placed: q => { inIt = true; state.trolleyTote.names.push(name); if (q) { q.userData.itemName = name; t.tote.attach(q); } } });
      await keloHandoffSettled();
      savePersistentBrainState();
      return inIt;
    }
// The things of these names, off the shelves and to the Workshop's front door on the trolley, then in his arms in their tote.
// The names he has got with him; what went wrong on the way he still carries himself.
async function trolleySupplies(names) {
      const bay = trolleyYard(), t = trolleys[bay.id], got = [];
      try {
        for (const name of names) {
          if (trolleyHas(name)) { got.push(name); continue; }   // (in it already, from before he was interrupted)
          if (!(await fetchFromStorehouse(name))) break;
          got.push(name);
          if (!t.tote) trolleyToteOn(t);
          state.moodTitle = `Loading the trolley, ${got.length} of ${names.length}`;
          renderAllUI();
          if (!(await trolleyPutIn(t))) break;
        }
        const all = names.every(trolleyHas);
        if (all) {
          state.moodTitle = 'Wheeling the supplies to the Workshop';
          state.speechBubble = `${got.length} things for this job. They ride on the trolley.`;
          renderAllUI();
          const W = trolleyAtWorkshop();
          if (Math.hypot(t.group.position.x - W.x, t.group.position.z - W.z) > 1 && await trolleyTake(bay)) { await trolleyPushTo(W); trolleyLeave(bay); }
        }
        // the tote off the deck and into his arms, from beside it, wherever the trolley has got to
        if (all && !carriedObject) {
          const P = t.group.position, ry = t.group.rotation.y, S = [1, -1].map(k => ({ x: P.x + Math.sin(ry) * 1.15 * k, z: P.z + Math.cos(ry) * 1.15 * k })).find(q => !pointBlocked(q.x, q.z, q));
          if (S) await choreStand(S.x, S.z, Math.atan2(P.x - S.x, P.z - S.z), 0.2);
          const tote = t.tote;
          t.tote = null; state.trolleyTote.held = true;
          scene.attach(tote);
          setCarriedObject(tote, 0, { from: tote.getWorldPosition(new THREE.Vector3()) });
          await keloHandoffSettled();
        }
      } finally {
        trolleyLeave(bay);
        trolleyHomeSoon();
      }
      // (not all of it with him: what is in the tote stays there, he takes it back in later)
      return state.trolleyTote && state.trolleyTote.held && jobToolInHand() === TROLLEY_TOTE ? got : got.slice(0, names.length - 1);
    }
function trolleyHomeSoon(delayMs = 5000) { if (typeof doWhenFree === 'function' && (state.trolleyTote || (state.trolleyAt && Object.keys(state.trolleyAt).length))) doWhenFree(trolleyBringHome, { key: 'trolley-home', delayMs }); }
// Beside the trolley, facing it: true when he stands there
async function trolleyBeside(t) {
      const P = t.group.position, ry = t.group.rotation.y, S = [1, -1].map(k => ({ x: P.x + Math.sin(ry) * 1.15 * k, z: P.z + Math.cos(ry) * 1.15 * k })).find(q => !pointBlocked(q.x, q.z, q));
      return Boolean(S) && await choreStand(S.x, S.z, Math.atan2(P.x - S.x, P.z - S.z), 0.2);
    }
// The tote out of his arms onto the deck again (the job it was for never began)
async function trolleyToteDown(t) {
      const o = carriedObject, names = state.trolleyTote.names;
      if (!(await trolleyBeside(t)) || carriedObject !== o) return false;
      const size = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3()), at = t.group.localToWorld(new THREE.Vector3(0.05, TROLLEY_DECK_Y, 0));
      let down = false;
      at.y += size.y / 2;
      setCarriedObject(null, 0, { to: at, placed: q => { down = true; if (q && q.parent) q.parent.remove(q); state.trolleyTote = { names, held: false }; trolleyToteRestore(); } });
      await keloHandoffSettled();
      return down;
    }
// What is still in the tote goes back on its shelf, one after the other, out of the tote and in at the Storehouse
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
          if (await trolleyBeside(t)) {
            const name = names[names.length - 1], o = t.tote.children.find(q => q.userData.itemName === name) || lifeSize(buildItemModel3D(name, { label: false })), from = (o.parent ? o : t.tote).getWorldPosition(new THREE.Vector3());
            if (o.parent) scene.attach(o);
            o.userData.itemName = name;
            names.pop(); got = true;
            setCarriedObject(o, 0, { from });
            await keloHandoffSettled();
          }
        } finally { state.isBusy = false; }
        if (got) await putAwayItems();
      }
      if (!names.length) { t.group.remove(t.tote); t.tote = null; state.trolleyTote = null; }
      savePersistentBrainState();
      if (t.tote) doWhenFree(trolleyUnpack, { key: 'trolley-unpack', delayMs: got ? 500 : 60000 });
      return true;
    }
// The empty trolley from where he left it back to its place
async function trolleyBringHome() {
      const inArms = jobToolInHand() === TROLLEY_TOTE;
      if (state.trolleyTote && !inArms && !trolleyToteNames().length) state.trolleyTote = null;   // (it was set down at the machine)
      const bay = (SITE.loadingBays || []).find(b => state.trolleyAt && state.trolleyAt[b.id] && trolleys[b.id]) || (state.trolleyTote ? trolleyYard() : null);
      if (!bay || !trolleys[bay.id]) return true;
      if (!keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || state.riding || trolleyHeld()) return false;
      state.isBusy = true;
      let done = false;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the yard';
        state.microPose = 'normal';
        state.moodEmoji = '🛒';
        state.moodTitle = 'Taking the trolley back';
        state.speechBubble = 'The trolley goes back to its place by the Storehouse.';
        renderAllUI();
        if (state.trolleyTote && inArms) { if (!(await trolleyToteDown(trolleys[bay.id]))) return false; }
        else if (typeof setCarriedObject === 'function' && !(trolleys[bay.id].tote && storehouseHasPutAway())) { setCarriedObject(null); await keloHandoffSettled(); }
        done = !(state.trolleyAt && state.trolleyAt[bay.id]) || (await trolleyTake(bay) && await trolleyBackToBay(bay));
        savePersistentBrainState();
        return done;
      } finally {
        trolleyLeave(bay);
        state.isBusy = false;
        renderAllUI();
        if (!done) trolleyHomeSoon(120000); else if (trolleys[bay.id].tote) doWhenFree(trolleyUnpack, { key: 'trolley-unpack', delayMs: 1000 });
      }
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildLoadingBays3D(); trolleyHomeSoon(30000); } catch (e) { console.warn('loading bays init', e); }
  }, 900));
}
