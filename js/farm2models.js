// Kelo-bot-1 — js/farm2models.js
// Loaded after farmlife.js. Original models (made here in code) for stage 2 of the farm: the packing shed,
// hay shed, chicken coop, milk house, barn stalls and pump house (staged like stage 1's buildings), the
// compact tractor, the hay, vegetable and orchard implements, the vegetable and hay clumps, the orchard
// trees (instanced: trunks, canopies, blossom, fruit), the animals (instanced bodies and heads, so a cow
// can lower her head to graze), bales, swaths and windrows, and the pasture fence. Repeated things are
// InstancedMesh, one draw call per kind; js/farm2.js decides what is shown at each graphics level.

// --- Little geometry helpers (vertex-coloured parts merged into one geometry) -------------------------------
function farm2Part(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); if (rz) geo.rotateZ(rz);
      geo.translate(x, y, z);
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.computeVertexNormals();
      const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return g;
    }
function farm2Ellipsoid(rx, ry, rz, hex, x, y, z, seg = 8) { const g = new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)); g.scale(rx, ry, rz); return farm2Part(g, hex, x, y, z); }
function farm2BoxG(w, h, d, hex, x, y, z, rx, ry, rz) { return farm2Part(new THREE.BoxGeometry(w, h, d), hex, x, y, z, rx, ry, rz); }
function farm2CylG(rt, rb, h, seg, hex, x, y, z, rx, ry, rz) { return farm2Part(new THREE.CylinderGeometry(rt, rb, h, seg), hex, x, y, z, rx, ry, rz); }
let farm2VCMat = null;
function farm2VertexMat() {
      if (!farm2VCMat) farm2VCMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 });
      return farm2VCMat;
    }
// Instanced meshes that carry a colour per instance get their own material: three.js r128 builds the shader
// per material, and one compiled first for an uncoloured mesh would ignore the instance colours
let farm2TintMatCache = null;
function farm2TintMat() {
      if (!farm2TintMatCache) farm2TintMatCache = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.02 });
      return farm2TintMatCache;
    }
function farm2Instanced(geo, max, name, mat = null) {
      const im = new THREE.InstancedMesh(geo, mat || farm2VertexMat(), Math.max(1, max));
      im.name = name; im.count = 0; im.castShadow = false; im.receiveShadow = true;
      // (every mesh on the tint material has its colour buffer from the start, so they all share one shader)
      if (mat && mat === farm2TintMatCache) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, max) * 3).fill(1), 3);
      if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(im);
      return im;
    }
// Bounds for an instanced mesh from the points it holds (the frustum patch in js/farm.js reads them)
function farm2Bounds(im, pts, pad = 4) {
      const box = new THREE.Box3();
      pts.forEach(p => box.expandByPoint(p));
      box.expandByScalar(pad);
      im.boundingSphere = box.isEmpty() ? null : box.getBoundingSphere(new THREE.Sphere());
    }

