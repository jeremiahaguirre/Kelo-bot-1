// Kelo-bot-1 — js/planefield.js
// Loaded after planehaul.js. The flight as a real ultralight does it (PLANE-1): he taxies from the hangar's apron onto the field, turns
// into line, holds a moment, rolls 50 m with the tail coming up first, lifts off, climbs out straight, flies his tour (js/flight.js), comes
// down a long final onto the same strip, brakes, and taxies back to the apron.
//   PLANE_FIELDS       the strips: where they lie, the ways to and from them, how it flies there
//   planeFieldFor(p)   the field in front of the hangar at p, or null (then the old straight way out, js/assembly.js)
//   planeFieldPlan()   the whole way as one plan: taxi, roll, flight, landing, taxi
// Units (1.6 to the metre), units a second.
const PLANE_FIELDS = {
  // from the Workshop's hangar: along the shore, 38 m to the east and out over the lake, and in again over the lake (the only 60 m of flat open ground there;
  // the parked airplane trailer stands on it when it is at home: then he does not fly from here)
  ws: {
    name: 'the shore', hall: 'ws', from: [30.4, -4.8], round: 1,
    strip: { x: 34.2, z: 13.2, ux: 0.99828, uz: 0.05859, from: 0, to: 66, w: 10 },
    out: [[30.4, -2], [30.4, 12.98]],   // (his scooter's charger is 21, 5: the wing keeps clear of it)
    home: [],
    flight: { taxiR: 3.8, accel: 2.6, vRotate: 17.7, vTouch: 15, rollout: 56, stopAt: -3.8, final: 212 }
  },
  north: {
    name: 'the runway field', hall: 'north', from: [48.5, -147.2], round: -1,
    // (on the field's own centre line, where the real runway will lie one day)
    strip: { x: 10, z: -206, ux: 0, uz: -1, from: -10, to: 170, w: 22 },
    out: [[48.5, -149], [59, -160], [59, -178], [10, -193]],              // (round the parked trailer, 36.4, -168, and the pickup before it)
    home: [[10, -194], [59, -179], [59, -166], [48.5, -153.2]],
    marks: true
  },
  // from the big hangar's other build bay to the same strip, west of the parked pickup (he took off before the door, after 7.6 m)
  north4: {
    name: 'the runway field', hall: 'north', from: [19.5, -147.2], round: -1,
    strip: { x: 10, z: -206, ux: 0, uz: -1, from: -10, to: 170, w: 22 },
    out: [[19.5, -150], [6, -155], [4, -168], [6, -181], [10, -193]],
    home: [[10, -194], [6, -181], [4, -169], [7, -158], [19.5, -153.2]]
  }
};
// How it flies from a field: 45 km/h to lift off, 58 in the air, the climb and the glide of a real one
const PLANE_FIELD_FLIGHT = {
  cruise: 20, turnR: 50, vCruise: 26, accel: 2.5, vRotate: 20, vTouch: 17, climbLen: 125, glide: 0.16, flare: 14, stopAt: 6, rollout: 66,
  vTaxi: 5.5, taxiR: 8, taxiAcc: 1.1, taxiSide: 2.6, airAcc: 1, hold: 1.8,
  climbOut: 165, final: 232,      // (along the strip from where the roll starts: the first turn, the start of the last straight)
  tailUp: 0.085, wheelX: 0.88, tailX: 5.58,   // (rad; the main wheels ahead of the middle and the tail wheel behind it)
  clear: 10.5, side: 10           // over and beside everything it flies past: 6 m and a little
};

function planeFieldFor(p) {
      return (p && Object.values(PLANE_FIELDS).find(f => Math.hypot(f.from[0] - p.x, f.from[1] - p.z) < 2)) || null;
    }
// Is the runway being built on it now? (a finished one he flies from)
function planeFieldBusy(field) { return Boolean(field && field.hall === 'north' && typeof RUNWAY_FIELD !== 'undefined' && !RUNWAY_FIELD.developed && RUNWAY_FIELD.stage !== 'field'); }

