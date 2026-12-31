// Kelo-bot-1 — js/quarry.js
// Map 2026: his stone quarry in the north-west foothills (SITE.quarry, js/sitedata.js). It starts
// undeveloped in every save (state.quarry is new) and he develops it in stages, like the farm:
//   research quarrying at NetNode -> get the gear (a rock drill, hearing and eye protection, blasting
//   explosives, an excavator and a dump truck, a jaw crusher and a screen plant) -> survey and stake the
//   benches -> strip the topsoil -> cut the haul road into the pit -> set up the crusher and screens.
// Then each production shift: drill the face -> charge and blast it -> load the shot rock with the
// excavator -> haul it to the crusher in the dump truck -> crush and screen it into three stockpiles
// (20 mm aggregate, gravel, fines). His own plants take what they need first (stone and sand for the
// batch plant, coarse and fine for the asphalt plant); the rest is sold by the tonne at the weighbridge.
// Each shift cuts the face further back; every few shifts a new bench is opened, and the ground shows it
// (terraces with rock faces cut into the hillside, js/siteterrain.js reads quarryCutAt).

let quarryNoBlastDiaryKey = '';   // the last "No blast today" diary line written (world day | reason)
const QUARRY_PLAN = [
  ['research', 'Research how a quarry is run'], ['gear', 'Get the drill, explosives, machines and crusher'],
  ['survey', 'Survey and stake the benches'], ['strip', 'Strip the topsoil off the rock (excavator)'],
  ['haulroad', 'Cut the haul road into the pit (8% grade)'], ['setup', 'Set up the crusher, screens and weighbridge'],
  ['produce', 'First production shift: drill, blast, load, haul, crush']
];
const QUARRY_SHIFT_STEPS = [['drill', 'Drill the blast holes'], ['blast', 'Charge and blast the face'], ['load', 'Load the shot rock (excavator)'], ['haul', 'Haul it to the crusher (dump truck)'], ['crush', 'Crush and screen it into the stockpiles']];
const QUARRY_SHIFT_T = 400;            // tonnes of shot rock from one blast
const QUARRY_SPLIT = { aggregate: 0.5, gravel: 0.3, fines: 0.2 };
const QUARRY_PRICE = { aggregate: 24, gravel: 18, fines: 12 };   // $ a tonne at the weighbridge
const QUARRY_PRICES = QUARRY_PRICE;
const QUARRY_BENCH_H = 7 * SITE.unitsPerMetre;   // 7 m benches
const QUARRY_SHIFTS_PER_BENCH = 4;

GROUND_JOBS.quarrying = {
  title: 'running a stone quarry', wiki: ['Quarry', 'Drilling and blasting', 'Rock crusher'],
  learned: 'A quarry cuts rock in benches, 6 to 8 m high. Holes are drilled in a row behind the face, charged with explosives and fired; the broken rock is loaded by an excavator into dump trucks, which carry it up a haul road no steeper than about 8% to a jaw crusher. Screens sort the crushed stone by size into stockpiles, and every load is weighed on the way out. Everyone keeps well back when the face is fired.',
  tools: [
    { re: /rock drill|drill rig|jackleg|crawler drill|pneumatic drill/i, ask: 'A crawler rock drill', why: 'to drill the blast holes behind the face' },
    { re: /ear defenders|ear muffs|hearing protection/i, ask: 'A pair of ear defenders', why: 'for the drill and the blasts' },
    { re: /safety glasses|safety goggles|eye protection/i, ask: 'A pair of safety glasses', why: 'for the drilling dust and chips' },
    { re: /jaw crusher|rock crusher/i, ask: 'A mobile jaw crusher', why: 'to break the shot rock down to size' },
    { re: /screen(ing)? plant|vibrating screen|scalping screen/i, ask: 'A vibrating screen plant with stackers', why: 'to sort the crushed stone into aggregate, gravel and fines' }
  ],
  materials: [{ re: /\b(dynamite|explosives?|blasting (caps?|powder))\b/i, ask: 'A box of blasting explosives (dynamite)', why: 'to fire the face (kept in my locked explosives box)' }]
};

function quarryDefaultState() {
      return { v: 1, stage: 0, startedAt: 0, benches: 0, shifts: 0, face: 0, stock: { aggregate: 0, gravel: 0, fines: 0 }, sold: 0, earnings: 0, toPlants: 0, log: [] };
    }
function quarryState() {
      if (!state.quarry || typeof state.quarry !== 'object' || Array.isArray(state.quarry)) state.quarry = quarryDefaultState();
      const Q = state.quarry, d = quarryDefaultState();
      Object.keys(d).forEach(k => { if (Q[k] === undefined || Q[k] === null) Q[k] = d[k]; });
      Object.keys(d.stock).forEach(k => { if (!Number.isFinite(Q.stock[k])) Q.stock[k] = 0; });
      if (Q.log.length > 40) Q.log.length = 40;
      return Q;
    }
// Stage names (for the Brain tab, the AI and the migration's build-stage table)
const QUARRY_STAGES = ['undeveloped', 'surveyed', 'stripped', 'haul road cut', 'crusher set up', 'producing'];

// --- The ground: stripped soil, the haul road, benches cut into the hillside --------------------------
// How far the pit reaches from its mouth at the quarry yard's north-west corner (grows with each shift)
function quarryReach(Q) { return Q.stage < 2 ? 0 : 26 + Q.face * 7; }
const QUARRY_MOUTH = { x: -212, z: -212 };
// He drills and fires the lowest bench: its rock comes down on the yard's floor, where the excavator and the truck get to it. (The shot was at the
// pit's far end, two and three benches up, and the rock lay at the foot of the lowest one, BUG-601)
const QUARRY_SHOT_REACH = 40;
function quarryShotReach(Q) { return Math.min(quarryReach(Q), QUARRY_SHOT_REACH); }
function quarryShotFace(Q) { const r = quarryShotReach(Q) * 0.7; return { x: QUARRY_MOUTH.x - r, z: QUARRY_MOUTH.z - r }; }
// How much lower the ground is here than nature made it (0 where untouched)
let quarryCutOff = false;
function quarryNaturalNoCut(x, z) { quarryCutOff = true; try { return siteNaturalHeight(x, z); } finally { quarryCutOff = false; } }
function quarryCutAt(x, z, natural) {
      if (quarryCutOff) return 0;
      const Q = state && state.quarry, bed = Q && Q.stage >= 4 ? quarryScaleBed(x, z) : 0, cut = bed < 1 ? quarryDugAt(Q, x, z, natural) : 0;
      return bed > 0 ? cut + (natural - SITE.quarry.floorY - cut) * bed : cut;
    }
// The level bed the weighbridge lies in: 1 under it, less and less round it. (Stripping the yard takes half a unit off it aslant, and the
// bank begins at its north end: the deck stood out of the ground at one end and in it at the other, BUG-558)
const QUARRY_BED = { hw: 6, side: 10, s: 15.4, south: 4, n: 22, north: 12 };
function quarryScaleBed(x, z) {
      const W = SITE.quarry.weighbridge, B = QUARRY_BED, dx = Math.abs(x - W.x) - B.hw, dz = z - W.z, ez = dz > 0 ? dz - B.n : -dz - B.s, end = dz > 0 ? B.north : B.south;
      if (dx >= B.side || ez >= end) return 0;
      const out = Math.hypot(Math.max(0, dx) / B.side, Math.max(0, ez) / end);
      return out >= 1 ? 0 : 1 - out;
    }
// (all the ground that changes with the quarry: the bed's north end lies past the site's edge)
function quarryGroundBox() { const S = SITE.quarry; return { minX: S.minX - 10, maxX: S.maxX + 10, minZ: S.minZ - 10, maxZ: Math.max(S.maxZ + 10, S.weighbridge.z + QUARRY_BED.n + QUARRY_BED.north + 3) }; }
function quarryDugAt(Q, x, z, natural) {
      if (!Q || Q.stage < 2 || !siteInBox(SITE.quarry, x, z, 6)) return 0;
      const F = SITE.quarry.floorY;
      // stripped topsoil over the working area
      const d = Math.hypot(x - QUARRY_MOUTH.x, z - QUARRY_MOUTH.z), reach = quarryReach(Q), road = c => typeof quarryRoadCut === 'function' ? quarryRoadCut(Q, x, z, natural, c) : c;   // (the road up to the drill holes, js/quarrydrill.js)
      if (d > reach + 6) return road(0);
      const edge = Math.max(0, Math.min(1, (reach + 6 - d) / 6));
      let cut = 0.5 * edge;
      if (Q.stage >= 5 && natural > F) {
        // terraces: each bench a level 7 m below the last, the faces nearly vertical (a 1.2-unit chamfer)
        const above = natural - F, level = F + Math.floor(above / QUARRY_BENCH_H) * QUARRY_BENCH_H;
        const inPit = Math.max(0, Math.min(1, (reach - d) / 1.2));
        cut = Math.max(cut, (natural - level) * inPit);
      }
      // (at its site's east edge the pit runs out into the open ground: it stopped there in a step nearly a metre high)
      return road(Math.min(cut, Math.max(0, SITE.quarry.maxX + 6 - x) * 0.4));
    }
// The valley mesh round the quarry is redrawn when its ground changes
function siteRefreshValley(box) { const steps = siteRefreshValleySteps(box); while (!steps.next().done); }
// The same in small steps (js/railbridge.js, js/railway.js: up to 176 ms in one). All of it is worked out beside what is drawn;
// the roads and the ground then take their new shape together, in the last step.
function* siteRefreshValleySteps(box) {
      const meshes = typeof siteValleyMeshes === 'function' ? siteValleyMeshes() : [];
      if (typeof siteValleyJob !== 'undefined' && siteValleyJob) siteValleyJob.redo = true;   // (a tile being made: once more)
      const roads = typeof roadsGroundMovedSteps === 'function' ? yield* roadsGroundMovedSteps(box) : null;   // (the roads lie on the ground as it is now: js/roads.js)
      const done = [];
      for (const mesh of meshes) { const put = yield* siteRefreshMeshSteps(mesh, box); if (put) done.push({ mesh, put }); }
      // (one that was changed meanwhile, by a dig or a tile made anew, is worked out again on what it is now)
      for (const d of done) while (d.put && !d.put.fits()) d.put = yield* siteRefreshMeshSteps(d.mesh, box);
      if (typeof siteValleyJob !== 'undefined' && siteValleyJob) siteValleyJob.redo = true;
      if (roads) roads();
      done.forEach(d => { if (d.put) d.put(); });
    }
