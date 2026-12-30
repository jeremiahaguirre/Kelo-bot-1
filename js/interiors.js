// Kelo-bot-1 — js/interiors.js
// Loaded after basements.js. Three town buildings have real rooms inside, and Kelo-1 uses them:
//  - NetNode Cyber Cafe: every trip there (searches, look-ups, research, coding) he walks in through
//    the glass door, sits at a computer whose screen lights up, types and reads, then gets up and leaves.
//  - Bean & Byte Cafe: he walks in, orders at the counter under the menu board, sits at the table and
//    eats what he ordered off a plate (a coffee beside it), then leaves.
//  - Post Office: he walks in to the wall of PO boxes, his own box door swings open and he takes his
//    mail out. (Waiting mail still shows on the pick-up table outside, js/items3d.js, as before.)
//
// How it fits together: scene.js builds the three buildings and hands their solid body, front and
// roof parts to interiorSetup(), which makes the walls hollow (same footprint, door and foundation)
// and registers the furniture as box obstacles. Nothing about WHY he goes there changes: the visit
// starts when he arrives at the building's pin (TOWN_LOCATIONS cafe / cyber / post_office) with that
// pin as his target, and waitForArrival() (wrapped below) only returns once he is seated or at his
// box, so the search, the meal or the mail happen inside. He leaves when the activity that brought
// him is over (its busy flags clear) or his target moves elsewhere. The walk inside reuses the
// indoor-trip machinery of js/basements.js (indoorTrip, tripWalk, the trip camera), so the roof and
// the front wall are hidden while he is in there. The furnished rooms are only built the first time
// he goes in and are hidden whenever he is not inside.

const INTERIOR_SPECS = {
  cafe: {
    name: 'Bean & Byte Cafe', w: 3.8, d: 2.8, H: 2.4, floor: 0.24, door: { x: 0.9, w: 0.8, h: 1.64 }, camDist: 6.5,
    walkIn: [{ x: 0.9, z: 2.0, ground: true }, { x: 0.9, z: 1.35 }, { x: 0.9, z: 0.28 }],   // (the last one so far in that the way to and from the table goes round the open leaf, js/scene.js cafeDoorHang)
    // Furniture footprints (building-local x, z, half width, half depth)
    blocks: [['counter', 0.8, -1.01, 1.0, 0.29], ['table', -1.05, 0.55, 0.23, 0.23], ['chair', -1.05, 0.1, 0.14, 0.14],
      ['chair2', -0.6, 0.55, 0.14, 0.14], ['plant', -1.55, 1.05, 0.2, 0.2]],
    order: { x: 0.75, z: -0.42, face: { x: 0.75, z: -1.2 } }, // (a step back from the counter, about 0.45 m)
    seat: { via: [{ x: -0.35, z: 0.1 }], x: -1.05, z: 0.1, rotY: 0, h: 0.46, out: { pull: 0.29, yaw: 0, hold: [-0.7, 0.1], before: [-1.05, 0.1], grip: [0.2, 0.42, -0.19] } },   // (pulled out from the table; he steps in between)
    table: { x: -1.05, z: 0.55, h: 0.72 }
  },
  cyber: {
    name: 'NetNode Cyber Cafe', w: 4.2, d: 3.0, H: 2.5, floor: 0.15, door: { x: 1.3, w: 0.8, h: 1.55 }, noGap: true, roofSlab: true, camDist: 6.5,
    walkIn: [{ x: 1.3, z: 1.95, ground: true }, { x: 1.3, z: 1.35 }, { x: 1.2, z: 0.8 }],
    blocks: [['desk', -1.7, -0.75, 0.3, 0.5], ['desk2', -1.7, 0.55, 0.3, 0.5], ['chair', -1.18, -0.75, 0.15, 0.15], ['chair2', -1.18, 0.55, 0.15, 0.15],
      ['printer', 0.1, -1.19, 0.45, 0.21], ['rack', 1.05, -1.15, 0.3, 0.25], ['vending', 1.75, -0.3, 0.25, 0.35]],
    seat: { via: [{ x: -0.4, z: 0.55 }], x: -1.18, z: 0.55, rotY: -Math.PI / 2, h: 0.48, out: { pull: 0, yaw: Math.PI / 2, hold: [-0.79, 0.55], before: [-0.88, 0.55], grip: [0, 0.5, -0.24] } },   // (it swivels: turned to him, then back to the desk with him on it)
    screen: { x: -1.74, z: 0.55, y: 1.22 }
  },
  post_office: {
    name: 'Post Office', w: 4.2, d: 3.2, H: 2.6, floor: 0.25, door: { x: 0, w: 0.9, h: 1.65 }, camDist: 6.5,
    walkIn: [{ x: 0, z: 2.4, ground: true }, { x: 0, z: 1.95, y: 0.125 }, { x: 0, z: 1.45 }, { x: 0, z: 0.85 }],
    blocks: [['poboxes', -1.86, -0.3, 0.14, 1.1], ['counter', 0.775, -1.225, 1.175, 0.275], ['shelf', 1.85, 0.15, 0.15, 0.75]],
    // (he stands an arm's length back from the box door, about 0.7 m: from 0.53 its edge went 20 cm through his face as it swung, a little to the latch side so
    // the door swings open beside him, not into him)
    box: { via: [{ x: -0.9, z: 0.3 }], x: -1.19, z: -0.18, y: 1.17, face: { x: -2.0, z: -0.18 } },
    // (a parcel he brings: on the counter, through the gap in its grille, where he stands for that; what is too big for the gap, w x d x h in u, goes on the floor before it)
    drop: { x: 0.88, z: -0.62, at: [0.88, -1.12], y: 0.995, max: [0.98, 0.85, 1.1], floor: { x: 0.55, z: -0.05, at: [1.1, -0.55] } }
  }
};
// Doors give 2.1 m clear over each floor (door h - floor = 1.4 model units = 2.1 m, 2026-12-14); the Cafe's
// floor (0.24) and the Post Office's step (0.125) make two equal rises up from the ground.
// Sizes: the specs are in the building's own model units (its group is scaled up to real size,
// TOWN_BUILDINGS in js/agent.js), so walls, doors, the floor plan and every spot scale with it. The
// furniture is drawn in an inner group that is only squashed in height (and chairs, the table, the
// computers and what he eats off are kept in proportion), so chairs, desks and counters come out at
// TOWN_FURNITURE_SCALE: a seat and a desk at the height he sits and reaches at.
function interiorScale(key) {
      const room = interiorRooms[key];
      return room ? Math.abs(room.root.scale.x) || 1 : 1;
    }
function interiorFurnScale() {
      return typeof TOWN_FURNITURE_SCALE === 'number' ? TOWN_FURNITURE_SCALE : 1;
    }
// A furniture group in the squashed inner group, scaled back to the furniture's true proportions
function intUpright(parent, q, x, y, z) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.scale.set(q, 1, q);
      parent.add(g);
      return g;
    }
const INTERIOR_BUSY_FLAGS = ['isBusy', 'isBrowsing', 'isPracticing', 'isCollectingMail', 'isBuilding'];
const interiorRooms = {};        // key -> { root, front, roof, inside, parts }
let interiorVisitNow = null;     // the visit in progress
let interiorLastExit = null;     // { x, z }: don't walk straight back in while the target is unchanged

// --- The shell: hollow walls with the same outside --------------------------------------------
// parts: { body (the old solid box), front: [...], roof: [...] }. Anything in the root tagged
// userData.interiorPart = 'front' / 'roof' (the kit's front face, a roof group) joins those too.
function interiorSetup(key, root, parts) {
      const S = INTERIOR_SPECS[key];
      if (!S || !root || !parts || !parts.body) return;
      const mat = parts.body.material, t = 0.12, H = S.H;
      root.remove(parts.body);
      const front = new THREE.Group(), roof = new THREE.Group();
      front.userData.interiorPart = 'frontGroup';
      roof.userData.interiorPart = 'roofGroup';
      root.add(front, roof);
      const wall = (w, h, d, x, y, z, parent = root) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      wall(S.w, H, t, 0, H / 2, -S.d / 2 + t / 2);
      wall(t, H, S.d - 2 * t, -S.w / 2 + t / 2, H / 2, 0);
      wall(t, H, S.d - 2 * t, S.w / 2 - t / 2, H / 2, 0);
      if (S.noGap || typeof houseWallWithOpenings !== 'function') wall(S.w, H, t, 0, H / 2, S.d / 2 - t / 2, front);
      else {
        const fw = houseWallWithOpenings(S.w, H, t, [{ x: S.door.x, w: S.door.w, y0: 0, y1: S.door.h }], mat);
        fw.position.z = S.d / 2 - t / 2;
        front.add(fw);
      }
      if (S.roofSlab) wall(S.w, 0.08, S.d, 0, H - 0.04, 0, roof);
      [...root.children].forEach(c => {
        if (c.userData && c.userData.interiorPart === 'front') front.add(c);
        if (c.userData && c.userData.interiorPart === 'roof') roof.add(c);
      });
      (parts.front || []).forEach(o => o && front.add(o));
      (parts.roof || []).forEach(o => o && roof.add(o));
      if (typeof mergeStaticMeshesSoon === 'function') { mergeStaticMeshesSoon(front); mergeStaticMeshesSoon(roof); }
      interiorRooms[key] = { key, root, front, roof, inside: null, parts: {} };
      // The furniture is solid (box obstacles, in world coordinates; the walls are the building's own box)
      if (typeof addObstacle === 'function' && typeof obstacleBox === 'function') {
        const o = root.position, k = Math.abs(root.scale.x) || 1;
        addObstacle(S.blocks.map(([name, x, z, hw, hd]) => obstacleBox(o.x + x * k, o.z + z * k, hw * k, hd * k, { interior: key, part: name })));
      }
    }

