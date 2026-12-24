// Kelo-bot-1 — js/kelo-model.js
// Loaded right after js/skins.js. Kelo-1's body as a model made in Blender (assets/models/kelo/kelo.glb,
// built by tools/blender/kelo/build_kelo.py from the same profiles, joint pivots and bone lengths as
// js/kelo-body.js, with added detail: panel seams, screws, vents, speaker grilles, knee guards, treads).
//
// It is OFF by default until Jeremiah approves it. Switch it on with ?kelomodel=1 in the address, or
// setKeloModelOn(true) (kept in localStorage 'kelo1_blender_kelo'); ?kelomodel=0 switches it off.
//
// How it fits in: the file is only fetched when the switch is on. Until it has loaded (or if it fails),
// the drawn body stays exactly as it was. Once loaded, his look is rebuilt in place (equipKeloSkinLook,
// the same path a skin change takes, so his pose, clip, IK, carried and held things all stay), and
// buildKelo1Character3D calls keloModelDress, which puts the model's meshes on his own joints in place
// of the drawn parts with the same tag (keloPartTags). Only parts whose shape in his current skin is the
// classic one are replaced, so every skin keeps its own shapes; materials come from his skin's palette
// (KELO_MAT_DEFS slots), so every skin keeps its colours. His eyes, mouth, cheeks, antenna, fingers,
// ID badges, heart-light, tools and skates stay the drawn ones (they move, glow or change by code).

// the adult proportions (KELO_ADULT, js/kelo-body.js) have their own file, built with --adult
const KELO_MODEL_FILE = KELO_ADULT ? 'assets/models/kelo/kelo-adult.glb' : 'assets/models/kelo/kelo.glb';
const KELO_MODEL_KEY = 'kelo1_blender_kelo';
const KELO_MODEL_UNITS = 1.6;   // the file is in metres; the game is 1.6 units to the metre
const KELO_MODEL_JOINTS = ['body', 'pack', 'head', 'lArm', 'rArm', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot'];
// parts that cast no shadow (thin lines, glass and lights), as the drawn ones
const KELO_MODEL_NO_SHADOW = new Set(['seam', 'visor', 'glass', 'led', 'amber', 'frame']);
const keloModel = { status: 'off', parts: null, error: '', dressed: 0 };   // parts: joint -> [{ part, slot, geometry }]

function keloModelWanted() {
      try {
        const q = new URLSearchParams(location.search).get('kelomodel');
        if (q === '1' || q === '0') {
          try { localStorage.setItem(KELO_MODEL_KEY, q === '1' ? 'on' : 'off'); } catch (e) {}
          return q === '1';
        }
      } catch (e) {}
      try { return localStorage.getItem(KELO_MODEL_KEY) === 'on'; } catch (e) { return false; }
    }

// Rebuild his look in place with or without the model (same objects, same pose)
function keloModelRefresh() {
      if (typeof keloGroup === 'undefined' || !keloGroup || typeof equipKeloSkinLook !== 'function') return false;
      const id = (typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && keloSkinBuilt.skin) || (typeof keloEquippedSkinId === 'function' ? keloEquippedSkinId() : 'classic');
      const ok = equipKeloSkinLook(id);
      // in LA his parts must be on the LA layer at once (js/latrip.js also re-checks every half second)
      if (typeof laTrip !== 'undefined' && laTrip && laTrip.inLA && typeof laKeloOnLayer === 'function') laKeloOnLayer();
      return ok;
    }

function setKeloModelOn(on) {
      try { localStorage.setItem(KELO_MODEL_KEY, on ? 'on' : 'off'); } catch (e) {}
      if (!on) {
        if (keloModel.status === 'ready') keloModel.status = 'idle';
        keloModelRefresh();
        return Promise.resolve(false);
      }
      return loadKeloModel();
    }

// Fetch and read the file once; later calls share it
let keloModelPromise = null;
function loadKeloModel() {
      if (keloModel.parts) {
        keloModel.status = 'ready';
        keloModelRefresh();
        return Promise.resolve(true);
      }
      if (keloModelPromise) return keloModelPromise;
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        keloModel.status = 'failed'; keloModel.error = 'no GLTFLoader';
        return Promise.resolve(false);
      }
      keloModel.status = 'loading';
      keloModelPromise = new Promise(resolve => {
        new THREE.GLTFLoader().load(KELO_MODEL_FILE, gltf => {
          try {
            keloModel.parts = keloModelReadParts(gltf.scene);
            keloModel.status = keloModelWanted() ? 'ready' : 'idle';
            if (keloModel.status === 'ready') keloModelRefresh();
            resolve(true);
          } catch (e) {
            keloModel.status = 'failed'; keloModel.error = String(e && e.message || e);
            resolve(false);
          }
        }, undefined, e => {
          // a missing or blocked file: the drawn body simply stays
          keloModel.status = 'failed'; keloModel.error = String(e && e.message || e);
          keloModelPromise = null;
          resolve(false);
        });
      });
      return keloModelPromise;
    }