// --- Buildings (staged: frame, walls, roof, fit; door side south, +z) ----------------------------------------
function farm2BuildingModel(key) {
      const U = FARM_U, B = FARM_BUILDINGS[key], g = new THREE.Group();
      const W = B.w * U, D = B.d * U, fy = 0.25;
      const stages = { frame: [], walls: [], roof: [], fit: [] };
      const put = (stage, m) => { stages[stage].push(m); g.add(m); return m; };
      const wood = farmMat(0xb08a5a, { roughness: 0.8 }), steel = farmMat(FARM_PAINT.galv, { metalness: 0.55, roughness: 0.4 }), dark = farmMat(FARM_PAINT.dark, { roughness: 0.7 });
      const white = farmMat(FARM_PAINT.white, { roughness: 0.55 }), stainless = farmMat(0xc9d0d4, { metalness: 0.8, roughness: 0.25 });
      // a simple gable building: posts, walls (with a door gap on the south), a roof of two slopes
      const gable = (H, wallMat, roofMat, pitch = 0.32, doorW = 2.4) => {
        for (let x = -W / 2; x <= W / 2 + 0.01; x += 2 * U) [-D / 2, D / 2].forEach(z => put('frame', fBox(0.16 * U, H, 0.16 * U, wood, x, fy + H / 2, z)));
        put('frame', fBox(W, 0.18 * U, 0.18 * U, wood, 0, fy + H, D / 2)); put('frame', fBox(W, 0.18 * U, 0.18 * U, wood, 0, fy + H, -D / 2));
        put('walls', fBox(W, H, 0.1 * U, wallMat, 0, fy + H / 2, -D / 2));
        [-1, 1].forEach(s => put('walls', fBox(0.1 * U, H, D, wallMat, s * W / 2, fy + H / 2, 0)));
        const side = (W - doorW * U) / 2;
        [-1, 1].forEach(s => put('walls', fBox(side, H, 0.1 * U, wallMat, s * (doorW * U / 2 + side / 2), fy + H / 2, D / 2)));
        put('walls', fBox(doorW * U, H - 2.4 * U, 0.1 * U, wallMat, 0, fy + 2.4 * U + (H - 2.4 * U) / 2, D / 2));
        const half = D / 2 + 0.4 * U, slope = half / Math.cos(pitch);
        [-1, 1].forEach(s => {
          const r = put('roof', fBox(W + 0.6 * U, 0.12 * U, slope, roofMat, 0, fy + H + Math.tan(pitch) * half / 2, s * half / 2));
          r.rotation.x = s * pitch;
          if (key === 'packshed' || key === 'milkhouse') {
            r.userData.roof = true;
            if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(r);
          }
        });
        const tri = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, Math.tan(pitch) * D / 2)]);
        [-1, 1].forEach(s => { const gm = new THREE.Mesh(new THREE.ShapeGeometry(tri), farmMat(wallMat.color.getHex(), { roughness: 0.75, side: THREE.DoubleSide })); gm.rotation.y = Math.PI / 2; gm.position.set(s * W / 2, fy + H, 0); put('roof', gm); });
      };
      const K = typeof bldKit === 'function' ? bldKit() : null;
      const addBldGroup = (stage, buildFn) => {
        const bg = new THREE.Group();
        bg.position.set(0, fy, 0);
        buildFn(bg);
        put(stage, bg);
      };
      if (key === 'packshed') {
        gable(3.6 * U, farmMat(0x6d8a7a, { roughness: 0.6, metalness: 0.2 }), farmMat(0x3f4347, { roughness: 0.8 }));
        if (K) {
          addBldGroup('walls', bg => {
            bldBase(bg, W, D, 3.6 * U, { foundation: false, cornerMat: K.trim });
            bldEaves(bg, W, D, 3.6 * U, { overhang: 0.25, fascia: K.trim, gutters: false });
            const sf = bldFace(bg, 'front', W, D);
            bldWindow(sf, -3.1 * U, 1.8 * U, 1.4 * U, 1.0 * U, { frame: K.trim, glass: K.litGlass });
            bldWindow(sf, 3.1 * U, 1.8 * U, 1.4 * U, 1.0 * U, { frame: K.trim, glass: K.litGlass });
            bldLamp(sf, 0, 2.75 * U);
            [-1, 1].forEach(sd => bldBox(sf, 0.14, 2.4 * U, 0.14, K.darkMetal, sd * 1.25 * U, 1.2 * U, 0.08));
            bldBox(sf, 2.8 * U, 0.16, 0.16, K.darkMetal, 0, 2.45 * U, 0.09);
            const ef = bldFace(bg, 'right', W, D);
            bldWindow(ef, -1.6 * U, 1.8 * U, 1.3 * U, 1.0 * U, { frame: K.trim, glass: K.litGlass });
            bldWindow(ef, 1.6 * U, 1.8 * U, 1.3 * U, 1.0 * U, { frame: K.trim, glass: K.litGlass });
            const wf = bldFace(bg, 'left', W, D);
            bldWindow(wf, 1.8 * U, 1.8 * U, 1.3 * U, 1.0 * U, { frame: K.trim, glass: K.litGlass });
          });
        }
        const crateBrown = farmMat(0xa8794a, { roughness: 0.9 }), crateGreen = farmMat(0x3f7a44, { roughness: 0.75 });
        const blueMotor = farmMat(0x2563eb, { roughness: 0.45, metalness: 0.4 }), copper = farmMat(0xb87333, { roughness: 0.35, metalness: 0.85 });
        const screenMat = farmMat(0x0f172a, { roughness: 0.3, emissive: 0x38bdf8, emissiveIntensity: 0.65 });
        const produceRed = farmMat(0xc0392b, { roughness: 0.7 }), produceOrange = farmMat(0xe67e22, { roughness: 0.7 });
        // Trench floor drain
        put('fit', fBox(0.35 * U, 0.03 * U, 6.0 * U, dark, 0.3 * U, fy + 0.02 * U, 0));
        // Walk-in cooler box with insulated corner trim, cold room door & condensing unit
        const cx = -W / 2 + 1.7 * U, cz = -D / 2 + 2.2 * U;
        put('fit', fBox(3 * U, 2.6 * U, 4 * U, white, cx, fy + 1.3 * U, cz));
        put('fit', fBox(3.08 * U, 0.1 * U, 4.08 * U, steel, cx, fy + 2.62 * U, cz));
        // Cold room door on east (+x) face of cooler
        const cdx = cx + 1.52 * U, cdz = cz + 0.4 * U;
        put('fit', fBox(0.08 * U, 2.1 * U, 1.15 * U, stainless, cdx, fy + 1.05 * U, cdz));
        put('fit', fBox(0.1 * U, 2.18 * U, 0.08 * U, dark, cdx, fy + 1.09 * U, cdz - 0.6 * U));
        put('fit', fBox(0.1 * U, 2.18 * U, 0.08 * U, dark, cdx, fy + 1.09 * U, cdz + 0.6 * U));
        put('fit', fBox(0.12 * U, 0.08 * U, 1.28 * U, dark, cdx, fy + 2.14 * U, cdz));
        put('fit', fBox(0.08 * U, 0.32 * U, 0.12 * U, dark, cdx + 0.06 * U, fy + 1.05 * U, cdz + 0.42 * U)); // heavy latch
        if (K) put('fit', fBox(0.06 * U, 0.32 * U, 0.32 * U, K.litGlass, cdx + 0.03 * U, fy + 1.55 * U, cdz)); // frost-proof port window
        put('fit', fBox(0.06 * U, 0.22 * U, 0.34 * U, screenMat, cdx + 0.03 * U, fy + 1.65 * U, cdz - 0.85 * U)); // digital temp readout
        // Cooler condensing unit & copper refrigerant lines
        put('fit', fBox(0.7 * U, 0.48 * U, 0.55 * U, dark, cx, fy + 2.85 * U, -D / 2 + 0.5 * U));
        put('fit', fCyl(0.18 * U, 0.18 * U, 0.1 * U, 12, steel, cx, fy + 2.85 * U, -D / 2 + 0.8 * U, null, 'x'));
        put('fit', fRod([cx + 0.35 * U, fy + 2.85 * U, -D / 2 + 0.5 * U], [cx + 0.35 * U, fy + 2.6 * U, cz], 0.03 * U, copper));
        // Vegetable barrel washer on A-frame cradle with 2 hp drive motor & overhead spray bar
        const wx = 1.6 * U, wz = 0.6 * U;
        put('fit', fCyl(0.5 * U, 0.5 * U, 2.2 * U, 14, stainless, wx, fy + 1.0 * U, wz, null, 'z'));
        [-0.9, 0.9].forEach(dx => [-0.45, 0.45].forEach(dz => put('fit', fRod([wx + dx * U, fy, wz + dz * U], [wx + dx * U, fy + 0.85 * U, wz + dz * 0.6 * U], 0.04 * U, steel))));
        put('fit', fCyl(0.18 * U, 0.18 * U, 0.4 * U, 10, blueMotor, wx - 1.25 * U, fy + 1.0 * U, wz, null, 'z'));
        put('fit', fRod([wx - 1.1 * U, fy + 1.65 * U, wz], [wx + 1.1 * U, fy + 1.65 * U, wz], 0.03 * U, stainless));
        // Stainless triple sink & pre-rinse spray arm along east wall
        const sx = W / 2 - 0.85 * U, sz = 1.4 * U;
        put('fit', fBox(0.85 * U, 0.35 * U, 2.4 * U, stainless, sx, fy + 0.75 * U, sz));
        put('fit', fBox(0.08 * U, 0.35 * U, 2.4 * U, stainless, sx + 0.38 * U, fy + 1.05 * U, sz));
        [-1.05, 1.05].forEach(dz => [-0.35, 0.35].forEach(dx => put('fit', fCyl(0.03 * U, 0.03 * U, 0.6 * U, 8, stainless, sx + dx * U, fy + 0.3 * U, sz + dz * U))));
        put('fit', fRod([sx + 0.35 * U, fy + 0.95 * U, sz], [sx + 0.15 * U, fy + 1.55 * U, sz], 0.025 * U, stainless));
        // Grading / packing table + 4 m roller conveyor + bench scale
        const px = 1.2 * U, pz = -2.3 * U;
        put('fit', fBox(2.6 * U, 0.08 * U, 1.05 * U, stainless, px - 0.7 * U, fy + 0.9 * U, pz));
        put('fit', fBox(2.4 * U, 0.05 * U, 0.85 * U, steel, px - 0.7 * U, fy + 0.32 * U, pz));
        [-1.85, 0.45].forEach(dx => [-0.42, 0.42].forEach(dz => put('fit', fCyl(0.035 * U, 0.035 * U, 0.9 * U, 8, stainless, px + dx * U, fy + 0.45 * U, pz + dz * U))));
        // 4 m roller conveyor extending east from the grading table
        const rcx = px + 2.0 * U;
        [-0.38, 0.38].forEach(dz => put('fit', fBox(2.8 * U, 0.12 * U, 0.06 * U, steel, rcx, fy + 0.86 * U, pz + dz * U)));
        for (let rx = -1.2; rx <= 1.21; rx += 0.24) {
          put('fit', fCyl(0.035 * U, 0.035 * U, 0.7 * U, 8, stainless, rcx + rx * U, fy + 0.88 * U, pz, null, 'x'));
        }
        [rcx - 1.2 * U, rcx + 1.2 * U].forEach(lx => [-0.36, 0.36].forEach(dz => put('fit', fCyl(0.03 * U, 0.03 * U, 0.82 * U, 8, steel, lx, fy + 0.41 * U, pz + dz * U))));
        // Bench scale (60 kg, legal for trade) on the grading table
        const scx = px - 1.65 * U;
        put('fit', fBox(0.45 * U, 0.08 * U, 0.45 * U, stainless, scx, fy + 0.98 * U, pz));
        put('fit', fCyl(0.025 * U, 0.025 * U, 0.48 * U, 8, stainless, scx, fy + 1.22 * U, pz - 0.2 * U));
        put('fit', fBox(0.28 * U, 0.18 * U, 0.08 * U, screenMat, scx, fy + 1.48 * U, pz - 0.2 * U));
        // Stacked harvest crates & wooden pallet near cooler door + crates on table/conveyor
        put('fit', fBox(1.2 * U, 0.12 * U, 1.0 * U, crateBrown, -0.4 * U, fy + 0.06 * U, -D / 2 + 1.1 * U));
        [[-0.65, -D / 2 + 1.1, 0.12, crateBrown], [-0.15, -D / 2 + 1.1, 0.12, crateGreen], [-0.65, -D / 2 + 1.1, 0.44, crateGreen],
         [0.8, -2.3, 0.94, crateBrown], [1.6, -2.3, 0.94, crateGreen], [2.7, -2.3, 0.92, crateBrown]].forEach(([x, z, y, cm], ci) => {
          put('fit', fBox(0.55 * U, 0.3 * U, 0.4 * U, cm, x * U, fy + (y + 0.15) * U, z * U));
          put('fit', fBox(0.42 * U, 0.12 * U, 0.3 * U, ci % 2 ? produceRed : produceOrange, x * U, fy + (y + 0.28) * U, z * U));
        });
        // Interior overhead LED shop lights (glow warm at dusk)
        if (K) {
          [-1.5 * U, 2.0 * U].forEach(lx => {
            put('fit', fBox(1.8 * U, 0.06 * U, 0.26 * U, dark, lx, fy + 3.25 * U, 0));
            put('fit', fBox(1.65 * U, 0.04 * U, 0.18 * U, K.bulb, lx, fy + 3.21 * U, 0));
          });
        }
        put('fit', fBox(1.3 * U, 0.3 * U, 0.06 * U, farmMat(0x2e5d3a, { roughness: 0.6 }), 0, fy + 3.0 * U, D / 2 + 0.12 * U));
        if (typeof makeSignMesh === 'function') {
          const sign = makeSignMesh('PACKING SHED', { bg: '#2e5d3a', fg: '#f8fafc', width: 1.24 * U, height: 0.26 * U });
          sign.position.set(0, fy + 3.0 * U, D / 2 + 0.155 * U);
          sign.userData.sign = true;
          put('fit', sign);
        }
      } else if (key === 'hayshed') {
        // open-sided pole shed: poles, trusses, a single-slope steel roof; the bales are drawn by js/farm2.js
        const H = 5.2 * U;
        for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 5) [-D / 2, D / 2].forEach(z => put('frame', fBox(0.22 * U, H + (z < 0 ? 0.8 * U : 0), 0.22 * U, wood, x, fy + (H + (z < 0 ? 0.8 * U : 0)) / 2, z)));
        for (let x = -W / 2; x <= W / 2 + 0.01; x += W / 8) put('frame', fRod([x, fy + H, D / 2], [x, fy + H + 0.8 * U, -D / 2], 0.08 * U, wood));
        put('walls', fBox(W, 0.6 * U, 0.08 * U, wood, 0, fy + 0.3 * U, -D / 2));
        const r = put('roof', fBox(W + 0.8 * U, 0.1 * U, D + 1.2 * U, farmMat(0x5e6a72, { metalness: 0.4, roughness: 0.5 }), 0, fy + H + 0.45 * U, 0)); r.rotation.x = Math.atan2(0.8 * U, D);
      } else if (key === 'coop') {
        const H = 2.2 * U, red = farmMat(0xa8452f, { roughness: 0.75 });
        [-1, 1].forEach(s => put('frame', fBox(W, 0.25 * U, 0.2 * U, wood, 0, 0.12 * U, s * (D / 2 - 0.2 * U))));
        for (let x = -W / 2; x <= W / 2 + 0.01; x += 1.2 * U) [-D / 2, D / 2].forEach(z => put('frame', fBox(0.1 * U, H, 0.1 * U, wood, x, 0.25 * U + H / 2, z)));
        put('walls', fBox(W, H, 0.08 * U, red, 0, 0.25 * U + H / 2, -D / 2)); put('walls', fBox(W, H, 0.08 * U, red, 0, 0.25 * U + H / 2, D / 2));
        [-1, 1].forEach(s => put('walls', fBox(0.08 * U, H, D, red, s * W / 2, 0.25 * U + H / 2, 0)));
        put('walls', fBox(0.8 * U, 1.8 * U, 0.06 * U, white, -W / 4, 0.25 * U + 0.9 * U, D / 2 + 0.06 * U));
        put('walls', fBox(0.35 * U, 0.4 * U, 0.06 * U, dark, W / 2 - 0.6 * U, 0.45 * U, D / 2 + 0.06 * U));
        put('walls', fBox(0.9 * U, 0.6 * U, 0.05 * U, farmMat(0x8fb3c2, { roughness: 0.15 }), W / 4, 0.25 * U + 1.4 * U, D / 2 + 0.06 * U));
        // the nest-box bank sticking out of the west wall, lid hinged
        put('fit', fBox(0.6 * U, 0.7 * U, 2.4 * U, red, -W / 2 - 0.3 * U, 0.25 * U + 0.8 * U, 0));
        put('fit', fBox(0.75 * U, 0.06 * U, 2.5 * U, farmMat(0x3f4347, { roughness: 0.8 }), -W / 2 - 0.32 * U, 0.25 * U + 1.2 * U, 0));
        const r = put('roof', fBox(W + 0.6 * U, 0.08 * U, D + 0.8 * U, farmMat(0x5e6a72, { metalness: 0.4, roughness: 0.5 }), 0, 0.25 * U + H + 0.3 * U, 0)); r.rotation.x = -0.18;
        put('fit', fRod([W / 2 - 0.5 * U, 0.3, D / 2 + 0.1 * U], [W / 2 + 0.3 * U, 0.02, D / 2 + 1.0 * U], 0.12 * U, wood));
      } else if (key === 'milkhouse') {
        gable(3.4 * U, white, farmMat(0x3f4347, { roughness: 0.8 }), 0.35, 2.0);
        if (K) {
          addBldGroup('walls', bg => {
            bldBase(bg, W, D, 3.4 * U, { foundation: false, cornerMat: K.darkTrim });
            bldEaves(bg, W, D, 3.4 * U, { overhang: 0.25, fascia: K.darkTrim, gutters: false });
            const sf = bldFace(bg, 'front', W, D);
            bldWindow(sf, -2.4 * U, 1.7 * U, 1.2 * U, 0.95 * U, { frame: K.darkTrim, glass: K.litGlass });
            bldWindow(sf, 2.4 * U, 1.7 * U, 1.2 * U, 0.95 * U, { frame: K.darkTrim, glass: K.litGlass });
            bldLamp(sf, 0, 2.75 * U);
            [-1, 1].forEach(sd => bldBox(sf, 0.12, 2.4 * U, 0.12, K.darkTrim, sd * 1.06 * U, 1.2 * U, 0.07));
            bldBox(sf, 2.24 * U, 0.14, 0.14, K.darkTrim, 0, 2.45 * U, 0.08);
            const ef = bldFace(bg, 'right', W, D);
            bldWindow(ef, 0, 1.7 * U, 1.5 * U, 0.95 * U, { frame: K.darkTrim, glass: K.litGlass });
            const wf = bldFace(bg, 'left', W, D);
            bldWindow(wf, 0, 1.7 * U, 1.5 * U, 0.95 * U, { frame: K.darkTrim, glass: K.litGlass });
          });
        }
        const robotGrey = farmMat(0x9aa4ab, { metalness: 0.5, roughness: 0.35 }), robotOrange = farmMat(0xe25c2a, { roughness: 0.5 });
        const screenMat = farmMat(0x0f172a, { roughness: 0.3, emissive: 0x38bdf8, emissiveIntensity: 0.65 });
        const blueTank = farmMat(0x2b6cb0, { roughness: 0.4 });
        // Floor drain grate in center
        put('fit', fBox(0.5 * U, 0.03 * U, 0.5 * U, dark, 0, fy + 0.02 * U, 0.2 * U));
        // Voluntary milking robot: stall frame, ID arch, articulated arm & control cabinet
        const rx = -W / 2 + 1.8 * U, rz = 0.6 * U;
        put('fit', fBox(2.8 * U, 1.8 * U, 1.2 * U, robotGrey, rx, fy + 0.9 * U, rz));
        put('fit', fBox(0.9 * U, 0.5 * U, 0.6 * U, robotOrange, rx - 0.2 * U, fy + 0.5 * U, rz + 0.8 * U));
        put('fit', fRod([rx + 0.2 * U, fy + 0.55 * U, rz + 0.8 * U], [rx + 0.8 * U, fy + 0.72 * U, rz + 0.55 * U], 0.05 * U, stainless));
        put('fit', fBox(0.45 * U, 0.55 * U, 0.12 * U, screenMat, rx - 1.1 * U, fy + 1.35 * U, rz + 0.64 * U));
        // 1000 L cooled bulk milk tank: legs, manway, agitator motor, temp controller & chiller unit
        const tx = 1.2 * U, tz = -1.6 * U;
        const tank = put('fit', fCyl(0.8 * U, 0.8 * U, 2.4 * U, 18, stainless, tx, fy + 1.15 * U, tz, null, 'z'));
        tank.userData.tank = true;
        [-0.85, 0.85].forEach(dx => [-0.45, 0.45].forEach(dz => put('fit', fCyl(0.05 * U, 0.05 * U, 0.5 * U, 8, stainless, tx + dx * U, fy + 0.25 * U, tz + dz * U))));
        put('fit', fCyl(0.28 * U, 0.28 * U, 0.15 * U, 12, stainless, tx - 0.55 * U, fy + 2.0 * U, tz)); // manway lid
        put('fit', fCyl(0.16 * U, 0.16 * U, 0.35 * U, 10, blueTank, tx + 0.45 * U, fy + 2.1 * U, tz)); // agitator motor
        put('fit', fBox(0.32 * U, 0.4 * U, 0.16 * U, screenMat, tx - 1.25 * U, fy + 1.3 * U, tz + 0.35 * U)); // tank temp gauge
        put('fit', fBox(0.8 * U, 0.55 * U, 0.55 * U, dark, tx + 1.5 * U, fy + 0.3 * U, tz - 0.6 * U)); // chiller unit
        // Stainless milk & CIP piping connecting robot -> bulk tank -> pasteurizer -> bottle filler
        put('fit', fRod([rx + 0.6 * U, fy + 2.2 * U, rz], [tx - 0.8 * U, fy + 2.2 * U, tz], 0.04 * U, stainless));
        put('fit', fRod([tx - 0.8 * U, fy + 2.2 * U, tz], [tx - 0.8 * U, fy + 1.95 * U, tz], 0.04 * U, stainless));
        put('fit', fRod([tx + 0.8 * U, fy + 1.1 * U, tz], [2.4 * U, fy + 1.1 * U, 1.2 * U], 0.035 * U, stainless));
        // 100 L batch pasteurizer & bottle filler + milk bottle crate
        put('fit', fCyl(0.45 * U, 0.45 * U, 1.0 * U, 14, stainless, 2.4 * U, fy + 0.7 * U, 1.2 * U));
        put('fit', fCyl(0.12 * U, 0.12 * U, 0.28 * U, 10, blueTank, 2.4 * U, fy + 1.34 * U, 1.2 * U));
        put('fit', fBox(1.2 * U, 0.9 * U, 0.6 * U, stainless, 0.4 * U, fy + 0.45 * U, 2.5 * U));
        put('fit', fBox(0.8 * U, 0.12 * U, 0.22 * U, stainless, 0.4 * U, fy + 1.35 * U, 2.5 * U)); // filler manifold
        [-0.25, -0.08, 0.08, 0.25].forEach(dx => put('fit', fCyl(0.035 * U, 0.035 * U, 0.28 * U, 8, white, (0.4 + dx) * U, fy + 1.04 * U, 2.5 * U)));
        put('fit', fBox(0.45 * U, 0.28 * U, 0.35 * U, blueTank, 1.35 * U, fy + 0.14 * U, 2.5 * U)); // milk bottle crate
        // Stainless double wash sink & 180 L hot-water tank along the north wall
        const wsx = -0.8 * U, wsz = -D / 2 + 0.55 * U;
        put('fit', fBox(1.5 * U, 0.32 * U, 0.75 * U, stainless, wsx, fy + 0.76 * U, wsz));
        put('fit', fBox(1.5 * U, 0.3 * U, 0.06 * U, stainless, wsx, fy + 1.05 * U, wsz - 0.34 * U));
        [-0.65, 0.65].forEach(dx => [-0.28, 0.28].forEach(dz => put('fit', fCyl(0.03 * U, 0.03 * U, 0.6 * U, 8, stainless, wsx + dx * U, fy + 0.3 * U, wsz + dz * U))));
        put('fit', fCyl(0.35 * U, 0.35 * U, 1.45 * U, 14, white, -2.5 * U, fy + 0.73 * U, -D / 2 + 0.75 * U)); // 180 L hot-water tank
        put('fit', fRod([-2.5 * U, fy + 1.5 * U, -D / 2 + 0.75 * U], [wsx, fy + 1.3 * U, wsz - 0.2 * U], 0.03 * U, stainless));
        // Interior overhead dairy LED lights (glow warm at dusk)
        if (K) {
          [-1.3 * U, 1.3 * U].forEach(lx => {
            put('fit', fBox(1.5 * U, 0.06 * U, 0.24 * U, dark, lx, fy + 3.05 * U, 0));
            put('fit', fBox(1.35 * U, 0.04 * U, 0.16 * U, K.bulb, lx, fy + 3.01 * U, 0));
          });
        }
        put('fit', fBox(1.6 * U, 0.35 * U, 0.06 * U, farmMat(0x2b4f7a, { roughness: 0.6 }), 0, fy + 3.0 * U, D / 2 + 0.12 * U));
        if (typeof makeSignMesh === 'function') {
          const sign = makeSignMesh('MILK HOUSE', { bg: '#2b4f7a', fg: '#f8fafc', width: 1.54 * U, height: 0.31 * U });
          sign.position.set(0, fy + 3.0 * U, D / 2 + 0.155 * U);
          sign.userData.sign = true;
          put('fit', sign);
        }
      } else if (key === 'stalls') {
        // inside the barn: free-stall loops in two rows, rubber mats, a feed alley with headlocks, waterers
        const galv = farmMat(FARM_PAINT.galv, { metalness: 0.7, roughness: 0.3 }), mat = farmMat(0x1d1f22, { roughness: 0.95 });
        for (let i = 0; i < 6; i++) [-1, 1].forEach(s => {
          const z = -D / 2 + 2 * U + i * 2.2 * U, x = s * (W / 2 - 1.3 * U);
          put('frame', fRod([x - 1.1 * U, fy + 0.2 * U, z], [x - 1.1 * U, fy + 1.1 * U, z], 0.05 * U, galv));
          put('frame', fRod([x - 1.1 * U, fy + 1.1 * U, z], [x + 1.1 * U, fy + 1.1 * U, z], 0.05 * U, galv));
          put('walls', fBox(2.2 * U, 0.06 * U, 1.1 * U, mat, x, fy + 0.05 * U, z + 0.6 * U));
        });
        [-1, 1].forEach(s => put('roof', fBox(0.15 * U, 1.2 * U, D * 0.8, galv, s * 1.4 * U, fy + 0.6 * U, 0)));
        put('roof', fBox(2.4 * U, 0.12 * U, D * 0.8, farmMat(0xbfb9ab, { roughness: 0.9 }), 0, fy + 0.06 * U, 0));
        [-1, 1].forEach(s => put('fit', fBox(0.6 * U, 0.7 * U, 0.6 * U, galv, s * (W / 2 - 0.5 * U), fy + 0.35 * U, D / 2 - 1.5 * U)));
      } else if (key === 'well') {
        const H = 2.4 * U;
        gable(H, farmMat(0x8a6a48, { roughness: 0.8 }), farmMat(0x5e6a72, { metalness: 0.4, roughness: 0.5 }), 0.45, 1.0);
        put('fit', fCyl(0.35 * U, 0.35 * U, 1.1 * U, 12, farmMat(0x2f6fa5, { roughness: 0.4 }), 0.6 * U, fy + 0.55 * U, -0.6 * U));
        put('fit', fCyl(0.12 * U, 0.12 * U, 0.6 * U, 8, steel, -0.7 * U, fy + 0.3 * U, -0.5 * U));
      }
      g.userData.stages = stages;
      g.userData.key = key;
      return g;
    }
