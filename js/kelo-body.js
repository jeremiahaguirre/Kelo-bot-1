// Kelo-1's body: a small, friendly humanoid robot about 2.7 units tall (to the antenna tip), built
// from plain three.js shapes so there is no model file to license. Loaded just before scene.js,
// which calls buildKelo1Character3D() once the scene exists.
//
// He is drawn cute on purpose: a big round head with a dark glass face screen, large glowing eyes
// that blink and change with his mood, rosy cheek lights, headphone ears and a bouncy antenna, on a
// soft rounded teal body with short legs and small hands.
//
// The rig. Other files write these joints' rotations every frame (js/animations.js blends them):
//   keloGroup                 his whole body; feet on the ground at y = 0, facing +z
//   keloBody                  the upper body, hung from his hips at KELO_HIP_Y so it can lean and sway
//   keloHead                  turns at the top of his neck
//   keloLeftArm / Right       shoulder pivots, with keloLeftElbow / Right and keloLeftHand / Right (wrists) below
//   keloLeftLeg / Right       hip pivots, with keloLeftKnee / Right and keloLeftFoot / Right (ankles) below
// His fingers curl with setKeloGrip(hand, 0..1): 0 is an open hand, 1 a tight fist.
// The "left" limbs are on -x and the "right" ones on +x, as they always were (the emotes rely on it).
// updateKeloFace(t, dt, resting) runs every frame from animations.js: blinking, mood and the antenna.

let keloBody;
let keloLeftElbow, keloRightElbow, keloLeftHand, keloRightHand;
let keloLeftKnee, keloRightKnee, keloLeftFoot, keloRightFoot;
let keloMouth, keloCheeks = [], keloAntenna;
// Everything buildKelo1Character3D made (joints and the parts on them), so a skin change can tell his
// own parts from things other code hung on him (a carried box, a held item); and the materials it made
const keloBuiltParts = new WeakSet();
let keloSkinBuilt = null;
let keloSkinRig = null;   // the bones and shapes the skin was dressed on (skins with moving parts read it each frame)
// Which of his parts each built mesh belongs to (torso, neck, pack, head, face, ears, arm, palm, leg, boot), so
// the Blender model (js/kelo-model.js) can take the place of exactly those parts
const keloPartTags = new WeakMap();
function keloTagParts(group, from, part) {
      for (let i = from; i < group.children.length; i++) if (group.children[i].isMesh) keloPartTags.set(group.children[i], part);
    }
// His proportions. Classic: a small robot, head top 2.385 u (1.49 m). Adult (Jeremiah, 2026-12-14, "make kelo
// the right proportion too"): real adult proportions for the real-size world, head top 2.815 u (1.76 m),
// OFF until Jeremiah approves the renders: ?keloadult=1 (kept in localStorage 'kelo1_adult'), ?keloadult=0 off.
// It is read once as the page loads (every file reads these sizes), so switching needs a reload.
// Adult targets (1.6 u per metre): hip joint 0.92 m, knee 0.50 m, shoulder joint 1.43 m, elbow with the arm
// down 1.08 m (a real 0.9 m bench sits just below it), shoulder to palm 0.72 m, overhead reach 2.15 m.
const KELO_ADULT = (() => {
      try {
        const q = new URLSearchParams(location.search).get('keloadult');
        if (q === '1' || q === '0') { try { localStorage.setItem('kelo1_adult', q === '1' ? 'on' : 'off'); } catch (e) {} return q === '1'; }
        return localStorage.getItem('kelo1_adult') === 'on';
      } catch (e) { return false; }
    })();
// How his parts are shaped from the classic ones (all 1 / unchanged in the classic proportions):
//   torso: his body bone's parts are reshaped by keloTorsoWarp: up (kt below the shoulders, kup above
//          them, so his neck stays short) and across by height: pelvis, a narrower waist, a broad chest
//          (depth changes by `depth` of that); head and hand: the size of those bones (the head can be
//          tried at other sizes with ?kelohead=0.8 / 1.0 while adult proportions are on; 0.9 by default);
//   limb: limb thickness; foot: [across, along] for his boots
const KELO_PROPS = KELO_ADULT
  ? { torso: { kt: (2.288 - 1.492) / 0.6, kup: 0.8, pelvis: 1.22, waist: 1.0, chest: 1.3, depth: 0.5 },
      head: (() => { try { const v = Number(new URLSearchParams(location.search).get('kelohead')); return v >= 0.6 && v <= 1.1 ? v : 0.9; } catch (e) { return 0.9; } })(),   // 0.9: Jeremiah's choice, 2026-12-14
      hand: 1.25, limb: 1.1, foot: [1.1, 1.2], hipX: 0.134 }
  : { torso: null, head: 1, hand: 1, limb: 1, foot: [1, 1], hipX: 0.12 };
// A height on his classic body bone, and how wide he is there, at his proportions
function keloTorsoY(y) {
      const T = KELO_PROPS.torso;
      if (!T) return y;
      return y <= 0.6 ? y * T.kt : 0.6 * T.kt + (y - 0.6) * T.kup;
    }
function keloTorsoK(y) {
      const T = KELO_PROPS.torso;
      if (!T) return 1;
      if (y <= 0) return T.pelvis;
      if (y <= 0.1) return T.pelvis + (T.waist - T.pelvis) * (y / 0.1);
      const u = Math.max(0, Math.min(1, (y - 0.1) / 0.35));
      return T.waist + (T.chest - T.waist) * u * u * (3 - 2 * u);
    }
const KELO_HIP_Y = KELO_ADULT ? 1.492 : 1.06;                          // where his upper body hangs from, above his feet
const KELO_LEG_Y = KELO_ADULT ? 1.472 : 1.04;                          // his hip joints (the top of his legs)
const KELO_SHOULDER = KELO_ADULT ? { x: 0.34, y: 2.288 } : { x: 0.33, y: 1.66 };   // shoulder joints, above his feet
const KELO_UPPER_ARM = KELO_ADULT ? 0.56 : 0.36, KELO_FOREARM = KELO_ADULT ? 0.52 : 0.32;
const KELO_THIGH = KELO_ADULT ? 0.672 : 0.44, KELO_SHIN = KELO_ADULT ? 0.65 : 0.45;
const KELO_NECK_Y = keloTorsoY(0.71);                        // his head joint, above KELO_HIP_Y
// Heights above his soles that other files aim at (classic values in brackets): his chest, where the camera
// looks (1.6); the middle of his torso, where his gaze is measured from (1.35); his eyes (2.0)
const KELO_CHEST_Y = KELO_SHOULDER.y - 0.06;
const KELO_GAZE_Y = KELO_HIP_Y + keloTorsoY(0.29);
const KELO_EYE_Y = KELO_HIP_Y + KELO_NECK_Y + 0.23 * KELO_PROPS.head;
const KELO_PALM = 0.055;                       // wrist to the middle of his palm (in the hand's own size)
const KELO_THIGH_R = 0.1 * KELO_PROPS.limb;    // thigh thickness, for sitting on things
const KELO_REST_GRIP = 0.3;                    // fingers loosely curled

