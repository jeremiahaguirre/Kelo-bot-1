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
// How sharp a picture stays when seen at a slant: as the graphics level says for the rest of the game, 4 at most
const skinSharp = () => (typeof graphics === 'function' ? Math.min(4, graphics().anisotropy || 1) : 4);
let skinSharpNow = 0;
function skinSharpness() { const a = skinSharp(); if (a === skinSharpNow) return; skinSharpNow = a; Object.values(skinTextures).forEach(t => { if (t.generateMipmaps && t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; } }); }
function skinTexture(key, w, h, draw) { // drawn once, kept for good: never thrown away with a skin
      if (skinTextures[key]) return skinTextures[key];
      const c = document.createElement('canvas'); c.width = w; c.height = h; let seed = 41 + key.length * 977 + key.charCodeAt(0);
      draw(c.getContext('2d'), w, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = skinSharp(); t.userData.shared = true;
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
function skinRamp(key, stops) { const t = skinTexture('ramp-' + key, 8, 128, (g, N) => { const G = g.createLinearGradient(0, 128, 0, 0); stops.forEach(([at, c]) => G.addColorStop(at, c)); g.fillStyle = G; g.fillRect(0, 0, 8, 128); }); if (t.generateMipmaps) { t.anisotropy = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; }   // (nothing fine in it: one plain read)
// Something that glows in the colours of a picture, whatever the light
// Fur: fine strands drawn root (below) to tip, cut out of the picture, so rows of them lie over one another with a soft edge
const skinFur = (key, root, mid, tip) => { const map = skinTexture(key, 1024, 256, (g, N, r) => {
  const H = 256; g.clearRect(0, 0, N, H); g.fillStyle = mid; g.globalAlpha = 0.012; g.fillRect(0, 0, N, H); g.globalAlpha = 1;   // (the holes keep the fur's colour, or its edges turn black from afar)
  const run = g.createLinearGradient(0, H, 0, 0); run.addColorStop(0, root); run.addColorStop(0.45, mid); run.addColorStop(1, tip);
  g.fillStyle = run; g.fillRect(0, H * 0.72, N, H * 0.28);
  for (let i = 0; i < 900; i++) {
    const x = r() * N, c = Math.sin(x / N * Math.PI * 2 * 23) * 9, l = H * (0.6 + 0.4 * r()) * (0.86 + 0.14 * Math.cos(x / N * Math.PI * 2 * 23)), w = 1.5 + 2.2 * r(), b = c + (r() - 0.5) * 16;
    for (const o of [0, N, -N]) { g.fillStyle = run; g.beginPath(); g.moveTo(x + o - w, H); g.quadraticCurveTo(x + o - w * 0.8, H - l * 0.55, x + o + b, H - l); g.quadraticCurveTo(x + o + w * 0.8, H - l * 0.55, x + o + w, H); g.fill(); g.fillStyle = i % 3 ? 'rgba(60,40,20,0.10)' : 'rgba(255,250,235,0.16)'; g.fill(); }
  }
}); map.wrapT = THREE.ClampToEdgeWrapping; return new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }); };   // (no root showing again past the tips)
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
// Little room round him: 1 when he sits, pedals, kneels or lies, is in a vehicle, indoors or at a door, 0 in the open. Wings, tails and the
// like fold by R.tight, which follows it smoothly; R.seat is the sitting, riding and lying part of it alone
const skinRoom = { at: 0, in: false };
function skinIndoors() { // looked at five times a second
      const now = performance.now(); if (now - skinRoom.at < 200) return skinRoom.in; skinRoom.at = now;
      const la = typeof laTrip !== 'undefined' && laTrip && laTrip.inLA, w = typeof laWorld !== 'undefined' && laWorld;
      if (la) return skinRoom.in = Boolean(w && w.inside || laTrip.room || laTrip.inHall);
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) return skinRoom.in = true;
      return skinRoom.in = typeof FCAM_ROOMS !== 'undefined' && typeof fcamRoomKnown === 'function' && FCAM_ROOMS.some(k => { const b = fcamRoomKnown(k); return b && fcamInBox(b, keloGroup.position, 2.6); });   // (1.6 m out from its walls: folded by the time he is in the doorway)
    }
// Something solid within an arm's length of him outside: a wall, a lamp post, a car (js/solid.js knows them). His wings fold before they reach it
const skinSide = { at: 0, near: false, till: 0 };
function skinBeside() {
      const now = performance.now(); if (now - skinSide.at < 200) return skinSide.near; skinSide.at = now;
      if (typeof solidRoom !== 'function' || typeof solidAround !== 'function' || !keloSkinBuilt || !(keloSkinDef(keloSkinBuilt.skin) || {}).wide) return skinSide.near = false;   // (only those with something to fold)
      const p = keloGroup.position, r = 1.1; if (solidRoom(solidAround(p.x, p.z, p.y, r), p.x, p.z, p.y, r).d < r - 0.01) skinSide.till = now + 700;
      return skinSide.near = now < skinSide.till;
    }
// A surfboard under his arm: his wing on that side would go through it
function skinArmFull() { return Boolean(typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.underArm); }
// Something low over his way on foot, that Classic's head just clears: a rack's beam, a gate's rail. Hat, horns, crest lie down before they reach it. (A wall
// or a machine before him is no roof: under a roof it is free as high as his chest and his face)
const skinLow = { at: 0, till: 0 };
function skinLowOver(skin) {
      const now = performance.now(); if (!SKIN_UNDER_HOOD[skin.id] || typeof solidNear !== 'function' || state.riding) return false; if (now < skinAway.fold) return true;   // (at a machine they reach into)
      if (now - skinLow.at < 120) return now < skinLow.till; skinLow.at = now;
      const p = keloGroup.position, a = keloGroup.rotation.y, r = 0.26, own = solidOwn();
      const at = (x, z, y0, y1) => solidNear(x - r, y0, z - r, x + r, y1, z + r, own).some(q => { let hit = false; if (!q.round) solidTriangles(q, x - r, y0, z - r, x + r, y1, z + r, t => { const N = !hit && solidNearest(t, x, z, y0, y1); if (N && N.d < r) hit = true; }); return hit; });
      for (const far of [0, 0.5, 0.9]) { const x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far; if (at(x, z, p.y + 2.4, p.y + 3.15)) { if (!at(x, z, p.y + 1, p.y + 2.2)) skinLow.till = now + 600; break; } }
      return now < skinLow.till;
    }
function skinSeated(R) { // on a seat, a saddle or his knees, or lying down
      const a = -R.lLeg.rotation.x, b = -R.rLeg.rotation.x, low = Math.min(a, b);
      if (R.group === keloGroup && (Math.abs(keloGroup.rotation.x) > 0.5 || Math.abs(keloGroup.rotation.z) > 0.5 || state.riding || typeof laCruise !== 'undefined' && laCruise.want)) return 1;
      // (on one knee: the shin under him lies back, the other thigh is up before him; what hangs behind him went 8 to 21 cm into the ground)
      const knee = (leg, k, other) => (R.group === keloGroup && state.isWalking || !k ? 0 : keloSmooth(0.9, 1.3, leg.rotation.x + k.rotation.x) * keloSmooth(0.6, 1, -other.rotation.x));
      return Math.max(keloSmooth(0.5, 1.1, low), knee(R.lLeg, R.lKnee, R.rLeg), knee(R.rLeg, R.rKnee, R.lLeg));
    }
// What he puts on was made for Classic's head: his welding hood grows by the skin's `hood` [across, up, deep], a hat sits on the top his head
// has now. R.hat is 1 while something is on his head: crests, horns and the like lie down under it
function skinHatFit(R, g) {
      const S = KELO_SHAPE_CLASSIC, C = S.head, H = R.headProfile, wide = p => Math.max(...p.map(q => q[0])); if (!H || !C.profile) return false; let on = false;
      const k = Math.max(0.75, Math.min(1.2, wide(H) * R.HSX / (wide(C.profile) * C.sx))), sits = (p, x) => { for (let i = p.length - 1; i > 0; i--) if (p[i - 1][0] * x >= 0.17 * k) { const [a, y] = p[i], [b, z] = p[i - 1]; return y + (z - y) * (0.17 * k / x - a) / (b - a || 1); } return p[p.length - 1][1]; }, top = sits(C.profile, C.sx), line = sits(H, R.HSX), eyes = R.S.eyes || S.eyes, box = new THREE.Box3(), part = new THREE.Box3(), M = new THREE.Matrix4();
      g.children.forEach(w => { // each thing is a group in his head's space
        w.position.set(0, 0, 0); w.scale.setScalar(1); w.updateMatrixWorld(true); const inv = w.matrixWorld.clone().invert(); box.makeEmpty();
        w.traverse(o => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(part.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld))); });
        if (box.max.y > 0.55) { on = true; w.scale.setScalar(k); w.position.y = R.S.head.profile ? line - top * k - (box.min.y > 0.5 ? 0.1 * k : 0) : R.headTop - (C.profile[C.profile.length - 1][1] + 0.04) * k; } // a hat, headphones: from where his head is as wide as the hat
        else if (box.min.y > 0.2) { const y = eyes.y - S.eyes.y; w.position.set(0, y, keloProfileR(H, eyes.y) * R.HSZ - keloProfileR(C.profile, S.eyes.y) * C.sz); } // glasses, a star on his cheek: at his eyes
      });
      return on;
    }
// Under a tee or a jacket (cut to his plain chest, js/lashops.js laTopMeshes) what stands out from his chest is not there: `under`, moving parts and slots by name
function skinUnder(skin, R, worn) {
      const on = worn && R.body.children.find(c => c.name === 'la-top'), top = Boolean(on), long = top && on.userData.sleeves === 'long';
      // a jacket's sleeves are closed from his shoulder to his hand: his own arms are not drawn inside them
      (R.sleeved || []).forEach(o => { o.visible = true; }); R.sleeved = [];
      if (long) for (const k of ['lArm', 'rArm', 'lElbow', 'rElbow']) R[k].children.forEach(o => { if (o.visible && !/^la-/.test(o.name) && !o.userData.cuff && (o.isMesh || o.userData.moving || o.userData.keloSkin)) { o.visible = false; R.sleeved.push(o); } });
      if (skin.under) skin.under.forEach(n => { if (R.parts && R.parts[n]) R.parts[n].visible = !top; else R.body.children.forEach(c => { if (c.isMesh && c.material.userData.slot === n) c.visible = !top; }); });
    }
// Welding gloves are pulled over his sleeves: what stands out there (parts `cuffL` and `cuffR`: a wide sleeve's end, ice, contacts) is not drawn under them
function skinGloves(R) {
      const P = R.parts; if (!P || !P.cuffL || typeof weldGloves === 'undefined') return;
      for (const [k, g] of [['cuffL', weldGloves.left], ['cuffR', weldGloves.right]]) P[k].visible = !(g && g.at === 'on') && !(R.sleeved || []).includes(P[k]);
    }
// The welding hood of js/weldhood.js on each head: how much wider, higher and deeper than on Classic's, and how high its knobs sit in his head, so that the
// band lies round it, the lens is before his eyes and nothing comes through (measured: scripts/skin-hood.cjs)
const SKIN_WELD_HOOD = {
  aegis: [0.84, 1.06, 1.02, 0.39], arctic_rescue: [1.02, 1.17, 1.2, 0.28], aurora_borealis: [1.03, 0.76, 0.91, 0.35],
  autumn_maple: [1.03, 1.12, 1.18, 0.28], carbon_stealth: [0.87, 1.06, 1.12, 0.29], clockwork: [0.83, 0.82, 1.02, 0.3],
  cobalt_racer: [0.73, 0.85, 1.19, 0.23], copper_foundry: [0.69, 0.76, 0.81, 0.15], cyber_synth: [1.09, 1.03, 1.02, 0.29],
  ember: [1.17, 1.09, 1.67, 0.33], explorer: [1.2, 1.15, 1.4, 0.28], glacial_frost: [0.65, 0.88, 0.85, 0.12], hollywood_noir: [0.92, 1, 1.02, 0.3],
  kitbot: [1.13, 1.15, 1.23, 0.29], kuber_vip: [0.88, 0.85, 0.87, 0.12], lake_emerald: [0.96, 1.1, 1.29, 0.27], marshmallow: [0.98, 0.94, 1.12, 0.39],
  nebula: [0.95, 1.12, 1.16, 0.36], nebula_violet: [0.92, 0.97, 1.01, 0.3], obsidian_star: [0.85, 1.2, 0.9, 0.36],
  okanagan_pine: [0.91, 1, 1.01, 0.3], pacific_surfer: [1.16, 1.3, 1.34, 0.28], solar_flare: [1, 1, 1.36, 0.3], spark: [1.46, 1.48, 1.69, 0.38],
  sunflower_field: [0.85, 0.94, 0.81, 0.33], sunset_studio: [0.97, 0.95, 1.5, 0.14], titanium_pro: [0.9, 0.97, 1.08, 0.3],
  twirl: [1.09, 1.33, 1.35, 0.29], venice_pastel: [1.1, 0.97, 1.01, 0.33]
};
// What stands up from his head and is not there while the hood goes on, is worn and comes off
const SKIN_UNDER_HOOD = {
  ember: ['horns'], spark: ['coilL', 'coilR', 'arc0', 'arc1', 'arc2', 'sign'], aegis: ['plume'], nebula: ['pole', 'ring'],
  clockwork: ['hat'], okanagan_pine: ['hat'], autumn_maple: ['crest'], glacial_frost: ['crown'],
  sunflower_field: ['petals0', 'petals1'], sunset_studio: ['reels', 'reel0', 'reel1'], hollywood_noir: ['hat'], kuber_vip: ['sign'],
  aurora_borealis: ['antlers', 'crown'], solar_flare: ['crest0', 'crest1', 'crest2'], nebula_violet: ['hat'], obsidian_star: ['crown'],
  explorer: ['aerialL', 'aerialR'], twirl: ['hornL', 'hornR'], kitbot: ['earL', 'earR']
};
// A ring of petals round +z closes forward about the circle its petals stand on (root: its radius, z: where it lies), a: how far their tips come round
function skinRingClose(part, root, z0, a) {
      part.traverse(o => {
        if (!o.isMesh) return; let C = o.userData.ring; if (!C) { if (a < 0.002) return; o.geometry = o.geometry.clone(); o.geometry.boundingBox = o.geometry.boundingSphere = null; C = o.userData.ring = { a: 0, p: o.geometry.attributes.position.array.slice(), n: o.geometry.attributes.normal.array.slice() }; o.geometry.attributes.position.usage = o.geometry.attributes.normal.usage = THREE.DynamicDrawUsage; }
        if (Math.abs(a - C.a) < 0.002 && (a > 0.002 || !C.a)) return; C.a = a < 0.002 ? 0 : a; const G = o.geometry, P = G.attributes.position, N = G.attributes.normal, p = C.p, n = C.n;
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i], y = p[i + 1], r = Math.hypot(x, y) || 1, u = x / r, v = y / r, s = r - root, w = s > 0 ? C.a * Math.min(1, 0.78 + 0.6 * s) : 0, co = Math.cos(w), si = Math.sin(w), h = p[i + 2] - z0, R = root + (s > 0 ? s * co - h * si : s), z = z0 + (s > 0 ? s * si + h * co : h), nr = n[i] * u + n[i + 1] * v, nt = n[i + 1] * u - n[i] * v, m = nr * co - n[i + 2] * si;
          P.array[i] = u * R; P.array[i + 1] = v * R; P.array[i + 2] = z; N.array[i] = u * m - v * nt; N.array[i + 1] = v * m + u * nt; N.array[i + 2] = nr * si + n[i + 2] * co;
        }
        P.needsUpdate = N.needsUpdate = true; G.computeBoundingBox(); G.computeBoundingSphere();
      });
    }
function skinHeadwear(skin, R) {
      const hood = typeof weldRig !== 'undefined' && weldRig.hood, hook = hood && weldRig.parts && weldRig.parts.hoodOnHook; if (hood && (R.hoodFor !== hood || R.hookFor !== hook)) { R.hoodFor = hood; R.hookFor = hook; const k = SKIN_WELD_HOOD[skin.id] || [1, 1, 1, 0.3]; if (typeof weldHoodFitAll === 'function' && typeof WELD_HOOD === 'object') { WELD_HOOD.ear = hood.position.y = k[3]; weldHoodFitAll(k.slice(0, 3)); } else hood.scale.set(...(skin.hood || [1, 1, 1])); }   // (js/weldhood.js: the one on his head and the one on its hook)
      const worn = typeof laDressed !== 'undefined' && laDressed.group; if (worn !== R.hatFor) { R.hatFor = worn; R.hatOn = Boolean(worn) && skinHatFit(R, worn); skinUnder(skin, R, worn); }
      const on = Boolean(hood && (hood.visible || typeof weldHoodMove !== 'undefined' && weldHoodMove.on && weldHoodMove.s > 2.5));
      if (on !== Boolean(R.hooded)) { R.hooded = on; if (R.parts) for (const n of SKIN_UNDER_HOOD[skin.id] || []) if (R.parts[n]) R.parts[n].visible = !on; if (R.antenna) R.antenna.visible = !on && R.S.antenna !== false; }
      return Number(on || R.hatOn);
    }
// How he sits where his head would touch the windscreen, a headrest or the wheel: by the vehicle's file and the skin [ahead, aside, turn, size]: leaned from the hips
// (radians, ahead over 0, to his left over 0), how much of his look into the mirrors he does, the size of his head. Worked out from the models by FIT=1 node tests/skin-cab.js,
// for each vehicle as it is and as it is remade (fix/vehicle-looks3); who is not named sits as he always did. Classic's own touches are cured with it
const SKIN_SEAT = {
  'balloon.glb': { ember: [0, 0, 0.6], spark: [0, 0, 1, 0.96] },
  'excavator.glb': { aegis: [0.1, 0, 1], arctic_rescue: [0.1, 0, 1, 0.96], autumn_maple: [0.15, 0, 1], carbon_stealth: [0.1, 0, 1], classic: [0.1, 0, 1], clockwork: [0, 0, 0.6], cobalt_racer: [0.1, 0, 1], copper_foundry: [0, 0, 0.6], cyber_synth: [0.05, 0, 0.6, 0.96], ember: [0.2, 0, 1, 0.84], explorer: [0.15, 0, 0.6], hollywood_noir: [0.1, 0, 1], kitbot: [0.15, 0, 0.15], kuber_vip: [0.05, 0, 1], lake_emerald: [0.1, 0, 1, 0.84], marshmallow: [0.1, 0, 1, 0.96], nebula: [0.1, 0, 1, 0.92], nebula_violet: [0.1, 0, 1], obsidian_star: [0.1, 0, 0.15], okanagan_pine: [0.1, 0, 1], pacific_surfer: [0.15, 0, 0.15], solar_flare: [0.1, 0, 1, 0.96], spark: [0.2, 0, 1, 0.8], sunflower_field: [0.2, 0, 1, 0.88], sunset_studio: [0.05, 0, 0.6], titanium_pro: [0.1, 0, 1], twirl: [0.15, 0, 1], venice_pastel: [0.1, 0, 1] },
  'forklift.glb': { sunset_studio: [0, 0, 1, 0.96] },
  'grader.glb': { ember: [0, 0, 1, 0.96], nebula_violet: [0, 0, 1, 0.96], solar_flare: [0, 0, 1, 0.96], sunset_studio: [0, 0, 0.15] },
  'graintruck.glb': { spark: [0.05, 0, 0.6], sunset_studio: [0, 0, 0.6] },
  'helicopter.glb': { aegis: [0, 0.05, 1], arctic_rescue: [-0.05, 0.05, 1], aurora_borealis: [0, 0.1, 1, 0.88], autumn_maple: [0, 0.1, 0.6], carbon_stealth: [0, 0, 0.6], classic: [0, 0.05, 1], cobalt_racer: [0, 0, 0.6], cyber_synth: [0, 0.05, 1], ember: [0, 0.1, 1, 0.88], explorer: [0, 0.1, 0.35], hollywood_noir: [0, 0.1, 1, 0.96], kitbot: [0, 0.1, 1], marshmallow: [0, 0.05, 1, 0.96], nebula: [0, 0.05, 1], nebula_violet: [0, 0.1, 1, 0.96], obsidian_star: [0, 0.1, 0.3], okanagan_pine: [0, 0.1, 1, 0.92], pacific_surfer: [0, 0.1, 1], solar_flare: [0, 0, 1, 0.96], spark: [0, 0.1, 1, 0.8], sunflower_field: [0, 0, 0.35], sunset_studio: [0, 0, 0.6], twirl: [0, 0.05, 0.6], venice_pastel: [0, 0.05, 1], clockwork: [0, 0.1, 1] },
  'paver.glb': { sunset_studio: [-0.05, 0, 1] },
  'pickup.glb': { aegis: [0.1, 0, 1], arctic_rescue: [0.1, 0, 1], clockwork: [0.05, 0, 1], cobalt_racer: [0.1, 0, 1], copper_foundry: [0.05, 0, 1], ember: [0.05, 0, 0.6, 0.84], explorer: [0.1, 0, 1], kitbot: [0.05, 0, 0.6], kuber_vip: [0.1, 0, 1], lake_emerald: [0.2, 0, 1, 0.92], nebula: [0.1, 0, 1, 0.92], obsidian_star: [0.15, 0, 1], pacific_surfer: [0.1, 0, 0.6], solar_flare: [0.05, 0, 1, 0.92], spark: [0.15, 0, 1, 0.8], sunset_studio: [0.05, 0, 1, 0.84], twirl: [0.1, 0, 1] },
  'roller.glb': { spark: [-0.1, 0, 1], sunset_studio: [0, 0, 1, 0.96] },
  'tractor.glb': { arctic_rescue: [0, 0, 0.6], ember: [-0.1, 0, 1], nebula_violet: [-0.05, 0, 1], spark: [-0.05, 0, 0.6, 0.96], sunset_studio: [-0.05, 0, 1], clockwork: [0, 0, 1, 0.96] },
  'tractor4wd.glb': { spark: [0, 0, 0.6] },
  'ultralight.glb': { spark: [0.05, 0, 1, 0.96], aurora_borealis: [0, 0, 1, 0.96] },
  // (in Los Angeles: the hired car, a seat of the train; measured there, scripts/skin-bench.cjs kuber, train)
  kuber: { spark: [0, 0, 1, 0.88] },
  train: { arctic_rescue: [0.05, 0, 1], autumn_maple: [0.05, 0, 1], ember: [0.1, 0, 1, 0.94], explorer: [0.05, 0, 1], kitbot: [0.05, 0, 1], lake_emerald: [0.15, 0, 1], obsidian_star: [0.15, 0, 1], spark: [0.18, 0, 0.4, 0.84], sunflower_field: [0.1, 0, 1], twirl: [0.05, 0, 1] }
};
// On his feet at a machine or by a wall: the outermost points of his head, the plain one's too [x, y, z, how far from the middle of his head, whether it stands out from Classic's, folds].
// Looked at eight times a second against the real faces near his head (js/solid.js): what goes into something he keeps out of,
// that much and no more: what is under his face he lifts his chin over, from the rest he stands back indoors, 20 cm at most, then he leans, and at last a big head is a little smaller (never the plain one)
const skinPoints = { key: '', skin: '', down: false, list: [], far: 0 }, skinAway = { at: 0, ahead: 0, aside: 0, fold: 0, x: 0, z: 0, lift: 0, size: 1, from: null }, SKIN_LIFT_MAX = 0.55, SKIN_LEAN_MAX = 0.16, SKIN_STEP_MAX = 0.32, SKIN_HEAD_UP = 0.98;   // (from his hips to the middle of his head)
function skinHeadPoints(skin, R) {
      const key = skin.id + (R.tight > 0.5), K = skinPoints, down = R.hat > 0.02; if (K.key === key && (down || !K.down) || down && K.skin === skin.id && !K.down) return K; K.key = key; K.skin = skin.id; K.down = down;   // (his horns as they stand: seen while they lie down they are looked at again when they are up)
      K.list = []; K.far = 0; K.plain = skin.id === 'classic';
      const C = KELO_SHAPE_CLASSIC.head, top = C.profile[C.profile.length - 1][1], reach = (x, y, z) => { let a = 0, b = 0.7; for (let i = 0; i < 9; i++) { const m = (a + b) / 2, h = y * m + 0.27; if (h > 0 && h < top && Math.hypot(x * m / C.sx, z * m / C.sz) < keloProfileR(C.profile, h)) a = m; else b = m; } return a; };
      const best = new Map(), fold = new Set((SKIN_UNDER_HOOD[skin.id] || []).map(n => R.parts && R.parts[n])), fx = new Set((skin.effects || []).map(n => R.parts && R.parts[n])), M = new THREE.Matrix4(), v = new THREE.Vector3(); R.head.updateWorldMatrix(true, true); const inv = R.head.matrixWorld.clone().invert();
      R.head.traverseVisible(o => { if (!o.isMesh) return; let folds = 0; for (let p = o; p && p !== R.head; p = p.parent) { if (fx.has(p) && !fold.has(p) || p.name === 'weldHood' || typeof laDressed !== 'undefined' && p === laDressed.group) return; if (fold.has(p)) folds = 1; }
        const P = o.geometry.attributes.position; M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0, step = Math.ceil(P.count / 3000); i < P.count; i += step) { v.fromBufferAttribute(P, i).applyMatrix4(M); v.y -= 0.27; const l = v.length() || 1, k = (Math.round(v.x / l * 4) * 9 + Math.round(v.y / l * 4)) * 9 + Math.round(v.z / l * 4) + folds * 1000, b = best.get(k); if (!b || l > b[3]) best.set(k, [v.x, v.y, v.z, l, 0, folds]); } });
      best.forEach(q => { q[4] = q[3] > reach(q[0] / q[3], q[1] / q[3], q[2] / q[3]) + 0.02; K.list.push(q); K.far = Math.max(K.far, q[3]); }); K.folds = K.list.some(q => q[5]);
      const most = f => Math.max(0, ...K.list.filter(q => q[4] && !q[5]).map(f)); K.snout = most(q => (Math.abs(q[0]) < 0.15 && q[1] < 0.15 ? q[2] : 0)) - most(q => (q[1] < 0.15 ? Math.abs(q[0]) : 0)) > 0.08; return K;
    }