if (typeof farmBuildingModel === 'function') {
  const farm2OrigBuildingModel = farmBuildingModel;
  farmBuildingModel = function (key) { return FARM_BUILDINGS[key] && FARM_BUILDINGS[key].stage2 ? farm2BuildingModel(key) : farm2OrigBuildingModel(key); };
}

// --- The compact tractor (55 hp, front loader, open ROPS, 3-point hitch) ---------------------------------------
// assets/models/vehicles/compact.glb (tools/blender/vehicles/compact.py, js/vehicleglb.js) is drawn over it
function farm2CompactModel() {
      const U = FARM_U, b = new THREE.Group();
      const paint = farmMat(FARM_PAINT.body, { roughness: 0.32, metalness: 0.15 }), dark = farmMat(FARM_PAINT.dark, { roughness: 0.7 }), yellow = farmMat(FARM_PAINT.yellow, { roughness: 0.4 });
      const rr = 0.62 * U, fr = 0.42 * U, ax = -0.8 * U, fx = 1.0 * U;
      [-1, 1].forEach(s => { const w = fWheel(rr, 0.38 * U); w.position.set(ax, rr, s * 0.72 * U); b.add(w); });
      const fronts = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(fx, fr, s * 0.6 * U); p.add(fWheel(fr, 0.26 * U)); p.userData.steer = true; b.add(p); return p; });
      fBox(1.8 * U, 0.6 * U, 0.6 * U, paint, 0.55 * U, 1.0 * U, 0, b);
      fBox(0.3 * U, 0.5 * U, 0.58 * U, dark, 1.5 * U, 0.95 * U, 0, b);
      fBox(0.9 * U, 0.7 * U, 0.8 * U, paint, -0.75 * U, 0.95 * U, 0, b);
      [-1, 1].forEach(s => fBox(0.9 * U, 0.06 * U, 0.35 * U, paint, -0.8 * U, 1.35 * U, s * 0.55 * U, b));
      fBox(0.4 * U, 0.12 * U, 0.4 * U, dark, -0.7 * U, 1.09 * U, 0, b);
      fBox(0.08 * U, 0.4 * U, 0.4 * U, dark, -0.95 * U, 1.35 * U, 0, b);
      // the roll bar
      [-1, 1].forEach(s => fRod([-1.2 * U, 1.3 * U, s * 0.5 * U], [-1.2 * U, 2.55 * U, s * 0.5 * U], 0.05 * U, dark, b));
      fRod([-1.2 * U, 2.55 * U, -0.5 * U], [-1.2 * U, 2.55 * U, 0.5 * U], 0.05 * U, dark, b);
      const steer = new THREE.Mesh(new THREE.TorusGeometry(0.15 * U, 0.02 * U, 8, 16), dark); steer.rotation.set(-Math.PI / 2, -0.6, 0); steer.position.set(-0.35 * U, 1.65 * U, 0); steer.userData.steeringWheel = true; b.add(steer);   // (as the row-crop tractor's: the GLB's hangs on it)
      fCyl(0.04 * U, 0.04 * U, 0.7 * U, 8, dark, 0.4 * U, 1.6 * U, 0.2 * U, b);
      // the loader: two arms from the towers to a bucket ahead of the nose
      [-1, 1].forEach(s => { fBox(0.12 * U, 0.6 * U, 0.12 * U, yellow, 0.2 * U, 1.3 * U, s * 0.42 * U, b); fRod([0.2 * U, 1.55 * U, s * 0.45 * U], [1.9 * U, 0.6 * U, s * 0.45 * U], 0.06 * U, yellow, b); });
      fBox(0.5 * U, 0.4 * U, 1.3 * U, yellow, 2.1 * U, 0.4 * U, 0, b);
      // 3-point hitch lower arms, top link, and PTO stub with yellow safety shield
      const steel = farmMat(FARM_PAINT.steel, { metalness: 0.75, roughness: 0.35 });
      [-1, 1].forEach(s => fRod([-1.2 * U, 0.65 * U, s * 0.18 * U], [-1.6 * U, 0.5 * U, s * 0.3 * U], 0.04 * U, dark, b));
      fRod([-1.2 * U, 0.98 * U, 0], [-1.6 * U, 0.9 * U, 0], 0.032 * U, dark, b);
      fCyl(0.038 * U, 0.038 * U, 0.16 * U, 10, steel, -1.62 * U, 0.68 * U, 0, b, 'z');
      fCyl(0.085 * U, 0.1 * U, 0.12 * U, 10, yellow, -1.55 * U, 0.68 * U, 0, b, 'z');
      fBox(0.13 * U, 0.05 * U, 0.19 * U, yellow, -1.56 * U, 0.75 * U, 0, b);
      const hitch = new THREE.Object3D(); hitch.position.set(-1.65 * U, 0.5 * U, 0); b.add(hitch);
      const seat = { x: -0.7 * U, y: 1.15 * U - KELO_SIT_OFFSET, z: 0 };
      return miniature(farmJoin(b), { seat, hitch, fronts, boardX: 0.1 * U, farm: 'compact' });
    }
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift([/compact utility tractor|\b55 hp\b/i, () => farm2CompactModel()]);