// His ID, "K-1", as a small decal
function keloIdTexture(fill) {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 64;
      const g = c.getContext('2d');
      g.font = 'bold 46px Arial, Helvetica, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 6;
      g.strokeStyle = 'rgba(15,23,42,0.85)';
      g.strokeText('K-1', 64, 34);
      g.fillStyle = fill || '#ffb547';
      g.fillText('K-1', 64, 34);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

// His palette, as material kinds and settings. A skin (js/skins.js) overrides any of these by name:
// { shell: { color: 0xf2f4f7, roughness: 0.3 } } keeps the kind and changes only those settings.
const KELO_MAT_DEFS = {
  // Teal painted metal under a glossy clear lacquer, like a well-kept toy robot
  shell: ['phys', { color: 0x2bb8ae, metalness: 0.18, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.09 }],
  // Cream enamel belly and face-frame panels
  cream: ['phys', { color: 0xf3eee2, metalness: 0.0, roughness: 0.46, clearcoat: 0.65, clearcoatRoughness: 0.18 }],
  // Soft slate-blue covers at the hands and ears
  cover: ['std', { color: 0x3a4a60, metalness: 0.15, roughness: 0.5 }],
  // Matte silicone rubber at his joints (shoulders, elbows, hips, knees, ankles)
  joint: ['std', { color: 0x45556b, metalness: 0, roughness: 0.68 }],
  rubber: ['std', { color: 0x232b38, metalness: 0, roughness: 0.85 }],
  // Hairline panel seams between the painted parts
  seam: ['std', { color: 0x0f1a20, metalness: 0.2, roughness: 0.6 }],
  frame: ['std', { color: 0x9aa7b5, metalness: 0.7, roughness: 0.35 }],
  amber: ['std', { color: 0xffb547, metalness: 0.2, roughness: 0.35, emissive: 0x4a2400, emissiveIntensity: 0.3 }],
  glass: ['phys', { color: 0x07101c, metalness: 0.2, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04 }],
  // A clear visor over the face screen: only its reflections show, the eyes glow through it
  visor: ['phys', { color: 0xbfe9ff, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.6 }],
  eye: ['basic', { color: 0x8ef6ff }],
  // A soft glow round each eye on the dark glass
  eyeGlow: ['basic', { color: 0x5fe8ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }],
  shine: ['basic', { color: 0xffffff }],
  cheek: ['basic', { color: 0xff7fa8, transparent: true, opacity: 0.5, depthWrite: false }],
  led: ['basic', { color: 0x5ef0b0 }],
  id: ['basic', { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }]
};
const KELO_MAT_KINDS = { phys: THREE.MeshPhysicalMaterial, std: THREE.MeshStandardMaterial, basic: THREE.MeshBasicMaterial };

// His materials for a skin (default: the one he wears). Every call makes new materials; the old
// set is disposed when he changes skin (equipKeloSkin, js/skins.js).
function keloMaterials(skinId) {
      const skin = typeof keloSkinDef === 'function' ? keloSkinDef(skinId === undefined ? keloEquippedSkinId() : skinId) : null;
      const pal = (skin && skin.palette) || {};
      const M = {};
      Object.keys(KELO_MAT_DEFS).forEach(k => {
        const [kind, base] = KELO_MAT_DEFS[k];
        const over = pal[k] || {};
        const Kind = KELO_MAT_KINDS[over.kind || kind] || THREE.MeshStandardMaterial;
        const params = Object.assign({}, base, over);
        delete params.kind; delete params.surface;
        // settings a plainer material kind doesn't have are left out
        if (Kind !== THREE.MeshPhysicalMaterial) { delete params.clearcoat; delete params.clearcoatRoughness; }
        if (Kind === THREE.MeshBasicMaterial) { ['metalness', 'roughness', 'emissive', 'emissiveIntensity', 'envMapIntensity'].forEach(n => delete params[n]); }
        M[k] = new Kind(params);
        if (over.surface && typeof skinSurface === 'function') skinSurface(M[k], over.surface);   // (real cloth, leather, metal...: js/skins.js)
      });
      M.id.map = keloIdTexture(skin && skin.idColor);
      return M;
    }

// A hairline seam round a lathe surface at height y (a dark ring sitting in the paint)
function keloSeamRing(profile, y, sx, sz, M, tube = 0.0042) {
      const ring = keloMesh(new THREE.TorusGeometry(keloProfileR(profile, y) + 0.0015, tube, 4, 40).rotateX(Math.PI / 2), M.seam, { pos: [0, y, 0], shadow: false });
      ring.scale.set(sx, 1, sz);
      return ring;
    }

// A rubber bellows at a joint: a few soft ribs round the limb axis
function keloBellows(parent, r, y0, n, step, M) {
      const geo = new THREE.TorusGeometry(r, r * 0.16, 6, 20).rotateX(Math.PI / 2);
      for (let i = 0; i < n; i++) parent.add(keloMesh(geo, M.joint, { pos: [0, y0 - i * step, 0], shadow: false }));
    }

// Fewer draw calls: the fixed parts hung directly on one joint are joined into one mesh per material.
// Only plain parts are joined: anything with userData, or listed in `keep` (the mouth, the cheeks),
// stays its own mesh, and child groups (fingers, eyes, tools, the antenna) are left as they are.
function keloJoinRigid(group, keep) {
      if (!group) return;
      const sets = new Map();
      group.children.forEach(o => {
        if (!o.isMesh || keep.has(o) || Object.keys(o.userData).length || !o.geometry.attributes.position) return;
        o.updateMatrix();
        if (o.matrix.determinant() < 0) return;
        const names = Object.keys(o.geometry.attributes).sort().join(',');
        const key = o.material.uuid + '|' + o.castShadow + '|' + names;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
      });
      sets.forEach(list => {
        if (list.length < 2) return;
        const parts = list.map(o => {
          const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          return g.applyMatrix4(o.matrix);
        });
        const out = new THREE.BufferGeometry();
        Object.keys(parts[0].attributes).forEach(n => {
          const size = parts[0].attributes[n].itemSize;
          const arr = new Float32Array(parts.reduce((t, p) => t + p.attributes[n].array.length, 0));
          let off = 0;
          parts.forEach(p => { arr.set(p.attributes[n].array, off); off += p.attributes[n].array.length; });
          out.setAttribute(n, new THREE.BufferAttribute(arr, size));
        });
        parts.forEach(p => p.dispose());
        const m = keloMesh(out, list[0].material, { shadow: list[0].castShadow });
        list.forEach(o => group.remove(o));
        group.add(m);
      });
    }

// --- Shape helpers --------------------------------------------------------------------------

// A turned shape from [radius, y] pairs listed bottom to top; phi0/phiLen cut out a panel
// (phi 0 faces forward, +z). sx/sz squash it into an oval.
function keloLathe(profile, mat, o = {}) {
      const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
      const geo = new THREE.LatheGeometry(pts, o.seg || 18, o.phi0 || 0, o.phiLen || Math.PI * 2);
      return keloMesh(geo, mat, o);
    }

function keloMesh(geo, mat, o = {}) {
      const m = new THREE.Mesh(geo, mat);
      if (o.sx || o.sz) m.scale.set(o.sx || 1, 1, o.sz || 1);
      if (o.pos) m.position.set(...o.pos);
      if (o.rot) m.rotation.set(...o.rot);
      m.castShadow = o.shadow !== false;
      m.receiveShadow = true;
      return m;
    }

// A limb segment hanging down from y = 0 to y = -len: rounded ends, rTop at the top, rBot at the bottom
function keloCapsuleProfile(rTop, rBot, len, bulge = 0) {
      const p = [];
      for (let i = 0; i <= 3; i++) {
        const a = i / 3 * Math.PI / 2;
        p.push([rBot * Math.sin(a), -len - rBot * Math.cos(a) + rBot]);
      }
      // a slight swelling partway down, so limbs look soft rather than like tubes
      [0.35, 0.55, 0.75].forEach(f => {
        const r = rBot + (rTop - rBot) * f + bulge * Math.sin(Math.PI * f);
        p.push([r, -len + rBot + (len - rBot - rTop) * f]);
      });
      for (let i = 0; i <= 3; i++) {
        const a = i / 3 * Math.PI / 2;
        p.push([rTop * Math.cos(a), -rTop + rTop * Math.sin(a)]);
      }
      return p;
    }

// A box with rounded edges, centred on the origin
function keloRoundedBox(w, h, d, r, bevel = 0.012) {
      const s = new THREE.Shape();
      const x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - bevel * 2), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
      geo.center();
      return geo;
    }

// A sculpted surface: f(u, v) gives [x, y, z] for u, v in 0..1, on a grid of nu by nv. closed: u runs all the way round
function keloGrid(nu, nv, f, closed = false) {
      const pos = [], uv = [], idx = [], w = nu + 1;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(closed && i === nu ? 0 : i / nu, j / nv)); uv.push(i / nu, j / nv); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, b, d, a, d, c); }
      if (closed) { // a closed shape faces outward, whichever way round f runs
        let vol = 0; const P = (i, k) => pos[i * 3 + k];
        for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]]; vol += P(a, 0) * (P(b, 1) * P(c, 2) - P(b, 2) * P(c, 1)) - P(a, 1) * (P(b, 0) * P(c, 2) - P(b, 2) * P(c, 0)) + P(a, 2) * (P(b, 0) * P(c, 1) - P(b, 1) * P(c, 0)); }
        if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const q = idx[t]; idx[t] = idx[t + 1]; idx[t + 1] = q; }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      if (closed) { // no line where it meets itself
        const n = g.attributes.normal, v = new THREE.Vector3();
        for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
      }
      return g;
    }

// A boot (kind 'box'): a real one, heel, instep and toe, with a shaft round his ankle and a sole with a heel.
// t runs from heel (0) to toe (1); w, h, l are the half width, height and half length the skin asks for.
// B.toeH: how high the toe is (of h); B.shaft: how high the shaft stands above the sole
function keloBootWidth(t) { // the outline of a foot: heel, narrow waist, wide ball, round toe
      const s = keloSmooth, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 5)), 1 / 2.6);
      return e * (0.84 - 0.1 * s(0.1, 0.36, t) + 0.26 * s(0.36, 0.7, t));
    }
function keloSmooth(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function keloBootParts(B, toe, shin) {
      const sole = B.sole || 0.025, z = t => toe - B.l + 2 * B.l * t, toeH = B.toeH || 0.56;
      const high = t => B.h * (1 - (1 - toeH) * keloSmooth(0.4, 0.74, t)) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 9)), 1 / 3);
      const pw = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
      const upper = keloGrid(18, 18, (u, v) => { const a = Math.PI * u; return [pw(Math.cos(a), 0.62) * B.w * keloBootWidth(v), sole + pw(Math.sin(a), 0.7) * high(v), z(v)]; });
      const r = Math.min(B.w * 0.96, (shin || 0.08) + 0.014), top = sole + (B.shaft || Math.max(B.h + 0.045, 0.16));
      const shaft = keloGrid(20, 5, (u, v) => { const a = u * Math.PI * 2, k = [0.94, 1, 0.98, 1.06, 1.08, 0.96][Math.round(v * 5)], y = [0.45, 0.75, 0.86, 0.9, 0.98, 1][Math.round(v * 5)]; return [Math.sin(a) * r * k, top * y, Math.cos(a) * r * k]; }, true);
      // the sole: the same outline a little wider, cut up behind the heel
      const ring = (u, k, y) => { const f = u * 2, t = f <= 1 ? f : 2 - f, sd = f <= 1 ? 1 : -1; return [sd * (B.w * keloBootWidth(t) + 0.006) * k, y + (y < sole * 0.6 ? sole * 0.42 * keloSmooth(0.3, 0.34, t) * (1 - keloSmooth(0.44, 0.5, t)) : 0), toe + (z(t) - toe) * (1 + 0.008 / B.l) * k]; };
      const L = [[0, 0], [0.96, 0], [1, 0.12], [1, 0.12], [1, 1], [1, 1], [0, 1]];
      const under = keloGrid(40, 6, (u, v) => { const [k, y] = L[Math.round(v * 6)]; return ring(u, k, y * sole); }, true);
      return { upper, shaft, under };
    }

