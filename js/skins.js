// Kelo-bot-1 — js/skins.js
// Loaded right after js/kelo-body.js. Kelo-1's skins: his Classic look and the original designs below.
// A skin only changes how he looks. His skeleton (keloGroup, keloBody, keloHead, the arm and leg
// joints) and every named part stay the same in every skin, so all animation code (js/animations.js,
// kelo-ik.js, kelo-mocap.js, kelo-clips.js, welding/workbench poses) works unchanged.
//
// A skin is { id, name, priceCents, currency, rarity, blurb, palette, shape, parts }:
//   palette      overrides for his materials by name (js/kelo-body.js KELO_MAT_DEFS: shell, cream,
//                cover, joint, rubber, seam, frame, amber, glass, visor, eye, eyeGlow, shine, cheek,
//                led, id), e.g. { shell: { color: 0xf2f4f7, roughness: 0.3 } }
//   parts(M, rig, add)  adds the skin's own meshes. add(bone, mesh) hangs a mesh in a "skin" group on
//                that bone (rig.head, rig.body, rig.lKnee, rig.lEye...), so it moves with him; the
//                groups are joined per material afterwards and hidden in the through-his-eyes view.
//   shape        his body's own shapes (js/kelo-body.js KELO_SHAPE_CLASSIC: head, face, eyes, ears,
//                torso, belly, pack, arm, leg, boot), so each skin is a differently built robot. The
//                bones are never moved or scaled: every skin moves exactly the same.
//
// Ownership lives in state.skins = { owned, equipped, purchases } (saved with everything else).
// Prices are placeholders for a future real store. Buying goes through one payment provider
// (skinPayment). Today that is mockPayment: a dev-mode free unlock that takes no money, and only
// while KELO_DEV_UNLOCK is on (Settings). See .claude/handoff.md for plugging in real payments.

const KELO_SKIN_RARITY = { standard: 'Standard', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };

// --- Small shape helpers for skin parts (built on the kelo-body.js helpers) -----------------------
// A cap: part of a sphere, its pole pointing along +z (rotate it to aim elsewhere)
function skinCapGeometry(r, theta, seg = 16) {
      return new THREE.SphereGeometry(r, seg, 8, 0, Math.PI * 2, 0, theta).rotateX(Math.PI / 2);
    }
// A ring standing round a limb at height y (the limb hangs along -y)
function skinLimbRing(r, tube, y, mat) {
      return keloMesh(new THREE.TorusGeometry(r, tube, 6, 24).rotateX(Math.PI / 2), mat, { pos: [0, y, 0], shadow: false });
    }
// A rounded tile stuck on a lathe surface (head or torso), facing out
function skinSurfaceTile(geo, mat, prof, sx, sz, y, phi, lift) {
      const at = keloOnSurface(keloProfileR(prof, y), y, phi, sx, sz, lift);
      const m = keloMesh(geo, mat, { shadow: false });
      m.position.copy(at.p);
      m.lookAt(at.p.clone().add(at.n));
      return m;
    }
const skinGlow = (color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

// --- The skins -------------------------------------------------------------------------------------
// A head or body profile made bigger (k across, ky up)
const skinScaleProfile = (profile, k, ky = k) => profile.map(([r, y]) => [r * k, y * ky]);
// A round head of radius r whose bottom dips `drop` below the neck joint (big chibi heads sit low)
function skinBallHead(r, drop = 0.05, squash = 1) {
      const p = [];
      for (let i = 0; i <= 12; i++) {
        const a = -Math.PI / 2 + Math.PI * i / 12;
        p.push([Math.max(0, Math.cos(a) * r), -drop + (Math.sin(a) + 1) * r * squash]);
      }
      p[0][0] = 0; p[12][0] = 0;
      return p;
    }
// A tube along a curve whose radius goes from r0 at the root to r1 at the tip
function skinTaperTube(curve, r0, r1, seg = 48, radial = 12) {
      const g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
      const pos = g.attributes.position, ring = radial + 1, v = new THREE.Vector3();
      for (let i = 0; i <= seg; i++) {
        const c = curve.getPointAt(i / seg), rad = r0 + (r1 - r0) * Math.pow(i / seg, 0.85);
        for (let j = 0; j < ring; j++) {
          const k = i * ring + j;
          v.set(pos.getX(k), pos.getY(k), pos.getZ(k)).sub(c).multiplyScalar(rad).add(c);
          pos.setXYZ(k, v.x, v.y, v.z);
        }
      }
      g.computeVertexNormals();
      return g;
    }
// Stick a mesh on a lathe shape at (y, phi), facing out
function skinOnShape(mesh, prof, sx, sz, y, phi, lift) {
      const at = keloOnSurface(keloProfileR(prof, y), y, phi, sx, sz, lift);
      mesh.position.copy(at.p);
      mesh.lookAt(at.p.clone().add(at.n));
      return mesh;
    }

// A toothed gear, flat, facing +z
function skinGearGeometry(r, teeth, depth, hole = 0.3) {
      const sh = new THREE.Shape(), n = teeth * 4;
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2, out = (i % 4 === 1 || i % 4 === 2) ? r : r * 0.82;
        if (i === 0) sh.moveTo(Math.cos(a) * out, Math.sin(a) * out); else sh.lineTo(Math.cos(a) * out, Math.sin(a) * out);
      }
      const h = new THREE.Path(); h.absarc(0, 0, r * hole, 0, Math.PI * 2, true); sh.holes.push(h);
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 });
      g.translate(0, 0, -depth / 2);
      return g;
    }