// The meshes on each joint, in the joint's own space and in game units
function keloModelReadParts(root) {
      const out = {};
      const scaled = new Map();   // a mesh shared by the left and right side is scaled once
      root.updateMatrixWorld(true);
      KELO_MODEL_JOINTS.forEach(name => {
        const joint = root.getObjectByName(name);
        if (!joint) return;
        const inv = new THREE.Matrix4().copy(joint.matrixWorld).invert();
        const list = out[name] = [];
        joint.children.forEach(child => {
          if (KELO_MODEL_JOINTS.includes(child.name)) return;
          child.traverse(o => {
            if (!o.isMesh) return;
            const host = o.userData.kelo_part ? o : o.parent;   // several primitives come in as a group
            const part = host.userData.kelo_part, slot = host.userData.kelo_mat || o.material.name;
            if (!part || !slot) return;
            // its place relative to the joint, then metres to game units
            const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
            const key = o.geometry.uuid + '|' + m.elements.map(v => v.toFixed(6)).join(',');
            let geo = scaled.get(key);
            if (!geo) {
              geo = o.geometry.clone().applyMatrix4(m).scale(KELO_MODEL_UNITS, KELO_MODEL_UNITS, KELO_MODEL_UNITS);
              geo.computeBoundingSphere();
              scaled.set(key, geo);
            }
            list.push({ part, slot, geometry: geo });
          });
        });
      });
      // the file's own materials are not used (his skin's palette is)
      root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(skinLetGo); });
      if (!out.body || !out.head || !out.lFoot) throw new Error('kelo.glb is missing joints');
      return out;
    }

// Which parts the model may take over for this skin: only where the skin keeps the classic shape
function keloModelCovers(S) {
      const C = KELO_SHAPE_CLASSIC;
      const torso = S.torso === C.torso && S.pelvis === C.pelvis && S.belly === C.belly;
      return {
        torso,
        neck: S.neck !== false,
        pack: torso && S.pack === C.pack,
        head: S.head === C.head,
        face: S.head === C.head && S.face === C.face,
        ears: S.head === C.head && S.ears === 'phones',
        antenna: S.head === C.head && S.antenna !== false,
        arm: S.arm === C.arm,
        palm: true,
        leg: S.leg === C.leg,
        boot: S.boot === C.boot
      };
    }

