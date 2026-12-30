// Kelo-bot-1 — js/lapenthouserooms.js
// The LA penthouse after Jeremiah's drawing A-401: its shell (floors, terraces, pool, fire pit, outriggers, curtain walls, roof,
// helipad) is one Blender model, assets/models/la-penthouse/shell.glb (tools/blender/penthouse/shell.py), in metres in its own
// frame, the P-frame: x 0 to 30 from the salon's great window to the back, z 0 to 22.1 from the chimney's wall to the corner by
// the fire pit, y up from the main floor. Here it is stood on Tower B, and every surface gets its real material at real size.

const LA_PH_KIT = { dir: 'assets/models/la-penthouse/', files: ['shell', 'terrace', 'salon'], parts: null, loading: null };
// (fetched with the other kits and waited for before the town is built, js/laland.js laKitsReady; all of them or the old rooms stay)
function laPhKitLoad() {
      const K = LA_PH_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      const parts = {}, one = f => new Promise((done, fail) => new THREE.GLTFLoader().load(K.dir + f + '.glb', gltf => {
        gltf.scene.updateMatrixWorld(true);
        gltf.scene.traverse(o => {
          const q = o.isMesh && /^(\w+?)__ph_(\w+)$/.exec(o.name.replace(/:/g, '_'));
          if (q) (parts[q[1]] = parts[q[1]] || []).push({ what: q[2], geo: o.geometry, at: o.matrixWorld.clone() });
        });
        done();
      }, undefined, fail));
      return (K.loading = Promise.all(K.files.map(one)).then(() => (K.parts = parts), () => { K.loading = null; return null; }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laPhKitLoad(); });
function laPhReady() { return Boolean(LA_PH_KIT.parts); }

// How it lies on the lot, as drawn: the pool to the west, the fire pit to the south. P-frame metres to LA-local units (Jeremiah, 2026-12-30: "West")
const LA_PH_AT = { x: 191.6, z: -118.98 };
function laPhXZ(px, pz) { return { x: LA_PH_AT.x + laM(px), z: LA_PH_AT.z + laM(pz) }; }

// The inside as the room view and the lens know it (world)
function laPhViewBox(y) { const a = laPhXZ(0, 0), b = laPhXZ(30, 22.1); return laViewBox(a.x, b.x, a.z, b.z, y, y + laM(7.2)); }

// The marbles: one slab 2.6 x 7.2 m, its veins mirrored in the middle (book-matched) by the picture's mirrored repeat; and two paintings
function laPhPicture(w, h, draw) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t); return t;
    }
function laPhMarble(kind) {
      const V = kind === 'viola', S = 1024, t = laPhPicture(S, S, x => {
        let s = V ? 91 : 37; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        x.fillStyle = V ? '#efece7' : '#eeeeec'; x.fillRect(0, 0, S, S);
        for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, V ? 'rgba(205,196,190,.22)' : 'rgba(190,193,198,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(r() * S, r() * S); x.rotate(-0.8); x.scale(60 + r() * 180, 20 + r() * 70); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
        const vein = (px, py, a, w, col, len) => { x.strokeStyle = col; x.lineJoin = 'round'; for (let i = 0; i < len; i++) { const nx = px + Math.cos(a) * 16, ny = py + Math.sin(a) * 16; x.lineWidth = w * (0.5 + r()); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; a += (r() - 0.5) * 0.3; if (w > 1.5 && r() < 0.05) vein(px, py, a + (r() < 0.5 ? 0.7 : -0.7), w * 0.5, col, len >> 1); } };
        for (let i = 0; i < (V ? 9 : 14); i++) { const px = r() * S, py = r() * S, a = -1.05 + (r() - 0.5) * 0.5; if (V) { vein(px, py, a, 11, 'rgba(178,160,150,.16)', 110); vein(px, py, a, 3.4, 'rgba(122,88,82,.55)', 110); } else vein(px, py, a, 2.2, 'rgba(110,114,120,.5)', 44); }
      });
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.offset.x = -((((4.55 - 13) / 2.6) % 1) + 1) % 1;   // (the slabs meet in the chimney's middle)
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: V ? 0.22 : 0.42, metalness: 0 }); Object.assign(m.userData, { finish: 'marble', keepLook: true, lookWeather: 'none (indoors)', laTile: 2.6 * LA_U }); return m;
    }