// A starfield with soft nebula clouds, drawn once per build (a fixed seed, so every build looks the same)
function skinStarTexture() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const g = c.getContext('2d');
      let seed = 1337; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const bg = g.createLinearGradient(0, 0, 512, 256); bg.addColorStop(0, '#120a2e'); bg.addColorStop(0.5, '#241052'); bg.addColorStop(1, '#0b1a3a');
      g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
      [['rgba(255,80,200,0.45)', 120, 90, 110], ['rgba(80,200,255,0.4)', 360, 150, 130], ['rgba(160,90,255,0.45)', 250, 60, 90], ['rgba(255,140,90,0.25)', 440, 70, 70]].forEach(([col, x, y, r]) => {
        const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, 512, 256);
      });
      for (let i = 0; i < 420; i++) {
        const x = rnd() * 512, y = rnd() * 256, r = rnd() < 0.08 ? 1.6 : 0.7;
        g.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.5})`;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    }
const skinNow = () => performance.now() / 1000;

// --- What a skin is made of ------------------------------------------------------------------------------
// The shared surfaces of js/surfaces.js (leather, canvas, copper...) and a few only his skins have, drawn here once.
// uv: the shared surface whose real size it is laid out at. He is built once before those files are there (as the
// page loads): that figure is plain, and is dressed again as soon as they are.
const SKIN_DRAWN = {
  // carbon fibre: 2 x 2 twill, each tow catching the light its own way
  carbon: { uv: 'vinyl', rough: 0.34, metal: 0.35, bump: 0.4, draw: (g, N) => { const c = N / 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const up = ((x + y) & 3) < 2, G = up ? g.createLinearGradient(x * c, 0, x * c + c, 0) : g.createLinearGradient(0, y * c, 0, y * c + c), [a, b] = up ? ['#8a8f98', '#ffffff'] : ['#1c1f24', '#5a606a']; G.addColorStop(0, a); G.addColorStop(0.5, b); G.addColorStop(1, a); g.fillStyle = G; g.fillRect(x * c, y * c, c, c); } } },
  // clear ice: pale, with white fracture lines and trapped air
  ice: { uv: 'leather', rough: 0.08, metal: 0, bump: 1.2, draw: (g, N, r) => { g.fillStyle = '#dff3ff'; g.fillRect(0, 0, N, N); for (let i = 0; i < 26; i++) { let x = r() * N, y = r() * N; g.strokeStyle = `rgba(${i % 3 ? '255,255,255' : '120,185,225'},${0.25 + r() * 0.6})`; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 90, y += (r() - 0.5) * 90); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(r() * N, r() * N, 0.6 + r() * 1.8, 0, 7); g.fill(); } } },
  // overlapping scales, a lighter lip on each
  scales: { uv: 'leather', rough: 0.34, metal: 0.35, bump: 2, draw: (g, N) => { const c = N / 8; g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, N, N); for (let y = 9; y >= -1; y--) for (let x = -1; x < 9; x++) { const cx = (x + (y & 1 ? 0.5 : 0)) * c + c / 2, cy = y * c, G = g.createRadialGradient(cx, cy, c * 0.1, cx, cy + c * 0.2, c * 0.95); G.addColorStop(0, '#8d8d8d'); G.addColorStop(0.75, '#ffffff'); G.addColorStop(1, '#5a5a5a'); g.fillStyle = G; g.beginPath(); g.ellipse(cx, cy + c * 0.25, c * 0.52, c * 0.85, 0, 0, 7); g.fill(); } } },
  // hammered metal: shallow round dents
  hammered: { uv: 'rubber', rough: 0.3, metal: 0.95, bump: 1.2, draw: (g, N, r) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, N, N); for (let i = 0; i < 90; i++) { const x = r() * N, y = r() * N, R = 14 + r() * 12; for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) { const G = g.createRadialGradient(x + ox - 3, y + oy - 3, 1, x + ox, y + oy, R); G.addColorStop(0, 'rgba(165,165,165,0.8)'); G.addColorStop(0.8, 'rgba(235,235,235,0.7)'); G.addColorStop(1, 'rgba(235,235,235,0)'); g.fillStyle = G; g.beginPath(); g.arc(x + ox, y + oy, R, 0, 7); g.fill(); } } } },
  // volcanic glass: black with curved, shell-like chips
  obsidian: { uv: 'leather', rough: 0.06, metal: 0.1, bump: 2.2, draw: (g, N, r) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, N, N); for (let i = 0; i < 34; i++) { const x = r() * N, y = r() * N, R = 20 + r() * 46; for (let k = 4; k > 0; k--) { g.fillStyle = `rgba(${k % 2 ? '255,255,255' : '70,70,80'},0.28)`; g.beginPath(); g.arc(x, y, R * k / 4, 0, 7); g.fill(); } } } }
};
const skinTextures = {};
function skinTexture(key, w, h, draw) { // drawn once, kept for good: never thrown away with a skin
      if (skinTextures[key]) return skinTextures[key];
      const c = document.createElement('canvas'); c.width = w; c.height = h; let seed = 41 + key.length * 977 + key.charCodeAt(0);
      draw(c.getContext('2d'), w, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.userData.shared = true;
      return skinTextures[key] = t;
    }
function skinSurfacesReady() { try { return typeof SURFACES === 'object' && typeof surfaceDrawnTex === 'object'; } catch (e) { return false; } }
let skinPlainYet = false;
function skinSurface(mat, key) {
      mat.userData.skinSurface = key;
      if (!skinSurfacesReady()) { skinPlainYet = true; return mat; }
      const D = SKIN_DRAWN[key];
      if (!D) return surfaceDress(mat, key);
      const t = skinTexture(key, 256, 256, D.draw);
      mat.map = t; mat.bumpMap = t; mat.bumpScale = D.bump; mat.roughness = D.rough; if (D.metal) mat.metalness = D.metal;
      mat.userData.lookWear = true;
      return mat;
    }
// A material for a skin's own part. extra: anything the material takes ({ side, clearcoat, emissive... }); clearcoat or transmission makes it the physical kind
function skinStuff(key, color, extra = {}) {
      const Kind = extra.clearcoat !== undefined || extra.sheen !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
      return skinSurface(new Kind({ color, ...extra }), key);
    }
// Real-size texture coordinates on everything under root that is made of such a surface (1.6 units a metre)
const _skinUvScale = { x: 0.625, y: 0.625, z: 0.625 };
function skinSurfaceUVs(root) {
      if (!skinSurfacesReady()) return;
      const done = new Map();
      root.traverse(o => {
        const key = o.isMesh && o.material.userData && o.material.userData.skinSurface; if (!key || o.userData.uvDone) return;
        const D = SKIN_DRAWN[key], k = D ? D.uv : key; let g = done.get(o.geometry);
        if (!g) done.set(o.geometry, g = surfaceUVs(o.geometry, k, _skinUvScale));
        if (o.geometry !== g) o.geometry = g;
      });
    }
// The first figure was built before the surfaces were there: dress him again, once
function skinDressLate() {
      if (!skinPlainYet || !skinSurfacesReady() || !keloSkinBuilt || !keloGroup || !keloGroup.parent) return;
      skinPlainYet = false; equipKeloSkinLook(keloSkinBuilt.skin);
    }
function skinDressSoon() { // once, when every script has run
      if (typeof document !== 'undefined' && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', skinDressLate, { once: true }); else setTimeout(skinDressLate, 0);
    }

// --- Sculpted parts ---------------------------------------------------------------------------------------
// A blade growing up +y from the origin, facing +z: a petal, feather, leaf or flame. w: half width, cup: how hollow,
// curl: how far the tip leans back (-z), wave: how it snakes; shape: 'petal' | 'feather' | 'leaf' | 'flame'
const SKIN_BLADES = { petal: v => Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)), 0.7), feather: v => Math.pow(Math.max(0, 1 - Math.pow(v, 7)), 0.6) * (0.35 + 0.65 * keloSmooth(0, 0.45, v)), leaf: v => Math.pow(Math.sin(Math.PI * Math.pow(0.03 + v * 0.97, 0.75)), 0.9), flame: v => (1 - v) * (0.55 + 1.7 * v * (1 - v) * 1.6) };
function skinBlade(len, w, o = {}) {
      const prof = SKIN_BLADES[o.shape || 'petal'], cup = o.cup === undefined ? 0.25 : o.cup, curl = o.curl || 0, wave = o.wave || 0;
      return keloGrid(o.nu || 4, o.nv || 8, (u, v) => { const k = u * 2 - 1, W = w * prof(v); return [k * W + wave * Math.sin(v * 5) * v, len * v * (1 - 0.25 * Math.abs(curl) * v), cup * W * k * k - curl * len * v * v]; });
    }
// Many shapes as one: [[geometry, position, rotation, scale]...] (the first geometry's attributes)
function skinMerge(list) {
      const g = new THREE.Group(), m = new THREE.MeshBasicMaterial();
      list.forEach(([geo, p, r, k]) => { const o = keloMesh(geo, m, { pos: p || [0, 0, 0], rot: r || [0, 0, 0], shadow: false }); if (k) o.scale.set(...(Array.isArray(k) ? k : [k, k, k])); o.updateMatrix(); g.add(o); });
      keloJoinRigid(g, new Set());
      const out = g.children[0].geometry; m.dispose(); return out;
    }
// A colour run along v (root to tip), as a shared picture; a: how solid, 0..1, at each stop
function skinRamp(key, stops) { return skinTexture('ramp-' + key, 8, 128, (g, N) => { const G = g.createLinearGradient(0, 128, 0, 0); stops.forEach(([at, c]) => G.addColorStop(at, c)); g.fillStyle = G; g.fillRect(0, 0, 8, 128); }); }
// Something that glows in the colours of a picture, whatever the light
const skinLit = (map, extra = {}) => new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...extra });
// A tube through points (his body's or head's space)
const skinPipe = (pts, r, mat, seg = 20, radial = 8) => keloMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, radial, false), mat);
// How far he is into his step, 0 at rest
const skinStride = R => R.lLeg ? Math.min(1, Math.abs(R.lLeg.rotation.x - R.rLeg.rotation.x)) : 0;
// A part that moves by itself: kept out of the joining, told to the skin change
function skinMoving(bone, obj, add) { obj.userData.moving = obj.userData.moving || 'own'; add(bone, obj); return obj; }

// A shoulder part that leans only part of the way with his arm (k: 0 stays with the arm, 1 stays level), so it never
// turns into his chest or neck as he lifts it
function skinLean(R, arm, k, add) {
      const g = new THREE.Group(); g.userData.moving = 'lean'; add(R[arm], g); (R.leans = R.leans || []).push([g, arm, k]); return g;
    }
// Every frame, for the skin he wears: what leans, what hangs, then the skin's own moving parts
function skinFrame(skin, R, dt = 1 / 60) {
      if (R.leans) for (const [g, arm, k] of R.leans) { g.quaternion.copy(R[arm].quaternion).invert(); if (k < 1) { const q = g.quaternion; q.set(q.x * k, q.y * k, q.z * k, q.w * k + (1 - k) * (q.w < 0 ? -1 : 1)).normalize(); } }
      if (R.cloths) for (const m of R.cloths) skinClothFrame(R, m, dt);
      if (skin.update) skin.update(R, dt);
    }

// --- Cloth that hangs on him --------------------------------------------------------------------------
// A skirt, coat or cape: a grid (keloGrid: u across, v down) whose top row is sewn on. Every column hangs from there,
// keeps its length, and lies on his legs wherever they are: it folds over his knees when he sits and swings with his step.
// o: { gap, legs (radius added), swing, back: only pushed away behind him }
function skinCloth(mesh, o = {}) {
      mesh.userData.moving = 'cloth'; mesh.userData.cloth = o; mesh.frustumCulled = false;
      return mesh;
    }
const _skC = { seg: new Float32Array(42), M: null, B: null, v: null };
function skinClothFrame(R, mesh, dt = 1 / 60) {
      const C = _skC, o = mesh.userData.cloth, G = mesh.geometry, P = G.attributes.position, Nn = G.attributes.normal, nu = o.nu, nv = o.nv, w = nu + 1;
      if (!C.M) { C.M = new THREE.Matrix4(); C.B = new THREE.Matrix4(); C.v = new THREE.Vector3(); }
      if (o.geo !== G) { o.geo = G; o.base = P.array.slice(); o.at = 0; o.sum = NaN; }
      // his legs in his body's own space: hip, knee, ankle of the left, the right and the line between them
      const S = C.seg, sides = [[R.lLeg, R.lKnee, R.lFoot], [R.rLeg, R.rKnee, R.rFoot]];
      R.body.updateMatrix(); C.B.copy(R.body.matrix).invert();
      let sum = 0;
      for (let k = 0; k < 2; k++) {
        C.M.copy(C.B); for (let j = 0; j < 3; j++) { const b = sides[k][j]; b.updateMatrix(); C.M.multiply(b.matrix); const e = C.M.elements, i = k * 9 + j * 3; S[i] = e[12]; S[i + 1] = e[13]; S[i + 2] = e[14]; sum += e[12] * 3.1 + e[13] * 7.7 + e[14] * 5.3; }
      }
      const now = performance.now(), blend = now - o.at < 100 && o.at ? 1 - Math.exp(-dt * 16) : 1; o.at = now;
      const still = Math.abs(sum - o.sum) < 1e-4; if (still && (o.calm = (o.calm || 0) + 1) > 40) return; if (!still) o.calm = 0;
      o.sum = sum;
      for (let i = 0; i < 9; i++) S[18 + i] = (S[i] + S[9 + i]) / 2;
      const g = o.gap === undefined ? 0.02 : o.gap, L = R.S.leg, rT = Math.max(L.thigh[0], L.hip) + g, rS = Math.max(L.shin[0], L.shin[1], L.knee) + g + (o.legs || 0);
      const step = Math.min(1, Math.abs(R.lLeg.rotation.x - R.rLeg.rotation.x)), swing = (o.swing === undefined ? 0.12 : o.swing) * step, base = o.base, A = P.array, floor = Math.min(S[7], S[16]) - R.ankleY + 0.02;
      for (let i = 0; i <= nu; i++) {
        let px = base[i * 3], py = base[i * 3 + 1], pz = base[i * 3 + 2]; A[i * 3] = px; A[i * 3 + 1] = py; A[i * 3 + 2] = pz;
        for (let j = 1; j <= nv; j++) {
          const a = (j * w + i) * 3, b = a - w * 3; let dx = base[a] - base[b], dy = base[a + 1] - base[b + 1], dz = base[a + 2] - base[b + 2] - swing * j / nv * 0.12; const len = Math.hypot(base[a] - base[b], base[a + 1] - base[b + 1], base[a + 2] - base[b + 2]);
          let x = px + dx, y = py + dy, z = pz + dz;
          for (let it = 0; it < 3; it++) {
            for (let q = 0; q < 6; q++) {
              const s = (q / 2 | 0) * 9 + (q % 2) * 3, r = q % 2 ? rS : rT, ax = S[s], ay = S[s + 1], az = S[s + 2], ex = S[s + 3] - ax, ey = S[s + 4] - ay, ez = S[s + 5] - az;
              const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez)));
              let nx = x - ax - ex * t, ny = y - ay - ey * t, nz = z - az - ez * t, d = Math.hypot(nx, ny, nz);
              if (d >= r) continue;
              // pushed out on the side this column hangs on, not through to the other
              const sx = base[a], sz = base[a + 2], sl = Math.hypot(sx, sz) || 1; if (nx * sx + nz * sz < 0 && ny <= 0) { nx = sx / sl; ny = 0.2; nz = sz / sl; d = Math.hypot(nx, ny, nz); }
              if (d < 1e-5) { nx = sx / sl; nz = sz / sl; ny = 0; d = 1; }
              x = ax + ex * t + nx / d * r; y = ay + ey * t + ny / d * r; z = az + ez * t + nz / d * r;
            }
            const ux = x - px, uy = y - py, uz = z - pz, ul = Math.hypot(ux, uy, uz) || 1; x = px + ux / ul * len; y = py + uy / ul * len; z = pz + uz / ul * len;
          }
          if (y < floor) y = floor;
          if (blend < 1) { x = A[a] + (x - A[a]) * blend; y = A[a + 1] + (y - A[a + 1]) * blend; z = A[a + 2] + (z - A[a + 2]) * blend; }
          A[a] = px = x; A[a + 1] = py = y; A[a + 2] = pz = z;
        }
      }
      const wrap = o.closed, N = Nn.array;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const l = (j * w + (i ? i - 1 : wrap ? nu - 1 : 0)) * 3, r = (j * w + (i < nu ? i + 1 : wrap ? 1 : nu)) * 3, u = ((j ? j - 1 : 0) * w + i) * 3, d = ((j < nv ? j + 1 : nv) * w + i) * 3, k = (j * w + i) * 3;
        const x1 = A[r] - A[l], y1 = A[r + 1] - A[l + 1], z1 = A[r + 2] - A[l + 2], x2 = A[d] - A[u], y2 = A[d + 1] - A[u + 1], z2 = A[d + 2] - A[u + 2];
        const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, m = Math.hypot(nx, ny, nz) || 1; N[k] = nx / m; N[k + 1] = ny / m; N[k + 2] = nz / m;
      }
      P.needsUpdate = Nn.needsUpdate = true;
    }
// A cloth from f(u, v) in his body's space
function skinHang(R, add, nu, nv, f, mat, o = {}) { const m = skinCloth(keloMesh(keloGrid(nu, nv, f, o.closed), mat), { nu, nv, ...o }); add(R.body, m); (R.cloths = R.cloths || []).push(m); return m; }

const KELO_SKINS = [
  {
    id: 'classic', name: 'Classic', priceCents: 0, currency: 'USD', rarity: 'standard',
    blurb: 'His own round teal body, cream panels and headphone ears.',
    palette: {}, shape: null, parts: null, view: { yaw: 0.35, elev: 0.08 }
  },
  {
    id: 'explorer', name: 'Explorer', priceCents: 99, currency: 'USD', rarity: 'standard',
    blurb: 'Heavy field armour: a huge dome helmet with stacked ear modules and twin aerials, big shoulder pads and gauntlets, a wide hip plate on wheel joints and big shin shells.',
    view: { yaw: 0.12, elev: -0.05 },
    palette: {
      shell: { color: 0xf3f4f5, metalness: 0.05, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2 },
      cream: { color: 0xe9ebee, roughness: 0.45 },
      cover: { color: 0x2c2f34, metalness: 0.4, roughness: 0.5 },
      joint: { color: 0x2a2d32, metalness: 0.45, roughness: 0.45 },
      rubber: { color: 0x1a1c1f },
      seam: { color: 0x9aa1a8 },
      frame: { color: 0x8c949c, metalness: 0.7 },
      amber: { color: 0xf09a2a, emissive: 0x3a1800, emissiveIntensity: 0.3 },
      glass: { color: 0x12161c },
      eye: { color: 0x6ff4ff },
      eyeGlow: { color: 0x2fd8ff, opacity: 0.55 },
      led: { color: 0x6ff4ff }
    },
    idColor: '#38d6f5',
    shape: {
      head: { kind: 'lathe', profile: [[0, -0.06], [0.22, -0.05], [0.36, 0.03], [0.45, 0.16], [0.49, 0.31], [0.5, 0.44], [0.48, 0.57], [0.42, 0.68], [0.32, 0.76], [0.17, 0.81], [0, 0.825]], sx: 1.1, sz: 1.0 },
      face: null, mouth: true, cheeks: false,
      eyes: { y: 0.24, phi: 0.27, r: 0.075, mouthDy: 0.13, lift: 0.03 },
      ears: 'none', antenna: false, neck: false,
      torso: { kind: 'lathe', profile: [[0, 0.16], [0.2, 0.17], [0.255, 0.24], [0.275, 0.35], [0.275, 0.46], [0.25, 0.54], [0.18, 0.6], [0.09, 0.635], [0, 0.645]], sx: 1.12, sz: 0.88 },
      belly: { yc: 0.4, hy: 0.04, phi: 0.2 },
      pack: { w: 0.3, h: 0.28, d: 0.1 },
      pelvis: { profile: [[0, -0.2], [0.14, -0.195], [0.25, -0.15], [0.285, -0.07], [0.28, 0.01], [0.22, 0.06], [0, 0.07]], sx: 1.14, sz: 0.9 },
      pelvisMat: 'shell',
      arm: { kind: 'capsule', shoulder: 0.07, upper: [0.05, 0.047], upperMat: 'joint', elbow: 0.06, fore: [0.112, 0.1] },
      leg: { kind: 'capsule', hip: 0.08, thigh: [0.07, 0.065], thighMat: 'joint', knee: 0.075, shin: [0.13, 0.112] },
      boot: { kind: 'box', w: 0.14, h: 0.1, l: 0.25, toe: 0.06, sole: 0.03 }
    },
    parts(M, R, add) {
      const cyan = skinGlow(0x5ff0ff, 1), dark = M.joint;
      const H = R.headProfile, sx = R.HSX, sz = R.HSZ;
      // the face: a slightly raised plate low on the dome, with deep dark sockets for the eyes
      add(R.head, keloMesh(keloPatchGeometry(H, sx, sz, { yc: 0.21, hy: 0.17, phi: 0.78 }, 0.006, 0.15), M.cream, { shadow: false }));
      [-1, 1].forEach(s => add(R.head, skinOnShape(keloMesh(new THREE.CircleGeometry(0.105, 28), M.glass, { shadow: false }), H, sx, sz, 0.24, s * 0.27, 0.022)));
      // a sensor bar on the forehead (cyan behind dark glass) and panel seams over the dome
      const bar = skinOnShape(new THREE.Group(), H, sx, sz, 0.5, 0, 0.004);
      bar.add(keloMesh(keloRoundedBox(0.2, 0.07, 0.03, 0.03, 0.008), dark, { shadow: false }));
      bar.add(keloMesh(keloRoundedBox(0.15, 0.03, 0.012, 0.012, 0.004), cyan, { pos: [0, 0, 0.016], shadow: false }));
      add(R.head, bar);
      [0.38, 0.62].forEach(y => add(R.head, keloSeamRing(H, y, sx, sz, M, 0.005)));
      [[-0.55, 0.62], [0.55, 0.62], [-0.9, 0.42], [0.9, 0.42]].forEach(([ph, y]) => add(R.head, skinOnShape(keloMesh(new THREE.CircleGeometry(0.022, 12), ph > 0 ? M.amber : M.frame, { shadow: false }), H, sx, sz, y, ph, 0.006)));
      // stacked ear modules: a grey drum, a white ring, a dark lens with a cyan centre
      [-1, 1].forEach(s => {
        const x = s * R.earX;
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 32).rotateZ(Math.PI / 2), dark, { pos: [x + s * 0.0, 0.33, -0.02] }));
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 32).rotateZ(Math.PI / 2), M.shell, { pos: [x + s * 0.075, 0.33, -0.02] }));
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 28).rotateZ(Math.PI / 2), dark, { pos: [x + s * 0.12, 0.33, -0.02] }));
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24).rotateZ(Math.PI / 2), cyan, { pos: [x + s * 0.152, 0.33, -0.02], shadow: false }));
        // a thin aerial from each upper corner
        const ae = keloMesh(new THREE.CylinderGeometry(0.009, 0.012, 0.42, 6), M.frame, { pos: [s * 0.36, 0.86, -0.08], shadow: false });
        ae.rotation.z = -s * 0.12;
        add(R.head, ae);
      });
      // dark mechanical neck and waist: stacked rings
      [0.62, 0.66, 0.7].forEach(y => add(R.body, keloMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), dark, { pos: [0, y, 0] })));
      [0.08, 0.12, 0.16].forEach((y, i) => add(R.body, (() => { const m = keloMesh(new THREE.CylinderGeometry(0.19 - i * 0.01, 0.19 - i * 0.01, 0.035, 22), dark, { pos: [0, y, 0] }); m.scale.set(1.1, 1, 0.85); return m; })()));
      // chest: a cyan light slot and two bolts
      add(R.body, skinOnShape(keloMesh(keloRoundedBox(0.12, 0.035, 0.014, 0.016, 0.004), cyan, { shadow: false }), R.torsoProfile, R.TSX, R.TSZ, 0.47, 0, 0.006));
      [-1, 1].forEach(s => add(R.body, skinOnShape(keloMesh(new THREE.CircleGeometry(0.02, 12), dark, { shadow: false }), R.torsoProfile, R.TSX, R.TSZ, 0.52, s * 0.6, 0.005)));
      // big rounded shoulder pads
      const pad = skinCapGeometry(0.16, 1.25).rotateX(-Math.PI / 2);
      ['lArm', 'rArm'].forEach(k => { const m = keloMesh(pad, M.shell, { pos: [0, 0.01, 0] }); m.scale.set(1, 0.95, 1.05); add(R[k], m); });
      // gauntlet cuffs and a dark wrist
      ['lElbow', 'rElbow'].forEach(k => {
        add(R[k], skinLimbRing(0.1, 0.012, -0.05, M.seam));
        add(R[k], keloMesh(new THREE.CylinderGeometry(0.075, 0.09, 0.05, 18), dark, { pos: [0, -0.285, 0] }));
      });
      // dark wheels at the hips
      ['lLeg', 'rLeg'].forEach((k, i) => {
        const s = i ? 1 : -1;
        add(R[k], keloMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 26).rotateZ(Math.PI / 2), dark, { pos: [s * 0.15, -0.02, 0] }));
        add(R[k], keloMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.075, 16).rotateZ(Math.PI / 2), M.frame, { pos: [s * 0.152, -0.02, 0] }));
      });
      // shin shells: a seam, a hatch and an orange tag on each
      ['lKnee', 'rKnee'].forEach(k => {
        add(R[k], skinLimbRing(0.128, 0.008, -0.12, M.seam));
        add(R[k], keloMesh(keloRoundedBox(0.06, 0.03, 0.012, 0.01, 0.003), M.amber, { pos: [0.03, -0.3, 0.118], shadow: false }));
      });
      // feet: two toe blocks on each, with orange tips
      ['lFoot', 'rFoot'].forEach(k => [-1, 1].forEach(t => {
        add(R[k], keloMesh(keloRoundedBox(0.11, 0.08, 0.1, 0.03, 0.01), M.shell, { pos: [t * 0.068, -R.ankleY + 0.07, 0.34] }));
        add(R[k], keloMesh(keloRoundedBox(0.09, 0.03, 0.02, 0.01, 0.004), M.amber, { pos: [t * 0.068, -R.ankleY + 0.05, 0.395], shadow: false }));
      }));
    }
  },
  {
    id: 'twirl', name: 'Twirl', priceCents: 199, currency: 'USD', rarity: 'epic',
    blurb: 'A giant glossy pearl head with swirls on the crown, two thick curled horns and huge glowing almond eyes, on a tiny dark body in a flared white dress, with thin glowing limbs and white shoes.',
    view: { yaw: -0.35, elev: 0.0 },
    palette: {
      shell: { color: 0xf2f3f6, metalness: 0.35, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 },
      cream: { color: 0xf4f5f8, metalness: 0.2, roughness: 0.2, clearcoat: 1 },
      cover: { color: 0x1b2230, metalness: 0.4, roughness: 0.3, clearcoat: 0.6 },
      joint: { color: 0x141a25, metalness: 0.3, roughness: 0.35 },
      rubber: { color: 0x141a25 },
      frame: { color: 0xdfe4ec, metalness: 0.7 },
      amber: { color: 0x2fe0ea, emissive: 0x0a4a50, emissiveIntensity: 0.7 },
      glass: { color: 0x0a1018 },
      eye: { color: 0x3fe6f5 },
      eyeGlow: { color: 0x1fb8e0, opacity: 0.55 },
      led: { color: 0x5ff0f5 }
    },
    idColor: '#37e0e8',
    shape: {
      head: { kind: 'lathe', profile: skinBallHead(0.56, 0.1, 0.96), sx: 1.0, sz: 0.94 },
      face: null, mouth: false, cheeks: false,
      eyes: { y: 0.36, phi: 0.36, r: 0.13, sx: 0.78, sy: 1.12, tilt: -0.45 },
      ears: 'none', antenna: false, neck: false,
      torso: { kind: 'lathe', profile: [[0, 0.12], [0.09, 0.13], [0.11, 0.2], [0.12, 0.3], [0.14, 0.4], [0.15, 0.47], [0.13, 0.53], [0.08, 0.56], [0, 0.57]], sx: 1.0, sz: 0.85 },
      torsoMat: 'cover',
      belly: { yc: 0.43, hy: 0.075, phi: 0.95 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvis: { profile: [[0, 0.0], [0.06, 0.0], [0.09, 0.05], [0.1, 0.12], [0, 0.14]], sx: 1.0, sz: 0.85 },
      pelvisMat: 'cover',
      limbMat: 'cover',
      arm: { kind: 'capsule', shoulder: 0.05, upper: [0.04, 0.036], elbow: 0.038, fore: [0.038, 0.032] },
      leg: { kind: 'capsule', hip: 0.06, thigh: [0.05, 0.045], knee: 0.045, shin: [0.048, 0.04] },
      boot: { kind: 'ball', w: 0.1, h: 0.1, l: 0.16, toe: 0.05, mat: 'cream' }
    },
    parts(M, R, add) {
      const glow = skinGlow(0x4ff0f8, 1);
      const dress = new THREE.MeshPhysicalMaterial({ color: 0xf6f7fa, metalness: 0.12, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
      const H = R.headProfile, sx = R.HSX, sz = R.HSZ;
      // deep dark almond sockets the eyes glow out of, with lashes
      [-1, 1].forEach(s => {
        const sock = skinOnShape(keloMesh(new THREE.CircleGeometry(0.16, 32), M.glass, { shadow: false }), H, sx, sz, 0.36, s * 0.36, 0.006);
        sock.rotateZ(s * -0.45); sock.scale.set(0.82, 1.1, 1);
        add(R.head, sock);
      });
      const lash = new THREE.BoxGeometry(0.014, 0.06, 0.004);
      [R.lEye, R.rEye].forEach(eye => {
        const s = eye.userData.side, open = eye.userData.open;
        (s > 0 ? [0.25, 0.65, 1.05] : [Math.PI - 0.25, Math.PI - 0.65, Math.PI - 1.05]).forEach(a => {
          const m = keloMesh(lash, M.glass, { shadow: false });
          m.position.set(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0.003);
          m.rotation.z = a - Math.PI / 2;
          add(open, m);
        });
      });
      // soft swirls moulded across the crown
      [-0.27, -0.13, 0.0, 0.13, 0.27].forEach(ph => {
        const sw = skinOnShape(keloMesh(new THREE.TorusGeometry(0.06, 0.016, 8, 18, Math.PI * 1.4), M.shell), H, sx, sz, 0.84 - Math.abs(ph) * 0.15, ph, 0.004);
        sw.rotateZ(Math.PI * 0.8);
        add(R.head, sw);
      });
      // two thick horns curling up and out from the top of the head, banded at the root
      [-1, 1].forEach(s => {
        const pts = [[0.3, 0.86], [0.42, 0.98], [0.56, 1.04], [0.69, 1.0], [0.75, 0.88], [0.72, 0.77], [0.65, 0.74]].map(([x, y]) => new THREE.Vector3(s * x, y, -0.05));
        const curve = new THREE.CatmullRomCurve3(pts);
        add(R.head, keloMesh(skinTaperTube(curve, 0.1, 0.035), M.shell));
        [[0.06, M.cover, 0.1], [0.1, glow, 0.093], [0.14, M.cover, 0.088]].forEach(([u, m, r]) => {
          const p = curve.getPointAt(u), tg = curve.getTangentAt(u);
          const band = keloMesh(new THREE.TorusGeometry(r, 0.016, 8, 22), m, { shadow: false });
          band.position.copy(p); band.lookAt(p.clone().add(tg));
          add(R.head, band);
        });
      });
      // a little dark neck
      add(R.body, keloMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), M.cover, { pos: [0, 0.6, 0] }));
      // glowing dots on her dark body and limbs
      const dot = new THREE.SphereGeometry(0.013, 8, 6);
      [[0.5, 0.4], [0.5, -0.4], [0.3, 0.9], [0.3, -0.9]].forEach(([y, ph]) => add(R.body, skinOnShape(keloMesh(dot, glow, { shadow: false }), R.torsoProfile, R.TSX, R.TSZ, y, ph, 0.004)));
      ['lArm', 'rArm'].forEach(k => add(R[k], keloMesh(dot, glow, { pos: [0, -0.16, 0.038], shadow: false })));
      ['lElbow', 'rElbow'].forEach(k => add(R[k], keloMesh(dot, glow, { pos: [0, -0.14, 0.036], shadow: false })));
      ['lKnee', 'rKnee'].forEach(k => { add(R[k], keloMesh(dot, glow, { pos: [0, -0.15, 0.045], shadow: false })); add(R[k], keloMesh(dot, glow, { pos: [0.02, -0.3, 0.04], shadow: false })); });
      // the dress: a bodice with two straps, and a flared skirt. The back half hangs from her waist;
      // the front half is hinged at the waist and lifts with her knees (update below)
      add(R.body, keloLathe([[0.17, 0.22], [0.15, 0.3], [0.145, 0.36], [0.155, 0.45]], dress, { sx: 1, sz: 0.85, seg: 26 }));
      [-1, 1].forEach(s => { const st = keloMesh(new THREE.TorusGeometry(0.11, 0.014, 6, 14, Math.PI * 0.75), dress, { pos: [s * 0.07, 0.43, 0] }); st.rotation.set(0, Math.PI / 2, Math.PI * 0.12); add(R.body, st); });
      const bell = [[0.47, -0.36], [0.4, -0.22], [0.31, -0.06], [0.23, 0.08], [0.175, 0.22]].map(([r, y]) => new THREE.Vector2(r, y));
      const back = keloMesh(new THREE.LatheGeometry(bell, 28, Math.PI / 2, Math.PI), dress);
      back.scale.set(1, 1, 0.88);
      add(R.body, back);
      const hemB = keloMesh(new THREE.TorusGeometry(0.47, 0.012, 6, 28, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI), dress, { pos: [0, -0.36, 0] });
      hemB.scale.set(1, 1, 0.88); add(R.body, hemB);
      const front = new THREE.Group();
      front.name = 'skirtFront';
      front.position.set(0, 0.22, 0);
      const fm = keloMesh(new THREE.LatheGeometry(bell.map(v => new THREE.Vector2(v.x, v.y - 0.22)), 28, -Math.PI / 2, Math.PI), dress);
      fm.scale.set(1, 1, 0.88);
      front.add(fm);
      const hemF = keloMesh(new THREE.TorusGeometry(0.47, 0.012, 6, 28, Math.PI).rotateX(Math.PI / 2), dress, { pos: [0, -0.58, 0] });
      hemF.scale.set(1, 1, 0.88); front.add(hemF);
      front.userData.skinPart = 'skirtFront';
      add(R.body, front);
      R.skirtFront = front;
    },
    // her skirt's front lifts over her knees when she sits or kneels, and swings a little as she walks
    update(R) {
      const f = R.skirtFront;
      if (!f || !R.lLeg) return;
      const lx = R.lLeg.rotation.x, rx = R.rLeg.rotation.x;
      const lift = Math.min(0, Math.min(lx, rx));          // the leg furthest forward
      f.rotation.x = lift * 0.95;
    }
  },
  {
    id: 'kitbot', name: 'Kitbot', priceCents: 149, currency: 'USD', rarity: 'rare',
    blurb: 'A chibi space cat: a huge white helmet with a magenta rim round a dark screen face, cat ears and magenta headphones, on a short stubby suit with a colour-bar chest panel.',
    view: { yaw: 0.15, elev: 0.05 },
    palette: {
      shell: { color: 0xf9f9fb, metalness: 0.03, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 },
      cream: { color: 0xf9f9fb },
      cover: { color: 0xe8268f, metalness: 0.05, roughness: 0.38, clearcoat: 0.6 },
      joint: { color: 0xd9dbe2 },
      rubber: { color: 0x2a2440 },
      frame: { color: 0xd0d3da },
      amber: { color: 0xe8268f, emissive: 0x3a0020, emissiveIntensity: 0.4 },
      glass: { color: 0x1a1430, metalness: 0.2, roughness: 0.08 },
      eye: { color: 0x7ff3ff },
      eyeGlow: { color: 0x4fe3ff, opacity: 0.3 },
      led: { color: 0xff4fb3 },
      cheek: { color: 0xff8fc0, opacity: 0.5 }
    },
    idColor: '#ff5cb0',
    shape: {
      head: { kind: 'lathe', profile: skinBallHead(0.53, 0.14, 0.93), sx: 1.1, sz: 0.97 },
      face: { yc: 0.34, hy: 0.27, phi: 1.08 }, faceFrame: 'amber',
      eyes: { y: 0.37, phi: 0.27, r: 0.072, mouthDy: 0.11, cheekDy: 0.07 },
      ears: 'none', antenna: false, neck: false,
      torso: { kind: 'lathe', profile: [[0, 0.1], [0.2, 0.11], [0.25, 0.18], [0.27, 0.3], [0.27, 0.42], [0.25, 0.5], [0.19, 0.56], [0.1, 0.59], [0, 0.6]], sx: 1.05, sz: 0.88 },
      belly: { yc: 0.32, hy: 0.001, phi: 0.01 },
      pack: { w: 0.4, h: 0.38, d: 0.14 },
      pelvis: { profile: [[0, -0.14], [0.12, -0.135], [0.2, -0.09], [0.24, -0.02], [0.25, 0.06], [0.22, 0.12], [0, 0.13]], sx: 1.05, sz: 0.86 },
      pelvisMat: 'shell',
      arm: { kind: 'capsule', shoulder: 0.1, upper: [0.09, 0.088], elbow: 0.08, fore: [0.092, 0.088] },
      leg: { kind: 'capsule', hip: 0.1, thigh: [0.11, 0.108], knee: 0.1, shin: [0.112, 0.108] },
      boot: { kind: 'ball', w: 0.14, h: 0.14, l: 0.18, toe: 0.04 }
    },
    parts(M, R, add) {
      const H = R.headProfile, sx = R.HSX, sz = R.HSZ;
      // a magenta band right round the helmet at the screen's middle, behind the face
      const band = keloMesh(new THREE.TorusGeometry(keloProfileR(H, 0.34), 0.03, 8, 40, Math.PI * 1.25).rotateX(Math.PI / 2).rotateY(Math.PI * 1.125), M.amber, { pos: [0, 0.34, 0] });
      band.scale.set(sx, 1, sz); add(R.head, band);
      // cat ears: white outside, magenta and lilac inside
      const tri = (w, h, d) => {
        const sh = new THREE.Shape();
        sh.moveTo(-w / 2, 0); sh.quadraticCurveTo(-w * 0.2, h * 0.7, 0, h); sh.quadraticCurveTo(w * 0.2, h * 0.7, w / 2, 0); sh.lineTo(-w / 2, 0);
        const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 6 });
        g.translate(0, 0, -d / 2);
        return g;
      };
      const lilac = new THREE.MeshStandardMaterial({ color: 0xb48cff, roughness: 0.5 });
      [-1, 1].forEach(s => {
        const g = new THREE.Group();
        g.position.set(s * 0.3, 0.74, 0.0);
        g.rotation.set(-0.1, 0, -s * 0.5);
        g.add(keloMesh(tri(0.28, 0.26, 0.06), M.shell));
        g.add(keloMesh(tri(0.17, 0.16, 0.02), M.amber, { pos: [0, 0.03, 0.045], shadow: false }));
        g.add(keloMesh(tri(0.09, 0.09, 0.01), lilac, { pos: [0, 0.05, 0.058], shadow: false }));
        add(R.head, g);
      });
      // magenta headphones on the sides
      [-1, 1].forEach(s => {
        const x = s * R.earX;
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.11, 30).rotateZ(Math.PI / 2), M.amber, { pos: [x + s * 0.02, 0.36, -0.02] }));
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 26).rotateZ(Math.PI / 2), M.shell, { pos: [x + s * 0.08, 0.36, -0.02], shadow: false }));
      });
      // magenta shoulder caps, cuffs, gloves' rims, knee bands and boot tops
      const cap = skinCapGeometry(0.13, 1.3).rotateX(-Math.PI / 2);
      ['lArm', 'rArm'].forEach(k => add(R[k], keloMesh(cap, M.amber, { pos: [0, 0.01, 0] })));
      ['lElbow', 'rElbow'].forEach(k => add(R[k], keloMesh(new THREE.TorusGeometry(0.095, 0.028, 8, 22).rotateX(Math.PI / 2), M.amber, { pos: [0, -0.26, 0] })));
      ['lKnee', 'rKnee'].forEach(k => {
        add(R[k], keloMesh(new THREE.TorusGeometry(0.115, 0.026, 8, 22).rotateX(Math.PI / 2), M.amber, { pos: [0, -0.04, 0] }));
        add(R[k], keloMesh(new THREE.TorusGeometry(0.12, 0.03, 8, 22).rotateX(Math.PI / 2), M.amber, { pos: [0, -0.37, 0] }));
      });
      // the chest panel: a white frame, dark inset, four glowing upright colour bars
      const panel = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.33, 0, 0.004);
      panel.add(keloMesh(keloRoundedBox(0.2, 0.19, 0.03, 0.045, 0.008), M.shell, { shadow: false }));
      panel.add(keloMesh(keloRoundedBox(0.16, 0.15, 0.01, 0.035, 0.003), M.glass, { pos: [0, 0, 0.016], shadow: false }));
      [0x3fe07a, 0xffd23a, 0xff5a5a, 0x4fb3ff].forEach((c, i) => panel.add(keloMesh(keloRoundedBox(0.026, 0.1, 0.01, 0.01, 0.003), skinGlow(c, 1), { pos: [-0.05 + i * 0.034, 0, 0.023], shadow: false })));
      add(R.body, panel);
    }
  },
  {
    id: 'marshmallow', name: 'Marshmallow', priceCents: 149, currency: 'USD', rarity: 'rare',
    blurb: 'Soft-touch pastel pink: a smooth round head with a little window face and a gold side lens, a loose sweater with a light-up chest panel, wide sleeves and trousers, and chunky round shoes.',
    view: { yaw: 0.6, elev: -0.2 },
    palette: {
      shell: { kind: 'std', color: 0xf7d0d2, metalness: 0, roughness: 0.82 },
      cream: { kind: 'std', color: 0xe9b7bf, metalness: 0, roughness: 0.6 },
      cover: { color: 0xf2c3c8, metalness: 0, roughness: 0.82 },
      joint: { color: 0xeab8be, roughness: 0.85 },
      rubber: { color: 0xe5aeb6, roughness: 0.85 },
      seam: { color: 0xe8b5bb, metalness: 0 },
      frame: { color: 0xf6d6dc, metalness: 0.1, roughness: 0.8 },
      amber: { color: 0xffb02e, metalness: 0.5, roughness: 0.3, emissive: 0x8a4a00, emissiveIntensity: 0.6 },
      glass: { kind: 'std', color: 0xfff8fa, metalness: 0, roughness: 0.25 },
      eye: { color: 0x2c3a9e },
      eyeGlow: { color: 0x000000, opacity: 0 },
      shine: { color: 0xdfe6ff },
      led: { color: 0xffc070 },
      visor: { opacity: 0.06 }
    },
    idColor: '#ffb347',
    shape: {
      head: { kind: 'lathe', profile: skinBallHead(0.39, 0.02, 1.0), sx: 1.0, sz: 0.97 },
      face: { yc: 0.43, hy: 0.16, phi: 0.78 },
      eyes: { y: 0.44, phi: 0.2, r: 0.048, lift: 0.02 },
      mouth: false, cheeks: false,
      ears: 'none', antenna: false,
      torso: { kind: 'lathe', profile: [[0, -0.22], [0.27, -0.22], [0.3, -0.17], [0.295, 0.0], [0.29, 0.2], [0.29, 0.42], [0.27, 0.52], [0.21, 0.59], [0.1, 0.625], [0, 0.635]], sx: 1.0, sz: 0.8 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      arm: { kind: 'capsule', shoulder: 0.1, upper: [0.098, 0.104], elbow: 0.09, fore: [0.106, 0.114] },
      leg: { kind: 'capsule', hip: 0.1, thigh: [0.115, 0.115], knee: 0.11, shin: [0.118, 0.128] },
      boot: { kind: 'ball', w: 0.165, h: 0.15, l: 0.235, toe: 0.07, sole: 0.06, mat: 'cream' }
    },
    parts(M, R, add) {
      const warm = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
      const blue = skinGlow(0x9fd8ff, 1);
      // a gold side lens set in a soft ring, on her left
      const H = R.headProfile;
      const lens = skinOnShape(new THREE.Group(), H, R.HSX, R.HSZ, 0.37, -1.25, 0.0);
      lens.add(keloMesh(new THREE.CylinderGeometry(0.09, 0.095, 0.05, 28).rotateX(Math.PI / 2), M.cream));
      lens.add(keloMesh(new THREE.SphereGeometry(0.07, 20, 14), M.amber, { pos: [0, 0, 0.02] }));
      add(R.head, lens);
      // a thin gold ring round the neck
      add(R.body, keloMesh(new THREE.TorusGeometry(0.085, 0.014, 8, 24).rotateX(Math.PI / 2), M.amber, { pos: [0, 0.69, 0] }));
      // the chest panel: a tall rounded plate with two blue light bars, a wide bar and a gold button
      const panel = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.33, 0, 0.006);
      panel.add(keloMesh(keloRoundedBox(0.15, 0.36, 0.025, 0.07, 0.008), M.cream, { shadow: false }));
      [-0.032, 0.032].forEach(x => panel.add(keloMesh(keloRoundedBox(0.018, 0.07, 0.01, 0.007, 0.002), blue, { pos: [x, 0.1, 0.016], shadow: false })));
      panel.add(keloMesh(keloRoundedBox(0.07, 0.022, 0.01, 0.009, 0.002), blue, { pos: [0, 0.035, 0.016], shadow: false }));
      panel.add(keloMesh(new THREE.CylinderGeometry(0.04, 0.042, 0.03, 24).rotateX(Math.PI / 2), M.amber, { pos: [0, -0.05, 0.018] }));
      const halo = keloMesh(new THREE.CircleGeometry(0.075, 24), warm, { pos: [0, -0.05, 0.016], shadow: false });
      halo.renderOrder = 1; panel.add(halo);
      panel.add(keloMesh(keloRoundedBox(0.04, 0.012, 0.01, 0.005, 0.002), blue, { pos: [0, -0.13, 0.016], shadow: false }));
      add(R.body, panel);
      // sweater hem, sleeve cuffs with a gold band, trouser hems
      add(R.body, (() => { const m = keloMesh(new THREE.TorusGeometry(0.285, 0.03, 8, 32).rotateX(Math.PI / 2), M.cover, { pos: [0, -0.2, 0] }); m.scale.set(1, 1, 0.82); return m; })());
      ['lElbow', 'rElbow'].forEach(k => {
        add(R[k], keloMesh(new THREE.TorusGeometry(0.11, 0.022, 8, 22).rotateX(Math.PI / 2), M.cover, { pos: [0, -0.285, 0] }));
        add(R[k], keloMesh(new THREE.TorusGeometry(0.112, 0.01, 6, 22).rotateX(Math.PI / 2), M.amber, { pos: [0, -0.245, 0], shadow: false }));
      });
      ['lKnee', 'rKnee'].forEach(k => add(R[k], keloMesh(new THREE.TorusGeometry(0.126, 0.024, 8, 22).rotateX(Math.PI / 2), M.cover, { pos: [0, -0.38, 0] })));
    }
  },
  {
    id: 'spark', name: 'Spark', priceCents: 299, currency: 'USD', rarity: 'legendary',
    blurb: 'A chibi silver bot: a huge helmet with a big black visor face, sparkling eyes and a smile, glowing ear spikes and crown light, a small body with a blue core, and stubby glowing limbs on chunky boots.',
    view: { yaw: 0.25, elev: 0.15 },
    palette: {
      shell: { color: 0xd5dae2, metalness: 0.75, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.06 },
      cream: { color: 0xd5dae2, metalness: 0.75, roughness: 0.18, clearcoat: 0.9 },
      cover: { color: 0xc5cbd4, metalness: 0.75, roughness: 0.22 },
      joint: { color: 0x22262e, metalness: 0.5 },
      rubber: { color: 0x15171b },
      frame: { color: 0xdfe4ea, metalness: 0.9, roughness: 0.2 },
      amber: { color: 0x4fc3ff, emissive: 0x0a3a66, emissiveIntensity: 0.8 },
      glass: { color: 0x05070c, metalness: 0.3, roughness: 0.05 },
      visor: { color: 0x8fb8ff, opacity: 0.2 },
      eye: { color: 0x6fd0ff },
      eyeGlow: { color: 0x2f8fff, opacity: 0.45 },
      led: { color: 0x6fd0ff },
      cheek: { color: 0xff5c90, opacity: 0.8 }
    },
    idColor: '#6fc3ff',
    shape: {
      head: { kind: 'lathe', profile: skinBallHead(0.54, 0.14, 0.92), sx: 1.07, sz: 0.98 },
      face: { yc: 0.33, hy: 0.3, phi: 1.2 },
      eyes: { y: 0.38, phi: 0.3, r: 0.1, mouthDy: 0.17, cheekDy: 0.1, cheek: 1.3 },
      ears: 'none', antenna: false, neck: false,
      torso: { kind: 'lathe', profile: [[0, 0.08], [0.16, 0.09], [0.2, 0.16], [0.22, 0.27], [0.245, 0.38], [0.25, 0.46], [0.22, 0.53], [0.14, 0.58], [0, 0.6]], sx: 1.02, sz: 0.85 },
      belly: { yc: 0.33, hy: 0.001, phi: 0.01 },
      pack: { w: 0.26, h: 0.26, d: 0.1 },
      pelvis: { profile: [[0, -0.12], [0.12, -0.115], [0.19, -0.07], [0.22, 0.0], [0.22, 0.08], [0.18, 0.12], [0, 0.13]], sx: 1.05, sz: 0.86 },
      pelvisMat: 'joint',
      arm: { kind: 'capsule', shoulder: 0.1, upper: [0.085, 0.08], elbow: 0.07, fore: [0.092, 0.088] },
      leg: { kind: 'capsule', hip: 0.095, thigh: [0.104, 0.1], knee: 0.09, shin: [0.112, 0.108] },
      boot: { kind: 'dome', w: 0.15, h: 0.16, l: 0.21, toe: 0.04 }
    },
    parts(M, R, add) {
      const blue = skinGlow(0x5cc8ff, 1);
      const soft = new THREE.MeshBasicMaterial({ color: 0x3f9cff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
      const H = R.headProfile;
      // a black belly and a glowing blue core on his chest
      add(R.body, keloMesh(keloPatchGeometry(R.torsoProfile, R.TSX, R.TSZ, { yc: 0.17, hy: 0.1, phi: 1.1 }, 0.004, 0.0), M.joint, { shadow: false }));
      const core = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.38, 0, 0.008);
      core.add(keloMesh(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 28).rotateX(Math.PI / 2), M.shell));
      core.add(keloMesh(new THREE.TorusGeometry(0.06, 0.012, 6, 28), blue, { pos: [0, 0, 0.017], shadow: false }));
      core.add(keloMesh(new THREE.CircleGeometry(0.04, 24), blue, { pos: [0, 0, 0.016], shadow: false }));
      const halo = keloMesh(new THREE.RingGeometry(0.06, 0.13, 32), soft, { pos: [0, 0, 0.004], shadow: false });
      halo.renderOrder = 1; core.add(halo);
      add(R.body, core);
      // the crown light: a silver cap with a glowing blue disc
      add(R.head, keloMesh(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 30), M.shell, { pos: [0, keloShapeTop(R.S.head) - 0.005, 0] }));
      add(R.head, keloMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 28), blue, { pos: [0, keloShapeTop(R.S.head) + 0.018, 0], shadow: false }));
      // ear cups with a glow ring, and a spike with a blue tip rising from each
      [-1, 1].forEach(s => {
        const x = s * R.earX;
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.16, 0.17, 0.1, 30).rotateZ(Math.PI / 2), M.shell, { pos: [x + s * 0.01, 0.34, -0.02] }));
        add(R.head, keloMesh(new THREE.TorusGeometry(0.12, 0.018, 6, 28).rotateY(Math.PI / 2), blue, { pos: [x + s * 0.062, 0.34, -0.02] }));
        add(R.head, keloMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 22).rotateZ(Math.PI / 2), M.joint, { pos: [x + s * 0.062, 0.34, -0.02], shadow: false }));
        const spike = new THREE.Group();
        spike.position.set(x + s * 0.0, 0.48, -0.03);
        spike.rotation.z = -s * 0.22;
        spike.add(keloMesh(new THREE.CylinderGeometry(0.035, 0.06, 0.2, 16), M.shell, { pos: [0, 0.1, 0] }));
        spike.add(keloMesh(new THREE.ConeGeometry(0.036, 0.13, 16), blue, { pos: [0, 0.265, 0], shadow: false }));
        add(R.head, spike);
      });
      // blush strokes on the visor
      const stroke = keloRoundedBox(0.012, 0.04, 0.003, 0.005, 0.001);
      const pink = skinGlow(0xff7fae, 1);
      [-1, 1].forEach(s => [-0.05, 0, 0.05].forEach(d => {
        const m = skinOnShape(keloMesh(stroke, pink, { shadow: false }), H, R.HSX, R.HSZ, 0.27, s * (0.55 + d), 0.03);
        m.rotateZ(-s * 0.5);
        add(R.head, m);
      }));
      // glow rings: shoulders, elbows, wrists, knees, ankles
      ['lArm', 'rArm'].forEach(k => add(R[k], skinLimbRing(0.09, 0.013, -0.08, blue)));
      ['lElbow', 'rElbow'].forEach(k => { add(R[k], skinLimbRing(0.084, 0.016, -0.03, blue)); add(R[k], skinLimbRing(0.094, 0.014, -0.27, blue)); });
      ['lKnee', 'rKnee'].forEach(k => { add(R[k], skinLimbRing(0.112, 0.018, -0.02, blue)); add(R[k], skinLimbRing(0.118, 0.015, -0.36, blue)); });
      // big silver shoulder caps
      const cap = skinCapGeometry(0.12, 1.25).rotateX(-Math.PI / 2);
      ['lArm', 'rArm'].forEach(k => add(R[k], keloMesh(cap, M.shell, { pos: [0, 0.01, 0] })));
    }
  },
  {
    id: 'ember', name: 'Ember', priceCents: 399, currency: 'USD', rarity: 'legendary',
    blurb: 'A young dragon bot: emerald scales and a gold belly, a snout with ember eyes, swept-back horns and spines, bat wings that beat slowly, a swaying spade tail and a furnace glowing in his chest.',
    view: { yaw: 0.7, elev: 0.05 },
    palette: {
      shell: { color: 0x1f7a5a, metalness: 0.35, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12 },
      cream: { color: 0xe2b85a, metalness: 0.7, roughness: 0.3, clearcoat: 0.6 },
      cover: { color: 0x163a2e, metalness: 0.2, roughness: 0.5 },
      joint: { color: 0x1a2f28, metalness: 0.3, roughness: 0.45 },
      rubber: { color: 0x0f1f1a },
      seam: { color: 0x0f3a2a },
      frame: { color: 0xe2b85a, metalness: 0.8 },
      amber: { color: 0xff7a1a, emissive: 0xff4a00, emissiveIntensity: 1.2 },
      glass: { color: 0x120804 },
      eye: { color: 0xffc04a },
      eyeGlow: { color: 0xff5a00, opacity: 0.6 },
      led: { color: 0xff8a2a }
    },
    idColor: '#ffb04a',
    shape: {
      head: { kind: 'lathe', profile: skinBallHead(0.42, 0.06, 0.9), sx: 1.08, sz: 1.05 },
      face: null, mouth: false, cheeks: false,
      eyes: { y: 0.42, phi: 0.42, r: 0.07, sx: 1.0, sy: 0.72, tilt: -0.35, lift: 0.025 },
      ears: 'none', antenna: false,
      torso: { kind: 'lathe', profile: [[0, 0], [0.18, 0.02], [0.24, 0.1], [0.27, 0.22], [0.27, 0.36], [0.25, 0.47], [0.2, 0.55], [0.12, 0.61], [0, 0.63]], sx: 1.05, sz: 0.9 },
      belly: { yc: 0.27, hy: 0.21, phi: 0.62 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      arm: { kind: 'capsule', shoulder: 0.095, upper: [0.075, 0.07], elbow: 0.068, fore: [0.082, 0.072] },
      leg: { kind: 'capsule', hip: 0.1, thigh: [0.1, 0.095], knee: 0.088, shin: [0.096, 0.088] },
      boot: { kind: 'ball', w: 0.13, h: 0.11, l: 0.2, toe: 0.06 }
    },
    parts(M, R, add) {
      const H = R.headProfile, sx = R.HSX, sz = R.HSZ, gold = M.cream;
      const ember = skinGlow(0xffa040, 1);
      const memb = new THREE.MeshStandardMaterial({ color: 0x2f9a70, metalness: 0.1, roughness: 0.55, side: THREE.DoubleSide, emissive: 0x0a2a1a, emissiveIntensity: 0.4 });
      // the snout, with nostrils, a jaw line and two small fangs
      const snout = new THREE.Group(); snout.position.set(0, 0.22, 0.34);
      snout.add(keloMesh(keloRoundedBox(0.3, 0.18, 0.26, 0.08, 0.02), M.shell));
      [-1, 1].forEach(s => {
        snout.add(keloMesh(new THREE.CircleGeometry(0.022, 12), M.glass, { pos: [s * 0.06, 0.04, 0.131], shadow: false }));
        snout.add(keloMesh(new THREE.ConeGeometry(0.016, 0.05, 8).rotateX(Math.PI), M.frame, { pos: [s * 0.08, -0.105, 0.09], shadow: false }));
      });
      snout.add(keloMesh(keloRoundedBox(0.24, 0.012, 0.01, 0.005, 0.003), M.glass, { pos: [0, -0.05, 0.131], shadow: false }));
      add(R.head, snout);
      // dark slit pupils and heavy brows over the ember eyes
      [R.lEye, R.rEye].forEach(eye => add(eye.userData.open, keloMesh(new THREE.PlaneGeometry(0.018, 0.1), M.glass, { pos: [0, 0, 0.004], shadow: false })));
      [-1, 1].forEach(s => { const b = skinOnShape(keloMesh(keloRoundedBox(0.16, 0.04, 0.04, 0.015, 0.006), M.cover), H, sx, sz, 0.51, s * 0.42, 0.01); b.rotateZ(s * 0.35); add(R.head, b); });
      // swept-back gold horns, and spines down the back of the head and the spine
      [-1, 1].forEach(s => {
        const c = new THREE.CatmullRomCurve3([[0.2, 0.62, -0.02], [0.27, 0.74, -0.12], [0.3, 0.83, -0.28], [0.27, 0.86, -0.44]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)));
        add(R.head, keloMesh(skinTaperTube(c, 0.055, 0.008, 30, 10), gold));
      });
      const spine = new THREE.ConeGeometry(0.035, 0.1, 8);
      [[0.74, -0.1], [0.66, -0.28], [0.5, -0.38], [0.32, -0.42]].forEach(([y, z]) => { const m = keloMesh(spine, gold, { pos: [0, y, z] }); m.rotation.x = -0.6; add(R.head, m); });
      [[0.55, -0.2], [0.42, -0.24], [0.29, -0.25], [0.16, -0.24]].forEach(([y, z]) => { const m = keloMesh(spine, gold, { pos: [0, y, z] }); m.rotation.x = -1.2; add(R.body, m); });
      // scale rows across the gold belly, and the furnace heart above it
      [0.12, 0.2, 0.28, 0.36].forEach(y => add(R.body, keloSeamRing(R.torsoProfile, y, R.TSX, R.TSZ, M, 0.006)));
      const heart = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.46, 0, 0.008);
      heart.add(keloMesh(new THREE.CircleGeometry(0.06, 24), M.amber, { shadow: false }));
      heart.add(keloMesh(new THREE.TorusGeometry(0.065, 0.012, 6, 24), gold, { pos: [0, 0, 0.004] }));
      const hglow = keloMesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshBasicMaterial({ color: 0xff6a10, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }), { pos: [0, 0, -0.002], shadow: false });
      hglow.renderOrder = 1; heart.add(hglow);
      add(R.body, heart);
      // bat wings from his shoulder blades: a gold bone along the top, a scalloped membrane
      const ws = new THREE.Shape();
      ws.moveTo(0, 0); ws.lineTo(0.12, 0.3); ws.lineTo(0.62, 0.5); ws.lineTo(0.7, 0.18);
      ws.quadraticCurveTo(0.6, 0.12, 0.52, 0.0); ws.quadraticCurveTo(0.42, 0.06, 0.34, -0.06); ws.quadraticCurveTo(0.22, 0.0, 0.12, -0.1); ws.lineTo(0, 0);
      const wGeo = new THREE.ShapeGeometry(ws, 8);
      R.wings = [-1, 1].map(s => {
        const pivot = new THREE.Group(); pivot.position.set(s * 0.1, 0.52, -0.2);
        const w = new THREE.Group(); w.rotation.y = s > 0 ? 0.64 : 2.5;
        const m = keloMesh(wGeo, memb); w.add(m);
        const bone = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 0.3, 0), new THREE.Vector3(0.62, 0.5, 0), new THREE.Vector3(0.7, 0.18, 0)]);
        w.add(keloMesh(skinTaperTube(bone, 0.03, 0.01, 24, 8), gold));
        pivot.add(w); add(R.body, pivot);
        pivot.userData.side = s;
        return pivot;
      });
      // a tail of shrinking segments, curving down and back, with a spade tip
      let parent = new THREE.Group(); parent.position.set(0, -0.06, -0.2); parent.rotation.x = -0.9;
      add(R.body, parent);
      R.tail = [parent];
      for (let i = 0; i < 7; i++) {
        const r = 0.09 - i * 0.008;
        const seg = keloMesh(new THREE.SphereGeometry(r, 12, 8), M.shell, { pos: [0, 0, -0.045] });
        seg.scale.set(1, 0.9, 1.35);
        parent.add(seg);
        if (i % 2 === 0) { const sp = keloMesh(spine, gold, { pos: [0, r * 0.9, -0.06] }); sp.scale.setScalar(0.6); parent.add(sp); }
        const next = new THREE.Group(); next.position.set(0, 0, -0.085); next.rotation.x = 0.12;
        parent.add(next); R.tail.push(next); parent = next;
      }
      const tip = new THREE.Shape(); tip.moveTo(0, 0); tip.lineTo(0.09, -0.08); tip.lineTo(0, -0.2); tip.lineTo(-0.09, -0.08); tip.lineTo(0, 0);
      const spade = keloMesh(new THREE.ExtrudeGeometry(tip, { depth: 0.02, bevelEnabled: false }).rotateX(Math.PI / 2), gold, { pos: [0, 0, 0] });
      parent.add(spade);
      // claws on his feet
      ['lFoot', 'rFoot'].forEach(k => [-1, 0, 1].forEach(t => { const c = keloMesh(new THREE.ConeGeometry(0.022, 0.07, 8), gold, { pos: [t * 0.06, -R.ankleY + 0.04, 0.27] }); c.rotation.x = Math.PI / 2; add(R[k], c); }));
    },
    update(R) {
      const t = skinNow();
      const walk = R.lLeg ? Math.abs(R.lLeg.rotation.x - R.rLeg.rotation.x) : 0;
      (R.wings || []).forEach(w => { w.rotation.z = w.userData.side * (0.12 + Math.sin(t * 2.2) * (0.1 + walk * 0.15)); w.rotation.x = -0.1; });
      (R.tail || []).forEach((g, i) => { if (i) g.rotation.y = Math.sin(t * 1.6 - i * 0.6) * 0.14; });
    }
  },
  {
    id: 'aegis', name: 'Aegis', priceCents: 449, currency: 'USD', rarity: 'legendary',
    blurb: 'A knight in polished steel: a great helm with a glowing eye slit and a blue plume, layered pauldrons with gold trim, a sun emblem on his breastplate, and a royal-blue cape and tabard that swing as he strides.',
    view: { yaw: 0.45, elev: 0.0 },
    palette: {
      shell: { color: 0xcfd5de, metalness: 0.92, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.08 },
      cream: { color: 0xd7a93a, metalness: 0.9, roughness: 0.25 },
      cover: { color: 0x1f3d94, metalness: 0.05, roughness: 0.75 },
      joint: { color: 0x3a404a, metalness: 0.8, roughness: 0.35 },
      rubber: { color: 0x22262c },
      seam: { color: 0x7a8290 },
      frame: { color: 0xd7a93a, metalness: 0.9 },
      amber: { color: 0xd7a93a, metalness: 0.9, roughness: 0.25 },
      glass: { color: 0x05070a },
      eye: { color: 0x9fe6ff },
      eyeGlow: { color: 0x4fc8ff, opacity: 0.7 },
      led: { color: 0x9fe6ff }
    },
    idColor: '#d7a93a',
    shape: {
      head: { kind: 'lathe', profile: [[0, -0.02], [0.25, -0.02], [0.3, 0.04], [0.31, 0.15], [0.31, 0.45], [0.3, 0.56], [0.26, 0.63], [0.14, 0.66], [0, 0.665]], sx: 1.0, sz: 1.0 },
      face: null, mouth: false, cheeks: false,
      eyes: { y: 0.39, phi: 0.2, r: 0.038, sx: 1.4, sy: 0.6, lift: 0.032 },
      ears: 'none', antenna: false,
      torso: { kind: 'lathe', profile: [[0, 0], [0.19, 0.02], [0.24, 0.1], [0.268, 0.25], [0.275, 0.4], [0.255, 0.5], [0.19, 0.57], [0.1, 0.62], [0, 0.63]], sx: 1.08, sz: 0.86 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvisMat: 'joint',
      arm: { kind: 'capsule', shoulder: 0.09, upper: [0.072, 0.066], elbow: 0.072, fore: [0.086, 0.076] },
      leg: { kind: 'capsule', hip: 0.095, thigh: [0.096, 0.09], knee: 0.088, shin: [0.1, 0.088] },
      boot: { kind: 'dome', w: 0.12, h: 0.11, l: 0.235, toe: 0.075 }
    },
    parts(M, R, add) {
      const H = R.headProfile, gold = M.cream, cloth = new THREE.MeshStandardMaterial({ color: 0x1f3d94, roughness: 0.8, side: THREE.DoubleSide });
      // the eye slit and breathing holes, a gold strip down the face, gold rims
      add(R.head, skinOnShape(keloMesh(keloRoundedBox(0.42, 0.06, 0.03, 0.02, 0.006), M.glass, { shadow: false }), H, 1, 1, 0.39, 0, 0.012));
      add(R.head, skinOnShape(keloMesh(keloRoundedBox(0.05, 0.27, 0.025, 0.015, 0.005), gold), H, 1, 1, 0.21, 0, 0.012));
      [-1, 1].forEach(s => [0.13, 0.19, 0.25].forEach(y => [0.18, 0.26].forEach(ph => add(R.head, skinOnShape(keloMesh(new THREE.CircleGeometry(0.011, 8), M.glass, { shadow: false }), H, 1, 1, y, s * ph, 0.006)))));
      [0.02, 0.6].forEach(y => add(R.head, keloMesh(new THREE.TorusGeometry(keloProfileR(H, y) + 0.004, 0.016, 6, 34).rotateX(Math.PI / 2), gold, { pos: [0, y, 0] })));
      // a blue plume arching over the helm, front to back
      for (let i = 0; i < 9; i++) {
        const a = -0.9 + i * 0.22;
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.64, Math.sin(a) * 0.12), new THREE.Vector3(0, 0.8 + Math.cos(a) * 0.08, Math.sin(a) * 0.3), new THREE.Vector3(0, 0.78 + Math.cos(a) * 0.06 - i * 0.025, Math.sin(a) * 0.44 - 0.08)]);
        add(R.head, keloMesh(skinTaperTube(c, 0.065, 0.02, 16, 8), cloth));
      }
      add(R.head, keloMesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 14), gold, { pos: [0, 0.665, 0] }));
      // a gold sun on the breastplate, and a gold belt
      const sun = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.36, 0, 0.008);
      sun.add(keloMesh(new THREE.CircleGeometry(0.055, 24), gold, { shadow: false }));
      for (let i = 0; i < 12; i++) { const r = keloMesh(new THREE.ConeGeometry(0.016, 0.07, 4), gold, { pos: [Math.cos(i * Math.PI / 6) * 0.085, Math.sin(i * Math.PI / 6) * 0.085, 0], shadow: false }); r.rotation.z = i * Math.PI / 6 - Math.PI / 2; sun.add(r); }
      add(R.body, sun);
      add(R.body, (() => { const m = keloMesh(new THREE.TorusGeometry(0.255, 0.024, 6, 30).rotateX(Math.PI / 2), gold, { pos: [0, 0.05, 0] }); m.scale.set(1.08, 1, 0.86); return m; })());
      // layered pauldrons with gold rims
      ['lArm', 'rArm'].forEach(k => [0.16, 0.14, 0.12].forEach((r, i) => {
        add(R[k], keloMesh(skinCapGeometry(r, 1.15).rotateX(-Math.PI / 2), M.shell, { pos: [0, 0.02 - i * 0.06, 0] }));
        add(R[k], skinLimbRing(r * 0.9, 0.008, 0.02 - i * 0.06 - r * 0.38, gold));
      }));
      ['lElbow', 'rElbow'].forEach(k => { add(R[k], keloMesh(skinCapGeometry(0.085, 1.2).rotateY(Math.PI), M.shell, { pos: [0, -0.01, -0.015] })); add(R[k], skinLimbRing(0.088, 0.012, -0.27, gold)); });
      ['lKnee', 'rKnee'].forEach(k => { add(R[k], keloMesh(skinCapGeometry(0.1, 1.15), M.shell, { pos: [0, -0.02, 0.04] })); add(R[k], skinLimbRing(0.1, 0.01, -0.39, gold)); });
      // the tabard (front, hinged at the belt) and the cape (back, hinged at the shoulders)
      const tab = new THREE.Group(); tab.position.set(0, 0.05, 0.215);
      tab.add(keloMesh(keloRoundedBox(0.26, 0.42, 0.014, 0.03, 0.004), cloth, { pos: [0, -0.21, 0] }));
      tab.add(keloMesh(keloRoundedBox(0.26, 0.02, 0.016, 0.006, 0.003), gold, { pos: [0, -0.41, 0.002] }));
      add(R.body, tab); R.tabard = tab;
      const cape = new THREE.Group(); cape.position.set(0, 0.57, -0.19);
      const cg = new THREE.PlaneGeometry(0.62, 1.0, 36, 18); cg.translate(0, -0.5, 0);
      // it lies over his shoulders and the badge on his back (0.076 behind the hinge, measured) and falls from there in folds that open toward the hem
      const pos = cg.attributes.position; for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), d = -pos.getY(i), q = x / 0.31, over = 0.035 + 0.075 * Math.min(1, d / 0.08), fold = 0.045 * Math.min(1, d * 1.3) * (0.5 + 0.5 * Math.cos(q * 13 + 0.5 * Math.sin(q * 4)));
        pos.setXYZ(i, x * (1 + d * 0.3), -d - 0.03 * d * (1 - q * q), -over * (1 - q * q) - 0.012 - fold);
      }
      cg.computeVertexNormals();
      cape.add(keloMesh(cg, typeof clothSway === 'function' ? clothSway(cloth.clone(), { edge: 'y', at: 0, len: 1, give: 0.035 }) : cloth)); // (hangs loose: js/matterstate.js)
      [-1, 1].forEach(s => cape.add(keloMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16).rotateX(Math.PI / 2), gold, { pos: [s * 0.24, 0, 0.01] })));
      add(R.body, cape); R.cape = cape;
    },
    update(R) {
      if (!R.lLeg) return;
      const lx = R.lLeg.rotation.x, rx = R.rLeg.rotation.x, t = skinNow();
      if (R.tabard) R.tabard.rotation.x = Math.min(0, lx, rx) * 0.95;
      if (R.cape) R.cape.rotation.x = 0.06 + Math.max(0, lx, rx) * 0.9 + Math.abs(lx - rx) * 0.12 + Math.sin(t * 1.3) * 0.015;
    }
  },
  {
    id: 'nebula', name: 'Nebula', priceCents: 499, currency: 'USD', rarity: 'legendary',
    blurb: 'Made of night sky: a body full of stars and glowing nebula clouds, a dark visor with star-white eyes, violet light at every joint, a planet ring round his head, little moons in orbit and hover rings under his feet.',
    view: { yaw: 0.3, elev: 0.1 },
    palette: {
      shell: { color: 0xffffff, metalness: 0.2, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xffffff, emissiveIntensity: 0.55 },
      cream: { color: 0x1a1240 },
      cover: { color: 0x150e33, metalness: 0.3, roughness: 0.3 },
      joint: { kind: 'basic', color: 0x9b7bff },
      rubber: { color: 0x120c2a },
      seam: { color: 0x7f6bff },
      frame: { color: 0xc8b8ff, metalness: 0.8 },
      amber: { kind: 'basic', color: 0xff5fd2 },
      glass: { color: 0x05030f, metalness: 0.4, roughness: 0.05 },
      visor: { color: 0xb08cff, opacity: 0.18 },
      eye: { color: 0xffffff },
      eyeGlow: { color: 0xc06bff, opacity: 0.6 },
      led: { color: 0xffe9a8 },
      cheek: { color: 0xff7ad8, opacity: 0.6 }
    },
    idColor: '#ff5fd2',
    shape: {
      head: { kind: 'lathe', profile: skinBallHead(0.4, 0.04, 1.0), sx: 1.0, sz: 0.98 },
      face: { yc: 0.36, hy: 0.21, phi: 1.0 }, faceFrame: 'amber',
      eyes: { y: 0.38, phi: 0.3, r: 0.075, mouthDy: 0.12 },
      ears: 'none',
      torso: { kind: 'lathe', profile: [[0, 0], [0.15, 0.02], [0.18, 0.1], [0.19, 0.22], [0.22, 0.36], [0.24, 0.46], [0.22, 0.54], [0.15, 0.6], [0.08, 0.635], [0, 0.645]], sx: 1.0, sz: 0.85 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvisMat: 'shell',
      arm: { kind: 'capsule', shoulder: 0.07, upper: [0.064, 0.055], elbow: 0.055, fore: [0.06, 0.05] },
      leg: { kind: 'capsule', hip: 0.08, thigh: [0.086, 0.075], knee: 0.068, shin: [0.08, 0.065] },
      boot: { kind: 'dome', w: 0.1, h: 0.1, l: 0.19, toe: 0.06 }
    },
    parts(M, R, add) {
      const tex = skinStarTexture();
      M.shell.map = tex; M.shell.emissiveMap = tex; M.shell.needsUpdate = true;
      const violet = skinGlow(0xb48cff, 1), pink = skinGlow(0xff7ad8, 1);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xc8a8ff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      // a tilted planet ring round his head, with a bright inner edge
      const ring = new THREE.Group(); ring.position.set(0, 0.66, -0.02); ring.rotation.set(-0.22, 0, 0.18);
      ring.add(keloMesh(new THREE.RingGeometry(0.4, 0.58, 64).rotateX(-Math.PI / 2), ringMat, { shadow: false }));
      ring.add(keloMesh(new THREE.TorusGeometry(0.4, 0.01, 6, 64).rotateX(Math.PI / 2), violet, { shadow: false }));
      add(R.head, ring); R.ring = ring;
      // a star on his antenna
      add(R.antenna, keloMesh(new THREE.OctahedronGeometry(0.06, 0), skinGlow(0xffe9a8, 1), { pos: [0, 0.2, 0], shadow: false }));
      // a glowing star-gem on his chest
      const gem = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.4, 0, 0.03);
      gem.add(keloMesh(new THREE.OctahedronGeometry(0.06, 0), pink, { shadow: false }));
      add(R.body, gem);
      // three little moons orbiting at different heights
      const orbit = new THREE.Group(); add(R.body, orbit); R.orbit = orbit;
      R.moons = [[0.62, 0.55, 0.04, 0xffe9a8], [0.55, 0.15, 0.03, 0x8fd8ff], [0.7, 0.85, 0.025, 0xff9ae0]].map(([r, y, s, c], i) => {
        const piv = new THREE.Group(); piv.rotation.y = i * 2.1; piv.position.y = y;
        piv.add(keloMesh(new THREE.SphereGeometry(s, 14, 10), skinGlow(c, 1), { pos: [r, 0, 0], shadow: false }));
        orbit.add(piv); return piv;
      });
      // hover rings under his feet
      const hover = new THREE.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
      ['lFoot', 'rFoot'].forEach(k => { add(R[k], keloMesh(new THREE.TorusGeometry(0.12, 0.012, 6, 28).rotateX(Math.PI / 2), hover, { pos: [0, -R.ankleY + 0.01, 0.06], shadow: false })); });
      // constellation sparkles on his shoulders and knees
      ['lArm', 'rArm', 'lKnee', 'rKnee'].forEach(k => add(R[k], keloMesh(new THREE.OctahedronGeometry(0.02, 0), skinGlow(0xffffff, 1), { pos: [0, -0.1, 0.075], shadow: false })));
    },
    update(R) {
      const t = skinNow();
      if (R.ring) R.ring.rotation.y = t * 0.25;
      if (R.moons) R.moons.forEach((m, i) => { m.rotation.y = i * 2.1 + t * (0.6 + i * 0.25); });
    }
  },
  {
    id: 'clockwork', name: 'Clockwork', priceCents: 349, currency: 'USD', rarity: 'legendary',
    blurb: 'A steam-age gentleman bot in brass and copper: a top hat with a gear band, brass lens eyes and a monocle chain, gauge ears, a boiler body with gears turning behind a glass chest window, and piston arms.',
    view: { yaw: 0.55, elev: 0.05 },
    palette: {
      shell: { color: 0xc9a04a, metalness: 0.9, roughness: 0.32, clearcoat: 0.3 },
      cream: { color: 0xb8683a, metalness: 0.9, roughness: 0.35, clearcoat: 0.2 },
      cover: { color: 0x3b2a1e, metalness: 0.1, roughness: 0.7 },
      joint: { color: 0x3a3836, metalness: 0.8, roughness: 0.4 },
      rubber: { color: 0x241a12 },
      seam: { color: 0x6a4a20 },
      frame: { color: 0xb8bcc2, metalness: 0.9, roughness: 0.25 },
      amber: { color: 0xffb347, emissive: 0xff7a10, emissiveIntensity: 0.9 },
      glass: { color: 0x120c06, metalness: 0.4, roughness: 0.08 },
      eye: { color: 0xffc66a },
      eyeGlow: { color: 0xff9a2a, opacity: 0.55 },
      led: { color: 0xffb347 }
    },
    idColor: '#ffb347',
    shape: {
      head: { kind: 'lathe', profile: [[0, -0.02], [0.24, -0.02], [0.27, 0.03], [0.28, 0.1], [0.28, 0.45], [0.27, 0.52], [0.24, 0.56], [0, 0.57]], sx: 1.05, sz: 1.0 },
      face: null, mouth: false, cheeks: false,
      eyes: { y: 0.35, phi: 0.32, r: 0.06, lift: 0.04 },
      ears: 'none', antenna: false,
      torso: { kind: 'lathe', profile: [[0, 0], [0.22, 0.01], [0.26, 0.06], [0.27, 0.15], [0.27, 0.45], [0.26, 0.53], [0.21, 0.59], [0.12, 0.63], [0, 0.64]], sx: 1.0, sz: 0.88 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvisMat: 'cream',
      arm: { kind: 'capsule', shoulder: 0.095, upper: [0.065, 0.06], elbow: 0.068, fore: [0.072, 0.066] },
      leg: { kind: 'capsule', hip: 0.095, thigh: [0.09, 0.085], knee: 0.085, shin: [0.095, 0.09] },
      boot: { kind: 'box', w: 0.13, h: 0.13, l: 0.22, toe: 0.05, mat: 'cream' }
    },
    parts(M, R, add) {
      const H = R.headProfile, copper = M.cream, brass = M.shell;
      const winGlass = new THREE.MeshPhysicalMaterial({ color: 0xffe2b0, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false });
      const rivet = new THREE.SphereGeometry(0.012, 6, 4);
      // brass lens bezels round both eyes, a monocle chain on his right
      [-1, 1].forEach(s => {
        const b = skinOnShape(new THREE.Group(), H, 1.05, 1, 0.35, s * 0.32, 0.0);
        b.add(keloMesh(new THREE.CylinderGeometry(0.085, 0.09, 0.05, 24).rotateX(Math.PI / 2), M.glass, { pos: [0, 0, 0.012] }));
        b.add(keloMesh(new THREE.TorusGeometry(0.085, 0.018, 8, 26), s > 0 ? copper : brass, { pos: [0, 0, 0.038] }));
        add(R.head, b);
      });
      const chain = new THREE.CatmullRomCurve3([[0.17, 0.27, 0.27], [0.25, 0.14, 0.24], [0.3, 0.08, 0.16]].map(v => new THREE.Vector3(...v)));
      add(R.head, keloMesh(new THREE.TubeGeometry(chain, 16, 0.006, 5, false), M.frame, { shadow: false }));
      // a copper speaker grille for a mouth
      const grille = skinOnShape(new THREE.Group(), H, 1.05, 1, 0.15, 0, 0.0);
      grille.add(keloMesh(keloRoundedBox(0.22, 0.12, 0.03, 0.03, 0.008), copper));
      [-0.03, 0, 0.03].forEach(y => grille.add(keloMesh(keloRoundedBox(0.17, 0.012, 0.01, 0.005, 0.002), M.glass, { pos: [0, y, 0.016], shadow: false })));
      add(R.head, grille);
      // rivets round the head
      [0.06, 0.5].forEach(y => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(R.head, keloMesh(rivet, copper, { pos: [Math.sin(a) * 0.285 * 1.05, y, Math.cos(a) * 0.285], shadow: false })); } });
      // gauge ears: a brass dial with a cream face and a needle
      [-1, 1].forEach(s => {
        const g = new THREE.Group(); g.position.set(s * 0.3, 0.33, 0); g.rotation.y = s * Math.PI / 2;
        g.add(keloMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24).rotateX(Math.PI / 2), brass));
        g.add(keloMesh(new THREE.CircleGeometry(0.08, 24), new THREE.MeshBasicMaterial({ color: 0xf3ead2 }), { pos: [0, 0, 0.026], shadow: false }));
        const needle = keloMesh(keloRoundedBox(0.008, 0.07, 0.004, 0.002, 0.001), new THREE.MeshBasicMaterial({ color: 0x8a1f10 }), { pos: [0, 0.02, 0.029], shadow: false });
        needle.rotation.z = -0.6; g.add(needle);
        add(R.head, g);
      });
      // the top hat: brim, crown, a copper band with a gear
      add(R.head, keloMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 32), M.cover, { pos: [0, 0.575, 0] }));
      add(R.head, keloMesh(new THREE.CylinderGeometry(0.22, 0.2, 0.34, 28), M.cover, { pos: [0, 0.76, 0] }));
      add(R.head, keloMesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 28), copper, { pos: [0, 0.62, 0] }));
      const hatGear = keloMesh(skinGearGeometry(0.07, 10, 0.02), brass, { pos: [0.12, 0.65, 0.17] }); hatGear.rotation.y = 0.6; add(R.head, hatGear);
      // the chest window: gears turning behind glass, in a riveted bezel, and a pressure gauge
      const win = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.33, 0, 0.0);
      win.add(keloMesh(new THREE.CircleGeometry(0.15, 32), M.glass, { pos: [0, 0, 0.004], shadow: false }));
      R.gears = [[0, 0, 0.09, 12, copper], [0.09, 0.07, 0.055, 9, brass], [-0.08, -0.07, 0.05, 8, brass]].map(([x, y, r, n, m], i) => {
        const g = keloMesh(skinGearGeometry(r, n, 0.015), m, { pos: [x, y, 0.016] });
        g.userData.spin = (i % 2 ? -1 : 1) * 0.9 * 0.09 / r;
        win.add(g); return g;
      });
      const glassD = keloMesh(new THREE.CircleGeometry(0.15, 32), winGlass, { pos: [0, 0, 0.034], shadow: false }); glassD.renderOrder = 2; win.add(glassD);
      win.add(keloMesh(new THREE.TorusGeometry(0.155, 0.022, 8, 32), brass, { pos: [0, 0, 0.028] }));
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; win.add(keloMesh(rivet, copper, { pos: [Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0.05], shadow: false })); }
      add(R.body, win);
      // rivet rows on the boiler body
      [0.08, 0.52].forEach(y => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(R.body, keloMesh(rivet, copper, { pos: [Math.sin(a) * keloProfileR(R.torsoProfile, y) * R.TSX, y, Math.cos(a) * keloProfileR(R.torsoProfile, y) * R.TSZ], shadow: false })); } });
      // a boiler tank on his back, copper pipes to his shoulders, a little chimney
      add(R.body, keloMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.4, 24), copper, { pos: [0, 0.35, -0.3] }));
      add(R.body, keloMesh(new THREE.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), copper, { pos: [0, 0.55, -0.3] }));
      [0.25, 0.45].forEach(y => add(R.body, keloMesh(new THREE.TorusGeometry(0.142, 0.012, 6, 24).rotateX(Math.PI / 2), brass, { pos: [0, y, -0.3] })));
      add(R.body, keloMesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 12), M.joint, { pos: [0.08, 0.7, -0.32] }));
      [-1, 1].forEach(s => {
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.1, 0.5, -0.28), new THREE.Vector3(s * 0.22, 0.62, -0.18), new THREE.Vector3(s * 0.3, 0.62, -0.06)]);
        add(R.body, keloMesh(new THREE.TubeGeometry(c, 12, 0.02, 8, false), copper));
      });
      // pistons along the outside of each upper arm, copper rings at elbows and knees
      ['lArm', 'rArm'].forEach((k, i) => {
        const s = i ? 1 : -1;
        add(R[k], keloMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), copper, { pos: [s * 0.075, -0.12, 0] }));
        add(R[k], keloMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8), M.frame, { pos: [s * 0.075, -0.26, 0] }));
        add(R[k], keloMesh(skinCapGeometry(0.12, 1.2).rotateX(-Math.PI / 2), copper, { pos: [0, 0.01, 0] }));
      });
      ['lElbow', 'rElbow'].forEach(k => add(R[k], skinLimbRing(0.075, 0.014, -0.03, copper)));
      ['lKnee', 'rKnee'].forEach(k => { add(R[k], skinLimbRing(0.1, 0.016, -0.03, copper)); add(R[k], skinLimbRing(0.098, 0.012, -0.34, brass)); });
    },
    update(R) {
      const t = skinNow();
      (R.gears || []).forEach(g => { g.rotation.z = t * g.userData.spin; });
    }
  },
  ...(() => {
    const _anim = (bone, obj) => { bone.add(obj); if (typeof keloBuiltParts !== 'undefined') keloBuiltParts.add(obj); return obj; };
    const _shape = (head, torso, arm, leg, boot, extra) => ({ ...KELO_SHAPE_CLASSIC, head, torso, arm, leg, boot, ...extra });
    const _hex = (r, h) => new THREE.CylinderGeometry(r, r * 0.92, h, 6);
    return [
      // 1. TECH — Titanium Pro (Rare): angular mech crest, cyclops visor, swept jetpack thrusters
      {
        id: 'titanium_pro', name: 'Titanium Pro', category: 'tech', priceCents: 299, currency: 'USD', rarity: 'rare',
        blurb: 'Aerospace titanium mech with swept jetpack thrusters and ice-blue cyclops visor.',
        palette: { shell: { color: 0xcbd5e1, metalness: 0.82, roughness: 0.2 }, cream: { color: 0xf8fafc, roughness: 0.3 }, cover: { color: 0x334155, metalness: 0.65 }, eye: { color: 0x38bdf8 }, eyeGlow: { color: 0x38bdf8 }, led: { color: 0x38bdf8 } },
        shape: _shape({ kind: 'lathe', profile: skinBallHead(0.32, 0.04, 0.92), sx: 1.08, sz: 0.95 }, { kind: 'lathe', profile: [[0, 0.16], [0.22, 0.2], [0.28, 0.44], [0.24, 0.6], [0, 0.63]], sx: 1.12, sz: 0.88 }, { kind: 'capsule', shoulder: 0.075, upper: [0.05, 0.048], elbow: 0.055, fore: [0.09, 0.08] }, { kind: 'capsule', hip: 0.075, thigh: [0.068, 0.06], knee: 0.065, shin: [0.095, 0.085] }, { kind: 'box', w: 0.14, h: 0.09, l: 0.24, toe: 0.05, sole: 0.025 }, { ears: 'none', antenna: false }),
        parts(M, R, add) {
          const glow = skinGlow(0x38bdf8, 0.95);
          add(R.head, keloMesh(keloRoundedBox(0.42, 0.1, 0.06, 0.02, 0.01), M.glass, { pos: [0, 0.28, 0.28], shadow: false }));
          add(R.head, keloMesh(keloRoundedBox(0.36, 0.04, 0.02, 0.01, 0.005), glow, { pos: [0, 0.28, 0.31], shadow: false }));
          add(R.head, keloMesh(keloRoundedBox(0.08, 0.16, 0.34, 0.02, 0.01), M.cover, { pos: [0, 0.56, -0.02] }));
          [-1, 1].forEach(s => {
            add(R.body, keloMesh(keloRoundedBox(0.14, 0.1, 0.18, 0.02, 0.01), M.cover, { pos: [s * 0.33, 0.53, 0] }));
            add(R.body, keloMesh(new THREE.CylinderGeometry(0.055, 0.075, 0.24, 12), M.cover, { pos: [s * 0.12, 0.38, -0.26], rot: [0.22, 0, s * 0.15] }));
            add(R.body, keloMesh(new THREE.CircleGeometry(0.05, 12).rotateX(Math.PI / 2), glow, { pos: [s * 0.14, 0.26, -0.29], shadow: false }));
          });
        }
      },
      // 2. TECH — Carbon Stealth (Epic): faceted stealth cowl, dual crimson NVGs, dorsal stealth fins
      {
        id: 'carbon_stealth', name: 'Carbon Stealth', category: 'tech', priceCents: 399, currency: 'USD', rarity: 'epic',
        blurb: 'Faceted matte-carbon recon chassis with dual crimson NVGs and dorsal stealth fins.',
        palette: { shell: { color: 0x18181b, metalness: 0.45, roughness: 0.42 }, cream: { color: 0x27272a, roughness: 0.5 }, cover: { color: 0x09090b, metalness: 0.7 }, eye: { color: 0xf43f5e }, eyeGlow: { color: 0xf43f5e }, led: { color: 0xf43f5e } },
        shape: _shape({ kind: 'lathe', profile: [[0, -0.04], [0.26, 0.04], [0.3, 0.28], [0.24, 0.52], [0, 0.56]], sx: 1.0, sz: 1.08 }, { kind: 'lathe', profile: [[0, 0.16], [0.18, 0.22], [0.25, 0.46], [0.21, 0.6], [0, 0.63]], sx: 1.05, sz: 0.82 }, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { ears: 'none', antenna: false, mouth: false }),
        parts(M, R, add) {
          const red = skinGlow(0xf43f5e, 1);
          [-1, 1].forEach(s => {
            add(R.head, keloMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.12, 12).rotateX(Math.PI / 2), M.cover, { pos: [s * 0.11, 0.27, 0.29] }));
            add(R.head, keloMesh(new THREE.CircleGeometry(0.048, 12), red, { pos: [s * 0.11, 0.27, 0.352], shadow: false }));
            add(R.body, keloMesh(new THREE.ConeGeometry(0.05, 0.38, 4), M.cover, { pos: [s * 0.13, 0.56, -0.22], rot: [-0.55, 0, s * -0.25] }));
            add(R[s < 0 ? 'lElbow' : 'rElbow'], keloMesh(keloRoundedBox(0.03, 0.26, 0.09, 0.01, 0.005), red, { pos: [s * 0.07, -0.14, -0.02], shadow: false }));
          });
        }
      },
      // 3. TECH — Arctic Rescue (Rare): emergency strobe dome, snow-tread boots, med-pack & twin whip antennas
      {
        id: 'arctic_rescue', name: 'Arctic Rescue', category: 'tech', priceCents: 249, currency: 'USD', rarity: 'rare',
        blurb: 'Glacier-white polar responder with roof strobe beacon, med-kit pack, and snow treads.',
        palette: { shell: { color: 0xf8fafc, roughness: 0.28 }, cream: { color: 0xf97316, roughness: 0.38 }, cover: { color: 0x1e293b }, eye: { color: 0x38bdf8 }, eyeGlow: { color: 0x38bdf8 }, led: { color: 0xf97316 } },
        shape: _shape({ kind: 'lathe', profile: skinBallHead(0.31, 0.04, 0.96), sx: 1.04, sz: 1.0 }, KELO_SHAPE_CLASSIC.torso, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, { kind: 'box', w: 0.17, h: 0.11, l: 0.28, toe: 0.06, sole: 0.04 }, { ears: 'none', antenna: false }),
        parts(M, R, add) {
          const orange = skinGlow(0xf97316, 0.95);
          add(R.head, keloMesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 16), orange, { pos: [0, 0.61, 0], shadow: false }));
          add(R.head, keloMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 16), M.cover, { pos: [0, 0.55, 0] }));
          add(R.body, keloMesh(keloRoundedBox(0.32, 0.3, 0.14, 0.03, 0.01), M.cream, { pos: [0, 0.38, -0.24] }));
          add(R.body, keloMesh(keloRoundedBox(0.14, 0.04, 0.02, 0.005, 0.002), M.shell, { pos: [0, 0.38, -0.315], shadow: false }));
          add(R.body, keloMesh(keloRoundedBox(0.04, 0.14, 0.02, 0.005, 0.002), M.shell, { pos: [0, 0.38, -0.315], shadow: false }));
          [-1, 1].forEach(s => add(R.body, keloMesh(new THREE.CylinderGeometry(0.008, 0.012, 0.45, 8), M.cover, { pos: [s * 0.14, 0.72, -0.24] })));
        }
      },
      // 4. TECH — Cobalt Racer ⭐ LEGENDARY: aerodynamic aero-head, GT rear spoiler, spinning chest turbo-fan
      {
        id: 'cobalt_racer', name: 'Cobalt Racer', category: 'tech', priceCents: 549, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary half robot, half race car: a nose-cone chest with a jet fan, racing slicks on his shoulders and heels that turn as he goes, a carbon rear wing and flaming exhausts.',
        palette: { shell: { color: 0x1246d8, metalness: 0.45, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }, cream: { color: 0xf6f8fb, roughness: 0.25, clearcoat: 1 }, cover: { color: 0x3a3f48, surface: 'carbon' }, joint: { color: 0x15181d, roughness: 0.6 }, rubber: { color: 0x101114 }, amber: { color: 0xffd21a, roughness: 0.3, emissive: 0x4a3000, emissiveIntensity: 0.4 }, glass: { color: 0x080d18, roughness: 0.04 }, eye: { color: 0xffe04a }, eyeGlow: { color: 0xffc21a, opacity: 0.45 }, led: { color: 0xff3a2a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.0], [0.17, 0.0], [0.22, 0.06], [0.25, 0.16], [0.255, 0.27], [0.23, 0.38], [0.16, 0.46], [0.07, 0.49], [0, 0.495]], sx: 0.98, sz: 1.32 },
          { kind: 'lathe', profile: [[0, 0.02], [0.13, 0.03], [0.17, 0.12], [0.22, 0.28], [0.25, 0.42], [0.23, 0.53], [0.14, 0.62], [0, 0.65]], sx: 1.02, sz: 0.86 },
          { kind: 'capsule', shoulder: 0.07, upper: [0.05, 0.046], upperMat: 'joint', elbow: 0.052, fore: [0.074, 0.056] },
          { kind: 'capsule', hip: 0.075, thigh: [0.074, 0.064], thighMat: 'joint', knee: 0.066, shin: [0.072, 0.098] },
          { kind: 'box', w: 0.1, h: 0.085, l: 0.2, toe: 0.06, sole: 0.022, toeH: 0.42, mat: 'shell', shaftMat: 'cream' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, faceFrame: 'cream', face: { yc: 0.225, hy: 0.115, phi: 1.2 }, eyes: { y: 0.225, phi: 0.42, r: 0.062, tilt: -0.35, sy: 0.75, lift: 0.014 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, waistMat: 'joint', pelvisMat: 'cover' }),
        view: { yaw: 0.55, elev: 0.06 },
        parts(M, R, add) {
          const carbon = M.cover, white = M.cream, H = R.headProfile, chrome = new THREE.MeshStandardMaterial({ color: 0xd4d9e0, metalness: 1, roughness: 0.16 });
          // the chest is a racing car's nose: a wedge running forward and down, white-tipped, with a front wing
          const nose = (z0, z1) => keloGrid(22, 10, (u, v) => { const a = u * Math.PI * 2, q = z0 + (z1 - z0) * v, k = Math.pow(1 - q, 0.62), e = x => Math.sign(x) * Math.pow(Math.abs(x), 0.75); return [e(Math.sin(a)) * 0.17 * (0.3 + 0.7 * k) * (q > 0.995 ? 0 : 1), 0.36 - 0.13 * q + e(Math.cos(a)) * 0.13 * (0.22 + 0.78 * k) * (q > 0.995 ? 0 : 1), 0.08 + 0.36 * q]; }, true);
          add(R.body, keloMesh(nose(0, 0.72), M.shell)); add(R.body, keloMesh(nose(0.72, 1), white));
          const foil = (span, chord, th, camber) => keloGrid(24, 1, (u, v) => { const a = u * Math.PI * 2, z = Math.cos(a) * chord / 2; return [(v - 0.5) * span, Math.sin(a) * th * (0.55 + 0.45 * Math.cos(a)) + camber * z * z / (chord * chord) * 4, z]; }, true);
          add(R.body, keloMesh(foil(0.36, 0.09, 0.009, 0.012), carbon, { pos: [0, 0.2, 0.4] })); [-1, 1].forEach(s => add(R.body, keloMesh(keloRoundedBox(0.01, 0.055, 0.11, 0.004, 0.002), M.amber, { pos: [s * 0.18, 0.215, 0.4] })));
          // the jet fan on top of the nose, behind the cockpit lip
          const duct = new THREE.Group(); duct.position.set(0, 0.49, 0.19); duct.rotation.x = -0.5; duct.add(keloMesh(new THREE.TorusGeometry(0.085, 0.018, 10, 30), chrome)); duct.add(keloMesh(new THREE.CircleGeometry(0.08, 24), M.joint, { pos: [0, 0, -0.018], shadow: false })); add(R.body, duct);
          const fan = keloMesh(skinMerge(Array.from({ length: 9 }, (_, i) => [keloGrid(2, 3, (u, v) => { const q = (u - 0.5) * (0.9 - 0.4 * v); return [Math.sin(q) * (0.012 + 0.062 * v), Math.cos(q) * (0.012 + 0.062 * v), q * 0.028]; }), [0, 0, 0], [0, 0, i * Math.PI * 2 / 9]])), new THREE.MeshStandardMaterial({ color: 0xffd21a, metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide }), { pos: [0, 0, 0.0] }); fan.userData.moving = 'fan'; duct.add(fan); R.fan = fan;
          // slicks: fat tyres with a yellow band and a five-spoke rim
          const tyreP = (r, w) => [[r * 0.62, -w], [r * 0.93, -w], [r, -w * 0.72], [r, w * 0.72], [r * 0.93, w], [r * 0.62, w]].map(v => new THREE.Vector2(...v));
          const wheel = (r, w) => { const g = new THREE.Group(); g.add(keloMesh(new THREE.LatheGeometry(tyreP(r, w), 30).rotateZ(-Math.PI / 2), skinRubber)); [-1, 1].forEach(s => { g.add(keloMesh(new THREE.TorusGeometry(r * 0.84, r * 0.035, 6, 30).rotateY(Math.PI / 2), M.amber, { pos: [s * w * 1.0, 0, 0], shadow: false })); }); g.add(keloMesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w * 1.2, 24).rotateZ(Math.PI / 2), M.joint)); g.add(keloMesh(skinMerge([-1, 1].flatMap(s => Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 0.4; return [keloRoundedBox(0.014, r * 0.56, r * 0.17, 0.005, 0.002), [s * w * 0.66, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32], [a, 0, 0]]; })).concat([[new THREE.CylinderGeometry(r * 0.15, r * 0.15, w * 1.7, 12).rotateZ(Math.PI / 2)]].map(([q]) => [q.toNonIndexed()]))), chrome)); keloJoinRigid(g, new Set()); return g; };
          const skinRubber = skinStuff('rubber', 0x17181b);
          R.wheels = [];
          ['lArm', 'rArm'].forEach((k, i) => { const s = i ? 1 : -1, w = wheel(0.145, 0.05); w.position.set(s * 0.105, 0.0, 0); w.userData.r = 0.145; skinLean(R, k, 1, add).add(w); w.userData.moving = 'own'; R.wheels.push(w); });
          ['lFoot', 'rFoot'].forEach((k, i) => { const s = i ? 1 : -1, w = wheel(0.062, 0.022); w.position.set(s * 0.115, -R.ankleY + 0.066, -0.09); w.userData.r = 0.062; R.wheels.push(skinMoving(R[k], w, add)); });
          // the rear wing on two swan necks, end plates, a rain light; an air intake over his head
          add(R.body, keloMesh(foil(0.86, 0.2, 0.018, 0.03), carbon, { pos: [0, 0.78, -0.5], rot: [0.16, 0, 0] })); add(R.body, keloMesh(foil(0.84, 0.09, 0.01, 0.02), M.shell, { pos: [0, 0.85, -0.6], rot: [0.55, 0, 0] }));
          [-1, 1].forEach(s => { add(R.body, keloMesh(keloRoundedBox(0.014, 0.2, 0.3, 0.02, 0.003), M.amber, { pos: [s * 0.435, 0.79, -0.53] })); add(R.body, skinPipe([[s * 0.09, 0.34, -0.17], [s * 0.1, 0.5, -0.36], [s * 0.11, 0.8, -0.44], [s * 0.11, 0.82, -0.49]], 0.016, carbon, 18, 8));
            // side pipes: chrome exhausts sweeping back, with a flame that jumps as he runs
            add(R.body, skinPipe([[s * 0.13, 0.2, 0.1], [s * 0.225, 0.13, 0.0], [s * 0.21, 0.14, -0.16], [s * 0.16, 0.2, -0.3]], 0.026, chrome, 24, 12)); });
          const blaze = skinLit(skinRamp('jet', [[0, '#d8f4ff'], [0.3, '#58b8ff'], [0.65, '#ff8a2a'], [1, '#ff3a0a']])), cone = keloGrid(10, 6, (u, v) => { const a = u * Math.PI * 2, r = 0.022 * Math.sqrt(1 - v) * (1 + v); return [Math.sin(a) * r, v * 0.17, Math.cos(a) * r]; }, true);
          R.jets = [-1, 1].map(s => skinMoving(R.body, keloMesh(cone, blaze, { pos: [s * 0.16, 0.2, -0.3], rot: [-1.2, 0, s * 0.3], shadow: false }), add));
          const rain = keloMesh(keloRoundedBox(0.05, 0.09, 0.02, 0.01, 0.004), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), { pos: [0, 0.2, -0.19], shadow: false }); R.rain = skinMoving(R.body, rain, add);
          // the helmet: a white stripe over the top, a spoiler at the back, a chin vent
          add(R.head, keloMesh(keloGrid(4, 20, (u, v) => { const a = 0.55 + v * 2.2, y = 0.25 + Math.sin(a) * 0.252, r = keloProfileR(H, y), z = Math.cos(a) >= 0 ? 1 : -1, w = (u - 0.5) * 0.11; return [w, y, z * Math.sqrt(Math.max(0, r * r - w * w / (R.HSX * R.HSX))) * R.HSZ * 1.004]; }), new THREE.MeshPhysicalMaterial({ color: 0xf6f8fb, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }), { shadow: false }));
          add(R.head, keloMesh(foil(0.3, 0.12, 0.012, 0.02), carbon, { pos: [0, 0.41, -0.3], rot: [0.35, 0, 0] }));
          add(R.head, skinOnShape(keloMesh(keloRoundedBox(0.13, 0.035, 0.03, 0.015, 0.005), carbon), H, R.HSX, R.HSZ, 0.06, 0, 0.0));
        },
        update(R, dt) {
          const t = skinNow(), run = skinStride(R);
          R.roll = (R.roll || 0) + (dt || 0.016) * (0.4 + run * 9);
          (R.wheels || []).forEach(w => { w.rotation.x = R.roll * 0.145 / w.userData.r; });
          if (R.fan) R.fan.rotation.z = -t * 9;
          (R.jets || []).forEach((j, i) => { j.scale.set(1, (0.45 + run * 1.1) * (0.85 + 0.2 * Math.sin(t * 31 + i * 2)), 1); });
          if (R.rain) R.rain.material.color.setHex(Math.sin(t * 9) > 0 ? 0xff2a1a : 0x5a0a06);
        }
      },
      // 5. TECH — Copper Foundry ⭐ LEGENDARY: heavy furnace chest with pulsing molten core & twin smokestacks
      {
        id: 'copper_foundry', name: 'Copper Foundry', category: 'tech', priceCents: 599, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary walking furnace: a pot-bellied hammered copper stove with a barred fire door, a tiny welder-visored head, a leather apron and two chimneys that puff smoke.',
        palette: { shell: { color: 0xc4703a, metalness: 0.95, roughness: 0.32, surface: 'hammered' }, cream: { color: 0xd9ad4c, metalness: 0.95, roughness: 0.28, surface: 'brass' }, cover: { color: 0x34302e, metalness: 0.6, roughness: 0.6, surface: 'castiron' }, joint: { color: 0x2a2624, roughness: 0.7 }, rubber: { color: 0x1c1815 }, amber: { color: 0xd9ad4c, metalness: 0.9, roughness: 0.3 }, glass: { color: 0x120804 }, eye: { color: 0xffc04a }, eyeGlow: { color: 0xff7a10, opacity: 0.6 }, led: { color: 0xff8a2a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.0], [0.19, 0], [0.205, 0.02], [0.205, 0.26], [0.19, 0.32], [0.14, 0.38], [0.06, 0.41], [0, 0.415]], sx: 1.05, sz: 1.0 },
          { kind: 'lathe', profile: [[0, -0.16], [0.17, -0.155], [0.26, -0.09], [0.315, 0.04], [0.33, 0.18], [0.31, 0.32], [0.25, 0.46], [0.19, 0.54], [0.17, 0.6], [0.17, 0.64], [0, 0.65]], sx: 0.9, sz: 1.08 },
          { kind: 'hose', shoulder: 0.1, upper: [0.062, 0.058], upperMat: 'joint', elbow: 0.066, fore: [0.1, 0.092] },
          { kind: 'capsule', hip: 0.085, thigh: [0.08, 0.075], thighMat: 'cover', knee: 0.08, shin: [0.095, 0.105], shinMat: 'shell' },
          { kind: 'box', w: 0.118, h: 0.11, l: 0.2, toe: 0.045, sole: 0.035, toeH: 0.8, mat: 'cover' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, faceFrame: 'cream', face: { yc: 0.17, hy: 0.085, phi: 1.05 }, eyes: { y: 0.17, phi: 0.4, r: 0.05, lift: 0.014 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'cover' }),
        view: { yaw: 0.4, elev: 0.05 },
        parts(M, R, add) {
          const iron = M.cover, brass = M.cream, T = R.torsoProfile, rivet = new THREE.SphereGeometry(0.014, 8, 6);
          const rivets = (bone, prof, sx, sz, y, n) => add(bone, keloMesh(skinMerge(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = keloProfileR(prof, y); return [rivet, [Math.sin(a) * r * sx, y, Math.cos(a) * r * sz]]; })), brass, { shadow: false }));
          const band = (y, tube) => { const m = keloMesh(new THREE.TorusGeometry(keloProfileR(T, y) + 0.002, tube, 8, 44).rotateX(Math.PI / 2), brass, { pos: [0, y, 0] }); m.scale.set(R.TSX, 1, R.TSZ); add(R.body, m); };
          band(-0.03, 0.016); band(0.42, 0.016); rivets(R.body, T, R.TSX, R.TSZ, 0.0, 22); rivets(R.body, T, R.TSX, R.TSZ, 0.45, 18); rivets(R.head, R.headProfile, R.HSX, R.HSZ, 0.035, 14);
          // the fire door: coals glowing behind thick bars, a hinge, a latch
          const coals = skinTexture('coals', 128, 128, (g, N, r) => { g.fillStyle = '#5a0e02'; g.fillRect(0, 0, N, N); for (let i = 0; i < 120; i++) { const x = r() * N, y = r() * N, q = 5 + r() * 12, G = g.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, ['#fff0a0', '#ffb030', '#ff6a10'][i % 3]); G.addColorStop(0.7, '#e03a06'); G.addColorStop(1, 'rgba(90,14,2,0)'); g.fillStyle = G; g.fillRect(x - q, y - q, q * 2, q * 2); } });
          const at = skinOnShape(new THREE.Group(), T, R.TSX, R.TSZ, 0.17, 0, 0.0);
          const fire = keloMesh(new THREE.CircleGeometry(0.15, 32), skinLit(coals), { pos: [0, 0, 0.012], shadow: false }); fire.userData.moving = 'fire'; at.add(fire);
          at.add(keloMesh(new THREE.TorusGeometry(0.155, 0.032, 10, 36), iron, { pos: [0, 0, 0.012] }));
          [-0.09, -0.03, 0.03, 0.09].forEach(x => at.add(keloMesh(new THREE.CylinderGeometry(0.012, 0.012, 2 * Math.sqrt(0.0235 - x * x), 8), iron, { pos: [x, 0, 0.035] })));
          at.add(keloMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.29, 8).rotateZ(Math.PI / 2), iron, { pos: [0, 0, 0.044] }));
          [-0.07, 0.07].forEach(y => at.add(keloMesh(keloRoundedBox(0.07, 0.034, 0.03, 0.01, 0.004), brass, { pos: [-0.175, y, 0.004] })));
          at.add(keloMesh(new THREE.TorusGeometry(0.03, 0.009, 6, 16), brass, { pos: [0.185, 0, 0.03] }));
          add(R.body, at); R.fire = fire;
          // a pressure gauge, a pipe round his side
          const dial = skinOnShape(new THREE.Group(), T, R.TSX, R.TSZ, 0.47, 0.55, 0.012); dial.add(keloMesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 22).rotateX(Math.PI / 2), brass)); dial.add(keloMesh(new THREE.CircleGeometry(0.043, 22), new THREE.MeshStandardMaterial({ color: 0xf6efdc, roughness: 0.6 }), { pos: [0, 0, 0.0165], shadow: false }));
          const needle = keloMesh(new THREE.BoxGeometry(0.006, 0.036, 0.003).translate(0, 0.014, 0), new THREE.MeshStandardMaterial({ color: 0xb01c10 }), { pos: [0, 0, 0.019], shadow: false }); needle.userData.moving = 'needle'; dial.add(needle); add(R.body, dial); R.needle = needle;
          // the chimneys, from the back of the stove, with brass caps; smoke in puffs
          const puff = new THREE.IcosahedronGeometry(0.075, 2); R.puffs = [];
          [-1, 1].forEach(s => {
            const top = [s * 0.235, s > 0 ? 1.0 : 0.88, -0.44];
            add(R.body, skinPipe([[s * 0.13, 0.12, -0.28], [s * 0.17, 0.2, -0.42], [s * 0.21, 0.42, -0.44], top], 0.062, M.shell, 26, 16));
            add(R.body, keloMesh(new THREE.LatheGeometry([[0.045, 0.02], [0.066, -0.03], [0.08, 0], [0.084, 0.05], [0.066, 0.055], [0.055, 0.03]].map(v => new THREE.Vector2(...v)), 20), brass, { pos: top }));
            add(R.body, keloMesh(new THREE.TorusGeometry(0.067, 0.012, 8, 20).rotateX(Math.PI / 2), brass, { pos: [s * 0.212, 0.45, -0.44] }));
            add(R.body, keloMesh(new THREE.CircleGeometry(0.056, 18).rotateX(-Math.PI / 2), skinGlow(0xff7a1a, 1), { pos: [top[0], top[1] + 0.032, top[2]], shadow: false }));
            for (let i = 0; i < 3; i++) { const p = keloMesh(puff, new THREE.MeshStandardMaterial({ color: 0xb8b2aa, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false }), { pos: top, shadow: false }); p.userData.puff = { top, at: i / 3 + (s > 0 ? 0 : 0.17) }; R.puffs.push(skinMoving(R.body, p, add)); }
          });
          // his lid: a brass knob; a grille under the visor
          add(R.head, keloMesh(new THREE.SphereGeometry(0.035, 14, 10), brass, { pos: [0, 0.435, 0] }));
          add(R.head, keloMesh(new THREE.TorusGeometry(0.21, 0.014, 8, 32).rotateX(Math.PI / 2), brass, { pos: [0, 0.285, 0] }));
          // blacksmith's fists: iron-banded copper gauntlets
          ['lElbow', 'rElbow'].forEach(k => { add(R[k], skinLimbRing(0.098, 0.018, -0.06, iron)); add(R[k], skinLimbRing(0.096, 0.018, -0.25, brass)); });
          ['lArm', 'rArm'].forEach(k => add(R[k], keloMesh(skinCapGeometry(0.118, 1.35).rotateX(-Math.PI / 2), M.shell, { pos: [0, 0.0, 0] })));
          ['lKnee', 'rKnee'].forEach(k => add(R[k], skinLimbRing(0.106, 0.014, -0.36, brass)));
          // a leather apron: it folds over his knees
          const r = keloProfileR(T, -0.04);
          skinHang(R, add, 16, 9, (u, v) => { const a = (u * 2 - 1) * 0.95; return [Math.sin(a) * (r * R.TSX + 0.012 + 0.03 * v), -0.045 - 0.42 * v, Math.cos(a) * (r * R.TSZ + 0.012 + 0.02 * v)]; }, skinStuff('fineleather', 0x5a3219, { side: THREE.DoubleSide }), { gap: 0.02 });
        },
        update(R, dt) {
          const t = skinNow();
          if (R.fire) { const k = 0.8 + 0.2 * Math.sin(t * 3.1) + 0.08 * Math.sin(t * 11); R.fire.material.color.setRGB(k * 1.1, k, k); }
          if (R.needle) R.needle.rotation.z = -0.6 + 0.25 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 13);
          (R.puffs || []).forEach(p => { const u = (t * 0.3 + p.userData.puff.at) % 1, o = p.userData.puff.top; p.position.set(o[0] + 0.05 * Math.sin(u * 6), o[1] + 0.05 + u * 0.5, o[2] - u * 0.18); p.scale.setScalar(0.35 + u * 1.1); p.material.opacity = 0.55 * (1 - u); });
        }
      },
      // 6. NATURE — Okanagan Pine (Rare): ranger brimmed hat, pine-cone pack, hip lantern
      {
        id: 'okanagan_pine', name: 'Okanagan Pine', category: 'nature', priceCents: 199, currency: 'USD', rarity: 'rare',
        blurb: 'Forest ranger Kelo with a wide-brim ranger hat, pine-cone backpack, and glowing trail lantern.',
        palette: { shell: { color: 0x15803d, roughness: 0.55 }, cream: { color: 0xd97706, roughness: 0.65 }, cover: { color: 0x14532d }, eye: { color: 0xa7f3d0 }, eyeGlow: { color: 0x34d399 }, led: { color: 0x4ade80 } },
        shape: KELO_SHAPE_CLASSIC,
        parts(M, R, add) {
          const glow = skinGlow(0xfef08a, 0.95);
          add(R.head, keloMesh(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 24), M.cream, { pos: [0, 0.54, 0] }));
          add(R.head, keloMesh(new THREE.CylinderGeometry(0.2, 0.25, 0.22, 16), M.cream, { pos: [0, 0.66, 0] }));
          add(R.body, keloMesh(new THREE.ConeGeometry(0.16, 0.36, 8), M.cream, { pos: [0, 0.42, -0.25], rot: [Math.PI, 0, 0] }));
          add(R.body, keloMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), glow, { pos: [0.27, 0.22, 0.06], shadow: false }));
          add(R.body, keloMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 10), M.cover, { pos: [0.27, 0.29, 0.06] }));
        }
      },
      // 7. NATURE — Autumn Maple (Rare): curved maple-leaf crown crest, flared autumn shoulder capes
      {
        id: 'autumn_maple', name: 'Autumn Maple', category: 'nature', priceCents: 249, currency: 'USD', rarity: 'rare',
        blurb: 'Crimson foliage spirit with a triple maple-leaf crown and flared autumn shoulder capes.',
        palette: { shell: { color: 0xdc2626, roughness: 0.48 }, cream: { color: 0xf59e0b, roughness: 0.52 }, cover: { color: 0x451a03 }, eye: { color: 0xfef08a }, eyeGlow: { color: 0xfacc15 }, led: { color: 0xf97316 } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, { kind: 'lathe', profile: [[0, 0.16], [0.24, 0.22], [0.25, 0.45], [0.19, 0.61], [0, 0.64]], sx: 1.04, sz: 0.88 }, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { antenna: false }),
        parts(M, R, add) {
          [-0.6, 0, 0.6].forEach((rz, i) => {
            add(R.head, keloMesh(new THREE.ConeGeometry(0.08, 0.26 + (i === 1 ? 0.08 : 0), 4), M.cream, { pos: [Math.sin(rz) * 0.14, 0.64, 0], rot: [0, 0, -rz] }));
          });
          [-1, 1].forEach(s => {
            add(R.body, keloMesh(new THREE.ConeGeometry(0.16, 0.28, 5), M.cream, { pos: [s * 0.26, 0.48, -0.04], rot: [0, 0, s * -0.45] }));
          });
        }
      },
      // 8. NATURE — Glacial Frost ⭐ LEGENDARY: jagged ice-crystal crown, shoulder shards, orbiting snowflakes
      {
        id: 'glacial_frost', name: 'Glacial Frost', category: 'nature', priceCents: 549, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary ice golem: a hulking giant of blue glacier ice with boulder shoulders, a small head under a frozen crown, a beard of icicles, a cold light beating in its chest and real six-sided snowflakes circling it.',
        palette: { shell: { color: 0x8fd0ee, metalness: 0, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x0b4a78, emissiveIntensity: 0.35, surface: 'ice' }, cream: { color: 0xeaf8ff, roughness: 0.6, clearcoat: 0.2 }, cover: { color: 0x2c7fae, roughness: 0.2 }, joint: { color: 0x1d5c86, roughness: 0.3, emissive: 0x0a3a66, emissiveIntensity: 0.4 }, rubber: { color: 0x174a6c }, seam: { color: 0xbfe8fb }, amber: { color: 0xd8f4ff, roughness: 0.2 }, glass: { color: 0x05202f }, eye: { color: 0xe8fbff }, eyeGlow: { color: 0x4fd0ff, opacity: 0.75 }, led: { color: 0x7fe0ff } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0], [0.12, 0.0], [0.19, 0.06], [0.215, 0.16], [0.205, 0.27], [0.15, 0.36], [0, 0.39]], sx: 1.05, sz: 1.0 },
          { kind: 'lathe', profile: [[0, -0.03], [0.15, -0.02], [0.18, 0.08], [0.24, 0.24], [0.3, 0.4], [0.315, 0.5], [0.28, 0.6], [0.18, 0.68], [0, 0.71]], sx: 0.95, sz: 0.95 },
          { kind: 'capsule', shoulder: 0.13, upper: [0.09, 0.078], elbow: 0.074, fore: [0.112, 0.128] },
          { kind: 'capsule', hip: 0.095, thigh: [0.098, 0.09], knee: 0.09, shin: [0.1, 0.112] },
          { kind: 'dome', w: 0.128, h: 0.13, l: 0.19, toe: 0.045 },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, neck: false, face: null, eyes: { y: 0.18, phi: 0.36, r: 0.042, tilt: -0.3, sx: 1.25, sy: 0.7, lift: 0.012 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'shell' }),
        view: { yaw: 0.4, elev: 0 },
        parts(M, R, add) {
          const ice = new THREE.MeshPhysicalMaterial({ color: 0xa8e0f8, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, flatShading: true, emissive: 0x1a6fa8, emissiveIntensity: 0.3 }), snow = skinStuff('terry', 0xf6fbff);
          const spire = (r, h) => keloGrid(6, 3, (u, v) => { const a = u * Math.PI * 2, j = Math.round(v * 3), q = [0.8, 1, 0.72, 0][j] * r; return [Math.sin(a) * q, [0, 0.12, 0.62, 1][j] * h, Math.cos(a) * q]; }, true).toNonIndexed();
          const rock = (r, k) => { const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = 1 + 0.16 * Math.sin(v.x * 31 + k) * Math.cos(v.y * 27 + v.z * 23 + k); P.setXYZ(i, v.x * n, v.y * n, v.z * n); } return g; };
          // a heavy brow, a frozen crown, a beard of icicles
          add(R.head, keloMesh(skinMerge([[rock(0.075, 1), [-0.085, 0.262, 0.165], [0, 0, 0.3], [1.35, 0.6, 0.8]], [rock(0.075, 2), [0.085, 0.262, 0.165], [0, 0, -0.3], [1.35, 0.6, 0.8]]]), ice));
          add(R.head, keloMesh(skinMerge(Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * 0.52, b = i % 2; return [spire(b ? 0.036 : 0.05, (b ? 0.17 : 0.33) * (1 - Math.abs(i - 5) * 0.05)), [Math.sin(a) * 0.15, 0.27, Math.cos(a) * 0.14 - 0.02], [Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.36]]; })), ice));
          add(R.head, keloMesh(skinMerge(Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.27; return [spire(0.022, 0.13 - Math.abs(i - 4) * 0.013 + (i % 2) * 0.022), [Math.sin(a) * 0.205, 0.095, Math.cos(a) * 0.205], [Math.PI - 0.75, 0, 0]]; })), ice));
          // the cold heart, behind a ring of crystal in his chest
          const at = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.4, 0, 0.0);
          const heart = keloMesh(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshBasicMaterial({ color: 0x9fecff }), { pos: [0, 0, 0.004], shadow: false }); heart.userData.moving = 'heart'; at.add(heart); R.heart = heart;
          const halo = keloMesh(new THREE.CircleGeometry(0.2, 30), new THREE.MeshBasicMaterial({ map: skinTexture('softdisc', 64, 64, g => { const G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.4, 'rgba(255,255,255,0.45)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); }), color: 0x5fdcff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { pos: [0, 0, 0.055], shadow: false }); halo.renderOrder = 3; halo.userData.moving = 'halo'; at.add(halo); R.halo = halo;
          at.add(keloMesh(skinMerge(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return [spire(0.03, 0.11 + (i % 3) * 0.025), [Math.sin(a) * 0.085, Math.cos(a) * 0.085, 0], [0.5 * Math.cos(a), 0.5 * -Math.sin(a), -a]]; })), ice)); add(R.body, at);
          // boulder shoulders with spires and settled snow; a ridge of crystals down his back
          ['lArm', 'rArm'].forEach((k, i) => { const s = i ? 1 : -1, g = skinLean(R, k, 0.85, add); g.add(keloMesh(skinMerge([[rock(0.165, 3 + i), [s * 0.045, 0.03, 0]], [spire(0.05, 0.25), [s * 0.1, 0.08, 0], [0, 0, -s * 0.7]], [spire(0.038, 0.19), [s * 0.12, 0.05, 0.05], [0.35, 0, -s * 1.15]], [spire(0.036, 0.18), [s * 0.08, 0.09, -0.07], [-0.5, 0, -s * 0.45]]]), ice)); g.add(keloMesh(new THREE.SphereGeometry(0.13, 16, 8, 0, Math.PI * 2, 0, 1.0), snow, { pos: [s * 0.03, 0.078, 0] })); });
          add(R.body, keloMesh(skinMerge([[0.6, 0.22, 0], [0.5, 0.3, 0.09], [0.5, 0.27, -0.09], [0.36, 0.26, 0], [0.24, 0.17, 0.05], [0.18, 0.14, -0.05]].map(([y, h, x]) => [spire(0.05, h), [x, y, -keloProfileR(R.torsoProfile, y) * R.TSZ + 0.03], [-1.05, 0, -x * 4]])), ice));
          // rough ice fists and shins, frost round the joints
          ['lElbow', 'rElbow'].forEach((k, i) => { const s = i ? 1 : -1; add(R[k], keloMesh(skinMerge([[spire(0.032, 0.15), [s * 0.1, -0.2, 0], [0, 0, -s * 0.4]], [spire(0.026, 0.11), [s * 0.11, -0.14, 0.03], [0.3, 0, -s * 0.5]], [spire(0.026, 0.12), [s * 0.1, -0.15, -0.04], [-0.35, 0, -s * 0.4]]]), ice)); add(R[k], keloMesh(new THREE.TorusGeometry(0.108, 0.026, 8, 22).rotateX(Math.PI / 2), snow, { pos: [0, -0.245, 0] })); });
          ['lKnee', 'rKnee'].forEach(k => { add(R[k], keloMesh(skinMerge([[rock(0.07, 7), [0, -0.05, 0.065], [0, 0, 0], [1, 1.2, 0.7]], [spire(0.03, 0.12), [0.03, -0.3, 0.09], [0.3, 0, -0.2]]]), ice)); add(R[k], keloMesh(new THREE.TorusGeometry(0.104, 0.028, 8, 22).rotateX(Math.PI / 2), snow, { pos: [0, -0.36, 0] })); });
          // snowflakes: six arms, each with its branches
          const arm = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, q = (l, w, d, t) => arm.push([new THREE.BoxGeometry(w, l, 0.006), [Math.sin(a) * d - Math.sin(a + t) * 0 + Math.sin(a + t) * (t ? l / 2 : 0), Math.cos(a) * d + Math.cos(a + t) * (t ? l / 2 : 0), 0], [0, 0, -(a + t)]]); q(0.07, 0.008, 0.035, 0); [0.028, 0.048].forEach(d => { q(0.022, 0.006, d, 0.95); q(0.022, 0.006, d, -0.95); }); }
          const flake = skinMerge(arm), white = new THREE.MeshBasicMaterial({ color: 0xe6f8ff });
          R.flakes = Array.from({ length: 9 }, (_, i) => { const m = keloMesh(flake, white, { shadow: false }); m.scale.setScalar(0.8 + (i % 3) * 0.35); return skinMoving(R.body, m, add); });
        },
        update(R) {
          const t = skinNow(), b = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 3);
          if (R.heart) { R.heart.scale.setScalar(0.92 + 0.16 * b); R.heart.rotation.y = t * 0.5; R.halo.material.opacity = 0.45 + 0.5 * b; }
          (R.flakes || []).forEach((m, i) => { const a = i * 0.698 + t * (0.35 + (i % 3) * 0.08), r = 0.66 + (i % 4) * 0.06, u = (i * 0.37 + t * 0.09) % 1; m.position.set(Math.sin(a) * r, 1.15 - u * 1.6, Math.cos(a) * r); m.rotation.set(t * 0.7 + i, t * 0.5 + i * 2, t * 0.4); });
        }
      },
      // 9. NATURE — Lake Emerald (Rare): brass diving-bell helmet, porthole visor, twin scuba tanks, flipper boots
      {
        id: 'lake_emerald', name: 'Lake Emerald', category: 'nature', priceCents: 249, currency: 'USD', rarity: 'rare',
        blurb: 'Deep-water Okanagan diver with a brass-rimmed porthole helmet, twin scuba tanks, and flippers.',
        palette: { shell: { color: 0x0d9488, metalness: 0.45, roughness: 0.2 }, cream: { color: 0xd97706, metalness: 0.75, roughness: 0.28 }, cover: { color: 0x134e4a }, eye: { color: 0x5eead4 }, eyeGlow: { color: 0x2dd4bf }, led: { color: 0x2dd4bf } },
        shape: _shape({ kind: 'lathe', profile: skinBallHead(0.34, 0.05, 1.0), sx: 1.02, sz: 1.02 }, KELO_SHAPE_CLASSIC.torso, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, { kind: 'box', w: 0.18, h: 0.06, l: 0.34, toe: 0.09, sole: 0.02 }, { ears: 'none', antenna: false, mouth: false }),
        parts(M, R, add) {
          add(R.head, keloMesh(new THREE.TorusGeometry(0.16, 0.03, 10, 24), M.cream, { pos: [0, 0.28, 0.28] }));
          add(R.head, keloMesh(new THREE.TorusGeometry(0.24, 0.026, 8, 24).rotateX(Math.PI / 2), M.cream, { pos: [0, 0.02, 0] }));
          [-1, 1].forEach(s => {
            add(R.body, keloMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 12), M.cream, { pos: [s * 0.09, 0.38, -0.24] }));
            add(R.head, keloMesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12).rotateY(Math.PI / 2), M.cream, { pos: [s * 0.33, 0.28, 0] }));
          });
        }
      },
      // 10. NATURE — Sunflower Field ⭐ LEGENDARY: 10-petal rotating sunflower halo, vine gauntlets, pollen core
      {
        id: 'sunflower_field', name: 'Sunflower Field', category: 'nature', priceCents: 499, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary walking sunflower: a huge seeded flower face in a ring of real petals, a leafy stem of a body growing out of a flowerpot, vines round his limbs and a bee that will not leave.',
        palette: { shell: { color: 0x5f9a3a, roughness: 0.62, clearcoat: 0.2, clearcoatRoughness: 0.6 }, cream: { color: 0x6b3f1c, roughness: 0.85, clearcoat: 0 }, cover: { color: 0x3f7a2a, roughness: 0.65 }, joint: { color: 0x3c6b26, roughness: 0.75 }, rubber: { color: 0x3a2413 }, amber: { color: 0xffc21f, roughness: 0.5 }, seam: { color: 0x35601f }, frame: { color: 0xc4683c, roughness: 0.9, metalness: 0, surface: 'terracotta' }, glass: { color: 0x1d1008, roughness: 0.16 }, eye: { color: 0xfff2a0 }, eyeGlow: { color: 0xffc83a, opacity: 0.4 }, led: { color: 0xffd23a }, cheek: { color: 0xff9a4a, opacity: 0.7 } },
        shape: _shape({ kind: 'lathe', profile: [[0, -0.02], [0.14, 0.0], [0.25, 0.08], [0.315, 0.2], [0.33, 0.31], [0.31, 0.42], [0.25, 0.53], [0.14, 0.61], [0, 0.63]], sx: 1.0, sz: 0.72 },
          { kind: 'lathe', profile: [[0, 0.02], [0.11, 0.03], [0.1, 0.14], [0.105, 0.28], [0.13, 0.42], [0.17, 0.53], [0.16, 0.6], [0.08, 0.645], [0, 0.65]], sx: 1.0, sz: 0.92 },
          { kind: 'capsule', shoulder: 0.06, upper: [0.046, 0.04], elbow: 0.042, fore: [0.046, 0.038] },
          { kind: 'capsule', hip: 0.066, thigh: [0.058, 0.05], knee: 0.054, shin: [0.052, 0.05] },
          { kind: 'dome', w: 0.1, h: 0.1, l: 0.15, toe: 0.04, mat: 'cream' },
          { ears: 'none', antenna: false, neck: true, faceFrame: 'cream', face: { yc: 0.3, hy: 0.24, phi: 1.05 }, eyes: { y: 0.33, phi: 0.36, r: 0.066 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvis: { profile: [[0, -0.17], [0.15, -0.17], [0.165, -0.15], [0.21, 0.07], [0.245, 0.075], [0.25, 0.09], [0.25, 0.135], [0.235, 0.145], [0.215, 0.135], [0.2, 0.115], [0, 0.125]], sx: 1.0, sz: 0.92 }, pelvisMat: 'frame' }),
        view: { yaw: 0.3, elev: 0.02 },
        parts(M, R, add) {
          const petal = new THREE.MeshPhysicalMaterial({ map: skinRamp('petal', [[0, '#c86a08'], [0.2, '#f59a0c'], [0.55, '#ffc71f'], [1, '#ffe45a']]), roughness: 0.55, sheen: 0.4, sheenColor: 0xfff0a0, side: THREE.DoubleSide });
          const leaf = new THREE.MeshStandardMaterial({ map: skinTexture('leafveins', 64, 128, g => { const G = g.createLinearGradient(0, 128, 0, 0); G.addColorStop(0, '#3a7a20'); G.addColorStop(1, '#7fbf45'); g.fillStyle = G; g.fillRect(0, 0, 64, 128); g.strokeStyle = 'rgba(205,235,150,0.8)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(32, 128); g.lineTo(32, 0); g.stroke(); g.lineWidth = 1.2; for (let y = 118; y > 12; y -= 15) { g.beginPath(); g.moveTo(32, y); g.lineTo(2, y - 24); g.moveTo(32, y); g.lineTo(62, y - 24); g.stroke(); } }), roughness: 0.65, side: THREE.DoubleSide });
          // two rings of petals behind the face, opening and closing slowly; green sepals behind them
          const ring = (n, len, w, z, off, mat, curl) => skinMerge(Array.from({ length: n }, (_, i) => { const a = (i + off) / n * Math.PI * 2, k = (0.92 + 0.12 * Math.sin(i * 7.3)) * (1 - 0.5 * keloSmooth(0.45, 1, -Math.cos(a)) - 0.12 * keloSmooth(0.6, 1, Math.abs(Math.sin(a)))); return [skinBlade(len * k, w, { cup: 0.35, curl }), [Math.sin(a) * 0.285, 0.305 + Math.cos(a) * 0.275, z], [0, 0, -a]]; }));
          R.petals = [[17, 0.3, 0.075, -0.01, 0, petal, 0.02], [17, 0.35, 0.08, -0.06, 0.5, petal, 0.16], [14, 0.2, 0.06, -0.14, 0.2, leaf, 0.6]].map(([n, l, w, z, o, m, c]) => skinMoving(R.head, keloMesh(ring(n, l, w, z, o, m, c), m), add));
          // seeds in the spiral every sunflower has: round the face, and all over the back of the head
          const seed = new THREE.SphereGeometry(0.013, 6, 5).scale(1, 1.5, 0.7), H = R.headProfile, list = [];
          for (let i = 0; i < 150; i++) { const q = Math.sqrt((i + 90) / 240), a = i * 2.39996, x = Math.sin(a) * 0.31 * q, y = 0.305 + Math.cos(a) * 0.29 * q, r = keloProfileR(H, y), z2 = r * r - x * x; if (z2 > 0.002) list.push([seed, [x, y, Math.sqrt(z2) * R.HSZ + 0.002], [0, 0, -a]]); }
          add(R.head, keloMesh(skinMerge(list), M.rubber, { shadow: false }));
          // the pot: terracotta, soil in it, a leafy collar where the stem comes out
          add(R.body, keloMesh(new THREE.CircleGeometry(0.21, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2415, roughness: 1 }), { pos: [0, 0.13, 0], shadow: false }));
          for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; add(R.body, keloMesh(skinBlade(0.24, 0.07, { shape: 'leaf', curl: -0.55, cup: 0.3 }), leaf, { pos: [Math.sin(a) * 0.1, 0.13, Math.cos(a) * 0.1], rot: [0.55, a, 0, 'YXZ'].slice(0, 3) })); }
          // big leaves for shoulders, small ones up the stem
          ['lArm', 'rArm'].forEach((k, i) => { const s = i ? 1 : -1, lean = skinLean(R, k, 0.8, add); [[0.3, 0.1, 1.95, 0], [0.24, 0.08, 1.7, 0.6], [0.24, 0.08, 1.7, -0.6]].forEach(([l, w, z, y]) => { const g = new THREE.Group(); g.rotation.y = (s > 0 ? 0 : Math.PI) + y; g.position.y = 0.05; g.add(keloMesh(skinBlade(l, w, { shape: 'leaf', curl: 0.35, cup: 0.2 }).rotateY(Math.PI / 2), leaf, { rot: [0, 0, -z] })); lean.add(g); }); });
          // vines round his arms and legs, with leaves
          const vine = (k, r, len, turns, dir) => { const pts = []; for (let i = 0; i <= 28; i++) { const f = i / 28, a = f * turns * Math.PI * 2 * dir; pts.push([Math.sin(a) * r, -0.05 - len * f, Math.cos(a) * r]); } add(R[k], skinPipe(pts, 0.01, M.cover, 48, 6)); [0.25, 0.55, 0.85].forEach(f => { const a = f * turns * Math.PI * 2 * dir; add(R[k], keloMesh(skinBlade(0.075, 0.026, { shape: 'leaf', curl: -0.3, nu: 2, nv: 5 }), leaf, { pos: [Math.sin(a) * r, -0.05 - len * f, Math.cos(a) * r], rot: [0.9, a, 0] })); }); };
          vine('lElbow', 0.05, 0.2, 2, 1); vine('rElbow', 0.05, 0.2, 2, -1); vine('lKnee', 0.06, 0.26, 2, -1); vine('rKnee', 0.06, 0.26, 2, 1);
          // the bee
          const bee = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ map: skinTexture('bee', 16, 64, g => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#1d1408' : '#ffbf1a'; g.fillRect(0, i * 11, 16, 11); } }), roughness: 0.9 });
          bee.add(keloMesh(new THREE.SphereGeometry(0.036, 14, 10).scale(1, 1.35, 1).rotateX(Math.PI / 2), fur)); bee.add(keloMesh(new THREE.SphereGeometry(0.024, 10, 8), M.rubber, { pos: [0, 0.004, 0.052] }));
          const wingM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
          R.beeWings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.y = 0.03; p.add(keloMesh(new THREE.CircleGeometry(0.034, 12).scale(1.3, 0.7, 1).rotateX(-Math.PI / 2), wingM, { pos: [s * 0.045, 0, 0], shadow: false })); bee.add(p); return p; });
          R.bee = skinMoving(R.group, bee, add);
        },
        update(R) {
          const t = skinNow(), run = skinStride(R);
          (R.petals || []).forEach((p, i) => { const k = 1 + 0.025 * Math.sin(t * 1.3 + i); p.scale.set(k, k, 1); p.position.y = 0.305 * (1 - k); p.rotation.z = 0.02 * Math.sin(t * 0.8 + i * 1.7) * (1 + run); });
          if (R.bee) { const a = t * 1.5; R.bee.position.set(Math.cos(a) * (0.72 + 0.1 * Math.sin(t * 2.3)), 2.05 + 0.2 * Math.sin(t * 1.9), Math.sin(a) * 0.72); R.bee.rotation.set(0, -a, 0.2 * Math.sin(t * 5)); R.beeWings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.7 * Math.sin(t * 60); }); }
        }
      },
      // 11. LA — Sunset Studio Gold ⭐ LEGENDARY: mirror-gold statue, spinning star-halo, red-carpet sash, drone
      {
        id: 'sunset_studio', name: 'Sunset Studio Gold', category: 'la', priceCents: 699, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary golden movie camera on legs: a big glass lens for an eye, two film reels turning on his head, a film-strip sash, a red velvet cape and a trophy star on his chest.',
        palette: { shell: { color: 0xf0b63a, metalness: 1, roughness: 0.17, clearcoat: 0.8, clearcoatRoughness: 0.05 }, cream: { color: 0xffe6a6, metalness: 0.9, roughness: 0.24, clearcoat: 0.6 }, cover: { color: 0x17181c, metalness: 0.5, roughness: 0.4 }, joint: { color: 0x24262b, metalness: 0.5, roughness: 0.4 }, rubber: { color: 0x141518 }, seam: { color: 0x8a5c10 }, amber: { color: 0xf0b63a, metalness: 1, roughness: 0.2 }, glass: { color: 0x0a0714, metalness: 0.3, roughness: 0.03 }, eye: { color: 0xbfe6ff }, eyeGlow: { color: 0x7a5cff, opacity: 0.6 }, led: { color: 0xff3020 } },
        shape: _shape({ kind: 'box', w: 0.3, h: 0.36, d: 0.5, r: 0.05 },
          { kind: 'lathe', profile: [[0, -0.02], [0.12, 0], [0.14, 0.08], [0.17, 0.22], [0.225, 0.38], [0.235, 0.47], [0.2, 0.56], [0.12, 0.63], [0, 0.65]], sx: 1.08, sz: 0.8 },
          { kind: 'capsule', shoulder: 0.085, upper: [0.062, 0.05], elbow: 0.05, fore: [0.06, 0.042] },
          { kind: 'capsule', hip: 0.08, thigh: [0.09, 0.066], knee: 0.062, shin: [0.072, 0.048] },
          { kind: 'dome', w: 0.088, h: 0.085, l: 0.17, toe: 0.05 },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, face: null, eyes: { y: 0.18, x: 0, r: 0.075, one: true, lift: 0.155 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'shell' }),
        view: { yaw: 0.65, elev: 0.05 },
        parts(M, R, add) {
          const black = M.cover, gold = M.shell, turn = (p, z, y = 0.18) => keloMesh(new THREE.LatheGeometry(p.map(v => new THREE.Vector2(...v)), 36).rotateX(Math.PI / 2), black, { pos: [0, y, z] });
          // the lens: a black barrel in steps, gold focus rings, deep coloured glass his eye looks out of, and a hood with barn doors
          add(R.head, turn([[0.155, 0], [0.155, 0.05], [0.135, 0.055], [0.135, 0.11], [0.15, 0.115], [0.15, 0.17], [0.125, 0.17], [0.115, 0.145], [0, 0.14]], 0.25));
          [[0.157, 0.275], [0.138, 0.33], [0.152, 0.392]].forEach(([r, z]) => add(R.head, keloMesh(new THREE.TorusGeometry(r, 0.008, 8, 36), gold, { pos: [0, 0.18, z], shadow: false })));
          const coat = new THREE.MeshPhysicalMaterial({ color: 0x3a1c7a, metalness: 0.2, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false }), dome = keloMesh(new THREE.SphereGeometry(0.19, 26, 10, 0, Math.PI * 2, 0, 0.7).rotateX(Math.PI / 2).translate(0, 0, -0.19 * Math.cos(0.7)), coat, { pos: [0, 0.18, 0.4], shadow: false }); dome.renderOrder = 3; add(R.head, dome);
          [[0, 0.31, 0.45, -0.5, 0.3, 0.1], [0, 0.05, 0.45, 0.5, 0.3, 0.1]].forEach(([x, y, z, a, w, h]) => add(R.head, keloMesh(keloRoundedBox(w, 0.008, h, 0.003, 0.002), black, { pos: [x, y + (a < 0 ? 0.035 : -0.035), z], rot: [a, 0, 0] })));
          // the camera's body: panel lines, a viewfinder, a crank, vents, the red recording light
          [-1, 1].forEach(s => { add(R.head, keloMesh(keloRoundedBox(0.008, 0.26, 0.36, 0.03, 0.002), M.cream, { pos: [s * 0.153, 0.18, -0.02], shadow: false })); [0, 1, 2, 3].forEach(i => add(R.head, keloMesh(keloRoundedBox(0.006, 0.012, 0.12, 0.004, 0.001), black, { pos: [s * 0.159, 0.12 + i * 0.03, -0.12], shadow: false }))); });
          add(R.head, keloMesh(keloRoundedBox(0.07, 0.07, 0.3, 0.015, 0.006), black, { pos: [-0.2, 0.29, -0.02] })); add(R.head, keloMesh(new THREE.CylinderGeometry(0.045, 0.036, 0.07, 18).rotateX(Math.PI / 2), M.rubber, { pos: [-0.2, 0.29, -0.2] }));
          const crank = new THREE.Group(); crank.position.set(0.175, 0.2, 0.06); crank.add(keloMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16).rotateZ(Math.PI / 2), gold)); crank.add(keloMesh(keloRoundedBox(0.012, 0.1, 0.018, 0.006, 0.002), gold, { pos: [0.012, 0.045, 0] })); crank.add(keloMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10).rotateZ(Math.PI / 2), black, { pos: [0.04, 0.09, 0] })); keloJoinRigid(crank, new Set()); R.crank = skinMoving(R.head, crank, add);
          const rec = keloMesh(new THREE.SphereGeometry(0.02, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), { pos: [0.11, 0.315, 0.262], shadow: false }); R.rec = skinMoving(R.head, rec, add);
          // two big reels one behind the other, wound with film, five holes in each side
          const side = r => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI * 2); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = new THREE.Path(); h.absarc(Math.sin(a) * r * 0.6, Math.cos(a) * r * 0.6, r * 0.24, 0, Math.PI * 2, true); sh.holes.push(h); } return new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 20 }).rotateY(Math.PI / 2); };
          R.reels = [[0.17, 0.53, 0.115], [0.2, 0.6, -0.225]].map(([r, y, z]) => { const g = new THREE.Group(); g.position.set(0, y, z); [-0.05, 0.036].forEach(x => g.add(keloMesh(side(r), gold, { pos: [x, 0, 0] }))); g.add(keloMesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.07, 30).rotateZ(Math.PI / 2), M.rubber)); g.add(keloMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.13, 12).rotateZ(Math.PI / 2), M.cream)); keloJoinRigid(g, new Set()); g.userData.r = r; return skinMoving(R.head, g, add); });
          add(R.head, keloMesh(keloRoundedBox(0.06, 0.06, 0.36, 0.015, 0.005), black, { pos: [0, 0.38, -0.05] }));
          // the film-strip sash, lying on his chest from shoulder to hip and round his back
          const film = skinTexture('film', 256, 32, g => { g.fillStyle = '#15161a'; g.fillRect(0, 0, 256, 32); for (let i = 0; i < 8; i++) { const G = g.createLinearGradient(i * 32, 6, i * 32, 26); G.addColorStop(0, ['#ff8a4a', '#ffb347', '#e85a6a', '#7a5cff'][i % 4]); G.addColorStop(1, '#3a1a4a'); g.fillStyle = G; g.fillRect(i * 32 + 3, 7, 26, 18); g.fillStyle = '#f4ead0'; for (let k = 0; k < 4; k++) { g.fillRect(i * 32 + 2 + k * 8, 2, 4, 3); g.fillRect(i * 32 + 2 + k * 8, 27, 4, 3); } } });
          const T = R.torsoProfile, sash = keloGrid(64, 3, (u, v) => { const a = u * Math.PI * 2, y = 0.33 + 0.2 * Math.sin(a) * 1 + (v - 0.5) * 0.085, r = keloProfileR(T, y) + 0.012; return [-Math.sin(a) * r * R.TSX * -1, y, Math.cos(a) * r * R.TSZ]; }, true), uv = sash.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
          add(R.body, keloMesh(sash, new THREE.MeshStandardMaterial({ map: film, emissiveMap: film, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.3, side: THREE.DoubleSide })));
          // a trophy star, a bow tie, a cape of red velvet
          const st = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.026 : 0.062; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
          const star = skinOnShape(keloMesh(new THREE.ExtrudeGeometry(st, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: 0xfff0b8, metalness: 0.9, roughness: 0.12, emissive: 0xffc040, emissiveIntensity: 0.6 })), T, R.TSX, R.TSZ, 0.46, -0.45, 0.01); add(R.body, star);
          const bow = s => keloGrid(6, 6, (u, v) => [s * (0.012 + 0.085 * v), (u - 0.5) * (0.03 + 0.06 * v), 0.014 * Math.cos((u - 0.5) * 9) * (1 - v * 0.4)]);
          const velvet = skinStuff('terry', 0x9c0f1e, { side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color(0xff5a5a), sheenRoughness: 0.35 });
          const tie = new THREE.Group(); tie.position.set(0, 0.62, 0.155); tie.add(keloMesh(bow(1), velvet), keloMesh(bow(-1), velvet), keloMesh(keloRoundedBox(0.032, 0.04, 0.03, 0.01, 0.004), gold)); add(R.body, tie);
          skinHang(R, add, 26, 12, (u, v) => { const q = u * 2 - 1, a = Math.PI + q * 1.15, w = 0.03 * Math.cos(q * 17) * Math.min(1, v * 1.6), r = 0.215 + 0.17 * v + w; return [Math.sin(a) * r * 1.12, 0.6 - 0.05 * q * q - 1.02 * v, Math.cos(a) * r * 0.95 - 0.02]; }, velvet, { gap: 0.03, swing: 0.7 });
        },
        update(R, dt) {
          const t = skinNow(), run = skinStride(R); R.wind = (R.wind || 0) + (dt || 0.016) * (0.9 + run * 3);
          (R.reels || []).forEach(g => { g.rotation.x = R.wind * 0.2 / g.userData.r; });
          if (R.crank) R.crank.rotation.x = -R.wind * 1.6;
          if (R.rec) R.rec.visible = t % 1.2 < 0.75;
        }
      },
      // 12. LA — Hollywood Noir (Epic): tilted fedora, tuxedo bowtie, trench lapels, glowing silver monocle
      {
        id: 'hollywood_noir', name: 'Hollywood Noir', category: 'la', priceCents: 399, currency: 'USD', rarity: 'epic',
        blurb: 'Classic 1940s detective with a tilted fedora, tuxedo bowtie, trench lapels, and glowing monocle.',
        palette: { shell: { color: 0x0f172a, metalness: 0.35, roughness: 0.32 }, cream: { color: 0xf8fafc, roughness: 0.28 }, cover: { color: 0x020617 }, eye: { color: 0xe2e8f0 }, eyeGlow: { color: 0xf8fafc }, led: { color: 0xcbd5e1 } },
        shape: KELO_SHAPE_CLASSIC,
        parts(M, R, add) {
          const hat = new THREE.Group(); hat.position.set(0.03, 0.55, 0); hat.rotation.z = -0.14; hat.rotation.x = 0.08;
          hat.add(keloMesh(new THREE.CylinderGeometry(0.38, 0.38, 0.025, 24), M.shell));
          hat.add(keloMesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 20), M.shell, { pos: [0, 0.12, 0] }));
          hat.add(keloMesh(new THREE.CylinderGeometry(0.215, 0.22, 0.04, 20), M.cream, { pos: [0, 0.04, 0] }));
          add(R.head, hat);
          add(R.head, keloMesh(new THREE.TorusGeometry(0.085, 0.015, 8, 20), M.cream, { pos: [0.11, 0.27, 0.29], shadow: false }));
          add(R.body, keloMesh(new THREE.ConeGeometry(0.06, 0.1, 4), M.cover, { pos: [-0.05, 0.52, 0.2], rot: [0, 0, -Math.PI / 2] }));
          add(R.body, keloMesh(new THREE.ConeGeometry(0.06, 0.1, 4), M.cover, { pos: [0.05, 0.52, 0.2], rot: [0, 0, Math.PI / 2] }));
        }
      },
      // 13. LA — Pacific Surfer (Rare): retro shades visor, surfboard strapped to back, sandal boots
      {
        id: 'pacific_surfer', name: 'Pacific Surfer', category: 'la', priceCents: 299, currency: 'USD', rarity: 'rare',
        blurb: 'Santa Monica surfer with wrap-around shades and a coral-striped surfboard strapped to his back.',
        palette: { shell: { color: 0x06b6d4, roughness: 0.26 }, cream: { color: 0xf472b6, roughness: 0.32 }, cover: { color: 0x164e63 }, eye: { color: 0xfef08a }, eyeGlow: { color: 0xfde047 }, led: { color: 0x22d3ee } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, KELO_SHAPE_CLASSIC.torso, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, { kind: 'box', w: 0.14, h: 0.05, l: 0.25, toe: 0.04, sole: 0.02 }, { antenna: false }),
        parts(M, R, add) {
          add(R.head, keloMesh(keloRoundedBox(0.42, 0.1, 0.06, 0.02, 0.01), M.cover, { pos: [0, 0.28, 0.28] }));
          const board = new THREE.Group(); board.position.set(0, 0.42, -0.26); board.rotation.z = 0.38;
          board.add(keloMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 16).scale(1, 1, 0.25), M.cream));
          board.add(keloMesh(keloRoundedBox(0.05, 0.85, 0.08, 0.01, 0.005), M.shell, { shadow: false }));
          add(R.body, board);
        }
      },
      // 14. LA — Venice Pastel ⭐ LEGENDARY: glowing roller-skate wheels, oversized DJ headphones, spinning disco chest
      {
        id: 'venice_pastel', name: 'Venice Pastel', category: 'la', priceCents: 549, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary roller-disco bot: a spinning mirror ball for a head, a boombox for a chest with speakers that thump and dancing level lights, flared trousers and light-up roller skates.',
        palette: { shell: { color: 0xff9ecb, metalness: 0.1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }, cream: { color: 0x9fe8e0, roughness: 0.3, clearcoat: 0.8 }, cover: { color: 0x7a4fd0, roughness: 0.4 }, joint: { color: 0x4a2f86, roughness: 0.5 }, rubber: { color: 0x2c1d4e }, amber: { color: 0xfff08a, roughness: 0.4 }, glass: { color: 0x1a0f33 }, visor: { color: 0xff9ae6, opacity: 0.2 }, eye: { color: 0xfff6a0 }, eyeGlow: { color: 0xff6ad8, opacity: 0.55 }, led: { color: 0xff6ad8 } },
        shape: _shape({ kind: 'lathe', profile: skinBallHead(0.31, 0.0, 1.0), sx: 1, sz: 1 },
          { kind: 'box', w: 0.5, h: 0.44, d: 0.27, r: 0.07 },
          { kind: 'capsule', shoulder: 0.08, upper: [0.06, 0.056], elbow: 0.052, fore: [0.058, 0.05] },
          { kind: 'capsule', hip: 0.086, thigh: [0.09, 0.068], thighMat: 'cover', knee: 0.066, shin: [0.066, 0.075], shinMat: 'cover' },
          { kind: 'box', w: 0.092, h: 0.09, l: 0.17, toe: 0.04, sole: 0.016, lift: 0.052, toeH: 0.66, shaft: 0.13 },
          { ears: 'none', antenna: false, mouth: true, cheeks: true, face: { yc: 0.31, hy: 0.13, phi: 1.1 }, faceFrame: 'cream', eyes: { y: 0.33, phi: 0.33, r: 0.062, lift: 0.036, mouthDy: 0.1 }, belly: { yc: 0.22, w: 0.001, h: 0.001, hy: 0.001 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'cover' }),
        view: { yaw: 0.35, elev: 0.03 },
        parts(M, R, add) {
          const H = R.headProfile, chrome = new THREE.MeshStandardMaterial({ color: 0xe8e4f4, metalness: 1, roughness: 0.14 }), dark = M.rubber;
          // the mirror ball: rows of little flat mirrors, turning round his head; his face is a visor that stays put
          const rows = 15, tiles = [], cols = [0xffffff, 0xffc4ea, 0xbdf2ff, 0xe2ccff, 0xfff3c0].map(c => new THREE.Color(c)), pos = [], nor = [], col = [], v3 = (a, b, r) => [Math.cos(b) * Math.sin(a) * r, 0.31 + Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r];
          for (let j = 0; j < rows; j++) { const b0 = -Math.PI / 2 + Math.PI * j / rows, b1 = b0 + Math.PI / rows * 0.9, mid = (b0 + b1) / 2, n = Math.max(4, Math.round(Math.cos(mid) * 34)); for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n * 0.9, q = [v3(a0, b0, 0.317), v3(a1, b0, 0.317), v3(a1, b1, 0.317), v3(a0, b1, 0.317)], tl = 0.14 * Math.sin(i * 12.9 + j * 78.2), N0 = v3((a0 + a1) / 2 + tl, mid + tl * 0.7, 1); N0[1] -= 0.31; const c = cols[(i * 7 + j * 3) % 5]; [0, 1, 2, 0, 2, 3].forEach(k => { pos.push(...q[k]); nor.push(...N0); col.push(c.r, c.g, c.b); }); } }
          const ball = new THREE.BufferGeometry(); ball.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ball.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); ball.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
          R.ball = skinMoving(R.head, keloMesh(ball, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.06, envMapIntensity: 1.8, emissive: 0x6a4a80, emissiveIntensity: 0.25 })), add);
          // his face plate, off the ball, in a mint rim, and headphones over the top
          add(R.head, keloMesh(keloPatchGeometry(H, 1, 1, { yc: 0.31, hy: 0.15, phi: 1.2 }, 0.018, 0.2), M.cream)); add(R.head, keloMesh(keloPatchGeometry(H, 1, 1, { yc: 0.31, hy: 0.122, phi: 1.08 }, 0.024, 0.2), M.glass, { shadow: false }));
          [-1, 1].forEach(s => { add(R.head, keloMesh(new THREE.CylinderGeometry(0.115, 0.125, 0.075, 28).rotateZ(s * Math.PI / 2), M.shell, { pos: [s * 0.345, 0.31, 0] })); add(R.head, keloMesh(new THREE.TorusGeometry(0.08, 0.014, 8, 28).rotateY(Math.PI / 2), M.cream, { pos: [s * 0.385, 0.31, 0] })); });
          add(R.head, keloMesh(new THREE.TorusGeometry(0.352, 0.026, 10, 34, Math.PI), M.shell, { pos: [0, 0.31, 0] }));
          // the boombox: two speakers that thump, a tape deck, level lights, a tuner, a carrying handle behind his neck
          const f = 0.14; R.cones = [];
          [-1, 1].forEach(s => {
            const x = s * 0.146; add(R.body, keloMesh(new THREE.TorusGeometry(0.092, 0.013, 8, 32), chrome, { pos: [x, 0.17, f] })); add(R.body, keloMesh(new THREE.CircleGeometry(0.09, 28), dark, { pos: [x, 0.17, f - 0.002], shadow: false }));
            const c = keloMesh(new THREE.LatheGeometry([[0, 0.012], [0.03, 0.006], [0.034, -0.004], [0.072, 0.014], [0.086, 0.004]].map(v => new THREE.Vector2(...v)), 28).rotateX(Math.PI / 2), M.cover, { pos: [x, 0.17, f + 0.006] }); c.material = M.cover; R.cones.push(skinMoving(R.body, c, add));
            add(R.body, keloMesh(new THREE.TorusGeometry(0.036, 0.008, 6, 22), chrome, { pos: [x, 0.33, f] })); add(R.body, keloMesh(new THREE.SphereGeometry(0.028, 14, 8).scale(1, 1, 0.4), M.amber, { pos: [x, 0.33, f] }));
          });
          add(R.body, keloMesh(keloRoundedBox(0.1, 0.075, 0.02, 0.012, 0.004), chrome, { pos: [0, 0.14, f - 0.002] })); add(R.body, keloMesh(keloRoundedBox(0.082, 0.052, 0.012, 0.008, 0.002), M.glass, { pos: [0, 0.142, f + 0.007], shadow: false }));
          [-1, 1].forEach(s => { const w = keloMesh(skinGearGeometry(0.014, 6, 0.006, 0.45), M.amber, { pos: [s * 0.02, 0.142, f + 0.016], shadow: false }); (R.spools = R.spools || []).push(skinMoving(R.body, w, add)); });
          [-2, -1, 0, 1, 2].forEach(i => add(R.body, keloMesh(keloRoundedBox(0.016, 0.014, 0.02, 0.004, 0.002), i ? M.cream : M.amber, { pos: [i * 0.02, 0.083, f + 0.002], shadow: false })));
          add(R.body, keloMesh(keloRoundedBox(0.17, 0.1, 0.012, 0.012, 0.003), M.glass, { pos: [0, 0.32, f - 0.002], shadow: false }));
          R.bars = [0x4affc8, 0x5ad8ff, 0x9a8aff, 0xff7ae0, 0xff9a6a, 0xffe45a, 0x7dff7a].map((c, i) => { const b = keloMesh(new THREE.BoxGeometry(0.014, 0.08, 0.006).translate(0, 0.04, 0), skinGlow(c, 1), { pos: [(i - 3) * 0.0215, 0.28, f + 0.007], shadow: false }); return skinMoving(R.body, b, add); });
          // flared trousers: they swing out from the knee; a belt of stars
          const flare = keloGrid(26, 6, (u, v) => { const a = u * Math.PI * 2, r = 0.074 + 0.058 * v * v + 0.006 * Math.sin(a * 5) * v; return [Math.sin(a) * r, -0.06 - 0.325 * v, Math.cos(a) * r * 1.05]; }, true), satin = new THREE.MeshPhysicalMaterial({ color: 0x8a5ae6, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffa8f0), side: THREE.DoubleSide });
          ['lKnee', 'rKnee'].forEach((k, i) => { add(R[k], keloMesh(flare, satin)); add(R[k], keloMesh(new THREE.TorusGeometry(0.133, 0.009, 6, 28).rotateX(Math.PI / 2), M.amber, { pos: [0, -0.383, 0] })); const s = i ? 1 : -1; [0.12, 0.2, 0.28].forEach(y => add(R[k], keloMesh(new THREE.OctahedronGeometry(0.018, 0), M.amber, { pos: [s * (0.08 + (y - 0.06) * (y - 0.06) * 0.55), -y, 0], shadow: false }))); });
          // skates: four glowing wheels, trucks, a toe stop
          const wheel = new THREE.LatheGeometry([[0.012, -0.018], [0.026, -0.018], [0.031, -0.01], [0.031, 0.01], [0.026, 0.018], [0.012, 0.018]].map(v => new THREE.Vector2(...v)), 18).rotateZ(Math.PI / 2), pair = skinMerge([[wheel, [-0.058, 0, 0]], [wheel, [0.058, 0, 0]]]), glows = [skinGlow(0xffe45a, 1), skinGlow(0x5affea, 1)]; R.rollers = [];
          ['lFoot', 'rFoot'].forEach(k => { [-0.07, 0.13].forEach((z, j) => { { const w = keloMesh(pair, glows[j], { pos: [0, -R.ankleY + 0.031, z] }); R.rollers.push(skinMoving(R[k], w, add)); } add(R[k], keloMesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 8).rotateZ(Math.PI / 2), chrome, { pos: [0, -R.ankleY + 0.031, z] })); add(R[k], keloMesh(keloRoundedBox(0.05, 0.03, 0.04, 0.008, 0.003), chrome, { pos: [0, -R.ankleY + 0.045, z] })); }); add(R[k], keloMesh(new THREE.CylinderGeometry(0.02, 0.024, 0.03, 14).rotateX(0.7), M.cover, { pos: [0, -R.ankleY + 0.045, 0.2] })); });
        },
        update(R, dt) {
          const t = skinNow(), run = skinStride(R), beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 6); R.roll = (R.roll || 0) + (dt || 0.016) * run * 16;
          if (R.ball) { R.ball.position.set(0, 0, 0); R.ball.rotation.y = t * 0.7; }
          (R.cones || []).forEach(c => { c.position.z = 0.146 + 0.012 * beat; });
          (R.bars || []).forEach((b, i) => { b.scale.y = 0.16 + 0.84 * Math.abs(Math.sin(t * (2.3 + i * 0.71) + i * 1.9)) * (0.55 + 0.45 * beat); });
          (R.spools || []).forEach(w => { w.rotation.z = -t * 2; }); (R.rollers || []).forEach(w => { w.rotation.x = R.roll; });
        }
      },
      // 15. LA — Kuber VIP ⭐ LEGENDARY: glowing amber KUBER taxi roof sign, chrome grille, headlight knees
      {
        id: 'kuber_vip', name: 'Kuber VIP', category: 'la', priceCents: 599, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary taxi that stood up: a chrome grille and shining headlights on his chest, a windscreen for a face with wipers, a lit KUBER roof sign, wing mirrors, chequered doors and wheels at his heels.',
        palette: { shell: { color: 0xffc414, metalness: 0.15, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }, cream: { color: 0x14161b, metalness: 0.4, roughness: 0.2, clearcoat: 1 }, cover: { color: 0x14161b, metalness: 0.4, roughness: 0.25 }, joint: { color: 0x202329, roughness: 0.6 }, rubber: { color: 0x121317 }, seam: { color: 0x7a5a08 }, amber: { color: 0xdfe5ec, metalness: 1, roughness: 0.15 }, glass: { color: 0x0a1420, roughness: 0.03 }, eye: { color: 0xc8f2ff }, eyeGlow: { color: 0x4fc8ff, opacity: 0.5 }, led: { color: 0xffb020 } },
        shape: _shape({ kind: 'box', w: 0.52, h: 0.34, d: 0.42, r: 0.1 }, { kind: 'box', w: 0.46, h: 0.5, d: 0.3, r: 0.08 },
          { kind: 'capsule', shoulder: 0.09, upper: [0.066, 0.056], upperMat: 'cover', elbow: 0.056, fore: [0.076, 0.062] },
          { kind: 'capsule', hip: 0.09, thigh: [0.088, 0.074], thighMat: 'cover', knee: 0.072, shin: [0.084, 0.09] },
          { kind: 'box', w: 0.104, h: 0.1, l: 0.19, toe: 0.05, sole: 0.026, toeH: 0.62, mat: 'cream' },
          { ears: 'none', antenna: false, mouth: true, cheeks: false, face: { yc: 0.185, w: 0.44, h: 0.23 }, faceFrame: 'amber', eyes: { y: 0.2, x: 0.1, r: 0.058, mouthDy: 0.085 }, belly: { yc: 0.22, w: 0.001, h: 0.001, hy: 0.001 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'cover' }),
        view: { yaw: 0.45, elev: 0.05 },
        parts(M, R, add) {
          const chrome = M.amber, z = 0.15, black = M.cover, lamp = new THREE.MeshBasicMaterial({ color: 0xfff4cf });
          const check = skinTexture('chequer', 128, 32, g => { for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#111318' : '#f6f7f9'; g.fillRect(x * 16, y * 16, 16, 16); } }), cm = new THREE.MeshStandardMaterial({ map: check, roughness: 0.3 });
          // the grille with its upright bars, headlights, indicators, a bumper and a number plate
          add(R.body, keloMesh(keloRoundedBox(0.2, 0.15, 0.03, 0.03, 0.008), chrome, { pos: [0, 0.24, z + 0.004] })); add(R.body, keloMesh(keloRoundedBox(0.17, 0.12, 0.02, 0.02, 0.004), black, { pos: [0, 0.24, z + 0.014], shadow: false }));
          add(R.body, keloMesh(skinMerge(Array.from({ length: 7 }, (_, i) => [keloRoundedBox(0.009, 0.118, 0.014, 0.004, 0.002), [(i - 3) * 0.0235, 0.24, z + 0.024]])), chrome));
          [-1, 1].forEach(s => { add(R.body, keloMesh(new THREE.LatheGeometry([[0, 0], [0.062, 0], [0.066, 0.02], [0.058, 0.04], [0.05, 0.034], [0.046, 0.02]].map(v => new THREE.Vector2(...v)), 28).rotateX(Math.PI / 2), chrome, { pos: [s * 0.162, 0.25, z] })); add(R.body, keloMesh(new THREE.SphereGeometry(0.049, 20, 10).scale(1, 1, 0.35), lamp, { pos: [s * 0.162, 0.25, z + 0.024], shadow: false })); });
          R.turn = [-1, 1].map(s => skinMoving(R.body, keloMesh(keloRoundedBox(0.055, 0.02, 0.02, 0.008, 0.003), new THREE.MeshBasicMaterial({ color: 0xff8a10 }), { pos: [s * 0.162, 0.165, z + 0.006], shadow: false }), add));
          add(R.body, keloMesh(keloGrid(14, 24, (u, v) => { const a = u * Math.PI * 2, q = v * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(q), 10)), 0.5); return [q * 0.245, 0.125 + Math.sin(a) * 0.026 * e, z + 0.015 - 0.05 * q * q + Math.cos(a) * 0.024 * e]; }, true), chrome));
          const plate = (t, w, h, bg, fg) => { const T = skinTexture('plate' + t + bg, 256, 96, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, 244, 84); g.fillStyle = fg; g.font = 'bold 66px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 52, 226); }); return new THREE.PlaneGeometry(w, h).toNonIndexed && [new THREE.PlaneGeometry(w, h), T]; };
          const [pg, pt] = plate('VIP 1', 0.12, 0.045, '#f4f6f8', '#14161b'); add(R.body, keloMesh(pg, new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5 }), { pos: [0, 0.125, z + 0.042], shadow: false }));
          // a bonnet over the grille with a chrome star, black tie; chequers down both doors, door handles; tail lamps
          add(R.body, keloMesh(keloRoundedBox(0.4, 0.03, 0.09, 0.012, 0.008), M.shell, { pos: [0, 0.345, z + 0.012], rot: [0.25, 0, 0] })); add(R.body, keloMesh(new THREE.OctahedronGeometry(0.02, 0).scale(1, 1.6, 1), chrome, { pos: [0, 0.385, z + 0.02] }));
          [-1, 1].forEach(s => { const b = keloMesh(new THREE.PlaneGeometry(0.22, 0.055), cm, { pos: [s * 0.2515, 0.2, 0], shadow: false }); b.rotation.y = s * Math.PI / 2; add(R.body, b); add(R.body, keloMesh(keloRoundedBox(0.012, 0.014, 0.05, 0.005, 0.002), chrome, { pos: [s * 0.253, 0.29, -0.03] })); add(R.body, keloMesh(keloRoundedBox(0.07, 0.045, 0.02, 0.012, 0.004), new THREE.MeshBasicMaterial({ color: 0xe0201a }), { pos: [s * 0.15, 0.25, -z - 0.008], shadow: false })); });
          add(R.body, keloMesh(keloRoundedBox(0.24, 0.17, 0.09, 0.03, 0.01), black, { pos: [0, 0.33, -z - 0.04] })); add(R.body, keloMesh(keloRoundedBox(0.3, 0.02, 0.03, 0.008, 0.003), chrome, { pos: [0, 0.12, -z - 0.012] }));
          // the cab: a black roof, wing mirrors, wipers that sweep, and the lit sign
          add(R.head, keloMesh(keloRoundedBox(0.49, 0.045, 0.4, 0.02, 0.012), black, { pos: [0, 0.345, 0] }));
          [-1, 1].forEach(s => { add(R.head, keloMesh(keloRoundedBox(0.09, 0.02, 0.02, 0.008, 0.003), black, { pos: [s * 0.29, 0.13, 0.13] })); add(R.head, keloMesh(keloRoundedBox(0.045, 0.1, 0.05, 0.02, 0.008), M.shell, { pos: [s * 0.345, 0.15, 0.13] })); add(R.head, keloMesh(new THREE.PlaneGeometry(0.03, 0.075), chrome, { pos: [s * 0.345, 0.15, 0.104], rot: [0, Math.PI, 0], shadow: false })); const win = keloMesh(keloRoundedBox(0.006, 0.16, 0.24, 0.03, 0.002), M.glass, { pos: [s * 0.262, 0.2, -0.03], shadow: false }); add(R.head, win); });
          R.wipers = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.09 - 0.05, 0.075, 0.24); w.add(keloMesh(keloRoundedBox(0.007, 0.15, 0.006, 0.002, 0.001).translate(0, 0.075, 0), M.rubber, { shadow: false })); return skinMoving(R.head, w, add); });
          const [, st] = plate('KUBER', 1, 1, '#ffd95a', '#20180a'), sm = new THREE.MeshBasicMaterial({ map: st }), sign = new THREE.Group(); sign.position.set(0, 0.435, 0);
          sign.add(keloMesh(keloRoundedBox(0.36, 0.13, 0.1, 0.03, 0.01), skinGlow(0xffc93a, 1), { shadow: false })); [0, Math.PI].forEach(a => { const p = keloMesh(new THREE.PlaneGeometry(0.33, 0.105), sm, { shadow: false }); p.rotation.y = a; p.position.z = a ? -0.0615 : 0.0615; sign.add(p); }); R.sign = skinMoving(R.head, sign, add); R.signM = [sm, sign.children[0].material];
          // wheels at his heels, wheel-arch shoulders, headlight knees
          const tyre = new THREE.LatheGeometry([[0.05, -0.024], [0.07, -0.024], [0.078, -0.016], [0.078, 0.016], [0.07, 0.024], [0.05, 0.024]].map(v => new THREE.Vector2(...v)), 26).rotateZ(Math.PI / 2), hub = skinMerge([[new THREE.CylinderGeometry(0.052, 0.052, 0.034, 20).rotateZ(Math.PI / 2)], ...[0, 1, 2, 3, 4].map(i => [new THREE.BoxGeometry(0.046, 0.014, 0.085), [0, 0, 0], [i * Math.PI / 5, 0, 0]])]);
          R.wheels = ['lFoot', 'rFoot'].map((k, i) => { const g = new THREE.Group(); g.position.set((i ? 1 : -1) * 0.135, -R.ankleY + 0.08, -0.085); g.add(keloMesh(tyre, M.rubber), keloMesh(hub, chrome)); return skinMoving(R[k], g, add); });
          ['lArm', 'rArm'].forEach((k, i) => { skinLean(R, k, 0.6, add).add(keloMesh(skinCapGeometry(0.118, 1.3).rotateX(-Math.PI / 2), M.shell, { pos: [0, 0.008, 0] })); });
          ['lKnee', 'rKnee'].forEach(k => { add(R[k], keloMesh(new THREE.TorusGeometry(0.042, 0.011, 8, 22), chrome, { pos: [0, -0.02, 0.078] })); add(R[k], keloMesh(new THREE.SphereGeometry(0.038, 16, 8).scale(1, 1, 0.4), lamp, { pos: [0, -0.02, 0.078], shadow: false })); });
        },
        update(R, dt) {
          const t = skinNow(), run = skinStride(R), k = 0.86 + 0.14 * Math.sin(t * 2.4); R.roll = (R.roll || 0) + (dt || 0.016) * run * 9;
          (R.signM || []).forEach((m, i) => m.color.setRGB(i ? k : 0.9 + 0.1 * k, i ? k * 0.7 : 0.9 + 0.1 * k, i ? k * 0.15 : 0.9 + 0.1 * k));
          (R.turn || []).forEach((m, i) => m.material.color.setHex((t * 1.4 + (run > 0.1 ? 0 : 0)) % 1 < 0.5 && Math.floor(t / 6) % 2 === i ? 0xffa020 : 0x6a3204));
          const w = t % 9 < 1.6 ? 0.5 - 0.5 * Math.cos(t % 9 / 1.6 * Math.PI * 4) : 0; (R.wipers || []).forEach(g => { g.rotation.z = 1.35 - 1.7 * w; });
          (R.wheels || []).forEach(g => { g.rotation.x = R.roll; });
        }
      },
      // 16. COSMIC — Aurora Borealis ⭐ LEGENDARY: shimmering twin aurora ribbon arcs & floating prism halo
      {
        id: 'aurora_borealis', name: 'Aurora Borealis', category: 'cosmic', priceCents: 649, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary spirit of the northern lights: a slender one-eyed being with a cut-crystal head, trailing curtains of green and violet light that never stop moving.',
        palette: { shell: { color: 0x0d2b3e, metalness: 0.5, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }, cream: { color: 0x9ff5e0, metalness: 0.2, roughness: 0.15, clearcoat: 1 }, cover: { color: 0x0a1a2c, metalness: 0.6, roughness: 0.25 }, joint: { color: 0x2ad6a8, roughness: 0.4, emissive: 0x1fd6a0, emissiveIntensity: 0.6 }, rubber: { color: 0x0a1a2c }, amber: { color: 0x7dffd8, emissive: 0x2affb8, emissiveIntensity: 1 }, glass: { color: 0x04101a }, eye: { color: 0xc8fff0 }, eyeGlow: { color: 0x34f5b0, opacity: 0.7 }, led: { color: 0xa78bfa } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.02], [0.05, 0.03], [0.15, 0.16], [0.27, 0.34], [0.33, 0.45], [0.31, 0.51], [0.2, 0.57], [0, 0.6]], sx: 1.0, sz: 0.72 },
          { kind: 'lathe', profile: [[0, -0.02], [0.085, 0], [0.1, 0.1], [0.11, 0.24], [0.15, 0.38], [0.215, 0.5], [0.23, 0.56], [0.15, 0.62], [0, 0.64]], sx: 1.05, sz: 0.76 },
          { kind: 'capsule', shoulder: 0.066, upper: [0.044, 0.036], elbow: 0.042, fore: [0.05, 0.036] },
          { kind: 'capsule', hip: 0.066, thigh: [0.064, 0.05], knee: 0.05, shin: [0.05, 0.062] },
          { kind: 'ball', w: 0.078, h: 0.09, l: 0.17, toe: 0.05 },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, face: { yc: 0.4, hy: 0.1, phi: 0.95 }, faceFrame: 'cream', eyes: { y: 0.4, phi: 0, r: 0.075, one: true, sx: 1.5, lift: 0.014 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvis: { profile: [[0, -0.12], [0.06, -0.11], [0.12, -0.04], [0.12, 0.03], [0.09, 0.09], [0, 0.1]], sx: 1.15, sz: 0.85 }, pelvisMat: 'shell' }),
        view: { yaw: 0.4, elev: 0.02 },
        parts(M, R, add) {
          // the curtain: rays of light, green at the hem, violet and gone at the top
          const veil = skinTexture('aurora', 256, 128, (g, N, r) => {
            for (let x = 0; x < N; x++) { const k = 0.45 + 0.3 * Math.sin(x * 0.0491) + 0.25 * Math.sin(x * 0.1718 + 1) * Math.sin(x * 0.0245), a = Math.max(0.1, Math.min(1, k + (r() - 0.5) * 0.3)), G = g.createLinearGradient(0, 128, 0, 0);
              [[0, `rgba(190,255,225,0)`], [0.05, `rgba(200,255,225,${a})`], [0.2, `rgba(50,255,165,${a})`], [0.5, `rgba(40,205,215,${a * 0.75})`], [0.78, `rgba(150,95,255,${a * 0.6})`], [1, 'rgba(210,80,255,0)']].forEach(([p, c]) => G.addColorStop(p, c)); g.fillStyle = G; g.fillRect(x, 0, 1, 128); }
          });
          const light = () => skinLit(veil, { transparent: true, depthWrite: false, opacity: 0.95 });
          R.veils = [[0.44, 1.3, 1.95, -0.86, 0], [0.62, 1.05, 1.8, -0.62, 2.2], [0.35, 1.5, 0.8, 0.52, 4.1]].map(([rad, half, h, y, ph], i) => {
            const f = (u, v) => { const a = Math.PI + (u * 2 - 1) * half; return [Math.sin(a) * rad * (1 + 0.25 * (1 - v)), y + h * v * (i === 2 ? 1 : 0.8), Math.cos(a) * rad * 0.8 - 0.14]; };
            const m = keloMesh(keloGrid(36, 5, f), light(), { shadow: false }); m.renderOrder = 3 + i; m.frustumCulled = false; m.userData.wave = { base: null, ph, rad };
            return skinMoving(R.body, m, add);
          });
          // a crown of clear ice spires, and one in his breast
          const ice = new THREE.MeshPhysicalMaterial({ color: 0xc8fff2, metalness: 0.1, roughness: 0.06, clearcoat: 1, flatShading: true, emissive: 0x2affc0, emissiveIntensity: 0.28 });
          const spire = (r, h) => keloGrid(6, 3, (u, v) => { const a = u * Math.PI * 2, q = [0.55, 1, 0.8, 0][Math.round(v * 3)] * r, y = [0, 0.2, 0.72, 1][Math.round(v * 3)] * h; return [Math.sin(a) * q, y, Math.cos(a) * q]; }, true);
          add(R.head, keloMesh(skinMerge([-3, -2, -1, 0, 1, 2, 3].map(i => [spire(0.042 - Math.abs(i) * 0.004, 0.4 - Math.abs(i) * 0.065), [i * 0.066, 0.545 - i * i * 0.009, -0.03], [-0.12, 0, -i * 0.17]])), ice));
          add(R.body, skinOnShape(keloMesh(skinMerge([[spire(0.05, 0.13), [0, 0, 0]], [spire(0.05, 0.13), [0, 0, 0], [Math.PI, 0, 0]]]), ice), R.torsoProfile, R.TSX, R.TSZ, 0.46, 0, 0.012));
          // long crystal pauldrons, and light running down his limbs
          ['lArm', 'rArm'].forEach((k, i) => { const s = i ? 1 : -1; skinLean(R, k, 0.6, add).add(keloMesh(skinMerge([0, 1, 2].map(j => [spire(0.036 - j * 0.006, 0.2 - j * 0.045), [s * (0.02 + j * 0.022), 0.03 - j * 0.02, 0], [0, 0, -s * (0.75 + j * 0.42)]])), ice)); });
          const run = skinGlow(0x5dffc8, 1);
          [['lArm', 0.26, 0.043], ['rArm', 0.26, 0.043], ['lElbow', 0.2, 0.048], ['rElbow', 0.2, 0.048], ['lLeg', 0.3, 0.06], ['rLeg', 0.3, 0.06], ['lKnee', 0.28, 0.056], ['rKnee', 0.28, 0.056]].forEach(([k, l, z]) => add(R[k], keloMesh(keloRoundedBox(0.012, l, 0.01, 0.005, 0.002), run, { pos: [0, -l / 2 - 0.07, z], shadow: false })));
        },
        update(R) {
          const t = skinNow(), run = skinStride(R);
          (R.veils || []).forEach(m => {
            const W = m.userData.wave, P = m.geometry.attributes.position; if (W.geo !== m.geometry) { W.geo = m.geometry; W.base = P.array.slice(); }
            const A = P.array, B = W.base, uv = m.geometry.attributes.uv.array;
            for (let i = 0, j = 0; i < A.length; i += 3, j += 2) { const u = uv[j], v = uv[j + 1], d = 0.055 * Math.sin(u * 13 + t * 1.5 + W.ph) + 0.035 * Math.sin(u * 29 - t * 2.1 + W.ph), q = 1 + d / W.rad * (0.5 + v * 0.5); A[i] = B[i] * q; A[i + 2] = B[i + 2] - Math.abs(d) * 0.8 - run * 0.16 * (1 - v); }
            P.needsUpdate = true; m.material.opacity = 0.82 + 0.16 * Math.sin(t * 0.9 + W.ph);
          });
        }
      },
      // 17. COSMIC — Solar Flare ⭐ LEGENDARY: 8-ray solar corona crown & twin articulated plasma wings
      {
        id: 'solar_flare', name: 'Solar Flare', category: 'cosmic', priceCents: 649, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary sun phoenix: a beaked bird of fire with a flame crest, feathered wings that beat, a trailing tail and a star burning in his breast.',
        palette: { shell: { color: 0xa81a10, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }, cream: { color: 0xffb52e, metalness: 0.85, roughness: 0.24, clearcoat: 0.6 }, cover: { color: 0x5a0f0a, metalness: 0.4, roughness: 0.4 }, joint: { color: 0x3a0d08, roughness: 0.5 }, amber: { color: 0xffc23a, emissive: 0xff8a00, emissiveIntensity: 1 }, glass: { color: 0x1c0503 }, eye: { color: 0xfff2b0 }, eyeGlow: { color: 0xff9a1a, opacity: 0.6 }, led: { color: 0xffc23a } },
        shape: _shape({ kind: 'lathe', profile: [[0, -0.02], [0.13, 0], [0.22, 0.08], [0.27, 0.2], [0.28, 0.3], [0.24, 0.42], [0.16, 0.52], [0.07, 0.6], [0, 0.63]], sx: 1.0, sz: 1.1 },
          { kind: 'lathe', profile: [[0, 0], [0.12, 0.01], [0.17, 0.08], [0.21, 0.2], [0.26, 0.34], [0.27, 0.44], [0.23, 0.54], [0.14, 0.62], [0, 0.65]], sx: 0.98, sz: 1.0 },
          { kind: 'capsule', shoulder: 0.085, upper: [0.066, 0.05], elbow: 0.05, fore: [0.058, 0.044] },
          { kind: 'capsule', hip: 0.1, thigh: [0.12, 0.066], knee: 0.058, shin: [0.052, 0.04], shinMat: 'cream' },
          { kind: 'ball', w: 0.07, h: 0.075, l: 0.1, toe: 0.02, mat: 'cream' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, face: null, eyes: { y: 0.33, phi: 0.52, r: 0.075, tilt: -0.25, sy: 1.1, lift: 0.014 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 } }),
        view: { yaw: 0.45, elev: 0.02 },
        parts(M, R, add) {
          const fire = skinLit(skinRamp('fire', [[0, '#7a0a04'], [0.25, '#e2330a'], [0.55, '#ff8a10'], [0.85, '#ffd84a'], [1, '#fff6c8']])), gold = M.cream, H = R.headProfile;
          const plume = new THREE.MeshStandardMaterial({ map: fire.map, emissiveMap: fire.map, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide });
          // a hooked golden beak, dark rings round the eyes
          const hook = v => [Math.pow(1 - v, 0.75), -0.12 * v * v * v - 0.02 * v];
          add(R.head, keloMesh(keloGrid(18, 12, (u, v) => { const a = u * Math.PI * 2, [r, d] = hook(v); return [Math.sin(a) * 0.1 * r, 0.2 + Math.cos(a) * 0.075 * r + d, 0.25 + 0.27 * v]; }, true), gold));
          add(R.head, keloMesh(keloGrid(14, 6, (u, v) => { const a = u * Math.PI * 2, r = Math.sqrt(1 - v * 0.98); return [Math.sin(a) * 0.075 * r, 0.115 + Math.cos(a) * 0.035 * r, 0.24 + 0.16 * v]; }, true), gold));
          [-1, 1].forEach(s => add(R.head, skinOnShape(keloMesh(new THREE.CircleGeometry(0.105, 28), M.glass, { shadow: false }), H, R.HSX, R.HSZ, 0.33, s * 0.52, 0.008)));
          // the crest: three rows of flames swept back over his head
          const row = (n, len, y, z, lean) => skinMerge(Array.from({ length: n }, (_, i) => { const q = n > 1 ? i / (n - 1) * 2 - 1 : 0; return [skinBlade(len * (1 - 0.35 * q * q), 0.055, { shape: 'flame', wave: q * 0.05, curl: 0.35 }), [q * 0.13, y - q * q * 0.05, z], [lean, 0, -q * 0.75]]; }));
          R.crest = [[7, 0.5, 0.5, -0.06, -0.35], [7, 0.44, 0.43, -0.17, -0.8], [5, 0.36, 0.3, -0.25, -1.2]].map(([n, l, y, z, a]) => { const g = new THREE.Group(); g.position.set(0, y, z); g.add(keloMesh(row(n, l, 0, 0, a), fire, { shadow: false })); return skinMoving(R.head, g, add); });
          // the star in his breast: a burning disc in a gold sunburst
          const star = skinOnShape(new THREE.Group(), R.torsoProfile, R.TSX, R.TSZ, 0.36, 0, 0.012);
          star.add(keloMesh(skinMerge(Array.from({ length: 12 }, (_, i) => [skinBlade(i % 2 ? 0.09 : 0.13, 0.024, { shape: 'flame', cup: 0 }), [Math.sin(i * Math.PI / 6) * 0.07, Math.cos(i * Math.PI / 6) * 0.07, 0.004], [0, 0, -i * Math.PI / 6]])), gold));
          star.add(keloMesh(new THREE.SphereGeometry(0.075, 20, 12).scale(1, 1, 0.45), skinGlow(0xffe27a, 1), { shadow: false }));
          add(R.body, star);
          // feathers lying down his breast and shoulders
          const f = skinBlade(0.12, 0.05, { shape: 'petal', cup: -0.4 });
          [0.24, 0.17, 0.1].forEach((y, k) => { for (let i = -3 + (k & 1) * 0.5; i <= 3; i++) add(R.body, (() => { const m = skinOnShape(keloMesh(f, plume), R.torsoProfile, R.TSX, R.TSZ, y + 0.05, i * 0.42, 0.012); m.rotateZ(Math.PI); return m; })()); });
          ['lArm', 'rArm'].forEach((k, i) => { for (let j = 0; j < 5; j++) add(R[k], keloMesh(skinBlade(0.17 - j * 0.012, 0.045, { shape: 'feather', cup: -0.3 }), plume, { pos: [(i ? 1 : -1) * 0.066, 0.035, (j - 2) * 0.03], rot: [(j - 2) * 0.22, (i ? 1 : -1) * Math.PI / 2, Math.PI] })); });
          // wings: a gold bone and three rows of long feathers, beating slowly
          R.wings = [-1, 1].map(s => {
            const pivot = new THREE.Group(); pivot.position.set(s * 0.09, 0.47, -0.23); pivot.userData.side = s;
            const at = t => [s * (0.04 + 0.5 * t), 0.04 + 0.36 * Math.sin(t * 2.0), -0.1 * t], list = [];
            for (let i = 0; i < 11; i++) { const t = 0.12 + i / 10 * 0.88, [x, y, z] = at(t); list.push([skinBlade(0.42 + 0.42 * t, 0.07, { shape: 'feather', cup: 0.25, curl: 0.12 }), [x, y, z - 0.02], [0, 0, s * -(3.05 - 1.75 * t * t)]]); }
            for (let i = 0; i < 9; i++) { const t = 0.1 + i / 9 * 0.85, [x, y, z] = at(t); list.push([skinBlade(0.26 + 0.16 * t, 0.058, { shape: 'feather', cup: 0.25 }), [x, y, z + 0.015], [0, 0, s * -(2.95 - 1.6 * t * t)]]); }
            pivot.add(keloMesh(skinMerge(list), plume));
            const bone = new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map(t => new THREE.Vector3(...at(t))));
            pivot.add(keloMesh(skinTaperTube(bone, 0.045, 0.018, 20, 8), gold));
            return skinMoving(R.body, pivot, add);
          });
          // the tail: five long plumes, each ending in an eye of light
          const tail = new THREE.Group(); tail.position.set(0, 0.1, -0.2);
          tail.add(keloMesh(skinMerge([-2, -1, 0, 1, 2].map(i => [skinBlade(0.78 - Math.abs(i) * 0.09, 0.062, { shape: 'feather', cup: 0.2, curl: 0.18, nv: 12 }), [i * 0.03, 0, 0], [-2.35, 0, i * 0.24]])), plume));
          R.tail = skinMoving(R.body, tail, add);
          // talons
          ['lFoot', 'rFoot'].forEach(k => [[-0.05, 0.42], [0, 0], [0.05, -0.42]].forEach(([x, a]) => { const c = new THREE.CatmullRomCurve3([[0, 0.05, 0], [0, 0.055, 0.09], [0, 0.0, 0.16]].map(v => new THREE.Vector3(...v))); add(R[k], keloMesh(skinTaperTube(c, 0.03, 0.006, 10, 8), gold, { pos: [x, -R.ankleY + 0.008, 0.06], rot: [0, -a, 0] })); }));
        },
        update(R) {
          const t = skinNow(), run = skinStride(R);
          (R.wings || []).forEach(w => { const s = w.userData.side, b = Math.sin(t * (1.6 + run * 2)); w.rotation.set(0.05, s * (0.42 + 0.16 * b), s * (0.1 * b + 0.08)); });
          (R.crest || []).forEach((g, i) => { g.scale.set(1, 1 + 0.07 * Math.sin(t * 7 + i * 2.1), 1); g.rotation.z = 0.05 * Math.sin(t * 4.3 + i); });
          if (R.tail) R.tail.rotation.set(-0.28 - 0.35 * run + 0.04 * Math.sin(t * 1.4), 0, 0.06 * Math.sin(t * 1.1));
        }
      },
      // 18. COSMIC — Cyber Synth (Epic): neon-magenta laser visor, boombox backpack, cyan wireframe rings
      {
        id: 'cyber_synth', name: 'Cyber Synth', category: 'cosmic', priceCents: 399, currency: 'USD', rarity: 'epic',
        blurb: 'Retro-futuristic synthwave rider with a neon-magenta laser visor and cassette boombox pack.',
        palette: { shell: { color: 0xdb2777, metalness: 0.58, roughness: 0.24 }, cream: { color: 0x22d3ee, roughness: 0.28 }, cover: { color: 0x1e1b4b }, eye: { color: 0x22d3ee }, eyeGlow: { color: 0x06b6d4 }, led: { color: 0xf472b6 } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, KELO_SHAPE_CLASSIC.torso, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { antenna: false }),
        parts(M, R, add) {
          const cy = skinGlow(0x22d3ee, 1), pk = skinGlow(0xf472b6, 1);
          add(R.head, keloMesh(keloRoundedBox(0.46, 0.09, 0.08, 0.015, 0.008), pk, { pos: [0, 0.28, 0.28], shadow: false }));
          add(R.body, keloMesh(keloRoundedBox(0.36, 0.22, 0.12, 0.02, 0.01), M.cover, { pos: [0, 0.4, -0.24] }));
          [-0.1, 0.1].forEach(x => add(R.body, keloMesh(new THREE.TorusGeometry(0.055, 0.012, 6, 16), cy, { pos: [x, 0.4, -0.305], shadow: false })));
          ['lElbow', 'rElbow', 'lKnee', 'rKnee'].forEach(k => add(R[k], skinLimbRing(0.095, 0.014, -0.1, cy)));
        }
      },
      // 19. COSMIC — Nebula Violet (Epic): pointed astrologer hat, floating brass astrolabe waist ring
      {
        id: 'nebula_violet', name: 'Nebula Violet', category: 'cosmic', priceCents: 349, currency: 'USD', rarity: 'epic',
        blurb: 'Starlight astronomer in a pointed wizard-astrologer hat with a brass astrolabe waist ring.',
        palette: { shell: { color: 0x6d28d9, metalness: 0.6, roughness: 0.26 }, cream: { color: 0xe9d5ff, roughness: 0.35 }, cover: { color: 0x2e1065 }, eye: { color: 0xf9a8d4 }, eyeGlow: { color: 0xf472b6 }, led: { color: 0xa78bfa } },
        shape: KELO_SHAPE_CLASSIC,
        parts(M, R, add) {
          const star = skinGlow(0xfde047, 1);
          add(R.head, keloMesh(new THREE.CylinderGeometry(0.4, 0.42, 0.025, 24), M.cover, { pos: [0, 0.54, 0] }));
          add(R.head, keloMesh(new THREE.ConeGeometry(0.22, 0.48, 20), M.shell, { pos: [0, 0.78, 0] }));
          add(R.head, keloMesh(new THREE.OctahedronGeometry(0.055, 0), star, { pos: [0, 1.03, 0], shadow: false }));
          add(R.body, keloMesh(new THREE.TorusGeometry(0.36, 0.018, 8, 28).rotateX(Math.PI / 2 - 0.25), star, { pos: [0, 0.24, 0], shadow: false }));
        }
      },
      // 20. COSMIC — Obsidian Starlight ⭐ LEGENDARY: volcanic obsidian armor, twin orbiting golden moons, chest sigil
      {
        id: 'obsidian_star', name: 'Obsidian Starlight', category: 'cosmic', priceCents: 699, currency: 'USD', rarity: 'legendary',
        blurb: 'Legendary being of broken volcanic glass: black shards floating round a body of pure golden light, a tall faceted head with one burning eye and a slow ring of gold dust turning behind it.',
        palette: { shell: { color: 0x15131c, metalness: 0.25, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.02 }, cream: { color: 0x1a1722, roughness: 0.1, clearcoat: 1 }, cover: { color: 0x15131c, metalness: 0.4, roughness: 0.12 }, joint: { kind: 'basic', color: 0xffc23a }, rubber: { color: 0x100e16 }, seam: { color: 0xffb52e, emissive: 0xff9a10, emissiveIntensity: 1.2 }, frame: { kind: 'basic', color: 0xffb52e }, amber: { kind: 'basic', color: 0xffc23a }, glass: { color: 0x07050c, roughness: 0.03 }, eye: { color: 0xfff0b0 }, eyeGlow: { color: 0xffa81a, opacity: 0.8 }, led: { color: 0xffd76a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.03], [0.06, 0.08], [0.17, 0.27], [0.19, 0.36], [0.13, 0.55], [0, 0.78]], sx: 1.0, sz: 0.85 },
          { kind: 'lathe', profile: [[0, 0.24], [0.06, 0.26], [0.17, 0.38], [0.24, 0.49], [0.23, 0.55], [0.11, 0.6], [0, 0.61]], sx: 1.05, sz: 0.78 },
          { kind: 'capsule', shoulder: 0.05, upper: [0.026, 0.022], upperMat: 'frame', elbow: 0.034, fore: [0.026, 0.02], foreMat: 'frame' },
          { kind: 'capsule', hip: 0.045, thigh: [0.032, 0.026], thighMat: 'frame', knee: 0.036, shin: [0.03, 0.024], shinMat: 'frame' },
          { kind: 'dome', w: 0.075, h: 0.09, l: 0.16, toe: 0.045, mat: 'shell' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, neck: false, waist: false, face: null, eyes: { y: 0.35, phi: 0, r: 0.07, one: true, sx: 1.5, sy: 0.62, lift: 0.022 }, belly: { yc: 0.45, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvis: { profile: [[0, -0.16], [0.05, -0.1], [0.13, 0.0], [0.14, 0.05], [0.07, 0.09], [0, 0.1]], sx: 1.05, sz: 0.8 }, pelvisMat: 'shell' }),
        view: { yaw: 0.4, elev: 0.02 },
        parts(M, R, add) {
          const glass = skinStuff('obsidian', 0x2a2536, { flatShading: true, clearcoat: 1, clearcoatRoughness: 0.02 }), gold = M.frame;
          // a long shard with sharp faces: n sides, thick in the middle, a point at both ends
          const shard = (l, w, n = 5) => keloGrid(n, 3, (u, v) => { const a = u * Math.PI * 2 + 0.4, j = Math.round(v * 3), r = [0, 1, 0.8, 0][j] * w; return [Math.sin(a) * r, (([0, 0.32, 0.66, 1][j]) - 0.5) * l, Math.cos(a) * r * 0.55]; }, true).toNonIndexed();
          // light runs through him: a column from hips to chest, chest to head
          add(R.body, keloMesh(new THREE.LatheGeometry([[0.05, 0.04], [0.03, 0.12], [0.026, 0.2], [0.05, 0.3]].map(v => new THREE.Vector2(...v)), 16), gold, { shadow: false })); add(R.body, keloMesh(new THREE.CylinderGeometry(0.02, 0.03, 0.2, 12), gold, { pos: [0, 0.68, 0], shadow: false }));
          // shards round his waist, breathing in and out
          R.ribs = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2, m = keloMesh(shard(0.2 + (i % 2) * 0.06, 0.05), glass); m.userData.a = a; m.rotation.set(0, a, 0); return skinMoving(R.body, m, add); });
          // plates on his arms and legs, standing off the light; blades on shoulders and hands
          const plates = (k, r, y0, len, n, w) => add(R[k], keloMesh(skinMerge(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + 0.5; return [shard(len * (0.85 + 0.25 * (i % 2)), w), [Math.sin(a) * r, y0 - len * 0.5, Math.cos(a) * r], [0, a, 0]]; })), glass));
          ['lArm', 'rArm'].forEach(k => plates(k, 0.052, -0.05, 0.27, 4, 0.042)); ['lElbow', 'rElbow'].forEach(k => plates(k, 0.055, -0.035, 0.26, 5, 0.04)); ['lLeg', 'rLeg'].forEach(k => plates(k, 0.066, -0.05, 0.36, 5, 0.05)); ['lKnee', 'rKnee'].forEach(k => plates(k, 0.066, -0.05, 0.36, 5, 0.052));
          ['lArm', 'rArm'].forEach((k, i) => { const s = i ? 1 : -1; skinLean(R, k, 0.9, add).add(keloMesh(skinMerge([[shard(0.36, 0.075), [s * 0.06, 0.1, 0], [0, 0, -s * 0.75]], [shard(0.25, 0.055), [s * 0.1, 0.03, 0.02], [0, 0, -s * 1.25]], [shard(0.2, 0.045), [s * 0.02, 0.12, -0.03], [0, 0, -s * 0.25]]]), glass)); });
          // cracks of light over the black: head and chest
          const crack = (bone, prof, sx, sz, pts) => add(bone, keloMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([y, a]) => keloOnSurface(keloProfileR(prof, y), y, a, sx, sz, 0.002).p), false, 'catmullrom', 0.05), 26, 0.0055, 5, false), gold, { shadow: false }));
          [[[0.7, 0.2], [0.62, -0.25], [0.52, 0.12], [0.43, -0.1]], [[0.25, 0.1], [0.18, -0.4], [0.12, 0.1]], [[0.5, 0.9], [0.4, 1.3], [0.3, 1.0]], [[0.5, -1.0], [0.38, -1.4], [0.26, -1.0]], [[0.62, 2.6], [0.46, 3.3], [0.3, 2.8]]].forEach(p => crack(R.head, R.headProfile, R.HSX, R.HSZ, p));
          [[[0.56, 0.1], [0.5, -0.12], [0.43, 0.16], [0.32, -0.05]], [[0.5, -0.12], [0.47, -0.7], [0.4, -0.95]], [[0.43, 0.16], [0.45, 0.7], [0.38, 1.1]], [[0.55, 3.0], [0.45, 3.4], [0.33, 3.0]]].forEach(p => crack(R.body, R.torsoProfile, R.TSX, R.TSZ, p));
          // a crown of shards hanging over his head, and the ring of gold dust behind it
          const crown = new THREE.Group(); crown.add(keloMesh(skinMerge(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return [shard(0.17 + (i % 3) * 0.05, 0.03), [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35]]; })), glass)); R.crown = skinMoving(R.head, crown, add);
          const dust = skinTexture('golddust', 256, 64, (g, N, r) => { g.clearRect(0, 0, N, 64); for (let i = 0; i < 1500; i++) { const y = 32 + (r() + r() + r() - 1.5) * 38; g.fillStyle = `rgba(255,${170 + r() * 80 | 0},${40 + r() * 120 | 0},${0.35 + r() * 0.65})`; g.fillRect(r() * N, y, 1 + r() * 6, 1 + r() * 1.2); } });
          const disc = keloMesh(keloGrid(72, 1, (u, v) => { const a = u * Math.PI * 2, r = 0.34 + 0.24 * v; return [Math.sin(a) * r, Math.cos(a) * r, 0]; }), new THREE.MeshBasicMaterial({ map: dust, transparent: true, depthWrite: false, side: THREE.DoubleSide }), { pos: [0, 0.36, -0.27], shadow: false }); disc.renderOrder = 2;
          const uv = disc.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4); R.disc = skinMoving(R.head, disc, add);
        },
        update(R) {
          const t = skinNow(), run = skinStride(R);
          (R.ribs || []).forEach((m, i) => { const r = 0.135 + 0.022 * Math.sin(t * 1.3 + i * 0.8) + run * 0.02, a = m.userData.a; m.position.set(Math.sin(a) * r, 0.2 + 0.03 * Math.sin(t * 0.9 + i * 1.7), Math.cos(a) * r * 0.85); });
          if (R.crown) { R.crown.position.y = 0.66 + 0.025 * Math.sin(t * 1.1); R.crown.rotation.y = -t * 0.45; }
          if (R.disc) R.disc.rotation.z = t * 0.22;
        }
      }
    ];
  })()
];
const KELO_SKIN_BY_ID = Object.fromEntries(KELO_SKINS.map(s => [s.id, s]));

function keloSkinDef(id) { return KELO_SKIN_BY_ID[id] || KELO_SKIN_BY_ID.classic; }

// "$1.49" in the viewer's own number format
function formatSkinPrice(skin) {
      if (!skin || !skin.priceCents) return 'Free';
      try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: skin.currency || 'USD' }).format(skin.priceCents / 100); }
      catch (e) { return `$${(skin.priceCents / 100).toFixed(2)}`; }
    }

// --- Ownership (state.skins) --------------------------------------------------------------------------
// Repairs whatever is there: old saves without it, unknown ids, an equipped skin he doesn't own.
function normalizeKeloSkins() {
      const s = state.skins && typeof state.skins === 'object' && !Array.isArray(state.skins) ? state.skins : {};
      const owned = ['classic'];
      (Array.isArray(s.owned) ? s.owned : []).forEach(id => { if (typeof id === 'string' && KELO_SKIN_BY_ID[id] && !owned.includes(id)) owned.push(id); });
      const equipped = typeof s.equipped === 'string' && owned.includes(s.equipped) ? s.equipped : 'classic';
      const purchases = (Array.isArray(s.purchases) ? s.purchases : [])
        .filter(p => p && typeof p === 'object' && KELO_SKIN_BY_ID[p.id])
        .slice(-50)
        .map(p => ({ id: p.id, at: Number(p.at) || 0, priceCents: Math.max(0, Math.round(Number(p.priceCents) || 0)), currency: typeof p.currency === 'string' ? p.currency.slice(0, 3) : 'USD', provider: typeof p.provider === 'string' ? p.provider.slice(0, 40) : 'unknown', mock: p.mock !== false }));
      state.skins = { owned, equipped, purchases };
      return state.skins;
    }
function keloEquippedSkinId() {
      const s = state.skins;
      return s && typeof s.equipped === 'string' && KELO_SKIN_BY_ID[s.equipped] && Array.isArray(s.owned) && s.owned.includes(s.equipped) ? s.equipped : 'classic';
    }
function keloOwnsSkin(id) { return id === 'classic' || Boolean(state.skins && Array.isArray(state.skins.owned) && state.skins.owned.includes(id)); }

// Fixed little assemblies (a dial, a door) are taken apart into the group they hang in, so they join with the rest of
// that bone: fewer draws. Whatever the skin moves (anything its rig R holds, or marked in userData) stays its own.
function skinFlatten(group, R) {
      const moves = new Set(), look = (v, d) => { if (!v || typeof v !== 'object' || d > 3) return; if (v.isObject3D) moves.add(v); else if (!v.isMaterial && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype)) Object.values(v).forEach(x => look(x, d + 1)); };
      look(Object.values(R), 0);
      const own = o => moves.has(o) || Object.keys(o.userData).length > 0;
      const lift = (g, home, M) => g.children.slice().forEach(c => {
        c.updateMatrix(); const m = M ? M.clone().multiply(c.matrix) : c.matrix.clone();
        if (own(c)) { if (!c.isMesh) lift(c, c, null); if (M) { home.add(c); m.decompose(c.position, c.quaternion, c.scale); } return; }
        if (c.isMesh) { if (M) { home.add(c); m.decompose(c.position, c.quaternion, c.scale); } return; }
        lift(c, home, m); if (!c.children.length) c.parent.remove(c);
      });
      lift(group, group, null);
      group.traverse(o => { if (!o.isMesh && o !== group) keloJoinRigid(o, moves); });
      keloJoinRigid(group, moves);
    }

// --- Dressing him: called by buildKelo1Character3D (js/kelo-body.js) ------------------------------------
function keloDressSkin(id, M, rig) {
      const skin = keloSkinDef(id);
      const groups = new Map();
      const add = (bone, obj) => {
        if (!bone || !obj) return obj;
        let g = groups.get(bone);
        if (!g) {
          g = new THREE.Group();
          g.name = 'keloSkin';
          g.userData.keloSkin = skin.id;
          bone.add(g);
          groups.set(bone, g);
        }
        g.add(obj);
        return obj;
      };
      if (typeof skin.parts === 'function') skin.parts(M, rig, add);
      groups.forEach(g => skinSurfaceUVs(g));
      if (skinPlainYet) skinDressSoon();
      // One mesh per material in each skin group
      groups.forEach(g => skinFlatten(g, rig));
      // Small proportion changes: scale the parts hung on a bone (never the bone, never another bone)
      const P = skin.proportions || {};
      const bones = new Set(['body', 'head', 'lArm', 'rArm', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot'].map(k => rig[k]));
      Object.keys(P).forEach(k => {
        const bone = rig[k];
        if (!bone) return;
        const v = Array.isArray(P[k]) ? P[k] : [P[k], P[k], P[k]];
        const sc = new THREE.Vector3(...v.map(x => Math.max(0.9, Math.min(1.12, Number(x) || 1))));
        bone.children.forEach(c => {
          if (bones.has(c) || c === rig.pack) return;
          c.position.multiply(sc);
          c.scale.multiply(sc);
        });
        // his backpack stays on his back: it moves out with the torso but keeps its size
        if (k === 'body' && rig.pack) rig.pack.position.z *= sc.z;
      });
    }

// --- Changing skin in place -------------------------------------------------------------------------------
// The joints he has now, by name
function keloRigJoints() {
      return { group: keloGroup, body: keloBody, head: keloHead, lArm: keloLeftArm, rArm: keloRightArm, lElbow: keloLeftElbow, rElbow: keloRightElbow,
        lHand: keloLeftHand, rHand: keloRightHand, lLeg: keloLeftLeg, rLeg: keloRightLeg, lKnee: keloLeftKnee, rKnee: keloRightKnee, lFoot: keloLeftFoot, rFoot: keloRightFoot };
    }

// Free the GPU side of everything under obj (geometries, materials, their textures). The hand parts
// shared by every build (_keloHandParts) are kept.
function keloDisposeTree(obj, keepGeo) {
      const mats = new Set();
      obj.traverse(o => {
        if (typeof smallCasters !== 'undefined') smallCasters.delete(o);
        if (o.geometry && !keepGeo.has(o.geometry)) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
      });
      return mats;
    }

// Rebuild his look in place: the same joint objects stay where they are (position, rotation, pose,
// clip, IK, whatever he carries or holds), only the parts hung on them change.
function equipKeloSkinLook(id) {
      if (!keloGroup || !keloBody) return false;
      const skinId = keloSkinDef(id).id;
      const old = keloRigJoints();
      const oldBuilt = keloSkinBuilt;
      const oldEyes = [keloLeftEye, keloRightEye], oldAntenna = keloAntenna;
      const tools = { drill: keloDrillToolGroup && keloDrillToolGroup.visible, weld: keloWeldTorchGroup && keloWeldTorchGroup.visible, bit: keloDrillBitMesh ? keloDrillBitMesh.rotation.z : 0, tip: keloWeldTipGlow ? keloWeldTipGlow.visible : true };
      const eyesOn = typeof eyeCamHidden !== 'undefined' && eyeCamHidden.size > 0;
      if (eyesOn) eyeCamHideBody(false);

      buildKelo1Character3D({ skin: skinId, detached: true });   // sets the globals to the new parts
      const neu = keloRigJoints();
      // His joints stay the old objects
      keloGroup = old.group; keloBody = old.body; keloHead = old.head;
      keloLeftArm = old.lArm; keloRightArm = old.rArm; keloLeftElbow = old.lElbow; keloRightElbow = old.rElbow;
      keloLeftHand = old.lHand; keloRightHand = old.rHand; keloLeftLeg = old.lLeg; keloRightLeg = old.rLeg;
      keloLeftKnee = old.lKnee; keloRightKnee = old.rKnee; keloLeftFoot = old.lFoot; keloRightFoot = old.rFoot;

      const oldJoints = new Set(Object.values(old)), newJoints = new Set(Object.values(neu));
      const keepGeo = new Set(typeof _keloHandParts !== 'undefined' && _keloHandParts ? Object.values(_keloHandParts) : []);
      const mats = new Set();
      Object.keys(old).forEach(k => {
        const O = old[k], N = neu[k];
        // take his old parts off (only the ones the builder made: a carried box or held item stays)
        O.children.slice().forEach(c => {
          if (oldJoints.has(c) || !keloBuiltParts.has(c)) return;
          O.remove(c);
          keloDisposeTree(c, keepGeo).forEach(m => mats.add(m));
        });
        // and put the new ones on, in the same places
        N.children.slice().forEach(c => {
          if (newJoints.has(c)) return;
          N.remove(c);
          O.add(c);
        });
      });
      // The skin's own rig (for moving parts) now points at the live joints
      if (keloSkinRig) Object.keys(neu).forEach(k => { if (keloSkinRig[k] === neu[k]) keloSkinRig[k] = old[k]; });
      // The hands' finger rig moves over with the grip they had
      ['lHand', 'rHand'].forEach(k => {
        const grip = old[k].userData.grip;
        Object.assign(old[k].userData, { side: neu[k].userData.side, fingers: neu[k].userData.fingers, thumb: neu[k].userData.thumb, thumbTip: neu[k].userData.thumbTip, grip });
        setKeloGrip(old[k], grip);
      });
      // The antenna keeps its bounce; the tools stay out if they were out
      if (oldAntenna && keloAntenna) ['rx', 'rz', 'vx', 'vz', 'last', 'lastV'].forEach(n => { keloAntenna.userData[n] = oldAntenna.userData[n]; });
      if (keloAntenna && oldAntenna) keloAntenna.rotation.copy(oldAntenna.rotation);
      if (keloDrillToolGroup) keloDrillToolGroup.visible = Boolean(tools.drill);
      if (keloWeldTorchGroup) keloWeldTorchGroup.visible = Boolean(tools.weld);
      if (keloDrillBitMesh) keloDrillBitMesh.rotation.z = tools.bit;
      if (keloWeldTipGlow) keloWeldTipGlow.visible = tools.tip;
      // Free the old materials (and any the old parts used that the new ones don't)
      if (oldBuilt && oldBuilt.M) Object.values(oldBuilt.M).forEach(m => mats.add(m));
      const live = new Set();
      keloGroup.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => live.add(m)); });
      mats.forEach(m => {
        if (live.has(m)) return;
        if (!m.userData.skinSurface) ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'alphaMap'].forEach(t => { if (m[t] && m[t].dispose && !m[t].userData.shared) m[t].dispose(); });   // (shared pictures stay)
        m.dispose();
      });
      void oldEyes;
      keloGroup.updateMatrixWorld(true);
      if (eyesOn) eyeCamHideBody(true);
      if (typeof keloFace !== 'undefined') keloFace.blinkStart = -1;
      return true;
    }

// Wear a skin he owns: saved, rebuilt in place, and a line in his diary
function equipKeloSkin(id, { quiet = false } = {}) {
      normalizeKeloSkins();
      const skin = KELO_SKIN_BY_ID[id];
      if (!skin || !keloOwnsSkin(id)) return false;
      if (state.skins.equipped === id && keloSkinBuilt && keloSkinBuilt.skin === id) return true;
      state.skins.equipped = id;
      equipKeloSkinLook(id);
      if (!quiet && Array.isArray(state.diaryEntries)) {
        state.diaryEntries.unshift({
          time: 'A New Look', location: typeof currentPlaceLabel === 'function' ? currentPlaceLabel() : '',
          mood: `✨ Wearing ${skin.name}`,
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: id === 'classic'
            ? 'Dear Diary, I put my own teal paint back on today. It feels like coming home.'
            : `Dear Diary, I am wearing my ${skin.name} look today. ${skin.blurb} I keep catching my reflection in the lake.`
        });
      }
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      if (typeof renderKeloSkinsPanel === 'function') renderKeloSkinsPanel();
      return true;
    }

// --- Payments ---------------------------------------------------------------------------------------------
// One provider interface: { name, purchase(skin) -> Promise<{ ok, receipt?, reason? }> }. Ownership is
// granted only from an ok result with a receipt. A real provider must verify its receipt on a server
// before saying ok (see .claude/handoff.md).
const KELO_DEV_UNLOCK_KEY = 'kelo1_dev_unlock';
let KELO_DEV_UNLOCK = (() => { try { return localStorage.getItem(KELO_DEV_UNLOCK_KEY) !== 'off'; } catch (e) { return true; } })();
function setKeloDevUnlock(on) {
      KELO_DEV_UNLOCK = Boolean(on);
      try { localStorage.setItem(KELO_DEV_UNLOCK_KEY, KELO_DEV_UNLOCK ? 'on' : 'off'); } catch (e) {}
      if (typeof renderKeloSkinsPanel === 'function') renderKeloSkinsPanel();
    }

// Dev mode: instant free unlock. No money moves.
const mockPayment = {
  name: 'mock',
  async purchase(skin) {
    if (!KELO_DEV_UNLOCK) return { ok: false, reason: 'unavailable' };
    return { ok: true, receipt: { provider: 'mock', id: `mock-${skin.id}-${Date.now().toString(36)}`, mock: true } };
  }
};
let skinPayment = mockPayment;

// Buy a skin through the payment provider. Never grants anything unless the provider says ok.
let skinBuying = false;
async function buySkin(id) {
      normalizeKeloSkins();
      const skin = KELO_SKIN_BY_ID[id];
      if (!skin) return { ok: false, reason: 'unknown' };
      if (keloOwnsSkin(id)) return { ok: true, already: true };
      if (skinPayment === mockPayment && !KELO_DEV_UNLOCK) {
        if (typeof showToast === 'function') showToast('Payments coming soon');
        return { ok: false, reason: 'unavailable' };
      }
      if (skinBuying) return { ok: false, reason: 'busy' };
      skinBuying = true;
      let res;
      try { res = await skinPayment.purchase(skin); } catch (e) { res = { ok: false, reason: 'error' }; }
      finally { skinBuying = false; }
      if (!res || !res.ok || !res.receipt) return { ok: false, reason: (res && res.reason) || 'declined' };
      normalizeKeloSkins();
      if (!state.skins.owned.includes(id)) state.skins.owned.push(id);
      state.skins.purchases.push({ id, at: Date.now(), priceCents: skin.priceCents, currency: skin.currency, provider: skinPayment.name, mock: Boolean(res.receipt.mock) });
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      if (typeof showToast === 'function') showToast(`${skin.name} unlocked`);
      if (typeof renderKeloSkinsPanel === 'function') renderKeloSkinsPanel();
      return { ok: true, receipt: res.receipt };
    }
