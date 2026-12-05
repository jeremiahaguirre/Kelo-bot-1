// Kelo-bot-1 — js/storehouse.js
// Loaded after items3d.js. Kelo-1's Storehouse: a barn with an open front where everything he
// owns sits on shelves as its real 3D model (names appear on hover). After he picks up his mail
// he carries new things over and puts them away, and before digging or practising a hobby he
// stops by to grab the tool he needs.

// Modelled in its own units (STOREHOUSE_MODEL) and scaled up to real size: a doorway about 2.1 m high,
// walls about 2.6 m. x, z, w, d and wallH are in world units. Everything inside (shelf slots, the
// stairwell, the basements, his walk) is in the model's units, so it all scales with the group;
// the things on the shelves are shown at their own size (shelfHolderFor).
const STOREHOUSE_SCALE = 1.6;
const STOREHOUSE_MODEL = { w: 5.2, d: 3.6, wallH: 2.6 };
const STOREHOUSE = { x: MAP_LAYOUT.storehouse.x, z: MAP_LAYOUT.storehouse.z, w: 5.2 * STOREHOUSE_SCALE, d: 3.6 * STOREHOUSE_SCALE, wallH: 2.6 * STOREHOUSE_SCALE };
const SHELF_SLOT = 0.68;
// The room a thing has in its shelf slot (world units): the slot's width, the clear height under the
// next shelf and the plank's depth. A thing bigger than that is shown smaller; long things lie across.
const SHELF_FIT = { w: 1.0, h: 0.74, d: 0.72 };
// AS/RS layout in model units (local to the Storehouse).
const STOREHOUSE_LIFT_LOCAL = { x: 0.35, z: -0.35, w: 0.86, d: 0.86 };
const STOREHOUSE_CONVEYOR_LOCAL = { x: 0.35, z: 0.45, y: 0.62, w: 0.64, len: 0.96, intakeZ: 0.82, shaftZ: -0.35 };
const STOREHOUSE_KIOSK_LOCAL = { x: -1.15, z: 0.35, screenY: 0.96, screenZ: 0.48 };
const STOREHOUSE_HATCH_LOCAL = { x: STOREHOUSE_LIFT_LOCAL.x, z: STOREHOUSE_LIFT_LOCAL.z };
const STOREHOUSE_OUTSIDE_Z = 2.75; // where he waits at the doorway (model units, in front of the open front)
const STAIRWELL_R = 0.8;          // the round shaft in each floor the glass elevator rides through (used by Museum)
const BASEMENT_LEVEL_DEPTH = 3.4; // floor to floor, tall enough for him to stand up in

let storehouseGroup = null;
let shelfItemsGroup = null;
let overflowGroup = null;
let asrsDynamicGroup = null;
let storehouseLiftPlatform = null;
let asrsTransitGroup = null;
let storehouseLedMeshes = [];
let storehouseKioskCanvas = null;
let storehouseKioskCtx = null;
let storehouseKioskTex = null;
let shelfSlots = [];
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
      return all.filter(i => i.name && typeof i.name === 'string' && !(typeof vehicleTypeFor === 'function' && vehicleTypeFor(i.name))
        && !(typeof wreckPieceAtCrash === 'function' && wreckPieceAtCrash(i.name))
        && !(typeof isSetUpMachine === 'function' && isSetUpMachine(i.name))
        && !(typeof keptAtWeldStudio === 'function' && keptAtWeldStudio(i.name)));
    }

// Each copy on the shelves has its own record: state.storeCopies = [{ id, name, slot, out }].
// slot counts across floors (shelfSlots.length per floor: 0 is the first slot upstairs, then B1...).
// out: he took that copy down to use it; its slot stays empty (and his) until he puts it back.
// Things he owns but hasn't put away yet (state.unstoredItems, one name per copy) have no record.
let storeCopyKinds = new Map();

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
      const owned = storeShelfOwned();
      if (!Array.isArray(state.storeCopies)) storeMigrateCopies(owned);
      const want = new Map();
      storeCopyKinds = new Map();
      owned.forEach(i => {
        const k = i.name.toLowerCase();
        const w = want.get(k) || { name: i.name, n: 0 };
        w.n++;
        want.set(k, w);
        if (!storeCopyKinds.has(k)) storeCopyKinds.set(k, i.kind);
      });
      state.unstoredItems.forEach(n => { const w = want.get(String(n).toLowerCase()); if (w && w.n > 0) w.n--; });
      const have = new Map();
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
      return state.storeCopies;
    }

