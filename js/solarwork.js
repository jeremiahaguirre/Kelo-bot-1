// Kelo-bot-1 — js/solarwork.js
// Loaded after snowwork.js. He washes the solar panel on his house's roof (Jeremiah, 2026-12-21: "All of them") from
// a real 20 ft extension ladder with a 7 ft water-fed brush pole, its hose on the garden tap by the east wall
// (tools/blender/buildings/chore_handtools.py). The gear comes as one roof washing kit through the Post Office and
// hangs on that wall between times.
//
// The ladder goes from the wall in both his hands to its place, he pushes the fly section up three rungs, leans it on
// the roof's edge, opens the tap, takes the pole up with him and washes the panel in three lanes from the top down.
// The dust is a grid of cells on the panel; what the brush has passed is clean, and dust settles on it again.
//
// Not in winter (the tap is off, water would freeze on the glass and the rungs), rain or the dark.
//
// state.chores.solar: { at: when he washed last, before: the time before that, bits: the washed cells (hex) }
// state.chores.roofKit: 'post' (waiting at the Post Office) or 'wall'

const ROOF_KIT = { name: 'A roof washing kit', re: /\broof[- ]?washing kit\b/i };
const SOLAR_DIRTY_DAYS = 14;                 // game days from clean to as dusty as it gets
const SOLAR_RUNG = 0.3048 * CHORE_U;
const SOLAR_UP = 3;                          // rungs the fly section is pushed up
const SOLAR_TOP = 11;                        // the rung he works from, counted from the ground: the third from the top
const SOLAR_EDGE = { x: 4.85, y: HOUSE.floorY + HOUSE.wallH + 0.24 };   // the roof's east edge, house-local
const SOLAR_FOOT = 1.8;                      // the ladder's foot, out from under that edge (73 degrees)
const SOLAR_WALL = { x: HOUSE.w / 2, ladder: -0.6, pole: -2.8, reel: -2.1, reelY: 2.3, tap: 0.38, off: 0.50 };
const SOLAR_POLE = { len: 2.13 * CHORE_U, grip: 1.30 * CHORE_U, head: 0.10 * CHORE_U, side: 0.24, high: 1.28 };
const SOLAR_LZ = HOUSE_SOLAR.z - SOLAR_POLE.side;      // the ladder stands so that the pole points at the panel's middle
const SOLAR_LANES = [-0.40, 0, 0.40];
const SOLAR_GRID = { nx: 37, nz: 29 };
// His way home with it: down the lane between the parcel pad and the yard's bays (it led over the first bay, and any vehicle
// parked there stopped him: "way blocked", BUG-364)
// (he turns west a step past the pickup's bay: turned before it, the ladder's rear end swung through the pickup's bed for 36 s)
const SOLAR_HOME_WAY = [[20, 0.9], [19.6, -7.9], [8, -7.6], [-2.0, -7.2]];
const SOLAR_POST = { x: 16.19, z: 1.2 };     // between the windows of the Post Office's east wall

const solarKit = { ready: false, gripAt: SOLAR_POLE.grip, water: false, ladder: null, pole: null, reel: null, hose: null, tap: null, dust: null, dustAlpha: null, bits: null, wet: null };
const solarUp = { on: false, p: 0, yaw: 0, feet: 0, at: { x: 0, y: 0, z: 0, rotY: 0 }, from: { x: 0, y: 0, z: 0 } };
const solarBrush = { u: 0, v: 0, lift: 0.4, osc: 0 };
const solarV = new THREE.Vector3(), solarV2 = new THREE.Vector3(), solarV3 = new THREE.Vector3(), solarQ = new THREE.Quaternion(), solarQ2 = new THREE.Quaternion(),
  solarE = new THREE.Euler(0, 0, 0, 'YXZ'), solarM = new THREE.Matrix4(), solarX = new THREE.Vector3(), solarY = new THREE.Vector3(), solarZ = new THREE.Vector3();
const solarHands = { l: new THREE.Vector3(), r: new THREE.Vector3() }, solarOut = { l: null, r: null };

function solarStand() { return solarUp.on ? solarUp.at : typeof farmClimbStand === 'function' ? farmClimbStand() : null; }   // (or on the barn's ladder: js/farmbarnwork.js)
function ownsRoofKit() { return ownedItemNames().some(n => ROOF_KIT.re.test(n)); }
function solarSpot(x, z) { return { x: HOUSE.x + x, z: HOUSE.z + z }; }
const solarFootX = SOLAR_EDGE.x + SOLAR_FOOT;
function solarGround() { return solarKit.ground !== undefined ? solarKit.ground : (solarKit.ground = choreFloor(HOUSE.x + solarFootX, HOUSE.z + SOLAR_LZ)); }
// How far it leans (radians): the back of the fly section's rails rests on the roof's edge
function solarLean() {
      const H = SOLAR_EDGE.y - solarGround(), r = 0.011 * CHORE_U;
      return Math.atan(SOLAR_FOOT / H) + Math.asin(r / Math.hypot(SOLAR_FOOT, H));
    }

// --- Dust on the panel ------------------------------------------------------------------------------------------------
function solarLoad() {
      const n = Math.ceil(SOLAR_GRID.nx * SOLAR_GRID.nz / 8), S = choreState().solar;
      solarKit.bits = new Uint8Array(n);
      if (!S || typeof S !== 'object' || !Number.isFinite(S.at) || typeof S.bits !== 'string' || S.bits.length !== n * 2 || !/^[0-9a-f]+$/.test(S.bits)) { delete choreState().solar; return; }
      for (let i = 0; i < n; i++) solarKit.bits[i] = parseInt(S.bits.substr(i * 2, 2), 16);
    }
function solarStore() {
      const S = choreState().solar;
      if (S) S.bits = Array.from(solarKit.bits, b => (b < 16 ? '0' : '') + b.toString(16)).join('');
    }
function solarDustSince(t, now = Date.now()) { return Number.isFinite(t) && t > 0 ? Math.max(0, Math.min(1, (now - t) / (SOLAR_DIRTY_DAYS * WORLD_DAY_MS))) : 1; }
function solarWashed(c) { return (solarKit.bits[c >> 3] >> (c & 7) & 1) === 1; }
// How dusty the panel is on average, 0..1
function solarDirt() {
      const S = choreState().solar, all = SOLAR_GRID.nx * SOLAR_GRID.nz;
      if (!S) return 1;
      if (!solarKit.bits) solarLoad();
      let n = 0;
      for (let c = 0; c < all; c++) if (solarWashed(c)) n++;
      return (n * solarDustSince(S.at) + (all - n) * solarDustSince(S.before)) / all;
    }