// Called by buildKelo1Character3D (js/kelo-body.js) with his new parts, before they are joined per material
function keloModelDress({ S, M, mat, limbMat, joints }) {
      if (keloModel.status !== 'ready' || !keloModel.parts || !keloModelWanted()) return 0;
      const covers = keloModelCovers(S);
      const A = S.arm || {}, G = S.leg || {}, B = S.boot || {};
      const slots = {
        torso: mat(S.torsoMat, M.shell), pelvis: mat(S.pelvisMat, M.cover), faceFrame: mat(S.faceFrame, M.cream),
        limbUpper: mat(A.upperMat, limbMat), limbFore: mat(A.foreMat, limbMat), limbThigh: mat(G.thighMat, limbMat), limbShin: mat(G.shinMat, limbMat),
        boot: mat(B.mat, M.shell)
      };
      const keepGeo = new Set(typeof _keloHandParts !== 'undefined' && _keloHandParts ? Object.values(_keloHandParts) : []);
      let added = 0;
      Object.keys(joints).forEach(name => {
        const joint = joints[name], list = keloModel.parts[name];
        if (!joint || !list) return;
        // take off the drawn parts the model replaces
        joint.children.slice().forEach(c => {
          const part = keloPartTags.get(c);
          if (!part || !covers[part]) return;
          joint.remove(c);
          if (c.geometry && !keepGeo.has(c.geometry)) c.geometry.dispose();
        });
        // and hang the model's on the same joint (each build has its own copy, freed with it on a skin change)
        list.forEach(p => {
          if (!covers[p.part]) return;
          const material = slots[p.slot] || M[p.slot];
          if (!material) return;
          const mesh = new THREE.Mesh(p.geometry.clone(), material);
          mesh.name = 'keloModel';
          mesh.castShadow = !KELO_MODEL_NO_SHADOW.has(p.slot);
          mesh.receiveShadow = true;
          if (p.slot === 'visor') mesh.renderOrder = 2;
          keloPartTags.set(mesh, p.part);
          joint.add(mesh);
          added++;
        });
      });
      keloModel.dressed = added;
      return added;
    }

// Start loading at once if the switch is on (the drawn body shows until it arrives)
if (keloModelWanted()) setTimeout(() => { loadKeloModel(); }, 0);

// --- His skins' own files ---------------------------------------------------------------------------------
// A skin with `model: true` (js/skins.js) is a Blender model of its own: assets/models/kelo/skins/<id>.glb, built by
// tools/blender/kelo/skins/<id>.py. The file holds every solid part of him on his joints, by material slot, and his moving
// parts as named groups (R.parts.<name>); js/kelo-body.js then draws only his eyes, fingers and tools.
// Only the skin he wears is loaded, and the ones the picker shows. A change waits for the file and its shaders: the old
// skin stays on until then. A file that can't be read puts him in Classic.
const KELO_SKIN_DIR = 'assets/models/kelo/skins/';
const keloSkinHasFile = skin => Boolean(skin && skin.model && !KELO_ADULT);   // (the adult proportions, a trial that is off, keep the drawn body)
const keloSkinFiles = new Map();   // id -> { status, parts: joint -> [{ slot, geometry }], moves: [{ name, on, at, parts }], uses }
const keloSkinWait = { id: null, turn: 0 };   // the skin on its way

// A frame between the steps of a change (read, build, shaders, put on), so no frame holds two of them. Not while the game starts
function keloSkinPause() { return typeof shaderWarmPlaying === 'function' && shaderWarmPlaying() && typeof shaderWarmPause === 'function' ? shaderWarmPause() : null; }
// The welding light has a shader of its own for whatever he wears (js/weldlook.js weldArcSee, which looks him over twice a second). Asked for before the
// shaders are made and as he puts it on, or the first picture of him waited for all of them anew (43 ms with the Dragon)
function keloSkinArc(root) { if (typeof weldArcSee === 'function' && typeof weldStudio !== 'undefined' && weldStudio) weldArcSee(root); }
function keloSkinFile(id) {
      const f = keloSkinFiles.get(id);
      return f && f.status === 'ready' ? f : null;
    }
function loadKeloSkinFile(id) {
      const was = keloSkinFiles.get(id);
      if (was) return was.promise;
      const rec = { status: 'loading', parts: null, moves: null, error: '' };
      keloSkinFiles.set(id, rec);
      const fail = e => { rec.status = 'failed'; rec.error = String(e && e.message || e); keloSkinFiles.delete(id); console.warn('Skin file failed', id, rec.error); return false; };
      if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') return rec.promise = Promise.resolve(fail('no GLTFLoader'));
      const scripts = typeof document === 'undefined' || document.readyState !== 'loading' ? null : new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
      return rec.promise = new Promise((ok, no) => new THREE.GLTFLoader().load(`${KELO_SKIN_DIR}${id}.glb`, ok, undefined, no))
        .then(gltf => scripts ? scripts.then(() => gltf) : gltf)   // (its surfaces are looked up in scripts that may still be loading)
        .then(async gltf => {   // (the shorter lists of triangles for when he is small on the screen, tools/blender/kelo/far.py)
          const todo = []; gltf.scene.traverse(o => { if (o.isMesh && o.userData.far !== undefined) todo.push(gltf.parser.getDependency('accessor', o.userData.far).then(a => { o.geometry.userData.far = a.array; })); });
          await Promise.all(todo); await keloSkinPause(); return gltf;
        })
        .then(gltf => { Object.assign(rec, keloSkinReadFile(gltf.scene), { status: 'ready' }); return true; }).catch(fail);
    }
