// Kelo-bot-1 — js/weldstudio.js
// Loaded after realism.js. Kelo-1's Welding Studio as a real small fab shop: a concrete slab (scorched
// round the table), a steel-clad back wall under a lean-to roof, a roll-up door, a heavy steel welding
// table with clamps and a vise, a MIG welder on its cart (with marked spots for the gas cylinder, the
// regulator, the gun lead, work clamp and gas hose that js/welding.js connects), spare cylinders
// chained to the wall, a bench grinder, a tool pegboard, a fume extractor arm, a rack of
// steel stock with an offcut bin, a fire extinguisher and warm shop lights. While he welds, the arc
// flashes blue-white and lights the room. The table top is WELD_TABLE_TOP.y up (0.9 m, real height).

const WELD_STUDIO = { x: MAP_LAYOUT.weld.x, z: MAP_LAYOUT.weld.z };
let weldStudio = null;

// The welder on its cart (assets/models/workshop/weld-cart.glb, tools/blender/workshop/weld_cart.py): a multi-process
// machine of the Lincoln Power MIG 215 MPi class, case 0.279 x 0.590 x 0.380 m (the maker's 11 x 23.2 x 15 in, from web
// search text), on a cart with the bottle behind it. It was drawn at 0.39 x 0.28 x 0.26 m.
// Sizes and marks in units (1.6 a metre), the cart's own space: x right, z to the front, y from the floor.
const WELD_CART_AT = { x: 1.65, z: 0.35 };
const WELD_CART = { w: 0.4464, d: 0.944, h: 0.608, shelf: 0.3344, front: 0.2352, hinge: { x: 0.2264, y: 0.6384, z: -0.16 } };
const WELD_CART_MARKS = {
  gunSocket: [-0.128, 0.66, 0.26], workSocket: [0.128, 0.66, 0.26], gasInlet: [0.176, 0.86, -0.744], bottle: [0.06, 0.112, -0.888],
  spool: [0.1312, 0.672, -0.5], hoodHook: [-0.2944, 0.9, 0.1], gunHook: [-0.2944, 0.84, -0.12], regulatorHook: [0.224, 1.176, -1.0352],
  clampRest: [0.096, 0.2144, 0.12], glovesRest: [0, 0.95, 0], knobs: [-0.0888, 0.84, 0.27]
};
function weldCartBuild() {
      const cart = new THREE.Group();
      Object.entries(WELD_CART_MARKS).forEach(([name, p]) => { const o = new THREE.Object3D(); o.name = name; o.position.set(...p); cart.add(o); });
      cart.userData.knobs = [];
      let rec = null;
      const model = () => {
        const m = woodGlbClone(rec.scene);
        m.scale.setScalar(1.6);
        cart.userData.stand.forEach(o => cart.remove(o));
        cart.add(m);
        cart.userData.stand = [];
        cart.userData.glb = m;
        const was = cart.userData.door, d = cart.userData.door = m.getObjectByName('door');
        cart.userData.knobs = [m.getObjectByName('knob_0'), m.getObjectByName('knob_1')];
        d.rotation.y = was ? was.rotation.y : 0;
        if (weldStudio && weldStudio.cart === cart) { weldStudio.door = d; weldStudio.knobs = cart.userData.knobs; }
      };
      // (until the model is in, or if it does not load: plain boxes of its size)
      const C = WELD_CART, paint = color => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2 });
      const box = (w, h, d, x, y, z, color) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paint(color)); o.position.set(x, y, z); return o; };
      const door = new THREE.Group();
      door.position.set(C.hinge.x, C.hinge.y, C.hinge.z);
      door.add(box(0.01, 0.52, 0.52, 0.005, 0, -0.26, 0x1a408c));
      cart.userData.door = door;
      cart.userData.stand = [door, box(C.w, C.h, C.d, 0, C.shelf + C.h / 2, C.front - C.d / 2, 0x1a408c), box(0.48, 0.03, C.d + 0.06, 0, C.shelf - 0.015, C.front - C.d / 2, 0x1a1c1f),
        box(0.48, 0.02, 0.32, 0, 0.1, -0.88, 0x1a1c1f), ...[-0.184, 0.184].map(x => box(0.035, 1.15, 0.035, x, 0.67, -1.0352, 0x1a1c1f))];
      cart.userData.stand.forEach(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } cart.add(o); });
      // (after the bundle has run: woodGlb is js/woodshop.js, later in it)
      if (typeof document !== 'undefined') setTimeout(() => { rec = typeof woodGlb === 'function' ? woodGlb('weld-cart.glb') : null; if (rec) rec.promise.then(sc => { if (sc) model(); }); }, 0);
      return cart;
    }