// Radius of a lathe profile at height y
function keloProfileR(profile, y) {
      for (let i = 1; i < profile.length; i++) {
        const [r0, y0] = profile[i - 1], [r1, y1] = profile[i];
        if (y <= y1) return r0 + (r1 - r0) * Math.max(0, Math.min(1, (y - y0) / ((y1 - y0) || 1)));
      }
      return profile[profile.length - 1][0];
    }

// A rounded patch laid over the front of a lathe surface, a touch proud of it: the face screen and
// the belly panel. v = { yc, hy, phi } is its centre height, half height and half width (an angle).
function keloPatchGeometry(profile, sx, sz, v, lift = 0.006, narrowBottom = 0.2) {
      const N = 20, Mv = 14, pos = [], idx = [];
      for (let j = 0; j <= Mv; j++) {
        for (let i = 0; i <= N; i++) {
          const u = -1 + 2 * i / N, w = -1 + 2 * j / Mv;
          // square grid to a disc, so the edge is smooth and round
          const du = u * Math.sqrt(1 - w * w / 2), dv = w * Math.sqrt(1 - u * u / 2);
          const phi = du * v.phi * (1 - narrowBottom + narrowBottom * dv);
          const y = v.yc + dv * v.hy;
          const r = keloProfileR(profile, y) + lift;
          pos.push(r * Math.sin(phi) * sx, y, r * Math.cos(phi) * sz);
        }
      }
      for (let j = 0; j < Mv; j++) {
        for (let i = 0; i < N; i++) {
          const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
          idx.push(a, b, d, a, d, c);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    }

// Where a point on a squashed lathe surface is, and which way it faces (for eyes and badges)
function keloOnSurface(r, y, phi, sx, sz, lift = 0) {
      const n = new THREE.Vector3(Math.sin(phi) / sx, 0, Math.cos(phi) / sz).normalize();
      const p = new THREE.Vector3(r * Math.sin(phi) * sx, y, r * Math.cos(phi) * sz).addScaledVector(n, lift);
      return { p, n };
    }

// The curve a skin file's head is turned from (tools/blender/kelo/skinlib.py lathe): the same points, rounded
const _keloRound = new WeakMap();
function keloRoundProfile(P) {
      if (_keloRound.has(P)) return _keloRound.get(P);
      const out = [], n = P.length;
      for (let i = 0; i < n - 1; i++) {
        const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)];
        for (let k = 0; k < 6; k++) { const t = k / 6; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
      }
      out.push(P[n - 1]); _keloRound.set(P, out); return out;
    }
// Lay a flat face part (eye, mouth, cheek) on his round head: at = { p, n }, where its middle is and the way it faces; every
// corner keeps its place seen from there and goes `lift` off the head. turn(x, y): the part's own corner as it sits at `at`
function keloLayOnHead(geo, profile, sx, sz, at, lift, turn) {
      const P = geo.attributes.position, R = keloRoundProfile(profile), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3().crossVectors(Y, at.n).normalize(), v = new THREE.Vector3();
      const phi0 = Math.atan2(at.n.x * sx, at.n.z * sz);
      for (let i = 0; i < P.count; i++) {
        const [x, y] = turn ? turn(P.getX(i), P.getY(i)) : [P.getX(i), P.getY(i)], h = at.p.y + y, r = Math.max(0.02, keloProfileR(R, h));
        const off = phi => { const q = keloOnSurface(r, h, phi, sx, sz, lift); v.copy(q.p).sub(at.p); return v.dot(X) - x; };
        let a = phi0, b = phi0 + (x < 0 ? -0.1 : 0.1), fa = off(a), fb = off(b);
        for (let k = 0; k < 6 && Math.abs(fb) > 1e-5 && fb !== fa; k++) { const c = Math.max(-1.5, Math.min(1.5, b - fb * (b - a) / (fb - fa))); a = b; fa = fb; b = c; fb = off(b); }
        P.setZ(i, P.getZ(i) + v.dot(at.n));
      }
      P.needsUpdate = true; geo.computeBoundingSphere(); geo.computeBoundingBox(); return geo;
    }

// Stick a part on a surface, facing out along n
function keloStick(obj, parent, p, n) {
      obj.position.copy(p);
      obj.lookAt(p.clone().add(n));
      parent.add(obj);
      return obj;
    }

// A cable run through the given points
function keloCable(points, radius, mat) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
      return keloMesh(new THREE.TubeGeometry(curve, 14, radius, 5, false), mat, { shadow: false });
    }

// --- The body -------------------------------------------------------------------------------

// The shapes of his parts. A skin (js/skins.js, `shape`) may replace any of these, so each skin can be a
// differently built robot; the skeleton (joint positions, bone lengths) never changes, so every pose,
// clip and IK target works the same in every skin.
//   head / torso: { kind: 'lathe', profile, sx, sz } (a turned shape, [radius, y] bottom to top) or
//                 { kind: 'box', w, h, d, r } (a rounded box standing on y = 0)
//   face: the screen on the head (lathe: { yc, hy, phi }; box: { yc, w, h }); eyes: { y, phi | x, r }
//   arm / leg: { kind: 'capsule' | 'box', upper/thigh [rTop, rBot], fore/shin [rTop, rBot], ball radii }
//   boot: { kind: 'dome' | 'box' | 'ball', w, h, l } (half width, height, half length)
const KELO_SHAPE_CLASSIC = {
  pelvis: { profile: [[0, -0.14], [0.09, -0.135], [0.16, -0.1], [0.2, -0.04], [0.21, 0.03], [0.2, 0.09], [0, 0.1]], sx: 1.05, sz: 0.82 },
  torso: { kind: 'lathe', profile: [[0, 0.0], [0.17, 0.02], [0.215, 0.08], [0.24, 0.18], [0.245, 0.3], [0.237, 0.42], [0.21, 0.52], [0.16, 0.6], [0.09, 0.645], [0, 0.66]], sx: 1.0, sz: 0.82 },
  belly: { yc: 0.26, hy: 0.19, phi: 0.78 },
  pack: { w: 0.28, h: 0.3, d: 0.1 },
  head: { kind: 'lathe', profile: [[0, 0.0], [0.12, 0.01], [0.215, 0.05], [0.278, 0.12], [0.303, 0.21], [0.31, 0.3], [0.302, 0.39], [0.272, 0.47], [0.215, 0.545], [0.125, 0.598], [0, 0.615]], sx: 1.1, sz: 0.98 },
  face: { yc: 0.275, hy: 0.215, phi: 1.12 },
  eyes: { y: 0.3, phi: 0.37, r: 0.058, cheek: 0.8, cheekOut: 0.08 },   // (cheekOut: how much further round than the eye; wholly on the screen, not half over its rim)
  ears: 'phones',
  arm: { kind: 'capsule', shoulder: 0.088, upper: [0.07, 0.058], elbow: 0.056, fore: [0.064, 0.05] },
  leg: { kind: 'capsule', hip: 0.095, thigh: [0.1, 0.082], knee: 0.075, shin: [0.085, 0.07] },
  boot: { kind: 'dome', w: 0.115, h: 0.13, l: 0.19 }
};

// Where a point on a head or torso shape is (y up its front, phi round from the front), and which way it faces
function keloShapePoint(sh, y, phi, lift = 0) {
      if (sh.kind === 'box') {
        const hw = sh.w / 2, hd = sh.d / 2;
        if (Math.abs(phi) > 1.25) {
          const sgn = Math.sign(phi);
          return { p: new THREE.Vector3(sgn * (hw + lift), y, hd * Math.cos(phi) * 1.4), n: new THREE.Vector3(sgn, 0, 0) };
        }
        return { p: new THREE.Vector3(hw * Math.sin(phi) * 1.05, y, hd + lift), n: new THREE.Vector3(0, 0, 1) };
      }
      return keloOnSurface(keloProfileR(sh.profile, y), y, phi, sh.sx, sh.sz, lift);
    }
// Its half width at height y (where the ears go)
function keloShapeHalfWidth(sh, y) { return sh.kind === 'box' ? sh.w / 2 : keloProfileR(sh.profile, y) * sh.sx; }
function keloShapeTop(sh) { return sh.kind === 'box' ? sh.h : sh.profile[sh.profile.length - 1][1]; }
// The shell itself
function keloShapeMesh(sh, mat, seg) {
      if (sh.kind === 'box') return keloMesh(keloRoundedBox(sh.w, sh.h, sh.d, sh.r || 0.08, 0.02), mat, { pos: [0, sh.h / 2, 0] });
      return keloLathe(sh.profile, mat, { sx: sh.sx, sz: sh.sz, seg });
    }
// A panel on its front (face screen, belly): curved on a lathe, a flat rounded plate on a box
function keloShapePanel(sh, v, lift, mat, narrow) {
      if (sh.kind === 'box') {
        const w = v.w || sh.w * 0.75, h = v.h || v.hy * 2;
        return keloMesh(keloRoundedBox(w, h, 0.012, Math.min(w, h) * 0.22, 0.004), mat, { pos: [0, v.yc, sh.d / 2 + lift], shadow: false });
      }
      return keloMesh(keloPatchGeometry(sh.profile, sh.sx, sh.sz, v, lift, narrow), mat, { shadow: false });
    }