function* siteRefreshMeshSteps(mesh, box) {
      const g = mesh.geometry, pos = g.attributes.position, col = g.attributes.color, G = g.userData.siteGrid, S = g.boundingSphere, c = new THREE.Color();
      if (!G || !S || S.center.x + S.radius < box.minX || S.center.x - S.radius > box.maxX || S.center.z + S.radius < box.minZ || S.center.z - S.radius > box.maxZ) return null;
      const version = pos.version, next = new THREE.BufferGeometry(), at = pos.clone(), hue = col.clone();
      let changed = false, n = 0;
      for (let i = 0; i < G.n; i++) {
        const x = at.getX(i), z = at.getZ(i);
        if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
        if (G.coarse && (x === G.x0 || x === G.x1 || z === G.z0 || z === G.z1)) continue;   // (coarse edges stay matched to their neighbours)
        const y = getAnalyticalGroundHeight(x, z);
        // (as the tile was made: sunk under the island and the patches by the same rule, js/scene.js)
        const t = typeof siteTileGround === 'function' ? siteTileGround(x, z, G.coarse ? 24 : Math.max(3, G.step)) : y;
        at.setY(i, t);
        siteLandColour(c, x, t, z);
        const cut = quarryNaturalNoCut(x, z) - siteNaturalHeight(x, z);
        if (cut > 0.3) {
          // a fresh rock face where the cut stands steep, crushed stone on the benches and the floor
          const steep = Math.max(Math.abs(getAnalyticalGroundHeight(x + 1.5, z) - y), Math.abs(getAnalyticalGroundHeight(x, z + 1.5) - y)) / 1.5;
          if (steep > 0.8) c.setHex(0x7d756a).lerp(new THREE.Color(0x5e5850), Math.abs(Math.sin(y * 2.1 + x * 0.3)) * 0.6);   // (horizontal bands: the rock's beds)
          else c.setHex(0xa39c90).lerp(new THREE.Color(0x8a8378), Math.abs(Math.sin(x * 0.7 + z * 1.1)) * 0.5);
        }
        hue.setXYZ(i, c.r, c.g, c.b);
        changed = true;
        if (++n % 64 === 0) yield;
      }
      if (!changed) return null;
      if (typeof roadsCutSteps === 'function') yield* roadsCutSteps(at.array, G.W, G.H, { minX: box.minX - G.step, maxX: box.maxX + G.step, minZ: box.minZ - G.step, maxZ: box.maxZ + G.step });
      // (the skirt follows its edge)
      G.border.forEach((k, j) => at.setY(G.n + j, at.getY(k) - G.drop));
      yield;
      next.setIndex(g.index); next.setAttribute('position', at); next.computeVertexNormals(); next.computeBoundingSphere();
      const nr = next.attributes.normal; G.border.forEach((k, j) => nr.setXYZ(G.n + j, nr.getX(k), nr.getY(k), nr.getZ(k)));   // (lit as its edge is, as when the tile is made)
      yield;
      const put = () => {
        pos.array.set(at.array); col.array.set(hue.array);
        pos.needsUpdate = true; col.needsUpdate = true;
        if (g.attributes.normal && g.attributes.normal.count === at.count) { g.attributes.normal.array.set(next.attributes.normal.array); g.attributes.normal.needsUpdate = true; } else g.setAttribute('normal', next.attributes.normal);
        g.boundingSphere.copy(next.boundingSphere);
      };
      put.fits = () => mesh.geometry === g && pos.version === version;
      return put;
    }

// What he and wheels stand on at the weighbridge, or null: its concrete, and the deck on it (js/scene.js keloFloorAt, js/vehicles.js
// wheelSlabAt; he waded through the plate)
var QUARRY_SCALE_TOP = { rim: 0.02, deck: 0.05 };   // over the yard round it
var quarryScale;   // { x, z, y }: where it is built, on ground so high (var: the floor is asked for while the scripts are still loading)
function quarryFloorAt(x, z) {
      const up = typeof quarryRampAt === 'function' ? quarryRampAt(x, z) : null; if (up !== null) return up;   // (the ramp to the crusher's hopper, js/quarryramp.js)
      const S = quarryScale; if (!S) return null;
      const dx = Math.abs(x - S.x), dz = Math.abs(z - S.z);
      return dx < 2.4 && dz < 14.4 ? S.y + QUARRY_SCALE_TOP.deck : dx < 3 && dz < 15 ? S.y + QUARRY_SCALE_TOP.rim : null;
    }
// --- 3D: stakes, the crusher, screens and stackers, stockpiles, the office and weighbridge ------------
let quarryGroup = null, quarryPiles = {}, quarryCrusherJaw = null, quarryCrusherFly = null, quarryDust = null, quarryCrushing = false;
function quarryMats() {
      if (quarryMats.m) return quarryMats.m;
      const std = (color, rough = 0.7, metal = 0.2) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      quarryMats.m = { yellow: std(0xe0a526, 0.55, 0.35), steel: std(0x6b7280, 0.5, 0.6), dark: std(0x2a2d31, 0.6, 0.4), belt: std(0x1f2124, 0.9, 0.1),
        stake: std(0xf97316, 0.6, 0), cabin: std(0xc9ccd0, 0.7, 0.1), concrete: std(0x9ca3af, 0.9, 0), glass: std(0x9ec5e8, 0.15, 0.3),
        screen: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.1, emissive: 0x38bdf8, emissiveIntensity: 0.65 }),
        board: std(0xf1f5f9, 0.6, 0.05),
        topsoil: std(0x6b4f35, 0.95, 0),
        aggregate: std(0x8d877c, 0.95, 0), gravel: std(0xa39a8c, 0.95, 0), fines: std(0xb8ab94, 0.95, 0) };
      if (typeof quarryPlainMat === 'function') quarryMats.m.plain = quarryPlainMat();   // (shared, js/quarrydrill.js: it stays when the quarry is built anew)
      return quarryMats.m;
    }
// Take the last build out: its geometries, the materials made for it alone (the dust puffs, the signs and
// their canvas textures; quarryMats() are shared and stay), and its office roof from the cutaway list
function quarryDispose3D(group, shared) {
      scene.remove(group);
      const keep = new Set(Object.values(shared));
      const meshes = new Set();
      group.traverse(o => {
        meshes.add(o);
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach(m => { if (keep.has(m)) return; if (m.map) m.map.dispose(); m.dispose(); });
      });
      if (typeof cutawayRoofMeshes !== 'undefined') {
        for (let i = cutawayRoofMeshes.length - 1; i >= 0; i--) if (meshes.has(cutawayRoofMeshes[i])) cutawayRoofMeshes.splice(i, 1);
      }
    }