// Concrete with trowel marks, stains, and burn marks where hot slag and spatter land around the table
function scorchedConcreteTexture() {
      const size = 512, c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const rng = makeRng('kelo1-shop-floor');
      ctx.fillStyle = '#9a968f';
      ctx.fillRect(0, 0, size, size);
      const blot = (x, y, r, rgba) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      };
      for (let i = 0; i < 70; i++) blot(rng() * size, rng() * size, 20 + rng() * 70, `rgba(${rng() < 0.5 ? '70,66,60' : '190,186,178'},0.12)`);
      for (let i = 0; i < 9000; i++) { const g = 110 + Math.floor(rng() * 90); ctx.fillStyle = `rgba(${g},${g},${g - 4},0.35)`; ctx.fillRect(rng() * size, rng() * size, 1.2, 1.2); }
      // Saw-cut control joints
      ctx.fillStyle = 'rgba(60,58,55,0.8)';
      ctx.fillRect(0, size * 0.5, size, 2);
      ctx.fillRect(size * 0.5, 0, 2, size);
      // Scorch: a dark halo under the table, spatter specks and a few oil stains
      const cx = size * 0.52, cy = size * 0.52;
      blot(cx, cy, size * 0.34, 'rgba(30,24,20,0.55)');
      blot(cx, cy, size * 0.18, 'rgba(20,16,14,0.5)');
      for (let i = 0; i < 1400; i++) {
        const a = rng() * Math.PI * 2, d = Math.pow(rng(), 0.6) * size * 0.4;
        ctx.fillStyle = rng() < 0.15 ? 'rgba(150,90,40,0.7)' : 'rgba(25,20,18,0.75)';
        ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 1 + rng() * 2, 1 + rng() * 2);
      }
      blot(size * 0.85, size * 0.3, 40, 'rgba(35,32,30,0.45)');
      blot(size * 0.2, size * 0.78, 30, 'rgba(35,32,30,0.35)');
      return new THREE.CanvasTexture(c);
    }

// A pegboard: brown hardboard with a grid of holes and painted tool outlines
function pegboardTexture() {
      const w = 256, h = 128, c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#8d6e4f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#3d2c1e';
      for (let y = 6; y < h; y += 9) for (let x = 6; x < w; x += 9) { ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill(); }
      return new THREE.CanvasTexture(c);
    }

