// Kelo-bot-1 — js/wildlife.js
// Loaded after wishfeatures.js. The "wildlife" feature: small flocks of real Okanagan songbirds that
// fly together, perch on the valley trees and land to feed on the meadow, a few mule deer that graze
// and bed down on the open West Meadow and the north meadow, red-tailed hawks that soar in thermals by
// day, and (in summer) fireflies by the lake. He can study them: walk out, creep up quietly, crouch at
// a real distance, watch and take notes (facts from Wikipedia when the NetNode lookup is there, a
// built-in fact otherwise).
//
// Real sizes at 1.6 units = 1 m. Sizes and behaviour figures below are stated with where they come
// from; figures marked "(recall)" are from general field-guide knowledge and were not checked against
// a source while writing this.
// The animals keep to open ground outside the town, the Workshop campus, the yards, the plants, the
// quarry, the roads and the reserved sites; they never teleport, and they are drawn whenever they are
// big enough on screen to be seen (no pop-in at a fixed distance).

const WILD_UPM = 1.6; // units per metre
// Songbirds: length and wingspan in metres, cruising speed (m/s), wingbeat (Hz), flight style, and whether
// they stay in the Okanagan through the winter. Lengths and spans: Cornell Lab "All About Birds" ranges
// (recall), the middle of each range used. Speeds and wingbeats are typical small-passerine figures (recall).
const WILD_BIRD_SPECIES = [
  { name: 'American robin', wiki: 'American robin', back: 0x5d5752, belly: 0xd8662a, head: 0x2a2523, beak: 0xe3b23c,
    lengthM: 0.25, spanM: 0.36, cruise: 9, flapHz: 12, style: 'flapglide', winter: 'few', // 20-28 cm long, 31-40 cm span
    fact: 'The American robin is a thrush, not a true robin: settlers named it after the orange-breasted European robin. It hunts earthworms by sight, tilting its head to look at the ground, and it is one of the first birds to sing at dawn.' },
  { name: 'Black-capped chickadee', wiki: 'Black-capped chickadee', back: 0x8e9295, belly: 0xefe8da, head: 0x151515, cheek: 0xffffff, beak: 0x2a2a2a,
    lengthM: 0.135, spanM: 0.19, cruise: 6, flapHz: 25, style: 'bound', winter: 'yes', // 12-15 cm long, 16-21 cm span
    fact: 'The black-capped chickadee is named for its "chick-a-dee-dee-dee" call, and it adds more "dee" notes when the danger is bigger. It hides seeds in thousands of places and remembers where they are.' },
  { name: "Steller's jay", wiki: "Steller's jay", back: 0x1f4f9e, belly: 0x2f63b8, head: 0x1b1c26, beak: 0x111111, crest: true,
    lengthM: 0.32, spanM: 0.46, cruise: 8, flapHz: 8, style: 'flapglide', winter: 'yes', // 30-34 cm long, 43-48 cm span
    fact: "Steller's jay is the crested blue jay of western mountain forests. It can imitate the scream of a red-tailed hawk, and it is named after Georg Steller, the naturalist who first described it in Alaska in 1741." },
  { name: 'Western meadowlark', wiki: 'Western meadowlark', back: 0x8a6b40, belly: 0xf1c418, head: 0x6a5434, beak: 0x9b9384, bib: true,
    lengthM: 0.22, spanM: 0.40, cruise: 10, flapHz: 12, style: 'flapglide', winter: 'no', // 16-26 cm long, about 41 cm span
    fact: 'The western meadowlark is not a lark at all but a member of the blackbird family. It has a bright yellow breast with a black V, and its flute-like song carries a long way over open grassland.' }
];
// The bird model as built (before scaling): beak tip to tail tip, wing pivot offset and wing reach (units)
const WILD_BIRD_MODEL = { length: 0.529, pivot: 0.068, reach: 0.385, eye: 0.2 };
const WILD_DEER_INFO = { name: 'mule deer', wiki: 'Mule deer',
  fact: 'Mule deer are named for their big, mule-like ears, which turn separately to catch sounds. When startled they bound away with all four hooves leaving the ground at once, a gait called stotting. Only the bucks grow antlers, and they shed and regrow them every year.' };
// Mule deer (recall): shoulder about 0.8-1.05 m (the model's buck stands 1.0 m at the withers, 1.36 m nose
// to rump), walk 1-1.5 m/s, trot about 3.5 m/s, stotting bounds of a few metres at up to about 2 a second.
// Flight distances from people on foot: tens of metres (alert sooner, flee later); less when he creeps.
const WILD_DEER = {
  walk: 1.2 * WILD_UPM, trot: 3.5 * WILD_UPM, stot: 9 * WILD_UPM,
  walkStride: 1.3, trotStride: 2.2, stotHz: 1.8, stotLift: 0.55 * WILD_UPM,
  alert: 50 * WILD_UPM, flee: 25 * WILD_UPM, fleeFast: 60 * WILD_UPM, quietFlee: 12 * WILD_UPM,
  run: [80 * WILD_UPM, 150 * WILD_UPM], gap: 1.6 * WILD_UPM, studyStop: 20 * WILD_UPM
};
// Songbirds flush when someone comes within a few metres (closer when he creeps); a dog sets them off sooner
// Moving faster than this (units/s, about a running pace) counts as rushing at them
const WILD_FAST = 4.5;
const WILD_BIRD_FLUSH = 7 * WILD_UPM, WILD_BIRD_FLUSH_QUIET = 3.5 * WILD_UPM, WILD_BIRD_STUDY = 5 * WILD_UPM;

// Where deer live: the open West Meadow between the town and the west forest (outside the balloon field and
// the roads), and the north meadow between the town and the north yard. Every spot is still checked.
const WILD_DEER_RANGES = [
  // (kept 25 m+ clear of the town, so a deer isn't put to flight every time Kelo-1 is at home)
  { minX: -230, maxX: -60, minZ: -250, maxZ: 3, label: 'the West Meadow' },   // about 106 m x 158 m
  { minX: -60, maxX: 14, minZ: -100, maxZ: -60, label: 'the north meadow' }   // about 46 m x 25 m
];
// Where the songbirds fly and feed: west of the town, over the meadow and its trees (never over buildings)
const WILD_BIRD_SKY = { minX: -120, maxX: -30, minZ: -70, maxZ: 5 };
// Built-up boxes nothing wild crosses (town, campus, north yard), and their padding
const WILD_BUILT_PAD = 6;

let wildlifeGroup = null;
let wildBirdFlocks = [];
let wildDeerHerd = [];
let wildHawks = [];
let wildFireflies = null;
let wildLastT = null;
const wildKeloPrev = { x: 0, z: 0, set: false };
let wildKeloSpeed = 0;
let wildQuiet = false;      // he is creeping up to study them: they let him come closer
let wildStudyFace = null;   // the heading he keeps while crouched and watching
let wildVertexMat = null;
let wildPxPerUnit = 600;    // screen pixels per unit at 1 unit away (from the camera's field of view)
let wildEnvAt = -1e9;       // when wildEnv was last worked out (seconds)
const wildEnv = { hour: 12, season: 'Summer', dayOfYear: 180, night: false, dark: 0, rain: false, low: false };
const wildSeenDay = {};     // species id -> world day it was last written in the field guide
const wildTmpV = new THREE.Vector3();
const wildTmpV2 = new THREE.Vector3();
const wildSpotOut = { x: 0, z: 0 };
const WILD_SIDES = [1, -1];
const wildFrustum = new THREE.Frustum();
const wildProjM = new THREE.Matrix4();

// --- Geometry: many small parts merged into one mesh with vertex colours (few draw calls) ----
function wildMerge(parts) {
      const pos = [], nrm = [], col = [], uv = [];
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
      const p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
      for (const p of parts) {
        const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
        e.set(...(p.rot || [0, 0, 0]));
        q.setFromEuler(e);
        m.compose(p3.set(...(p.pos || [0, 0, 0])), q, s3.set(...(p.scale || [1, 1, 1])));
        g.applyMatrix4(m);
        g.computeVertexNormals();
        const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
        c.set(p.color);
        for (let i = 0; i < pa.count; i++) {
          pos.push(pa.getX(i), pa.getY(i), pa.getZ(i));
          nrm.push(na.getX(i), na.getY(i), na.getZ(i));
          col.push(c.r, c.g, c.b);
          uv.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0);
        }
        g.dispose();
        p.geo.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return out;
    }

// One shared material for every animal: vertex colours with the home world's fur/feather finish
function wildMaterial() {
      if (wildVertexMat) return wildVertexMat;
      wildVertexMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, side: THREE.DoubleSide });
      if (typeof finishMaterial === 'function') finishMaterial(wildVertexMat, 'fur');
      return wildVertexMat;
    }

function wildMesh(parts, shadow = true) {
      const mesh = new THREE.Mesh(wildMerge(parts), wildMaterial());
      mesh.castShadow = shadow && !wildLow();
      return mesh;
    }

function wildLow() {
      return typeof graphicsLevel === 'string' && graphicsLevel === 'fast';
    }

// --- Time of day, season and weather (worked out once a second, not every frame) ---------------
function wildUpdateEnv(t) {
      if (t - wildEnvAt < 1) return wildEnv;
      wildEnvAt = t;
      const w = typeof worldNow === 'function' ? worldNow() : null;
      if (w) { wildEnv.hour = w.hour; wildEnv.season = w.season; wildEnv.dayOfYear = w.dayOfYear; wildEnv.night = w.isNight; wildEnv.day = w.day; }
      wildEnv.dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      wildEnv.night = wildEnv.night || wildEnv.dark > 0.55;
      wildEnv.rain = typeof isRaining === 'function' ? Boolean(isRaining()) : false;
      wildEnv.low = wildLow();
      return wildEnv;
    }

// Which songbirds are in the valley this time of year: chickadees and Steller's jays stay all year, a few
// robins overwinter, meadowlarks are here from March to October (recall: Okanagan field guides)
function wildBirdsInSeason(dayOfYear) {
      const winter = dayOfYear < 70 || dayOfYear > 305;
      return WILD_BIRD_SPECIES.filter(sp => !winter || sp.winter === 'yes' || (sp.winter === 'few' && (dayOfYear < 40 || dayOfYear > 330)));
    }

// Flock size by season (recall): pairs and family groups in the nesting season, bigger flocks in autumn and winter
function wildFlockSize(dayOfYear) {
      if (dayOfYear >= 120 && dayOfYear < 200) return 3;
      if (dayOfYear >= 200 && dayOfYear < 260) return 5;
      return 6;
    }

// Mule deer bucks (recall): antlers shed January to March, regrow in velvet from April, hard by September
function wildAntlerStage(dayOfYear) {
      if (dayOfYear <= 80) return { show: false, grow: 0, velvet: false };
      if (dayOfYear < 240) return { show: true, grow: Math.min(1, 0.15 + (dayOfYear - 80) / 140), velvet: true };
      return { show: true, grow: 1, velvet: false };
    }

// Fireflies: only on warm summer nights without rain. (Whether glowing fireflies live by Okanagan Lake was
// not checked; they are kept to midsummer, when any would fly.)
function wildFirefliesOut(env) {
      return env.dayOfYear >= 165 && env.dayOfYear <= 235 && !env.rain && env.dark > 0.35;
    }

// --- Where animals may be -----------------------------------------------------------------------
function wildInBuilt(x, z, pad) {
      const T = TOWN, S = typeof SITE !== 'undefined' ? SITE : null;
      if (x > T.minX - pad && x < T.maxX + pad && z > T.minZ - pad && z < T.maxZ + pad) return true;
      if (!S) return false;
      if (siteInBox(S.campus, x, z, pad) || siteInBox(S.northYard, x, z, pad) || siteInBox(S.plants, x, z, pad) || siteInBox(S.quarry, x, z, pad)) return true;
      return false;
    }