// The front's and the roof's shade, a thing never seen: both are hidden while he is in, and with them went their shadow. The sun came
// through roof and wall into the room, on the Post Office's window panel as a star 400 times as bright as white (BUG-314)
function interiorShade(room) {
      const pos = [], P = new THREE.Vector3(), back = new THREE.Matrix4(), M = new THREE.Matrix4();
      room.root.updateMatrixWorld(true);
      back.copy(room.root.matrixWorld).invert();
      [room.front, room.roof].forEach(g => g.traverse(o => {
        const m = o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && [].concat(o.material)[0], p = m && o.geometry.attributes.position;
        if (!p || !p.count || (m.transparent && m.opacity < 0.9)) return;
        const i = o.geometry.index, n = i ? i.count : p.count;
        M.multiplyMatrices(back, o.matrixWorld);
        for (let k = 0; k < n; k++) { P.fromBufferAttribute(p, i ? i.getX(k) : k).applyMatrix4(M); pos.push(P.x, P.y, P.z); }
      }));
      if (!pos.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const shade = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      shade.name = 'room shade'; shade.castShadow = true;
      Object.assign(shade.userData, { castLocked: true, solidPass: 'only a shadow' });
      shade.raycast = () => {};
      return shade;
    }

// --- The furnished rooms (built the first time he goes in) --------------------------------------
let interiorMats = null;
function interiorMaterials() {
      if (interiorMats) return interiorMats;
      const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
      const M = {
        oak: std(0x9a6a3e, { roughness: 0.7 }), walnut: std(0x4a2f1f, { roughness: 0.6 }), cream: std(0xf1e6cf, { roughness: 0.9 }),
        latte: std(0xc9a77c, { roughness: 0.85 }), slate: std(0x2a3340, { roughness: 0.8 }), vinyl: std(0x3b4350, { roughness: 0.7 }),
        sage: std(0xcfd8c8, { roughness: 0.9 }), tile: std(0xd8d2c4, { roughness: 0.5 }), steel: std(0xc7ccd1, { roughness: 0.3, metalness: 0.8 }),
        black: std(0x16181c, { roughness: 0.5 }), white: std(0xf8f8f4, { roughness: 0.35 }), red: std(0xb91c1c, { roughness: 0.5 }),
        kraft: std(0xb98a52, { roughness: 0.9 }), navy: std(0x1e3a8a, { roughness: 0.55 }), chalk: std(0x1f2a24, { roughness: 0.95 }),
        pastry: std(0xc98a3a, { roughness: 0.8 }), coffee: std(0x3b2414, { roughness: 0.3 }), fabric: std(0x334155, { roughness: 0.95 }),
        brassBox: std(0xb8934a, { roughness: 0.35, metalness: 0.85 }), cavity: std(0x0b0b0d, { roughness: 1 }),
        glassCase: new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }),
        pane: std(0x2b3640, { roughness: 0.45, emissive: 0xcfe0ee, emissiveIntensity: 0 }),   // (a window from inside: the day behind it, dark at night)
        led: new THREE.MeshBasicMaterial({ color: 0x4ade80 }), ledBlue: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        screenOff: new THREE.MeshBasicMaterial({ color: 0x0b1626 }), glow: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
      };
      if (typeof finishMaterial === 'function') {
        try { finishMaterial(M.oak, 'wood'); finishMaterial(M.walnut, 'wood'); finishMaterial(M.steel, 'brushed'); } catch (e) {}
      }
      interiorMats = M;
      return M;
    }

function intBox(parent, w, h, d, mat, x, y, z) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

function intCyl(parent, rt, rb, h, mat, x, y, z, seg = 14) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

// A board with writing on it (menu, notices), drawn once on a canvas
function intBoard(parent, w, h, lines, opts = {}) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = Math.round(256 * h / w);
      const g = c.getContext('2d');
      g.fillStyle = opts.bg || '#1f2a24';
      g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = opts.edge || '#8b5a2b';
      g.lineWidth = 8;
      g.strokeRect(4, 4, c.width - 8, c.height - 8);
      g.fillStyle = opts.fg || '#f8fafc';
      g.textBaseline = 'top';
      lines.forEach((l, i) => {
        g.font = i === 0 ? 'bold 22px sans-serif' : '15px sans-serif';
        if (i === 0) { g.textAlign = 'center'; g.fillText(l, c.width / 2, 12); } else {
          const [a, b] = String(l).split('|');
          g.textAlign = 'left'; g.fillText(a, 16, 30 + i * 20);
          if (b) { g.textAlign = 'right'; g.fillText(b, c.width - 16, 30 + i * 20); }
        }
      });
      const tex = new THREE.CanvasTexture(c);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow || 0.15 }));
      m.userData.board = true;
      parent.add(m);
      return m;
    }

// Plain chair facing +z at (x, z) (rotY turns it), seat h above the floor
function intChair(parent, M, x, z, rotY, h, office, y = 0, q = 1) {
      const c = new THREE.Group();
      c.position.set(x, y, z);
      c.rotation.y = rotY;
      c.scale.set(q, 1, q);
      if (office) {
        intBox(c, 0.44, 0.07, 0.44, M.fabric, 0, h - 0.035, 0);
        intBox(c, 0.42, 0.5, 0.06, M.fabric, 0, h + 0.3, -0.22);
        intCyl(c, 0.03, 0.03, h - 0.1, M.black, 0, (h - 0.1) / 2 + 0.06, 0, 8);
        intBox(c, 0.5, 0.04, 0.06, M.black, 0, 0.05, 0);
        intBox(c, 0.06, 0.04, 0.5, M.black, 0, 0.05, 0);
      } else {
        intBox(c, 0.42, 0.04, 0.42, M.walnut, 0, h - 0.02, 0);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => intBox(c, 0.035, h - 0.04, 0.035, M.walnut, a * 0.18, (h - 0.04) / 2, b * 0.18));
        intBox(c, 0.42, 0.45, 0.035, M.walnut, 0, h + 0.24, -0.19);
      }
      parent.add(c);
      return c;
    }

function intPlant(parent, M, x, z, F) {
      const K = typeof bldKit === 'function' ? bldKit() : null;
      intCyl(parent, 0.16, 0.12, 0.32, M.cream, x, F + 0.16, z, 12);
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 + (i % 2) * 0.04, 0), K ? K.leaf : M.oak);
        s.position.set(x + Math.cos(i * 1.3) * 0.09, F + 0.45 + i * 0.09, z + Math.sin(i * 1.3) * 0.09);
        parent.add(s);
      }
    }

// Lining for the inside of the walls (back, left, right) and a floor
function intRoomShell(g, S, F, floorMat, wallMat, trimMat) {
      const iw = S.w - 0.24, id = S.d - 0.24, H = S.H;
      intBox(g, iw, 0.02, id, floorMat, 0, F - 0.01, 0);
      intBox(g, iw, H - F - 0.02, 0.01, wallMat, 0, F + (H - F) / 2, -id / 2 - 0.004);
      intBox(g, 0.01, H - F - 0.02, id, wallMat, -iw / 2 - 0.004, F + (H - F) / 2, 0);
      intBox(g, 0.01, H - F - 0.02, id, wallMat, iw / 2 + 0.004, F + (H - F) / 2, 0);
      // skirting
      intBox(g, iw, 0.1, 0.02, trimMat, 0, F + 0.05, -id / 2 + 0.01);
      intBox(g, 0.02, 0.1, id, trimMat, -iw / 2 + 0.01, F + 0.05, 0);
      intBox(g, 0.02, 0.1, id, trimMat, iw / 2 - 0.01, F + 0.05, 0);
    }

// A window seen from inside: glass with a frame (z along the wall for side walls)
function intWindow(g, M, side, S, along, y, w, h) {
      const glass = M.pane;   // (not the front's glass: that mirrored the sky's sun behind him, five times as bright as white, and glowed amber at night)
      const inX = S.w / 2 - 0.125, inZ = S.d / 2 - 0.125;
      if (side === 'back') {
        intBox(g, w, h, 0.01, glass, along, y, -inZ + 0.012);
        intBox(g, w + 0.12, 0.06, 0.05, M.white, along, y - h / 2 - 0.03, -inZ + 0.03);
      } else {
        const sx = side === 'left' ? -1 : 1;
        intBox(g, 0.01, h, w, glass, sx * (inX - 0.012), y, along);
        intBox(g, 0.05, 0.06, w + 0.12, M.white, sx * (inX - 0.03), y - h / 2 - 0.03, along);
      }
    }