// A spot on the glass: u along the panel (house x), v down its slope, up off it
function solarPanelPoint(u, v, up, out) {
      const P = HOUSE_SOLAR, s = Math.sin(P.tilt), c = Math.cos(P.tilt), n = up + 0.037;
      return out.set(HOUSE.x + P.x + u, HOUSE.floorY + HOUSE.wallH + P.up - s * v + c * n, HOUSE.z + P.z + c * v + s * n);
    }
function buildSolarDust() {
      const G = SOLAR_GRID, pos = [], col = [], idx = [];
      for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
        solarPanelPoint((i / (G.nx - 1) - 0.5) * 1.7, (j / (G.nz - 1) - 0.5) * 1.3, 0.006, solarV);
        pos.push(solarV.x, solarV.y, solarV.z);
        col.push(0.44, 0.40, 0.32, 0);
        if (i + 1 < G.nx && j + 1 < G.nz) { const a = j * G.nx + i, b = a + G.nx; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = solarKit.dust = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m.name = 'solarDust';
      m.userData.castLocked = m.userData.noShadow = true;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      scene.add(m);
    }
function solarDustPaint() {
      if (!solarKit.dust) return;
      const S = choreState().solar, a = solarDustSince(S && S.at), b = solarDustSince(S && S.before), C = solarKit.dust.geometry.attributes.color, G = SOLAR_GRID;
      for (let c = 0; c < G.nx * G.nz; c++) {
        const i = c % G.nx, j = Math.floor(c / G.nx);
        // (rain leaves it in runs down the slope, thicker at the low edge)
        C.setW(c, (S && solarWashed(c) ? a : b) * (0.36 + 0.05 * Math.sin(i * 0.9) + 0.04 * Math.sin(j * 0.5 + i * 0.35) + 0.16 * j / G.nz));
      }
      C.needsUpdate = true;
    }
// Wash what is under the brush (its middle at u, v)
// (from where it was a frame ago, u0: in a slow frame it moves more than its own width)
function solarWash(u, v, u0 = u) {
      const G = SOLAR_GRID;
      let any = false;
      for (let j = 0; j < G.nz; j++) {
        if (Math.abs((j / (G.nz - 1) - 0.5) * 1.3 - v) > 0.325) continue;
        for (let i = 0; i < G.nx; i++) {
          const c = j * G.nx + i;
          const x = (i / (G.nx - 1) - 0.5) * 1.7;
          if (x < Math.min(u, u0) - 0.09 || x > Math.max(u, u0) + 0.09 || solarWashed(c)) continue;
          solarKit.bits[c >> 3] |= 1 << (c & 7);
          solarKit.dust.geometry.attributes.color.setW(c, 0);
          any = true;
        }
      }
      if (any) solarKit.dust.geometry.attributes.color.needsUpdate = true;
    }

// --- Where each piece is --------------------------------------------------------------------------------------------
// Each piece: { g, mode, from, fromQ, k, ran, ms }; it eases from where it was into its new mode's pose
const solarPoses = {
  ladder: {
    // leaning on the wall, its feet 28 cm out (he can't stand closer to a wall than 0.6 m)
    wall: (P, Q) => solarAgainst(HOUSE.x + SOLAR_WALL.x, HOUSE.z + SOLAR_WALL.ladder, P, Q),
    post: (P, Q) => solarAgainst(SOLAR_POST.x, SOLAR_POST.z, P, Q),
    // upright in front of him, its feet just off the ground
    hands: (P, Q) => { const y = keloGroup.rotation.y; P.set(keloGroup.position.x + Math.sin(y) * 0.42, keloGroup.position.y + 0.12, keloGroup.position.z + Math.cos(y) * 0.42); Q.setFromEuler(solarE.set(0, y + Math.PI, 0)); },
    foot: (P, Q) => { P.set(HOUSE.x + solarFootX, solarGround(), HOUSE.z + SOLAR_LZ); Q.setFromEuler(solarE.set(0, Math.PI / 2, 0)); },
    lean: (P, Q) => { P.set(HOUSE.x + solarFootX, solarGround(), HOUSE.z + SOLAR_LZ); Q.setFromEuler(solarE.set(-solarLean(), Math.PI / 2, 0)); },
    // on his shoulder, on edge, his hand on the upper rail
    shoulder: (P, Q) => {
      const y = keloGroup.rotation.y, s = Math.sin(y), c = Math.cos(y), side = 0.49, back = 2.2;
      P.set(keloGroup.position.x + c * side - s * back, keloGroup.position.y + 1.46, keloGroup.position.z - s * side - c * back);
      // its y along his way, its x up, its z out to the side
      solarY.set(s, 0, c); solarX.set(0, 1, 0); solarZ.crossVectors(solarX, solarY);
      Q.setFromRotationMatrix(solarM.makeBasis(solarX, solarY, solarZ));
    }
  },
  pole: {
    // brush up, its butt on the ground 28 cm out, leaning on the wall
    wall: (P, Q) => {
      const x = HOUSE.x + SOLAR_WALL.x + 0.45, z = HOUSE.z + SOLAR_WALL.pole, a = 0.095;
      P.set(x - Math.sin(a) * SOLAR_POLE.len, choreFloor(x, z) + 0.03 + Math.cos(a) * SOLAR_POLE.len, z);
      Q.setFromEuler(solarE.set(Math.PI - a, Math.PI / 2, 0));
    },
    // upright beside him in one hand
    hand: (P, Q) => {
      const y = keloGroup.rotation.y, s = Math.sin(y), c = Math.cos(y);
      P.set(keloGroup.position.x + c * 0.43 + s * 0.30, keloGroup.position.y + 1.50 + SOLAR_POLE.grip, keloGroup.position.z - s * 0.43 + c * 0.30);
      Q.setFromEuler(solarE.set(Math.PI, y, 0));
    },
    // the brush on the glass, the pole through his hands
    work: (P, Q) => {
      const B = solarBrush;
      solarPanelPoint(B.u + B.osc * 0.22, B.v, SOLAR_POLE.head + B.lift, P);
      solarRear(solarV3);
      solarY.subVectors(solarV3, P).normalize();
      solarX.set(0, 0, 1).addScaledVector(solarY, -solarY.z).normalize();
      solarZ.crossVectors(solarX, solarY);
      Q.setFromRotationMatrix(solarM.makeBasis(solarX, solarY, solarZ));
    },
    kit: (P, Q) => solarOnLadder(0.09, 2.28, 0.09, Math.PI, 0, P, Q)
  },
  reel: {
    wall: (P, Q) => { P.set(HOUSE.x + SOLAR_WALL.x, SOLAR_WALL.reelY, HOUSE.z + SOLAR_WALL.reel); Q.setFromEuler(solarE.set(0, Math.PI / 2, 0)); },
    hands: (P, Q) => { const y = keloGroup.rotation.y; P.set(keloGroup.position.x + Math.sin(y) * 0.58, keloGroup.position.y + 1.35, keloGroup.position.z + Math.cos(y) * 0.58); Q.setFromEuler(solarE.set(0, y + Math.PI, 0)); },
    kit: (P, Q) => solarOnLadder(0, 1.12, 0.07, 0, 0, P, Q)
  }
};
function solarAgainst(wx, z, P, Q) {
      const x = wx + 0.45;
      P.set(x, choreFloor(x, z), z);
      Q.setFromEuler(solarE.set(-0.08, Math.PI / 2, 0));
    }
function solarOnLadder(x, y, z, rx, ry, P, Q) {
      const L = solarKit.ladder.g;
      P.set(x, y, z).multiplyScalar(CHORE_U).applyQuaternion(L.quaternion).add(L.position);
      Q.copy(L.quaternion).multiply(solarQ2.setFromEuler(solarE.set(rx, ry, 0)));
    }
// His rear hand on the pole at work, beside his ribs
function solarRear(out) {
      return out.set(keloGroup.position.x - 0.12 - solarBrush.osc * -0.10, keloGroup.position.y + SOLAR_POLE.high, keloGroup.position.z + SOLAR_POLE.side);
    }
function solarPlace(key, now) {
      const M = solarKit[key];
      solarPoses[key][M.mode](solarV, solarQ);
      if (key === 'pole' && M.mode === 'work') solarKit.gripAt = solarV3.distanceTo(solarV);   // (solarV3: his rear hand, from the pose)
      if (M.k < 1) {
        M.k = Math.min(1, M.ran() / M.ms);
        const e = M.k * M.k * (3 - 2 * M.k);
        if (key === 'ladder' && (M.mode === 'shoulder' || M.was === 'shoulder')) { solarSwing(M, M.mode === 'shoulder' ? e : 1 - e); return; }
        if (key === 'pole' && (M.mode === 'work' || M.was === 'work')) {
          // between his side and the glass the pole swings about his hand, which slides along it as it comes round
          const g1 = M.mode === 'work' ? solarKit.gripAt : SOLAR_POLE.grip;
          const h1 = solarV2.set(0, g1, 0).applyQuaternion(solarQ).add(solarV);
          solarKit.gripAt = M.grip + (g1 - M.grip) * e;
          M.g.quaternion.copy(M.fromQ).slerp(solarQ, e);
          M.g.position.set(0, -solarKit.gripAt, 0).applyQuaternion(M.g.quaternion).add(solarV.lerpVectors(M.fromH, h1, e));
          M.g.updateMatrixWorld(true);
          solarHeadTurn();
          return;
        }
        M.g.position.lerpVectors(M.from, solarV, e);
        M.g.quaternion.copy(M.fromQ).slerp(solarQ, e);
      } else { M.g.position.copy(solarV); M.g.quaternion.copy(solarQ); }
      M.g.updateMatrixWorld(true);
      if (key === 'pole') solarHeadTurn();
    }
// The brush lies flat on the glass at work; otherwise it is folded a little back
function solarHeadTurn() {
      const M = solarKit.pole, h = M.head;
      if (!h) return;
      const w = M.mode === 'work' ? M.k : M.was === 'work' && M.k < 1 ? 1 - M.k : 0;
      solarQ2.identity();
      if (w > 0) {
        solarE.set(HOUSE_SOLAR.tilt, 0, 0);
        solarQ.setFromEuler(solarE);                                    // the glass: its normal up y, its slope down z
        solarQ.multiply(solarQ2.setFromAxisAngle(solarY.set(0, 1, 0), -Math.PI / 2));   // (the brush's long side across the pole)
        solarQ2.copy(M.g.quaternion).invert().multiply(solarQ);
      }
      h.quaternion.setFromEuler(solarE.set(-0.35, 0, 0)).slerp(solarQ2, w * w * (3 - 2 * w));
    }
async function solarTo(key, mode, ms) {
      const M = solarKit[key];
      M.from.copy(M.g.position); M.fromQ.copy(M.g.quaternion);
      if (key === 'pole') {
        M.grip = M.mode === 'work' ? solarKit.gripAt : SOLAR_POLE.grip;
        M.fromH.set(0, M.grip, 0).applyQuaternion(M.fromQ).add(M.from);
        if (mode !== 'work' && M.mode !== 'work') solarKit.gripAt = SOLAR_POLE.grip;
      }
      M.was = M.mode; M.mode = mode; M.ran = keloClock(); M.ms = ms; M.k = 0;
      while (M.k < 1) await sleep(30);
    }
async function solarEase(ms, fn) {
      const ran = keloClock();
      for (let k = 0; k < 1;) { k = Math.min(1, ran() / ms); fn(k * k * (3 - 2 * k), k); await sleep(16); }
    }

// --- The hose: from the reel's lower side to the pole's butt, lying on the ground between ---------------------------
const SOLAR_HOSE = { n: 40, m: 6, r: 0.0095 * CHORE_U };
const solarHosePts = Array.from({ length: 7 }, () => new THREE.Vector3());
function buildSolarHose() {
      const H = SOLAR_HOSE, g = new THREE.BufferGeometry(), idx = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((H.n + 1) * H.m * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((H.n + 1) * H.m * 3), 3));
      for (let i = 0; i < H.n; i++) for (let j = 0; j < H.m; j++) { const a = i * H.m + j, b = i * H.m + (j + 1) % H.m; idx.push(a, b, a + H.m, b, b + H.m, a + H.m); }
      g.setIndex(idx);
      const m = solarKit.hose = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2e7d4f, roughness: 0.7, side: THREE.DoubleSide }));
      m.name = 'solarHose'; m.frustumCulled = false; m.castShadow = true;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      scene.add(m);
    }