function wildSpotOk(x, z, pad = 0.9) {
      if (z > 7.0) return false; // the beach and the lake
      if (typeof waterDepthAt === 'function' && waterDepthAt({ x, z }) > -0.12) return false;
      if (wildInBuilt(x, z, 1.5)) return false;
      const gy = getAnalyticalGroundHeight(x, z);
      const minDry = typeof WATER_LEVEL === 'number' ? WATER_LEVEL + 0.12 : -0.06;
      if (gy <= minDry || gy > 12) return false; // water, or up the mountain
      if (typeof SITE !== 'undefined') {
        if (typeof onReservedSite === 'function' && onReservedSite(x, z, 3)) return false;
        if (typeof onRailCorridor === 'function' && onRailCorridor(x, z, 2)) return false;
        const R = SITE.runway;
        if (R && x > R.minX && x < R.maxX && z < R.maxZ) return false;
        for (let i = 0; i < SITE.roads.length; i++) {
          const r = SITE.roads[i];
          // (a road there only with the LA expansion on or off: js/roads.js keloRoadActive)
          if ((r.laOnly || r.laOff) && (r.laOnly !== (typeof laExpansionOn === 'function' && laExpansionOn()))) continue;
          if (sitePolylineDistance(r.pts, x, z) < r.w / 2 + 2.5) return false;
        }
        if (typeof onKeloRoad === 'function' && onKeloRoad(x, z, 2.5)) return false;
        for (let i = 0; i < SITE.farmSites.length; i++) if (siteInBox(SITE.farmSites[i], x, z, 4)) return false;
      }
      if (typeof MUSEUM !== 'undefined' && Math.abs(x - MUSEUM.x) < MUSEUM.w / 2 + 3 && Math.abs(z - MUSEUM.z) < MUSEUM.d / 2 + 3) return false;
      if (typeof BALLOON_SLOTS !== 'undefined') for (let i = 0; i < BALLOON_SLOTS.length; i++) if (Math.hypot(x - BALLOON_SLOTS[i][0], z - BALLOON_SLOTS[i][1]) < 4) return false;
      if (typeof inParkingArea === 'function' && inParkingArea(x, z, 1.5)) return false;
      if (typeof DISPOSAL_PIT !== 'undefined' && Math.hypot(x - DISPOSAL_PIT.x, z - DISPOSAL_PIT.z) < DISPOSAL_PIT.r + 2) return false;
      for (let i = 0; i < worldObstacles.length; i++) {
        const o = worldObstacles[i];
        // (boxes too: buildings and fences are boxes, not circles)
        if (typeof obstacleProbe === 'function' ? obstacleProbe(o, x, z).d < pad : Math.hypot(x - o.x, z - o.z) < (o.r || 0) + pad) return false;
      }
      return true;
    }

// A checked spot in the range (near a point when given), written into `out`; null if none was found
function wildRandomSpot(range, near = null, radius = 6, out = { x: 0, z: 0 }) {
      for (let i = 0; i < 40; i++) {
        const x = near ? near.x + randRange(-radius, radius) : randRange(range.minX, range.maxX);
        const z = near ? near.z + randRange(-radius, radius) : randRange(range.minZ, range.maxZ);
        if (x < range.minX || x > range.maxX || z < range.minZ || z > range.maxZ) continue;
        if (wildSpotOk(x, z)) { out.x = x; out.z = z; return out; }
      }
      // Nothing random fitted: walk a grid over the range and take the first spot that passes the same check
      const step = Math.max(2, Math.min(range.maxX - range.minX, range.maxZ - range.minZ) / 12);
      for (let x = range.minX + step / 2; x < range.maxX; x += step) {
        for (let z = range.minZ + step / 2; z < range.maxZ; z += step) {
          if (wildSpotOk(x, z)) { out.x = x; out.z = z; return out; }
        }
      }
      return null;
    }

// Does a straight flight from a to b at height y cross a building or the built-up boxes?
function wildFlightClear(ax, az, bx, bz) {
      const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 4));
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
        if (wildInBuilt(x, z, WILD_BUILT_PAD)) return false;
      }
      return true;
    }

// Is it big enough on screen to see? (at least about a pixel tall); far smaller than that, it isn't drawn
function wildSeenAt(sizeUnits, dist) {
      return dist < 1 || (sizeUnits / dist) * wildPxPerUnit > 0.9;
    }

// --- Birds ----------------------------------------------------------------------------------
function wildWingParts(side, sp) {
      const covert = sp.back;
      const tipCol = sp.head || sp.back;
      return [
        // Inner covert wing with slight camber
        { geo: new THREE.BoxGeometry(0.16, 0.018, 0.13), color: covert, pos: [0.08 * side, 0.005, -0.015], rot: [0.06, -0.14 * side, 0] },
        // Outer primary flight feathers tapering back
        { geo: new THREE.BoxGeometry(0.18, 0.012, 0.095), color: tipCol, pos: [0.22 * side, -0.004, -0.045], rot: [0.04, -0.32 * side, -0.04 * side] },
        // Swept wingtip feather
        { geo: new THREE.ConeGeometry(0.032, 0.11, 4), color: tipCol, pos: [0.33 * side, -0.008, -0.075], rot: [0.1, 0, -Math.PI / 2 * side], scale: [0.45, 1, 0.9] }
      ];
    }

// The scale that gives a species its real length, and the wing stretch that gives its real wingspan
function wildBirdScale(sp) {
      const s = sp.lengthM * WILD_UPM / WILD_BIRD_MODEL.length;
      const halfSpan = sp.spanM * WILD_UPM / s / 2;
      const ws = (halfSpan - WILD_BIRD_MODEL.pivot) / WILD_BIRD_MODEL.reach;
      return { s, ws };
    }

function buildWildBird(sp) {
      const bird = new THREE.Group();
      const body = [
        // Sculpted back & breast
        { geo: new THREE.IcosahedronGeometry(0.098, 2), color: sp.back, pos: [0, 0.165, -0.015], scale: [0.84, 0.78, 1.5] },
        { geo: new THREE.IcosahedronGeometry(0.086, 2), color: sp.belly, pos: [0, 0.14, 0.042], scale: [0.84, 0.82, 1.25] },
        { geo: new THREE.IcosahedronGeometry(0.055, 1), color: sp.back, pos: [0, 0.165, -0.12], scale: [0.75, 0.65, 1.1] },
        // Layered fanned tail feathers
        { geo: new THREE.BoxGeometry(0.065, 0.01, 0.17), color: sp.back, pos: [0, 0.165, -0.21], rot: [-0.22, 0, 0] },
        { geo: new THREE.BoxGeometry(0.042, 0.009, 0.16), color: sp.head, pos: [0.024, 0.163, -0.205], rot: [-0.22, 0.18, 0] },
        { geo: new THREE.BoxGeometry(0.042, 0.009, 0.16), color: sp.head, pos: [-0.024, 0.163, -0.205], rot: [-0.22, -0.18, 0] }
      ];
      if (sp.bib) body.push({ geo: new THREE.IcosahedronGeometry(0.036, 1), color: 0x111111, pos: [0, 0.162, 0.115], scale: [1.25, 0.65, 0.55] });
      bird.add(wildMesh(body));
      // Legs and 3-toe perching feet, tucked away in flight
      const legCol = 0x5a4636;
      const legParts = [];
      for (const lx of [-0.026, 0.026]) {
        legParts.push(
          { geo: new THREE.CylinderGeometry(0.006, 0.005, 0.085, 5), color: legCol, pos: [lx, 0.055, 0.0] },
          { geo: new THREE.BoxGeometry(0.008, 0.006, 0.042), color: legCol, pos: [lx, 0.012, 0.012] },
          { geo: new THREE.BoxGeometry(0.007, 0.005, 0.03), color: legCol, pos: [lx + 0.01, 0.011, 0.014], rot: [0, 0.45, 0] },
          { geo: new THREE.BoxGeometry(0.007, 0.005, 0.03), color: legCol, pos: [lx - 0.01, 0.011, 0.014], rot: [0, -0.45, 0] }
        );
      }
      const legs = wildMesh(legParts, false);
      bird.add(legs);
      // The head on a neck pivot, with upper/lower beak & eye rings
      const head = new THREE.Group();
      head.position.set(0, 0.205, 0.105);
      const headParts = [
        { geo: new THREE.IcosahedronGeometry(0.056, 2), color: sp.head, pos: [0, 0.02, 0.02], scale: [0.95, 0.92, 1.08] },
        { geo: new THREE.ConeGeometry(0.015, 0.062, 6), color: sp.beak, pos: [0, 0.016, 0.098], rot: [Math.PI / 2 - 0.04, 0, 0] },
        { geo: new THREE.ConeGeometry(0.011, 0.05, 5), color: sp.beak, pos: [0, 0.007, 0.092], rot: [Math.PI / 2 + 0.08, 0, 0] },
        { geo: new THREE.SphereGeometry(0.013, 6, 5), color: 0xe5e7eb, pos: [0.044, 0.034, 0.042], scale: [0.6, 1, 1] },
        { geo: new THREE.SphereGeometry(0.013, 6, 5), color: 0xe5e7eb, pos: [-0.044, 0.034, 0.042], scale: [0.6, 1, 1] },
        { geo: new THREE.SphereGeometry(0.01, 6, 5), color: 0x0a0a0a, pos: [0.048, 0.034, 0.045] },
        { geo: new THREE.SphereGeometry(0.01, 6, 5), color: 0x0a0a0a, pos: [-0.048, 0.034, 0.045] }
      ];
      if (sp.cheek) headParts.push({ geo: new THREE.SphereGeometry(0.028, 6, 5), color: sp.cheek, pos: [0.034, 0.002, 0.02], scale: [0.6, 0.7, 1] }, { geo: new THREE.SphereGeometry(0.028, 6, 5), color: sp.cheek, pos: [-0.034, 0.002, 0.02], scale: [0.6, 0.7, 1] });
      if (sp.crest) headParts.push({ geo: new THREE.ConeGeometry(0.028, 0.105, 5), color: sp.head, pos: [0, 0.088, -0.025], rot: [-0.62, 0, 0] });
      head.add(wildMesh(headParts, false));
      bird.add(head);
      const sc = wildBirdScale(sp);
      const wings = [1, -1].map(side => {
        const pivot = new THREE.Group();
        pivot.position.set(WILD_BIRD_MODEL.pivot * side, 0.195, 0.035);
        pivot.add(wildMesh(wildWingParts(side, sp)));
        bird.add(pivot);
        return pivot;
      });
      bird.scale.setScalar(sc.s);
      const out = { group: bird, head, legs, wingL: wings[0], wingR: wings[1], sp, ws: sc.ws, size: sp.lengthM * WILD_UPM };
      const birdFile = sp.crest ? 'songbird-jay.glb' : sp.bib ? 'songbird-meadowlark.glb' : sp.cheek ? 'songbird-chickadee.glb' : 'songbird-robin.glb';
      wildLoadAnimalGlb(birdFile).then(root => {
        if (!root || !bird.parent) return;
        const unitScale = WILD_UPM / sc.s;
        const bodyM = wildCloneGlbPart(root, 'Body', unitScale, true);
        const legsM = wildCloneGlbPart(root, 'Legs', unitScale, false);
        const headM = wildCloneGlbPart(root, 'Head', unitScale, false);
        const wLM = wildCloneGlbPart(root, 'WingL', unitScale, true);
        const wRM = wildCloneGlbPart(root, 'WingR', unitScale, true);
        if (!bodyM || !legsM || !headM || !wLM || !wRM) return;
        // Replace procedural body & legs meshes directly on bird while keeping pivot groups
        for (let i = bird.children.length - 1; i >= 0; i--) {
          const ch = bird.children[i];
          if (ch.isMesh) {
            bird.remove(ch);
            if (ch.geometry && !ch.userData.sharedGeometry) ch.geometry.dispose();
          }
        }
        bird.add(bodyM);
        legsM.visible = out.legs.visible;
        bird.add(legsM);
        out.legs = legsM;
        wildReplaceDirectMeshes(head, headM);
        wildReplaceDirectMeshes(wings[0], wLM);
        wildReplaceDirectMeshes(wings[1], wRM);
        bird.userData.blenderModel = birdFile;
      });
      return out;
    }

// The outer crown of a valley tree (worked out once per tree from its model)
function wildTreeCrown(tree) {
      if (tree._wildCrown) return tree._wildCrown;
      const box = new THREE.Box3().setFromObject(tree.group);
      const h = box.max.y - box.min.y;
      tree._wildCrown = { cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2, base: tree.group.position.y,
        top: box.max.y, h, rx: (box.max.x - box.min.x) / 2, rz: (box.max.z - box.min.z) / 2 };
      return tree._wildCrown;
    }