function buildWeldingStudio3D() {
      const inWorkshop = typeof WORKSHOP_PAD_Y === 'number' && typeof WS_F1 === 'number';
      const gy = inWorkshop ? (WORKSHOP_PAD_Y + WS_F1) : getAnalyticalGroundHeight(WELD_STUDIO.x, WELD_STUDIO.z);
      const g = new THREE.Group();
      g.position.set(WELD_STUDIO.x, gy, WELD_STUDIO.z);
      // (it stands in the Workshop's north wing: not valley scenery for wsClearSceneryInside to clear away)
      if (inWorkshop) g.userData.isWorkshop = true;
      const finish = (m, k, o) => { if (typeof finishMaterial === 'function') finishMaterial(m, k, o); return m; };
      const std = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
      const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.castShadow = true;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const box = (w, h, d, mat, x, y, z, rx, ry, rz, parent) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz, parent);
      const cyl = (rt, rb, h, mat, x, y, z, seg = 10, rx, ry, rz, parent) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, rx, ry, rz, parent);
      // A cable or hose drooping through the given points
      const hose = (pts, r, mat) => {
        const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
        const m = add(new THREE.TubeGeometry(curve, 24, r, 5, false), mat, 0, 0, 0);
        m.castShadow = false;
        return m;
      };

      // Materials
      const steel = finish(std(0x5d6166, 0.4, 0.8), 'steel');
      const blackSteel = finish(std(0x2b2d30, 0.55, 0.7), 'iron');
      const darkPaint = finish(std(0x30353b, 0.5, 0.3), 'painted');
      const welderBlue = finish(std(0x1f4f8f, 0.45, 0.3), 'painted');
      const red = finish(std(0xb3261e, 0.4, 0.3), 'painted');
      const yellow = finish(std(0xd9a21b, 0.45, 0.3), 'painted');
      const rubber = std(0x151515, 0.85);
      const copperRed = std(0x7a1f17, 0.6);
      const leather = std(0x9b7448, 0.9);
      const cladding = finish(std(0x8f949a, 0.45, 0.6), 'metalroof');
      const frame = finish(std(0x4a4f55, 0.5, 0.6), 'iron');
      const floorMat = new THREE.MeshStandardMaterial({ map: scorchedConcreteTexture(), roughness: 0.92 });
      floorMat.map.anisotropy = 4;

      // --- Interior welding bay safety mat + articulated overhead fume extractor hood & flex duct
      const matSlab = add(new THREE.BoxGeometry(3.3, 0.025, 2.1), floorMat, 0.25, 0.012, 0.0);
      matSlab.castShadow = false;
      // Overhead fume extractor hood & articulated ducting above the welding table
      const hoodMat = finish(std(0x334155, 0.4, 0.6), 'steel');
      const hoodCone = add(new THREE.CylinderGeometry(0.18, 0.46, 0.32, 4), hoodMat, 0, 2.15, 0, 0, Math.PI / 4, 0);
      hoodCone.castShadow = false;
      hose([[0, 2.31, 0], [0, 2.75, -0.35], [0, 3.05, -0.95]], 0.11, blackSteel);
      const hoodLight = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 1.1 }));
      hoodLight.rotation.x = Math.PI / 2;
      hoodLight.position.set(0, 1.98, 0);
      g.add(hoodLight);
      // Anti-fatigue rubber mat where Kelo stands to weld
      box(1.4, 0.02, 0.6, rubber, 0, 0.01, 1.15).castShadow = false;

      // --- The welding table: 12 mm perforated steel fixture top on square-tube legs, with ground clamp & shelf
      // (its top T = WELD_TABLE_TOP.y, 0.9 m: a real fabrication table, 34-36 in; everything on it goes by T)
      const T = typeof WELD_TABLE_TOP !== 'undefined' ? WELD_TABLE_TOP.y : 1.44;
      box(2.4, 0.05, 1.4, steel, 0, T - 0.025, 0);
      const holeMat = std(0x111827, 0.9);
      for (let gx = -1.0; gx <= 1.01; gx += 0.25) for (let gz = -0.5; gz <= 0.51; gz += 0.25) {
        add(new THREE.CircleGeometry(0.016, 8), holeMat, gx, T + 0.002, gz, -Math.PI / 2, 0, 0).castShadow = false;
      }
      // Brass ground clamp clipped to the table + braided copper lead to the welder
      const brassClamp = std(0xd97706, 0.3, 0.88);
      box(0.1, 0.04, 0.14, brassClamp, 1.15, T - 0.01, -0.35);
      hose([[1.18, T - 0.01, -0.35], [1.4, T - 0.37, -0.15], [1.65, 0.4, 0.2]], 0.014, brassClamp);
      [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]].forEach(([x, z]) => box(0.08, T - 0.05, 0.08, blackSteel, x, (T - 0.05) / 2, z));
      box(2.2, 0.04, 1.2, blackSteel, 0, 0.25, 0);
      box(2.3, 0.06, 0.06, blackSteel, 0, T - 0.12, 0.62);
      box(2.3, 0.06, 0.06, blackSteel, 0, T - 0.12, -0.62);
      // Two C-clamps gripping the front edge
      [-0.6, 0.35].forEach(x => {
        const clamp = new THREE.Group();
        add(new THREE.TorusGeometry(0.075, 0.016, 6, 12, Math.PI * 1.3), blackSteel, 0, 0, 0, 0, Math.PI / 2, -0.4, clamp);
        cyl(0.008, 0.008, 0.18, steel, 0, -0.06, 0.0, 6, 0, 0, 0, clamp);
        box(0.02, 0.02, 0.12, red, 0, -0.15, 0, 0, 0, 0, clamp);
        clamp.position.set(x, T - 0.03, 0.7);
        g.add(clamp);
      });
      // A bench vise bolted to the front-right corner
      const vise = new THREE.Group();
      box(0.24, 0.1, 0.22, welderBlue, 0, 0.05, 0, 0, 0, 0, vise);
      box(0.22, 0.12, 0.06, welderBlue, 0, 0.16, -0.06, 0, 0, 0, vise);
      box(0.22, 0.12, 0.06, welderBlue, 0, 0.16, 0.08, 0, 0, 0, vise);
      cyl(0.012, 0.012, 0.3, steel, 0, 0.14, 0.2, 6, Math.PI / 2, 0, 0, vise);
      cyl(0.01, 0.01, 0.22, steel, 0, 0.14, 0.34, 6, 0, 0, Math.PI / 2, vise);
      vise.position.set(0.98, T, 0.5);
      g.add(vise);
      // An angle grinder and a chipping hammer lying on the table
      cyl(0.035, 0.035, 0.22, yellow, -0.85, T + 0.035, -0.35, 8, 0, 0, Math.PI / 2);
      cyl(0.06, 0.06, 0.012, std(0x6b6b6b, 0.8), -0.98, T + 0.02, -0.35, 12);
      cyl(0.012, 0.012, 0.28, std(0x6e4b2a, 0.8), 0.6, T + 0.015, -0.4, 6, 0, 0.6, Math.PI / 2);
      box(0.12, 0.03, 0.03, blackSteel, 0.68, T + 0.015, -0.52, 0, 0.6, 0);

      // --- The MIG/TIG welder on its cart, front facing the open shop: a real-size Blender model (weldCartBuild). The hoses,
      // cables, regulator, gas cylinder, wire spool, hood and gloves are put in place by js/welding.js as he sets up;
      // the empty marks are where each one connects.
      const cart = weldCartBuild(), door = cart.userData.door, knobs = cart.userData.knobs;
      cart.position.set(WELD_CART_AT.x, 0, WELD_CART_AT.z);
      g.add(cart);

      // --- Spare gas cylinders chained to the back wall (shown when he has a spare one)
      const spareBottles = [-1.55, -1.25].map(x => {
        const b = new THREE.Group();
        const paint = finish(std(0x5c6b73, 0.45, 0.4), 'painted');
        cyl(0.115, 0.115, 1.35, paint, 0, 0.72, 0, 12, 0, 0, 0, b);
        cyl(0.07, 0.11, 0.12, finish(std(0x2e6b3a, 0.45, 0.4), 'painted'), 0, 1.45, 0, 12, 0, 0, 0, b);
        cyl(0.025, 0.03, 0.12, std(0xb08d3c, 0.35, 0.9), 0, 1.56, 0, 8, 0, 0, 0, b);
        add(new THREE.TorusGeometry(0.125, 0.01, 4, 16), blackSteel, 0, 1.1, 0, Math.PI / 2, 0, 0, b);
        b.position.set(x, 0, -1.88);
        b.visible = false;
        g.add(b);
        return b;
      });

      // --- Pegboard with tools (his hood and gloves live on the welder cart once he has them)
      const peg = new THREE.MeshStandardMaterial({ map: pegboardTexture(), roughness: 0.85 });
      box(1.6, 0.9, 0.025, peg, 0.25, 1.75, -2.06);
      [[-0.35, 1.9, 0.26], [-0.15, 1.88, 0.3], [0.05, 1.92, 0.22]].forEach(([x, y, l]) => box(0.03, l, 0.015, steel, x, y, -2.03));
      [[0.3, 1.95], [0.45, 1.95]].forEach(([x, y]) => { cyl(0.012, 0.012, 0.25, std(0x6e4b2a, 0.8), x, y - 0.05, -2.03, 6); box(0.1, 0.035, 0.03, blackSteel, x, y + 0.08, -2.03); });
      cyl(0.04, 0.04, 0.2, yellow, 0.75, 1.6, -2.0, 8, 0, 0, Math.PI / 2);   // a second angle grinder
      // A chipping hammer and wire brush hanging low, for cleaning slag and spatter off a weld
      box(0.04, 0.2, 0.02, std(0x6e4b2a, 0.8), -0.55, 1.5, -2.02);
      box(0.12, 0.04, 0.03, std(0x8a8a86, 0.5, 0.6), -0.55, 1.62, -2.02);

      // --- Bench grinder on a pedestal, front-left
      cyl(0.05, 0.12, 0.8, darkPaint, -1.45, 0.42, 0.6, 10);
      cyl(0.08, 0.08, 0.24, std(0x7a8288, 0.5, 0.5), -1.45, 0.92, 0.6, 12, 0, 0, Math.PI / 2);
      cyl(0.015, 0.015, 0.4, steel, -1.45, 0.92, 0.6, 10, 0, 0, Math.PI / 2);   // (the shaft its wheels are on)
      [-0.17, 0.17].forEach(dx => cyl(0.09, 0.09, 0.03, std(0x8a8a86, 0.95), -1.45 + dx, 0.92, 0.6, 14, 0, 0, Math.PI / 2));

      // --- Fume extractor: a wall bracket, two arm sections with joints, and a hood over the table
      const arm = new THREE.Group();
      box(0.12, 0.2, 0.12, std(0xd8d4c8, 0.6), 0, 0, 0, 0, 0, 0, arm);
      cyl(0.06, 0.06, 1.0, std(0xd8d4c8, 0.6), 0, 0.05, 0.5, 10, Math.PI / 2 - 0.25, 0, 0, arm);
      add(new THREE.SphereGeometry(0.075, 8, 6), blackSteel, 0, -0.07, 1.0, 0, 0, 0, arm);
      cyl(0.055, 0.055, 0.7, std(0xd8d4c8, 0.6), 0, -0.3, 1.15, 10, 0.5, 0, 0, arm);
      add(new THREE.ConeGeometry(0.2, 0.22, 14, 1, true), std(0xc9c4b6, 0.55, 0.2), 0, -0.68, 1.3, 0, 0, 0, arm).material.side = THREE.DoubleSide;
      arm.position.set(-0.3, 2.45, -2.0);
      g.add(arm);

      // --- Steel stock: a cantilever rack on the left wall with bars and tube, and an offcut bin
      [-1.7, -0.6].forEach(z => {
        box(0.08, 1.9, 0.08, frame, -1.8, 0.95, z);
        [0.5, 1.1, 1.7].forEach(y => box(0.35, 0.04, 0.05, frame, -1.65, y, z));
      });
      [[0.53, 0.0], [0.53, 0.05], [1.13, 0.0], [1.13, 0.06], [1.73, 0.02]].forEach(([y, dx], i) => {
        const geo = i % 2 ? new THREE.CylinderGeometry(0.025, 0.025, 1.9, 8) : new THREE.BoxGeometry(0.05, 1.9, 0.05);
        add(geo, i < 2 ? std(0x6b4a3a, 0.8, 0.6) : steel, -1.6 + dx, y + 0.03, -1.15, Math.PI / 2, 0, 0);
      });
      box(0.5, 0.35, 0.4, darkPaint, -1.5, 0.2, -0.15);
      [[0.02, 0.1, 0.4], [0.06, -0.08, 0.3], [-0.08, 0.02, 0.45]].forEach(([dx, dz, l], i) => box(0.04, l, 0.04, steel, -1.5 + dx, 0.45, -0.15 + dz, 0.2 * (i - 1), 0, 0.3 * (i - 1)));

      // --- Fire extinguisher by the open side
      cyl(0.08, 0.08, 0.5, red, -1.72, 0.3, 1.5, 12);
      cyl(0.03, 0.03, 0.08, blackSteel, -1.72, 0.59, 1.5, 8);
      hose([[-1.69, 0.6, 1.5], [-1.64, 0.45, 1.57], [-1.64, 0.2, 1.58]], 0.01, rubber);

      // The old sign keeps its name
      const sign = makeSignMesh('WELDING STUDIO', { bg: '#0f172a', fg: '#38bdf8', width: 2.2, height: 0.4 });
      sign.position.set(0.5, 2.7, 0.08);
      g.add(sign);

      // --- Warm shop lights: two hanging fixtures, and a lamp that matters most at dusk and night
      const glow = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 0.6 });
      [-0.4, 1.4].forEach(x => {
        cyl(0.005, 0.005, 3.0, blackSteel, x, 4.05, -1.0, 4);   // (from the wing's roof)
        box(0.9, 0.06, 0.14, darkPaint, x, 2.53, -1.0);
        box(0.85, 0.02, 0.1, glow, x, 2.5, -1.0).castShadow = false;
      });
      const shopLight = new THREE.PointLight(0xffc98a, 0, 8, 2);
      shopLight.position.set(0.5, 2.35, -0.9);
      g.add(shopLight);

      // The arc: a blue-white flare at the torch that only shows while he welds
      const flareCanvas = document.createElement('canvas');
      flareCanvas.width = flareCanvas.height = 64;
      const fctx = flareCanvas.getContext('2d');
      const fg = fctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      fg.addColorStop(0, 'rgba(255,255,255,1)');
      fg.addColorStop(0.15, 'rgba(200,230,255,0.9)');
      fg.addColorStop(0.5, 'rgba(110,170,255,0.25)');
      fg.addColorStop(1, 'rgba(80,140,255,0)');
      fctx.fillStyle = fg;
      fctx.fillRect(0, 0, 64, 64);
      const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(flareCanvas), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
      flare.position.set(0, 1.02, 0.2);
      flare.scale.setScalar(0.5);
      flare.visible = false;
      g.add(flare);

      scene.add(g);
      weldStudio = { group: g, shopLight, glow, flare, cart, door, knobs, spareBottles, gy };
      // His hoses, cables, regulator, hood and the arc itself (js/welding.js), and the work bench next door (js/workbench.js)
      if (typeof buildWeldingRig3D === 'function') buildWeldingRig3D();
      if (typeof buildWorkBench3D === 'function') buildWorkBench3D();
      // Walls, the rack, the cart and the grinder are solid when outdoors; inside the Workshop wsObstacles handles them
      if (!inWorkshop) {
        const w = (x, z, r) => worldObstacles.push({ x: WELD_STUDIO.x + x, z: WELD_STUDIO.z + z, r });
        const X = WELD_STUDIO.x, Z = WELD_STUDIO.z;
        const legacy = [];
        for (let x = -1.6; x <= 2.7; x += 0.6) legacy.push({ x: X + x, z: Z - 2.15, r: 0.35 });
        [-1.6, -1.0, -0.4].forEach(z => legacy.push({ x: X - 1.88, z: Z + z, r: 0.35 }));
        const walls = [...obstacleWall(X - 1.95, Z - 2.12, X + 2.95, Z - 2.12, 0.3), ...obstacleWall(X - 1.88, Z - 2.12, X - 1.88, Z + 0.06, 0.3)];
        walls.forEach((o, i) => { o.legacy = i ? [] : legacy; });
        addObstacle(walls, { x: X + 2.88, z: Z, r: 0.12, legacy: [] }, { x: X + 2.88, z: Z - 2.12, r: 0.12, legacy: [] });
        w(-1.6, -1.2, 0.4); w(-1.5, -0.15, 0.35); w(-1.45, 0.6, 0.25); w(1.65, 0.3, 0.45); w(1.65, -0.35, 0.4); w(-1.72, 1.5, 0.15);
      }
      return g;
    }

// Every frame: the shop lights follow the daylight; the arc flare flickers while the arc light is on.
// This runs after his pose is final for the frame, so the welding rig (js/welding.js) updates here too.
function updateWeldingStudio(t) {
      if (!weldStudio) return;
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      weldStudio.shopLight.intensity = (0.4 + 1.6 * dark) * KELO_LIGHTING.lamps.weldShop;
      weldStudio.glow.emissiveIntensity = 0.4 + 1.4 * dark;
      if (typeof updateWeldingRigAfterPose === 'function' && updateWeldingRigAfterPose(t)) return; // the rig drives the flare itself
      const arcOn = typeof forgeArcLight !== 'undefined' && forgeArcLight && forgeArcLight.intensity > 0;
      weldStudio.flare.visible = arcOn;
      if (arcOn) {
        const s = 0.35 + Math.random() * 0.45;
        weldStudio.flare.scale.set(s, s, 1);
        weldStudio.flare.material.opacity = 0.7 + Math.random() * 0.3;
      }
    }
