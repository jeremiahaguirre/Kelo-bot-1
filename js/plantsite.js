// Kelo-bot-1 — js/plantsite.js
// Map 2026: his concrete batch plant and hot-mix asphalt plant at real size, on their own levelled site
// north-east of the Workshop campus (SITE.plants, js/sitedata.js), with a one-way truck loop. Loaded after
// js/plantmodels.js and js/plants.js: the plants' jobs, stock, wear and the trucks (js/plants.js) are
// unchanged; this moves the site, replaces the two models with real-size ones (the same animated parts,
// so the belts, screws, mixer, drum, flame and plumes still run), and lays out the yard.
//
// Real proportions (1.6 units = 1 m):
//   Batch plant: mixer tower over the load lane (5 m clear under the deck), twin-shaft mixer on the deck,
//   two cement silos (3 m across, 19 m tall) with screw conveyors, a four-bin aggregate feeder (3 m bins)
//   over a weigh belt, a 30 m inclined belt to the tower, a water tank, admixture totes, a control room.
//   Asphalt plant: four cold feed bins (3.6 m), collecting belt, inclined charging belt with a scalping
//   screen, a 2.4 m x 10 m drum dryer with its burner, a baghouse (4 x 10 m) with a 15 m stack, a pugmill,
//   a slat conveyor up to a 3.6 m hot silo over the load lane (4.5 m clear), two horizontal bitumen tanks
//   and a hot-oil heater, and a control house.
//   The yard: the loop's lanes (7 m), the 18 m weighbridge with its scale house, a washout bay, the site
//   office at the gate, lane markings, a stop line and arrows, signs.
// Everything solid is recorded once (PLANT_SOLIDS): the models, the far-away stand-ins, the obstacles he
// walks and drives round and the Map tab's footprints all come from the same list, so they always match.

const PU = SITE.unitsPerMetre;          // units per metre
const PLANT_RAIL_H = 1.1 * PU;          // handrails 1.1 m
// --- The site: where it is now --------------------------------------------------------------------
(function plantSiteMove() {
      const P = SITE.plants, S = AGGREGATE_PLANT_SITE;
      S.x = (P.minX + P.maxX) / 2; S.z = (P.minZ + P.maxZ) / 2; S.w = P.maxX - P.minX; S.d = P.maxZ - P.minZ; S.y = P.y;
      BATCH_PLANT_OFFSET.x = P.batch.x - S.x; BATCH_PLANT_OFFSET.z = P.batch.z - PLANT_LANE_Z - S.z;
      ASPHALT_PLANT_OFFSET.x = P.asphalt.x - S.x; ASPHALT_PLANT_OFFSET.z = P.asphalt.z - PLANT_LANE_Z - S.z;
      if (TOWN_LOCATIONS.aggregate_plant) Object.assign(TOWN_LOCATIONS.aggregate_plant, { x: P.office.x + 6, z: P.office.z });
    })();
// Its site no longer needs the Workshop lane rule (it is far from it)
aggregatePlantSite = function () { return AGGREGATE_PLANT_SITE; };

// The spots he and the trucks use, on the real-size plants (world)
plantSpot = function (kind, what) {
      const B = plantOrigin('batch'), A = plantOrigin('asphalt'), L = PLANT_LANE_Z;
      const spots = {
        batch: { control: { x: B.x - 9, z: B.z - 4 }, bay: { x: B.x, z: B.z + L, rotY: 0 }, bins: { x: B.x + 26, z: B.z - 5 },
          silo: { x: B.x - 16, z: B.z - 5 }, mixer: { x: B.x, z: B.z - 5.5 }, stockpile: { x: B.x + 30, z: B.z - 30 } },
        asphalt: { control: { x: A.x - 12, z: A.z - 4 }, bay: { x: A.x, z: A.z + L, rotY: 0 }, bins: { x: A.x - 20, z: A.z - 14 },
          baghouse: { x: A.x + 14, z: A.z - 30 }, burner: { x: A.x + 26, z: A.z - 22 }, stockpile: { x: A.x - 24, z: A.z - 40 } }
      };
      const p = spots[kind][what];
      return { ...p };
    };

// A long conveyor gets a support about every 12 m, not every 2 m
function plantFewBents(list, n = 3) { if (list.length <= n) return list; const out = []; for (let i = 1; i <= n; i++) out.push(list[Math.min(list.length - 1, Math.round(i * (list.length + 1) / (n + 1)) - 1)]); return out; }

// --- The solids list ------------------------------------------------------------------------------
// { kind, x, z (local to that plant's origin), w, d, h, y0, round, color, label } — boxes or cylinders
const PLANT_SOLIDS = { batch: [], asphalt: [] };
function plantSolid(kind, o) { PLANT_SOLIDS[kind].push(o); return o; }

// A ladder at real size: 45 cm wide, a rung every 30 cm, with a cage above 3 m
function plantLadder(k, x, z, y0, y1, ry, label) {
      const m = plantMats().galv, s = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(0.36);
      k.beam(m, [x - s.x, y0, z - s.z], [x - s.x, y1, z - s.z], 0.07, label, true);
      k.beam(m, [x + s.x, y0, z + s.z], [x + s.x, y1, z + s.z], 0.07, label, true);
      for (let y = y0 + 0.48; y < y1; y += 0.48) k.beam(m, [x - s.x, y, z - s.z], [x + s.x, y, z + s.z], 0.045, label, true);
      // cage hoops from 3 m up
      const out = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(0.5);
      for (let y = y0 + 3 * PU; y < y1; y += 1.4) {
        k.beam(m, [x - s.x, y, z - s.z], [x - s.x + out.x, y, z - s.z + out.z], 0.04, label + ' (safety cage)', true);
        k.beam(m, [x + s.x, y, z + s.z], [x + s.x + out.x, y, z + s.z + out.z], 0.04, label + ' (safety cage)', true);
        k.beam(m, [x - s.x + out.x, y, z - s.z + out.z], [x + s.x + out.x, y, z + s.z + out.z], 0.04, label + ' (safety cage)', true);
      }
    }
// A platform with handrails all round (and a toe board) at height y
function plantPlatform(k, mat, x0, x1, z0, z1, y, label) {
      k.box(mat, x1 - x0, 0.16, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, label + ' (steel grating)');
      k.rail([x0, z0], [x1, z0], y + 0.08, label + ' handrail', PLANT_RAIL_H);
      k.rail([x0, z1], [x1, z1], y + 0.08, label + ' handrail', PLANT_RAIL_H);
      k.rail([x0, z0], [x0, z1], y + 0.08, label + ' handrail', PLANT_RAIL_H);
      k.rail([x1, z0], [x1, z1], y + 0.08, label + ' handrail', PLANT_RAIL_H);
    }