// A limb segment hanging from y = 0 down `len`: a soft capsule, or a rounded box section
function keloLimbGeometry(kind, rTop, rBot, len, bulge) {
      if (kind === 'box') {
        const r = (rTop + rBot) / 2;
        const g = keloRoundedBox(r * 2, len, r * 1.8, r * 0.45, 0.012);
        g.translate(0, -len / 2, 0);
        return g;
      }
      if (kind === 'hose') { // a ribbed hose: rings all the way down
        const n = Math.max(5, Math.round(len / 0.036)), p = [[0, -len]];
        for (let i = 0; i <= n * 4; i++) { const f = i / (n * 4), r = rBot + (rTop - rBot) * f; p.push([r * (0.9 + 0.13 * Math.pow(Math.abs(Math.sin(f * n * Math.PI)), 0.7)), -len + len * f]); }
        p.push([0, 0]);
        return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 18);
      }
      return new THREE.LatheGeometry(keloCapsuleProfile(rTop, rBot, len, bulge).map(([r, y]) => new THREE.Vector2(r, y)), 20);
    }
function keloSkinShape(skinId) {
      const skin = typeof keloSkinDef === 'function' ? keloSkinDef(skinId) : null;
      return Object.assign({}, KELO_SHAPE_CLASSIC, (skin && skin.shape) || {});
    }

// Shape the parts hung on his bones to his proportions: on the body bone by keloTorsoWarp (each mesh is
// baked into the body's space, reshaped, and put back under its own parent), the backpack moved with his
// back; on the limb bones thicker (limb); on the ankles bigger boots (foot). Bones are never scaled here,
// and parts only change about their own bone, so every pose works the same.
const _kwV = new THREE.Vector3(), _kwM = new THREE.Matrix4(), _kwP = new THREE.Matrix4();
function keloTorsoWarp(geo) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i), k = keloTorsoK(y), kz = 1 + (k - 1) * KELO_PROPS.torso.depth;
        pos.setXYZ(i, pos.getX(i) * k, keloTorsoY(y), pos.getZ(i) * kz);
      }
      pos.needsUpdate = true;
      if (geo.attributes.normal) geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
function keloProportion(bodies, limbs, ankles, only) {
      const P = KELO_PROPS;
      if (!KELO_ADULT) return;
      const bones = new Set([keloHead, keloLeftArm, keloRightArm, keloLeftElbow, keloRightElbow, keloLeftHand, keloRightHand, keloLeftLeg, keloRightLeg, keloLeftKnee, keloRightKnee, keloLeftFoot, keloRightFoot]);
      const skip = c => bones.has(c) || (only && !only(c)) || (!only && c.name === 'keloSkin');
      bodies.forEach(body => body && body.children.slice().forEach(c => {
        if (skip(c)) return;
        if (!c.isMesh && c.name !== 'keloSkin') {
          // a rigid part (his backpack): moved with his back and a little bigger
          const y = c.position.y, k = keloTorsoK(y);
          c.position.set(c.position.x * k, keloTorsoY(y), c.position.z * (1 + (k - 1) * P.torso.depth));
          c.scale.multiplyScalar(1.12);
          return;
        }
        body.updateMatrixWorld(true);
        _kwP.copy(body.matrixWorld).invert();
        c.traverse(m => {
          if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
          const geo = m.geometry.clone();
          geo.applyMatrix4(_kwM.multiplyMatrices(_kwP, m.matrixWorld));   // into the body's own space
          keloTorsoWarp(geo);
          geo.applyMatrix4(_kwM.multiplyMatrices(_kwP, m.parent.matrixWorld).invert());   // back under its parent
          m.geometry = geo;
          m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
          m.updateMatrix();
        });
      }));
      const stretch = (list, v) => list.forEach(bone => bone && bone.children.forEach(c => {
        if (skip(c)) return;
        c.position.multiply(v);
        c.scale.multiply(v);
      }));
      stretch(limbs, new THREE.Vector3(P.limb, 1, P.limb));
      stretch(ankles, new THREE.Vector3(P.foot[0], 1, P.foot[1]));
    }