function quarryBuild3D() {
      if (typeof scene === 'undefined' || !scene) return;
      const Q = quarryState(), M = quarryMats(), PU = SITE.unitsPerMetre, S = SITE.quarry;
      if (typeof worldObstacles !== 'undefined' && Array.isArray(worldObstacles)) {
        const prevLen = worldObstacles.length;
        worldObstacles = worldObstacles.filter(o => !o.quarry);
        if (worldObstacles.length !== prevLen && typeof obstacleVersion !== 'undefined') obstacleVersion++;
      }
      if (quarryGroup) quarryDispose3D(quarryGroup, M);
      quarryGroup = new THREE.Group(); quarryGroup.name = 'quarry';
      quarryPiles = {}; quarryScale = null;
      quarryCrusherJaw = null; quarryCrusherFly = null;
      quarryDust = null;
      const quarryObs = [];
      const addQObs = (o) => { if (o) quarryObs.push(o); };
      const gy = (x, z) => getAnalyticalGroundHeight(x, z);
      const box = (mat, w, h, d, x, y, z, label, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.userData.plantLabel = label; quarryGroup.add(m); return m; };
      const cyl = (mat, r, h, x, y, z, label, rx = 0, rz = 0, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 14), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = m.receiveShadow = true; m.userData.plantLabel = label; quarryGroup.add(m); return m; };
      // Stage 1+: survey stakes along the first bench line
      if (Q.stage >= 1 && Q.stage < 5) for (let a = 0; a < 9; a++) {
        const x = QUARRY_MOUTH.x - 18 - a * 6, z = QUARRY_MOUTH.z - 30 + Math.sin(a) * 4;
        box(M.stake, 0.12, 1.6, 0.12, x, gy(x, z) + 0.8, z, 'Survey stake (bench line)');
      }
      // Stage 2+: stripped topsoil berm along the south-west edge of the yard
      if (Q.stage >= 2) {
        for (let i = 0; i < 3; i++) {
          const bx = -248 + i * 9, bz = -164, by = gy(bx, bz);
          const berm = new THREE.Mesh(new THREE.SphereGeometry(5.5 - i * 0.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.topsoil);
          berm.scale.set(1.4, 0.45, 0.9);
          berm.position.set(bx, by - 0.1, bz);
          berm.castShadow = berm.receiveShadow = true;
          berm.userData.plantLabel = 'Stripped topsoil berm';
          quarryGroup.add(berm);
        }
      }
      // Stage 4+: the crusher, the screen plant with three stackers, the office and the weighbridge
      if (Q.stage >= 4) {
        const C = S.crusher, cyc = gy(C.x, C.z);
        // a stacker or feed conveyor: a dark belt in a yellow truss, an A-frame under it at two-thirds, a head pulley
        const belts = new THREE.Group();   // (all four, joined below: they never move)
        const conv = (a, b, label, w = 1.2) => {
          const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
          const g = new THREE.Group(); g.position.copy(A);
          g.quaternion.setFromEuler(new THREE.Euler(0, Math.atan2(-(B.z - A.z), B.x - A.x), Math.atan2(B.y - A.y, Math.hypot(B.x - A.x, B.z - A.z)), 'YZX'));
          const part = (geo, mat, x, y, z, lab) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.userData.plantLabel = lab; g.add(m); return m; };
          part(new THREE.BoxGeometry(len, 0.12, w), M.belt, len / 2, 0.1, 0, label);
          [-1, 1].forEach(sd => { part(new THREE.BoxGeometry(len, 0.5, 0.12), M.yellow, len / 2, -0.1, sd * (w / 2 + 0.1), label + ' (truss)'); });
          part(new THREE.CylinderGeometry(0.35, 0.35, w + 0.3, 12), M.dark, len, 0.05, 0, 'Head pulley').rotation.x = Math.PI / 2;
          belts.add(g);
          const dx = B.x - A.x, dz = B.z - A.z, hLen = Math.hypot(dx, dz) || 1;
          const px = -dz / hLen, pz = dx / hLen;
          const P = A.clone().lerp(B, 0.66);
          [-1, 1].forEach(sd => {
            const lx = P.x + sd * px * 1.0, lz = P.z + sd * pz * 1.0;
            const ground = gy(lx, lz), legH = Math.max(0.2, P.y - ground);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, legH, 12), M.steel);
            leg.position.set(lx, ground + legH / 2, lz);
            leg.castShadow = true;
            belts.add(leg);
          });
          return g;
        };
        // the mobile jaw crusher (js/quarryplant.js: a Lokotrack LT106 at real size, 15.2 m), its feed hopper at the
        // -x end where the dump truck tips (crusher.x - 8), the product conveyor at the +x end
        // (his crusher machine set up in its place, js/quarrymachines.js: drawn as his machine where it stands, its own
        // collider; the conveyors from there. An old save's quarry with no plant machines: the fixed plant)
        const crV = typeof qmPlant === 'function' ? qmPlant('crusher') : null, crSet = crV && crV.qpSet;
        const CR = QP_CRUSHER, crX = crSet ? crV.x : C.x - 6.2 - CR.feedEnd * QP_U, crZ = crSet ? crV.z : C.z;     // the hopper's end 6.2 units past the tipping spot
        const cry = Math.min(gy(crX + CR.feedEnd * QP_U, crZ), gy(crX, crZ), gy(crX + CR.dischargeEnd * QP_U, crZ));
        if (crSet) {
          const vm = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[crV.id] : null;
          quarryCrusherJaw = vm ? vm.userData.jaw || null : null;
          quarryCrusherFly = vm ? vm.userData.flywheels || null : null;
        } else {
          const crusherPlant = quarryCrusherModel();
          crusherPlant.position.set(crX, cry, C.z);
          quarryGroup.add(crusherPlant);
          quarryCrusherJaw = crusherPlant.userData.jaw;
          quarryCrusherFly = crusherPlant.userData.flywheels;
          if (typeof obstacleBox === 'function') addQObs(obstacleBox(crX, C.z, CR.len / 2 * QP_U, CR.w / 2 * QP_U + 0.2, { quarry: true, part: 'crusher' }));
        }
        if (typeof quarryRampBuild === 'function') quarryRampBuild(quarryGroup, addQObs);
        // crushing dust puffs above the jaw crusher
        quarryDust = new THREE.Group();
        quarryDust.position.set(crX + CR.jawPivot[0] * QP_U, cry + (CR.h + 0.6) * QP_U, crZ);
        if (typeof softDustCloud === 'function') { const D = quarryDust.userData.cloud = softDustCloud(26, 'Dust of the crusher'); quarryDust.add(D.mesh); }
        quarryDust.visible = quarryCrushing;
        quarryGroup.add(quarryDust);
        // the screen plant (js/quarryplant.js: a three-deck Chieftain 2100X at real size, 18.7 m), its feed hopper at
        // the +x end, fed by the crusher's product conveyor; its tail and side conveyors feed the three stackers
        // (his screen machine set up in its place: drawn as his machine, the conveyors from where it stands; the
        // stackers' outlets from the same model's, unfolded, as the machine is at work)
        const scV = typeof qmPlant === 'function' ? qmPlant('screenplant') : null, scSet = scV && scV.qpSet;
        const Sc = scSet ? { x: scV.x, z: scV.z } : S.screens, syc = gy(Sc.x, Sc.z), SP = QP_SCREEN;
        const screenPlant = quarryScreenModel();
        if (!scSet) {
          screenPlant.position.set(Sc.x, syc, Sc.z);
          quarryGroup.add(screenPlant);
          if (typeof obstacleBox === 'function') addQObs(obstacleBox(Sc.x - 0.5 * QP_U, Sc.z, 15.5 / 2 * QP_U, SP.w / 2 * QP_U + 0.2, { quarry: true, part: 'screens' }));
        }
        conv([crX + CR.dischargeEnd * QP_U, cry + CR.dischargeY * QP_U, crZ], [Sc.x + SP.feed[0] * QP_U, syc + SP.feed[1] * QP_U + 0.4, Sc.z], 'Transfer conveyor (crusher to screen)');
        // three radial stackers out to the stockpiles (staggered origins so they don't overlap/clip the gravel pile)
        S.stockpiles.forEach((p, idx) => {
          const py = gy(p.x, p.z);
          const out = screenPlant.userData.outlets[idx] || [0, 3, 0];
          const ox = Sc.x + out[0] * QP_U, oyS = syc + out[1] * QP_U - 0.3, oz = Sc.z + out[2] * QP_U;
          conv([ox, oyS, oz], [p.x, py + 8.5, p.z], `Stacker conveyor to the ${p.id} pile`, 1.0);
          const pile = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 18), M[p.id] || M.gravel);
          pile.position.set(p.x, py, p.z); pile.castShadow = pile.receiveShadow = true;
          pile.userData.plantLabel = `Stockpile: ${p.id === 'aggregate' ? '20 mm aggregate' : p.id}`;
          quarryGroup.add(pile); quarryPiles[p.id] = pile;
        });
        // (the four conveyors as one shape: they were 16 draws)
        if (typeof quarryOnePaint === 'function') {
          const all = []; belts.traverse(o => { if (o.isMesh) all.push(o); });
          const m = quarryOnePaint(all, belts); m.userData.plantLabel = 'Conveyors to the screen and the stockpiles'; quarryGroup.add(m);
        } else quarryGroup.add(belts);
        if (scSet) screenPlant.traverse(o => { if (o.geometry) o.geometry.dispose(); });   // (only its outlets were wanted)
        // the site office (portacabin with bldKit windows, steps, desk/chairs, plan board, lit at dusk)
        const O = S.office, oy = gy(O.x, O.z);
        const ow = 6 * PU, od = 2.6 * PU, oh = 2.6 * PU, baseY = 0.24, wt = 0.14;
        const K_bld = typeof bldKit === 'function' ? bldKit() : null;
        const og = new THREE.Group();
        og.position.set(O.x, oy, O.z);
        const oBox = (mat, w, h, d, x, y, z, lab, ry = 0) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          m.position.set(x, y, z); m.rotation.y = ry;
          m.castShadow = m.receiveShadow = true;
          if (lab) m.userData.plantLabel = lab;
          og.add(m); return m;
        };
        const oCyl = (mat, r, h, x, y, z, lab) => {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), mat);
          m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
          if (lab) m.userData.plantLabel = lab;
          og.add(m); return m;
        };
        // Concrete pier blocks, steel skid chassis & timber floor
        [-ow * 0.42, 0, ow * 0.42].forEach(px => [-od * 0.4, od * 0.4].forEach(pz => oBox(M.concrete, 0.45, 0.18, 0.45, px, 0.09, pz, 'Site office pier')));
        oBox(M.dark, ow + 0.12, 0.12, od + 0.12, 0, baseY - 0.04, 0, 'Site office chassis');
        oBox(K_bld ? K_bld.wood : M.cabin, ow - 0.08, 0.06, od - 0.08, 0, baseY + 0.03, 0, 'Site office floor');
        // Hollow portacabin walls (back, left, right, front with door gap at x = -1.6 * PU)
        const wallCY = baseY + oh / 2, doorX = -1.6 * PU, doorW = 1.0 * PU, doorH = 2.0 * PU;
        oBox(M.cabin, ow, oh, wt, 0, wallCY, -od / 2 + wt / 2, 'Quarry site office');
        oBox(M.cabin, wt, oh, od, -ow / 2 + wt / 2, wallCY, 0, 'Quarry site office');
        oBox(M.cabin, wt, oh, od, ow / 2 - wt / 2, wallCY, 0, 'Quarry site office');
        const leftFrontW = (doorX - doorW / 2) - (-ow / 2);
        const rightFrontW = (ow / 2) - (doorX + doorW / 2);
        oBox(M.cabin, leftFrontW, oh, wt, -ow / 2 + leftFrontW / 2, wallCY, od / 2 - wt / 2, 'Quarry site office');
        oBox(M.cabin, rightFrontW, oh, wt, ow / 2 - rightFrontW / 2, wallCY, od / 2 - wt / 2, 'Quarry site office');
        oBox(M.cabin, doorW, oh - doorH, wt, doorX, baseY + doorH + (oh - doorH) / 2, od / 2 - wt / 2, 'Quarry site office');
        // Cutaway roof (hidden in Roofs: Cutaway mode so the interior shows)
        const oRoof = oBox(M.dark, ow + 0.55, 0.2, od + 0.55, 0, baseY + oh + 0.1, 0, 'Site office roof');
        oRoof.userData.roof = true;
        if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(oRoof);
        // Wall-mounted AC unit on the west wall
        oBox(M.steel, 0.5, 0.65, 0.85, -ow / 2 - 0.25, baseY + oh - 0.65, 0, 'Site office air conditioner');
        // Steel entry steps & safety yellow handrails at the door
        oBox(M.dark, doorW + 0.5, 0.1, 0.7, doorX, 0.18, od / 2 + 0.35, 'Site office entry landing');
        oBox(M.dark, doorW + 0.5, 0.08, 0.36, doorX, 0.07, od / 2 + 0.82, 'Site office step');
        [-1, 1].forEach(sd => {
          const rx = doorX + sd * (doorW / 2 + 0.22);
          oBox(M.yellow, 0.06, 1.05, 0.06, rx, 0.72, od / 2 + 0.12, 'Entry handrail');
          oBox(M.yellow, 0.06, 0.95, 0.06, rx, 0.55, od / 2 + 0.78, 'Entry handrail');
          oBox(M.yellow, 0.06, 0.06, 0.76, rx, 1.12, od / 2 + 0.45, 'Entry handrail');
        });
        if (K_bld) {
          const shellG = new THREE.Group();
          shellG.position.y = baseY;
          og.add(shellG);
          bldBase(shellG, ow, od, oh, { foundation: false, cornerMat: K_bld.darkTrim });
          bldEaves(shellG, ow, od, oh + 0.04, { overhang: 0.24, fascia: K_bld.darkTrim, gutterSides: [1, -1] });
          const ff = bldFace(shellG, 'front', ow, od);
          const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.06), K_bld.darkMetal);
          doorLeaf.position.set(doorX, doorH / 2, -0.02);
          doorLeaf.castShadow = true; doorLeaf.userData.plantLabel = 'Site office door';
          ff.add(doorLeaf);
          bldDoor(ff, doorX, doorW, doorH, { frame: K_bld.darkTrim, doorDepth: 0.04, step: false });
          bldLamp(ff, doorX, doorH + 0.38);
          bldWindow(ff, 0.9 * PU, 1.42 * PU, 2.6, 1.15 * PU, { frame: K_bld.darkTrim, glass: K_bld.litGlass });
          bldLamp(ff, 0.9 * PU + 1.55, 2.0 * PU);
          const ef = bldFace(shellG, 'right', ow, od);
          bldWindow(ef, 0, 1.42 * PU, 1.8, 1.1 * PU, { frame: K_bld.darkTrim, glass: K_bld.litGlass });
          bldLamp(ef, 1.2, 2.05 * PU);
          const bf = bldFace(shellG, 'back', ow, od);
          bldWindow(bf, 0.6 * PU, 1.42 * PU, 2.0, 1.05 * PU, { frame: K_bld.darkTrim, glass: K_bld.litGlass });
          // Interior overhead fluorescent fixture (glows at dusk)
          oBox(K_bld.bulb, 2.2, 0.06, 0.26, 0, baseY + oh - 0.1, 0, 'Site office ceiling light');
        } else {
          oBox(M.dark, doorW, doorH, 0.1, doorX, baseY + doorH / 2, od / 2 + 0.05, 'Site office door');
          oBox(M.glass, 2.8, 1.15 * PU, 0.08, 0.9 * PU, baseY + 1.45 * PU, od / 2 + 0.05, 'Site office window');
        }
        // Exterior SITE OFFICE sign
        if (typeof makeSignMesh === 'function') {
          const oSign = makeSignMesh('QUARRY OFFICE', { bg: '#78350f', fg: '#f8fafc', width: 2.6, height: 0.45 });
          oSign.position.set(0.9 * PU, baseY + oh - 0.25, od / 2 + 0.08);
          oSign.userData.plantLabel = 'Quarry site office';
          og.add(oSign);
        }
        // Interior: supervisor desk, monitor, office chair, visitor chairs, filing cabinet & quarry plan board
        const deskX = 1.25 * PU, deskZ = 0.25 * PU, woodM = K_bld ? K_bld.wood : M.cabin;
        oBox(woodM, 2.1, 0.08, 0.95, deskX, baseY + 0.88, deskZ, 'Supervisor desk');
        [[-0.95, -0.38], [0.95, -0.38], [-0.95, 0.38], [0.95, 0.38]].forEach(([dx, dz]) => oBox(M.dark, 0.08, 0.85, 0.08, deskX + dx, baseY + 0.425, deskZ + dz, 'Desk leg'));
        oBox(M.screen, 0.72, 0.48, 0.05, deskX - 0.25, baseY + 1.22, deskZ + 0.2, 'Dispatch monitor');
        oBox(M.dark, 0.55, 0.03, 0.22, deskX - 0.25, baseY + 0.93, deskZ - 0.12, 'Keyboard');
        // Swivel chair behind desk
        oCyl(M.dark, 0.26, 0.08, deskX, baseY + 0.54, deskZ - 0.65, 'Office chair');
        oCyl(M.steel, 0.05, 0.48, deskX, baseY + 0.28, deskZ - 0.65, 'Office chair base');
        oBox(M.dark, 0.48, 0.52, 0.08, deskX, baseY + 0.84, deskZ - 0.88, 'Office chair');
        // Two visitor chairs & filing cabinet
        [-0.55, 0.35].forEach(cx => {
          oBox(M.dark, 0.46, 0.07, 0.44, deskX + cx, baseY + 0.5, deskZ + 0.85, 'Visitor chair');
          oBox(M.dark, 0.46, 0.45, 0.07, deskX + cx, baseY + 0.74, deskZ + 1.05, 'Visitor chair');
        });
        oBox(M.steel, 0.55, 1.35, 0.65, ow / 2 - 0.48, baseY + 0.68, -od / 2 + 0.52, 'Filing cabinet');
        oCyl(M.yellow, 0.16, 0.14, ow / 2 - 0.48, baseY + 1.43, -od / 2 + 0.52, 'Safety hard hat');
        // Quarry Plan Board on the back wall
        oBox(M.dark, 2.5, 1.25, 0.06, -0.35 * PU, baseY + 1.55, -od / 2 + 0.18, 'Quarry plan board');
        if (typeof makeSignMesh === 'function') {
          const pb = makeSignMesh('BENCH PLAN & BLAST LOG', { bg: '#f1f5f9', fg: '#1e293b', width: 2.3, height: 1.05 });
          pb.position.set(-0.35 * PU, baseY + 1.55, -od / 2 + 0.22);
          pb.userData.plantLabel = 'Quarry plan board';
          og.add(pb);
        } else {
          oBox(M.board, 2.3, 1.05, 0.04, -0.35 * PU, baseY + 1.55, -od / 2 + 0.2, 'Quarry plan board');
        }
        quarryGroup.add(og);
        if (typeof obstacleBox === 'function') addQObs(obstacleBox(O.x, O.z, 3.0 * PU + 0.2, 1.3 * PU + 0.2, { quarry: true, part: 'office', door: { x: O.x - 1.6 * PU, z: O.z + 1.3 * PU + 1.2 } }));
        // locked explosives magazine box
        const mx = QUARRY_MAGAZINE.x, mz = QUARRY_MAGAZINE.z, my = gy(mx, mz);
        const chest = box(M.dark, 2.2, 1.4, 1.6, mx, my + 0.7, mz, 'Locked explosives magazine');
        const stripe = box(M.stake, 2.24, 0.18, 1.64, mx, my + 1.25, mz, 'Explosives magazine hazard stripe');
        const lock = box(M.yellow, 0.22, 0.28, 0.14, mx, my + 0.85, mz + 0.82, 'Explosives magazine padlock');
        if (typeof quarryOnePaint === 'function') { const m = quarryOnePaint([chest, stripe, lock], quarryGroup); m.userData.plantLabel = 'Locked explosives magazine'; quarryGroup.add(m); }
        if (typeof obstacleBox === 'function') addQObs(obstacleBox(mx, mz, 1.2, 0.9, { quarry: true, part: 'explosives magazine' }));
        // the weighbridge (aligned north-south with quarry_road)
        const W = S.weighbridge, wy = gy(W.x, W.z);
        // (let into the yard, its deck flush with it, as the plants' is: it stood 22 cm proud, and wheels went through it, BUG-558)
        const over = m => { const c = m.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -6; c.polygonOffsetUnits = -16; return c; };
        box(over(M.concrete), 30, 0.3, 6, W.x, wy + QUARRY_SCALE_TOP.rim - 0.15, W.z, 'Quarry weighbridge (18 m, 60 t)', Math.PI / 2);
        box(over(M.steel), 28.8, 0.1, 4.8, W.x, wy + QUARRY_SCALE_TOP.deck - 0.05, W.z, 'Weighbridge deck', Math.PI / 2);
        quarryScale = { x: W.x, z: W.z, y: wy };
        const sign = typeof makeSignMesh === 'function' ? makeSignMesh('KELO-1 STONE QUARRY', { bg: '#78350f', fg: '#ffffff', width: 7, height: 1.2, posts: 3.8 }) : null;   // (it hung in the air; its posts go 0.2 into the ground)
        if (sign) { sign.position.set(W.x - 10, wy + 4.2, W.z + 10); quarryGroup.add(sign); if (typeof obstacleBox === 'function') signEndsOf(7).forEach(e => addQObs(obstacleBox(W.x - 10 + e, W.z + 9.95, 0.1, 0.1, { quarry: true, part: 'sign post' }))); }
        quarryShowStock();
      }
      if (quarryObs.length) {
        if (typeof addObstacle === 'function') addObstacle(quarryObs);
        else if (typeof worldObstacles !== 'undefined' && Array.isArray(worldObstacles)) worldObstacles.push(...quarryObs);
      }
      scene.add(quarryGroup);
    }
