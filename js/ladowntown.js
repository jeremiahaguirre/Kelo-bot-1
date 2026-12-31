// Kelo-bot-1 — js/ladowntown.js
// Downtown and the station's surroundings (sheets C-102, C-104, A-202): glass towers round a public plaza
// with a fountain, sky bridges, the office/retail tower, two banks (one with an ATM he can use), the cafe
// with its patio (he buys a coffee and sits), the station's parking garage with a pedestrian bridge over
// Station Street to the transit hall, and the bus and taxi turnaround by the hall. Then the Oceanfront
// park (sheet L-101): the great lawn, the performance circle with terraced seats, the playground, the
// comfort station and the food truck plaza with picnic tables.

// The towers' curtain wall at its real size: bays 1.5 m wide between mullions, storeys about 4.0 m (3.7-4.2, whole ones) floor to floor (2.9 m of
// vision glass over a 1.1 m spandrel that hides the slab), a usual US office tower. A face's uv counts 16 bays x 8 storeys to
// the unit; the glass and the rooms behind it are js/lafacade.js.
const LA_FACADE = { bay: 1.5, storey: 4.0, spandrel: 1.1, bays: 16, storeys: 8 };
const laFacadeCount = (len, m) => Math.max(1, Math.round(len / laM(m)));
function laFacadeFit(mesh, w, h, d) {
      const F = LA_FACADE, uv = mesh.geometry.attributes.uv, storeys = laFacadeCount(h, F.storey);
      // (a box's faces: +x, -x, top, bottom, +z, -z, four corners each; every side starts at another room)
      for (let i = 0; i < uv.count; i++) {
        const face = i >> 2, bays = laFacadeCount(face < 2 ? d : w, F.bay);
        uv.setXY(i, uv.getX(i) * bays / F.bays + face * 5 / F.bays, uv.getY(i) * storeys / F.storeys);
      }
      uv.needsUpdate = true;
      return { storeys, baysW: laFacadeCount(w, F.bay), baysD: laFacadeCount(d, F.bay) };
    }

// The lift's shaft through a box (a tower's body, a floor, a ceiling): its top and bottom get an opening, and walls go down between
// them. The car went up through solid floors, and he with it. x, z, w, d: the opening, in the coordinates the box is placed in
const LA_LIFT_CAR = { w: 1.6, d: 1.4, gap: 0.5 };   // metres, and the room round it in units
function laShaftSize() { return { w: LA_LIFT_CAR.w * LA_U + LA_LIFT_CAR.gap, d: LA_LIFT_CAR.d * LA_U + LA_LIFT_CAR.gap }; }
function laShaftCut(mesh, x, z, w, d) {
      const g = mesh.geometry, P = g.parameters, X = P.width / 2, Y = P.height / 2, Z = P.depth / 2, was = g.attributes, cx = x - mesh.position.x, cz = z - mesh.position.z;
      const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, pos = [], nor = [], uv = [], idx = [];
      const quad = (pts, n, uvs) => { const k = pos.length / 3; pts.forEach((p, i) => { pos.push(...p); nor.push(...n); uv.push(...uvs[i]); }); idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); };
      const old = f => [0, 1, 2, 3].map(i => f * 4 + i);
      for (const f of [0, 1, 4, 5]) { const v = old(f); quad(v.map(i => [was.position.getX(i), was.position.getY(i), was.position.getZ(i)]), [was.normal.getX(v[0]), was.normal.getY(v[0]), was.normal.getZ(v[0])], v.map(i => [was.uv.getX(i), was.uv.getY(i)])); }
      // (top and bottom: four pieces round the opening, their texture as it lay on the whole)
      for (const f of [2, 3]) {
        const v = old(f), y = f === 2 ? Y : -Y, U = i => [was.uv.getX(v[i]), was.uv.getY(v[i])], a = U(0), b = U(1), c = U(2);
        const xa = was.position.getX(v[0]), za = was.position.getZ(v[0]), at = (px, pz) => { const s = (px - xa) / (-2 * xa), q = (pz - za) / (-2 * za); return [a[0] + (b[0] - a[0]) * s + (c[0] - a[0]) * q, a[1] + (b[1] - a[1]) * s + (c[1] - a[1]) * q]; };
        for (const [u0, u1, v0, v1] of [[-X, X, -Z, z0], [-X, X, z1, Z], [-X, x0, z0, z1], [x1, X, z0, z1]]) { const p = f === 2 ? [[u0, y, v0], [u1, y, v0], [u0, y, v1], [u1, y, v1]] : [[u0, y, v1], [u1, y, v1], [u0, y, v0], [u1, y, v0]]; quad(p, [0, f === 2 ? 1 : -1, 0], p.map(q => at(q[0], q[2]))); }
      }
      const o = [0.5 / 16, 0.1 / 8], wall = (p, q, n) => quad([[p[0], Y, p[1]], [q[0], Y, q[1]], [p[0], -Y, p[1]], [q[0], -Y, q[1]]], n, [o, o, o, o]);
      wall([x0, z1], [x0, z0], [1, 0, 0]); wall([x1, z0], [x1, z1], [-1, 0, 0]); wall([x0, z0], [x1, z0], [0, 0, 1]); wall([x1, z1], [x0, z1], [0, 0, -1]);
      const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); n.setIndex(idx);
      g.dispose(); mesh.geometry = n; return mesh;
    }

// A glass tower: a box with a window grid on its sides (lit windows after dark), mullions, a crown, HVAC & beacon
function laTower(g, W, x0, x1, z0, z1, h, skin, opts = {}) {
      const M = laMaterials(), w = x1 - x0, d = z1 - z0;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const mat = laFacadeMaterial(W, skin);
      // (a tower with a lobby: the glazed ground floor is open, the body stands on its transfer slab)
      const LB = opts.lobby ? 7.5 : 0;
      const t = laBox(g, w, h - LB, d, mat, cx, LB + (h - LB) / 2, cz);
      t.userData.laKeep = true;
      // the mullions' caps standing 12 cm proud, on every second bay line
      const ribMat = M.steel, fit = laFacadeFit(t, w, h - LB, d), y0 = 7.5;
      // (core: where the lift stands and the lobby's door is, when that is not the middle: Tower B grew round its lift)
      const kx = opts.core ? opts.core.x : cx, kz = opts.core ? opts.core.z : cz;
      const S = opts.lobby ? laShaftSize() : null, shaft = m => (S ? laShaftCut(m, kx, kz, S.w, S.d) : m);
      shaft(t);
      const caps = (n, at) => { for (let i = 2; i < n; i += 2) [-1, 1].forEach(sd => at(i / n, sd)); };
      caps(fit.baysW, (k, sd) => laBox(g, 0.12, h - y0, 0.2, ribMat, x0 + w * k, (h + y0) / 2, cz + sd * (d / 2 + 0.1), { shadow: false }));
      caps(fit.baysD, (k, sd) => laBox(g, 0.2, h - y0, 0.12, ribMat, cx + sd * (w / 2 + 0.1), (h + y0) / 2, z0 + d * k, { shadow: false }));
      // stepped crown, rooftop HVAC, and beacon spire
      // (opts.noCrown: the penthouse's own floor and terraces lie on the tower, js/lapenthouserooms.js)
      if (!opts.noCrown) shaft(laBox(g, w + 0.6, 1.2, d + 0.6, M.concreteDark, cx, h + 0.6, cz));
      // (a tower with a penthouse floor, opts.penthouse, has no plant room on the crown: its plant and spire
      // stand on the penthouse roof and are built with it, laBuildPenthouse; Tower A's, opts.skyLounge, stands
      // north of its core, built with the lounge, laBuildSkyLounge)
      if (!opts.penthouse && !opts.skyLounge) {
        laFlatRoof(g, { x0: x0 - 0.3, x1: x1 + 0.3, z0: z0 - 0.3, z1: z1 + 0.3, y: h + 1.2, up: 0.9, wall: M.concreteDark, deck: M.roofGravel });
        laBox(g, w * 0.5, 3.0, d * 0.5, ribMat, cx, h + 2.7, cz);
        laPolRooftopUnits(g, w * 0.85, d * 0.85, h + 1.2, { cx, cz, count: 2, ducts: false });
        laCyl(g, 0.14, 0.24, 6.5, ribMat, cx, h + 7.4, cz, 8);
        const beacon = laPolNightMat(W, { color: 0x450a0a, emissive: 0xff2020, on: 2.6, day: 0.25 });
        laCyl(g, 0.24, 0.24, 0.35, beacon, cx, h + 10.8, cz, 8, { shadow: false });
      }
      // a stone base with the lobby and warm night-lit lobby glazing
      const stone = new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.8 });
      const lobbyGlow = opts.lobby ? laPolNightMat(W, { color: 0x3a4a58, emissive: 0xffdfa0, on: 1.0, day: 0, roughness: 0.15, metalness: 0.3 }) : null;   // (the open lobby's ceiling)
      const lobbyGlass = opts.lobby ? null : laFacadeMaterial(W, { ...skin, through: 0.7, room: [2.25, 0.1, -0.4, 2.7], lobby: true });
      if (!opts.lobby) {
        laBox(g, w + 0.4, 7.5, d + 0.4, stone, cx, 3.75, cz);
        laFacadeFit(laBox(g, w + 0.5, 3.6, d - 3.0, lobbyGlass, cx, 2.5, cz, { shadow: false }), w - 3.0, 3.6, d - 3.0);
        laFacadeFit(laBox(g, w - 3.0, 3.6, d + 0.5, lobbyGlass, cx, 2.5, cz, { shadow: false }), w - 3.0, 3.6, d - 3.0);
        // the ground floor's glazing bars, a pair of doors in the middle of the south side, and the joints of the stone
        const bars = (len, at) => { const n = laFacadeCount(len, 1.5); for (let i = 0; i <= n; i++) [-1, 1].forEach(sd => at((i / n - 0.5) * len, sd)); };
        bars(w - 3.0, (o, sd) => laBox(g, 0.12, 3.6, 0.16, ribMat, cx + o, 2.5, cz + sd * (d / 2 + 0.3), { shadow: false }));
        bars(d - 3.0, (o, sd) => laBox(g, 0.16, 3.6, 0.12, ribMat, cx + sd * (w / 2 + 0.3), 2.5, cz + o, { shadow: false }));
        [-1, 1].forEach(sd => { laBox(g, laM(0.95), laM(2.4), 0.12, M.glass, cx + sd * laM(0.5), LA_CURB + laM(1.2), cz + d / 2 + 0.36, { shadow: false }); laBox(g, 0.05, laM(0.6), 0.1, ribMat, cx + sd * laM(0.12), LA_CURB + laM(1.1), cz + d / 2 + 0.46, { shadow: false }); });
        laBox(g, laM(2.2), 0.14, 0.3, ribMat, cx, LA_CURB + laM(2.45), cz + d / 2 + 0.36, { shadow: false });
        [4.62, 6.05].forEach(y => laBox(g, w + 0.42, 0.04, d + 0.42, M.concreteDark, cx, y, cz, { shadow: false }));
        return t;
      }
      // the lobby: a stone-faced transfer slab over a glazed ground floor (6.35 units, about 4 m), stone piers
      // at the corners, a 2 m wide, 2.6 m high entrance in the middle of the south side, lights in the ceiling
      const top = 6.5, gH = top - LA_CURB, doorW = laM(2.0), doorH = laM(2.6);
      laBox(g, w + 0.4, LA_CURB, d + 0.4, laFloor('concrete', { size: null, color: 0xb4afa4 }), cx, LA_CURB / 2, cz, { shadow: false });
      shaft(laBox(g, w + 0.4, 7.5 - top, d + 0.4, stone, cx, (top + 7.5) / 2, cz));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => laBox(g, 1.2, gH, 1.2, stone, cx + sx * (w / 2 - 0.4), LA_CURB + gH / 2, cz + sz * (d / 2 - 0.4)));
      const gy = LA_CURB + gH / 2, fz = z1 + 0.1;
      laBox(g, w - 2.4, gH, 0.1, M.glass, cx, gy, z0 - 0.1, { shadow: false });
      [x0 - 0.1, x1 + 0.1].forEach(x => laBox(g, 0.1, gH, d - 2.4, M.glass, x, gy, cz, { shadow: false }));
      [-1, 1].forEach(sd => { const far = sd < 0 ? x0 + 1.2 : x1 - 1.2, near = kx + sd * doorW / 2; laBox(g, Math.abs(far - near), gH, 0.1, M.glass, (far + near) / 2, gy, fz, { shadow: false }); });
      laBox(g, doorW, gH - doorH, 0.1, M.glass, kx, LA_CURB + doorH + (gH - doorH) / 2, fz, { shadow: false });
      [-1, 1].forEach(sd => laBox(g, 0.16, doorH, 0.2, M.steel, kx + sd * doorW / 2, LA_CURB + doorH / 2, fz));
      for (let x = x0 + 1.2 + 3.5; x < x1 - 1.2 - 1; x += 3.5) if (Math.abs(x - kx) > doorW / 2 + 0.3) [z0 - 0.1, fz].forEach(z => laBox(g, 0.12, gH, 0.16, M.steel, x, gy, z));
      shaft(laBox(g, w - 3.0, 0.06, d - 3.0, lobbyGlow, cx, top - 0.05, cz, { shadow: false }));
      laBox(g, w - 2.6, 0.02, d - 2.6, laFloor('marble', { size: [1.2, 1.2] }, cx, cz), cx, LA_CURB + 0.01, cz, { shadow: false });
      return t;
    }

function laMakeOrganicTree(g, trunkMat, leafMat, x, yBase, z, scale = 1, seed = 0) {
      // the home broadleaf with leaf cards that sway on the GPU (js/lalook.js); the old clusters where it is missing
      if (typeof laLookTree === 'function' && laLookTree(g, x, yBase, z, scale, seed)) return;
      const h = 3.2 * scale;
      laCyl(g, 0.22 * scale, 0.34 * scale, h, trunkMat, x, yBase + h / 2, z, 8);
      // 4-5 overlapping foliage clusters instead of a single icosahedron ball
      const blobs = [
        [0, h + 1.15 * scale, 0, 1.55 * scale],
        [0.95 * scale, h + 0.65 * scale, 0.45 * scale, 1.15 * scale],
        [-0.9 * scale, h + 0.7 * scale, -0.4 * scale, 1.1 * scale],
        [0.35 * scale, h + 0.6 * scale, -0.95 * scale, 1.05 * scale],
        [-0.4 * scale, h + 1.55 * scale, 0.55 * scale, 1.0 * scale]
      ];
      const ang = seed * 1.1;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      blobs.forEach(([bx, by, bz, r]) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
        m.position.set(x + bx * ca - bz * sa, yBase + by, z + bx * sa + bz * ca);
        m.scale.set(1.08, 0.86, 1.04);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
      });
    }

function laMakeRunningFountain(W, g, x, z, radius = 7.5, opts = {}) {
      // the real tiered fountain: particle jets on true arcs, splashes, the overflow sheet, the basin, lights, pump hours (js/lalook.js)
      if (typeof laLookFountain === 'function') return laLookFountain(W, g, x, z, radius, opts);
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.65, metalness: 0.05 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.55, metalness: 0.05 });
      if (typeof finishMaterial === 'function') {   // (every level)
        finishMaterial(rimMat, 'stone');
        finishMaterial(stoneMat, 'marble');
      }
      // Outer stone basin wall + coping lip
      laCyl(g, radius, radius + 0.3, 0.75, rimMat, x, 0.375, z, 32);
      laCyl(g, radius + 0.18, radius + 0.18, 0.14, stoneMat, x, 0.78, z, 32);
      // Rippled water surface using LA's sea normal map
      const M = laMaterials();
      const waterMat = (typeof laLookFountainMaterial === 'function' && laLookFountainMaterial(W)) || new THREE.MeshPhysicalMaterial({
        color: 0x1e88b8, roughness: 0.05, metalness: 0.05, ior: 1.333, reflectivity: 0.9,
        envMapIntensity: 1.4,
        normalMap: M.sea && M.sea.normalMap ? M.sea.normalMap.clone() : null,
        normalScale: new THREE.Vector2(0.35, 0.35),
        transparent: true, opacity: 0.86
      });
      if (!waterMat.userData.laLook && waterMat.normalMap) { waterMat.normalMap.needsUpdate = true; waterMat.normalMap.repeat.set(3, 3); }
      const water = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.45, radius - 0.45, 0.1, 32), waterMat);
      water.position.set(x, 0.66, z);
      water.userData.laKeep = true;
      g.add(water);
      // Center sculpted pedestal + upper catch bowl (tiered fountain)
      laCyl(g, radius * 0.28, radius * 0.34, 1.55, stoneMat, x, 1.25, z, 20);
      if (opts.tier) {
        laCyl(g, radius * 0.42, radius * 0.22, 0.45, stoneMat, x, 2.05, z, 24);
        const topWater = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.37, radius * 0.37, 0.08, 24), waterMat);
        topWater.position.set(x, 2.25, z);
        topWater.userData.laKeep = true;
        g.add(topWater);
        laCyl(g, radius * 0.12, radius * 0.16, 0.95, stoneMat, x, 2.65, z, 16);
      }
      // Animated water jets + arcing mist droplets
      const jets = new THREE.Group();
      jets.userData.laKeep = true;
      const jetMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.08, transparent: true, opacity: 0.65, depthWrite: false });
      const jetList = [];
      const ringR = radius * 0.58;
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * Math.PI * 2;
        const j = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 1, 8).translate(0, 0.5, 0), jetMat);
        if (i === 0) j.position.set(x, opts.tier ? 3.05 : 0.72, z);
        else {
          j.position.set(x + Math.cos(a) * ringR, 0.7, z + Math.sin(a) * ringR);
          j.rotation.z = Math.cos(a) * 0.24;
          j.rotation.x = -Math.sin(a) * 0.24;
        }
        jets.add(j);
        jetList.push(j);
      }
      // Rising/falling spray droplets around the center plume
      const dropMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.75, depthWrite: false });
      const dropGeo = new THREE.SphereGeometry(0.11, 6, 5);
      const drops = [];
      for (let i = 0; i < 16; i++) {
        const dm = new THREE.Mesh(dropGeo, dropMat);
        jets.add(dm);
        drops.push({ m: dm, a: (i / 16) * Math.PI * 2, phase: (i * 0.23) % 1, rad: 0.8 + (i % 4) * 0.65 });
      }
      g.add(jets);
      W.ticks.push((t, dt) => {
        if (waterMat.normalMap) {
          waterMat.normalMap.offset.x = (waterMat.normalMap.offset.x + dt * 0.14) % 1;
          waterMat.normalMap.offset.y = (waterMat.normalMap.offset.y + dt * 0.09) % 1;
        }
        jetList.forEach((j, i) => {
          j.scale.y = (i ? 2.1 : (opts.tier ? 3.2 : 4.8)) * (0.82 + 0.18 * Math.sin(t * 4.2 + i));
        });
        const topY = opts.tier ? 3.05 : 1.5;
        drops.forEach(d => {
          const u = (t * 0.85 + d.phase) % 1;
          const arcY = topY + 2.4 * u - 3.6 * u * u;
          const r = d.rad * u * 1.9;
          d.m.position.set(x + Math.cos(d.a + t * 0.2) * r, Math.max(0.7, arcY), z + Math.sin(d.a + t * 0.2) * r);
          d.m.scale.setScalar(0.6 + (1 - u) * 0.7);
        });
      });
    }