// A way over the ground through corners, each rounded off (radius r, less where the legs are short)
function planeGroundLine(pts, r) {
      const out = [{ x: pts[0].x, z: pts[0].z }], leg = (a, b) => Math.hypot(b.x - a.x, b.z - a.z), d = 0.35;
      for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1], b = pts[i], c = pts[i + 1], la = leg(a, b), lb = leg(b, c), h0 = Math.atan2(b.x - a.x, b.z - a.z), h1 = Math.atan2(c.x - b.x, c.z - b.z), t = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0));
        if (Math.abs(t) < 0.01) { out.push({ x: b.x, z: b.z }); continue; }
        const tan = Math.tan(Math.abs(t) / 2), R = Math.min(r, Math.min(la, lb) * 0.49 / tan), s = Math.sign(t), p = { x: b.x - Math.sin(h0) * R * tan, z: b.z - Math.cos(h0) * R * tan }, n = Math.max(2, Math.ceil(Math.abs(t) * R / d));
        for (let k = 0; k <= n; k++) { const h = h0 + t * k / n; out.push({ x: p.x + s * R * (Math.cos(h0) - Math.cos(h)), z: p.z + s * R * (Math.sin(h) - Math.sin(h0)) }); }
      }
      const e = pts[pts.length - 1]; out.push({ x: e.x, z: e.z });
      return out;
    }
function planeLineLength(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); return L; }

// The whole way as one plan (js/assembly.js planeFromLine). again: { flown, heading, sRoll }: going round, on from there
function planeFieldPlan(field, start, tour, again) {
      const F = Object.assign({}, PLANE_FLIGHT, PLANE_FIELD_FLIGHT, field.flight), S = field.strip, u = { x: S.ux, z: S.uz }, w = { x: -u.z, z: u.x };
      const at = ([a, b]) => ({ x: S.x + u.x * a + w.x * b, z: S.z + u.z * a + w.z * b }), P = ([x, z]) => ({ x, z }), h = Math.atan2(u.x, u.z);
      let before, line;
      if (again) {
        before = again.flown;
        line = planeLinePoints(before[before.length - 1], again.heading, [at([F.final + 25, field.round * F.turnR * 1.3]), at([F.final, 0]), at([F.stopAt, 0])], F.turnR);
      } else {
        before = planeGroundLine([{ x: start.x, z: start.z }, ...field.out.map(P), at([0, 0])], F.taxiR);
        line = planeLinePoints(at([0, 0]), h, [at([F.climbOut, 0]), ...tour.map(p => ({ x: p.x, z: p.z })), at([F.final, 0]), at([F.stopAt, 0])], F.turnR);
      }
      const home = planeGroundLine([at([F.stopAt, 0]), ...field.home.map(P)], F.taxiR), L0 = planeLineLength(before), L1 = L0 + planeLineLength(line);
      const plan = planeFromLine([...before, ...line.slice(1), ...home.slice(1)], F);
      plan.sRoll = again ? again.sRoll : L0; plan.sLift = plan.sRoll + F.vRotate * F.vRotate / (2 * F.accel); plan.sStop = L1; plan.sTouch = L1 - F.rollout;
      plan.V = planeFieldSpeeds(plan, F);
      return Object.assign(plan, { field, start: at([0, 0]), u, tour });
    }
// How fast at every point of it: no faster than the bend, the ground or the air allow there, and never faster than it can get there or brake for what comes
function planeFieldSpeeds(plan, F) {
      const n = plan.X.length, V = new Float32Array(n), d = plan.STEP, H = i => Math.atan2(plan.X[Math.min(n - 1, i + 2)] - plan.X[Math.max(0, i - 2)], plan.Z[Math.min(n - 1, i + 2)] - plan.Z[Math.max(0, i - 2)]);
      const air = s => s > plan.sLift && s < plan.sTouch, roll = s => s >= plan.sRoll && s <= plan.sLift, land = s => s >= plan.sTouch && s <= plan.sStop;
      for (let i = 0; i < n; i++) {
        const s = i * d;
        if (air(s) || roll(s)) V[i] = F.vCruise;
        else if (land(s)) V[i] = F.vTouch;
        else { const t = Math.abs(manWrap(H(Math.min(n - 1, i + 3)) - H(Math.max(0, i - 3)))) / (6 * d); V[i] = Math.min(F.vTaxi, t > 0.01 ? Math.sqrt(F.taxiSide / t) : F.vTaxi); }
      }
      V[0] = 0; V[n - 1] = 0;
      if (plan.sRoll < plan.sStop) V[Math.min(n - 1, Math.ceil(plan.sRoll / d))] = 0;
      V[Math.min(n - 1, Math.round(plan.sTouch / d))] = F.vTouch;
      const brake = (F.vTouch * F.vTouch - F.vTaxi * F.vTaxi) / (2 * (F.rollout - 4));
      for (let i = 1; i < n; i++) { const s = i * d, a = air(s) ? F.airAcc : roll(s) ? F.accel : F.taxiAcc; V[i] = Math.min(V[i], Math.sqrt(V[i - 1] * V[i - 1] + 2 * a * d)); }
      for (let i = n - 2; i >= 0; i--) { const s = i * d, a = air(s) ? F.airAcc : land(s) ? brake : roll(s) ? 1e3 : F.taxiAcc; V[i] = Math.min(V[i], Math.sqrt(V[i + 1] * V[i + 1] + 2 * a * d)); }
      return V;
    }