// Stockpile cones grow with the stock (a cone of crushed stone at its natural 35° slope)
function quarryShowStock() {
      const Q = quarryState(), PU = SITE.unitsPerMetre;
      Object.entries(quarryPiles).forEach(([k, m]) => {
        const t = Math.max(0, Q.stock[k] || 0), vol = t / 1.6;                 // m³ (1.6 t a cubic metre)
        const r = Math.max(0.3, Math.cbrt(vol * 3 / (Math.PI * Math.tan(35 * Math.PI / 180))));   // metres
        const h = r * Math.tan(35 * Math.PI / 180);
        m.scale.set(r * PU, Math.max(0.05, h * PU), r * PU);
        m.position.y = getAnalyticalGroundHeight(m.position.x, m.position.z) + h * PU / 2 - 0.05;
        m.visible = t > 1;
      });
    }
if (typeof window !== 'undefined') window.quarryShowStock = quarryShowStock;
// A thin steady haze off the jaw while it runs: out of the hopper's mouth, up a little and away with the wind
const quarryDustOwn = [];   // (each puff's own numbers, new when it starts over at the hopper)
function quarryDustRandom(i) { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }
function quarryDustFrame(t) {
      const D = quarryDust.userData.cloud; if (!D) return;
      if (camera.position.distanceToSquared(quarryDust.position) > 67600) { D.mesh.visible = false; return; }   // (260 units: too far off to be seen)
      if (!D.held(0, 2, 0, 26)) return;
      const w = typeof windShown !== 'undefined' && windShown ? windShown : null, s = w ? (w.s || 0) * 2.2 : 0, wx = w ? Math.cos(w.angle || 0) * s : 0, wz = w ? Math.sin(w.angle || 0) * s : 0;
      for (let i = 0; i < D.n; i++) {
        let P = quarryDustOwn[i]; if (!P) P = quarryDustOwn[i] = { life: 5 + quarryDustRandom(i) * 3, from: quarryDustRandom(i + 40), n: -1, ox: 0, oz: 0, turn: 0 };
        const q = t / P.life + P.from, n = Math.floor(q), k = q - n, a = k * P.life; if (P.n !== n) { P.n = n; P.ox = quarryDustRandom(i + n * 7 + 1) - 0.5; P.oz = quarryDustRandom(i + n * 13 + 2) - 0.5; P.turn = quarryDustRandom(i + n) * 6.28; }
        const ox = P.ox, oz = P.oz;
        D.put(i, ox * 3 + (ox * 0.5 + wx) * a, -0.5 + 0.75 * a - 0.03 * a * a, oz * 2 + (oz * 0.5 + wz) * a, 1.5 + a * 1.1, P.turn + ox * a * 0.4, 0.1 + 0.35 * k, 0.96 + ox * 0.1, 0.5 * Math.min(1, k * 5) * (1 - k));
      }
      D.sent();
    }