// Tower B: h is the top of its glass body (units over the street). Jeremiah: the tower stays as high as it was, the penthouse on it
// included, and floors go away under the new two-storey one: the old roof's edge lay at 64.988 (56 of body and the old penthouse), so
// one whole storey of 6.0625 went, and the new roof's edge (8.64 m over its floor) lies where the old one did. core: its lift
// stands where it always stood, the tower grew round it. was: the lot the old rooms were laid out on
const LA_TOWER_B = { h: 56 - 6.0625, roof: 64.988, core: { x: 222.77, z: -99.216 }, was: { x0: 205.92, x1: 239.62, z0: -118.976, z1: -79.456 } };
const LA_PH_EDGE = 8.64;   // the roof's edge over the main floor, metres (shell.py)
function* laBuildDowntown(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-downtown';
      const S = laSheet, pave = M.promenade, hedge = new THREE.MeshStandardMaterial({ color: 0x4d7c3a, roughness: 1 });
      // north block: the plaza paving, four towers, the fountain, planters, sky bridges
      const N = laLot('studioNorth') && { x0: S(1250, 0).x, x1: S(1590, 0).x, z0: S(0, 445).z, z1: S(0, 820).z };
      laToKerb(W, N);
      laBox(g, N.x1 - N.x0, 0.12, N.z1 - N.z0, pave, (N.x0 + N.x1) / 2, 0.06, (N.z0 + N.z1) / 2, { shadow: false });
      [['towerA', 64, { glass: 0x8f9aa0, panel: 0x4a565e }], ['towerB', LA_TOWER_B.h, { glass: 0x879a90, panel: 0x3f4f4a, through: 0.56 }], ['towerC', 44, { glass: 0xa39a8c, panel: 0x57504a, through: 0.5 }], ['towerD', 40, { glass: 0x949ea6, panel: 0x6c7276 }]].forEach(([k, h, c]) => { const L = laLot(k); laTower(g, W, L.x0, L.x1, L.z0, L.z1, h, c, { lobby: k === 'towerA' || k === 'towerB', penthouse: k === 'towerB', skyLounge: k === 'towerA', ...(k === 'towerB' ? { core: LA_TOWER_B.core, noCrown: laPhReady() } : {}) }); W.done[k] = true; });
      yield;
      const fc = S(1430, 632);
      laMakeRunningFountain(W, g, fc.x, fc.z, 7.5, { tier: true });
      // planters with organic multi-cluster trees and benches round the plaza + night-lit plaza bollards
      const bollardGlow = laPolNightMat(W, { color: 0xfff3d6, emissive: 0xffd28a, on: 2.0, day: 0.05 });
      const plazaTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.92 });
      const plazaLeafMat = new THREE.MeshStandardMaterial({ color: 0x528238, roughness: 0.85 });
      if (typeof finishMaterial === 'function') {   // (every level: the drawn finish; photo sets only Medium/High)
        finishMaterial(plazaTrunkMat, 'bark');
        finishMaterial(plazaLeafMat, 'leaf');
      }
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, x = fc.x + Math.cos(a) * 25, z = fc.z + Math.sin(a) * 25;
        laBox(g, 4.5, 0.8, 4.5, hedge, x, 0.4, z);
        laMakeOrganicTree(g, plazaTrunkMat, plazaLeafMat, x, 0.8, z, 1.15, i);
        laBox(g, 2.4, 0.5, 0.7, M.boardwalk, x + Math.cos(a) * -3.3, 0.45, z + Math.sin(a) * -3.3, { ry: -a + Math.PI / 2 });
        const bx = fc.x + Math.cos(a + 0.39) * 11.5, bz = fc.z + Math.sin(a + 0.39) * 11.5;
        laCyl(g, 0.14, 0.16, 1.1, M.steel, bx, 0.65, bz, 8);
        laCyl(g, 0.14, 0.14, 0.22, bollardGlow, bx, 1.25, bz, 8, { shadow: false });
        (W.poolSpots = W.poolSpots || []).push({ x: bx, y: 0.12, z: bz, size: 9, k: 0.9 });
      }
      yield;
      // lamp posts on both squares
      const squareLamp = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffd98e, on: 2.0, day: 0.1 });
      [[1340, 604], [1340, 664], [1520, 604], [1520, 664], [1430, 712], [1400, 1012], [1462, 1012], [1400, 1112], [1462, 1112]].forEach(([px, py]) => { const p = S(px, py); laGlobeLamp(W, g, squareLamp, p.x, p.z, 0.12); });
      // sky bridges between the towers (C-102: the long bridge from tower B down to tower D and across)
      const tb = laLot('towerB'), td = laLot('towerD'), tc = laLot('towerC');
      laSkyBridge(g, M, 'z', tb.z1, td.z0, LA_TOWER_B.core.x, 23.6);
      laSkyBridge(g, M, 'x', tc.x1, td.x0, td.cz + 2, 19.6);
      // south block: plaza, office/retail tower, the banks, the cafe with its patio
      const Sb = { x0: S(1250, 0).x, x1: S(1590, 0).x, z0: S(0, 880).z, z1: S(0, 1170).z };
      laToKerb(W, Sb);
      laBox(g, Sb.x1 - Sb.x0, 0.12, Sb.z1 - Sb.z0, pave, (Sb.x0 + Sb.x1) / 2, 0.06, (Sb.z0 + Sb.z1) / 2, { shadow: false });
      // (both plazas in 1.2 m paving slabs)
      laSlabJoints(g, N.x0, N.x1, N.z0, N.z1, 0.12, 1.2 * LA_U); laSlabJoints(g, Sb.x0, Sb.x1, Sb.z0, Sb.z1, 0.12, 1.2 * LA_U);
      yield* laBuildOfficeTower(W); W.done.officeTower = true;
      const bankA = laBuildBank(g, W, laLot('bankNorth'), true), bankB = laBuildBank(g, W, laLot('bankSouth'), false);
      W.done.bankNorth = W.done.bankSouth = true;
      const sc = S(1430, 1040);
      laCyl(g, 7.5, 7.5, 0.5, hedge, sc.x, 0.25, sc.z, 24);
      const ta = laLot('towerA');
      yield;
      yield* laBuildSkyLounge(g, W, ta, 64);
      yield;
      yield* laBuildPenthouse(g, W, laLot('towerB'), LA_TOWER_B.h);
      yield;
      laMergeStatic(g);   // (by this name: js/naturemodels.js adds its planters to 'la-downtown' as it is merged)
      W.group.add(g);
      W.bank = bankB;
      yield;
      yield* laBuildCafe(W);
      laBuildStationSurrounds(W);
      laPlace(W, 'plaza', 'the downtown plaza', { x: fc.x - 26, z: fc.z + 20, y: 0.12 });
      // (its door is Tower A's lobby entrance: the lounge itself is only reached by the lift in the tower's core)
      laPlace(W, 'skyLounge', 'the Sky Lounge Observatory', W.skyLift.door);
      laPlace(W, 'bank', 'the bank', { x: bankB.door.x, z: bankB.door.z, y: LA_CURB });
      laPlace(W, 'penthouse', 'the Tower B Penthouse', W.penthouse.lift.door);
      laAddActivity('downtown:penthouse', 'penthouse', laPenthouseWeight, laVisitPenthouse);
      laAddActivity('downtown:skyLounge', 'skyLounge', laSkyLoungeWeight, laVisitSkyLounge);
    }
// How much he feels like going up there (a sit cut off by a reload: back to it first)
function laPenthouseWeight() { return laPenthouseOwned() ? (/^la\.penthouse/.test(laState().sit?.key) ? 20 : state.health < 35 || (typeof laNightNow === 'function' && laNightNow() && Date.now() - (laState().sleptAt || 0) > 6 * 3600000) ? 20 : !laState().sleptAt || state.health < 40 ? 2.4 : 0.8) : 0; }
function laSkyLoungeWeight() { return laState().sit?.key === 'la.skylounge' ? 20 : 0.45; }

// The Sky Lounge on Tower A's roof (h is the tower's height): an 18 x 10 m glass room on the crown that the
// lift in the tower's core opens straight into, the fire stair's door beside it. Behind the core, to the
// north, the plant room and the rooftop units; a glass balustrade round the edge of the roof. Inside: a bar
// with its back bar and stools, sofas and lounge chairs facing the view, a viewing rail at 1.07 m on the
// inside of the glass with coin binoculars. It is a room like a shop's (its roof hides while he is in it,
// the room view looks in): the frame's origin is the middle of its north wall (the lift's door), local -z
// into it (south). Sizes are real ones in metres (js/latowerrooms.js has the references).
// A room's inside for the follow view (js/followcam.js fcamRoomAt), from LA-local walls, in the world: glass all round and a
// lift shaft in the middle, so what stands in it counts too (solid)
// The same room for what the lens can see out of it (js/roomsight.js): walls as there, all the rest glass
// (wells: where a lift's shaft goes through its floor, laLiftWell. With the lens up in the room and him in the car still below the floor, his body was taken for hidden)
function laLiftWell(L) { const s = laShaftSize(), x = L.x + LA_ORIGIN.x, z = L.z + LA_ORIGIN.z; return { x0: x - s.w / 2, x1: x + s.w / 2, z0: z - s.d / 2, z1: z + s.d / 2 }; }
function laGlassRoom(W, key, box, group, walls = [], wells = []) {
      (W.glassRooms = W.glassRooms || []).push({ key, box, wells, walls: walls.map(w => ({ y0: box.y0, y1: box.y1, holes: [], ...w })), lid: () => { const r = (W.roofs || []).find(q => q.group === group && !q.tag); return Boolean(r && r.roof.visible); } });
    }
function laViewBox(x0, x1, z0, z1, y0, y1) { return { x0: x0 + LA_ORIGIN.x, x1: x1 + LA_ORIGIN.x, z0: z0 + LA_ORIGIN.z, z1: z1 + LA_ORIGIN.z, y0, y1, solid: true }; }
function* laBuildSkyLounge(g, W, ta, h) {
      const M = laMaterials(), U = LA_U, K = ltrKit(W);
      const roofY = h + 1.2, floorY = roofY + 0.3, LH = 3.2 * U;
      W.skyLift = laBuildCoreLift(g, W, ta, h, floorY, null, 'la-sky-lift', 'Tower A');
      const L = W.skyLift, zN = L.frontZ;                 // the core's front: the lounge's north wall
      const half = 9.0 * U, ld = (ta.z1 - 0.6 * U) - zN, Dm = ld / U;
      const frame = new THREE.Group();
      frame.name = 'la-sky-lounge';
      frame.position.set(ta.cx, floorY, zN);
      frame.rotation.y = Math.PI;
      W.group.add(frame);
      yield;
      // the shell: the floor, glass on three sides in steel frames (posts every 1.5 m, head and sill), the north
      // wall either side of the core, the core's top (the lift shaft and the stair) rising through the roof
      const shell = new THREE.Group();
      const s = ltrIn(shell, 0, 0);
      ltrB(s, 18.0, 0.3, Dm, K.concrete, 0, -0.15, -Dm / 2);
      ltrB(s, 17.8, 0.02, Dm - 0.2, K.floor, 0, 0.01, -Dm / 2, { shadow: false });
      ltrB(s, 18.0, 3.2, 0.03, K.glass, 0, 1.6, -Dm, { shadow: false });
      [-9, 9].forEach(x => ltrB(s, 0.03, 3.2, Dm, K.glass, x, 1.6, -Dm / 2, { shadow: false }));
      for (let k = 0; k <= 12; k++) ltrB(s, 0.1, 3.2, 0.12, K.frame, -9 + k * 1.5, 1.6, -Dm);
      const nz = Math.round(Dm / 1.5);
      for (let k = 0; k < nz; k++) [-9, 9].forEach(x => ltrB(s, 0.12, 3.2, 0.1, K.frame, x, 1.6, -k * Dm / nz));
      [[0.05], [3.15]].forEach(([y]) => { ltrB(s, 18.1, 0.1, 0.14, K.frame, 0, y, -Dm); [-9, 9].forEach(x => ltrB(s, 0.14, 0.1, Dm, K.frame, x, y, -Dm / 2)); });
      yield;
      // the north wall (plaster inside) from the stair's side to the east glass and from the lift to the west glass
      const lw = L.core.liftHalf, sw = L.core.stairW;
      ltrB(s, 9 - (lw + sw), 3.2, 0.14, K.plaster, -(lw + sw + 9) / 2, 1.6, -0.07);
      ltrB(s, 9 - lw, 3.2, 0.14, K.plaster, (lw + 9) / 2, 1.6, -0.07);
      yield;
      // the top of the core (north of the wall, local +z): the lift shaft, its door into the lounge, rising
      // through the roof as the lift's overrun; the fire stair beside it, its door into the lounge
      const st = L.shaft.w / U, sdp = L.shaft.d / U, t = 0.19, bh = 4.95, dW = L.shaft.doorW / U, dH = L.shaft.doorH / U, sideW = (st - dW) / 2;
      [-1, 1].forEach(k => ltrB(s, sideW, bh, t, K.wallStone, k * (dW / 2 + sideW / 2), bh / 2, t / 2));
      ltrB(s, dW, bh - dH, t, K.wallStone, 0, dH + (bh - dH) / 2, t / 2);
      [-1, 1].forEach(k => ltrB(s, 0.06, dH, t + 0.04, K.steel, k * dW / 2, dH / 2, t / 2));
      [-1, 1].forEach(k => ltrB(s, t, bh, sdp, K.wallStone, k * (st / 2 - t / 2), bh / 2, sdp / 2));
      ltrB(s, st, bh, t, K.wallStone, 0, bh / 2, sdp - t / 2);
      ltrB(s, st + 0.1, 0.2, sdp + 0.1, K.concrete, 0, bh + 0.1, sdp / 2);
      ltrB(s, 0.3, 0.12, 0.04, K.black, 0, dH + 0.18, -0.02); ltrB(s, 0.26, 0.08, 0.01, K.screen, 0, dH + 0.18, -0.045, { shadow: false });
      ltrStairCore(W, ltrInM(s, -(lw + sw / 2), 0, Math.PI), K, 3.55, sw, L.core.stairD, { noSide: -1, flights: false });
      ltrB(s, sw + 0.1, 0.2, L.core.stairD + 0.1, K.concrete, -(lw + sw / 2), 3.65, L.core.stairD / 2);
      laMergeStatic(shell);
      frame.add(shell);
      yield;
      // the roof (hides while he is in): the slab, a plaster ceiling, recessed downlights on a 1.5 m grid
      const roof = new THREE.Group();
      const r = ltrIn(roof, 0, 0);
      ltrB(r, 18.4, 0.35, Dm + 0.3, K.concrete, 0, 3.2 + 0.175, -Dm / 2);
      ltrB(r, 17.9, 0.02, Dm - 0.1, K.plaster, 0, 3.19, -Dm / 2, { shadow: false });
      for (let x = -7.5; x <= 7.5; x += 1.5) for (let z = -1.5; z > -Dm + 0.8; z -= 1.5) ltrC(r, 0.09, 0.09, 0.02, K.downlight, x, 3.175, z, 10, { shadow: false });
      ltrB(r, 18.6, 0.12, 0.08, K.frame, 0, 3.35, -Dm - 0.15);
      frame.add(roof);
      W.roofs = W.roofs || [];
      W.roofs.push({ group: frame, roof, D: ld, H: floorY + LH });
      yield;
      // inside (merged and shown when near): the bar, the seating, the rail, the binoculars, plants, pendants
      const room = laInteriorGroup(frame, 0), m = ltrIn(room, 0, 0);
      const bar = { x: 5.8, z: -2.0 };
      ltrBackBar(ltrInM(m, bar.x, -0.37, Math.PI), K, 5.0);
      ltrBar(ltrInM(m, bar.x, bar.z, Math.PI), K, 5.0);
      [4.3, 5.8, 7.3].forEach(x => ltrPendant(m, K, x, bar.z, 3.2, 1.0));
      const seats = [];
      [-6, 0, 6].forEach(gx => {
        ltrRug(ltrInM(m, gx, -8.35), K, 2.6, 2.0, K.rug, K.rugDark);
        [-0.55, 0.55].forEach(dx => { ltrLoungeChair(ltrInM(m, gx + dx, -8.0, Math.PI), K); seats.push({ x: gx + dx, z: -8.05 }); });
        ltrCoffeeTable(ltrInM(m, gx, -8.95, Math.PI), K, 0.9, 0.5);
      });
      ltrSofa(ltrInM(m, -6.0, -4.4, Math.PI), K, 2.4, K.fabric, K.fabricLight);
      ltrCoffeeTable(ltrInM(m, -6.0, -5.6, Math.PI), K, 1.0, 0.55);
      ltrRug(ltrInM(m, -6.0, -5.0), K, 3.2, 2.4);
      ltrViewRail(ltrInM(m, 0, -Dm + 0.3), K, 17.2);
      [-8.7, 8.7].forEach(x => ltrViewRail(ltrInM(m, x, -(Dm + 2.2) / 2, Math.PI / 2), K, Dm - 2.8));
      const binos = [3.0, -3.0];
      binos.forEach(x => ltrBinoculars(ltrInM(m, x, -Dm + 0.62, Math.PI), K));
      [[8.3, -4.4], [-8.3, -2.2], [-8.2, -Dm + 1.0], [8.2, -Dm + 1.0]].forEach(([x, z]) => ltrPlant(ltrInM(m, x, z), K, 1.6));
      ltrRoomLight(W, frame, 0, 2.9 * U, -ld / 2, 30, 14 * U);
      yield;
      // the roof round it: the plant room and its units to the north, vents, a glass balustrade at the edge
      const crown = new THREE.Group();
      const c = ltrIn(crown, ta.cx, ta.cz, 0, roofY);
      const pz1 = (L.stairBackZ - ta.cz) / U - 0.8, pz0 = (ta.z0 - ta.cz) / U + 1.2, pd = pz1 - pz0;
      ltrB(c, 15, 3.5, pd, K.concrete, 0, 1.75, (pz0 + pz1) / 2);
      for (let x = -6.5; x <= 6.5; x += 0.8) ltrB(c, 0.6, 1.6, 0.04, K.black, x, 1.6, pz1 + 0.02, { shadow: false });   // louvres
      ltrB(c, 1.0, 2.1, 0.05, K.doorSteel, 6.6, 1.05, pz1 + 0.03);
      ltrB(c, 15.2, 0.2, pd + 0.2, K.frame, 0, 3.6, (pz0 + pz1) / 2);
      [-5, 0, 5].forEach(x => { ltrB(c, 2.2, 1.2, 1.6, K.steel, x, 4.3, (pz0 + pz1) / 2); ltrC(c, 0.5, 0.5, 0.08, K.black, x, 4.95, (pz0 + pz1) / 2, 18, { shadow: false }); });
      [[-12, -9], [12, -9], [-12, -3], [12, -3]].forEach(([x, z]) => { ltrC(c, 0.12, 0.12, 0.7, K.steel, x, 0.35, z, 10); ltrC(c, 0.22, 0.22, 0.1, K.steel, x, 0.75, z, 12); });
      const tw = ta.w / U, td = ta.d / U;
      laShaftCut(ltrB(c, tw - 0.1, 0.03, td - 0.1, K.gravel, 0, 0.015, 0, { shadow: false }), 0, 0, laShaftSize().w / U, laShaftSize().d / U);
      [[0, td / 2, tw, 0], [0, -td / 2, tw, 0], [tw / 2, 0, td, 1], [-tw / 2, 0, td, 1]].forEach(([x, z, len, side]) => {
        const e = ltrInM(c, x - (side ? Math.sign(x) * 0.1 : 0), z - (side ? 0 : Math.sign(z) * 0.1), side ? Math.PI / 2 : 0);
        ltrB(e, len, 1.07, 0.02, K.glass, 0, 0.535, 0, { shadow: false });
        ltrB(e, len, 0.06, 0.08, K.steel, 0, 1.1, 0);
        for (let k = 0; k <= Math.round(len / 1.5); k++) ltrB(e, 0.05, 1.07, 0.05, K.steel, -len / 2 + k * len / Math.round(len / 1.5), 0.535, 0);
      });
      laMergeStatic(crown);
      g.add(crown);
      W.skyLift.lounge = { x0: ta.cx - half, x1: ta.cx + half, z0: zN, z1: zN + ld };
      W.skyLounge = { id: 'skyLounge', name: 'the Sky Lounge', g: frame, H: floorY + LH, camH: 9, camOut: 9, D: ld, cutIn: true, viewBox: laViewBox(ta.cx - half, ta.cx + half, zN, zN + ld, floorY, floorY + LH), lightAt: { x: 0, z: -ld / 2, y: floorY + 2.9 * U },   // (y: its height in LA, not in the room)
        m: { Dm, bar, seats, binos, exitIn: { x: 0, z: -0.9 } } };
      // (its north wall is plaster but for the core with the lift's and the stair's doors)
      const vb = W.skyLounge.viewBox, coreX = LA_ORIGIN.x + ta.cx, coreW = L.shaft.w / 2 + laM(L.core.stairW + 0.3);
      laGlassRoom(W, 'skyLounge', vb, frame, [{ axis: 'x', at: vb.z0, a: vb.x0, b: vb.x1, holes: [[coreX - coreW, coreX + coreW, vb.y0, vb.y1]] }]);
    }