function solarHoseShape() {
      const H = SOLAR_HOSE, p = solarHosePts, L = solarKit.pole.g, R = solarKit.reel.g, r = H.r;
      if (!solarKit.hose || !solarKit.hose.visible) return;
      const flo = (v) => { v.y = Math.max(v.y, choreFloor(v.x, v.z) + r); return v; };
      R.localToWorld(p[0].set(0.16, -0.17, 0.06));
      L.localToWorld(p[6].set(0, 2.13, 0));
      L.localToWorld(p[5].set(0, 2.13 + 0.16, 0)); p[5].y -= 0.05;
      // down the wall, over the grass in an easy curve, and up to him
      p[1].set(p[0].x + 0.14, p[0].y - 0.55, p[0].z);
      const d = Math.hypot(p[6].x - p[0].x, p[6].z - p[0].z), far = Math.min(1, d / 1.5), low = 1 - Math.min(1, d / 1.5);
      const gx = p[5].x + 0.12, gz = p[5].z - 0.10 * far;
      p[2].set(p[0].x + 0.35 * far + 0.1, low * 0.45 - 9 * far, p[0].z + (gz - p[0].z) * 0.15 - 0.25 * far); flo(p[2]);
      p[3].set((p[0].x + gx) / 2, low * 0.38 - 9 * far, (p[0].z + gz) / 2 - 0.35 * far); flo(p[3]);
      p[4].set(gx, low * 0.42 - 9 * far, gz); flo(p[4]);
      const A = solarKit.hose.geometry.attributes.position, N = solarKit.hose.geometry.attributes.normal;
      for (let i = 0; i <= H.n; i++) {
        const t = i / H.n * 6, s = Math.min(5, Math.floor(t)), k = t - s;
        const a = p[Math.max(0, s - 1)], b = p[s], c = p[s + 1], e = p[Math.min(6, s + 2)];
        // (the bend at a point is held to the shorter side's length, or a long side throws a loop into the short one)
        const L = b.distanceTo(c), m0 = Math.min(0.5, 1.1 * L / (a.distanceTo(c) || 1)), m1 = Math.min(0.5, 1.1 * L / (b.distanceTo(e) || 1)), k2 = k * k, k3 = k2 * k;
        const f = (q, w, x, y) => (2 * k3 - 3 * k2 + 1) * w + (k3 - 2 * k2 + k) * (x - q) * m0 + (3 * k2 - 2 * k3) * x + (k3 - k2) * (y - w) * m1;
        const dv = (q, w, x, y) => (6 * k2 - 6 * k) * w + (3 * k2 - 4 * k + 1) * (x - q) * m0 + (6 * k - 6 * k2) * x + (3 * k2 - 2 * k) * (y - w) * m1;
        solarV.set(f(a.x, b.x, c.x, e.x), f(a.y, b.y, c.y, e.y), f(a.z, b.z, c.z, e.z));
        if (s >= 1 && s <= 4) flo(solarV);
        solarY.set(dv(a.x, b.x, c.x, e.x), dv(a.y, b.y, c.y, e.y), dv(a.z, b.z, c.z, e.z)).normalize();
        solarX.set(0.31, 0.2, 0.93).cross(solarY).normalize();
        solarZ.crossVectors(solarX, solarY);
        for (let j = 0; j < H.m; j++) {
          const w = j / H.m * Math.PI * 2, cw = Math.cos(w), sw = Math.sin(w), o = i * H.m + j;
          const nx = solarX.x * cw + solarZ.x * sw, ny = solarX.y * cw + solarZ.y * sw, nz = solarX.z * cw + solarZ.z * sw;
          A.setXYZ(o, solarV.x + nx * r, solarV.y + ny * r, solarV.z + nz * r); N.setXYZ(o, nx, ny, nz);
        }
      }
      A.needsUpdate = N.needsUpdate = true;
    }