// A site cabin at real size: 2.6 m walls, 2.1 m door, a window, a flat roof with an overhang
function plantCabin(k, kind, cx, cz, w, d, label, { winFace = '+z', doorFace = '-z', color = 0xf4f4f5 } = {}) {
      const M = plantMats(), h = 2.6 * PU;
      k.box(M.concrete, w + 0.4, 0.3, d + 0.4, cx, 0.15, cz, label + ' base');
      k.box(M.cabin, w, h, d, cx, 0.3 + h / 2, cz, label);
      k.box(M.dark, w + 0.6, 0.2, d + 0.6, cx, 0.3 + h + 0.1, cz, label + ' roof');
      const face = (f, c, ww, hh, y, mat, lab) => {
        const [ax, s] = [f[1], f[0] === '+' ? 1 : -1];
        if (ax === 'z') k.box(mat, ww, hh, 0.08, cx + c, y, cz + s * (d / 2 + 0.03), lab);
        else k.box(mat, 0.08, hh, ww, cx + s * (w / 2 + 0.03), y, cz + c, lab);
      };
      face(winFace, 0, Math.min(w, d) * 0.55, 1.2 * PU, 0.3 + 1.6 * PU, M.glass, label + ' window');
      face(doorFace, w * 0.25 * (doorFace[1] === 'z' ? 1 : 0), 0.9 * PU, 2.1 * PU, 0.3 + 1.05 * PU, M.dark, label + ' door');
      k.box(M.grey, 0.9, 0.7, 0.6, cx - w / 2 + 1, 0.3 + h - 0.6, cz - d / 2 - 0.35, 'Air conditioner');
      plantSolid(kind, { x: cx, z: cz, w, d, h: h + 0.5, color, label });
    }

