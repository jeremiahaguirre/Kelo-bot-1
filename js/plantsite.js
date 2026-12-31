// Kelo-bot-1 — js/plantsite.js
// Map 2026: his concrete batch plant and hot-mix asphalt plant at real size, on their own levelled site
// north-east of the Workshop campus (SITE.plants, js/sitedata.js), with a one-way truck loop. Loaded after
// js/plantmodels.js and js/plants.js: the plants' jobs, stock, wear and the trucks (js/plants.js) are
// unchanged; this moves the site, puts in the two plants as real ones modelled in Blender (assets/models/plant/,
// tools/blender/plant/: a MEKA MB-100M type central-mix plant with a twin-shaft mixer and an Astec Vantage type
// drum-mix asphalt plant, at their published sizes), whose named parts run the belts, screws, drum, gates, flame and
// beacons, and lays out the yard: the loop's lanes (7 m), the 18 m weighbridge with its scale house, a washout
// bay, the site office at the gate, lane markings, a stop line and arrows, signs.
// Everything solid comes from the models' pieces (js/plantmodeldata.js): the obstacles he walks and drives round,
// the Map tab's footprints and his work spots; the far version is the far file made from the same model.

const PU = SITE.unitsPerMetre;          // units per metre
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

// --- The models: real plants built in Blender (assets/models/plant/, tools/blender/plant/) ---------------
// Concrete: a mobile central-mix plant after the MEKA MB-100M (2.0 m³ twin-shaft mixer over the lane, four in-line
// bins, the 15.63 m weighing belt), with two 75 t cement silos, a water tank, admixture totes and a control cabin. Asphalt: a portable drum-mix plant after the Astec Vantage (V140):
// four cold-feed bins, charging belt and scalping screen, a Double Barrel drum and burner, a pulse-jet baghouse,
// fan and stack, a drag slat to a 90 t silo over the lane, a 30,000 gal heated bitumen tank. Sizes, sources and
// estimates are in the scripts. The files are loaded once; each close-up is a copy of the near file (its own
// geometry, so it can be thrown away when he walks off), and the far version is the far file, which the Blender
// script makes from the same model (details left out, joined per material).
// Everything solid comes from the model: js/plantmodeldata.js (scripts/plant-models.mjs) holds each collider
// piece's real bounds and the marks where he stands, climbs and works, so colliders, the Map tab's footprints
// and his spots are there before any file has loaded.
const PLANT_GLB_DIR = 'assets/models/plant/';
const PLANT_SLAB_TOP = 0.04;          // the concrete slab's top over the site's y (buildAggregatePlantGround: its 0.1 unit slab sits 0.06 into the drawn ground, 0.05 below the site's y)
const plantGlbCache = new Map();      // file -> { scene, failed, promise }
let plantGlbLoader = null;
function plantGlbLoad(file, onReady) {
      let rec = plantGlbCache.get(file);
      if (!rec) {
        rec = { scene: null, failed: false, promise: null };
        plantGlbCache.set(file, rec);
        if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') { rec.failed = true; rec.promise = Promise.resolve(null); }
        else {
          if (!plantGlbLoader) plantGlbLoader = new THREE.GLTFLoader();
          const shared = typeof realModelQueue !== 'undefined' && typeof startRealModelLoads === 'function' && typeof realModelLoadDone === 'function';
          rec.promise = new Promise(resolve => {
            const done = sc => { if (shared) realModelLoadDone(); resolve(sc); };
            const job = () => plantGlbLoader.load(PLANT_GLB_DIR + file, gltf => { rec.scene = gltf.scene; plantGlbMaterials(rec.scene); rec.scene.updateMatrixWorld(true); done(rec.scene); }, undefined, () => { rec.failed = true; done(null); });
            if (shared) { realModelQueue.push(job); startRealModelLoads(); } else job();
          });
        }
      }
      if (onReady && !rec.scene && !rec.failed) rec.promise.then(sc => { if (sc) onReady(sc); });
      return rec.scene;
    }