const _skW = { c: null, tri: [], cells: [], wide: [] };
// (which of 6 x 12 x 12 squares of a cube round his head a direction goes through)
function skinWay(x, y, z) { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); let f, u, v, m; if (X >= Y && X >= Z) { f = x > 0 ? 0 : 1; u = y; v = z; m = X; } else if (Y >= Z) { f = y > 0 ? 2 : 3; u = x; v = z; m = Y; } else { f = z > 0 ? 4 : 5; u = x; v = y; m = Z; } m = 6 / (m || 1); return (f * 12 + Math.min(11, (u * m + 6) | 0)) * 12 + Math.min(11, (v * m + 6) | 0); }
// Standing at a thing indoors: the trip whose place he may step back in, and where he stood as he came (A.from)
function skinStands() {
      const A = skinAway, t = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos && !indoorTrip.into && !(indoorTrip.path && indoorTrip.path.length) && !(typeof solidFree === 'function' && solidFree()) ? indoorTrip : null, F = A.from;
      if (!t) { A.from = null; A.x = A.z = 0; return null; } if (!F || Math.hypot(t.pos.x - F.x - F.dx, t.pos.z - F.z - F.dz) > 0.05) { A.from = { x: t.pos.x, z: t.pos.z, dx: 0, dz: 0 }; A.x = A.z = 0; } return t;
    }
// (still: his arms are in a closed station's ports, js/additive.js amPortArms. He has had his step back; every move of the lance asked for another, 9 cm to and fro)
function skinStepBack(dt) {
      const t = skinStands(), A = skinAway, F = A.from; if (!t || A.still || !(A.x || A.z)) return; const x = A.x - F.dx, z = A.z - F.dz, l = Math.hypot(x, z); if (l < 1e-4) return;
      // (no further than his hands can stay by what they hold)
      const K = typeof keloIK !== 'undefined' ? keloIK : {}, short = (arm, on, w, at) => on && w > 0.5 ? arm.getWorldPosition(_skW.c || (_skW.c = new THREE.Vector3())).distanceTo(at) - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) : 0; if (Math.max(short(keloLeftArm, K.hasReachL, K.reachWL, K.reachPosL), short(keloRightArm, K.hasReachR, K.reachWR, K.reachPosR)) > 0.19) return;
      const k = Math.min(1, 0.8 * dt / l); F.dx += x * k; F.dz += z * k; t.pos.x += x * k; t.pos.z += z * k;
    }
function skinStandAway(skin, R) {
      const A = skinAway, now = performance.now(); if (now - A.at < (A.near ? 70 : 120)) return A; A.at = now; const rest = () => { if (keloReach.fn && skinStands() && (A.lift || A.size < 1 || A.ahead || A.aside)) return A;   // (his hands on it: he stays as he stands until he lets go)
        A.ahead *= 0.7; A.aside *= 0.7; A.lift = A.lift < 0.01 ? 0 : A.lift * 0.93; A.size = A.size > 0.995 ? 1 : A.size + (1 - A.size) * 0.07; if (Math.abs(A.ahead) + Math.abs(A.aside) < 0.004) A.ahead = A.aside = 0; return A; };
      if (typeof solidNear !== 'function' || R.group !== keloGroup || R.hooded || Math.abs(keloGroup.rotation.x) > 0.3 || Math.abs(keloGroup.rotation.z) > 0.3) return rest(); const K = skinHeadPoints(skin, R); if (!K.list.length) return rest();
      const c = _skW.c || (_skW.c = new THREE.Vector3()), T = _skW.tri, e = keloHead.matrixWorld.elements, far = K.far * Math.hypot(e[0], e[1], e[2]) + (K.folds ? 0.2 : 0.05), wide = far + 0.4; c.set(0, 0.27, 0).applyMatrix4(keloHead.matrixWorld); T.length = 0;
      const walks = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.path && indoorTrip.path.length === 1 ? 0.4 : 0; if (walks) { c.x += Math.sin(keloGroup.rotation.y) * walks; c.z += Math.cos(keloGroup.rotation.y) * walks; }   // (walking up to something: where his head is in a moment)
      const cells = _skW.cells, big = _skW.wide; for (let i = 0; i < 864; i++) if (cells[i]) cells[i].length = 0; else cells[i] = []; big.length = 0;
      const take = t => {
        const o = T.length, ax = t[0] - c.x, ay = t[1] - c.y, az = t[2] - c.z, bx = t[3] - c.x, by = t[4] - c.y, bz = t[5] - c.z, dx = t[6] - c.x, dy = t[7] - c.y, dz = t[8] - c.z, near = Math.min(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, dx * dx + dy * dy + dz * dz); if (near > (far + 0.5) * (far + 0.5)) { if (Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz), Math.abs(ax - dx), Math.abs(ay - dy), Math.abs(az - dz)) < 0.4) return; }
        T.push(ax, ay, az, bx - ax, by - ay, bz - az, dx - ax, dy - ay, dz - az); const e1 = (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2, e2 = (dx - ax) ** 2 + (dy - ay) ** 2 + (dz - az) ** 2, e3 = (dx - bx) ** 2 + (dy - by) ** 2 + (dz - bz) ** 2;
        if (Math.max(e1, e2, e3) > 0.015 * near) { big.push(o); return; } const p = skinWay(ax, ay, az), q = skinWay(bx, by, bz), w = skinWay(dx, dy, dz); cells[p].push(o); if (q !== p) cells[q].push(o); if (w !== p && w !== q) cells[w].push(o);
      };
      for (const q of solidNear(c.x - wide, c.y - wide, c.z - wide, c.x + wide, c.y + wide, c.z + wide, solidOwn())) if (!q.round && !solidDoor(q.o)) solidTriangles(q.i < 0 && q.o ? { geo: q.geo, m: q.o.matrixWorld.elements } : q, c.x - far, c.y - far, c.z - far, c.x + far, c.y + far, c.z + far, take);   // (a blade, a drill's arm: where it is now, not where it was looked at last)
      const tool = typeof keloHeldTool !== 'undefined' && keloHeldTool.obj; if (tool && tool.parent) tool.traverseVisible(o => { if (o.isMesh) solidTriangles({ geo: o.geometry, m: o.matrixWorld.elements }, c.x - far, c.y - far, c.z - far, c.x + far, c.y + far, c.z + far, take); });   // (what he works with, a push stick before his face)
      if (!T.length) return rest();
      const yaw = keloGroup.rotation.y, S = Math.sin(yaw), Co = Math.cos(yaw); let fw = 0, bk = 0, lf = 0, rt = 0, up = 0, touch = false; const down = Math.asin(Math.max(-1, Math.min(1, -e[9] / Math.hypot(e[8], e[9], e[10]))));   // (how far he looks down)
      for (const q of K.list) {
        const x = e[0] * q[0] + e[4] * q[1] + e[8] * q[2], y = e[1] * q[0] + e[5] * q[1] + e[9] * q[2], z = e[2] * q[0] + e[6] * q[1] + e[10] * q[2], out = 1 + (q[5] ? 0.2 : 0.05) / q[3]; let best = out;
        for (const L of [cells[skinWay(x, y, z)], big]) for (const i of L) { // (the first face on the way out to the point)
          const ax = T[i], ay = T[i + 1], az = T[i + 2], ex = T[i + 3], ey = T[i + 4], ez = T[i + 5], gx = T[i + 6], gy = T[i + 7], gz = T[i + 8], hx = y * gz - z * gy, hy = z * gx - x * gz, hz = x * gy - y * gx, d = ex * hx + ey * hy + ez * hz; if (d < 1e-10 && d > -1e-10) continue;
          const u = -(ax * hx + ay * hy + az * hz) / d; if (u < 0 || u > 1) continue; const rx = -(ay * ez - az * ey), ry = -(az * ex - ax * ez), rz = -(ax * ey - ay * ex), w = (x * rx + y * ry + z * rz) / d; if (w < 0 || u + w > 1) continue; const s = (gx * rx + gy * ry + gz * rz) / d; if (s > 0 && s < best) best = s;
        }
        if (best >= out) continue; if (q[5]) { A.fold = now + 1500; continue; } touch = true;   // (horns, a hat: folded before they are there)
        const deep = 1 - best + 0.03 / q[3]; if (deep <= 0.005) continue;
        const on = x * S + z * Co, a = -on * deep, b = -(x * Co - z * S) * deep; if (y > 0.25 && on > 0.05 && down > 0.05) { up = Math.max(up, Math.min(deep * on / y, down)); if (down > 0.12 && deep * q[3] < 0.1) continue; }   // (his forehead, his antenna: he looks down less)
        if (K.snout && on > 0.15 && y < 0.12 && skinSits.lift < SKIN_LIFT_MAX - 0.02) { up = Math.max(up, deep * q[3] / on); if (deep * q[3] < 0.1) continue; } if (a > fw) fw = a; if (a < bk) bk = a; if (b > lf) lf = b; if (b < rt) rt = b;
      }
      A.near = touch; if (!touch) return rest(); if (up) A.lift = Math.min(SKIN_LIFT_MAX, skinSits.lift + up * 0.7 + 0.03); let a = fw - bk > 0.004 ? fw + bk : 0, b = lf - rt > 0.004 ? lf + rt : 0; if (!a && !b) return A;
      // first a step: what is still to go of the last one counts; what is over the longest step he leans
      const trip = skinStands(); if (trip) { const P = trip.pos, F = A.from; let x = P.x - F.x + a * S + b * Co, z = P.z - F.z + a * Co - b * S; const l = Math.hypot(x, z); if (l > SKIN_STEP_MAX) { x *= SKIN_STEP_MAX / l; z *= SKIN_STEP_MAX / l; } A.x = x; A.z = z; const dx = F.x + x - P.x, dz = F.z + z - P.z; a -= dx * S + dz * Co; b -= dx * Co - dz * S; }
      let l = skinSits.ahead + (Math.abs(a) > 0.004 ? a / SKIN_HEAD_UP : 0), q = skinSits.aside + (Math.abs(b) > 0.004 ? b / SKIN_HEAD_UP : 0); const w = Math.max(1, Math.hypot(l, q) / (SKIN_LEAN_MAX + Math.min(0.3, Math.max(0, keloBody.rotation.x + skinSits.ahead * -1 - 0.4) * 0.8)));   // (bent low over a stack, a rack: he bends less)
      A.ahead = l / w; A.aside = q / w; if (w > 1.01 || Math.hypot(a, b) > 0.08) A.size = K.plain ? 1 : Math.max(0.8, skinSits.size - 0.08); return A;
    }
const skinSits = { ahead: 0, aside: 0, turn: 1, size: 1, lift: 0 }, SKIN_SITS_UP = [0, 0, 1, 1];
// A material he no longer wears is thrown away, and with the last of a kind its shader. While the first picture is being made ready that stood still for a second and
// more (the graphics side finishes everything asked of it first): till then it is kept, and goes some seconds after the picture is up, one a frame
const skinOld = [];
function skinLetGo(m) { if (typeof shaderWarmFirst !== 'undefined' && shaderWarmFirst.hold) skinOld.push(m); else m.dispose(); }
function skinLetGoFrame() { if (skinOld.length && !shaderWarmFirst.hold) { const now = performance.now(); if (!skinOld.at) skinOld.at = now + 8000; else if (now > skinOld.at) skinOld.shift().dispose(); } }
// At the end of the frame, his pose finished (js/animations.js finishKeloPose): how near his head came to anything
function skinLook(dt = 1 / 60) { skinLetGoFrame(); if (keloSkinRig && keloSkinBuilt && skinLies(keloSkinRig)) skinBedLook(keloSkinDef(keloSkinBuilt.skin), keloSkinRig, dt); if (state.riding || !keloSkinRig || !keloSkinBuilt || performance.now() - skinAway.at < (skinAway.near ? 70 : 120)) return; keloHead.updateWorldMatrix(true, false); skinStandAway(keloSkinDef(keloSkinBuilt.skin), keloSkinRig); }
function skinSeatFor(C = state.riding && typeof keloCabRiding === 'function' ? keloCabRiding() : null) { const f = C ? C.model.userData.glbModel : skinSeatLA(); return f && keloSkinBuilt && SKIN_SEAT[f] && SKIN_SEAT[f][keloSkinBuilt.skin] || SKIN_SITS_UP; }
// He bows through a cab's door as a person does (js/kelo-cab.js KELO_BOW): ahead and aside from the hips, his head nodding with it; his hands and feet stay where they hold and stand
const skinBowed = { ahead: 0, aside: 0, nod: 0, look: 0, to: [0, 0, 0, 0, 0] };
function skinBow(C, off, dt) {
      const B = skinBowed, T = B.to; T[0] = T[1] = T[2] = T[4] = 0; if (typeof keloCabBowAt === 'function') { if (C) keloCabBowAt(C, 'in', C.climbU === undefined ? 1 : C.climbU, T); else if (off) keloCabBowAt(keloCabOf(off), 'out', keloCab.out.u, T); }
      // (sitting down, the wheel swings back over to him: with the biggest heads he leans back while it comes past, js/kelo-cab.js KELO_CAB_FOLD)
      { const F = C || (off && keloCabOf(off)), f = F && F.fold, L = f && f.lean && f.lean[keloSkinBuilt && keloSkinBuilt.skin], w = f && f.k || 0; if (L) T[0] -= L * Math.min(1, 1.6 * Math.sin(Math.PI * w)); }
      const u = C ? C.climbU : off ? keloCab.out.u : 0, k = 1 - Math.exp(-(u > 0.005 && u < 0.97 ? 18 : 5) * dt); B.ahead += (T[0] - B.ahead) * k; B.aside += (T[1] - B.aside) * k; B.nod += (T[2] - B.nod) * k; B.look += (T[4] - B.look) * k; if (Math.abs(B.ahead) + Math.abs(B.aside) + Math.abs(B.nod) + Math.abs(B.look) < 1e-4) { B.ahead = B.aside = B.nod = B.look = 0; return; }
      keloBody.rotation.x += B.ahead; keloBody.rotation.z -= B.aside; keloHead.rotation.x += B.nod - B.ahead; keloHead.rotation.y += B.look; keloHead.rotation.z += B.aside;
    }
// (a big head on its way through a door, u 0 on the ground to 1 on the seat: as big as it is in that seat, the three biggest a little less till he sits)
const skinClimb = { size: 1 };
function skinClimbSize(C, u) { const seat = skinSeatFor(C)[3] || 1; skinClimb.size = seat; if (typeof keloCabBig === 'function' && keloCabBig() && C && KELO_BOW[C.drawn] && u < 0.93) skinClimb.size = Math.max(0.8, seat * KELO_BOW_SIZE); }
// Every frame before his hands are put on the wheel (js/kelo-ik.js keloApplyReach): his hips, hands and feet stay where they are, his eyes on the road
function skinSit(dt) {
      const C = state.riding && typeof keloCabRiding === 'function' ? keloCabRiding() : null, off = !C && typeof keloCab !== 'undefined' && keloCab.out && skinCabMesh(); const la = !state.riding && skinSeatLA(); let to = la ? skinSeatFor(null) : SKIN_SITS_UP; if (C && (C.climbU === undefined || C.climbU > 0.75)) to = skinSeatFor(C); else if (off && keloCab.out.u < 0.2) to = skinSeatFor(keloCabOf(off));   // (out of the seat as he sat in it)
      else if (C || off) to = SKIN_SITS_UP; if (C || off) skinClimbSize(C || keloCabOf(off), C ? C.climbU : 1 - keloCab.out.u);
      if ((C || off) && skinClimb.size < 1) to = [to[0], to[1], to[2], skinClimb.size, to[4]]; else if (keloSkinRig && keloSkinBuilt && !state.riding && !la) { const A = skinAway; skinStepBack(dt); if (A.ahead || A.aside || A.lift || A.size < 1) to = [A.ahead, A.aside, 1, A.size, A.lift]; }
      const S = skinSits, k = 1 - Math.exp(-(C || off ? 4 : la ? 9 : 14) * dt), go = (n, v) => { S[n] += (v - S[n]) * k; if (Math.abs(S[n] - v) < 1e-4) S[n] = v; }; go('ahead', to[0]); go('aside', to[1]); go('turn', to[2]); go('size', to[3] || 1); go('lift', to[4] || 0); if (S.lift) keloHead.rotation.x -= S.lift;
      if (!C && !la) keloBody.rotation.x += skinBedTilt();   // (in his bed: skinBedLook)
      if (S.turn < 1) keloHead.rotation.y *= S.turn;
      if (S.ahead) { keloBody.rotation.x += S.ahead; keloHead.rotation.x -= S.ahead; } if (S.aside) { keloBody.rotation.z -= S.aside; keloHead.rotation.z += S.aside; }
      skinBow(C, off, dt);
      const U = keloHead.userData; if (S.size < 1 || U.size) { const s = keloHead.scale, k = S.size / (U.size || 1); s.x *= k; s.y *= k; s.z *= k; if (U.tall) U.tall *= k; U.size = S.size < 1 ? S.size : 0; }   // (kept with his head, which stays as he changes his skin)
    }
// The machine whose cab he is in, from the moment he gets on until he is down beside it again (BUG-573: `riding` ends as he gets up from the seat, and his hat, horns
// and aerial stood up again under the roof)
const skinCabLeft = { id: null, at: -1e9 };
function skinCabMesh() {
      if (typeof vehicleMeshes === 'undefined') return null; const now = performance.now(); if (state.riding) { skinCabLeft.id = state.riding; skinCabLeft.at = now; return vehicleMeshes[state.riding] || null; }
      if (!skinCabLeft.id) return null; if (typeof keloCab !== 'undefined' && keloCab.out) skinCabLeft.at = now; else if (now - skinCabLeft.at > 500) { skinCabLeft.id = null; return null; } return vehicleMeshes[skinCabLeft.id] || null;
    }
// Under the roof of a cab: how far it is over his head's joint (the vehicle's own model, looked at once), 9 with none
function skinInHired() { const m = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.into; return m && m.userData && m.userData.kuber && typeof LA_KUBER !== 'undefined' ? m : null; }   // (the hired car in Los Angeles, js/lalife.js: from the step in to the step out)
function skinSeatLA() { return skinInHired() ? 'kuber' : typeof laTrip !== 'undefined' && laTrip && laTrip.seat && typeof indoorTrip !== 'undefined' && indoorTrip.into ? 'train' : null; }
function skinRoofOver() {
      const hired = skinInHired(), m = hired || skinCabMesh(), C = m && !hired && typeof keloCabOf === 'function' && keloCabOf(m); if (!hired && (!C || C.basket || !C.hp)) return 9;
      const now = performance.now(); if (m.userData.skinRoof === undefined || m.userData.skinRoof === 9 && now > m.userData.skinRoofAt) {   // (none: looked for again in a while, its model can still be on its way)
        m.userData.skinRoofAt = now + 2000;
        m.updateMatrixWorld(true); const K = hired && LA_KUBER.seat, neck = KELO_NECK_Y + 0.1, at = K ? m.localToWorld(new THREE.Vector3(K.x - neck * Math.sin(LA_KUBER.recline), K.top + KELO_THIGH_R + neck * Math.cos(LA_KUBER.recline), K.z)) : C.wrap.localToWorld(keloCabSeatRoot(C, new THREE.Vector3())); if (!K) at.y += KELO_HIP_Y + neck;   // (in the hired car he lies back)
        const own = o => { for (let p = o; p; p = p.parent) if (!p.visible || p === keloGroup) return false; return true; }, hit = new THREE.Raycaster(at, new THREE.Vector3(0, 1, 0), 0, 2).intersectObject(m, true).find(h => own(h.object)); m.userData.skinRoof = hit ? hit.distance + 0.1 : 9;
      }
      return m.userData.skinRoof;
    }
// What stands up from his head lies down there as under a hat, and what is still too high then is not there until he gets out
function skinUnderRoof(skin, R, dt = 1 / 60) {
      const h = skinRoofOver(), low = h < 1.4,  L = SKIN_UNDER_HOOD[skin.id] || [], tall = (R.head.userData.tall || R.head.scale.y) * (skinSeatFor()[3] || 1) / (R.head.userData.size || 1);   // (as high as his head is in this seat)
      if (low) skinAway.fold = performance.now() + 2500;   // (and down the steps again)
      if (low && !R.roofed && R.hat > 0.95) {
        R.roofed = []; R.stays = []; const inv = R.head.updateWorldMatrix(true, true) || new THREE.Matrix4().copy(R.head.matrixWorld).invert(), M = new THREE.Matrix4(), b = new THREE.Box3(); if (R.antenna && R.S.antenna !== false) R.roofed.push(R.antenna);
        for (const n of L) { const P = R.parts && R.parts[n]; if (!P || !P.visible || skin.closes && skin.closes.includes(n)) continue; const solid = skinFoldOf(skin.id, R, P), own = solid && skinStand(P); let top = 0; P.updateWorldMatrix(true, true); P.traverse(o => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); top = Math.max(top, b.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)).max.y); }); if (own) { skinPlace(P, own); P.updateWorldMatrix(true, true); } if (top * tall > h - (solid ? 0.24 : 0.09)) R.roofed.push(P); else if (solid) R.stays.push(P); }   // (not at the very edge: the Dragon's horns in the helicopter, 0.98 under 1.01, were in one time and out the next)
        const drawn = R.roofed.filter(o => o.visible); R.roofed.forEach(o => { o.visible = false; });   // (measured without them; they go in half a second, skinRoofGo)
        // what is left of a tall head: how far it is still too high (effects and what he put on left out)
        let top = 0; const fx = new Set((skin.effects || []).concat(skin.closes || []).map(n => R.parts && R.parts[n])), own = o => { for (let p = o; p && p !== R.head; p = p.parent) if (!p.visible || fx.has(p) || p.name === 'weldHood' || typeof laDressed !== 'undefined' && p === laDressed.group) return false; return true; };
        R.head.traverse(o => { if (!o.isMesh || !own(o)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); top = Math.max(top, b.copy(o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)).max.y); });
        R.over = Math.max(0, top * tall - (h - 0.03)); R.topY = top || 1; drawn.forEach(o => { o.visible = true; });
      } else if (!low && R.roofed) R.roofed = null;
      const to = R.roofed ? R.over : R.low > 0.4 ? skin.tall || 0 : 0;   // (on foot under a low beam: only a head that is itself higher than Classic's)
      const H = R.head, U = H.userData; if (to || U.duck) { // his neck sinks into his collar, at most 6 cm, and the rest is off the height of his head, 15 % at most (only the Lightning Bot, in the lowest cab) (kept with his head, which stays as he changes his skin)
        if (U.neckY === undefined) { U.neckY = H.position.y; U.tall = H.scale.y; U.duck = 0; }
        U.duck += (to - U.duck) * Math.min(1, dt * 6); if (!to && U.duck < 1e-3) U.duck = 0;
        const sink = Math.min(0.1, U.duck); H.position.y = U.neckY - sink; H.scale.y = U.tall * (1 - Math.min(0.15, (U.duck - sink) / (R.topY || 1)));
      }
      return low;
    }