// --- Ready-mix batch plant (local to its load point) ------------------------------------------------
buildBatchPlantModel = function () {
      PLANT_SOLIDS.batch = [];
      const M = plantMats(), root = new THREE.Group(), parts = {}, k = plantKit(root), L = PLANT_LANE_Z;
      const deck = 5.0 * PU;                       // 5 m clear for a mixer truck under the chute
      // 1. The mixer tower straddling the load lane
      const tx0 = -4, tx1 = 4, tz0 = L - 4.6, tz1 = L + 4.6;
      k.legs(M.frame, tx0, tx1, tz0, tz1, 0, deck, 0.5, 'Mixer tower: steel columns', { braceX: false });
      [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => { k.box(M.concrete, 1.4, 0.5, 1.4, x, 0.25, z, 'Concrete footing'); plantSolid('batch', { x, z, w: 1.4, d: 1.4, h: deck, label: 'Mixer tower column' }); });
      // (yellow-and-black guards on the columns at truck height)
      [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => k.box(M.yellow, 0.7, 1.6, 0.7, x, 0.8, z, 'Column guard'));
      plantPlatform(k, M.frameDark, tx0 - 0.6, tx1 + 0.6, tz0 - 0.6, tz1 + 0.6, deck, 'Mixer deck');
      [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => k.beam(M.frame, [x, deck, z], [x, 14 * PU, z], 0.36, 'Mixer tower: upper frame'));
      [9.5 * PU, 13 * PU].forEach(y => { k.box(M.frameDark, tx1 - tx0, 0.3, 0.3, 0, y, tz0, 'Tower beam'); k.box(M.frameDark, tx1 - tx0, 0.3, 0.3, 0, y, tz1, 'Tower beam'); });
      plantPlatform(k, M.frameDark, tx0, tx1, tz0, tz1, 9.5 * PU, 'Weigh-hopper floor');
      k.box(M.galv, tx1 - tx0 + 1.2, 0.18, tz1 - tz0 + 1.2, 0, 14 * PU + 0.1, L, 'Tower roof', 0, 0, 0.05);
      // cladding on the upper tower (blue sheeting), open at the deck
      k.box(M.frame, tx1 - tx0, 13 * PU - 9.6 * PU, 0.1, 0, (9.6 * PU + 13 * PU) / 2, tz0 - 0.05, 'Tower cladding');
      k.box(M.frame, 0.1, 13 * PU - 9.6 * PU, tz1 - tz0, tx1 + 0.05, (9.6 * PU + 13 * PU) / 2, L, 'Tower cladding');
      // a stair tower at the north-east corner, clear of the load lane (trucks drive on east under the tower)
      for (let i = 0; i < 4; i++) {
        const y0 = i * deck / 4, y1 = y0 + deck / 4;
        k.beam(M.frameDark, [tx1 + 1.6, y0, tz0 - (i % 2 ? 4 : 0.6)], [tx1 + 1.6, y1, tz0 - (i % 2 ? 0.6 : 4)], 1.4, 'Stair flight');
      }
      plantSolid('batch', { x: tx1 + 1.6, z: tz0 - 2.3, w: 1.8, d: 4.4, h: deck, label: 'Stair tower' });
      plantSolid('batch', { x: 0, z: L, w: tx1 - tx0, d: tz1 - tz0, h: 14 * PU, y0: deck - 0.4, color: 0x1d4ed8, label: 'Mixer tower' });
      // 2. Twin-shaft mixer (3 m³) on the deck, the discharge gate and the loading chute over the truck
      const mixer = plantTwinShaft(4.2, 2.4, 1.8, 'Twin-shaft mixer (3 m³)', M.grey);
      mixer.group.position.set(0, deck + 0.1, L);
      root.add(mixer.group);
      parts.mixerShafts = mixer.shafts;
      k.cyl(M.grey, 1.1, 0.8, 0, deck - 0.5, L, 'Mixer discharge gate', { geo: 'pyr' });
      k.cyl(M.rubber, 0.45, 1.2, 0, deck - 1.5, L, 'Truck loading chute (rubber boot)', { r2: 0.45 });
      parts.chuteTip = new THREE.Vector3(0, deck - 2.1, L);
      // 3. Weigh hoppers on load cells, on the upper floor
      k.cyl(M.frame, 1.6, 2.0, 1.0, 9.5 * PU + 2.4, L - 1.2, 'Aggregate weigh hopper (on load cells)', { geo: 'pyr' });
      k.cyl(M.white, 0.9, 1.6, -1.8, 9.5 * PU + 2.2, L - 1.3, 'Cement weigh hopper (on load cells)', { geo: 'cone' });
      k.cyl(M.polyBlue, 0.6, 1.4, -1.6, 9.5 * PU + 1.6, L + 1.9, 'Water weigh tank');
      // 4. Two cement silos west of the tower: 3 m across, 19 m tall, on 4 m legs; screw conveyors up to the tower
      parts.screws = [];
      const sR = 1.5 * PU, legH = 4 * PU, coneH = 3 * PU, shellH = 12 * PU;
      [[-13, L - 6, 1], [-13, L - 16, 2]].forEach(([x, z, n]) => {
        const lab = `Cement silo ${n} (portland cement, 80 t)`;
        k.legs(M.frame, x - sR * 0.7, x + sR * 0.7, z - sR * 0.7, z + sR * 0.7, 0, legH, 0.4, `Cement silo ${n}: legs`);
        k.cyl(M.white, sR, coneH, x, legH + coneH / 2, z, lab, { geo: 'cone' });
        k.cyl(M.white, sR, shellH, x, legH + coneH + shellH / 2, z, lab);
        k.cyl(M.white, sR * 1.02, 0.8, x, legH + coneH + shellH + 0.4, z, lab, { geo: 'cone', rx: Math.PI });
        for (let y = legH + coneH + 2.4; y < legH + coneH + shellH; y += 2.4) k.cyl(M.galv, sR * 1.01, 0.12, x, y, z, `Silo ${n} stiffener ring`);
        const top = legH + coneH + shellH + 0.8;
        k.box(M.grey, 1.4, 1.1, 1.1, x, top + 0.55, z, `Silo ${n} dust collector (filter cartridges)`);
        const rr = sR * 0.68;
        [[-rr, -rr, rr, -rr], [-rr, rr, rr, rr], [-rr, -rr, -rr, rr], [rr, -rr, rr, rr]].forEach(([ax, az, bx, bz]) => k.rail([x + ax, z + az], [x + bx, z + bz], top - 0.2, `Silo ${n} roof rail`, PLANT_RAIL_H));
        plantLadder(k, x - sR - 0.4, z, legH, top + 1.2, Math.PI / 2, `Silo ${n} caged ladder`);
        k.pipe(M.galv, [x + sR + 0.15, 1.6, z], [x + sR + 0.15, top - 0.4, z], 0.12, `Silo ${n} pneumatic fill pipe (cement tanker connection)`);
        k.cyl(M.dark, 0.2, 0.3, x + sR + 0.15, 1.5, z, `Silo ${n} tanker coupling`);
        const from = [x, legH - 0.2, z], to = [-1.8, 9.5 * PU + 3.2, L - 1.3];
        k.pipe(M.frame, from, to, 0.3, `Screw conveyor ${n} (cement)`);
        const flange = new THREE.Group(); flange.position.set(...from);
        const fk = plantKit(flange);
        fk.cyl(M.dark, 0.36, 0.12, 0, 0, 0, `Screw conveyor ${n} inlet flange`);
        for (let i = 0; i < 4; i++) fk.box(M.yellow, 0.6, 0.1, 0.08, 0, -0.1, 0, `Screw conveyor ${n} turning`, i * Math.PI / 4);
        fk.flush(); root.add(flange); parts.screws.push(flange);
        parts['silo' + n] = new THREE.Vector3(x, top + 1.2, z);
        plantSolid('batch', { x, z, w: sR * 2, d: sR * 2, h: top, round: true, color: 0xe7e9ec, label: `Cement silo ${n}` });
      });
      // 5. Aggregate feeder: four 3 m bins over a weigh belt, loaded by a loader from the north
      const bins = [[16.4, 'sand', 'Sand bin (washed concrete sand)', M.sand], [21.2, 'stone', 'Gravel bin (20 mm stone)', M.gravel], [26, 'stone10', 'Crushed stone bin (10 mm)', M.stone], [30.8, 'sand2', 'Sand bin (coarse sand)', M.sand]];
      const bz = L - 9, bw = 4.8, bh0 = 3 * PU;
      k.legs(M.frame, 14, 33.2, bz - 2.6, bz + 2.6, 0, bh0, 0.4, 'Aggregate bins: legs');
      parts.binFill = [];
      bins.forEach(([x, key, lab, mat]) => {
        k.cyl(M.frame, bw * 0.72, 2.4, x, bh0 + 1.2, bz, lab + ': hopper', { geo: 'pyr', r2: 5.2 * 0.72 });
        const fill = plantPart(PLANT_GEO.box, mat, lab, x, bh0 + 3.6, bz);
        fill.scale.set(bw - 0.2, 2.4, 5.0);
        root.add(fill);
        parts.binFill.push({ mesh: fill, key });
      });
      [14, 18.8, 23.6, 28.4, 33.2].forEach(x => k.box(M.frame, 0.12, 3.6, 5.4, x, bh0 + 3.8, bz, 'Bin divider wall'));
      k.box(M.frame, 19.2, 3.6, 0.12, 23.6, bh0 + 3.8, bz + 2.7, 'Bin wall');
      k.box(M.frame, 19.2, 0.12, 2.4, 23.6, bh0 + 6.2, bz - 3.4, 'Bin loading flare', 0, 0.6);
      parts.binsTop = new THREE.Vector3(23.6, bh0 + 6, bz);
      plantSolid('batch', { x: 23.6, z: bz, w: 19.6, d: 5.6, h: bh0 + 5.8, color: 0x1d4ed8, label: 'Aggregate bins' });
      const wb = plantConveyor([34, 1.4, bz], [12, 1.4, bz], 1.3, 'Aggregate weigh belt conveyor (on load cells)', { bents: false });
      root.add(wb.group);
      parts.belts = [wb];
      // 6. The inclined belt (about 30 m) from the weigh belt up to the aggregate weigh hopper
      const inc = plantConveyor([11, 1.6, bz], [2.2, 9.5 * PU + 4.4, L - 1.2], 1.3, 'Inclined belt conveyor (aggregates to the mixer)', { cover: true, bents: false });
      root.add(inc.group);
      parts.belts.push(inc);
      [0.3, 0.62].forEach(f => {
        const p = new THREE.Vector3(11, 1.6, bz).lerp(new THREE.Vector3(2.2, 9.5 * PU + 4.4, L - 1.2), f);
        k.legs(M.frame, p.x - 0.9, p.x + 0.9, p.z - 0.8, p.z + 0.8, 0, p.y - 0.6, 0.3, 'Conveyor support bent', { braceZ: false });
        plantSolid('batch', { x: p.x, z: p.z, w: 2, d: 1.8, h: p.y, label: 'Conveyor support' });
      });
      // 7. Water tank (5 m x 4 m) with its pump and the line up to the water weigh tank
      k.cyl(M.polyBlue, 2.0 * PU / 2 * 1.6, 4 * PU, -6, 2 * PU + 0.3, L - 16, 'Water tank (25,000 L, filled from the lake)');
      k.box(M.concrete, 6, 0.3, 6, -6, 0.15, L - 16, 'Water tank base');
      k.run(M.galv, [[-6, 4 * PU + 0.3, L - 16], [-6, 4 * PU + 1.5, L - 16], [-1.6, 9.5 * PU + 1.0, L + 1.9]], 0.12, 'Water line to the mixer');
      plantSolid('batch', { x: -6, z: L - 16, w: 5.2, d: 5.2, h: 6.8, round: true, color: 0x2b6cb0, label: 'Water tank' });
      // 8. Admixture totes (1 m cubes) and the dosing pump
      [[2, L - 12], [3.8, L - 12]].forEach(([x, z], i) => {
        k.box(M.wood, 1.8, 0.24, 1.8, x, 0.12, z, 'Admixture tote pallet');
        k.box(i ? M.toteBlue : M.toteAmber, 1.6, 1.6, 1.6, x, 1.05, z, i ? 'Admixture tote: set retarder' : 'Admixture tote: water reducer');
      });
      plantSolid('batch', { x: 2.9, z: L - 12, w: 3.8, d: 2, h: 2, label: 'Admixture totes' });
      // 9. Control room (6 m x 3.2 m) beside the tower, its window on the load lane
      plantCabin(k, 'batch', -9, L - 7.2, 9.6, 5.1, 'Batch control room', { winFace: '+z', doorFace: '-x' });
      k.box(M.screen, 1.2, 0.8, 0.08, -9, 0.3 + 1.6 * PU, L - 7.2 + 2.62, 'Batching computer (mix designs and tickets)');
      const beacon = (mat, x, y, z, lab) => { const b = plantPart(new THREE.SphereGeometry(0.24, 12, 8), mat, lab, x, y, z); root.add(b); return b; };
      parts.beaconGreen = beacon(M.beaconGreen, -11, 0.3 + 2.6 * PU + 0.45, L - 5.2, 'Running light');
      parts.beaconAmber = beacon(M.beaconAmber, -7, 0.3 + 2.6 * PU + 0.45, L - 5.2, 'Service light (filters or mixer wear)');
      const sign = makeSignMesh('KELO-1 READY-MIX', { bg: '#1d4ed8', fg: '#ffffff', width: 7.6, height: 1.3 });
      sign.position.set(0, 11.3 * PU, tz1 + 0.12);
      sign.userData.plantLabel = 'Kelo-1 Ready-Mix';
      root.add(sign);
      k.flush();
      parts.stream = plantPart(new THREE.CylinderGeometry(0.3, 0.4, 1, 10), M.wetConcrete, 'Fresh concrete pouring into the truck', 0, deck - 2.6, L);
      parts.stream.scale.y = 1.0; parts.stream.visible = false;
      root.add(parts.stream);
      parts.mixPlume = new THREE.Vector3(0, deck + 2.6, L);
      return { root, parts };
    };