// Materials named 'tex:<set>' get the CC0 set (assets/textures/cc0/<set>_diff|nor_gl|rough_1k.webp; the model's
// UVs are in metres / 2): shared by both plants' files
const plantTexCache = {};
function plantTexture(set, kind) {
      const key = set + '_' + kind;
      if (!plantTexCache[key]) {
        const t = new THREE.TextureLoader().load(`assets/textures/cc0/${set}_${kind}_1k.webp`);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace;
        plantTexCache[key] = t;
      }
      return plantTexCache[key];
    }
function plantGlbMaterials(scene) {
      const seen = new Set();
      scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        const m = o.material;
        if (!m || seen.has(m)) return;
        seen.add(m);
        const t = /^tex:(\w+)$/.exec(m.name || '');
        if (t) { m.map = plantTexture(t[1], 'diff'); m.normalMap = plantTexture(t[1], 'nor_gl'); m.roughnessMap = plantTexture(t[1], 'rough'); m.needsUpdate = true; }
      });
    }

// A point in a model's frame (metres) in the plant's own frame (units; its root is at the plant's origin)
function plantFromModel(p) { return new THREE.Vector3(p.x * PU, p.y * PU + PLANT_SLAB_TOP, PLANT_LANE_Z + p.z * PU); }
function plantMark(kind, name) { const m = PLANT_MODEL_DATA[kind].marks[name]; return m ? plantFromModel(m) : null; }

// The solids list from the model's pieces: { x, z (local), w, d, h, y0, round, label, piece } in units
const PLANT_SOLIDS = { batch: [], asphalt: [] };
function plantSolidsFromData(kind) {
      PLANT_SOLIDS[kind] = PLANT_MODEL_DATA[kind].solids.map(s => ({ x: s.x * PU, z: PLANT_LANE_Z + s.z * PU, w: s.w * PU, d: s.d * PU,
        y0: s.y0 * PU, h: s.y1 * PU + PLANT_SLAB_TOP, round: s.round, label: s.label, piece: s.piece, color: s.round ? 0xe7e9ec : 0x8b929b }));
      return PLANT_SOLIDS[kind];
    }
plantSolidsFromData('batch'); plantSolidsFromData('asphalt');

// The spots he and the trucks use: the model's marks (world). bay is the load point, facing east along the lane. The
// mixer truck's hopper is 4.35 m behind its middle (tools/blender/vehicles/mixer.py hx), and it is the hopper that
// stops under the chute: with the truck's middle there the concrete fell on the drum, and the driver's door stood
// against the plant's leg, where he could not walk (he filled the truck and never got back in).
const PLANT_HOPPER_BACK = 4.35 * PU;
plantSpot = function (kind, what) {
      const m = PLANT_MODEL_DATA[kind].marks[what];
      if (!m) return {};
      const O = plantOrigin(kind);
      const p = { x: O.x + m.x * PU, z: O.z + PLANT_LANE_Z + m.z * PU };
      if (what === 'panel') p.y = aggregatePlantSite().y + PLANT_SLAB_TOP + m.y * PU;
      if (what === 'bay') { p.rotY = 0; if (kind === 'batch') p.x += PLANT_HOPPER_BACK; }
      return p;
    };

// A close-up copy of a plant's near file: its own geometry, the shared materials (belts get their own, so each
// scrolls), scaled to units, on the slab
function plantModelCopy(scene) {
      const g = scene.clone(true);
      g.traverse(o => {
        if (!o.isMesh) return;
        o.geometry = o.geometry.clone();
        if (o.material && o.material.name === 'belt') {
          o.material = o.material.clone();
          o.material.map = plantBeltTexture(1);
        }
        if (o.material && /^(beacon_|glow|flame)/.test(o.material.name || '')) o.material = o.material.clone();
      });
      g.scale.setScalar(PU);
      g.position.set(0, PLANT_SLAB_TOP, PLANT_LANE_Z);
      return g;
    }