// What is on the shelves right now, in slot order (a copy he has taken out is not: its slot shows empty)
function storedItems() {
      return syncStoreCopies().filter(c => !c.out).slice().sort((a, b) => a.slot - b.slot)
        .map(c => ({ name: c.name, kind: storeCopyKinds.get(c.name.toLowerCase()) || 'thing', id: c.id, slot: c.slot }));
    }

// Copies he has taken down to use and not yet put back
function storeCopiesOut() {
      return syncStoreCopies().filter(c => c.out);
    }

// The last slot in use (taken-out copies keep theirs), or -1 when the shelves are empty
function storeHighestSlot() {
      return syncStoreCopies().reduce((m, c) => Math.max(m, c.slot), -1);
    }

// Older or damaged saves: keep only well-formed records, one per slot
function cleanStoreCopies() {
      if (!Array.isArray(state.storeCopies)) { state.storeCopies = null; return; }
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
    }

function buildStorehouse3D() {
      const { x: cx, z: cz } = STOREHOUSE, { w, d, wallH } = STOREHOUSE_MODEL, S = STOREHOUSE_SCALE;
      const gy = getAnalyticalGroundHeight(cx, cz);
      storehouseGroup = new THREE.Group();
      storehouseGroup.position.set(cx, gy, cz);
      storehouseGroup.scale.setScalar(S);

      const barnRed = new THREE.MeshStandardMaterial({ color: 0xa63d2a, roughness: 0.85 });
      const trim = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      // a sealed concrete floor and steel pallet racking (blue uprights, orange beams, galvanised decks)
      const woodFloor = new THREE.MeshStandardMaterial({ color: 0xa9a59c, roughness: 0.55 });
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
      // Front: two short wall pieces and a header beam around a wide open doorway
      const frontPieceW = (w - 2.6) / 2;
      const frontL = new THREE.Mesh(new THREE.BoxGeometry(frontPieceW, wallH, 0.15), barnRed);
      frontL.position.set(-w / 2 + frontPieceW / 2, wallH / 2, d / 2);
      const frontR = frontL.clone();
      frontR.position.x = w / 2 - frontPieceW / 2;
      const header = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.17), barnRed);
      header.position.set(0, wallH - 0.25, d / 2);
      // White X-braces on the front panels, classic barn style
      [frontL, frontR].forEach(panel => {
        [0.9, -0.9].forEach(rot => {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, Math.hypot(frontPieceW, wallH - 0.6) * 0.9, 0.02), trim);
          brace.position.set(panel.position.x, (wallH - 0.5) / 2, d / 2 + 0.09);
          brace.rotation.z = rot * Math.atan2(frontPieceW, wallH - 0.6);
          storehouseGroup.add(brace);
        });
      });
      // Gambrel roof: steep lower slopes and a shallow top, see-through in cutaway mode
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, transparent: true, opacity: state.roofCutaway ? 0.18 : 0.95, side: THREE.DoubleSide });
      const profile = new THREE.Shape([
        new THREE.Vector2(-w / 2 - 0.25, 0), new THREE.Vector2(-w / 2 + 0.55, 1.0), new THREE.Vector2(0, 1.55),
        new THREE.Vector2(w / 2 - 0.55, 1.0), new THREE.Vector2(w / 2 + 0.25, 0)
      ]);
      const roofGeo = new THREE.ExtrudeGeometry(profile, { depth: d + 0.5, bevelEnabled: false });
      roofGeo.translate(0, 0, -(d + 0.5) / 2);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = wallH;
      cutawayRoofMeshes.push(roof);
      const sign = makeSignMesh('STOREHOUSE', { bg: '#f8fafc', fg: '#a63d2a', width: 2.2, height: 0.36 });
      sign.position.set(0, wallH - 0.25, d / 2 + 0.1);
      storehouseGroup.add(floor, back, left, right, frontL, frontR, header, roof, sign);

      // Shelving: one long rack on the back wall and one on each side wall, three shelves high
      shelfSlots = [];
      const levels = [0.3, 0.85, 1.4]; // (about 0.3, 0.85 and 1.4 m up: the top one at his reach)
      const addRack = (x0, z0, along, length, faceRotY) => {
        const slots = Math.floor(length / SHELF_SLOT);
        // which way the rack's front faces (into the room)
        const fx = along === 'x' ? 0 : -Math.sign(x0), fz = along === 'x' ? -Math.sign(z0) || 1 : 0;
        levels.forEach((y, li) => {
          const plank = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? length : 0.5, 0.06, along === 'x' ? 0.5 : length), shelfWood);
          plank.position.set(x0, y, z0);
          plank.castShadow = true;
          storehouseGroup.add(plank);
          // orange step beams front and back, and a label strip on the front one
          [1, -1].forEach(side => {
            const beam = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? length : 0.05, 0.08, along === 'x' ? 0.05 : length), rackOrange);
            beam.position.set(x0 + fx * side * 0.26, y - 0.02, z0 + fz * side * 0.26);
            storehouseGroup.add(beam);
          });
          const lab = storeRackLabels(rackLetter, li, Math.floor(length / SHELF_SLOT), length);
          lab.position.set(x0 + fx * 0.29, y - 0.02, z0 + fz * 0.29);
          lab.rotation.y = Math.atan2(fx, fz);
          storehouseGroup.add(lab);
        });
        // a yellow safety line on the floor along the rack's front
        const line = new THREE.Mesh(new THREE.PlaneGeometry(along === 'x' ? length : 0.05, along === 'x' ? 0.05 : length), lineYellow);
        line.rotation.x = -Math.PI / 2;
        line.position.set(x0 + fx * 0.42, 0.158, z0 + fz * 0.42);
        storehouseGroup.add(line);
        rackLetter = String.fromCharCode(rackLetter.charCodeAt(0) + 1);
        levels.forEach(y => {
          for (let k = 0; k < slots; k++) {
            const offset = -length / 2 + SHELF_SLOT * (k + 0.5);
            shelfSlots.push({ x: along === 'x' ? x0 + offset : x0, y: y + 0.04, z: along === 'x' ? z0 : z0 + offset, rotY: faceRotY });
          }
        });
        // blue upright frames at the ends and every ~1.4 along, front and back
        const bays = Math.max(1, Math.round(length / 1.4));
        for (let b = 0; b <= bays; b++) {
          const at = -length / 2 + length * b / bays;
          [1, -1].forEach(side => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), rackBlue);
            post.position.set((along === 'x' ? x0 + at : x0) + fx * side * 0.26, 0.8, (along === 'x' ? z0 : z0 + at) + fz * side * 0.26);
            storehouseGroup.add(post);
          });
        }
      };
      let rackLetter = 'A';
      addRack(0, -d / 2 + 0.35, 'x', w - 1.0, 0);
      addRack(-w / 2 + 0.35, -0.15, 'z', d - 1.3, Math.PI / 2);
      addRack(w / 2 - 0.35, -0.15, 'z', d - 1.3, -Math.PI / 2);

      // A roller door rolled up in its drum over the doorway, with its guide rails
      const steel = new THREE.MeshStandardMaterial({ color: 0x8d959e, roughness: 0.4, metalness: 0.7 });
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.7, 16), steel);
      drum.rotation.z = Math.PI / 2; drum.position.set(0, wallH - 0.72, d / 2 - 0.2);
      storehouseGroup.add(drum);
      [-1.33, 1.33].forEach(x => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, wallH - 0.7, 0.08), steel);
        rail.position.set(x, (wallH - 0.7) / 2, d / 2 - 0.12);
        storehouseGroup.add(rail);
      });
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

      // Details at the house's level (js/materials.js kit): a stone base, corner boards, a barn-door
      // track with its hangers, a lamp over the doorway, fascia and gutters, side windows
      if (typeof bldKit === 'function') {
        const K = bldKit();
        bldBase(storehouseGroup, w, d, wallH, { footMat: K.stone, cornerMat: trim });
        const front = bldFace(storehouseGroup, 'front', w, d);
        bldBox(front, w - 0.2, 0.08, 0.06, K.darkMetal, 0, wallH - 0.55, 0.14);
        [-1, 1].forEach(sx => {
          const x = sx * (1.3 + frontPieceW / 2 - 0.05);
          bldBox(front, frontPieceW - 0.1, 0.1, 0.06, trim, x, wallH - 0.72, 0.1);
          bldBox(front, frontPieceW - 0.1, 0.1, 0.06, trim, x, 0.12, 0.1);
          bldBox(front, 0.06, 0.06, 0.12, K.darkMetal, x - sx * (frontPieceW / 2 - 0.25), wallH - 0.5, 0.17);
        });
        bldLamp(front, 0, wallH - 0.85);
        bldBox(front, 2.6, 0.06, 0.08, trim, 0, 0.04, 0.02); // threshold
        ['left', 'right'].forEach(side => { const f = bldFace(storehouseGroup, side, w, d); bldWindow(f, 0, 2.05, 0.7, 0.45, { frame: trim }); });
        bldEaves(storehouseGroup, w, d, wallH - 0.05, { overhang: 0.22, fascia: trim, fasciaH: 0.12, gutterSides: [1, -1] });
      }
      shelfItemsGroup = new THREE.Group();
      overflowGroup = new THREE.Group();
      storehouseGroup.add(shelfItemsGroup, overflowGroup);
      // Real board siding, painted trim and a steel roof (js/materials.js)
      if (typeof dressBuilding === 'function') dressBuilding(storehouseGroup, [[barnRed, 'siding', 2], [trim, 'paintedwood'], [roofMat, 'metalroof', 2], [woodFloor, 'concretefloor', 2]]);
      scene.add(storehouseGroup);
      // Static parts joined per material (the shelves' contents, the roof, AS/RS dynamic parts and the sign stay apart)
      if (typeof bldFinish === 'function') bldFinish(storehouseGroup, () => [shelfItemsGroup, overflowGroup, asrsDynamicGroup, roof, sign]);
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
      const W = 64 * Math.max(1, slots), cv = document.createElement('canvas'); cv.width = W; cv.height = 24;
      const g = cv.getContext('2d');
      g.fillStyle = '#e0631c'; g.fillRect(0, 0, W, 24);
      for (let k = 0; k < slots; k++) {
        g.fillStyle = '#f8fafc'; g.fillRect(k * 64 + 6, 3, 52, 18);
        g.fillStyle = '#111827'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(`${letter}${level + 1}-${String(k + 1).padStart(2, '0')}`, k * 64 + 32, 12.5);
      }
      const tex = new THREE.CanvasTexture(cv);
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