// --- Hot-mix asphalt plant (local to its load point under the hot silo) --------------------------
buildAsphaltPlantModel = function () {
      PLANT_SOLIDS.asphalt = [];
      const M = plantMats(), root = new THREE.Group(), parts = {}, L = PLANT_LANE_Z;
      let k = plantKit(root);
      // 1. Four cold feed bins (3.6 m), feeder belts and the collecting belt under them
      const bz = L - 22, bw = 5.8, bh0 = 2.6 * PU;
      const bins = [[-31, 'coarse', 'Cold feed bin: 19 mm crushed stone', M.gravel], [-25, 'chips', 'Cold feed bin: 10 mm chips', M.chips], [-19, 'fine', 'Cold feed bin: manufactured sand', M.sand], [-13, 'coarse2', 'Cold feed bin: 19 mm crushed stone', M.gravel]];
      k.legs(M.orange, -34.2, -9.8, bz - 2.8, bz + 2.8, 0, bh0, 0.4, 'Cold feed bins: legs');
      parts.binFill = [];
      bins.forEach(([x, key, lab, mat]) => {
        k.cyl(M.orange, bw * 0.72, 3.4, x, bh0 + 1.7, bz, lab, { geo: 'pyr', r2: 6 * 0.72 });
        k.box(M.orange, bw, 1.2, 0.12, x, bh0 + 4.0, bz - 3.2, lab + ': extension board', 0, 0.5);
        const fill = plantPart(new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat, lab, x, bh0 + 3.4, bz);
        fill.scale.set(1.1, 0.5, 1.15);
        root.add(fill);
        parts.binFill.push({ mesh: fill, key });
        k.box(M.dark, 2.4, 0.4, 1.4, x, bh0 - 0.6, bz, 'Variable-speed feeder belt');
      });
      plantSolid('asphalt', { x: -22, z: bz, w: 24.8, d: 6.2, h: bh0 + 4.6, color: 0xe8590c, label: 'Cold feed bins' });
      parts.belts = [];
      const coll = plantConveyor([-34, 1.0, bz + 3.6], [-8, 1.0, bz + 3.6], 1.1, 'Collecting conveyor (cold feed)', { bents: false, frameMat: M.orange });
      root.add(coll.group); parts.belts.push(coll);
      // 2. Inclined charging conveyor and the scalping screen, up to the drum's feed end
      const dz = L - 26, dx0 = 2, dx1 = 18, dyc = 4.6;      // drum: 10 m long (16 units), axis at 2.9 m
      const inc = plantConveyor([-7, 1.2, bz + 3.6], [-1.2, 8.2, dz], 1.1, 'Inclined charging conveyor', { frameMat: M.orange });
      root.add(inc.group); parts.belts.push(inc);
      plantFewBents(inc.bents, 2).forEach(p => k.legs(M.orange, p.x - 0.7, p.x + 0.7, p.z - 0.7, p.z + 0.7, 0, p.y - 0.6, 0.3, 'Conveyor support bent', { braceZ: false }));
      const screen = plantPart(new THREE.BoxGeometry(2.4, 1.2, 2.4), M.orange, 'Scalping screen (rejects oversize)', -0.8, 8.8, dz);
      root.add(screen); parts.screen = screen;
      k.legs(M.orange, -2, 0.4, dz - 1.2, dz + 1.2, 0, 8.2, 0.3, 'Scalping screen support');
      // 3. The drum dryer: 2.4 m across, turning on trunnion rollers, burner at the east end
      const dR = 1.2 * PU, dl = dx1 - dx0;
      const drum = new THREE.Group(); drum.position.set((dx0 + dx1) / 2, dyc, dz); drum.rotation.z = -0.05;
      const spin = new THREE.Group(); drum.add(spin);
      const sk = plantKit(spin);
      sk.cyl(M.drum, dR, dl, 0, 0, 0, 'Drum dryer (counter-flow, turning)', { rz: Math.PI / 2 });
      [-dl * 0.3, dl * 0.3].forEach(x => sk.cyl(M.dark, dR + 0.22, 0.5, x, 0, 0, 'Drum riding ring', { rz: Math.PI / 2 }));
      sk.cyl(M.grey, dR + 0.3, 0.3, dl * 0.05, 0, 0, 'Drum girth sprocket', { rz: Math.PI / 2 });
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sk.box(M.dark, dl * 0.92, 0.08, 0.16, 0, Math.cos(a) * (dR + 0.02), Math.sin(a) * (dR + 0.02), 'Drum dryer shell seam', 0, a, 0); }
      sk.flush(); root.add(drum); parts.drum = spin;
      k.box(M.orange, dl + 2, 0.5, 0.5, (dx0 + dx1) / 2, 1.6, dz - 2.2, 'Drum frame');
      k.box(M.orange, dl + 2, 0.5, 0.5, (dx0 + dx1) / 2, 1.6, dz + 2.2, 'Drum frame');
      [dx0 + 3, dx1 - 3].forEach(x => [-1.3, 1.3].forEach(o => { k.cyl(M.grey, 0.5, 0.7, x, dyc - dR - 0.4, dz + o, 'Trunnion roller', { rz: Math.PI / 2 }); k.box(M.orange, 0.9, dyc - dR - 1.6, 0.8, x, (dyc - dR - 0.6) / 2 + 0.6, dz + o, 'Trunnion pedestal'); }));
      [dx0 + 0.5, (dx0 + dx1) / 2, dx1 - 0.5].forEach(x => k.legs(M.orange, x - 0.4, x + 0.4, dz - 2.2, dz + 2.2, 0, 1.6, 0.36, 'Drum frame legs', { braceZ: false }));
      k.box(M.dark, 1.2, 1.1, 1.0, 10, 1.2, dz + 3.2, 'Drum drive gear motor');
      plantSolid('asphalt', { x: (dx0 + dx1) / 2, z: dz, w: dl + 2, d: 4.8, h: dyc + dR, color: 0x3b4047, label: 'Drum dryer' });
      k.box(M.asphaltGrey, 1.8, 5.6, 5.0, dx0 - 1.2, 3.6, dz, 'Feed breeching (exhaust gases leave here)');
      k.run(M.asphaltGrey, [[dx0 - 1.2, 6.4, dz], [dx0 - 1.2, 11, dz], [8, 11, L - 34]], 0.9, 'Exhaust duct to the baghouse');
      k.box(M.asphaltGrey, 1.0, 5.4, 5.2, dx1 + 0.7, 3.6, dz, 'Burner hood (hot aggregate falls out here)');
      const glow = plantPart(new THREE.CircleGeometry(0.8, 20), M.glow, 'Burner sight glass', dx1 + 1.25, 4.8, dz + 1.4);
      glow.rotation.y = Math.PI / 2; root.add(glow); parts.glow = glow;
      k.cyl(M.orange, 1.0, 2.4, dx1 + 3.2, dyc, dz, 'Burner (diesel or natural gas)', { rz: Math.PI / 2 });
      k.cyl(M.orange, 1.3, 1.0, dx1 + 3.4, 1.6, dz - 2.2, 'Combustion air blower', { rx: Math.PI / 2 });
      const flame = new THREE.Group(); flame.position.set(dx1 + 1.6, dyc, dz);
      const outer = plantPart(new THREE.ConeGeometry(1.0, 4.0, 16, 1, true), M.flame, 'Burner flame'); outer.rotation.z = Math.PI / 2; outer.position.x = -1.6;
      const core = plantPart(new THREE.ConeGeometry(0.5, 2.6, 12, 1, true), M.flameCore, 'Burner flame'); core.rotation.z = Math.PI / 2; core.position.x = -1.1;
      [outer, core].forEach(m => { m.castShadow = false; m.receiveShadow = false; });
      flame.add(outer, core); flame.visible = false; root.add(flame); parts.flame = flame;
      plantSolid('asphalt', { x: dx1 + 3, z: dz - 0.6, w: 5, d: 6, h: 6.6, label: 'Burner and blower' });
      // 4. Baghouse (4 m x 10 m x 6 m) on legs, the exhaust fan and the 15 m stack
      const hx = 10, hz = L - 36;
      k.legs(M.asphaltGrey, hx - 7.6, hx + 7.6, hz - 2.8, hz + 2.8, 0, 3 * PU, 0.4, 'Baghouse legs', { braceZ: false });
      k.box(M.asphaltGrey, 16, 6 * PU, 6.4, hx, 3 * PU + 3 * PU, hz, 'Baghouse dust collector (filter bags)');
      [-5.4, 0, 5.4].forEach(dx => k.cyl(M.asphaltGrey, 2.6, 2.4, hx + dx, 3 * PU - 1.2, hz, 'Baghouse dust hopper', { geo: 'pyr', r2: 3.0 }));
      plantPlatform(k, M.asphaltGrey, hx - 8, hx + 8, hz - 3.4, hz + 3.4, 9 * PU + 0.1, 'Baghouse roof walkway');
      plantLadder(k, hx - 8.4, hz, 0, 9 * PU + 1.4, Math.PI / 2, 'Baghouse ladder');
      plantSolid('asphalt', { x: hx, z: hz, w: 16.4, d: 6.8, h: 9 * PU, y0: 0, color: 0xa3a8ae, label: 'Baghouse' });
      k.cyl(M.orange, 1.5, 1.2, hx + 11, 2.4, hz - 0.4, 'Exhaust fan (induced draft)', { rx: Math.PI / 2 });
      k.pipe(M.asphaltGrey, [hx + 8, 8, hz], [hx + 11, 3.6, hz - 0.4], 0.7, 'Fan inlet duct');
      const sx = hx + 13.6, sz = hz - 1.2, stackH = 15 * PU;
      k.cyl(M.galv, 0.6 * PU, stackH, sx, stackH / 2, sz, 'Exhaust stack (15 m)');
      k.cyl(M.dark, 0.6 * PU + 0.1, 0.3, sx, stackH, sz, 'Stack lip');
      k.cyl(M.galv, 1.9, 0.12, sx, stackH * 0.62, sz, 'Stack sampling platform');
      plantLadder(k, sx - 1.3, sz, 0.2, stackH * 0.64, Math.PI / 2, 'Stack ladder');
      parts.stackTop = new THREE.Vector3(sx, stackH + 0.4, sz);
      plantSolid('asphalt', { x: sx, z: sz, w: 2, d: 2, h: stackH, round: true, color: 0xb7bdc5, label: 'Exhaust stack' });
      plantSolid('asphalt', { x: hx + 11, z: hz - 0.4, w: 3.4, d: 3, h: 4, label: 'Exhaust fan' });
      // 5. Pugmill under the drum's discharge, with the bitumen spray bar
      const pug = plantTwinShaft(3.6, 2.0, 1.4, 'Pugmill (twin-shaft asphalt mixer)', M.orange);
      pug.group.position.set(dx1 + 0.4, 2.0, L - 18); root.add(pug.group); parts.pugShafts = pug.shafts;
      k.legs(M.orange, dx1 - 1.6, dx1 + 2.4, L - 19.4, L - 16.6, 0, 2.0, 0.3, 'Pugmill legs', { braceZ: false });
      k.pipe(M.dark, [dx1 + 0.6, dyc - dR, dz + 1.4], [dx1 + 0.4, 3.4, L - 18.6], 0.4, 'Hot aggregate chute (from the drum to the pugmill)');
      plantSolid('asphalt', { x: dx1 + 0.4, z: L - 18, w: 4.4, d: 3.4, h: 3.6, label: 'Pugmill' });
      // 6. Slat conveyor from the pugmill up to the hot silo over the load lane
      const silR = 1.8 * PU, silLeg = 4.5 * PU, silH = 9 * PU;
      const slat = plantConveyor([dx1 - 1.6, 2.2, L - 18], [silR * 0.4, silLeg + silH + 1.6, L - 1.5], 1.0, 'Slat (drag) conveyor to the silo', { frameMat: M.orange, cover: true });
      root.add(slat.group); parts.belts.push(slat); parts.slat = slat;
      plantFewBents(slat.bents, 3).forEach(p => { k.legs(M.orange, p.x - 0.6, p.x + 0.6, p.z - 0.6, p.z + 0.6, 0, p.y - 0.6, 0.3, 'Slat conveyor support', { braceZ: false }); plantSolid('asphalt', { x: p.x, z: p.z, w: 1.6, d: 1.6, h: p.y, label: 'Slat conveyor support' }); });
      // 7. Hot storage silo (3.6 m, insulated) on legs over the lane, 4.5 m clear, with the clam gate
      const lx = silR + 0.8, lz = 4.6;
      k.legs(M.orange, -lx, lx, L - lz, L + lz, 0, silLeg, 0.5, 'Hot storage silo legs', { braceX: false });
      [[-lx, L - lz], [lx, L - lz], [-lx, L + lz], [lx, L + lz]].forEach(([x, z]) => { k.box(M.concrete, 1.4, 0.5, 1.4, x, 0.25, z, 'Concrete footing'); k.box(M.yellow, 0.8, 1.6, 0.8, x, 0.8, z, 'Column guard'); plantSolid('asphalt', { x, z, w: 1.4, d: 1.4, h: silLeg, label: 'Hot silo leg' }); });
      k.box(M.orange, lx * 2 + 0.6, 0.5, lz * 2 + 0.6, 0, silLeg, L, 'Silo support ring beam');
      k.cyl(M.cladding, silR, 2.4, 0, silLeg + 1.2, L, 'Hot storage silo (insulated)', { geo: 'cone' });
      k.cyl(M.cladding, silR, silH - 2.4, 0, silLeg + 2.4 + (silH - 2.4) / 2, L, 'Hot storage silo (insulated, 150 t)');
      k.cyl(M.cladding, silR * 1.03, 0.9, 0, silLeg + silH + 0.45, L, 'Hot storage silo roof', { geo: 'cone', rx: Math.PI });
      [silLeg + 4.5, silLeg + 9.5].forEach(y => k.cyl(M.galv, silR * 1.01, 0.14, 0, y, L, 'Silo cladding band'));
      k.box(M.dark, 1.2, 0.7, 1.2, 0, silLeg - 0.4, L, 'Silo clam gate');
      // (a square of rail inside the round roof's edge, standing on the roof)
      const rr = silR * 0.68;
      [[-rr, -rr, rr, -rr], [-rr, rr, rr, rr], [-rr, -rr, -rr, rr], [rr, -rr, rr, rr]].forEach(([ax, az, bx, bz]) => k.rail([ax, L + az], [bx, L + bz], silLeg + silH + 0.6, 'Silo roof rail', PLANT_RAIL_H));
      plantLadder(k, -silR - 0.5, L - 2, silLeg, silLeg + silH + 1.2, Math.PI / 2, 'Silo ladder');
      parts.gateTip = new THREE.Vector3(0, silLeg - 0.8, L);
      parts.siloTop = new THREE.Vector3(0, silLeg + silH + 1.2, L);
      plantSolid('asphalt', { x: 0, z: L, w: silR * 2, d: silR * 2, h: silLeg + silH + 1, y0: silLeg - 0.8, round: true, color: 0xd3d7dc, label: 'Hot storage silo' });
      // 8. Two horizontal bitumen tanks (3 m x 12 m) on saddles, the hot-oil heater and the binder line
      const tR = 1.5 * PU, tL = 12 * PU;
      [[L - 10], [L - 15]].forEach(([z], i) => {
        k.cyl(M.cladding, tR, tL, 27, tR + 0.8, z, `Bitumen tank ${i + 1} (heated, insulated, 60 t)`, { rz: Math.PI / 2 });
        [27 - tL * 0.35, 27 + tL * 0.35].forEach(x => k.box(M.concrete, 1.2, tR + 0.6, tR * 1.6, x, (tR + 0.6) / 2, z, 'Tank saddle'));
        plantSolid('asphalt', { x: 27, z, w: tL, d: tR * 2, h: tR * 2 + 0.8, color: 0xd3d7dc, label: `Bitumen tank ${i + 1}` });
      });
      k.box(M.orange, 3.2, 3.6, 2.6, 27 + tL / 2 + 2.6, 1.8, L - 12.5, 'Hot-oil heater (keeps the bitumen at 160 °C)');
      k.cyl(M.galv, 0.25, 4, 27 + tL / 2 + 3.4, 5.6, L - 12.5, 'Hot-oil heater flue');
      k.run(M.cladding, [[27 - tL / 2, 1.4, L - 12.5], [dx1 + 3, 1.4, L - 15], [dx1 + 1.6, 3.0, L - 18]], 0.18, 'Heated bitumen line (to the spray bar)');
      parts.tankVent = new THREE.Vector3(27, tR * 2 + 1.2, L - 10);
      parts.heaterFlue = new THREE.Vector3(27 + tL / 2 + 3.4, 7.8, L - 12.5);
      plantSolid('asphalt', { x: 27 + tL / 2 + 2.6, z: L - 12.5, w: 3.4, d: 2.8, h: 3.6, label: 'Hot-oil heater' });
      // 9. Burner fuel tank
      k.cyl(M.white, 1.2, 4.8, 34, 1.6, L - 30, 'Burner diesel tank (double-walled)', { rz: Math.PI / 2 });
      plantSolid('asphalt', { x: 34, z: L - 30, w: 5, d: 2.6, h: 2.8, label: 'Burner fuel tank' });
      // 10. Control house beside the lane, its window on the silo
      plantCabin(k, 'asphalt', -12, L - 7.2, 8, 5.1, 'Asphalt plant control house', { winFace: '+x', doorFace: '-z' });
      const beacon = (mat, x, y, z, lab) => { const b = plantPart(new THREE.SphereGeometry(0.24, 12, 8), mat, lab, x, y, z); root.add(b); return b; };
      parts.beaconGreen = beacon(M.beaconGreen, -9, 0.3 + 2.6 * PU + 0.45, L - 6, 'Running light');
      parts.beaconAmber = beacon(M.beaconAmber, -9, 0.3 + 2.6 * PU + 0.45, L - 8.4, 'Service light (baghouse bags or burner)');
      const sign = makeSignMesh('KELO-1 HOT MIX', { bg: '#c2410c', fg: '#ffffff', width: 6.4, height: 1.2 });
      sign.position.set(0, silLeg + silH * 0.6, L + silR + 0.15);
      sign.userData.plantLabel = 'Kelo-1 Hot Mix';
      root.add(sign);
      k.flush();
      parts.stream = plantPart(new THREE.CylinderGeometry(0.45, 0.7, 1, 10), M.blackMix, 'Hot-mix asphalt dropping into the truck', 0, silLeg - 2.4, L);
      parts.stream.scale.y = 1.4; parts.stream.visible = false;
      root.add(parts.stream);
      return { root, parts };
    };