// --- Stage 2 implements (+x toward the tractor, hitch at the origin) ----------------------------------------
function farm2ImplementModel(key) {
      const U = FARM_U, g = new THREE.Group(), I = FARM_IMPLEMENTS[key], parts = g.userData;
      const paint = farmMat(0xc0392b, { roughness: 0.4, metalness: 0.15 }), dark = farmMat(FARM_PAINT.dark, { roughness: 0.7 }), steel = farmMat(FARM_PAINT.steel, { metalness: 0.75, roughness: 0.35 });
      const green = farmMat(0x2f7a3a, { roughness: 0.4, metalness: 0.1 }), W = (I.widthM || 2) * U;
      const wheel = (r, w, x, z) => { const k = fWheel(r * U, w * U, false); k.position.set(x * U, r * U, z * U); g.add(k); return k; };
      if (key === 'tiller') {
        fBox(0.8 * U, 0.5 * U, W, paint, -0.6 * U, 0.45 * U, 0, g);
        const rotor = fCyl(0.22 * U, 0.22 * U, W * 0.95, 10, steel, -0.6 * U, 0.22 * U, 0, g, 'x'); rotor.userData.wheelRadius = 0.08;
        fBox(0.6 * U, 0.05 * U, W, dark, -1.1 * U, 0.3 * U, 0, g);
      } else if (key === 'planter') {
        fBox(0.3 * U, 0.2 * U, W, dark, -0.3 * U, 0.6 * U, 0, g);
        [-0.45, 0.45].forEach(z => { fBox(0.5 * U, 0.5 * U, 0.4 * U, green, -0.8 * U, 0.95 * U, z * U, g); wheel(0.25, 0.12, -1.25, z); fRod([-0.6 * U, 0.6 * U, z * U], [-0.6 * U, 0.05 * U, z * U], 0.03 * U, steel, g); });
        fCyl(0.2 * U, 0.2 * U, 0.3 * U, 10, dark, -0.5 * U, 1.0 * U, 0, g);
      } else if (key === 'cultivator') {
        fBox(0.25 * U, 0.2 * U, W, paint, -0.4 * U, 0.6 * U, 0, g);
        for (let i = 0; i < 8; i++) { const z = -W / 2 + (i + 0.5) * W / 8; fRod([-0.4 * U, 0.6 * U, z], [-0.75 * U, 0.04 * U, z], 0.025 * U, steel, g); }
        [-0.7, 0.7].forEach(z => wheel(0.2, 0.1, -0.2, z));
      } else if (key === 'digger') {
        fBox(1.6 * U, 0.15 * U, 1.0 * U, paint, -1.1 * U, 0.55 * U, 0, g);
        const chain = fBox(1.4 * U, 0.06 * U, 0.8 * U, steel, -1.1 * U, 0.35 * U, 0, g); chain.rotation.z = 0.25; parts.chain = chain;
        fBox(0.3 * U, 0.05 * U, 0.9 * U, steel, -0.25 * U, 0.08 * U, 0, g);
        [-0.6, 0.6].forEach(z => wheel(0.3, 0.15, -1.6, z));
      } else if (key === 'airblast') {
        fRod([0, 0.5 * U, 0], [-1.2 * U, 0.6 * U, 0], 0.05 * U, dark, g);
        fCyl(0.55 * U, 0.55 * U, 1.6 * U, 16, farmMat(0xe8e2d0, { roughness: 0.4 }), -2.0 * U, 0.85 * U, 0, g, 'z');
        fCyl(0.75 * U, 0.75 * U, 0.4 * U, 18, paint, -3.0 * U, 0.85 * U, 0, g, 'z');
        const fan = new THREE.Group(); fan.position.set(-3.25 * U, 0.85 * U, 0);
        for (let i = 0; i < 6; i++) { const blade = fBox(0.03 * U, 0.6 * U, 0.12 * U, dark, 0, 0.3 * U, 0, null); const hold = new THREE.Group(); hold.rotation.x = i / 6 * Math.PI * 2; hold.add(blade); fan.add(hold); }
        g.add(fan); farmJoin(fan); parts.blower = fan;
        [-0.65, 0.65].forEach(z => wheel(0.35, 0.18, -2.0, z));
        const mist = new THREE.Mesh(new THREE.SphereGeometry(1.4 * U, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8f4f8, transparent: true, opacity: 0.22, depthWrite: false }));
        mist.scale.set(0.5, 0.9, 1.6); mist.position.set(-3.6 * U, 1.2 * U, 0); mist.visible = false; g.add(mist); parts.mist = mist;
      } else if (key === 'mower') {
        fRod([0, 0.5 * U, 0], [-1.6 * U, 0.6 * U, 1.0 * U], 0.07 * U, paint, g);
        fBox(1.4 * U, 0.9 * U, W, paint, -2.2 * U, 0.6 * U, 1.0 * U, g);
        fBox(1.5 * U, 0.12 * U, W, dark, -1.6 * U, 0.08 * U, 1.0 * U, g);
        const rolls = fCyl(0.15 * U, 0.15 * U, W * 0.9, 10, dark, -2.4 * U, 0.3 * U, 1.0 * U, g, 'x'); rolls.userData.wheelRadius = 0.06;
        [-1, 1].forEach(s => wheel(0.35, 0.18, -2.6, 1.0 + s * (W / U / 2 + 0.2)));
      } else if (key === 'tedder') {
        fBox(0.2 * U, 0.2 * U, W, dark, -1.0 * U, 0.9 * U, 0, g);
        fRod([0, 0.5 * U, 0], [-1.0 * U, 0.9 * U, 0], 0.06 * U, dark, g);
        parts.spinners = [];
        for (let i = 0; i < 4; i++) {
          const z = -W / 2 + (i + 0.5) * W / 4, rotor = new THREE.Group(); rotor.position.set(-1.2 * U, 0.55 * U, z);
          for (let k = 0; k < 6; k++) { const arm = fBox(0.6 * U, 0.04 * U, 0.04 * U, paint, 0.3 * U, 0, 0, null); const h = new THREE.Group(); h.rotation.y = k / 6 * Math.PI * 2; h.add(arm); const tine = fBox(0.03 * U, 0.4 * U, 0.03 * U, steel, 0.6 * U, -0.2 * U, 0, null); h.add(tine); rotor.add(h); }
          rotor.rotation.x = 0.15; rotor.userData.spinY = i % 2 ? 1 : -1; g.add(rotor); farmJoin(rotor); parts.spinners.push(rotor);
          wheel(0.2, 0.08, -1.2, z / U);
        }
      } else if (key === 'rake') {
        fRod([0, 0.5 * U, 0], [-3.4 * U, 0.6 * U, 0], 0.07 * U, paint, g);
        [-1, 1].forEach(s => { fRod([-0.6 * U, 0.65 * U, 0], [-3.6 * U, 0.65 * U, s * W / 2], 0.06 * U, paint, g); for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4; const rw = new THREE.Group(); rw.position.set((-0.6 - 3.0 * t) * U, 0.6 * U, s * W / 2 * t); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6 * U, 0.03 * U, 4, 16), steel); rw.add(ring); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const tn = fBox(0.03 * U, 0.25 * U, 0.03 * U, steel, Math.cos(a) * 0.72 * U, Math.sin(a) * 0.72 * U, 0, null); tn.rotation.z = a - Math.PI / 2; rw.add(tn); } rw.rotation.y = s * 0.6; rw.userData.wheelRadius = 0.6 * U; g.add(rw); farmJoin(rw); } });
        wheel(0.3, 0.15, -3.6, 0);
      } else if (key === 'baler' || key === 'squarebaler') {
        const sq = key === 'squarebaler';
        fRod([0, 0.5 * U, 0], [-1.6 * U, 0.8 * U, sq ? 1.0 * U : 0], 0.07 * U, dark, g);
        const body = sq ? [3.4, 1.2, 0.7] : [1.9, 2.1, 2.2];
        fBox(body[0] * U, body[1] * U, body[2] * U, sq ? farmMat(0x2f7a3a, { roughness: 0.4 }) : paint, -(1.6 + body[0] / 2) * U, (0.45 + body[1] / 2) * U, sq ? 1.0 * U : 0, g);
        if (!sq) { const gate = fBox(0.15 * U, 1.9 * U, 2.0 * U, paint, -3.6 * U, 1.5 * U, 0, g); parts.gate = gate; }
        const pick = fCyl(0.22 * U, 0.22 * U, 1.9 * U, 12, dark, -1.4 * U, 0.3 * U, sq ? 0 : 0, g, 'x'); parts.reel = pick;
        [-1, 1].forEach(s => wheel(0.4, 0.22, sq ? -3.4 : -2.6, (sq ? 1.0 : 0) + s * 1.25));
      } else if (key === 'balewagon') {
        fRod([0, 0.5 * U, 0], [-1.4 * U, 0.8 * U, 0], 0.07 * U, dark, g);
        fBox(9 * U * 0.6, 0.15 * U, 2.4 * U, farmMat(0x8a6a48, { roughness: 0.85 }), -4.1 * U, 1.0 * U, 0, g);
        fBox(0.1 * U, 1.4 * U, 2.4 * U, farmMat(0x8a6a48, { roughness: 0.85 }), -1.4 * U, 1.7 * U, 0, g);
        [-2.2, -5.8].forEach(x => [-1, 1].forEach(s => wheel(0.4, 0.2, x, s * 1.0)));
        // the load: up to eight round bales on the deck (shown by js/farm2.js)
        const load = [];
        for (let i = 0; i < 8; i++) { const bale = fCyl(0.6 * U, 0.6 * U, 1.2 * U, 14, farmMat(0xc9b26a, { roughness: 0.95 }), -(2.0 + (i % 4) * 1.3) * U, 1.7 * U + Math.floor(i / 4) * 1.15 * U, (i % 2 ? 0.55 : -0.55) * U * 0, g, 'x'); bale.visible = false; load.push(bale); }
        parts.load = load;
      } else if (key === 'mixer') {
        fRod([0, 0.5 * U, 0], [-1.2 * U, 0.7 * U, 0], 0.07 * U, dark, g);
        fCyl(1.3 * U, 1.0 * U, 2.0 * U, 18, farmMat(0x2b6aa0, { roughness: 0.4, metalness: 0.2 }), -2.6 * U, 1.6 * U, 0, g);
        fBox(0.6 * U, 0.3 * U, 0.2 * U, steel, -2.6 * U, 0.9 * U, 1.15 * U, g);
        [-1, 1].forEach(s => wheel(0.45, 0.25, -2.6, s * 1.1));
        const auger = new THREE.Group(); auger.position.set(-2.6 * U, 1.4 * U, 0); auger.add(fBox(0.08 * U, 1.6 * U, 1.4 * U, steel, 0, 0, 0, null)); g.add(auger); parts.spinners = [auger]; auger.userData.spinY = 1;
      } else if (key === 'rollermill') {
        fBox(1.0 * U, 1.0 * U, 0.8 * U, farmMat(0x6d7f8a, { metalness: 0.4, roughness: 0.4 }), 0, 0.5 * U, 0, g);
        const hop = new THREE.Mesh(new THREE.CylinderGeometry(0.6 * U, 0.15 * U, 0.7 * U, 4), farmMat(FARM_PAINT.galv, { metalness: 0.6, roughness: 0.4 })); hop.position.set(0, 1.35 * U, 0); hop.rotation.y = Math.PI / 4; g.add(hop);
        fCyl(0.25 * U, 0.25 * U, 0.3 * U, 12, farmMat(0x2b6aa0, { roughness: 0.5 }), 0.65 * U, 0.6 * U, 0, g, 'z');
      }
      if (['tiller', 'planter', 'digger', 'airblast', 'mower', 'tedder', 'rake', 'baler', 'squarebaler', 'mixer', 'rollermill'].includes(key)) {
        const ptoY = 0.62 * U, yellow = farmMat(FARM_PAINT.yellow, { roughness: 0.45 });
        fRod([0.04 * U, ptoY, 0], [-0.42 * U, ptoY, 0], 0.03 * U, steel, g);
        fRod([-0.06 * U, ptoY, 0], [-0.34 * U, ptoY, 0], 0.052 * U, yellow, g);
        fCyl(0.075 * U, 0.052 * U, 0.12 * U, 10, yellow, -0.04 * U, ptoY, 0, g, 'z');
      }
      g.userData.key = key;
      // static parts joined per material (moving parts carry userData and stay separate)
      return farmJoin(g);
    }