// A metres group inside a metres group (no second scale)
function ltrInM(parent, x, z, ry = 0, y = 0) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      parent.add(g);
      return g;
    }

// The lift in a tower's central core (towers built with { lobby: true }): a shaft in the middle of the
// glazed lobby with its door facing the entrance, and the fire stair beside it (to the east: a stair
// enclosure with its fire door, js/latowerrooms.js ltrStairCore). A passenger lift: the cab 1.6 x 1.4 m
// inside, 2.3 m high, a 0.9 x 2.2 m door; landing doors at every stop (the lobby and yTop), each pair
// opening only while the cab stands there (laLiftDoors). The lobby has a reception desk, seating, plants and
// a directory by the lift. The lobby and the cab are rooms for the room view (the lobby seen from outside its
// glass front; the cab from just in front of its door, moving with it, lit by its own lamp).
function laBuildCoreLift(g, W, T, h, yTop, glowMat, name, towerName = 'the tower') {
      const M = laMaterials(), U = LA_U, K = ltrKit(W);
      const cabW = LA_LIFT_CAR.w * U, cabD = LA_LIFT_CAR.d * U, cabH = 2.3 * U, doorW = laM(0.9), doorH = 2.2 * U;
      const cx = T.core ? T.core.x : T.cx, cz = T.core ? T.core.z : T.cz, sw = laShaftSize().w, sd = laShaftSize().d, sH = 6.5 - LA_CURB, wall = 0.3;
      const stone = K.wallStone;
      // the shaft in the lobby (above the lobby ceiling it is inside the tower's body)
      laBox(g, wall, sH, sd + wall * 2, stone, cx - sw / 2 - wall / 2, LA_CURB + sH / 2, cz);
      laBox(g, wall, sH, sd + wall * 2, stone, cx + sw / 2 + wall / 2, LA_CURB + sH / 2, cz);
      laBox(g, sw, sH, wall, stone, cx, LA_CURB + sH / 2, cz - sd / 2 - wall / 2);
      const fz = cz + sd / 2 + wall / 2, side = (sw - doorW) / 2, frontZ = fz + wall / 2;
      [-1, 1].forEach(k => laBox(g, side, sH, wall, stone, cx + k * (doorW / 2 + side / 2), LA_CURB + sH / 2, fz));
      laBox(g, doorW, sH - doorH, wall, stone, cx, LA_CURB + doorH + (sH - doorH) / 2, fz);
      [-1, 1].forEach(k => laBox(g, 0.1, doorH, wall + 0.06, M.steel, cx + k * doorW / 2, LA_CURB + doorH / 2, fz));
      // the fire stair beside the shaft (east), its front in line with the shaft's, its door onto the lobby
      const liftHalf = (sw / 2 + wall) / U, stairW = 2.8, stairD = 5.0;
      const stairX = cx + (liftHalf + stairW / 2) * U;
      ltrStairCore(W, ltrIn(g, stairX, frontZ, 0, LA_CURB), K, sH / U, stairW, stairD, { noSide: -1 });
      // the lobby: a stone floor at real size, the reception desk, seating, plants, the directory
      const lobbyD = (T.z1 + 0.1) - frontZ, Lm = lobbyD / U, Lw = 2 * Math.min(cx - T.x0, T.x1 - cx) / U;
      const lb = ltrIn(g, cx, frontZ, 0, LA_CURB);
      ltrB(lb, Lw - 1.6, 0.012, Lm - 0.2, K.lobbyFloor, 0, 0.011, Lm / 2, { shadow: false });
      const desk = ltrInM(lb, -Math.min(4.5, Lw / 2 - 3), Lm * 0.45);
      ltrB(desk, 3.0, 1.05, 0.7, K.walnut, 0, 0.525, 0); ltrB(desk, 3.1, 0.04, 0.8, K.marble, 0, 1.07, 0.03); ltrB(desk, 2.8, 0.03, 0.5, K.marble, 0, 0.75, -0.2);
      ltrB(desk, 0.5, 0.32, 0.03, K.black, 0.5, 0.96, -0.25); ltrB(desk, 0.46, 0.28, 0.005, K.screen, 0.5, 0.96, -0.232, { shadow: false });
      ltrB(desk, 3.0, 0.03, 0.03, K.brass, 0, 0.2, 0.36);
      const chair = ltrInM(desk, 0.5, -0.9, Math.PI);
      ltrC(chair, 0.26, 0.26, 0.02, K.chrome, 0, 0.03, 0, 5); ltrC(chair, 0.025, 0.025, 0.42, K.chrome, 0, 0.24, 0, 8);
      ltrB(chair, 0.5, 0.08, 0.48, K.leather, 0, 0.48, 0); ltrB(chair, 0.48, 0.5, 0.07, K.leather, 0, 0.8, -0.25, { rx: 0.1 });
      const sx = Math.min(5.0, Lw / 2 - 3.2), sz = Lm * 0.55;
      ltrRug(ltrInM(lb, sx, sz), K, 3.4, 3.4, K.rugDark, K.rug);
      ltrSofa(ltrInM(lb, sx, sz - 1.3), K, 2.2, K.fabric, K.fabricLight);
      ltrSofa(ltrInM(lb, sx, sz + 1.3, Math.PI), K, 2.2, K.fabric, K.fabricLight);
      ltrCoffeeTable(ltrInM(lb, sx, sz), K, 1.1, 0.55);
      [[-2.2, Lm - 1.2], [2.2, Lm - 1.2], [-(Lw / 2 - 1.6), 1.4], [Lw / 2 - 1.6, 1.4]].forEach(([x, z]) => ltrPlant(ltrInM(lb, x, z), K, 1.8));
      const dir = ltrInM(lb, -2.2, 0.35);
      ltrB(dir, 0.8, 1.2, 0.05, K.black, 0, 1.3, 0); ltrB(dir, 0.72, 1.1, 0.01, K.screen, 0, 1.3, 0.03, { shadow: false }); ltrB(dir, 0.08, 0.7, 0.08, K.steel, 0, 0.35, 0);
      // the cab (moves inside the shaft): steel sides and back, open towards the door, its own ceiling lamp
      const cab = new THREE.Group();
      cab.name = name;
      const panel = new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.35, metalness: 0.6 });
      laBox(cab, cabW + 0.2, 0.3, cabD + 0.2, M.steel, 0, -0.15, 0);
      laBox(cab, cabW, 0.06, cabD, laFloor('carpettile', { color: 0x4d5258 }, cx, cz), 0, 0.005, 0, { shadow: false });   // (the bare polished steel mirrored the lamp as a white ball before his feet, BUG-754)
      laBox(cab, cabW + 0.2, 0.3, cabD + 0.2, M.steel, 0, cabH + 0.15, 0);
      [-1, 1].forEach(k => laBox(cab, 0.1, cabH, cabD, panel, k * (cabW / 2 + 0.05), cabH / 2, 0));
      laBox(cab, cabW, cabH, 0.1, panel, 0, cabH / 2, -cabD / 2 - 0.05);
      laBox(cab, cabW, 0.06, 0.04, M.steel, 0, laM(0.95), -cabD / 2 + 0.02);                     // the handrail
      laBox(cab, cabW * 0.8, 0.05, cabD * 0.8, glowMat || K.downlight, 0, cabH - 0.03, 0, { shadow: false });
      const lamp = new THREE.PointLight(0xfff1dc, 0, 9, 0.7);   // (for the whole lit ceiling, not a bulb a hand over his head: that burned a spot into it)
      lamp.position.set(0, cabH - 0.4, 0.2);
      cab.add(lamp);
      // doors (a centre-opening pair, 0.9 x 2.2 m, as in a real passenger lift): the cab's own, and the landing
      // doors at each stop in the shaft's front wall. They slide apart into the walls, and stay out of the
      // building's merged mesh (laKeep) so they really move: the cab waits at the lobby with its doors and
      // the lobby's open, the top landing's closed; they close before it moves and open where it stops
      const leafMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.7 });
      if (typeof finishMaterial === 'function' && !(typeof graphicsLevel === 'string' && graphicsLevel === 'fast')) finishMaterial(leafMat, 'steel');
      const leafW = doorW / 2, slide = doorW / 2;
      const cabLeaves = [-1, 1].map(k => laBox(cab, leafW, doorH, 0.05, leafMat, k * (leafW / 2 + slide), doorH / 2, cabD / 2 + 0.03));
      const leaves = new THREE.Group();
      leaves.name = name + '-landing-doors';
      leaves.userData.laKeep = true;
      W.group.add(leaves);
      const lz = fz + wall / 2 + 0.04;
      const landLeaves = [-1, 1].map(k => laBox(leaves, leafW, doorH, 0.05, leafMat, cx + k * (leafW / 2 + slide), LA_CURB + doorH / 2, lz));
      const topLeaves = [-1, 1].map(k => laBox(leaves, leafW, doorH, 0.05, leafMat, cx + k * (leafW / 2), yTop + doorH / 2, lz));
      cab.position.set(cx, LA_CURB, cz);
      W.group.add(cab);
      // the lobby as a room: its frame at the entrance, local -z into it (north)
      const lobby = new THREE.Group();
      lobby.position.set(cx, 0, T.z1 + 0.1);
      W.group.add(lobby);
      W.roofs = W.roofs || [];
      W.roofs.push({ group: lobby, roof: new THREE.Group(), D: lobbyD, H: 6.4 });
      const lobbyRoom = { id: name + ':lobby', name: `the ${towerName} lobby`, g: lobby, H: 6.4, camH: 4.4, camOut: 7, lightAt: { x: 0, z: -lobbyD / 2, y: 5.4 }, lightPower: 22, cutIn: true, viewBox: laViewBox(T.x0 + 0.8, T.x1 - 0.8, frontZ, T.z1 - 0.3, LA_CURB, 6.4) };
      const cabRoom = { id: name + ':cab', name: `the ${towerName} lift`, g: cab, camH: laM(1.75), camOut: laM(1.7), camSnap: true, ownLight: true, cutIn: true };
      return {
        cab, x: cx, z: cz, d: cabD, w: cabW, shaft: { w: sw + wall * 2, d: sd + wall * 2, doorW, doorH }, y0: LA_CURB, y1: yTop,
        door: { x: cx, z: T.z1 + 2.0, y: LA_CURB }, lobbyIn: { x: cx, z: T.z1 - 1.5, y: LA_CURB },
        shaftFront: { x: cx, z: fz + 1.2, y: LA_CURB }, roofIn: { x: cx, z: cz + cabD / 2 + 0.4, y: yTop },
        frontZ, stairBackZ: frontZ - stairD * U, core: { liftHalf, stairW, stairD, stairX },
        lobbyRoom, cabRoom, lamp, top: T, towerName,
        doors: { cab: cabLeaves, landing: landLeaves, top: topLeaves, cx, leafW, slide, cabOpen: 1, landOpen: 1, topOpen: 0 }
      };
    }
// Open (1) or close (0) the lift's doors: the cab's, and the landing doors of the stop it stands at ('lobby'
// or 'top'; the other landing's stay shut). About 2 s, as a real lift's doors take.
async function laLiftDoors(L, open, stop) {
      const D = L && L.doors;
      if (!D || !D.cab || !D.cab[0]) return;
      const key = stop === 'top' ? 'topOpen' : stop === 'lobby' ? 'landOpen' : null, leaves = stop === 'top' ? D.top : stop === 'lobby' ? D.landing : null;
      const c0 = D.cabOpen, c1 = open ? 1 : 0, l0 = key ? D[key] : 0, l1 = key ? c1 : l0;
      if (c0 === c1 && l0 === l1) return;
      const set = (ls, f, x0) => ls.forEach((m, i) => { const k = i ? 1 : -1; m.position.x = x0 + k * (D.leafW / 2 + D.slide * f); });
      await laTween(2000, t => {
        const e = t * t * (3 - 2 * t);
        set(D.cab, c0 + (c1 - c0) * e, 0);
        if (leaves) set(leaves, l0 + (l1 - l0) * e, D.cx);
      });
      D.cabOpen = c1;
      if (key) D[key] = l1;
    }

// The room view for the lobby, the lift (its lamp on while he rides), or nothing
function laLiftRoom(L, which) {
      if (laTrip.room) laShowRoomOf(laTrip.room, false);
      L.lamp.intensity = which === 'cab' ? 8 : 0;
      if (which === 'lobby') laShowRoomOf(L.lobbyRoom, true);
      else if (which === 'cab') laShowRoomOf(L.cabRoom, true);
    }
// (There was a picture of the whole tower from across the street here, before he went in and after he came out: four seconds of roofs and sky without him, a cut there
// and a cut back. The view stays with him; the words that stood under it are said as he walks in.)
function laTowerSays(label) { const c = typeof laCaption === 'function' ? laCaption(label, 3800) : null; if (c && c.catch) c.catch(() => {}); }   // (he does not wait for it)

// --- The Tower B penthouse -----------------------------------------------------------------------------------
// Tower B's whole top floor (19.8 x 23.5 m) is a glass-walled penthouse (Tower A's roof has the Sky Lounge),
// laid out round the core in the middle of the floor plate: the lift, which opens straight into it, and the
// fire stair beside it, rising on to the roof. South: the living room (a sofa facing the sea to the west,
// armchairs, a reading corner); west of the core the kitchen and its island; east the dining table; north,
// behind plaster walls, the bedroom, the bathroom, and the study open to the living space. It is for sale
// until he owns it (the long-term plan's laLoftUnlocked, set by the purchase elsewhere); then his name is at
// the lobby door and its lamps are lit, which shows from the street at night. Place id 'penthouse'.
// Real sizes in metres (js/latowerrooms.js has the references): a 3.2 m storey, the lift door 0.9 x 2.2 m.
function laPenthouseOwned() {
      const api = globalThis.keloLongTermApi;
      try { const lt = api && api.loadLongTerm(typeof window !== 'undefined' ? window.localStorage : null); return Boolean(lt && lt.laLoftUnlocked); } catch (e) { return false; }
    }
