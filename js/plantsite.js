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
let plantHazardMatCache = null;
function plantHazardMat() {
      if (!plantHazardMatCache && typeof hvAtlas === 'function') {
        plantHazardMatCache = new THREE.MeshStandardMaterial({ map: hvAtlas(), roughness: 0.55, metalness: 0.25 });
      }
      return plantHazardMatCache;
    }

// A site cabin at real size: 2.6 m walls, 2.1 m door, bldKit trim/eaves/lamps/litGlass and interior desk
function plantCabin(k, kind, cx, cz, w, d, label, { winFace = '+z', doorFace = '-z', color = 0xf4f4f5, signText = null, signBg = '#1e293b' } = {}) {
      const M = plantMats(), h = 2.6 * PU;
      const K = typeof bldKit === 'function' ? bldKit() : null;
      k.box(M.concrete, w + 0.5, 0.24, d + 0.5, cx, 0.12, cz, label + ' base');
      k.box(M.cabin, w, h, d, cx, 0.24 + h / 2, cz, label);
      k.box(M.dark, w + 0.6, 0.2, d + 0.6, cx, 0.24 + h + 0.1, cz, label + ' roof');
      if (K && k.parent) {
        const g = new THREE.Group();
        g.position.set(cx, 0.24, cz);
        k.parent.add(g);
        bldBase(g, w, d, h, { foundation: false, cornerMat: K.darkTrim });
        bldEaves(g, w, d, h + 0.04, { overhang: 0.28, fascia: K.darkTrim, gutterSides: [1, -1] });
        const sideMap = { '+z': 'front', '-z': 'back', '+x': 'right', '-x': 'left' };
        const wf = bldFace(g, sideMap[winFace] || 'front', w, d);
        const winW = Math.min(w, d) * 0.55, winH = 1.2 * PU, winY = 1.55 * PU;
        bldWindow(wf, 0, winY, winW, winH, { frame: K.darkTrim, glass: K.litGlass });
        bldLamp(wf, -winW * 0.55, winY + winH * 0.35);
        // Side observation window on an adjacent wall for extra visibility & dusk glow
        const sideWinMap = { '+z': 'right', '-z': 'left', '+x': 'front', '-x': 'back' };
        const swf = bldFace(g, sideWinMap[winFace] || 'right', w, d);
        bldWindow(swf, 0, winY, Math.min(w, d) * 0.42, 0.95 * PU, { frame: K.darkTrim, glass: K.litGlass });
        const df = bldFace(g, sideMap[doorFace] || 'back', w, d);
        const doorX = doorFace[1] === 'z' ? w * 0.25 : 0, doorW = 0.9 * PU, doorH = 2.1 * PU;
        const dp = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.06), K.darkMetal);
        dp.position.set(doorX, doorH / 2, 0.03);
        dp.castShadow = true; dp.userData.plantLabel = label + ' door';
        df.add(dp);
        bldDoor(df, doorX, doorW, doorH, { frame: K.darkTrim, doorDepth: 0.06 });
        bldLamp(df, doorX, doorH + 0.42);
        // Exterior electrical disconnect box & conduit beside the door
        const ebox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.16), K.darkMetal);
        ebox.position.set(doorX - doorW * 0.85, 1.45, 0.08);
        ebox.userData.plantLabel = label + ' electrical panel';
        df.add(ebox);
        if (signText && typeof makeSignMesh === 'function') {
          const s = makeSignMesh(signText, { bg: signBg, fg: '#f8fafc', width: Math.min(w * 0.72, 4.4), height: 0.72 });
          s.position.set(0, h - 0.32, 0.08);
          s.userData.plantLabel = signText;
          wf.add(s);
        }
        // Interior control desk, dual monitors & ceiling light (glows at dusk)
        const desk = new THREE.Group();
        const rotMap = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 };
        desk.rotation.y = rotMap[winFace] || 0;
        const addDeskPart = (geo, mat, px, py, pz, rx = 0, ry = 0) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(px, py, pz); m.rotation.set(rx, ry, 0);
          m.userData.plantLabel = label + ' control desk';
          desk.add(m);
        };
        addDeskPart(new THREE.BoxGeometry(2.2, 0.08, 0.9), M.dark, 0, 0.95, 0);
        addDeskPart(new THREE.BoxGeometry(0.12, 0.92, 0.75), M.grey, -0.95, 0.46, 0);
        addDeskPart(new THREE.BoxGeometry(0.12, 0.92, 0.75), M.grey, 0.95, 0.46, 0);
        addDeskPart(new THREE.BoxGeometry(1.8, 0.28, 0.45), M.asphaltGrey, 0, 1.12, 0.15, 0.35);
        addDeskPart(new THREE.BoxGeometry(0.68, 0.44, 0.05), M.screen, -0.45, 1.38, -0.1, 0, 0.15);
        addDeskPart(new THREE.BoxGeometry(0.68, 0.44, 0.05), M.screen, 0.45, 1.38, -0.1, 0, -0.15);
        addDeskPart(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), M.dark, 0, 0.55, -0.75);
        addDeskPart(new THREE.BoxGeometry(0.5, 0.55, 0.08), M.dark, 0, 0.9, -0.98);
        // Interior overhead fluorescent fixture (shared K.bulb glows at dusk)
        const ceilBulb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.28), K.bulb);
        ceilBulb.position.set(0, h - 0.14, 0);
        ceilBulb.userData.plantLabel = label + ' interior light';
        desk.add(ceilBulb);
        g.add(desk);
      } else {
        const face = (f, c, ww, hh, y, mat, lab) => {
          const [ax, s] = [f[1], f[0] === '+' ? 1 : -1];
          if (ax === 'z') k.box(mat, ww, hh, 0.08, cx + c, y, cz + s * (d / 2 + 0.03), lab);
          else k.box(mat, 0.08, hh, ww, cx + s * (w / 2 + 0.03), y, cz + c, lab);
        };
        face(winFace, 0, Math.min(w, d) * 0.55, 1.2 * PU, 0.24 + 1.6 * PU, M.glass, label + ' window');
        face(doorFace, w * 0.25 * (doorFace[1] === 'z' ? 1 : 0), 0.9 * PU, 2.1 * PU, 0.24 + 1.05 * PU, M.dark, label + ' door');
      }
      k.box(M.grey, 0.9, 0.7, 0.6, cx - w / 2 + 1, 0.24 + h - 0.6, cz - d / 2 - 0.35, 'Air conditioner');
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
      [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => { k.box(M.concrete, 1.4, 0.5, 1.4, x, 0.25, z, 'Concrete footing'); plantSolid('batch', { x, z, w: 1.4, d: 1.4, h: deck, leg: 0.5, color: 0x1d4ed8, label: 'Mixer tower column' }); });
      // (yellow-and-black hazard-striped guards on the columns at truck height)
      const hazMat = plantHazardMat();
      [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => {
        if (hazMat && typeof hvUV === 'function') {
          root.add(plantPart(hvUV(new THREE.BoxGeometry(0.76, 1.6, 0.76), 'hazard'), hazMat, 'Column guard (hazard striped)', x, 0.8, z));
        } else {
          k.box(M.yellow, 0.7, 1.6, 0.7, x, 0.8, z, 'Column guard');
        }
      });
      plantPlatform(k, M.frameDark, tx0 - 0.6, tx1 + 0.6, tz0 - 0.6, tz1 + 0.6, deck, 'Mixer deck');
      [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => k.beam(M.frame, [x, deck, z], [x, 14 * PU, z], 0.36, 'Mixer tower: upper frame'));
      [9.5 * PU, 13 * PU].forEach(y => { k.box(M.frameDark, tx1 - tx0, 0.3, 0.3, 0, y, tz0, 'Tower beam'); k.box(M.frameDark, tx1 - tx0, 0.3, 0.3, 0, y, tz1, 'Tower beam'); });
      plantPlatform(k, M.frameDark, tx0, tx1, tz0, tz1, 9.5 * PU, 'Weigh-hopper floor');
      k.box(M.galv, tx1 - tx0 + 1.2, 0.18, tz1 - tz0 + 1.2, 0, 14 * PU + 0.1, L, 'Tower roof', 0, 0, 0.05);
      // Roof safety handrails and obstruction beacon on top of the mixer tower
      const rTop = 14 * PU + 0.2;
      [[tx0 - 0.5, tz0 - 0.5, tx1 + 0.5, tz0 - 0.5], [tx0 - 0.5, tz1 + 0.5, tx1 + 0.5, tz1 + 0.5],
       [tx0 - 0.5, tz0 - 0.5, tx0 - 0.5, tz1 + 0.5], [tx1 + 0.5, tz0 - 0.5, tx1 + 0.5, tz1 + 0.5]]
        .forEach(([ax, az, bx, bz]) => k.rail([ax, az], [bx, bz], rTop, 'Tower roof handrail', PLANT_RAIL_H));
      root.add(plantPart(new THREE.SphereGeometry(0.22, 10, 8), M.beaconRed, 'Tower obstruction beacon', tx1 + 0.3, rTop + 0.45, tz1 + 0.3));
      k.box(M.dark, 0.14, 0.4, 0.14, tx1 + 0.3, rTop + 0.15, tz1 + 0.3, 'Beacon mast');
      // Cladding on the upper tower (blue sheeting) with structural ribs & lit windows at dusk
      const cladY = (9.6 * PU + 13.8 * PU) / 2, cladH = 13.8 * PU - 9.6 * PU;
      k.box(M.frame, tx1 - tx0, cladH, 0.1, 0, cladY, tz0 - 0.05, 'Tower cladding');
      k.box(M.frame, tx1 - tx0, cladH * 0.55, 0.1, 0, 12.1 * PU, tz1 + 0.05, 'Tower front cladding');
      k.box(M.frame, 0.1, cladH, tz1 - tz0, tx1 + 0.05, cladY, L, 'Tower cladding');
      k.box(M.frame, 0.1, cladH, tz1 - tz0, tx0 - 0.05, cladY, L, 'Tower cladding');
      [-2.2, 0, 2.2].forEach(dx => {
        k.box(M.frameDark, 0.16, cladH, 0.14, dx, cladY, tz0 - 0.08, 'Tower cladding rib');
        k.box(M.frameDark, 0.16, cladH * 0.55, 0.14, dx, 12.1 * PU, tz1 + 0.08, 'Tower cladding rib');
      });
      const K_bld = typeof bldKit === 'function' ? bldKit() : null;
      if (K_bld) {
        [-1.8, 1.8].forEach(wx => {
          k.box(K_bld.litGlass, 1.5, 1.1, 0.08, wx, 11.4 * PU, tz1 + 0.12, 'Tower observation window');
          k.box(K_bld.darkTrim, 1.66, 0.1, 0.14, wx, 11.4 * PU + 0.58, tz1 + 0.13, 'Window frame');
          k.box(K_bld.darkTrim, 1.66, 0.1, 0.14, wx, 11.4 * PU - 0.58, tz1 + 0.13, 'Window frame');
        });
      }
      // Caged access ladder from mixer deck up to weigh-hopper floor & tower roof
      plantLadder(k, tx1 + 0.45, L + 2.4, deck, 14 * PU + 0.4, Math.PI / 2, 'Mixer tower upper ladder');
      // Stair tower at the north-east corner, clear of the load lane, with landings and yellow handrails
      for (let i = 0; i < 4; i++) {
        const y0 = i * deck / 4, y1 = y0 + deck / 4;
        const zA = tz0 - (i % 2 ? 4 : 0.6), zB = tz0 - (i % 2 ? 0.6 : 4);
        k.beam(M.frameDark, [tx1 + 1.6, y0, zA], [tx1 + 1.6, y1, zB], 1.4, 'Stair flight');
        k.rail([tx1 + 2.3, zA], [tx1 + 2.3, zB], (y0 + y1) / 2 + 0.2, 'Stair handrail', PLANT_RAIL_H);
        k.box(M.galv, 1.6, 0.12, 1.0, tx1 + 1.6, y1, zB, 'Stair landing');
      }
      plantSolid('batch', { x: tx1 + 1.6, z: tz0 - 2.3, w: 1.8, d: 4.4, h: deck, label: 'Stair tower' });
      plantSolid('batch', { x: 0, z: L, w: tx1 - tx0, d: tz1 - tz0, h: 14 * PU, y0: deck - 0.4, color: 0x1d4ed8, label: 'Mixer tower' });
      // 2. Twin-shaft mixer (3 m³) on the deck, the discharge gate, dust hood and loading chute
      const mixer = plantTwinShaft(4.2, 2.4, 1.8, 'Twin-shaft mixer (3 m³)', M.grey);
      mixer.group.position.set(0, deck + 0.1, L);
      root.add(mixer.group);
      parts.mixerShafts = mixer.shafts;
      k.box(M.galv, 1.4, 1.1, 1.2, -2.5, deck + 2.2, L + 1.5, 'Mixer dust collector');
      k.pipe(M.galv, [-1.2, deck + 2.0, L + 0.5], [-2.2, deck + 2.2, L + 1.4], 0.22, 'Mixer dust extraction duct');
      k.cyl(M.grey, 1.1, 0.8, 0, deck - 0.5, L, 'Mixer discharge gate', { geo: 'pyr' });
      k.cyl(M.yellow, 0.12, 0.9, 1.1, deck - 0.4, L + 0.6, 'Discharge gate pneumatic cylinder', { rz: Math.PI / 3 });
      k.cyl(M.rubber, 0.45, 1.2, 0, deck - 1.5, L, 'Truck loading chute (rubber boot)', { r2: 0.45 });
      parts.chuteTip = new THREE.Vector3(0, deck - 2.1, L);
      // 3. Weigh hoppers on load cells, on the upper floor, with vibrators & pneumatic gates
      k.cyl(M.frame, 1.6, 2.0, 1.0, 9.5 * PU + 2.4, L - 1.2, 'Aggregate weigh hopper (on load cells)', { geo: 'pyr' });
      k.box(M.yellow, 0.38, 0.34, 0.34, 2.1, 9.5 * PU + 2.1, L - 1.2, 'Aggregate hopper vibrator');
      k.box(M.dark, 0.9, 0.35, 0.9, 1.0, 9.5 * PU + 1.1, L - 1.2, 'Aggregate hopper discharge gate');
      k.cyl(M.white, 0.9, 1.6, -1.8, 9.5 * PU + 2.2, L - 1.3, 'Cement weigh hopper (on load cells)', { geo: 'cone' });
      k.box(M.yellow, 0.3, 0.28, 0.28, -2.5, 9.5 * PU + 2.0, L - 1.3, 'Cement hopper vibrator');
      k.cyl(M.polyBlue, 0.6, 1.4, -1.6, 9.5 * PU + 1.6, L + 1.9, 'Water weigh tank');
      k.pipe(M.galv, [-1.6, 9.5 * PU + 0.9, L + 1.9], [-1.0, deck + 1.9, L + 0.4], 0.12, 'Water discharge line to mixer');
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
        // Cone aeration ring, butterfly valve & bin level indicator conduit
        k.cyl(M.yellow, sR * 0.52, 0.08, x, legH + coneH * 0.42, z, `Silo ${n} aeration manifold`);
        k.cyl(M.dark, 0.36, 0.3, x, legH - 0.05, z, `Silo ${n} butterfly discharge valve`);
        k.box(M.yellow, 0.35, 0.25, 0.25, x + 0.45, legH - 0.05, z, `Silo ${n} valve actuator`);
        const top = legH + coneH + shellH + 0.8;
        k.box(M.grey, 1.4, 1.1, 1.1, x, top + 0.55, z, `Silo ${n} dust collector (filter cartridges)`);
        k.cyl(M.galv, 0.22, 0.9, x + 0.45, top + 1.35, z, `Silo ${n} dust collector exhaust`);
        k.cyl(M.yellow, 0.24, 0.35, x - 0.95, top + 0.2, z + 0.6, `Silo ${n} pressure relief valve`);
        const rr = sR * 0.68;
        [[-rr, -rr, rr, -rr], [-rr, rr, rr, rr], [-rr, -rr, -rr, rr], [rr, -rr, rr, rr]].forEach(([ax, az, bx, bz]) => k.rail([x + ax, z + az], [x + bx, z + bz], top - 0.2, `Silo ${n} roof rail`, PLANT_RAIL_H));
        plantLadder(k, x - sR - 0.4, z, legH, top + 1.2, Math.PI / 2, `Silo ${n} caged ladder`);
        k.pipe(M.galv, [x + sR + 0.15, 1.6, z], [x + sR + 0.15, top - 0.4, z], 0.12, `Silo ${n} pneumatic fill pipe (cement tanker connection)`);
        k.cyl(M.dark, 0.2, 0.3, x + sR + 0.15, 1.5, z, `Silo ${n} tanker coupling`);
        const from = [x, legH - 0.2, z], to = [-1.8, 9.5 * PU + 3.2, L - 1.3];
        k.pipe(M.frame, from, to, 0.3, `Screw conveyor ${n} (cement)`);
        // Screw conveyor upper drive gearbox & motor + mid hanger support
        k.box(M.grey, 0.48, 0.44, 0.44, to[0], to[1] + 0.1, to[2], `Screw conveyor ${n} gearbox`);
        k.cyl(M.frameDark, 0.2, 0.55, to[0] + 0.48, to[1] + 0.1, to[2], `Screw conveyor ${n} motor`, { rz: Math.PI / 2 });
        const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
        k.beam(M.frameDark, [mid[0], 0, mid[2]], [mid[0], mid[1], mid[2]], 0.22, `Screw conveyor ${n} support post`);
        const flange = new THREE.Group(); flange.position.set(...from);
        const fk = plantKit(flange);
        fk.cyl(M.dark, 0.36, 0.12, 0, 0, 0, `Screw conveyor ${n} inlet flange`);
        for (let i = 0; i < 4; i++) fk.box(M.yellow, 0.6, 0.1, 0.08, 0, -0.1, 0, `Screw conveyor ${n} turning`, i * Math.PI / 4);
        fk.flush(); root.add(flange); parts.screws.push(flange);
        if (typeof makeSignMesh === 'function') {
          const sSign = makeSignMesh(`SILO ${n} • PORTLAND`, { bg: '#1e3a8a', fg: '#ffffff', width: 2.8, height: 0.6 });
          sSign.position.set(x, legH + coneH + shellH * 0.62, z + sR + 0.08);
          sSign.userData.plantLabel = `Cement silo ${n}`;
          root.add(sSign);
        }
        parts['silo' + n] = new THREE.Vector3(x, top + 1.2, z);
        plantSolid('batch', { x, z, w: sR * 2, d: sR * 2, h: top, round: true, color: 0xe7e9ec, label: `Cement silo ${n}` });
      });
      // 5. Aggregate feeder: four 3 m bins over a weigh belt, loaded by a loader from the north
      const bins = [[16.4, 'sand', 'Sand bin (washed concrete sand)', M.sand, 'SAND'], [21.2, 'stone', 'Gravel bin (20 mm stone)', M.gravel, '20MM STONE'], [26, 'stone10', 'Crushed stone bin (10 mm)', M.stone, '10MM STONE'], [30.8, 'sand2', 'Sand bin (coarse sand)', M.sand, 'COARSE SAND']];
      const bz = L - 9, bw = 4.8, bh0 = 3 * PU;
      k.legs(M.frame, 14, 33.2, bz - 2.6, bz + 2.6, 0, bh0, 0.4, 'Aggregate bins: legs');
      parts.binFill = [];
      bins.forEach(([x, key, lab, mat, tag]) => {
        k.cyl(M.frame, bw * 0.72, 2.4, x, bh0 + 1.2, bz, lab + ': hopper', { geo: 'pyr', r2: 5.2 * 0.72 });
        k.box(M.dark, 1.1, 0.45, 0.9, x, bh0 - 0.15, bz, lab + ': clamshell discharge gate');
        k.cyl(M.yellow, 0.08, 0.65, x + 0.65, bh0 - 0.15, bz + 0.35, lab + ': gate actuator', { rz: Math.PI / 2 });
        k.box(M.yellow, 0.32, 0.28, 0.28, x, bh0 + 1.2, bz + 1.85, lab + ': bin vibrator');
        const fill = plantPart(PLANT_GEO.box, mat, lab, x, bh0 + 3.6, bz);
        fill.scale.set(bw - 0.2, 2.4, 5.0);
        root.add(fill);
        parts.binFill.push({ mesh: fill, key });
        if (typeof makeSignMesh === 'function') {
          const bSign = makeSignMesh(tag, { bg: '#0f172a', fg: '#f8fafc', width: 2.6, height: 0.55 });
          bSign.position.set(x, bh0 + 4.2, bz + 2.82);
          bSign.userData.plantLabel = lab;
          root.add(bSign);
        }
      });
      [14, 18.8, 23.6, 28.4, 33.2].forEach(x => k.box(M.frame, 0.12, 3.6, 5.4, x, bh0 + 3.8, bz, 'Bin divider wall'));
      k.box(M.frame, 19.2, 3.6, 0.12, 23.6, bh0 + 3.8, bz + 2.7, 'Bin wall');
      k.box(M.frame, 19.2, 0.12, 2.4, 23.6, bh0 + 6.2, bz - 3.4, 'Bin loading flare', 0, 0.6);
      // Concrete wheel-stop bumper on the north loader approach
      k.box(M.concrete, 20.0, 0.45, 0.6, 23.6, 0.22, bz - 4.4, 'Loader wheel-stop curb');
      parts.binsTop = new THREE.Vector3(23.6, bh0 + 6, bz);
      plantSolid('batch', { x: 23.6, z: bz, w: 19.6, d: 5.6, h: bh0 + 5.8, color: 0x1d4ed8, label: 'Aggregate bins' });
      const wb = plantConveyor([34, 1.4, bz], [12, 1.4, bz], 1.3, 'Aggregate weigh belt conveyor (on load cells)', { bents: false });
      root.add(wb.group);
      parts.belts = [wb];
      // Weigh belt skirtboards & load-cell frame
      [-0.72, 0.72].forEach(dz => k.box(M.frameDark, 19.2, 0.35, 0.08, 23.6, 1.7, bz + dz, 'Weigh belt skirtboard'));
      // 6. The inclined belt (about 30 m) from the weigh belt up to the aggregate weigh hopper
      const incA = [11, 1.6, bz], incB = [2.2, 9.5 * PU + 4.4, L - 1.2];
      const inc = plantConveyor(incA, incB, 1.3, 'Inclined belt conveyor (aggregates to the mixer)', { cover: true, bents: false });
      root.add(inc.group);
      parts.belts.push(inc);
      // Tail loading hopper & head chute hood on the inclined conveyor
      k.cyl(M.frame, 1.2, 0.9, incA[0], incA[1] + 0.55, incA[2], 'Conveyor tail feed hopper', { geo: 'pyr', r2: 1.4 });
      k.box(M.frameDark, 1.6, 1.5, 1.6, incB[0] - 0.4, incB[1] + 0.1, incB[2], 'Conveyor head chute hood');
      // Maintenance catwalk with yellow handrail alongside the inclined conveyor
      k.beam(M.galv, [incA[0], incA[1] - 0.1, incA[2] + 1.15], [incB[0], incB[1] - 0.1, incB[2] + 1.15], 0.55, 'Conveyor maintenance catwalk');
      k.beam(M.yellow, [incA[0], incA[1] + 0.95, incA[2] + 1.4], [incB[0], incB[1] + 0.95, incB[2] + 1.4], 0.05, 'Conveyor catwalk handrail', true);
      [0.3, 0.62].forEach(f => {
        const p = new THREE.Vector3(...incA).lerp(new THREE.Vector3(...incB), f);
        k.legs(M.frame, p.x - 0.9, p.x + 0.9, p.z - 0.8, p.z + 0.8, 0, p.y - 0.6, 0.3, 'Conveyor support bent', { braceZ: false });
        plantSolid('batch', { x: p.x, z: p.z, w: 2, d: 1.8, h: p.y, label: 'Conveyor support' });
      });
      // 7. Water tank (5 m x 4 m) with its pump, valves and the line up to the water weigh tank
      k.cyl(M.polyBlue, 2.0 * PU / 2 * 1.6, 4 * PU, -6, 2 * PU + 0.3, L - 16, 'Water tank (25,000 L, filled from the lake)');
      k.box(M.concrete, 6, 0.3, 6, -6, 0.15, L - 16, 'Water tank base');
      k.box(M.frameDark, 0.9, 0.65, 0.7, -3.4, 0.62, L - 14.5, 'Water booster pump');
      k.cyl(M.yellow, 0.2, 0.06, -3.4, 1.05, L - 14.5, 'Water shutoff valve');
      k.run(M.galv, [[-6, 4 * PU + 0.3, L - 16], [-6, 4 * PU + 1.5, L - 16], [-1.6, 9.5 * PU + 1.0, L + 1.9]], 0.12, 'Water line to the mixer');
      plantSolid('batch', { x: -6, z: L - 16, w: 5.2, d: 5.2, h: 6.8, round: true, color: 0x2b6cb0, label: 'Water tank' });
      // 8. Admixture totes (1 m cubes) and the dosing pump skid
      [[2, L - 12], [3.8, L - 12]].forEach(([x, z], i) => {
        k.box(M.wood, 1.8, 0.24, 1.8, x, 0.12, z, 'Admixture tote pallet');
        k.box(i ? M.toteBlue : M.toteAmber, 1.6, 1.6, 1.6, x, 1.05, z, i ? 'Admixture tote: set retarder' : 'Admixture tote: water reducer');
      });
      k.box(M.grey, 0.85, 0.6, 0.6, 1.0, 0.3, L - 12, 'Admixture dosing pump skid');
      k.run(M.galv, [[1.0, 0.6, L - 12], [1.0, deck + 1.2, L - 12], [0.5, deck + 1.4, L - 0.8]], 0.05, 'Admixture dosing line');
      plantSolid('batch', { x: 2.9, z: L - 12, w: 3.8, d: 2, h: 2, label: 'Admixture totes' });
      // 9. Control room (6 m x 3.2 m) beside the tower, its window on the load lane
      plantCabin(k, 'batch', -9, L - 7.2, 9.6, 5.1, 'Batch control room', { winFace: '+z', doorFace: '-x', signText: 'BATCH CONTROL', signBg: '#1d4ed8' });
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
        const fill = plantPart(new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat, lab, x, bh0 + 3.2, bz);
        fill.scale.set(1.1, 0.5, 1.15);
        fill.userData.fillBaseY = bh0 + 1.8;
        fill.userData.fillRangeY = 1.4;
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
      // Open-top multi-deck vibrating scalping screen on coil springs
      const screen = new THREE.Group();
      screen.position.set(-0.8, 8.8, dz);
      screen.userData.baseY = 8.8;
      screen.userData.plantLabel = 'Scalping screen (rejects oversize)';
      const sck = plantKit(screen);
      [-1.15, 1.15].forEach(sz => sck.box(M.orange, 2.8, 1.25, 0.1, 0, 0, sz, 'Scalping screen side plate'));
      sck.box(M.orange, 0.1, 1.25, 2.2, -1.35, 0, 0, 'Scalping screen back plate');
      sck.box(M.asphaltGrey, 0.5, 0.1, 2.1, 1.55, -0.35, 0, 'Scalping screen discharge lip', 0, 0, -0.25);
      // Two tilted screen decks inside
      [0.25, -0.25].forEach((dy, di) => {
        sck.box(M.galv, 2.5, 0.06, 2.1, 0, dy, 0, `Scalping screen deck ${di + 1}`, 0, 0, -0.14);
        for (let sx = -1.0; sx <= 1.0; sx += 0.35) sck.box(M.dark, 0.04, 0.08, 2.05, sx, dy + 0.03 - sx * 0.14, 0, 'Screen mesh bar', 0, 0, -0.14);
      });
      // Eccentric vibrator shaft, counterweight guards & motor housing
      sck.cyl(M.dark, 0.14, 2.7, 0, 0.55, 0, 'Eccentric vibrator shaft', { rx: Math.PI / 2 });
      [-1.32, 1.32].forEach(sz => sck.cyl(M.orange, 0.32, 0.22, 0, 0.55, sz, 'Eccentric counterweight guard', { rx: Math.PI / 2 }));
      sck.box(M.grey, 0.65, 0.55, 0.75, -0.4, 0.55, 1.65, 'Vibrator drive motor');
      sck.box(M.asphaltGrey, 0.7, 0.5, 0.8, 0.9, -0.45, 1.45, 'Oversize rejects chute', 0, -0.35);
      sck.flush();
      root.add(screen); parts.screen = screen;
      k.legs(M.orange, -2, 0.4, dz - 1.2, dz + 1.2, 0, 8.2, 0.3, 'Scalping screen support');
      [[-1.95, dz - 1.15], [0.35, dz - 1.15], [-1.95, dz + 1.15], [0.35, dz + 1.15]].forEach(([sx, sz]) => {
        k.cyl(M.yellow, 0.14, 0.42, sx, 8.4, sz, 'Screen coil spring mount');
        k.cyl(M.dark, 0.18, 0.06, sx, 8.2, sz, 'Spring base plate');
      });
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
      k.beam(M.yellow, [10.3, 1.6, dz + 3.0], [10.8, dyc, dz + 2.1], 0.45, 'Drum drive chain guard');
      plantSolid('asphalt', { x: (dx0 + dx1) / 2, z: dz, w: dl + 2, d: 4.8, h: dyc + dR, color: 0x3b4047, label: 'Drum dryer' });
      // Beveled / tapered feed breeching
      k.box(M.asphaltGrey, 1.8, 4.4, 5.0, dx0 - 1.2, 3.0, dz, 'Feed breeching (exhaust gases leave here)');
      k.cyl(M.asphaltGrey, 2.4, 1.8, dx0 - 1.2, 6.1, dz, 'Feed breeching taper', { geo: 'pyr', r2: 2.8, rz: Math.PI });
      k.cyl(M.dark, dR + 0.16, 0.35, dx0 - 0.15, dyc + 0.4, dz, 'Feed breeching drum seal', { rz: Math.PI / 2 });
      k.run(M.asphaltGrey, [[dx0 - 1.2, 6.8, dz], [dx0 - 1.2, 11, dz], [8, 11, L - 34]], 0.9, 'Exhaust duct to the baghouse');
      // Beveled / tapered burner hood + warm PointLight
      k.box(M.asphaltGrey, 1.1, 4.0, 5.2, dx1 + 0.7, 4.2, dz, 'Burner hood (hot aggregate falls out here)');
      k.cyl(M.asphaltGrey, 2.2, 1.4, dx1 + 0.7, 6.9, dz, 'Burner hood top bevel', { geo: 'pyr', r2: 2.8, rz: Math.PI });
      k.cyl(M.asphaltGrey, 2.2, 1.6, dx1 + 0.7, 1.4, dz, 'Burner hood discharge hopper', { geo: 'pyr', r2: 2.8 });
      k.cyl(M.dark, dR + 0.18, 0.35, dx1 + 0.1, dyc - 0.4, dz, 'Burner hood drum collar', { rz: Math.PI / 2 });
      const glow = plantPart(new THREE.CircleGeometry(0.8, 20), M.glow, 'Burner sight glass', dx1 + 1.28, 4.8, dz + 1.4);
      glow.rotation.y = Math.PI / 2; root.add(glow); parts.glow = glow;
      const burnerLight = new THREE.PointLight(0xff7b29, 0, 14, 1.8);
      burnerLight.position.set(dx1 + 0.6, dyc, dz);
      burnerLight.castShadow = false;
      root.add(burnerLight); parts.burnerLight = burnerLight;
      // Stepped burner nozzle, windbox & fuel manifold
      k.cyl(M.orange, 1.05, 1.2, dx1 + 3.8, dyc, dz, 'Burner windbox', { rz: Math.PI / 2 });
      k.cyl(M.orange, 0.78, 1.1, dx1 + 2.65, dyc, dz, 'Burner barrel', { rz: Math.PI / 2 });
      k.cyl(M.dark, 0.55, 0.9, dx1 + 1.65, dyc, dz, 'Stepped burner nozzle', { rz: Math.PI / 2 });
      k.run(M.yellow, [[dx1 + 4.1, 1.8, dz + 1.1], [dx1 + 4.1, dyc - 0.3, dz + 1.1], [dx1 + 2.4, dyc - 0.3, dz + 0.7]], 0.08, 'Burner fuel manifold');
      k.box(M.dark, 0.35, 0.35, 0.35, dx1 + 3.3, dyc - 0.3, dz + 1.05, 'Fuel regulator valve');
      k.cyl(M.orange, 1.3, 1.0, dx1 + 3.4, 1.6, dz - 2.2, 'Combustion air blower', { rx: Math.PI / 2 });
      k.pipe(M.asphaltGrey, [dx1 + 3.4, 2.3, dz - 2.2], [dx1 + 3.8, dyc - 0.2, dz - 0.8], 0.42, 'Combustion air duct');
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
      // Vertical structural ribs, inspection hatches & pulse-jet air manifold
      for (let rx = hx - 7.8; rx <= hx + 7.81; rx += 2.6) {
        [hz - 3.26, hz + 3.26].forEach(rz => k.box(M.dark, 0.22, 6 * PU, 0.16, rx, 3 * PU + 3 * PU, rz, 'Baghouse structural rib'));
      }
      [hx - 8.06, hx + 8.06].forEach(rx => [-1.8, 0, 1.8].forEach(rz => k.box(M.dark, 0.16, 6 * PU, 0.22, rx, 3 * PU + 3 * PU, hz + rz, 'Baghouse structural rib')));
      [-5.2, 0, 5.2].forEach(dx => {
        k.box(M.dark, 1.4, 1.8, 0.12, hx + dx, 3 * PU + 1.6, hz + 3.26, 'Baghouse inspection hatch frame');
        k.box(M.orange, 1.15, 1.55, 0.14, hx + dx, 3 * PU + 1.6, hz + 3.29, 'Baghouse inspection hatch');
        k.box(M.galv, 0.14, 0.4, 0.18, hx + dx + 0.42, 3 * PU + 1.6, hz + 3.33, 'Inspection hatch latch');
      });
      k.pipe(M.galv, [hx - 7.5, 9 * PU - 0.8, hz + 3.45], [hx + 7.5, 9 * PU - 0.8, hz + 3.45], 0.22, 'Pulse-jet compressed-air manifold');
      for (let px = hx - 6.5; px <= hx + 6.51; px += 2.6) {
        k.pipe(M.galv, [px, 9 * PU - 0.8, hz + 3.45], [px, 9 * PU + 0.2, hz + 3.45], 0.1, 'Pulse-jet diaphragm valve riser');
        k.cyl(M.orange, 0.18, 0.24, px, 9 * PU - 0.4, hz + 3.45, 'Pulse-jet diaphragm valve');
      }
      k.cyl(M.galv, 0.45, 2.4, hx - 5.5, 9 * PU + 0.65, hz + 2.5, 'Compressed-air receiver tank', { rz: Math.PI / 2 });
      // Dust hoppers with rotary airlock valves & dust screw
      [-5.4, 0, 5.4].forEach(dx => {
        k.cyl(M.asphaltGrey, 2.6, 2.4, hx + dx, 3 * PU - 1.2, hz, 'Baghouse dust hopper', { geo: 'pyr', r2: 3.0 });
        k.cyl(M.orange, 0.42, 0.75, hx + dx, 3 * PU - 2.65, hz, 'Rotary airlock valve', { rz: Math.PI / 2 });
        k.box(M.dark, 0.35, 0.35, 0.4, hx + dx + 0.55, 3 * PU - 2.65, hz, 'Rotary airlock motor');
      });
      k.pipe(M.asphaltGrey, [hx - 6.2, 3 * PU - 3.1, hz], [hx + 6.2, 3 * PU - 3.1, hz], 0.22, 'Baghouse dust screw conveyor');
      plantPlatform(k, M.asphaltGrey, hx - 8, hx + 8, hz - 3.4, hz + 3.4, 9 * PU + 0.1, 'Baghouse roof walkway');
      plantLadder(k, hx - 8.4, hz, 0, 9 * PU + 1.4, Math.PI / 2, 'Baghouse ladder');
      plantSolid('asphalt', { x: hx, z: hz, w: 16.4, d: 6.8, h: 9 * PU, y0: 0, color: 0xa3a8ae, label: 'Baghouse' });
      // Spiral fan scroll + motor + stack
      k.cyl(M.orange, 1.55, 1.2, hx + 11, 2.4, hz - 0.4, 'Exhaust fan spiral scroll', { rx: Math.PI / 2 });
      k.box(M.orange, 2.2, 1.3, 1.2, hx + 12.1, 1.6, hz - 0.6, 'Fan volute discharge', 0, 0, -0.25);
      k.box(M.frameDark, 1.2, 1.1, 1.1, hx + 11, 1.5, hz + 0.9, 'Exhaust fan drive motor');
      k.box(M.yellow, 0.45, 1.3, 0.6, hx + 11, 2.0, hz + 0.35, 'Fan belt guard');
      k.pipe(M.asphaltGrey, [hx + 8, 8, hz], [hx + 11, 3.6, hz - 0.4], 0.7, 'Fan inlet duct');
      const sx = hx + 13.6, sz = hz - 1.2, stackH = 15 * PU;
      k.cyl(M.galv, 0.6 * PU, stackH, sx, stackH / 2, sz, 'Exhaust stack (15 m)');
      k.cyl(M.dark, 0.6 * PU + 0.1, 0.3, sx, stackH, sz, 'Stack lip');
      k.cyl(M.galv, 1.9, 0.12, sx, stackH * 0.62, sz, 'Stack sampling platform');
      for (let i = 0; i < 12; i++) {
        const a0 = i * Math.PI / 6, a1 = (i + 1) * Math.PI / 6;
        k.rail([sx + Math.cos(a0) * 1.82, sz + Math.sin(a0) * 1.82], [sx + Math.cos(a1) * 1.82, sz + Math.sin(a1) * 1.82], stackH * 0.62 + 0.06, 'Stack platform handrail', PLANT_RAIL_H);
      }
      plantLadder(k, sx - 1.3, sz, 0.2, stackH * 0.64, Math.PI / 2, 'Stack ladder');
      const stackBeacon = plantPart(new THREE.SphereGeometry(0.22, 10, 8), M.beaconRed, 'Stack obstruction beacon', sx + 0.65, stackH + 0.25, sz);
      root.add(stackBeacon);
      k.box(M.dark, 0.5, 0.1, 0.15, sx + 0.45, stackH + 0.05, sz, 'Beacon bracket');
      parts.stackTop = new THREE.Vector3(sx, stackH + 0.4, sz);
      plantSolid('asphalt', { x: sx, z: sz, w: 2, d: 2, h: stackH, round: true, color: 0xb7bdc5, label: 'Exhaust stack' });
      plantSolid('asphalt', { x: hx + 11, z: hz - 0.4, w: 3.4, d: 3, h: 4, label: 'Exhaust fan' });
      // 5. Pugmill under the drum's discharge, with flared hot aggregate chute
      const pug = plantTwinShaft(3.6, 2.0, 1.4, 'Pugmill (twin-shaft asphalt mixer)', M.orange);
      pug.group.position.set(dx1 + 0.4, 2.0, L - 18); root.add(pug.group); parts.pugShafts = pug.shafts;
      k.legs(M.orange, dx1 - 1.6, dx1 + 2.4, L - 19.4, L - 16.6, 0, 2.0, 0.3, 'Pugmill legs', { braceZ: false });
      k.cyl(M.asphaltGrey, 0.95, 0.9, dx1 + 0.7, 2.5, dz + 1.9, 'Hot aggregate chute receiving flare', { geo: 'pyr', r2: 0.95, rz: Math.PI });
      k.pipe(M.dark, [dx1 + 0.6, dyc - dR, dz + 1.4], [dx1 + 0.4, 3.4, L - 18.6], 0.42, 'Hot aggregate chute (from the drum to the pugmill)');
      k.cyl(M.asphaltGrey, 0.75, 0.7, dx1 + 0.4, 3.1, L - 18.4, 'Pugmill chute discharge flare', { geo: 'pyr', r2: 0.75, rz: Math.PI });
      plantSolid('asphalt', { x: dx1 + 0.4, z: L - 18, w: 4.4, d: 3.4, h: 3.6, label: 'Pugmill' });
      // 6. Slat conveyor from the pugmill up to the hot silo over the load lane
      const silR = 1.8 * PU, silLeg = 4.5 * PU, silH = 9 * PU;
      const slat = plantConveyor([dx1 - 1.6, 2.2, L - 18], [silR * 0.4, silLeg + silH + 1.6, L - 1.5], 1.0, 'Slat (drag) conveyor to the silo', { frameMat: M.orange, cover: true });
      root.add(slat.group); parts.belts.push(slat); parts.slat = slat;
      plantFewBents(slat.bents, 3).forEach(p => { k.legs(M.orange, p.x - 0.6, p.x + 0.6, p.z - 0.6, p.z + 0.6, 0, p.y - 0.6, 0.3, 'Slat conveyor support', { braceZ: false }); plantSolid('asphalt', { x: p.x, z: p.z, w: 1.6, d: 1.6, h: p.y, label: 'Slat conveyor support' }); });
      // 7. Hot storage silo (3.6 m, insulated) on legs over the lane, 4.5 m clear, with the clam gate
      const lx = silR + 0.8, lz = 4.6;
      k.legs(M.orange, -lx, lx, L - lz, L + lz, 0, silLeg, 0.5, 'Hot storage silo legs', { braceX: false });
      [[-lx, L - lz], [lx, L - lz], [-lx, L + lz], [lx, L + lz]].forEach(([x, z]) => {
        k.box(M.concrete, 1.4, 0.5, 1.4, x, 0.25, z, 'Concrete footing');
        if (typeof hvAtlas === 'function' && typeof hvUV === 'function') {
          const gGeo = hvUV(new THREE.BoxGeometry(0.8, 1.6, 0.8), 'hazard');
          const gMat = new THREE.MeshStandardMaterial({ map: hvAtlas(), roughness: 0.55, metalness: 0.25 });
          root.add(plantPart(gGeo, gMat, 'Column guard (hazard striped)', x, 0.8, z));
        } else {
          k.box(M.yellow, 0.8, 1.6, 0.8, x, 0.8, z, 'Column guard');
        }
        plantSolid('asphalt', { x, z, w: 1.4, d: 1.4, h: silLeg, leg: 0.5, color: 0xe8590c, label: 'Hot silo leg' });
      });
      k.box(M.orange, lx * 2 + 0.6, 0.5, lz * 2 + 0.6, 0, silLeg, L, 'Silo support ring beam');
      // (drawn far away too, so the silo stands on its legs there: frame = no obstacle, no map footprint)
      plantSolid('asphalt', { x: 0, z: L, w: lx * 2 + 0.6, d: lz * 2 + 0.6, h: silLeg + 0.25, y0: silLeg - 0.25, frame: true, color: 0xe8590c, label: 'Silo support ring beam' });
      k.cyl(M.cladding, silR, 2.4, 0, silLeg + 1.2, L, 'Hot storage silo (insulated)', { geo: 'cone' });
      k.cyl(M.cladding, silR, silH - 2.4, 0, silLeg + 2.4 + (silH - 2.4) / 2, L, 'Hot storage silo (insulated, 150 t)');
      k.cyl(M.cladding, silR * 1.03, 0.9, 0, silLeg + silH + 0.45, L, 'Hot storage silo roof', { geo: 'cone', rx: Math.PI });
      [silLeg + 4.5, silLeg + 9.5].forEach(y => k.cyl(M.galv, silR * 1.01, 0.14, 0, y, L, 'Silo cladding band'));
      k.box(M.dark, 1.2, 0.7, 1.2, 0, silLeg - 0.4, L, 'Silo clam gate');
      // Silo-top gob-hopper transfer headbox & octagonal roof handrail
      k.box(M.orange, 1.8, 1.6, 1.8, 0, silLeg + silH + 1.4, L - 0.5, 'Gob-hopper transfer headbox');
      k.cyl(M.asphaltGrey, 1.1, 0.8, 0, silLeg + silH + 0.4, L - 0.5, 'Gob-hopper chute', { geo: 'pyr', r2: 1.1 });
      k.box(M.dark, 0.8, 0.7, 0.7, 1.2, silLeg + silH + 1.8, L - 1.0, 'Slat conveyor drive');
      const siloBeacon = plantPart(new THREE.SphereGeometry(0.22, 10, 8), M.beaconRed, 'Silo obstruction beacon', 0, silLeg + silH + 2.4, L - 0.5);
      root.add(siloBeacon);
      const rr = silR * 0.88, railY = silLeg + silH + 0.35;
      for (let i = 0; i < 8; i++) {
        const a0 = i * Math.PI / 4, a1 = (i + 1) * Math.PI / 4;
        k.rail([Math.cos(a0) * rr, L + Math.sin(a0) * rr], [Math.cos(a1) * rr, L + Math.sin(a1) * rr], railY, 'Silo roof rail', PLANT_RAIL_H);
      }
      plantLadder(k, -silR - 0.5, L - 2, silLeg, silLeg + silH + 1.2, Math.PI / 2, 'Silo ladder');
      parts.gateTip = new THREE.Vector3(0, silLeg - 0.8, L);
      parts.siloTop = new THREE.Vector3(0, silLeg + silH + 1.2, L);
      plantSolid('asphalt', { x: 0, z: L, w: silR * 2, d: silR * 2, h: silLeg + silH + 1, y0: silLeg - 0.8, round: true, color: 0xd3d7dc, label: 'Hot storage silo' });
      // 8. Two horizontal bitumen tanks (3 m x 12 m) with domed end caps, manways, gauges & flanged piping
      const tR = 1.5 * PU, tL = 12 * PU;
      [[L - 10], [L - 15]].forEach(([z], i) => {
        k.cyl(M.cladding, tR, tL, 27, tR + 0.8, z, `Bitumen tank ${i + 1} (heated, insulated, 60 t)`, { rz: Math.PI / 2 });
        [-1, 1].forEach(sd => {
          const cap = plantPart(new THREE.SphereGeometry(tR, 14, 10), M.cladding, `Bitumen tank ${i + 1} domed end cap`, 27 + sd * (tL / 2), tR + 0.8, z);
          cap.scale.set(0.45, 1, 1);
          root.add(cap);
        });
        k.cyl(M.dark, 0.55, 0.45, 25, tR * 2 + 1.0, z, `Bitumen tank ${i + 1} top manway`);
        k.cyl(M.galv, 0.62, 0.08, 25, tR * 2 + 1.25, z, `Bitumen tank ${i + 1} manway lid`);
        k.cyl(M.galv, 0.06, 2.8, 27 - tL / 2 - 0.85, tR + 0.8, z + 0.7, `Bitumen tank ${i + 1} level gauge`);
        k.cyl(M.yellow, 0.24, 0.08, 27 - tL / 2 - 0.85, tR + 1.5, z - 0.6, `Bitumen tank ${i + 1} temperature gauge`, { rz: Math.PI / 2 });
        [27 - tL * 0.35, 27 + tL * 0.35].forEach(x => k.box(M.concrete, 1.2, tR + 0.6, tR * 1.6, x, (tR + 0.6) / 2, z, 'Tank saddle'));
        plantSolid('asphalt', { x: 27, z, w: tL, d: tR * 2, h: tR * 2 + 0.8, color: 0xd3d7dc, label: `Bitumen tank ${i + 1}` });
      });
      k.box(M.orange, 3.2, 3.6, 2.6, 27 + tL / 2 + 2.6, 1.8, L - 12.5, 'Hot-oil heater (keeps the bitumen at 160 °C)');
      k.cyl(M.galv, 0.25, 4, 27 + tL / 2 + 3.4, 5.6, L - 12.5, 'Hot-oil heater flue');
      k.run(M.cladding, [[27 - tL / 2, 1.4, L - 10], [27 - tL / 2 - 1.2, 1.4, L - 10], [27 - tL / 2 - 1.2, 1.4, L - 15], [27 - tL / 2, 1.4, L - 15]], 0.16, 'Bitumen manifold');
      k.run(M.cladding, [[27 - tL / 2 - 1.2, 1.4, L - 12.5], [dx1 + 3, 1.4, L - 15], [dx1 + 1.6, 3.0, L - 18]], 0.18, 'Heated bitumen line (to the spray bar)');
      [[27 - tL / 2 - 1.2, 1.4, L - 12.5], [dx1 + 3, 1.4, L - 15], [dx1 + 1.6, 3.0, L - 18]].forEach(([px, py, pz]) => {
        k.cyl(M.dark, 0.28, 0.12, px, py, pz, 'Bitumen pipe flange', { rz: Math.PI / 2 });
        const elbow = plantPart(new THREE.SphereGeometry(0.24, 10, 8), M.dark, 'Bitumen pipe elbow', px, py, pz);
        root.add(elbow);
      });
      [[27 - tL / 2 - 0.6, 1.4, L - 10], [27 - tL / 2 - 0.6, 1.4, L - 15], [dx1 + 3, 1.4, L - 15]].forEach(([vx, vy, vz]) => {
        k.cyl(M.dark, 0.24, 0.35, vx, vy, vz, 'Bitumen isolation valve');
        k.cyl(M.orange, 0.26, 0.06, vx, vy + 0.32, vz, 'Bitumen valve handwheel');
      });
      parts.tankVent = new THREE.Vector3(27, tR * 2 + 1.2, L - 10);
      parts.heaterFlue = new THREE.Vector3(27 + tL / 2 + 3.4, 7.8, L - 12.5);
      plantSolid('asphalt', { x: 27 + tL / 2 + 2.6, z: L - 12.5, w: 3.4, d: 2.8, h: 3.6, label: 'Hot-oil heater' });
      // 9. Burner fuel tank with concrete saddles, containment bund & fuel line
      k.box(M.concrete, 6.4, 0.12, 4.0, 34, 0.06, L - 30, 'Diesel containment bund floor');
      k.box(M.concrete, 6.4, 0.55, 0.25, 34, 0.28, L - 32.0, 'Diesel containment bund wall');
      k.box(M.concrete, 6.4, 0.55, 0.25, 34, 0.28, L - 28.0, 'Diesel containment bund wall');
      k.box(M.concrete, 0.25, 0.55, 4.0, 30.8, 0.28, L - 30, 'Diesel containment bund wall');
      k.box(M.concrete, 0.25, 0.55, 4.0, 37.2, 0.28, L - 30, 'Diesel containment bund wall');
      [32.5, 35.5].forEach(sx => k.box(M.concrete, 0.8, 1.0, 2.2, sx, 0.5, L - 30, 'Diesel tank concrete saddle'));
      k.cyl(M.white, 1.2, 4.8, 34, 1.6, L - 30, 'Burner diesel tank (double-walled)', { rz: Math.PI / 2 });
      k.cyl(M.galv, 0.12, 0.7, 35.2, 2.95, L - 30, 'Diesel tank vent pipe');
      k.run(M.dark, [[31.6, 1.2, L - 30], [dx1 + 4.5, 1.2, L - 30], [dx1 + 4.5, 1.2, dz], [dx1 + 3.2, dyc - 0.5, dz]], 0.08, 'Diesel fuel line to burner');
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