if (typeof farmImplementModel === 'function') {
  const farm2OrigImplModel = farmImplementModel;
  farmImplementModel = function (key) { return FARM_IMPLEMENTS[key] && FARM_IMPLEMENTS[key].stage2 ? farm2ImplementModel(key) : farm2OrigImplModel(key); };
}
// An implement he asks for is that implement: the very machine that stands on his farm, as a miniature like the vehicles
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift(...Object.keys(FARM_IMPLEMENTS).map(k => [
  { whole: true, test: l => l === FARM_IMPLEMENTS[k].ask.toLowerCase() }, () => miniature(farmImplementModel(k), { farmImplement: k })]));


// --- Vegetable and hay clumps (one per square metre, as the grain crops) ------------------------------------
function farm2ClumpGeometry(crop, look) {
      const U = FARM_U, C = FARM_CROPS[crop], green = C.colour.green, parts = [];
      const leaves = (n, r, h, hex, tilt = 0.6, size = 0.12, spread = 0.3) => {
        for (let i = 0; i < n; i++) { const a = i * 2.39996, rr = spread * Math.sqrt((i + 0.5) / n) * U; const leaf = new THREE.CircleGeometry(size * U, 6); leaf.rotateX(-Math.PI / 2 + tilt); leaf.rotateY(a); leaf.translate(Math.cos(a) * rr, (h + (i % 3) * 0.05) * U, Math.sin(a) * rr); leaf.computeVertexNormals(); parts.push(farmColGeo(leaf, hex)); }
      };
      if (look === 'stubble') parts.push(...farmBlades(6, 0.08 * U, 0.05 * U, 0x9a8a5e, 0.05, 0.5 * U, 0.3));
      else if (crop === 'potato') {
        const H = { sprout: 0.12, leafy: 0.4, flower: 0.55, turning: 0.4, ripe: 0.15 }[look] || 0.1;
        const col = look === 'turning' ? 0x8a8a45 : look === 'ripe' ? 0x7a6a45 : green;
        parts.push(...farmBlades(5, H * U, 0.03 * U, col, 0.4, 0.25 * U, 0.4));
        leaves(look === 'sprout' ? 4 : 10, 0.3, H * 0.7, col, 0.5, 0.11, 0.35);
        if (look === 'flower') for (let i = 0; i < 5; i++) { const fl = new THREE.OctahedronGeometry(0.05 * U, 0); fl.translate(Math.cos(i * 1.3) * 0.2 * U, (H + 0.04) * U, Math.sin(i * 1.3) * 0.2 * U); parts.push(farmColGeo(fl, 0xf3f0f5)); }
      } else if (crop === 'carrot') {
        const H = { sprout: 0.06, leafy: 0.2, head: 0.38, ripe: 0.42 }[look] || 0.06;
        // feathery fronds in two rows to a bed
        [-0.3, 0.3].forEach((dz, j) => farmBlades(look === 'sprout' ? 3 : 7, H * U, 0.05 * U, green, 0.45, 0.12 * U, j).forEach(g => { g.translate(0, 0, dz * U); parts.push(g); }));
        if (look === 'ripe' || look === 'head') [-0.3, 0.3].forEach(dz => { const top = new THREE.ConeGeometry(0.035 * U, 0.06 * U, 5); top.translate(0.05 * U, 0.02 * U, dz * U); parts.push(farmColGeo(top, 0xe07a1f)); });
      } else if (crop === 'squash') {
        const R = { sprout: 0.12, leafy: 0.45, flower: 0.6, turning: 0.65, ripe: 0.55 }[look] || 0.1;
        const col = look === 'ripe' ? 0x7f8a45 : green;
        leaves(look === 'sprout' ? 2 : 7, R, 0.25, col, 0.9, look === 'sprout' ? 0.07 : 0.2, R);
        if (look === 'flower') for (let i = 0; i < 2; i++) { const fl = new THREE.ConeGeometry(0.07 * U, 0.12 * U, 5, 1, true); fl.rotateX(Math.PI); fl.translate((i - 0.5) * 0.4 * U, 0.3 * U, 0.2 * U); parts.push(farmColGeo(fl, 0xf2b31b)); }
        if (look === 'turning' || look === 'ripe') { const fr = new THREE.SphereGeometry(0.1 * U, 8, 6); fr.scale(1, 1, 2); fr.translate(0.15 * U, 0.1 * U, -0.1 * U); parts.push(farmColGeo(fr, look === 'ripe' ? 0xd9a03a : 0x9aa94a)); }
      } else if (crop === 'bean') {
        const H = { sprout: 0.08, leafy: 0.3, flower: 0.4, ripe: 0.45 }[look] || 0.08;
        parts.push(...farmBlades(4, H * U, 0.025 * U, green, 0.3, 0.2 * U, 0.2));
        leaves(look === 'sprout' ? 2 : 9, 0.25, H * 0.75, green, 0.4, 0.07, 0.25);
        if (look === 'flower') for (let i = 0; i < 4; i++) { const fl = new THREE.OctahedronGeometry(0.03 * U, 0); fl.translate(Math.cos(i * 1.6) * 0.15 * U, H * 0.6 * U, Math.sin(i * 1.6) * 0.15 * U); parts.push(farmColGeo(fl, 0xf7f2e8)); }
        if (look === 'ripe') for (let i = 0; i < 6; i++) { const pod = new THREE.CylinderGeometry(0.012 * U, 0.012 * U, 0.14 * U, 4); pod.rotateZ(0.3); pod.translate(Math.cos(i * 1.1) * 0.16 * U, H * 0.4 * U, Math.sin(i * 1.1) * 0.16 * U); parts.push(farmColGeo(pod, 0x5aa83a)); }
      } else {
        // hay: orchardgrass tillers and alfalfa stems, purple flowers at first bloom
        const H = { sprout: 0.15, leafy: 0.4, head: 0.65, ripe: 0.75 }[look] || 0.12;
        parts.push(...farmBlades(look === 'sprout' ? 6 : 10, H * U, 0.035 * U, look === 'ripe' ? 0x6a9a45 : green, 0.3, 0.5 * U, 0.6));
        leaves(look === 'sprout' ? 3 : 8, 0.4, H * 0.6, 0x4f8a35, 0.3, 0.05, 0.4);
        if (look === 'ripe' || look === 'head') for (let i = 0; i < (look === 'ripe' ? 7 : 3); i++) { const fl = new THREE.OctahedronGeometry(0.035 * U, 0); fl.scale(1, 1.6, 1); fl.translate(Math.cos(i * 2.1) * 0.35 * U, (H - 0.03) * U, Math.sin(i * 2.1) * 0.35 * U); parts.push(farmColGeo(fl, 0x8a5bb8)); }
      }
      const geo = farmJoinGeos(parts);
      if (typeof markSway === 'function') markSway(geo, 0, 0.8 * U, 0.5);
      geo.computeBoundingSphere();
      return geo;
    }