function* laBuildPenthouse(g, W, tb, h) {
      if (!tb) return;
      const M = laMaterials(), U = LA_U, K = ltrKit(W);
      const kit = laPhReady();
      const RH = kit ? 3.4 : 3.2, floorY = kit ? LA_TOWER_B.roof - laM(LA_PH_EDGE) : h + 1.5, roomH = laM(RH), lot = { ...tb, core: LA_TOWER_B.core };
      // (the new shell, js/lapenthouserooms.js; without its file the old glass room stands on the tower as before)
      const sh2 = kit ? yield* laPhShell(W, floorY) : null;
      { const o = LA_TOWER_B.was; tb = { ...o, cx: (o.x0 + o.x1) / 2, cz: (o.z0 + o.z1) / 2 }; }
      yield;
      // the whole top floor, glass all round; the core rises through the middle of it
      const x0 = tb.x0 + 1, x1 = tb.x1 - 1, len = x1 - x0, half = len / 2, D = (tb.z1 - 1) - (tb.z0 + 1);
      const zS = tb.z1 - 1, Hm = half / U, Dm = D / U;
      const lift = laBuildCoreLift(g, W, lot, h, floorY, null, 'la-penthouse-lift', 'Tower B');
      if (kit) { const m = laPhWarm(W, new THREE.MeshStandardMaterial({ color: 0x9c8262, roughness: 0.5, metalness: 0.3 })); Object.assign(m.userData, { finish: 'brass', keepLook: true, lookWeather: 'none (indoors)' }); lift.doors.top.forEach(o => { o.material = m; }); }   // (up there its doors are of brushed bronze, as sheet A-401 has the metal)
      yield;
      // the room's frame, like a shop's: origin in the middle of the south glass, local -z into the room (north)
      const frame = new THREE.Group();
      frame.name = 'la-penthouse';
      frame.position.set(tb.cx, floorY, zS);
      W.group.add(frame);
      const coreZ = lift.z - zS, sh = lift.shaft;               // the core's middle, local z; its outside size
      const zc = coreZ / U, zf = (lift.frontZ - zS) / U;         // in metres: the shaft's middle, the core's front
      const lh = lift.core.liftHalf, stW = lift.core.stairW, stD = lift.core.stairD;
      const shell = new THREE.Group(), s = ltrIn(shell, 0, 0);
      const hole = m => laShaftCut(m, 0, zc, laShaftSize().w / U, laShaftSize().d / U);
      if (!kit) {
      hole(ltrB(s, 2 * Hm, 0.3, Dm, K.concrete, 0, -0.15, -Dm / 2));
      hole(ltrB(s, 2 * Hm - 0.25, 0.02, Dm - 0.25, K.floor, 0, 0.01, -Dm / 2, { shadow: false }));
      yield;
      // glass on all four sides in steel frames: posts about every 2.5 m, a head and a sill channel
      ltrB(s, 2 * Hm, 3.2, 0.03, K.glass, 0, 1.6, 0, { shadow: false });
      ltrB(s, 2 * Hm, 3.2, 0.03, K.glass, 0, 1.6, -Dm, { shadow: false });
      [-Hm, Hm].forEach(x => ltrB(s, 0.03, 3.2, Dm, K.glass, x, 1.6, -Dm / 2, { shadow: false }));
      const nx = Math.round(2 * Hm / 2.5), nz = Math.round(Dm / 2.5);
      for (let k = 0; k <= nx; k++) [0, -Dm].forEach(z => ltrB(s, 0.1, 3.2, 0.12, K.frame, -Hm + k * 2 * Hm / nx, 1.6, z));
      for (let k = 1; k < nz; k++) [-Hm, Hm].forEach(x => ltrB(s, 0.12, 3.2, 0.1, K.frame, x, 1.6, -k * Dm / nz));
      [0.05, 3.15].forEach(y => { [0, -Dm].forEach(z => ltrB(s, 2 * Hm + 0.1, 0.1, 0.14, K.frame, 0, y, z)); [-Hm, Hm].forEach(x => ltrB(s, 0.14, 0.1, Dm, K.frame, x, y, -Dm / 2)); });
      }
      yield;
      // the lift's shaft (stone, its door in the front) and the fire stair beside it, rising to the roof
      const SK = kit ? { ...K, wallStone: laPhMaterials(W).plaster } : K;   // (in the new one plastered like its other walls)
      const st = sh.w / U, sdp = sh.d / U, t = 0.19;
      ltrB(s, t, RH, sdp, SK.wallStone, -st / 2 + t / 2, RH / 2, zc);
      ltrB(s, t, RH, sdp, SK.wallStone, st / 2 - t / 2, RH / 2, zc);
      ltrB(s, st, RH, t, SK.wallStone, 0, RH / 2, zc - sdp / 2 + t / 2);
      const dW = sh.doorW / U, dH = sh.doorH / U, sideW = (st - dW) / 2;
      [-1, 1].forEach(k => ltrB(s, sideW, RH, t, SK.wallStone, k * (dW / 2 + sideW / 2), RH / 2, zf - t / 2));
      ltrB(s, dW, RH - dH, t, SK.wallStone, 0, dH + (RH - dH) / 2, zf - t / 2);
      [-1, 1].forEach(k => ltrB(s, 0.06, dH, t + 0.04, K.steel, k * dW / 2, dH / 2, zf - t / 2));
      ltrB(s, 0.3, 0.12, 0.04, K.black, 0, dH + 0.18, zf + 0.02); ltrB(s, 0.26, 0.08, 0.01, K.screen, 0, dH + 0.18, zf + 0.045, { shadow: false });
      ltrStairCore(W, ltrInM(s, lh + stW / 2, zf), SK, RH, stW, stD, { noSide: -1 });
      yield;
      // the plaster walls of the private rooms (doors 0.9 m, standing open): along the bedroom and bathroom
      // fronts, between them, and between the bathroom and the study; the kitchen wall west of the core
      const zW = zf - stD - 0.32, bathX0 = -3.5, bedX0 = 1.5;
      if (!kit) {
      ltrWall(ltrInM(s, (bathX0 + Hm) / 2, zW), K, Hm - bathX0, RH, [{ x: -1.2 - (bathX0 + Hm) / 2, w: 0.9 }, { x: 5.1 - (bathX0 + Hm) / 2, w: 0.9 }]);
      [bathX0, bedX0].forEach(x => ltrWall(ltrInM(s, x, (zW - 0.06 - Dm) / 2, Math.PI / 2), K, Dm + zW - 0.06 - 0.06, RH));
      }
      const kz0 = zf + 1.4, kz1 = zW + 1.1;                      // the kitchen wall's ends (metres, local z)
      if (!kit) ltrWall(ltrInM(s, -lh - 0.07, (kz0 + kz1) / 2, Math.PI / 2), K, kz0 - kz1, RH);
      if (!kit) ltrB(s, 5.0 - 0.12, 0.015, Dm + zW - 0.12, K.tile, (bathX0 + bedX0) / 2, 0.025, (zW - 0.06 - Dm) / 2, { shadow: false });  // the bathroom's floor
      if (!kit) ltrB(s, 5.0 - 0.12, 2.0, 0.02, K.frosted, (bathX0 + bedX0) / 2, 1.0, -Dm + 0.06, { shadow: false });                         // frosted film on its glass
      laMergeStatic(shell);
      frame.add(shell);
      yield;
      // the roof (hides while he is in): the slab, a plaster ceiling with downlights; on top the crown: a parapet,
      // the lift's overrun, the stair's bulkhead with its roof door and lamp, the plant, vents, the spire and beacon
      const roof = kit ? sh2.roof : new THREE.Group(), r = ltrIn(kit ? new THREE.Group() : roof, 0, 0);
      if (!kit) {
      ltrB(r, 2 * Hm + 0.4, 0.35, Dm + 0.4, K.concrete, 0, 3.375, -Dm / 2);
      ltrB(r, 2 * Hm - 0.1, 0.02, Dm - 0.1, K.plaster, 0, 3.19, -Dm / 2, { shadow: false });
      for (let x = -Hm + 1.5; x < Hm - 0.5; x += 1.8) for (let z = -1.5; z > -Dm + 0.8; z -= 1.8) ltrC(r, 0.09, 0.09, 0.02, K.downlight, x, 3.175, z, 10, { shadow: false });
      const rt = 3.55;
      ltrB(r, 2 * Hm, 0.02, Dm, K.gravel, 0, rt + 0.01, -Dm / 2, { shadow: false });
      [[0, 0.1, 2 * Hm + 0.4, 0], [0, -Dm - 0.1, 2 * Hm + 0.4, 0], [-Hm - 0.1, -Dm / 2, Dm + 0.4, 1], [Hm + 0.1, -Dm / 2, Dm + 0.4, 1]].forEach(([x, z, l, sd]) => {
        ltrB(r, sd ? 0.25 : l, 1.07, sd ? l : 0.25, K.concrete, x, rt + 0.535, z);
        ltrB(r, sd ? 0.32 : l + 0.06, 0.06, sd ? l + 0.06 : 0.32, K.frame, x, rt + 1.1, z);
      });
      ltrB(r, st, 1.8, sdp, K.concrete, 0, rt + 0.9, zc);                              // the lift overrun
      const bx = lh + stW / 2, bz = zf - stD / 2;
      ltrB(r, stW, 2.6, stD, K.concrete, bx, rt + 1.3, bz);                            // the stair bulkhead
      ltrB(r, stW + 0.2, 0.12, stD + 0.2, K.frame, bx, rt + 2.66, bz);
      ltrB(r, 0.9, 2.1, 0.05, K.doorSteel, bx, rt + 1.05, zf + 0.03);
      ltrC(r, 0.06, 0.06, 0.12, K.bulb, bx + 0.7, rt + 2.35, zf + 0.12, 8, { shadow: false });
      ltrB(r, 0.16, 0.2, 0.08, K.black, bx + 0.7, rt + 2.4, zf + 0.04);
      laPolRooftopUnits(r, 2 * Hm * 0.6, Dm * 0.5, rt, { cx: -Hm * 0.35, cz: -Dm * 0.72, count: 2, ducts: true, uw: 2.6, uh: 1.4, ud: 1.9 });
      [[-7, -4], [7, -5], [6, -19], [-6, -20]].forEach(([x, z]) => { ltrC(r, 0.12, 0.12, 0.7, K.steel, x, rt + 0.35, z, 10); ltrC(r, 0.22, 0.22, 0.1, K.steel, x, rt + 0.75, z, 12); });
      ltrC(r, 0.09, 0.15, 4.0, K.steel, -0.5, rt + 1.8 + 2.0, zc, 8);
      laMergeStatic(roof);
      const beacon = laPolNightMat(W, { color: 0x450a0a, emissive: 0xff2020, on: 2.6, day: 0.25 });
      laCyl(roof, 0.24, 0.24, 0.35, beacon, -0.5 * U, laM(rt + 5.95), coreZ, 8, { shadow: false });
      frame.add(roof);
      }
      W.roofs = W.roofs || [];
      W.roofs.push({ group: frame, roof, frontExtra: kit ? sh2.up : undefined, D, H: floorY + roomH });
      yield;
      // the rooms (merged, shown when near)
      const room = laInteriorGroup(frame, 0), m = ltrIn(room, 0, 0);
      yield;
      // living room (south-west): a 2.6 m sofa facing the sea (west), two armchairs, a coffee table, a rug, lamps
      const sofa = { x: -4.0, z: -3.6 };
      const kitZ = (kz0 + kz1) / 2, islandX = -lh - 0.43 - 1.45 - 0.48;      // (a 1.1 m aisle between the run and the island)
      // (the great room of the new penthouse is a model of its own, js/lapenthouserooms.js; without it these)
      if (!kit) {
      ltrRug(ltrInM(m, -5.6, sofa.z), K, 4.4, 3.4);
      ltrSofa(ltrInM(m, sofa.x, sofa.z, -Math.PI / 2), K, 2.6, K.fabric, K.fabricLight);
      ltrCoffeeTable(ltrInM(m, -5.8, sofa.z, Math.PI / 2), K, 1.2, 0.6);
      ltrArmchair(ltrInM(m, -5.8, -6.0, 0), K, K.fabricBlue);
      ltrArmchair(ltrInM(m, -5.8, -1.2, Math.PI), K, K.fabricBlue);
      ltrSideTable(ltrInM(m, -4.0, -5.3), K);
      ltrFloorLamp(ltrInM(m, -3.85, -1.85), K);
      [[-Hm + 0.6, -0.7], [-Hm + 0.6, -7.6], [Hm - 0.6, -0.7], [Hm - 0.6, -7.2], [Hm - 0.6, zW + 0.6]].forEach(([x, z]) => ltrPlant(ltrInM(m, x, z), K, 1.7));
      yield;
      // the reading corner (south-east): two armchairs facing out, a side table, a lamp, a rug
      ltrRug(ltrInM(m, 5.4, -2.9), K, 3.0, 2.2, K.rugDark, K.rug);
      [4.6, 6.2].forEach(x => ltrArmchair(ltrInM(m, x, -2.6, 0), K, K.fabricRust));
      ltrSideTable(ltrInM(m, 5.4, -2.6), K, 0.5);
      ltrFloorLamp(ltrInM(m, 3.7, -2.7), K);
      yield;
      // the kitchen along its wall west of the core, the island and its stools, pendants over it
      ltrKitchen(ltrInM(m, -lh - 0.13 - 0.3, kitZ, -Math.PI / 2), K, Math.min(5.2, kz0 - kz1 - 0.2));
      ltrIsland(ltrInM(m, islandX, kitZ, -Math.PI / 2), K, 2.6);
      [-0.9, 0, 0.9].forEach(dz => ltrPendant(m, K, islandX + 0.1, kitZ + dz, 3.2, 1.05));
      yield;
      // dining (east of the stair): a table for six under two pendants
      const din = { x: 6.9, z: (zf + zW) / 2 + 0.3 };
      ltrDining(ltrInM(m, din.x, din.z, Math.PI / 2), K, 2.2);
      [-0.6, 0.6].forEach(dz => ltrPendant(m, K, din.x, din.z + dz, 3.2, 1.0));
      yield;
      }
      // the bedroom (north-east): a king bed, its head on the bathroom wall facing east, nightstands, a bench,
      // a wardrobe on the front wall, an armchair by the glass, a rug
      const bedZ = (zW - Dm) / 2, bedX = bedX0 + 0.06 + 0.14 + 2.03 / 2;
      if (!kit) {   // (in the new one he sleeps and washes on the upper floor, js/lapenthouserooms.js laPhSpots)
      ltrRug(ltrInM(m, bedX + 0.8, bedZ, Math.PI / 2), K, 3.4, 3.0);
      ltrBed(ltrInM(m, bedX, bedZ, Math.PI / 2), K);
      [-1, 1].forEach(sd => ltrNightstand(ltrInM(m, bedX0 + 0.33, bedZ + sd * 1.3, Math.PI / 2), K));
      ltrWardrobe(ltrInM(m, 7.6, zW - 0.06 - 0.31, Math.PI), K, 3.0);
      ltrArmchair(ltrInM(m, Hm - 1.0, -Dm + 1.2, Math.PI * 0.85), K, K.fabricLight, K.fabricBlue);
      ltrFloorLamp(ltrInM(m, Hm - 0.4, -Dm + 0.5), K);
      yield;
      // the bathroom: the vanity on the bedroom wall, the toilet, a walk-in shower, a freestanding tub at the
      // frosted glass, a towel rail
      ltrVanity(ltrInM(m, bedX0 - 0.06 - 0.27, zW - 2.2, -Math.PI / 2), K, 2.0);
      ltrToilet(ltrInM(m, bathX0 + 0.06 + 0.32, zW - 1.2, Math.PI / 2), K);
      ltrShower(ltrInM(m, bathX0 + 0.06 + 0.72, -Dm + 0.7), K, 1.4, 1.2);
      ltrTub(ltrInM(m, -0.4, -Dm + 1.0), K);
      ltrTowelRail(m, K, bathX0 + 0.08, zW - 3.6, Math.PI / 2);
      }
      yield;
      // the study (north-west, open to the living room): a desk facing the glass, a bookcase on the bathroom
      // wall, a leather reading chair and its lamp
      if (!kit) {   // (the library and the dining table stand here in the new one)
      ltrDesk(ltrInM(m, (bathX0 - Hm) / 2, -Dm + 1.0), K);
      ltrBookcase(ltrInM(m, bathX0 - 0.06 - 0.2, (zW - Dm) / 2, -Math.PI / 2), K, 3.2, 2.4);
      ltrArmchair(ltrInM(m, -Hm + 1.2, zW - 1.2, Math.PI * 0.7), K, K.leather, K.leather);
      ltrFloorLamp(ltrInM(m, -Hm + 0.5, zW - 0.4), K);
      }
      yield;
      // the room's own light after dark (and the lamps' glow), visible from the street
      // (the new one's own surfaces are lit by its ceiling lamps in their shader, js/lapenthouselook.js; this one is for what else stands there, low enough to end under the roof: from the ceiling it lit the helipad's drum and the windbreak through the slab)
      // (the new one is lit by its own lamps, js/lapenthouselook.js laPhWarm: a light of its own hung there without a lamp and burnt a white spot into the library's edge)
      if (!kit) ltrRoomLight(W, frame, -2.5 * U, 2.9 * U, -6 * U, 34, 18 * U);
      yield;
      // the lamps and ceiling light lines once it is his (they show from the street at night)
      const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.6 });
      [-Dm * 0.2, -Dm * 0.8].forEach(z => ltrB(r, 2 * Hm - 2, 0.03, 0.18, lampMat, 0, 3.17, z, { shadow: false }));
      yield;
      // for sale: a sign over the lobby entrance and a banner on the penthouse's south glass; his name once his
      const sale = laPolSignNight(W, 'PENTHOUSE · FOR SALE', laM(2.4), laM(0.45), { bg: '#b91c1c', fg: '#ffffff', on: 0.8, day: 0.1, family: 'Arial Black, Arial, sans-serif' });
      laSignBack(sale); sale.position.set(lift.door.x, LA_CURB + laM(2.6) + 0.7, lot.z1 + 0.2); W.group.add(sale);
      const banner = laPolSignNight(W, 'PENTHOUSE FOR SALE', laM(8.0), laM(1.2), { bg: '#b91c1c', fg: '#ffffff', on: 0.9, day: 0.15, family: 'Arial Black, Arial, sans-serif' });
      laSignBack(banner); banner.position.set(laM(6), roomH * 0.55, 0.08);
      // (on the new one it hangs on the south glass, over the door to the fire pit)
      if (kit) { const p = laPhXZ(5.4, 22.05); banner.position.set(p.x - tb.cx, laM(3.05), p.z - zS); }
      frame.add(banner);
      const plate = laPolSignNight(W, 'PENTHOUSE · KELO-1', laM(2.4), laM(0.45), { bg: '#1e293b', fg: '#fde68a', on: 1.4, day: 0.2, family: 'Arial, sans-serif' });
      laSignBack(plate); plate.position.copy(sale.position); W.group.add(plate);
      yield;
      // where he goes in it (metres, local): out of the lift, the kitchen, the sofa, the south glass
      const spots = {
        out: { x: 0, z: zf + 1.6 }, hall: { x: -2.5, z: zf + 2.1 }, kitchen: { x: islandX + 0.95, z: kitZ - 0.625 }, spout: 0.735,   // (at the espresso machine, the middle of the run)
        living: { x: -4.95, z: -7.0 }, sofaFront: { x: -4.95, z: sofa.z }, seat: { x: -4.08, z: sofa.z }, glass: { x: -4.95, z: -0.9 },
        // (to the bed: before the core, past the stair and the dining table, in at the bedroom's door, up to the bed's south side)
        toBed: [{ x: 5.0, z: zf + 2.1 }, { x: 5.1, z: zW + 0.7 }, { x: 5.1, z: zW - 0.7 }], byBed: { x: bedX + 0.1, z: bedZ + 0.965 + 0.5 }, inBed: { x: bedX - 0.62, z: bedZ + 0.42 }, bedView: { x: bedX + 2.4, z: bedZ + 2.5 }
      };
      yield;
      // (the room's light in front of the lift door, not in the middle of the floor plate, which is the core)
      const ph = { id: 'penthouse', name: 'the Tower B Penthouse', g: frame, H: floorY + roomH, camH: 11, camOut: 10, cutIn: true, viewBox: kit ? laPhViewBox(floorY) : laViewBox(x0, x1, tb.z0 + 1, zS, floorY, floorY + roomH), lightAt: { x: 0, z: laM(zf + 2.5), y: kit ? floorY + laM(2.6) : floorY + roomH - 0.8 }, lightPower: kit ? 8 : 30,
        sofa: { x: laM(sofa.x), z: laM(sofa.z) }, bed: { x: laM(bedX), z: laM(bedZ) }, half, D, coreZ, coreFront: laM(zf + 1.2), lift, terrace: kit, signs: { sale, banner, plate }, lampMat, spots };
      if (kit) { if (lift.cabRoom) lift.cabRoom.camGone = 3.2;   // (4.2 u out of it he turns off behind the wall: the lens stood in the cab for four seconds, then jumped)
        ph.spots = laPhSpots(spots); ph.padWay = () => laPhPadWay(ph); const a = laPhXZ(0, 0), b = laPhXZ(30, 24.6); ph.camBox = new THREE.Box3(new THREE.Vector3(a.x + LA_ORIGIN.x, floorY, a.z + LA_ORIGIN.z), new THREE.Vector3(b.x + LA_ORIGIN.x, floorY + laM(7.2), b.z + LA_ORIGIN.z)); }   // (both floors: the lens is in the room with him upstairs too)
      if (kit && typeof laHeliBuild === 'function') laHeliBuild(W, floorY);   // (his helicopter on the pad: js/laheli.js)
      W.penthouse = ph;
      laGlassRoom(W, 'penthouse', ph.viewBox, frame, [], [laLiftWell(lift)]);
      let owned = null, next = 0;
      const showOwner = () => {
        const now = laPenthouseOwned();
        if (now === owned) return;
        owned = now;
        sale.visible = banner.visible = !owned;
        plate.visible = owned;
      };
      showOwner();
      W.ticks.push(tt => {
        if (tt < next) return;
        next = tt + 2;
        showOwner();
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
        lampMat.emissiveIntensity = owned ? 0.4 + 1.8 * dark : 0;
      });
    }

// The penthouse's spots (metres in its frame) as LA-local points at its floor
function laPhAt(ph, p) {
      const q = laShopToLocal(ph, laM(p.x), laM(p.z));
      return { x: q.x, z: q.z, y: ph.g.position.y + laM(p.y || 0) };   // (y: over the main floor)
    }
// Up through the lobby and the lift into the penthouse, and back down and out (each part framed by the room
// view: the lobby, the lift, the penthouse)
async function laPenthouseUp(ph) {
      const L = ph.lift;
      laLiftRoom(L, 'lobby');
      await laWalkLocal([L.lobbyIn, L.shaftFront, { x: L.x, z: L.z, y: L.y0 }], 1.2);
      laFace(0);
      laLiftRoom(L, 'cab');
      state.moodTitle = 'Riding the lift up Tower B';
      await laSkyLiftRide(L, true);
      laLiftRoom(L, null);
      laShowRoomOf(ph, true);
      await laWalkLocal([laPhAt(ph, ph.spots.out)], 1.2);
    }