// What is too high for the cab goes before he is through the door, and comes back once he is down beside it: half a second each way, never from one picture to the next (BUG-573).
// What is solid keeps its size: horns, ears, antlers and plumes lie back against his head, aerials and signs slide down into it, hats are pushed down on it. Only flame, light and cloud
// grow small. [how far it lies back (radians), how far it slides down (units), how high it is still when pushed down, how far forward and how far in to the middle it goes with that (units)]
const SKIN_FOLDS = {
  antenna: [0, 0.25, 1], explorer: { aerialL: [0, 0.4, 1, 0, 0.06], aerialR: [0, 0.4, 1, 0, 0.06] }, twirl: { hornL: [0, 0.24, 1, 0, 0.16], hornR: [0, 0.24, 1, 0, 0.16] }, kitbot: { earL: [1.1, 0, 1], earR: [1.1, 0, 1] },
  spark: { coilL: [0, 0.44, 1, 0, 0.06], coilR: [0, 0.44, 1, 0, 0.06], sign: [0, 0.3, 1] }, ember: { horns: [1.5, 0.05, 1, 0.22] }, aegis: { plume: [1.4, 0.05, 1, 0.2] }, nebula: { pole: [0, 0.12, 1] },
  clockwork: { hat: [0, 0, 0.16, -0.06] }, okanagan_pine: { hat: [0, 0, 0.36] }, hollywood_noir: { hat: [0, 0, 0.4] }, nebula_violet: { hat: [0, 0, 0.26] }, autumn_maple: { crest: [1.5, 0.05, 0.7, 0.35] },
  glacial_frost: { crown: [0, 0.26, 1] }, sunset_studio: { reels: [0, 0.4, 1], reel0: null, reel1: null }, kuber_vip: { sign: [0, 0.22, 1] }, aurora_borealis: { antlers: [1.9, 0.1, 1, 0.45], crown: [0, 0.3, 1] }
};
const _skF = { x: null, q: null }, SKIN_STAYS = [0, 0, 1], skinPlaceOf = o => ({ s: o.scale.clone(), p: o.position.clone(), q: o.quaternion.clone() }), skinPlace = (o, w) => { o.scale.copy(w.s); o.position.copy(w.p); o.quaternion.copy(w.q); };
const skinSame = (o, w) => w && o.scale.distanceToSquared(w.s) < 1e-12 && o.position.distanceToSquared(w.p) < 1e-12 && Math.abs(o.quaternion.dot(w.q)) > 1 - 1e-12;
function skinFoldOf(id, R, o) { if (o === R.antenna) return SKIN_FOLDS.antenna; const F = SKIN_FOLDS[id]; if (F) for (const n in F) if (R.parts && R.parts[n] === o) return F[n]; return undefined; }
// (as it stands in the open, whole: what a skin does with it by itself under a hood or a beam, lying small, is not for a cab.) Gives back how it was
function skinStand(o) { const was = skinPlaceOf(o); o.scale.set(1, 1, 1); o.quaternion.identity(); if (o.userData.home) o.position.copy(o.userData.home); return was; }
// (after the skin's own moves; a place nobody else has set since is put back first)
function skinRoofBack(R) { if (R.small) for (const q of R.small) if (skinSame(q.o, q.set)) skinPlace(q.o, q.was); }
function skinRoofGo(R, dt, id = keloSkinBuilt && keloSkinBuilt.skin) {
      if (R.roofed) for (const L of [R.roofed, R.stays || []]) for (const o of L) if (!(R.small || (R.small = [])).some(q => q.o === o)) { const how = skinFoldOf(id, R, o); R.small.push({ o, k: 1, how: how && L === R.stays ? SKIN_STAYS : how, still: how === null, ant: o === R.antenna, was: skinPlaceOf(o), set: null }); }
      if (!R.small) return; const X = _skF.x || (_skF.x = new THREE.Vector3(1, 0, 0)), T = _skF.q || (_skF.q = new THREE.Quaternion());
      for (const q of R.small) { const o = q.o, down = Boolean(R.roofed && (R.roofed.includes(o) || R.stays && R.stays.includes(o))); q.k = Math.max(0, Math.min(1, q.k + (down ? -dt : dt) / 0.5)); if (q.still) continue;   // (still: it goes with what it sits on)
        const k = smoothstep(q.k), H = q.how; q.was.s.copy(o.scale); q.was.p.copy(o.position); q.was.q.copy(o.quaternion);
        if (H) { if (q.ant) { const h = o.userData.stands || (o.userData.stands = q.was.p.clone()); o.position.copy(h); q.was.p.copy(h); }   // (it sways as he moves: counted on from where it was, it sank a little further every frame)
          else { const own = smoothstep((q.k - 0.8) / 0.2); skinStand(o); o.scale.lerp(q.was.s, own); o.position.lerp(q.was.p, own); o.quaternion.slerp(q.was.q, own); }
          if (H[0]) o.quaternion.premultiply(T.setFromAxisAngle(X, -H[0] * (1 - k))); o.position.y -= H[1] * (1 - k); if (H[3]) o.position.z += H[3] * (1 - k); if (H[4]) o.position.x -= Math.sign(o.position.x) * H[4] * (1 - k); o.scale.y *= 1 - (1 - H[2]) * (1 - k); }
        else { if (!R.hooded) o.visible = k > 0.004; o.scale.multiplyScalar(Math.max(0.004, k)); }
        if (!q.set) q.set = skinPlaceOf(o); else { q.set.s.copy(o.scale); q.set.p.copy(o.position); q.set.q.copy(o.quaternion); } }
      if (R.small.every(q => q.k >= 1)) R.small = null;
    }
// On his back in a bed: what stands up from his head lies down as in a low cab, and he lies as far down the bed as the rest of his head needs to the headboard (js/kelo-clips.js keloBedPose)
function skinLies(R) { return R.group === keloGroup && !state.riding && Math.abs(keloGroup.rotation.x) > 0.5; }
// The parts of the skin he wears that are no body: fire in his breath, smoke, snowflakes round him
function skinEffectParts() { const R = keloSkinRig, id = keloSkinBuilt && keloSkinBuilt.skin, s = R && R.parts && KELO_SKINS.find(k => k.id === id); return new Set(s ? (s.effects || []).map(n => R.parts[n]).filter(Boolean) : []); }
function skinBedDown() { return keloSkinRig && keloSkinRig.bedDown || 0; }
// (and the back of a big head is held up: he lies with his chest a little raised, as on a high pillow, so far that his head is no deeper in the bedding than it gives, js/softrest.js)
function skinBedTilt() { const T = keloSkinRig && keloSkinRig.bedTilt; if (!T) return 0; const k = Math.min(1, Math.max(0, (-keloGroup.rotation.x - 0.9) / 0.6)); return T * k * k * (3 - 2 * k); }
const SKIN_BED_TILT = 0.34, SKIN_BED_GIVES = 0.17;
// how high the bedding is there, from the mattress's top over the pillow (its edges round), before he lies on it
function skinBedTop(B, x, z) { const k = Math.min(1, Math.max(0, (0.62 - Math.abs(x - B.x)) / 0.12)) * Math.min(1, Math.max(0, (0.24 - Math.abs(z - B.head - 0.29)) / 0.1)); return Math.abs(x - B.x) > 0.87 ? -9 : B.floor + 0.63 + 0.19 * k; }
function skinBedLook(skin, R, dt) {   // looked at three times a second while he lies there; he slides, never jumps
      const now = performance.now(), B = typeof HOUSE !== 'undefined' && HOUSE.bedLie; if (B && now - (R.bedAt || 0) > 300) { R.bedAt = now; R.group.updateMatrixWorld(true); const fx = new Set((skin.effects || []).map(n => R.parts && R.parts[n])), inv = _skB.m.copy(R.head.matrixWorld).invert(), M = _skB.M, p = _skB.p, hy = B.y, hz = B.hipZ + (R.bedDown || 0), flat = _skB.f.copy(R.group.matrixWorld).invert(); let top = 0, tilt = -9;   // (flat: as he will lie, looked at while he still goes down)
        const see = o => { if (!o.visible || fx.has(o) || o.name === 'weldHood') return; if (o.isMesh && o.material.depthWrite !== false) { const A = o.geometry.attributes.position; M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0, st = 1 + (A.count >> 11); i < A.count; i += st) { top = Math.max(top, p.fromBufferAttribute(A, i).applyMatrix4(M).y); p.applyMatrix4(R.head.matrixWorld).applyMatrix4(flat); const far = p.y - KELO_LEG_Y, need = skinBedTop(B, B.x + p.x, hz - far) - SKIN_BED_GIVES + (skin.bedUp || 0) - hy - p.z; if (far > 0.4) tilt = Math.max(tilt, need / far); } } o.children.forEach(see); }; see(R.head);
        const to = Math.max(0, Math.min(SKIN_BED_TILT, skinBedTilt() + tilt)); if ((to > (R.tiltTo || 0) + 0.01 || to < (R.tiltTo || 0) - 0.06)) R.tiltTo = to;   // (he does not rock)
        R.bedTo = Math.max(0, Math.min(SKIN_BED_DOWN, KELO_HIP_Y - KELO_LEG_Y + KELO_NECK_Y + top * R.head.scale.y + 0.05 - (B.hipZ - B.head))); }
      const d = (R.bedTo || 0) - (R.bedDown || 0); R.bedDown = (R.bedDown || 0) + d * (1 - Math.exp(-dt * 3)); R.bedTilt = (R.bedTilt || 0) + ((R.tiltTo || 0) - (R.bedTilt || 0)) * (1 - Math.exp(-dt * 6));
    }
const SKIN_BED_DOWN = 0.3;   // (as far as his feet have room to the footboard)
// What he has on his back (wings, a cape, a rear wing, a tail) is pressed flat between him and what he leans against: a chair's back, a mattress. Each part keeps its joint where it is
// and gets as thin behind it as the room measured there, no more; on his feet again it is as it was
const skinBack = { at: 0, room: 9, lies: false };
function skinBackRoom() {   // from his chest straight back to the first face, over the width of his back (his own space, units)
      const B = skinBack, now = performance.now(); if (now - B.at < 200) return B.room; B.at = now; B.lies = false; B.room = 9;
      if (skinLies(keloSkinRig)) { B.lies = true; return B.room = Math.max(0.16, SKIN_BACK.lies - 0.95 * skinBedTilt()); } if (typeof solidNear !== 'function') return 9;
      const c = _skB.c.set(0, 0.5, 0).applyMatrix4(keloBody.matrixWorld), e = keloBody.matrixWorld.elements, far = 1.1, own = solidOwn(), inv = _skB.m.copy(keloBody.matrixWorld).invert().elements, v = _skB.v;
      const see = t => {   // (each side of a face cut at five heights of his back: near enough for a flat backrest)
        for (let i = 0; i < 9; i += 3) { const x = t[i], y = t[i + 1], z = t[i + 2]; v[i] = inv[0] * x + inv[4] * y + inv[8] * z + inv[12]; v[i + 1] = inv[1] * x + inv[5] * y + inv[9] * z + inv[13]; v[i + 2] = inv[2] * x + inv[6] * y + inv[10] * z + inv[14]; }
        for (const [px, py] of SKIN_BACK.rays) {   // (where the line straight back through px, py goes through it)
          const ax = v[0] - px, ay = v[1] - py, bx = v[3] - px, by = v[4] - py, dx = v[6] - px, dy = v[7] - py, a = bx * dy - by * dx, b = dx * ay - dy * ax, g = ax * by - ay * bx, sum = a + b + g;
          if (Math.abs(sum) < 1e-9 || Math.min(a, b, g) * Math.sign(sum) < 0) continue; const z = (a * v[2] + b * v[5] + g * v[8]) / sum; if (z < -0.12 && -z < B.room) B.room = -z;
        }
      };
      for (const q of solidNear(c.x - far, c.y - far, c.z - far, c.x + far, c.y + far, c.z + far, own)) if (!q.round) solidTriangles(q.i < 0 && q.o ? { geo: q.geo, m: q.o.matrixWorld.elements } : q, c.x - far, c.y - far, c.z - far, c.x + far, c.y + far, c.z + far, see);
      return B.room;
    }
const SKIN_BACK = { lies: 0.36, rays: [-0.3, -0.12, 0.12, 0.3].flatMap(x => [0.2, 0.4, 0.6, 0.8].map(y => [x, y])) }, _skB = { f: new THREE.Matrix4(), c: new THREE.Vector3(), m: new THREE.Matrix4(), M: new THREE.Matrix4(), p: new THREE.Vector3(), v: new Float64Array(9) };
function skinBackFit(skin, R, dt) {
      const on = R.parts && R.seat > 0.4 && (!state.riding) && !skinSeatLA(); if (!on && !R.pressed) return; const room = on ? skinBackRoom() : 9; if (!R.backs) {   // (made the first time he leans on something)
        if (room > 1) return; R.backs = []; for (const n in R.parts) { const P = R.parts[n], at = P && P.parent; if (!at || P.isMesh || at !== R.body && !(at.name === 'keloSkin' && at.parent === R.body && !at.userData.moving)) continue;
          const g = new THREE.Group(); g.name = 'keloSkin'; g.userData.keloSkin = skin.id; at.add(g); g.add(P); keloBuiltParts.add(g); R.backs.push({ P, g, k: 1, to: 1, off: 0, go: 0 }); } R.backAt = 0; }
      const now = performance.now(), look = now - (R.backAt || 0) > 200, h = 1 - Math.exp(-dt * 7); if (look) R.backAt = now; let still = true;
      for (const b of R.backs) {
        const z = b.P.position.z; if (look) { let deep = 0; if (room < 9) { const M = _skB.M, p = _skB.p, inv = _skB.m.copy(b.g.matrixWorld).invert();
            b.P.traverseVisible(o => { if (!o.isMesh) return; const A = o.geometry.attributes.position; M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0, st = 1 + (A.count >> 6); i < A.count; i += st) deep = Math.min(deep, p.fromBufferAttribute(A, i).applyMatrix4(M).z); }); }
          b.to = -deep > room - 0.02 && -deep > -z + 0.02 ? Math.max(0.06, Math.min(1, (room - 0.02 + z) / (z - deep))) : 1; b.go = b.to < 1 ? Math.max(0, -z - Math.max(0.2, room - 0.06)) : 0; }
        b.k += (b.to - b.k) * h; if (Math.abs(b.to - b.k) < 1e-3) b.k = b.to; if (b.k < 1 || b.off > 1e-3) still = false; else b.off = 0; b.off += (b.go - b.off) * h; b.g.scale.z = b.k; b.g.position.z = z * (1 - b.k) + b.off;
      }
      R.pressed = !still;
    }
// Every frame, for the skin he wears: what leans, what hangs, then the skin's own moving parts
function skinFrame(skin, R, dt = 1 / 60) {
      const live = R.group === keloGroup, near = (k, to) => { R[k] = R[k] === undefined ? to : R[k] + (to - R[k]) * (1 - Math.exp(-dt * 6)); };
      if (R.lLeg) { // (held for a moment after, so that they do not go open and shut as he shifts)
        let seat = typeof laSurfer !== 'undefined' && laSurfer.on && laSurfer.mode === 'sit' ? 1 : skinSeated(R); const now = performance.now(); if (seat > 0.6) R.satAt = now; else if (live && now - R.satAt < 1500) seat = 1; near('seat', seat); near('tight', live && (skinIndoors() || skinBeside() || skinArmFull()) ? 1 : seat); } const low = live ? Number(skinLowOver(skin)) : 0; const cab = live ? Number(skinUnderRoof(skin, R, dt)) : 0; if (live && skinLies(R)) R.lieAt = performance.now(); const lies = live && performance.now() - (R.lieAt || -1e9) < 2500 ? 1 : 0;   // (and till his head is well away from the pillow)
        near('cab', Math.max(cab, lies, live && skinSeatLA() ? 1 : 0)); near('hat', live ? Math.max(skinHeadwear(skin, R), cab, low, lies) : 0); near('low', Math.max(low, lies)); near('lies', lies); if (live) skinGloves(R);
      if (R.leans) for (const [g, arm, k] of R.leans) { g.quaternion.copy(R[arm].quaternion).invert(); if (k < 1) { const q = g.quaternion; q.set(q.x * k, q.y * k, q.z * k, q.w * k + (1 - k) * (q.w < 0 ? -1 : 1)).normalize(); } }
      if (R.cloths) for (const m of R.cloths) skinClothFrame(R, m, dt);
      if (live) skinRoofBack(R);
      if (skin.update) skin.update(R, dt);
      if (live) { skinRoofGo(R, dt); skinBackFit(skin, R, dt); skinSharpness(); if (typeof keloSkinFar === 'function') keloSkinFar(R); }
    }

// --- Cloth that hangs on him --------------------------------------------------------------------------
// A skirt, coat or cape: a grid (keloGrid: u across, v down) whose top row is sewn on. Every column hangs from there,
// keeps its length, and lies on his legs wherever they are: it folds over his knees when he sits and swings with his step.
// o: { gap, legs (radius added), swing, back: only pushed away behind him }
function skinCloth(mesh, o = {}) {
      mesh.userData.moving = 'cloth'; mesh.userData.cloth = o; mesh.frustumCulled = false;
      return mesh;
    }
const _skC = { seg: new Float32Array(42), at: [0, 0, 0], legs: new Float32Array(48), out: null, M: null, B: null, v: null };
// Keeping a cloth off his legs. Each frame first skinClothLegs: six stretches, thigh and shin of the left leg, the right one and the line between them (S: hip, knee,
// ankle), and for every column of the cloth which way is out of each: the side of him it hangs on, and up on a raised thigh. Then skinClothOff moves a point p of
// column i: it stays on its own side of a leg, also when the leg has gone right through since the last frame
function skinClothLegs(C, S, rT, rS, base, w) {
      const L = C.legs, sqrt = Math.sqrt; if (!C.out || C.out.length < w * 18) C.out = new Float32Array(w * 18); const O = C.out;
      for (let q = 0; q < 6; q++) {
        const s = (q >> 1) * 9 + (q & 1) * 3, k = q * 8, r = q & 1 ? rS : rT, ex = S[s + 3] - S[s], ey = S[s + 4] - S[s + 1], ez = S[s + 5] - S[s + 2], ee = ex * ex + ey * ey + ez * ez;
        L[k] = S[s]; L[k + 1] = S[s + 1]; L[k + 2] = S[s + 2]; L[k + 3] = ex; L[k + 4] = ey; L[k + 5] = ez; L[k + 6] = 1 / ee; L[k + 7] = r;
        const level = 1 - ey * ey / ee, up = 0.35 + 2.5 * level * level;
        for (let i = 0; i < w; i++) {
          const l = sqrt(base[i * 3] ** 2 + base[i * 3 + 2] ** 2) || 1, hx = base[i * 3] / l, hz = base[i * 3 + 2] / l, t = (hx * ex + up * ey + hz * ez) / ee, x = hx - t * ex, y = up - t * ey, z = hz - t * ez, n = sqrt(x * x + y * y + z * z), o = (i * 6 + q) * 3, f = n > 0.1 ? 1 / n : 0;
          O[o] = x * f; O[o + 1] = y * f; O[o + 2] = z * f;
        }
      }
    }
function skinClothOff(L, O, i, hx, hz, p) {
      let x = p[0], y = p[1], z = p[2];
      for (let q = 0; q < 6; q++) {
        const k = q * 8, ex = L[k + 3], ey = L[k + 4], ez = L[k + 5], r = L[k + 7]; let nx = x - L[k], ny = y - L[k + 1], nz = z - L[k + 2];
        const along = (nx * ex + ny * ey + nz * ez) * L[k + 6], t = along < 0 ? 0 : along > 1 ? 1 : along; nx -= ex * t; ny -= ey * t; nz -= ez * t;
        const o = (i * 6 + q) * 3, ox = O[o], oy = O[o + 1], oz = O[o + 2], dd = nx * nx + ny * ny + nz * nz;
        if (along > 0 && (along < 1 || !(q & 1) && along < 1.25) && (ox || oy || oz)) { // beside it, or by the bend of the knee
          const out = nx * ox + ny * oy + nz * oz, side = r * r - dd + out * out; if (side > 0) { const need = Math.sqrt(side) - out; if (need > 0) { x += ox * need; y += oy * need; z += oz * need; } } continue;
        }
        if (dd >= r * r) continue;
        let d = Math.sqrt(dd); const cx = x - nx, cy = y - ny, cz = z - nz;
        if (d < 1e-5 || nx * hx + nz * hz < 0 && ny <= 0) { const l = Math.sqrt(hx * hx + hz * hz) || 1; nx = hx / l; ny = 0.2; nz = hz / l; d = 1.0198; }   // (not through to the other side)
        d = r / d; x = cx + nx * d; y = cy + ny * d; z = cz + nz * d;
      }
      p[0] = x; p[1] = y; p[2] = z;
    }