// --- Far away: the close-up model itself, simplified ---------------------------------------------------
// The far version is made from the close-up model (it is built in code here, not a Blender file), so the
// two match: the same materials and colours, the same real shapes in the same places (silo cones, legs,
// bracing, ring beams, belts, handrails, ladder rails). Left out: parts under PLANT_LOD_MIN across (ladder
// rungs, bolts, hoops, lights), see-through parts, the bins' stock and anything hidden. Round parts get
// fewer sides. Each material's parts are joined into one mesh: one draw per material.
const PLANT_LOD_MIN = 0.8;               // units (50 cm)
const PLANT_LOD_GEO = new Map();         // a primitive's parameters -> its low-sided copy
const plantLodBoxes = new WeakMap();     // a geometry -> the box of its own vertices
// (not geometry.boundingBox: an InstancedMesh's copy has its box widened over every copy, js/perf.js)
function plantLodOwnBox(geo) {
      let b = plantLodBoxes.get(geo);
      if (!b) { b = new THREE.Box3().setFromBufferAttribute(geo.attributes.position); plantLodBoxes.set(geo, b); }
      return b;
    }
// The low-sided copy of a cylinder, sphere or torus, made from its parameters; kept only when it has the
// same bounds (a geometry moved or turned after it was made keeps its own sides)
function plantLodGeo(geo) {
      const p = geo.parameters, t = geo.type;
      let low = null;
      const key = t + JSON.stringify(p || {});
      if (PLANT_LOD_GEO.has(key)) low = PLANT_LOD_GEO.get(key);
      else {
        if (t === 'CylinderGeometry' && p.radialSegments > 6) low = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, Math.max(6, 2 * Math.round(p.radialSegments / 4)), 1, p.openEnded, p.thetaStart, p.thetaLength);
        else if (t === 'SphereGeometry' && p.widthSegments > 8) low = new THREE.SphereGeometry(p.radius, 8, 6, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
        else if (t === 'TorusGeometry' && p.tubularSegments > 8) low = new THREE.TorusGeometry(p.radius, p.tube, 3, 8, p.arc);
        PLANT_LOD_GEO.set(key, low);
      }
      if (!low) return geo;
      const a = plantLodOwnBox(geo), b = plantLodOwnBox(low), e = 0.02 * Math.max(1e-3, a.max.distanceTo(a.min));
      // (a round part's bounds shrink a little with fewer sides: compare the height and the middle)
      const same = Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e &&
        Math.abs((a.min.x + a.max.x) - (b.min.x + b.max.x)) < 2 * e && Math.abs((a.min.z + a.max.z) - (b.min.z + b.max.z)) < 2 * e &&
        Math.abs((a.max.x - a.min.x) - (b.max.x - b.min.x)) < 0.15 * (a.max.x - a.min.x) + e;
      return same ? low : geo;
    }