// --- Far away: the same solids as plain boxes and cylinders in their colours --------------------------
plantStandIns = function (kind) {
      if (!PLANT_SOLIDS[kind].length) (kind === 'batch' ? buildBatchPlantModel : buildAsphaltPlantModel)().root.traverse(o => { if (o.geometry && !Object.values(PLANT_GEO).includes(o.geometry)) o.geometry.dispose(); });
      const spots = PLANT_SOLIDS[kind].filter(s => s.w * s.d > 3 || s.h > 8).map(s => ({ x: s.x, y: s.y0 || 0, z: s.z, w: s.w, h: s.h - (s.y0 || 0), d: s.d, color: s.color || 0x8b929b }));
      return perfStandIns(spots, { castShadow: true });
    };

// Obstacles: a circle (or a row of circles along a long solid) for every solid that reaches the ground.
// The load lane under the tower and the silo stays open: only their legs are solid there.
aggregatePlantObstacles = function () {
      const out = [];
      ['batch', 'asphalt'].forEach(kind => {
        if (!PLANT_SOLIDS[kind].length) plantStandIns(kind);
        const O = plantOrigin(kind);
        PLANT_SOLIDS[kind].forEach(s => {
          if ((s.y0 || 0) > 1.5) return;   // raised over the lane: legs carry it
          const long = Math.max(s.w, s.d), short = Math.min(s.w, s.d), n = Math.max(1, Math.round(long / short));
          for (let i = 0; i < n; i++) {
            const f = n === 1 ? 0 : (i / (n - 1) - 0.5) * (long - short);
            out.push({ x: O.x + s.x + (s.w >= s.d ? f : 0), z: O.z + s.z + (s.w >= s.d ? 0 : f), r: short / 2 + 0.3, plant: kind });
          }
        });
      });
      // the weighbridge's scale house, the office and the washout's tank
      const P = SITE.plants;
      out.push({ x: P.office.x, z: P.office.z, r: 3.6 }, { x: P.weighbridge.x, z: P.weighbridge.z - 8.8, r: 2.6 }, { x: P.washout.x + 6, z: P.washout.z, r: 2.4 });
      return out;
    };