// Build the AS/RS Lift Shaft, Delivery Conveyor Table, Moving Lift Platform, and Digital Lookup Kiosk
function buildStorehouseASRS(staticParent, dynParent, lineYellow) {
      const L = STOREHOUSE_LIFT_LOCAL, C = STOREHOUSE_CONVEYOR_LOCAL, K = STOREHOUSE_KIOSK_LOCAL;
      const darkSteel = new THREE.MeshStandardMaterial({ color: 0x26303d, roughness: 0.4, metalness: 0.75 });
      const brushedSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.85 });
      const rollerMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.88 });
      const shaftWallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.4 });
      const ledMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.5, roughness: 0.25 });

      // 1. Illuminated Lift Shaft (curb, corner guide columns, vault floor, LED strips)
      const shaftDepth = 1.9;
      const vaultFloor = new THREE.Mesh(new THREE.BoxGeometry(L.w + 0.08, 0.08, L.d + 0.08), shaftWallMat);
      vaultFloor.position.set(L.x, -1.78, L.z);
      staticParent.add(vaultFloor);
      // Back & side shaft skirts below floor level
      const backSkirt = new THREE.Mesh(new THREE.BoxGeometry(L.w + 0.08, shaftDepth, 0.05), shaftWallMat);
      backSkirt.position.set(L.x, 0.15 - shaftDepth / 2, L.z - L.d / 2 - 0.025);
      staticParent.add(backSkirt);
      [-1, 1].forEach(sx => {
        const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, shaftDepth, L.d + 0.08), shaftWallMat);
        sideSkirt.position.set(L.x + sx * (L.w / 2 + 0.025), 0.15 - shaftDepth / 2, L.z);
        staticParent.add(sideSkirt);
        // Vertical corner guide columns from vault floor up to conveyor height
        [-1, 1].forEach(sz => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.055, shaftDepth + 0.55, 0.055), darkSteel);
          col.position.set(L.x + sx * (L.w / 2 - 0.02), 0.15 - shaftDepth / 2 + 0.27, L.z + sz * (L.d / 2 - 0.02));
          staticParent.add(col);
        });
        // Vertical cyan LED strip inside shaft
        const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.02, shaftDepth - 0.1, 0.02), ledMat.clone());
        vLed.position.set(L.x + sx * (L.w / 2 - 0.05), 0.15 - shaftDepth / 2, L.z - L.d / 2 + 0.05);
        dynParent.add(vLed);
        storehouseLedMeshes.push(vLed);
      });
      // Safety yellow floor border around lift shaft
      const curbT = 0.04;
      [
        [L.x, L.z - L.d / 2 - 0.03, L.w + 0.12, curbT],
        [L.x - L.w / 2 - 0.03, L.z, curbT, L.d + 0.08],
        [L.x + L.w / 2 + 0.03, L.z, curbT, L.d + 0.08]
      ].forEach(([x, z, bw, bd]) => {
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), lineYellow);
        mark.rotation.x = -Math.PI / 2;
        mark.position.set(x, 0.158, z);
        staticParent.add(mark);
      });

      // 2. Moving Lift Platform (`storehouseLiftPlatform`)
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

      // 3. Delivery Conveyor Table (`STOREHOUSE_CONVEYOR_LOCAL`)
      const convStartZ = L.z + L.d / 2 - 0.02;
      const convEndZ = C.intakeZ + 0.14;
      const convLen = convEndZ - convStartZ;
      const convMidZ = (convStartZ + convEndZ) / 2;
      // Legs
      [-1, 1].forEach(sx => {
        [convStartZ + 0.08, convEndZ - 0.08].forEach(lz => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, C.y - 0.15, 0.05), darkSteel);
          leg.position.set(C.x + sx * (C.w / 2 - 0.04), 0.15 + (C.y - 0.15) / 2, lz);
          staticParent.add(leg);
        });
        // Side frame & guide rail
        const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, convLen), darkSteel);
        sideBeam.position.set(C.x + sx * (C.w / 2), C.y - 0.02, convMidZ);
        staticParent.add(sideBeam);
        const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, convLen - 0.06), brushedSteel);
        guideRail.position.set(C.x + sx * (C.w / 2 - 0.015), C.y + 0.055, convMidZ);
        staticParent.add(guideRail);
        // Side LED status strip
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.022, convLen - 0.06), ledMat.clone());
        strip.position.set(C.x + sx * (C.w / 2 + 0.025), C.y - 0.015, convMidZ);
        dynParent.add(strip);
        storehouseLedMeshes.push(strip);
      });
      // Conveyor rollers
      const numRollers = 9;
      for (let i = 0; i < numRollers; i++) {
        const rz = convStartZ + 0.05 + (convLen - 0.1) * (i / (numRollers - 1));
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, C.w - 0.06, 10), rollerMat);
        roller.rotation.z = Math.PI / 2;
        roller.position.set(C.x, C.y, rz);
        staticParent.add(roller);
      }
      // Pickup / intake pad at front end
      const pad = new THREE.Mesh(new THREE.BoxGeometry(C.w - 0.08, 0.018, 0.28), darkSteel);
      pad.position.set(C.x, C.y + 0.016, C.intakeZ);
      staticParent.add(pad);
      const padGlow = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.145, 24), ledMat.clone());
      padGlow.rotation.x = -Math.PI / 2;
      padGlow.position.set(C.x, C.y + 0.027, C.intakeZ);
      dynParent.add(padGlow);
      storehouseLedMeshes.push(padGlow);

      // 4. Standing Digital Lookup Terminal / Kiosk (`STOREHOUSE_KIOSK_LOCAL`)
      const kBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.36), darkSteel);
      kBase.position.set(K.x, 0.175, K.z);
      const kPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.14), darkSteel);
      kPost.position.set(K.x, 0.54, K.z - 0.03);
      const kShelf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.22), brushedSteel);
      kShelf.position.set(K.x, 0.76, K.z + 0.08);
      const kHead = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.08), darkSteel);
      kHead.position.set(K.x, K.screenY, K.z + 0.02);
      kHead.rotation.x = -0.32;
      staticParent.add(kBase, kPost, kShelf, kHead);

      // Live CanvasTexture screen on the kiosk
      storehouseKioskCanvas = document.createElement('canvas');
      storehouseKioskCanvas.width = 320;
      storehouseKioskCanvas.height = 220;
      storehouseKioskCtx = storehouseKioskCanvas.getContext('2d');
      storehouseKioskTex = new THREE.CanvasTexture(storehouseKioskCanvas);
      const screenMat = new THREE.MeshStandardMaterial({
        map: storehouseKioskTex,
        emissiveMap: storehouseKioskTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.75,
        roughness: 0.2
      });
      const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.27), screenMat);
      screenMesh.position.set(K.x, K.screenY + 0.012, K.z + 0.062);
      screenMesh.rotation.x = -0.32;
      dynParent.add(screenMesh);
      setStorehouseKioskStatus('AS/RS READY', 'idle');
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