// A shape in plain numbers and game units, in its joint's own space; mirrored ones (his left side) turned right side out
function keloSkinGeometry(src, M) {
      const g = new THREE.BufferGeometry(), v = new THREE.Vector3(), flip = M.determinant() < 0, N = new THREE.Matrix3().getNormalMatrix(M);
      const n = src.attributes.position.count, P = new Float32Array(n * 3), O = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(M).multiplyScalar(KELO_MODEL_UNITS).toArray(P, i * 3);
        v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(N).normalize().toArray(O, i * 3);
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(O, 3));
      const uv = src.attributes.uv;
      if (uv) { const T = new Float32Array(n * 2); for (let i = 0; i < n; i++) { T[i * 2] = uv.getX(i) * 4; T[i * 2 + 1] = 1 - uv.getY(i) * 4; } g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); }   // (written at a quarter of their size, and upside down as glTF has it)
      const bytes = src.attributes.normal.data;   // (his baked shade rides in the byte each normal leaves free, skinlib.py pack)
      if (bytes && bytes.stride === 4) { const C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { C[i * 4] = C[i * 4 + 1] = C[i * 4 + 2] = bytes.array[i * 4 + 3] & 255; C[i * 4 + 3] = 255; } g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); }
      const turned = J => { const I = J.slice(); if (flip) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } return I; };
      g.setIndex(new THREE.BufferAttribute(turned(src.index.array), 1)); if (src.userData.far) g.userData.far = turned(src.userData.far);
      g.computeBoundingSphere();
      g.userData.shared = true;   // (one shape for every figure of this skin: freed with the file, not with a figure)
      return g;
    }
function keloSkinReadFile(root) {
      const parts = {}, moves = [], M = new THREE.Matrix4();
      const own = (o, list) => o.children.forEach(c => { if (!c.isMesh) return; c.updateMatrix(); list.push({ slot: c.material.name, geometry: keloSkinGeometry(c.geometry, M.copy(c.matrix)) }); });
      const walk = (o, on) => o.children.forEach(c => {
        if (c.isMesh) return;
        const list = [];
        if (KELO_MODEL_JOINTS.includes(c.name)) parts[c.name] = list;
        else if (!on) return;   // (hangs on no joint: a leftover, not a part of him)
        else moves.push({ name: c.name, on, cloth: c.userData.kelo_cloth ? JSON.parse(c.userData.kelo_cloth) : null, at: c.position.clone().multiplyScalar(KELO_MODEL_UNITS), parts: list });
        own(c, list); walk(c, c.name);
      });
      walk(root, null);
      root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); skinLetGo(o.material); } });
      if (!parts.body || !parts.head || !parts.lFoot) throw new Error('joints are missing');
      return { parts, moves };
    }
// The picker, or a change of skin, is done with it: let it go, unless he wears it, is about to, or the preview shows it
function dropKeloSkinFile(id) {
      const f = keloSkinFile(id), P = typeof skinUI !== 'undefined' && skinUI.preview;
      if (!f || (keloSkinBuilt && keloSkinBuilt.skin === id) || keloSkinWait.id === id || (P && P.id === id)) return;
      [...Object.values(f.parts), ...f.moves.map(m => m.parts)].forEach(l => l.forEach(p => { p.geometry.dispose(); if (p.geometry.userData.farGeo) p.geometry.userData.farGeo.dispose(); }));
      Object.values(f.strips || {}).forEach(S => ['roughnessMap', 'emissiveMap', 'clearcoatMap'].forEach(k => { if (S[k]) S[k].dispose(); }));
      keloSkinFiles.delete(id);
    }