function quarryFrame(now) {
      quarryCrushing = quarryCrushRunning();
      if (quarryCrushing) {
        if (!quarryCrusherJaw && typeof qmPlant === 'function' && typeof vehicleMeshes !== 'undefined') {
          const crV = qmPlant('crusher'), vm = crV && crV.qpSet ? vehicleMeshes[crV.id] : null;
          if (vm) { quarryCrusherJaw = vm.userData.jaw || null; quarryCrusherFly = vm.userData.flywheels || null; }
        }
        if (quarryCrusherJaw) quarryCrusherJaw.rotation.z = Math.sin(now * 0.025) * 0.08;
        if (quarryCrusherFly) quarryCrusherFly.rotation.z = now * 0.012;
        if (quarryDust) {
          quarryDust.visible = true;
          quarryDustFrame(now / 1000);
        }
      } else {
        if (quarryCrusherJaw && quarryCrusherJaw.rotation.z !== 0) quarryCrusherJaw.rotation.z = 0;
        if (quarryDust && quarryDust.visible) quarryDust.visible = false;
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(quarryFrame);
function quarryRefresh() {
      siteRefreshValley(quarryGroundBox());
      quarryBuild3D();
    }

// --- Doing the work ---------------------------------------------------------------------------------
let quarryBusy = null;
let quarryJobActive = false;
function quarryConsumeExplosive() {
      const re = GROUND_JOBS.quarrying.materials[0].re;
      if (Array.isArray(state.belongings)) {
        const i = state.belongings.findIndex(b => b && re.test(b.name || ''));
        if (i >= 0) { state.belongings.splice(i, 1); return true; }
      }
      if (Array.isArray(state.toolInventory)) {
        const i = state.toolInventory.findIndex(n => re.test(n || ''));
        if (i >= 0) { state.toolInventory.splice(i, 1); return true; }
      }
      if (Array.isArray(state.toys)) {
        const i = state.toys.findIndex(t => t && re.test(t.name || ''));
        if (i >= 0) { state.toys.splice(i, 1); return true; }
      }
      return false;
    }
function quarryNote(title, emoji, text) {
      const Q = quarryState();
      Q.log.unshift({ at: Date.now(), title });
      state.diaryEntries.unshift({ time: title, location: 'The Stone Quarry', mood: `${emoji} ${title}`.slice(0, 80), vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, ${text}` });
      state.speechBubble = clipSaid(text, 300);
      renderAllUI();
    }
function quarryMachine(re) { return (state.vehicles || []).find(v => re.test(v.name || '')) || null; }
const QUARRY_EXCAVATOR_RE = /excavator|digger/i, QUARRY_TRUCK_RE = /dump truck|haul truck|tipper/i;
// Walk (or drive) to a spot, then do the work there for a while
async function quarryWorkAt(spot, ms, pose, mood, work = null) {
      // (the way there is said as a way, and where it is: "At Okanagan Post Office" stood on the card for the 400 u to the crusher)
      state.currentLocKey = 'custom'; state.customPlaceName = 'the Stone Quarry';
      if (typeof keloStepAt === 'function') keloStepAt(mood.slice(0, 80), 'the quarry', spot);
      if (typeof farmGo === 'function') { if (!(await farmGo(spot, 300000))) return false; }
      else {
        state.targetPos = { x: spot.x, z: spot.z };
        await waitForArrival(300000);
        if (Math.hypot(state.botPos.x - spot.x, state.botPos.z - spot.z) > 1) return false;
      }
      state.microPose = pose || 'working';
      state.moodTitle = mood.slice(0, 80);
      renderAllUI();
      const wait = delay => new Promise(resolve => setTimeout(resolve, delay));
      if (work) await jobPhase(work, mood, ms, wait);
      else await wait(ms);
      state.microPose = 'normal';
      return true;
    }
// What is still missing for the next step (null when he can go on)
function quarryBlocker(t) {
      const key = (QUARRY_PLAN[t.step] || [])[0];
      if (key === 'gear') {
        if (!jobKnown('quarrying')) return { type: 'skill', label: 'knowing how a quarry is run' };
        if (missingForJob('quarrying').length) return { type: 'delivery', label: 'the drill, crusher, screens and explosives' };
        if (!quarryMachine(QUARRY_EXCAVATOR_RE) || !quarryMachine(QUARRY_TRUCK_RE)) return { type: 'machine', label: 'an excavator and a dump truck' };
      }
      return null;
    }
function quarryAskForGear() {
      groundworkReady('quarrying', 'Opening the quarry');
      if (!quarryMachine(QUARRY_EXCAVATOR_RE)) addItemRequest('An excavator', 'vehicle', 'To strip the quarry and load the shot rock into the truck.', 'Opening the quarry');
      if (!quarryMachine(QUARRY_TRUCK_RE)) addItemRequest('A dump truck', 'vehicle', 'To haul the shot rock from the face to the crusher.', 'Opening the quarry');
    }

async function quarryRunPlan(t) {
      if (quarryBusy || !t || agendaClosed(t)) return false;
      if (typeof laIsAway === 'function' && laIsAway()) return false;   // (away in LA: nothing at home runs)
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      const Q = quarryState(), key = QUARRY_PLAN[t.step][0], S = SITE.quarry;
      if (key === 'research') {
        if (!jobKnown('quarrying')) { const r = await researchJob('quarrying', 'Reading Up on Quarrying'); if (!jobKnown('quarrying')) return r === false ? false : 'researching'; }
        agendaStep(t.id, 1, 'I read how a quarry is really run: benches, drilling and blasting, a jaw crusher and screens. Next: the gear.');
        return true;
      }
      if (key === 'gear') {
        const b = quarryBlocker(t);
        if (b) { quarryAskForGear(); agendaWait(t.id, { ...b, test: 'quarryPlanCheck' }); return 'waiting'; }
        agendaStep(t.id, 2, 'Everything is here: the drill, the explosives box, the excavator, the dump truck, the crusher and the screens.');
        return true;
      }
      quarryBusy = t.id; state.isPracticing = true; quarryJobActive = true;
      try {
        if (key === 'survey') {
          if (!(await quarryWorkAt({ x: QUARRY_MOUTH.x - 20, z: QUARRY_MOUTH.z - 26 }, jobMinutesMs(8), 'measuring', 'Surveying the quarry benches'))) return 'stuck';
          Q.stage = Math.max(Q.stage, 1); quarryRefresh();
          quarryNote('Surveyed the quarry', '📐', 'I surveyed the hillside for the quarry and staked the first bench line: 7 m benches, the face running north-west into the rock, the crusher on the yard below.');
          agendaStep(t.id, 3, ''); return true;
        }
        if (key === 'strip') {
          const ex = quarryMachine(QUARRY_EXCAVATOR_RE), spot = { x: QUARRY_MOUTH.x - 14, z: QUARRY_MOUTH.z - 14 };
          if (!ex || (typeof driveVehicle !== 'function' && typeof farmBoard !== 'function')) return 'broken';
          if (typeof driveVehicle === 'function') {
            if (typeof readyToOperate === 'function' && !readyToOperate(ex.name, ex)) return 'broken';
            if ((await driveVehicle(ex, spot, 'Driving the excavator to strip the topsoil')) === false) return 'machine out of reach';
          } else if (ex && typeof farmBoard === 'function') {
            if (!(await quarryFallbackDrive(ex, spot))) return 'stuck';
          }
          await jobPhase(Q, 'stripMs', jobMinutesMs(20), ms => new Promise(r => setTimeout(r, ms)));
          delete Q.stripMs;
          if (ex && typeof driveVehicle !== 'function' && typeof farmUnboard === 'function') await farmUnboard(ex);
          Q.stage = Math.max(Q.stage, 2); quarryRefresh();
          quarryNote('Stripped the topsoil', '🚜', 'With the excavator I stripped the topsoil and the loose rubble off the rock and piled it at the edge of the yard, to put back when the quarry is done.');
          agendaStep(t.id, 4, ''); return true;
        }
        if (key === 'haulroad') {
          if (!(await quarryWorkAt({ x: QUARRY_MOUTH.x + 6, z: QUARRY_MOUTH.z + 10 }, jobMinutesMs(25), 'digging', 'Cutting the haul road'))) return 'stuck';
          Q.stage = Math.max(Q.stage, 3); quarryRefresh();
          quarryNote('Cut the haul road', '🛣️', 'I cut the haul road down into the pit: 10 m wide and never steeper than 8%, so a loaded truck can climb it.');
          agendaStep(t.id, 5, ''); return true;
        }
        if (key === 'setup') {
          // (his crusher and screen machines, js/quarrymachines.js: each hauled on the low-loader and tracked into
          // its place; without them, as before, the plant is set up where it is drawn)
          for (const kind of ['crusher', 'screenplant']) {
            const r = typeof qmSetUp === 'function' ? await qmSetUp(kind) : null;
            if (r === false) return 'machine out of reach';
          }
          if (!(await quarryWorkAt({ x: S.crusher.x + 6, z: S.crusher.z + 6 }, jobMinutesMs(20), 'working', 'Setting up the crusher and screens'))) return 'stuck';
          Q.stage = Math.max(Q.stage, 4); quarryRefresh();
          quarryNote('Crusher and screens set up', '⚙️', 'The jaw crusher, the screen plant and its three stackers are set up on the yard, with the weighbridge and the site office by the gate. Ready to make stone.');
          agendaStep(t.id, 6, ''); return true;
        }
        if (key === 'produce') {
          const r = await quarryShift();
          if (r === true) {
            Q.stage = 5; quarryRefresh();
            agendaDone(t.id, 'My quarry is open: the first blast is crushed and on the stockpiles.');
            return true;
          }
          if (r === 'no explosives') { agendaWait(t.id, { type: 'supply', label: 'a box of blasting explosives (dynamite)', items: [GROUND_JOBS.quarrying.materials[0].re.source] }); return 'waiting'; }
          if (r === 'stuck') { agendaWait(t.id, { type: 'owner', label: 'a clear path to the quarry' }); return 'waiting'; }
          if (r === 'broken') { agendaWait(t.id, { type: 'machine', label: 'the quarry excavator and dump truck to be fuelled and ready' }); return 'waiting'; }
        if (r === 'machine out of reach') { agendaWait(t.id, { type: 'time', label: 'a clear way to the quarry machines (I couldn\'t get to one)', until: Date.now() + worldHoursMs(1 / 6) }); return 'waiting'; }
        if (typeof r === 'string' && r.startsWith('blast refused')) { agendaWait(t.id, { type: 'time', label: `a safe moment to fire the face (${r.slice(15)})`, until: Date.now() + worldHoursMs(0.5) }); return 'waiting'; }
        if (r === 'crushing') { agendaWait(t.id, { type: 'time', label: 'the crusher to work through the load (it runs on its own)', until: quarryState().crush.until }); return 'waiting'; }
          return r;
        }
      } finally { quarryBusy = null; state.isPracticing = false; quarryJobActive = false; }
      return false;
    }

// One production shift: drill, blast, load, haul, crush and screen
async function quarryFallbackDrive(v, spot) {
      if (!(await farmBoard(v))) return false;
      if (await farmGo(spot, 300000)) return true;
      await farmUnboard(v);
      return false;
    }
// The explosives magazine: on the way from where the rock drill is parked to the holes, 50 m and more from the shot (it stood by the office, a detour)
var QUARRY_MAGAZINE = { x: -160, z: -266 };
const QUARRY_DRILL_MIN = 5;   // game minutes for the row of holes (it was 15; Jeremiah: realistic but short)
// Where the shot rock lies and is loaded: thrown forward off the face, down on the yard's floor at the foot of the lowest bench. Loaded up at the face
// itself, once that lay on a bench, the excavator and the dump truck went up and down its sheer 7 m front, where there is no ramp
const QUARRY_NOSE = Math.PI * 3 / 4, QUARRY_TRACKS = 130;   // (facing the hill from the yard; units it still goes on its own tracks, 80 m)
function quarryMuckAt(face) {
      if (typeof getAnalyticalGroundHeight !== 'function') return face;
      // (the face as the bench was cut: in the notch the shot has left it lay further in than when it came down)
      const high = (x, z) => getAnalyticalGroundHeight(x, z) - (typeof earthDeltaAt === 'function' ? earthDeltaAt(x, z) : 0), top = SITE.quarry.floorY + 1, k = Math.SQRT1_2, far = Math.hypot(face.x - QUARRY_MOUTH.x, face.z - QUARRY_MOUTH.z);
      let d = 12;
      while (d < far && high(QUARRY_MOUTH.x - (d + 1.5) * k, QUARRY_MOUTH.z - (d + 1.5) * k) < top) d += 0.5;
      return { x: QUARRY_MOUTH.x - d * k, z: QUARRY_MOUTH.z - d * k };
    }
// Where the excavator and the dump truck wait for the shot, on the open floor east of the plant: the nearest that is far enough from this face.
// (Straight away from the charge was the middle of the crusher's yard: the truck never got there, and there was no second shift)
const QUARRY_WAIT = { excavator: [[-166, -236], [-146, -212]], truck: [[-160, -222], [-146, -227]] };
function quarryWaitSpot(v, face) {
      const p = (QUARRY_WAIT[v.kind] || []).find(q => Math.hypot(q[0] - face.x, q[1] - face.z) > BLAST_MACHINE_DIST + 3);
      return p ? { x: p[0], z: p[1] } : null;
    }
// The excavator to the rock, nose to it: its cab stands straight over its tracks as he climbs in and out then. It turns 8 u out, where its boom has room to
// come round, and goes in straight. A short way it goes on its own tracks, back from where it waited for the shot; a long one on the low-loader
async function quarryBringExcavator(ex, spot) {
      const say = 'Driving the excavator to load the shot rock', out = { x: spot.x + 8 * Math.SQRT1_2, z: spot.z + 8 * Math.SQRT1_2 }, off = () => Math.abs(Math.atan2(Math.sin((ex.rotY || 0) - QUARRY_NOSE), Math.cos((ex.rotY || 0) - QUARRY_NOSE)));
      if (Math.hypot(ex.x - spot.x, ex.z - spot.z) < 1.5 && off() < 0.2) return true;
      const own = Math.hypot(ex.x - spot.x, ex.z - spot.z) < QUARRY_TRACKS;
      const there = await driveVehicle(ex, out, say, own ? { rotY: QUARRY_NOSE, ownPower: true, stayIn: true } : { rotY: QUARRY_NOSE });
      if (there === false && !own) return false;
      return driveVehicle(ex, spot, say, { rotY: QUARRY_NOSE, ownPower: true, seated: state.riding === ex.id });
    }
// Work done from a machine's seat where it stands: he walks to it, climbs in, works, and climbs out again. false when he can't get to it
async function quarryInSeat(v, work, title = 'Loading the dump truck with shot rock') {
      if (typeof vehClimbIn !== 'function' || typeof boardingSpot !== 'function') return work();
      if (state.riding !== v.id) {
        state.moodTitle = `Walking back to the ${typeof plainItem === 'function' ? plainItem(v.name) : 'machine'}`; renderAllUI();
        if (!(await farmGo(boardingSpot(v), 60000)) || (typeof keloAtVehicle === 'function' && !keloAtVehicle(v))) return false;
        const type = vehicleTypeFor(v.name);
        state.riding = v.id; state.ridingMode = 'land'; state.ridingSpeed = type ? type.speed : 1;
        state.botRotY = (v.rotY || 0) + Math.PI / 2;
        await vehClimbIn(v);
        state.targetPos = { ...state.botPos };
      }
      state.moodTitle = title; renderAllUI();
      // (its arm or box comes to rest before he gets out)
      try { const r = await work(); if (typeof blastWait === 'function') await blastWait(1300); return r; } finally { if (state.riding === v.id) await farmUnboard(v); }
    }
async function quarryShift() {
      const Q = quarryState(), S = SITE.quarry;
      // (a load on the crusher's feed: he starts the plant or shuts it down, whatever else the shift had)
      if (Q.crush && typeof Q.crush === 'object') return quarryCrushResume(Q);
      const work = Q.shiftWork || (Q.shiftWork = {});
      const face = quarryShotFace(Q);
      if (!work.blasted) {
        if (!hasItem(GROUND_JOBS.quarrying.materials[0].re)) { addItemRequest('A box of blasting explosives (dynamite)', 'material', 'To fire the next face at the quarry. It stays locked in the explosives box until the shot.', 'The quarry'); return 'no explosives'; }
        // (his leather gloves by the crusher, on the way to the face; back there as he starts it, js/leathergloves.js)
        if (typeof gloveAtPlace === 'function') await gloveAtPlace('quarry', true);
        // 1. drill a row of holes behind the face
        // (with the crawler drill, fetched and put back: js/quarrydrill.js)
        if (!(typeof quarryDrillRow === 'function' ? await quarryDrillRow(Q, work) : await quarryWorkAt({ x: face.x - 3, z: face.z - 3 }, jobMinutesMs(QUARRY_DRILL_MIN), 'digging', 'Drilling the blast holes', work))) return 'stuck';
        // 2. charge them and fire from well back (blastRock, js/blasting.js: consuming 1 explosives unit). When
        // blastRock will not fire (no safe firing point, a machine it could not move, someone near, the face out
        // of reach, not far enough back) there is no blast at all: the shift waits and says why.
        if (typeof blastRock === 'function') {
          if (!(await quarryWorkAt({ x: QUARRY_MAGAZINE.x - 1, z: QUARRY_MAGAZINE.z + 2.4 }, jobMinutesMs(0.3), 'normal', 'Fetching explosives from the magazine', work))) return 'stuck';
          // (the holes and the charge are spent as it goes off, and the rock comes down with it: broken off after that, the shift goes on with the loading)
          const fired = () => { quarryHolesGone(); Q.notch = 1; quarryConsumeExplosive(); work.blasted = true; savePersistentBrainState(); };
          const holes = Array.isArray(Q.holes) && Q.holes.length && typeof quarryCharge === 'function';
          const res = await blastRock(face, { r: 4.5, forQuarry: true, level: S.floorY, waitAt: v => quarryWaitSpot(v, face), ...(holes ? { charge: quarryCharge, setAt: { x: Q.holes[Q.holes.length - 1].x, z: Q.holes[Q.holes.length - 1].z }, onFire: fired, shot: { row: Q.holes.filter(Boolean).map(h => ({ x: h.x, z: h.z })), out: { x: QUARRY_MOUTH.x - face.x, z: QUARRY_MOUTH.z - face.z }, foot: S.floorY, edge: quarryRowEdge(Q) }, back: { x: quarryMuckAt(face).x + 6, z: quarryMuckAt(face).z + 6 } } : {}) });
          if (!(res && res.ok)) {
            const why = String((res && res.why) || 'it was not safe to fire').slice(0, 80);
            // (a diary line only: the quarry's log is the record of shifts done)
            // (once per world day per reason: a face refused shift after shift is not a new diary page each time)
            const dayKey = (typeof worldNow === 'function' ? worldNow().day : 0) + '|' + why;
            if (Array.isArray(state.diaryEntries) && quarryNoBlastDiaryKey !== dayKey && (quarryNoBlastDiaryKey = dayKey)) state.diaryEntries.unshift({ time: 'No blast today', location: 'The Stone Quarry', mood: '🧨 No blast today', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, I didn't fire the quarry face: ${why}. The explosives stay locked in the box until it is safe.` });
            return 'blast refused: ' + why;
          }
          if (!work.blasted) { quarryConsumeExplosive(); work.blasted = true; savePersistentBrainState(); }
        } else {
          if (!(await quarryWorkAt({ x: face.x - 2, z: face.z - 2 }, jobMinutesMs(5), 'crouching', 'Charging the holes', work))) return 'stuck';
          if (!(await quarryWorkAt({ x: S.office.x, z: S.office.z + 6 }, jobMinutesMs(2), 'normal', 'Clearing the quarry for the blast', work))) return 'stuck';
          state.speechBubble = 'Fire in the hole! Three... two... one...';
          renderAllUI();
          quarryConsumeExplosive(); work.blasted = true; savePersistentBrainState();
          quarryBlastFx(face);
          await new Promise(r => setTimeout(r, 4000));
        }
      }
      // 3. load the shot rock with the excavator, 4. haul it to the crusher in the dump truck
      const ex = quarryMachine(QUARRY_EXCAVATOR_RE), tr = quarryMachine(QUARRY_TRUCK_RE);
      const muck = quarryMuckAt(face), faceSpot = { x: muck.x + 6, z: muck.z + 6 }, loadSpot = { x: muck.x + 10, z: muck.z + 7 }, rampFoot = typeof quarryRamp === 'function' ? quarryRamp(Q) : null, crushSpot = rampFoot ? { x: rampFoot.yard, z: rampFoot.z } : { x: S.crusher.x - 8, z: S.crusher.z };
      if (!work.delivered) {
        if (!tr || (!ex && !work.loaded) || (typeof driveVehicle !== 'function' && typeof farmBoard !== 'function')) return 'broken';
        if (!work.loaded) {
          if (typeof driveVehicle === 'function') {
            if (typeof readyToOperate === 'function' && !readyToOperate(ex.name, ex)) return 'broken';
            if ((await quarryBringExcavator(ex, faceSpot)) === false) return 'machine out of reach';
          } else if (ex && typeof farmBoard === 'function') {
            if (!(await quarryFallbackDrive(ex, faceSpot))) return 'stuck';
          }
          if (typeof driveVehicle === 'function') {
            if (typeof readyToOperate === 'function' && !readyToOperate(tr.name, tr)) return 'broken';
            // (its arm out of the way first, from its seat, then the truck side on to it: it had driven up under the arm, cab first. Nose to the
            // rock it is out of the way already)
            if (typeof excavatorReady === 'function' && Math.abs(Math.atan2(Math.sin((ex.rotY || 0) - QUARRY_NOSE), Math.cos((ex.rotY || 0) - QUARRY_NOSE))) > 0.35) await quarryInSeat(ex, () => excavatorReady(ex, muck));
            let there = false;
            for (const q of typeof excavatorLoadSpots === 'function' ? excavatorLoadSpots(ex, tr, loadSpot, crushSpot) : []) if ((there = (await driveVehicle(tr, q, 'Bringing the dump truck to the face', { rotY: q.rotY, oneOf: true })) !== false)) break;
            if (!there && (await driveVehicle(tr, loadSpot, 'Bringing the dump truck to the face')) === false) return 'machine out of reach';
          } else if (tr && typeof farmBoard === 'function') {
            if (!(await quarryFallbackDrive(tr, loadSpot))) return 'stuck';
            await farmUnboard(tr);
          }
          if (ex) {
            const exMesh = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[ex.id] : null;
            if (exMesh && exMesh.userData.house && typeof excavatorCycle === 'function') {
              const tm = typeof vehicleMeshes !== 'undefined' && tr ? vehicleMeshes[tr.id] : null;
              // (from its seat: he had stood beside the truck while it dug and swung by itself)
              const dug = await quarryInSeat(ex, async () => {
                for (let i = work.buckets || 0; i < 3; i++) {
                  const got = await excavatorCycle(ex, muck, tr ? { x: tm ? tm.position.x : tr.x, z: tm ? tm.position.z : tr.z, truck: tr, rock: true } : { ...faceSpot, rock: true }, 0.5, true);
                  if (got === null) return false;   // (its arm did not get there)
                  work.buckets = i + 1;
                  if (tr) { tr.load = (tr.load || 0) + 1; tr.rock = true; if (typeof renderVehicles3D === 'function') renderVehicles3D(); }
                }
                await excavatorReady(ex, muck);   // (off the truck again, it drives out from under it)
                return true;
              });
              if (!dug) return 'machine out of reach';
            } else {
              await jobPhase(work, 'load', jobMinutesMs(3), ms => new Promise(r => setTimeout(r, ms)));
              if (tr) { tr.load = (tr.load || 0) + 3; tr.rock = true; if (typeof renderVehicles3D === 'function') renderVehicles3D(); }
            }
            if (typeof driveVehicle !== 'function' && typeof farmUnboard === 'function') await farmUnboard(ex);
          }
          work.loaded = true;
          work.truck = tr.id;
          savePersistentBrainState();
        }
        if (tr.id !== work.truck || !(tr.load > 0)) return 'broken';
        if (tr && typeof driveVehicle === 'function') {
          if (typeof readyToOperate === 'function' && !readyToOperate(tr.name, tr)) return 'broken';
          // (straight ahead first, out from beside the excavator: turning where it had been loaded, the truck met it and gave up)
          const say = 'Hauling the shot rock to the crusher', QUARRY_PULL_OUT = 10, a = tr.rotY || 0, m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[tr.id], beside = ex && Math.hypot(ex.x - tr.x, ex.z - tr.z) < QUARRY_PULL_OUT;
          const out = beside && m ? await driveVehicle(tr, { x: tr.x + Math.cos(a) * QUARRY_PULL_OUT, z: tr.z - Math.sin(a) * QUARRY_PULL_OUT }, say, { rotY: a, stayIn: true, lineUp: QUARRY_PULL_OUT }) : false;
          // (up the ramp and straight into the hopper, js/quarryramp.js. Never nose first: that tipped it away from the crusher, into the yard)
          if (!(await quarryTipIntoHopper(tr, out === false ? {} : { seated: true }, say, work))) return 'machine out of reach';
        } else if (tr && typeof farmBoard === 'function') {
          if (!(await quarryFallbackDrive(tr, crushSpot))) return 'stuck';
          if (typeof truckTip === 'function') await truckTip(tr, 2.4, { noPile: true });
          else await new Promise(r => setTimeout(r, 3000));
          tr.load = 0;
          if (typeof renderVehicles3D === 'function') renderVehicles3D();
          await farmUnboard(tr);
        }
        work.delivered = true;
        savePersistentBrainState();
      }
      // 5. crush and screen it: the load is on the crusher's feed now (kept in the save, so a reload or a stuck
      // walk does not lose it); he starts the plant, leaves it running and comes back when it is through
      if (!Q.crush) Q.crush = { tipped: Date.now(), until: 0 };
      return quarryCrushStart(Q);
    }