// The Map tab: each plant's solids as footprints
if (typeof minimapBuildings === 'function') {
  const plantSiteOrigBuildings = minimapBuildings;
  minimapBuildings = function () {
      const b = plantSiteOrigBuildings().filter(x => !(x.icon === '🏗️' || x.icon === '🛢️'));
      ['batch', 'asphalt'].forEach(kind => {
        if (!PLANT_SOLIDS[kind].length) return;
        const O = plantOrigin(kind);
        PLANT_SOLIDS[kind].filter(s => s.w * s.d > 8).forEach(s => b.push({ x: O.x + s.x, z: O.z + s.z, w: s.w, d: s.d, color: kind === 'batch' ? '#1d4ed8' : '#c2410c', icon: kind === 'batch' ? '🏗️' : '🛢️' }));
      });
      return b;
    };
}

// --- The yard: lanes, weighbridge, washout, office, markings, signs ---------------------------------
buildAggregatePlantGround = function () {
      const P = SITE.plants, M = plantMats(), g = new THREE.Group(), k = plantKit(g), y = P.y;
      const gy = (x, z) => getAnalyticalGroundHeight(x, z);
      // Concrete slabs under each plant's machines and the load aprons (the loop's lanes are paved roads,
      // js/roads.js: plant_loop)
      [['batch', -16, 36, -24, 6], ['asphalt', -36, 42, -40, 6]].forEach(([kind, x0, x1, z0, z1]) => {
        const O = plantOrigin(kind);
        k.box(M.concrete, x1 - x0, 0.1, (z1 - z0), O.x + (x0 + x1) / 2, y + 0.04, O.z + PLANT_LANE_Z + (z0 + z1) / 2, 'Concrete slab');
        // a stop line and a "LOAD HERE" box at each load point
        k.box(M.paint, 0.3, 0.02, 9, O.x + 3.2, y + 0.11, O.z + PLANT_LANE_Z, 'Stop line (truck under the chute)');
        [-1, 1].forEach(s => k.box(M.yellow, 9, 0.02, 0.25, O.x - 1.5, y + 0.11, O.z + PLANT_LANE_Z + s * 4.2, 'Load bay marking'));
      });
      // Direction arrows round the loop (one way)
      const arrow = (x, z, ry) => { k.box(M.paint, 3.2, 0.02, 0.5, x, y + 0.11, z, 'One-way arrow', ry); k.box(M.paint, 1.2, 0.02, 0.5, x + Math.cos(ry) * 1.2 - Math.sin(ry) * 0.5, y + 0.11, z - Math.sin(ry) * 1.2 - Math.cos(ry) * 0.5, 'One-way arrow', ry + 0.7); };
      arrow(146, -36, Math.PI / 2); arrow(210, -57.45 + 3.8, 0); arrow(292, -40, -Math.PI / 2); arrow(250, -22, Math.PI); arrow(160, -22, Math.PI);
      // The weighbridge: an 18 m x 3 m steel deck flush with the lane, its scale house and the readout
      const W = P.weighbridge;
      k.box(M.concrete, W.l + 1.2, 0.3, W.w + 1.2, W.x, y + 0.02, W.z, 'Weighbridge pit (concrete)');
      k.box(M.galv, W.l, 0.08, W.w, W.x, y + 0.15, W.z, 'Weighbridge deck (18 m, 60 t)');
      for (let x = W.x - W.l / 2 + 1.6; x < W.x + W.l / 2; x += 3.2) k.box(M.dark, 0.12, 0.02, W.w, x, y + 0.2, W.z, 'Weighbridge deck plate joint');
      k.box(M.cabin, 5, 2.6 * PU, 3.6, W.x, y + 1.3 * PU, W.z - 8.8, 'Scale house');
      k.box(M.dark, 5.4, 0.2, 4, W.x, y + 2.6 * PU + 0.1, W.z - 8.8, 'Scale house roof');
      k.box(M.glass, 3, 1.2 * PU, 0.08, W.x, y + 1.6 * PU, W.z - 6.96, 'Scale house window (over the weighbridge)');
      const readout = makeSignMesh('00.0 t', { bg: '#111827', fg: '#f87171', width: 3.0, height: 1.0 });
      readout.position.set(W.x + W.l / 2 + 2, y + 3.2, W.z - 4.2); readout.userData.plantLabel = 'Weighbridge display';
      g.add(readout);
      // The washout bay: a sloped concrete pad, a settling pit and a water tank with a hose stand
      const X = P.washout;
      k.box(M.concrete, 12, 0.2, 8, X.x - 2, y + 0.05, X.z, 'Truck washout pad');
      k.box(M.dark, 4, 0.1, 3, X.x - 2, y + 0.12, X.z + 2.4, 'Settling pit grate');
      k.cyl(M.polyBlue, 2.0, 4.0, X.x + 6, y + 2.0, X.z, 'Washout water tank');
      k.beam(M.galv, [X.x + 3.5, y, X.z - 2], [X.x + 3.5, y + 4, X.z - 2], 0.12, 'Hose stand', true);
      // The site office at the gate
      const O = P.office;
      k.box(M.concrete, 10, 0.3, 6, O.x, y + 0.15, O.z, 'Site office base');
      k.box(M.cabin, 9.6, 2.6 * PU, 5.6, O.x, y + 0.3 + 1.3 * PU, O.z, 'Site office (tickets, dispatch)');
      k.box(M.dark, 10.2, 0.2, 6.2, O.x, y + 0.3 + 2.6 * PU + 0.1, O.z, 'Site office roof');
      k.box(M.glass, 5, 1.2 * PU, 0.08, O.x, y + 0.3 + 1.6 * PU, O.z - 2.84, 'Site office window');
      // Gate posts and a barrier arm
      k.box(M.yellow, 0.4, 1.8, 0.4, P.gate.x + 2, y + 0.9, P.gate.z + 6, 'Gate post');
      k.box(M.paint, 0.2, 0.2, 9, P.gate.x + 2, y + 1.6, P.gate.z + 1.4, 'Barrier arm');
      // Jersey barriers along the lake side and the east edge
      for (let x = P.minX + 8; x < P.maxX - 4; x += 4) k.box(M.concrete, 3.6, 1.3, 0.8, x, gy(x, P.maxZ) + 0.65, P.maxZ - 1, 'Concrete jersey barrier');
      k.flush();
      const sign = (text, x, z, ry, bg = '#1d4ed8') => {
        const sy = gy(x, z);
        g.add(plantPart(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), M.galv, 'Sign post', x, sy + 2, z));
        const s = makeSignMesh(text, { bg, fg: '#ffffff', width: 6, height: 1.1 });
        s.position.set(x, sy + 3.8, z); s.rotation.y = ry; s.userData.plantLabel = text;
        g.add(s);
      };
      sign('KELO-1 CONCRETE & ASPHALT', P.gate.x - 3, P.gate.z + 9, 0);
      sign('ONE WAY - TRUCKS', P.gate.x + 12, P.gate.z + 7, 0, '#111827');
      sign('WEIGHBRIDGE - STOP', W.x + W.l / 2 + 4, W.z + 6, 0, '#b91c1c');
      sign('WASHOUT', X.x - 2, X.z + 6, 0, '#0f766e');
      return g;
    };