// --- The water: out of the brush, down the glass, off its low edge on to the roof -----------------------------------
const SOLAR_DROPS = 160;
function buildSolarWater() {
      const cv = document.createElement('canvas');      // a soft round drop
      cv.width = cv.height = 16;
      const cx = cv.getContext('2d'), gr = cx.createRadialGradient(8, 8, 1, 8, 8, 7);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 16, 16);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SOLAR_DROPS * 3).fill(-999), 3));
      const m = solarKit.wet = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe3ee, map: new THREE.CanvasTexture(cv), size: 0.055, transparent: true, opacity: 0.5, depthWrite: false }));
      m.name = 'solarWater'; m.frustumCulled = false; m.visible = false;
      m.userData = { d: new Float32Array(SOLAR_DROPS * 3).fill(9), n: 0, castLocked: true, noShadow: true };   // per drop: u, v, speed (v > 1 = gone)
      scene.add(m);
    }
function solarWaterStep(dt) {
      const W = solarKit.wet, D = W.userData.d, A = W.geometry.attributes.position, B = solarBrush;
      const run = solarKit.water && solarKit.pole.mode === 'work' && solarKit.pole.k >= 1 && B.lift < 0.05;
      if (run) for (let q = 0; q < 3; q++) {
        const o = (W.userData.n++ % SOLAR_DROPS) * 3;
        D[o] = B.u + B.osc * 0.22 + (Math.random() - 0.5) * 0.16; D[o + 1] = B.v + (Math.random() - 0.5) * 0.62; D[o + 2] = 0.35 + Math.random() * 0.5;
      }
      let live = 0;
      for (let o = 0; o < D.length; o += 3) {
        if (D[o + 1] > 1) continue;
        D[o + 1] += D[o + 2] * dt;
        const over = D[o + 1] - HOUSE_SOLAR.d / 2;
        solarPanelPoint(D[o], Math.min(D[o + 1], HOUSE_SOLAR.d / 2), 0.015, solarV);
        if (over > 0) { solarV.y -= over * 3; solarV.z += over * 0.3; if (solarV.y < SOLAR_EDGE.y) { D[o + 1] = 9; solarV.y = -999; } }
        if (D[o + 1] <= 1) live++;
        A.setXYZ(o / 3, solarV.x, solarV.y, solarV.z);
      }
      A.needsUpdate = true;
      W.visible = live > 0;
    }

// --- On the ladder --------------------------------------------------------------------------------------------------
// Where a foot rests at a level: 0 the ground, 1 the lowest rung, and so on
function solarLevel(l, out) {
      const a = solarLean(), gx = HOUSE.x + solarFootX, gy = solarGround();
      const rung = (n, o) => { const d = (n - 0.5) * SOLAR_RUNG; return o.set(gx - Math.sin(a) * d, gy + Math.cos(a) * d + 0.016 * CHORE_U, HOUSE.z + SOLAR_LZ); };
      if (l >= 1) return rung(l, out);
      rung(1, solarV2);
      out.set(solarUp.from.x - 0.15, solarUp.from.y, solarUp.from.z);
      return l <= 0 ? out : out.lerp(solarV2, l);
    }