function laPhArt(k) {
      const t = laPhPicture(256, 400, x => {
        let s = k * 57 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, C = k === 1 ? ['#e9c79a', '#c98a4b', '#8b5a34', '#d9a86a'] : ['#e6cdb8', '#b7795a', '#7d4c3d', '#d2a083'];
        x.fillStyle = C[0]; x.fillRect(0, 0, 256, 400);
        for (let i = 0; i < 5; i++) { x.fillStyle = C[1 + i % 3]; x.globalAlpha = 0.75; x.beginPath(); x.moveTo(0, 400); let y = 120 + i * 55; for (let q = 0; q <= 256; q += 16) { y += (r() - 0.5) * 34; x.lineTo(q, y); } x.lineTo(256, 400); x.fill(); }
        x.globalAlpha = 0.9; x.fillStyle = '#f5e6cc'; x.beginPath(); x.arc(k === 1 ? 175 : 80, 90, 26, 0, 7); x.fill();
      });
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); Object.assign(m.userData, { finish: 'painting', keepLook: true, lookWeather: 'none (indoors)', laTile: 0 }); return m;
    }

function laPhMaterials(W) {
      if (W.phMats) return W.phMats;
      const K = ltrKit(W), M = laMaterials(), o = laPhXZ(0, 0);
      const std = (color, finish, tile, x = {}) => {
        const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...x });
        if (finish && typeof finishMaterial === 'function') finishMaterial(m, finish);
        if (tile) m.userData.laTile = tile * LA_U;
        return m;
      };
      const water = new THREE.MeshPhysicalMaterial({ color: 0x2f9fc4, roughness: 0.05, metalness: 0, ior: 1.333, reflectivity: 0.9, envMapIntensity: 1.2, transparent: true, opacity: 0.62, depthWrite: false,
        normalMap: M.sea && M.sea.normalMap ? M.sea.normalMap.clone() : null, normalScale: new THREE.Vector2(0.22, 0.22) });
      if (water.normalMap) { water.normalMap.needsUpdate = true; water.normalMap.repeat.set(1, 1); W.ticks.push((t, dt) => { water.normalMap.offset.x = (water.normalMap.offset.x + dt * 0.02) % 1; water.normalMap.offset.y = (water.normalMap.offset.y + dt * 0.013) % 1; }); }
      Object.assign(water.userData, { laTile: 4 * LA_U, finish: 'water', lookWeather: 'none (water)' });
      const acrylic = new THREE.MeshStandardMaterial({ color: 0xbfe3ee, roughness: 0.04, metalness: 0.05, transparent: true, opacity: 0.26, depthWrite: false });
      Object.assign(acrylic.userData, { finish: 'acrylic', lookWeather: 'none (acrylic)' });
      const fire = laPolNightMat(W, { color: 0xff9a3c, emissive: 0xff7a1a, on: 2.2, day: 1.4, roughness: 1 });
      const padlight = laPolNightMat(W, { color: 0x9be3ad, emissive: 0x3cff7a, on: 2.0, day: 0.1, roughness: 0.4 });
      const poollamp = laPolNightMat(W, { color: 0xe8f6ff, emissive: 0xbfe6ff, on: 1.8, day: 0.05, roughness: 0.3 });
      // (the water and its tiles hold the light of the lamps under water after dark, and none by day)
      const pooltile = laFloor('ceramic', { color: 0x9ccfdd, own: true }, o.x, o.z); pooltile.emissive.setHex(0x2f8fb8); pooltile.emissiveIntensity = 0; (W.nightMats = W.nightMats || []).push({ mat: pooltile, on: 0.28, day: 0, prop: 'emissiveIntensity' });
      return (W.phMats = {
        poollamp, pooltile,
        plaster: laFrMat(W, 'evenplaster', 0xefe9dc), gravel: laFloor('gravel', { color: 0xa39d92 }, o.x, o.z), glass: K.glass, steel: K.steel, black: K.black, soil: K.soil, downlight: K.downlight, acrylic, water, fire, padlight,
        concrete: laFrMat(W, 'evenplaster', 0xb9b5aa), oak: laFloor('wideoak', { color: 0x9a6f45 }, o.x, o.z), paving: laFloor('porcelain', { color: 0xe2d7c3, size: [0.9, 0.9], joint: 0.005, rough: 0.72, shine: 0.12, contrast: 0.5 }, o.x, o.z),
        travertine: laFrMat(W, 'evenplaster', 0xdccdb0), deck: laDeckMaterial(false),
        zinc: std(0x59626a, 'painted', 0, { roughness: 0.45, metalness: 0.6 }), bronze: std(0x80603c, 'brass', 0, { roughness: 0.4, metalness: 0.8 }),
        spandrel: std(0x3f4f4a, 'painted', 0, { roughness: 0.3, metalness: 0.4 }), cushion: laFrMat(W, 'canvas', 0xe4dccd), rustpillow: laFrMat(W, 'canvas', 0xb9682f),
        paint: std(0xffffff, null, 0, { vertexColors: true, roughness: 0.7 }), walnut: laFrMat(W, 'darkwood', 0x6a4429), tread: laFrMat(W, 'oak', 0xc9a878), oakfront: laFrMat(W, 'oak', 0xb98f5e),
        linen: laFrMat(W, 'canvas', 0xe6dfd2), cognac: laFrMat(W, 'leather', 0xb0602f), curtain: laFrMat(W, 'canvas', 0xd9cdb8), rug: laFrMat(W, 'wool', 0xd5c8b0), rugleaf: laFrMat(W, 'wool', 0xd9c9a8),
        viola: laPhMarble('viola'), arabescato: laPhMarble('arabescato'), art1: laPhArt(1), art2: laPhArt(2), brass: K.brass, bulb: K.bulb, shade: K.shade,
        piano: std(0x100e0c, 'painted', 0, { roughness: 0.08, metalness: 0.1 }), greyglass: K.bottleClear, leafglass: std(0x7ea27a, null, 0, { roughness: 0.08, transparent: true, opacity: 0.6 }),
        sheer: std(0xf1ece2, null, 0, { roughness: 0.95, transparent: true, opacity: 0.55, depthWrite: false }),
        teak: laFrMat(W, 'oak', 0x9a6b43), wicker: laFrMat(W, 'wicker', 0xa8763f), rust: laFrMat(W, 'leather', 0xb0592c), pot: laFrMat(W, 'terracotta', 0xcfc4b2), potgrey: laFrMat(W, 'terracotta', 0x9a9a98),
        agave: std(0x6b8a5a, 'leaf', 0, { roughness: 0.75 }), palmleaf: std(0x587a3a, 'leaf', 0, { roughness: 0.75 }), bark: std(0x7a6248, 'bark', 0.4, { roughness: 0.95 }),
        log: std(0x4b3626, 'bark', 0.5, { roughness: 0.95 }), sedum: std(0x77854f, 'leaf', 0.8, { roughness: 1 }), net: std(0xb9c4c8, null, 0, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
        padwhite: laFloor('cast', { color: 0xcfccc3 }, o.x, o.z), padred: std(0xb53a26, 'painted', 0, { roughness: 0.85 }), padyellow: std(0xd2ab34, 'painted', 0, { roughness: 0.85 })
      });
    }