// A perch on the outside of the crown, where the branch tips are: upper part of the tree, at the edge of
// the foliage (scaled with the tree), so the bird's feet sit on the outer twigs, not inside at the trunk
function wildCrownPerch(tree, out) {
      const c = wildTreeCrown(tree);
      const th = Math.random() * Math.PI * 2;
      const crownBottom = c.base + c.h * 0.35, crownMid = (crownBottom + c.top) / 2, halfH = (c.top - crownBottom) / 2;
      const y = crownMid + halfH * randRange(0.05, 0.7);
      const k = Math.sqrt(Math.max(0.05, 1 - Math.pow((y - crownMid) / halfH, 2))) * 0.92;
      out.set(c.cx + Math.cos(th) * c.rx * k, y, c.cz + Math.sin(th) * c.rz * k);
      return out;
    }

function wildPerchTrees() {
      const S = WILD_BIRD_SKY, out = [];
      for (let i = 0; i < valleyTrees.length; i++) {
        const t = valleyTrees[i];
        if (!t.removed && t.group && t.group.parent && t.x > S.minX && t.x < S.maxX && t.z > S.minZ && t.z < S.maxZ && !wildInBuilt(t.x, t.z, 2)) out.push(t);
      }
      return out;
    }

// Where a flock can land: on the outer crown of a standing tree, or on open meadow grass
function wildPerchSpots(n, treesOnly = false) {
      const trees = wildPerchTrees();
      if (trees.length && (treesOnly || Math.random() < 0.5)) {
        const tree = pick(trees);
        return Array.from({ length: n }, () => ({ kind: 'tree', tree, p: wildCrownPerch(tree, new THREE.Vector3()) }));
      }
      const c = wildRandomSpot(WILD_BIRD_SKY) || wildRandomSpot(WILD_DEER_RANGES[0]);
      if (!c) return null;
      return Array.from({ length: n }, () => {
        let x = c.x + randRange(-1.8, 1.8), z = c.z + randRange(-1.8, 1.8);
        if (!wildSpotOk(x, z, 0.3)) { x = c.x; z = c.z; }
        return { kind: 'ground', p: new THREE.Vector3(x, getAnalyticalGroundHeight(x, z), z) };
      });
    }

// The next point the flock heads for: over open ground, 8-16 m up, on a line that crosses no buildings
function wildSkyWaypoint(from, out = new THREE.Vector3()) {
      const S = WILD_BIRD_SKY;
      for (let i = 0; i < 30; i++) {
        const x = randRange(S.minX, S.maxX), z = randRange(S.minZ, S.maxZ);
        if (wildInBuilt(x, z, WILD_BUILT_PAD)) continue;
        if (from && !wildFlightClear(from.x, from.z, x, z)) continue;
        return out.set(x, Math.max(WATER_LEVEL, getAnalyticalGroundHeight(x, z)) + randRange(8, 16) * WILD_UPM, z);
      }
      const x = (S.minX + S.maxX) / 2, z = (S.minZ + S.maxZ) / 2;
      return out.set(x, Math.max(0, getAnalyticalGroundHeight(x, z)) + 12 * WILD_UPM, z);
    }

function buildWildFlock(sp, count, start) {
      const flock = { sp, birds: [], mode: 'fly', center: start.clone(), vel: new THREE.Vector3(), waypoint: wildSkyWaypoint(start), legs: 2 + Math.floor(Math.random() * 3), timer: 0, hops: 0, roost: false };
      const spread = Math.max(0.6, sp.lengthM * WILD_UPM * 4);
      for (let i = 0; i < count; i++) {
        const b = buildWildBird(sp);
        b.offset = new THREE.Vector3(randRange(-spread, spread), randRange(-spread * 0.3, spread * 0.3), randRange(-spread, spread));
        b.pos = start.clone().add(b.offset);
        b.phase = Math.random() * 10;
        b.flapPhase = Math.random() * Math.PI * 2;
        b.mode = 'fly';
        b.heading = 0;
        b.hop = null;
        b.hopFrom = new THREE.Vector3();
        b.hopTo = new THREE.Vector3();
        b.group.position.copy(b.pos);
        wildlifeGroup.add(b.group);
        flock.birds.push(b);
      }
      return flock;
    }

function wildDisposeGroup(g) {
      g.traverse(o => {
        if (o.isMesh && o.geometry && !o.userData.sharedGeometry) o.geometry.dispose();
        if (o.isMesh && o.userData.wildOwnedMat && o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.dispose) m.dispose(); });
        }
      });
      if (g.parent) g.parent.remove(g);
    }

// Cached sculpted Blender GLB loader for Okanagan wildlife (assets/models/animals/*.glb, CC0).
// Procedural geometry displays immediately and swaps seamlessly to the articulated GLB parts once loaded.
const wildAnimalGlbCache = new Map();
let wildAnimalGlbLoader = null;
function wildLoadAnimalGlb(file) {
      let rec = wildAnimalGlbCache.get(file);
      if (rec) return rec.promise;
      rec = { scene: null, failed: false, promise: null };
      wildAnimalGlbCache.set(file, rec);
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!wildAnimalGlbLoader) wildAnimalGlbLoader = new THREE.GLTFLoader();
      rec.promise = new Promise(resolve => {
        wildAnimalGlbLoader.load('assets/models/animals/' + file, gltf => {
          gltf.scene.traverse(o => {
            if (!o.isMesh) return;
            o.userData.sharedGeometry = true;
            o.userData.realModel = true;
          });
          rec.scene = gltf.scene;
          resolve(rec.scene);
        }, undefined, () => {
          rec.failed = true;
          resolve(null);
        });
      });
      return rec.promise;
    }
function wildCloneGlbPart(root, name, scale, shadow = true) {
      const src = root && root.getObjectByName(name);
      if (!src) return null;
      const clone = src.clone(true);
      clone.position.set(0, 0, 0);
      clone.rotation.set(0, 0, 0);
      clone.scale.setScalar(scale);
      const cast = shadow && !wildLow();
      clone.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = cast;
        o.receiveShadow = true;
        o.userData.sharedGeometry = true;
        o.userData.realModel = true;
        o.userData.wildOwnedMat = true;
        o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
        });
      });
      return clone;
    }
function wildReplaceDirectMeshes(pivot, replacement) {
      if (!pivot || !replacement) return;
      for (let i = pivot.children.length - 1; i >= 0; i--) {
        const ch = pivot.children[i];
        if (ch.isMesh) {
          pivot.remove(ch);
          if (ch.geometry && !ch.userData.sharedGeometry) ch.geometry.dispose();
        }
      }
      pivot.add(replacement);
    }

// --- Deer -----------------------------------------------------------------------------------
function buildWildDeer(buck, scale = 1) {
      const coat = 0x8b7058, belly = 0xd8c9b2, dark = 0x5e4a3a, white = 0xf2ede4;
      const deer = new THREE.Group();
      const torso = wildMesh([
        // Barrel ribcage & spine
        { geo: new THREE.IcosahedronGeometry(0.48, 2), color: coat, pos: [0, 1.32, -0.02], scale: [0.62, 0.65, 1.58] },
        // Deep chest & shoulders
        { geo: new THREE.IcosahedronGeometry(0.39, 2), color: coat, pos: [0, 1.35, 0.52], scale: [0.7, 0.94, 0.92] },
        // Pale belly & chest stripe
        { geo: new THREE.IcosahedronGeometry(0.38, 1), color: belly, pos: [0, 1.15, 0.02], scale: [0.6, 0.44, 1.44] },
        // White rump patch
        { geo: new THREE.IcosahedronGeometry(0.24, 1), color: white, pos: [0, 1.36, -0.74], scale: [1.02, 1.04, 0.48] },
        // Muscular haunches & shoulders
        { geo: new THREE.IcosahedronGeometry(0.23, 1), color: coat, pos: [0.135, 1.28, -0.54], scale: [0.62, 1.12, 1.12] },
        { geo: new THREE.IcosahedronGeometry(0.23, 1), color: coat, pos: [-0.135, 1.28, -0.54], scale: [0.62, 1.12, 1.12] },
        { geo: new THREE.IcosahedronGeometry(0.18, 1), color: coat, pos: [0.145, 1.25, 0.5], scale: [0.55, 0.95, 0.85] },
        { geo: new THREE.IcosahedronGeometry(0.18, 1), color: coat, pos: [-0.145, 1.25, 0.5], scale: [0.55, 0.95, 0.85] }
      ]);
      deer.add(torso);
      // Articulated tail pivot (flicks when alert/fleeing)
      const tail = new THREE.Group();
      tail.position.set(0, 1.42, -0.82);
      tail.add(wildMesh([
        { geo: new THREE.CylinderGeometry(0.045, 0.06, 0.22, 6), color: white, pos: [0, -0.09, -0.05], rot: [0.45, 0, 0] },
        { geo: new THREE.IcosahedronGeometry(0.045, 1), color: 0x111111, pos: [0, -0.19, -0.1] }
      ], false));
      deer.add(tail);
      // Neck and head on pivots, so he can graze, look up and turn his ears toward a sound
      const neck = new THREE.Group();
      neck.position.set(0, 1.46, 0.68);
      neck.add(wildMesh([
        { geo: new THREE.CylinderGeometry(0.115, 0.22, 0.84, 8), color: coat, pos: [0, 0.36, 0.04], rot: [0.12, 0, 0] },
        { geo: new THREE.CylinderGeometry(0.068, 0.105, 0.52, 6), color: white, pos: [0, 0.54, 0.12], scale: [1, 1, 0.68] }
      ]));
      const head = new THREE.Group();
      head.position.set(0, 0.76, 0.1);
      head.add(wildMesh([
        { geo: new THREE.IcosahedronGeometry(0.165, 2), color: 0x9a8066, pos: [0, 0, 0.02], scale: [0.84, 0.88, 1.06] },
        // Tapered muzzle + white chin
        { geo: new THREE.IcosahedronGeometry(0.105, 1), color: 0xa68c72, pos: [0, -0.04, 0.21], scale: [0.74, 0.68, 1.5] },
        { geo: new THREE.IcosahedronGeometry(0.075, 1), color: white, pos: [0, -0.085, 0.22], scale: [0.75, 0.5, 1.35] },
        { geo: new THREE.IcosahedronGeometry(0.046, 1), color: 0x151515, pos: [0, -0.04, 0.375] },
        // Eyes with subtle dark brow & catchlight
        { geo: new THREE.SphereGeometry(0.032, 6, 5), color: 0x0b0b0b, pos: [0.114, 0.048, 0.095] },
        { geo: new THREE.SphereGeometry(0.032, 6, 5), color: 0x0b0b0b, pos: [-0.114, 0.048, 0.095] },
        { geo: new THREE.SphereGeometry(0.01, 5, 4), color: 0xf8fafc, pos: [0.132, 0.058, 0.11] },
        { geo: new THREE.SphereGeometry(0.01, 5, 4), color: 0xf8fafc, pos: [-0.132, 0.058, 0.11] },
        { geo: new THREE.IcosahedronGeometry(0.058, 1), color: dark, pos: [0, 0.105, 0.11], scale: [1.15, 0.48, 1.55] }
      ], false));
      // Mule deer antlers fork, and fork again: hard (bone) and in velvet (fuzzy brown), shown by season
      let antlers = null;
      if (buck) {
        const tines = (color) => {
          const out = [];
          const tine = (x, y, z, rx, rz, len) => ({ geo: new THREE.CylinderGeometry(0.014, 0.025, len, 6), color, pos: [x, y, z], rot: [rx, 0, rz] });
          for (const sd of [1, -1]) {
            out.push(tine(0.08 * sd, 0.25, -0.04, -0.35, -0.5 * sd, 0.3));
            out.push(tine(0.19 * sd, 0.43, -0.02, 0.2, -0.25 * sd, 0.26));
            out.push(tine(0.26 * sd, 0.41, -0.14, -0.6, -0.7 * sd, 0.24));
            out.push(tine(0.21 * sd, 0.59, 0.04, 0.35, -0.1 * sd, 0.18));
          }
          return out;
        };
        antlers = new THREE.Group();
        antlers.position.set(0, 0.06, 0);
        const hard = wildMesh(tines(0xcbb89a), false), velvet = wildMesh(tines(0x6f5a46), false);
        hard.position.y = velvet.position.y = -0.06;
        antlers.add(hard, velvet);
        antlers.userData = { hard, velvet };
        head.add(antlers);
      }
      // Articulated mule ears (turn independently toward sounds)
      const [earL, earR] = [1, -1].map(sd => {
        const ear = new THREE.Group();
        ear.position.set(0.115 * sd, 0.105, -0.05);
        ear.add(wildMesh([
          { geo: new THREE.IcosahedronGeometry(0.13, 1), color: 0x9a8066, pos: [0.095 * sd, 0.045, 0], rot: [0, 0, -0.92 * sd], scale: [0.42, 1.18, 0.18] },
          { geo: new THREE.IcosahedronGeometry(0.1, 1), color: 0xd9b8a8, pos: [0.1 * sd, 0.05, 0.02], rot: [0, 0, -0.92 * sd], scale: [0.3, 0.95, 0.08] }
        ], false));
        head.add(ear);
        return ear;
      });
      neck.add(head);
      deer.add(neck);
      // Four legs with tapered upper/lower segments, fetlock & cloven hoof
      const legs = [[0.17, 1.12, 0.52, true], [-0.17, 1.12, 0.52, true], [0.16, 1.15, -0.56, false], [-0.16, 1.15, -0.56, false]].map(([x, y, z, front]) => {
        const hip = new THREE.Group();
        hip.position.set(x, y, z);
        const upperLen = front ? 0.56 : 0.6;
        hip.add(wildMesh([
          { geo: new THREE.CylinderGeometry(front ? 0.078 : 0.105, 0.048, upperLen, 7), color: coat, pos: [0, -upperLen / 2, 0] },
          { geo: new THREE.SphereGeometry(0.046, 6, 5), color: 0x7d6550, pos: [0, -upperLen, 0] }
        ]));
        const knee = new THREE.Group();
        knee.position.set(0, -upperLen, 0);
        knee.add(wildMesh([
          { geo: new THREE.CylinderGeometry(0.04, 0.03, 0.5, 7), color: 0x7d6550, pos: [0, -0.25, 0] },
          { geo: new THREE.CylinderGeometry(0.032, 0.038, 0.045, 6), color: 0x5e4a3a, pos: [0, -0.49, 0.006] },
          { geo: new THREE.CylinderGeometry(0.038, 0.048, 0.068, 7), color: 0x262019, pos: [0, -0.54, 0.014] }
        ], false));
        hip.add(knee);
        deer.add(hip);
        return { hip, knee, front, rest: front ? [0, 0] : [-0.28, 0.52] };
      });
      deer.scale.setScalar(scale);
      const out = { group: deer, neck, head, earL, earR, tail, legs, antlers, buck, scale };
      wildLoadAnimalGlb('mule-deer.glb').then(root => {
        if (!root || !deer.parent) return;
        const U = WILD_UPM;
        const torsoM = wildCloneGlbPart(root, 'Torso', U, true);
        const tailM = wildCloneGlbPart(root, 'Tail', U, false);
        const neckM = wildCloneGlbPart(root, 'Neck', U, true);
        const headM = wildCloneGlbPart(root, 'Head', U, false);
        const earLM = wildCloneGlbPart(root, 'EarL', U, false);
        const earRM = wildCloneGlbPart(root, 'EarR', U, false);
        const codes = ['FL', 'FR', 'BL', 'BR'];
        const uLegs = codes.map(c => wildCloneGlbPart(root, 'UpperLeg' + c, U, true));
        const lLegs = codes.map(c => wildCloneGlbPart(root, 'LowerLeg' + c, U, false));
        if (!torsoM || !tailM || !neckM || !headM || !earLM || !earRM || uLegs.some(x => !x) || lLegs.some(x => !x)) return;
        wildReplaceDirectMeshes(deer, torsoM);
        wildReplaceDirectMeshes(tail, tailM);
        wildReplaceDirectMeshes(neck, neckM);
        wildReplaceDirectMeshes(head, headM);
        wildReplaceDirectMeshes(earL, earLM);
        wildReplaceDirectMeshes(earR, earRM);
        for (let i = 0; i < legs.length; i++) {
          wildReplaceDirectMeshes(legs[i].hip, uLegs[i]);
          wildReplaceDirectMeshes(legs[i].knee, lLegs[i]);
        }
        if (antlers) {
          const hardM = wildCloneGlbPart(root, 'AntlersHard', U, false);
          const velvM = wildCloneGlbPart(root, 'AntlersVelvet', U, false);
          if (hardM && velvM) {
            const wasHard = antlers.userData.hard ? antlers.userData.hard.visible : true;
            const wasVelv = antlers.userData.velvet ? antlers.userData.velvet.visible : false;
            wildReplaceDirectMeshes(antlers, hardM);
            antlers.add(velvM);
            hardM.visible = wasHard;
            velvM.visible = wasVelv;
            antlers.userData = { hard: hardM, velvet: velvM };
          }
        }
        deer.userData.blenderModel = 'mule-deer.glb';
      });
      return out;
    }