// Fewer draws: his plain parts (no picture on them) differ only in colour, gloss, metal and glow, so on each bone they become
// one mesh, the lacquered ones another. The colour goes into the corners, the rest into a strip of pixels, one for each slot.
// Not joined: slots whose material a skin's `update` changes (`live`), and its `effects`. Done once a file.
function keloSkinJoin(file, skin, own) {
      if (file.strips) return;
      const apart = new Set([...(skin.live || []), ...(skin.effects || [])]), slots = { plain: [], paint: [] };
      const kind = slot => {
        const m = own[slot];
        if (!m || !m.isMeshStandardMaterial || apart.has(slot) || m.userData.skinSurface || m.transparent || m.opacity < 1 || m.side !== THREE.FrontSide || m.flatShading || (m.envMap && m.envMapIntensity !== 1)) return null;   // (three.js reads envMapIntensity only with a reflection of its own)
        if (['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'].some(k => m[k])) return null;
        if (!m.isMeshPhysicalMaterial) return 'plain';
        return m.sheen > 0 || m.transmission > 0 || m.iridescence > 0 || m.anisotropy > 0 ? null : m.clearcoat > 0 ? 'paint' : 'plain';
      };
      const lists = [...Object.values(file.parts), ...file.moves.filter(m => !m.cloth).map(m => m.parts)];
      lists.forEach(l => l.forEach(({ slot }) => { const k = kind(slot); if (k && !slots[k].includes(slot)) slots[k].push(slot); }));
      lists.forEach(l => ['plain', 'paint'].forEach(k => {
        const set = l.filter(p => slots[k].includes(p.slot)); if (!set.length) return;
        const n = set.reduce((t, p) => t + p.geometry.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint16Array(n * 4).fill(65535), T = new Float32Array(n * 2);
        const I = new (n < 65536 ? Uint16Array : Uint32Array)(set.reduce((t, p) => t + p.geometry.index.count, 0)); let v = 0, i = 0;
        const low = g => g.userData.far || g.index.array, F = set.some(p => p.geometry.userData.far) ? new I.constructor(set.reduce((t, p) => t + low(p.geometry).length, 0)) : null; let f = 0;
        set.forEach(({ slot, geometry: g }) => {
          const c = own[slot].color, shade = g.attributes.color, u = (slots[k].indexOf(slot) + 0.5) / slots[k].length, q = g.attributes.position.count, J = g.index.array;
          P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3);
          for (let a = 0; a < q; a++) { const w = shade ? shade.array[a * 4] / 255 : 1, o = (v + a) * 4; C[o] = Math.round(c.r * w * 65535); C[o + 1] = Math.round(c.g * w * 65535); C[o + 2] = Math.round(c.b * w * 65535); T[(v + a) * 2] = u; T[(v + a) * 2 + 1] = 0.5; }
          for (let a = 0; a < J.length; a++) I[i++] = J[a] + v;
          if (F) { const Q = low(g); for (let a = 0; a < Q.length; a++) F[f++] = Q[a] + v; }
          v += q; g.dispose();
        });
        const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.shared = true; if (F) g.userData.far = F;
        g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
        g.computeBoundingSphere();
        const shadow = set.some(p => !KELO_MODEL_NO_SHADOW.has(p.slot));
        l.splice(0, l.length, ...l.filter(p => !set.includes(p)), { slot: k, geometry: g, shadow });
      }));
      const strip = (list, f) => {
        const d = new Uint8Array(list.length * 4); list.forEach((s, i) => f(own[s]).forEach((x, k) => { d[i * 4 + k] = Math.round(Math.max(0, Math.min(1, x)) * 255); }));
        const t = new THREE.DataTexture(d, list.length, 1); t.userData.shared = true; t.needsUpdate = true; return t;   // (it belongs to the file, as the shapes do)
      };
      file.strips = {};
      Object.entries(slots).forEach(([k, list]) => {
        if (!list.length) return;
        const S = file.strips[k] = { color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 };
        S.roughnessMap = S.metalnessMap = strip(list, m => [0, m.roughness, m.metalness, 1]);
        const glow = Math.max(...list.map(s => { const e = own[s].emissive; return Math.max(e.r, e.g, e.b) * own[s].emissiveIntensity; }));
        if (glow > 0) { S.emissive = 0xffffff; S.emissiveIntensity = glow; S.emissiveMap = strip(list, m => [m.emissive.r, m.emissive.g, m.emissive.b].map(x => x * m.emissiveIntensity / glow).concat(1)); }
        if (k === 'paint') { S.clearcoat = 1; S.clearcoatRoughness = 1; S.clearcoatMap = S.clearcoatRoughnessMap = strip(list, m => [m.clearcoat, m.clearcoatRoughness, 0, 1]); }
      });
    }