function solarSmooth(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
// p: steps taken so far. Step n lifts one foot from level n - 1 to n + 1 while his weight goes up on the other
const solarFeetAt = { L: new THREE.Vector3(), R: new THREE.Vector3() };
function solarClimbPose() {
      const U = solarUp, p = Math.max(0, Math.min(SOLAR_TOP + 1, U.p)), n = Math.min(SOLAR_TOP, Math.floor(p)), e = solarSmooth(p - n);
      solarLevel(Math.max(0, n - 1 + e), solarV);
      U.at.x = solarV.x + 0.15; U.at.y = solarV.y; U.at.z = solarV.z;
      U.at.rotY = -Math.PI / 2 + U.yaw;
      const to = Math.min(SOLAR_TOP, n + 1), stay = Math.min(SOLAR_TOP, n), was = Math.max(0, n - 1);
      const mover = n % 2 ? solarFeetAt.R : solarFeetAt.L, other = n % 2 ? solarFeetAt.L : solarFeetAt.R;
      solarLevel(stay, other);
      if (was === to) mover.copy(other);
      else { solarLevel(was, mover); solarLevel(to, solarV); mover.lerp(solarV, e); }
      // (out past the rung between, and up over the one it goes to)
      mover.x += 0.17 * Math.sin(Math.PI * e); mover.y += 0.07 * Math.sin(Math.PI * e);
      for (const [f, s] of [[solarFeetAt.L, -1], [solarFeetAt.R, 1]]) { f.x += 0.10; f.y += KELO_IK.ankle; f.z += s * 0.13; }
    }
// His ankles there, after his pose is drawn up (js/kelo-ik.js keloIkSolve)
const solarPoleV = new THREE.Vector3(), solarQt = new THREE.Quaternion(), solarQa = new THREE.Quaternion();
function solarPutFeet(dt, U = solarUp, feet = solarFeetAt) {
      U.feet = dampTo(U.feet, U.on ? 1 : 0, 12, dt);
      if (!U.on || U.feet < 0.002) return;
      const yaw = keloGroup.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), P = keloGroup.position, k = keloGroup.scale.x || 1;
      for (const [f, hip, knee, foot] of [[feet.L, keloLeftLeg, keloLeftKnee, keloLeftFoot], [feet.R, keloRightLeg, keloRightKnee, keloRightFoot]]) {
        const dx = f.x - P.x, dz = f.z - P.z, T = solarV.set((dx * c - dz * s) / k, (f.y - P.y) / k, (dx * s + dz * c) / k);
        const turn = -U.yaw;                                             // (his toes stay toward the ladder when he twists)
        solarPoleV.set(Math.sin(turn), 0.2, Math.cos(turn));
        solarQa.copy(hip.quaternion);
        const kx = keloIkSolve(hip.position, T, KELO_THIGH, KELO_SHIN, solarPoleV, 1, solarQt);
        hip.quaternion.copy(solarQa).slerp(solarQt, U.feet);
        knee.rotation.set(knee.rotation.x + (kx - knee.rotation.x) * U.feet, 0, 0);
        solarQ.copy(hip.quaternion).multiply(knee.quaternion).invert();
        foot.quaternion.copy(solarQ.multiply(solarQ2.setFromAxisAngle(solarY.set(0, 1, 0), turn)));
      }
      keloGroup.updateMatrixWorld(true);
    }
// One hand goes from rung to rung in front of his chest, the other has the pole
function solarClimbHands() {
      const p = solarUp.p, n = Math.floor(p), lvl = q => Math.min(SOLAR_TOP + 2, Math.max(3, 3 + Math.floor(q / 2) * 2));
      const e = solarSmooth((p - n) * 2 - 0.5);
      solarLevel(lvl(n), solarHands.l); solarLevel(lvl(n + 1), solarV2.set(0, 0, 0));
      const to = solarV3.copy(solarV2);
      solarHands.l.lerp(to, e);
      solarHands.l.x += 0.10 * Math.sin(Math.PI * e) * (lvl(n) === lvl(n + 1) ? 0 : 1);
      solarHands.l.z -= 0.16;
      solarOut.l = solarHands.l;
      solarOut.r = solarPoleGrip(solarHands.r);
      return solarOut;
    }
function solarPoleGrip(out) { return solarKit.pole.g.localToWorld(out.set(0, solarKit.gripAt / CHORE_U, 0)); }
function solarPoleHand() { solarOut.l = null; solarOut.r = solarPoleGrip(solarHands.r); return solarOut; }
function solarWorkHands() {
      const g = solarKit.pole.g;
      solarPoleGrip(solarHands.r);
      solarHands.l.copy(solarY.set(0, -1, 0).applyQuaternion(g.quaternion)).multiplyScalar(0.33).add(solarHands.r);
      solarOut.l = solarHands.l; solarOut.r = solarHands.r;
      return solarOut;
    }
// Both hands on the ladder's rails, `d` units up it
let solarRailAt = 1.2;
function solarRails() {
      const g = solarKit.ladder.g;
      g.localToWorld(solarHands.l.set(0.215, solarRailAt / CHORE_U, 0.02)); g.localToWorld(solarHands.r.set(-0.215, solarRailAt / CHORE_U, 0.02));
      solarOut.l = solarHands.l; solarOut.r = solarHands.r;
      return solarOut;
    }
let solarFlyRung = 2;
function solarFlyHands() {
      const g = solarKit.ladder.g, y = (solarFlyRung + 0.5) * 0.3048 + solarKit.fly.position.y;
      g.localToWorld(solarHands.l.set(0.10, y, 0.045)); g.localToWorld(solarHands.r.set(-0.10, y, 0.045));
      solarOut.l = solarHands.l; solarOut.r = solarHands.r;
      return solarOut;
    }
// The ladder up on to his shoulder, or down off it: it turns about his right hand, which slides from the middle of a
// rung (k = 0, upright in front of him) to the upper rail (k = 1, on his shoulder)
const solarSwingAt = new THREE.Vector3(0, 1.3, 0), solarP0 = new THREE.Vector3(), solarQ0 = new THREE.Quaternion(), solarP1 = new THREE.Vector3(), solarQ1 = new THREE.Quaternion();
function solarSwingPoint(k) { return solarSwingAt.set(0.215 * k, (1.3 + (2.56 - 1.3) * k) / CHORE_U, 0); }
function solarSwing(M, k) {
      solarPoses.ladder.hands(solarP0, solarQ0); solarPoses.ladder.shoulder(solarP1, solarQ1);
      const h0 = solarV.copy(solarSwingPoint(0)).multiplyScalar(CHORE_U).applyQuaternion(solarQ0).add(solarP0);
      const h1 = solarV2.copy(solarSwingPoint(1)).multiplyScalar(CHORE_U).applyQuaternion(solarQ1).add(solarP1);
      M.g.quaternion.copy(solarQ0).slerp(solarQ1, k);
      M.g.position.copy(solarSwingPoint(k)).multiplyScalar(-CHORE_U).applyQuaternion(M.g.quaternion).add(h0.lerp(h1, k));
      M.g.updateMatrixWorld(true);
    }
function solarSwingHand() { solarOut.l = null; solarOut.r = solarKit.ladder.g.localToWorld(solarHands.r.copy(solarSwingAt)); return solarOut; }
async function solarShoulder(up) {
      solarSwingPoint(up ? 0 : 1);
      choreReach(solarSwingHand);
      await sleep(450);
      await solarTo('ladder', up ? 'shoulder' : 'hands', 1800);
      solarRailAt = 1.3;
      choreReach(up ? solarShoulderHand : solarRails);
      await sleep(400);
    }
function solarShoulderHand() { solarOut.l = null; solarOut.r = solarKit.ladder.g.localToWorld(solarHands.r.set(0.215, (2.2 + 0.36) / CHORE_U, 0)); return solarOut; }
function solarReelHands() {
      const g = solarKit.reel.g;
      g.localToWorld(solarHands.l.set(0.18, -0.06, 0.10)); g.localToWorld(solarHands.r.set(-0.18, -0.06, 0.10));
      solarOut.l = solarHands.l; solarOut.r = solarHands.r;
      return solarOut;
    }
