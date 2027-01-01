// Kelo-bot-1 — js/shotrock.js
// Loaded after quarrydrill.js. What he hauls from the quarry is broken rock (BUG-593): grey lumps of 15 to 70 cm in the heap at the foot of the
// face, in the excavator's bucket, in the dump truck's tray and falling out of it. It was a brown heap of earth. truck.rock says what is in the tray.
const SHOT_ROCK = { colour: 0x8d8c88, dust: 0xa9a7a2, buckets: 3 };
const SHOT_ROCK_RGB = [16, 8, 0].map(k => (SHOT_ROCK.colour >> k & 255) / 255);
// Lumps, each its own broken shape, in one mesh: at: [[x, y, z, half its size]], units
function shotRockMesh(at, name) {
      const base = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().attributes.position, n = base.count, pos = new Float32Array(at.length * n * 3), col = new Float32Array(at.length * n * 3), v = new THREE.Vector3(), e = new THREE.Euler(), s = new THREE.Vector3();
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      at.forEach(([x, y, z, r], i) => {
        e.set(rnd() * 6, rnd() * 6, rnd() * 6); s.set(0.75 + rnd() * 0.5, 0.6 + rnd() * 0.4, 0.75 + rnd() * 0.5);
        const cut = new Map(), tone = 0.78 + rnd() * 0.3;
        for (let k = 0; k < n; k++) {
          v.fromBufferAttribute(base, k); const key = v.x.toFixed(2) + v.y.toFixed(2) + v.z.toFixed(2); if (!cut.has(key)) cut.set(key, 0.78 + rnd() * 0.34);   // (a corner knocked off is off for every face that meets there)
          v.multiplyScalar(cut.get(key) * r).multiply(s).applyEuler(e); const o = (i * n + k) * 3; pos[o] = v.x + x; pos[o + 1] = v.y + y; pos[o + 2] = v.z + z; col[o] = tone * SHOT_ROCK_RGB[0]; col[o + 1] = tone * SHOT_ROCK_RGB[1]; col[o + 2] = tone * 0.985 * SHOT_ROCK_RGB[2];
        }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(at.length * n * 2), 2)); g.computeVertexNormals(); quarryShine(g, 0.95, 0);   // (no corner is shared: each face is flat)
      const m = new THREE.Mesh(g, quarryPlainMat()); m.userData.joinedParts = at.length; m.castShadow = m.receiveShadow = true; m.name = name; m.userData.solidPass = 'loose shot rock'; m.userData.plantLabel = 'Shot rock'; return m;
    }
// Lumps lying over a heap w by d wide and h high (a rounded top), the big ones low: for the ground, a tray
function shotRockPile(w, d, h, n, r0, r1, name) {
      const at = []; for (let i = 0; i < n; i++) { const k = Math.sqrt((i + 0.5) / n), a = i * 2.39996, r = r0 + (r1 - r0) * ((i * 0.618) % 1) * (0.45 + 0.55 * k); at.push([Math.cos(a) * k * (w / 2 - r * 0.6), h * (1 - k * k) - r * 0.25, Math.sin(a) * k * (d / 2 - r * 0.6), r]); }
      return shotRockMesh(at, name);
    }

// --- In the truck's tray ------------------------------------------------------------------------------
// (js/vehicles.js renderVehicles3D asks: true when it is rock that is shown, not earth)
function shotRockInTray(v, m) {
      const u = m.userData, on = Boolean(v.rock && v.load > 0 && u.loadMesh);
      if (on && !u.rockLoad) {
        const l = u.loadMesh, s = l.userData.rockSize || l.scale;   // (as wide as the earth would lie there, up to the tray's rim)
        const g = new THREE.Group(); g.name = 'shot rock in the tray'; g.position.copy(l.position); g.add(shotRockPile(s.x * 2, s.z * 2, s.y * 1.25, 70, 0.12, 0.42, 'shot rock')); l.parent.add(g); u.rockLoad = g;
      }
      if (u.rockLoad) { u.rockLoad.visible = on; if (on) { const k = Math.min(1, v.load / SHOT_ROCK.buckets); u.rockLoad.scale.set(0.55 + 0.45 * k, 0.35 + 0.65 * k, 0.7 + 0.3 * k); } }
      return on;
    }
