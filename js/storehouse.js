// Kelo-bot-1 — js/storehouse.js
// Loaded after items3d.js. Kelo-1's Storehouse: a barn with an open front where everything he
// owns sits on shelves as its real 3D model (names appear on hover). After he picks up his mail
// he carries new things over and puts them away, and before digging or practising a hobby he
// stops by to grab the tool he needs.

// Modelled in its own units (STOREHOUSE_MODEL) and scaled up to real size: a bay doorway 2.7 m high
// (under its 0.5 m header), walls 3.2 m. x, z, w, d and wallH are in world units. Everything inside (shelf slots, the
// stairwell, the basements, his walk) is in the model's units, so it all scales with the group;
// the things on the shelves are shown at their own size (shelfHolderFor).
const STOREHOUSE_SCALE = 1.6;
const STOREHOUSE_MODEL = { w: 5.2, d: 3.6, wallH: 3.2 };   // a 3.2 m storey (real size, 2026-12-14)
const STOREHOUSE = { x: MAP_LAYOUT.storehouse.x, z: MAP_LAYOUT.storehouse.z, w: 5.2 * STOREHOUSE_SCALE, d: 3.6 * STOREHOUSE_SCALE, wallH: STOREHOUSE_MODEL.wallH * STOREHOUSE_SCALE };
// 36 slots a floor, as every save before 5 Dec 2026 counted them (a copy's floor is slot / 36): one rack along
// the back, 4 tiers of 9 bays, all of it inside the stacker crane's rail. The model is drawn in metres and
// scaled 1.6 into the world (1.6 units a metre): a bay is 0.48 m (0.77 world units) wide, and a thing gets
// 0.45 m (SHELF_FIT.w, 0.72 world units) of it.
const STORE_TIERS = 4, STORE_BAYS = 9, STORE_SLOTS_PER_FLOOR = STORE_TIERS * STORE_BAYS;
const STORE_RACK_LEN = STOREHOUSE_MODEL.w - 0.86;   // 4.34 model units: 4.34 m
const SHELF_SLOT = STORE_RACK_LEN / STORE_BAYS;
// The room a thing has in its shelf slot (world units): the slot's width, the clear height under the
// next shelf and the plank's depth. A thing bigger than that is shown smaller; long things lie across.
const SHELF_FIT = { w: SHELF_SLOT * STOREHOUSE_SCALE * 0.93, h: 0.64, d: 0.68 };
// The crane's travel along its rail (model units from the middle): the rail is w - 0.76 long and the
// carriage keeps 0.2 from each end
const STORE_CRANE_REACH = (STOREHOUSE_MODEL.w - 0.76) / 2 - 0.2;
// AS/RS layout in model units (local to the Storehouse).
// Back half (z < -0.15) is the enclosed Automated Storage & Retrieval bay; front half is the operator floor.
const STOREHOUSE_BARRIER_Z = -0.12;
const STOREHOUSE_RACK_Z = -1.32;
const STOREHOUSE_SHUTTLE_Z = -0.86;
const STOREHOUSE_LIFT_LOCAL = { x: 0.55, z: -0.52, w: 0.82, d: 0.82 };
const STOREHOUSE_CONVEYOR_LOCAL = { x: 0.55, z: 0.22, y: 0.64, w: 0.62, len: 1.56, intakeZ: 0.96, shaftZ: -0.52, scanZ: 0.28 };
const STOREHOUSE_KIOSK_LOCAL = { x: -1.05, z: 0.45, screenY: 0.98, screenZ: 0.58 };
const STOREHOUSE_HATCH_LOCAL = { x: STOREHOUSE_LIFT_LOCAL.x, z: STOREHOUSE_LIFT_LOCAL.z };
const STOREHOUSE_OUTSIDE_Z = 2.75; // where he waits at the doorway (model units, in front of the open front)
const STAIRWELL_R = 0.8;          // the round shaft in each floor the glass elevator rides through (used by Museum)
const BASEMENT_LEVEL_DEPTH = 3.4; // floor to floor, tall enough for him to stand up in

let storehouseGroup = null;
let shelfItemsGroup = null;
let overflowGroup = null;
let asrsDynamicGroup = null;
let storehouseLiftPlatform = null;
let storehouseShuttle = null;
let storehouseShuttleCarriage = null;
let storehouseBeltSlats = [];
let storehouseBeltPhase = 0;
let storehouseScanBeam = null;
let asrsTransitGroup = null;
let storehouseLedMeshes = [];
let storehouseKioskCanvas = null;
let storehouseKioskCtx = null;
let storehouseKioskTex = null;
let storehouseWallCanvas = null;
let storehouseWallCtx = null;
let storehouseWallTex = null;
let shelfSlots = storeShelfLayout();   // (the 36 slots a floor, known before the building is drawn)
let shelfRenderKey = null;
let storeHoverTag = null;
let storeHovered = null;

// Everything he owns that belongs on a shelf, one entry per copy, oldest first (the old shelf order,
// used to lay out an older save's shelves exactly as they were)
function storeShelfOwned() {
      const all = [
        ...state.toolInventory.map(name => ({ name, kind: 'tool' })),
        ...state.toys.map(t => ({ name: t.name, kind: 'toy' })),
        ...state.belongings.map(b => ({ name: b.name, kind: b.category || 'thing' }))
      ].reverse();
      // Vehicles are parked outside (js/vehicles.js), not kept on shelves
      // (and a 3D printer that's set up stands on its own bench, js/printer.js; wreck pieces lie where the balloon crashed)
      // (supplies he carried into the Workshop stay there: that many copies are off the shelves, js/machines.js)
      const inWorkshop = new Map();
      return all.filter(i => {
        if (!i.name || typeof i.name !== 'string' || (typeof vehicleTypeFor === 'function' && vehicleTypeFor(i.name))
          || (typeof wreckPieceAtCrash === 'function' && wreckPieceAtCrash(i.name))
          || (typeof isSetUpMachine === 'function' && isSetUpMachine(i.name))
          || (typeof printerNotShelved === 'function' && printerNotShelved(i.name))   // (in his arms or where he set it down)
          || (typeof keptInChoreShelter === 'function' && keptInChoreShelter(i.name))
          || (typeof gearIsItem === 'function' && gearIsItem(i.name))   // (by his door or with him: js/snowgear.js)
          || (typeof keptOnItsWheels === 'function' && keptOnItsWheels(i.name))
          || (typeof keptAtWeldStudio === 'function' && keptAtWeldStudio(i.name))) return false;
        if (typeof keptInWorkshop === 'function') {
          const k = i.name.toLowerCase(), left = inWorkshop.has(k) ? inWorkshop.get(k) : keptInWorkshop(i.name);
          if (left > 0) { inWorkshop.set(k, left - 1); return false; }
          inWorkshop.set(k, 0);
        }
        return true;
      });
    }

// Each copy on the shelves has its own record: state.storeCopies = [{ id, name, slot, out }].
// slot counts across floors (shelfSlots.length per floor: 0 is the first slot upstairs, then B1...).
// out: he took that copy down to use it; its slot stays empty (and his) until he puts it back.
// Things he owns but hasn't put away yet (state.unstoredItems, one name per copy) have no record.
let storeCopyKinds = new Map();
let storeSyncEpoch = 0;
let storeSyncCacheSig = '';
let storeSyncCacheCopies = null;
let storeSyncCacheStored = null;

function invalidateStoreCache() {
      storeSyncEpoch++;
      storeSyncCacheSig = '';
      storeSyncCacheStored = null;
    }

function storeSyncSignature() {
      const t = state.toolInventory, y = state.toys, b = state.belongings, u = state.unstoredItems, c = state.storeCopies;
      const tLen = t ? t.length : 0, yLen = y ? y.length : 0, bLen = b ? b.length : 0, uLen = u ? u.length : 0;
      const cLen = Array.isArray(c) ? c.length : -1;
      const tHead = tLen ? t[0] : '', tTail = tLen > 1 ? t[tLen - 1] : '';
      const yHead = yLen && y[0] ? y[0].name : '', yTail = yLen > 1 && y[yLen - 1] ? y[yLen - 1].name : '';
      const bHead = bLen && b[0] ? b[0].name : '', bTail = bLen > 1 && b[bLen - 1] ? b[bLen - 1].name : '';
      const uHead = uLen ? u[0] : '', uTail = uLen > 1 ? u[uLen - 1] : '';
      const cHead = cLen > 0 && c[0] ? `${c[0].id}:${c[0].out ? 1 : 0}` : '';
      const cTail = cLen > 1 && c[cLen - 1] ? `${c[cLen - 1].id}:${c[cLen - 1].out ? 1 : 0}` : '';
      return `${storeSyncEpoch}|${tLen}:${tHead}:${tTail}|${yLen}:${yHead}:${yTail}|${bLen}:${bHead}:${bTail}|${uLen}:${uHead}:${uTail}|${cLen}:${cHead}:${cTail}`;
    }

function storeCopyNewId() {
      state.storeCopyNext = (Number(state.storeCopyNext) || 0) + 1;
      return 'sc' + state.storeCopyNext;
    }

function storeLowestFreeSlot(used) {
      let s = 0;
      while (used.has(s)) s++;
      return s;
    }

// An older save has no records: its copies take the slots they were shown in (the old order, where every
// copy sharing a name with a thing still to put away was hidden), so the shelves look exactly as before
function storeMigrateCopies(owned) {
      const unstored = new Set(state.unstoredItems.map(n => String(n).toLowerCase()));
      state.storeCopies = owned.filter(i => !unstored.has(i.name.toLowerCase())).map((i, slot) => ({ id: storeCopyNewId(), name: i.name, slot, out: false }));
    }

