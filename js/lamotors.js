// Kelo-bot-1 — js/lamotors.js
// Pacific Motors, the vehicle dealer (sheets C-101 site plan and A-102 floor plan). On the whole-map
// sheet C-102 it is south of Ocean Avenue, with the park to the west and the LA Station corridor to the
// east, so C-101 is laid out mirrored north-south: the showroom, offices and service reception face
// Ocean Avenue; the five-bay service workshop (four lifts, bay 5 wash/alignment) is behind them with its
// roll-up doors to the south; the main inventory lot fills the back; the car-carrier delivery area is in
// the south-east corner with the wash bay; customer parking on the west side.
// He can look round, sit in a showroom car, and buy a vehicle (only kinds his home has: a pickup truck,
// an e-bike, an electric scooter). It comes home with him.

// Lot-local frame: x from the lot's west edge (0) east, z from the Ocean Avenue edge (0) south
function laMotorsFrame(W) {
      const L = laLot('motors');
      return { L, x0: L.x0, z0: L.z0, w: L.w, d: laSheet(0, 1490).z - L.z0 };
    }

// A simple car body (instanced-friendly: one group per car), length along x
function laCarModel(color, opts = {}) {
      const g = new THREE.Group();
      const body = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.6 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.4, metalness: 0.3 });
      const glass = new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.05, metalness: 0.4 });
      const L = opts.pickup ? 8.4 : 7.2, Wd = 2.9;
      laBox(g, L, 1.1, Wd, body, 0, 1.0, 0);
      if (opts.pickup) { laBox(g, 3.2, 1.0, Wd - 0.1, body, 1.2, 1.95, 0); laBox(g, 3.0, 0.7, Wd - 0.2, glass, 1.2, 2.0, 0, { shadow: false }); laBox(g, 3.6, 0.6, Wd, dark, -2.2, 1.6, 0); }
      else { laBox(g, 4.0, 0.95, Wd - 0.25, body, -0.2, 1.95, 0); laBox(g, 4.1, 0.65, Wd - 0.2, glass, -0.2, 1.95, 0, { shadow: false }); }
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => laCyl(g, 0.55, 0.55, 0.45, dark, a * (L / 2 - 1.3), 0.55, b * (Wd / 2 - 0.1), 14, { rx: Math.PI / 2 }));
      laBox(g, 0.06, 0.25, 0.5, laShopLampMat(), L / 2, 1.2, 0.9, { shadow: false }); laBox(g, 0.06, 0.25, 0.5, laShopLampMat(), L / 2, 1.2, -0.9, { shadow: false });
      // (one mesh per material: a car is a handful of draw calls)
      laMergeStatic(g);
      return g;
    }

// Rows of parked cars as two instanced meshes (body and cabin), many colours
function laParkedCars(W, spots, group) {
      const cols = [0xf8fafc, 0x111827, 0x9ca3af, 0x1d4ed8, 0xb91c1c, 0x6b7280, 0xe5e7eb, 0x065f46];
      const bodyGeo = new THREE.BoxGeometry(7.0, 1.1, 2.8).translate(0, 1.0, 0), cabGeo = new THREE.BoxGeometry(3.9, 0.9, 2.5).translate(-0.2, 1.95, 0), wheelGeo = new THREE.BoxGeometry(6.0, 0.9, 2.95).translate(0, 0.5, 0);
      const mats = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.55 }));
      const cab = new THREE.InstancedMesh(cabGeo, new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.1, metalness: 0.4 }), spots.length);
      const wheels = new THREE.InstancedMesh(wheelGeo, new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.8 }), spots.length);
      const per = mats.map(() => []);
      spots.forEach((s, i) => per[i % mats.length].push(s));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((s, i) => { q.setFromAxisAngle(up, s.r); m4.compose(v.set(s.x, s.y || 0.1, s.z), q, sc); cab.setMatrixAt(i, m4); wheels.setMatrixAt(i, m4); });
      per.forEach((list, k) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(bodyGeo, mats[k], list.length);
        list.forEach((s, i) => { q.setFromAxisAngle(up, s.r); m4.compose(v.set(s.x, s.y || 0.1, s.z), q, sc); im.setMatrixAt(i, m4); });
        im.castShadow = true; im.receiveShadow = true; im.userData.laKeep = true;
        group.add(im);
      });
      [cab, wheels].forEach(m => { m.castShadow = true; m.userData.laKeep = true; group.add(m); });
    }