// Things of one even colour (their colours: tools/blender/penthouse/plib.py)
const LA_PH_PAINT = { bookred: 0x7a2a22, bookblue: 0x2c3f5e, bookgreen: 0x33513a, booktan: 0x8a5e36, bookgrey: 0x4a4a4c, bookcream: 0xcdbb98, ivory: 0xf1ecdf, sage: 0x8c9176, sagepillow: 0x7d8560, linenpillow: 0xe2c9ae, rugline: 0x8f7d5e, bottle: 0x23402c };
// One node of the model as a group (LA-local, y from the main floor), its texture laid out at real size
const LA_PH_NO_SHADOW = /^(glass|acrylic|water|fire|net|downlight|padlight|gravel|sedum|soil|padred|padwhite|padyellow)$/;
function laPhNode(W, parent, name, off = null) {
      const mats = laPhMaterials(W), g = new THREE.Group(), U = LA_U, o0 = off || { x: 0, z: 0 }, painted = []; g.name = 'la-ph-' + name;
      const at = new THREE.Matrix4().set(U, 0, 0, LA_PH_AT.x - o0.x, 0, U, 0, 0, 0, 0, U, LA_PH_AT.z - o0.z, 0, 0, 0, 1), m = new THREE.Matrix4();
      for (const q of LA_PH_KIT.parts[name] || []) {
        const mat = mats[q.what] || (LA_PH_PAINT[q.what] ? mats.paint : mats.plaster), geo = q.geo.clone();
        geo.applyMatrix4(m.multiplyMatrices(at, q.at));
        const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); }
        if (mat.userData.laTile) laTileUVs(geo, geo.attributes.position, geo.attributes.normal, mat.userData.laTile);
        if (mat === mats.paint) { const c = new THREE.Color(LA_PH_PAINT[q.what]).convertSRGBToLinear(), a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); painted.push(geo); continue; }
        const o = new THREE.Mesh(geo, mat); o.name = g.name + '-' + q.what; o.castShadow = !LA_PH_NO_SHADOW.test(q.what); o.receiveShadow = true;
        g.add(o);
      }
      // (books, paintings, keys and the like, each one even colour: one drawing)
      if (painted.length) {
        const all = new THREE.BufferGeometry(), cnt = painted.reduce((s, q) => s + q.index.count, 0);
        ['position', 'normal', 'color'].forEach(k => { const a = new Float32Array(cnt * 3); let i = 0; for (const q of painted) { const from = q.attributes[k], I = q.index; for (let j = 0; j < I.count; j++, i += 3) { const v = I.getX(j); a[i] = from.getX(v); a[i + 1] = from.getY(v); a[i + 2] = from.getZ(v); } } all.setAttribute(k, new THREE.BufferAttribute(a, 3)); });
        painted.forEach(q => q.dispose());
        const o = new THREE.Mesh(all, mats.paint); o.name = g.name + '-paint'; o.receiveShadow = true; o.userData.laKeep = true; g.add(o);
      }
      parent.add(g);
      return g;
    }