// opts.skin: which skin to dress him in (default: the one he wears, js/skins.js). opts.detached: build
// the parts only, without putting him in the world (equipKeloSkin moves them onto his live rig).
function buildKelo1Character3D(opts = {}) {
      const skinId = opts.skin !== undefined ? opts.skin : (typeof keloEquippedSkinId === 'function' ? keloEquippedSkinId() : 'classic');
      const M = keloMaterials(skinId);
      const S = keloSkinShape(skinId);
      // a skin with a file of its own (js/kelo-model.js) brings every solid part; here only his bones, eyes, fingers and tools are made
      const FILE = typeof keloSkinFile === 'function' ? keloSkinFile(skinId) : null, drawn = !FILE;
      keloGroup = new THREE.Group();
      keloGroup.name = 'Kelo-1';
      keloBody = new THREE.Group();
      keloBody.position.set(0, KELO_HIP_Y, 0);
      keloGroup.add(keloBody);

      // Pelvis: a soft rounded cover with a belt line
      const bodyFrom = keloBody.children.length;
      const P = S.pelvis;
      const mat = (k, d) => (k && M[k]) || d;
      if (drawn) {
      keloBody.add(keloLathe(P.profile, mat(S.pelvisMat, M.cover), { sx: P.sx, sz: P.sz, seg: 28 }));
      const belt = keloMesh(new THREE.TorusGeometry(keloProfileR(P.profile, 0.06), 0.012, 6, 28).rotateX(Math.PI / 2), M.amber, { pos: [0, 0.06, 0], shadow: false });
      belt.scale.set(P.sx, 1, P.sz);
      keloBody.add(belt);
      }

      // Torso, with a belly panel, his K-1 badge and a little heart-light
      const T = S.torso;
      const torsoProfile = T.profile || KELO_SHAPE_CLASSIC.torso.profile, TSX = T.sx || 1, TSZ = T.sz || 1;
      if (drawn) {
      keloBody.add(keloShapeMesh(T, mat(S.torsoMat, M.shell), 32));
      if (T.kind !== 'box') keloBody.add(keloSeamRing(T.profile, 0.535, TSX, TSZ, M), keloSeamRing(T.profile, 0.075, TSX, TSZ, M));
      keloBody.add(keloShapePanel(T, S.belly, 0.004, M.cream, 0.1));
      // A torso that starts above his hips stands on a waist: a ribbed rubber joint, wide enough to fill the gap as he bends
      const waistTo = T.kind === 'box' ? 0 : T.profile[0][1], pelvisTop = P.profile[P.profile.length - 1][1];
      if (waistTo > pelvisTop - 0.02 && S.waist !== false) {
        const y0 = pelvisTop - 0.05, y1 = waistTo + 0.05, wr = Math.min(keloProfileR(P.profile, y0 + 0.02) * P.sx, keloProfileR(T.profile, y1) * TSX) * 0.9, n = 4, wp = [];
        for (let i = 0; i <= n * 4; i++) wp.push([wr * (1 + 0.035 * Math.cos(i / 4 * Math.PI * 2)), y0 + (y1 - y0) * i / (n * 4)]);
        keloBody.add(keloLathe(wp, mat(S.waistMat, M.joint), { sz: 0.8, seg: 28 }));
      }
      keloTagParts(keloBody, bodyFrom, 'torso');
      const idAt = keloShapePoint(T, 0.5, 0.5, 0.008);
      keloStick(new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.075), M.id), keloBody, idAt.p, idAt.n);
      const heartAt = keloShapePoint(T, 0.3, 0.0, 0.008);
      keloStick(keloMesh(new THREE.CircleGeometry(0.022, 14), M.amber, { shadow: false }), keloBody, heartAt.p, heartAt.n);
      }

      // A little backpack with a grab handle and a status light, on his back
      const backZ = T.kind === 'box' ? T.d / 2 : keloProfileR(T.profile, 0.34) * TSZ;
      const PK = S.pack;
      const pack = new THREE.Group();
      pack.position.set(0, 0.34, FILE ? 0 : -(backZ + 0.0013));
      if (drawn) {
      pack.add(keloMesh(keloRoundedBox(PK.w, PK.h, PK.d, 0.07, 0.025), M.cover));
      pack.add(keloMesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), M.amber, { pos: [0, PK.h / 2, -0.02] }));
      pack.add(keloMesh(new THREE.SphereGeometry(0.014, 8, 6), M.led, { pos: [0.08, 0.07, -PK.d / 2 - 0.002], shadow: false }));
      const slot = keloRoundedBox(0.11, 0.012, 0.01, 0.005, 0.003);
      [0.0, -0.026, -0.052].forEach(y => pack.add(keloMesh(slot, M.seam, { pos: [-0.04, y + 0.075, -PK.d / 2 - 0.001], shadow: false })));
      keloTagParts(pack, 0, 'pack');
      const backId = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.05), M.id);
      backId.position.set(0, -0.02, -PK.d / 2 - 0.002);
      backId.rotation.y = Math.PI;
      pack.add(backId);
      }
      keloBody.add(pack);

      // Neck: short and soft
      if (drawn && S.neck !== false) {
        const neckFrom = keloBody.children.length;
        const neckFoot = Math.min(0.6, keloShapeTop(T) - 0.03);   // (a box chest is lower: his neck reaches down to it)
        keloBody.add(keloLathe([[0.09, neckFoot], [0.078, neckFoot + 0.04], [0.075, 0.73]], M.rubber, { seg: 20 }));
        for (let y = 0.63; y > neckFoot + 0.04; y -= 0.03) keloBellows(keloBody, 0.08, y, 1, 0.03, M);
        keloBellows(keloBody, 0.08, 0.69, 2, 0.03, M);
        keloTagParts(keloBody, neckFrom, 'neck');
      }

      // --- Head, with a face screen, ears and an antenna
      keloHead = new THREE.Group();
      keloHead.position.set(0, 0.71, 0);   // (moved to KELO_NECK_Y with his proportions, keloProportion)
      keloBody.add(keloHead);
      const Hd = S.head;
      const headProfile = Hd.profile || KELO_SHAPE_CLASSIC.head.profile, HSX = Hd.sx || 1, HSZ = Hd.sz || 1;
      const headTop = keloShapeTop(Hd);
      if (drawn) keloHead.add(keloShapeMesh(Hd, M.shell, 34));
      if (drawn && Hd.kind !== 'box') keloHead.add(keloSeamRing(Hd.profile, headTop * 0.862, HSX, HSZ, M), keloSeamRing(Hd.profile, 0.04, HSX, HSZ, M));
      keloTagParts(keloHead, 0, 'head');
      // a frame around the screen, the dark glass screen, and a clear visor over it
      const F = S.face;
      const shrink = (v, k, dy) => Hd.kind === 'box' ? { yc: v.yc, w: v.w * k, h: v.h * k - dy } : { yc: v.yc, hy: v.hy - dy, phi: v.phi * k };
      // (a skin with face: null has its eyes straight on the shell, no screen)
      const faceFrom = keloHead.children.length;
      if (drawn && F) {
        keloHead.add(keloShapePanel(Hd, F, 0.004, mat(S.faceFrame, M.cream), 0.25));
        keloHead.add(keloShapePanel(Hd, shrink(F, 0.89, 0.03), 0.008, M.glass, 0.25));
        const visor = keloShapePanel(Hd, shrink(F, 0.92, 0.025), Hd.kind === 'box' ? 0.016 : 0.02, M.visor, 0.25);
        visor.renderOrder = 2;
        keloHead.add(visor);
      }
      keloTagParts(keloHead, faceFrom, 'face');

      // Big glowing eyes: an open oval with a sparkle, and a "^" arc for when he is happy
      const E = S.eyes, er = E.r || 0.058;
      const eyeArc = new THREE.TorusGeometry(er * 0.83, er * 0.24, 6, 16, Math.PI);
      const sparkle = new THREE.CircleGeometry(er * 0.28, 14);
      const eyeLift = E.lift || (Hd.kind === 'box' ? 0.016 : 0.011);
      // (they lie on the round of his head: flat, they stood off it as discs, seen from the side. E.flat: a flat window or lens)
      const onHead = Hd.kind !== 'box' && !E.flat, faceLift = E.faceLift === undefined ? eyeLift : E.faceLift;
      const round = r => (onHead ? new THREE.RingGeometry(0, r, 30, 3) : new THREE.CircleGeometry(r, 30)), eyeOval = round(er), eyeHalo = round(er * 1.45);
      const lay = (geo, at, lift, turn) => (onHead ? keloLayOnHead(geo.clone(), Hd.profile, HSX, HSZ, at, lift, turn) : geo);
      const makeEye = s => {
        const at = Hd.kind === 'box'
          ? { p: new THREE.Vector3(s * (E.x || 0.11), E.y, Hd.d / 2 + eyeLift), n: new THREE.Vector3(0, 0, 1) }
          : keloOnSurface(keloProfileR(onHead ? keloRoundProfile(Hd.profile) : Hd.profile, E.y), E.y, s * E.phi, HSX, HSZ, eyeLift);
        const c = Math.cos(s * (E.tilt || 0)), n = Math.sin(s * (E.tilt || 0)), kx = E.sx || 1, ky = E.sy || 1;
        const bent = (geo, dx = 0, dy = 0) => lay(geo, at, eyeLift, (x, y) => { x = (x + dx) * kx; y = (y + dy) * ky; return [x * c - y * n, x * n + y * c]; });
        const eye = new THREE.Group();
        const open = new THREE.Group();
        const halo = new THREE.Mesh(bent(eyeHalo), M.eyeGlow);
        halo.position.z = -0.001;
        open.add(halo, new THREE.Mesh(bent(eyeOval), M.eye));
        const sp = new THREE.Mesh(bent(sparkle, -er * 0.31, er * 0.45), M.shine);
        sp.position.set(-er * 0.31, er * 0.45, 0.002);
        open.add(sp);
        const arc = new THREE.Mesh(bent(eyeArc, 0, -er * 0.35), M.eye);
        arc.position.y = -er * 0.35;
        arc.visible = false;
        eye.add(open, arc);
        eye.userData = { open, arc, sparkle: sp, side: s };
        keloStick(eye, keloHead, at.p, at.n);
        // almond or tilted eyes: the eye group is squashed and turned (the face code animates the open eye inside it)
        if (E.sx || E.sy || E.tilt) { eye.rotateZ(s * (E.tilt || 0)); eye.scale.set(E.sx || 1, E.sy || 1, 1); }
        return eye;
      };
      keloLeftEye = makeEye(-1);
      keloRightEye = makeEye(1);
      if (E.one) keloRightEye.visible = false;   // (a skin with a single eye: eyes.phi 0)
      // A small smile under the eyes (flipped into a frown when he is sad)
      const mouthGeo = new THREE.TorusGeometry(0.04 * (E.mouth || 1), 0.009 * (E.mouth || 1), 5, 14, Math.PI);
      const mouthY = E.y - (E.mouthDy || 0.13);
      const mouthAt = Hd.kind === 'box' ? { p: new THREE.Vector3(0, mouthY, Hd.d / 2 + eyeLift), n: new THREE.Vector3(0, 0, 1) } : onHead ? keloOnSurface(keloProfileR(keloRoundProfile(Hd.profile), mouthY), mouthY, 0, HSX, HSZ, faceLift) : keloOnSurface(keloProfileR(Hd.profile, mouthY) + 0.008, mouthY, 0, HSX, HSZ, 0.011);
      keloMouth = new THREE.Mesh(lay(mouthGeo, mouthAt, faceLift, (x, y) => [-x, -y]), M.eye);   // (it is turned over below)
      keloStick(keloMouth, keloHead, mouthAt.p, mouthAt.n);
      if (S.mouth === false) keloMouth.visible = false;
      keloMouth.rotateZ(Math.PI);  // the arc's open side up: a smile
      // Rosy cheek lights
      keloCheeks = [-1, 1].map(s => {
        const cy = E.y - (E.cheekDy || 0.095), out = E.cheekOut === undefined ? 0.25 : E.cheekOut, w = 1.35 * (E.cheek || 1), h = 0.8 * (E.cheek || 1);
        const at = Hd.kind === 'box' ? { p: new THREE.Vector3(s * ((E.x || 0.11) + 0.06), cy, Hd.d / 2 + eyeLift + 0.001), n: new THREE.Vector3(0, 0, 1) } : onHead ? keloOnSurface(keloProfileR(keloRoundProfile(Hd.profile), cy), cy, s * (E.phi + out), HSX, HSZ, faceLift + 0.001) : keloOnSurface(keloProfileR(Hd.profile, cy) + 0.0034, cy, s * (E.phi + out), HSX, HSZ, 0.012);
        const c = new THREE.Mesh(lay(new THREE.RingGeometry(0, 0.04, 26, 2), at, faceLift + 0.001, (x, y) => [x * w, y * h]), M.cheek);
        keloStick(c, keloHead, at.p, at.n);
        if (S.cheeks === false) c.visible = false;
        c.scale.set(w, h, 1);
        return c;
      });

      // Headphone ears joined by a band over the top of his head
      const earY = 0.3, earX = keloShapeHalfWidth(Hd, earY);
      const earsFrom = keloHead.children.length;
      if (drawn && S.ears === 'phones') {
        const earCup = new THREE.LatheGeometry([[0, -0.045], [0.08, -0.045], [0.1, -0.03], [0.105, 0], [0.1, 0.03], [0.08, 0.045], [0, 0.045]].map(([r, y]) => new THREE.Vector2(r, y)), 22).rotateZ(Math.PI / 2);
        const earRing = new THREE.TorusGeometry(0.075, 0.012, 6, 22).rotateY(Math.PI / 2);
        [-1, 1].forEach(s => {
          keloHead.add(keloMesh(earCup, M.cover, { pos: [s * (earX + 0.004), earY, -0.01] }));
          keloHead.add(keloMesh(earRing, M.amber, { pos: [s * (earX + 0.049), earY, -0.01], shadow: false }));
          keloHead.add(keloMesh(new THREE.CircleGeometry(0.04, 14).rotateY(s * Math.PI / 2), M.shell, { pos: [s * (earX + 0.053), earY, -0.01], shadow: false }));
        });
        const band = keloMesh(new THREE.TorusGeometry(earX + 0.004, 0.024, 6, 26, Math.PI), M.cover, { pos: [0, earY, -0.03] });
        band.scale.set(1, Math.max(0.6, 0.97 * (headTop - earY + 0.03) / (earX + 0.004)), 1);
        keloHead.add(band);
      }
      keloTagParts(keloHead, earsFrom, 'ears');

      // The antenna: a springy stalk with a glowing ball on top that bobs as he moves
      keloAntenna = new THREE.Group();
      keloAntenna.position.set(0.05, headTop - 0.015, -0.02);
      keloAntenna.rotation.z = -0.12;
      keloAntenna.add(keloMesh(new THREE.CylinderGeometry(0.009, 0.013, 0.17, 8), M.frame, { pos: [0, 0.085, 0], shadow: false }));
      keloAntenna.add(keloMesh(new THREE.SphereGeometry(0.038, 14, 10), M.led, { pos: [0, 0.19, 0] }));
      keloAntenna.userData = { rx: 0, rz: 0, vx: 0, vz: 0, last: null, lastV: null };
      if (FILE) keloAntenna.clear();
      if (S.antenna === false) keloAntenna.children.forEach(c => { c.visible = false; });
      keloHead.add(keloAntenna);

      // --- Arms: limbs with ball joints and small hands
      const A = S.arm, limbMat = M[S.limbMat || 'shell'] || M.shell;
      const shoulderBall = new THREE.SphereGeometry(A.shoulder, 24, 16);
      const upperArm = keloLimbGeometry(A.kind, A.upper[0], A.upper[1], KELO_UPPER_ARM - 0.03, 0.006);
      const elbowBall = new THREE.SphereGeometry(A.elbow, 14, 10);
      const forearm = keloLimbGeometry(A.kind, A.fore[0], A.fore[1], KELO_FOREARM - 0.05, 0.008);
      const cuff = new THREE.TorusGeometry(A.fore[1], 0.011, 6, 18).rotateX(Math.PI / 2);
      const wristBall = new THREE.SphereGeometry(0.034, 10, 8);

      const buildArm = s => {
        // s is -1 for his left arm (on -x) and +1 for his right
        const shoulder = new THREE.Group();
        shoulder.position.set(s * KELO_SHOULDER.x, KELO_SHOULDER.y - KELO_HIP_Y, 0);
        if (drawn) shoulder.add(keloMesh(shoulderBall, M.shell));
        if (drawn) shoulder.add(keloMesh(upperArm, mat(A.upperMat, limbMat), { pos: [0, -0.02, 0] }));
        keloTagParts(shoulder, 0, 'arm');
        const elbow = new THREE.Group();
        elbow.position.set(0, -KELO_UPPER_ARM, 0);
        shoulder.add(elbow);
        if (drawn) {
        elbow.add(keloMesh(elbowBall, M.joint));
        keloBellows(elbow, A.elbow * 0.95, 0.026, 3, 0.026, M);
        elbow.add(keloMesh(forearm, mat(A.foreMat, limbMat), { pos: [0, -0.025, 0] }));
        if (A.kind !== 'box') elbow.add(keloMesh(cuff, M.amber, { pos: [0, -KELO_FOREARM + 0.04, 0], shadow: false }));
        keloTagParts(elbow, 0, 'arm');
        }
        const hand = new THREE.Group();
        hand.position.set(0, -KELO_FOREARM, 0);
        elbow.add(hand);
        if (drawn) hand.add(keloMesh(wristBall, M.joint));
        keloTagParts(hand, 0, 'arm');
        buildKeloHand(hand, s, M);
        return { shoulder, elbow, hand };
      };
      const L = buildArm(-1), R = buildArm(1);
      keloLeftArm = L.shoulder; keloLeftElbow = L.elbow; keloLeftHand = L.hand;
      keloRightArm = R.shoulder; keloRightElbow = R.elbow; keloRightHand = R.hand;
      keloBody.add(keloLeftArm, keloRightArm);

      // --- Legs, knees and boots
      const G = S.leg, B = S.boot;
      const hipBall = new THREE.SphereGeometry(G.hip, 16, 12);
      const thigh = keloLimbGeometry(G.kind, G.thigh[0], G.thigh[1], KELO_THIGH - 0.04, 0.01);
      const kneeBall = new THREE.SphereGeometry(G.knee, 14, 10);
      const shin = keloLimbGeometry(G.kind, G.shin[0], G.shin[1], KELO_SHIN - 0.08, 0.012);
      const ankleBall = new THREE.SphereGeometry(0.05, 12, 8);
      const ankleY = KELO_LEG_Y - KELO_THIGH - KELO_SHIN;   // how high his ankles are above the ground
      const sole = new THREE.CylinderGeometry(1, 1, 1, 24);
      const toe = B.toe !== undefined ? B.toe : 0.05;
      const bootMade = B.kind === 'box' ? keloBootParts(B, toe, G.shin[1]) : null;
      // two feet, never one slab: a boot wider than his stance stands a little further out under his ankle
      const bootOut = B === KELO_SHAPE_CLASSIC.boot ? 0 : Math.max(0, B.w + 0.012 - KELO_PROPS.hipX);
      const bootGeo = bootMade ? bootMade.upper
        : B.kind === 'ball' ? new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)
        : new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);

      const buildLeg = s => {
        const hip = new THREE.Group();
        hip.position.set(s * KELO_PROPS.hipX, KELO_LEG_Y, 0);
        if (drawn) hip.add(keloMesh(hipBall, M.joint));
        if (drawn) hip.add(keloMesh(thigh, mat(G.thighMat, limbMat), { pos: [0, -0.02, 0] }));
        keloTagParts(hip, 0, 'leg');
        const knee = new THREE.Group();
        knee.position.set(0, -KELO_THIGH, 0);
        hip.add(knee);
        if (drawn) knee.add(keloMesh(kneeBall, M.joint));
        if (drawn) keloBellows(knee, G.knee * 0.96, 0.034, 3, 0.034, M);
        if (drawn) knee.add(keloMesh(shin, mat(G.shinMat, limbMat), { pos: [0, -0.04, 0] }));
        keloTagParts(knee, 0, 'leg');
        const ankle = new THREE.Group();
        ankle.position.set(0, -KELO_SHIN, 0);
        knee.add(ankle);
        if (drawn) ankle.add(keloMesh(ankleBall, M.joint));
        keloTagParts(ankle, 0, 'leg');
        const bootX = s * bootOut;
        if (!drawn) { /* in the file */ } else if (bootMade) {
          ankle.add(keloMesh(bootGeo, mat(B.mat, M.shell), { pos: [bootX, -ankleY + (B.lift || 0), 0] }), keloMesh(bootMade.under, mat(B.soleMat, M.rubber), { pos: [bootX, -ankleY + (B.lift || 0), 0] }));
          if (B.shaft !== 0) ankle.add(keloMesh(bootMade.shaft, mat(B.shaftMat || B.mat, M.shell), { pos: [bootX * 0.5, -ankleY + (B.lift || 0), 0] }));
        } else {
          const b = keloMesh(bootGeo, mat(B.mat, M.shell), { pos: [bootX, -ankleY + (B.sole || 0.025), toe] });
          b.scale.set(B.w, B.h, B.l);
          ankle.add(b);
          const soleH = B.sole || 0.025;
          const so = keloMesh(sole, M.rubber, { pos: [bootX, -ankleY + soleH / 2, toe] });
          so.scale.set(B.w + 0.005, soleH, B.l + 0.005);
          ankle.add(so);
        }
        keloTagParts(ankle, 1, 'boot');
        keloGroup.add(hip);
        return { hip, knee, ankle };
      };
      const LL = buildLeg(-1), RL = buildLeg(1);
      keloLeftLeg = LL.hip; keloLeftKnee = LL.knee; keloLeftFoot = LL.ankle;
      keloRightLeg = RL.hip; keloRightKnee = RL.knee; keloRightFoot = RL.ankle;

      // His proportions (classic: nothing changes)
      keloProportion([keloBody], [L.shoulder, R.shoulder, L.elbow, R.elbow, LL.hip, RL.hip, LL.knee, RL.knee], [LL.ankle, RL.ankle]);
      keloHead.position.y = KELO_NECK_Y;
      keloHead.scale.setScalar(KELO_PROPS.head);
      L.hand.scale.setScalar(KELO_PROPS.hand); R.hand.scale.setScalar(KELO_PROPS.hand);

      // The Blender model's parts in place of the drawn ones, where his skin has the classic shape
      // (js/kelo-model.js; off unless switched on, and only once its file has loaded)
      if (typeof keloModelDress === 'function') {
        keloModelDress({ S, M, mat, limbMat, joints: { body: keloBody, pack, head: keloHead, lArm: L.shoulder, rArm: R.shoulder, lElbow: L.elbow, rElbow: R.elbow,
          lHand: L.hand, rHand: R.hand, lLeg: LL.hip, rLeg: RL.hip, lKnee: LL.knee, rKnee: RL.knee, lFoot: LL.ankle, rFoot: RL.ankle } });
      }

      // One mesh per material on each joint (the seams, bellows and shells added above)
      const keep = new Set([keloMouth, ...keloCheeks]);
      if (typeof skinSurfaceUVs === 'function') skinSurfaceUVs(keloGroup);
      [keloBody, keloHead, pack, L.shoulder, L.elbow, L.hand, R.shoulder, R.elbow, R.hand, LL.hip, LL.knee, LL.ankle, RL.hip, RL.knee, RL.ankle]
        .forEach(g => keloJoinRigid(g, keep));

      // His skin's own parts (js/skins.js), each in a "skin" group on the bone it rides on
      keloSkinRig = {};
      if (typeof keloDressSkin === 'function') {
        keloDressSkin(skinId, M, keloSkinRig = {
          group: keloGroup, body: keloBody, head: keloHead, pack,
          lArm: L.shoulder, rArm: R.shoulder, lElbow: L.elbow, rElbow: R.elbow, lHand: L.hand, rHand: R.hand,
          lLeg: LL.hip, rLeg: RL.hip, lKnee: LL.knee, rKnee: RL.knee, lFoot: LL.ankle, rFoot: RL.ankle,
          lEye: keloLeftEye, rEye: keloRightEye, antenna: keloAntenna, cheeks: keloCheeks,
          S, headProfile, HSX, HSZ, torsoProfile, TSX, TSZ, ankleY, bootOut, earX, earY, headTop
        });
      }
      if (FILE) keloSkinPutOn(FILE, keloSkinDef(skinId), M, { body: keloBody, pack, head: keloHead, lArm: L.shoulder, rArm: R.shoulder, lElbow: L.elbow, rElbow: R.elbow,
        lHand: L.hand, rHand: R.hand, lLeg: LL.hip, rLeg: RL.hip, lKnee: LL.knee, rKnee: RL.knee, lFoot: LL.ankle, rFoot: RL.ankle }, keloSkinRig);

      // his skin's own parts are stretched the same way
      const skinOnly = c => c.name === 'keloSkin';
      keloProportion([keloBody], [L.shoulder, R.shoulder, L.elbow, R.elbow, LL.hip, RL.hip, LL.knee, RL.knee], [LL.ankle, RL.ankle], skinOnly);
      buildKeloHandTools(M);
      buildKeloSkateBoots(LL.ankle, RL.ankle, B, ankleY, M);
      const skinDef = typeof keloSkinDef === 'function' ? keloSkinDef(skinId) : null;
      keloSkinBuilt = { skin: skinId, M, update: skinDef && typeof skinFrame === 'function' ? skinFrame.bind(null, skinDef, keloSkinRig) : null };
      keloGroup.traverse(o => keloBuiltParts.add(o));
      if (opts.detached) return;

      const startGroundY = getIslandGroundHeight(state.botPos.x, state.botPos.z);
      state.botAltitudeY = startGroundY;
      keloGroup.position.set(state.botPos.x, startGroundY, state.botPos.z);
      scene.add(keloGroup);
      if (!FILE && typeof keloWearSoon === 'function' && keloSkinHasFile(keloSkinDef(skinId))) keloWearSoon(skinId);   // (his own file is on its way)
    }