function setStorehouseKioskStatus(label, mode = 'idle', bayCode = '') {
      if (!storehouseKioskCtx || !storehouseKioskTex) return;
      const g = storehouseKioskCtx;
      const W = storehouseKioskCanvas.width, H = storehouseKioskCanvas.height;
      const isAmber = mode === 'place' || mode === 'store' || mode === 'stored';
      const accent = isAmber ? '#f59e0b' : '#22d3ee';
      const bg = '#07111e';
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = accent;
      g.lineWidth = 4;
      g.strokeRect(6, 6, W - 12, H - 12);

      // Header bar
      g.fillStyle = isAmber ? '#451a03' : '#083344';
      g.fillRect(10, 10, W - 20, 36);
      g.fillStyle = accent;
      g.font = 'bold 16px monospace';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('KELO AS/RS v2.4', 20, 28);

      // Status dot
      g.beginPath();
      g.arc(W - 26, 28, 6, 0, Math.PI * 2);
      g.fillStyle = mode === 'idle' ? '#34d399' : accent;
      g.fill();

      const itemText = String(label || '').replace(/^(an?|the)\s+/i, '').toUpperCase().slice(0, 20);
      g.textAlign = 'center';
      if (mode === 'lookup' || mode === 'take') {
        g.fillStyle = '#94a3b8';
        g.font = 'bold 15px monospace';
        g.fillText('LOOKING UP:', W / 2, 76);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 22px sans-serif';
        g.fillText(itemText, W / 2, 112);
        g.fillStyle = accent;
        g.font = 'bold 16px monospace';
        g.fillText(bayCode ? `${bayCode}  •  RETRIEVING` : 'RETRIEVING FROM VAULT...', W / 2, 162);
      } else if (mode === 'place' || mode === 'store') {
        g.fillStyle = '#94a3b8';
        g.font = 'bold 15px monospace';
        g.fillText('STORING ITEM:', W / 2, 76);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 22px sans-serif';
        g.fillText(itemText, W / 2, 112);
        g.fillStyle = accent;
        g.font = 'bold 16px monospace';
        g.fillText(bayCode ? `${bayCode}  •  CONVEYOR IN` : 'CONVEYOR INTAKE ACTIVE', W / 2, 162);
      } else if (mode === 'stored') {
        g.fillStyle = '#34d399';
        g.font = 'bold 16px monospace';
        g.fillText('STORED:', W / 2, 76);
        g.fillStyle = '#f8fafc';
        g.font = 'bold 22px sans-serif';
        g.fillText(itemText, W / 2, 112);
        g.fillStyle = accent;
        g.font = 'bold 15px monospace';
        g.fillText(bayCode ? `${bayCode}  •  VAULT LOCKED` : 'VAULT LOCKED', W / 2, 162);
      } else {
        g.fillStyle = '#34d399';
        g.font = 'bold 24px monospace';
        g.fillText('AS/RS READY', W / 2, 108);
        g.fillStyle = '#94a3b8';
        g.font = '14px monospace';
        g.fillText('AWAITING KELO-1 INPUT', W / 2, 152);
      }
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
function buildBasementHatch(at, floorY, entryAngle = 0) {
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
        arc.push(new THREE.Vector3(Math.cos(a) * r, floorY + 0.85, Math.sin(a) * r));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 48, 0.03, 6, false), steel));
      for (let k = 0; k <= 6; k++) {
        const a = entryAngle + gap + (Math.PI * 2 - gap * 2) * (k / 6);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.05), steel);
        post.position.set(Math.cos(a) * r, floorY + 0.425, Math.sin(a) * r);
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
let shelfModelsWanted = false;
let shelfStandIns = null;
let shelfBuildQueue = [];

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
        const slot = shelfSlots[i];
        spots.push({ x: slot.x, y: slot.y, z: slot.z, w: 0.34 / STOREHOUSE_SCALE, h: 0.3 / STOREHOUSE_SCALE, d: 0.3 / STOREHOUSE_SCALE, rotY: slot.rotY, color: perfColorFor(item.name), index: i });
        if (shelfModelsWanted) shelfBuildQueue.push({ name: item.name, index: i, spot: spots.length - 1 });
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