function wildDeerAt(range, buck, scale, near = null) {
      const spot = wildRandomSpot(range, near, 10) || wildRandomSpot(range);
      if (!spot) return null;
      const d = buildWildDeer(buck, scale);
      Object.assign(d, { range, x: spot.x, z: spot.z, heading: Math.random() * Math.PI * 2, mode: 'graze', timer: randRange(3, 12), target: { x: spot.x, z: spot.z },
        gait: Math.random() * 6, neckPitch: 2.2, headYaw: 0, bounce: 0, speed: 0, lie: 0, threatX: 0, threatZ: 0, fleeFromDog: false });
      d.group.position.set(d.x, getAnalyticalGroundHeight(d.x, d.z), d.z);
      wildlifeGroup.add(d.group);
      return d;
    }

// --- Building it all (called when the feature is switched on, and on every load) ------------
function buildWildlife3D() {
      if (wildlifeGroup || typeof scene === 'undefined' || !scene) return;
      wildlifeGroup = new THREE.Group();
      wildlifeGroup.name = 'Wildlife';
      scene.add(wildlifeGroup);
      const env = wildUpdateEnv(1e9);
      wildEnvAt = -1e9;   // (or it was never worked out again: day, night and rain stayed as they were at the build)
      // Songbirds that are here this time of year, in flocks of the season's size (fewer on the Low setting)
      const species = wildBirdsInSeason(env.dayOfYear).sort(() => Math.random() - 0.5);
      const flocks = env.low ? 1 : 2, size = wildFlockSize(env.dayOfYear);
      wildBirdFlocks = [];
      for (let i = 0; i < flocks && i < species.length; i++) wildBirdFlocks.push(buildWildFlock(species[i], Math.max(2, size - i), wildSkyWaypoint(null)));
      wildBirdFlocks.forEach(f => { f.seasonDay = env.dayOfYear; });
      // A small herd (buck, doe and fawn) on the West Meadow, and a doe on the north meadow
      const herd = [];
      const buck = wildDeerAt(WILD_DEER_RANGES[0], true, 1.0);
      if (buck) herd.push(buck);
      const doe = wildDeerAt(WILD_DEER_RANGES[0], false, 0.92, buck);
      if (doe) herd.push(doe);
      const fawn = wildDeerAt(WILD_DEER_RANGES[0], false, 0.62, doe || buck);
      if (fawn) { fawn.fawn = true; fawn.mother = doe; herd.push(fawn); }
      if (!env.low) { const d2 = wildDeerAt(WILD_DEER_RANGES[1], false, 0.95); if (d2) herd.push(d2); }
      wildDeerHerd = herd;
      wildHawks = buildWildHawks(env.low ? 1 : 2);
      wildFireflies = buildWildFireflies();
    }

// Red-tailed hawks (recall: 45-65 cm long, 1.1-1.4 m wingspan; soar at about 8-12 m/s, circling in
// thermals tens of metres up by day, perched on a high snag or tree top at night and in rain)
function buildWildHawks(n) {
      const hawks = [];
      const perchTrees = wildPerchTrees().sort((a, b) => wildTreeCrown(b).top - wildTreeCrown(a).top);
      for (let i = 0; i < n; i++) {
        const g = new THREE.Group();
        const brown = 0x5c3d28, rufous = 0x9c3d28, pale = 0xe8dcc8;
        g.add(wildMesh([
          { geo: new THREE.ConeGeometry(0.14, 0.68, 6), color: brown, rot: [Math.PI / 2, 0, 0] },
          { geo: new THREE.IcosahedronGeometry(0.11, 1), color: pale, pos: [0, -0.04, 0.1], scale: [1, 0.8, 1.6] },
          { geo: new THREE.IcosahedronGeometry(0.09, 1), color: brown, pos: [0, 0.03, 0.34] },
          { geo: new THREE.ConeGeometry(0.03, 0.08, 5), color: 0xe3b23c, pos: [0, 0.01, 0.44], rot: [Math.PI / 2, 0, 0] },
          { geo: new THREE.BoxGeometry(0.32, 0.03, 0.24), color: rufous, pos: [0, 0.02, -0.42] }
        ]));
        const wingL = new THREE.Group(), wingR = new THREE.Group();
        wingL.add(wildMesh([{ geo: new THREE.BoxGeometry(0.95, 0.03, 0.28), color: brown, pos: [-0.48, 0, 0] }]));
        wingR.add(wildMesh([{ geo: new THREE.BoxGeometry(0.95, 0.03, 0.28), color: brown, pos: [0.48, 0, 0] }]));
        wingL.position.set(-0.04, 0.03, 0.04);
        wingR.position.set(0.04, 0.03, 0.04);
        g.add(wingL, wingR);
        wildlifeGroup.add(g);
        wildLoadAnimalGlb('red-tailed-hawk.glb').then(root => {
          if (!root || !g.parent) return;
          const bodyM = wildCloneGlbPart(root, 'Body', WILD_UPM, true);
          const wLM = wildCloneGlbPart(root, 'WingL', WILD_UPM, true);
          const wRM = wildCloneGlbPart(root, 'WingR', WILD_UPM, true);
          if (!bodyM || !wLM || !wRM) return;
          wildReplaceDirectMeshes(g, bodyM);
          wildReplaceDirectMeshes(wingL, wLM);
          wildReplaceDirectMeshes(wingR, wRM);
          g.userData.blenderModel = 'red-tailed-hawk.glb';
        });
        const S = WILD_BIRD_SKY;
        const cx = randRange(S.minX - 40, S.maxX), cz = randRange(S.minZ - 60, S.maxZ - 10);
        const perchTree = perchTrees[i] || null;
        const h = { group: g, wingL, wingR, mode: 'soar', cx, cz, ang: Math.random() * Math.PI * 2, r: randRange(30, 45),
          y: randRange(55, 90), x: cx, z: cz, heading: 0, perchTree, perch: new THREE.Vector3(), target: new THREE.Vector3(), climb: 1, legT: randRange(40, 90) };
        h.x = cx + Math.cos(h.ang) * h.r; h.z = cz + Math.sin(h.ang) * h.r;
        if (perchTree) wildCrownTop(perchTree, h.perch);
        hawks.push(h);
      }
      return hawks;
    }

function wildCrownTop(tree, out) {
      const c = wildTreeCrown(tree);
      return out.set(c.cx, c.top, c.cz);
    }