// Ladders far away: the two rails stay as they are; the rungs become one picture of rungs on a quad
// between the rails (a rung every spacing, the same steel colour), two triangles a ladder
let plantRungMat = null;
function plantLodRungMat() {
      if (plantRungMat) return plantRungMat;
      // (one rung a tile: 16 texels up the ladder, the rung the middle 5; 4 across)
      const d = new Uint8Array(4 * 16 * 4);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) { const i = (y * 4 + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = y >= 6 && y <= 10 ? 255 : 0; }
      const t = new THREE.DataTexture(d, 4, 16, THREE.RGBAFormat);
      t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
      t.needsUpdate = true;
      plantRungMat = plantMats().galv.clone();
      plantRungMat.map = t; plantRungMat.alphaTest = 0.5; plantRungMat.side = THREE.DoubleSide;
      plantRungMat.name = 'plant ladder rungs (far)';
      return plantRungMat;
    }
// A rung: its middle, the way it runs and its length, under its ladder (label and the spot it stands on)
function plantLodRung(rungs, label, box, M) {
      const c = box.getCenter(new THREE.Vector3());
      const dir = new THREE.Vector3().setFromMatrixColumn(M, 1);   // (a beam runs along its own y)
      const len = dir.length(); dir.y = 0; dir.normalize();
      const key = label + '|' + Math.round(c.x * 10) + ',' + Math.round(c.z * 10);
      if (!rungs.has(key)) rungs.set(key, { x: c.x, z: c.z, dir, len, ys: [] });
      rungs.get(key).ys.push(c.y);
    }