// A small hand at the wrist: a rounded palm, three two-jointed fingers and an opposable thumb.
// s is -1 for the left hand, +1 for the right; the palm faces his body (-s along x).
let _keloHandParts = null;
function buildKeloHand(hand, s, M) {
      if (!_keloHandParts) {
        const seg = (r, len) => new THREE.LatheGeometry(keloCapsuleProfile(r, r * 0.92, len + r * 0.7).map(([a, b]) => new THREE.Vector2(a, b + r * 0.7)), 8);   // (each piece starts inside the one before it: no air at a bent knuckle)
        _keloHandParts = {
          palm: keloRoundedBox(0.04, 0.07, 0.078, 0.018, 0.01),
          prox: seg(0.0145, 0.036),
          dist: seg(0.0135, 0.032),
          thumbA: seg(0.015, 0.03),
          thumbB: seg(0.014, 0.028)
        };
      }
      const P = _keloHandParts;
      const palm = keloMesh(P.palm, M.cover, { pos: [0, -0.048, 0] });
      hand.add(palm);
      keloPartTags.set(palm, 'palm');
      const fingers = [];
      [0.024, 0, -0.024].forEach(z => {
        const base = new THREE.Group();
        base.position.set(-s * 0.003, -0.083, z);
        base.add(keloMesh(P.prox, M.cover, { shadow: false }));
        const tip = new THREE.Group();
        tip.position.y = -0.036;
        tip.add(keloMesh(P.dist, M.shell, { shadow: false }));
        base.add(tip);
        hand.add(base);
        fingers.push({ base, tip });
      });
      // the thumb sits at the front edge of the palm, toward the palm side
      const thumb = new THREE.Group();
      thumb.position.set(-s * 0.012, -0.035, 0.038);
      thumb.add(keloMesh(P.thumbA, M.cover, { shadow: false }));
      const thumbTip = new THREE.Group();
      thumbTip.position.y = -0.03;
      thumbTip.add(keloMesh(P.thumbB, M.shell, { shadow: false }));
      thumb.add(thumbTip);
      hand.add(thumb);
      hand.userData = { side: s, fingers, thumb, thumbTip, grip: KELO_REST_GRIP };
      setKeloGrip(hand, KELO_REST_GRIP);
    }

