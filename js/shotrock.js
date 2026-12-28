// Kelo-bot-1 — js/shotrock.js
// Loaded after quarrydrill.js. What he hauls from the quarry is broken rock (BUG-593): grey lumps of 15 to 70 cm in the heap at the foot of the
// face, in the excavator's bucket, in the dump truck's tray and falling out of it. It was a brown heap of earth. truck.rock says what is in the tray.
const SHOT_ROCK = { colour: 0x8d8c88, dust: 0xa9a7a2, buckets: 3 };
function shotRockMat() { return shotRockMat.m || (shotRockMat.m = new THREE.MeshStandardMaterial({ color: SHOT_ROCK.colour, roughness: 0.95, metalness: 0, flatShading: true, vertexColors: true })); }
// Lumps, each its own broken shape, in one mesh: at: [[x, y, z, half its size]], units
function shotRockMesh(at, name) {
      const base = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().attributes.position, n = base.count, pos = new Float32Array(at.length * n * 3), col = new Float32Array(at.length * n * 3), v = new THREE.Vector3(), e = new THREE.Euler(), s = new THREE.Vector3();
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      at.forEach(([x, y, z, r], i) => {
        e.set(rnd() * 6, rnd() * 6, rnd() * 6); s.set(0.75 + rnd() * 0.5, 0.6 + rnd() * 0.4, 0.75 + rnd() * 0.5);
        const cut = new Map(), tone = 0.78 + rnd() * 0.3;
        for (let k = 0; k < n; k++) {
          v.fromBufferAttribute(base, k); const key = v.x.toFixed(2) + v.y.toFixed(2) + v.z.toFixed(2); if (!cut.has(key)) cut.set(key, 0.78 + rnd() * 0.34);   // (a corner knocked off is off for every face that meets there)
          v.multiplyScalar(cut.get(key) * r).multiply(s).applyEuler(e); const o = (i * n + k) * 3; pos[o] = v.x + x; pos[o + 1] = v.y + y; pos[o + 2] = v.z + z; col[o] = col[o + 1] = tone; col[o + 2] = tone * 0.985;
        }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, shotRockMat()); m.castShadow = m.receiveShadow = true; m.name = name; m.userData.solidPass = 'loose shot rock'; m.userData.plantLabel = 'Shot rock'; return m;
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
        const l = u.loadMesh, s = l.scale;   // (as wide as the earth would lie there, up to the tray's rim)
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
// It lies there from the blast until the shift's load is through: less of it with every bucket
let shotRockHeap = null;
function shotRockHeapShow() {
      const Q = typeof state !== 'undefined' && state.quarry, W = Q && Q.shiftWork, on = Boolean(Q && Q.stage >= 5 && W && W.blasted && typeof quarryMuckAt === 'function');
      if (!on) { if (shotRockHeap) { scene.remove(shotRockHeap); shotRockHeap.traverse(o => { if (o.geometry) o.geometry.dispose(); }); shotRockHeap = null; } return; }
      if (!shotRockHeap) {
        const r = quarryReach(Q) * 0.7, p = quarryMuckAt({ x: QUARRY_MOUTH.x - r, z: QUARRY_MOUTH.z - r });
        shotRockHeap = new THREE.Group(); shotRockHeap.name = 'shot rock at the face'; shotRockHeap.add(shotRockPile(9, 7, 2.1, 150, 0.16, 0.56, 'shot rock')); shotRockHeap.position.set(p.x, getAnalyticalGroundHeight(p.x, p.z), p.z); shotRockHeap.rotation.y = Math.PI / 4; scene.add(shotRockHeap);
      }
      const k = W.loaded ? 0.3 : 1 - 0.7 * Math.min(1, (W.buckets || 0) / SHOT_ROCK.buckets); shotRockHeap.scale.set(0.55 + 0.45 * k, k, 0.55 + 0.45 * k);
    }
// Where a load comes out over the tailgate: { x, z }
function truckGateAt(v) { const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id]; if (!m || !m.position) return null; const a = m.rotation.y, d = 4.3 * HV_U; return { x: Math.round((m.position.x - Math.cos(a) * d) * 100) / 100, z: Math.round((m.position.z + Math.sin(a) * d) * 100) / 100 }; }
// The load he tipped at the crusher lies there till it has gone through: less and less of it as the crusher runs
let shotRockFeed = null;
function shotRockFeedShow() {
      const Q = typeof state !== 'undefined' && state.quarry, C = Q && Q.crush, on = Boolean(C && C.at && Number.isFinite(C.at.x) && Number.isFinite(C.at.z));
      if (!on) { if (shotRockFeed) { scene.remove(shotRockFeed); shotRockFeed.children[0].geometry.dispose(); shotRockFeed = null; } return; }
      if (!shotRockFeed) { shotRockFeed = new THREE.Group(); shotRockFeed.name = 'shot rock at the crusher'; shotRockFeed.add(shotRockPile(4.6, 4.2, 1.5, 70, 0.12, 0.42, 'shot rock')); shotRockFeed.position.set(C.at.x, getAnalyticalGroundHeight(C.at.x, C.at.z), C.at.z); scene.add(shotRockFeed); }
      const k = C.until ? Math.max(0, Math.min(1, (C.until - Date.now()) / worldHoursMs(QUARRY_CRUSH_GAME_H))) : 1; shotRockFeed.visible = k > 0.03; shotRockFeed.scale.set(0.4 + 0.6 * k, k, 0.4 + 0.6 * k);
    }
let shotRockAsked = -1;
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
      const Q = typeof state !== 'undefined' && state.quarry, W = Q && Q.shiftWork, key = !W || !W.blasted ? 0 : W.loaded ? 9 : 1 + (W.buckets || 0);
      if (key !== shotRockAsked && typeof scene !== 'undefined' && scene) { shotRockAsked = key; shotRockHeapShow(); }
      if ((Q && Q.crush) || shotRockFeed) shotRockFeedShow();
    });