function plantLodLadders(rungs, sets) {
      const mat = plantLodRungMat(), list = [];
      rungs.forEach(r => {
        if (r.ys.length < 3) return;
        r.ys.sort((a, b) => a - b);
        const step = (r.ys[r.ys.length - 1] - r.ys[0]) / (r.ys.length - 1);
        const y0 = r.ys[0] - step / 2, y1 = r.ys[r.ys.length - 1] + step / 2;
        // a unit quad (x across, y up, uv v counting rungs) put in place by a matrix
        const geo = new THREE.PlaneGeometry(1, 1);
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * r.ys.length);
        const m = new THREE.Matrix4().makeBasis(r.dir.clone().multiplyScalar(r.len), new THREE.Vector3(0, y1 - y0, 0), new THREE.Vector3().crossVectors(r.dir, new THREE.Vector3(0, 1, 0)));
        m.setPosition(r.x, (y0 + y1) / 2, r.z);
        list.push({ geo, m });
      });
      if (list.length) sets.set(mat, list);
    }
// One simplified copy of a built model's root: a group of joined meshes, one per material, in the root's
// own space. `skip`: meshes to leave out.
function plantLodFromModel(root, skip = new Set()) {
      root.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const sets = new Map(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), box = new THREE.Box3(), v = new THREE.Vector3();
      const shown = o => { for (let a = o; a && a !== root; a = a.parent) if (!a.visible) return false; return true; };
      const rungs = new Map();
      root.traverse(o => {
        if (!o.isMesh || skip.has(o) || !shown(o) || Array.isArray(o.material)) return;
        const mat = o.material;
        if (!mat || !mat.visible || mat.transparent || !o.geometry || !o.geometry.attributes.position) return;
        const geo = plantLodGeo(o.geometry), own = plantLodOwnBox(geo);
        const base = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        const n = o.isInstancedMesh ? o.count : 1;
        for (let i = 0; i < n; i++) {
          if (o.isInstancedMesh) { o.getMatrixAt(i, I); M.multiplyMatrices(base, I); } else M.copy(base);
          box.copy(own).applyMatrix4(M);
          box.getSize(v);
          const label = o.isInstancedMesh && o.userData.labels ? o.userData.labels[i] || '' : '';
          if (Math.max(v.x, v.y, v.z) < PLANT_LOD_MIN && !/safety cage/i.test(label)) {
            // a ladder's rung: kept as a row on its ladder's rung picture
            if (/ladder/i.test(label) && v.y < 0.2) plantLodRung(rungs, label, box, M);
            continue;
          }
          if (box.isEmpty()) continue;
          if (!sets.has(mat)) sets.set(mat, []);
          sets.get(mat).push({ geo, m: M.clone() });
        }
      });
      plantLodLadders(rungs, sets);
      const g = new THREE.Group(), nm = new THREE.Matrix3();
      sets.forEach((list, mat) => {
        const uv = Boolean(mat.map || mat.normalMap || mat.roughnessMap || mat.aoMap);
        let verts = 0, idx = 0;
        list.forEach(({ geo }) => { const c = geo.attributes.position.count; verts += c; idx += geo.index ? geo.index.count : c; });
        const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), uvs = uv ? new Float32Array(verts * 2) : null;
        const index = verts > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
        let vo = 0, io = 0;
        list.forEach(({ geo, m }) => {
          const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, c = P.count;
          nm.getNormalMatrix(m);
          for (let i = 0; i < c; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, (vo + i) * 3);
            if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, (vo + i) * 3);
            if (uvs && U) { uvs[(vo + i) * 2] = U.getX(i); uvs[(vo + i) * 2 + 1] = U.getY(i); }
          }
          const flip = m.determinant() < 0;
          for (let i = 0, ic = geo.index ? geo.index.count : c; i < ic; i += 3) {
            const a = geo.index ? geo.index.getX(i) : i, b = geo.index ? geo.index.getX(i + 1) : i + 1, d = geo.index ? geo.index.getX(i + 2) : i + 2;
            index[io++] = a + vo; index[io++] = (flip ? d : b) + vo; index[io++] = (flip ? b : d) + vo;
          }
          vo += c;
        });
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        if (uvs) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        out.setIndex(new THREE.BufferAttribute(index, 1));
        out.computeBoundingBox(); out.computeBoundingSphere();
        const mesh = new THREE.Mesh(out, mat);
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.userData.perfStandIn = true;
        mesh.userData.plantLodParts = list.length;
        g.add(mesh);
      });
      return g;
    }