async function laPenthouseDown(ph) {
      const L = ph.lift;
      await laWalkLocal([laPhAt(ph, ph.spots.out), { x: L.x, z: L.z, y: L.y1 }], 1.2);
      laFace(0);
      laShowRoomOf(ph, false);
      state.moodTitle = 'Taking the lift down Tower B';
      laLiftRoom(L, 'cab');
      await laSkyLiftRide(L, false);
      laLiftRoom(L, 'lobby');
      state.moodTitle = 'Leaving Tower B';
      await laWalkLocal([L.shaftFront, L.lobbyIn, L.door], 1.2);
      laLiftRoom(L, null);
    }
// Sit down on a seat at `seat` (LA-local, its height y) from where he stands, and back up after ms
// key: the sit's job (la.penthouse.visit, la.skylounge). Its time sat is kept in the save (state.la.sit), so a
// reload part-way through carries the same sit on next time instead of starting it over.
async function laSitFor(seat, ms, key = null, act = 'sit') {
      const x0 = indoorTrip.pos.x, z0 = indoorTrip.pos.z, y0 = indoorTrip.pos.y;
      const sy = seat.y - (KELO_LEG_Y - KELO_THIGH_R), sx = seat.x + LA_ORIGIN.x, sz = seat.z + LA_ORIGIN.z;
      await laTakeSeat({ x: sx, y: sy, z: sz }, act);
      const L = key && typeof laState === 'function' ? laState() : null;
      const prev = L && L.sit && L.sit.key === key ? Math.max(0, Number(L.sit.doneMs) || 0) : 0;
      if (L) L.sit = { key, doneMs: prev };
      for (let left = Math.max(key ? 0 : ms, ms - prev); left > 0;) {
        const d = Math.min(left, 20000);
        await laWait(d);
        if (typeof laCalledHome === 'function' && laCalledHome()) break;
        left -= d;
        if (L && L.sit) { L.sit.doneMs += d; if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
      }
      if (L) L.sit = null;
      await laLeaveSeat({ x: x0, y: y0, z: z0 }, act);
    }

// His own bed up there (js/jobtimes.js la.penthouse.rest): the first time he is in it (not in the morning: he lay down at 7:33, up since 7:00), and when he is tired or it is night. The time slept is kept
// like a sit's (state.la.sit), and he gets up rested. inBed is where his head lies
const LA_BED = { top: 0.655, back: 0.2, head: 2.02 };   // (m: what he lies on, over the floor; units: his back from his middle, his head's middle from his soles)
function laPenthouseTired() { const h = typeof worldNow === 'function' ? worldNow().hour : 12; return laState().sit?.key === 'la.penthouse.rest' || (!laState().sleptAt && h >= 12) || state.health < 65 || h >= 20.5 || h < 6; }
async function laPenthouseSleep(W, ph) {
      const S = ph.spots, A = p => laPhAt(ph, p), L = laState(), key = 'la.penthouse.rest', head = A(S.inBed), before = state.health;
      await laWalkLocal([...S.toBed.map(A), A(S.byBed)], 1.2);
      const stood = { ...indoorTrip.pos }, yaw = S.bedYaw ?? laShopYaw(ph, Math.PI / 2), at = { x: head.x + LA_ORIGIN.x + Math.sin(yaw) * LA_BED.head, y: head.y + laM(LA_BED.top) + LA_BED.back, z: head.z + LA_ORIGIN.z + Math.cos(yaw) * LA_BED.head };
      laFace(yaw);
      await laWait(500);
      state.moodEmoji = '😴'; state.moodTitle = 'Asleep in his penthouse'; state.speechBubble = 'Zzz...';
      const pose = () => keloAction('sleep');
      keloBedAt(at, yaw, head.y, laM(0.545), -1);   // (0.965 to the bed's edge, he lies 0.42 to that side)
      Object.assign(indoorTrip.pos, at); indoorTrip.lean = -Math.PI / 2; indoorTrip.pose = pose; indoorTrip.inBed = true; state.isSleeping = true;
      const eye = A(S.bedView), v = (p, y) => new THREE.Vector3(p.x + LA_ORIGIN.x, head.y + laM(y), p.z + LA_ORIGIN.z);   // (the lens stood over his feet, he out of the picture)
      setTimeout(() => { if (indoorTrip.pose === pose && !laTrip.abort) laTrip.shot = { pos: v(eye, 2.1), look: v(head, 0.9).lerp(new THREE.Vector3(at.x, at.y, at.z), 0.4) }; }, 2600 * LA_TIME_SCALE);
      try {
        const prev = L.sit && L.sit.key === key ? Math.max(0, Number(L.sit.doneMs) || 0) : 0, all = jobMs(key);
        L.sit = { key, doneMs: prev };
        for (let left = all - prev; left > 0 && !laCalledHome(); left -= 5000) {
          await laWait(Math.min(left, 5000));
          L.sit.doneMs += 5000; state.health = Math.max(state.health, before + (100 - before) * Math.min(1, L.sit.doneMs / all));
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        }
        L.sit = null; L.sleptAt = Date.now();
      } finally { if (indoorTrip.pose === pose) indoorTrip.pose = null; indoorTrip.inBed = false; indoorTrip.lean = 0; laTrip.shot = null; state.isSleeping = false; Object.assign(indoorTrip.pos, stood); }
      state.moodEmoji = '🌅'; state.moodTitle = 'Up again in his penthouse'; state.speechBubble = 'I slept above the whole city. I feel brand new.';
      await laWait(5900);   // (the clip brings him to his feet beside it)
      await laWalkLocal(S.toBed.slice().reverse().map(A), 1.2);
    }

// A visit to his penthouse (only once it is his): the tower from the street, in through the lobby to the
// central lift, up into the penthouse, a coffee made in the kitchen, a sit on the sofa looking out to sea, a
// look out of the south glass, and back down.
async function laVisitPenthouse(W) {
      const ph = W && W.penthouse;
      if (!ph || !laPenthouseOwned()) return;
      const L = ph.lift, S = ph.spots, A = p => laPhAt(ph, p);
      if (!(await laGoTo('penthouse', W))) return;
      if (!(await laPhStands(W))) return;   // (its rooms are built when he comes near: js/lapenthouserooms.js)
      const t0 = Date.now();   // js/jobtimes.js la.penthouse.visit
      try {
        state.moodEmoji = '🏙️';
        state.moodTitle = 'Going up to his penthouse';
        state.speechBubble = 'Home, high above LA!';
        laTowerSays('🏙️ Tower B: his penthouse is the top floor');
        laKitchenCup(ph);
        await laPenthouseUp(ph);
        state.moodTitle = 'In his penthouse';
        const tired = laPenthouseTired();
        if (tired) await laPenthouseSleep(W, ph);
        // the kitchen: a coffee from the machine on the counter
        await laWalkLocal([A(S.hall), A(S.kitchen)], 1.2);
        laFace(S.kitchenYaw ?? laShopYaw(ph, Math.PI / 2));
        state.moodTitle = 'Making a coffee in his kitchen';
        await laKitchenCoffee(ph);
        // the sofa, facing west to the sea
        await laWalkLocal([A(S.hall), A(S.living), A(S.sofaFront)], 1.2);
        laFace(S.sofaYaw ?? laShopYaw(ph, -Math.PI / 2));
        state.moodTitle = 'Relaxing in his penthouse';
        state.speechBubble = 'The whole of LA out of my own window…';
        const seat = A(S.seat);
        if (tired) await laSitFor({ x: seat.x, z: seat.z, y: ph.g.position.y + laM(0.45) }, 20000);   // (he has slept: a short sit)
        else
        // he sits with the view for the visit's time (the rest of the visit, about 40 s of it, comes after)
        await laSitFor({ x: seat.x, z: seat.z, y: ph.g.position.y + laM(0.45) }, Math.max(8000, (typeof laJobLeft === 'function' ? laJobLeft('la.penthouse.visit', t0) : 0) / (LA_TIME_SCALE || 1) - 40000), 'la.penthouse.visit');
        await laWalkLocal([A(S.living), A(S.glass)], 1.2);
        laFace(laShopYaw(ph, 0));
        state.speechBubble = 'The ocean on one side, the hills on the other.';
        await laWait(3000);
        if (ph.terrace && !tired && !laCalledHome()) {   // (two of its rooms, others each time, or the one he was asked for: js/lapenthouseuse.js)
          await laWalkLocal([A(S.living), A(S.hall)], 1.2); const wish = laState().phWish; if (wish !== 'pad') laState().phWish = null; await laPhRoomsRound(W, ph, laPhPick(laState().phRound || 0, wish)); await laWalkLocal([A(S.living), A(S.glass)], 1.2);
        }
        const pad = ph.terrace && laPhPadTime(); laState().phRound = (laState().phRound || 0) + 1;   // (up to the helipad: js/lapenthouseway.js)
        if (pad) { await laWalkLocal([A(S.living), A(S.hall)], 1.2); await laPhPadVisit(W, ph); }
        else if (ph.terrace) { await laPhOutside(W, ph); await laWalkLocal([A(S.glass)], 1.2); }   // (the pool, a lounger or the fire: js/lapenthouserooms.js)
        state.moodTitle = 'Leaving his penthouse';
        await laWalkLocal(pad ? [A(S.hall)] : [A(S.living), A(S.hall)], 1.2);
        await laPenthouseDown(ph);
        state.happiness = Math.min(100, (state.happiness || 0) + 8);
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 10);
      } finally {
        indoorTrip.pose = null;
        L.lamp.intensity = 0;
        if (laTrip.room) laShowRoomOf(laTrip.room, false);
      }
    }

// Seeing it before he buys it (js/lapenthouse.js): the same way up as a visit (the tower from the street, in
// through the lobby to the central lift, up into the penthouse), a look round the living room to the south
// glass, then pay() up there; then back down and out. { up: he stood in it, paid: what pay() said }.
async function laPenthouseViewing(W, pay) {
      const ph = W && W.penthouse;
      if (!ph || !ph.lift) return { up: false, paid: false };
      const L = ph.lift, S = ph.spots, A = p => laPhAt(ph, p);
      let up = false, paid = false;
      try {
        state.moodEmoji = '🏙️';
        state.moodTitle = 'Going up to see the penthouse';
        laTowerSays('🏙️ Tower B: the penthouse for sale is the top floor');
        if (!(await laPhStands(W))) return { up: false, paid: false };
        laKitchenCup(ph);
        await laPenthouseUp(ph);
        up = true;
        state.moodTitle = 'Looking round the penthouse';
        await laWalkLocal([A(S.hall), A(S.kitchen)], 1.2);
        laFace(S.kitchenYaw ?? laShopYaw(ph, Math.PI / 2));
        await laWait(2500);
        await laWalkLocal([A(S.hall), A(S.living), A(S.glass)], 1.2);
        laFace(laShopYaw(ph, 0));
        state.speechBubble = 'The ocean on one side, the hills on the other.';
        await laWait(4000);
        paid = Boolean(typeof pay === 'function' && pay());
        await laWait(2500);
        state.moodTitle = paid ? 'Leaving his penthouse' : 'Leaving the penthouse';
        await laWalkLocal([A(S.living), A(S.hall)], 1.2);
        await laPenthouseDown(ph);
      } finally {
        indoorTrip.pose = null;
        L.lamp.intensity = 0;
        if (laTrip.room) laShowRoomOf(laTrip.room, false);
      }
      return { up, paid };
    }

// Ride the cab between its stops, carrying him (he stands in the middle). The doors close first (the cab's
// and the landing's where it stands) and open at the stop (the cab's and that landing's). A real high-rise
// lift's motion: 1.0 m/s² up to 6 m/s (a tower over 60 m; 2.5 m/s below), cruise, and the same down to the stop.
const LA_LIFT_ACC = 1.0, LA_LIFT_FAST = 6, LA_LIFT_SLOW = 2.5;   // m/s², m/s
function laLiftProfile(H) {
      const a = LA_LIFT_ACC, v = H > 60 ? LA_LIFT_FAST : LA_LIFT_SLOW;
      if (H >= v * v / a) return { T: H / v + v / a, a, v, H };
      const vp = Math.sqrt(H * a);
      return { T: 2 * vp / a, a, v: vp, H };
    }
function laLiftAt(P, t) {
      const ta = P.v / P.a, T = P.T;
      if (t <= ta) return 0.5 * P.a * t * t;
      if (t >= T - ta) { const r = Math.max(0, T - t); return P.H - 0.5 * P.a * r * r; }
      return 0.5 * P.a * ta * ta + P.v * (t - ta);
    }
async function laSkyLiftRide(L, up) {
      const ya = up ? L.y0 : L.y1, yb = up ? L.y1 : L.y0;
      await laLiftDoors(L, false, up ? 'lobby' : 'top');
      const P = laLiftProfile(Math.abs(yb - ya) / LA_U);
      if (laTrip.abort) throw new Error('aborted');
      // (js/basements.js tripRide: the car and he move in the frame that draws them; he was a frame behind it, 10 cm at full speed)
      await tripRide(P.T * 1000, (e, k) => {
        const m = laLiftAt(P, k * P.T), y = ya + Math.sign(yb - ya) * m * LA_U;
        L.cab.position.y = y;
        indoorTrip.pos.y = y;
      });
      if (laTrip.abort) throw new Error('aborted');
      await laLiftDoors(L, true, up ? 'top' : 'lobby');
    }