// sh: the room's lining (floor, walls, windows) at the building's scale; g: the furniture, squashed
// in height by q (see interiorScale)
function buildCafeInside(room, S, sh, q) {
      const M = interiorMaterials(), F = S.floor, g = new THREE.Group();
      intRoomShell(sh, S, F, floorMaterial('oakfloor'), M.cream, M.walnut);
      // wainscot round the room
      const iw = S.w - 0.24, id = S.d - 0.24;
      intBox(sh, iw, 0.85, 0.015, M.latte, 0, F + 0.43, -id / 2 + 0.01);
      intBox(sh, 0.015, 0.85, id, M.latte, -iw / 2 + 0.01, F + 0.43, 0);
      intBox(sh, 0.015, 0.85, id, M.latte, iw / 2 - 0.01, F + 0.43, 0);
      intWindow(sh, M, 'left', S, 0, 1.3, 0.75, 0.75);
      intWindow(sh, M, 'right', S, 0, 1.3, 0.75, 0.75);
      intWindow(sh, M, 'back', S, -0.8, 1.35, 0.7, 0.6);
      // The counter along the back wall: panelled walnut, a stone top, the espresso machine, a pastry case
      intBox(g, 2.0, 0.9, 0.52, M.walnut, 0.8, F + 0.45, -1.02);
      intBox(g, 2.06, 0.05, 0.6, M.tile, 0.8, F + 0.93, -1.01);
      for (let i = 0; i < 5; i++) intBox(g, 0.34, 0.6, 0.02, M.oak, -0.05 + i * 0.4, F + 0.45, -0.75);
      const eX = 1.35, eZ = -1.1, top = F + 0.955;
      intBox(g, 0.46, 0.36, 0.3, M.steel, eX, top + 0.18, eZ);
      intBox(g, 0.48, 0.04, 0.32, M.black, eX, top + 0.38, eZ);
      [-0.1, 0.1].forEach(dx => { intCyl(g, 0.04, 0.04, 0.06, M.black, eX + dx, top + 0.14, eZ + 0.17, 10); intCyl(g, 0.03, 0.025, 0.05, M.white, eX + dx, top + 0.03, eZ + 0.2, 10); });
      intBox(g, 0.4, 0.02, 0.12, M.black, eX, top + 0.01, eZ + 0.2);
      for (let i = 0; i < 3; i++) intCyl(g, 0.045, 0.035, 0.08, M.white, 1.7, top + 0.04 + i * 0.08, -0.95, 10);
      // Register
      intBox(g, 0.22, 0.1, 0.18, M.black, 0.75, top + 0.05, -1.12);
      const reg = intBox(g, 0.2, 0.12, 0.02, M.slate, 0.75, top + 0.16, -1.18);
      reg.rotation.x = -0.4;
      // Pastry case with pastries
      intBox(g, 0.52, 0.02, 0.36, M.white, 0.15, top + 0.01, -1.0);
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M.pastry);
        p.scale.set(1.4, 0.6, 1);
        p.position.set(-0.02 + i * 0.11, top + 0.05, -1.0 + (i % 2) * 0.06);
        g.add(p);
      }
      const glassCase = intBox(g, 0.52, 0.3, 0.36, M.glassCase, 0.15, top + 0.17, -1.0);
      glassCase.renderOrder = 2;
      // Menu board over the counter
      const menu = intBoard(g, 1.3, 0.62, ['MENU', 'Espresso|2.50', 'Latte|4.00', 'Hazelnut croissant|3.25', 'Toasted bagel|2.75', 'Soup of the day|5.00', 'Peach pie|4.50'], { glow: 0.25 });
      menu.position.set(0.8, F + 1.72, -S.d / 2 + 0.135);
      // A shelf of mugs on the right wall
      intBox(g, 0.18, 0.03, 0.8, M.oak, S.w / 2 - 0.22, F + 1.45, -0.1);
      for (let i = 0; i < 4; i++) intCyl(g, 0.045, 0.045, 0.09, i % 2 ? M.red : M.white, S.w / 2 - 0.22, F + 1.51, -0.4 + i * 0.2, 10);
      // The table (a round cafe table, kept round), his chair and a second chair
      const T = S.table, tg = intUpright(g, q, T.x, F, T.z);
      intCyl(tg, 0.36, 0.36, 0.04, M.oak, 0, T.h - 0.02, 0, 24);
      intCyl(tg, 0.035, 0.035, T.h - 0.04, M.black, 0, (T.h - 0.04) / 2, 0, 8);
      intCyl(tg, 0.2, 0.22, 0.03, M.black, 0, 0.015, 0, 16);
      room.parts.table = tg;
      room.parts.chair = intChair(g, M, S.seat.x, S.seat.z, S.seat.rotY, S.seat.h, false, F, q);
      intChair(g, M, -0.6, 0.55, -Math.PI / 2, S.seat.h, false, F, q);
      // A pendant lamp over the table (hung from the ceiling, its shade at the table's scale)
      const K = typeof bldKit === 'function' ? bldKit() : null;
      const lampY = F + 1.25 * q;
      intCyl(sh, 0.006, 0.006, S.H - lampY, M.black, T.x, lampY + (S.H - lampY) / 2, T.z, 4);
      const lamp = new THREE.Group();
      lamp.position.set(T.x, lampY, T.z);
      lamp.scale.setScalar(q);
      sh.add(lamp);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 14, 1, true), M.walnut);
      shade.material.side = THREE.DoubleSide;
      lamp.add(shade);
      if (K) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), K.bulb);
        bulb.position.y = -0.07;
        lamp.add(bulb);
      }
      intPlant(g, M, -1.55, 1.05, F);
      return g;
    }

function buildNetNodeInside(room, S, sh, q) {
      const M = interiorMaterials(), F = S.floor, g = new THREE.Group();
      intRoomShell(sh, S, F, floorMaterial('vinyl', { color: 0x5d6672 }), M.slate, M.black);
      intWindow(sh, M, 'left', S, 0, 1.45, 0.9, 0.45);
      intWindow(sh, M, 'right', S, 0.5, 1.45, 0.9, 0.45);
      intWindow(sh, M, 'back', S, -0.5, 1.45, 1.2, 0.45);
      // a cyan LED strip along the top of the walls
      intBox(sh, S.w - 0.3, 0.03, 0.03, M.ledBlue, 0, S.H - 0.25, -S.d / 2 + 0.15);
      intBox(sh, 0.03, 0.03, S.d - 0.3, M.ledBlue, -S.w / 2 + 0.15, S.H - 0.25, 0);
      room.parts.screens = [];
      // Two computer desks along the left wall, each with a monitor, keyboard, mouse and tower
      // (the computer itself is kept in proportion, set from x0 on the desk)
      const x0 = -1.55;
      [-0.75, 0.55].forEach((dz, i) => {
        intBox(g, 0.6, 0.04, 1.0, M.white, -1.7, F + 0.8, dz);
        [-0.48, 0.48].forEach(s => intBox(g, 0.56, 0.78, 0.03, M.black, -1.7, F + 0.39, dz + s));
        intBox(g, 0.03, 0.5, 0.94, M.black, -1.97, F + 0.53, dz);
        const pc = intUpright(g, q, x0, F, dz);
        intBox(pc, 0.12, 0.02, 0.22, M.black, -0.31, 0.83, 0);
        intBox(pc, 0.04, 0.3, 0.05, M.black, -0.33, 0.97, 0);
        intBox(pc, 0.04, 0.42, 0.68, M.black, -0.31, 1.2, 0);
        // Secondary angled side monitor for dual-screen setup
        const sideMon = intBox(pc, 0.03, 0.36, 0.44, M.black, -0.22, 1.18, -0.52);
        sideMon.rotation.y = 0.42;
        const sideScr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.31), M.ledBlue);
        sideScr.rotation.y = Math.PI / 2 + 0.42;
        sideScr.position.set(-0.2, 1.18, -0.5);
        pc.add(sideScr);
        // RGB desk-edge underglow
        intBox(pc, 0.02, 0.02, 0.9, M.ledBlue, 0.28, 0.8, 0);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.37), M.screenOff);
        screen.rotation.y = Math.PI / 2;
        screen.position.set(-0.285, 1.21, 0);
        screen.userData.screen = i;
        pc.add(screen);
        room.parts.screens.push(screen);
        intBox(pc, 0.17, 0.02, 0.44, M.slate, 0.12, 0.83, 0);
        intBox(pc, 0.08, 0.02, 0.05, M.slate, 0.12, 0.83, 0.32);
        intBox(g, 0.42, 0.42, 0.2, M.slate, -1.75, F + 0.21, dz - 0.25);
        intBox(g, 0.01, 0.02, 0.02, M.led, -1.535, F + 0.36, dz - 0.25);
        // (its front to the desk: it stood the wrong way round, its back between him and the keyboard)
        const chair = intChair(g, M, S.seat.x, dz, S.seat.rotY, S.seat.h, true, F, q);
        if (dz === S.seat.z) room.parts.chair = chair;
      });
      // A soft glow on the wall behind his screen (shown while it is on)
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), M.glow.clone());
      glow.rotation.y = Math.PI / 2;
      glow.position.set(-S.w / 2 + 0.135, F + 1.25, S.screen.z);
      glow.userData.glow = true;
      g.add(glow);
      room.parts.glow = glow;
      // Printer table, server rack with blinking lights, a glass-front stocked vending machine
      intBox(g, 0.9, 0.04, 0.42, M.white, 0.1, F + 0.73, -1.19);
      [-0.3, 0.5].forEach(x => intBox(g, 0.04, 0.71, 0.04, M.black, x, F + 0.355, -1.19));
      intBox(g, 0.5, 0.24, 0.36, M.white, 0.1, F + 0.87, -1.2);
      intBox(g, 0.36, 0.02, 0.1, M.black, 0.1, F + 0.99, -1.07);
      intBox(g, 0.6, 1.9, 0.5, M.black, 1.05, F + 0.95, -1.15);
      const leds = new THREE.Group();
      leds.userData.leds = true;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) intBox(leds, 0.03, 0.02, 0.01, (r + c) % 3 ? M.led : M.ledBlue, 0.85 + c * 0.1, F + 0.35 + r * 0.2, -0.895);
      g.add(leds);
      room.parts.leds = leds;
      intBox(g, 0.5, 1.9, 0.7, M.red, 1.75, F + 0.95, -0.3);
      intBox(g, 0.02, 1.1, 0.5, M.black, 1.5, F + 1.2, -0.35);
      for (let r = 0; r < 4; r++) {
        intBox(g, 0.02, 0.02, 0.46, M.white, 1.49, F + 0.8 + r * 0.26, -0.35);
        for (let k = 0; k < 3; k++) intBox(g, 0.05, 0.12, 0.08, (r + k) % 2 ? M.ledBlue : M.led, 1.48, F + 0.88 + r * 0.26, -0.5 + k * 0.15);
      }
      intBox(g, 0.01, 1.12, 0.52, M.glassCase, 1.45, F + 1.2, -0.35);
      intBox(g, 0.01, 0.3, 0.12, M.black, 1.495, F + 1.0, 0.0);
      // Wi-Fi notice on the back wall
      const notice = intBoard(g, 0.7, 0.4, ['FREE WI-FI', 'Network|NETNODE', 'Password|kelo1'], { bg: '#0f172a', fg: '#22d3ee', edge: '#22d3ee', glow: 0.5 });
      notice.position.set(-0.5, F + 1.95, -S.d / 2 + 0.135);
      return g;
    }