// How it holds its nose on the ground: level on its three wheels; in the roll the tail comes up, then the nose
function planeGroundPitch(plan, s) {
      const F = plan.F, v = planeSpeedAt(plan, s);
      if (s < plan.sRoll || s > plan.sLift - 7) return 0;
      const k = Math.max(0, Math.min(1, (v / F.vRotate - 0.4) / 0.25));
      return -F.tailUp * k * k * (3 - 2 * k);
    }

// Before he climbs in: what stands on the way or the strip drives off to the side (as before the hangar, js/assembly.js)
function planeFieldLegs(field, start) {
      const S = field.strip, a = q => [S.x + S.ux * q, S.z + S.uz * q], F = Object.assign({}, PLANE_FIELD_FLIGHT, field.flight);
      const L = [[start.x, start.z], ...field.out, a(0), a(F.stopAt + F.rollout + 30)], M = [a(F.stopAt), ...field.home];
      return [L, M].flatMap(q => q.slice(1).map((p, i) => [{ x: q[i][0], z: q[i][1] }, { x: p[0], z: p[1] }]));
    }
async function planeFieldClear(v, field, start) {
      if (typeof smMakeWay !== 'function' || typeof vsTouches !== 'function') return true;
      const legs = planeFieldLegs(field, start), off = (x, z, r) => legs.every(([a, b]) => { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (L * L))); return Math.hypot(x - a.x - (b.x - a.x) * t, z - a.z - (b.z - a.z) * t) > 9.5 + r; });
      const inWay = () => [...new Set(legs.flatMap(([a, b]) => planeWayInWay(v, a, b)))], T = planeTrailer();
      if (T && inWay().includes(T.v.id)) { state.speechBubble = `The airplane trailer stands on the strip along ${field.name}, so I'm not flying from here today.`; renderAllUI(); return false; }
      return smMakeWay(inWay, off, 'my airplane');
    }

// --- The propeller: the blades while it turns slowly, a faint see-through disc above that (the eye no longer sees a blade by itself), and back
const PLANE_PROP = { from: 0.18, full: 0.42, seen: 0.5, shadow: 0.22 };   // (revs as a share of full; how strong the disc and its shadow are)
// How far the throttle is open: the disc, the wash and the sound follow the revs
function planeThrottle(u) {
      const f = u.flight, plan = f && f.plan; if (!plan || !plan.V) return f ? 1 : 0.34;
      return !f.lined ? (f.held > 1 ? 0.9 : 0.4) : f.s > plan.sTouch - 25 ? 0.36 : f.s > plan.sTouch - planeFinalLen(plan.F) ? 0.55 : f.phase === 'cruise' ? 0.85 : 1;
    }
// The stick and the throttle in his hands: back in the climb, over in the turn, the lever forward with the revs
const PLANE_STICK = { back: 0.55, over: 0.3, most: 0.2, lever: 0.45 }, _pfE = new THREE.Euler(), _pfQ = new THREE.Quaternion();
function planeControls(v, u, f) {
      const root = planeRoot(v), C = root && root.userData.controls; if (!C) return;
      const put = (o, x, z) => { if (o && o.userData.restQuaternion) o.quaternion.copy(o.userData.restQuaternion).multiply(_pfQ.setFromEuler(_pfE.set(x, 0, z))); }, lim = a => Math.max(-PLANE_STICK.most, Math.min(PLANE_STICK.most, a));
      const k = 0.08, S = f.stick || (f.stick = { x: 0, z: 0, t: 0 }), climb = f.phase === 'roll' ? -0.12 : f.shownPitch || 0;
      S.x += (lim((f.shownBank || 0) * PLANE_STICK.over) - S.x) * k; S.z += (lim(climb * PLANE_STICK.back) - S.z) * k; S.t += (planeThrottle(u) - S.t) * k;
      put(C.stick, S.x, S.z); put(C.throttle, 0, -PLANE_STICK.lever * (S.t - 0.4));
    }