// The Sky Lounge: up the lift, out into the lounge, to the rail and its binoculars, a sit in a lounge chair
// facing the view, and back down
async function laVisitSkyLounge(W) {
      const p = W && W.places && W.places.skyLounge, L = W && W.skyLift, R = W && W.skyLounge;
      if (!p || !L || !R) return;
      if (!(await laGoTo('skyLounge', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.skylounge
      const at = (x, z, y) => ({ x, z, y });
      const P = (x, z) => { const q = laShopToLocal(R, laM(x), laM(z)); return { x: q.x, z: q.z, y: R.g.position.y }; };
      const S = R.m, bino = S.binos[0], seat = S.seats[S.seats.length - 1];
      try {
        state.moodEmoji = '🏙️';
        state.moodTitle = 'Taking the lift up Tower A';
        state.speechBubble = 'Up to the Sky Lounge!';
        laTowerSays('🏙️ Tower A: the Sky Lounge is on the roof');
        laLiftRoom(L, 'lobby');
        await laWalkLocal([L.lobbyIn, L.shaftFront, at(L.x, L.z, L.y0)], 1.2);
        laFace(0);
        laLiftRoom(L, 'cab');
        await laSkyLiftRide(L, true);
        // the lift opens straight into the lounge
        laLiftRoom(L, null);
        laShowRoomOf(R, true);
        await laWalkLocal([L.roofIn, P(0, S.exitIn.z)], 1.2);
        state.moodTitle = 'At the Tower A Sky Lounge';
        if (typeof laCaption === 'function') laCaption('Tower A Sky Lounge Observatory — panoramic view over Los Angeles', 2400);
        await laWalkLocal([P(1.8, -5.2), P(bino, -S.Dm + 1.3)], 1.2);
        laFace(0);
        indoorTrip.pose = () => keloAction('inspect');
        state.speechBubble = 'You can see all the way to the ocean from up here!';
        await laWait(4200);
        indoorTrip.pose = null;
        // a sit in the lounge chair at the west end, facing the view
        await laWalkLocal([P(bino, -6.6), P(seat.x + 0.75, -6.6), P(seat.x + 0.75, seat.z - 0.65), P(seat.x, seat.z - 0.65)], 1.2);   // (on and off it from the front: from beside it he went through its arm)
        laFace(0);
        state.moodTitle = 'Taking in the view from the Sky Lounge';
        const sp = P(seat.x, seat.z);
        await laSitFor({ x: sp.x, z: sp.z, y: R.g.position.y + laM(0.46) }, Math.max(6000, (typeof laJobLeft === 'function' ? laJobLeft('la.skylounge', t0) : 0) / (LA_TIME_SCALE || 1) - 40000), 'la.skylounge');
        laLeaving(W, 'skyLounge');
        await laWalkLocal([P(seat.x + 0.75, seat.z - 0.65), P(seat.x + 0.75, -6.6), P(1.8, -5.2), P(0, S.exitIn.z)], 1.2);
        laShowRoomOf(R, false);
        await laWalkLocal([L.roofIn, at(L.x, L.z, L.y1)], 1.2);
        laFace(0);
        state.moodTitle = 'Taking the lift down';
        laLiftRoom(L, 'cab');
        await laSkyLiftRide(L, false);
        laLiftRoom(L, 'lobby');
        state.moodTitle = 'Leaving Tower A';
        await laWalkLocal([L.shaftFront, L.lobbyIn, at(p.door.x, p.door.z, LA_CURB)], 1.2);
        laLiftRoom(L, null);
      } finally {
        indoorTrip.pose = null;
        L.lamp.intensity = 0;
        if (laTrip.room) laShowRoomOf(laTrip.room, false);
      }
      state.wonderLevel = Math.min(100, (state.wonderLevel || 0) + 10);
      state.happiness = Math.min(100, (state.happiness || 0) + 6);
      if (typeof awardScrapbookStamp === 'function') awardScrapbookStamp('la_skylounge', 'LA Sky Lounge Observatory', '🏙️', 'Rode the lift up Tower A to the rooftop lounge.');
    }

// A bank as Los Angeles has them from between the wars: panels of cast stone, a portico of six fluted columns under a cornice with dentils,
// tall bronze windows, and a cash machine on the sidewalk. The columns, cornice, windows and machine are the street kit's (js/lapatio.js)
function laBuildBank(g, W, L, front) {
      const M = laMaterials(), stone = laFloor('cast', { color: 0xddd4c3 }), wall = laFloor('castforms', { color: 0xcfc6b5, own: true }), foot = laFloor('cast', { color: 0xc4bcad });
      const h = 12, x = L.cx, z = L.cz;
      // the front faces west (onto the plaza); the portico and steps stay inside the lot, off the sidewalk
      laBox(g, L.w - 4, h, L.d - 1, wall, x + 1.5, h / 2, z);
      const fx = L.x0 + 3.5, z0 = L.z0 + 0.5, z1 = L.z1 - 0.5;
      laBox(g, L.w - 3.8, 1.1, L.d - 0.8, foot, x + 1.5, 0.55, z); laBox(g, L.w - 3.7, 0.1, L.d - 0.7, stone, x + 1.5, 1.15, z);   // (its foot, a dark course with a pale one over it)
      const bankWin = laPolNightMat(W, { color: 0x455a6e, emissive: 0xffe4a8, on: 0.85, day: 0, roughness: 0.15 }), kit = laPatioSet(g, 'bank-' + (front ? 'north' : 'south'), { stone }), bay = (L.d - 5) / 5, wEnd = -Math.PI / 2;
      for (let k = 0; k < 6; k++) kit.piece('column', fx - 1.4, 1.0, L.z0 + 2.5 + k * bay, wEnd);
      // what they carry: an architrave in two steps, the frieze with the bank's name, and the cornice round its three sides
      const top = h + 0.55, foot0 = top - 0.62 * LA_U; laBox(g, 2.1, 0.5, z1 - z0 - 0.1, stone, fx - 1.05, 10.85, z); laBox(g, 2.2, top - 11.0, z1 - z0, stone, fx - 1.1, (top + 11.0) / 2, z);
      const crown = (x0, za, x1, zb, ry) => { const l = Math.hypot(x1 - x0, zb - za), n = Math.max(1, Math.round(l / LA_U)), c = l / n; for (let i = 0; i < n; i++) kit.piece('cornice', x0 + (x1 - x0) * (i + 0.5) / n, foot0, za + (zb - za) * (i + 0.5) / n, ry, {}, [c, LA_U, LA_U]); };
      crown(fx - 2.2, z0, fx - 2.2, z1, wEnd); crown(fx - 2.2, z1, fx, z1, 0); crown(fx - 2.2, z0, fx, z0, Math.PI);
      [[z0, -1], [z1, 1]].forEach(([q, sd]) => laBox(g, 0.86, 0.3, 0.86, stone, fx - 2.63, top - 0.15, q + sd * 0.43, { shadow: false }));   // (the corners between them)
      // tall windows in bronze, one to a bay beside the door, three down either side
      const pane = (px, pz, ry, sill) => { kit.piece('bankwin', px, sill, pz, ry); laBox(g, ry === wEnd ? 0.1 : 3.3, 4.75, ry === wEnd ? 3.3 : 0.1, bankWin, px, sill + 1.9 + 2.375, pz, { shadow: false }); };
      [0, 1, 3, 4].forEach(k => pane(fx - 0.01, L.z0 + 2.5 + (k + 0.5) * bay, wEnd, 2.0));
      [-1, 1].forEach(sd => { for (let k = -1; k <= 1; k++) pane(x + 2 + k * 8.4, z + sd * (L.d / 2 - 0.49), sd > 0 ? 0 : Math.PI, 2.0); });
      kit.piece('doorcase', fx - 0.01, 1.0, z, wEnd);
      laBox(g, L.w - 3.6, 0.55, L.d - 0.5, stone, x + 1.5, h + 0.275, z);
      laFlatRoof(g, { x0: x + 1.5 - L.w / 2 + 1.8, x1: x + 1.5 + L.w / 2 - 1.8, z0: z - L.d / 2 + 0.25, z1: z + L.d / 2 - 0.25, y: h + 0.55, wall: stone, up: 0.6 });
      laPolRooftopUnits(g, L.w - 5, L.d - 3, h + 0.55, { cx: x + 1.5, cz: z, count: 1 });
      // the porch: a floor for the columns to stand on whole, and two steps down to the sidewalk (28 cm deep, 21 cm high)
      [[2.55, 0.665, 1.0], [3.0, 0.33, 0.665], [3.45, 0, 0.33]].forEach(([d, y0, y1], i) => laBox(g, d, y1 - y0, z1 - z0 - 0.4 + i * 0.2, foot, fx - d / 2, (y0 + y1) / 2, z));
      const sg = laPolSignNight(W, 'PACIFIC SAVINGS BANK', 9.6, 0.82, { bg: '#16382f', fg: '#ffe7ab', family: 'Georgia, serif', on: 1.1, day: 0.9 }); sg.position.set(fx - 2.24, 11.28, z); sg.rotation.y = -Math.PI / 2; g.add(sg);
      // its doors: two leaves of tinted glass in bronze under a transom, with long pulls (it was a black board)
      const bronze = new THREE.MeshStandardMaterial({ color: 0x86705a, roughness: 0.42, metalness: 0.4 }), tint = new THREE.MeshStandardMaterial({ color: 0xa3b0b4, roughness: 0.07, metalness: 0.75 }); bronze.userData.finish = 'paint'; tint.userData.finish = 'windowglass';
      const dx = fx - 0.06, one = (w, h0, h1, dz, m, out = 0) => laBox(g, 0.1, h1 - h0, w, m, dx - out, (h0 + h1) / 2, z + dz, { shadow: false });
      one(3.2, 1.0, 5.1, 0, tint, -0.03); [-1.62, 1.62].forEach(o => one(0.16, 1.0, 5.2, o, bronze)); one(0.14, 1.0, 4.36, 0, bronze); [[5.04, 5.2], [4.3, 4.42], [1.0, 1.34]].forEach(([p, q]) => one(3.4, p, q, 0, bronze)); [-0.17, 0.17].forEach(o => one(0.05, 2.0, 3.6, o, M.steel, 0.09));
      [-2.75, 2.75].forEach(dz => laPolSconce(W, g, fx - 0.15, 3.4, z + dz, -Math.PI / 2));
      // the cash machine, on the sidewalk before the steps: its keys at 0.92 m where his hand goes (laAtm)
      const atmZ = z + 5.5, ax = fx - 4.4;
      kit.piece(['atm', 'atmscreen'], ax - 0.44, LA_CURB, atmZ, wEnd);
      kit.done();
      laWallDetail(W, g, { x: x + 1.5 + (L.w - 4) / 2, z, ry: Math.PI / 2, len: L.d - 1, h, service: true });
      return { door: { x: ax - 2.4, z: atmZ }, atm: { x: ax - 0.31, y: LA_CURB + 0.925 * LA_U, z: atmZ } };
    }

// The cafe's bar: a hatch 2.6 m wide on the patio with its ledge at 1 m, the machine, cups and the board behind it, somebody serving, a lamp over it. The
// front of the house round it is drawn here too. F: the front wall's face
function laCafeBar(W, g, L, F, h, wood) {
      const M = laMaterials(), deep = laM(1.9), half = laM(1.3), fl = LA_CURB + 0.05, ledge = fl + laM(1.0), top = fl + laM(2.25), z = L.cz, D = L.d - 2;
      const wall = new THREE.MeshStandardMaterial({ color: 0xf3e3c3, roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x4a2f20, roughness: 0.7 }), lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3da, emissive: 0xffd9a0, emissiveIntensity: 0.3 });
      const side = D / 2 - half;
      [-1, 1].forEach(sd => laBox(g, deep, h, side, wall, F + deep / 2, h / 2, z + sd * (half + side / 2)));
      laBox(g, deep, h - top, half * 2, wall, F + deep / 2, (h + top) / 2, z);
      laBox(g, 0.3, ledge, half * 2, wall, F + 0.15, ledge / 2, z);
      laBox(g, deep - 0.3, fl, half * 2, dark, F + 0.3 + (deep - 0.3) / 2, fl / 2, z, { shadow: false });
      laBox(g, 0.95, 0.09, half * 2 + 0.2, wood, F + 0.12, ledge + 0.045, z);
      // (behind: a worktop with the machine and its cups, the board over it)
      const bx = F + deep - 0.5, wt = fl + laM(0.92);
      laBox(g, 1.0, wt - fl, half * 2, dark, bx, (wt + fl) / 2, z, { shadow: false }); laBox(g, 1.04, 0.06, half * 2, wood, bx, wt + 0.03, z, { shadow: false });
      const mz = z + laM(0.62), my = wt + 0.06, cup = M.white;
      laBox(g, laM(0.46), laM(0.2), laM(0.72), M.steel, bx, my + laM(0.35), mz, { shadow: false }); laBox(g, laM(0.2), laM(0.27), laM(0.7), M.steel, bx + laM(0.13), my + laM(0.135), mz, { shadow: false }); laBox(g, laM(0.44), laM(0.05), laM(0.7), M.dark, bx, my + laM(0.025), mz, { shadow: false });
      [-0.18, 0.18].forEach(o => { laCyl(g, laM(0.032), laM(0.032), laM(0.06), M.dark, bx - laM(0.1), my + laM(0.22), mz + laM(o), 8); laBox(g, laM(0.13), laM(0.022), laM(0.025), M.dark, bx - laM(0.19), my + laM(0.2), mz + laM(o), { shadow: false }); });
      for (let i = 0; i < 6; i++) laCyl(g, laM(0.036), laM(0.028), laM(0.06), cup, bx - laM(0.08) + laM(0.12) * (i % 2), my + laM(0.48), mz + laM(-0.24 + 0.2 * (i >> 1) + 0.04), 10);
      for (let i = 0; i < 5; i++) laCyl(g, laM(0.036), laM(0.028), laM(0.1), cup, bx, my + laM(0.05), z - laM(0.35 + i * 0.13), 10);
      const chalk = new THREE.MeshStandardMaterial({ map: laSignTexture('ESPRESSO  \u00b7  FLAT WHITE  \u00b7  TEA', { bg: '#2b3a33', fg: '#fff6e0', w: 1024, h: 244, font: 'bold 62px Georgia, serif' }), roughness: 0.9 }), board = new THREE.Mesh(new THREE.PlaneGeometry(laM(2.1), laM(0.5)), chalk); board.position.set(F + deep - 0.03, fl + laM(1.95), z); board.rotation.y = -Math.PI / 2; g.add(board);
      laBox(g, 0.1, 0.09, half * 1.5, lampMat, F + 0.42, top - 0.07, z, { shadow: false }); (W.nightMats = W.nightMats || []).push({ mat: lampMat, on: 1.5, day: 1.5 });
      const lamp = { g, a: [F + 0.42, top - 0.1, z - half * 0.75], b: [F + 0.42, top - 0.1, z + half * 0.75] };
      if (typeof laHatchLight === 'function') [wall, dark, chalk].forEach(m => laHatchLight(W, m, [lamp], LA_HATCH.truck, m === chalk ? 1.6 : 0.6));
      (W.servers = W.servers || []).push({ x: F + 1.25, y: fl, z: z - laM(0.3), yaw: -Math.PI / 2, k: 8, lamp, lampOn: 1.8, lampDay: 1.8 });
      return { deep, half, ledge: ledge + 0.09 };
    }
// The cafe: warm glass corners, a patio with umbrellas and tables (he has a coffee there)
function* laBuildCafe(W) {
      const M = laMaterials(), L = laLot('cafe'), g = new THREE.Group();
      g.name = 'la-cafe';
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 }), cream = new THREE.MeshStandardMaterial({ color: 0xf3e3c3, roughness: 0.8 });
      const h = 6.2;
      const F = L.x0 + 6, bar = laCafeBar(W, g, L, F, h, wood);   // (the bar behind its hatch on the patio: he ordered at a bare wall)
      laBox(g, L.x1 - F - bar.deep, h, L.d - 2, cream, (L.x1 + F + bar.deep) / 2, h / 2, L.cz);
      laWallDetail(W, g, { x: L.cx + 3 + (L.w - 6) / 2, z: L.cz, ry: Math.PI / 2, len: L.d - 2, h, service: true });
      { const n = (L.d - 4) / 2 - bar.half; [-1, 1].forEach(sd => laBox(g, 0.12, h - 1.6, n, M.glass, L.x0 + 5.9, (h - 1.6) / 2 + 0.3, L.cz + sd * (bar.half + n / 2), { shadow: false })); }
      laBox(g, L.w - 5, 0.4, L.d - 1, wood, L.cx + 3, h + 0.2, L.cz);
      // (deep timber eaves, mineral roofing on them and a low metal edge: a cafe's roof, no parapet)
      laFlatRoof(g, { x0: L.cx + 3 - (L.w - 5) / 2, x1: L.cx + 3 + (L.w - 5) / 2, z0: L.cz - (L.d - 1) / 2, z1: L.cz + (L.d - 1) / 2, y: h + 0.4, up: 0.1, wall: wood, deck: M.roofCap });
      laPolRooftopUnits(g, L.w - 7, L.d - 3, h + 0.4, { cx: L.cx + 3, cz: L.cz, count: 1 });
      const patio = laPatioSet(g, 'cafe'); patio.awning(F - 0.02, 4.75, L.cz, -Math.PI / 2, L.d - 4, 2.0, 0.85, [0xa8492a]);
      const sg = laPolSignNight(W, 'CAFÉ SOLANA', 6.6, 1.05, { bg: '#4a2412', fg: '#ffedb0', family: 'Georgia, serif', on: 1.3, day: 0.9 }); sg.position.set(L.x0 + 5.8, h - 0.9, L.cz); sg.rotation.y = -Math.PI / 2; g.add(sg);
      [-L.d / 2 + 2.5, L.d / 2 - 2.5].forEach(dz => laPolSconce(W, g, L.x0 + 5.85, 3.2, L.cz + dz, -Math.PI / 2));
      yield;
      // the patio on its west side
      const tables = [];
      for (let i = 0; i < 4; i++) {
        const x = L.x0 + 1.8 + (i % 2) * 0.0, z = L.z0 + 3 + i * ((L.d - 6) / 3);
        patio.parasol(x, LA_CURB + 0.06, z, 0xf0ece2, i * 0.9); patio.chair(x, LA_CURB + 0.06, z - LA_TABLE.cafe.at, 0);
        tables.push({ x, y: LA_CURB + 0.06, z });
      }
      patio.done();
      laMergeStatic(g);
      laTables(g, 'cafe', tables);
      // (string lights over the tables, from a post at either end of the patio: he sat there in the dark)
      const ends = [L.z0 + 0.7, L.z1 - 0.7].map(z => ({ x: L.x0 + 0.5, y: LA_CURB, z }));
      if (typeof laStringLights === 'function') { laStringLights(W, ends, 4.7, 0.6); (W.postSpots = W.postSpots || []).push(...ends); }
      W.group.add(g);
      W.done.cafe = true;
      W.cafe = { tables, counter: { x: F + 0.1, y: bar.ledge + 0.12, z: L.cz }, order: { x: F - 1.05, z: L.cz }, door: { x: L.x0 - 1.2, z: L.cz } };
      laPlace(W, 'cafe', 'Café Solana', { x: L.x0 - 1.2, z: L.cz, y: LA_CURB });
    }

// The station's garage north of the hall, a pedestrian bridge over Station Street to the hall, and the
// bus and taxi turnaround south of it
function laBuildStationSurrounds(W) {
      const M = laMaterials(), g = new THREE.Group(), S = laSheet;
      g.name = 'la-station-surrounds';
      const gl = laLot('stationGarageN'), lv = 4;
      for (let i = 0; i < lv; i++) { laBox(g, gl.w - 1, 0.4, gl.d - 1, laFloor('concrete', { size: null, color: 0x9d9a93, stains: 0.6 }), gl.cx, i * 4.4 + 0.2, gl.cz); }
      for (let x = gl.x0 + 1; x <= gl.x1 - 1; x += (gl.w - 2) / 2) for (let z = gl.z0 + 1; z <= gl.z1 - 1; z += 8) laBox(g, 0.6, lv * 4.4, 0.6, M.concreteDark, x, lv * 2.2, z);
      [1, 2, 3].forEach(i => laBox(g, gl.w - 1, 0.9, 0.25, M.concreteDark, gl.cx, i * 4.4 + 0.85, gl.z0 + 0.5));
      // stair/elevator core + top deck light poles
      laBox(g, 4.5, lv * 4.4 + 2.5, 5.0, M.concreteDark, gl.x0 + 2.8, (lv * 4.4 + 2.5) / 2, gl.z1 - 3.0);
      laBox(g, 0.12, lv * 4.4, 3.0, M.glass, gl.x0 + 0.5, (lv * 4.4) / 2, gl.z1 - 3.0, { shadow: false });
      const gLamp = laPolNightMat(W, { color: 0xfff3d6, emissive: 0xffd28a, on: 2.0, day: 0.05 });
      [-1, 1].forEach(sd => { laCyl(g, 0.08, 0.1, 4.0, M.steel, gl.cx, lv * 4.4 + 2.0, gl.cz + sd * (gl.d * 0.28), 8); laBox(g, 0.6, 0.16, 0.3, gLamp, gl.cx, lv * 4.4 + 4.05, gl.cz + sd * (gl.d * 0.28), { shadow: false }); });
      const ps = laPolSignNight(W, 'STATION PARKING', 6, 0.8, { bg: '#1e3a5f', on: 1.0, day: 0.05 }); laSignBack(ps, true); ps.position.set(gl.cx, 11.0, gl.z1 + 0.1); g.add(ps);
      W.done.stationGarageN = true;
      // (the footbridge over Station Street to the hall: js/labridge.js)
      // Station parking / staging (C-104), at real size. North of the hall: an oval drive one way round (a 4.4 m
      // aisle) with bays round its outside and the taxi rank on the island; south of it: the bus bay, a 40 ft
      // bus (12.2 m) at the shelter. (C-104's bus turnaround: a 12 m bus needs about a 12.5 m outer turning
      // radius, more than this 13 m deep corner holds, so the bus pulls straight through.)
      const nl = { x0: S(1670, 0).x, x1: S(1738, 0).x, z0: S(0, 888).z, z1: S(0, 994).z }, nc = { x: (nl.x0 + nl.x1) / 2, z: (nl.z0 + nl.z1) / 2 };
      laBox(g, nl.x1 - nl.x0, 0.04, nl.z1 - nl.z0, M.asphalt, nc.x, 0.1, nc.z, { shadow: false });
      // the drive: an oval one way round beside the bays along the east side (5 m deep, 2.75 m wide)
      const ox = (nl.x0 + nl.x1 - 8.4) / 2, rx = (nl.x1 - 8.4 - nl.x0) / 2, rz = (nl.z1 - nl.z0) / 2, aisle = 7.0;
      const isl = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), M.concrete);
      isl.scale.set(rx - aisle, 1, rz - aisle); isl.position.set(ox, 0.16, nc.z); g.add(isl);
      for (let k = 0; k < 36; k++) {                                       // the aisle's painted edges
        const a2 = k / 36 * Math.PI * 2, c = Math.cos(a2), sn = Math.sin(a2);
        [[rx - 0.3, rz - 0.3], [rx - aisle, rz - aisle]].forEach(([ex, ez]) => laBox(g, 0.12, 0.012, 1.2, M.paint, ox + c * ex, 0.13, nc.z + sn * ez, { ry: Math.atan2(-sn * ex, c * ez), shadow: false }));
      }
      const bays = [];
      for (let z = nl.z0 + 3; z <= nl.z1 - 3; z += 4.4) { bays.push({ x: nl.x1 - 4.2, z, r: 0, y: 0.12 }); laBox(g, 8.0, 0.012, 0.12, M.paint, nl.x1 - 4.2, 0.13, z - 2.2, { shadow: false }); }
      laParkedCars(W, bays.filter((b, i) => i % 3 !== 1), g);
      // the taxi rank: three taxis queued in the drive on its west side, nose to tail
      const mx = rx - aisle / 2, mz = rz - aisle / 2;
      [-0.48, 0, 0.48].forEach(f => {
        const t = laCarModel(0xfacc15), x = ox - mx * Math.cos(f), z = nc.z + mz * Math.sin(f);
        t.position.set(x, 0.12, z); t.rotation.y = Math.atan2(-mz * Math.cos(f), mx * Math.sin(f)); g.add(t);
      });
      const taxiSign = laPolSignNight(W, 'TAXI', 1.6, 0.5, { bg: '#facc15', fg: '#111827', on: 1.2, day: 0.2 }); laSignBack(taxiSign, true); taxiSign.position.set(nl.x0 + 0.6, 2.6, nc.z - 13); taxiSign.rotation.y = -Math.PI / 2; g.add(taxiSign);
      laCyl(g, 0.06, 0.06, 2.4, M.steel, nl.x0 + 0.6, 1.3, nc.z - 13.4, 8);
      const sl = { x0: S(1668, 0).x, x1: S(1738, 0).x, z0: S(0, 1118).z, z1: S(0, 1165).z }, sc = { x: (sl.x0 + sl.x1) / 2, z: (sl.z0 + sl.z1) / 2 };
      laBox(g, sl.x1 - sl.x0, 0.04, sl.z1 - sl.z0, M.asphalt, sc.x, 0.1, sc.z, { shadow: false });
      laBox(g, 21, 0.012, 0.15, M.yellow, sc.x, 0.13, sc.z - 2.6, { shadow: false }); laBox(g, 21, 0.012, 0.15, M.yellow, sc.x, 0.13, sc.z + 2.6, { shadow: false });
      const bus = laBusModel();                                              // (js/lamotors.js, real size)
      bus.position.set(sc.x, 0.12, sc.z); bus.rotation.y = Math.PI; g.add(bus);
      // the shelter on the bus's door side (north), on a raised kerb
      laBox(g, 22, 0.15, 3.2, laFloor('concrete', { color: 0xb4afa4 }, sc.x - 11, sc.z - 5.9), sc.x, 0.19, sc.z - 4.3, { shadow: false });
      laBox(g, 7.0, 0.15, 2.6, M.canopy, sc.x - 2, 3.7, sc.z - 4.6); [-5.2, 1.2].forEach(x => laBox(g, 0.14, 3.5, 0.14, M.steel, sc.x + x, 1.95, sc.z - 5.6));
      laBox(g, 6.4, 0.1, 0.5, M.steel, sc.x - 2, 0.75, sc.z - 5.3);
      laMergeStatic(g);
      W.group.add(g);
    }