function buildPostOfficeInside(room, S, sh, q) {
      const M = interiorMaterials(), F = S.floor, g = new THREE.Group();
      const floorMat = floorMaterial('ceramic', { color: 0xe7e2d6, check: 0x3f4a5a });
      intRoomShell(sh, S, F, floorMat, M.sage, M.walnut);
      const iw = S.w - 0.24, id = S.d - 0.24;
      intBox(sh, iw, 0.8, 0.015, M.walnut, 0, F + 0.4, -id / 2 + 0.01);
      intBox(sh, 0.015, 0.8, id, M.walnut, iw / 2 - 0.01, F + 0.4, 0);
      intWindow(sh, M, 'right', S, -0.7, 1.45, 0.7, 0.8);
      intWindow(sh, M, 'right', S, 0.7, 1.45, 0.7, 0.8);
      intWindow(sh, M, 'back', S, 0, 1.6, 0.8, 0.6);
      // The wall of PO boxes (left wall): 6 across, 5 high, brass doors with little windows
      const B = S.box, cabX = -S.w / 2 + 0.12 + 0.14, z0 = -1.38, pitch = 0.36;
      intBox(g, 0.28, 2.02, 2.24, M.walnut, cabX, F + 1.01, -0.3);
      intBox(g, 0.32, 0.08, 2.3, M.walnut, cabX + 0.02, F + 2.06, -0.3);
      for (let r = 0; r < 5; r++) for (let col = 0; col < 6; col++) {
        const y = F + 0.48 + r * pitch, z = z0 + 0.18 + col * pitch;
        if (r === 2 && col === 3) continue; // his own box, made below so it can open
        intBox(g, 0.02, 0.3, 0.3, M.brassBox, cabX + 0.15, y, z);
        intBox(g, 0.01, 0.07, 0.15, M.cavity, cabX + 0.162, y + 0.06, z);
        intBox(g, 0.02, 0.03, 0.03, M.black, cabX + 0.17, y - 0.06, z + 0.09);
      }
      // His box: a dark opening behind a door that swings on its hinge
      const y = F + 0.48 + 2 * pitch, z = z0 + 0.18 + 3 * pitch;
      intBox(g, 0.01, 0.3, 0.3, M.cavity, cabX + 0.142, y, z);
      const hinge = new THREE.Group();
      hinge.position.set(cabX + 0.15, y, z + 0.15);
      hinge.userData.hinge = true;
      intBox(hinge, 0.02, 0.3, 0.3, M.brassBox, 0, 0, -0.15);
      intBox(hinge, 0.01, 0.07, 0.15, M.cavity, 0.012, 0.06, -0.15);
      intBox(hinge, 0.02, 0.03, 0.03, M.black, 0.02, -0.06, -0.24);
      g.add(hinge);
      const tag = intBoard(g, 0.26, 0.06, ['KELO-1'], { bg: '#f8fafc', fg: '#b91c1c', edge: '#b91c1c', glow: 0.2 });
      tag.rotation.y = Math.PI / 2;
      tag.position.set(cabX + 0.165, y + 0.2, z);
      room.parts.door = hinge;
      room.parts.boxAt = { x: cabX + 0.02, y, z };
      // The service counter along the back wall, with brass teller bars, scale, bell and parcels behind it
      intBox(g, 2.35, 0.95, 0.5, M.walnut, 0.775, F + 0.475, -1.23);
      intBox(g, 2.4, 0.05, 0.56, M.tile, 0.775, F + 0.97, -1.22);
      intBox(g, 2.35, 0.08, 0.02, M.brassBox, 0.775, F + 0.8, -0.975);
      // Brass-barred teller grille above the counter
      intBox(g, 2.2, 0.04, 0.04, M.brassBox, 0.775, F + 1.56, -1.04);
      // (two bars left out: the gap for parcels, S.drop)
      for (let bx = -0.2; bx <= 1.75; bx += 0.24) if (Math.abs(bx - S.drop.at[0]) > 0.2) intBox(g, 0.02, 0.58, 0.02, M.brassBox, bx, F + 1.28, -1.04);
      const openSign = intBoard(g, 0.54, 0.18, ['OPEN · PICKUP'], { bg: '#0f172a', fg: '#fbbf24', edge: '#f59e0b', glow: 0.7 });
      openSign.position.set(0.35, F + 1.72, -1.04);
      intBox(g, 0.3, 0.04, 0.24, M.steel, 0.1, F + 1.02, -1.2);
      intBox(g, 0.12, 0.08, 0.1, M.black, 0.1, F + 0.98, -1.06);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.brassBox);
      bell.position.set(0.55, F + 0.995, -1.08);
      g.add(bell);
      [[1.2, 0.3], [1.5, 0.22], [1.75, 0.34]].forEach(([x, s]) => intBox(g, s, s * 0.8, s, M.kraft, x, F + 0.995 + s * 0.4, -1.25));
      const sign = intBoard(g, 1.1, 0.32, ['POSTAL SERVICE', 'Letters|Parcels'], { bg: '#f8fafc', fg: '#1e3a8a', edge: '#b91c1c', glow: 0.2 });
      sign.position.set(0.9, F + 2.0, -S.d / 2 + 0.135);
      // Brass lobby pendant chandelier
      intBox(g, 0.02, 0.42, 0.02, M.brassBox, 0.0, F + 2.18, 0.0);
      const pShade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 14, 1, true), M.brassBox);
      pShade.position.set(0.0, F + 1.94, 0.0); g.add(pShade);
      const pBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffd28a, emissiveIntensity: 1.4 }));
      pBulb.position.set(0.0, F + 1.88, 0.0); g.add(pBulb);
      // A parcel shelf on the right wall
      intBox(g, 0.3, 0.9, 1.5, M.oak, S.w / 2 - 0.27, F + 0.45, 0.15);
      [[-0.3, 0.26], [0.1, 0.2], [0.45, 0.3]].forEach(([dz, s]) => intBox(g, s, s * 0.7, s, M.kraft, S.w / 2 - 0.27, F + 0.9 + s * 0.35, 0.15 + dz));
      return g;
    }

// (its furniture, then joined material by material: a piece a frame while he is on his way, js/perf.js mergeStaticSteps; whatever is left
// when he stands at the door is done at once. room.inside is there only when all of it is)
function interiorBuildInside(key) {
      const room = interiorRooms[key];
      if (!room) return null;
      if (room.inside) return room.inside;
      const run = room.making || interiorInsideSteps(key); room.making = null;
      while (!run.next().done);
      return room.inside;
    }