function buildWildFireflies() {
      const count = 36;
      const pos = new Float32Array(count * 3);
      const seeds = [];
      for (let i = 0; i < count; i++) {
        const x = randRange(-18, 22), z = randRange(2.5, 10.5);
        const y = Math.max(0.4, getAnalyticalGroundHeight(x, z)) + randRange(0.4, 1.9);
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        seeds.push({ x, y, z, p: Math.random() * Math.PI * 2 });
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xd9f99d, size: 0.22, transparent: true, opacity: 0,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      const pts = perfDriftBall(new THREE.Points(geo, mat), 1);
      pts.visible = false;
      wildlifeGroup.add(pts);
      return { pts, geo, mat, seeds, shown: 0 };
    }

// --- Every frame ------------------------------------------------------------------------------
function updateWildlife(t) {
      if (!wildlifeGroup) return;
      const dt = wildLastT === null ? 0.016 : Math.min(0.1, Math.max(0.001, t - wildLastT));
      wildLastT = t;
      const env = wildUpdateEnv(t);
      // How fast is Kelo-1 moving? Animals don't mind a slow, quiet walker
      const kp = state.botPos;
      if (wildKeloPrev.set) { const k = 1 - Math.exp(-9.75 * dt); wildKeloSpeed += ((Math.hypot(kp.x - wildKeloPrev.x, kp.z - wildKeloPrev.z) / dt) - wildKeloSpeed) * k; } // (0.15 a frame at 60 fps)
      wildKeloPrev.x = kp.x; wildKeloPrev.z = kp.z; wildKeloPrev.set = true;
      const cam = typeof camera !== 'undefined' && camera ? camera.position : null;
      if (typeof camera !== 'undefined' && camera && camera.isPerspectiveCamera && typeof renderer !== 'undefined' && renderer && renderer.domElement) {
        wildPxPerUnit = (renderer.domElement.clientHeight || 800) / (2 * Math.tan(camera.fov * Math.PI / 360));
        wildFrustum.setFromProjectionMatrix(wildProjM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      }
      for (let i = 0; i < wildDeerHerd.length; i++) updateWildDeer(wildDeerHerd[i], t, dt, cam, env);
      for (let i = 0; i < wildBirdFlocks.length; i++) updateWildFlock(wildBirdFlocks[i], t, dt, cam, env);
      for (let i = 0; i < wildHawks.length; i++) updateWildHawk(wildHawks[i], t, dt, cam, env);
      if (wildFireflies) {
        const want = wildFirefliesOut(env) ? Math.min(0.9, (env.dark - 0.35) * 1.4) : 0;
        wildFireflies.shown += (want - wildFireflies.shown) * (1 - Math.exp(-0.5 * dt)); // they come out and go in slowly
        const show = wildFireflies.shown > 0.01;
        wildFireflies.pts.visible = show;
        if (show) {
          wildFireflies.mat.opacity = wildFireflies.shown * (0.65 + 0.35 * Math.sin(t * 3.1));
          const arr = wildFireflies.geo.attributes.position.array, seeds = wildFireflies.seeds;
          for (let i = 0; i < seeds.length; i++) {
            const s = seeds[i];
            arr[i * 3] = s.x + Math.sin(t * 0.8 + s.p) * 0.65;
            arr[i * 3 + 1] = s.y + Math.sin(t * 1.4 + s.p * 1.3) * 0.35;
            arr[i * 3 + 2] = s.z + Math.cos(t * 0.7 + s.p) * 0.65;
          }
          wildFireflies.geo.attributes.position.needsUpdate = true;
        }
      }
      // Crouched and watching: he keeps facing the animals
      if (wildStudyFace !== null && !state.isWalking && typeof keloGroup !== 'undefined' && keloGroup) keloGroup.rotation.y = wildStudyFace;
    }

function wildDampAngle(cur, target, rate, dt) {
      let d = target - cur;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return cur + d * (1 - Math.exp(-rate * dt));
    }

// The pet (a dog sets deer and birds off much sooner than a person) and the robot friend, if they are out
function wildCompanion(kind) {
      const c = kind === 'pet' ? (typeof companionPet !== 'undefined' ? companionPet : null) : (typeof companionBot !== 'undefined' ? companionBot : null);
      return c && c.pos && c.group && c.group.visible !== false ? c : null;
    }

// A threat from (tx, tz): run 80-150 m directly away from it, on checked ground in the range (or past it)
function wildFlee(d, tx, tz, dog = false) {
      if (d.mode === 'flee') return;
      const ax = d.x - tx, az = d.z - tz, len = Math.hypot(ax, az) || 1;
      let best = null;
      const R = d.range, pad = 40;
      for (let i = 0; i < 24 && !best; i++) {
        const ang = Math.atan2(ax / len, az / len) + randRange(-0.7, 0.7) * (i < 12 ? 1 : 1.8);
        const dist = randRange(WILD_DEER.run[0], WILD_DEER.run[1]) * (i < 12 ? 1 : 0.6);
        const x = d.x + Math.sin(ang) * dist, z = d.z + Math.cos(ang) * dist;
        if (x > R.minX - pad && x < R.maxX + pad && z > R.minZ - pad && z < R.maxZ + 1 && wildSpotOk(x, z) && Math.hypot(x - tx, z - tz) > len + dist * 0.6) best = { x, z };
      }
      if (!best) {
        // The far side of the range from the threat (the checked spot furthest from it among a few tries)
        let far = -1;
        for (let i = 0; i < 12; i++) {
          const s = wildRandomSpot(R);
          if (s && Math.hypot(s.x - tx, s.z - tz) > far) { far = Math.hypot(s.x - tx, s.z - tz); best = { x: s.x, z: s.z }; }
        }
      }
      if (!best) return;
      d.mode = 'flee';
      d.target = best;
      d.timer = 30;
      d.threatX = tx; d.threatZ = tz;
      d.fleeFromDog = dog;
      // The rest of the herd nearby goes too, a moment later
      for (let i = 0; i < wildDeerHerd.length; i++) {
        const o = wildDeerHerd[i];
        if (o !== d && o.mode !== 'flee' && Math.hypot(o.x - d.x, o.z - d.z) < 40) o.joinFleeIn = 0.15 + Math.random() * 0.4;
      }
    }

// The nearest thing a deer should worry about: Kelo-1 (by his speed), his dog, his robot friend
const wildThreatOut = { x: 0, z: 0, dist: 0, flee: 0, alert: 0, dog: false };
function wildSetThreat(x, z, dist, flee, alert, dog) {
      const o = wildThreatOut;
      o.x = x; o.z = z; o.dist = dist; o.flee = flee; o.alert = alert; o.dog = dog;
      return dist / flee;
    }
function wildDeerThreat(d) {
      let found = false, bestScore = Infinity;
      const kd = Math.hypot(state.botPos.x - d.x, state.botPos.z - d.z);
      const fast = wildKeloSpeed > WILD_FAST;
      const keloFlee = wildQuiet && !fast ? WILD_DEER.quietFlee : fast ? WILD_DEER.fleeFast : WILD_DEER.flee;
      if (!state.isSleeping) { bestScore = wildSetThreat(state.botPos.x, state.botPos.z, kd, keloFlee, wildQuiet ? WILD_DEER.alert * 0.6 : WILD_DEER.alert, false); found = true; }
      const pet = wildCompanion('pet');
      if (pet) {
        const pd = Math.hypot(pet.pos.x - d.x, pet.pos.z - d.z);
        const dog = !pet.kind || pet.kind === 'dog';
        const flee = dog ? ((pet.speed || 0) > 2 ? 60 : 40) * WILD_UPM : 20 * WILD_UPM;
        if (pd / flee < bestScore) { bestScore = wildSetThreat(pet.pos.x, pet.pos.z, pd, flee, flee * 1.5, dog); found = true; }
      }
      const bot = wildCompanion('bot');
      if (bot) {
        const bd = Math.hypot(bot.pos.x - d.x, bot.pos.z - d.z);
        if (bd / WILD_DEER.flee < bestScore) { bestScore = wildSetThreat(bot.pos.x, bot.pos.z, bd, WILD_DEER.flee, WILD_DEER.alert, false); found = true; }
      }
      return found ? wildThreatOut : null;
    }

function updateWildDeer(d, t, dt, cam, env) {
      const camDist = cam ? Math.hypot(cam.x - d.x, cam.z - d.z) : 0;
      d.group.visible = wildSeenAt(1.7 * d.scale, camDist);
      const th = wildDeerThreat(d);
      if (d.joinFleeIn !== undefined) { d.joinFleeIn -= dt; if (d.joinFleeIn <= 0) { d.joinFleeIn = undefined; if (th) wildFlee(d, th.x, th.z, th.dog); } }
      // Too close: off they bound. Close: up comes the head to watch (and they get up if bedded down)
      if (th && d.mode !== 'flee') {
        if (th.dist < th.flee) wildFlee(d, th.x, th.z, th.dog);
        else if (th.dist < th.alert && d.mode !== 'alert' && d.mode !== 'watch' && th.dist < (d.thPrev || Infinity) - 0.3) { d.mode = wildQuiet ? 'watch' : 'alert'; d.timer = wildQuiet ? 12 : randRange(3, 6); }
      }
      // (only something coming closer makes them look up: someone pottering about far off is ignored)
      d.thT = (d.thT || 0) - dt;
      if (d.thT <= 0) { d.thT = 1; d.thPrev = th ? th.dist : Infinity; }
      d.timer -= dt;
      // Mule deer feed most at dawn and dusk and through the night, and bed down through the middle of the day
      const midday = env.hour >= 10.5 && env.hour < 16 && !env.rain;
      let speed = 0, neckGoal = 0.65, headYawGoal = 0, lieGoal = 0;
      const faceThreat = th ? Math.atan2(th.x - d.x, th.z - d.z) : d.heading;
      if (d.fawn && d.mother && d.mother.mode !== 'flee' && d.mode !== 'flee' && Math.hypot(d.mother.x - d.x, d.mother.z - d.z) > 12) {
        // A fawn stays near its mother
        d.mode = 'walk'; d.target = d.target || { x: 0, z: 0 }; d.target.x = d.mother.x; d.target.z = d.mother.z; d.timer = Math.max(d.timer, 3);
      }
      if (d.mode === 'graze') {
        neckGoal = Math.sin(t * 0.7 + d.gait) > 0.85 ? 0.55 : 1.92 + Math.sin(t * 6.5 + d.gait) * 0.05; // now and then the head comes up to chew and look
        if (d.timer <= 0) {
          if (midday && Math.random() < 0.7) { d.mode = 'bed'; d.timer = randRange(60, 160); }
          else if (Math.random() < 0.6) {
            const s = wildRandomSpot(d.range, d, 14);
            if (s) { d.mode = 'walk'; d.target = { x: s.x, z: s.z }; d.timer = 40; }
          }
          if (d.mode === 'graze') d.timer = randRange(8, 18);
        }
      } else if (d.mode === 'bed') {
        lieGoal = 1;
        neckGoal = 0.5 + Math.sin(t * 0.3 + d.gait) * 0.1; // lying with the head up, chewing the cud
        if (d.timer <= 0) { d.mode = midday ? 'bed' : 'graze'; d.timer = midday ? randRange(60, 160) : randRange(8, 18); }
      } else if (d.mode === 'walk') {
        speed = WILD_DEER.walk;
        neckGoal = 0.78;
        if (!d.target || Math.hypot(d.target.x - d.x, d.target.z - d.z) < 0.4 || d.timer <= 0) { d.mode = 'graze'; d.timer = randRange(8, 20); }
      } else if (d.mode === 'alert' || d.mode === 'watch') {
        neckGoal = d.mode === 'watch' && Math.sin(t * 0.5 + d.gait) > 0.25 ? 1.88 : 0.48;
        headYawGoal = Math.max(-1, Math.min(1, wildDampAngle(0, faceThreat - d.heading, 100, 1)));
        if (d.mode === 'alert') d.heading = wildDampAngle(d.heading, faceThreat, 1.2, dt);
        if (d.timer <= 0 || !th || th.dist > th.alert * 1.2) { d.mode = 'graze'; d.timer = randRange(6, 14); }
      } else if (d.mode === 'flee') {
        // Stot hard while the threat is near, then settle to a trot
        const fromThreat = Math.hypot(d.x - d.threatX, d.z - d.threatZ);
        speed = fromThreat < 70 * WILD_UPM ? WILD_DEER.stot : WILD_DEER.trot;
        neckGoal = 0.55;
        if (!d.target || Math.hypot(d.target.x - d.x, d.target.z - d.z) < 1.5 || d.timer <= 0) { d.mode = 'alert'; d.timer = randRange(4, 8); d.target = null; }
      }
      // Getting up (or lying down) takes a couple of seconds; they never walk while lying
      d.lie += (lieGoal - d.lie) * (1 - Math.exp(-1.4 * dt));
      if (d.lie > 0.15) speed = 0;
      // Move toward the target, turning gradually; keep apart from each other, Kelo-1 and his companions
      if (speed > 0 && d.target) {
        let want = Math.atan2(d.target.x - d.x, d.target.z - d.z);
        let sx = 0, sz = 0;
        for (let i = 0; i < wildDeerHerd.length; i++) {
          const o = wildDeerHerd[i];
          if (o === d) continue;
          const ox = d.x - o.x, oz = d.z - o.z, od = Math.hypot(ox, oz);
          if (od < WILD_DEER.gap * 1.6 && od > 1e-4) { const k = (WILD_DEER.gap * 1.6 - od) / od; sx += ox * k; sz += oz * k; }
        }
        if (sx || sz) want = Math.atan2(Math.sin(want) + sx, Math.cos(want) + sz);
        d.heading = wildDampAngle(d.heading, want, d.mode === 'flee' ? 4 : 2, dt);
        const step = Math.min(d.speed, speed) * dt;
        const nx = d.x + Math.sin(d.heading) * step, nz = d.z + Math.cos(d.heading) * step;
        let moved = false;
        if (wildStepOk(nx, nz, d)) { d.x = nx; d.z = nz; moved = true; }
        else {
          // Step round it: the nearest heading either side that is open (turning there over the next frames)
          for (let k = 1; k <= 4 && !moved; k++) {
            for (const sgn of WILD_SIDES) {
              const h2 = d.heading + sgn * k * 0.35, ax = d.x + Math.sin(h2) * step, az = d.z + Math.cos(h2) * step;
              if (wildStepOk(ax, az, d)) { d.x = ax; d.z = az; d.heading = wildDampAngle(d.heading, h2, 8, dt); moved = true; break; }
            }
          }
        }
        if (!moved) {
          // Blocked: pick a checked target and turn toward it over the next frames (no snap, no jump)
          const s = wildRandomSpot(d.range, d, 18, wildSpotOut);
          // (fleeing, only a spot further from the threat will do)
          if (s && (d.mode !== 'flee' || Math.hypot(s.x - d.threatX, s.z - d.threatZ) > Math.hypot(d.x - d.threatX, d.z - d.threatZ))) { if (!d.target) d.target = { x: 0, z: 0 }; d.target.x = s.x; d.target.z = s.z; }
          d.speed *= 0.5;
        }
      }
      // Ground changed under it (a dig, a flood): it walks off to a checked spot, it is never moved
      d.checkT = (d.checkT || 0) - dt;
      if (d.checkT <= 0 && d.mode !== 'flee' && d.mode !== 'walk' && (d.checkT = 1) && !wildSpotOk(d.x, d.z, 0.2)) {
        const s = wildRandomSpot(d.range, d, 20);
        if (s) { d.mode = 'walk'; d.target = { x: s.x, z: s.z }; d.timer = 20; d.lie = Math.min(d.lie, 0.1); }
      }
      d.speed = d.speed + (speed - d.speed) * (1 - Math.exp(-3 * dt));
      d.neckPitch = d.neckPitch + (neckGoal - d.neckPitch) * (1 - Math.exp(-2.2 * dt));
      d.headYaw = d.headYaw + (headYawGoal - d.headYaw) * (1 - Math.exp(-3 * dt));
      const gy = getAnalyticalGroundHeight(d.x, d.z);
      d.group.position.set(d.x, gy, d.z);
      d.group.rotation.y = d.heading;
      // Antlers by the season (bucks only)
      if (d.antlers) {
        const a = wildAntlerStage(env.dayOfYear);
        d.antlers.visible = a.show;
        d.antlers.scale.setScalar(Math.max(0.01, a.grow));
        d.antlers.userData.hard.visible = !a.velvet;
        d.antlers.userData.velvet.visible = a.velvet;
      }
      if (!d.group.visible) return;
      // Legs: a four-beat walk, a two-beat trot, and stotting with all four hooves together. The stride
      // rate follows the ground speed, so the hooves don't slide (at any distance from the camera)
      const metres = d.speed / WILD_UPM;
      const stot = d.mode === 'flee' && d.speed > WILD_DEER.trot * 1.15;
      const trot = !stot && d.speed > WILD_DEER.walk * 1.3;
      d.gait += dt * (stot ? WILD_DEER.stotHz * Math.PI * 2 : Math.PI * 2 * metres / (trot ? WILD_DEER.trotStride : WILD_DEER.walkStride) / Math.max(0.5, d.scale));
      const walkAmt = Math.min(1, d.speed / (WILD_DEER.walk * 0.7));
      let lift = 0;
      const lie = d.lie;
      for (let i = 0; i < d.legs.length; i++) {
        const leg = d.legs[i];
        let up = leg.rest[0], kn = leg.rest[1];
        if (stot) {
          const s = Math.sin(d.gait);
          up += (leg.front ? -0.35 : 0.3) * s;
          kn += Math.max(0, s) * (leg.front ? 0.9 : 0.5);
        } else if (trot) {
          // Diagonal pairs together (left fore with right hind)
          const p = d.gait + (i === 0 || i === 3 ? 0 : Math.PI);
          up += -Math.sin(p) * 0.5;
          kn += Math.max(0, Math.cos(p)) * (leg.front ? 0.95 : 0.55);
        } else if (walkAmt > 0.02) {
          const p = d.gait + [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i];
          up += -Math.sin(p) * 0.42 * walkAmt;
          kn += Math.max(0, Math.cos(p)) * (leg.front ? 0.8 : 0.45) * walkAmt;
        }
        // Lying: forelegs folded back under the chest, hind legs tucked forward under the belly
        if (lie > 0.001) {
          up = up * (1 - lie) + (leg.front ? 1.45 : -1.25) * lie;
          kn = kn * (1 - lie) + (leg.front ? -2.6 : 2.5) * lie;
        }
        leg.hip.rotation.x = up;
        leg.knee.rotation.x = kn;
      }
      if (stot) lift = Math.max(0, Math.sin(d.gait)) * WILD_DEER.stotLift / d.scale;
      d.group.position.y = gy + (lift + (walkAmt > 0.02 && !stot ? Math.abs(Math.sin(d.gait)) * 0.03 : 0) - lie * 0.78) * d.scale;
      // Grazing, the front end dips smoothly so the muzzle reaches the grass
      const grazeK = Math.max(0, Math.min(1, (d.neckPitch - 0.8) / 1.1)) * (1 - lie);
      d.group.rotation.x = stot ? Math.cos(d.gait) * 0.08 : grazeK * 0.1;
      d.neck.rotation.x = d.neckPitch;
      d.neck.rotation.y = d.headYaw * 0.5;
      // Smoothly keep the head level (or nose-down when grazing) without snapping
      d.head.rotation.x = (0.32 + grazeK * 0.82) - d.neckPitch;
      d.head.rotation.y = d.headYaw * 0.5;
      // Independent mule-ear swivel & tail flick
      if (d.earL && d.earR) {
        const earFocus = (d.mode === 'alert' || d.mode === 'watch') ? 0.38 : 0.05;
        d.earL.rotation.y = earFocus + Math.sin(t * 1.7 + d.gait) * 0.14;
        d.earR.rotation.y = -earFocus + Math.sin(t * 2.1 + d.gait + 1.2) * 0.14;
      }
      if (d.tail) {
        d.tail.rotation.x = d.mode === 'flee' ? 0.95 + Math.sin(t * 12) * 0.25 : d.mode === 'alert' ? 0.35 + Math.sin(t * 6) * 0.12 : Math.sin(t * 1.4 + d.gait) * 0.05;
      }
      wildMaybeSighting('deer', d.x, d.z, env);
    }

// A deer's next step must stay on open ground, and not into another deer, Kelo-1 or his companions
function wildStepOk(x, z, d = null) {
      if (!wildSpotOk(x, z, 0.5)) return false;
      if (Math.hypot(x - state.botPos.x, z - state.botPos.z) < 1.4) return false;
      const pet = wildCompanion('pet'), bot = wildCompanion('bot');
      if (pet && Math.hypot(x - pet.pos.x, z - pet.pos.z) < 1.1) return false;
      if (bot && Math.hypot(x - bot.pos.x, z - bot.pos.z) < 1.1) return false;
      if (d) {
        for (let i = 0; i < wildDeerHerd.length; i++) {
          const o = wildDeerHerd[i];
          if (o === d) continue;
          const now = Math.hypot(d.x - o.x, d.z - o.z), next = Math.hypot(x - o.x, z - o.z);
          if (next < WILD_DEER.gap && next < now) return false; // never closer than a body length
        }
      }
      return true;
    }

// Wing pose in flight: real wingbeat rate per species; chickadees bound (bursts of flaps, then wings shut),
// the others flap with short glides
function wildFlapPose(b, f, dt, glidePhase) {
      const sp = f.sp;
      b.flapPhase += dt * sp.flapHz * Math.PI * 2;
      let open = 1, flap;
      if (sp.style === 'bound') {
        const cyc = (glidePhase % 0.9) / 0.9; // ~0.55 s of flapping, ~0.35 s bound with wings shut
        if (cyc > 0.6) { open = 0.35; flap = -0.4; }
        else flap = Math.sin(b.flapPhase) * 0.85;
      } else {
        const glide = Math.sin(glidePhase * 0.9) > 0.75;
        flap = glide ? 0.12 : Math.sin(b.flapPhase) * 0.8;
      }
      b.wingL.rotation.set(0, 0, flap);
      b.wingR.rotation.set(0, 0, -flap);
      b.wingL.scale.set(b.ws * open, 1, 1);
      b.wingR.scale.set(b.ws * open, 1, 1);
    }

function wildFlockNear(f) {
      let near = Infinity;
      const kp = state.botPos, pet = wildCompanion('pet');
      for (let i = 0; i < f.birds.length; i++) {
        const b = f.birds[i];
        near = Math.min(near, Math.hypot(kp.x - b.pos.x, kp.z - b.pos.z));
        if (pet) near = Math.min(near, Math.hypot(pet.pos.x - b.pos.x, pet.pos.z - b.pos.z) * 0.6); // a dog counts as nearer
      }
      return near;
    }

function wildStartLanding(f, treesOnly) {
      const spots = wildPerchSpots(f.birds.length, treesOnly);
      if (!spots) { f.waypoint = wildSkyWaypoint(f.center, f.waypoint); return; }
      // The way down must not cross a building either
      if (!wildFlightClear(f.center.x, f.center.z, spots[0].p.x, spots[0].p.z)) { f.waypoint = wildSkyWaypoint(f.center, f.waypoint); return; }
      f.mode = 'land';
      f.spots = spots;
      for (let i = 0; i < f.birds.length; i++) { const b = f.birds[i]; b.mode = 'land'; b.land = spots[i]; }
      f.timer = 25;
    }

function updateWildFlock(f, t, dt, cam, env) {
      const near = wildFlockNear(f);
      f.timer -= dt;
      const roostTime = env.night || env.dark > 0.45;
      const sheltering = env.rain;
      if (f.mode === 'fly') {
        // The flock flies from waypoint to waypoint over open ground at its species' cruising speed, then lands
        const to = wildTmpV.copy(f.waypoint).sub(f.center);
        const dist = to.length();
        if (roostTime || sheltering) wildStartLanding(f, true); // dusk or rain: into a tree
        else if (dist < 2) {
          if (--f.legs <= 0) wildStartLanding(f, false);
          else wildSkyWaypoint(f.center, f.waypoint);
        } else f.center.addScaledVector(to.normalize(), Math.min(dist, f.sp.cruise * WILD_UPM * dt));
      } else if (f.mode === 'land') {
        let allDown = true;
        for (let i = 0; i < f.birds.length; i++) if (f.birds[i].mode !== 'down') allDown = false;
        if (allDown || f.timer <= 0) {
          f.mode = 'down';
          f.roost = roostTime;
          // Active at dawn (short stops), resting longer at midday, all night when roosting
          const morning = env.hour >= 5 && env.hour < 9.5;
          f.timer = roostTime ? 1e9 : sheltering ? randRange(60, 120) : morning ? randRange(10, 25) : randRange(20, 50);
          for (let i = 0; i < f.birds.length; i++) { const b = f.birds[i]; b.mode = 'down'; if (b.land) b.pos.copy(b.land.p); }
        }
      } else if (f.mode === 'down') {
        // Startled by something close or fast, or done here (and it is daytime and dry): up they go together
        const flush = wildQuiet ? WILD_BIRD_FLUSH_QUIET : WILD_BIRD_FLUSH;
        const spooked = !state.isSleeping && (near < flush || (near < 20 * WILD_UPM && wildKeloSpeed > WILD_FAST));
        if (f.roost && !roostTime) { f.roost = false; f.timer = randRange(2, 20); } // morning: off they go
        const toTree = (roostTime || sheltering) && f.birds[0].land && f.birds[0].land.kind === 'ground'; // dusk or rain: up into a tree
        if (spooked || toTree || (f.timer <= 0 && !roostTime && !sheltering)) {
          f.mode = 'fly';
          f.roost = false;
          // Take off: the flock rises from where the birds are, climbing (never below the perch height)
          f.center.set(0, 0, 0);
          for (let i = 0; i < f.birds.length; i++) { const b = f.birds[i]; f.center.add(b.pos); b.mode = 'fly'; b.hop = null; }
          f.center.divideScalar(f.birds.length);
          f.center.y += 2.5 * WILD_UPM;
          wildSkyWaypoint(f.center, f.waypoint);
          f.legs = 2 + Math.floor(Math.random() * 3);
        }
      }
      // A new season's birds: when the flock is out of sight, it is changed for a flock of this season
      if (Math.abs(env.dayOfYear - (f.seasonDay || env.dayOfYear)) > 20 && cam && (cam.distanceTo(f.birds[0].pos) > 200 || !wildFrustum.containsPoint(f.birds[0].pos))) {
        const inSeason = wildBirdsInSeason(env.dayOfYear);
        if (!inSeason.includes(f.sp)) wildReplaceFlock(f, inSeason, env);
        else f.seasonDay = env.dayOfYear;
      }
      const camDist = cam ? cam.distanceTo(f.birds[0].pos) : 0;
      const shown = wildSeenAt(f.sp.lengthM * WILD_UPM, camDist);
      for (let bi = 0; bi < f.birds.length; bi++) {
        const b = f.birds[bi];
        b.group.visible = shown;
        const prevX = b.pos.x, prevZ = b.pos.z, prevY = b.pos.y;
        if (b.mode === 'fly') {
          // Each bird keeps its place in the flock (a little drift) and keeps clear of the others
          wildTmpV.set(b.offset.x + Math.sin(t * 0.4 + b.phase) * 0.3, b.offset.y + Math.sin(t * 1.3 + b.phase) * 0.2, b.offset.z + Math.cos(t * 0.37 + b.phase) * 0.3).add(f.center);
          for (let j = 0; j < f.birds.length; j++) {
            if (j === bi) continue;
            const o = f.birds[j];
            wildTmpV2.copy(b.pos).sub(o.pos);
            const dd = wildTmpV2.length(), minGap = f.sp.lengthM * WILD_UPM * 2;
            if (dd < minGap && dd > 1e-4) wildTmpV.addScaledVector(wildTmpV2, (minGap - dd) / dd);
          }
          b.pos.lerp(wildTmpV, 1 - Math.exp(-2.6 * dt));
          // Never below the ground (or the water): a real climb at take-off
          const floor = Math.max(getAnalyticalGroundHeight(b.pos.x, b.pos.z), typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18) + 0.6 * WILD_UPM;
          if (b.pos.y < floor) b.pos.y = floor;
        } else if (b.mode === 'land') {
          // Swoop down, slowing as it arrives
          const to = wildTmpV.copy(b.land.p).sub(b.pos);
          const dist = to.length();
          if (dist < 0.04) { b.pos.copy(b.land.p); b.mode = 'down'; }
          else b.pos.addScaledVector(to.normalize(), Math.min(dist, Math.max(1.5, Math.min(f.sp.cruise * WILD_UPM, dist * 1.6)) * dt));
          if (b.land.kind === 'ground') { const floor = getAnalyticalGroundHeight(b.pos.x, b.pos.z); if (b.pos.y < floor) b.pos.y = floor; }
        } else if (b.mode === 'down' && b.land && b.land.kind === 'ground') {
          // Hop, hop, peck (robins and meadowlarks feed on the ground)
          if (!b.hop && Math.random() < dt * 0.35) {
            const a = Math.random() * Math.PI * 2, hl = f.sp.lengthM * WILD_UPM * 1.2;
            const hx = b.pos.x + Math.sin(a) * hl, hz = b.pos.z + Math.cos(a) * hl;
            if (wildSpotOk(hx, hz, 0.2)) {
              b.hopFrom.copy(b.pos);
              b.hopTo.set(hx, getAnalyticalGroundHeight(hx, hz), hz);
              b.hop = { t: 0 };
              f.hops++;
            }
          }
          if (b.hop) {
            b.hop.t = Math.min(1, b.hop.t + dt * 4);
            b.pos.lerpVectors(b.hopFrom, b.hopTo, b.hop.t);
            b.pos.y += Math.sin(b.hop.t * Math.PI) * f.sp.lengthM * WILD_UPM * 0.4;
            if (b.hop.t >= 1) b.hop = null;
          }
        }
        b.group.position.copy(b.pos);
        const mx = b.pos.x - prevX, mz = b.pos.z - prevZ;
        const prevH = b.heading;
        if (mx * mx + mz * mz > 1e-6) b.heading = wildDampAngle(b.heading, Math.atan2(mx, mz), 6, dt);
        else if (b.mode === 'down' && Math.random() < dt * 0.2) b.heading += randRange(-1.2, 1.2);
        const turnRate = wildDampAngle(0, b.heading - prevH, 100, 1) / Math.max(dt, 0.001);
        b.group.rotation.y = b.heading;
        b.group.rotation.x = b.mode === 'fly' || b.mode === 'land' ? Math.max(-0.4, Math.min(0.4, -(b.pos.y - prevY) / Math.max(dt, 0.001) * 0.08)) : 0;
        b.group.rotation.z = b.mode === 'fly' || b.mode === 'land' ? Math.max(-0.45, Math.min(0.45, -turnRate * 0.08)) : 0;
        if (!shown) continue;
        if (b.mode === 'down') {
          // Wings folded neatly along its flanks; pecking at the grass or looking around from the branch
          b.wingL.rotation.set(0.18, -1.15, -0.35);
          b.wingR.rotation.set(0.18, 1.15, 0.35);
          b.wingL.scale.set(0.68 * b.ws, 0.68, 0.68);
          b.wingR.scale.set(0.68 * b.ws, 0.68, 0.68);
          b.legs.visible = true;
          if (b.land && b.land.kind === 'ground') {
            const pk = Math.max(0, Math.sin(t * 2.2 + b.phase * 3));
            b.head.rotation.set(Math.pow(pk, 3) * 1.1, 0, 0);
          } else {
            b.head.rotation.set(f.roost ? 0.5 : -0.1, f.roost ? 0 : Math.sin(t * 0.9 + b.phase) * 0.9, 0); // roosting: head tucked down
          }
        } else {
          wildFlapPose(b, f, dt, t + b.phase);
          b.legs.visible = b.mode === 'land' && b.pos.distanceTo(b.land.p) < 1.2;
          b.head.rotation.set(0, 0, 0);
        }
      }
      if (f.mode === 'down' && f.birds.length) wildMaybeSighting(f.sp.name, f.birds[0].pos.x, f.birds[0].pos.z, env);
    }

// Swap a flock (out of sight) for one of this season's species
function wildReplaceFlock(f, inSeason, env) {
      const used = new Set(wildBirdFlocks.map(o => o.sp));
      const sp = inSeason.find(s => !used.has(s)) || inSeason[0];
      if (!sp) return;
      const start = f.center.clone();
      for (const b of f.birds) wildDisposeGroup(b.group);
      const nf = buildWildFlock(sp, wildFlockSize(env.dayOfYear), start);
      nf.seasonDay = env.dayOfYear;
      Object.assign(f, nf);
    }

// Hawks: soar in a thermal by day, climbing as they circle, then glide off to the next one; at night and in
// rain they glide to a tall tree and perch until morning
function updateWildHawk(h, t, dt, cam, env) {
      const daySoar = env.hour >= 9 && env.hour < 17.5 && !env.rain && !env.night;
      const speed = 9.5 * WILD_UPM; // airspeed (m/s converted)
      const gy = getAnalyticalGroundHeight(h.x, h.z);
      if (h.mode === 'soar') {
        h.ang += (speed / h.r) * dt;
        h.cx += 0.8 * WILD_UPM * dt * 0.4; h.cz += 0.8 * WILD_UPM * dt * 0.3; // the thermal drifts with the breeze
        const nx = h.cx + Math.cos(h.ang) * h.r, nz = h.cz + Math.sin(h.ang) * h.r;
        h.heading = Math.atan2(nx - h.x, nz - h.z);
        h.x = nx; h.z = nz;
        h.y = Math.min(140, h.y + h.climb * WILD_UPM * dt);
        h.legT -= dt;
        if (!daySoar && h.perchTree) { h.mode = 'glide'; h.target.copy(h.perch); h.toPerch = true; }
        else if (h.legT <= 0 || wildInBuilt(h.cx, h.cz, 40)) {
          // Glide to the next thermal over open country
          h.mode = 'glide';
          h.toPerch = false;
          const S = WILD_BIRD_SKY;
          h.target.set(randRange(S.minX - 60, S.maxX), 0, randRange(S.minZ - 80, S.maxZ - 10));
          h.target.y = getAnalyticalGroundHeight(h.target.x, h.target.z) + randRange(45, 70);
        }
      } else if (h.mode === 'glide') {
        wildTmpV.set(h.target.x - h.x, h.target.y - h.y, h.target.z - h.z);
        const dist = wildTmpV.length();
        if (dist < 1.5) {
          if (h.toPerch) { h.mode = 'perch'; h.x = h.target.x; h.y = h.target.y; h.z = h.target.z; }
          else { h.mode = 'soar'; h.cx = h.x - Math.cos(h.ang) * h.r; h.cz = h.z - Math.sin(h.ang) * h.r; h.legT = randRange(40, 90); }
        } else {
          wildTmpV.multiplyScalar(Math.min(dist, (h.toPerch && dist < 20 ? Math.max(2, dist) : speed) * dt) / dist);
          h.x += wildTmpV.x; h.y += wildTmpV.y; h.z += wildTmpV.z;
          h.heading = wildDampAngle(h.heading, Math.atan2(h.target.x - h.x, h.target.z - h.z), 2, dt);
          if (!h.toPerch && !daySoar && h.perchTree) { h.target.copy(h.perch); h.toPerch = true; }
        }
      } else if (h.mode === 'perch') {
        if (daySoar) {
          h.mode = 'glide'; h.toPerch = false;
          h.target.set(h.x + randRange(-30, 30), gy + 40, h.z + randRange(-40, -10));
        }
      }
      if (h.mode !== 'perch' && h.y < gy + 3) h.y = gy + 3;
      h.group.position.set(h.x, h.y, h.z);
      h.group.rotation.y = h.heading;
      h.group.rotation.z = h.mode === 'soar' ? -0.32 : 0; // banked in the circle
      const camDist = cam ? cam.distanceTo(h.group.position) : 0;
      h.group.visible = wildSeenAt(0.9, camDist);
      if (h.mode !== 'perch') wildMaybeSighting('hawk', h.x, h.z, env);
      if (!h.group.visible) return;
      if (h.mode === 'perch') {
        h.wingL.rotation.set(0, 1.35, -0.2); h.wingR.rotation.set(0, -1.35, 0.2); // wings folded along the back
        h.wingL.scale.set(0.55, 1, 1); h.wingR.scale.set(0.55, 1, 1);
      } else {
        // Soaring hawks hold their wings still with a slight dihedral, flapping only now and then (about 3 Hz, recall)
        const flap = h.mode === 'glide' && h.y < h.target.y - 2 ? Math.sin(t * 3 * Math.PI * 2) * 0.35 : 0.08;
        h.wingL.rotation.set(0, 0, flap); h.wingR.rotation.set(0, 0, -flap);
        h.wingL.scale.set(1, 1, 1); h.wingR.scale.set(1, 1, 1);
      }
    }

// --- The field guide (js/longterm-data.js): an animal he has really seen, once a day per species ----
const WILD_GUIDE_IDS = { hawk: 'red_tailed_hawk', deer: 'mule_deer', 'American robin': 'robin', 'Black-capped chickadee': 'chickadee', "Steller's jay": 'stellers_jay', 'Western meadowlark': 'meadowlark' };
function wildMaybeSighting(kind, x, z, env) {
      const id = WILD_GUIDE_IDS[kind];
      if (!id || wildSeenDay[id] === env.day || state.isSleeping) return;
      if (Math.hypot(x - state.botPos.x, z - state.botPos.z) > 35 * WILD_UPM) return; // he can make it out (35 m)
      if (env.dark > 0.6) return;
      wildRecordSighting(id, env);
    }

function wildRecordSighting(id, env) {
      wildSeenDay[id] = env.day;
      const api = typeof globalThis !== 'undefined' ? globalThis.keloLongTermApi : null;
      if (!api || typeof window === 'undefined' || !window.localStorage) return;
      try {
        const lt = api.loadLongTerm(window.localStorage);
        if (lt && api.recordFieldSighting(lt, id)) api.saveLongTerm(lt, window.localStorage);
      } catch (e) {}
    }

// --- Studying them ------------------------------------------------------------------------------
function wildStudySubject() {
      const kp = state.botPos;
      const all = [];
      for (const d of wildDeerHerd) if (d.mode !== 'flee') all.push({ kind: 'deer', d, x: d.x, z: d.z, dist: Math.hypot(d.x - kp.x, d.z - kp.z) });
      for (const f of wildBirdFlocks) {
        if (f.mode !== 'down' || f.roost) continue;
        const b = f.birds[0];
        all.push({ kind: 'bird', f, x: b.pos.x, z: b.pos.z, dist: Math.hypot(b.pos.x - kp.x, b.pos.z - kp.z), onTree: b.land && b.land.kind === 'tree' });
      }
      all.sort((a, b) => a.dist - b.dist);
      if (!all.length) return null;
      // Mostly the nearest, sometimes something he has not studied lately
      const seen = new Set((state.wildlifeNotes || []).slice(0, 3).map(n => n.species));
      return all.find(s => !seen.has(s.kind === 'deer' ? WILD_DEER_INFO.name : s.f.sp.name)) || all[0];
    }

function wildSubjectPos(s) {
      if (s.kind === 'deer') return { x: s.d.x, z: s.d.z };
      const b = s.f.birds[0];
      return { x: b.pos.x, z: b.pos.z };
    }

// A real fact about it: the Wikipedia summary through NetNode's lookup if it answers, else a built-in one
async function wildFactAbout(info) {
      if (typeof lookUpAnywhere === 'function') {
        try {
          const found = await Promise.race([lookUpAnywhere(info.wiki), new Promise(r => setTimeout(() => r(null), 6000))]);
          if (found && found.extract && found.extract.length > 60) {
            const sentences = found.extract.replace(/\s*\([^)]*\)/g, '').match(/[^.!?]+[.!?]+/g) || [found.extract];
            return { text: sentences.slice(0, 2).join(' ').trim(), source: 'wikipedia', title: found.title, url: found.url };
          }
        } catch (e) {}
      }
      return { text: info.fact, source: 'memory' };
    }

// His own notebook, if he owns one (a notebook, journal or field book from the Post Office or a gift)
function wildOwnedNotebookName() {
      if (typeof ownedItemNames !== 'function') return null;
      return ownedItemNames().find(n => /notebook|journal|field book|sketchbook/i.test(n)) || null;
    }

function wildNotebook() {
      const g = new THREE.Group();
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.3), new THREE.MeshStandardMaterial({ color: 0x2f6b4f, roughness: 0.8 }));
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.28), new THREE.MeshStandardMaterial({ color: 0xf8f4e8 }));
      pages.position.y = 0.025;
      g.add(cover, pages);
      g.rotation.x = -0.6;
      g.scale.setScalar(1.6);
      return g;
    }