// Drawn small, he needs fewer triangles: most of the full ones are smaller than a pixel then, and each still lights a block of
// four. The shorter list uses the same corners and moves no surface by more than 3.5 mm (far.py), so up to KELO_SKIN_FAR_PX
// pixels a game unit it is under a pixel off. (his height is 2.6 units)
const KELO_SKIN_FAR_PX = 150;
function keloSkinFarOf(g) {
      if (!g.userData.far) return null;
      if (g.userData.farGeo) return g.userData.farGeo;
      const h = new THREE.BufferGeometry(); Object.keys(g.attributes).forEach(k => h.setAttribute(k, g.attributes[k]));
      h.setIndex(new THREE.BufferAttribute(g.userData.far, 1)); h.boundingSphere = g.boundingSphere; h.userData.shared = true;
      return g.userData.farGeo = h;
    }
function keloSkinFarSet(R, far) { if (R.isFar === far) return; R.isFar = far; (R.fars || []).forEach(([m, near, small]) => { m.geometry = far ? small : near; }); }
const _keloFar = { v: null, s: null };
function keloSkinFar(R) {   // (js/skins.js skinFrame, each frame)
      if (!R.fars || !R.fars.length || typeof camera === 'undefined' || typeof renderer === 'undefined' || !camera || !renderer) return;
      const F = _keloFar; if (!F.v) { F.v = new THREE.Vector3(); F.s = new THREE.Vector2(); }
      const e = camera.matrixWorld.elements, p = F.v.setFromMatrixPosition(R.group.matrixWorld), d = Math.max(0.1, Math.hypot(p.x - e[12], p.y + 1.3 - e[13], p.z - e[14]) - 0.5);
      const px = renderer.getDrawingBufferSize(F.s).y / 2 * camera.projectionMatrix.elements[5] / d;
      keloSkinFarSet(R, px < KELO_SKIN_FAR_PX * (R.isFar ? 1.08 : 1));
    }