function plantFind(g, name) { let f = null; g.traverse(o => { if (!f && o.name === name) f = o; }); return f; }
function plantFirstMesh(o) { let f = null; if (o) o.traverse(c => { if (!f && c.isMesh) f = c; }); return f; }
// The parts js/plantmodels.js animates, filled in from the file (now, or when it has loaded)
function plantPartsFrom(kind, g, parts) {
      const beltOf = name => { const n = plantFind(g, 'belt_' + name); const m = n && n.children.map(plantFirstMesh).concat([plantFirstMesh(n)]).find(c => c && c.material && c.material.name === 'belt'); return m ? { group: n, belt: m, tex: m.material.map } : null; };
      const lamp = (name, hex) => { const m = plantFirstMesh(plantFind(g, name)); if (m) { m.material.emissive.setHex(hex); m.material.emissiveIntensity = 0; } return m; };
      parts.beaconGreen = lamp('beacon_green', 0x22c55e) || parts.beaconGreen;
      parts.beaconAmber = lamp('beacon_amber', 0xf59e0b) || parts.beaconAmber;
      parts.binFill = [];
      g.traverse(o => {
        const f = /^fill_([a-z0-9]+)_\d+$/.exec(o.name);
        if (!f) return;
        o.userData.fillBaseY = o.position.y;
        parts.binFill.push({ mesh: o, key: f[1] });
      });
      parts.gates = ['gate_chute', 'gate_silo_n', 'gate_silo_s'].map(n => plantFind(g, n)).filter(Boolean);
      if (kind === 'batch') {
        parts.belts = [beltOf('weigh')].filter(Boolean);
        parts.screws = ['screw_1_spin', 'screw_2_spin'].map(n => plantFind(g, n)).filter(Boolean);
        parts.mixerShafts = ['mixer_shaft_1', 'mixer_shaft_2'].map(n => plantFind(g, n)).filter(Boolean);
      } else {
        parts.belts = [beltOf('collect'), beltOf('incline'), beltOf('slat'), beltOf('feeder1'), beltOf('feeder2'), beltOf('feeder3'), beltOf('feeder4')].filter(Boolean);
        parts.drum = plantFind(g, 'drum_spin') || parts.drum;
        const sc = plantFind(g, 'screen');
        if (sc) { sc.userData.baseY = sc.position.y; parts.screen = sc; }
        const fl = plantFind(g, 'flame');
        if (fl) { fl.visible = false; parts.flame = fl; const fm = plantFirstMesh(fl); if (fm) { fm.material.emissive.setHex(0xffa040); fm.material.emissiveIntensity = 3; fm.castShadow = false; } }
        const gm = plantFirstMesh(plantFind(g, 'glow'));
        if (gm) { gm.material.emissive.setHex(0xff7a1a); gm.material.emissiveIntensity = 0; parts.glow = gm; }
      }
    }
// The stubs until the file is in (the frame loop runs from the start)
function plantPartStubs(kind) {
      const lamp = () => ({ material: { emissiveIntensity: 0 } });
      const parts = { belts: [], screws: [], mixerShafts: [], pugShafts: [], binFill: [], gates: [], beaconGreen: lamp(), beaconAmber: lamp() };
      if (kind === 'asphalt') Object.assign(parts, { drum: new THREE.Object3D(), screen: null, flame: new THREE.Object3D(), glow: lamp() });
      return parts;
    }
function plantBuildModel(kind) {
      const root = new THREE.Group(), parts = plantPartStubs(kind), D = PLANT_MODEL_DATA[kind];
      root.userData.plantKind = kind;
      plantSolidsFromData(kind);
      const M = plantMats();
      // the effects: what pours into the truck, the plumes' origins, the burner's light
      const out = plantMark(kind, kind === 'batch' ? 'chute' : 'gate');
      const len = Math.max(0.5, out.y - 2.4);
      parts.stream = plantPart(new THREE.CylinderGeometry(kind === 'batch' ? 0.3 : 0.45, kind === 'batch' ? 0.4 : 0.7, len, 10), kind === 'batch' ? M.wetConcrete : M.blackMix,
        kind === 'batch' ? 'Fresh concrete pouring into the truck' : 'Hot-mix asphalt dropping into the truck', out.x, out.y - len / 2, out.z);
      parts.stream.visible = false; parts.stream.castShadow = false;
      root.add(parts.stream);
      if (kind === 'batch') {
        parts.silo1 = plantMark(kind, 'plume_silo1'); parts.silo2 = plantMark(kind, 'plume_silo2'); parts.mixPlume = plantMark(kind, 'plume_mix');
        parts.chuteTip = out.clone();
      } else {
        parts.stackTop = plantMark(kind, 'stack_top'); parts.gateTip = out.clone(); parts.siloTop = plantMark(kind, 'silo_top');
        parts.tankVent = plantMark(kind, 'tank_vent'); parts.heaterFlue = plantMark(kind, 'heater_flue');
        const bl = plantMark(kind, 'burner_light');
        parts.burnerLight = new THREE.PointLight(0xff8a3d, 0, 18, 2);
        parts.burnerLight.position.copy(bl);
        root.add(parts.burnerLight);
      }
      const fill = sc => {
        const g = plantModelCopy(sc);
        g.userData.plantGlb = D.model;
        root.add(g);
        plantPartsFrom(kind, g, parts);
        if (typeof plantShowStock === 'function') plantShowStock(kind);
        if (typeof plantShowWear === 'function') plantShowWear();
      };
      const sc = plantGlbLoad(D.model, s => { if (root.parent) fill(s); });
      if (sc) fill(sc);
      return { root, parts };
    }