if (typeof farmClumpGeometry === 'function') {
  const farm2OrigClump = farmClumpGeometry;
  farmClumpGeometry = function (crop, look) {
      const C = FARM_CROPS[crop];
      if (!C || C.use === 'grain' || !C.use) return farm2OrigClump(crop, look);
      const key = crop + ':' + look;
      if (!farmClumpCache[key]) farmClumpCache[key] = farm2ClumpGeometry(crop, look);
      return farmClumpCache[key];
    };
}

// --- Orchard trees: a tall-spindle tree (trunk, leader, short limbs), blossom and fruit, instanced -------
let farm2TreeGeos = null;
function farm2TreeGeometries() {
      if (farm2TreeGeos) return farm2TreeGeos;
      const U = FARM_U;
      // trunk and leader, a bamboo stake, and short feathered limbs (bare in winter, under the leaves in summer)
      const tp = [farm2CylG(0.035 * U, 0.07 * U, 2.8 * U, 6, 0x5a4330, 0, 1.4 * U, 0), farm2CylG(0.015 * U, 0.015 * U, 3.0 * U, 4, 0xb8a27a, 0.1 * U, 1.5 * U, 0)];
      for (let i = 0; i < 9; i++) { const a = i * 2.39996, h = (0.7 + i * 0.2) * U, L = (0.55 - i * 0.04) * U; const b = new THREE.CylinderGeometry(0.008 * U, 0.018 * U, L, 4); b.translate(0, L / 2, 0); b.rotateZ(-1.15); b.rotateY(a); tp.push(farm2Part(b, 0x6a5038, 0, h, 0)); }
      const trunk = farmJoinGeos(tp);
      // the canopy: a narrow cone of leafy lumps (white: the instance colour tints it by crop and season)
      const can = [];
      for (let i = 0; i < 8; i++) { const t = i / 7, r = (0.42 - t * 0.27) * U, a = i * 2.4; can.push(farm2Ellipsoid(r, r * 0.75, r * 0.85, 0xffffff, Math.cos(a) * 0.12 * U, (0.95 + t * 2.0) * U, Math.sin(a) * 0.12 * U, 6)); }
      const canopy = farmJoinGeos(can);
      const fr = [], bl = [];
      for (let i = 0; i < 14; i++) { const t = (i * 0.37) % 1, a = i * 2.39996, r = (0.5 - t * 0.3) * U; fr.push(farm2Part(new THREE.IcosahedronGeometry(0.045 * U, 0), 0xffffff, Math.cos(a) * r, (1.0 + t * 1.8) * U, Math.sin(a) * r)); }
      for (let i = 0; i < 18; i++) { const t = (i * 0.29) % 1, a = i * 2.1, r = (0.5 - t * 0.3) * U; bl.push(farm2Part(new THREE.OctahedronGeometry(0.11 * U, 0), 0xffffff, Math.cos(a) * r, (1.0 + t * 1.9) * U, Math.sin(a) * r)); }
      farm2TreeGeos = { trunk, canopy, fruit: farmJoinGeos(fr), blossom: farmJoinGeos(bl) };
      return farm2TreeGeos;
    }