let planePropMaps = null;
function planePropTextures() {
      if (planePropMaps) return planePropMaps;
      const N = 128, draw = px => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = (x + 0.5) / N * 2 - 1, Y = (y + 0.5) / N * 2 - 1; px(Math.hypot(X, Y), Math.atan2(Y, X), d.data, (y * N + x) * 4); } g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); };
      // (denser toward the hub, where the blades cover more of the round, a soft edge, and two broad lighter fans that turn slowly: the shimmer)
      const look = draw((r, a, D, i) => { const e = Math.max(0, Math.min(1, (1 - r) / 0.05)), k = e * Math.min(1, 0.34 + 0.2 / Math.max(0.2, r)) * (0.72 + 0.28 * Math.cos(2 * a)); D[i] = 205; D[i + 1] = 190; D[i + 2] = 168; D[i + 3] = 255 * k; });
      look.colorSpace = THREE.SRGBColorSpace;
      return (planePropMaps = { look });
    }
function planePropLook(u, revs, dt) {
      const prop = u.prop, k0 = Math.max(0, Math.min(1, (revs - PLANE_PROP.from) / (PLANE_PROP.full - PLANE_PROP.from))), k = k0 * k0 * (3 - 2 * k0);
      let P = prop.userData.look;
      if (!P) {
        if (!k || !prop.parent) return;
        const blades = [], box = new THREE.Box3(), at = new THREE.Matrix4(), home = new THREE.Matrix4(); let r = 0; prop.updateMatrixWorld(true); home.copy(prop.matrixWorld).invert();
        prop.traverse(o => { if (!o.isMesh || o.userData.vglbHidden || !o.visible) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(at.multiplyMatrices(home, o.matrixWorld)); const R = Math.max(box.max.y, -box.min.y, box.max.z, -box.min.z); if (R > 0.35) { blades.push(o); r = Math.max(r, R); } });
        if (!blades.length) return;
        blades.forEach(o => { o.material = o.material.clone(); o.userData.sharedMat = false; });
        const T = planePropTextures(), disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ map: T.look, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
        disc.customDepthMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
        // (only every fifth point of it throws a shadow, soft and faint on the ground; the renderer sets a depth material's own alpha map aside)
        disc.customDepthMaterial.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', `void main() {\n if (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > ${PLANE_PROP.shadow}) discard;`); };
        disc.customDepthMaterial.customProgramCacheKey = () => 'propeller-disc';
        disc.name = 'propeller disc'; disc.position.copy(prop.position); disc.castShadow = true; disc.userData.castLocked = true; disc.visible = false; prop.parent.add(disc);
        P = prop.userData.look = { blades, disc, k: -1, a: 0 };
      }
      if (k) { P.a += dt * 2.3; P.disc.rotation.x = P.a; P.disc.material.opacity = PLANE_PROP.seen * k * (0.93 + 0.07 * Math.sin(P.a * 5.1)); }
      if (k === P.k) return;
      P.k = k; P.disc.visible = k > 0;
      for (const o of P.blades) { o.visible = k < 0.99; o.castShadow = k < 0.6; const m = o.material, see = k > 0; if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true; } m.opacity = 1 - k; }
    }

// --- The strip in the grass: mown, and the ruts of the way to it. One still sheet over the ground
let planeStripMesh = null;
const PLANE_RUT = { half: 0.72, w: 0.42 };   // (the main wheels run 0.9 m apart; the tail wheel in the middle)
function planeStripAt(x, z) {   // 'mown', 'rut' or null
      const f = PLANE_FIELDS.north, S = f.strip;
      if (x < 0 || x > 66 || z > -145 || z < S.z - S.to || !planeStripMesh || !planeStripMesh.visible) return null;
      if (planeStripMesh.userData.ruts.has(`${Math.round(x)},${Math.round(z)}`)) return 'rut';
      return Math.abs(x - S.x) < S.w / 2 && z < S.z - S.from ? 'mown' : null;
    }