buildBatchPlantModel = function () { return plantBuildModel('batch'); };
buildAsphaltPlantModel = function () { return plantBuildModel('asphalt'); };

// Bin contents follow the stock: each bin's heap drops by up to its depth (fillDrop, metres in the file)
plantShowStock = function (kind) {
      const built = plantModels[kind];
      if (!built || typeof plantStockFraction !== 'function') return;
      (built.parts.binFill || []).forEach(({ mesh, key }) => {
        const f = Math.max(0, Math.min(1, plantStockFraction(kind, key)));
        mesh.visible = f > 0.02;
        mesh.position.y = (mesh.userData.fillBaseY || 0) - (1 - f) * (mesh.userData.fillDrop || 0);
      });
    };
// The load-out gates swing open while loading (the chute's boot; the silo's clamshell leaves)
(function plantGateMotion() {
      const orig = updatePlantViz;
      updatePlantViz = function (kind) {
        orig(kind);
        const built = plantModels[kind];
        if (!built || !built.parts.gates) return;
        const open = kind === 'batch' ? plantViz.batch.chute : plantViz.asphalt.gate;
        built.parts.gates.forEach(g => {
          const want = !open ? 0 : g.name === 'gate_silo_s' ? -0.9 : g.name === 'gate_chute' ? 0.12 : 0.9;
          g.rotation.x += (want - g.rotation.x) * 0.15;
        });
      };
    })();

// --- Far away: the far file (the same model without its details, one mesh per material) -------------------------
plantStandIns = function (kind) {
      plantSolidsFromData(kind);
      const g = new THREE.Group(), D = PLANT_MODEL_DATA[kind];
      g.userData.plantStandIns = true;
      const put = sc => {
        const c = sc.clone(true);
        c.traverse(o => { if (o.isMesh) { o.userData.perfStandIn = true; o.castShadow = true; o.receiveShadow = true; } });
        c.scale.setScalar(PU);
        c.position.set(0, PLANT_SLAB_TOP, PLANT_LANE_Z);
        g.add(c);
        plantGlbLoad(D.model);   // and the close-up file, so it is there when he comes near
      };
      const sc = plantGlbLoad(D.far, s => put(s));
      if (sc) put(sc);
      return g;
    };