// --- Oceanfront park (L-101) ------------------------------------------------------------------------------------
const LA_TERRACE = { step: 0.45, at: 11.5 };   // units: how high a step is, where he sits on the lowest (from the circle's middle, west)
function* laBuildPark(W) {
      const M = laMaterials(), L = laLot('park'), g = new THREE.Group();
      g.name = 'la-park';
      const z1 = laSheet(0, 1488).z, d = z1 - L.z0, cz = (L.z0 + z1) / 2;
      const turf = new THREE.MeshStandardMaterial({ color: 0x74894f, roughness: 0.96 }), path = laFloor('concrete', { size: null, color: 0xd6cfc2 }), sandP = laFloor('sand');
      if (typeof finishMaterial === 'function') {   // (every level: the drawn finish; photo sets only Medium/High)
        finishMaterial(turf, 'leaf');
      }
      turf.userData.laTile = 6;
      if (!(typeof laLookLawn === 'function' && laLookLawn(W, g, L.w, 0.14, d, L.cx, 0.07, cz, 0x74894f))) laBox(g, L.w, 0.14, d, turf, L.cx, 0.07, cz, { shadow: false });
      yield;
      // meandering paths (gentle curves as short straight pieces)
      const curve = (pts, w = 3.2) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(L.x0 + x, 0.16, L.z0 + z))); const P = c.getSpacedPoints(40); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b.x - a.x, b.z - a.z) + 0.2; laBox(g, l, 0.04, w, path, (a.x + b.x) / 2, 0.16, (a.z + b.z) / 2, { ry: Math.atan2(-(b.z - a.z), b.x - a.x), shadow: false }); } };
      curve([[4, 8], [38, 26], [86, 18], [134, 34], [182, 14], [212, 8]]);
      curve([[14, 92], [44, 64], [72, 52], [114, 68], [156, 56], [186, 82], [210, 92]]);
      yield;
      // (the link between them swings round the east side of the fountain, clear of its basin)
      curve([[86, 18], [90, 30], [91.5, 42], [88, 49], [80, 51], [72, 52]], 2.6);
      yield;
      // running tiered stone fountain at the heart of the park lawn
      laMakeRunningFountain(W, g, L.x0 + 84, L.z0 + 42, 4.6, { tier: true });
      yield;
      // the playground (west): soft sand surface, a climbing frame, slide, swings
      laBox(g, 34, 0.05, 26, sandP, L.x0 + 22, 0.18, L.z0 + 20, { shadow: false });
      const play = [0xef4444, 0x3b82f6, 0xfacc15];
      laBox(g, 4, 0.3, 4, new THREE.MeshStandardMaterial({ color: play[1] }), L.x0 + 16, 2.4, L.z0 + 16);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => laCyl(g, 0.12, 0.12, 4.6, new THREE.MeshStandardMaterial({ color: play[0] }), L.x0 + 16 + a * 1.9, 2.3, L.z0 + 16 + b * 1.9, 8));
      laBox(g, 1.2, 0.15, 5, new THREE.MeshStandardMaterial({ color: play[2] }), L.x0 + 16, 1.25, L.z0 + 20.0, { rx: 0.45 });
      laBox(g, 6, 0.15, 0.15, M.steel, L.x0 + 28, 3.2, L.z0 + 15); [-3, 3].forEach(x => laBox(g, 0.15, 3.2, 0.15, M.steel, L.x0 + 28 + x, 1.6, L.z0 + 15));
      const swings = [-1.5, 1.5].map((x, idx) => {
        const sg = new THREE.Group();
        sg.position.set(L.x0 + 28 + x, 3.2, L.z0 + 15);
        laBox(sg, 0.04, 2.0, 0.04, M.steel, 0, -1.0, 0);
        laBox(sg, 0.7, 0.08, 0.3, M.dark, 0, -2.05, 0);
        g.add(sg);
        return { sg, phase: idx * 1.1 };
      });
      W.ticks.push(t => { swings.forEach(s => { s.sg.rotation.x = Math.sin(t * 1.3 + s.phase) * 0.12; }); });
      yield;
      // the performance circle with terraced seating (south-west of the lawn)
      const pc = { x: L.x0 + 84, z: L.z0 + 72 };
      laCyl(g, 9.0, 9.0, 0.25, laFloor('flags', { color: 0xbfb6a8 }, pc.x, pc.z), pc.x, 0.2, pc.z, 48);
      // (three solid steps, each from the lawn up: they were thin sheets hanging over the grass)
      const terrace = laFloor('concrete', { size: null, color: 0xd6cfc2 });
      for (let i = 0; i < 3; i++) {
        const r0 = 10.5 + i * 2.1, h = LA_TERRACE.step * (i + 1), a0 = Math.PI * 0.95, a1 = a0 + Math.PI * 1.1, sh = new THREE.Shape(); sh.absarc(0, 0, r0 + 2.1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true);
        const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2), terrace); ring.position.set(pc.x, 0, pc.z); ring.castShadow = ring.receiveShadow = true; g.add(ring);
      }
      yield;
      // organic multi-cluster trees on the lawn
      const treeMat = new THREE.MeshStandardMaterial({ color: 0x4e7d35, roughness: 0.85 }), trunk = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.92 });
      if (typeof finishMaterial === 'function') {   // (every level: the drawn finish; photo sets only Medium/High)
        finishMaterial(treeMat, 'leaf');
        finishMaterial(trunk, 'bark');
      }
      [[58, 38], [66, 46], [120, 26], [128, 34], [170, 42], [46, 84], [136, 84], [166, 58], [12, 58]].forEach(([x, z], i) => {
        laMakeOrganicTree(g, trunk, treeMat, L.x0 + x, 0.14, L.z0 + z, 0.92 + (i % 3) * 0.14, i);
      });
      yield;
      // comfort station (north-east) with clerestory roof & sign
      laBox(g, 12, 4.2, 7, new THREE.MeshStandardMaterial({ color: 0xd6b48c, roughness: 0.8 }), L.x0 + 190, 2.1, L.z0 + 10);
      laBox(g, 12.8, 0.35, 7.8, M.canopy, L.x0 + 190, 4.35, L.z0 + 10);
      laBox(g, 6.0, 0.7, 3.5, M.concreteDark, L.x0 + 190, 4.85, L.z0 + 10);
      const csSign = laSignPlane('RESTROOMS', 3.4, 0.55, { bg: '#1e293b', fg: '#f8fafc' }); csSign.position.set(L.x0 + 190, 3.6, L.z0 + 13.55); g.add(csSign);
      yield;
      // the food truck plaza (east, next to Pacific Motors): paved, three trucks, picnic tables
      laBox(g, 34, 0.05, 42, laFloor('paving', { size: [0.9, 0.9], color: 0xcfc7b8 }, L.x0 + 173, L.z0 + 41), L.x0 + 190, 0.19, L.z0 + 62, { shadow: false });
      const trucks = [[0xf97316, 'TACOS'], [0x22c55e, 'GREENS'], [0xec4899, 'CREPES']];
      const truckWinGlow = laPolNightMat(W, { color: 0xe9ddc4, emissive: 0xffd9a0, on: 0.1, day: 0.06, roughness: 0.8, metalness: 0 });   // (the kitchen's back wall: lit by the lamp over the hatch. A shining wall was a white sheet, the cook black before it)
      const grillPuffs = [];
      const vaporGeo = new THREE.SphereGeometry(0.18, 6, 5);
      const vaporMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.24, depthWrite: false });
      W.parkTrucks = []; const hatchLamps = [];
      trucks.forEach(([c, n], i) => {
        const x = L.x0 + 202, z = L.z0 + 46 + i * 12, t = laFoodTruckModel(c, truckWinGlow, W);   // (js/lamotors.js, real size)
        const sgn = laPolSignNight(W, n, 2.6, 0.6, { bg: '#ffffff', fg: '#' + c.toString(16).padStart(6, '0'), on: 1.0, day: 0.1 }); sgn.position.set(-1.6, 4.55, -1.95); sgn.rotation.y = Math.PI; t.add(sgn);
        for (let v = 0; v < 2; v++) {
          const vp = new THREE.Mesh(vaporGeo, vaporMat.clone());
          t.add(vp);
          grillPuffs.push({ m: vp, phase: (i * 0.3 + v * 0.5) % 1 });
        }
        t.position.set(x, 0, z); t.rotation.y = Math.PI / 2; g.add(t);
        W.parkTrucks.push({ x: x - 3.9, z: z + 1.6, name: n, ...LA_TRUCK_FOOD[i] });   // (before its hatch, which is behind the truck's middle)
        // (the cook behind the hatch, on the truck's floor 0.62 m up: tools/blender/la-vehicles/foodtruck.py)
        (W.servers = W.servers || []).push({ x: x - 0.78 * LA_U, y: 0.62 * LA_U, z: z + 0.22 * LA_U, yaw: -Math.PI / 2, k: [6, 9, 3][i], lamp: { g: t, a: LA_TRUCK_LAMP[0], b: LA_TRUCK_LAMP[1] }, lampOn: LA_HATCH.truck });
        hatchLamps.push({ g: t, a: LA_TRUCK_LAMP[0], b: LA_TRUCK_LAMP[1] });
      });
      laHatchLight(W, truckWinGlow, hatchLamps, LA_HATCH.truck);
      W.ticks.push(t => {
        grillPuffs.forEach(p => {
          const u = (t * 0.45 + p.phase) % 1;
          p.m.position.set(-1.6 + Math.sin(u * 5) * 0.16, 5.6 + u * 1.6, Math.cos(u * 4) * 0.12);
          p.m.scale.setScalar(0.8 + u * 1.4);
          p.m.material.opacity = (1 - u) * 0.24;
        });
      });
      W.parkTables = [];
      for (let i = 0; i < 4; i++) W.parkTables.push({ x: L.x0 + 180 + (i % 2) * 8, y: 0.215, z: L.z0 + 72 + Math.floor(i / 2) * 7, out: i < 2 ? -1 : 1 });
      laTables(g, 'picnic', W.parkTables);
      yield;
      // benches and lamps along the paths
      const parkLampMat = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffd98e, on: 2.2, day: 0.1 });
      for (let i = 0; i < 6; i++) {
        const bx = L.x0 + 25 + i * 32, bz = L.z0 + 62;
        laBox(g, 2.2, 0.5, 0.6, M.boardwalk, bx, 0.4, bz);
        laCyl(g, 0.06, 0.09, 3.6, M.steel, bx + 2.0, 1.9, bz - 0.5, 8);
        const gl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), parkLampMat); gl.position.set(bx + 2.0, 3.85, bz - 0.5); g.add(gl);
        (W.poolSpots = W.poolSpots || []).push({ x: bx + 2.0, y: 0.14, z: bz - 0.5, size: 13, k: 1 });
      }
      if (typeof laLookNoteGround === 'function') laLookNoteGround(W, g);   // lawn and what stands on it, for the grass
      laMergeStatic(g);
      W.group.add(g);
      W.done.park = true;
      W.park = { pc, lot: L };
      laPlace(W, 'park', 'Oceanfront Park', { x: pc.x, z: L.z0 - 0.6, y: LA_CURB });
      laPlace(W, 'parkTrucks', 'the food trucks', { x: L.x0 + 190, z: L.z0 + 60, y: 0.2 }, [{ x: L.x0 + 176, z: L.z0 - 0.6, y: LA_CURB }, { x: L.x0 + 176, z: L.z0 + 44, y: 0.2 }], { joinAt: { x: L.x0 + 176, z: L.z0 - 0.6 } });
    }

// Lunch from one of the three trucks: ordered at its hatch, handed down by the cook, eaten at a picnic table
const LA_TRUCK_FOOD = [{ food: 'Fish tacos', price: 9, fill: 18 }, { food: 'Garden salad', price: 10, fill: 16 }, { food: 'Strawberry crepe', price: 8, fill: 15 }];
const laTruckCan = () => walletCanAfford(8);
async function laParkFood(W) {
      const can = W.parkTrucks.filter(t => walletCanAfford(t.price)), t = can[Math.floor(Math.random() * can.length)];
      if (!t || !(await laGoTo('parkTrucks', W))) return;
      const t0 = Date.now(), y = 0.2, door = W.places.parkTrucks.door;   // js/jobtimes.js la.stall.meal
      await laWalkLocal([{ x: t.x - 1.2, z: door.z, y }, { x: t.x - 1.2, z: t.z, y }, { x: t.x, z: t.z, y }]);
      laFace(Math.PI / 2);
      state.moodTitle = `At the ${t.name.toLowerCase()} truck in the park`;
      state.speechBubble = laOneFood(t.food);
      await laWait(1600);
      if (!walletSpend(t.price, `${t.food} (park food truck)`, 'la-food')) { state.speechBubble = 'Not enough in my wallet. Maybe later.'; return; }
      await laTake(await laMeal({ name: t.food, model: t.food, color: 0xd97706 }), new THREE.Vector3(t.x + 1.3 + LA_ORIGIN.x, 2.05, t.z + LA_ORIGIN.z), { served: true });
      const meal = laMealNow(); state.moodTitle = `Finding a bench for his ${meal}`;   // (lunch at twenty past seven in the morning, it was)
      // (round to the bench's open end; down on it with his back along it, then round on it, his legs in under the table)
      const tb = W.parkTables[Math.floor(Math.random() * W.parkTables.length)], T = LA_TABLE.picnic, at = tb.z + tb.out * T.at, front = tb.z + tb.out * 2.1, end = tb.x + T.end + 0.6;
      await laWalkLocal([{ x: t.x - 1.2, z: t.z, y }, { x: laTruckLane(W), z: t.z, y }, { x: laTruckLane(W), z: front, y }, { x: end, z: front, y }, { x: end, z: at, y }]);
      const yaw = tb.out > 0 ? Math.PI : 0;
      const seat = await laTableSeat({ x: tb.x + T.along + LA_ORIGIN.x, y: tb.y + T.bench - (KELO_LEG_Y - KELO_THIGH_R), z: at + LA_ORIGIN.z, yaw, turn: tb.out > 0 ? Math.PI / 2 : -Math.PI / 2, top: tb.y + T.top, edge: T.at - T.half, table: tb });
      await laWait(500);
      laHereTitle(W, 'parkTrucks', true);   // (eaten up: he is not finding a bench any more)
      await laEatIt(t.food, { seated: true, table: seat, key: 'la.stall.meal', t0, lines: [`Mmm, ${t.food.toLowerCase()} in the park.`, 'I can smell the next one frying.', `Grass, trees and ${meal}.`, 'Good stuff.'], done: () => laEatTreat({ fill: t.fill }) });
      await seat.up();
      laLeaving(W, 'parkTrucks');
      await laWalkLocal([{ x: end, z: front, y }, { x: laTruckLane(W), z: front, y }, { x: laTruckLane(W), z: door.z, y }, { x: door.x, z: door.z, y }]);
    }
// (between the tables and the trucks, clear of both)
const laTruckLane = W => W.parkTrucks[0].x - 2.6;

// The cup it comes in (assets/models/items/cafe-cup.glb, tools/blender/items/models/cafe-cup.py; it was a white peg with nothing in it): the coffee in it
// sinks with every sip
const LA_CAFE_CUP = { file: 'items/cafe-cup.glb', metres: 0.11, at: 0.058, r: [0.0385, 0.030], empty: 0.011 };
async function laCafeCup() {
      const m = await Promise.race([loadRealModelFile(LA_CAFE_CUP), new Promise(q => setTimeout(q, 8000))]); if (!m) return null;
      const g = new THREE.Group(), body = copyRealModel(m), S = LA_CAFE_CUP; g.add(body); g.scale.setScalar(1.6); body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.layers.enable(LA_LAYER); } });
      const top = body.getObjectByName('coffee'); g.userData.itemName = 'A flat white'; g.userData.ownSize = true; g.userData.realModelFile = S.file;
      g.userData.sip = k => { if (!top) return; top.visible = k < 0.99; const y = S.at + (S.empty - S.at) * k, r = y > 0.034 ? 1 - (S.at - y) * 3.2 : 0.92 - (0.034 - y) * 14; top.position.y = y; top.scale.set(r, 1, r); }; g.userData.sip(0);
      return g;
    }
// In his own kitchen: an empty cup stands under the machine's spout (put there while he is on his way up); he works the machine, the coffee runs into it,
// he takes it and drinks it there. (He stood at the machine for five seconds, took nothing and sat down)
function laKitchenAt(ph, h, ahead, o = new THREE.Vector3()) { const p = laPhAt(ph, { x: ph.spots.kitchen.x + ahead, z: ph.spots.kitchen.z }); return o.set(p.x + LA_ORIGIN.x, ph.g.position.y + laM(h + (ph.spots.lift || 0)), p.z + LA_ORIGIN.z); }
async function laKitchenCup(ph) {
      try {
        if (ph.cup && ph.cup.parent) return ph.cup; const cup = await laCafeCup(); if (!cup) return null;
        cup.userData.sip(1); laKitchenAt(ph, 0.901, ph.spots.spout, cup.position); cup.rotation.y = ph.spots.kitchenYaw ?? laShopYaw(ph, Math.PI / 2); scene.add(cup); return ph.cup = cup;
      } catch (e) { return null; }
    }
async function laKitchenCoffee(ph) {
      const cup = await laKitchenCup(ph), at = laKitchenAt(ph, 0.901, ph.spots.spout), run = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 1, 6), new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.3 }));
      await laStepNear(at); indoorTrip.pose = () => keloAction('machine');
      try {
        await laWait(1400); if (!cup) { await laWait(3600); return; }
        run.layers.enable(LA_LAYER); run.scale.y = laM(0.088); laKitchenAt(ph, 0.957, ph.spots.spout, run.position); scene.add(run);
        await laTween(4200, k => { cup.userData.sip(1 - k); });
      } finally { indoorTrip.pose = null; scene.remove(run); run.geometry.dispose(); run.material.dispose(); }
      await laWait(500); ph.cup = null; await laTake(cup, at);
      await laWalkLocal([laPhAt(ph, { x: ph.spots.kitchen.x - 0.1, z: ph.spots.kitchen.z })], 1.2);   // (a step back from the worktop with it)
      await laEatIt('coffee', { drink: true, keep: true, title: 'Having a coffee in his kitchen', lines: ['Hot.', 'Good.', ''] });
      // (the cup back under the spout for the next one: china does not go into his pack)
      if (carriedObject !== cup || laTrip.abort) return;
      await laStepNear(at); await new Promise(done => { setCarriedObject(null, 0, { to: at.clone(), placed: done }); setTimeout(done, 4000); }); await keloHandoffSettled();
      if (cup.parent) ph.cup = cup;
    }