const KELO_THUMB_OVER = [0, -2.2, 1.4];
// Curl a hand's fingers: 0 open and spread, 1 a closed fist around a handle
function setKeloGrip(hand, grip) {
      const u = hand && hand.userData;
      if (!u || !u.fingers) return;
      const s = u.side, g = Math.max(0, Math.min(1, grip));
      u.fingers.forEach((f, i) => {
        f.base.rotation.set((1 - i) * 0.12 * (1 - g), 0, -s * (0.08 + g * 1.45));
        f.tip.rotation.z = -s * (0.1 + g * 1.55);
      });
      u.thumb.rotation.set(-0.5 + g * 0.75, 0, -s * (0.35 + g * 0.55));
      u.thumbTip.rotation.z = -s * (0.15 + g * 0.6);
      // (thumbOver, 0 to 1: a rim between them. His fingers come up under it, his thumb goes up outside it and lies over its top)
const o = u.thumbOver || 0, TH = KELO_THUMB_OVER; if (o > 0.001) { u.thumb.rotation.x += (TH[0] - u.thumb.rotation.x) * o; u.thumb.rotation.z += (s * TH[1] - u.thumb.rotation.z) * o; u.thumbTip.rotation.z += (s * TH[2] - u.thumbTip.rotation.z) * o; }
    }

// The middle of a palm (or of a fist) in keloGroup's own coordinates, so carried things sit in his hands
const _keloPalmPoint = new THREE.Vector3();
function keloPalmLocal(hand, out) {
      const s = hand.userData.side || 1;
      out.copy(_keloPalmPoint.set(-s * 0.024, -KELO_PALM, 0.0));
      hand.localToWorld(out);
      return keloGroup.worldToLocal(out);
    }

// --- His face and antenna, every frame --------------------------------------------------------

const keloFace = { mood: 'neutral', w: { happy: 0, sad: 0, sleep: 0 }, blink: 0, nextBlinkAt: 0, blinkStart: -1 };
const _keloAntennaPos = new THREE.Vector3();

// What his face should show: asleep, happy (big ^ ^ eyes and a wide smile), sad (droopy eyes and a
// little frown) or his everyday look
function keloMoodNow(resting) {
      if (resting) return 'sleep';
      const emote = typeof keloEmote !== 'undefined' && keloEmote ? keloEmote.name : '';
      if (/^(wave|cheer|dance|celebrate)$/.test(emote)) return 'happy';
      if (emote === 'shiver') return 'sad';
      if (state.microPose === 'stumble' || (state.happiness ?? 70) < 35 || (state.health ?? 80) < 25) return 'sad';
      if ((state.happiness ?? 70) >= 80) return 'happy';
      return 'neutral';
    }

function updateKeloFace(t, dt, resting) {
      if (!keloLeftEye || !keloLeftEye.userData.open) return;
      const f = keloFace;
      f.mood = keloMoodNow(resting);
      ['happy', 'sad', 'sleep'].forEach(k => { f.w[k] = dampTo(f.w[k], f.mood === k ? 1 : 0, 8, dt); });
      // Blink every few seconds (a quick close and open), now and then twice in a row
      if (t >= f.nextBlinkAt) {
        f.blinkStart = t;
        f.nextBlinkAt = t + (Math.random() < 0.2 ? 0.35 : 2.2 + Math.random() * 3.5);
      }
      const b = t - f.blinkStart;
      const blink = b >= 0 && b < 0.16 ? Math.sin(b / 0.16 * Math.PI) : 0;
      const shut = Math.max(blink, f.w.sleep);
      const { happy, sad } = f.w;
      [keloLeftEye, keloRightEye].forEach(eye => {
        const u = eye.userData;
        // the open eye squashes for a blink or sleep, droops and tilts when sad, and gives way to the arc when happy
        const openK = 1 - happy;
        u.open.visible = openK > 0.05;
        u.arc.visible = happy > 0.05;
        u.open.scale.set(0.95 + 0.1 * sad, Math.max(0.06, (1.2 - 0.45 * sad) * (1 - 0.94 * shut)) * openK + 0.0001, 1);
        u.open.position.y = -0.012 * sad;
        u.open.rotation.z = u.side * 0.3 * sad;
        u.sparkle.visible = shut < 0.5;
        u.arc.scale.setScalar(Math.max(0.0001, happy));
      });
      // smile wide when happy, flip into a frown when sad
      keloMouth.scale.set(1 + 0.45 * happy - 0.2 * sad, (1 + 0.3 * happy) * (1 - 2 * sad), 1);
      // his mouth moves while he talks (js/humanize.js)
      if (typeof keloTalkMouth === 'function') keloMouth.scale.y *= keloTalkMouth(t);
      keloCheeks.forEach(c => { c.material.opacity = 0.35 + 0.45 * happy - 0.25 * sad; });

      // Antenna: a damped spring pushed by how his head speeds up and slows down
      const a = keloAntenna.userData;
      keloAntenna.getWorldPosition(_keloAntennaPos);
      if (dt > 0 && a.last) {
        const vx = (_keloAntennaPos.x - a.last.x) / dt, vy = (_keloAntennaPos.y - a.last.y) / dt, vz = (_keloAntennaPos.z - a.last.z) / dt;
        if (a.lastV && Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 60) {
          // how hard he accelerated, turned into his own left-right and front-back
          const ax = (vx - a.lastV.x) / dt, ay = (vy - a.lastV.y) / dt, az = (vz - a.lastV.z) / dt;
          const yaw = keloGroup.rotation.y;
          const side = ax * Math.cos(yaw) - az * Math.sin(yaw), fwd = ax * Math.sin(yaw) + az * Math.cos(yaw);
          // (an impulse tuned per 60 fps frame, so scaled by the frame time)
          a.vx += (-fwd * 0.012 + ay * 0.006) * dt * 60;   // a bounce up or down nods it too
          a.vz += side * 0.012 * dt * 60;
        }
        a.lastV = { x: vx, y: vy, z: vz };
        const k = 140, c = 7;
        a.vx += (-k * a.rx - c * a.vx) * dt;
        a.vz += (-k * a.rz - c * a.vz) * dt;
        a.rx = Math.max(-0.6, Math.min(0.6, a.rx + a.vx * dt));
        a.rz = Math.max(-0.6, Math.min(0.6, a.rz + a.vz * dt));
      }
      a.last = _keloAntennaPos.clone();
      keloAntenna.rotation.set(a.rx, 0, -0.12 + a.rz);
      // a skin's moving parts (a skirt that lifts with his knees...)
      if (keloSkinBuilt && keloSkinBuilt.update) { try { keloSkinBuilt.update(dt); } catch (e) {} }
    }