function solarTapHand() { solarOut.l = null; solarOut.r = solarKit.tap.localToWorld(solarHands.r.set(0, 0.90, 0.02)); return solarOut; }

const solarClock = { t: 0, u: 0, v: null };
function solarFrame() {
      if (!solarKit.ready || !solarKit.ladder.g.visible) return;
      const now = performance.now(), dt = Math.min(0.1, (now - (solarClock.t || now)) / 1000);
      solarClock.t = now;
      if (choreRunning !== 'solar' && !solarKit.moved) return;
      solarKit.moved = choreRunning === 'solar';
      for (const k of ['ladder', 'pole', 'reel']) solarPlace(k, now);
      solarHoseShape();
      solarWaterStep(dt);
      if (solarUp.on) { solarClimbPose(); solarPutFeet(dt); }
      if (solarKit.water && solarKit.pole.mode === 'work' && solarKit.pole.k >= 1 && solarBrush.lift < 0.03) {
        const u = solarBrush.u + solarBrush.osc * 0.22;
        solarWash(u, solarBrush.v, solarClock.v === solarBrush.v ? solarClock.u : u);
        solarClock.u = u; solarClock.v = solarBrush.v;
      } else solarClock.v = null;
    }

// --- The job -------------------------------------------------------------------------------------------------------------
function solarDark() {
      const h = worldNow().hour;
      return h < 7 || h >= 20 || (typeof skyDarkness === 'function' && typeof skyMesh !== 'undefined' && skyMesh ? skyDarkness() > 0.5 : false);
    }
function solarWeather() {
      if (currentSeason() === 'Winter') return 'frost';
      if (typeof isRaining === 'function' && isRaining()) return 'rain';
      return solarDark() ? 'dark' : null;
    }
function solarBlocked() {
      const w = solarWeather();
      if (w) return w;
      if (!ownsRoofKit()) return 'no ladder';
      if (!solarKit.ready || choreState().roofKit !== 'wall') return 'not ready';
      return solarDirt() < 0.15 ? 'clean' : null;
    }
const SOLAR_WHY = {
  frost: 'Not in winter. The water would freeze on the panel and on the ladder\'s rungs, so the outside tap is shut until spring.',
  rain: 'Not in the rain. A wet ladder is slippery, and the rain is rinsing the panel for me.',
  dark: 'It\'s too dark to stand on a ladder. I\'ll wash the panel in daylight.',
  'not ready': 'I can\'t get at my ladder right now.',
  clean: 'The solar panel is still clean.'
};
function solarAskForKit() {
      const waiting = hasOpenRequest(r => ROOF_KIT.re.test(r.requestedGear || ''));
      const asked = waiting || addItemRequest(ROOF_KIT.name, 'tool', 'An extension ladder, a long brush pole and a garden hose. Dust lies thick on the panel on my roof, and I have nothing to reach it with.', 'Looking after the place');
      choreSay(waiting ? 'I don\'t have a roof washing kit yet. I\'ve asked for one, so I\'m waiting for it to come to the Post Office.'
        : asked ? 'I have no ladder and no long brush to reach the roof with. I\'ve written to ask for a roof washing kit.' : 'I\'d need a ladder and a long brush for that, and I don\'t have them.', 'Needs a roof washing kit', '📮');
    }