// --- In the bucket --------------------------------------------------------------------------------------
// (its shell is 0.8 m round and 0.6 m wide, about a point 0.35, -0.51 u off its pin, open 35 degrees up from its own x: tools/blender/vehicles/excavator.py)
// on: a bucketful of it lies in the bucket; false: it falls out, down to `to` (where, and how high)
function shotRockBucket(u, on, to = null) {
      if (!u || !u.bucket) return;
      if (on) {
        if (!u.rockScoop) { u.rockScoop = shotRockMesh([[0.02, -0.3, -0.24, 0.24], [0, 0.3, 0.16, 0.26], [0.02, 0, -0.02, 0.28], [0.1, 0.12, -0.3, 0.2], [0.06, -0.26, 0.24, 0.22], [0.3, 0.02, 0.2, 0.2], [0.3, -0.12, -0.1, 0.22], [0.3, 0.2, -0.05, 0.16], [0.46, 0.0, 0.02, 0.15]].map(([a, b, z, r]) => [0.35 + 0.81 * a - 0.58 * b, -0.51 + 0.58 * a + 0.81 * b, z, r]), 'shot rock in the bucket'); u.bucket.add(u.rockScoop); }
        u.rockScoop.visible = true; return;
      }
      if (!u.rockScoop || !u.rockScoop.visible) return;
      u.rockScoop.visible = false;
      if (!to || typeof scene === 'undefined' || typeof keloTween !== 'function') return;
      const f = u.rockScoop.clone(), a = new THREE.Vector3(); u.rockScoop.updateWorldMatrix(true, false); u.rockScoop.matrixWorld.decompose(f.position, f.quaternion, f.scale); a.copy(f.position); f.visible = true; scene.add(f);
      const drop = Math.max(0.2, a.y - to.y);
      keloTween(Math.sqrt(2 * drop / 16) * 1000, k => { f.position.set(a.x + (to.x - a.x) * k * 0.5, a.y - drop * k * k, a.z + (to.z - a.z) * k * 0.5); f.rotation.z += 0.03; }).then(() => scene.remove(f));
    }
// --- At the foot of the face ------------------------------------------------------------------------------
// It comes down with the shot, under its dust, and gets less with every bucket; what he leaves lies there until the next shot comes down on it
let shotRockHeap = null;
const SHOT_ROCK_LEFT = 0.3, SHOT_ROCK_FALL = 2600, SHOT_ROCK_FIRST = 0.32;   // (share of the heap; ms from the shot until it lies, and the share of that before the first of it is down)
function shotRockHeapWant(Q) {
      const W = Q && Q.shiftWork;
      if (!Q || Q.stage < 5 || typeof quarryShotFace !== 'function') return 0;
      return W && W.blasted ? (W.loaded ? SHOT_ROCK_LEFT : 1 - (1 - SHOT_ROCK_LEFT) * Math.min(1, (W.buckets || 0) / SHOT_ROCK.buckets)) : Q.shifts > 0 ? SHOT_ROCK_LEFT : 0;
    }
function shotRockHeapShow(Q = state.quarry, fall = false) {
      const k = shotRockHeapWant(Q);
      if (!k) { if (shotRockHeap) { scene.remove(shotRockHeap); shotRockHeap.traverse(o => { if (o.geometry) o.geometry.dispose(); }); shotRockHeap = null; } return; }
      const p = quarryMuckAt(quarryShotFace(Q));
      if (!shotRockHeap) { shotRockHeap = new THREE.Group(); shotRockHeap.name = 'shot rock at the face'; shotRockHeap.add(shotRockPile(9, 7, 2.1, 150, 0.16, 0.56, 'shot rock')); shotRockHeap.rotation.y = Math.PI / 4; shotRockHeap.scale.setScalar(0.01); scene.add(shotRockHeap); }
      const h = shotRockHeap, was = h.scale.y, set = q => h.scale.set(0.55 + 0.45 * q, q, 0.55 + 0.45 * q); h.position.set(p.x, getAnalyticalGroundHeight(p.x, p.z), p.z);
      if (fall && typeof keloTween === 'function') keloTween(SHOT_ROCK_FALL, q => { if (shotRockHeap === h) set(Math.max(0.01, was) + (k - Math.max(0.01, was)) * Math.max(0, (q - SHOT_ROCK_FIRST) / (1 - SHOT_ROCK_FIRST))); }); else set(k);
    }