// The crusher and screens are a plant that runs on its own: a shift's load takes QUARRY_CRUSH_GAME_H of game
// time: 20 game minutes (the job-times key for it is JOB_TIMES 'quarry.crush'; js/jobtimes.js is on another
// branch and gets that key there). He walks over and starts it, leaves it
// running (the shift waits on the clock, he is free) and walks back to shut it down when the load is through.
const QUARRY_CRUSH_GAME_H = 20 / 60;
function quarryCrushRunning() {
      const c = state.quarry && state.quarry.crush;
      return !!(c && c.until && Date.now() < c.until);
    }
async function quarryCrushStart(Q) {
      const S = SITE.quarry;
      if (!(await quarryWorkAt({ x: S.crusher.x + 4, z: S.crusher.z + 6 }, 3000, 'working', 'Starting the crusher and screens'))) return 'stuck';
      if (typeof gloveAtPlace === 'function') await gloveAtPlace('quarry', false);
      Q.crush.until = Date.now() + worldHoursMs(QUARRY_CRUSH_GAME_H);
      state.speechBubble = 'The crusher is running. I\'ll leave it to work through the load and come back.';
      savePersistentBrainState();
      renderAllUI();
      return 'crushing';
    }
// The next turn of a shift whose load is already at the crusher
async function quarryCrushResume(Q) {
      if (!Q.crush.until) return quarryCrushStart(Q);
      if (Date.now() < Q.crush.until) return 'crushing';
      const S = SITE.quarry;
      if (!(await quarryWorkAt({ x: S.crusher.x + 4, z: S.crusher.z + 6 }, 3000, 'working', 'Shutting down the crusher'))) return 'stuck';
      Q.crush = null;
      const made = {};
      Object.entries(QUARRY_SPLIT).forEach(([k, f]) => { made[k] = Math.round(QUARRY_SHIFT_T * f); Q.stock[k] += made[k]; });
      delete Q.shiftWork;
      Q.shifts++; Q.face++;
      if (Q.face % QUARRY_SHIFTS_PER_BENCH === 0) Q.benches++;
      const toPlants = quarrySupplyPlants();
      const sold = quarrySell();
      quarryRefresh();
      quarryNote(`Quarry shift ${Q.shifts}`, '🪨', `I drilled and fired the face, loaded the shot rock with the excavator and hauled it to the crusher: ${made.aggregate} t of 20 mm aggregate, ${made.gravel} t of gravel and ${made.fines} t of fines.${toPlants ? ` ${toPlants} t went to my own plants.` : ''}${sold.t ? ` I sold ${sold.t} t over the weighbridge for $${sold.cash.toLocaleString()}.` : ''}`);
      savePersistentBrainState();
      return true;
    }