// --- Animals: body, neck-and-head, and legs as separate instances ------------------------------------------
// So a cow can put her muzzle to the grass, fold her legs to lie down, and walk on legs that move.
// Built facing +x, feet on y = 0, in metres × FARM_U. The sizes (approximate breed figures, not checked against
// a published source here):
//   Jersey cow: about 1.25 m at the withers, ~450 kg, a fine, narrow frame (about 0.55 m across the ribs);
//   Black Angus cow: about 1.30 m at the withers, ~600 kg, a deep, wide body (about 0.7 m across);
//   ISA Brown hen: about 0.45 m long and 0.4 m tall, ~2 kg.
// neck: the shoulder point the neck and head swing down from; hip: where each leg hangs from (x, z), at hipY;
// legL: hip to the ground. The head geometry is built relative to the shoulder point.
const FARM2_BREEDS = {
  dairy: { body: [0.78, 0.33, 0.27], bodyY: 0.92, rump: [0.36, 0.33, 0.26], neck: [0.5, 0.98], poll: [0.9, 1.12], hips: [[0.52, 0.16], [0.52, -0.16], [-0.58, 0.16], [-0.58, -0.16]], hipY: 0.8, legL: 0.8, legW: 0.12, tail: -0.86 },
  beef: { body: [0.85, 0.37, 0.35], bodyY: 0.93, rump: [0.42, 0.38, 0.33], neck: [0.52, 0.98], poll: [0.92, 1.1], hips: [[0.56, 0.2], [0.56, -0.2], [-0.62, 0.2], [-0.62, -0.2]], hipY: 0.78, legL: 0.78, legW: 0.14, tail: -0.94 },
  hen: { neck: [0.1, 0.3], hip: [0, 0.15], hips: [[0.01, 0.045], [0.01, -0.045]], hipY: 0.15, legL: 0.15, legW: 0.012 }
};
let farm2AnimalGeos = null;
function farm2AnimalGeometries() {
      if (farm2AnimalGeos) return farm2AnimalGeos;
      const U = FARM_U;
      const cowBody = (B, coat, udder, belly) => {
        const [rx, ry, rz] = B.body, [qx, qy, qz] = B.rump;
        const p = [farm2Ellipsoid(rx * U, ry * U, rz * U, coat, 0, B.bodyY * U, 0, 10), farm2Ellipsoid(qx * U, qy * U, qz * U, coat, -0.52 * U, (B.bodyY + 0.04) * U, 0, 8),
          // the shoulders and the top of the legs (the rest of each leg is its own instance)
          farm2Ellipsoid(0.3 * U, 0.3 * U, rz * 0.95 * U, coat, 0.48 * U, (B.bodyY + 0.02) * U, 0, 7)];
        if (belly) p.push(farm2Ellipsoid(0.5 * U, 0.16 * U, rz * 0.9 * U, belly, 0.05 * U, (B.bodyY - ry * 0.55) * U, 0, 7));
        B.hips.forEach(([x, z]) => p.push(farm2Ellipsoid(0.11 * U, 0.16 * U, 0.1 * U, coat, x * U, (B.hipY + 0.02) * U, z * U, 5)));
        if (udder) { p.push(farm2Ellipsoid(0.19 * U, 0.12 * U, 0.15 * U, udder, -0.45 * U, (B.bodyY - ry - 0.02) * U, 0, 7)); [[-0.38, 0.07], [-0.38, -0.07], [-0.52, 0.07], [-0.52, -0.07]].forEach(([x, z]) => p.push(farm2CylG(0.02 * U, 0.02 * U, 0.07 * U, 4, udder, x * U, (B.bodyY - ry - 0.15) * U, z * U))); }
        p.push(farm2CylG(0.025 * U, 0.02 * U, 0.7 * U, 4, coat, B.tail * U, (B.bodyY - 0.1) * U, 0, 0, 0, 0.12)); p.push(farm2Ellipsoid(0.05 * U, 0.1 * U, 0.05 * U, 0x2a2420, (B.tail - 0.04) * U, (B.bodyY - 0.48) * U, 0, 4));
        return farmJoinGeos(p);
      };
      // neck and head together, relative to the shoulder point: they swing down as one to graze
      const cowHead = (B, coat, muzzle) => {
        const [sx, sy] = B.neck, [px, py] = B.poll, dx = (px - sx) * U, dy = (py - sy) * U, len = Math.hypot(dx, dy);
        const p = [farm2BoxG(len + 0.1 * U, 0.34 * U, 0.24 * U, coat, dx / 2, dy / 2, 0, 0, 0, Math.atan2(dy, dx))];
        const head = [farm2BoxG(0.48 * U, 0.28 * U, 0.24 * U, coat, 0.26 * U, -0.1 * U, 0, 0, 0, -0.5), farm2BoxG(0.17 * U, 0.19 * U, 0.21 * U, muzzle, 0.52 * U, -0.26 * U, 0, 0, 0, -0.5)];
        [-1, 1].forEach(s => head.push(farm2BoxG(0.08 * U, 0.05 * U, 0.2 * U, coat, 0.1 * U, 0.02 * U, s * 0.19 * U, 0.3 * s)));
        [-1, 1].forEach(s => head.push(farm2Ellipsoid(0.025 * U, 0.025 * U, 0.025 * U, 0x101010, 0.31 * U, -0.02 * U, s * 0.12 * U, 4)));
        head.forEach(g => { g.translate(dx, dy, 0); p.push(g); });
        return farmJoinGeos(p);
      };
      // one leg: from the hip (y = 0) down to the ground (y = -legL), with the hoof (or the hen's foot)
      const cowLeg = (B, colour) => farmJoinGeos([farm2BoxG(B.legW * U, (B.legL - 0.07) * U, B.legW * U, colour, 0, -(B.legL - 0.07) / 2 * U, 0), farm2BoxG((B.legW + 0.01) * U, 0.08 * U, (B.legW + 0.01) * U, 0x2a2420, 0.01 * U, -(B.legL - 0.04) * U, 0)]);
      const H = FARM2_BREEDS.hen;
      const hen = [farm2Ellipsoid(0.16 * U, 0.13 * U, 0.11 * U, 0x8a4a22, 0, 0.27 * U, 0, 7), farm2Ellipsoid(0.08 * U, 0.1 * U, 0.07 * U, 0x6e3a1a, -0.15 * U, 0.35 * U, 0, 5)];
      // the hen's neck and head, relative to its neck point
      const henHead = [farm2CylG(0.025 * U, 0.035 * U, 0.09 * U, 5, 0x9a5228, 0.01 * U, 0.03 * U, 0, 0, 0, -0.3), farm2Ellipsoid(0.055 * U, 0.06 * U, 0.05 * U, 0x9a5228, 0.04 * U, 0.08 * U, 0, 6), farm2BoxG(0.06 * U, 0.05 * U, 0.015 * U, 0xc81e1e, 0.04 * U, 0.15 * U, 0), farm2Part(new THREE.ConeGeometry(0.018 * U, 0.05 * U, 4), 0xe0b040, 0.11 * U, 0.07 * U, 0, 0, 0, -Math.PI / 2)];
      const henLeg = farmJoinGeos([farm2CylG(0.011 * U, 0.011 * U, (H.legL - 0.01) * U, 4, 0xd9a43a, 0, -(H.legL - 0.01) / 2 * U, 0), farm2BoxG(0.06 * U, 0.008 * U, 0.03 * U, 0xd9a43a, 0.015 * U, -(H.legL - 0.004) * U, 0)]);
      farm2AnimalGeos = {
        dairy: { body: cowBody(FARM2_BREEDS.dairy, 0xb27a48, 0xe8b0a0, 0xd8b088), head: cowHead(FARM2_BREEDS.dairy, 0xa86e40, 0x2a2420), leg: cowLeg(FARM2_BREEDS.dairy, 0x8a5a34) },
        beef: { body: cowBody(FARM2_BREEDS.beef, 0x1c1a1a, null, null), head: cowHead(FARM2_BREEDS.beef, 0x1c1a1a, 0x2a2626), leg: cowLeg(FARM2_BREEDS.beef, 0x161414) },
        hen: { body: farmJoinGeos(hen), head: farmJoinGeos(henHead), leg: henLeg }
      };
      farm2SolvePoses();
      farm2LoadAnimalGlbs();
      return farm2AnimalGeos;
    }

// Upgrade farm2AnimalGeos asynchronously with sculpted Blender GLB meshes (assets/models/animals/*.glb, CC0).
// Each GLB exports named Body, Head (neck-pivot local), and Leg (hip-pivot local) nodes in real metres.
// Sub-materials are baked into sRGB vertex colours so farm2view.js keeps its single-draw-call InstancedMeshes
// and home-world fur material (THREE.ColorManagement.enabled === false, js/lighting.js).
// (the cattle have bodies of their own, js/cattle.js; the shapes above stand in for them until those files are there)
const FARM2_ANIMAL_GLBS = { hen: 'hen.glb' };
let farm2AnimalGlbsStarted = false;
function farm2LinToSrgb(c) {
      return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(Math.max(0, c), 1 / 2.4) - 0.055;
    }
function farm2GlbNodeToVertexGeo(root, nodeName, scale) {
      const node = root.getObjectByName(nodeName);
      if (!node) return null;
      const parts = [];
      node.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(node.matrixWorld).invert();
      const rel = new THREE.Matrix4();
      node.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        rel.multiplyMatrices(inv, o.matrixWorld);
        g.applyMatrix4(rel);
        g.scale(scale, scale, scale);
        if (!g.attributes.normal) g.computeVertexNormals();
        else g.normalizeNormals();
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        const col = mat && mat.color ? mat.color : { r: 0.7, g: 0.7, b: 0.7 };
        const sr = farm2LinToSrgb(col.r), sg = farm2LinToSrgb(col.g), sb = farm2LinToSrgb(col.b);
        const n = g.attributes.position.count;
        const buf = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { buf[i * 3] = sr; buf[i * 3 + 1] = sg; buf[i * 3 + 2] = sb; }
        g.setAttribute('color', new THREE.BufferAttribute(buf, 3));
        parts.push(g);
      });
      if (!parts.length) return null;
      const merged = farmJoinGeos(parts);
      parts.forEach(p => p.dispose());
      return merged;
    }
function farm2LoadAnimalGlbs() {
      if (farm2AnimalGlbsStarted || typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return;
      farm2AnimalGlbsStarted = true;
      const loader = new THREE.GLTFLoader();
      const U = FARM_U;
      Object.keys(FARM2_ANIMAL_GLBS).forEach(k => {
        const file = FARM2_ANIMAL_GLBS[k];
        loader.load('assets/models/animals/' + file, gltf => {
          if (!farm2AnimalGeos || !farm2AnimalGeos[k]) return;
          const body = farm2GlbNodeToVertexGeo(gltf.scene, 'Body', U);
          const head = farm2GlbNodeToVertexGeo(gltf.scene, 'Head', U);
          const leg = farm2GlbNodeToVertexGeo(gltf.scene, 'Leg', U);
          if (!body || !head || !leg) {
            if (body) body.dispose();
            if (head) head.dispose();
            if (leg) leg.dispose();
            return;
          }
          const prev = farm2AnimalGeos[k];
          farm2AnimalGeos[k] = { body, head, leg, blenderModel: file };
          if (typeof farm2V !== 'undefined' && farm2V && farm2V.anim && farm2V.anim[k]) {
            const A = farm2V.anim[k];
            if (A.body) A.body.geometry = body;
            if (A.head) A.head.geometry = head;
            if (A.leg) A.leg.geometry = leg;
          }
          if (prev.body) prev.body.dispose();
          if (prev.head) prev.head.dispose();
          if (prev.leg) prev.leg.dispose();
          gltf.scene.traverse(o => {
            if (!o.isMesh) return;
            if (o.geometry) o.geometry.dispose();
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach(m => { if (m && m.dispose) m.dispose(); });
          });
          farm2SolvePoses();
        }, undefined, () => { /* keep procedural geometry if asset unavailable */ });
      });
    }
// The grazing and pecking poses, solved once from the real geometry so the muzzle (or the beak) reaches the
// ground: the cow lowers neck and head together from the shoulder; the hen tips its body forward from the hip
// and its head down. FARM2_POSE[kind] = { graze: neck angle, tip: body tip (hens), lieDrop: how far the body
// comes down when she lies with her legs folded under her }
const FARM2_POSE = {};
function farm2HeadLowest(kind, phi, tip) {
      const B = FARM2_BREEDS[kind], U = FARM_U, g = farm2AnimalGeos[kind].head, pos = g.attributes.position;
      const [sx, sy] = B.neck, hx = B.hip ? B.hip[0] : 0, hy = B.hip ? B.hip[1] : 0;
      const c = Math.cos(-phi), s = Math.sin(-phi), ct = Math.cos(-tip), st = Math.sin(-tip);
      let low = 1e9;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        // the head about the neck point, then (hens) the whole bird tipped about the hip
        let X = sx * U + x * c - y * s, Y = sy * U + x * s + y * c;
        if (tip) { const rx = X - hx * U, ry = Y - hy * U; X = hx * U + rx * ct - ry * st; Y = hy * U + rx * st + ry * ct; }
        if (Y < low) low = Y;
      }
      return low;
    }
function farm2SolvePoses() {
      const U = FARM_U;
      ['dairy', 'beef'].forEach(k => {
        let lo = 0, hi = 1.6;
        for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (farm2HeadLowest(k, m, 0) > 0.03 * U) lo = m; else hi = m; }
        const B = FARM2_BREEDS[k];
        FARM2_POSE[k] = { graze: (lo + hi) / 2, tip: 0, lieDrop: (B.hipY - 0.24) * U };
      });
      let lo = 0, hi = 1.2;
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (farm2HeadLowest('hen', m * 1.6, m) > 0.008 * U) lo = m; else hi = m; }
      FARM2_POSE.hen = { graze: (lo + hi) / 2 * 1.6, tip: (lo + hi) / 2, lieDrop: 0.1 * U };
    }