// A coffee at the cafe: order at the counter, sit at a patio table
async function laCoffee(W) {
      const C = W.cafe;
      if (!walletCanAfford(4.5)) return;
      if (!(await laGoTo('cafe', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.cafe.coffee: ordering to the last sip
      await laWalkLocal([{ x: C.order.x, z: C.order.z, y: LA_CURB + 0.05 }]);
      laFace(Math.PI / 2);
      state.moodTitle = 'Buying a coffee at Café Solana';
      state.speechBubble = 'One flat white, please.';
      await laWait(1500);
      const cup = await laCafeCup();
      if (!cup || !walletSpend(4.5, 'Coffee (Café Solana)', 'la-food')) return;
      await laTake(cup, new THREE.Vector3(C.counter.x + LA_ORIGIN.x, C.counter.y, C.counter.z + LA_ORIGIN.z), { served: true });
      const tb = C.tables[Math.floor(Math.random() * C.tables.length)];
      await laWalkLocal([{ x: C.door.x, z: C.door.z }, { x: tb.x - LA_TABLE.cafe.by, z: tb.z - LA_TABLE.cafe.at }]);
      const seat = await laTableSeat(laChairAt(tb, 0));
      state.moodTitle = 'Having a coffee at Café Solana';
      state.speechBubble = 'Coffee, a sunny patio and the city going by.';
      await laWait(1500);
      // he sits over it for the coffee's time, a sip now and then, watching the street
      await laEatIt('coffee', { seated: true, table: seat, drink: true, title: 'Having a coffee at Café Solana', key: 'la.cafe.coffee', t0, lines: ['A sip… still hot.', 'People-watching.', 'Good coffee.', ''], done: () => { state.hydration = Math.min(100, (state.hydration || 0) + 12); } });
      await laMugDown(tb, seat.reach);   // (the cafe's cup)
      await seat.up();
      laLeaving(W, 'cafe');
      await laWalkLocal([{ x: C.door.x, z: C.door.z }]);
    }

// Check his balance at the ATM (hand to the screen; the balance in a caption)
async function laAtm(W) {
      const B = W.bank;
      if (!(await laGoTo('bank', W))) return;
      await laWalkLocal([{ x: B.atm.x - 0.75, z: B.atm.z, y: LA_CURB }]);
      laFace(Math.PI / 2);
      state.moodTitle = 'Checking his balance at the bank\'s machine';
      const t0 = Date.now();   // js/jobtimes.js la.atm
      const p = new THREE.Vector3(B.atm.x + LA_ORIGIN.x, B.atm.y, B.atm.z + LA_ORIGIN.z), fn = () => ({ l: null, r: p });
      if (typeof setKeloReach === 'function') setKeloReach(fn);
      if (typeof setKeloFocus === 'function') setKeloFocus(() => p);
      await laCaption(`ATM: balance ${walletMoney(walletBalance())}`, 2600);
      if (typeof laJobFill === 'function') await laJobFill('la.atm', t0, async () => laCaption(`ATM: balance ${walletMoney(walletBalance())}`, 3000));
      if (typeof clearKeloReach === 'function') clearKeloReach(fn);
      if (typeof clearKeloFocus === 'function') clearKeloFocus();
      state.speechBubble = `${walletMoney(walletBalance())} — every bit of it earned by working.`;
      await laWait(1200);
    }

// A turn round the park: the performance circle, sitting on the terraces a while
async function laParkVisit(W) {
      const P = W.park, T = LA_TERRACE;
      if (!(await laGoTo('park', W))) return;
      const t0 = Date.now();   // js/jobtimes.js la.park
      await laWalkLocal([{ x: P.pc.x, z: P.lot.z0 + 6, y: 0.2 }, { x: P.pc.x - T.at, z: P.pc.z - 2.4, y: 0.14 }, { x: P.pc.x - T.at, z: P.pc.z - 1.5, y: T.step }, { x: P.pc.x - T.at, z: P.pc.z - 0.7, y: T.step }]);
      laFace(Math.PI / 2);
      indoorTrip.pose = () => keloAction('sitGround');
      state.moodTitle = 'Sitting in Oceanfront Park';
      state.speechBubble = 'Grass, sea air and nobody in a hurry. I could sit here for hours.';
      await laWait(7000);
      if (typeof laJobFill === 'function') await laJobFill('la.park', t0, async k => {
        state.speechBubble = ['The palms are moving in the wind.', 'I can hear the city from here.', 'The sun on the terraces.', ''][k % 4];
        await laWait(6000 + Math.random() * 5000);
      });
      indoorTrip.pose = null;
      laLeaving(W, 'park');
      await laWait(1200);
      await laWalkLocal([{ x: P.pc.x - T.at, z: P.pc.z - 1.5, y: T.step }, { x: P.pc.x - T.at, z: P.pc.z - 2.4, y: 0.14 }, { x: P.pc.x, z: P.lot.z0 + 6, y: 0.2 }, { x: P.pc.x, z: P.lot.z0 - 0.6, y: LA_CURB }]);
    }

// Game minutes for each desk task: 5 to 7 a shift, one shift a day. Travel and seating are separate.
const LA_OFFICE_JOBS = [
  {
    id: 'analyst', minutes: [2, 2, 1], title: 'Data & Logistics Analyst', pay: 85, desk: 0,
    steps: [
      'Auditing downtown supply manifests and shipping routes…',
      'Reconciling warehouse batch numbers on the spreadsheet…',
      'Submitting the quarterly logistics report!'
    ],
    diary: 'worked a shift as a Data & Logistics Analyst at Pacific Office Tower, auditing supply manifests and batch reports'
  },
  {
    id: 'cad', minutes: [1, 4, 1], title: 'CAD & 3D Design Consultant', pay: 120, desk: 1,
    steps: [
      'Loading structural CAD drawings on the dual monitors…',
      'Refining bracket tolerances and 3D print clearances…',
      'Exporting approved blueprints for the engineering team!'
    ],
    diary: 'consulted on CAD & 3D design at Pacific Office Tower, refining structural tolerances and blueprints'
  },
  {
    id: 'qa', minutes: [2, 4, 1], title: 'Robotics QA & Firmware Review', pay: 140, desk: 2,
    steps: [
      'Running automated telemetry diagnostics on the test bench…',
      'Patching a conveyor timing edge case in the firmware…',
      'Signing off on the green build!'
    ],
    diary: 'worked a Robotics QA & Firmware Review shift at Pacific Office Tower and shipped a green build'
  },
  {
    id: 'coord', minutes: [2, 2, 1.5], title: 'Project Coordinator', pay: 110, desk: 3,
    steps: [
      'Reviewing milestone schedules at the conference table…',
      'Assigning sprint priorities and resource allocations…',
      'Wrapping up the downtown project briefing!'
    ],
    diary: 'led a project coordination briefing at Pacific Office Tower and wrapped up the sprint plan'
  }
];

function* laBuildOfficeTower(W) {
      const M = laMaterials(), L = laLot('officeTower');
      const stone = new THREE.MeshStandardMaterial({ color: 0xcfc8bb, roughness: 0.78 });
      const deskMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.65 });
      const chairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const scrMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2 });
      const sh = laShopShell(W, {
        id: 'officeTower', name: 'Pacific Office Tower', Wd: L.w, D: L.d, H: 6.4,
        x: L.cx, z: L.z0, ry: Math.PI, wall: stone,
        inner: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
      });
      const g = sh.g, F = sh.F, H = sh.H, Wd = sh.Wd, D = sh.D;
      yield;
      // Front glass entrance facing the downtown plaza (north)
      const front = new THREE.Group();
      laFrontWall(front, Wd, H, [
        { x0: -3.2, x1: 3.2, y0: 0, y1: 4.4 },
        { x0: -Wd / 2 + 2.5, x1: -4.5, y0: 0.8, y1: 5.0, glass: true },
        { x0: 4.5, x1: Wd / 2 - 2.5, y0: 0.8, y1: 5.0, glass: true }
      ], stone);
      laPolDoor(W, front, 0, 0, -0.15, 0, { w: 5.8, h: 4.2, double: true, slide: true, frameMat: M.steel });
      laBox(front, 8.2, 0.25, 2.4, M.steel, 0, 4.65, 1.1);
      const sign = laPolSignNight(W, 'PACIFIC OFFICE TOWER', 9.5, 1.0, { bg: '#0f172a', fg: '#38bdf8', on: 1.4, day: 0.15 });
      sign.position.set(0, 5.4, 0.2);
      front.add(sign);
      [-4.2, 4.2].forEach(sx => laPolSconce(W, front, sx, 3.3, 0.15, 0));
      g.add(front);

      // Upper skyscraper shaft (y = H..48) inside sh.roof so laShowRoomOf hides it cleanly when inside
      const upperH = 41.6;
      const towerMat = laFacadeMaterial(W, { glass: 0x98a0a2, panel: 0x7d7f7c, through: 0.66 });
      laFacadeFit(laBox(sh.roof, Wd - 0.2, upperH, D - 0.2, towerMat, 0, H + upperH / 2, -D / 2), Wd - 0.2, upperH, D - 0.2);
      laBox(sh.roof, Wd + 0.5, 1.1, D + 0.5, M.concreteDark, 0, H + upperH + 0.55, -D / 2);
      laBox(sh.roof, Wd * 0.45, 2.6, D * 0.45, M.steel, 0, H + upperH + 2.4, -D / 2);
      laFlatRoof(sh.roof, { x0: -Wd / 2 - 0.25, x1: Wd / 2 + 0.25, z0: -D - 0.25, z1: 0.25, y: H + upperH + 1.1, up: 0.9, wall: M.concreteDark, deck: M.roofGravel });
      laPolRooftopUnits(sh.roof, Wd * 0.8, D * 0.8, H + upperH + 1.1, { cx: 0, cz: -D / 2, count: 2, ducts: false });
      laCyl(sh.roof, 0.14, 0.24, 5.5, M.steel, 0, H + upperH + 6.4, -D / 2, 8);
      const beacon = laPolNightMat(W, { color: 0x450a0a, emissive: 0xff2020, on: 2.6, day: 0.25 });
      laCyl(sh.roof, 0.24, 0.24, 0.35, beacon, 0, H + upperH + 9.3, -D / 2, 8, { shadow: false });

      // Ground-floor interior: Reception, 3 dual-monitor workstations, conference table, elevator bay
      const inner = laInteriorGroup(g, F);
      yield;
      // Reception desk (east of entrance)
      laCounter(inner, 6.0, -3.5, 3.6, 0.9, 0, deskMat, M.white, 1.18);   // worktop 0.9 m over the floor (inner sits at it)
      laBox(inner, 0.8, 0.5, 0.06, scrMat, 6.0, 1.35, -3.5);
      yield;
      // Elevator bay on back wall
      [-2.2, 2.2].forEach(ex => {
        laBox(inner, 2.4, 3.6, 0.14, M.steel, ex, 1.8, -D + 0.42);
        laBox(inner, 0.5, 0.22, 0.05, scrMat, ex, 3.9, -D + 0.45, { shadow: false });
      });
      const desks = [];
      const DK = 0.22;   // desks and the table raised to a real 0.74 m top (1.18 units; they were 0.60 m)
      yield;
      // 3 Workstation desks on west side
      [-4.8, -8.8, -12.8].forEach((dz, i) => {
        const dx = -Wd / 2 + 4.8;
        laBox(inner, 2.8, 0.08, 1.2, deskMat, dx, 0.92 + DK, dz);
        [-1.2, 1.2].forEach(lx => laBox(inner, 0.08, 0.9 + DK, 1.0, M.steel, dx + lx, (0.9 + DK) / 2, dz));
        // Dual monitors + keyboard
        [-0.55, 0.55].forEach(mx => laBox(inner, 0.85, 0.52, 0.05, scrMat, dx + mx, 1.28 + DK, dz - 0.38, { shadow: false }));
        laBox(inner, 0.7, 0.04, 0.26, M.dark, dx, 0.98 + DK, dz + 0.12);
        // Office chair facing the monitors (-z)
        laBox(inner, 0.68, 0.1, 0.68, chairMat, dx, 0.62, dz + 0.95);
        laBox(inner, 0.68, 0.85, 0.1, chairMat, dx, 1.05, dz + 1.25);
        laCyl(inner, 0.06, 0.08, 0.55, M.steel, dx, 0.3, dz + 0.95, 8);
        desks.push({ x: dx, z: dz, chairZ: dz + 0.95, approachZ: dz + 1.85, side: [[dx + 0.95, dz + 1.85], [dx + 0.95, dz + 0.95]], faceY: Math.PI, screenZ: dz - 0.38, kbZ: dz + 0.12, seatH: 0.67 });
      });
      yield;
      // Conference table on east-back side
      const cx = Wd / 2 - 5.4, cz = -10.5;
      laBox(inner, 2.2, 0.09, 4.6, deskMat, cx, 0.92 + DK, cz);
      laBox(inner, 0.8, 0.9 + DK, 3.0, M.steel, cx, (0.9 + DK) / 2, cz);
      laBox(inner, 0.08, 1.4, 2.4, scrMat, cx + 2.8, 2.0, cz, { shadow: false });
      laBox(inner, 0.68, 0.1, 0.68, chairMat, cx - 1.4, 0.62, cz);
      laBox(inner, 0.68, 0.85, 0.1, chairMat, cx - 1.7, 1.05, cz);
      desks.push({ x: cx - 1.4, z: cz, chairZ: cz, approachX: cx - 2.3, approachZ: cz, side: [[cx - 2.3, cz + 0.95], [cx - 1.45, cz + 0.95]], faceY: Math.PI / 2, screenX: cx + 2.8, screenZ: cz, kbX: cx - 0.6, kbZ: cz, seatH: 0.67 });

      laMergeStatic(g);
      W.group.add(g);
      const door = laShopToLocal({ g }, 0, 2.6);
      W.office = { id: 'officeTower', name: 'Pacific Office Tower', g, door: { x: 0, z: 2.6 }, desks, camH: 13, camOut: 10 };
      W.places = W.places || {};
      laPlace(W, 'officeTower', 'Pacific Office Tower', { x: door.x, z: door.z, y: LA_CURB });
    }

// (a shift cut off by a reload is ended first; else one a day)
const laOfficeDone = () => !laState().shift && laState().officeDay === worldNow().day;
function laOfficeWish() { return laState().shift ? 20 : laOfficeDone() ? 0 : 1.1; }
async function laOfficeShift(W) {
      const O = W.office;
      if (!O || !O.desks || !O.desks.length) return false;
      // a shift's worked time is kept in the save (state.la.shift: job, step, ms done in that step), so a shift cut
      // off by a reload is carried on next time; leaving LA or an errand ends it unpaid, as before
      const L0 = laState();
      if (laOfficeDone()) { state.speechBubble = 'I’ve done my shift for today. The office can wait till tomorrow.'; return false; }
      if (L0.shift && !LA_OFFICE_JOBS[L0.shift.job]) L0.shift = null;
      const jobIdx = L0.shift ? L0.shift.job : Math.floor(Math.random() * LA_OFFICE_JOBS.length);
      const job = LA_OFFICE_JOBS[jobIdx];
      const d = O.desks[job.desk % O.desks.length];
      if (!(await laGoTo('officeTower', W))) return false;
      const S = (x, z, y) => { const p = laShopToLocal(O, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      laShowRoomOf(O, true);
      try {
        const appX = d.approachX !== undefined ? d.approachX : d.x;
        const appZ = d.approachZ !== undefined ? d.approachZ : d.z;
        await laWalkLocal([S(0, 1.8, LA_CURB), S(0, -2.2), S(appX, -2.2), S(appX, appZ), ...d.side.map(q => S(...q))]);   // (on and off the chair from beside it: from behind he went through its back)
        const seat = S(d.x, d.chairZ), stood = { ...indoorTrip.pos };
        laFace(laShopYaw(O, d.faceY));
        await laTakeSeat({ x: seat.x + LA_ORIGIN.x, y: LA_CURB + 0.05 + d.seatH - (KELO_LEG_Y - KELO_THIGH_R), z: seat.z + LA_ORIGIN.z });
        const kbLoc = laShopToLocal(O, d.kbX !== undefined ? d.kbX : d.x, d.kbZ !== undefined ? d.kbZ : d.z);
        const scrLoc = laShopToLocal(O, d.screenX !== undefined ? d.screenX : d.x, d.screenZ !== undefined ? d.screenZ : d.z);
        const kbV = new THREE.Vector3(kbLoc.x + LA_ORIGIN.x, LA_CURB + 0.98 + 0.22, kbLoc.z + LA_ORIGIN.z);   // (the keyboard on the 0.74 m desk)
        const scrV = new THREE.Vector3(scrLoc.x + LA_ORIGIN.x, LA_CURB + 1.35 + 0.22, scrLoc.z + LA_ORIGIN.z);
        const reach = () => ({ l: kbV, r: kbV });
        if (typeof setKeloFocus === 'function') setKeloFocus(() => scrV);
        if (typeof setKeloReach === 'function') setKeloReach(reach);
        state.moodTitle = `Working: ${job.title}`;
        // Leave enough time for laLifeStop to walk him out before the train trip.
        const interrupted = () => laLifeNow.stop || laLifeNow.errand;
        if (!L0.shift || !Number.isInteger(L0.shift.step)) L0.shift = { job: jobIdx, step: 0, done: 0 };
        const sh = L0.shift;
        for (let i = sh.step; i < job.steps.length && !interrupted(); i++) {
          sh.step = i;
          state.speechBubble = job.steps[i];
          const ms = jobMinutesMs(job.minutes[i]);
          for (let left = ms - Math.max(0, Number(sh.done) || 0); left > 0 && !interrupted(); left -= 2000) {
            await laWait(Math.min(left, 2000));
            sh.done = ms - left + Math.min(left, 2000);
          }
          if (!interrupted()) { sh.done = 0; if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); }
        }
        if (!interrupted()) L0.shift = null;
        if (typeof clearKeloReach === 'function') clearKeloReach(reach);
        if (typeof clearKeloFocus === 'function') clearKeloFocus();
        await laLeaveSeat(stood);
        const exit = [S(...d.side[0]), S(appX, appZ), S(appX, -2.2), S(0, -2.2), S(0, 1.8, LA_CURB)];
        if (interrupted()) {
          await laWalkLocal(exit);
          return false;
        }
        walletEarn(job.pay, 'office', `${job.title} (Pacific Office Tower)`);
        const L = laState();
        L.officeShifts = (L.officeShifts || 0) + 1; L.officeDay = worldNow().day;
        state.speechBubble = `Finished my ${job.title} shift — earned ${walletMoney(job.pay)}!`;
        if (Array.isArray(state.diaryEntries)) {
          state.diaryEntries.unshift({
            time: 'In LA', location: 'Pacific Office Tower, Downtown LA', mood: '💼 Office Shift',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
            text: `Dear Diary, I ${job.diary} and earned ${walletMoney(job.pay)}.`
          });
        }
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        await laWait(900);
        laLeaving(W, 'officeTower');
        await laWalkLocal(exit);
        return true;
      } finally {
        if (typeof clearKeloReach === 'function') clearKeloReach();
        if (typeof clearKeloFocus === 'function') clearKeloFocus();
        indoorTrip.pose = null;
        laShowRoomOf(O, false);
      }
    }

LA_BUILDERS.push(function* laDowntown(W) {
      yield* laBuildDowntown(W);
      yield;
      yield* laBuildPark(W);
      [['cafe', 0.9, laCoffee], ['bank', 0.3, laAtm], ['park', 0.8, laParkVisit], ['parkTrucks', () => (laTruckCan() ? 0.7 : 0), laParkFood], ['officeTower', laOfficeWish, laOfficeShift]].forEach(([place, w, fn]) => {
        laAddActivity('city:' + place, place, w, fn);
      });
    });