// The sliding doors: the middle leaf of a pair slides over the one beside it, 1.5 m, and back behind him: [node, along the P-frame's x, z; the opening's middle]
const LA_PH_DOORS = { w: { leaves: [['door_w2', 0, -1.46], ['door_w3', 0, 1.46]], at: [0, 8.2] }, s: { leaves: [['door_s2', -1.46, 0]], at: [5.55, 21.9] }, k: { leaves: [['door_k2', -1.46, 0]], at: [14.85, 21.9] } };
function laPhDoorsRun(W, nodes, floorY) {
      const D = Object.values(LA_PH_DOORS).map(d => ({ ...d, open: 0, c: laPhXZ(...d.at) }));
      W.phDoors = D;
      W.ticks.push((t, dt) => {
        const p = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip.pos : null, here = p && Math.abs(p.y - floorY) < 1.5;
        for (const d of D) {
          const want = here && Math.hypot(p.x - LA_ORIGIN.x - d.c.x, p.z - LA_ORIGIN.z - d.c.z) < laM(2.4) ? 1 : 0;
          if (d.open === want) continue;
          d.open = want ? Math.min(1, d.open + Math.min(dt, 0.1) / 1.5) : Math.max(0, d.open - Math.min(dt, 0.1) / 1.8);   // (a metre a second, as a motorised one)
          const e = d.open * d.open * (3 - 2 * d.open);
          for (const [n, x, z] of d.leaves) nodes[n].position.set(laM(x) * e, 0, laM(z) * e);
        }
      });
    }