// What he actually saw while watching (filled in by the study loop from the animals' real state)
function wildObservedLine(subject, stillThere, seen) {
      if (subject.kind === 'deer') {
        if (!stillThere) return 'I came in too fast and it bounded away with all four hooves in the air at once.';
        const bits = [];
        if (seen.bedded) bits.push('It was lying down in the grass, chewing its cud, with its head up.');
        else if (seen.grazed) bits.push('It kept grazing while I watched.');
        if (seen.lookedUp) bits.push(`It lifted its head and looked right at me ${seen.lookedUp > 1 ? seen.lookedUp + ' times' : 'once'}.`);
        bits.push('Its big ears kept turning toward every little sound.');
        if (seen.fawn) bits.push('There was a fawn with it, staying close by.');
        else if (seen.others) bits.push(`${seen.others === 1 ? 'Another deer was' : seen.others + ' other deer were'} feeding nearby.`);
        if (seen.antlers) bits.push(seen.antlers);
        return bits.join(' ');
      }
      if (!stillThere) return 'They all took off together the moment I got close, like one animal.';
      const n = subject.f.birds.length;
      if (seen.onTree) return `${n} of them sat in the outer branches of a tree${seen.headTurns ? ', turning their heads to look around' : ''}.`;
      return seen.hops ? `${n} of them were feeding on the ground. I counted ${seen.hops} hop${seen.hops === 1 ? '' : 's'} between pecks.` : `${n} of them were feeding on the ground, pecking at the grass.`;
    }