// Dust and a thump at the face
function quarryBlastFx(p) {
      if (typeof scene === 'undefined' || !scene) return;
      const y = getAnalyticalGroundHeight(p.x, p.z), g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xb8ab94, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false });
      for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 3, 10, 8), mat); m.position.set((Math.random() - 0.5) * 16, Math.random() * 6, (Math.random() - 0.5) * 10); g.add(m); }
      g.position.set(p.x, y + 2, p.z);
      scene.add(g);
      const ran = keloClock();
      const step = () => {
        const k = ran() / 9000;
        if (k >= 1) { scene.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); mat.dispose(); return; }
        g.scale.setScalar(1 + k * 2.4); g.position.y = y + 2 + k * 10; mat.opacity = 0.75 * (1 - k);
        requestAnimationFrame(step);
      };
      step();
    }
// His own plants take what they need first (up to each bin's capacity)
function quarrySupplyPlants() {
      if (typeof ensureAggregatePlantState !== 'function' || typeof plantFeed !== 'function') return 0;
      const Q = quarryState(), { bp, ap } = ensureAggregatePlantState();
      let total = 0;
      const give = (stock, key, from) => { const f = plantFeed(key); if (!f) return; const want = Math.max(0, f.cap - (stock[key] || 0)), t = Math.min(want, Q.stock[from]); if (t <= 0) return; stock[key] = (stock[key] || 0) + t; Q.stock[from] -= t; total += t; };
      give(bp.stock, 'stone', 'aggregate'); give(bp.stock, 'sand', 'fines'); give(ap.stock, 'coarse', 'aggregate'); give(ap.stock, 'fine', 'fines');
      Q.toPlants += total;
      return Math.round(total);
    }