function skinClothFrame(R, mesh, dt = 1 / 60) {
      const C = _skC, q3 = C.at, o = mesh.userData.cloth, G = mesh.geometry, P = G.attributes.position, Nn = G.attributes.normal, nu = o.nu, nv = o.nv, w = nu + 1;
      if (!C.M) { C.M = new THREE.Matrix4(); C.L = new THREE.Matrix4(); C.B = new THREE.Matrix4(); C.v = new THREE.Vector3(); }
      if (o.geo !== G) { o.geo = G; o.base = P.array.slice(); o.at = 0; o.sum = NaN; }
      // his legs in his body's own space: hip, knee, ankle of the left, the right and the line between them
      const S = C.seg, sides = [[R.lLeg, R.lKnee, R.lFoot], [R.rLeg, R.rKnee, R.rFoot]];
      C.B.compose(R.body.position, R.body.quaternion, R.body.scale).invert();   // (worked out here, not by his joints' updateMatrix: that is before his feet are set down, and js/matrixfast.js would take it for where they stand)
      let sum = 0;
      for (let k = 0; k < 2; k++) {
        C.M.copy(C.B); for (let j = 0; j < 3; j++) { const b = sides[k][j]; C.M.multiply(C.L.compose(b.position, b.quaternion, b.scale)); const e = C.M.elements, i = k * 9 + j * 3; S[i] = e[12]; S[i + 1] = e[13]; S[i + 2] = e[14]; sum += e[12] * 3.1 + e[13] * 7.7 + e[14] * 5.3; }
      }
      const now = performance.now(), blend = now - o.at < 100 && o.at ? 1 - Math.exp(-dt * 16) : 1; o.at = now;
      sum += R.seat || 0; const still = Math.abs(sum - o.sum) < 1e-4; if (still && (o.calm = (o.calm || 0) + 1) > 40) return; if (!still) o.calm = 0;
      o.sum = sum;
      for (let i = 0; i < 9; i++) S[18 + i] = (S[i] + S[9 + i]) / 2;
      const g = o.gap === undefined ? 0.02 : o.gap, L = R.S.leg, rT = Math.max(L.thigh[0], L.hip) + g, rS = Math.max(L.shin[0], L.shin[1], L.knee) + g + (o.legs || 0);
      const step = Math.min(1, Math.abs(R.lLeg.rotation.x - R.rLeg.rotation.x)), swing = (o.swing === undefined ? 0.12 : o.swing) * step, base = o.base, A = P.array, floor = Math.min(S[7], S[16]) - R.ankleY + 0.02;
      const legs = C.legs; skinClothLegs(C, S, rT, rS, base.subarray(w * 3), w);   // (the side a column hangs on, by its first row below the waist)
      // on a seat what hangs behind him lies down on it, it does not go through it (his feet stand well before his hips: crouched, he has no seat under him)
      const ahead = Math.min(S[8] - S[2], S[17] - S[11]), down = keloSmooth(0.3, 0.9, R.seat || 0) * keloSmooth(0.15, 0.35, ahead), bench = Math.min(S[1], S[10]) - L.hip - 0.02, under = i => (down && base[i * 3 + 2] < 0 ? floor + Math.max(0, bench - floor) * down : floor);
      const row = o.row || (o.row = new Float32Array(w * 3)), tie = (i, k) => { // no further from its neighbour than the cloth is wide there
        const a = i * 3, b = k * 3, c = (o.j * w + i) * 3, d = (o.j * w + k) * 3, far = 1.12 * Math.hypot(base[c] - base[d], base[c + 1] - base[d + 1], base[c + 2] - base[d + 2]), x = row[a] - row[b], y = row[a + 1] - row[b + 1], z = row[a + 2] - row[b + 2], l = Math.hypot(x, y, z);
        if (l > far) { const q = far / l; row[a] = row[b] + x * q; row[a + 1] = row[b + 1] + y * q; row[a + 2] = row[b + 2] + z * q; }
      };
      for (let i = 0; i < w * 3; i++) A[i] = base[i];
      for (let j = 1; j <= nv; j++) {
        for (let i = 0; i <= nu; i++) {
          const pi = ((j - 1) * w + i) * 3, px = A[pi], py = A[pi + 1], pz = A[pi + 2];
          const a = (j * w + i) * 3, b = a - w * 3; let dx = base[a] - base[b], dy = base[a + 1] - base[b + 1], dz = base[a + 2] - base[b + 2] - swing * j / nv * 0.12; const len = Math.hypot(base[a] - base[b], base[a + 1] - base[b + 1], base[a + 2] - base[b + 2]);
          let x = px + dx, y = py + dy, z = pz + dz;
          for (let it = 0; it < 3; it++) {
            q3[0] = x; q3[1] = y; q3[2] = z; skinClothOff(legs, C.out, i, base[a], base[a + 2], q3); x = q3[0]; y = q3[1]; z = q3[2];
            const ux = x - px, uy = y - py, uz = z - pz, ul = Math.hypot(ux, uy, uz) || 1; x = px + ux / ul * len; y = py + uy / ul * len; z = pz + uz / ul * len;
          }
          const low = under(i); if (y < low) y = low;
          row[i * 3] = x; row[i * 3 + 1] = y; row[i * 3 + 2] = z;
        }
        // the columns hold each other: smoothed along the row, then the edges are kept by the middle
        const mid = nu >> 1, end = nu * 3; o.j = j;
        for (let k = 0; k < 3; k++) {
          let was = row[o.closed ? end - 3 + k : k];
          for (let i = 0; i < nu; i++) { const at = i * 3 + k, me = row[at]; if (i || o.closed) row[at] = me * 0.5 + (was + row[at + 3]) * 0.25; was = me; }
          if (o.closed) row[end + k] = row[k];
        }
        for (let i = 0; i <= nu; i++) { const at = i * 3; q3[0] = row[at]; q3[1] = row[at + 1]; q3[2] = row[at + 2]; skinClothOff(legs, C.out, i, base[(j * w + i) * 3], base[(j * w + i) * 3 + 2], q3); row[at] = q3[0]; row[at + 1] = Math.max(q3[1], under(i)); row[at + 2] = q3[2]; }   // (smoothing drew some of them back in)
        if (!o.closed) { for (let i = mid + 1; i <= nu; i++) tie(i, i - 1); for (let i = mid - 1; i >= 0; i--) tie(i, i + 1); }
        for (let i = 0; i < w * 3; i++) { const a = j * w * 3 + i; A[a] += (row[i] - A[a]) * blend; }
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
    blurb: 'A round teal robot with cream panels and headphone ears.',
    palette: {}, shape: null, model: true, badge: { chest: [0.115, 0.5, 0.166, 0.5], back: [0, 0.32, -0.309] }, view: { yaw: 0.35, elev: 0.08 }
  },
  {
    id: 'explorer', name: 'Astronaut', priceCents: 99, currency: 'USD', rarity: 'standard',
    blurb: 'A white space suit with a huge round helmet, two aerials and big boots.',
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
    shape: { ...KELO_SHAPE_CLASSIC, ears: 'none', antenna: false, cheeks: false,
      head: { kind: 'lathe', profile: [[0, -0.045], [0.17, -0.04], [0.275, 0.025], [0.343, 0.13], [0.373, 0.25], [0.38, 0.35], [0.365, 0.455], [0.32, 0.545], [0.243, 0.61], [0.13, 0.65], [0, 0.66]], sx: 1.06, sz: 1.0 },
      eyes: { y: 0.19, phi: 0.29, r: 0.056, mouthDy: 0.095, lift: 0.024 },
      torso: { kind: 'lathe', profile: [[0, 0.06], [0.17, 0.07], [0.225, 0.14], [0.25, 0.25], [0.255, 0.36], [0.24, 0.46], [0.19, 0.55], [0.1, 0.62], [0, 0.64]], sx: 1.06, sz: 0.88 },
      arm: { kind: 'capsule', shoulder: 0.084, upper: [0.072, 0.066], elbow: 0.06, fore: [0.103, 0.09] },
      leg: { kind: 'capsule', hip: 0.09, thigh: [0.09, 0.08], knee: 0.08, shin: [0.119, 0.1] },
      boot: { kind: 'box', w: 0.135, h: 0.125, l: 0.215, toe: 0.05, sole: 0.03 } },
    model: true, hood: [1.3, 1.12, 1.3], under: ['dress'],
    stuff() { return { glow: skinGlow(0x5ff0ff, 1), gold: new THREE.MeshPhysicalMaterial({ color: 0xffc04a, metalness: 0.8, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x4a2c00, emissiveIntensity: 0.6 }) }; },
    // the aerials whip with his step and lie back under a hood
    update(R) { const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return; for (const [k, s] of [['L', -1], ['R', 1]]) { P['aerial' + k].rotation.set(-1.35 * R.hat + 0.02 * Math.sin(t * 2.1 + s) + 0.1 * run * Math.sin(t * 11 + s), 0, -s * 0.12); P['aerial' + k].scale.setScalar(1 - 0.35 * R.hat); } }
  },
  {
    id: 'twirl', name: 'Dancer', priceCents: 199, currency: 'USD', rarity: 'epic',
    blurb: 'A shiny white head with two curled horns and big eyes, in a wide white dress.',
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
    shape: { ...KELO_SHAPE_CLASSIC, ears: 'none', antenna: false, face: null, mouth: false, cheeks: false, limbMat: 'cover',
      head: { kind: 'lathe', profile: skinBallHead(0.405, 0.06, 0.96), sx: 1.0, sz: 0.95 },
      eyes: { y: 0.285, phi: 0.385, r: 0.097, sx: 0.78, sy: 1.12, tilt: -0.45, lift: 0.019 },
      torso: { kind: 'lathe', profile: [[0, 0.02], [0.1, 0.03], [0.125, 0.1], [0.122, 0.18], [0.138, 0.28], [0.166, 0.38], [0.176, 0.46], [0.162, 0.53], [0.1, 0.585], [0, 0.6]], sx: 1.14, sz: 0.93 },
      arm: { kind: 'capsule', shoulder: 0.068, upper: [0.05, 0.042], elbow: 0.044, fore: [0.047, 0.038] },
      leg: { kind: 'capsule', hip: 0.08, thigh: [0.076, 0.06], knee: 0.057, shin: [0.06, 0.046] },
      boot: { kind: 'box', w: 0.082, h: 0.082, l: 0.15, toe: 0.045, sole: 0.03 } },
    model: true, hood: [1.25, 1.15, 1.3], under: ['dress'],
    stuff() {
      // the skirt's cloth: soft pleats, a lit band above the hem, a fine line over it
      const cloth = skinTexture('dancer-skirt', 512, 256, (g, N) => { const h = 256; g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, h); for (let i = 0; i < 44; i++) { const x = i * N / 44, G = g.createLinearGradient(x, 0, x + N / 44, 0); G.addColorStop(0, 'rgba(120,135,165,0.34)'); G.addColorStop(0.3, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(120,135,165,0.1)'); g.fillStyle = G; g.fillRect(x, 0, N / 44 + 1, h); } g.fillStyle = '#25cfdc'; g.fillRect(0, 14, N, 14); g.fillRect(0, 36, N, 4); });
      const silk = (extra = {}) => new THREE.MeshPhysicalMaterial({ color: 0xf6f7fa, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25, ...extra });
      return { glow: skinGlow(0x4ff0f8, 1), satin: silk(), skirtcloth: silk({ map: cloth, side: THREE.DoubleSide }), sash: new THREE.MeshStandardMaterial({ color: 0x1fb6c6, roughness: 0.4 }) };
    },
    // the horns bob with her step and lie down, smaller, under a hood or a hat
    update(R) { const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return; const q = R.hat * (1 - (0.2 + 0.4 * (R.lies || 0)) * (R.hooded || R.hatOn ? 0 : R.cab || 0)); for (const [k, s] of [['L', -1], ['R', 1]]) { P['horn' + k].rotation.z = -s * (0.95 * q + 0.02 * Math.sin(t * 1.9) + 0.05 * run * Math.sin(t * 10)); P['horn' + k].scale.setScalar(1 - 0.55 * q); } }
  },
  {
    id: 'kitbot', name: 'Space Cat', priceCents: 149, currency: 'USD', rarity: 'rare',
    blurb: 'A white space suit with cat ears, pink headphones and a dark screen for a face.',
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
    shape: { ...KELO_SHAPE_CLASSIC, ears: 'none', antenna: false,
      head: { kind: 'lathe', profile: skinBallHead(0.385, 0.06, 0.94), sx: 1.06, sz: 0.97 },
      face: { yc: 0.29, hy: 0.196, phi: 1.03 },
      eyes: { y: 0.32, phi: 0.3, r: 0.055, mouthDy: 0.09, cheekDy: 0.06, lift: 0.017 },
      torso: { ...KELO_SHAPE_CLASSIC.torso, sx: 1.08, sz: 0.88 },
      arm: { kind: 'capsule', shoulder: 0.094, upper: [0.09, 0.086], elbow: 0.07, fore: [0.088, 0.093] },
      leg: { kind: 'capsule', hip: 0.108, thigh: [0.116, 0.106], knee: 0.088, shin: [0.112, 0.1] },
      boot: { kind: 'box', w: 0.125, h: 0.14, l: 0.185, toe: 0.045, sole: 0.03 } },
    model: true, hood: [1.27, 1.12, 1.3], under: ['dress'],
    stuff() { return { green: skinGlow(0x3fe07a, 1), yellow: skinGlow(0xffd23a, 1), red: skinGlow(0xff5a5a, 1), blue: skinGlow(0x4fb3ff, 1), lilac: new THREE.MeshStandardMaterial({ color: 0xb48cff, roughness: 0.5 }) }; },
    // an ear twitches now and then, both lie back under a hood; the bars go up and down as if there were music
    update(R) {
      const t = skinNow(), P = R.parts; if (!P) return;
      for (const [k, s, o] of [['L', -1, 0], ['R', 1, 2.6]]) { const q = Math.max(0, Math.sin(t * 0.9 + o)) ** 40 * Math.sin(t * 38); P['ear' + k].rotation.set(-1.25 * R.hat, 0, -s * (0.16 * q + 0.25 * R.hat)); P['ear' + k].scale.setScalar(1 - 0.45 * R.hat); }
      for (let i = 0; i < 4; i++) P['bar' + i].scale.y = 0.55 + 0.45 * Math.abs(Math.sin(t * (1.6 + i * 0.7) + i * 1.3));
    }
  },
  {
    id: 'marshmallow', name: 'Marshmallow', priceCents: 149, currency: 'USD', rarity: 'rare',
    blurb: 'A soft pink robot in a loose sweater and chunky round shoes.',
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
    shape: { ...KELO_SHAPE_CLASSIC, ears: 'none', antenna: false, cheeks: false,
      head: { kind: 'lathe', profile: skinBallHead(0.37, 0.02, 0.98), sx: 1.0, sz: 0.97 },
      face: { yc: 0.4, hy: 0.145, phi: 0.77 },
      eyes: { y: 0.41, phi: 0.23, r: 0.046, lift: 0.02, mouth: 0.75, mouthDy: 0.075 },
      torso: { kind: 'lathe', profile: [[0, -0.18], [0.262, -0.17], [0.285, -0.12], [0.282, 0.0], [0.27, 0.15], [0.265, 0.3], [0.258, 0.42], [0.232, 0.52], [0.17, 0.6], [0.1, 0.64], [0, 0.65]], sx: 1.07, sz: 0.92 },
      arm: { kind: 'capsule', shoulder: 0.107, upper: [0.112, 0.112], elbow: 0.096, fore: [0.112, 0.112] },
      leg: { kind: 'capsule', hip: 0.115, thigh: [0.122, 0.116], knee: 0.108, shin: [0.115, 0.118] },
      boot: { kind: 'box', w: 0.145, h: 0.17, l: 0.205, toe: 0.055, sole: 0.03 } },
    model: true, hood: [1.12, 1.16, 1.25], under: ['dress'],
    stuff() { // stocking stitch: rows of small V's, laid out at real size (a stitch is 8 mm)
      const knit = skinTexture('knit', 64, 64, g => { g.fillStyle = '#b9b0b2'; g.fillRect(0, 0, 64, 64); g.lineCap = 'round'; for (const [w, c] of [[9, '#e4dcde'], [5, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; for (let y = -16; y < 80; y += 16) for (let x = 0; x < 64; x += 32) { g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + 14, y + 13); g.moveTo(x + 27, y); g.lineTo(x + 18, y + 13); g.stroke(); } } }).clone(); knit.repeat.set(60, 60); knit.needsUpdate = true;
      return { knit: new THREE.MeshStandardMaterial({ color: 0xf29cab, map: knit, bumpMap: knit, bumpScale: 1.2, roughness: 0.95 }), knitrib: new THREE.MeshStandardMaterial({ color: 0xe4808f, roughness: 0.95 }), glow: skinGlow(0x9fd8ff, 1) };
    }
  },
  {
    id: 'spark', name: 'Lightning Bot', priceCents: 299, currency: 'USD', rarity: 'legendary',
    blurb: 'A silver robot with two yellow bolts for wings and two coils that throw lightning over his head.',
    view: { yaw: 0.25, elev: 0.15 },
    palette: {
      shell: { color: 0xe6ebf2, metalness: 0.45, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 },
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
      eyes: { y: 0.38, phi: 0.3, r: 0.1, mouthDy: 0.17, cheekDy: 0.1, cheek: 1.3, lift: 0.03 },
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
    model: true, wide: true, tall: 0.08, hood: [1.36, 1.36, 1.5], under: ['core'], effects: ['arc0', 'arc1', 'arc2'],
    stuff: () => ({ blue: skinGlow(0x5cc8ff, 1), bolt: skinGlow(0xdff4ff, 1), pink: skinGlow(0xff7fae, 1), copper: new THREE.MeshStandardMaterial({ color: 0xc8703a, metalness: 0.95, roughness: 0.28 }), volt: new THREE.MeshPhysicalMaterial({ color: 0xffcf14, metalness: 0.1, roughness: 0.25, clearcoat: 1, emissive: 0xff9a00, emissiveIntensity: 0.35 }) }),
    // lightning jumps between the two coils, never the same twice; the reactor beats, the battery fills up and empties, the bolts on his back fold where there is little room
    update(R, dt = 1 / 60) {
      const t = skinNow(), P = R.parts; if (!P) return;
      const cab = (state.riding || skinInHired()) && R.seat > 0.3 || R.low > 0.4 ? 1 : 0, low = R.roof = R.roof === undefined ? cab : R.roof + (cab - R.roof) * Math.min(1, dt * 6); P.sign.scale.y = 1 - 0.92 * low;   // (under the roof of a cab, or a low beam, the coils go right in and the sign lies flat)
      const n = Math.floor(t * 14), pick = Math.abs(Math.floor(Math.sin(n * 127.1) * 43758.5)) % 4, lit = R.hat < 0.5 && R.tight < 0.4;   // (one time in four it rests)
      for (const [k, s] of [['L', -1], ['R', 1]]) { const e = P['ear' + k], c = P['coil' + k], h = 0.22 * Math.max(R.tight, R.low || 0) + 0.17 * low; e.position.x = e.userData.home.x - s * 0.065 * R.tight; c.position.set(c.userData.home.x - s * 0.295 * h, c.userData.home.y - 0.955 * h, c.userData.home.z); }   // (the ear discs sink in, the coils slide down their posts)
      for (const [k, s] of [['L', -1], ['R', 1]]) P['fin' + k].rotation.set(0, s * (0.3 + 0.06 * Math.sin(t * 1.8) + skinStride(R) * 0.25) * (1 - R.tight), -s * 1.35 * R.tight);
      for (let i = 0; i < 3; i++) { const a = P['arc' + i]; a.visible = lit && pick === i; a.scale.z = n & 1 ? -1 : 1; }
      P.core.scale.setScalar(1 + 0.05 * Math.sin(t * 5)); P.charge.scale.y = Math.max(0.05, t * 0.35 % 1);
    }
  },
  {
    id: 'ember', name: 'Dragon', priceCents: 399, currency: 'USD', rarity: 'legendary',
    blurb: 'A green dragon with gold horns, big red wings, a spiked tail and fire in his breath.',
    view: { yaw: 0.7, elev: 0.05 },
    palette: {
      shell: { color: 0x36b684, metalness: 0.3, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12, surface: 'scales' },
      cream: { color: 0xe2b85a, metalness: 0.7, roughness: 0.3, clearcoat: 0 },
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
    model: true, wide: true, kneelBack: 0.14, hood: [1.2, 1.2, 1.66], under: ['dress', 'heart'], effects: ['breath', 'pupilL', 'pupilR'],
    stuff: M => ({ scale: Object.assign(M.shell.clone(), { map: null, bumpMap: null, normalMap: null, roughnessMap: null, roughness: 0.3, color: new THREE.Color(0x37c283), userData: {} }), web: new THREE.MeshStandardMaterial({ color: 0xb8432a, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, emissive: 0x3a0c04, emissiveIntensity: 0.5 }),
      ivory: new THREE.MeshStandardMaterial({ color: 0xfff4da, roughness: 0.35 }), mouth: new THREE.MeshStandardMaterial({ color: 0x8a1e22, roughness: 0.6 }), fire: skinGlow(0xffa040, 1), flame: skinLit(skinRamp('fire', [[0, '#7a0a04'], [0.25, '#e2330a'], [0.55, '#ff8a10'], [0.85, '#ffd84a'], [1, '#fff6c8']])) }),
    // wings that beat (more as he runs) and fold where there is little room; a tail that sways, hangs down indoors and curls round him on a seat; now and then he breathes fire
    update(R) {
      const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
      if (R.lEye && P.pupilL.parent === R.head) { [['pupilL', R.lEye], ['pupilR', R.rEye]].forEach(([n, e]) => { (e.userData.open || e).add(P[n]); P[n].position.set(0, 0, 0.004); }); }   // (they look and blink with his eyes)
      const f = R.tight, q = R.seat, b = Math.sin(t * (1.7 + run * 2.5)) * (1 - f);
      for (const [n, s] of [['L', -1], ['R', 1]]) {
        P['wing' + n].rotation.set(0.05, s * (0.42 + 0.16 * b - 0.2 * f), s * (0.1 * b + 0.05 - 0.05 * f)); P['wing' + n].scale.x = 1 - 0.5 * f;
        P['tip' + n].rotation.set(0, s * (0.16 * b + 0.12 * f), s * (0.07 * b - 1.0 * f));
        P['frill' + n].rotation.y = s * (0.12 * Math.sin(t * 1.3) * (1 - f) + 0.4 * f); P['frill' + n].scale.setScalar(1 - 0.55 * (R.cab || 0));   // (folded in a cab)
      }
      P.horns.scale.set(1, 1 - 0.64 * Math.max(R.low || 0, R.cab || 0), 1 - 0.42 * f);   // (they do not reach so far behind him by a wall, nor so high under a low beam or in a cab)
      const hang = f * (1 - q);
      for (let i = 0; i < 5; i++) P['tail' + i].rotation.set(((i ? 0.17 : -0.75) * (1 - hang) + (i ? 0.03 : -1.42) * hang) * (1 - q) + (i ? 0 : typeof laSurfer !== 'undefined' && laSurfer.on ? 0.3 : -0.1) * q,   // (astride a surfboard: up off its deck behind him)
        (0.13 + 0.1 * run) * Math.sin(t * 1.6 - i * 0.6) * (1 - f) + 0.72 * q, 0);
      const c = t % 11, fire = keloSmooth(8.4, 8.8, c) * (1 - keloSmooth(10, 10.6, c)) * (1 - R.tight) * (1 - R.hat);
      P.jaw.rotation.x = (0.06 + 0.03 * Math.sin(t * 1.9)) * (1 - (R.cab || 0)) + 0.28 * fire; P.breath.visible = fire > 0.02; P.breath.scale.set(0.4 + 0.6 * fire, 0.4 + 0.6 * fire, fire * (0.85 + 0.15 * Math.sin(t * 23)) + 0.001); P.heart.scale.setScalar(1 + 0.08 * Math.sin(t * 2.6) + 0.25 * fire);
    }
  },
  {
    id: 'aegis', name: 'Knight', priceCents: 449, currency: 'USD', rarity: 'legendary',
    blurb: 'A jousting knight with a pointed helm, a long blue plume, a cape, a shield and a greatsword.',
    view: { yaw: 0.45, elev: 0.0 },
    palette: {
      shell: { color: 0xcfd5de, metalness: 0.92, roughness: 0.2, clearcoat: 0 },
      cream: { color: 0xd7a93a, metalness: 0.9, roughness: 0.25, clearcoat: 0 },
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
      head: { kind: 'lathe', profile: [[0, -0.02], [0.2, -0.02], [0.25, 0.04], [0.275, 0.15], [0.29, 0.3], [0.29, 0.4], [0.265, 0.5], [0.2, 0.6], [0.1, 0.665], [0, 0.69]], sx: 0.98, sz: 1.06 },
      face: null, mouth: false, cheeks: false,
      eyes: { y: 0.432, phi: 0.36, r: 0.036, sx: 1.7, sy: 0.72, lift: 0.016 },
      ears: 'none', antenna: false,
      torso: { kind: 'lathe', profile: [[0, 0], [0.17, 0.01], [0.2, 0.07], [0.225, 0.16], [0.272, 0.3], [0.285, 0.41], [0.26, 0.51], [0.19, 0.58], [0.11, 0.63], [0, 0.64]], sx: 1.03, sz: 0.88 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvisMat: 'joint',
      arm: { kind: 'capsule', shoulder: 0.09, upper: [0.072, 0.066], elbow: 0.072, fore: [0.086, 0.076] },
      leg: { kind: 'capsule', hip: 0.095, thigh: [0.096, 0.09], knee: 0.088, shin: [0.1, 0.088] },
      boot: { kind: 'dome', w: 0.12, h: 0.11, l: 0.235, toe: 0.075 }
    },
    model: true, wide: true, hood: [1.08, 1.12, 1.62], under: ['sun', 'back'],
    stuff: M => ({ gold: M.cream, leather: new THREE.MeshStandardMaterial({ color: 0x5a341c, roughness: 0.7 }), velvet: skinStuff('terry', 0x1f46b4, { side: THREE.DoubleSide }),
      feather: new THREE.MeshStandardMaterial({ map: skinRamp('plume', [[0, '#0a1c66'], [0.4, '#1c4fd0'], [0.8, '#4b8cff'], [1, '#d4e6ff']]), roughness: 0.75, side: THREE.DoubleSide }) }),
    // the plume streams back and sways, more as he runs, and lies down under a hood; shield and sword draw in where there is little room, and up when he sits
    update(R) {
      const t = skinNow(), run = skinStride(R), P = R.parts, f = R.tight, q = R.seat; if (!P) return;
      P.plume.rotation.set(-0.16 * run - 0.3 * f - 0.75 * R.hat + 0.035 * Math.sin(t * 1.7), 0, 0.05 * Math.sin(t * 1.3)); P.plume.scale.set(1, 1 - 0.55 * R.hat, 1 - 0.48 * f - 0.3 * R.hat * (1 - f)); P.snout.scale.z = 1 - 0.35 * R.hat;
      P.shield.position.set(0, P.shield.userData.home.y + 0.3 * q, P.shield.userData.home.z + 0.05 * f); P.shield.scale.set(1 - 0.12 * f, 1 - 0.2 * f - 0.16 * q, 1 - 0.3 * f); P.sword.rotation.z = 0.34 * f; P.sword.scale.setScalar(1 - 0.16 * f);
      // the shield hangs over the cape: where the cape swings out behind a leg it lifts the shield's lower end, and never comes through it
      const cape = R.cloths && R.cloths[0], h = P.shield.position; let lift = 0;
      if (cape) { const A = cape.geometry.attributes.position.array, k = P.shield.scale; for (let i = 0; i < A.length; i += 3) { const x = A[i] / k.x, y = (A[i + 1] - h.y) / k.y; if (y > -0.1 || y < -0.54 || Math.abs(x) > 0.27 * (0.56 + y) / 0.4) continue; const back = h.z - 0.115 * k.z - A[i + 2]; if (back > 0) lift = Math.max(lift, back / -(A[i + 1] - h.y)); } }
      P.shield.rotation.x = Math.atan(lift) * (1 - q);   // (on a seat it is drawn up behind his helm, and the cape lies on the seat)
    }
  },
  {
    id: 'nebula', name: 'Galaxy', priceCents: 499, currency: 'USD', rarity: 'legendary',
    blurb: 'A planet with a ring for a head, a body full of stars, and a galaxy turning round his waist.',
    view: { yaw: 0.3, elev: 0.1 },
    closes: ['ring'], palette: {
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
      head: { kind: 'lathe', profile: skinBallHead(0.375, 0.045, 1.0), sx: 1.0, sz: 1.0 },
      face: null,
      eyes: { y: 0.38, phi: 0.3, r: 0.07, mouthDy: 0.12, lift: 0.02, cheekOut: 0.08, cheek: 0.8 }, antenna: false,
      ears: 'none',
      torso: { kind: 'lathe', profile: [[0, 0], [0.075, 0.005], [0.09, 0.06], [0.1, 0.14], [0.15, 0.26], [0.225, 0.38], [0.25, 0.47], [0.235, 0.55], [0.15, 0.61], [0.07, 0.645], [0, 0.65]], sx: 1.04, sz: 0.78 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvisMat: 'shell',
      arm: { kind: 'capsule', shoulder: 0.07, upper: [0.064, 0.055], elbow: 0.055, fore: [0.06, 0.05] },
      leg: { kind: 'capsule', hip: 0.08, thigh: [0.086, 0.075], knee: 0.068, shin: [0.08, 0.065] },
      boot: { kind: 'dome', w: 0.1, h: 0.1, l: 0.19, toe: 0.06 }
    },
    model: true, wide: true, hood: [1.3, 1.24, 1.22], under: ['gem'], effects: ['dust', 'swirl', 'moon0', 'moon1', 'moon2'],
    stuff(M) {
      const worlds = skinTexture('worlds', 512, 512, (g, N, r) => { // the ringed planet's bands (lower half), a blue world, a red one
        const wave = (y0, h, cols, amp) => { for (let i = 0; i < cols.length; i++) { const y = N - y0 - h * (i + 1) / cols.length, k = 1 + i % 3; g.fillStyle = cols[i]; g.beginPath(); g.moveTo(0, y - 2); for (let x = 0; x <= N; x += 8) g.lineTo(x, y + amp * Math.sin(x / N * Math.PI * 2 * k + i * 1.7)); g.lineTo(N, N - y0); g.lineTo(0, N - y0); g.fill(); } };
        g.save(); g.beginPath(); g.rect(0, 256, N, 256); g.clip(); g.fillStyle = '#8a3fc0'; g.fillRect(0, 256, N, 256); for (const y of [...Array(15).keys()].reverse()) { g.fillStyle = ['#5a2a9c', '#9a4fd8', '#e07ad0', '#ffb07a', '#ffd9a0', '#ff8ac0', '#7a3fc8'][y % 7]; g.beginPath(); const Y = 256 + 256 * (y + 1) / 15; g.moveTo(0, 256); for (let x = 0; x <= N + 5; x += 6) g.lineTo(x, Y + 3.4 * Math.sin(x / N * 6.283 * (2 + y % 3) + y * 1.9)); g.lineTo(N, 256); g.fill(); }
        for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.2})`; g.lineWidth = 0.6 + r() * 1.4; const x = r() * N, y = 262 + r() * 244; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 20, y + 3, x + 40, y - 3, x + 60 + r() * 40, y); g.stroke(); }
        g.fillStyle = '#ff5a8a'; g.beginPath(); g.ellipse(330, 420, 34, 13, 0, 0, 7); g.fill(); g.strokeStyle = '#ffe0c0'; g.lineWidth = 2; g.stroke(); g.restore();
        g.fillStyle = '#1b5fd0'; g.fillRect(0, 128, N, 128); for (let i = 0; i < 46; i++) { g.fillStyle = i % 3 ? '#3fa64a' : '#c9b060'; g.beginPath(); g.ellipse(r() * N, 142 + r() * 96, 10 + r() * 26, 5 + r() * 10, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * N, 134 + r() * 116, 16 + r() * 30, 2 + r() * 4, 0, 0, 7); g.fill(); } g.fillStyle = '#f4fbff'; g.fillRect(0, 128, N, 9); g.fillRect(0, 247, N, 9);
        g.fillStyle = '#c8502a'; g.fillRect(0, 0, N, 128); for (let i = 0; i < 90; i++) { g.fillStyle = ['rgba(120,40,20,0.4)', 'rgba(240,150,90,0.4)', 'rgba(90,30,20,0.35)'][i % 3]; g.beginPath(); g.ellipse(r() * N, 8 + r() * 112, 6 + r() * 34, 3 + r() * 9, 0, 0, 7); g.fill(); } g.fillStyle = '#ffeadc'; g.fillRect(0, 0, N, 7); });
      const ring = skinTexture('planetring', 16, 128, (g, N, r) => { g.clearRect(0, 0, 16, 128); for (let y = 0; y < 128; y++) { const v = 1 - y / 128, gap = Math.abs(v - 0.62) < 0.035 ? 0.05 : 1, a = Math.min(1, v * 9, (1 - v) * 7) * gap * (0.5 + 0.5 * r()); g.fillStyle = `rgba(${230 + 25 * Math.sin(v * 9)},${190 + 40 * Math.sin(v * 14)},${255 - 70 * v},${a})`; g.fillRect(0, y, 16, 1); } });
      const swirl = skinTexture('galaxydisc', 512, 512, (g, N, r) => { g.clearRect(0, 0, N, N); g.translate(256, 256); const G = g.createRadialGradient(0, 0, 20, 0, 0, 250); [[0, 'rgba(255,240,205,0.95)'], [0.22, 'rgba(255,170,220,0.5)'], [0.6, 'rgba(120,90,255,0.2)'], [1, 'rgba(60,60,200,0)']].forEach(([p, c]) => G.addColorStop(p, c)); g.fillStyle = G; g.fillRect(-256, -256, N, N);
        for (let i = 0; i < 5200; i++) { const k = r(), arm = i % 4, R0 = 34 + 212 * Math.pow(k, 0.8), a = arm * Math.PI / 2 + R0 * 0.017 + (r() + r() + r() - 1.5) * (0.62 - 0.2 * k), s = r() < 0.05 ? 2.6 : 0.7 + r() * 1.2; g.fillStyle = `rgba(${['255,236,200', '255,150,225', '140,190,255', '190,150,255'][Math.floor(r() * 4)]},${(0.95 - 0.55 * k).toFixed(2)})`; g.beginPath(); g.arc(Math.cos(a) * R0, Math.sin(a) * R0, s, 0, 7); g.fill(); } });
      const fire = skinRamp('comet', [[0, '#ffffff'], [0.3, '#8fe0ff'], [0.7, '#6a5cff'], [1, '#d050ff']]), stars = skinStarTexture(); stars.userData.shared = false;
      return { gold: new THREE.MeshStandardMaterial({ color: 0xffd98a, metalness: 0.85, roughness: 0.25 }), space: new THREE.MeshPhysicalMaterial({ map: stars, emissiveMap: stars, emissive: 0xffffff, emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
        world: new THREE.MeshStandardMaterial({ map: worlds, emissiveMap: worlds, emissive: 0xffffff, emissiveIntensity: 0.22, roughness: 0.55 }), moon: new THREE.MeshStandardMaterial({ color: 0xcfc9d8, roughness: 0.95 }), pink: skinGlow(0xff7ad8, 1), tailfire: skinLit(fire),
        dust: skinLit(ring, { transparent: true, depthWrite: false }), swirl: skinLit(swirl, { transparent: true, depthWrite: false }) };
    },
    // the ring tilts, the galaxy turns, three small worlds go round him, comets trail from his heels as he runs; where there is little room it all draws in
    update(R) {
      const t = skinNow(), run = skinStride(R), P = R.parts, f = R.tight; if (!P) return;
      { const c = R.hooded || R.hatOn ? 0 : R.cab || 0, q = c * (R.lies || 0); P.ring.rotation.set(0.24 + 0.66 * q + 0.05 * Math.sin(t * 0.5), t * 0.2, 0.36 - 0.26 * q, 'ZXY'); P.ring.scale.setScalar((1 - 0.3 * f) * (1 - c) + (0.5 + 0.08 * (R.lies || 0)) * c); P.ring.visible = R.roofed && R.roofed.includes(P.ring) ? false : c > 0.02 || R.hat < 0.6; }   // (in bed and under a cab's roof drawn in close round him, not gone; in bed tipped forward, clear of the bedding)
      P.spiral.rotation.set(0.12 + 0.03 * Math.sin(t * 0.8), t * 0.5, -0.16, 'ZXY'); P.spiral.scale.setScalar(1 - 0.36 * f - 0.24 * R.seat);
      for (let i = 0; i < 3; i++) { const m = P['moon' + i]; m.rotation.y = i * 2.1 + t * (0.6 + i * 0.25); m.scale.setScalar(1 - 0.25 * f); }
      P.pole.rotation.y = t * 0.8; P.pole.position.y = P.pole.userData.home.y - 0.13 * (R.low || 0); P.gem.scale.setScalar(1 + 0.06 * Math.sin(t * 2.6)); for (const k of ['L', 'R']) P['comet' + k].scale.set(1, 1, (0.35 + run * 0.9) * (1 - 0.6 * f) * (0.94 + 0.08 * Math.sin(t * 17 + (k === 'L' ? 2 : 0))));
    }
  },
  {
    id: 'clockwork', name: 'Clockwork', priceCents: 349, currency: 'USD', rarity: 'legendary',
    blurb: 'A walking pocket watch in a top hat, with big gears, a wind-up key, and hands that show the time.',
    view: { yaw: 0.55, elev: 0.05 },
    palette: {
      shell: { color: 0xc9a04a, metalness: 0.9, roughness: 0.32, clearcoat: 0 },
      cream: { color: 0xb8683a, metalness: 0.9, roughness: 0.35, clearcoat: 0 },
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
      head: { kind: 'lathe', profile: [[0, -0.02], [0.2, -0.02], [0.235, 0.02], [0.245, 0.1], [0.25, 0.3], [0.245, 0.46], [0.22, 0.53], [0, 0.56]], sx: 1.05, sz: 1.0 },
      face: null, mouth: false, cheeks: false,
      eyes: { y: 0.33, phi: 0.4, r: 0.062, lift: 0.028, flat: true },
      ears: 'none', antenna: false,
      torso: { kind: 'lathe', profile: [[0, -0.04], [0.13, -0.02], [0.2, 0.02], [0.28, 0.1], [0.335, 0.22], [0.345, 0.3], [0.335, 0.38], [0.28, 0.5], [0.2, 0.58], [0.12, 0.63], [0, 0.64]], sx: 1.0, sz: 0.56 },
      belly: { yc: 0.3, hy: 0.001, phi: 0.01 },
      pack: { w: 0.001, h: 0.001, d: 0.001 },
      pelvisMat: 'cream',
      arm: { kind: 'capsule', shoulder: 0.095, upper: [0.065, 0.06], elbow: 0.068, fore: [0.072, 0.066] },
      leg: { kind: 'capsule', hip: 0.095, thigh: [0.09, 0.085], knee: 0.085, shin: [0.095, 0.09] },
      boot: { kind: 'box', w: 0.13, h: 0.13, l: 0.22, toe: 0.05, mat: 'cream' }
    },
    model: true, wide: true, hood: [1.12, 1, 1.12], under: ['dial'],
    stuff(M) {
      const dial = skinTexture('watchdial', 512, 512, g => { g.fillStyle = '#f6ecd2'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.fillStyle = g.strokeStyle = '#1c1510'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); g.fillRect(-(i % 5 ? 1.5 : 4), -248, i % 5 ? 3 : 8, i % 5 ? 12 : 20); g.restore(); }
        g.font = 'bold 54px Georgia, "Times New Roman", serif'; 'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((n, i) => { const a = i * Math.PI / 6; g.save(); g.translate(Math.sin(a) * 184, -Math.cos(a) * 184); g.rotate(a); if (i > 3 && i < 9) g.rotate(Math.PI); g.scale(0.78, 1); g.fillText(n, 0, 0); g.restore(); }); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 132, 0, 7); g.stroke(); });
      return { gold: new THREE.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.92, roughness: 0.24 }), dial: new THREE.MeshStandardMaterial({ map: dial, emissiveMap: dial, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.55 }), paper: new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.6 }), red: new THREE.MeshStandardMaterial({ color: 0xa3201a, roughness: 0.55 }) };
    },
    // the hands show the game's time; the wheels, the gears at his shoulders and the key turn (faster as he runs), the pendulum swings; the hat folds flat under a hood, gears and key draw in where there is little room
    update(R, dt = 1 / 60) {
      const t = skinNow(), run = skinStride(R), P = R.parts, f = R.tight; if (!P) return; const h = typeof SKY_STATE !== 'undefined' && Number.isFinite(SKY_STATE.hour) ? SKY_STATE.hour : 10.15, w = R.wound = (R.wound || 0) + dt * (0.8 + run * 2.6);
      P.hourhand.rotation.z = -h / 12 * Math.PI * 2; P.minutehand.rotation.z = -(h % 1) * Math.PI * 2;
      P.wheel0.rotation.z = w; P.wheel1.rotation.z = -w * 1.4 + 0.2; P.wheel2.rotation.z = -w * 1.75; for (const [k, s] of [['L', -1], ['R', 1]]) { const c = P['cog' + k], a = c.userData.home; c.rotation.z = s * w * 0.6; c.position.set(a.x - s * 0.05 * f, a.y - 0.03 * f, a.z); c.scale.setScalar(1 - 0.14 * f); }
      P.key.rotation.z = w * 0.7; P.key.scale.set(1 - 0.3 * f, 1 - 0.3 * f, 1 - 0.2 * f); P.pendulum.rotation.z = 0.3 * Math.sin(t * Math.PI) * (1 - 0.6 * f); P.pendulum.scale.setScalar(1 - 0.85 * R.seat);   // (drawn up on a seat: it hung through it)
      for (const [k, s] of [['L', 1], ['R', -1]]) P['gauge' + k].rotation.set((-0.5 + run * 1.3 + 0.08 * Math.sin(t * 9)) * s, 0, 0); P.hat.scale.set(1 - 0.3 * R.hat, 1 - 0.86 * R.hat, 1 - 0.3 * R.hat);
    }
  },
  ...(() => {
    const _anim = (bone, obj) => { bone.add(obj); if (typeof keloBuiltParts !== 'undefined') keloBuiltParts.add(obj); return obj; };
    const _shape = (head, torso, arm, leg, boot, extra) => ({ ...KELO_SHAPE_CLASSIC, head, torso, arm, leg, boot, ...extra });
    const _hex = (r, h) => new THREE.CylinderGeometry(r, r * 0.92, h, 6);
    return [
      // 1. Jet Pilot
      {
        id: 'titanium_pro', name: 'Jet Pilot', category: 'tech', priceCents: 299, currency: 'USD', rarity: 'rare',
        blurb: 'A jet pilot in a flight suit, with a blue visor, an oxygen mask and two jet engines on his back.',
        palette: { shell: { color: 0xd3dae2, metalness: 0.85, roughness: 0.24, clearcoat: 0.6 }, cream: { color: 0xf8fafc, roughness: 0.3 }, cover: { color: 0x2b323c, metalness: 0.3, roughness: 0.55 }, joint: { color: 0x23272e, roughness: 0.6 }, rubber: { color: 0x15181c }, amber: { color: 0xffc83a, metalness: 0.1, roughness: 0.4, emissive: 0x3a2600, emissiveIntensity: 0.3 }, frame: { color: 0xb9c0c8, metalness: 0.9, roughness: 0.3 }, eye: { color: 0xd8f4ff }, eyeGlow: { color: 0x7fd4ff, opacity: 0.45 }, led: { color: 0x59e0a0 } },
        shape: _shape({ ...KELO_SHAPE_CLASSIC.head, sx: 1.06, sz: 1.0 }, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.07, sz: 0.93 }, { kind: 'capsule', shoulder: 0.094, upper: [0.082, 0.074], elbow: 0.07, fore: [0.074, 0.066] }, { kind: 'capsule', hip: 0.103, thigh: [0.108, 0.092], knee: 0.088, shin: [0.093, 0.084] }, { kind: 'box', w: 0.104, h: 0.12, l: 0.185, toe: 0.05, sole: 0.03 }, { ears: 'none', antenna: false, mouth: false, cheeks: false, eyes: { y: 0.315, phi: 0.36, r: 0.058, lift: 0.02 } }),
        view: { yaw: 0.45, elev: 0.06 },
        model: true, under: ['dress'],
        stuff() {
          const patch = skinTexture('patch-jets', 128, 128, (g, N) => { g.fillStyle = '#17346e'; g.fillRect(0, 0, N, N); g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(N / 2, N * 0.62, N * 0.24, 0, 7); g.fill(); g.fillStyle = '#d8321e'; for (let i = 0; i < 4; i++) g.fillRect(0, N * (0.62 + i * 0.09), N, N * 0.04); g.fillStyle = '#ffffff'; g.beginPath(); [[0.5, 0.1], [0.56, 0.36], [0.86, 0.56], [0.86, 0.63], [0.56, 0.56], [0.54, 0.72], [0.64, 0.8], [0.64, 0.85], [0.5, 0.8], [0.36, 0.85], [0.36, 0.8], [0.46, 0.72], [0.44, 0.56], [0.14, 0.63], [0.14, 0.56], [0.44, 0.36]].forEach(([x, y]) => g.lineTo(x * N, y * N)); g.fill(); });
          const plain = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
          return { suit: skinStuff('canvas', 0x7d8a5e), harness: plain(0x3b3f33, 0.8), boot: plain(0x14161a, 0.38), blue: plain(0x1f5fd0, 0.3), red: plain(0xd0281c, 0.35), patch: new THREE.MeshStandardMaterial({ map: patch, roughness: 0.8 }),
            visorblue: new THREE.MeshPhysicalMaterial({ color: 0x1a55c8, metalness: 0.75, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }), jet: skinLit(skinRamp('jet', [[0, '#d8f4ff'], [0.3, '#58b8ff'], [0.65, '#ff8a2a'], [1, '#ff3a0a']])) };
        },
        // fans that turn and flames that grow with his step
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          R.spin = (R.spin || 0) + dt * (5 + run * 16);
          for (const s of ['L', 'R']) { P['fan' + s].quaternion.setFromAxisAngle(R['ax' + s] || (R['ax' + s] = new THREE.Vector3(s === 'R' ? 0.06 : -0.06, 1, -0.08).normalize()), R.spin); const k = (0.55 + run * 0.75) * (0.9 + 0.14 * Math.sin(t * 33 + (s === 'L' ? 0 : 2))); P['jet' + s].scale.set(1, k, 1); }
        }
      },
      // 2. Spy
      {
        id: 'carbon_stealth', name: 'Spy', category: 'tech', priceCents: 399, currency: 'USD', rarity: 'epic',
        blurb: 'A spy in a black dinner suit and a red bow tie, with red night-vision goggles and a locked briefcase on his back.',
        palette: { shell: { color: 0x1b1c21, metalness: 0.35, roughness: 0.28 }, cream: { color: 0xf4f4f2, roughness: 0.6, clearcoat: 0 }, cover: { color: 0x23252b, metalness: 0.35, roughness: 0.42 }, joint: { color: 0x0f1013, roughness: 0.55 }, rubber: { color: 0x0b0b0d }, seam: { color: 0x050506 }, frame: { color: 0xc4cad0, metalness: 0.9, roughness: 0.25 }, amber: { color: 0xd01c2a }, glass: { color: 0x060607 }, eye: { color: 0xff4a55 }, eyeGlow: { color: 0xff1f33, opacity: 0.6 }, led: { color: 0xff2a3a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.0], [0.13, 0.01], [0.205, 0.05], [0.255, 0.12], [0.28, 0.21], [0.29, 0.31], [0.283, 0.4], [0.255, 0.48], [0.2, 0.55], [0.115, 0.6], [0, 0.615]], sx: 1.06, sz: 1.06 }, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.1, sz: 0.94 }, { kind: 'capsule', shoulder: 0.093, upper: [0.082, 0.075], elbow: 0.07, fore: [0.074, 0.062] }, { kind: 'capsule', hip: 0.1, thigh: [0.104, 0.09], knee: 0.083, shin: [0.089, 0.088] }, { kind: 'box', w: 0.096, h: 0.098, l: 0.195, toe: 0.06, sole: 0.03 }, { ears: 'none', antenna: false, mouth: false, cheeks: false, eyes: { y: 0.29, phi: 0.37, r: 0.05, lift: 0.08 } }),
        view: { yaw: 0.45, elev: 0.06 },
        model: true, hood: [1.02, 1.0, 1.35], under: ['dress'],
        stuff() {
          const stamp = skinTexture('spy-stamp', 256, 80, (g, W, r) => { g.clearRect(0, 0, W, 80); g.strokeStyle = g.fillStyle = '#e02a2a'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, 68); g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TOP SECRET', W / 2, 42, W - 34); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(r() * W, r() * 80, r() * 1.8, 0, 7); g.fill(); } });
          const plain = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
          return { cloth: skinStuff('wool', 0x33353d), carbon: skinStuff('carbon', 0x565b66, { clearcoat: 1, clearcoatRoughness: 0.08 }), satin: plain(0x0c0d11, 0.24, 0.1), white: plain(0xf3f3f0, 0.65), red: plain(0xc4182a, 0.42), leather: plain(0x2a1a14, 0.45), polish: new THREE.MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.12, clearcoat: 1 }), lens: new THREE.MeshBasicMaterial({ color: 0xff2236 }), stamp: new THREE.MeshStandardMaterial({ map: stamp, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }) };
        },
        // the outer lenses breathe, as if they were searching
        update(R) {
          const t = skinNow(), L = R.lens || (R.lens = (() => { let m = null; R.head.traverse(o => { if (o.isMesh && o.material.userData.slot === 'lens') m = o.material; }); return m; })());
          if (L) { const k = 0.72 + 0.28 * Math.sin(t * 2.4); L.color.setRGB(k, 0.02 * k, 0.05 * k); }
        }
      },
      // 3. Snow Rescue
      {
        id: 'arctic_rescue', name: 'Snow Rescue', category: 'tech', priceCents: 249, currency: 'USD', rarity: 'rare',
        blurb: 'A mountain rescuer in a fat down jacket and a fur hood, with a flashing light and a first-aid pack.',
        palette: { shell: { color: 0xf8fafc, roughness: 0.28 }, cream: { color: 0xf97316, roughness: 0.38 }, cover: { color: 0x1e293b }, eye: { color: 0x38bdf8 }, eyeGlow: { color: 0x38bdf8 }, led: { color: 0xf97316 } },
        shape: _shape({ kind: 'lathe', profile: skinBallHead(0.31, 0.04, 0.96), sx: 1.04, sz: 1.0 }, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.24, sz: 1.05 }, { kind: 'capsule', shoulder: 0.118, upper: [0.116, 0.108], elbow: 0.088, fore: [0.1, 0.1] }, KELO_SHAPE_CLASSIC.leg, { kind: 'box', w: 0.17, h: 0.11, l: 0.28, toe: 0.06, sole: 0.04 }, { ears: 'none', antenna: false, face: { yc: 0.27, hy: 0.18, phi: 0.92 }, eyes: { y: 0.285, phi: 0.34, r: 0.058, lift: 0.02, mouthDy: 0.115, cheek: 0.8, cheekOut: 0.05 } }),
        model: true, hood: [1.24, 1.12, 1.42], under: ['dress'],
        stuff() { const plain = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
          return { orange: plain(0xf26a1b, 0.62), red: plain(0xd3202a, 0.5), grey: plain(0x3c4654, 0.75), yellow: plain(0xf5c431, 0.6), ruff: skinFur('ruff', '#a58b66', '#d2ba94', '#f8efdc'), lens: new THREE.MeshPhysicalMaterial({ color: 0xff8a2a, metalness: 0.5, roughness: 0.12, clearcoat: 1 }), glowglass: skinGlow(0xff8a1f, 1) }; },
        live: ['glowglass'],
        // the warning light turns, one flash a turn; the pack sits tight
        update(R) { const t = skinNow(), P = R.parts; if (!P) return; P.beam.rotation.y = t * 5; if (R.lamp === undefined) { R.lamp = null; R.head.traverse(o => { if (o.isMesh && o.material.userData.slot === 'glowglass') R.lamp = o.material; }); } if (R.lamp) R.lamp.color.setHex(0xff8a1f).multiplyScalar(0.55 + 0.75 * Math.pow(Math.max(0, Math.cos(t * 5)), 6)); }
      },
      // 4. Race Car
      {
        id: 'cobalt_racer', name: 'Race Car', category: 'tech', priceCents: 549, currency: 'USD', rarity: 'legendary',
        blurb: 'A blue race car robot with tyres on his shoulders, a jet fan and a rear wing.',
        palette: { shell: { color: 0x1246d8, metalness: 0.45, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }, cream: { color: 0xf6f8fb, roughness: 0.25, clearcoat: 1 }, cover: { color: 0x3a3f48, surface: 'carbon' }, joint: { color: 0x15181d, roughness: 0.6 }, rubber: { color: 0x101114 }, amber: { color: 0xffd21a, roughness: 0.3, emissive: 0x4a3000, emissiveIntensity: 0.4 }, glass: { color: 0x080d18, roughness: 0.04 }, eye: { color: 0xffe04a }, eyeGlow: { color: 0xffc21a, opacity: 0.45 }, led: { color: 0xff3a2a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.0], [0.17, 0.0], [0.22, 0.06], [0.25, 0.16], [0.255, 0.27], [0.23, 0.38], [0.16, 0.46], [0.07, 0.49], [0, 0.495]], sx: 0.98, sz: 1.32 },
          { kind: 'lathe', profile: [[0, 0.02], [0.13, 0.03], [0.17, 0.12], [0.22, 0.28], [0.25, 0.42], [0.23, 0.53], [0.14, 0.62], [0, 0.65]], sx: 1.02, sz: 0.86 },
          { kind: 'capsule', shoulder: 0.07, upper: [0.05, 0.046], upperMat: 'joint', elbow: 0.052, fore: [0.064, 0.052] },
          { kind: 'capsule', hip: 0.075, thigh: [0.074, 0.064], thighMat: 'joint', knee: 0.066, shin: [0.072, 0.098] },
          { kind: 'box', w: 0.1, h: 0.085, l: 0.2, toe: 0.06, sole: 0.022, toeH: 0.42, mat: 'shell', shaftMat: 'cream' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, faceFrame: 'cream', face: { yc: 0.225, hy: 0.115, phi: 1.2 }, eyes: { y: 0.225, phi: 0.42, r: 0.062, tilt: -0.35, sy: 0.75, lift: 0.014 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, waistMat: 'joint', pelvisMat: 'cover' }),
        view: { yaw: 0.55, elev: 0.06 },
        model: true, under: ['nose', 'fan'],
        stuff: () => ({ chrome: new THREE.MeshStandardMaterial({ color: 0xd4d9e0, metalness: 1, roughness: 0.16 }), tyre: skinStuff('rubber', 0x17181b), rain: new THREE.MeshBasicMaterial({ color: 0xff2a1a }),
          jet: skinLit(skinRamp('jet', [[0, '#d8f4ff'], [0.3, '#58b8ff'], [0.65, '#ff8a2a'], [1, '#ff3a0a']])) }),
        // tyres that roll with his step, a spinning fan, exhaust flames that jump as he runs, a rain light that blinks
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          R.roll = (R.roll || 0) + dt * (0.4 + run * 9);
          for (const k of ['L', 'R']) { P['tyre' + k].rotation.x = R.roll; P['roll' + k].rotation.x = R.roll * 2.3; P['jet' + k].scale.setScalar((0.5 + run * 0.9) * (0.88 + 0.18 * Math.sin(t * 31 + (k === 'L' ? 0 : 2)))); }
          P.spoiler.position.set(0, -0.34 * R.tight, 0.17 * R.tight);   // (his rear wing draws in where there is little room)
          P.fan.quaternion.setFromAxisAngle(R.fanAxis || (R.fanAxis = new THREE.Vector3(0, Math.sin(0.5), Math.cos(0.5))), -t * 9);
          P.rain.children[0].material.color.setHex(Math.sin(t * 9) > 0 ? 0xff2a1a : 0x5a0a06);
        }
      },
      // 5. Furnace
      {
        id: 'copper_foundry', name: 'Furnace', category: 'tech', priceCents: 599, currency: 'USD', rarity: 'legendary',
        blurb: 'A copper furnace on legs, with glowing coals, two smoking chimneys and a leather apron.',
        palette: { shell: { color: 0xc4703a, metalness: 0.95, roughness: 0.32, surface: 'hammered' }, cream: { color: 0xd9ad4c, metalness: 0.95, roughness: 0.28, surface: 'brass', clearcoat: 0 }, cover: { color: 0x34302e, metalness: 0.6, roughness: 0.6, surface: 'castiron' }, joint: { color: 0x2a2624, roughness: 0.7 }, rubber: { color: 0x1c1815 }, amber: { color: 0xd9ad4c, metalness: 0.9, roughness: 0.3 }, glass: { color: 0x120804 }, eye: { color: 0xffc04a }, eyeGlow: { color: 0xff7a10, opacity: 0.6 }, led: { color: 0xff8a2a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.0], [0.19, 0], [0.205, 0.02], [0.205, 0.26], [0.19, 0.32], [0.14, 0.38], [0.06, 0.41], [0, 0.415]], sx: 1.05, sz: 1.0 },
          { kind: 'lathe', profile: [[0, -0.16], [0.17, -0.155], [0.26, -0.09], [0.315, 0.04], [0.33, 0.18], [0.31, 0.32], [0.25, 0.46], [0.19, 0.54], [0.17, 0.6], [0.17, 0.64], [0, 0.65]], sx: 0.9, sz: 1.08 },
          { kind: 'hose', shoulder: 0.1, upper: [0.062, 0.058], upperMat: 'joint', elbow: 0.066, fore: [0.1, 0.092] },
          { kind: 'capsule', hip: 0.085, thigh: [0.08, 0.075], thighMat: 'cover', knee: 0.08, shin: [0.095, 0.105], shinMat: 'shell' },
          { kind: 'box', w: 0.118, h: 0.11, l: 0.2, toe: 0.045, sole: 0.035, toeH: 0.8, mat: 'cover' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, faceFrame: 'cream', face: { yc: 0.17, hy: 0.085, phi: 1.05 }, eyes: { y: 0.17, phi: 0.4, r: 0.05, lift: 0.02 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'cover' }),
        view: { yaw: 0.4, elev: 0.05 },
        model: true, under: ['door', 'fire', 'needle'],
        stuff(M) {
          const coals = skinTexture('coals', 128, 128, (g, N, r) => { g.fillStyle = '#5a0e02'; g.fillRect(0, 0, N, N); for (let i = 0; i < 120; i++) { const x = r() * N, y = r() * N, q = 5 + r() * 12, G = g.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, ['#fff0a0', '#ffb030', '#ff6a10'][i % 3]); G.addColorStop(0.7, '#e03a06'); G.addColorStop(1, 'rgba(90,14,2,0)'); g.fillStyle = G; g.fillRect(x - q, y - q, q * 2, q * 2); } });
          const plain = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness });
          return { coals: new THREE.MeshBasicMaterial({ map: coals }), glow: new THREE.MeshBasicMaterial({ color: 0xff7a1a }), smoke: new THREE.MeshStandardMaterial({ color: 0xb8b2aa, roughness: 1, transparent: true, opacity: 0.38, depthWrite: false }),
            iron: Object.assign(plain(0x34302e, 0.55), { metalness: 0.6 }), paper: plain(0xf6efdc, 0.6), red: plain(0xb01c10, 0.35), strap: plain(0x40220f, 0.7), wood: skinStuff('oak', 0x7a4a26), leather: skinStuff('fineleather', 0x6a3a1c, { side: THREE.DoubleSide }) };
        },
        effects: ['smoke'],
        // coals that flicker, a bellows that pumps (faster as he runs), smoke with each stroke, a lid that rattles, a needle that trembles
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          R.pump = (R.pump || 0) + dt * (1.5 + run * 4); const b = 0.5 + 0.5 * Math.sin(R.pump), k = 0.72 + 0.2 * b + 0.08 * Math.sin(t * 11);
          P.fire.children[0].material.color.setRGB(k * 1.15, k, k); P.bellows.scale.z = 1 - 0.45 * b;
          P.needle.quaternion.setFromAxisAngle(R.dial || (R.dial = P.needle.position.clone().setY(0).normalize()), -0.6 - 0.9 * b - 0.05 * Math.sin(t * 13));
          const j = Math.max(0, Math.sin(t * 2.1)) ** 8; P.lid.rotation.set(0.05 * j * Math.sin(t * 40), 0, 0.05 * j * Math.sin(t * 33)); P.lid.position.y = P.lid.userData.home.y + 0.008 * j;
          for (const s of ['L', 'R']) for (let i = 0; i < 2; i++) { const p = P['puff' + s + i], h = p.userData.home, u = (t * 0.32 + i / 2 + (s === 'L' ? 0.2 : 0)) % 1; p.position.set(h.x + 0.05 * Math.sin(u * 6 + i), h.y + u * 0.55, h.z - u * 0.2); p.scale.setScalar(0.25 + 1.2 * Math.sin(Math.min(1, u * 1.05) * Math.PI) * (0.5 + u * 0.5)); }
        }
      },
      // 6. Park Ranger
      {
        id: 'okanagan_pine', name: 'Park Ranger', category: 'nature', priceCents: 199, currency: 'USD', rarity: 'rare',
        blurb: 'A park ranger in a flat-brimmed hat, with a badge, a big pack with a bedroll, and a lit lantern.',
        palette: { shell: { color: 0x15803d, roughness: 0.55 }, cream: { color: 0xd97706, roughness: 0.65 }, cover: { color: 0x14532d }, eye: { color: 0xa7f3d0 }, eyeGlow: { color: 0x34d399 }, led: { color: 0x4ade80 } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.06, sz: 0.92 }, { kind: 'capsule', shoulder: 0.1, upper: [0.092, 0.084], elbow: 0.076, fore: [0.08, 0.06] }, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { ears: 'none', antenna: false }),
        model: true, hood: [1, 1, 1.04], under: ['dress'],
        stuff() { const plain = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
          const plaid = skinTexture('plaid', 64, 64, g => { g.fillStyle = '#a3231c'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(20,14,14,0.55)'; g.fillRect(0, 0, 20, 64); g.fillRect(0, 0, 64, 20); g.fillStyle = 'rgba(245,225,170,0.6)'; g.fillRect(40, 0, 3, 64); g.fillRect(0, 40, 64, 3); }).clone(); plaid.repeat.set(9, 9); plaid.needsUpdate = true;
          const patch = skinTexture('pinepatch', 64, 64, g => { g.fillStyle = '#f2e2b0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1c5a34'; for (const [y, w] of [[10, 12], [20, 17], [32, 22]]) { g.beginPath(); g.moveTo(32, y - 4); g.lineTo(32 - w, y + 16); g.lineTo(32 + w, y + 16); g.fill(); } g.fillStyle = '#6a4022'; g.fillRect(29, 48, 6, 9); });
          return { khaki: skinStuff('canvas', 0xb7a070), pine: skinStuff('canvas', 0x2f5a3c), canvas: skinStuff('canvas', 0x6f6a3e), felt: skinStuff('wool', 0x8a6a42), leather: plain(0x5e3820, 0.55), gold: plain(0xe6b944, 0.26, 0.9), red: plain(0xb3261e, 0.35, 0.2), glow: skinGlow(0xffdf7a, 1), plaid: new THREE.MeshStandardMaterial({ map: plaid, roughness: 0.95 }), patch: new THREE.MeshStandardMaterial({ map: patch, roughness: 0.8 }) }; },
        // the lantern swings with his step; the hat is pressed down under a hood
        update(R) { const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return; P.lantern.rotation.set((0.06 + 0.3 * run) * Math.sin(t * (2 + run * 5)) - 1.2 * R.seat, 0, 0.1 + 0.03 * Math.sin(t * 1.4)); P.lantern.scale.setScalar(1 - 0.2 * R.tight); P.hat.scale.set(1 - 0.28 * R.hat, 1 - 0.76 * R.hat, 1 - 0.28 * R.hat); }
      },
      // 7. Maple Leaf
      {
        id: 'autumn_maple', name: 'Maple Leaf', category: 'nature', priceCents: 249, currency: 'USD', rarity: 'rare',
        blurb: 'A robot of maple wood and bark, with a big red maple leaf on his head and a cape of autumn leaves.',
        palette: { shell: { color: 0xc98a52, roughness: 0.5 }, cream: { color: 0xe9c48d, roughness: 0.6, clearcoat: 0 }, cover: { color: 0x4a2814, metalness: 0, roughness: 0.75 }, joint: { color: 0x2e1a10, roughness: 0.8 }, rubber: { color: 0x2a190f }, seam: { color: 0x5a3216 }, amber: { color: 0xffa21a, emissive: 0xff7a00, emissiveIntensity: 0.9 }, glass: { color: 0x1c0d06 }, eye: { color: 0xffe27a }, eyeGlow: { color: 0xffa81a, opacity: 0.5 }, led: { color: 0xf97316 } },
        shape: _shape({ ...KELO_SHAPE_CLASSIC.head, sx: 1.05 }, KELO_SHAPE_CLASSIC.torso, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, { kind: 'box', w: 0.106, h: 0.12, l: 0.185, toe: 0.05, sole: 0.03 }, { ears: 'none', antenna: false, cheeks: false, face: { yc: 0.265, hy: 0.205, phi: 1.1 }, eyes: { y: 0.285, phi: 0.36, r: 0.056, lift: 0.015 } }),
        view: { yaw: 0.4, elev: 0.08 },
        model: true, hood: [1.1, 1.05, 1.15], under: ['dress', 'dressArmR', 'dressArmL', 'dressElbowR', 'dressElbowL'],
        stuff() {
          // four leaves in one picture: scarlet, orange, gold, wine red, each with its veins and a paler edge
          const leaves = skinTexture('maple-leaves', 512, 512, (g, N, r) => { [['#d3200f', '#ff5a1e'], ['#e8601a', '#ffa02a'], ['#eda21c', '#ffd84a'], ['#9c1420', '#d8381e']].forEach(([a, b], k) => { const q = N / 2, x0 = (k % 2) * q, y0 = N - (k >> 1) * q, cx = x0 + q / 2, cy = y0 - q * (0.09 + 0.23 * 0.84); g.save(); g.beginPath(); g.rect(x0, y0 - q, q, q); g.clip(); const G = g.createRadialGradient(cx, cy, 6, cx, cy, q * 0.62); G.addColorStop(0, b); G.addColorStop(0.55, a); G.addColorStop(1, b); g.fillStyle = G; g.fillRect(x0, y0 - q, q, q); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,220,120,0.10)' : 'rgba(60,10,0,0.10)'; g.beginPath(); g.arc(x0 + r() * q, y0 - r() * q, 2 + r() * 7, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,226,150,0.85)'; [[0, 1], [0.62, 0.46], [-0.62, 0.46], [0.4, -0.22], [-0.4, -0.22]].forEach(([x, y]) => { const ex = cx + x * q * 0.66, ey = cy - y * q * 0.7; g.lineWidth = 3.6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke(); g.lineWidth = 1.5; for (let i = 1; i < 6; i++) { const f = i / 6.5, px = cx + (ex - cx) * f, py = cy + (ey - cy) * f, l = q * 0.15 * (1 - f * 0.5), A = Math.atan2(ey - cy, ex - cx); for (const s of [0.75, -0.75]) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(A + s) * l, py + Math.sin(A + s) * l); g.stroke(); } } }); g.restore(); }); });
          const plain = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), leaf = () => new THREE.MeshStandardMaterial({ map: leaves, roughness: 0.62, side: THREE.DoubleSide });
          return { leaf: leaf(), falling: leaf(), wood: skinStuff('oak', 0xe0a468), bark: plain(0x6b4527, 0.95), gold: plain(0xe3b04a, 0.55), syrup: new THREE.MeshPhysicalMaterial({ color: 0xc05a0c, roughness: 0.08, clearcoat: 1, emissive: 0x6a2600, emissiveIntensity: 0.5 }) };
        },
        bedUp: 0.05, effects: ['falling'],
        // the crest nods with his step and lies down under a hood or a low door, the seeds whirl, two leaves drift down round him
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          const low = Math.max(R.tight * 0.75, R.hat); P.crest.rotation.set(-0.06 - 1.75 * low + 0.05 * Math.sin(t * 1.7) + 0.06 * run * Math.sin(t * 9), 0, 0.05 * Math.sin(t * 1.1)); P.crest.scale.setScalar(1 - 0.36 * R.tight);
          R.whirl = (R.whirl || 0) + dt * (1.2 + run * 14); P.seedR.rotation.x = R.whirl; P.seedL.rotation.x = R.whirl;
          for (let i = 0; i < 2; i++) { const p = P['fall' + i], u = (t * 0.13 + i * 0.5) % 1, a = i * 2.6 + t * 0.35; p.position.set(0.52 * Math.cos(a) + 0.07 * Math.sin(u * 20), 0.95 - 1.75 * u, 0.5 * Math.sin(a)); p.rotation.set(1.1 + 0.7 * Math.sin(u * 20), a, 0.8 * Math.cos(u * 17)); p.scale.setScalar(Math.max(0.001, Math.min(1, u * 8, (1 - u) * 8) * (1 - R.tight))); }
        }
      },
      // 8. Ice King
      {
        id: 'glacial_frost', name: 'Ice King', category: 'nature', priceCents: 549, currency: 'USD', rarity: 'legendary',
        blurb: 'A big ice giant with a frozen crown, a glowing heart and snowflakes round him.',
        palette: { shell: { color: 0x8fd0ee, metalness: 0, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x0b4a78, emissiveIntensity: 0.35, surface: 'ice' }, cream: { color: 0xeaf8ff, roughness: 0.6, clearcoat: 0.2 }, cover: { color: 0x2c7fae, roughness: 0.2 }, joint: { color: 0x1d5c86, roughness: 0.3, emissive: 0x0a3a66, emissiveIntensity: 0.4 }, rubber: { color: 0x174a6c }, seam: { color: 0xbfe8fb }, amber: { color: 0xd8f4ff, roughness: 0.2 }, glass: { color: 0x05202f }, eye: { color: 0xe8fbff }, eyeGlow: { color: 0x4fd0ff, opacity: 0.75 }, led: { color: 0x7fe0ff } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0], [0.12, 0.0], [0.19, 0.06], [0.215, 0.16], [0.205, 0.27], [0.15, 0.36], [0, 0.39]], sx: 1.05, sz: 1.0 },
          { kind: 'lathe', profile: [[0, -0.03], [0.15, -0.02], [0.18, 0.08], [0.24, 0.24], [0.3, 0.4], [0.315, 0.5], [0.28, 0.6], [0.18, 0.68], [0, 0.71]], sx: 0.95, sz: 0.95 },
          { kind: 'capsule', shoulder: 0.13, upper: [0.09, 0.078], elbow: 0.074, fore: [0.112, 0.128] },
          { kind: 'capsule', hip: 0.095, thigh: [0.098, 0.09], knee: 0.09, shin: [0.1, 0.112] },
          { kind: 'dome', w: 0.128, h: 0.13, l: 0.19, toe: 0.045 },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, neck: false, face: null, eyes: { y: 0.18, phi: 0.36, r: 0.042, tilt: -0.3, sx: 1.25, sy: 0.7, lift: 0.012, flat: true }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'shell' }),
        view: { yaw: 0.4, elev: 0 },
        model: true, under: ['heart', 'halo', 'ring'], effects: ['heart', 'halo', 'flakes0', 'flakes1', 'flakes2'],
        stuff: () => ({ ice: (() => {
            // one face of broken ice, from its middle (below) to its rim (above): deep blue and wet inside, paler outwards, cracks, frost on the broken edge. Its light is also how rough it is
            const t = skinTexture('iceface', 256, 128, (g, N, r) => { const G = g.createLinearGradient(0, 128, 0, 0); [[0, '#0d4d78'], [0.45, '#1f78a8'], [0.75, '#4fabd2'], [0.9, '#8ccfe8'], [0.955, '#d2f1fc'], [1, '#ffffff']].forEach(([p, c]) => G.addColorStop(p, c)); g.fillStyle = G; g.fillRect(0, 0, N, 128);
              for (let i = 0; i < 34; i++) { let x = r() * N, y = r() * 96; g.strokeStyle = `rgba(${i % 3 ? '205,240,255' : '4,34,60'},${0.25 + r() * 0.45})`; g.lineWidth = 0.6 + r() * 1.8; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (r() - 0.5) * 34, y += r() * 24); g.stroke(); }
              for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(225,248,255,${0.2 + r() * 0.4})`; g.beginPath(); g.arc(r() * N, 30 + r() * 90, 0.6 + r() * 1.6, 0, 7); g.fill(); }
              for (let i = 0; i < 900; i++) { const y = r() * r() * 18; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; g.fillRect(r() * N, y, 1 + r() * 2, 1 + r() * 1.5); } });
            return new THREE.MeshPhysicalMaterial({ map: t, roughnessMap: t, roughness: 0.62, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x0b5c94, emissiveIntensity: 0.18 }); })(),
          deep: new THREE.MeshPhysicalMaterial({ color: 0x1c6f9e, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x0b5c94, emissiveIntensity: 0.18 }), snow: new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.92 }),
          cold: new THREE.MeshBasicMaterial({ color: 0x9fecff }), flake: new THREE.MeshBasicMaterial({ color: 0xe6f8ff }),
          halo: new THREE.MeshBasicMaterial({ map: skinTexture('softdisc', 64, 64, g => { const G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.4, 'rgba(255,255,255,0.45)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); }), color: 0x5fdcff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) }),
        // a heart that beats, three rings of snowflakes that sink and turn round him (closer in where there is little room), spikes that stand up beside him in a doorway, a crown that lies down under a hat
        update(R) {
          const t = skinNow(), b = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 3), P = R.parts; if (!P) return;
          P.heart.scale.setScalar(0.92 + 0.16 * b); P.heart.rotation.y = t * 0.5; P.halo.scale.setScalar(0.8 + 0.35 * b); P.halo.children[0].renderOrder = 3;
          for (let i = 0; i < 3; i++) { const f = P['flakes' + i]; f.rotation.y = t * (0.35 + i * 0.12) * (i & 1 ? -1 : 1); f.position.y = f.userData.home.y + 0.12 * Math.sin(t * 0.6 + i * 2.1); f.scale.setScalar(1 - 0.25 * R.tight); }
          P.crown.scale.y = 1 - 0.8 * R.hat; P.spikesL.rotation.z = -0.95 * R.tight; P.spikesR.rotation.z = 0.95 * R.tight; P.spikesL.scale.x = P.spikesR.scale.x = 1 - 0.3 * R.tight;
        }
      },
      // 9. Diver
      {
        id: 'lake_emerald', name: 'Diver', category: 'nature', priceCents: 249, currency: 'USD', rarity: 'rare',
        blurb: 'A deep-sea diver in a copper helmet with barred windows, a canvas suit and lead boots, with two air tanks.',
        palette: { shell: { color: 0x0f8f82, metalness: 0.1, roughness: 0.35 }, cream: { color: 0xf4ecd6, roughness: 0.6, clearcoat: 0.3 }, cover: { color: 0x3a2a1e, metalness: 0, roughness: 0.65 }, joint: { color: 0x243b3c }, rubber: { color: 0x20262a, roughness: 0.6 }, seam: { color: 0x1a1a1a }, amber: { color: 0xe0962e }, glass: { color: 0x06201f, roughness: 0.05 }, eye: { color: 0x9ffcec }, eyeGlow: { color: 0x2dd4bf, opacity: 0.5 }, led: { color: 0x2dd4bf } },
        shape: _shape({ kind: 'lathe', profile: [[0, -0.03], [0.2, -0.03], [0.215, -0.01], [0.215, 0.05], [0.26, 0.09], [0.315, 0.18], [0.335, 0.28], [0.325, 0.38], [0.285, 0.47], [0.21, 0.545], [0.11, 0.59], [0, 0.6]], sx: 1.02, sz: 1.0 }, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.08, sz: 0.95 }, { kind: 'capsule', shoulder: 0.1, upper: [0.09, 0.084], elbow: 0.08, fore: [0.084, 0.07] }, { kind: 'capsule', hip: 0.108, thigh: [0.116, 0.104], knee: 0.094, shin: [0.1, 0.096] }, { kind: 'box', w: 0.112, h: 0.125, l: 0.19, toe: 0.05, sole: 0.03 }, { ears: 'none', antenna: false, mouth: false, cheeks: false, eyes: { y: 0.27, phi: 0.22, r: 0.048, lift: 0.012 } }),
        view: { yaw: 0.45, elev: 0.06 },
        model: true, under: ['dress'],
        stuff() {
          const plain = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
          return { suit: skinStuff('canvas', 0x17877b), copper: skinStuff('copper', 0xd0784a), brass: plain(0xd9ad4c, 0.26, 0.85), leather: plain(0x6a4022, 0.6), lead: plain(0x5b6066, 0.55, 0.5), tank: plain(0xf0b429, 0.32, 0.15), orange: plain(0xe8662a, 0.6),
            bubble: new THREE.MeshStandardMaterial({ color: 0xd8fbff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45, depthWrite: false }) };
        },
        effects: ['bubble'],
        // air bubbles from the valve at his chin
        update(R) {
          const t = skinNow(), P = R.parts; if (!P) return;
          // (three small ones every six seconds, one after the other, and then none: a single one hanging there looked like a fault)
          for (let i = 0; i < 3; i++) { const p = P['bub' + i], h = p.userData.home, u = (t % 6 - i * 0.28) / 1.9; p.visible = u > 0 && u < 1 && !(R.cab > 0.5); if (!p.visible) continue; p.position.set(h.x - 0.05 * u + 0.018 * Math.sin(u * 14 + i * 2), h.y + 0.62 * u, h.z + 0.05 * u); p.scale.setScalar(Math.min(1, u * 8) * (0.75 + 0.35 * u) * (u > 0.93 ? (1 - u) / 0.07 : 1) + 0.001); }
        }
      },
      // 10. Sunflower
      {
        id: 'sunflower_field', name: 'Sunflower', category: 'nature', priceCents: 499, currency: 'USD', rarity: 'legendary',
        blurb: 'A smiling sunflower, growing out of a flowerpot, with a bee flying round him.',
        palette: { shell: { color: 0x8fd044, roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.6 }, cream: { color: 0xc98036, roughness: 0.85, clearcoat: 0 }, cover: { color: 0x5fb02c, roughness: 0.62 }, joint: { color: 0x76bd38, roughness: 0.72 }, rubber: { color: 0x94551f, roughness: 0.6 }, amber: { color: 0xffb31a, roughness: 0.5 }, seam: { color: 0x4d8f28 }, frame: { color: 0xffae74, roughness: 0.9, metalness: 0, surface: 'terracotta' }, eye: { color: 0x3a1c08 }, eyeGlow: { color: 0xffffff, opacity: 1, blending: THREE.NormalBlending }, led: { color: 0xffd23a }, cheek: { color: 0xff6a5a, opacity: 0.7 } },
        shape: _shape({ kind: 'lathe', profile: [[0, -0.02], [0.14, 0.0], [0.25, 0.08], [0.315, 0.2], [0.33, 0.31], [0.31, 0.42], [0.25, 0.53], [0.14, 0.61], [0, 0.63]], sx: 1.0, sz: 0.72 },
          { kind: 'lathe', profile: [[0, 0.02], [0.11, 0.03], [0.1, 0.14], [0.105, 0.28], [0.13, 0.42], [0.17, 0.53], [0.16, 0.6], [0.08, 0.645], [0, 0.65]], sx: 1.0, sz: 0.92 },
          { kind: 'capsule', shoulder: 0.06, upper: [0.046, 0.04], elbow: 0.042, fore: [0.046, 0.038] },
          { kind: 'capsule', hip: 0.066, thigh: [0.058, 0.05], knee: 0.054, shin: [0.052, 0.05] },
          { kind: 'dome', w: 0.1, h: 0.1, l: 0.15, toe: 0.04, mat: 'cream' },
          { ears: 'none', antenna: false, neck: true, faceFrame: 'cream', face: { yc: 0.3, hy: 0.24, phi: 1.05 }, eyes: { y: 0.33, phi: 0.38, r: 0.08, mouth: 1.9, mouthDy: 0.115, cheek: 1.2, cheekDy: 0.142, lift: 0.024, cheekOut: 0.2 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvis: { profile: [[0, -0.17], [0.15, -0.17], [0.165, -0.15], [0.21, 0.07], [0.245, 0.075], [0.25, 0.09], [0.25, 0.135], [0.235, 0.145], [0.215, 0.135], [0.2, 0.115], [0, 0.125]], sx: 1.0, sz: 0.92 }, pelvisMat: 'frame' }),
        view: { yaw: 0.3, elev: 0.02 },
        model: true, bedUp: 0.05, effects: ['bee', 'beewingL', 'beewingR'], under: ['leaf'], closes: ['petals0', 'petals1', 'petals2'],
        stuff() {
          const both = o => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
          // thin petals: orange at the root, fine veins, the sun shining a little through them
          const petal = skinTexture('sunpetal', 64, 128, (g, N, r) => { const G = g.createLinearGradient(0, 128, 0, 0); [[0, '#ef6f0c'], [0.22, '#ff9a14'], [0.5, '#ffc61e'], [0.8, '#ffdc3c'], [1, '#fff08a']].forEach(([p, c]) => G.addColorStop(p, c)); g.fillStyle = G; g.fillRect(0, 0, 64, 128); for (let i = 0; i < 15; i++) { const x = 4 + i * 4; g.strokeStyle = i % 2 ? 'rgba(232,120,10,0.28)' : 'rgba(255,250,190,0.35)'; g.lineWidth = i === 7 ? 2.2 : 1; g.beginPath(); g.moveTo(32 + (x - 32) * 0.5, 128); g.quadraticCurveTo(x, 70, 32 + (x - 32) * 0.7, 6 + r() * 10); g.stroke(); } });
          return { petal: both({ map: petal, emissive: 0xffffff, emissiveMap: petal, emissiveIntensity: 0.34, roughness: 0.62 }), face: new THREE.MeshStandardMaterial({ color: 0xffe6a8, roughness: 0.8, emissive: 0xffcc78, emissiveIntensity: 0.3 }), daisy: both({ color: 0xffffff, roughness: 0.6 }), clay: new THREE.MeshStandardMaterial({ color: 0xd9703a, roughness: 0.85 }), soil: new THREE.MeshStandardMaterial({ color: 0x5a3416, roughness: 1 }),
            leaf: both({ map: skinTexture('sunleaf', 64, 128, g => { const G = g.createLinearGradient(0, 128, 0, 0); G.addColorStop(0, '#4fa526'); G.addColorStop(1, '#93d94a'); g.fillStyle = G; g.fillRect(0, 0, 64, 128); const E = g.createLinearGradient(0, 0, 64, 0); [[0, 'rgba(226,250,150,0.9)'], [0.16, 'rgba(226,250,150,0)'], [0.84, 'rgba(226,250,150,0)'], [1, 'rgba(226,250,150,0.9)']].forEach(([p, c]) => E.addColorStop(p, c)); g.fillStyle = E; g.fillRect(0, 0, 64, 128); g.strokeStyle = 'rgba(232,252,170,0.85)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(32, 128); g.lineTo(32, 0); g.stroke(); g.lineWidth = 1.2; for (let y = 118; y > 12; y -= 15) { g.beginPath(); g.moveTo(32, y); g.lineTo(2, y - 24); g.moveTo(32, y); g.lineTo(62, y - 24); g.stroke(); } }), roughness: 0.65 }),
            fur: new THREE.MeshStandardMaterial({ map: skinTexture('bee', 16, 64, g => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#1d1408' : '#ffbf1a'; g.fillRect(0, i * 11, 16, 11); } }), roughness: 0.9 }), gauze: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }) };
        },
        // petals that breathe, and close where there is little room or a hat goes on; a bee that circles him
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          // (as he lies down, and under a cab's roof, they close forward round his face as a flower's do at night, and open as he gets up)
          const cab = R.cab || 0, c = R.closed = (R.closed || 0) + (cab - (R.closed || 0)) * (1 - Math.exp(-dt * (R.lies > 0.02 ? 1.7 : 5))), shut = (1 - 0.28 * R.tight * (1 - R.hat) - 0.32 * R.hat) * (1 - c) + (0.74 + 0.2 * (R.lies || 0)) * c, was = 1 - 0.28 * R.tight * (1 - R.hat) - 0.32 * R.hat - 0.2 * cab;
          for (let i = 0; i < 3; i++) { const p = P['petals' + i], k = (1 + 0.025 * Math.sin(t * 1.3 + i) * (1 - 0.6 * c)) * (i === 2 ? was + (shut - was) * (R.lies || 0) : shut); p.scale.set(k, k, 1 + 0.6 * R.tight * (1 - c)); skinRingClose(p, [0.282, 0.282, 0.25][i], [0, -0.05, -0.12][i], c * (1.4 - 0.28 * (R.lies || 0)) * [0.92, 1, 0.8][i]); p.rotation.z = 0.02 * Math.sin(t * 0.8 + i * 1.7) * (1 + run); }
          const a = t * 1.5; P.bee.position.set(Math.cos(a) * (0.72 + 0.1 * Math.sin(t * 2.3)), 1.32 + 0.12 * Math.sin(t * 1.9), Math.sin(a) * 0.72); P.bee.rotation.set(0, -a, 0.2 * Math.sin(t * 5)); P.beewingL.rotation.z = -0.7 * Math.sin(t * 60); P.beewingR.rotation.z = 0.7 * Math.sin(t * 60);
        }
      },
      // 11. Movie Camera
      {
        id: 'sunset_studio', name: 'Movie Camera', category: 'la', priceCents: 699, currency: 'USD', rarity: 'legendary',
        blurb: 'A gold robot with a film camera for a head, two turning reels and a red cape.',
        palette: { shell: { color: 0xf0b63a, metalness: 1, roughness: 0.17, clearcoat: 0.8, clearcoatRoughness: 0.05 }, cream: { color: 0xffe6a6, metalness: 0.9, roughness: 0.24, clearcoat: 0.6 }, cover: { color: 0x17181c, metalness: 0.5, roughness: 0.4 }, joint: { color: 0x24262b, metalness: 0.5, roughness: 0.4 }, rubber: { color: 0x141518 }, seam: { color: 0x8a5c10 }, amber: { color: 0xf0b63a, metalness: 1, roughness: 0.2 }, glass: { color: 0x0a0714, metalness: 0.3, roughness: 0.03 }, eye: { color: 0xbfe6ff }, eyeGlow: { color: 0x7a5cff, opacity: 0.6 }, led: { color: 0xff3020 } },
        shape: _shape({ kind: 'box', w: 0.3, h: 0.36, d: 0.5, r: 0.05 },
          { kind: 'lathe', profile: [[0, -0.02], [0.12, 0], [0.14, 0.08], [0.17, 0.22], [0.225, 0.38], [0.235, 0.47], [0.2, 0.56], [0.12, 0.63], [0, 0.65]], sx: 1.08, sz: 0.8 },
          { kind: 'capsule', shoulder: 0.085, upper: [0.062, 0.05], elbow: 0.05, fore: [0.06, 0.042] },
          { kind: 'capsule', hip: 0.08, thigh: [0.09, 0.066], knee: 0.062, shin: [0.072, 0.048] },
          { kind: 'dome', w: 0.088, h: 0.085, l: 0.17, toe: 0.05 },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, face: null, eyes: { y: 0.18, x: 0, r: 0.075, one: true, lift: 0.155 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'shell' }),
        view: { yaw: 0.65, elev: 0.05 },
        model: true, hood: [1, 1, 1.32], under: ['dress'],
        stuff() {
          const film = skinTexture('film', 256, 32, g => { g.fillStyle = '#15161a'; g.fillRect(0, 0, 256, 32); for (let i = 0; i < 8; i++) { const G = g.createLinearGradient(i * 32, 6, i * 32, 26); G.addColorStop(0, ['#ff8a4a', '#ffb347', '#e85a6a', '#7a5cff'][i % 4]); G.addColorStop(1, '#3a1a4a'); g.fillStyle = G; g.fillRect(i * 32 + 3, 7, 26, 18); g.fillStyle = '#f4ead0'; for (let k = 0; k < 4; k++) { g.fillRect(i * 32 + 2 + k * 8, 2, 4, 3); g.fillRect(i * 32 + 2 + k * 8, 27, 4, 3); } } });
          return { film: new THREE.MeshStandardMaterial({ map: film, emissiveMap: film, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.3, side: THREE.DoubleSide }), gem: new THREE.MeshStandardMaterial({ color: 0xfff0b8, metalness: 0.9, roughness: 0.12, emissive: 0xffc040, emissiveIntensity: 0.6 }), rec: new THREE.MeshBasicMaterial({ color: 0xff2a1a }),
            silk: new THREE.MeshStandardMaterial({ color: 0x8c0c1a, roughness: 0.45 }), velvet: skinStuff('terry', 0x9c0f1e, { side: THREE.DoubleSide, sheen: 1, sheenColor: new THREE.Color(0xff5a5a), sheenRoughness: 0.35 }) };
        },
        // the reels wind (faster as he runs), the crank turns, the recording light blinks; the reels fold down under a hat
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return; R.wind = (R.wind || 0) + dt * (0.9 + run * 3);
          P.reel0.rotation.x = R.wind * 1.15; P.reel1.rotation.x = R.wind * 0.95; P.crank.rotation.x = -R.wind * 1.6; P.rec.visible = t % 1.2 < 0.75;
          P.reels.scale.setScalar(1 - 0.72 * R.hat); P.reels.position.y = P.reels.userData.home.y - 0.12 * R.hat;
        }
      },
      // 12. Detective
      {
        id: 'hollywood_noir', name: 'Detective', category: 'la', priceCents: 399, currency: 'USD', rarity: 'epic',
        blurb: 'A detective in a belted trench coat and a tilted hat, with a monocle and a big magnifying glass.',
        palette: { shell: { color: 0x2c3444, metalness: 0.35, roughness: 0.32 }, cream: { color: 0xf8fafc, roughness: 0.28 }, cover: { color: 0x020617 }, eye: { color: 0xe2e8f0 }, eyeGlow: { color: 0xf8fafc }, led: { color: 0xcbd5e1 } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.12, sz: 0.96 }, { kind: 'capsule', shoulder: 0.102, upper: [0.094, 0.086], elbow: 0.08, fore: [0.084, 0.088] }, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { ears: 'none', antenna: false, mouth: false }),
        model: true, hood: [1, 1, 1.04], under: ['dress'],
        stuff() { const plain = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
          return { coat: skinStuff('canvas', 0xb08d5c), coatcloth: skinStuff('canvas', 0xb08d5c, { side: THREE.DoubleSide }), felt: skinStuff('wool', 0x4a3a2c), trousers: plain(0x3a3d45, 0.8), leather: plain(0x5a341c, 0.5), gold: plain(0xe0b04a, 0.26, 0.9), red: new THREE.MeshStandardMaterial({ color: 0xb01c24, roughness: 0.5, side: THREE.DoubleSide }), polish: plain(0x17110d, 0.22),
            pane: new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }) }; },
        // the magnifying glass swings on his belt; the hat is pressed down under a hood
        update(R) {
          const t = skinNow(), run = skinStride(R), P = R.parts, q = R.seat; if (!P) return;
          P.lens.rotation.set(-1.35 * q + 0.1 * Math.sin(t * 2) * (0.3 + run * 2.4), 0, 0.04 * Math.sin(t * 1.3)); P.lens.scale.setScalar(1 - 0.25 * Math.max(q, R.tight)); P.hat.scale.set(1 - 0.22 * R.hat, 1 - 0.74 * R.hat, 1 - 0.22 * R.hat);
        }
      },
      // 13. Surfer
      {
        id: 'pacific_surfer', name: 'Surfer', category: 'la', priceCents: 299, currency: 'USD', rarity: 'rare',
        blurb: 'A surfer with sun-bleached hair, flowered shorts and sandals, and a surfboard on his back.',
        palette: { shell: { color: 0x17b6cf, roughness: 0.3 }, cream: { color: 0xf6ead0, roughness: 0.5, clearcoat: 0.2 }, cover: { color: 0x1c4560, metalness: 0.05, roughness: 0.6 }, joint: { color: 0x26343f }, rubber: { color: 0x20262c }, seam: { color: 0x0d4e5c }, frame: { color: 0xc9d2d8, metalness: 0.7, roughness: 0.35 }, glass: { color: 0x07141c }, eye: { color: 0xfef0a0 }, eyeGlow: { color: 0xfde047 }, led: { color: 0x22d3ee } },
        shape: _shape({ ...KELO_SHAPE_CLASSIC.head, sx: 1.08 }, KELO_SHAPE_CLASSIC.torso, { kind: 'capsule', shoulder: 0.09, upper: [0.082, 0.07], elbow: 0.056, fore: [0.064, 0.05] }, { kind: 'capsule', hip: 0.112, thigh: [0.125, 0.14], knee: 0.076, shin: [0.084, 0.07] }, { kind: 'box', w: 0.09, h: 0.09, l: 0.17, toe: 0.04, sole: 0.03 }, { ears: 'none', antenna: false, face: { yc: 0.265, hy: 0.2, phi: 1.1 }, eyes: { y: 0.285, phi: 0.36, r: 0.056, cheek: 0.8, cheekOut: 0.05 } }),
        view: { yaw: 0.5, elev: 0.05 },
        model: true, under: ['dress'],
        stuff() {
          const flower = (g, x, y, q, c, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = c; for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 0.4); g.beginPath(); g.ellipse(0, -q * 0.62, q * 0.36, q * 0.52, 0, 0, 7); g.fill(); } g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, q * 0.17, 0, 7); g.fill(); g.strokeStyle = '#ffd23a'; g.lineWidth = q * 0.09; g.beginPath(); g.moveTo(0, 0); g.lineTo(q * 0.3, -q * 0.5); g.stroke(); g.restore(); };
          const shorts = skinTexture('surf-shorts', 256, 256, (g, N, r) => { g.fillStyle = '#f0563f'; g.fillRect(0, 0, N, N); for (let i = 0; i < 7; i++) { const x = [40, 170, 105, 230, 30, 150, 215][i], y = [40, 30, 115, 120, 165, 200, 215][i]; for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) { g.fillStyle = '#b83224'; g.beginPath(); g.ellipse(x + ox + 26, y + oy + 18, 24, 8, 0.6, 0, 7); g.ellipse(x + ox - 26, y + oy + 16, 24, 8, -0.6, 0, 7); g.fill(); flower(g, x + ox, y + oy, 30, i % 3 ? '#fff3df' : '#ffc06a', i); } } });
          const board = skinTexture('surf-board', 256, 1024, (g, W, r) => { const G = g.createLinearGradient(0, 0, 0, 1024); [[0, '#ff4f8a'], [0.32, '#ff7a4a'], [0.55, '#ffc24a'], [0.72, '#ffe9b0'], [1, '#fff6e0']].forEach(([a, c]) => G.addColorStop(a, c)); g.fillStyle = G; g.fillRect(0, 0, W, 1024); for (let i = 0; i < 5; i++) { g.strokeStyle = ['#0e7d95', '#17b6cf', '#7fe0ea', '#17b6cf', '#0e7d95'][i]; g.lineWidth = 15; g.beginPath(); for (let x = -10; x <= W + 10; x += 8) g.lineTo(x, 800 + i * 20 + Math.sin(x / 26) * 14 - x * 0.25); g.stroke(); } flower(g, 88, 300, 62, '#ffffff', 0.3); flower(g, 172, 420, 48, '#fff0f4', 1); flower(g, 90, 520, 36, '#ffffff', 2); g.fillStyle = '#8a5a34'; g.fillRect(W / 2 - 3, 0, 6, 1024); });
          const plain = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
          return { vest: plain(0x1376b8, 0.55), coral: plain(0xf0563f, 0.5), sun: plain(0xffcf3a, 0.45), string: plain(0xfaf3e2, 0.8), shellwhite: plain(0xfffaf0, 0.3), hair: plain(0xf2cf73, 0.62), mirror: new THREE.MeshPhysicalMaterial({ color: 0xff8a3a, metalness: 0.8, roughness: 0.08, clearcoat: 1 }),
            shorts: Object.assign(skinStuff('cotton', 0xffffff), { map: shorts }), boardart: new THREE.MeshPhysicalMaterial({ map: board, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }) };
        },
        // his board swings a little with his step, and slides up out of the way of a seat
        update(R) {
          const P = R.parts; if (!P) return; const b = P.board, h = b.userData.home, run = R.lLeg ? R.lLeg.rotation.x - R.rLeg.rotation.x : 0;
          b.rotation.z = 0.05 * run; b.position.y = h.y + 0.26 * R.seat;
        }
      },
      // 14. Roller Disco
      {
        id: 'venice_pastel', name: 'Roller Disco', category: 'la', priceCents: 549, currency: 'USD', rarity: 'legendary',
        blurb: 'A mirror ball for a head, a boombox for a chest, flared trousers and roller skates.',
        palette: { shell: { color: 0xff9ecb, metalness: 0.1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 }, cream: { color: 0x9fe8e0, roughness: 0.3, clearcoat: 0.8 }, cover: { color: 0x7a4fd0, roughness: 0.4 }, joint: { color: 0x4a2f86, roughness: 0.5 }, rubber: { color: 0x2c1d4e }, amber: { color: 0xfff08a, roughness: 0.4 }, glass: { color: 0x1a0f33 }, visor: { color: 0xff9ae6, opacity: 0.2 }, eye: { color: 0xfff6a0 }, eyeGlow: { color: 0xff6ad8, opacity: 0.55 }, led: { color: 0xff6ad8 } },
        shape: _shape({ kind: 'lathe', profile: skinBallHead(0.31, 0.0, 1.0), sx: 1, sz: 1 },
          { kind: 'box', w: 0.5, h: 0.44, d: 0.27, r: 0.07 },
          { kind: 'capsule', shoulder: 0.08, upper: [0.06, 0.056], elbow: 0.052, fore: [0.058, 0.05] },
          { kind: 'capsule', hip: 0.086, thigh: [0.09, 0.068], thighMat: 'cover', knee: 0.066, shin: [0.066, 0.075], shinMat: 'cover' },
          { kind: 'box', w: 0.092, h: 0.09, l: 0.17, toe: 0.04, sole: 0.016, lift: 0.052, toeH: 0.66, shaft: 0.13 },
          { ears: 'none', antenna: false, mouth: true, cheeks: true, face: { yc: 0.31, hy: 0.13, phi: 1.1 }, faceFrame: 'cream', eyes: { y: 0.33, phi: 0.33, r: 0.062, lift: 0.036, mouthDy: 0.1, cheekOut: 0.1, cheek: 0.8 }, belly: { yc: 0.22, w: 0.001, h: 0.001, hy: 0.001 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'cover' }),
        view: { yaw: 0.35, elev: 0.03 },
        model: true, under: ['dress'],
        stuff() {
          const lit = c => skinGlow(c, 1), mirror = (c, r) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, emissive: 0x7a5a90, emissiveIntensity: 0.34 });
          return { chrome: new THREE.MeshStandardMaterial({ color: 0xe8e4f4, metalness: 1, roughness: 0.14 }), satin: new THREE.MeshPhysicalMaterial({ color: 0x8a5ae6, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffa8f0), side: THREE.DoubleSide }),
            mirror0: mirror(0xffffff, 0.06), mirror1: mirror(0xffc4ea, 0.08), mirror2: mirror(0xbdf2ff, 0.05), glow: lit(0xff6ad8), bar0: lit(0x4affc8), bar1: lit(0xff7ae0), bar2: lit(0xffe45a), wheel0: lit(0xffe45a), wheel1: lit(0x5affea) };
        },
        // the ball turns, the speakers thump, the level lights dance, the tape winds, the skates roll with his step
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts, beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 6); if (!P) return; R.roll = (R.roll || 0) + dt * run * 16;
          P.ball.rotation.y = t * 0.7; for (const s of ['L', 'R']) { P['cone' + s].position.z = P['cone' + s].userData.home.z + 0.012 * beat; P['spool' + s].rotation.z = -t * 2; for (const k of [0, 1]) P['wheels' + k + s].rotation.x = R.roll; }
          for (let i = 0; i < 3; i++) P['bar' + i].scale.y = 0.16 + 0.84 * Math.abs(Math.sin(t * (2.3 + i * 0.71) + i * 1.9)) * (0.55 + 0.45 * beat);
        }
      },
      // 15. Taxi
      {
        id: 'kuber_vip', name: 'Taxi', category: 'la', priceCents: 599, currency: 'USD', rarity: 'legendary',
        blurb: 'A yellow taxi on two legs, with doors for wings, headlights and a lit Kuber sign.',
        palette: { shell: { color: 0xffc414, metalness: 0.15, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }, cream: { color: 0x14161b, metalness: 0.4, roughness: 0.2, clearcoat: 1 }, cover: { color: 0x14161b, metalness: 0.4, roughness: 0.25 }, joint: { color: 0x202329, roughness: 0.6 }, rubber: { color: 0x121317 }, seam: { color: 0x7a5a08 }, amber: { color: 0xdfe5ec, metalness: 1, roughness: 0.15 }, glass: { color: 0x0a1420, roughness: 0.03 }, eye: { color: 0xc8f2ff }, eyeGlow: { color: 0x4fc8ff, opacity: 0.5 }, led: { color: 0xffb020 } },
        shape: _shape({ kind: 'box', w: 0.52, h: 0.34, d: 0.42, r: 0.1 }, { kind: 'box', w: 0.46, h: 0.5, d: 0.3, r: 0.08 },
          { kind: 'capsule', shoulder: 0.09, upper: [0.066, 0.056], upperMat: 'cover', elbow: 0.056, fore: [0.076, 0.062] },
          { kind: 'capsule', hip: 0.09, thigh: [0.088, 0.074], thighMat: 'cover', knee: 0.072, shin: [0.084, 0.09] },
          { kind: 'box', w: 0.104, h: 0.1, l: 0.19, toe: 0.05, sole: 0.026, toeH: 0.62, mat: 'cream' },
          { ears: 'none', antenna: false, mouth: true, cheeks: false, face: { yc: 0.185, w: 0.44, h: 0.23 }, faceFrame: 'amber', eyes: { y: 0.2, x: 0.1, r: 0.058, mouthDy: 0.085 }, belly: { yc: 0.22, w: 0.001, h: 0.001, hy: 0.001 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvisMat: 'cover' }),
        view: { yaw: 0.45, elev: 0.05 },
        model: true, wide: true, under: ['front', 'dress'],
        stuff() {
          const lit = c => new THREE.MeshBasicMaterial({ color: c }), check = skinTexture('chequer', 128, 32, g => { for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#111318' : '#f6f7f9'; g.fillRect(x * 16, y * 16, 16, 16); } });
          const plate = (t, bg, fg) => skinTexture('plate' + t + bg, 256, 96, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, 244, 84); g.fillStyle = fg; g.font = 'bold 66px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 52, 226); });
          return { lamp: lit(0xfff4cf), tail: lit(0xe0201a), turn: lit(0x6a3204), sign: lit(0xffc93a), kuber: new THREE.MeshBasicMaterial({ map: plate('KUBER', '#ffd95a', '#20180a') }), chequer: new THREE.MeshStandardMaterial({ map: check, roughness: 0.3 }), plate: new THREE.MeshStandardMaterial({ map: plate('VIP 1', '#f4f6f8', '#14161b'), roughness: 0.5 }) };
        },
        // the sign glows, an indicator blinks (left, then right), the wipers sweep now and then, his doors beat like wings and close where there is little room, his wheels roll with his step
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), k = 0.86 + 0.14 * Math.sin(t * 2.4), P = R.parts; if (!P) return; R.roll = (R.roll || 0) + dt * run * 9;
          P.sign.children.forEach(m => { const s = m.material.userData.slot; if (s === 'sign') m.material.color.setRGB(k, k * 0.58, k * 0.05); else if (s === 'kuber') m.material.color.setScalar(0.9 + 0.1 * k); });
          const on = t * 1.4 % 1 < 0.5, side = Math.floor(t / 6) % 2; P.turnL.scale.setScalar(on && !side ? 1.12 : 1); P.turnR.scale.setScalar(on && side ? 1.12 : 1);
          ['turnL', 'turnR'].forEach((n, i) => { const m = P[n].children[0]; if (!R[n]) { R[n] = m.material = m.material.clone(); m.material.userData.slot = 'turn'; } m.material.color.setHex(on && side === i ? 0xffa020 : 0x6a3204); });
          const w = t % 9 < 1.6 ? 0.5 - 0.5 * Math.cos(t % 9 / 1.6 * Math.PI * 4) : 0; P.wiperL.rotation.z = P.wiperR.rotation.z = 1.35 - 1.7 * w; P.wheelL.rotation.x = P.wheelR.rotation.x = R.roll;
          for (const [n, s] of [['L', -1], ['R', 1]]) P['door' + n].rotation.set(0, s * (0.42 + 0.1 * Math.sin(t * (1.4 + run * 5)) * (1 - R.tight) + 1.02 * R.tight), s * (0.16 + run * 0.12) * (1 - R.tight));
          P.sign.scale.y = 1 - 0.85 * R.hat; P.sign.position.y = P.sign.userData.home.y - 0.05 * R.hat;
        }
      },
      // 16. Northern Lights
      {
        id: 'aurora_borealis', name: 'Northern Lights', category: 'cosmic', priceCents: 649, currency: 'USD', rarity: 'legendary',
        blurb: 'A slim robot with one eye, an ice crown and green and purple lights flowing behind him.',
        palette: { shell: { color: 0x1a5680, metalness: 0.5, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }, cream: { color: 0x9ff5e0, metalness: 0.2, roughness: 0.15, clearcoat: 1 }, cover: { color: 0x2a4a86, metalness: 0.6, roughness: 0.28 }, joint: { color: 0x2ad6a8, roughness: 0.4, emissive: 0x1fd6a0, emissiveIntensity: 0.6 }, rubber: { color: 0x0a1a2c }, amber: { color: 0x7dffd8, emissive: 0x2affb8, emissiveIntensity: 1 }, glass: { color: 0x04101a }, eye: { color: 0xc8fff0 }, eyeGlow: { color: 0x34f5b0, opacity: 0.7 }, led: { color: 0xa78bfa } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.02], [0.05, 0.03], [0.15, 0.16], [0.27, 0.34], [0.33, 0.45], [0.31, 0.51], [0.2, 0.57], [0, 0.6]], sx: 1.0, sz: 0.72 },
          { kind: 'lathe', profile: [[0, -0.02], [0.085, 0], [0.1, 0.1], [0.11, 0.24], [0.15, 0.38], [0.215, 0.5], [0.23, 0.56], [0.15, 0.62], [0, 0.64]], sx: 1.05, sz: 0.76 },
          { kind: 'capsule', shoulder: 0.066, upper: [0.044, 0.036], elbow: 0.042, fore: [0.05, 0.036] },
          { kind: 'capsule', hip: 0.066, thigh: [0.064, 0.05], knee: 0.05, shin: [0.05, 0.062] },
          { kind: 'ball', w: 0.078, h: 0.09, l: 0.17, toe: 0.05 },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, face: { yc: 0.4, hy: 0.1, phi: 0.95 }, faceFrame: 'cream', eyes: { y: 0.4, phi: 0, r: 0.075, one: true, sx: 1.5, lift: 0.026 }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvis: { profile: [[0, -0.12], [0.06, -0.11], [0.12, -0.04], [0.12, 0.03], [0.09, 0.09], [0, 0.1]], sx: 1.15, sz: 0.85 }, pelvisMat: 'shell' }),
        view: { yaw: 0.4, elev: 0.02 },
        model: true, under: ['plates'], effects: ['veil', 'veil0', 'veil1', 'veil2'],
        stuff() {
          // the curtain: rays of light, green at the hem, violet and gone at the top
          const veil = skinTexture('aurora', 256, 128, (g, N, r) => {
            for (let x = 0; x < N; x++) { const k = 0.45 + 0.3 * Math.sin(x * 0.0491) + 0.25 * Math.sin(x * 0.1718 + 1) * Math.sin(x * 0.0245), a = Math.max(0.1, Math.min(1, k + (r() - 0.5) * 0.3)), G = g.createLinearGradient(0, 128, 0, 0);
              [[0, `rgba(190,255,225,0)`], [0.05, `rgba(200,255,225,${a})`], [0.2, `rgba(50,255,165,${a})`], [0.5, `rgba(40,205,215,${a * 0.75})`], [0.78, `rgba(150,95,255,${a * 0.6})`], [1, 'rgba(210,80,255,0)']].forEach(([p, c]) => G.addColorStop(p, c)); g.fillStyle = G; g.fillRect(x, 0, 1, 128); }
          });
          return { veil: skinLit(veil, { transparent: true, depthWrite: false, opacity: 0.95 }), glow: skinGlow(0x5dffc8, 1), frost: new THREE.MeshPhysicalMaterial({ color: 0xe4fff8, roughness: 0.12, clearcoat: 1, emissive: 0x2affc0, emissiveIntensity: 0.16 }),
            crystal: new THREE.MeshPhysicalMaterial({ color: 0xc8fff2, metalness: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x2affc0, emissiveIntensity: 0.28 }) };
        },
        // the curtains wave, and draw in where there is little room; the antlers lie back under a hat
        update(R) {
          const t = skinNow(), run = skinStride(R);
          const P0 = R.parts; if (!P0) return;
          P0.crown.scale.y = 1 - 0.85 * R.hat; P0.antlers.scale.set((1 - 0.18 * R.tight) * (1 - 0.25 * R.hat), 1 - 0.75 * R.hat, 1); P0.antlers.rotation.x = -0.5 * R.hat;
          [0, 1, 2].forEach(i => {
            const m = P0['veil' + i], W = m.userData.wave || (m.userData.wave = { ph: [0, 2.2, 4.1][i], rad: [0.44, 0.62, 0.4][i] }); m.renderOrder = 3 + i; m.scale.setScalar(1 - 0.3 * R.tight); if (i === 2) m.position.y = 0.2 * R.tight;
            const P = m.geometry.attributes.position; if (W.geo !== m.geometry) { W.geo = m.geometry; W.base = P.array.slice(); }
            const A = P.array, B = W.base, uv = m.geometry.attributes.uv.array;
            for (let i = 0, j = 0; i < A.length; i += 3, j += 2) { const u = uv[j], v = uv[j + 1], d = 0.055 * Math.sin(u * 13 + t * 1.5 + W.ph) + 0.035 * Math.sin(u * 29 - t * 2.1 + W.ph), q = 1 + d / W.rad * (0.5 + v * 0.5); A[i] = B[i] * q; A[i + 2] = B[i + 2] - Math.abs(d) * 0.8 - run * 0.16 * (1 - v); }
            P.needsUpdate = true; m.material.opacity = 0.82 + 0.16 * Math.sin(t * 0.9 + W.ph);
          });
        }
      },
      // 17. Phoenix
      {
        id: 'solar_flare', name: 'Phoenix', category: 'cosmic', priceCents: 649, currency: 'USD', rarity: 'legendary',
        blurb: 'A fire bird with a gold beak, a flame crest and big feathered wings.',
        palette: { shell: { color: 0xa81a10, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }, cream: { color: 0xffb52e, metalness: 0.85, roughness: 0.24, clearcoat: 0 }, cover: { color: 0x5a0f0a, metalness: 0.4, roughness: 0.4 }, joint: { color: 0x3a0d08, roughness: 0.5 }, amber: { color: 0xffc23a, emissive: 0xff8a00, emissiveIntensity: 1 }, glass: { color: 0x1c0503 }, eye: { color: 0xfff2b0 }, eyeGlow: { color: 0xff9a1a, opacity: 0.6 }, led: { color: 0xffc23a } },
        shape: _shape({ kind: 'lathe', profile: [[0, -0.02], [0.13, 0], [0.22, 0.08], [0.27, 0.2], [0.28, 0.3], [0.24, 0.42], [0.16, 0.52], [0.07, 0.6], [0, 0.63]], sx: 1.0, sz: 1.1 },
          { kind: 'lathe', profile: [[0, 0], [0.12, 0.01], [0.17, 0.08], [0.21, 0.2], [0.26, 0.34], [0.27, 0.44], [0.23, 0.54], [0.14, 0.62], [0, 0.65]], sx: 0.98, sz: 1.0 },
          { kind: 'capsule', shoulder: 0.085, upper: [0.066, 0.05], elbow: 0.05, fore: [0.058, 0.044] },
          { kind: 'capsule', hip: 0.1, thigh: [0.12, 0.066], knee: 0.058, shin: [0.052, 0.04], shinMat: 'cream' },
          { kind: 'ball', w: 0.07, h: 0.075, l: 0.1, toe: 0.02, mat: 'cream' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, face: null, eyes: { y: 0.33, phi: 0.52, r: 0.075, tilt: -0.25, sy: 1.1, lift: 0.014, flat: true }, belly: { yc: 0.3, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 } }),
        view: { yaw: 0.45, elev: 0.02 },
        model: true, wide: true, hood: [1.02, 1.05, 1.3], under: ['plume', 'sun'],
        stuff(M) {
          const run = skinRamp('fire', [[0, '#7a0a04'], [0.25, '#e2330a'], [0.55, '#ff8a10'], [0.85, '#ffd84a'], [1, '#fff6c8']]);
          return { gold: M.cream, fire: skinLit(run), star: skinGlow(0xffe27a, 1),
            plume: new THREE.MeshStandardMaterial({ map: run, emissiveMap: run, emissive: 0xffffff, emissiveIntensity: 0.38, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide }) };
        },
        // wings that beat slowly, open as he runs and fold on his back when he sits, kneels or works low; the crest and tail move with them
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          const f = R.tight, b = Math.sin(t * (1.6 + run * 2)) * (1 - f);
          for (const [n, s] of [['L', -1], ['R', 1]]) {
            P['wing' + n].rotation.set(0.05 - 0.05 * f, s * (0.5 + 0.14 * b - 0.36 * f), s * (0.08 * b + 0.04 - 0.1 * f)); P['wing' + n].scale.x = 1 - 0.5 * f;
            P['tip' + n].rotation.set(0, s * (0.12 * b + 0.1 * f), s * (0.06 * b - 1.35 * f));
          }
          for (let i = 0; i < 3; i++) { const g = P['crest' + i]; const q = 1 - R.hat * 0.72; g.scale.set(1, (1 + 0.07 * Math.sin(t * 7 + i * 2.1)) * q, q * (1 - 0.3 * R.tight)); g.rotation.set(-0.7 * R.hat, 0, 0.05 * Math.sin(t * 4.3 + i)); }
          const q = R.seat; P.tail.scale.setScalar(1 - 0.35 * q); P.tail.rotation.set((0.28 - 0.3 * run - 0.9 * f) * (1 - q) + 2.15 * q + 0.04 * Math.sin(t * 1.4), 0, 0.06 * Math.sin(t * 1.1));
        }
      },
      // 18. Boombox
      {
        id: 'cyber_synth', name: 'Boombox', category: 'cosmic', priceCents: 399, currency: 'USD', rarity: 'epic',
        blurb: 'A walking boombox: speakers that thump, a tape that winds, dancing lights and a neon visor.',
        palette: { shell: { color: 0xdb2777, metalness: 0.58, roughness: 0.24 }, cream: { color: 0x22d3ee, roughness: 0.28 }, cover: { color: 0x1e1b4b }, frame: { color: 0xd7dde8, metalness: 0.9, roughness: 0.2 }, joint: { color: 0x2a2547 }, eye: { color: 0x22d3ee }, eyeGlow: { color: 0x06b6d4 }, led: { color: 0xf472b6 } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, { kind: 'box', w: 0.64, h: 0.62, d: 0.34 }, KELO_SHAPE_CLASSIC.arm, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { ears: 'none', antenna: false, face: null, mouth: false, cheeks: false, eyes: { y: 0.29, phi: 0.4, r: 0.062, lift: 0.022 } }),
        model: true, wide: true, hood: [1.2, 1.06, 1.12], under: ['dress'],
        stuff: () => ({ cyan: skinGlow(0x22e0f5, 1), pink: skinGlow(0xff6ac0, 1), green: skinGlow(0x4aff9a, 1), yellow: skinGlow(0xffe45a, 1) }),
        // the speakers thump and the lights dance to one beat (two a second), the tape winds, the aerials sway and slide in where there is little room
        update(R, dt = 1 / 60) {
          const t = skinNow(), run = skinStride(R), P = R.parts, f = R.tight; if (!P) return; const k = t * 2 % 1, beat = Math.exp(-k * 7); R.tape = (R.tape || 0) + dt * (1.6 + run * 5);
          for (const [n, s] of [['L', -1], ['R', 1]]) { P['cone' + n].position.z = P['cone' + n].userData.home.z + 0.014 * beat; P['cone' + n].scale.setScalar(1 + 0.03 * beat); P['reel' + n].rotation.z = -R.tape; P['aerial' + n].rotation.set(-0.12 - 0.1 * run, 0, -s * (0.42 - 0.36 * f) + 0.04 * Math.sin(t * 3 + s)); P['aerial' + n].scale.y = 1 - 0.55 * f; }
          for (let i = 0; i < 5; i++) P['bar' + i].scale.y = Math.max(0.12, Math.min(1, 0.3 + 0.5 * beat * (1 - Math.abs(i - 1.5) * 0.18) + 0.3 * Math.abs(Math.sin(t * (2.1 + i * 0.9) + i))));
        }
      },
      // 19. Wizard
      {
        id: 'nebula_violet', name: 'Wizard', category: 'cosmic', priceCents: 349, currency: 'USD', rarity: 'epic',
        blurb: 'An old wizard in a starry robe and a bent hat, with a long white beard and a crystal staff.',
        palette: { shell: { color: 0x6d28d9, metalness: 0.6, roughness: 0.26 }, cream: { color: 0xe9d5ff, roughness: 0.35 }, cover: { color: 0x2e1065 }, eye: { color: 0xf9a8d4 }, eyeGlow: { color: 0xf472b6 }, led: { color: 0xa78bfa } },
        shape: _shape(KELO_SHAPE_CLASSIC.head, { ...KELO_SHAPE_CLASSIC.torso, sx: 1.1, sz: 0.93 }, { kind: 'capsule', shoulder: 0.1, upper: [0.09, 0.088], elbow: 0.084, fore: [0.12, 0.15] }, KELO_SHAPE_CLASSIC.leg, KELO_SHAPE_CLASSIC.boot, { ears: 'none', antenna: false, mouth: false }),
        model: true, wide: true, hood: [1.02, 1, 1.08], under: ['dress'],
        stuff() { const plain = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
          return { robe: plain(0x4a1f9e, 0.72), robecloth: skinStuff('wool', 0x4a1f9e, { side: THREE.DoubleSide }), purple: plain(0x2e1065, 0.6), gold: plain(0xe8b84a, 0.28, 0.85), white: plain(0xf4f1ea, 0.85), wood: plain(0x5b3a20, 0.8), led: skinGlow(0xfde58a, 1), pink: skinGlow(0xff6ad0, 1), green: skinGlow(0x5ef08a, 1) }; },
        // the beard sways with his step and hangs down on his chest behind a steering wheel, the hat lies down under a hood, the staff stands straight up where there is little room
        update(R) {
          const t = skinNow(), run = skinStride(R), P = R.parts, f = R.tight, h = R.hat; if (!P) return;
          P.beard.rotation.set(-0.5 * h * (1 - (R.cab || 0)) - 0.12 * run + 0.03 * Math.sin(t * 1.6), 0, 0.05 * Math.sin(t * 1.1) * (1 + run)); { const b = Math.max(R.cab || 0, R.seat || 0); P.beard.scale.set(1, 1 - 0.35 * h * (1 - b) - 0.55 * b, 1 - 0.25 * b); }   // (seated it lies gathered on his chest, over the wheel)
         
          P.hat.rotation.set(0.02 * Math.sin(t * 1.2), 0, 0.03 * Math.sin(t * 0.9) * (1 + run)); P.hat.scale.set(1 - 0.18 * h - 0.12 * f * (1 - h), 1 - 0.2 * f - 0.72 * h, 1 - 0.18 * h - 0.12 * f * (1 - h));
          P.staff.rotation.z = -0.4 * f; P.staff.position.y = P.staff.userData.home.y + 0.3 * R.seat; P.staff.scale.setScalar(1 - 0.12 * f - 0.2 * R.seat);
        }
      },
      // 20. Black Hole
      {
        id: 'obsidian_star', name: 'Black Hole', category: 'cosmic', priceCents: 699, currency: 'USD', rarity: 'legendary',
        blurb: 'Black glass shards round a golden light, with a glowing ring turning behind his head.',
        palette: { shell: { color: 0x15131c, metalness: 0.25, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.02 }, cream: { color: 0x1a1722, roughness: 0.1, clearcoat: 1 }, cover: { color: 0x15131c, metalness: 0.4, roughness: 0.12 }, joint: { kind: 'basic', color: 0xffc23a }, rubber: { color: 0x100e16 }, seam: { color: 0xffb52e, emissive: 0xff9a10, emissiveIntensity: 1.2 }, frame: { kind: 'basic', color: 0xffb52e }, amber: { kind: 'basic', color: 0xffc23a }, glass: { color: 0x07050c, roughness: 0.03 }, eye: { color: 0xfff0b0 }, eyeGlow: { color: 0xffa81a, opacity: 0.8 }, led: { color: 0xffd76a } },
        shape: _shape({ kind: 'lathe', profile: [[0, 0.03], [0.06, 0.08], [0.17, 0.27], [0.19, 0.36], [0.13, 0.55], [0, 0.78]], sx: 1.0, sz: 0.85 },
          { kind: 'lathe', profile: [[0, 0.24], [0.06, 0.26], [0.17, 0.38], [0.24, 0.49], [0.23, 0.55], [0.11, 0.6], [0, 0.61]], sx: 1.05, sz: 0.78 },
          { kind: 'capsule', shoulder: 0.05, upper: [0.026, 0.022], upperMat: 'frame', elbow: 0.034, fore: [0.026, 0.02], foreMat: 'frame' },
          { kind: 'capsule', hip: 0.045, thigh: [0.032, 0.026], thighMat: 'frame', knee: 0.036, shin: [0.03, 0.024], shinMat: 'frame' },
          { kind: 'dome', w: 0.075, h: 0.09, l: 0.16, toe: 0.045, mat: 'shell' },
          { ears: 'none', antenna: false, mouth: false, cheeks: false, neck: false, waist: false, face: null, eyes: { y: 0.35, phi: 0, r: 0.07, one: true, sx: 1.5, sy: 0.62, lift: 0.022, flat: true }, belly: { yc: 0.45, hy: 0.001, phi: 0.01 }, pack: { w: 0.001, h: 0.001, d: 0.001 }, pelvis: { profile: [[0, -0.16], [0.05, -0.1], [0.13, 0.0], [0.14, 0.05], [0.07, 0.09], [0, 0.1]], sx: 1.05, sz: 0.8 }, pelvisMat: 'shell' }),
        view: { yaw: 0.4, elev: 0.02 },
        model: true, bedUp: 0.07, hood: [1.05, 1.22, 1.2], under: ['whirl', 'ribs0', 'ribs1'], effects: ['dust', 'splinter', 'disc', 'halo', 'crown', 'whirl', 'ribs0', 'ribs1'],
        stuff: () => ({ splinter: new THREE.MeshPhysicalMaterial({ color: 0x2a2536, metalness: 0.25, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02 }),
          dust: new THREE.MeshBasicMaterial({ map: skinTexture('golddust', 256, 64, (g, N, r) => { g.clearRect(0, 0, N, 64); for (let i = 0; i < 1500; i++) { const y = 32 + (r() + r() + r() - 1.5) * 38; g.fillStyle = `rgba(255,${170 + r() * 80 | 0},${40 + r() * 120 | 0},${0.35 + r() * 0.65})`; g.fillRect(r() * N, y, 1 + r() * 6, 1 + r() * 1.2); } }), transparent: true, depthWrite: false, side: THREE.DoubleSide }) }),
        // the ring behind his head turns (small in a cab), the hole in his chest draws light in, splinters circle his waist, a crown of them hangs over him
        update(R) {
          const t = skinNow(), run = skinStride(R), P = R.parts; if (!P) return;
          P.disc.rotation.z = t * 0.22; P.disc.scale.setScalar((1 - 0.2 * R.tight) * (1 - 0.45 * (R.cab || 0)) * (1 - 0.35 * (R.lies || 0))); P.disc.children.forEach(m => { m.renderOrder = 2; }); P.whirl.children[0].renderOrder = 2; P.whirl.rotation.z = -t * 1.6; P.whirl.scale.setScalar(0.96 + 0.06 * Math.sin(t * 2.2));
          P.ribs0.rotation.y = t * 0.35; P.ribs1.rotation.y = -t * 0.5; P.ribs0.position.y = P.ribs0.userData.home.y + 0.02 * Math.sin(t * 0.9); P.ribs1.position.y = P.ribs1.userData.home.y + 0.02 * Math.sin(t * 1.1 + 2); P.ribs0.scale.setScalar(1 + run * 0.08);
          P.crown.position.y = P.crown.userData.home.y + 0.025 * Math.sin(t * 1.1) - 0.2 * R.hat; P.crown.rotation.y = -t * 0.45; P.crown.scale.setScalar(1 - 0.6 * R.hat);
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
      if (!(typeof keloSkinHasFile === 'function' && keloSkinHasFile(skin)) && typeof skin.parts === 'function') skin.parts(M, rig, add);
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
        if (o.geometry && !keepGeo.has(o.geometry) && !o.geometry.userData.shared) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
      });
      return mats;
    }