const INTERIOR_AHEAD = 40;   // metres from the room: made ready from here on
function interiorAheadFrame() {
      if (typeof keloGroup === 'undefined' || !keloGroup || interiorVisitNow || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return;
      for (const key in interiorRooms) {
        const room = interiorRooms[key]; if (!room || room.inside || room.failed || !room.root) continue;
        if (!room.making && Math.hypot(room.root.position.x - keloGroup.position.x, room.root.position.z - keloGroup.position.z) > INTERIOR_AHEAD) continue;
        if (typeof frameFull === 'function' && frameFull('interior')) return;
        try { (room.making = room.making || interiorInsideSteps(key)).next(); if (room.inside) room.making = null; } catch (e) { room.making = null; room.failed = true; console.warn('interior ahead', e); }
        return;
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(interiorAheadFrame);
function* interiorInsideSteps(key) {
      const room = interiorRooms[key], S = INTERIOR_SPECS[key];
      const q = interiorFurnScale() / interiorScale(key);
      const sh = new THREE.Group();
      const f = key === 'cafe' ? buildCafeInside(room, S, sh, q) : key === 'cyber' ? buildNetNodeInside(room, S, sh, q) : buildPostOfficeInside(room, S, sh, q);
      // The furniture: squashed in height so it comes out at furniture size (the floor stays put)
      f.scale.set(1, q, 1);
      f.position.y = S.floor * (1 - q);
      f.children.forEach(o => { if (o.userData && o.userData.board) o.scale.y /= q; }); // signs keep their shape
      room.furniture = f;
      const g = new THREE.Group();
      g.add(sh, f);
      g.userData.interiorPart = 'inside';
      g.visible = false;
      room.root.add(g);
      const shade = interiorShade(room);
      if (shade) g.add(shade);
      // (the chair he sits on moves: joined by itself, and kept out of the rest)
      yield;
      if (room.parts.chair) { try { if (typeof mergeStaticMeshes === 'function') mergeStaticMeshes(room.parts.chair); } catch (e) { console.warn('interior merge', e); } room.parts.chair.userData.seatOut = 1; }
      yield;
      // The fixed furniture becomes one mesh per material (screens, the box door and lights stay apart)
      try { if (typeof mergeStaticSteps === 'function') yield* mergeStaticSteps(g); } catch (e) { console.warn('interior merge', e); }
      room.inside = g;
    }

// --- The room's light: on while he is in it --------------------------------------------------
// One lamp for the three rooms, the Storehouse and the Museum's ground floor (he is in one at a time), shown only during a visit: it takes the place of one of
// the stand-ins js/shaderwarm.js keeps, so the number of lights, and with it every shader, stays as it was.
// It comes up and goes down over about half a second.
const INTERIOR_LAMP = { cafe: 0xffd9a8, cyber: 0xdfeaff, post_office: 0xfff0d8, storehouse: 0xf1f5ff, museum: 0xfff3e0, up: 0.5, down: 0.35, power: { cyber: 1, storehouse: 2.4, museum: 0.9 }, decay: { cyber: 1 } };   // power: NetNode's walls, floor and desks are near black, the same lamp left the room in the dark
let interiorLamp = null;
function interiorLampKey() {
      const v = interiorVisitNow, room = v && interiorRooms[v.key];
      if (room && room.inside && room.inside.visible) return v.key;
      const t = typeof indoorTrip !== 'undefined' && indoorTrip.active && !indoorTrip.cutLevel && indoorTrip.site;
      if (!t || !(t.key === 'storehouse' || t.key === 'museum') || !indoorTrip.pos) return null;
      // (once he is in: it shines out through the open bay)
      const b = fcamRoomKnown(t.key), p = indoorTrip.pos;
      return b && p.x > b.x0 && p.x < b.x1 && p.z < b.z1 && p.z > b.z0 - 3 ? t.key : null;
    }
function interiorLampFrame(now) {
      const key = interiorLampKey(), on = Boolean(key);
      if (!interiorLamp) {
        if (!on || typeof KELO_LIGHTING === 'undefined') return;
        interiorLamp = new THREE.PointLight(0xffffff, 0, 11, KELO_LIGHTING.lamps.townRoom.decay);
        interiorLamp.visible = false;
        interiorLamp.userData.k = 0;
        scene.add(interiorLamp);
      }
      const L = interiorLamp, U = L.userData, dt = Math.min(0.1, Math.max(0, (now - (U.at || now)) / 1000));
      U.at = now;
      if (!on && !L.visible) return;
      if (on && U.key !== key) {
        const b = fcamRoomKnown(key), w = b.x1 - b.x0, d = b.z1 - b.z0;
        U.key = key; U.k = 0;
        L.position.set((b.x0 + b.x1) / 2, b.y1 - 0.5 * (key in INTERIOR_SPECS ? interiorScale(key) : 1), (b.z0 + b.z1) / 2);
        L.distance = Math.hypot(w, d) * 1.1;
        L.color.setHex(INTERIOR_LAMP[key] || 0xffffff);
        U.power = INTERIOR_LAMP.power[key] || 1;
        L.decay = INTERIOR_LAMP.decay[key] || KELO_LIGHTING.lamps.townRoom.decay;
      }
      U.k = Math.max(0, Math.min(1, U.k + (on ? dt / INTERIOR_LAMP.up : -dt / INTERIOR_LAMP.down)));
      L.intensity = KELO_LIGHTING.lamps.townRoom.intensity * (U.power || 1) * U.k * U.k * (3 - 2 * U.k);
      L.visible = on || U.k > 0;
      if (interiorMats) interiorMats.pane.emissiveIntensity = 0.04 + 0.6 * (1 - (typeof skyDarkness === 'function' ? skyDarkness() : 0));
      if (!L.visible) U.key = null;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(interiorLampFrame);

// Show the inside (front wall and roof hidden) or the closed building
function interiorShow(key, open) {
      const room = interiorRooms[key];
      if (!room) return;
      // (he is out, the lens is still coming after him through the room: it stays as it is till that is out too. NetNode's floor turned to lawn under the lens)
      room.closing = !open && interiorLensStill(key, room) ? { t: 0 } : null;
      if (room.closing) { room.front.visible = room.frontKept = true; return; }
      if (open) interiorBuildInside(key);
      if (room.inside) room.inside.visible = open;
      room.front.visible = !open;
      room.roof.visible = !open;
      room.frontKept = false;
    }
function interiorLensStill(key, room) {
      if (typeof fcamLensInRoom !== 'function' || !room.inside || !room.inside.visible) return false;
      const S = INTERIOR_SPECS[key], o = room.root.position, k = interiorScale(key), hw = S.w / 2 * k, hd = S.d / 2 * k;
      return fcamLensInRoom(o.x - hw, o.x + hw, o.z - hd, o.z + hd, o.y + S.H * k, false) || (typeof fcamInDoorway === 'function' && fcamInDoorway({ x: o.x, z: o.z + hd }));
    }
function interiorCloseFrame(now) {   // (now: seconds)
      for (const key in interiorRooms) {
        const room = interiorRooms[key], c = room && room.closing; if (!c) continue;
        if (!c.t || interiorLensStill(key, room)) c.t = now;
        if (now - c.t > 0.5) { room.closing = null; interiorShow(key, false); }
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(interiorCloseFrame);
// Following him over his shoulder the front is on again as soon as the lens is in the room too (js/followcam.js)
function interiorFrontFrame() {
      const v = interiorVisitNow, room = v && interiorRooms[v.key];
      if (!room || !room.inside || !room.inside.visible || typeof fcamLensInRoom !== 'function') return;
      const S = INTERIOR_SPECS[v.key], o = room.root.position, k = interiorScale(v.key), hw = (S.w / 2 - 0.12) * k, hd = (S.d / 2 - 0.12) * k;
      const kept = fcamLensInRoom(o.x - hw, o.x + hw, o.z - hd, o.z + hd, o.y + S.H * k, room.frontKept);
      if (kept !== Boolean(room.frontKept)) { room.frontKept = kept; room.front.visible = kept; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(interiorFrontFrame);

// --- The NetNode screen: a search page he types into ------------------------------------------
function interiorScreen(room) {
      if (room.parts.screenOn) return room.parts.screenOn;
      const c = document.createElement('canvas');
      c.width = 320; c.height = 192;
      const tex = new THREE.CanvasTexture(c);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      room.parts.screenOn = { c, tex, mat, typed: 0, query: '', drawnAt: 0, lastKey: '' };
      return room.parts.screenOn;
    }

function interiorDrawScreen(scr, t) {
      const g = scr.c.getContext('2d'), W = scr.c.width, Hh = scr.c.height;
      const shown = scr.query.slice(0, scr.typed);
      const done = scr.typed >= scr.query.length;
      // photos he is browsing (js/photobrowse.js) show under the search box for a couple of minutes
      const photos = done && typeof phobScreenState !== 'undefined' && phobScreenState.photos.length && Date.now() - phobScreenState.at < 120000;
      const key = shown + (photos ? 'p' + phobScreenState.version : done ? 'r' + Math.floor(t / 1.6) % 4 : '|' + (Math.floor(t * 2) % 2));
      if (key === scr.lastKey) return;
      scr.lastKey = key;
      g.fillStyle = '#f8fafc'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = '#1e293b'; g.fillRect(0, 0, W, 18);
      ['#f87171', '#fbbf24', '#4ade80'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(10 + i * 12, 9, 4, 0, Math.PI * 2); g.fill(); });
      g.fillStyle = '#334155'; g.fillRect(52, 4, W - 60, 10);
      g.fillStyle = '#0891b2'; g.font = 'bold 18px sans-serif'; g.textBaseline = 'top';
      g.fillText('NetNode Search', 14, 26);
      g.strokeStyle = '#0891b2'; g.lineWidth = 2; g.strokeRect(14, 50, W - 28, 24);
      g.fillStyle = '#0f172a'; g.font = '14px sans-serif';
      let text = shown;
      while (g.measureText(text).width > W - 44 && text.length > 1) text = text.slice(1);
      g.fillText(text + (!done && Math.floor(t * 2) % 2 ? '|' : ''), 20, 55);
      if (photos) {
        phobDrawScreen(g, W, Hh);
      } else if (done) {
        const n = 1 + Math.floor(t / 1.6) % 4;
        for (let i = 0; i < n; i++) {
          g.fillStyle = '#1d4ed8'; g.fillRect(14, 86 + i * 26, 120 + (i * 37) % 90, 7);
          g.fillStyle = '#94a3b8'; g.fillRect(14, 97 + i * 26, W - 40 - (i * 23) % 60, 5);
        }
      }
      scr.tex.needsUpdate = true;
    }

// --- Poses (run every frame by updateIndoorTrip while he isn't walking) -------------------------
// Sitting down, typing, eating and sipping, waving and standing up are hand-keyed clips (js/kelo-clips.js);
// the seat's own height comes from interiorSit, the clip glides him down onto it and back up
function interiorTypingPose(t) { keloAction('type'); }
function interiorEatPose(t) { keloAction('eat'); }
function interiorRestSitPose(t) { keloAction('sit'); }
function interiorWavePose(t) { keloAction('greet'); }

// --- Where things are -------------------------------------------------------------------------
function interiorKeyForTarget(p) {
      if (!p) return null;
      for (const key of Object.keys(INTERIOR_SPECS)) {
        const pin = TOWN_LOCATIONS[key];
        if (pin && interiorRooms[key] && Math.hypot(p.x - pin.x, p.z - pin.z) < 0.35) return key;
      }
      return null;
    }

function interiorSite(key) {
      const room = interiorRooms[key], S = INTERIOR_SPECS[key];
      return { key: 'interior-' + key, name: S.name, group: room.root, w: S.w, d: S.d, camDist: S.camDist * Math.max(1, interiorScale(key) * 0.75), cutFlat: 4, floorY: S.floor };
    }

// A building-local point as a world point (on the floor unless y is given)
function interiorPoint(key, p) {
      const room = interiorRooms[key], S = INTERIOR_SPECS[key], o = room.root.position, k = interiorScale(key);
      const x = o.x + p.x * k, z = o.z + p.z * k;
      const y = p.ground ? getIslandGroundHeight(x, z) : o.y + (p.y !== undefined ? p.y : S.floor) * k;
      return { x, y, z };
    }

// A height in the furniture's coordinates (floor plus y) as a world height
function interiorFurnY(key, y) {
      const room = interiorRooms[key], S = INTERIOR_SPECS[key];
      return room.root.position.y + S.floor * interiorScale(key) + (y - S.floor) * interiorFurnScale();
    }

function interiorAnyBusy(flags) {
      return flags.some(f => state[f]);
    }

// --- The visit ---------------------------------------------------------------------------------
function interiorCanStart(key) {
      const pin = TOWN_LOCATIONS[key];
      if (!interiorRooms[key] || !pin || !keloGroup || typeof indoorTrip === 'undefined') return false;
      if (indoorTrip.active || state.riding || state.isSleeping || state.basementDepth) return false;
      return Math.hypot(state.botPos.x - pin.x, state.botPos.z - pin.z) < 1.6;
    }

// The visit at this building (started now if he is at its door), or null
function interiorEnsureVisit(key) {
      const v = interiorVisitNow;
      if (v) return v.key === key && !v.leaving ? v : null;
      if (!interiorCanStart(key)) return null;
      return interiorStartVisit(key);
    }

function interiorStartVisit(key) {
      let ready;
      const v = { key, startedAt: Date.now(), readyAt: 0, leaving: false, flags: INTERIOR_BUSY_FLAGS.filter(f => state[f]), freeSince: 0, temps: [] };
      v.ready = new Promise(r => { ready = r; });
      v.setReady = ok => { if (ready) { ready(ok); ready = null; } };
      interiorVisitNow = v;
      v.done = interiorRunVisit(v).catch(e => console.warn('interior visit', e));
      return v;
    }

function interiorAwaitReady(v, ms = 120000) {
      return Promise.race([v.ready, new Promise(r => setTimeout(() => r(false), ms))]);
    }

function interiorShouldLeave(v) {
      const pin = TOWN_LOCATIONS[v.key], tp = state.targetPos;
      if (!tp || Math.hypot(tp.x - pin.x, tp.z - pin.z) > 0.35) return true;
      if (state.riding || state.isSleeping) return true;
      if (Date.now() - v.startedAt > 25 * 60000) return true;
      // Anything that keeps him busy while he is in here is what he came for
      INTERIOR_BUSY_FLAGS.forEach(f => { if (state[f] && !v.flags.includes(f)) v.flags.push(f); });
      if (v.flags.length) {
        if (interiorAnyBusy(v.flags)) { v.freeSince = 0; return false; }
        if (!v.freeSince) v.freeSince = Date.now();
        if (typeof freeJobElsewhere === 'function' && freeJobElsewhere()) return true;   // (something he has settled on is due, and it is not here)
        return Date.now() - v.freeSince > (INTERIOR_SITS[v.key] || 1500);
      }
      if (v.readyAt && typeof freeJobElsewhere === 'function' && freeJobElsewhere() && typeof keloIsFree === 'function' && keloIsFree()) return true;
      return Date.now() - v.readyAt > (INTERIOR_SITS[v.key] || 30000);
    }
// He sits on where there is a seat, until he has somewhere to go (his target moves) or it gets long: a thought of a second while he sat there counted
// as "done", and he went out, stood up to two minutes with his face to the shut door, and in again (BUG-690)
const INTERIOR_SITS = { cyber: 150000, cafe: 150000 };
// A job begins while he sits there (at NetNode, in the cafe) and wants something from elsewhere: he gets up and comes out first. The fetch was given up
// without a word and he went to chop a tree with nothing in his hands (BUG-689). (Nothing a visit does waits for the job: no two wait for each other)
async function interiorVisitOver(ms = 45000) {
      const v = interiorVisitNow;
      if (!v) return true;
      const pin = TOWN_LOCATIONS[v.key], S = TOWN_LOCATIONS.storehouse, tp = state.targetPos;
      if (tp && S && Math.hypot(tp.x - pin.x, tp.z - pin.z) <= 0.35) state.targetPos = { x: S.x, z: S.z };
      for (const until = Date.now() + ms; interiorVisitNow === v && Date.now() < until;) await tripPause(150);
      return interiorVisitNow !== v;
    }
// Out with nowhere to go: a few steps along from the door, his back to the house, not on the threshold
function interiorStepAside(key) {
      const pin = TOWN_LOCATIONS[key], tp = state.targetPos;
      if (!pin || !tp || Math.hypot(tp.x - pin.x, tp.z - pin.z) > 0.35 || state.riding) return null;
      const room = interiorRooms[key], c = room ? room.root.position : pin, away = Math.atan2(pin.x - c.x, pin.z - c.z);
      for (const r of [3.4, 4.4, 5.6]) for (const t of [1.1, -1.1, 0.7, -0.7, 0]) {
        const q = { x: pin.x + Math.sin(away + t) * r, z: pin.z + Math.cos(away + t) * r };
        if (standsInTheWay(q.x, q.z) || pointBlocked(q.x, q.z, { x: 999, z: 999 }) || getIslandGroundHeight(q.x, q.z) < -0.35 || [0.35, 0.7].some(k => pointBlocked(pin.x + (q.x - pin.x) * k, pin.z + (q.z - pin.z) * k, { x: 999, z: 999 }))) continue;   // (nor anything on the way there)
        state.targetPos = q;
        if (keloIsFree() && state.moodTitle === pin.name) state.moodTitle = `Outside ${key === 'cyber' ? 'NetNode' : pin.name}`.slice(0, 80);
        return q;
      }
      return null;
    }

// Sit down on a seat {x, z, rotY, h} (building-local)
function interiorSit(key, seat, pose) {
      const p = interiorPoint(key, seat);
      indoorTrip.pos.x = p.x;
      indoorTrip.pos.z = p.z;
      indoorTrip.pos.y = p.y + seat.h * interiorFurnScale() - (KELO_LEG_Y - KELO_THIGH_R);
      indoorTrip.rotY = seat.rotY;
      indoorTrip.seated = true;   // (on the seat: js/solid.js does not keep him out of it)
      indoorTrip.crouchTarget = 0;
      indoorTrip.pose = pose;
    }

// His chair between its place (u 0) and where he can get onto it from the front (u 1: pulled out from the table, or turned to him),
// and he on it, once he sits. Before, he was put on it from the aisle and off it again, through its back
function interiorChairAt(key, seat, u, on) {
      const c = interiorRooms[key].parts.chair, O = seat.out, turn = Math.atan2(Math.sin(O.yaw - seat.rotY), Math.cos(O.yaw - seat.rotY));
      const x = seat.x - Math.sin(seat.rotY) * O.pull * u, z = seat.z - Math.cos(seat.rotY) * O.pull * u, yaw = seat.rotY + turn * u;
      if (c) { c.position.x = x; c.position.z = z; c.rotation.y = yaw; }
      if (!on) return;
      const p = interiorPoint(key, { x, z });
      indoorTrip.pos.x = p.x; indoorTrip.pos.z = p.z; indoorTrip.rotY = yaw;
    }
// fn(0..1) over so long, a step every frame
async function interiorOver(ms, fn) {
      const ran = typeof keloClock === 'function' ? keloClock() : (t0 => () => performance.now() - t0)(performance.now());
      for (;;) {
        const k = Math.min(1, ran() / ms); fn(k * k * (3 - 2 * k));
        if (k >= 1) return;
        await Promise.race([new Promise(r => requestAnimationFrame(r)), new Promise(r => setTimeout(r, 120))]);
      }
    }
async function interiorTakeSeat(key, seat, pose) {
      const room = interiorRooms[key], c = room.parts.chair, O = seat.out, at = q => ({ x: q[0], z: q[1] });
      if (c && !c.userData.isOut) {
        // A hand on its back, and it comes round (or out) as far as he can reach along
        await interiorWalk(key, [at(O.hold)]);
        tripFace(interiorPoint(key, seat));
        const g = new THREE.Vector3(); let k = 0;
        const reach = () => (k > 0.45 && O.yaw !== seat.rotY ? null : { r: c.localToWorld(g.set(O.grip[0], seat.h + O.grip[1], O.grip[2])) });
        if (typeof setKeloReach === 'function') setKeloReach(reach);
        await tripPause(450);
        await interiorOver(900, u => { k = u; interiorChairAt(key, seat, u); });
        if (typeof clearKeloReach === 'function') clearKeloReach(reach);
        c.userData.isOut = true;
      }
      await interiorWalk(key, [at(O.before)]);
      indoorTrip.rotY = O.yaw;   // (his back to it)
      await tripPause(350);
      interiorSit(key, seat, pose);
      interiorChairAt(key, seat, 1, true);
      await tripPause(1300);
      await interiorOver(1100, u => interiorChairAt(key, seat, 1 - u, true));
      if (c) c.userData.isOut = false;
    }
async function interiorLeaveSeat(key, seat) {
      const c = interiorRooms[key].parts.chair;
      await interiorOver(1000, u => interiorChairAt(key, seat, u, true));
      if (c) c.userData.isOut = true;
      interiorStand(key, { x: seat.out.before[0], z: seat.out.before[1] });
      await tripPause(1000);   // (up on his feet, then off)
    }

function interiorStand(key, at) {
      const p = interiorPoint(key, at);
      indoorTrip.pose = null;
      indoorTrip.pos.x = p.x;
      indoorTrip.pos.y = p.y;
      indoorTrip.pos.z = p.z;
    }

function interiorWalk(key, pts) {
      return tripWalk(pts.map(p => interiorPoint(key, p)));
    }

async function interiorRunVisit(v) {
      const key = v.key, S = INTERIOR_SPECS[key], room = interiorRooms[key], pin = TOWN_LOCATIONS[key];
      const outside = { x: pin.x, y: getIslandGroundHeight(pin.x, pin.z), z: pin.z };
      const hub = S.walkIn[S.walkIn.length - 1];
      let back = [];
      try {
        Object.assign(indoorTrip, {
          active: true, site: interiorSite(key), pos: { x: state.botPos.x, y: getIslandGroundHeight(state.botPos.x, state.botPos.z), z: state.botPos.z },
          rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0
        });
        interiorShow(key, true);
        await interiorWalk(key, S.walkIn);
        if (key === 'cyber') back = await interiorAtComputer(v, S, room);
        else if (key === 'cafe') back = await interiorAtCafe(v, S, room);
        else if (typeof vorderHanding !== 'undefined' && vorderHanding && carriedObject && carriedObject === vorderInHand) back = await interiorAtParcels(v, S);
        else back = await interiorAtMailbox(v, S, room);
        v.readyAt = Date.now();
        v.setReady(true);
        while (!interiorShouldLeave(v)) {
          await tripPause(150);
          if (v.tick) v.tick(performance.now() / 1000);
        }
        v.leaving = true;
        if (v.focus && typeof clearKeloFocus === 'function') clearKeloFocus(v.focus);
        if (v.finish) await v.finish();
        await interiorWalk(key, [...back, hub, ...S.walkIn.slice(0, -1).reverse()]);
        await tripWalk([outside]);
      } finally {
        // (a visit cut short part way, a step that failed: he still walks out by the door, never put outside at once)
        if (indoorTrip.active && indoorTrip.pos && Math.hypot(indoorTrip.pos.x - outside.x, indoorTrip.pos.z - outside.z) > 0.3) {
          try { await interiorWalk(key, [hub, ...S.walkIn.slice(0, -1).reverse()]); await tripWalk([outside]); } catch (e) { console.warn('interior walk out', e); }
        }
        v.leaving = true;
        if (v.key === 'cyber' && v.readyAt && typeof pursuitDone === 'function') pursuitDone('netnode');   // (js/loopguard.js: he has been, the next look-ups gather)
        v.setReady(false);
        try { if (v.cleanup) v.cleanup(); } catch (e) { console.warn('interior cleanup', e); }
        if (v.focus && typeof clearKeloFocus === 'function') clearKeloFocus(v.focus);
        if (v.reach && typeof clearKeloReach === 'function') clearKeloReach(v.reach);
        v.temps.forEach(o => { if (o.parent) o.parent.remove(o); if (typeof disposeTree === "function") disposeTree(o); });
        indoorTrip.path = null;
        const hold = indoorTrip.resolve;
        indoorTrip.resolve = null;
        if (hold) hold();
        indoorTrip.active = false;
        indoorTrip.site = null;
        indoorTrip.pose = null;
        indoorTrip.crouch = 0;
        state.basementDepth = 0;
        state.botPos = { x: outside.x, z: outside.z };
        if (Number.isFinite(indoorTrip.rotY)) state.botRotY = indoorTrip.rotY;   // (facing the way he came out)
        interiorShow(key, false);
        interiorLastExit = { x: state.targetPos.x, z: state.targetPos.z };
        interiorVisitNow = null;
        try { interiorStepAside(key); } catch (e) { console.warn('interior aside', e); }
      }
    }

// NetNode: sit at the computer, the screen comes on and he types what he is looking up
async function interiorAtComputer(v, S, room) {
      const seat = S.seat;
      await interiorWalk('cyber', seat.via);
      await interiorTakeSeat('cyber', seat, t => interiorTypingPose(t));
      const scr = interiorScreen(room);
      const screen = room.parts.screens[1];
      screen.material = scr.mat;
      const scrV = new THREE.Vector3();
      v.focus = () => screen.getWorldPosition(scrV);
      if (typeof setKeloFocus === 'function') setKeloFocus(v.focus);
      // Fingers on the keyboard in front of the screen (the right hand leaves it between bursts)
      const pc = screen.parent, kbL = new THREE.Vector3(), kbR = new THREE.Vector3();
      v.reach = () => {
        const t = keloAnim.lastT || 0, burst = Math.sin(t * 1.3) > -0.3;
        return {
          l: pc.localToWorld(kbL.set(0.14, 0.86 + 0.012 * Math.max(0, Math.sin(t * 15)), -0.1)),
          r: burst ? pc.localToWorld(kbR.set(0.14, 0.86 + 0.012 * Math.max(0, Math.cos(t * 15)), 0.1)) : null
        };
      };
      if (typeof setKeloReach === 'function') setKeloReach(v.reach);
      room.parts.glow.material.opacity = 0.22;
      const queryNow = () => {
        const quoted = String(state.speechBubble || '').match(/"([^"]{2,60})"/);
        const title = String(state.moodTitle || '');
        if (/^(Looking up|Reading about|Researching|Reading how to)/i.test(title) || !quoted) return title.replace(/^(Looking up|Reading about|Researching|Reading how to)[:\s]*/i, '').slice(0, 60);
        return quoted[1];
      };
      scr.query = queryNow(); scr.typed = 0;
      let lastType = 0;
      v.tick = t => {
        const q = queryNow();
        if (q !== scr.query) { scr.query = q; scr.typed = 0; }
        if (scr.typed < scr.query.length && t - lastType > 0.12) { scr.typed++; lastType = t; }
        interiorDrawScreen(scr, t);
        if (room.parts.leds) room.parts.leds.visible = Math.floor(t * 3) % 4 !== 0;
      };
      v.tick(performance.now() / 1000);
      await tripPause(700);
      v.finish = async () => {
        if (v.reach && typeof clearKeloReach === 'function') clearKeloReach(v.reach);
        indoorTrip.pose = t => interiorRestSitPose(t);
        await tripPause(400);
        screen.material = interiorMaterials().screenOff;
        room.parts.glow.material.opacity = 0;
        await interiorLeaveSeat('cyber', seat);
      };
      v.cleanup = () => {
        screen.material = interiorMaterials().screenOff;
        room.parts.glow.material.opacity = 0;
        if (room.parts.leds) room.parts.leds.visible = true;
      };
      return seat.via.slice().reverse();
    }

// The cafe: order at the counter (when he came to eat), then sit at the table
async function interiorAtCafe(v, S, room) {
      const eating = state.customPlaceName === TOWN_LOCATIONS.cafe.building && interiorAnyBusy(['isPracticing']);
      const food = eating && typeof mealWanted === 'string' ? mealWanted : '';
      if (eating) {
        await interiorWalk('cafe', [S.order]);
        tripFace(interiorPoint('cafe', S.order.face));
        tripMood(`Ordering ${food || 'something good'}`.slice(0, 80), `Hi! Could I have ${food || 'something to eat'}, please? And a coffee.`);
        indoorTrip.pose = t => interiorWavePose(t);
        await tripPause(1400);
        indoorTrip.pose = null;
        await tripPause(900);
      }
      const seat = S.seat;
      await interiorWalk('cafe', seat.via);
      await interiorTakeSeat('cafe', seat, t => (v.food ? interiorEatPose(t) : interiorRestSitPose(t)));
      if (eating) {
        // A plate and a cup of coffee on the table in front of him
        const M = interiorMaterials(), T = S.table, top = T.h;
        const set = new THREE.Group();
        set.userData.tableSet = true;
        intCyl(set, 0.15, 0.12, 0.02, M.white, 0, top + 0.01, -0.12, 20);
        intCyl(set, 0.09, 0.09, 0.012, M.white, 0.2, top + 0.006, 0.05, 16);
        intCyl(set, 0.05, 0.04, 0.1, M.white, 0.2, top + 0.06, 0.05, 14);
        intCyl(set, 0.045, 0.045, 0.004, M.coffee, 0.2, top + 0.108, 0.05, 14);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), M.white);
        handle.position.set(0.26, top + 0.06, 0.05);
        set.add(handle);
        // (set on the table's own group, which is at furniture size)
        const table = room.parts.table || room.root;
        table.add(set);
        v.temps.push(set);
        table.updateMatrixWorld(true);
        v.plateTop = table.localToWorld(new THREE.Vector3(0, top + 0.03, -0.12));
        v.focus = () => v.plateTop;
        if (typeof setKeloFocus === 'function') setKeloFocus(v.focus);
        // His left hand on the cup's handle while he eats
        const cupV = table.localToWorld(new THREE.Vector3(0.27, top + 0.06, 0.05));
        v.reach = () => ({ l: cupV });
        if (typeof setKeloReach === 'function') setKeloReach(v.reach);
      }
      // What he ordered arrives in his hands (js/needs.js eatSomething): it goes on the plate and he eats it
      // (setCarriedObject is wrapped below to hand it here)
      v.serve = f => {
          if (f.parent) f.parent.remove(f);
          if (f.scale.x === 1 && typeof lifeSize === 'function') lifeSize(f, 1.4);
          f.traverse(o => { if (o.userData && o.userData.isLabel) o.visible = false; });
          const size = typeof maxSizeOf === 'function' ? maxSizeOf(f) : 0.3;
          f.scale.multiplyScalar(Math.min(1, 0.3 / size));
          f.position.set(v.plateTop.x, v.plateTop.y, v.plateTop.z);
          f.rotation.set(0, 0, 0);
          scene.add(f); // (in the world, at its own size)
          v.temps.push(f);
          v.food = f;
          v.foodScale = f.scale.x;
          v.bites = 0;
          v.lastBite = performance.now();
      };
      const biteMs = Math.max(1300, (typeof jobMs === 'function' ? jobMs('home.eat.meal') : 0) / 6);
      v.tick = () => {
        // (over the whole meal: it was a crumb after six seconds)
        if (v.food && performance.now() - v.lastBite > biteMs && v.bites < 5) {
          v.bites++;
          v.lastBite = performance.now();
          v.food.scale.setScalar(v.foodScale * (1 - v.bites * 0.12));
        }
      };
      await tripPause(500);
      v.finish = async () => {
        if (v.reach && typeof clearKeloReach === 'function') clearKeloReach(v.reach);
        if (v.food) v.food.visible = false;
        indoorTrip.pose = t => interiorRestSitPose(t);
        await tripPause(500);
        await interiorLeaveSeat('cafe', seat);
      };
      return seat.via.slice().reverse();
    }

// The Post Office: an order he brings (js/orders.js) is set down on the counter (a big thing before it). It stays there till he is out
async function interiorAtParcels(v, S) {
      const size = o => { const b = new THREE.Box3().setFromObject(o), q = keloGroup.rotation.y, c = Math.abs(Math.cos(q)), n = Math.abs(Math.sin(q)), x = b.max.x - b.min.x, z = b.max.z - b.min.z; return c > n ? [x, z, b.max.y - b.min.y] : [z, x, b.max.y - b.min.y]; };
      const up = size(carriedObject).every((v, i) => v <= S.drop.max[i]), D = up ? S.drop : S.drop.floor, spot = interiorPoint('post_office', { x: D.at[0], z: D.at[1] });
      if (up) spot.y = interiorFurnY('post_office', S.floor + D.y);
      await interiorWalk('post_office', [{ x: D.x, z: D.z }]);
      tripFace(interiorPoint('post_office', { x: D.at[0], z: D.at[1] }));
      await tripPause(500);
      let there = false;
      setCarriedObject(null, 0, { to: new THREE.Vector3(spot.x, spot.y, spot.z), placed: o => { there = vorderLaid = true; if (o) v.temps.push(o); } });
      for (let i = 0; i < 40 && !there; i++) await tripPause(100);
      await tripPause(700);
      return [];
    }

// The Post Office: open his own box and take out what is in it
async function interiorAtMailbox(v, S, room) {
      const B = S.box, door = room.parts.door, at = room.parts.boxAt;
      const stand = { x: B.x, z: B.z }; // (on the floor: B.y is the box's height, not his)
      await interiorWalk('post_office', [...B.via, stand]);
      tripFace(interiorPoint('post_office', B.face));
      const boxV = new THREE.Vector3();
      v.focus = () => door.getWorldPosition(boxV);
      if (typeof setKeloFocus === 'function') setKeloFocus(v.focus);
      // His right hand goes to the knob (and swings with the door), his left into the box once it is open
      const knobV = new THREE.Vector3(), slotV = new THREE.Vector3(), fg0 = room.furniture || room.root;
      v.reach = () => ({
        r: door.localToWorld(knobV.set(0.03, -0.06, -0.24)),
        l: door.rotation.y < -1.2 ? fg0.localToWorld(slotV.set(at.x + 0.1, at.y - 0.03, at.z)) : null
      });
      if (typeof setKeloReach === 'function') setKeloReach(v.reach);
      const swing = async (to, ms) => {
        const from = door.rotation.y, ran = keloClock();
        for (;;) {
          const k = smoothstep(Math.min(1, ran() / ms));
          door.rotation.y = from + (to - from) * k;
          if (k >= 1) return;
          await tripPause(30);
        }
      };
      const boxY = interiorFurnY('post_office', at.y);
      // how far in front of him the box door is (he leans in to it from where he stands)
      const doorAt = door.getWorldPosition(new THREE.Vector3()), f = indoorTrip.rotY;
      const boxOut = (doorAt.x - indoorTrip.pos.x) * Math.sin(f) + (doorAt.z - indoorTrip.pos.z) * Math.cos(f);
      indoorTrip.pose = () => reachPose(boxY - indoorTrip.pos.y, boxOut);
      await tripPause(500);
      // A letter waiting in the box, or the slip that says his parcel is on the pick-up table outside (it is in there before he opens it)
      const mail = (state.mailbox || [])[0], M = interiorMaterials(), fg = room.furniture || room.root;
      const item = mail ? mail.kind === 'message' ? intBox(fg, 0.02, 0.14, 0.2, M.white, at.x, at.y, at.z) : intBox(fg, 0.008, 0.09, 0.16, M.white, at.x, at.y, at.z) : null;
      if (item) { item.userData.popOk = 'in the closed box'; v.temps.push(item); }
      await swing(-1.75, 650);
      if (mail) {
        await tripPause(500);
        // His left hand is in the box: it closes on it and takes it out with him; it stays in his hand until
        // he has the thing itself (js/kelo-handoff.js)
        if (typeof keloHandoffHoldInHand === 'function') {
          v.temps.splice(v.temps.indexOf(item), 1);
          delete item.userData.popOk; keloHandoffHoldInHand(item, keloLeftHand);
          await tripPause(400);
        } else item.visible = false;
      } else {
        tripMood('Checking my PO box', 'Nothing in my box right now.');
        await tripPause(900);
      }
      indoorTrip.pose = null;
      if (typeof clearKeloReach === 'function') clearKeloReach(v.reach);
      v.finish = async () => {
        tripFace(interiorPoint('post_office', B.face));
        indoorTrip.pose = () => reachPose(boxY - indoorTrip.pos.y, boxOut);
        if (typeof setKeloReach === 'function') setKeloReach(v.reach);
        await tripPause(300);
        await swing(0, 450);
        indoorTrip.pose = null;
        if (typeof clearKeloReach === 'function') clearKeloReach(v.reach);
      };
      v.cleanup = () => { door.rotation.y = 0; };
      return [stand, ...B.via.slice().reverse()];
    }

// --- Hooks into the existing trips ---------------------------------------------------------------
// Arriving at one of these doors means going in: the wait ends once he is seated (or at his box),
// so whatever the trip does next happens inside
// (he is there already: the answer comes at once, but after a few such answers one right behind the other each waits
// a moment. A trip waiting for him to come its way asks until he does, js/workshopnorth.js wnWaitWhileWalking; with
// another trip having seated him at NetNode it asked without a pause, and the page stood still for 15 s)
let interiorQuickAt = -1e9, interiorQuickN = 0;
async function interiorWaitBreath(asked) {
      if (Date.now() - asked > 20) { interiorQuickN = 0; return; }
      interiorQuickN = asked - interiorQuickAt < 100 ? interiorQuickN + 1 : 0;
      if (interiorQuickN > 8) await tripPause(50);
      interiorQuickAt = Date.now();
    }
const interiorBaseWait = typeof waitForArrival === 'function' ? waitForArrival : null;
if (interiorBaseWait) {
  waitForArrival = async function (timeoutMs = 15000) {
    const key = interiorKeyForTarget(state.targetPos);
    if (!key) {
      const asked = Date.now(), there = await interiorBaseWait(timeoutMs);
      await interiorWaitBreath(asked);
      return there;
    }
    interiorLastExit = null;
    try {
      let v = interiorVisitNow;
      if (v && v.key === key && !v.leaving) {
        const asked = Date.now();
        await interiorAwaitReady(v);
        await interiorWaitBreath(asked);
        return true;
      }
      if (v && v.leaving) await Promise.race([v.done, tripPause(20000)]);
      // (his mail run used to give up after 15 s on the way; he finishes the walk and goes in)
      const least = key === 'post_office' ? Math.max(timeoutMs, 45000) : timeoutMs, ms = typeof keloWalkTime === 'function' ? keloWalkTime(state.targetPos, least) : least, until = Date.now() + ms;
      await interiorBaseWait(ms);
      // (arriving counts at the edge of the pin; he goes in once he is at the door)
      while (!(v = interiorEnsureVisit(key)) && Date.now() < until && interiorKeyForTarget(state.targetPos) === key) await tripPause(250);
      if (v) { await interiorAwaitReady(v); return true; }
      return false;   // (he never got to the door: the same answer as js/postoffice.js waitForArrival)
    } catch (e) {
      console.warn('interior wait', e);
      return false;
    }
  };
}

// While he sits at the cafe table, food handed to him goes onto his plate instead of into his hands
const interiorBaseCarry = typeof setCarriedObject === 'function' ? setCarriedObject : null;
if (interiorBaseCarry) {
  setCarriedObject = function (object3d, holdMs, opts) {
    const v = interiorVisitNow;
    if (object3d && v && v.serve && v.plateTop && !v.food && !v.leaving && v.readyAt) {
      try { v.serve(object3d); return; } catch (e) { console.warn('interior serve', e); }
    }
    return interiorBaseCarry(object3d, holdMs, opts);
  };
}

const interiorBaseDirect = typeof directKeloToActivity === 'function' ? directKeloToActivity : null;
if (interiorBaseDirect) {
  directKeloToActivity = function (locKey, ...rest) {
    if (INTERIOR_SPECS[locKey]) interiorLastExit = null;
    const v = interiorVisitNow, r = interiorBaseDirect(locKey, ...rest);
    // (he sits there already: he is not "Going to" it)
    if (v && v.key === locKey && !v.leaving && v.readyAt && interiorKeyForTarget(state.targetPos) === locKey && /^Going to /.test(state.moodTitle || '')) {
      state.moodTitle = TOWN_LOCATIONS[locKey].name; if (typeof renderAllUI === 'function') renderAllUI();
    }
    return r;
  };
}

// Every quarter second: he has walked up to one of these doors with it as his target, so he goes in
function interiorWatch() {
      try {
        if (interiorVisitNow || !keloGroup) return;
        const key = interiorKeyForTarget(state.targetPos);
        if (!key) { interiorLastExit = null; return; }
        if (interiorLastExit && Math.hypot(interiorLastExit.x - state.targetPos.x, interiorLastExit.z - state.targetPos.z) < 0.05) return;
        if (interiorCanStart(key)) interiorStartVisit(key);
      } catch (e) { console.warn('interior watch', e); }
    }

// After a reload mid-visit he is back out at the door (never stuck inside the walls), and he only
// goes in again when something sends him there
function interiorAfterLoad() {
      Object.keys(INTERIOR_SPECS).forEach(key => {
        const room = interiorRooms[key], S = INTERIOR_SPECS[key], pin = TOWN_LOCATIONS[key];
        if (!room || !pin || !state.botPos) return;
        const o = room.root.position, k = interiorScale(key);
        if (Math.abs(state.botPos.x - o.x) < S.w * k / 2 + 0.1 && Math.abs(state.botPos.z - o.z) < S.d * k / 2 + 0.1) {
          state.botPos = { x: pin.x, z: pin.z };
          state.targetPos = { x: pin.x, z: pin.z };
        }
      });
      if (state.targetPos) interiorLastExit = { x: state.targetPos.x, z: state.targetPos.z };
    }

window.addEventListener('DOMContentLoaded', () => {
  // After scene.js has built the town (its own DOMContentLoaded handler runs first)
  setTimeout(() => {
    try { interiorAfterLoad(); } catch (e) { console.warn('interior load', e); }
    if (typeof perfEvery === 'function') perfEvery(250, interiorWatch);
    else setInterval(interiorWatch, 250);
  }, 0);
});