// The rest over the weighbridge to buyers, keeping 200 t of each on the piles
function quarrySell() {
      const Q = quarryState();
      let t = 0, cash = 0;
      Object.keys(Q.stock).forEach(k => { const s = Math.max(0, Q.stock[k] - 200); if (!s) return; Q.stock[k] -= s; t += s; cash += s * QUARRY_PRICE[k]; });
      Q.sold += t; Q.earnings += cash;
      return { t: Math.round(t), cash: Math.round(cash) };
    }

// Once open, a shift whenever stock runs low (or every couple of days)
function quarryShiftCheck() {
      const Q = quarryState();
      if (Q.stage < 5 || agendaGet('quarry:shift') || (typeof laIsAway === 'function' && laIsAway())) return;
      const low = Object.values(Q.stock).some(v => v < 150);
      const last = Q.log.length ? Q.log[0].at : 0;
      if (!low && Date.now() - last < 2 * 86400000) return;
      agendaAdd({ ref: 'quarry:shift', kind: 'quarryshift', title: `Quarry shift ${Q.shifts + 1}`, emoji: '🪨', priority: 2, why: 'The stockpiles are getting low', steps: QUARRY_SHIFT_STEPS.map(s => s[1]), data: {}, quiet: true });
    }
async function quarryRunShift(t) {
      if (typeof laIsAway === 'function' && laIsAway()) return false;
      if (quarryBusy || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      quarryBusy = t.id; state.isPracticing = true; quarryJobActive = true;
      state.currentLocKey = 'custom'; state.customPlaceName = 'the Stone Quarry';   // (the card said NetNode, where he had been before, all through the shift)
      try {
        const r = await quarryShift();
        if (r === true) { agendaDone(t.id, 'Shift done: the piles are full again.'); return true; }
        if (r === 'no explosives') { agendaWait(t.id, { type: 'supply', label: 'a box of blasting explosives (dynamite)', items: [GROUND_JOBS.quarrying.materials[0].re.source] }); return 'waiting'; }
        if (r === 'stuck') { agendaWait(t.id, { type: 'owner', label: 'a clear path to the quarry' }); return 'waiting'; }
        if (r === 'broken') { agendaWait(t.id, { type: 'machine', label: 'the quarry excavator and dump truck to be fuelled and ready' }); return 'waiting'; }
        if (r === 'machine out of reach') { agendaWait(t.id, { type: 'time', label: 'a clear way to the quarry machines (I couldn\'t get to one)', until: Date.now() + worldHoursMs(1 / 6) }); return 'waiting'; }
        if (typeof r === 'string' && r.startsWith('blast refused')) { agendaWait(t.id, { type: 'time', label: `a safe moment to fire the face (${r.slice(15)})`, until: Date.now() + worldHoursMs(0.5) }); return 'waiting'; }
        if (r === 'crushing') { agendaWait(t.id, { type: 'time', label: 'the crusher to work through the load (it runs on its own)', until: quarryState().crush.until }); return 'waiting'; }
        return r;
      } finally { quarryBusy = null; state.isPracticing = false; quarryJobActive = false; }
    }

// --- Starting it, the agenda and his long goals --------------------------------------------------------
const QUARRY_GOAL = { id: 'quarry', title: 'Open a stone quarry', emoji: '🪨', why: 'My plants need stone and sand, and the hills past the balloon field are solid rock. I want to quarry my own.' };
function quarryStartGoal(why = '') {
      const Q = quarryState();
      if (agendaGet('quarry:main')) return agendaGet('quarry:main');
      if (Q.stage >= 5) return null;
      Q.startedAt = Q.startedAt || Date.now();
      const t = agendaAdd({ ref: 'quarry:main', kind: 'quarry', title: QUARRY_GOAL.title, emoji: QUARRY_GOAL.emoji, priority: 3, why: why || QUARRY_GOAL.why, steps: QUARRY_PLAN.map(s => s[1]), step: Math.min(QUARRY_PLAN.length - 1, quarryPlanStepFromStage(Q)), data: {} });
      return t;
    }
function quarryPlanStepFromStage(Q) { return Q.stage >= 4 ? 6 : Q.stage >= 3 ? 5 : Q.stage >= 2 ? 4 : Q.stage >= 1 ? 3 : 0; }
function quarryPlanStepNow() {
      const t = agendaGet('quarry:main') || agendaState().tasks.find(x => x.ref === 'quarry:main');
      if (!t) return quarryState().stage >= 5 ? QUARRY_PLAN.length : -1;
      return t.status === 'done' ? QUARRY_PLAN.length : (t.step || 0);
    }
window.quarryPlanCheck = t => !quarryBlocker(t);
agendaRegisterKind('quarry', { label: 'quarry', check: t => { const b = quarryBlocker(t); return b ? { waitingFor: b } : true; }, resume: t => quarryRunPlan(t) });
agendaRegisterKind('quarryshift', { label: 'quarry shift', resume: t => quarryRunShift(t) });
function quarryRegisterGoal() {
      if (typeof registerGoalTemplate !== 'function' || typeof registerGoalAction !== 'function' || quarryRegisterGoal.done) return;
      quarryRegisterGoal.done = true;
      registerGoalAction('quarryplan', {
        key: () => 'quarry',
        label: task => task.label || 'work on the quarry',
        done: task => quarryPlanStepNow() >= task.upto,
        run: async task => {
          if (!agendaGet('quarry:main') && quarryPlanStepNow() < 0) quarryStartGoal('One of my long goals');
          const t = agendaGet('quarry:main');
          if (t && t.status !== 'waiting') await quarryRunPlan(t);
          return quarryPlanStepNow() >= task.upto;
        }
      });
      registerGoalTemplate('quarry', {
        title: QUARRY_GOAL.title, emoji: QUARRY_GOAL.emoji, base: 0.5, repeatAfterDays: 365,
        keywords: /\b(quarr(y|ies|ying)|crusher|crushed stone|aggregate|gravel pit|blast(ing)?|bench(es)?|stockpiles?)\b/i,
        params: () => (quarryPlanStepNow() >= QUARRY_PLAN.length ? null : {}),
        why: () => QUARRY_GOAL.why,
        stages: () => [['Learn and gear up', 2], ['Develop the site', 6], ['First production', QUARRY_PLAN.length]].map(([name, upto]) => ({ name, tasks: [{ do: 'quarryplan', upto, label: name.toLowerCase() }] }))
      });
    }
window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
      try { quarryState(); quarryRegisterGoal(); if (quarryState().stage >= 2) siteRefreshValley(quarryGroundBox()); quarryBuild3D(); } catch (e) { console.warn('quarry', e); }
      const quarryShiftTick = () => { try { quarryShiftCheck(); } catch (e) {} };
      if (typeof perfEvery === 'function') perfEvery(60000, quarryShiftTick); else setInterval(quarryShiftTick, 60000);
    }, 1200));

// For the AI and the Brain tab
function quarrySummaryForAI() {
      const Q = quarryState();
      if (Q.stage === 0 && !agendaGet('quarry:main')) return 'no quarry yet (the north-west foothills are solid rock: you could open a stone quarry there for your plants)';
      return `quarry ${QUARRY_STAGES[Math.min(5, Q.stage)]}, ${Q.benches} bench(es), ${Q.shifts} shift(s); stockpiles ${Math.round(Q.stock.aggregate)} t aggregate, ${Math.round(Q.stock.gravel)} t gravel, ${Math.round(Q.stock.fines)} t fines; ${Math.round(Q.sold)} t sold for $${Math.round(Q.earnings).toLocaleString()}`;
    }
if (typeof agendaSummaryForAI === 'function') {
  const quarryOrigAgendaSummary = agendaSummaryForAI;
  agendaSummaryForAI = function () { const s = quarryOrigAgendaSummary(); return `${s}${s ? '\n' : ''}YOUR QUARRY: ${quarrySummaryForAI()}`; };
}