// Rebuild his look in place: the same joint objects stay where they are (position, rotation, pose,
// clip, IK, whatever he carries or holds), only the parts hung on them change.
function equipKeloSkinLook(id, now = false, fig = null) {
      if (!keloGroup || !keloBody) return false;
      const skinId = keloSkinDef(id).id;
      // its file isn't here yet: what he wears stays on until it is (js/kelo-model.js)
      if (!now && typeof keloWearSoon === 'function' && keloSkinHasFile(keloSkinDef(id))) { keloWearSoon(skinId); return true; }
      if (!now && typeof keloSkinWait !== 'undefined') { keloSkinWait.turn++; keloSkinWait.id = null; }
      const old = keloRigJoints();
      const oldBuilt = keloSkinBuilt;
      const oldEyes = [keloLeftEye, keloRightEye], oldAntenna = keloAntenna;
      const tools = { drill: keloDrillToolGroup && keloDrillToolGroup.visible, weld: keloWeldTorchGroup && keloWeldTorchGroup.visible, bit: keloDrillBitMesh ? keloDrillBitMesh.rotation.z : 0, tip: keloWeldTipGlow ? keloWeldTipGlow.visible : true };
      const eyesOn = typeof eyeCamHidden !== 'undefined' && eyeCamHidden.size > 0;
      if (eyesOn) eyeCamHideBody(false);

      // sets the globals to the new parts (fig: a figure of it that is ready, js/skinsui.js buildKeloFigure; he takes its parts over)
      if (fig && fig.parts) keloPartsSet(fig.parts); else buildKelo1Character3D({ skin: skinId, detached: true });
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
        skinLetGo(m);
      });
      void oldEyes;
      if (typeof weldGloveForeOf !== 'undefined') weldGloveForeOf.clear();   // (his cuffs measure the new forearms)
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
