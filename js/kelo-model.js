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
      root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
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