function buildPlaneStrip() {
      const f = PLANE_FIELDS.north, S = f.strip, pos = [], col = [], idx = [], ruts = new Set();
      const y = (x, z) => { const m = terrainMeshHeightAt(x, z); return (m === null ? getAnalyticalGroundHeight(x, z) : m) + 0.012; };
      const put = (x, z, c, a, up) => { pos.push(x, y(x, z) + (up || 0), z); col.push(c[0], c[1], c[2], a); return pos.length / 3 - 1; };
      const LIGHT = [0.36, 0.5, 0.16], DARK = [0.07, 0.17, 0.05], EARTH = [0.30, 0.235, 0.16], lanes = 8, lw = S.w / lanes, step = 2.5;
      for (let i = 0; i < lanes; i++) {   // (up and down with the mower: every other lane lies the other way)
        const x0 = S.x - S.w / 2 + i * lw, c = i % 2 ? LIGHT : DARK, n = Math.round((S.to - S.from) / step);
        for (let k = 0; k <= n; k++) {
          const z = S.z - S.from - k * step, a = 0.36 * Math.min(1, k / 2, (n - k) / 2), p = put(x0, z, c, a); put(x0 + lw, z, c, a);
          if (k < n) idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
        }
      }
      const F = PLANE_FIELD_FLIGHT, P = ([x, z]) => ({ x, z }), way = (pts, from, to) => {
        const L = planeGroundLine(pts, F.taxiR); let len = 0; const all = planeLineLength(L);
        for (const o of [-PLANE_RUT.half, 0, PLANE_RUT.half]) {
          len = 0; let last = -1; const w = o ? PLANE_RUT.w : PLANE_RUT.w * 0.55;
          for (let i = 0; i < L.length; i++) {
            if (i) len += Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z);
            if (i % 3 && i < L.length - 1) continue;
            const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], h = Math.atan2(b.x - a.x, b.z - a.z), nx = Math.cos(h), nz = -Math.sin(h);
            const al = 0.62 * Math.min(1, len / from, (all - len) / to) * (0.75 + 0.25 * Math.sin(len * 0.9 + o * 5)), X = L[i].x + nx * o, Z = L[i].z + nz * o;
            const p = put(X - nx * w, Z - nz * w, EARTH, 0, 0.006); put(X, Z, EARTH, Math.max(0, al), 0.006); put(X + nx * w, Z + nz * w, EARTH, 0, 0.006);
            if (o) ruts.add(`${Math.round(X)},${Math.round(Z)}`);
            if (last >= 0) idx.push(last, p, last + 1, last + 1, p, p + 1, last + 1, p + 1, last + 2, last + 2, p + 1, p + 2);
            last = p;
          }
        }
      }, a = q => ({ x: S.x + S.ux * q, z: S.z + S.uz * q });
      way([...f.out.map(P), a(0), a(70)], 3, 60);
      way([a(60), a(F.stopAt), ...f.home.map(P)], 50, 6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m.name = 'planeStrip grass'; m.receiveShadow = true; Object.assign(m.userData, { castLocked: true, noShadow: true, ruts });
      m.matrixAutoUpdate = false; m.updateMatrix();
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      scene.add(m); planeStripMesh = m; planeStripShow();
    }
// Under the snow in winter; gone once the runway is being built there
function planeStripShow() {
      if (!planeStripMesh) return;
      planeStripMesh.visible = currentSeason() !== 'Winter' && (typeof RUNWAY_FIELD === 'undefined' || (!RUNWAY_FIELD.developed && RUNWAY_FIELD.stage === 'field'));
    }
if (typeof choreTuftHeight === 'function') {
  const planeTuftBefore = choreTuftHeight;
  choreTuftHeight = function (x, z, h) { const k = z < -140 ? planeStripAt(x, z) : null; return k === 'rut' ? 0 : k ? Math.min(h, CHORE_TUFT_CUT) : planeTuftBefore(x, z, h); };
}
if (typeof window !== 'undefined' && typeof perfEvery === 'function') {
  perfEvery(4000, () => { if (typeof scene === 'undefined' || !scene || typeof terrainMeshHeightAt !== 'function') return; if (!planeStripMesh) { if (state.buildProjects && builtAirplane()) buildPlaneStrip(); } else planeStripShow(); });
}