// The site is on the valley's mesh now: its gravel colour comes with the ground (siteLandColour)
(function plantSiteColour() {
      const orig = siteLandColour, gravel = new THREE.Color(0x9a948a), dark = new THREE.Color(0x7d786f);
      siteLandColour = function (c, x, y, z) {
        if (siteInBox(SITE.plants, x, z, -1)) { const w = (Math.sin(x * 2.3) * Math.cos(z * 3.1) + 1) / 2; return c.copy(gravel).lerp(dark, w / 1.5); }
        return orig(c, x, y, z);
      };
    })();

// The plumes: the mixer's comes from the new mixer
(function plantPlumeOrigin() {
      const orig = showPlantDetail;
      showPlantDetail = function (kind, near) {
        const had = plantModels[kind];
        orig(kind, near);
        const built = plantModels[kind];
        if (!had && built && kind === 'batch' && built.parts.plumes && built.parts.plumes.mix && built.parts.mixPlume) built.parts.plumes.mix.origin.copy(built.parts.mixPlume);
      };
    })();

// Old saves: trucks parked at the plant's bays by the Workshop move to the new bays (once, with the map
// migration; the old site's land stays, as meadow beside the campus)
const PLANT_SITE_2026_OLD = { minX: 60, maxX: 86, minZ: -10, maxZ: 14 };
function plantSiteMoveTrucks() {
      const O = PLANT_SITE_2026_OLD;
      (state.vehicles || []).forEach(v => {
        if (!v || !(v.x > O.minX && v.x < O.maxX && v.z > O.minZ && v.z < O.maxZ)) return;
        const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
        const slots = type && typeof parkingSlotsFor === 'function' ? parkingSlotsFor(type, v.name) : null;
        if (slots && slots.length) [v.x, v.z] = slots[0];
      });
    }