// The built-in tools he holds in his right fist: a core drill / auger and a TIG welding torch.
// Their handles run front to back through his fist; the business end points on past his fingers,
// so they aim wherever his forearm points.
function buildKeloHandTools(M) {
      const yellow = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.5, roughness: 0.32 });
      const steel = new THREE.MeshStandardMaterial({ color: 0xb6c2cf, metalness: 0.92, roughness: 0.18 });
      const fist = new THREE.Vector3(-0.02, -0.075, 0);

      keloDrillToolGroup = new THREE.Group();
      keloDrillToolGroup.position.copy(fist);
      keloDrillToolGroup.add(keloMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 10).rotateX(Math.PI / 2), M.rubber));
      keloDrillToolGroup.add(keloMesh(keloRoundedBox(0.09, 0.14, 0.11, 0.03), yellow, { pos: [0, -0.1, 0] }));
      keloDrillToolGroup.add(keloMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 12), M.frame, { pos: [0, -0.19, 0] }));
      // the spinning bit; scene.js turns keloDrillBitMesh about its own z axis, which points down the bit
      const bitHolder = new THREE.Group();
      bitHolder.position.set(0, -0.21, 0);
      bitHolder.rotation.x = Math.PI / 2;
      keloDrillBitMesh = new THREE.Group();
      const shaft = keloMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 8).rotateX(Math.PI / 2), steel, { pos: [0, 0, 0.16] });
      const point = keloMesh(new THREE.ConeGeometry(0.028, 0.07, 8).rotateX(Math.PI / 2), steel, { pos: [0, 0, 0.355] });
      keloDrillBitMesh.add(shaft, point);
      for (let i = 0; i < 5; i++) {
        const flute = keloMesh(new THREE.TorusGeometry(0.029, 0.007, 5, 12), steel, { pos: [0, 0, 0.07 + i * 0.053], shadow: false });
        flute.rotation.x = 0.35;
        flute.rotation.z = i * 1.2;
        keloDrillBitMesh.add(flute);
      }
      bitHolder.add(keloDrillBitMesh);
      keloDrillToolGroup.add(bitHolder);
      keloDrillToolGroup.visible = false;
      keloRightHand.add(keloDrillToolGroup);

      keloWeldTorchGroup = new THREE.Group();
      keloWeldTorchGroup.position.copy(fist);
      const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.3, roughness: 0.45 });
      keloWeldTorchGroup.add(keloMesh(new THREE.CylinderGeometry(0.02, 0.024, 0.17, 10).rotateX(Math.PI / 2), red));
      keloWeldTorchGroup.add(keloCable([[0, 0, -0.08], [0, 0.03, -0.16], [0, 0.11, -0.22]], 0.011, M.rubber));
      // the neck bends from the front of the handle down past his fingers to the nozzle
      keloWeldTorchGroup.add(keloCable([[0, 0, 0.08], [0, -0.045, 0.115], [0, -0.125, 0.105]], 0.012, M.frame));
      keloWeldTorchGroup.add(keloMesh(new THREE.ConeGeometry(0.02, 0.065, 10).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.2 }), { pos: [0, -0.155, 0.105] }));
      keloWeldTipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      keloWeldTipGlow.position.set(0, -0.195, 0.105);
      keloWeldTorchGroup.add(keloWeldTipGlow);
      keloWeldTorchGroup.visible = false;
      keloRightHand.add(keloWeldTorchGroup);
    }

let keloLeftSkate = null, keloRightSkate = null, keloSkatesOn = false;
let _keloSkateParts = null;
const KELO_SKATE_BLADE_H = 0.045;

function buildKeloSkateBoots(lAnkle, rAnkle, B, ankleY, M) {
      const toe = B.toe !== undefined ? B.toe : 0.05;
      const bw = Math.max(0.11, B.w + 0.014);
      const bh = Math.max(0.11, B.h + 0.015);
      const bl = Math.max(0.18, B.l + 0.018);
      const upperMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.15 });
      const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.1 });
      const laceMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
      const holderMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.55 });
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.94 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.45, metalness: 0.1 });

      const makeSkate = ankle => {
        const g = new THREE.Group();
        const soleY = -ankleY;
        // Boot shell wrapping Kelo's regular boot + high ankle cuff
        const shell = keloMesh(keloRoundedBox(bw * 2, bh, bl * 2, Math.min(bw, bh) * 0.42, 0.014), upperMat, { pos: [0, soleY + bh * 0.52, toe] });
        const cuff = keloMesh(new THREE.CylinderGeometry(bw * 0.78, bw * 0.88, 0.11, 16), upperMat, { pos: [0, soleY + bh + 0.035, toe - bl * 0.36] });
        const strap = keloMesh(new THREE.CylinderGeometry(bw * 0.82, bw * 0.82, 0.026, 16), cuffMat, { pos: [0, soleY + bh + 0.065, toe - bl * 0.36] });
        // Laces along the instep
        for (let i = 0; i < 3; i++) {
          g.add(keloMesh(keloRoundedBox(bw * 0.9, 0.014, 0.022, 0.005), laceMat, { pos: [0, soleY + bh * 0.78 + i * 0.025, toe + bl * 0.15 - i * 0.045] }));
        }
        // Sole plate
        const plate = keloMesh(keloRoundedBox(bw * 1.95, 0.024, bl * 1.95, 0.01, 0.008), M.rubber, { pos: [0, soleY + 0.008, toe] });
        g.add(shell, cuff, strap, plate);

        // Ice blade assembly (bottom of blade at soleY - KELO_SKATE_BLADE_H)
        const iceGroup = new THREE.Group();
        const frontPost = keloMesh(keloRoundedBox(0.026, KELO_SKATE_BLADE_H, 0.036, 0.008), holderMat, { pos: [0, soleY - KELO_SKATE_BLADE_H * 0.45, toe + bl * 0.48] });
        const rearPost = keloMesh(keloRoundedBox(0.026, KELO_SKATE_BLADE_H, 0.04, 0.008), holderMat, { pos: [0, soleY - KELO_SKATE_BLADE_H * 0.45, toe - bl * 0.48] });
        const blade = keloMesh(keloRoundedBox(0.012, 0.018, bl * 2.18, 0.004), bladeMat, { pos: [0, soleY - KELO_SKATE_BLADE_H + 0.009, toe + 0.01] });
        // Slight rocker curve at toe & heel
        const toeTip = keloMesh(keloRoundedBox(0.012, 0.015, 0.035, 0.004), bladeMat, { pos: [0, soleY - KELO_SKATE_BLADE_H + 0.016, toe + bl * 1.08] });
        toeTip.rotation.x = -0.35;
        iceGroup.add(frontPost, rearPost, blade, toeTip);

        // Inline/roller wheel assembly (hidden unless roller/inline skates)
        const rollerGroup = new THREE.Group();
        const frame = keloMesh(keloRoundedBox(0.03, 0.024, bl * 1.9, 0.006), holderMat, { pos: [0, soleY - 0.012, toe] });
        rollerGroup.add(frame);
        [-0.65, -0.22, 0.22, 0.65].forEach(f => {
          const w = keloMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 14).rotateZ(Math.PI / 2), wheelMat, { pos: [0, soleY - 0.026, toe + bl * f] });
          rollerGroup.add(w);
        });
        rollerGroup.visible = false;

        g.add(iceGroup, rollerGroup);
        g.visible = false;
        ankle.add(g);
        return { group: g, iceGroup, rollerGroup };
      };

      const L = makeSkate(lAnkle);
      const R = makeSkate(rAnkle);
      keloLeftSkate = L.group;
      keloRightSkate = R.group;
      _keloSkateParts = { L, R, upperMat, cuffMat };
      setKeloSkates(Boolean(typeof state !== 'undefined' && state && state.isSkating), (typeof state !== 'undefined' && state && state.skateItem) || '');
    }

function setKeloSkates(on, itemName = '') {
      keloSkatesOn = Boolean(on);
      if (!keloLeftSkate || !keloRightSkate || !_keloSkateParts) return;
      const lower = String(itemName || '').toLowerCase();
      const roller = /roller|inline/.test(lower);
      const figure = /figure|white/.test(lower);
      _keloSkateParts.upperMat.color.setHex(figure ? 0xf8fafc : roller ? 0x0f172a : 0x1e293b);
      _keloSkateParts.cuffMat.color.setHex(figure ? 0x38bdf8 : roller ? 0xa855f7 : 0xf59e0b);
      [_keloSkateParts.L, _keloSkateParts.R].forEach(s => {
        s.iceGroup.visible = !roller;
        s.rollerGroup.visible = roller;
        s.group.visible = keloSkatesOn;
      });
    }