// Wash the solar panel. Returns { ok, reason }: ok only when the whole panel is washed and everything hangs on the wall again.
async function cleanTheSolarPanels(originLabel = 'Washing the Solar Panel') {
      if (choreRunning || !keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return { ok: false, reason: 'busy' };
      const no = solarBlocked();
      if (no) {
        if (no === 'no ladder') solarAskForKit(); else choreSay(SOLAR_WHY[no]);
        return { ok: false, reason: no };
      }
      solarBegin('beside my house');
      let why = 'way blocked', home = false;
      try {
        choreSay('The panel on my roof is dusty. I\'ll get the ladder.', 'Getting the ladder', '🪜');
        why = await solarSetLadder();
        if (!why) why = await solarFetchPole();
        if (!why) why = await solarScrub();
        home = await solarPutAway();
        if (!why && !home) why = 'could not put the ladder away';
        if (why) { if (SOLAR_WHY[why]) choreSay(SOLAR_WHY[why]); return { ok: false, reason: why }; }
        const C = choreState();
        C.last.solar = Date.now();
        C.counts.solar = (C.counts.solar || 0) + 1;
        state.happiness = Math.min(100, state.happiness + 5);
        choreSay('The solar panel shines again, and the ladder is back on its wall.', 'Washed the solar panel', '☀️');
        wishDiary(originLabel, '☀️ Washed the solar panel', 'Dear Diary, I leaned my ladder on the roof\'s edge, climbed up with the long brush and washed the dust off the solar panel. The water ran grey, then clear.', 'my house');
        return { ok: true, reason: '' };
      } finally { solarEnd(); }
    }
function solarBegin(place) {
      choreRunning = 'solar';
      state.isBusy = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = place;
      state.microPose = 'normal';
      solarClock.t = 0;
    }
function solarEnd() {
      solarStore();
      choreLetGo();
      solarKit.water = false;
      solarKit.moved = true;                    // (one more frame puts every piece in its place)
      choreRunning = null;
      state.isBusy = false;
      state.ridingSpeed = 1;
      savePersistentBrainState();
      renderAllUI();
    }
const solarWest = -Math.PI / 2;
async function solarGo(x, z, tol = 0.35) { const s = solarSpot(x, z); return choreGo(s.x, s.z, tol); }
async function solarStandAt(x, z, tol = 0.27) { const s = solarSpot(x, z); return choreStand(s.x, s.z, solarWest, tol); }
async function solarSetLadder() {
      const W = SOLAR_WALL;
      if (!(await solarGo(6.4, W.ladder)) || !(await solarStandAt(W.x + 0.20 + W.off, W.ladder))) return 'cannot reach the ladder';
      solarRailAt = 1.45;
      choreReach(solarRails);
      await sleep(700);
      await solarTo('ladder', 'hands', 700);
      state.ridingSpeed = CHORE_PACE;
      if (!(await solarGo(solarFootX + 1.0, W.ladder)) || !(await solarGo(solarFootX + 1.0, SOLAR_LZ, 0.25)) || !(await solarStandAt(solarFootX + 0.14, SOLAR_LZ, 0.18))) return 'way blocked';
      state.ridingSpeed = 1;
      await solarTo('ladder', 'foot', 700);
      choreSay('Up with the top half, and three rungs higher.', 'Setting up the ladder', '🪜');
      await solarFly(1);
      choreReach(solarRails);
      solarRailAt = 1.5;
      await sleep(600);
      const lean = solarTo('ladder', 'lean', 1800);
      await solarEase(1800, e => { solarRailAt = 1.5 - 0.2 * e; });
      await lean;
      await sleep(300);
      choreLetGo();
      return null;
    }
// The fly section, one rung at a time, both hands under its rung
async function solarFly(dir) {
      const f = solarKit.fly, R = 0.3048;
      for (let i = 0; i < SOLAR_UP; i++) {
        const y0 = f.position.y;
        solarFlyRung = Math.round((dir > 0 ? 0.75 : 1.05) / R - y0 / R);   // (a rung at his belt going up, at his chest coming down)
        choreReach(solarFlyHands);
        await sleep(450);
        await solarEase(650, e => { f.position.y = y0 + dir * R * e; });
      }
    }
async function solarFetchPole() {
      const W = SOLAR_WALL;
      if (!(await solarGo(solarFootX + 0.6, -2.9)) || !(await solarStandAt(W.x + 0.20 + W.off, W.reel - 0.30))) return 'cannot reach the tap';
      choreReach(solarTapHand);
      await sleep(900);
      solarKit.water = true;
      await sleep(400);
      choreLetGo();
      if (!(await solarStandAt(W.x + 0.20 + W.off, W.pole - 0.30))) return 'cannot reach the brush';
      choreReach(solarPoleHand);
      await sleep(700);
      await solarTo('pole', 'hand', 800);
      state.ridingSpeed = CHORE_PACE;
      if (!(await solarGo(solarFootX + 0.8, -2.8)) || !(await solarStandAt(solarFootX + 0.14, SOLAR_LZ, 0.18))) return 'way blocked';
      state.ridingSpeed = 1;
      return null;
    }
// How far along a job of `ms` he is, 0..1; a frame that hangs counts for 0.1 s at the most, so he never skips a rung
function solarSteps(ms) {
      let last = performance.now(), done = 0;
      return () => { const now = performance.now(); done += Math.min(100, now - last); last = now; return Math.min(1, done / ms); };
    }
async function solarClimb(up) {
      const U = solarUp, N = SOLAR_TOP + 1;
      if (up) { U.from.x = keloGroup.position.x; U.from.y = keloGroup.position.y; U.from.z = keloGroup.position.z; U.p = 0; U.yaw = 0; solarClimbPose(); U.on = true; }
      choreReach(solarClimbHands);
      await sleep(500);
      const go = solarSteps(N * 800);
      for (let k = 0; k < 1;) { k = go(); U.p = up ? N * k : N * (1 - k); await sleep(16); }
      if (!up) { U.on = false; U.feet = 0; choreReach(solarPoleHand); }
    }
async function solarScrub() {
      const B = solarBrush, U = solarUp, uw = HOUSE_SOLAR.w / 2 - 0.13;
      let why = solarWeather();
      if (why) return why;
      choreSay('One rung at a time.', 'Climbing the ladder', '🪜');
      await solarClimb(true);
      B.u = -uw; B.v = SOLAR_LANES[0]; B.lift = 0.45; B.osc = 0;
      choreReach(solarWorkHands);
      const turn = solarTo('pole', 'work', 1600);
      await solarEase(1600, e => { U.yaw = 0.5 * e; });
      await turn;
      const S = choreState(), last = S.solar;
      if (solarDustSince(last && last.at) > 0.1 || !last) { S.solar = { at: Date.now(), before: last ? last.at : 0, bits: '' }; solarKit.bits.fill(0); }   // (else he goes on where he stopped)
      choreSay('The water runs through the brush. Long strokes, from the top down.', 'Washing the solar panel', '🧽');
      for (let i = 0; i < SOLAR_LANES.length && !why; i++) {
        const u0 = B.u, v0 = B.v, l0 = B.lift;
        await solarEase(700, (e, k) => { B.u = u0 + (-uw - u0) * e; B.v = v0 + (SOLAR_LANES[i] - v0) * e; B.lift = l0 * (1 - e) + (i ? 0.12 * Math.sin(Math.PI * k) : 0); });
        B.lift = 0;
        const ms = 13000, go = solarSteps(ms);
        for (let k = 0; k < 1 && !why;) {
          k = go();
          B.u = -uw + 2 * uw * k;
          B.osc = Math.sin(k * ms / 1000 * 4.2) * Math.min(1, k * 8, (1 - k) * 8) * Math.min(1, (uw - Math.abs(B.u)) / 0.22 + 0.15);
          await sleep(16);
        }
        B.osc = 0;
        why = solarWeather();
      }
      solarStore();
      const l1 = B.lift;
      await solarEase(500, e => { B.lift = l1 + (0.45 - l1) * e; });
      choreReach(solarClimbHands);
      const back = solarTo('pole', 'hand', 1600);
      await solarEase(1600, e => { U.yaw = 0.5 * (1 - e); });
      await back;
      choreSay(why ? SOLAR_WHY[why] : 'Clean! Now down again, slowly.', 'Climbing down', '🪜');
      await solarClimb(false);
      return why;
    }
// Pole on its hooks, tap shut, ladder down and back on the wall: true when all of it hangs there
async function solarPutAway() {
      const W = SOLAR_WALL, L = solarKit.ladder;
      state.ridingSpeed = CHORE_PACE;
      if (solarKit.pole.mode !== 'wall') {
        if (!(await solarGo(solarFootX + 0.8, -2.8)) || !(await solarStandAt(W.x + 0.20 + W.off, W.pole - 0.30))) return false;
        await solarTo('pole', 'wall', 800);
        choreLetGo();
      }
      if (solarKit.water) {
        if (!(await solarStandAt(W.x + 0.20 + W.off, W.reel - 0.30))) return false;
        choreReach(solarTapHand);
        await sleep(900);
        solarKit.water = false;
        choreLetGo();
      }
      if (L.mode === 'wall') return true;
      if (L.mode === 'lean') {
        if (!(await solarGo(solarFootX + 0.8, -2.8)) || !(await solarStandAt(solarFootX + 0.14, SOLAR_LZ, 0.18))) return false;
        choreSay('The ladder comes down and goes home.', 'Putting the ladder away', '🪜');
        solarRailAt = 1.3;
        choreReach(solarRails);
        await sleep(700);
        const up = solarTo('ladder', 'foot', 1800);
        await solarEase(1800, e => { solarRailAt = 1.3 + 0.2 * e; });
        await up;
        await solarFly(-1);
        solarRailAt = 1.2;
        choreReach(solarRails);
        await sleep(500);
        await solarTo('ladder', 'hands', 600);
      }
      if (!(await solarGo(solarFootX + 1.0, W.ladder)) || !(await solarStandAt(W.x + 0.20 + W.off, W.ladder))) return false;
      solarRailAt = 1.45;
      await solarTo('ladder', 'wall', 800);
      await sleep(250);
      choreLetGo();
      return true;
    }

// The kit at the Post Office, brush and hose tied on the ladder: home on his shoulder, up against its wall, then the
// hose on its hook and the brush in its corner
async function solarBringHome() {
      if (!solarKit.ready || !ownsRoofKit() || choreState().roofKit !== 'post') return { ok: false, reason: 'nothing to bring' };
      if (choreRunning || !keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping) return { ok: false, reason: 'busy' };
      solarBegin('the wall of my house');
      const W = SOLAR_WALL, X = W.x + 0.2 + W.off, blocked = { ok: false, reason: 'way blocked' };
      try {
        choreSay('My roof washing kit is here! The ladder goes on my shoulder.', 'Bringing the ladder home', '📦');
        if (!(await choreGo(18.6, SOLAR_POST.z, 0.35)) || !(await choreStand(SOLAR_POST.x + 0.2 + W.off, SOLAR_POST.z, solarWest, 0.3))) return { ok: false, reason: 'cannot reach it' };
        solarRailAt = 1.45;
        choreReach(solarRails);
        await sleep(700);
        await solarTo('ladder', 'hands', 800);
        // clear of the wall, then up on his shoulder; the other way round at home
        if (!(await choreStand(19.2, SOLAR_POST.z, Math.PI, 0.3))) return blocked;
        await solarShoulder(true);
        state.ridingSpeed = 0.7;
        for (const [x, z] of SOLAR_HOME_WAY) if (!(await choreGo(x, z, 0.4))) return blocked;
        const out = solarSpot(7.2, W.ladder);
        if (!(await choreStand(out.x, out.z, Math.PI, 0.3))) return blocked;
        await solarShoulder(false);
        state.ridingSpeed = CHORE_PACE;
        if (!(await solarStandAt(X, W.ladder))) return blocked;
        solarRailAt = 1.45;
        await solarTo('ladder', 'wall', 800);
        state.ridingSpeed = 1;
        choreReach(solarReelHands);
        await sleep(700);
        await solarTo('reel', 'hands', 700);
        if (!(await solarStandAt(X, W.reel))) return blocked;
        await solarTo('reel', 'wall', 800);
        choreLetGo();
        if (!(await solarStandAt(X, W.ladder - 0.25))) return blocked;
        choreReach(solarPoleHand);
        await sleep(700);
        await solarTo('pole', 'hand', 900);
        if (!(await solarGo(5.9, W.pole - 0.30)) || !(await solarStandAt(X, W.pole - 0.30))) return blocked;
        await solarTo('pole', 'wall', 800);
        await sleep(250);
        choreLetGo();
        choreState().roofKit = 'wall';
        solarKit.hose.visible = true;             // (screwed on to the pole he has just set down)
        choreSay('There. Ladder, brush and hose, all on the wall beside my house.', 'Put up the roof washing kit', '🏡');
        return { ok: true, reason: '' };
      } finally { solarEnd(); }
    }
function solarSync() {
      const own = ownsRoofKit(), C = choreState();
      if (own && C.roofKit !== 'post' && C.roofKit !== 'wall') C.roofKit = 'post';
      if (!own) delete C.roofKit;
      if (!solarKit.ready) return;
      const wall = C.roofKit === 'wall', set = (k, m) => { solarKit[k].mode = m; solarKit[k].k = 1; };
      set('ladder', wall ? 'wall' : 'post'); set('pole', wall ? 'wall' : 'kit'); set('reel', wall ? 'wall' : 'kit');
      solarKit.fly.position.y = 0;
      for (const k of ['ladder', 'pole', 'reel']) { solarKit[k].g.visible = own; if (own) solarPlace(k, performance.now()); }
      solarKit.hose.visible = own && wall;
      if (own) solarHoseShape();
    }
function receiveRoofKit(name) {
      if (!ROOF_KIT.re.test(String(name || ''))) return;
      state.unstoredItems = state.unstoredItems.filter(n => !ROOF_KIT.re.test(n));
      solarSync();
      doWhenFree(() => solarBringHome(), { key: 'chore-home:roofkit' });
    }

function buildSolarWork() {
      if (solarKit.dust || typeof scene === 'undefined' || !scene || !terrainGroundMesh) return;
      solarLoad();
      buildSolarDust();
      solarDustPaint();
      buildSolarHose();
      solarKit.hose.visible = false;
      buildSolarWater();
      const piece = (key, file) => buildingModelFile(file).then(t => {
        if (!t) return null;
        const g = new THREE.Group();
        g.name = 'roofKit:' + key;
        g.scale.setScalar(CHORE_U);
        g.visible = false;
        if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(g);
        const c = t.clone();
        g.add(c);
        scene.add(g);
        solarKit[key] = { g, mode: 'wall', was: '', k: 1, ran: null, ms: 1, from: new THREE.Vector3(), fromQ: new THREE.Quaternion(), fromH: new THREE.Vector3(), grip: SOLAR_POLE.grip, head: key === 'pole' ? c.getObjectByName('head') : null };
        return c;
      });
      Promise.all([piece('ladder', 'chore-ladder.glb'), piece('pole', 'chore-brushpole.glb'), piece('reel', 'chore-hosereel.glb')]).then(([l, p, r]) => {
        if (!l || !p || !r) return;
        solarKit.fly = l.getObjectByName('fly');
        // the tap is the house's own: a standpipe under the reel, with or without the kit
        const tap = r.getObjectByName('tap');
        solarKit.tap = new THREE.Group();
        solarKit.tap.scale.setScalar(CHORE_U);
        solarKit.tap.position.set(HOUSE.x + SOLAR_WALL.x + SOLAR_WALL.tap, choreFloor(HOUSE.x + SOLAR_WALL.x + SOLAR_WALL.tap, HOUSE.z + SOLAR_WALL.reel), HOUSE.z + SOLAR_WALL.reel);
        solarKit.tap.rotation.y = Math.PI / 2;
        solarKit.tap.add(tap);
        scene.add(solarKit.tap);
        solarKit.tap.updateMatrixWorld(true);
        solarKit.ready = true;
        solarSync();
        if (ownsRoofKit() && choreState().roofKit === 'post') doWhenFree(() => solarBringHome(), { key: 'chore-home:roofkit', delayMs: 20000 });
      });
      keloEveryFrame(solarFrame);
      perfEvery(60000, () => { if (choreRunning !== 'solar') solarDustPaint(); });
      perfEvery(3000, () => {
        // (the roof goes see-through when he is indoors: the dust goes with it)
        solarKit.dust.visible = !state.roofCutaway;
        if (solarKit.ready && choreRunning !== 'solar' && solarKit.ladder.g.visible !== ownsRoofKit()) solarSync();
      });
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildSolarWork(); } catch (e) { console.warn('solar init', e); }
  }, 980));
}