// A cloth from the file: its corners put back in rows (its picture places say which is which), as js/skins.js skinClothFrame moves them. A figure has its own
function keloSkinCloth(src, { nu, nv, size }, m) {
      const g = new THREE.BufferGeometry(), w = nu + 1, n = w * (nv + 1), uv = src.attributes.uv, idx = [];
      const at = Array(n).fill(-1); for (let i = 0; i < uv.count; i++) at[Math.round(uv.getY(i) * nv) * w + Math.round(uv.getX(i) * nu)] = i;
      if (at.includes(-1)) throw new Error('a cloth has holes in its grid');
      for (const k of ['position', 'normal', 'uv', 'color']) { const a = src.attributes[k]; if (!a) continue; const m = a.itemSize, out = new a.array.constructor(n * m); at.forEach((i, o) => { for (let c = 0; c < m; c++) out[o * m + c] = a.array[i * m + c]; }); g.setAttribute(k, new THREE.BufferAttribute(out, m, a.normalized)); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
      const key = m.userData.skinSurface, S = key && typeof SURFACES === 'object' && SURFACES[SKIN_DRAWN[key] ? SKIN_DRAWN[key].uv : key];
      if (S) { const t = g.attributes.uv.array; for (let i = 0; i < t.length; i += 2) { t[i] *= size[0] / S.tile; t[i + 1] *= size[1] / S.tile; } }   // (its weave at real size)
      g.setIndex(idx); return g;
    }
// One picture that is his colour and also his glow, gloss or relief is read once a pixel for all of them (three.js reads it for each)
function keloSkinOnePicture(d) {
      if (!d.map) return;
      const glow = d.emissiveMap === d.map, gloss = d.roughnessMap === d.map && !d.metalnessMap, relief = d.bumpMap === d.map; if (!glow && !gloss && !relief) return;
      if (glow) d.emissiveMap = null; if (gloss) d.roughnessMap = null;
      const line = /diffuseColor \*= ([^;]*sampledDiffuseColor[^;]*);/, first = 'texture2D( bumpMap, vBumpMapUv ).x';
      d.onBeforeCompile = sh => {
        const C = THREE.ShaderChunk, m = C.map_fragment.match(line); if (!m || (relief && !C.bumpmap_pars_fragment.includes(first))) { console.error('kelo-model.js: the shader chunks changed'); return; }
        const put = (chunk, by) => { sh.fragmentShader = sh.fragmentShader.replace(`#include <${chunk}>`, () => by); };
        put('map_fragment', C.map_fragment.replace(line, () => `vec4 keloPic = ${m[1]};\n\tdiffuseColor *= keloPic;${glow ? '\n\ttotalEmissiveRadiance *= keloPic.rgb;' : ''}${relief ? '\n\tkeloHigh = sampledDiffuseColor.x;' : ''}`));
        if (gloss) put('roughnessmap_fragment', 'float roughnessFactor = roughness * sampledDiffuseColor.g;');
        if (relief) put('bumpmap_pars_fragment', 'float keloHigh;\n' + C.bumpmap_pars_fragment.replace(first, 'keloHigh'));
      };
      d.customProgramCacheKey = () => `kelo-one-picture ${glow} ${gloss} ${relief}`;
    }
// Hang a skin's file on his joints (js/kelo-body.js). R.parts: its moving groups, by name
function keloSkinPutOn(file, skin, M, joints, R) {
      const own = Object.assign({}, M, typeof skin.stuff === 'function' ? skin.stuff(M) : null), dressed = {};
      keloSkinJoin(file, skin, own); R.fars = []; R.isFar = false;
      const stuff = (slot, geo) => {
        if (dressed[slot]) return dressed[slot];
        const S = file.strips[slot];
        if (S) { const d = dressed[slot] = new (slot === 'paint' ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(S); d.userData.slot = slot; return d; }
        const m = own[slot]; if (!m) throw new Error(`${skin.id}: no material "${slot}"`);
        const d = dressed[slot] = m.clone();   // (his fingers and tools use the plain one: they have no baked shade)
        d.userData = { ...m.userData, slot, ownUVs: true };   // (his file has its surfaces at real size: js/surfaces.js surfaceFitMesh, which sorts the corners anew, must leave him, or a cape no longer hangs)
        d.vertexColors = Boolean(geo.attributes.color);
        keloSkinOnePicture(d);
        return d;
      };
      const hang = (list, on) => list.forEach(({ slot, geometry, shadow }) => {
        const m = stuff(slot, geometry), key = m.userData.skinSurface;
        if (key && !geometry.userData.sized) {   // metres to the real size of its surface
          const D = SKIN_DRAWN[key], S = typeof SURFACES === 'object' && SURFACES[D ? D.uv : key], uv = geometry.attributes.uv;
          if (S && uv) for (let i = 0; i < uv.array.length; i++) uv.array[i] /= S.tile;
          geometry.userData.sized = true;
        }
        const mesh = keloMesh(geometry, m, { shadow: shadow === undefined ? !KELO_MODEL_NO_SHADOW.has(slot) && !m.isMeshBasicMaterial : shadow });
        mesh.name = 'keloModel'; mesh.userData.slot = slot;
        const far = keloSkinFarOf(geometry); if (far) R.fars.push([mesh, geometry, far]);
        on.add(mesh);
      });
      // (three.js draws by the age of a material: thin sheets that cover the rest first, plain parts last, so little of him is lit twice)
      const rank = slot => (slot === 'plain' ? 3 : slot === 'paint' ? 2 : own[slot] && own[slot].side === THREE.DoubleSide ? 0 : 1);
      [...Object.values(file.parts), ...file.moves.map(m => m.parts)].flat().sort((a, b) => rank(a.slot) - rank(b.slot)).forEach(p => stuff(p.slot, p.geometry));
      Object.keys(joints).forEach(k => hang(file.parts[k] || [], joints[k]));
      R.parts = {};
      file.moves.forEach(({ name, on, at, parts, cloth }) => {
        if (cloth) { const p = parts[0], cm = stuff(p.slot, p.geometry), m = skinCloth(keloMesh(keloSkinCloth(p.geometry, cloth, cm), cm), { ...cloth }); m.userData.keloSkin = skin.id; joints.body.add(m); if (!cloth.free) (R.cloths = R.cloths || []).push(m);   // (free: the skin's own update moves it)
        R.parts[name] = m; return; }
        if (name === 'antenna') { keloAntenna.position.copy(at); return hang(parts, keloAntenna); }   // (it bounces by itself, js/kelo-body.js)
        const g = new THREE.Group(); g.name = 'keloSkin'; g.position.copy(at); g.userData = { keloSkin: skin.id, moving: name, home: at };
        hang(parts, g); (R.parts[on] || joints[on]).add(g); R.parts[name] = g;
      });
      // his number, K-1: badge: { chest: [x, y, z, turn], back: [x, y, z] }
      Object.entries(skin.badge || {}).forEach(([k, [x, y, z, turn = 0]]) => {
        const id = new THREE.Mesh(new THREE.PlaneGeometry(k === 'back' ? 0.1 : 0.15, k === 'back' ? 0.05 : 0.075), M.id);
        id.position.set(x, y, z); id.rotation.y = k === 'back' ? Math.PI : turn; id.userData.effect = true; joints.body.add(id);
      });
      if (typeof skin.stuff === 'function') Object.keys(own).forEach(k => { if (own[k] !== M[k]) skinLetGo(own[k]); });
    }
// Put a skin on as soon as its file and its shaders are there; the last one asked for wins
async function keloWearSoon(id) {
      const turn = ++keloSkinWait.turn; keloSkinWait.id = id;
      const mine = () => turn === keloSkinWait.turn, was = keloSkinBuilt ? keloSkinBuilt.skin : null, drawn = !was || !keloSkinFile(was);
      let fig = null;
      try {
        const ok = await loadKeloSkinFile(id); await keloSkinPause();
        if (!mine()) return false;
        // (before the first picture nobody sees him: he puts it on at once, and its shaders are made with all the others; waiting for them here held the start up by a second)
        const unseen = typeof shaderWarmFirst !== 'undefined' && shaderWarmFirst.hold;
        if (ok && !unseen && typeof shaderWarmModel === 'function' && typeof buildKeloFigure === 'function' && typeof keloGroup !== 'undefined' && keloGroup && keloGroup.parent) {
          fig = buildKeloFigure(id); keloSkinArc(fig.group); await keloSkinPause();
          // (in his own file's body he waits for all its shaders; in the drawn one, his file late on a slow line, two seconds at most: on a loaded machine it was over 40)
          const warm = shaderWarmModel(fig.group); await (!drawn ? warm : Promise.race([warm, new Promise(go => setTimeout(go, 2000))]));
          if (!mine()) return false;
        }
        if (!ok && id !== 'classic') { if (typeof showToast === 'function') showToast(`${keloSkinDef(id).name} could not be loaded`); await keloWearSoon('classic'); return false; }
        const ready = fig; fig = null; const done = equipKeloSkinLook(id, true, ready); keloSkinArc(keloGroup);   // (Classic without its file is the drawn body of js/kelo-body.js)
        if (typeof laTrip !== 'undefined' && laTrip && laTrip.inLA && typeof laKeloOnLayer === 'function') laKeloOnLayer();
        return ok && done;
      } finally {
        if (fig && typeof disposeKeloFigure === 'function') disposeKeloFigure(fig);
        if (mine()) keloSkinWait.id = null;
        if (was) dropKeloSkinFile(was); dropKeloSkinFile(id);   // (only the file of what he wears stays)
      }
    }
// The first picture waits for the skin he wears, with the other models (js/shaderwarm.js shaderWarmStart), three seconds at most
function keloSkinWaiting(ms) { return keloSkinWait.id !== null && ms < 3000; }