function laBuildMotors(W) {
      const M = laMaterials(), Fr = laMotorsFrame(W), g = new THREE.Group();
      g.name = 'la-motors';
      g.position.set(Fr.x0, 0, Fr.z0);
      const w = Fr.w, d = Fr.d;
      const glass = new THREE.MeshStandardMaterial({ color: 0x9cc3dc, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
      const white = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.5 }), blue = new THREE.MeshStandardMaterial({ color: 0x1e4f8a, roughness: 0.45, metalness: 0.2 });
      const pink = new THREE.MeshStandardMaterial({ color: 0xe9c7b8, roughness: 0.8 }), epoxy = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.35 });
      const F = LA_CURB + 0.06;
      // site paving and the fence round the inventory lot
      laBox(g, w, 0.1, d, M.asphalt, w / 2, 0.05, d / 2, { shadow: false });
      laBox(g, 16, 0.12, 14, pink, 8, 0.07, 7.5, { shadow: false });
      const fence = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.6, metalness: 0.5 });
      [[2, 29, 50, 29], [2, 29, 2, d - 0.5], [2, d - 0.5, 51, d - 0.5], [51, 29, 51, d - 0.5]].forEach(([ax, az, bx, bz]) => { const l = Math.hypot(bx - ax, bz - az); laBox(g, ax === bx ? 0.08 : l, 2.4, ax === bx ? l : 0.08, fence, (ax + bx) / 2, 1.2, (az + bz) / 2, { shadow: false }); });
      // The building: showroom (glass, west), sales and admin offices, service reception (east); the
      // service workshop behind
      const B = { x0: 15, x1: 57, z0: 1.5, z1: 14 }, S = { x0: 4, x1: 57, z0: 14, z1: 27 }, H = 6.2, HS = 7.4;
      // floors (walkable)
      laBox(g, B.x1 - B.x0, F, B.z1 - B.z0, white, (B.x0 + B.x1) / 2, F / 2, (B.z0 + B.z1) / 2, { shadow: false });
      laBox(g, S.x1 - S.x0, F, S.z1 - S.z0, epoxy, (S.x0 + S.x1) / 2, F / 2, (S.z0 + S.z1) / 2, { shadow: false });
      laBox(W.floors, B.x1 - B.x0 - 0.6, 0.1, B.z1 - B.z0 - 0.6, M.proxy, Fr.x0 + (B.x0 + B.x1) / 2, F - 0.05, Fr.z0 + (B.z0 + B.z1) / 2, { shadow: false });
      // showroom: glass on the north and west, a blue fascia band with the name
      const sx1 = 31;
      laBox(g, 0.12, H, B.z1 - B.z0, glass, B.x0, H / 2, (B.z0 + B.z1) / 2, { shadow: false });
      // (the entrance: automatic sliding doors between x 22.4 and 25.6, standing open)
      [[B.x0, 22.4], [25.6, sx1]].forEach(([a, b]) => laBox(g, b - a, H - 0.6, 0.1, glass, (a + b) / 2, (H - 0.6) / 2, B.z0, { shadow: false }));
      for (let x = B.x0; x <= sx1 + 0.01; x += 2.4) if (x < 22.3 || x > 25.7) laBox(g, 0.15, H, 0.18, M.steel, Math.min(x, sx1), H / 2, B.z0);
      [22.4, 25.6].forEach(x => laBox(g, 0.2, H, 0.22, M.steel, x, H / 2, B.z0));
      laBox(g, 3.4, 0.5, 0.3, M.steel, 24, H - 0.6, B.z0);
      [21.7, 26.3].forEach(x => laBox(g, 1.5, 4.6, 0.06, glass, x, 2.4, B.z0 + 0.25, { shadow: false }));
      for (let z = B.z0; z <= B.z1 + 0.01; z += 2.4) laBox(g, 0.18, H, 0.15, M.steel, B.x0, H / 2, Math.min(z, B.z1));
      // offices and reception: white walls with windows, doors on Ocean Avenue
      laBox(g, B.x1 - sx1, H, 0.3, white, (sx1 + B.x1) / 2, H / 2, B.z0 + 0.15);
      [35, 40, 45].forEach(x => laBox(g, 3, 1.6, 0.05, glass, x, 3.0, B.z0 - 0.02, { shadow: false }));
      laBox(g, 0.3, H, B.z1 - B.z0, white, B.x1, H / 2, (B.z0 + B.z1) / 2);
      laBox(g, sx1 - B.x0, 0.12, B.z1 - B.z0, white, (sx1 + B.x0) / 2, H, (B.z0 + B.z1) / 2);
      const roof = new THREE.Group(); roof.userData.laKeep = true;
      laBox(roof, B.x1 - B.x0 + 0.6, 0.4, B.z1 - B.z0 + 0.6, M.concreteDark, (B.x0 + B.x1) / 2, H + 0.2, (B.z0 + B.z1) / 2);
      laBox(roof, B.x1 - B.x0, 1.1, 0.4, blue, (B.x0 + B.x1) / 2, H + 0.55, B.z0 - 0.15);
      g.add(roof);
      const name = laSignPlane('PACIFIC MOTORS', 14, 1.1, { bg: '#1e4f8a', fg: '#ffffff', glow: 0.5 }); name.position.set((B.x0 + B.x1) / 2 - 6, H + 0.55, B.z0 - 0.37); name.rotation.y = Math.PI; roof.add(name);
      const svc = laSignPlane('SERVICE', 4, 0.7, { bg: '#1e4f8a', fg: '#ffffff' }); svc.position.set(B.x1 - 5, H + 0.55, B.z0 - 0.37); svc.rotation.y = Math.PI; roof.add(svc);
      // interior: walls between showroom, offices (two rows with a corridor), restrooms, service reception
      // (the corridor between the two rows of offices runs through both walls)
      [31, 44].forEach(x => [[B.z0 + 0.3, 6.6], [8.9, B.z1]].forEach(([az, bz]) => laBox(g, 0.2, H - 0.4, bz - az, white, x, (H - 0.4) / 2, (az + bz) / 2)));
      [35.5, 40].forEach(x => laBox(g, 0.15, 3.4, 4.6, white, x, 1.7, B.z0 + 2.6));
      [35.5, 40].forEach(x => laBox(g, 0.15, 3.4, 4.6, white, x, 1.7, B.z1 - 2.6));
      // office fronts on the corridor, a door into each office
      [B.z0 + 5.0, B.z1 - 5.0].forEach(z => [[31, 33.6], [35.2, 36.9], [38.5, 41.4], [43.0, 44]].forEach(([a, b]) => laBox(g, b - a, 3.4, 0.15, white, (a + b) / 2, 1.7, z)));
      // desks and chairs in the sales offices
      const desk = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.6 });
      [[33.2, B.z0 + 2.4], [37.8, B.z0 + 2.4], [33.2, B.z1 - 2.4], [37.8, B.z1 - 2.4]].forEach(([x, z]) => { laBox(g, 2.2, 0.08, 1.0, desk, x, F + 1.1, z); laBox(g, 1.9, 1.05, 0.9, desk, x, F + 0.52, z); intChairLA(g, x, z + (z < 8 ? 1.2 : -1.2), z < 8 ? Math.PI : 0); });
      // conference table, manager's office
      laBox(g, 3.0, 0.08, 1.4, desk, 42, F + 1.05, B.z1 - 2.5);
      // showroom: three cars on the floor (one turning on a plinth), reception desk, waiting lounge
      const cars = [laCarModel(0xb91c1c), laCarModel(0x1d4ed8, { pickup: true }), laCarModel(0xf8fafc)];
      [[19.0, 5.4, 0.45], [26.4, 12.4, 0], [18.8, 11.4, -0.25]].forEach(([x, z, r], i) => { cars[i].position.set(x, F, z); cars[i].rotation.y = r; g.add(cars[i]); });
      laCyl(g, 4.2, 4.2, 0.15, white, 19.0, F + 0.02, 5.4, 32);
      laCounter(g, 28.2, 4.2, 3.2, 1.0, Math.PI / 2, blue, white);
      // the waiting lounge: chairs looking at the cars
      [6.5, 8.1].forEach(z => intChairLA(g, 29.6, z, -Math.PI / 2));
      // service reception counter (east)
      laCounter(g, 50.5, 9.5, 4.4, 1.0, 0, blue, white);
      // Service workshop: five bays, four with two-post lifts, bay 5 wash/alignment; workbench and tire
      // racks along the north wall; roll-up doors on the south
      laBox(g, S.x1 - S.x0, HS, 0.3, white, (S.x0 + S.x1) / 2, HS / 2, S.z0);
      [S.x0, S.x1].forEach(x => laBox(g, 0.3, HS, S.z1 - S.z0, white, x, HS / 2, (S.z0 + S.z1) / 2));
      const bayW = (S.x1 - S.x0) / 5;
      for (let i = 0; i <= 5; i++) laBox(g, 0.5, HS, 0.4, white, S.x0 + i * bayW, HS / 2, S.z1);
      const door = new THREE.MeshStandardMaterial({ color: 0xc7ccd3, roughness: 0.5, metalness: 0.5 });
      for (let i = 0; i < 5; i++) {
        const cx = S.x0 + (i + 0.5) * bayW;
        laBox(g, bayW - 0.5, 1.6, 0.25, door, cx, HS - 0.8, S.z1);
        for (let k = 0; k < 6; k++) laBox(g, bayW - 0.5, 0.04, 0.27, M.steel, cx, HS - 0.2 - k * 0.25, S.z1, { shadow: false });
        laBox(g, bayW - 1.4, 0.02, 0.1, M.yellow, cx, F + 0.01, S.z1 - 0.6, { shadow: false });
        if (i < 4) {
          const lift = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4, metalness: 0.5 });
          [-1, 1].forEach(sd => { laBox(g, 0.5, 5.2, 0.5, lift, cx + sd * 2.3, F + 2.6, (S.z0 + S.z1) / 2); laBox(g, 1.6, 0.15, 0.25, M.steel, cx + sd * 1.6, F + 0.6, (S.z0 + S.z1) / 2 - 1.0); laBox(g, 1.6, 0.15, 0.25, M.steel, cx + sd * 1.6, F + 0.6, (S.z0 + S.z1) / 2 + 1.0); });
          if (i % 2 === 0) { const c = laCarModel([0x6b7280, 0xe5e7eb][i / 2]); c.position.set(cx, F + (i === 0 ? 1.4 : 0), (S.z0 + S.z1) / 2); c.rotation.y = Math.PI / 2; g.add(c); }
        } else {
          laBox(g, bayW - 2, 0.05, 6, new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.2 }), cx, F + 0.02, (S.z0 + S.z1) / 2, { shadow: false });
          laBox(g, 0.3, 3.2, 0.3, M.steel, cx - 3, F + 1.6, S.z0 + 2); laBox(g, 3.2, 0.3, 0.3, M.steel, cx - 1.5, F + 3.2, S.z0 + 2);
        }
      }
      laBox(g, 12, 1.0, 1.2, M.steel, 14, F + 0.5, S.z0 + 1.2); laBox(g, 12.1, 0.08, 1.3, desk, 14, F + 1.04, S.z0 + 1.2);
      for (let k = 0; k < 8; k++) laCyl(g, 0.55, 0.55, 0.35, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }), 5.5 + k * 0.9, F + 1.0, S.z0 + 1.0, 14, { rx: Math.PI / 2 });
      const wroof = new THREE.Group(); wroof.userData.laKeep = true;
      laBox(wroof, S.x1 - S.x0 + 0.6, 0.35, S.z1 - S.z0 + 0.6, M.concreteDark, (S.x0 + S.x1) / 2, HS + 0.18, (S.z0 + S.z1) / 2);
      g.add(wroof);
      // Service staging lane (drive-through, east) with parts racks
      laBox(g, 10, 0.08, 26, new THREE.MeshStandardMaterial({ color: 0x8ea2bd, roughness: 0.6 }), 63, 0.12, 13, { shadow: false });
      laBox(g, 1.0, 3.0, 9, M.steel, 67.4, 1.5, 9); laProducts(g, 66.8, 5, 66.8, 13, 0.4, 3, [0x6b7280, 0x1f2937, 0xb45309], [0.4, 0.4, 0.4], 0.6);
      const lane = laSignPlane('SERVICE INTAKE / DROP-OFF', 6, 0.7, { bg: '#1e4f8a' }); lane.position.set(63, 4.4, 1.0); lane.rotation.y = Math.PI; g.add(lane);
      laBox(g, 0.4, 4.8, 0.4, M.steel, 58.4, 2.4, 1.2); laBox(g, 0.4, 4.8, 0.4, M.steel, 67.6, 2.4, 1.2); laBox(g, 9.6, 0.5, 0.5, M.steel, 63, 4.9, 1.2);
      // Front display lot (north-west, pink paving): new vehicles on show, palms
      const disp = [laCarModel(0xfacc15), laCarModel(0x111827, { pickup: true }), laCarModel(0x10b981)];
      [[5, 4.5, 0.6], [11, 8.5, -0.3], [5.5, 11.5, 0.2]].forEach(([x, z, r], i) => { disp[i].position.set(x, 0.12, z); disp[i].rotation.y = r; g.add(disp[i]); });
      // Main inventory lot: rows of cars nose to tail
      const spots = [];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) spots.push({ x: 6 + i * 4.8 + (row % 2) * 0.3, z: 32.5 + row * 6.5, r: Math.PI / 2 });
      laParkedCars(W, spots, g);
      // Delivery: a car carrier truck in the south-east unloading area, the wash bay and staff parking
      const carrier = new THREE.Group();
      laBox(carrier, 4.0, 3.6, 2.8, new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 }), 0, 2.4, 0);
      laBox(carrier, 3.6, 1.4, 2.6, glass, 1.0, 3.6, 0, { shadow: false });
      laBox(carrier, 18, 0.4, 2.8, M.steel, -11, 1.4, 0); laBox(carrier, 18, 0.3, 2.8, M.steel, -11, 4.4, 0);
      for (let k = 0; k < 5; k++) laBox(carrier, 0.25, 3.2, 0.25, M.steel, -3 - k * 4, 2.9, 1.3);
      [[-6, 1.6], [-14, 1.6], [-8, 4.6], [-16, 4.6]].forEach(([x, y], k) => { const c = laCarModel([0xdc2626, 0x2563eb, 0xe5e7eb, 0x111827][k]); c.scale.setScalar(0.85); c.position.set(x, y, 0); carrier.add(c); });
      for (let k = 0; k < 4; k++) laCyl(carrier, 0.6, 0.6, 3.0, new THREE.MeshStandardMaterial({ color: 0x111111 }), [-1, -6, -14, -18][k], 0.6, 0, 12, { rx: Math.PI / 2 });
      carrier.position.set(62, 0.1, 42); carrier.rotation.y = Math.PI / 2;
      g.add(carrier);
      const dl = laSignPlane('DELIVERY · CAR CARRIER UNLOADING', 8, 0.7, { bg: '#334155' }); dl.position.set(60, 2.4, 29.5); dl.rotation.y = Math.PI; g.add(dl);
      laBox(g, 9, 4.2, 7, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 }), 63, 2.1, d - 5);
      const wb = laSignPlane('WASH BAY / DETAIL', 4, 0.6, { bg: '#1e4f8a' }); wb.position.set(63, 3.4, d - 8.55); wb.rotation.y = Math.PI; g.add(wb);
      // palms round the display lot
      W.palmExtra = (W.palmExtra || []).concat([[1.2, 1.2], [1.2, 13], [14, 1.0], [8, 14.5]].map(([x, z]) => ({ x: Fr.x0 + x, z: Fr.z0 + z })));
      laMergeStatic(g);
      W.group.add(g);
      W.roofs = W.roofs || [];
      W.roofs.push({ roof, group: g }, { roof: wroof, group: g, tag: 'workshop' });
      // the shop: lot-local points
      const shop = {
        id: 'motors', name: 'Pacific Motors', g, frame: g, door: { x: 24, z: -0.4 }, entryIn: { x: 24, z: 3.0 },
        counter: { x: 34.4, z: B.z0 + 3.6, faceY: Math.PI, via: [{ x: 24, z: 9.6 }, { x: 30.4, z: 9.6 }, { x: 31.8, z: 7.75 }, { x: 34.4, z: 7.75 }] },
        browse: [
          { x: 24.0, z: 5.6, faceY: -Math.PI / 2, via: [{ x: 24, z: 3 }], reach: { x: 22.8, y: 1.6, z: 5.6 }, items: ['pm-ebike', 'pm-scooter'] },
          { x: 24.0, z: 9.6, faceY: Math.PI / 2 + 0.6, via: [{ x: 24, z: 3 }], reach: { x: 25.2, y: 1.6, z: 11.2 }, items: ['pm-pickup'] }
        ],
        catalog: [
          { id: 'pm-pickup', name: 'Pacific Motors pickup truck', price: 24900, kind: 'vehicle', model: 'Pickup truck' },
          { id: 'pm-ebike', name: 'Pacific Motors electric bike', price: 1450, kind: 'vehicle', model: 'Electric bike' },
          { id: 'pm-scooter', name: 'Pacific Motors electric scooter', price: 640, kind: 'vehicle', model: 'Electric scooter' }
        ]
      };
      W.shops = W.shops || {};
      W.shops.motors = shop;
      W.done.motors = true;
      laPlace(W, 'motors', 'Pacific Motors', { x: Fr.x0 + 24, z: Fr.z0 - 1.6, y: LA_CURB });
      laShopActivity('motors', 0.6);
      // sitting in a showroom car: a little dream
      if (!LA_ACTIVITIES.some(a => a.key === 'motors:lounge')) LA_ACTIVITIES.push({
        key: 'motors:lounge', place: 'motors', weight: () => 0.5,
        async run(W2) {
          await laGoTo('motors', W2);
          const s = W2.shops.motors, P = (x, z, y) => { const p = laShopToLocal(s, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.06 }; };
          laShowRoomOf(s, true);
          await laWalkLocal([P(24, -0.4, LA_CURB), P(24, 3.0), P(28.4, 7.3)]);
          laFace(laShopYaw(s, -Math.PI / 2));
          await laWait(300);
          // into the lounge chair, looking at the cars
          const seatW = P(29.6, 7.3);
          indoorTrip.pos.x = seatW.x + LA_ORIGIN.x; indoorTrip.pos.z = seatW.z + LA_ORIGIN.z;
          indoorTrip.pos.y = LA_CURB + 0.06 + 0.69 - (KELO_LEG_Y - KELO_THIGH_R);
          indoorTrip.pose = () => keloAction('sit');
          state.speechBubble = 'One day, maybe. That red one\'s my favourite.';
          await laWait(6000);
          indoorTrip.pose = null;
          const out = P(28.4, 7.3);
          indoorTrip.pos.x = out.x + LA_ORIGIN.x; indoorTrip.pos.z = out.z + LA_ORIGIN.z; indoorTrip.pos.y = out.y;
          await laWait(1200);
          await laWalkLocal([P(24, 3.0), P(24, -0.4, LA_CURB)]);
          laShowRoomOf(s, false);
        }
      });
    }

// A plain office chair facing +z (rotY turns it), human height like the town's
function intChairLA(g, x, z, ry) {
      const c = new THREE.Group(), M = laMaterials();
      c.position.set(x, LA_CURB + 0.06, z); c.rotation.y = ry;
      const fab = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
      laBox(c, 0.66, 0.1, 0.66, fab, 0, 0.64, 0); laBox(c, 0.63, 0.75, 0.09, fab, 0, 1.1, -0.33); laCyl(c, 0.045, 0.045, 0.55, M.steel, 0, 0.33, 0, 8); laBox(c, 0.75, 0.06, 0.09, M.steel, 0, 0.06, 0); laBox(c, 0.09, 0.06, 0.75, M.steel, 0, 0.06, 0);
      g.add(c);
    }

LA_BUILDERS.push(function laMotors(W) { laBuildMotors(W); });