// Build waiting shelf models: up to `count`, and for no more than about 8 ms per frame,
// so coming close never stalls the game
function buildQueuedShelfModels(count) {
      let built = 0;
      const until = performance.now() + 8;
      while (shelfBuildQueue.length && built < count && (count === Infinity || !built || performance.now() < until)) {
        const job = shelfBuildQueue.shift();
        const holder = shelfHolderFor(job.name, shelfSlots[job.index]);
        holder.userData.slotIndex = job.index;
        holder.userData.storeLevel = 0;
        // Under the barn roof their own shadows hardly show, and real models would double their cost
        holder.traverse(o => { if (o.isMesh) o.castShadow = false; });
        shelfItemsGroup.add(holder);
        if (shelfStandIns) {
          shelfStandIns.setMatrixAt(job.spot, new THREE.Matrix4().makeScale(0, 0, 0));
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
      if (near && shelfBuildQueue.length) buildQueuedShelfModels(12);
    }

// Name tag for whatever shelf item the cursor is over
function setHoveredStoreLabel(raycaster) {
      if (!shelfItemsGroup) return;
      const hits = raycaster.intersectObjects([...shelfItemsGroup.children, ...overflowGroup.children], true);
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
      storeHoverTag = makeSignMesh(String(target.userData.itemName).slice(0, 26).toUpperCase(), { bg: '#fff7ed', fg: '#7c2d12', width: 1.1, height: 0.22 });
      const p = new THREE.Vector3();
      target.getWorldPosition(p);
      storeHoverTag.position.set(p.x, p.y + 0.62, p.z);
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
function shelfHolderFor(name, slot) {
      const holder = new THREE.Group();
      holder.add(fitOnShelf(buildItemModel3D(name, { label: false })));
      holder.position.set(slot.x, slot.y, slot.z);
      holder.scale.setScalar(1 / STOREHOUSE_SCALE); // (the building is scaled up; the thing keeps its own size)
      holder.rotation.y = slot.rotY;
      holder.userData.itemName = name;
      return holder;
    }

// Anything waiting to go on a shelf: new things, or a copy he took down and is done with
function storehouseHasPutAway() {
      return state.unstoredItems.length > 0 || storeCopiesOut().length > 0;
    }

// Put one new copy of `name` on the shelves at `slot` (or the lowest empty one if that was taken meanwhile)
function storePlaceNewCopy(name, slot) {
      const i = state.unstoredItems.indexOf(name);
      if (i < 0) return false;
      const copies = syncStoreCopies();
      const used = new Set(copies.map(c => c.slot));
      state.unstoredItems.splice(i, 1);
      copies.push({ id: storeCopyNewId(), name, slot: Number.isInteger(slot) && !used.has(slot) ? slot : storeLowestFreeSlot(used), out: false });
      return true;
    }

// Carry new things to the Storehouse and put them on the shelves, and put back what he took down to use:
// he walks in, goes to each one's own shelf (down the stairs if it belongs in a basement) and sets it there.
// A copy he took out goes back to its own slot; each new copy gets an empty slot of its own.
async function putAwayItems() {
      if (!storehouseHasPutAway() || state.isBusy || state.isBuilding || state.isPracticing) return false;
      state.isPracticing = true;
      try {
        const items = state.unstoredItems.slice();
        const returns = storeCopiesOut().slice();
        const names = [...items, ...returns.map(c => c.name)];
        // Where each one will sit (worked out now, so nothing shifts while he walks): a copy he took out
        // goes back to its own slot, each new one to the lowest empty slot
        const used = new Set(syncStoreCopies().map(c => c.slot));
        const placed = [
          ...returns.map(c => ({ name: c.name, slot: c.slot, copy: c })),
          ...items.map(name => { const slot = storeLowestFreeSlot(used); used.add(slot); return { name, slot, copy: null }; })
        ].sort((p, q) => p.slot - q.slot).map(p => ({ ...p, at: storehouseSlotFor(p.slot), done: false }));
        if (typeof setCarriedObject === 'function' && placed.length) setCarriedObject(buildItemModel3D(placed[0].name, { label: false }), 0, { inHand: true }); // (already his, in his arms: no reach to the ground)
        state.currentLocKey = 'custom';
        state.customPlaceName = 'his Storehouse';
        state.microPose = 'normal';
        state.moodEmoji = '📦';
        state.moodTitle = (items.length ? `Putting away ${names.length > 1 ? `${names.length} things` : names[0]}` : `Putting the ${names[0]} back`).slice(0, 80);
        state.speechBubble = items.length ? `Taking ${names.length > 1 ? 'my new things' : names[0]} to the Storehouse.` : `Putting ${names.length > 1 ? 'my things' : `the ${names[0]}`} back where ${names.length > 1 ? 'they go' : 'it goes'}.`;
        renderAllUI();
        const shelve = p => () => {
          if (p.done) return true;
          p.done = true;
          if (p.copy) p.copy.out = false;
          else storePlaceNewCopy(p.name, p.slot);
          renderStorehouseShelves3D();
          return true;
        };
        // He feeds the first few into the AS/RS conveyor; the rest are logged directly to the vault
        const jobs = placed.map((p, k) => (p.at && k < 4 ? {
          mode: 'asrs-place', level: p.at.level, slot: p.at.slot, bayCode: storehouseBayCode(p.slot), what: p.name,
          carry: () => buildItemModel3D(p.name, { label: false }),
          onPlaced: shelve(p)
        } : { mode: 'bookkeeping', onPlaced: shelve(p) }));
        if (typeof goIndoors === 'function') await goIndoors('storehouse', jobs);
        placed.forEach(p => shelve(p)());
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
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

// Before a job that needs a tool, he walks over, looks it up at the AS/RS kiosk and picks it up off the conveyor.
// Called from inside another activity, so it doesn't change the activity flags itself.
// That copy is out (its slot shows empty) until he puts it back once he is free again.
async function fetchFromStorehouse(matchName) {
      const matches = n => (matchName instanceof RegExp ? matchName.test(n) : n.toLowerCase() === String(matchName).toLowerCase());
      // He still has one out from last time (not put back yet): he uses that, not a second copy
      const already = storeCopiesOut().find(c => matches(c.name));
      if (already) {
        if (typeof setCarriedObject === 'function' && (typeof carriedObject === 'undefined' || !carriedObject)) setCarriedObject(buildItemModel3D(already.name, { label: false }));
        return { name: already.name, kind: storeCopyKinds.get(already.name.toLowerCase()) || 'thing', id: already.id, slot: already.slot };
      }
      const list = storedItems();
      const item = list.find(i => (matchName instanceof RegExp ? matchName.test(i.name) : i.name.toLowerCase() === String(matchName).toLowerCase()));
      if (!item) return null;
      if (typeof noteItemUsed === 'function') noteItemUsed(item.name);
      const plain = item.name.replace(/^(an?|the)\s+/i, '');
      state.currentLocKey = 'custom';
      state.customPlaceName = 'his Storehouse';
      state.microPose = 'normal';
      state.moodEmoji = '📦';
      state.moodTitle = `Retrieving the ${plain} from the Storehouse`.slice(0, 80);
      renderAllUI();
      const at = storehouseSlotFor(item.slot);
      const carry = () => buildItemModel3D(item.name, { label: false });
      const copy = (state.storeCopies || []).find(c => c.id === item.id);
      if (typeof goIndoors === 'function' && at) {
        await goIndoors('storehouse', [{
          mode: 'asrs-take', level: at.level, slot: at.slot, bayCode: storehouseBayCode(item.slot),
          what: `The ${plain}`, itemName: item.name, carried: carry,
          onStart: () => { if (copy) copy.out = true; renderStorehouseShelves3D(); }
        }]);
      }
      // That copy is in his hands now: its slot stays empty until he puts it back
      if (copy) copy.out = true;
      renderStorehouseShelves3D();
      if (typeof doWhenFree === 'function') doWhenFree(putAwayItems, { key: 'putaway' });
      if (typeof setCarriedObject === 'function' && (typeof carriedObject === 'undefined' || !carriedObject)) setCarriedObject(carry());
      return item;
    }

function storehouseSummaryForAI() {
      const items = storedItems().map(i => i.name);
      return items.length ? items.slice(-20).join(', ') : 'empty';
    }