// Obstacles: a circle (or a row of circles along a long solid) for every solid that reaches the ground.
// The load lane under the tower and the silo stays open: only their legs are solid there.
aggregatePlantObstacles = function () {
      const out = [];
      ['batch', 'asphalt'].forEach(kind => {
        if (!PLANT_SOLIDS[kind].length) plantSolidsFromData(kind);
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
// What is long there and in no list of a driver's (he knows it as it is drawn): the row of concrete barriers along the lake side and the stockpile with its bays, for his walks (js/farm2view.js farm2FenceElse)
const PLANT_BARRIERS = { from: 8, to: 4, step: 4, long: 3.6, in: 1 };   // (from the west edge, to the east edge, one every step)
function plantLongThings() {
      const P = SITE.plants, B = PLANT_BARRIERS, n = Math.ceil((P.maxX - B.to - (P.minX + B.from)) / B.step), x0 = P.minX + B.from - B.long / 2, x1 = P.minX + B.from + (n - 1) * B.step + B.long / 2, SP = plantSpot('asphalt', 'stockpile');
      return [{ x: (x0 + x1) / 2, z: P.maxZ - B.in, hw: (x1 - x0) / 2, hd: 0.4 }, ...[SP.z + 13, SP.z + 6, SP.z - 1.5].map(z => ({ x: SP.x, z, r: 3.3 })), ...[SP.z + 9.5, SP.z + 2.25].map(z => ({ x: SP.x - 1.5, z, hw: 3.25, hd: 0.25 }))].map(o => ({ ...o, ...(o.hw && { rot: 0, r: Math.hypot(o.hw, o.hd) }), farmFence: true }));
    }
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
      // (each slab runs 2 units past its model's bounds, and south to the lane)
      ['batch', 'asphalt'].forEach(kind => {
        const O = plantOrigin(kind), [lo, hi] = PLANT_MODEL_DATA[kind].bounds;
        const x0 = lo[0] * PU - 2, x1 = hi[0] * PU + 2, z0 = lo[2] * PU - 2, z1 = 6;
        k.box(M.concrete, x1 - x0, 0.1, (z1 - z0), O.x + (x0 + x1) / 2, y - 0.01, O.z + PLANT_LANE_Z + (z0 + z1) / 2, 'Concrete slab');
        // a stop line and a "LOAD HERE" box at each load point
        // (the mixer's at its nose, 3.7 m ahead of its middle)
        const mix = kind === 'batch';
        k.box(M.paint, 0.3, 0.02, 9, O.x + (mix ? PLANT_HOPPER_BACK + 6.3 : 3.2), y + 0.11, O.z + PLANT_LANE_Z, 'Stop line (truck under the chute)');
        [-1, 1].forEach(s => k.box(M.yellow, mix ? 15 : 9, 0.02, 0.25, O.x + (mix ? 5.1 : -1.5), y + 0.11, O.z + PLANT_LANE_Z + s * 4.2, 'Load bay marking'));
      });
      // Direction arrows round the loop (one way)
      const arrow = (x, z, ry) => { k.box(M.paint, 3.2, 0.02, 0.5, x, y + 0.11, z, 'One-way arrow', ry); k.box(M.paint, 1.2, 0.02, 0.5, x + Math.cos(ry) * 1.2 - Math.sin(ry) * 0.5, y + 0.11, z - Math.sin(ry) * 1.2 - Math.cos(ry) * 0.5, 'One-way arrow', ry + 0.7); };
      arrow(146, -36, Math.PI / 2); arrow(210, -57.45 + 3.8, 0); arrow(292, -40, -Math.PI / 2); arrow(250, -22, Math.PI); arrow(160, -22, Math.PI);
      // The weighbridge: an 18 m x 3 m steel deck flush with the lane, its scale house and the readout
      const W = P.weighbridge, over = m => { const c = m.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -6; c.polygonOffsetUnits = -16; return c; }, steel = over(M.galv), joint = over(M.dark);   // (before the lane's own offset, js/roads.js)
      k.box(M.concrete, W.l + 1.2, 0.3, W.w + 1.2, W.x, y - 0.1, W.z, 'Weighbridge pit (concrete)');
      k.box(steel, W.l, 0.08, W.w, W.x, y + 0.055, W.z, 'Weighbridge deck (18 m, 60 t)');   // (its top 3 cm over the lane)
      for (let x = W.x - W.l / 2 + 1.6; x < W.x + W.l / 2; x += 3.2) k.box(joint, 0.12, 0.02, W.w, x, y + 0.09, W.z, 'Weighbridge deck plate joint');
      k.box(M.cabin, 5, 2.6 * PU, 3.6, W.x, y + 1.3 * PU, W.z - 8.8, 'Scale house');
      k.box(M.dark, 5.4, 0.2, 4, W.x, y + 2.6 * PU + 0.1, W.z - 8.8, 'Scale house roof');
      k.box(M.glass, 3, 1.2 * PU, 0.08, W.x, y + 1.6 * PU, W.z - 6.96, 'Scale house window (over the weighbridge)');
      const readout = makeSignMesh('00.0 t', { bg: '#111827', fg: '#f87171', width: 3.0, height: 1.0, thick: 0.05, posts: 2.75 });
      readout.position.set(W.x + W.l / 2 + 2, y + 3.2, W.z - 6.4); readout.userData.plantLabel = 'Weighbridge display';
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
      // Gate posts and a red/white striped barrier arm
      // (7 beside the middle of the way: at 6 the combine, as wide as it is with its auger folded, brushed along the raised arm)
      k.box(M.yellow, 0.4, 1.8, 0.4, P.gate.x + 2, y + 0.9, P.gate.z + 7, 'Gate post');
      k.box(M.dark, 0.55, 0.5, 0.6, P.gate.x + 2, y + 1.6, P.gate.z + 7.3, 'Barrier counterweight');
      // (the arm swings up on its post for what comes driving, plantBarrierFrame: shut for good it lay across the only way in)
      const arm = new THREE.Group();
      arm.name = 'plant-barrier'; arm.position.set(P.gate.x + 2, y + 1.6, P.gate.z + 7); arm.userData.solidDoor = arm.userData.opensForVehicles = true;
      for (let i = 0; i < 10; i++) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1.0), i % 2 ? M.paint : M.beaconRed); o.position.set(0, 0, -9.6 + i); o.castShadow = true; o.userData.plantLabel = 'Barrier arm'; arm.add(o); }
      g.add(arm); plantBarrier.arm = arm;
      // Aggregate stockpile cones west of the cold-feed bins, in a row between the lane and the bridge ramp
      const SP = plantSpot('asphalt', 'stockpile');
      [[SP.x, SP.z + 13, 3.6, 3.2, M.gravel, 'Stockpile: 19 mm crushed stone'],
       [SP.x, SP.z + 6, 3.4, 3.0, M.chips, 'Stockpile: 10 mm chips'],
       [SP.x, SP.z - 1.5, 3.4, 3.0, M.sand, 'Stockpile: manufactured sand']].forEach(([sx, sz, sr, sh, smat, slab]) => {
        k.cyl(smat, sr, sh, sx, y + sh / 2, sz, slab, { geo: 'cone', rx: Math.PI });
      });
      [SP.z + 9.5, SP.z + 2.25].forEach(dz => k.box(M.concrete, 6.5, 2.0, 0.5, SP.x - 1.5, y + 1.0, dz, 'Stockpile bay divider'));
      // Yard floodlight masts (bldKit().bulb driven by skyDarkness)
      const K = typeof bldKit === 'function' ? bldKit() : null;
      // (the first beside the way in, not in the inside of its bend, where the mixer's flank passes)
      [[P.gate.x + 5, P.gate.z - 11], [W.x, W.z - 12], [P.asphalt.x - 16, P.asphalt.z + 10], [P.batch.x + 18, P.batch.z + 10]].forEach(([fx, fz]) => {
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
      for (let x = P.minX + PLANT_BARRIERS.from; x < P.maxX - PLANT_BARRIERS.to; x += PLANT_BARRIERS.step) k.box(M.concrete, PLANT_BARRIERS.long, 1.3, 0.8, x, gy(x, P.maxZ) + 0.65, P.maxZ - PLANT_BARRIERS.in, 'Concrete jersey barrier');
      k.flush();
      const sign = (text, x, z, ry, bg = '#1d4ed8') => {
        const sy = gy(x, z);
        g.add(plantPart(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), M.galv, 'Sign post', x, sy + 2, z));
        const s = makeSignMesh(text, { bg, fg: '#ffffff', width: 6, height: 1.1, thick: 0.05 });   // (its board on the post's front face)
        s.position.set(x + Math.sin(ry) * 0.17, sy + 3.8, z + Math.cos(ry) * 0.17); s.rotation.y = ry; s.userData.plantLabel = text;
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
// The barrier at the gate: up for a vehicle on the move that comes near, and down again behind it. About 2 s each way
const plantBarrier = { arm: null, clock: null, last: 0, up: 0 };
// (upright: at 1.4 the raised arm leaned 10 degrees out over the way)
const PLANT_BARRIER_NEAR = 34, PLANT_BARRIER_UP = Math.PI / 2, PLANT_BARRIER_S = 2;
function plantBarrierFrame() {
      const B = plantBarrier; if (!B.arm || typeof keloClock !== 'function') return;
      if (!B.clock) B.clock = keloClock();
      const now = B.clock(), dt = Math.min(100, Math.max(0, now - B.last)) / 1000, at = B.arm.position; B.last = now;
      const drives = v => state.riding === v.id || (typeof vsScripted !== 'undefined' && vsScripted.has(v.id));
      const near = (state.vehicles || []).some(v => { const m = vehicleMeshes[v.id], p = m ? m.position : v, d = Math.hypot(p.x - at.x, p.z - (at.z - 5)); return d < (drives(v) ? PLANT_BARRIER_NEAR : 9); });
      // (and for the livestock hauler, whose way to the farm goes through here: js/farmhaul.js; its trailer is 15 units long)
      const hauler = typeof farmHaulRigs === 'function' && farmHaulRigs().some(q => { const p = q.m.position, h = q.m.rotation.y; return Math.hypot(p.x - Math.cos(h) * 7 - at.x, p.z + Math.sin(h) * 7 - (at.z - 5)) < (q.going ? PLANT_BARRIER_NEAR : 14); });
      // (and for him on foot, on his way through: he stood at the shut arm on every walk between the farm and the town)
      const b = state.botPos, q = state.targetPos, d = b ? Math.hypot(b.x - at.x, b.z - (at.z - 5)) : Infinity, walks = !state.riding && (d < 3.5 || (d < PLANT_BARRIER_NEAR && Boolean(q) && Math.hypot(q.x - b.x, q.z - b.z) > 1));
      const want = near || hauler || walks ? 1 : 0; if (B.up === want) return;
      B.up = want > B.up ? Math.min(1, B.up + dt / PLANT_BARRIER_S) : Math.max(0, B.up - dt / PLANT_BARRIER_S);
      B.arm.rotation.x = PLANT_BARRIER_UP * (B.up * B.up * (3 - 2 * B.up));
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(plantBarrierFrame);
// Where a truck stands to load at or tip on a plant's stockpile: on the load lane beside it. (The pile's own mark is behind the cold-feed bins:
// every truck sent there stopped against the plant 22 u short, BUG-572)
function plantPileStop(kind) { return { x: plantSpot(kind, 'stockpile').x, z: SITE.plants.laneZ }; }
function plantLoopWaypoints(v, type, from, to) {
      if (!type || type.mode === 'air' || type.mode === 'water' || !from || !to) return [];
      if (v && !['truck', 'mixer', 'pickup'].includes(v.kind)) return [];
      const P = SITE.plants, L = P.loop, lz = P.laneZ;
      const inside = p => siteInBox(P, p.x, p.z, 2);
      const G = { x: L[0][0], z: L[0][1] }, Q0 = { x: L[1][0], z: L[1][1] }, Q1 = { x: L[2][0], z: L[2][1] };
      const E1 = { x: L[3][0], z: L[3][1] }, E0 = { x: L[4][0], z: L[4][1] }, X = { x: L[5][0], z: L[5][1] };
      const onLane = x => ({ x: Math.max(Q1.x, Math.min(E1.x, x)), z: lz });
      const a = inside(from), b = inside(to);
      // (a mixer's waiting place in the yard, js/plants.js PLANT_MIXER_WAIT: straight there from the gate's end of the
      // loop and back to it, not along the load lane, where another truck may stand in the bay)
      const bay = plantSpot('batch', 'bay'), waits = p => PLANT_MIXER_WAIT.some(([dx, dz]) => Math.hypot(p.x - bay.x - dx, p.z - bay.z - dz) < 6);
      if (waits(from) && waits(to)) return [];
      if (waits(to)) return a ? [onLane(from.x), E1, E0, Q0] : [G, Q0];
      if (waits(from)) return b ? [Q0, Q1, onLane(to.x)] : [X, G];
      if (!a && b) return [G, Q0, Q1, onLane(to.x)];
      if (a && !b) return [onLane(from.x), E1, E0, X, G];
      if (a && b) {
        // forward along the load lane is fine; anything else goes round the loop again
        if (to.x >= from.x - 3) return [onLane(from.x), onLane(to.x)];
        return [onLane(from.x), E1, E0, Q0, Q1, onLane(to.x)];
      }
      return [];
    }
