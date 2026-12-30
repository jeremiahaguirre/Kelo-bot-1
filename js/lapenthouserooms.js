// Kelo-bot-1 — js/lapenthouserooms.js
// The LA penthouse after Jeremiah's drawing A-401: its shell (floors, terraces, pool, fire pit, outriggers, curtain walls, roof,
// helipad) is one Blender model, assets/models/la-penthouse/shell.glb (tools/blender/penthouse/shell.py), in metres in its own
// frame, the P-frame: x 0 to 30 from the salon's great window to the back, z 0 to 22.1 from the chimney's wall to the corner by
// the fire pit, y up from the main floor. Here it is stood on Tower B, and every surface gets its real material at real size.

const LA_PH_KIT = { file: 'assets/models/la-penthouse/shell.glb', parts: null, loading: null };
// (fetched with the other kits and waited for before the town is built, js/laland.js laKitsReady)
function laPhKitLoad() {
      const K = LA_PH_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      return (K.loading = new Promise(done => {
        try {
          new THREE.GLTFLoader().load(K.file, gltf => {
            const parts = {}; gltf.scene.updateMatrixWorld(true);
            gltf.scene.traverse(o => {
              const q = o.isMesh && /^(\w+?)__ph_(\w+)$/.exec(o.name.replace(/:/g, '_'));
              if (q) (parts[q[1]] = parts[q[1]] || []).push({ what: q[2], geo: o.geometry, at: o.matrixWorld.clone() });
            });
            K.parts = parts.base && parts.front && parts.roof ? parts : null; done(K.parts);
          }, undefined, () => { K.loading = null; done(null); });
        } catch (e) { K.loading = null; done(null); }
      }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laPhKitLoad(); });
function laPhReady() { return Boolean(LA_PH_KIT.parts); }

// How it lies on the lot: P-frame metres to LA-local units. x = ox + xx * px + xz * pz, z = oz + zx * px + zz * pz
const LA_PH_WAY = { ox: 239.6, xx: 0, xz: -1.6, oz: -70.98, zx: -1.6, zz: 0 };
function laPhXZ(px, pz) { const w = LA_PH_WAY; return { x: w.ox + w.xx * px + w.xz * pz, z: w.oz + w.zx * px + w.zz * pz }; }

// The inside as the room view and the lens know it (world)
function laPhViewBox(y) { const a = laPhXZ(0, 0), b = laPhXZ(30, 22.1); return laViewBox(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z), y, y + laM(7.2)); }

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
      return (W.phMats = {
        plaster: K.plaster, gravel: laFloor('gravel', { color: 0xa39d92 }, o.x, o.z), glass: K.glass, steel: K.steel, black: K.black, soil: K.soil, downlight: K.downlight, acrylic, water, fire, padlight,
        concrete: laFrMat(W, 'castconcrete', 0xb4b0a6), oak: laFloor('wideoak', { color: 0x9a6f45 }, o.x, o.z), paving: laFloor('flags', { color: 0xcfc6b6 }, o.x, o.z),
        travertine: laFrMat(W, 'castconcrete', 0xdccdb0), pooltile: laFloor('ceramic', { color: 0x9ccfdd }, o.x, o.z), deck: laDeckMaterial(false),
        zinc: std(0x59626a, 'painted', 0, { roughness: 0.45, metalness: 0.6 }), bronze: std(0x80603c, 'brass', 0, { roughness: 0.4, metalness: 0.8 }),
        spandrel: std(0x3f4f4a, 'painted', 0, { roughness: 0.3, metalness: 0.4 }), cushion: laFrMat(W, 'canvas', 0xe4dccd), cushionrust: laFrMat(W, 'canvas', 0xb9682f),
        log: std(0x4b3626, 'bark', 0.5, { roughness: 0.95 }), sedum: std(0x77854f, 'leaf', 0.8, { roughness: 1 }), net: std(0xb9c4c8, null, 0, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
        padwhite: laFloor('cast', { color: 0xcfccc3 }, o.x, o.z), padred: std(0xb53a26, 'painted', 0, { roughness: 0.85 }), padyellow: std(0xd2ab34, 'painted', 0, { roughness: 0.85 })
      });
    }
// One node of the model as a group (LA-local, y from the main floor), its texture laid out at real size
const LA_PH_NO_SHADOW = /^(glass|acrylic|water|fire|net|downlight|padlight|gravel|sedum|padred|padwhite|padyellow)$/;
function laPhNode(W, parent, name) {
      const mats = laPhMaterials(W), w = LA_PH_WAY, g = new THREE.Group(), U = LA_U; g.name = 'la-ph-' + name;
      const at = new THREE.Matrix4().set(w.xx, 0, w.xz, w.ox, 0, U, 0, 0, w.zx, 0, w.zz, w.oz, 0, 0, 0, 1), m = new THREE.Matrix4(), flip = at.determinant() < 0;
      for (const q of LA_PH_KIT.parts[name] || []) {
        const mat = mats[q.what] || mats.plaster, geo = q.geo.clone();
        geo.applyMatrix4(m.multiplyMatrices(at, q.at));
        // (turned over in a mirror every face looks inwards: its corners go round the other way)
        if (flip && geo.index) { const a = geo.index.array.slice(); for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } geo.setIndex(new THREE.BufferAttribute(a, 1)); }
        const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) { const l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, n.getY(i) / l, n.getZ(i) / l); }
        if (mat.userData.laTile) laTileUVs(geo, geo.attributes.position, geo.attributes.normal, mat.userData.laTile);
        const o = new THREE.Mesh(geo, mat); o.name = g.name + '-' + q.what; o.castShadow = !LA_PH_NO_SHADOW.test(q.what); o.receiveShadow = true;
        g.add(o);
      }
      parent.add(g);
      return g;
    }
// The shell on the tower. It gives back what the rest needs: the parts that move, and what hides while he is in it
function* laPhShell(W, floorY) {
      const G = new THREE.Group(), fixed = new THREE.Group(), roof = new THREE.Group(), nodes = {};
      G.name = 'la-penthouse-shell'; G.position.y = floorY; W.group.add(G);
      ['base', 'front'].forEach(n => { nodes[n] = laPhNode(W, fixed, n); });
      yield;
      ['upper', 'roof', 'pad', 'door_pad'].forEach(n => { nodes[n] = laPhNode(W, roof, n); });
      yield;
      laMergeStatic(fixed); yield; laMergeStatic(roof); G.add(fixed); G.add(roof);
      for (const n of Object.keys(LA_PH_KIT.parts)) if (!nodes[n]) { nodes[n] = laPhNode(W, G, n); nodes[n].userData.laKeep = true; }
      return { G, fixed, roof, nodes };
    }