async function studyWildlife(originLabel = 'Studying Wildlife') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping || state.isCollectingMail) return false;
      if (!wildlifeGroup) buildWildlife3D();
      let subject = wildStudySubject();
      if (!subject) return false;
      state.isPracticing = true;
      try {
        const info = subject.kind === 'deer' ? WILD_DEER_INFO : subject.f.sp;
        const where = subject.kind === 'deer' ? subject.d.range.label : (subject.onTree ? 'a tree by the West Meadow' : 'the West Meadow grass');
        const factPromise = wildFactAbout(info);
        // Walk out normally until he is a long way off...
        let p = wildSubjectPos(subject);
        const awayX = state.botPos.x - p.x, awayZ = state.botPos.z - p.z, len = Math.hypot(awayX, awayZ) || 1;
        const approach = subject.kind === 'deer' ? 60 * WILD_UPM : 12 * WILD_UPM;
        state.currentLocKey = 'custom';
        state.customPlaceName = where;
        state.microPose = 'normal';
        state.moodEmoji = subject.kind === 'deer' ? '🦌' : '🐦';
        state.moodTitle = `Going to watch the ${info.name.toLowerCase().replace(/^american |^western /, '')}${subject.kind === 'bird' ? 's' : ''}`;
        state.speechBubble = subject.kind === 'deer' ? `There's a deer out on ${subject.d.range.label}. I want to watch it without scaring it.` : `Birds! I want to know what kind they are.`;
        renderAllUI();
        if (len > approach + 1) {
          state.targetPos = { x: p.x + (awayX / len) * approach, z: p.z + (awayZ / len) * approach };
          await waitForArrival(120000);
        }
        // ...then creep in slowly and quietly, and stop at a real watching distance
        wildQuiet = true;
        state.ridingSpeed = 0.3;
        state.moodTitle = 'Creeping up quietly';
        state.speechBubble = '(whispering) Slow steps. Slow steps. Don\'t scare them.';
        renderAllUI();
        p = wildSubjectPos(subject);
        const ax = state.botPos.x - p.x, az = state.botPos.z - p.z, al = Math.hypot(ax, az) || 1;
        const stop = subject.kind === 'deer' ? WILD_DEER.studyStop : WILD_BIRD_STUDY;
        if (al > stop + 0.5) {
          state.targetPos = { x: p.x + (ax / al) * stop, z: p.z + (az / al) * stop };
          await waitForArrival(60000);
          // (stopped on the way: too far off to watch or take notes)
          const q = wildSubjectPos(subject), still = subject.kind === 'deer' ? subject.d.mode !== 'flee' : subject.f.mode === 'down';
          if (still && Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) > stop * 2 + 4) {
            state.moodTitle = 'Could not get close enough to watch';
            state.speechBubble = "I can't get any closer from here. Another time.";
            renderAllUI();
            return false;
          }
        }
        state.ridingSpeed = 1;
        // Did they stay?
        const stillThere = subject.kind === 'deer' ? subject.d.mode !== 'flee' : subject.f.mode === 'down';
        p = wildSubjectPos(subject);
        wildStudyFace = Math.atan2(p.x - state.botPos.x, p.z - state.botPos.z);
        state.botRotY = wildStudyFace;
        state.targetPos = { x: state.botPos.x, z: state.botPos.z };
        state.microPose = 'crouch_inspect';
        const notebookName = wildOwnedNotebookName();
        if (notebookName && typeof setCarriedObject === 'function') setCarriedObject(wildNotebook());
        state.moodEmoji = '📝';
        state.moodTitle = stillThere ? (notebookName ? 'Watching and taking notes' : 'Watching closely') : 'They ran off...';
        state.speechBubble = stillThere
          ? (subject.kind === 'deer' ? '(whispering) Look at those ears. They turn on their own, like little satellite dishes.' : (subject.onTree ? '(whispering) They are sitting right out on the twigs.' : '(whispering) It tilts its head before it pecks. Is it listening for worms?'))
          : 'I came in too fast and they bolted. Next time, slower.';
        renderAllUI();
        // Watch for ten seconds, noting what really happens
        const seen = { lookedUp: 0, grazed: false, bedded: false, fawn: false, others: 0, hops: 0, onTree: Boolean(subject.onTree), headTurns: false, antlers: null };
        const hops0 = subject.kind === 'bird' ? subject.f.hops : 0;
        let headWasUp = subject.kind === 'deer' ? subject.d.neckPitch < 1 : false;
        for (let i = 0; i < 10; i++) {
          await new Promise(r => setTimeout(r, 1000));
          p = wildSubjectPos(subject);
          wildStudyFace = Math.atan2(p.x - state.botPos.x, p.z - state.botPos.z);
          if (subject.kind === 'deer') {
            const d = subject.d, up = d.neckPitch < 1;
            if (up && !headWasUp) seen.lookedUp++;
            headWasUp = up;
            if (d.mode === 'graze') seen.grazed = true;
            if (d.mode === 'bed' && d.lie > 0.6) seen.bedded = true;
          } else if (subject.onTree) seen.headTurns = true;
        }
        if (subject.kind === 'deer') {
          const d = subject.d;
          for (const o of wildDeerHerd) {
            if (o === d || Math.hypot(o.x - d.x, o.z - d.z) > 25 * WILD_UPM) continue;
            if (o.fawn || d.fawn) seen.fawn = true; else seen.others++;
          }
          if (d.antlers) {
            const a = wildAntlerStage(wildEnv.dayOfYear);
            seen.antlers = !a.show ? 'It was a buck, but it had already dropped its antlers for the winter.' : a.velvet ? 'It was a buck, and its new antlers were still in soft velvet.' : 'It was a buck with a full set of forked antlers.';
          }
        } else seen.hops = subject.f.hops - hops0;
        const fact = await factPromise;
        // His notes go in his diary and his field notes, and the reading in his web history
        if (!Array.isArray(state.wildlifeNotes)) state.wildlifeNotes = [];
        state.wildlifeNotes.unshift({ species: info.name, fact: fact.text.slice(0, 400), where, at: Date.now(), source: fact.source });
        if (state.wildlifeNotes.length > 30) state.wildlifeNotes.length = 30;
        if (fact.source === 'wikipedia' && Array.isArray(state.webHistory)) {
          state.webHistory.unshift({ query: `What is a ${info.name}?`, time: 'Just now', verdict: fact.text.slice(0, 200), hops: [{ title: fact.title, url: fact.url, extract: fact.text.slice(0, 280) }] });
          if (state.webHistory.length > 12) state.webHistory.length = 12;
        }
        const observed = wildObservedLine(subject, stillThere, seen);
        if (stillThere) wildRecordSighting(WILD_GUIDE_IDS[subject.kind === 'deer' ? 'deer' : info.name], wildEnv);
        state.wonderLevel = Math.min(100, state.wonderLevel + 12);
        state.happiness = Math.min(100, state.happiness + 8);
        state.calmLevel = Math.min(100, state.calmLevel + (stillThere ? 6 : 0));
        state.microPose = 'normal';
        state.moodEmoji = '✨';
        state.moodTitle = `Learned about the ${info.name.toLowerCase()}`;
        state.speechBubble = `I studied a ${info.name.toLowerCase()}. ${fact.text.split(/(?<=[.!?])\s/)[0]}`;
        state.changedLatelySummary = `Studied a ${info.name.toLowerCase()} in ${where} and ${notebookName ? `wrote notes in my ${notebookName.toLowerCase()}` : 'kept notes in my memory'}.`;
        wishDiary(originLabel, `${subject.kind === 'deer' ? '🦌' : '🐦'} Studying a ${info.name.toLowerCase()}`,
          `Dear Diary, I crept up on a ${info.name.toLowerCase()} in ${where} and watched for a while from about ${Math.round((subject.kind === 'deer' ? WILD_DEER.studyStop : WILD_BIRD_STUDY) / WILD_UPM)} metres away. ${observed} ${notebookName ? `I wrote it all in my ${notebookName.toLowerCase()}.` : 'I have no notebook, so I kept my notes in my memory.'} My notes say: ${fact.text}${fact.source === 'wikipedia' ? ' (I checked it on Wikipedia.)' : ''}`, where);
        if (typeof bumpLifeStat === 'function') bumpLifeStat('wildlifeStudied');
        showToast(`📝 Kelo-1 studied a ${info.name.toLowerCase()}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        wildQuiet = false;
        wildStudyFace = null;
        state.ridingSpeed = 1;
        if (state.microPose === 'crouch_inspect') state.microPose = 'normal';
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        state.isPracticing = false;
      }
    }