// What grows in the beds and on the roof, LA's own dry plants (js/laland.js), and three trees with their own leaves: [x from, to, z from, to, height, how many]
const LA_PH_BEDS = [[-4.25, -3.0, 0.35, 1.45, 0.38, 14], [-4.25, -3.3, 19.6, 22.2, 0.38, 24], [3.6, 10.6, 25.6, 28.7, 0.38, 110], [14.8, 19.8, 15.2, 21.6, 8.06, 34], [23.6, 29.4, 19.2, 24.2, 8.06, 34]];
const LA_PH_TREES = [[-3.75, 0.85, 0.52, 3], [-3.8, 20.8, 0.56, 1], [7.9, 27.3, 0.62, 5]];
function laPhPlants(W, floorY) {
      let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, list = [];
      LA_PH_BEDS.forEach(([x0, x1, z0, z1, y, n], b) => {
        for (let i = 0; i < n; i++) {
          const q = laPhXZ(x0 + (x1 - x0) * rnd(), z0 + (z1 - z0) * rnd()), k = rnd();
          list.push({ x: q.x, y: floorY + laM(y), z: q.z, a: rnd() * 6.28, kind: k < 0.36 ? 'buck' : k < 0.62 ? 'sage' : 'grass', s: (b < 3 ? 0.42 : 0.5) + rnd() * 0.3 });
        }
      });
      // (the thin grasses by the corner pier)
      for (let i = 0; i < 5; i++) { const q = laPhXZ(3.7 + i * 0.35, 25.6 + rnd() * 0.5); list.push({ x: q.x, y: floorY + laM(0.38), z: q.z, a: i * 1.3, kind: 'grass', s: 1.1 }); }
      laScrubPlant(W, W.group, list);
      LA_PH_TREES.forEach(([px, pz, k, seed]) => { const q = laPhXZ(px, pz); laMakeOrganicTree(W.group, ltrKit(W).trunk, ltrKit(W).leaf, q.x, floorY + laM(0.36), q.z, k, seed); });
    }

// The shell on the tower. It gives back what the rest needs: the parts that move, and what hides while he is in it
function* laPhShell(W, floorY) {
      const G = new THREE.Group(), fixed = new THREE.Group(), roof = new THREE.Group(), nodes = {};
      G.name = 'la-penthouse-shell'; G.position.y = floorY; W.group.add(G);
      ['base', 'front', 'terrace'].forEach(n => { nodes[n] = laPhNode(W, fixed, n); });
      yield;
      // (inside: merged and shown when near, like every room in LA; the library hides with the roof when he is looked in on from above)
      const c = laPhXZ(13, 11), room = laInteriorGroup(G, 0); room.position.set(c.x, 0, c.z); room.userData.far = 150; room.name = 'la-ph-room';
      ['salon', 'stair', 'hearth'].forEach(n => { nodes[n] = laPhNode(W, room, n, c); });
      yield;
      ['upper', 'library', 'roof', 'pad', 'door_pad'].forEach(n => { nodes[n] = laPhNode(W, roof, n); });
      yield;
      laMergeStatic(fixed); yield; laMergeStatic(roof); G.add(fixed); G.add(roof);
      for (const n of Object.keys(LA_PH_KIT.parts)) if (!nodes[n]) { nodes[n] = laPhNode(W, G, n); nodes[n].userData.laKeep = true; }
      laPhDoorsRun(W, nodes, floorY); laPhPlants(W, floorY);
      return { G, fixed, roof, nodes };
    }

// Where he goes in the great room, as the old rooms' frame tells it (js/ladowntown.js laPhAt: metres from the old south glass's middle)
function laPhOld(px, pz) { return { x: px - 19.48125, z: pz - 24.0775 }; }
function laPhSpots(S) {
      const P = laPhOld;
      return { ...S, out: P(19.48, 15.0), hall: P(14.0, 14.8), kitchen: P(14.42, 18.14), spout: 0.7, lift: 0.02, kitchenYaw: laPhYaw(1, 0), sofaYaw: laPhYaw(-1, 0),
        living: P(7.35, 15.95), sofaFront: P(7.35, 18.0), seat: P(8.22, 18.0), glass: P(1.4, 16.0) };
    }

// --- Out on the terrace ------------------------------------------------------------------------------------
// By day he swims in his pool (once he can swim, js/pastimes.js) or lies on a lounger, from five on he sits by the fire; not in the rain. In the P-frame, metres
const LA_PH_OUT = {
  door: [[1.4, 12.4], [1.4, 8.2], [-1.0, 8.2]], pool: [[-1.2, 8.9], [-4.16, 8.9], [-4.16, 4.2]], lane: -7.5, north: 5.3, south: 14.8, water: -0.07, floor: -1.58,
  lounger: { by: [-2.5, 8.42], seat: [-2.43, 7.5], y: 0.385 },
  fire: { way: [[1.5, 20.4], [5.55, 21.15], [5.55, 22.6], [0.2, 22.6]], steps: [[0.2, 23.2, -0.15], [0.2, 23.6, -0.3], [0.2, 24.0, -0.45], [1.5, 24.35, -0.45], [1.5, 25.0, -0.45]], seat: [2.2, 25.0], y: 0 }
};
function laPhP(ph, x, z, y = 0) { const q = laPhXZ(x, z); return { x: q.x, z: q.z, y: ph.g.position.y + laM(y) }; }
function laPhYaw(px, pz) { return Math.atan2(px, pz); }   // (facing that way in the P-frame)
function laPhOutdoorsPlan() {
      const key = laState().sit?.key, h = typeof worldNow === 'function' ? worldNow().hour : 12;
      if (key === 'la.penthouse.lounger') return 'lounger'; if (key === 'la.penthouse.fire') return 'fire';
      if (typeof rainShown !== 'undefined' && rainShown > 0.05) return null;
      if (h >= 17 || h < 7 || (typeof skyDarkness === 'function' && skyDarkness() > 0.35)) return 'fire';   // (dark: he lay by the pool under the stars at a quarter past seven)
      return typeof canSwim === 'function' && canSwim() ? 'swim' : 'lounger';
    }