// Brings the records in line with what he owns. Code all over the game adds, uses up, renames and throws
// out things straight in his lists, so this runs whenever the shelves are looked at: a copy that is gone
// loses its record (one he had taken out first, else the highest slot), and a copy with no record gets
// the slot just freed by the same change (a rename keeps its place) or the lowest empty one.
function syncStoreCopies() {
      const sig = storeSyncSignature();
      if (sig === storeSyncCacheSig && state.storeCopies === storeSyncCacheCopies && Array.isArray(state.storeCopies)) {
        return state.storeCopies;
      }
      const owned = storeShelfOwned();
      if (!Array.isArray(state.storeCopies)) storeMigrateCopies(owned);
      // (slots handed out from here on count this layout's 36 a floor)
      if (state.storeSlotsPerFloor == null) state.storeSlotsPerFloor = STORE_SLOTS_PER_FLOOR;
      const want = new Map();
      storeCopyKinds = new Map();
      owned.forEach(i => {
        if (!i || typeof i.name !== 'string') return;
        const k = i.name.toLowerCase();
        const w = want.get(k) || { name: i.name, n: 0 };
        w.n++;
        want.set(k, w);
        if (!storeCopyKinds.has(k)) storeCopyKinds.set(k, i.kind);
      });
      state.unstoredItems.forEach(n => { const w = want.get(String(n).toLowerCase()); if (w && w.n > 0) w.n--; });
      const have = new Map();
      // (a copy or a belonging without a name, from an older bug, is skipped rather than breaking the shelves)
      if (state.storeCopies.some(c => !c || typeof c.name !== 'string')) state.storeCopies = state.storeCopies.filter(c => c && typeof c.name === 'string');
      state.storeCopies.forEach(c => { const k = c.name.toLowerCase(); if (!have.has(k)) have.set(k, []); have.get(k).push(c); });
      const freed = [], gone = new Set();
      have.forEach((list, k) => {
        const n = want.has(k) ? want.get(k).n : 0;
        while (list.length > n) {
          let victim = list.find(c => c.out);
          if (!victim) victim = list.reduce((a, b) => (b.slot > a.slot ? b : a));
          list.splice(list.indexOf(victim), 1);
          gone.add(victim);
          freed.push(victim.slot);
        }
      });
      if (gone.size) state.storeCopies = state.storeCopies.filter(c => !gone.has(c));
      const used = new Set(state.storeCopies.map(c => c.slot));
      freed.sort((a, b) => a - b);
      want.forEach((w, k) => {
        const list = have.get(k) || [];
        list.forEach(c => { if (c.name !== w.name && !owned.some(i => i.name === c.name)) c.name = w.name; });
        for (let n = list.length; n < w.n; n++) {
          let slot = freed.find(s => !used.has(s));
          if (slot === undefined) slot = storeLowestFreeSlot(used);
          used.add(slot);
          state.storeCopies.push({ id: storeCopyNewId(), name: w.name, slot, out: false });
        }
      });
      storeSyncCacheSig = storeSyncSignature();
      storeSyncCacheCopies = state.storeCopies;
      storeSyncCacheStored = null;
      return state.storeCopies;
    }

// What is on the shelves right now, in slot order (a copy he has taken out is not: its slot shows empty)
function storedItems() {
      const copies = syncStoreCopies();
      if (storeSyncCacheStored && copies === storeSyncCacheCopies) return storeSyncCacheStored;
      storeSyncCacheStored = copies.filter(c => !c.out).slice().sort((a, b) => a.slot - b.slot)
        .map(c => ({ name: c.name, kind: storeCopyKinds.get(c.name.toLowerCase()) || 'thing', id: c.id, slot: c.slot }));
      return storeSyncCacheStored;
    }

// Copies he has taken down to use and not yet put back
function storeCopiesOut() {
      return syncStoreCopies().filter(c => c.out);
    }
// Copies out that go back on the shelves: not what is set down at a big project's site for the stage under
// way (js/projects.js megaItemsAtSite: it stays there until it is built in)
function storeCopiesToPutBack() {
      const keep = typeof megaItemsAtSite === 'function' ? megaItemsAtSite().map(n => n.toLowerCase()) : [];
      if (typeof trolleyToteNames === 'function') keep.push(...trolleyToteNames());   // (in the tote on the trolley: he takes them out of it there, js/loadingbays.js)
      return storeCopiesOut().filter(c => { if (typeof rwKeepsOut === 'function' && rwKeepsOut(c.name)) return false; const i = keep.indexOf(String(c.name).toLowerCase()); if (i < 0) return true; keep.splice(i, 1); return false; });
    }

// The last slot in use (taken-out copies keep theirs), or -1 when the shelves are empty
function storeHighestSlot() {
      return syncStoreCopies().reduce((m, c) => Math.max(m, c.slot), -1);
    }

// Older or damaged saves: keep only well-formed records, one per slot
function cleanStoreCopies() {
      if (!Array.isArray(state.storeCopies)) { state.storeCopies = null; invalidateStoreCache(); return; }
      const seenId = new Set(), seenSlot = new Set();
      let top = Number(state.storeCopyNext) || 0;
      state.storeCopies = state.storeCopies.filter(c => c && typeof c.name === 'string' && c.name && Number.isInteger(c.slot) && c.slot >= 0 && c.slot < 100000)
        .map(c => ({ id: typeof c.id === 'string' ? c.id.slice(0, 40) : '', name: c.name, slot: c.slot, out: c.out === true }));
      state.storeCopies.forEach(c => { const m = /^sc(\d+)$/.exec(c.id); if (m) top = Math.max(top, Number(m[1])); });
      state.storeCopyNext = top;
      state.storeCopies.forEach(c => {
        if (!c.id || seenId.has(c.id)) c.id = storeCopyNewId();
        seenId.add(c.id);
        if (seenSlot.has(c.slot)) c.slot = storeLowestFreeSlot(seenSlot);
        seenSlot.add(c.slot);
      });
      invalidateStoreCache();
    }

// The rack's measurements (model units): 4 tiers of 9 bays along the back
function storeRackGeometry() {
      return { rackLen: STORE_RACK_LEN, rackLevels: [0.28, 0.72, 1.16, 1.60], rackSlots: STORE_BAYS };
    }

// Every shelf slot on a floor, in slot order, tier by tier: 36 a floor, each one within the crane's reach
function storeShelfLayout() {
      const G = storeRackGeometry(), out = [];
      G.rackLevels.forEach((y, li) => {
        for (let k = 0; k < G.rackSlots; k++) out.push({ x: -G.rackLen / 2 + SHELF_SLOT * (k + 0.5), y: y + 0.032, z: STOREHOUSE_RACK_Z, rotY: 0, tier: li, bay: k });
      });
      return out;
    }

// A save made after the 28-slot rack went live and before this layout counted 28 a floor. Once, its copies
// are renumbered for 36 a floor, each keeping its floor, tier and bay, so nothing changes floor without Kelo-1
// carrying it. Saves from before then counted 36 and keep their numbers. state.storeSlotsPerFloor records the
// count a save's slots use, so only a save without that record is judged by when it was made.
// The 28-slot rack (2e14ecb, merged to main as 4b1e36d) went live when the GitHub Pages run 47544201542
// finished deploying it: 5 Dec 2026 16:49:45 UTC. A save stamped before that was made by the 36-slot code.
const STORE_28_SLOT_SINCE = Date.UTC(2026, 11, 5, 16, 49, 45);
// (savedPerFloor: the count the save itself recorded, undefined in a save from before the record)
function storeMigrateSlotsPerFloor(savedAt, savedPerFloor) {
      const was = Number(savedPerFloor) ||
        (Number(savedAt) >= STORE_28_SLOT_SINCE ? 28 : STORE_SLOTS_PER_FLOOR);
      state.storeSlotsPerFloor = STORE_SLOTS_PER_FLOOR;
      if (was !== 28 || !Array.isArray(state.storeCopies)) return false;
      state.storeCopies.forEach(c => {
        if (!c || !Number.isFinite(c.slot)) return;
        const floor = Math.floor(c.slot / 28), pos = c.slot % 28, tier = Math.floor(pos / 7), bay = pos % 7;
        c.slot = floor * STORE_SLOTS_PER_FLOOR + tier * STORE_BAYS + bay;
      });
      invalidateStoreCache();
      return true;
    }