// --- In the crusher's hopper --------------------------------------------------------------------------------
// The load he tips lies in the hopper till it has gone through: its level goes down as the crusher runs. shotRockTip.share: how much is in while he tips
let shotRockFeed = null;
const shotRockTip = { share: 0 };
function shotRockLevel(Q = typeof state !== 'undefined' && state && state.quarry) {
      const C = Q && Q.crush;
      return !C ? shotRockTip.share : C.until ? Math.max(0, Math.min(1, (C.until - Date.now()) / worldHoursMs(QUARRY_CRUSH_GAME_H))) : 1;
    }
function shotRockFeedPose(k) {
      const H = QUARRY_HOPPER, y = H.low + (H.top - 0.3 - H.low) * k, s = (y - H.low) / (H.top - H.low);   // (its walls slope: narrower as it goes down)
      return { y, half: H.half[1] + (H.half[0] - H.half[1]) * s, long: 3.42 + 0.62 * s, x: (H.x[0] + H.x[1]) / 2 + 0.24 * (1 - s) };
    }
function shotRockFeedShow() {
      const k = shotRockLevel(), R = k > 0.02 && typeof quarryRamp === 'function' ? quarryRamp() : null, U = QP_U;
      if (!R) { if (shotRockFeed) { scene.remove(shotRockFeed); shotRockFeed.children[0].geometry.dispose(); shotRockFeed = null; } return; }
      if (!shotRockFeed) {
        // (a bed of lumps 1 unit wide and long, two deep, a little higher in the middle: laid out to the hopper's walls at its level)
        const at = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) for (let l = 0; l < 2; l++) { const a = Math.sin(i * 12.9 + j * 78.2 + l * 37.7) * 43758.5, r = 0.2 + 0.16 * (a - Math.floor(a)); at.push([(i + 0.5 + (l ? 0.4 : 0)) / 9.4 * 6 - 3, -l * 0.3 + 0.22 * (1 - Math.abs(j - 2.5) / 2.5) - r * 0.4, (j + 0.5 + (l ? 0.3 : 0)) / 6.3 * 4 - 2, r]); }
        shotRockFeed = new THREE.Group(); shotRockFeed.name = "shot rock in the crusher's hopper"; const m = shotRockMesh(at, 'shot rock'); m.castShadow = false; m.userData.castLocked = true;   // (down in the hopper, whose own walls shade it)
        shotRockFeed.add(m); scene.add(shotRockFeed);
      }
      const P = shotRockFeedPose(k); shotRockFeed.position.set(R.cx + P.x * U, R.y + P.y * U, R.z); shotRockFeed.scale.set((P.long - 0.2) * U / 6, 1, (P.half * 2 - 0.2) * U / 4);
    }
// A lump off the tray's edge and down into the hopper
function shotRockTumble(from, R, k) {
      if (typeof scene === 'undefined' || typeof keloTween !== 'function' || !from) return;
      const P = shotRockFeedPose(k), U = QP_U;
      for (let i = 0; i < 2; i++) {
        const r = 0.2 + Math.random() * 0.25, m = shotRockMesh([[0, 0, 0, r]], 'shot rock falling'), a = { x: from.x + Math.random() * 0.3, y: from.y + 0.2, z: from.z + (Math.random() - 0.5) * 2.6 }, to = { x: R.cx + (P.x + (Math.random() - 0.7) * 1.6) * U, y: R.y + P.y * U }, drop = Math.max(0.2, a.y - to.y);
        m.position.set(a.x, a.y, a.z); scene.add(m);
        keloTween(Math.sqrt(2 * drop / 16) * 1000 + 120, q => { m.position.set(a.x + (to.x - a.x) * q, a.y - drop * q * q, a.z * (1 - q * 0.3) + R.z * q * 0.3); m.rotation.set(q * 3, 0, q * 4); }).then(() => { scene.remove(m); m.geometry.dispose(); });
      }
    }
let shotRockAsked = -1;
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
      const Q = typeof state !== 'undefined' && state && state.quarry, W = Q && Q.shiftWork, key = !Q || Q.stage < 5 ? 0 : !W || !W.blasted ? (Q.shifts > 0 ? 9 : 0) : W.loaded ? 9 : 1 + (W.buckets || 0);
      if (key !== shotRockAsked && typeof scene !== 'undefined' && scene) { const fall = key === 1 && shotRockAsked !== -1; shotRockAsked = key; shotRockHeapShow(Q, fall); }
      if ((Q && Q.crush) || shotRockTip.share > 0 || shotRockFeed) shotRockFeedShow();
    });