// --- The one-way truck loop in his driving ---------------------------------------------------------
// A road vehicle going into, out of or about the plant site follows the loop (SITE.plants.loop): in at
// the gate, north up the queue lane, east along the load lane; out by the east leg to the exit. The
// waypoints are driven in order before the final spot (one hook in js/vehicles.js driveVehicle).
function plantLoopWaypoints(v, type, from, to) {
      if (!type || type.mode === 'air' || type.mode === 'water' || !from || !to) return [];
      if (v && !['truck', 'mixer', 'pickup'].includes(v.kind)) return [];
      const P = SITE.plants, L = P.loop, lz = P.laneZ;
      const inside = p => siteInBox(P, p.x, p.z, 2);
      const G = { x: L[0][0], z: L[0][1] }, Q0 = { x: L[1][0], z: L[1][1] }, Q1 = { x: L[2][0], z: L[2][1] };
      const E1 = { x: L[3][0], z: L[3][1] }, E0 = { x: L[4][0], z: L[4][1] }, X = { x: L[5][0], z: L[5][1] };
      const onLane = x => ({ x: Math.max(Q1.x, Math.min(E1.x, x)), z: lz });
      const a = inside(from), b = inside(to);
      if (!a && b) return [G, Q0, Q1, onLane(to.x)];
      if (a && !b) return [onLane(from.x), E1, E0, X, G];
      if (a && b) {
        // forward along the load lane is fine; anything else goes round the loop again
        if (to.x >= from.x - 3) return [onLane(from.x), onLane(to.x)];
        return [onLane(from.x), E1, E0, Q0, Q1, onLane(to.x)];
      }
      return [];
    }