async function laPhOutside(W, ph) {
      const what = laPhOutdoorsPlan(), O = LA_PH_OUT, P = (q, y) => laPhP(ph, q[0], q[1], q[2] || y || 0), go = (list, v = 1.2) => laWalkLocal(list, v); if (!what) return;
      if (typeof laCalledHome === 'function' && laCalledHome()) return;
      const inside = on => laShowRoomOf(ph, on);
      if (what === 'fire') {
        const F = O.fire, way = F.way.map(q => P(q)), steps = F.steps.map(q => P(q));
        state.moodEmoji = '🔥'; state.moodTitle = 'Going out to his fire pit';
        await go(way.slice(0, 2)); inside(false);
        await go([...way.slice(2), ...steps]);
        laFace(laPhYaw(-1, 0)); state.moodTitle = 'Sitting by his fire above the city'; state.speechBubble = 'A fire, and all of LA below it.';
        const s = laPhP(ph, F.seat[0], F.seat[1], F.y); await laSitFor(s, jobMs('la.penthouse.fire', LA_TIME_SCALE), 'la.penthouse.fire');
        await go([...steps.slice().reverse(), ...way.slice(2).reverse()]); inside(true);
        await go(way.slice(0, 2).reverse());
        return;
      }
      state.moodEmoji = what === 'swim' ? '🏊' : '😎'; state.moodTitle = what === 'swim' ? 'Going out to his pool' : 'Going out to a lounger by his pool';
      const door = O.door.map(q => P(q));
      await go(door.slice(0, 2)); inside(false);
      await go(door.slice(2));
      if (what === 'swim') {
        await go(O.pool.map(q => P(q)));
        state.moodTitle = 'Swimming in his pool'; state.speechBubble = 'The pool stands out over the plaza. Nothing under it but air!';
        const z = O.pool[2][1], w = [0, 1, 2, 3, 4, 5].map(i => laPhP(ph, -5.07 - i * 0.3, z, -0.08 - i * 0.25)), t0 = Date.now(), at = (x, q) => laPhP(ph, x, q, O.floor);
        indoorTrip.pool = ph.g.position.y + laM(O.water);
        try {
          await go([...w, at(O.lane, z + 0.3)], 0.9);
          for (let i = 0, far = false; i < 40 && laJobLeft('la.penthouse.swim', t0) > 14000 && !laCalledHome(); i++) { far = !far; await go([at(O.lane - (far ? 0 : 0.8), far ? O.south : O.north)], 1.3); state.speechBubble = ''; }
          await go([at(-7.3, z), ...w.slice().reverse(), P(O.pool[2])], 0.9);
        } finally { indoorTrip.pool = null; }
        await go([P(O.pool[1]), P(O.pool[0])]);
      }
      const L = O.lounger;
      await go([P(L.by)]); laFace(laPhYaw(-1, 0));
      state.moodTitle = what === 'swim' ? 'Drying off on a lounger by his pool' : 'Lying on a lounger by his pool'; if (what !== 'swim') state.speechBubble = 'Sun, water and sky.';
      await laSitFor(laPhP(ph, L.seat[0], L.seat[1], L.y), what === 'swim' ? 25000 : jobMs('la.penthouse.lounger', LA_TIME_SCALE), what === 'swim' ? null : 'la.penthouse.lounger', 'lounge');
      await go(door.slice(2)); inside(true);
      await go(door.slice(0, 2).reverse());
    }