function buildStorehouse3D() {
      const { x: cx, z: cz } = STOREHOUSE, { w, d, wallH } = STOREHOUSE_MODEL, S = STOREHOUSE_SCALE;
      const gy = getAnalyticalGroundHeight(cx, cz);
      storehouseGroup = new THREE.Group();
      storehouseGroup.position.set(cx, gy, cz);
      storehouseGroup.scale.setScalar(S);

      const barnRed = new THREE.MeshStandardMaterial({ color: 0x27303f, roughness: 0.42, metalness: 0.45 });
      const trim = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 });
      const accentCyan = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.25 });
      // a sealed concrete floor and steel pallet racking (blue uprights, orange beams, galvanised decks)
      const woodFloor = floorMaterial('shopfloor', { fit: [w, d], at: [STOREHOUSE.x - w / 2, STOREHOUSE.z - d / 2] });
      const shelfWood = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.45, metalness: 0.6 });
      const rackBlue = new THREE.MeshStandardMaterial({ color: 0x1f4e9c, roughness: 0.45, metalness: 0.35 });
      const rackOrange = new THREE.MeshStandardMaterial({ color: 0xe0631c, roughness: 0.45, metalness: 0.3 });
      const lineYellow = new THREE.MeshStandardMaterial({ color: 0xf2c418, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });

      const floor = new THREE.Mesh(floorWithRectHole(w, d, 0.15, STOREHOUSE_LIFT_LOCAL), woodFloor);
      floor.receiveShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.15), barnRed);
      back.position.set(0, wallH / 2, -d / 2);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.15, wallH, d), barnRed);
      left.position.set(-w / 2, wallH / 2, 0);
      const right = left.clone();
      right.position.x = w / 2;
      // Front: architectural steel panels around the automated bay doorway
      const frontPieceW = (w - 2.6) / 2;
      const frontL = new THREE.Mesh(new THREE.BoxGeometry(frontPieceW, wallH, 0.15), barnRed);
      frontL.position.set(-w / 2 + frontPieceW / 2, wallH / 2, d / 2);
      const frontR = frontL.clone();
      frontR.position.x = w / 2 - frontPieceW / 2;
      const header = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.17), barnRed);
      header.position.set(0, wallH - 0.25, d / 2);
      // Modern horizontal cyan architectural light band across front & sides
      const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.07, 0.04), accentCyan);
      frontStripe.position.set(0, wallH - 0.58, d / 2 + 0.09);
      storehouseGroup.add(frontStripe);
      // Modern flat cantilevered warehouse roof with skylight monitor & solar array, see-through in cutaway mode
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55, transparent: true, opacity: state.roofCutaway ? 0.16 : 0.96, side: THREE.DoubleSide });
      const skyMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, transparent: true, opacity: state.roofCutaway ? 0.12 : 0.55 });
      const roof = new THREE.Group();
      const roofMain = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.22, d + 0.75), roofMat);
      roofMain.position.set(0, wallH + 0.11, 0.08);
      const roofMonitor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.36, d * 0.45), roofMat);
      roofMonitor.position.set(0, wallH + 0.4, -0.1);
      const roofSky = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.06, d * 0.32), skyMat);
      roofSky.position.set(0, wallH + 0.59, -0.1);
      roof.add(roofMain, roofMonitor, roofSky);
      [roofMain, roofMonitor, roofSky].forEach(r => cutawayRoofMeshes.push(r));
      const sign = makeSignMesh('STOREHOUSE · AS/RS', { bg: '#0f172a', fg: '#38bdf8', width: 2.5, height: 0.36 });
      sign.position.set(0, wallH - 0.24, d / 2 + 0.11);
      storehouseGroup.add(floor, back, left, right, frontL, frontR, header, roof, sign);

      // High-Bay Automated AS/RS Racking along the back automated zone (4 tiers x 9 bays = 36 slots), all
      // within the stacker crane's rail
      shelfSlots = storeShelfLayout();
      const { rackLen, rackLevels, rackSlots } = storeRackGeometry();
      rackLevels.forEach((y, li) => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(rackLen, 0.05, 0.48), shelfWood);
        plank.position.set(0, y, STOREHOUSE_RACK_Z);
        plank.castShadow = true;
        storehouseGroup.add(plank);
        [1, -1].forEach(side => {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(rackLen, 0.065, 0.045), rackOrange);
          beam.position.set(0, y - 0.015, STOREHOUSE_RACK_Z + side * 0.25);
          storehouseGroup.add(beam);
        });
        const lab = storeRackLabels('A', li, rackSlots, rackLen);
        lab.position.set(0, y - 0.015, STOREHOUSE_RACK_Z + 0.275);
        storehouseGroup.add(lab);
      });
      // Blue high-bay upright frames + top tie bar
      const rackBays = Math.max(1, rackSlots);
      for (let b = 0; b <= rackBays; b++) {
        const at = -rackLen / 2 + rackLen * b / rackBays;
        [1, -1].forEach(side => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.02, 0.055), rackBlue);
          post.position.set(at, 1.01, STOREHOUSE_RACK_Z + side * 0.25);
          storehouseGroup.add(post);
        });
      }
      const rackTopTie = new THREE.Mesh(new THREE.BoxGeometry(rackLen + 0.06, 0.05, 0.54), rackBlue);
      rackTopTie.position.set(0, 2.02, STOREHOUSE_RACK_Z);
      storehouseGroup.add(rackTopTie);

      // Yellow safety walkway markings on operator floor & automated-zone boundary
      const zoneLine = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 0.055), lineYellow);
      zoneLine.rotation.x = -Math.PI / 2;
      zoneLine.position.set(0, 0.158, STOREHOUSE_BARRIER_Z);
      storehouseGroup.add(zoneLine);

      // Motorized steel roller-shutter door with corrugated ribs + guide rails + animated roll-up
      const steel = new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.4, metalness: 0.7 });
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.7, 16), steel);
      drum.rotation.z = Math.PI / 2; drum.position.set(0, wallH - 0.72, d / 2 - 0.2);
      storehouseGroup.add(drum);
      const shutterDoor = new THREE.Group();
      const shutterH = wallH - 0.78;
      const shutterPanel = new THREE.Mesh(new THREE.BoxGeometry(2.58, shutterH, 0.045), steel);
      shutterPanel.position.set(0, -shutterH / 2, 0);
      shutterDoor.add(shutterPanel);
      for (let ry = 0.22; ry < shutterH - 0.1; ry += 0.26) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.04, 0.065), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.6 }));
        rib.position.set(0, -ry, 0);
        shutterDoor.add(rib);
      }
      const shutterBottom = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.07), lineYellow);
      shutterBottom.position.set(0, -shutterH + 0.04, 0);
      shutterDoor.add(shutterBottom);
      shutterDoor.position.set(0, wallH - 0.74, d / 2 - 0.12);
      shutterDoor.userData.solidDoor = true;
      storehouseGroup.add(shutterDoor);
      let shDoorOpen = 0, shDoorLast = null;
      const shutterFrame = () => {
        const p = state.botPos || { x: 999, z: 999 };
        const near = Math.hypot(p.x - cx, p.z - (cz + STOREHOUSE_OUTSIDE_Z * S)) < 4.5 || storehouseInUse() || (typeof fcamInDoorway === 'function' && fcamInDoorway({ x: cx, z: cz + STOREHOUSE_OUTSIDE_Z * S }));
        const now = performance.now(), dt = shDoorLast === null ? 1 / 60 : Math.min(0.1, (now - shDoorLast) / 1000);
        shDoorLast = now;
        shDoorOpen = doorEase(shDoorOpen, near ? 1 : 0, 5 * dt);
        shutterDoor.scale.y = Math.max(0.06, 1 - shDoorOpen * 0.94);
      };
      if (typeof keloEveryFrame === 'function') keloEveryFrame(shutterFrame);   // (also when it is out of the picture: shut, it stops him)
      const shRails = storehouseGroup.children.length; // (the shell the Blender model replaces: js/buildingmodels.js)
      [-1.33, 1.33].forEach(x => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, wallH - 0.7, 0.08), steel);
        rail.position.set(x, (wallH - 0.7) / 2, d / 2 - 0.12);
        storehouseGroup.add(rail);
      });
      const shRailsEnd = storehouseGroup.children.length;
      // Safety bollards flanking doorway + concrete loading apron + live AS/RS bay status beacon
      [-1.48, 1.48].forEach(bx => {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.78, 10), lineYellow);
        bol.position.set(bx, 0.39, d / 2 + 0.24); bol.castShadow = true;
        storehouseGroup.add(bol);
      });
      const apron = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.1), woodFloor);
      apron.position.set(0, 0.03, d / 2 + 0.55); apron.receiveShadow = true;
      storehouseGroup.add(apron);
      const bayBeaconMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.7, roughness: 0.25 });
      const bayBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10), bayBeaconMat);
      bayBeacon.position.set(1.48, wallH - 0.85, d / 2 + 0.12);
      storehouseGroup.add(bayBeacon);
      bayBeacon.onBeforeRender = () => {
        const active = storehouseInUse();
        bayBeaconMat.color.setHex(active ? 0xf59e0b : 0x22c55e);
        bayBeaconMat.emissive.setHex(active ? 0xf59e0b : 0x22c55e);
        bayBeaconMat.emissiveIntensity = active ? (1.2 + Math.sin(performance.now() * 0.01) * 0.8) : 0.6;
      };
      // LED work lights under the roof
      const ledMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, emissive: 0xf4f1e8, emissiveIntensity: 1.6, roughness: 0.4 });
      [-1.2, 1.2].forEach(x => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.8), ledMat);
        led.position.set(x, wallH - 0.12, -0.2);
        storehouseGroup.add(led);
        [-0.7, 0.7].forEach(z => {
          const hang = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4), steel);
          hang.position.set(x, wallH + 0.0, -0.2 + z);
          storehouseGroup.add(hang);
        });
      });
      // AS/RS Automated Lift Shaft, Delivery Conveyor Table, and Digital Lookup Kiosk
      asrsDynamicGroup = new THREE.Group();
      asrsTransitGroup = new THREE.Group();
      storehouseLedMeshes = [];
      buildStorehouseASRS(storehouseGroup, asrsDynamicGroup, lineYellow);
      asrsDynamicGroup.add(asrsTransitGroup);
      storehouseGroup.add(asrsDynamicGroup);

      // Modern architectural warehouse details: dark steel base, anodized portal trim, clerestory side windows
      const shKit = storehouseGroup.children.length;
      if (typeof bldKit === 'function') {
        const K = bldKit();
        bldBase(storehouseGroup, w, d, wallH, { footMat: K.darkMetal, cornerMat: trim });
        const front = bldFace(storehouseGroup, 'front', w, d);
        bldLamp(front, 0, wallH - 0.85);
        bldBox(front, 2.6, 0.06, 0.08, trim, 0, 0.04, 0.02); // threshold
        ['left', 'right'].forEach(side => {
          const f = bldFace(storehouseGroup, side, w, d);
          bldWindow(f, 0, 2.05, 1.8, 0.55, { frame: K.darkMetal });
          bldBox(f, d - 0.3, 0.06, 0.04, accentCyan, 0, wallH - 0.58, 0.04);
        });
      }
      const shKitEnd = storehouseGroup.children.length;
      shelfItemsGroup = new THREE.Group();
      overflowGroup = new THREE.Group();
      storehouseGroup.add(shelfItemsGroup, overflowGroup);
      // Matte architectural steel cladding & sealed concrete floor (js/materials.js)
      if (typeof dressBuilding === 'function') dressBuilding(storehouseGroup, [[barnRed, 'cladding', 2], [roofMat, 'metalroof', 2]]);
      scene.add(storehouseGroup);
      // The Blender model (tools/blender/buildings/storehouse.py) takes the walls' and roof's place once it
      // loads, in the Storehouse's own materials (the cutaway roof keeps working); the floor, racks, crane,
      // shutter, lights, sign and obstacles stay as drawn
      if (typeof buildingModelAttach === 'function') {
        const kids = storehouseGroup.children;
        buildingModelAttach('storehouse', storehouseGroup, { body: storehouseGroup, roof: storehouseGroup }, [], {
          only: [back, left, right, frontL, frontR, header, frontStripe, roof, drum, ...kids.slice(shRails, shRailsEnd), ...kids.slice(shKit, shKitEnd)],
          mats: { 'sh:wall': [barnRed, 1.25], 'sh:roof': [roofMat, 1.25], 'sh:sky': [skyMat], 'sh:trim': [trim], 'sh:cyan': [accentCyan], 'sh:steel': [steel] },
          mergeSkip: () => cutawayRoofMeshes,
          onPart: (part, node) => { if (part === 'roof') cutawayRoofMeshes.push(node); }
        });
      }
      // Static parts joined per material (the shelves' contents, the roof, AS/RS dynamic parts, shutter door, beacon and the sign stay apart)
      if (typeof bldFinish === 'function') bldFinish(storehouseGroup, () => [shelfItemsGroup, overflowGroup, asrsDynamicGroup, roof, sign, shutterDoor, bayBeacon]);
      // Its walls (going in and out is the indoor trip's job, js/basements.js); he waits at the doorway
      addObstacle(obstacleBox(cx, cz, (w / 2 + 0.08) * S, (d / 2 + 0.08) * S, { placeR: 3.0 * S, building: 'storehouse', door: { x: cx - 0.75 * S, z: cz + STOREHOUSE_OUTSIDE_Z * S } }));
      renderStorehouseShelves3D();
      if (typeof perfWatchBuilding === 'function') {
        perfWatchBuilding({
          key: 'storehouse', radius: 4 * S,
          center: () => storehouseGroup.position.clone().setY(storehouseGroup.position.y + 1.2),
          forced: storehouseInUse,
          show: showStorehouseModels, tick: storehouseModelsTick
        });
      } else showStorehouseModels(true);
    }