plantStandIns = function (kind) {
      const built = (kind === 'batch' ? buildBatchPlantModel : buildAsphaltPlantModel)();
      const skip = new Set((built.parts.binFill || []).map(f => f.mesh));
      const g = plantLodFromModel(built.root, skip);
      g.userData.plantStandIns = true;
      // (the close-up copy was only read, and the joined meshes have their own copies: its geometries go,
      // all but the shared unit ones)
      const keep = new Set(Object.values(PLANT_GEO));
      built.root.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); });
      return g;
    };

// Obstacles: a circle (or a row of circles along a long solid) for every solid that reaches the ground.
// The load lane under the tower and the silo stays open: only their legs are solid there.
aggregatePlantObstacles = function () {
      const out = [];
      ['batch', 'asphalt'].forEach(kind => {
        if (!PLANT_SOLIDS[kind].length) plantStandIns(kind);
        const O = plantOrigin(kind);
        PLANT_SOLIDS[kind].forEach(s => {
          if ((s.y0 || 0) > 1.5 || s.frame) return;   // raised over the lane: legs carry it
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
        PLANT_SOLIDS[kind].filter(s => s.w * s.d > 8 && !s.frame).forEach(s => b.push({ x: O.x + s.x, z: O.z + s.z, w: s.w, d: s.d, color: kind === 'batch' ? '#1d4ed8' : '#c2410c', icon: kind === 'batch' ? '🏗️' : '🛢️' }));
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
      // its post, from 30 cm down in the ground to the top of the display, just behind it (it hung in the air)
      const rpx = readout.position.x, rpz = readout.position.z - 0.07, rp0 = gy(rpx, rpz) - 0.3, rp1 = y + 3.7;
      k.box(M.galv, 0.12, rp1 - rp0, 0.12, rpx, (rp0 + rp1) / 2, rpz, 'Weighbridge display post');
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
      // Gate posts and a red/white striped barrier arm
      k.box(M.yellow, 0.4, 1.8, 0.4, P.gate.x + 2, y + 0.9, P.gate.z + 6, 'Gate post');
      k.box(M.dark, 0.55, 0.5, 0.6, P.gate.x + 2, y + 1.6, P.gate.z + 6.3, 'Barrier counterweight');
      const redMat = M.beaconRed;
      for (let i = 0; i < 9; i++) {
        k.box(i % 2 ? M.paint : redMat, 0.2, 0.2, 1.0, P.gate.x + 2, y + 1.6, P.gate.z - 2.6 + i, 'Barrier arm');
      }
      // Aggregate stockpile cones behind the cold-feed bins
      [[P.asphalt.x - 30, P.asphalt.z - 34, 4.2, 3.6, M.gravel, 'Stockpile: 19 mm crushed stone'],
       [P.asphalt.x - 22, P.asphalt.z - 34, 3.8, 3.2, M.chips, 'Stockpile: 10 mm chips'],
       [P.asphalt.x - 14, P.asphalt.z - 34, 4.0, 3.4, M.sand, 'Stockpile: manufactured sand']].forEach(([sx, sz, sr, sh, smat, slab]) => {
        k.cyl(smat, sr, sh, sx, y + sh / 2, sz, slab, { geo: 'cone', rx: Math.PI });
      });
      [-26, -18].forEach(dx => k.box(M.concrete, 0.5, 2.0, 6.5, P.asphalt.x + dx, y + 1.0, P.asphalt.z - 34, 'Stockpile bay divider'));
      // Yard floodlight masts (bldKit().bulb driven by skyDarkness)
      const K = typeof bldKit === 'function' ? bldKit() : null;
      [[P.gate.x + 12, P.gate.z - 4], [W.x, W.z - 12], [P.asphalt.x - 16, P.asphalt.z + 10], [P.batch.x + 18, P.batch.z + 10]].forEach(([fx, fz]) => {
        k.box(M.concrete, 0.8, 0.5, 0.8, fx, y + 0.25, fz, 'Floodlight mast base');
        k.cyl(M.galv, 0.16, 11, fx, y + 5.5, fz, 'Yard floodlight mast');
        k.box(M.galv, 1.8, 0.14, 0.14, fx, y + 11.0, fz, 'Floodlight crossarm');
        [-0.6, 0.6].forEach(ox => {
          k.box(M.dark, 0.5, 0.3, 0.35, fx + ox, y + 11.1, fz, 'Floodlight housing');
          if (K) {
            const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), K.bulb);
            bulb.position.set(fx + ox, y + 11.05, fz + 0.18);
            bulb.userData.plantLabel = 'Yard floodlight';
            g.add(bulb);
          }
        });
      });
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