// --- The livestock hauler: a pickup with a 24 ft (7.3 m) gooseneck stock trailer -------------------------------
// Built facing +x with the front of the truck at x = 0 (the whole rig runs back along -x). Sizes: a 3/4-ton
// crew-cab pickup about 5.9 m long and 2.0 m wide; the trailer box 7.3 m long, 2.1 m wide, 2.1 m tall, its floor
// 0.4 m up, the gooseneck over the truck's rear axle. The rear gate swings open (userData.gate).
// (axle: the truck's front axle from its nose, the rear one is under the hitch; trailerAxle: the middle of the trailer's two from its front wall)
const FARM_HAUL_DIM = { truckL: 5.9, axle: 1.0, hitch: 4.4, trailerL: 7.3, neckL: 2.2, trailerAxle: 4.85, rigL: 4.4 + 2.2 + 7.3 };
function farmHaulTruckModel() {
      const U = FARM_U, g = new THREE.Group(), D = FARM_HAUL_DIM;
      const paint = farmMat(0x8c2a2a, { roughness: 0.45, metalness: 0.35 }), glass = farmMat(0x1d2a33, { roughness: 0.15, metalness: 0.6 }), dark = farmMat(0x222222, { roughness: 0.8 });
      const chrome = farmMat(0xc9d0d4, { metalness: 0.85, roughness: 0.25 }), tyre = farmMat(0x161616, { roughness: 0.95 });
      fBox(1.7 * U, 0.85 * U, 1.95 * U, paint, -0.85 * U, 0.95 * U, 0, g);                      // hood and engine
      fBox(2.4 * U, 1.05 * U, 1.95 * U, paint, -2.75 * U, 1.35 * U, 0, g);                       // crew cab
      fBox(2.3 * U, 0.6 * U, 1.7 * U, glass, -2.75 * U, 1.55 * U, 0, g);                         // windows (inset)
      fBox(1.95 * U, 0.6 * U, 1.95 * U, paint, -4.9 * U, 0.95 * U, 0, g);                        // the bed
      fBox(0.12 * U, 0.4 * U, 1.9 * U, chrome, 0.03 * U, 0.6 * U, 0, g);                         // bumper
      [[-1.0, 1], [-1.0, -1], [-4.4, 1], [-4.4, -1]].forEach(([x, s]) => { const w = fCyl(0.42 * U, 0.42 * U, 0.3 * U, 14, tyre, x * U, 0.42 * U, s * 0.88 * U, g); w.rotation.x = Math.PI / 2; });
      fBox(5.8 * U, 0.12 * U, 1.6 * U, dark, -2.9 * U, 0.42 * U, 0, g);                          // frame
      g.name = 'farmHaulTruck';
      return g;
    }
function farmHaulTrailerModel() {
      // the trailer's own origin is the hitch; it runs back along -x
      const U = FARM_U, g = new THREE.Group(), D = FARM_HAUL_DIM;
      const alu = farmMat(0xc5cacd, { metalness: 0.7, roughness: 0.35 }), dark = farmMat(0x2b2b2b, { roughness: 0.8 }), tyre = farmMat(0x161616, { roughness: 0.95 });
      const x0 = -D.neckL * U, L = D.trailerL * U, W = 2.1 * U, H = 2.1 * U, fl = 0.4 * U;
      fBox(D.neckL * U, 0.5 * U, 1.5 * U, alu, -D.neckL / 2 * U, 1.35 * U, 0, g);                   // the gooseneck
      fBox(L, 0.12 * U, W, dark, x0 - L / 2, fl, 0, g);                                            // the floor
      [-1, 1].forEach(s => {
        // slatted sides: solid below, open slats above (air for the animals)
        fBox(L, 0.9 * U, 0.05 * U, alu, x0 - L / 2, fl + 0.45 * U, s * W / 2, g);
        for (let k = 0; k < 4; k++) fBox(L, 0.12 * U, 0.05 * U, alu, x0 - L / 2, fl + (1.05 + k * 0.28) * U, s * W / 2, g);
        for (let x = 0; x <= 8; x++) fBox(0.08 * U, H, 0.06 * U, alu, x0 - x * L / 8, fl + H / 2, s * W / 2, g);
      });
      fBox(0.06 * U, H, W, alu, x0, fl + H / 2, 0, g);                                               // front wall
      fBox(L, 0.06 * U, W + 0.1 * U, alu, x0 - L / 2, fl + H, 0, g);                                 // roof
      [-4.4, -5.3].forEach(dx => [1, -1].forEach(s => { const w = fCyl(0.38 * U, 0.38 * U, 0.25 * U, 14, tyre, x0 + dx * U, 0.38 * U, s * 0.92 * U, g); w.rotation.x = Math.PI / 2; }));
      // the rear gate, hinged on one side: closed, it shuts the back; open, it swings out flat against the side
      const gate = new THREE.Group(); gate.position.set(x0 - L, fl, W / 2); g.add(gate);
      fBox(0.06 * U, H - 0.1 * U, W, alu, 0, H / 2, -W / 2, gate);
      g.userData.gate = gate;
      g.name = 'farmHaulTrailer';
      return g;
    }

// --- Hay: round and small square bales, swaths and windrows ----------------------------------------------------
let farm2HayGeos = null;
function farm2HayGeometries() {
      if (farm2HayGeos) return farm2HayGeos;
      const U = FARM_U;
      const round = farmJoinGeos([farm2CylG(0.75 * U, 0.75 * U, 1.2 * U, 18, 0xc8b06a, 0, 0.75 * U, 0, Math.PI / 2), farm2CylG(0.76 * U, 0.76 * U, 1.06 * U, 18, 0xe6e2d6, 0, 0.75 * U, 0, Math.PI / 2)]);
      const square = farmJoinGeos([farm2BoxG(0.9 * U, 0.36 * U, 0.46 * U, 0xc9b26a, 0, 0.18 * U, 0), farm2BoxG(0.02 * U, 0.37 * U, 0.47 * U, 0xd8c08a, 0.2 * U, 0.18 * U, 0), farm2BoxG(0.02 * U, 0.37 * U, 0.47 * U, 0xd8c08a, -0.2 * U, 0.18 * U, 0)]);
      // a swath/windrow segment: a low rounded mound 4 units long (scaled per stage)
      const mound = new THREE.CylinderGeometry(1, 1, 4, 8, 1, false, 0, Math.PI); mound.rotateZ(Math.PI / 2); mound.rotateX(-Math.PI / 2);
      const row = farm2Part(mound, 0xffffff);
      farm2HayGeos = { round, square, row };
      return farm2HayGeos;
    }

// --- Fences: posts and wire for the pasture, the hen run and the orchard trellis -------------------------------
// runs: [[ax, az, bx, bz], ...] in world units; gaps: [{x, z, r}] left open for gates
function farm2FenceMesh(runs, opts = {}) {
      const U = FARM_U, step = (opts.postM || 3) * U, g = new THREE.Group();
      const post = new THREE.CylinderGeometry(0.06 * U, 0.07 * U, (opts.h || 1.3) * U + 0.3, 6); post.translate(0, (opts.h || 1.3) * U / 2 - 0.1, 0);
      const pts = [], wires = [];
      runs.forEach(([ax, az, bx, bz]) => {
        const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / step));
        for (let k = 0; k <= n; k++) {
          const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
          if ((opts.gaps || []).some(q => Math.hypot(q.x - x, q.z - z) < q.r)) continue;
          pts.push([x, z]);
          if (k < n) {
            const x2 = ax + (bx - ax) * (k + 1) / n, z2 = az + (bz - az) * (k + 1) / n;
            if ((opts.gaps || []).some(q => Math.hypot(q.x - (x + x2) / 2, q.z - (z + z2) / 2) < q.r)) continue;
            wires.push([x, z, x2, z2]);
          }
        }
      });
      const pm = new THREE.InstancedMesh(post, farmMat(opts.postColour || 0x7a5a3a, { roughness: 0.9 }), Math.max(1, pts.length));
      const m = new THREE.Matrix4(), v3 = [];
      pts.forEach(([x, z], i) => { const y = getAnalyticalGroundHeight(x, z); m.makeTranslation(x, y, z); pm.setMatrixAt(i, m); v3.push(new THREE.Vector3(x, y + 1, z)); });
      pm.count = pts.length; farm2Bounds(pm, v3); g.add(pm);
      const strands = opts.strands || [0.45, 0.85, 1.2];
      const wireGeo = new THREE.BoxGeometry(1, 0.025 * U * (opts.wireK || 1), 0.025 * U * (opts.wireK || 1));
      const wm = new THREE.InstancedMesh(wireGeo, farmMat(opts.wireColour || 0x9aa0a6, { metalness: 0.6, roughness: 0.4 }), Math.max(1, wires.length * strands.length));
      const q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      let n = 0;
      wires.forEach(([ax, az, bx, bz]) => {
        const len = Math.hypot(bx - ax, bz - az), y = (getAnalyticalGroundHeight(ax, az) + getAnalyticalGroundHeight(bx, bz)) / 2;
        q.setFromAxisAngle(up, -Math.atan2(bz - az, bx - ax));
        strands.forEach(h => { m.compose(p.set((ax + bx) / 2, y + h * U, (az + bz) / 2), q, s.set(len, 1, 1)); wm.setMatrixAt(n++, m); });
      });
      wm.count = n; farm2Bounds(wm, v3); g.add(wm);
      // (where the wire is, piece on piece in one line joined: what his planner goes round, js/farm2view.js farm2FenceSolid)
      const lines = g.userData.lines = [];
      wires.forEach(([ax, az, bx, bz]) => { const l = lines[lines.length - 1]; if (l && Math.hypot(l[2] - ax, l[3] - az) < 0.01 && Math.abs((l[2] - l[0]) * (bz - az) - (l[3] - l[1]) * (bx - ax)) < 0.01) { l[2] = bx; l[3] = bz; } else lines.push([ax, az, bx, bz]); });
      return g;
    }

// The soil under a vegetable or hay crop takes the crop's green from afar (stage 1 tints flowering crops canola
// yellow; potatoes and beans flower white, so their beds stay green)
if (typeof farmSoilColourAt === 'function') {
  const farm2OrigSoilColour = farmSoilColourAt;
  farmSoilColourAt = function (c, f, x, z) {
      const C = f && FARM_CROPS[f.crop];
      if (!C || C.use === 'grain' || !C.use) return farm2OrigSoilColour(c, f, x, z);
      const save = f.crop; f.crop = null;
      try { farm2OrigSoilColour(c, f, x, z); } finally { f.crop = save; }
      if (farmStripLook(f, x, z) !== 'seeded' || farmHarvestedAt(f, x, z)) return c;
      // (vegetables only lightly, so the beds read as bare brown soil between the rows; a hay stand is grass and stays green)
      const st = farmCropStage(f), canopy = Math.min(C.use === 'vegetable' ? 0.15 : 0.8, Math.max(0, (f.g - 0.05) * 1.5));
      c.lerp(new THREE.Color(st && st.look === 'ripe' ? C.colour.ripe : C.colour.green), canopy);
      return c;
    };
}