// A rack beam's label strip: bay codes (A1-01, A1-02...) printed on a white strip, one per shelf slot
function storeRackLabels(letter, level, slots, length) {
      const W = 64 * Math.max(1, slots), cv = document.createElement('canvas'), fine = Math.min(4, 4096 / W); cv.width = W * fine; cv.height = 24 * fine;
      const g = cv.getContext('2d'); g.scale(fine, fine);   // (read from near: over 200 dots a metre)
      g.fillStyle = '#e0631c'; g.fillRect(0, 0, W, 24);
      for (let k = 0; k < slots; k++) {
        g.fillStyle = '#f8fafc'; g.fillRect(k * 64 + 6, 3, 52, 18);
        g.fillStyle = '#111827'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${letter}${level + 1}-${String(k + 1).padStart(2, '0')}`, k * 64 + 32, 12.5);
      }
      const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.075), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      return m;
    }

// A floor slab (sitting on y = 0, `thick` high) with a rectangular AS/RS lift shaft hole
function floorWithRectHole(w, d, thick, hole) {
      const shape = new THREE.Shape([
        new THREE.Vector2(-w / 2, -d / 2), new THREE.Vector2(w / 2, -d / 2), new THREE.Vector2(w / 2, d / 2), new THREE.Vector2(-w / 2, d / 2)
      ]);
      const hw = hole.w / 2, hd = hole.d / 2, hx = hole.x, hz = -hole.z;
      const rect = new THREE.Path([
        new THREE.Vector2(hx - hw, hz - hd),
        new THREE.Vector2(hx - hw, hz + hd),
        new THREE.Vector2(hx + hw, hz + hd),
        new THREE.Vector2(hx + hw, hz - hd)
      ]);
      shape.holes.push(rect);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      return geo;
    }

// Build the AS/RS Automated Zone: Safety Partition, Stacker Crane Shuttle, Vault Lift Shaft,
// Motorized Conveyor Belt + RFID Scanner Arch, Digital Lookup Kiosk, and Wall Telemetry Board
function buildStorehouseASRS(staticParent, dynParent, lineYellow) {
      const L = STOREHOUSE_LIFT_LOCAL, C = STOREHOUSE_CONVEYOR_LOCAL, K = STOREHOUSE_KIOSK_LOCAL;
      const darkSteel = new THREE.MeshStandardMaterial({ color: 0x26303d, roughness: 0.4, metalness: 0.75 });
      const brushedSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 });
      const rollerMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.88 });
      const beltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.1 });
      const slatMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.3 });
      const shaftWallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.4 });
      const barrierGlassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22, roughness: 0.15, metalness: 0.2 });
      const ledMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.5, roughness: 0.25 });
      const scanBeamMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0, transparent: true, opacity: 0.0, roughness: 0.2 });

      // 0. Safety Partition Separating Automated AS/RS Zone from Operator Floor (with conveyor pass-through portal)
      const portalHalfW = C.w / 2 + 0.08;
      const leftSpan = (C.x - portalHalfW) - (-STOREHOUSE_MODEL.w / 2 + 0.16);
      const rightSpan = (STOREHOUSE_MODEL.w / 2 - 0.16) - (C.x + portalHalfW);
      [
        { x: (-STOREHOUSE_MODEL.w / 2 + 0.16) + leftSpan / 2, w: leftSpan },
        { x: (C.x + portalHalfW) + rightSpan / 2, w: rightSpan }
      ].forEach(seg => {
        if (seg.w <= 0.15) return;
        const railLow = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.05, 0.05), lineYellow);
        railLow.position.set(seg.x, 0.42, STOREHOUSE_BARRIER_Z);
        const railHigh = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.05, 0.05), darkSteel);
        railHigh.position.set(seg.x, 1.18, STOREHOUSE_BARRIER_Z);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(seg.w - 0.06, 0.72, 0.02), barrierGlassMat);
        glass.position.set(seg.x, 0.80, STOREHOUSE_BARRIER_Z);
        staticParent.add(railLow, railHigh, glass);
        [-seg.w / 2 + 0.03, seg.w / 2 - 0.03].forEach(px => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.08, 0.055), lineYellow);
          post.position.set(seg.x + px, 0.69, STOREHOUSE_BARRIER_Z);
          staticParent.add(post);
        });
      });

      // 1. Rail-Guided AS/RS Stacker Crane / Shuttle (`storehouseShuttle` + `storehouseShuttleCarriage`)
      const railSpan = STOREHOUSE_MODEL.w - 0.76;
      const floorRail = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.04, 0.07), brushedSteel);
      floorRail.position.set(0, 0.17, STOREHOUSE_SHUTTLE_Z);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.05, 0.07), darkSteel);
      topRail.position.set(0, 2.02, STOREHOUSE_SHUTTLE_Z);
      staticParent.add(floorRail, topRail);

      storehouseShuttle = new THREE.Group();
      const sBogie = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.22), darkSteel);
      sBogie.position.y = 0.22;
      const sMast = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.80, 0.10), brushedSteel);
      sMast.position.y = 1.12;
      const sHead = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.07, 0.18), darkSteel);
      sHead.position.y = 2.00;
      const sLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.12), ledMat.clone());
      sLed.position.y = 2.06;
      storehouseLedMeshes.push(sLed);
      storehouseShuttle.add(sBogie, sMast, sHead, sLed);

      storehouseShuttleCarriage = new THREE.Group();
      const cPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.36), lineYellow);
      const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.04), darkSteel);
      cBack.position.set(0, 0.12, 0.16);
      storehouseShuttleCarriage.add(cPlate, cBack);
      storehouseShuttleCarriage.position.set(0, C.y, 0);
      storehouseShuttle.add(storehouseShuttleCarriage);
      storehouseShuttle.position.set(C.x, 0, STOREHOUSE_SHUTTLE_Z);
      dynParent.add(storehouseShuttle);

      // 2. Illuminated Underground Vault Lift Shaft (behind barrier, feeding the conveyor)
      const shaftDepth = 1.9;
      const vaultFloor = new THREE.Mesh(new THREE.BoxGeometry(L.w + 0.08, 0.08, L.d + 0.08), shaftWallMat);
      vaultFloor.position.set(L.x, -1.78, L.z);
      staticParent.add(vaultFloor);
      const backSkirt = new THREE.Mesh(new THREE.BoxGeometry(L.w + 0.08, shaftDepth, 0.05), shaftWallMat);
      backSkirt.position.set(L.x, 0.15 - shaftDepth / 2, L.z - L.d / 2 - 0.025);
      staticParent.add(backSkirt);
      [-1, 1].forEach(sx => {
        const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, shaftDepth, L.d + 0.08), shaftWallMat);
        sideSkirt.position.set(L.x + sx * (L.w / 2 + 0.025), 0.15 - shaftDepth / 2, L.z);
        staticParent.add(sideSkirt);
        [-1, 1].forEach(sz => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.05, shaftDepth + 0.52, 0.05), darkSteel);
          col.position.set(L.x + sx * (L.w / 2 - 0.02), 0.15 - shaftDepth / 2 + 0.26, L.z + sz * (L.d / 2 - 0.02));
          staticParent.add(col);
        });
        const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.02, shaftDepth - 0.1, 0.02), ledMat.clone());
        vLed.position.set(L.x + sx * (L.w / 2 - 0.05), 0.15 - shaftDepth / 2, L.z - L.d / 2 + 0.05);
        dynParent.add(vLed);
        storehouseLedMeshes.push(vLed);
      });

      // Moving Lift Platform (`storehouseLiftPlatform`)
      storehouseLiftPlatform = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(L.w - 0.14, 0.055, L.d - 0.14), darkSteel);
      deck.position.y = -0.028;
      storehouseLiftPlatform.add(deck);
      [-1, 1].forEach(sx => {
        const trimLed = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, L.d - 0.14), ledMat.clone());
        trimLed.position.set(sx * ((L.w - 0.14) / 2 - 0.01), -0.025, 0);
        storehouseLiftPlatform.add(trimLed);
        storehouseLedMeshes.push(trimLed);
      });
      for (let r = -2; r <= 2; r++) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, L.w - 0.24, 10), rollerMat);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(0, 0.012, r * 0.12);
        storehouseLiftPlatform.add(roller);
      }
      storehouseLiftPlatform.position.set(L.x, C.y, L.z);
      dynParent.add(storehouseLiftPlatform);

      // 3. Motorized Conveyor Belt & RFID Scanner Arch (`STOREHOUSE_CONVEYOR_LOCAL`)
      const convStartZ = L.z + L.d / 2 - 0.02;
      const convEndZ = C.intakeZ + 0.16;
      const convLen = convEndZ - convStartZ;
      const convMidZ = (convStartZ + convEndZ) / 2;
      [-1, 1].forEach(sx => {
        [convStartZ + 0.08, convMidZ, convEndZ - 0.08].forEach(lz => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, C.y - 0.15, 0.05), darkSteel);
          leg.position.set(C.x + sx * (C.w / 2 - 0.04), 0.15 + (C.y - 0.15) / 2, lz);
          staticParent.add(leg);
        });
        const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, convLen), darkSteel);
        sideBeam.position.set(C.x + sx * (C.w / 2), C.y - 0.02, convMidZ);
        staticParent.add(sideBeam);
        const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, convLen - 0.06), brushedSteel);
        guideRail.position.set(C.x + sx * (C.w / 2 - 0.015), C.y + 0.055, convMidZ);
        staticParent.add(guideRail);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, convLen - 0.06), ledMat.clone());
        strip.position.set(C.x + sx * (C.w / 2 + 0.026), C.y - 0.015, convMidZ);
        dynParent.add(strip);
        storehouseLedMeshes.push(strip);
      });
      // Belt bed & motor drive box
      const beltBed = new THREE.Mesh(new THREE.BoxGeometry(C.w - 0.06, 0.036, convLen - 0.04), beltMat);
      beltBed.position.set(C.x, C.y - 0.005, convMidZ);
      staticParent.add(beltBed);
      const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.22), darkSteel);
      motorBox.position.set(C.x + C.w / 2 + 0.08, C.y - 0.06, convMidZ - 0.15);
      staticParent.add(motorBox);
      // Animated conveyor belt slats (move along Z when conveyor runs)
      storehouseBeltSlats = [];
      const slatCount = 12;
      for (let i = 0; i < slatCount; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(C.w - 0.1, 0.008, 0.028), slatMat);
        const z = convStartZ + 0.05 + (convLen - 0.1) * (i / slatCount);
        slat.position.set(C.x, C.y + 0.016, z);
        slat.userData = { startZ: convStartZ + 0.04, endZ: convEndZ - 0.04, idx: i, count: slatCount };
        dynParent.add(slat);
        storehouseBeltSlats.push(slat);
      }

      // RFID / Barcode Scanner Arch straddling the conveyor at C.scanZ
      const archH = 0.56;
      [-1, 1].forEach(sx => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.045, archH, 0.07), darkSteel);
        pillar.position.set(C.x + sx * (C.w / 2 + 0.015), C.y + archH / 2, C.scanZ);
        staticParent.add(pillar);
      });
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(C.w + 0.08, 0.08, 0.11), darkSteel);
      archTop.position.set(C.x, C.y + archH, C.scanZ);
      staticParent.add(archTop);
      const archSign = makeSignMesh('RFID SCAN', { bg: '#082f49', fg: '#38bdf8', width: 0.54, height: 0.11 });
      archSign.position.set(C.x, C.y + archH + 0.01, C.scanZ + 0.06);
      staticParent.add(archSign);
      storehouseScanBeam = new THREE.Mesh(new THREE.PlaneGeometry(C.w - 0.08, archH - 0.08), scanBeamMat);
      storehouseScanBeam.position.set(C.x, C.y + archH / 2, C.scanZ);
      dynParent.add(storehouseScanBeam);

      // Pickup / Intake Pad at front end
      const pad = new THREE.Mesh(new THREE.BoxGeometry(C.w - 0.08, 0.02, 0.30), darkSteel);
      pad.position.set(C.x, C.y + 0.018, C.intakeZ);
      staticParent.add(pad);
      const padGlow = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.15, 24), ledMat.clone());
      padGlow.rotation.x = -Math.PI / 2;
      padGlow.position.set(C.x, C.y + 0.03, C.intakeZ);
      dynParent.add(padGlow);
      storehouseLedMeshes.push(padGlow);

      // 4. Standing Digital Lookup Terminal / Kiosk (`STOREHOUSE_KIOSK_LOCAL`)
      const kBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.38), darkSteel);
      kBase.position.set(K.x, 0.175, K.z);
      const kPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.14), darkSteel);
      kPost.position.set(K.x, 0.55, K.z - 0.03);
      const kShelf = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.04, 0.24), brushedSteel);
      kShelf.position.set(K.x, 0.77, K.z + 0.08);
      const kHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.08), darkSteel);
      kHead.position.set(K.x, K.screenY, K.z + 0.02);
      kHead.rotation.x = -0.32;
      staticParent.add(kBase, kPost, kShelf, kHead);

      // Live CanvasTexture screen on the kiosk
      storehouseKioskCanvas = document.createElement('canvas');
      storehouseKioskCanvas.width = 512;
      storehouseKioskCanvas.height = 320;
      storehouseKioskCtx = storehouseKioskCanvas.getContext('2d');
      storehouseKioskTex = new THREE.CanvasTexture(storehouseKioskCanvas);
      const screenMat = new THREE.MeshStandardMaterial({
        map: storehouseKioskTex,
        emissiveMap: storehouseKioskTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.8,
        roughness: 0.2
      });
      const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.29), screenMat);
      screenMesh.position.set(K.x, K.screenY + 0.012, K.z + 0.064);
      screenMesh.rotation.x = -0.32;
      dynParent.add(screenMesh);

      // 5. Wall-Mounted Digital Inventory Telemetry Board (left interior wall)
      storehouseWallCanvas = document.createElement('canvas');
      storehouseWallCanvas.width = 384;
      storehouseWallCanvas.height = 224;
      storehouseWallCtx = storehouseWallCanvas.getContext('2d');
      storehouseWallTex = new THREE.CanvasTexture(storehouseWallCanvas);
      const wallFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 1.18), darkSteel);
      wallFrame.position.set(-STOREHOUSE_MODEL.w / 2 + 0.11, 1.45, 0.45);
      staticParent.add(wallFrame);
      const wallScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.63), new THREE.MeshStandardMaterial({
        map: storehouseWallTex, emissiveMap: storehouseWallTex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.25
      }));
      wallScreen.rotation.y = Math.PI / 2;
      wallScreen.position.set(-STOREHOUSE_MODEL.w / 2 + 0.145, 1.45, 0.45);
      dynParent.add(wallScreen);

      setStorehouseKioskStatus('AS/RS READY', 'idle');
    }

function animateStorehouseBelt(dir = 1, dt = 0.025) {
      if (!storehouseBeltSlats.length) return;
      storehouseBeltPhase = (storehouseBeltPhase + dir * dt * 1.15) % 1;
      if (storehouseBeltPhase < 0) storehouseBeltPhase += 1;
      for (let i = 0; i < storehouseBeltSlats.length; i++) {
        const s = storehouseBeltSlats[i];
        const u = s.userData;
        const t = ((u.idx / u.count) + storehouseBeltPhase) % 1;
        s.position.z = u.startZ + (u.endZ - u.startZ) * t;
      }
    }

function setStorehouseScanLaser(active, mode = 'lookup') {
      if (!storehouseScanBeam || !storehouseScanBeam.material) return;
      const isAmber = mode === 'place' || mode === 'store' || mode === 'stored';
      storehouseScanBeam.material.color.setHex(isAmber ? 0xf59e0b : 0x22d3ee);
      storehouseScanBeam.material.emissive.setHex(isAmber ? 0xf59e0b : 0x22d3ee);
      storehouseScanBeam.material.opacity = active ? 0.55 : 0.0;
    }

function setStorehouseShuttlePose(x, y) {
      // (it runs on its rail: never past either end)
      if (storehouseShuttle) storehouseShuttle.position.x = Math.max(-STORE_CRANE_REACH, Math.min(STORE_CRANE_REACH, x));
      if (storehouseShuttleCarriage) storehouseShuttleCarriage.position.y = y;
    }

function setStorehouseConveyorLed(mode = 'idle') {
      const col = mode === 'place' || mode === 'store' || mode === 'stored' ? 0xf59e0b : 0x22d3ee;
      const em = mode === 'place' || mode === 'store' || mode === 'stored' ? 0xd97706 : 0x06b6d4;
      const intensity = mode === 'idle' ? 0.85 : 2.1;
      storehouseLedMeshes.forEach(m => {
        if (!m || !m.material) return;
        m.material.color.setHex(col);
        m.material.emissive.setHex(em);
        m.material.emissiveIntensity = intensity;
      });
    }

function updateStorehouseWallBoard(mode = 'idle', label = '', bayCode = '') {
      if (!storehouseWallCtx || !storehouseWallTex) return;
      const g = storehouseWallCtx;
      const W = storehouseWallCanvas.width, H = storehouseWallCanvas.height;
      const total = typeof storedItems === 'function' ? storedItems().length : 0;
      const queued = typeof state !== 'undefined' && Array.isArray(state.unstoredItems) ? state.unstoredItems.length : 0;
      const vaults = typeof storehouseBasementLevels === 'function' ? storehouseBasementLevels() : 0;
      const isAmber = mode === 'place' || mode === 'store' || mode === 'stored';
      const accent = mode === 'idle' ? '#34d399' : (isAmber ? '#f59e0b' : '#22d3ee');
      g.fillStyle = '#07111e';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = accent;
      g.lineWidth = 4;
      g.strokeRect(5, 5, W - 10, H - 10);
      g.fillStyle = '#0f172a';
      g.fillRect(9, 9, W - 18, 36);
      g.fillStyle = accent;
      g.font = 'bold 16px monospace';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('AS/RS WAREHOUSE TELEMETRY', 18, 27);
      g.fillStyle = '#e2e8f0';
      g.font = 'bold 18px monospace';
      g.fillText(`STORED ITEMS : ${total}`, 22, 74);
      g.fillText(`INBOUND QUEUE: ${queued}`, 22, 106);
      g.fillText(`VAULT LEVELS : ${vaults > 0 ? `B1-B${vaults}` : 'BAY A'}`, 22, 138);
      g.fillStyle = accent;
      g.font = 'bold 16px monospace';
      const statusLine = mode === 'idle' ? 'STATUS: BELT & CRANE READY' : `ACTIVE: ${String(label || '').toUpperCase().slice(0, 14)} ${bayCode ? `[${bayCode}]` : ''}`;
      g.fillText(statusLine, 22, 184);
      storehouseWallTex.needsUpdate = true;
    }

function setStorehouseKioskStatus(label, mode = 'idle', bayCode = '') {
      updateStorehouseWallBoard(mode, label, bayCode);
      if (!storehouseKioskCtx || !storehouseKioskTex) return;
      const g = storehouseKioskCtx;
      const W = storehouseKioskCanvas.width, H = storehouseKioskCanvas.height;
      const isAmber = mode === 'place' || mode === 'store' || mode === 'stored';
      const accent = isAmber ? '#f59e0b' : '#22d3ee';
      const total = typeof storedItems === 'function' ? storedItems().length : 0;
      const openBays = Math.max(0, (shelfSlots && shelfSlots.length ? shelfSlots.length : 36) - total);
      g.fillStyle = '#07111e';
      g.fillRect(0, 0, W, H);
      g.strokeStyle = accent;
      g.lineWidth = 5;
      g.strokeRect(8, 8, W - 16, H - 16);

      // Header bar
      g.fillStyle = isAmber ? '#451a03' : '#083344';
      g.fillRect(14, 14, W - 28, 48);
      g.fillStyle = accent;
      g.font = 'bold 22px monospace';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('KELO AS/RS OS v3.0', 28, 38);

      // Status dot
      g.beginPath();
      g.arc(W - 36, 38, 8, 0, Math.PI * 2);
      g.fillStyle = mode === 'idle' ? '#34d399' : accent;
      g.fill();

      const itemText = String(label || '').replace(/^(an?|the)\s+/i, '').toUpperCase().slice(0, 22);
      g.textAlign = 'center';
      if (mode === 'lookup' || mode === 'take') {
        g.fillStyle = '#94a3b8';
        g.font = 'bold 18px monospace';
        g.fillText('DIGITAL LOOKUP • OUTBOUND >>', W / 2, 102);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 30px sans-serif';
        g.fillText(itemText, W / 2, 152);
        g.fillStyle = accent;
        g.font = 'bold 21px monospace';
        g.fillText(bayCode ? `${bayCode}  •  CRANE -> CONVEYOR` : 'RETRIEVING ON CONVEYOR...', W / 2, 210);
      } else if (mode === 'place' || mode === 'store') {
        g.fillStyle = '#94a3b8';
        g.font = 'bold 18px monospace';
        g.fillText('<< INTAKE SCANNER • STORING', W / 2, 102);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 30px sans-serif';
        g.fillText(itemText, W / 2, 152);
        g.fillStyle = accent;
        g.font = 'bold 21px monospace';
        g.fillText(bayCode ? `${bayCode}  •  BELT -> AS/RS BAY` : 'CONVEYOR INTAKE ACTIVE', W / 2, 210);
      } else if (mode === 'stored') {
        g.fillStyle = '#34d399';
        g.font = 'bold 20px monospace';
        g.fillText('STORED & INDEXED', W / 2, 102);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 30px sans-serif';
        g.fillText(itemText, W / 2, 152);
        g.fillStyle = accent;
        g.font = 'bold 20px monospace';
        g.fillText(bayCode ? `${bayCode}  •  SLOT LOCKED` : 'SLOT LOCKED', W / 2, 210);
      } else {
        g.fillStyle = '#34d399';
        g.font = 'bold 32px monospace';
        g.fillText('AS/RS ONLINE', W / 2, 134);
        g.fillStyle = '#94a3b8';
        g.font = '18px monospace';
        g.fillText('SCAN OR SEARCH TO DISPATCH BELT', W / 2, 184);
      }

      // Footer telemetry strip
      g.fillStyle = '#0f172a';
      g.fillRect(14, H - 54, W - 28, 38);
      g.fillStyle = '#cbd5e1';
      g.font = 'bold 16px monospace';
      g.fillText(`DB ITEMS: ${total}   |   OPEN BAYS: ${openBays}`, W / 2, H - 35);
      storehouseKioskTex.needsUpdate = true;
    }

function storehouseBayCode(slot) {
      const per = Math.max(1, shelfSlots.length);
      const lvl = Math.floor(slot / per);
      const idx = (slot % per) + 1;
      return lvl === 0 ? `BAY A-${String(idx).padStart(2, '0')}` : `VAULT B${lvl}-${String(idx).padStart(2, '0')}`;
    }

// A floor slab (sitting on y = 0, `thick` high) with the round stairwell hole cut through it (used by Museum)
function floorWithStairwell(w, d, thick, hole) {
      const shape = new THREE.Shape([
        new THREE.Vector2(-w / 2, -d / 2), new THREE.Vector2(w / 2, -d / 2), new THREE.Vector2(w / 2, d / 2), new THREE.Vector2(-w / 2, d / 2)
      ]);
      const ring = new THREE.Path();
      ring.absarc(hole.x, -hole.z, STAIRWELL_R, 0, Math.PI * 2, true);
      shape.holes.push(ring);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 20 });
      geo.rotateX(-Math.PI / 2);
      return geo;
    }

// The top of the stairwell: a railing around the hole with a gap where he steps on (entryAngle,
// measured in the floor plane like Math.atan2(z, x)), and a dark floor down the hole while
// nobody is using it. Used by the Storehouse and the Museum.
// perM: the group's units a metre (1 in a group drawn in metres, 1.6 in one drawn in world units), so the
// guard rail stands a real 1.05 m over the floor either way
function buildBasementHatch(at, floorY, entryAngle = 0, perM = 1) {
      const g = new THREE.Group();
      const dark = new THREE.Mesh(new THREE.CircleGeometry(STAIRWELL_R, 24), new THREE.MeshStandardMaterial({ color: 0x0b0f17 }));
      dark.rotation.x = -Math.PI / 2;
      dark.position.y = Math.max(0.02, floorY - 0.05);
      dark.userData.stairwellDark = true;
      g.add(dark);
      const steel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
      const r = STAIRWELL_R + 0.06, gap = 0.55;
      const arc = [];
      for (let k = 0; k <= 24; k++) {
        const a = entryAngle + gap + (Math.PI * 2 - gap * 2) * (k / 24);
        arc.push(new THREE.Vector3(Math.cos(a) * r, floorY + 1.05 * perM - 0.03, Math.sin(a) * r));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 48, 0.03, 6, false), steel));
      for (let k = 0; k <= 6; k++) {
        const a = entryAngle + gap + (Math.PI * 2 - gap * 2) * (k / 6);
        const postH = 1.05 * perM - 0.03;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, postH, 0.05), steel);
        post.position.set(Math.cos(a) * r, floorY + postH / 2, Math.sin(a) * r);
        g.add(post);
      }
      g.position.set(at.x, 0, at.z);
      return g;
    }

function storehouseBasementLevels() {
      return Math.max(0, Math.ceil((storeHighestSlot() + 1) / Math.max(1, shelfSlots.length)) - 1);
    }

// Which floor an item is kept on: 0 is the shelves upstairs, 1 is basement B1, and so on
function storehouseLevelOf(name) {
      const it = storedItems().find(i => i.name === name);
      return !it || !shelfSlots.length ? 0 : Math.floor(it.slot / shelfSlots.length);
    }

// Life size on the shelf (a screwdriver stays small, a toolbox big) unless it's too big to fit,
// then sit it on the plank
function fitOnShelf(model) {
      lifeSize(model);
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      // Deeper than the plank but narrow: turn it to lie along the shelf
      if (size.z > SHELF_FIT.d && size.z > size.x) {
        model.rotation.y += Math.PI / 2;
        [size.x, size.z] = [size.z, size.x];
      }
      const k = Math.min(1, SHELF_FIT.w / size.x, SHELF_FIT.h / size.y, SHELF_FIT.d / size.z);
      if (k < 1) model.scale.multiplyScalar(k);
      const fitted = new THREE.Box3().setFromObject(model);
      model.position.y -= fitted.min.y;
      return model;
    }

// The shelves fill in only while the camera can see them (js/perf.js watches): far away each thing
// is a small coloured box, and its real model is built a few at a time as the camera comes close.
const MAX_SHELF_STANDINS = 64;
const MAX_SHELF_BUILD_QUEUE = 64;
let shelfModelsWanted = false;
let shelfStandIns = null;
let shelfBuildQueue = [];
let _zeroScaleMatrix = null;
let _hoverWorldPos = null;
let _hoverTargets = [];

function renderStorehouseShelves3D() {
      if (!shelfItemsGroup) return;
      // Each slot upstairs and what is in it (an empty slot, a copy taken out included, shows the bare plank)
      const onShelf = [];
      storedItems().forEach(it => { if (it.slot < shelfSlots.length) onShelf[it.slot] = it; });
      const key = (shelfModelsWanted ? 'models:' : 'boxes:') + onShelf.map((i, k) => (i ? `${k}=${i.id}:${i.name}` : '')).filter(Boolean).join('|') + '#' + storehouseBasementLevels();
      if (key === shelfRenderKey) return;
      shelfRenderKey = key;
      // Models already on the right shelf with the right thing stay where they are
      const keep = new Map();
      while (shelfItemsGroup.children.length) {
        const old = shelfItemsGroup.children.pop();
        const k = `${old.userData.slotIndex}:${old.userData.itemName}`;
        if (shelfModelsWanted && onShelf[old.userData.slotIndex] && onShelf[old.userData.slotIndex].name === old.userData.itemName && !keep.has(k)) {
          old.visible = true; // (a model he took down during a trip is shown again)
          keep.set(k, old);
        } else disposeShelfHolder(old);
      }
      while (overflowGroup.children.length) disposeShelfHolder(overflowGroup.children.pop());
      disposePerfStandIns(shelfStandIns);
      shelfStandIns = null;
      shelfBuildQueue = [];
      // Stand-ins everywhere a model isn't built yet
      const spots = [];
      onShelf.forEach((item, i) => {
        if (!item) return;
        const held = keep.get(`${i}:${item.name}`);
        if (held) { shelfItemsGroup.add(held); return; }
        if (spots.length >= MAX_SHELF_STANDINS) return;
        const slot = shelfSlots[i];
        spots.push({ x: slot.x, y: slot.y, z: slot.z, w: 0.34 / STOREHOUSE_SCALE, h: 0.3 / STOREHOUSE_SCALE, d: 0.3 / STOREHOUSE_SCALE, rotY: slot.rotY, color: perfColorFor(item.name), index: i });
        if (shelfModelsWanted && shelfBuildQueue.length < MAX_SHELF_BUILD_QUEUE) {
          shelfBuildQueue.push({ name: item.name, index: i, spot: spots.length - 1 });
        }
      });
      if (spots.length) {
        shelfStandIns = perfStandIns(spots);
        overflowGroup.add(shelfStandIns);
      }
      // More than the shelves hold: the rest is down in the basements, one floor's worth each
      const levels = storehouseBasementLevels();
      if (levels > 0) {
        const sign = makeSignMesh(levels === 1 ? 'VAULT B1' : `VAULTS B1-B${levels}`, { bg: '#1e293b', fg: '#fbbf24', width: 1.3, height: 0.24 });
        sign.position.set(0, 2.3, -STOREHOUSE_MODEL.d / 2 + 0.1);
        overflowGroup.add(sign);
      }
      // While he is in there putting things away, they appear on the shelf straight away
      if (shelfModelsWanted && storehouseInUse()) buildQueuedShelfModels(Infinity);
    }

function disposeShelfHolder(obj) {
      obj.traverse(o => { if (o.geometry && !(o.userData && o.userData.sharedGeometry)) o.geometry.dispose(); });
    }

function storehouseInUse() {
      return typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site && indoorTrip.site.key === 'storehouse';
    }

// Build waiting shelf models: up to `count`, and for no more than about 5 ms per frame,
// so coming close never stalls the game (one that takes longer goes on in the next frame: its box stands there till it is whole)
function buildQueuedShelfModels(count) {
      let built = 0;
      const until = performance.now() + 5;
      while (shelfBuildQueue.length && built < count && (count === Infinity || !built || performance.now() < until)) {
        const job = shelfBuildQueue[0], steps = job.steps || (job.steps = buildItemModel3DSteps(job.name, { label: false }));
        let r;
        try { do r = steps.next(); while (!r.done && (count === Infinity || performance.now() < until)); } catch (e) { shelfBuildQueue.shift(); throw e; }   // (one that fails is not tried again and again)
        if (!r.done) return;
        shelfBuildQueue.shift();
        const holder = shelfHolderOf(r.value, job.name, shelfSlots[job.index]);
        holder.userData.slotIndex = job.index;
        holder.userData.storeLevel = 0;
        // Under the barn roof their own shadows hardly show, and real models would double their cost
        holder.traverse(o => { if (o.isMesh) o.castShadow = false; });
        shelfItemsGroup.add(holder);
        if (shelfStandIns) {
          if (!_zeroScaleMatrix) _zeroScaleMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
          shelfStandIns.setMatrixAt(job.spot, _zeroScaleMatrix);
          shelfStandIns.instanceMatrix.needsUpdate = true;
        }
        built++;
      }
    }

// Called by the perf watcher: near is true while the camera can see in (or he is inside)
function showStorehouseModels(near) {
      shelfModelsWanted = near;
      renderStorehouseShelves3D();
    }

// Every frame while it is watched: build a few more
function storehouseModelsTick(near) {
      if (near && shelfBuildQueue.length && (typeof perfMayBuild !== 'function' || perfMayBuild())) buildQueuedShelfModels(12);
    }

// Name tag for whatever shelf item the cursor is over
function setHoveredStoreLabel(raycaster) {
      if (!shelfItemsGroup) return;
      _hoverTargets.length = 0;
      for (let i = 0; i < shelfItemsGroup.children.length; i++) _hoverTargets.push(shelfItemsGroup.children[i]);
      if (overflowGroup) for (let i = 0; i < overflowGroup.children.length; i++) _hoverTargets.push(overflowGroup.children[i]);
      const hits = _hoverTargets.length ? raycaster.intersectObjects(_hoverTargets, true) : [];
      let target = null;
      if (hits.length) {
        target = hits[0].object;
        while (target && !(target.userData && target.userData.itemName)) target = target.parent;
      }
      if (target === storeHovered) return;
      storeHovered = target;
      if (storeHoverTag) {
        scene.remove(storeHoverTag);
        storeHoverTag.material.map.dispose();
        storeHoverTag = null;
      }
      if (!target) return;
      storeHoverTag = makeSignMesh(String(target.userData.itemName).slice(0, 26).toUpperCase(), { bg: '#fff7ed', fg: '#7c2d12', width: 1.1, height: 0.22, loose: true });
      if (!_hoverWorldPos) _hoverWorldPos = new THREE.Vector3();
      target.getWorldPosition(_hoverWorldPos);
      storeHoverTag.position.set(_hoverWorldPos.x, _hoverWorldPos.y + 0.62, _hoverWorldPos.z);
      storeHoverTag.quaternion.copy(camera.quaternion);
      scene.add(storeHoverTag);
    }

// --- Errands ---------------------------------------------------------------------------------
// Where a thing goes: its floor, its shelf slot (local to the Storehouse, as on the ground floor)
// and where he stands to reach it. index is its place in storedItems().
function storehouseSlotFor(index) {
      if (index < 0 || !shelfSlots.length) return null;
      const slot = shelfSlots[index % shelfSlots.length];
      return {
        level: Math.floor(index / shelfSlots.length), slot,
        // (close enough that his hands reach the shelf's middle; still clear of the rack's front beam)
        stand: { x: slot.x + Math.sin(slot.rotY) * 0.47, z: slot.z + Math.cos(slot.rotY) * 0.47 }
      };
    }

// The model as it sits on a shelf, in its slot
function shelfHolderFor(name, slot) { return shelfHolderOf(buildItemModel3D(name, { label: false }), name, slot); }
function shelfHolderOf(model, name, slot) {
      const holder = new THREE.Group();
      holder.add(fitOnShelf(model));
      holder.position.set(slot.x, slot.y, slot.z);
      holder.scale.setScalar(1 / STOREHOUSE_SCALE); // (the building is scaled up; the thing keeps its own size)
      holder.rotation.y = slot.rotY;
      holder.userData.itemName = name;
      return holder;
    }

// New things for the shelves, but what lies out at a job that goes on with it (js/roadworks.js)
function storeNewToPutAway() { return state.unstoredItems.filter(n => !(typeof rwKeepsOut === 'function' && typeof n === 'string' && rwKeepsOut(n))); }
// Anything waiting to go on a shelf: new things, or a copy he took down and is done with
function storehouseHasPutAway() {
      return storeNewToPutAway().length > 0 || storeCopiesToPutBack().length > 0;
    }

// Put one new copy of `name` on the shelves at `slot` (or the lowest empty one if that was taken meanwhile)
function storePlaceNewCopy(name, slot) {
      const i = state.unstoredItems.indexOf(name);
      if (i < 0) return false;
      const copies = syncStoreCopies();
      const used = new Set(copies.map(c => c.slot));
      state.unstoredItems.splice(i, 1);
      copies.push({ id: storeCopyNewId(), name, slot: Number.isInteger(slot) && !used.has(slot) ? slot : storeLowestFreeSlot(used), out: false });
      invalidateStoreCache();
      return true;
    }

// Carry new things to the Storehouse and put them on the shelves, and put back what he took down to use:
// he walks in, goes to each one's own shelf (down the stairs if it belongs in a basement) and sets it there.
// A copy he took out goes back to its own slot; each new copy gets an empty slot of its own.
async function putAwayItems() {
      if (!storehouseHasPutAway() || state.isBusy || state.isBuilding || state.isPracticing) return false;
      state.isPracticing = true;
      try {
        // (an older bug could leave a made thing without a name: drop it, it can't be shelved or used)
        state.unstoredItems = state.unstoredItems.filter(n => typeof n === 'string' && n.trim());
        state.belongings = state.belongings.filter(b => b && typeof b.name === 'string' && b.name.trim());
        let items = storeNewToPutAway(), returns = storeCopiesToPutBack().slice();
        // (a tool that lies where he used it he fetches from there, two together when he can carry them so, js/jobtools.js)
        let pair = null;
        // (what he made, straight from the machine: that one, and nothing out of the air for the others, js/realplaces.js)
        const made = items.find(n => typeof placeInHands === 'function' && placeInHands(n));
        if (made) { items = [made]; returns = []; }
        if (!made && typeof jobPocketFor === 'function') jobPocketFor(items);
        const left = !made && typeof jobLaidFind === 'function' ? items.find(n => jobLaidFind(n)) : null;
        if (left && !jobToolInHand()) { if (await jobToolPick(jobLaidFind(left))) { items = [left]; returns = []; } else items = items.filter(n => n !== left); if (!items.length && !returns.length) { doWhenFree(putAwayItems, { key: 'putaway', delayMs: 60000 }); return false; } }
        const laid = typeof jobLaidFind === 'function' && returns.find(c => jobLaidFind(c.name));
        if (laid && (typeof jobToolInHand !== 'function' || !jobToolInHand())) {
          state.moodTitle = `Fetching the ${laid.name.replace(/^(an?|the)\s+/i, '')} back in`.slice(0, 80);
          renderAllUI();
          const lying = jobLaidFind(laid.name), more = returns.find(c => c !== laid && jobLaidFind(c.name) && jobPair(laid.name, c.name));
          if (more && await jobToolPickTwo(lying, jobLaidFind(more.name))) { items = []; pair = jobPair(laid.name, more.name); returns = [laid, more]; }
          else if (jobToolInHand() && returns.some(c => jobSameName(c.name, jobToolInHand()))) { items = []; returns = [returns.find(c => jobSameName(c.name, jobToolInHand()))]; }
          else if (await jobToolPick(lying)) { items = []; returns = [laid]; }
          else if (lying.obj.parent) {
            // (could not get to it now: it stays lying there and he tries again, later each time, half an hour at most. It never comes into his
            // hands from afar: at the fourth try it did, and the first one still lay there, BUG-530)
            lying.missed = (lying.missed || 0) + 1;
            returns = returns.filter(c => !jobLaidFind(c.name));
            if (!items.length && !returns.length) { doWhenFree(putAwayItems, { key: 'putaway', delayMs: Math.min(1800000, 60000 * 2 ** (lying.missed - 1)) }); return false; }
          }
          if (jobLaid.length) doWhenFree(putAwayItems, { key: 'putaway', delayMs: 3000 });
        }
        else if (laid) {
          // (his hands are full: what lies out there waits for a walk of its own, it is not in his hands because he is)
          returns = returns.filter(c => !jobLaidFind(c.name) || jobSameName(c.name, jobToolInHand()));
          if (!items.length && !returns.length) { doWhenFree(putAwayItems, { key: 'putaway', delayMs: 60000 }); return false; }
          doWhenFree(putAwayItems, { key: 'putaway', delayMs: 3000 });
        }
        // One walk a thing (or the two he holds): of several, only the first was in his hands, the others came onto the belt out of the air
        // (BUG-385). What he holds first; for the rest he comes again
        const inHand = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData ? [carriedObject.userData.madeItem, carriedObject.userData.itemName].filter(Boolean) : [];
        if (typeof jobToolInHand === 'function' && jobToolInHand()) inHand.push(jobToolInHand());
        let later = false;
        if (!pair && items.length + returns.length > 1) {
          const same = n => inHand.some(h => h.toLowerCase() === n.toLowerCase()), item = items.find(same), back = returns.find(c => same(c.name));
          if (item === undefined && back) { items = []; returns = [back]; }
          else if (items.length) { items = [item === undefined ? items[0] : item]; returns = []; }
          else returns = [returns[0]];
          later = true;
        }
        const names = [...items, ...returns.map(c => c.name)];
        // Where each one will sit (worked out now, so nothing shifts while he walks): a copy he took out
        // goes back to its own slot, each new one to the lowest empty slot
        const used = new Set(syncStoreCopies().map(c => c.slot));
        const placed = [
          ...returns.map(c => ({ name: c.name, slot: c.slot, copy: c })),
          ...items.map(name => { const slot = storeLowestFreeSlot(used); used.add(slot); return { name, slot, copy: null }; })
        ].sort((p, q) => pair ? (jobSameName(q.name, pair[0]) ? 1 : 0) - (jobSameName(p.name, pair[0]) ? 1 : 0) : p.slot - q.slot).map(p => ({ ...p, at: storehouseSlotFor(p.slot), done: false }));
        if (typeof setCarriedObject === 'function' && placed.length && !(typeof jobToolInHand === 'function' && jobToolInHand() === placed[0].name)) setCarriedObject(buildItemModel3D(placed[0].name, { label: false }), 0, { inHand: true, fromPack: true }); // (already his, out of the pack on his back: no reach to the ground)
        state.currentLocKey = 'custom';
        state.customPlaceName = 'his Storehouse';
        state.microPose = 'normal';
        state.moodEmoji = '📦';
        state.moodTitle = (items.length ? `Putting away ${names.length > 1 ? `${names.length} things` : names[0]}` : `Putting the ${names[0].replace(/^(an?|the)\s+/i, '')} back`).slice(0, 80);
        state.speechBubble = items.length ? `Taking ${names.length > 1 ? 'my new things' : names[0]} to the Storehouse.` : `Putting ${names.length > 1 ? 'my things' : `the ${names[0].replace(/^(an?|the)\s+/i, '')}`} back where ${names.length > 1 ? 'they go' : 'it goes'}.`;
        renderAllUI();
        const shelve = p => () => {
          if (p.done) return true;
          p.done = true;
          if (p.copy) { p.copy.out = false; invalidateStoreCache(); }
          else storePlaceNewCopy(p.name, p.slot);
          renderStorehouseShelves3D();
          return true;
        };
        // He feeds the first few into the AS/RS conveyor; the rest are logged directly to the vault
        // (the way there stayed shut and the job is kept, js/findaway.js: he never got in, so it stays on his list. It was booked onto its shelf from afar)
        const setOff = Date.now(), stays = () => Boolean(state.wayKept && state.wayKept.at >= setOff);
        const jobs = placed.map((p, k) => (p.at && k < 4 ? {
          mode: 'asrs-place', level: p.at.level, slot: p.at.slot, bayCode: storehouseBayCode(p.slot), what: p.name,
          carry: () => buildItemModel3D(p.name, { label: false }),
          // (two in his hands: both onto the belt at once, the second one waits there for its turn)
          also: pair && k === 0 ? () => jobBundle(lifeSize(buildItemModel3D(pair[0], { label: false })), lifeSize(buildItemModel3D(pair[1], { label: false }))) : null,
          waiting: Boolean(pair && k === 1),
          onPlaced: shelve(p), stays
        } : { mode: 'bookkeeping', onPlaced: shelve(p), stays }));
        if (typeof goIndoors === 'function') await goIndoors('storehouse', jobs);
        if (stays() && !placed.some(p => p.done)) { savePersistentBrainState(); return false; }
        placed.forEach(p => shelve(p)());
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        // (one walk a thing: the rest when he comes again; what lies out there or stands at a machine soon, else something else in between, if he likes)
        if ((made || left || later) && storehouseHasPutAway() && typeof doWhenFree === 'function') doWhenFree(putAwayItems, { key: 'putaway', delayMs: made || left ? 3000 : 20000 });
        renderStorehouseShelves3D();
        if (items.length) {
          const listText = items.length > 3 ? `${items.slice(0, 3).join(', ')} and ${items.length - 3} more` : items.join(', ');
          state.speechBubble = `All put away: ${listText}. The shelves are filling up.`;
          state.diaryEntries.unshift({
            time: 'Tidying Up', location: 'his Storehouse', mood: '📦 Putting things away',
            vitals: `⚡ ${state.health}% • 🥕 ${state.fullness}% • ✨ ${state.wonderLevel}% • 🌊 ${state.calmLevel}%`,
            text: `Dear Diary, I put ${listText} into the Storehouse AS/RS. I like knowing where everything is.`
          });
          state.calmLevel = Math.min(100, state.calmLevel + 4);
        } else {
          state.speechBubble = `The ${returns[0].name.replace(/^(an?|the)\s+/i, '')}${returns.length > 1 ? ` and ${returns.length - 1} more` : ''} ${returns.length > 1 ? 'are' : 'is'} back in storage.`;
        }
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isPracticing = false;
      }
    }

// The walk to its door, set off on again when snow, a slow computer or something in the way cut it short
async function storehouseDoorReached() {
      const site = typeof basementSite === 'function' ? basementSite('storehouse') : null;
      if (!site || !site.outside || typeof siteToWorld !== 'function') return true;
      const door = siteToWorld(site, site.outside.x, site.outside.z, 0), off = () => Math.hypot(state.botPos.x - door.x, state.botPos.z - door.z);
      for (let i = 0; i < 3 && off() > 1; i++) {
        state.targetPos = { x: door.x, z: door.z };
        if ((await waitForArrival(60000 + off() * 2500)) !== false && off() <= 1.6) return true;
      }
      return off() <= 1.6;
    }

// Bulk goods leave by the loading side, on the forklift or in the barrow (js/projects.js megaHaul): off the shelf
function storeTakeOut(name) {
      const item = storedItems().find(i => i.name.toLowerCase() === String(name).toLowerCase()), copy = item && (state.storeCopies || []).find(c => c.id === item.id);
      if (!copy) return false;
      copy.out = true;
      invalidateStoreCache();
      renderStorehouseShelves3D();
      return true;
    }

// Before a job that needs a tool, he walks over, looks it up at the AS/RS kiosk and picks it up off the conveyor.
// Called from inside another activity, so it doesn't change the activity flags itself.
// That copy is out (its slot shows empty) until he puts it back once he is free again.
// opts.also: another long tool that comes out in the same visit, carried together with it (js/jobtools.js jobBundle)
async function fetchFromStorehouse(matchName, opts = {}) {
      const matches = n => (matchName instanceof RegExp ? matchName.test(n) : n.toLowerCase() === String(matchName).toLowerCase());
      // He still has one out from last time (not put back yet): he uses that, not a second copy
      // (one that lies in the tote on the trolley is not at hand)
      const inTote = typeof trolleyToteNames === 'function' ? trolleyToteNames().slice() : [];
      const already = storeCopiesOut().filter(c => { const i = inTote.indexOf(String(c.name).toLowerCase()); if (i >= 0) inTote.splice(i, 1); return i < 0; }).find(c => matches(c.name));
      if (already) {
        if (typeof setCarriedObject === 'function' && (typeof carriedObject === 'undefined' || !carriedObject)) setCarriedObject(buildItemModel3D(already.name, { label: false }));
        return { name: already.name, kind: storeCopyKinds.get(already.name.toLowerCase()) || 'thing', id: already.id, slot: already.slot };
      }
      const list = storedItems();
      const item = list.find(i => (matchName instanceof RegExp ? matchName.test(i.name) : i.name.toLowerCase() === String(matchName).toLowerCase()));
      if (!item) return null;
      // Never from inside another indoor trip (a Workshop visit, say): goIndoors would queue this trip behind
      // the one still running, which waits for this one, and both would wait for ever
      if (typeof interiorVisitOver === 'function') await interiorVisitOver();
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) {
        console.warn('fetchFromStorehouse: called during another indoor trip; fetch it before the trip', item.name);
        return null;
      }
      if (typeof noteItemUsed === 'function') noteItemUsed(item.name);
      const plain = item.name.replace(/^(an?|the)\s+/i, '');
      state.currentLocKey = 'custom';
      state.customPlaceName = 'his Storehouse';
      state.microPose = 'normal';
      state.moodEmoji = '📦';
      state.moodTitle = `Retrieving the ${plain} from the Storehouse`.slice(0, 80);
      renderAllUI();
      const at = storehouseSlotFor(item.slot);
      const copy = (state.storeCopies || []).find(c => c.id === item.id);
      const second = opts.also ? list.find(i => i.id !== item.id && i.name.toLowerCase() === String(opts.also).toLowerCase()) : null, at2 = second && storehouseSlotFor(second.slot);
      const ready = second && at2 && typeof jobBundle === 'function' && (await Promise.all([item.name, second.name].map(n => typeof preloadRealModel === 'function' ? preloadRealModel(n).catch(() => null) : null)), true);
      const carry = () => {
        const obj = buildItemModel3D(item.name, { label: false });
        return ready ? jobBundle(lifeSize(obj), lifeSize(buildItemModel3D(second.name, { label: false }))) : obj;
      };
      const copy2 = ready ? (state.storeCopies || []).find(c => c.id === second.id) : null;
      if (typeof goIndoors === 'function' && at) {
        // (never reached the door: it stays on its shelf, nothing comes into his hands from afar)
        if (!(await storehouseDoorReached())) return null;
        await goIndoors('storehouse', [{
          mode: 'asrs-take', level: at.level, slot: at.slot, bayCode: storehouseBayCode(item.slot),
          what: `The ${plain}`, itemName: item.name, carried: carry,
          also: ready ? { level: at2.level, slot: at2.slot, bayCode: storehouseBayCode(second.slot), itemName: second.name } : null,
          onStart: () => { if (copy) { copy.out = true; invalidateStoreCache(); } if (copy2) { copy2.out = true; invalidateStoreCache(); } renderStorehouseShelves3D(); }
        }]);
      }
      // That copy is in his hands now: its slot stays empty until he puts it back
      if (copy) { copy.out = true; invalidateStoreCache(); }
      if (copy2) { copy2.out = true; invalidateStoreCache(); }
      renderStorehouseShelves3D();
      if (typeof doWhenFree === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
      if (typeof setCarriedObject === 'function' && (typeof carriedObject === 'undefined' || !carriedObject)) setCarriedObject(carry());
      return item;
    }

function storehouseSummaryForAI() {
      const items = storedItems().map(i => i.name);
      return items.length ? items.slice(-20).join(', ') : 'empty';
    }
