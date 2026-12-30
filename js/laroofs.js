// Kelo-bot-1 — js/laroofs.js
// LA's flat roofs as southern California has them (BUG-732): a light welded membrane in sheets or pale gravel, a parapet with
// a metal coping in 3 m lengths, drains, vents, a hatch, and packaged units on curbs with their pipes on rubber blocks. The
// pieces that stand up there are one Blender kit for every house (assets/models/la-kit/roof.glb,
// tools/blender/buildings/la_roof_kit.py), in metres, joined with the roof they stand on (laMergeStatic). They were one box
// with a stained wall's photo over the whole roof.

const LA_ROOF_KIT = { file: 'assets/models/la-kit/roof.glb', parts: null, loading: null };
// The kit, fetched as soon as LA's scripts are in and waited for before the town is built (js/latrip.js laSceneEnterFrames):
// nothing pops in on a roof. Without it the plain boxes stand there.
function laRoofKitLoad() {
      const K = LA_ROOF_KIT;
      if (K.loading) return K.loading;
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return (K.loading = Promise.resolve(null));
      return (K.loading = new Promise(done => {
        try {
          new THREE.GLTFLoader().load(K.file, gltf => {
            const parts = {};
            gltf.scene.updateMatrixWorld(true);
            gltf.scene.traverse(o => {
              if (!o.isMesh || !o.parent) return;
              const name = o.parent.name, m = /^roof[:_]?(\w+)/.exec(o.material.name);
              o.geometry.applyMatrix4(o.matrixWorld);
              (parts[name] = parts[name] || []).push({ geo: o.geometry, mat: m ? m[1] : 'case' });
            });
            K.parts = parts; done(parts);
          }, undefined, () => { K.loading = null; done(null); });
        } catch (e) { K.loading = null; done(null); }
      }));
    }
if (typeof laOnReady === 'function') laOnReady(() => { laRoofKitLoad(); });

// What the kit's surfaces are here (shared: they live with laMaterials)
const LA_ROOF_PARTS = { case: 'roofCase', galv: 'roofGalv', dark: 'roofDark', skin: 'roofSkin', iron: 'roofDark', dome: 'roofDome' };
// The materials of roofs and cast concrete, put into laMaterials()'s set by name:
//   roofDeck     welded light membrane, sheets of 1.83 m, a little ponding dirt    roofGravel   pale roofing gravel
//   roofCap      mineral cap sheet, 1 m rolls (small shops)                        roofSkin     membrane turned up a curb
//   coping       factory painted metal edge                                       roofGalv, roofCase, roofDark, roofDome   the kit
//   castWall     concrete cast in forms of 2.4 x 1.2 m (retaining walls, portals)  concrete, concreteDark   plain cast concrete
function laSurfaceMaterials(M) {
      const std = (color, rough, metal, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
      const plain = m => { m.userData.lookWeather = 'none (a roof)'; return m; };
      M.concrete = laFloor('cast', { own: true, color: 0xb9b4a8 });
      M.concreteDark = laFloor('cast', { own: true, color: 0x9d978b });
      M.castWall = laFloor('castforms', { own: true });
      M.roof = M.roofDeck = laFloor('membrane', { own: true });
      M.roofCap = laFloor('capsheet', { own: true });
      M.roofGravel = laFloor('gravel', { own: true, color: 0xaea391, scale: 1.4, wear: 0.7 });
      M.roofSkin = plain(std(0xb4b0a6, 0.82, 0)); M.coping = plain(std(0x8d8f8c, 0.5, 0.35)); M.roofGalv = plain(std(0x9a9fa1, 0.52, 0.55));
      M.roofCase = plain(std(0xb0ad9f, 0.6, 0.12)); M.roofDark = plain(std(0x26292b, 0.85, 0.1)); M.roofDome = plain(std(0xcfd8da, 0.3, 0));
      ['roofSkin', 'roofCase', 'coping'].forEach(k => { if (typeof finishMaterial === 'function') finishMaterial(M[k], 'painted'); });
      if (typeof finishMaterial === 'function') finishMaterial(M.roofGalv, 'steel');
      return M;
    }

// One piece of the kit with its foot at x, y, z (units), turned ry; long: its length in metres along x (the duct)
function laRoofPiece(parent, name, x, y, z, ry = 0, long = 1) {
      const P = LA_ROOF_KIT.parts && LA_ROOF_KIT.parts[name];
      if (!P) return false;
      const M = laMaterials();
      P.forEach(({ geo, mat }) => {
        const m = new THREE.Mesh(geo.clone(), M[LA_ROOF_PARTS[mat]] || M.roofCase);
        m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(LA_U * long, LA_U, LA_U);
        m.castShadow = (name === 'rtu' || name === 'duct' || name === 'dish') && mat !== 'dark' && mat !== 'dome'; m.receiveShadow = true;
        parent.add(m);
      });
      return true;
    }

// A flat roof's surface on a house whose slab ends at y (units), its outside edges x0..x1, z0..z1: the roofing, a parapet
// `up` metres high in `wall`, the membrane turned up inside it, the coping with its joints, drains in two corners and vents
// along one side. bare: 'x0', 'x1', 'z0', 'z1' sides without a parapet (the front rises there by itself).
// Returns the clear field inside, for what stands in the middle.
function laFlatRoof(parent, o) {
      const M = laMaterials(), { x0, x1, z0, z1, y } = o, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const deck = o.deck || M.roofDeck, wall = o.wall || M.concrete, up = laM(o.up === undefined ? 0.45 : o.up), t = laM(0.2), top = y + up, seed = Math.abs(Math.round(x0 * 7 + z0 * 13 + w * 3));
      laBox(parent, w - 0.02, 0.05, d - 0.02, deck, cx, y - 0.005, cz, { shadow: false });
      const bare = o.bare || '', ov = laM(0.045), ct = laM(0.05), joint = (n, at) => { for (let i = 1; i < n; i++) at(i / n - 0.5); };
      [[-1, 'z0', z0], [1, 'z1', z1]].forEach(([sd, k, e]) => {
        if (bare.includes(k)) return;
        const z = e - sd * t / 2;
        laBox(parent, w, up, t, wall, cx, y + up / 2, z);
        laBox(parent, w - t * 2, up - 0.02, 0.02, M.roofSkin, cx, y + up / 2, z - sd * (t / 2 + 0.01), { shadow: false });
        laBox(parent, w + ov * 2, ct, t + ov * 2, M.coping, cx, top + ct / 2, z, { shadow: false });
        joint(Math.max(1, Math.round(w / laM(3))), f => laBox(parent, laM(0.1), ct + 0.025, t + ov * 2 + 0.025, M.coping, cx + f * w, top + ct / 2, z, { shadow: false }));
      });
      [[-1, 'x0', x0], [1, 'x1', x1]].forEach(([sd, k, e]) => {
        if (bare.includes(k)) return;
        const x = e - sd * t / 2;
        laBox(parent, t, up, d - t * 2, wall, x, y + up / 2, cz);
        laBox(parent, 0.02, up - 0.02, d - t * 2, M.roofSkin, x - sd * (t / 2 + 0.01), y + up / 2, cz, { shadow: false });
        laBox(parent, t + ov * 2, ct, d - t * 2, M.coping, x, top + ct / 2, cz, { shadow: false });
        joint(Math.max(1, Math.round(d / laM(3))), f => laBox(parent, t + ov * 2 + 0.025, ct + 0.025, laM(0.1), M.coping, x, top + ct / 2, cz + f * d, { shadow: false }));
      });
      const Y = y + 0.02, inX = w / 2 - laM(1.1), inZ = d / 2 - laM(1.1);
      if (o.things !== false && inX > laM(1) && inZ > laM(1)) {
        const s = seed % 2 ? 1 : -1;
        laRoofPiece(parent, 'drain', cx + s * inX, Y, cz - inZ); laRoofPiece(parent, 'drain', cx - s * inX, Y, cz - inZ * 0.96);
        laRoofPiece(parent, 'stack', cx - s * inX * 0.72, Y, cz - inZ * (0.3 + (seed % 5) * 0.08)); laRoofPiece(parent, 'stack', cx + s * inX * 0.86, Y, cz + inZ * 0.55);
        if (w * d > laM(9) * laM(9)) { laRoofPiece(parent, 'gooseneck', cx + s * inX * 0.9, Y, cz - inZ * 0.35, seed % 4); laRoofPiece(parent, 'fan', cx - s * inX * 0.88, Y, cz + inZ * 0.72); }
      }
      return { y: Y, inX, inZ, cx, cz };
    }

// The packaged units in the middle of a roof (laPolRooftopUnits, js/lashops.js, hands over to this): count of them in a row,
// each with a run of duct or its gas and power lines on blocks to the roof's edge; hatch: the way up, with walkway pads.
function laRoofUnits(parent, Wd, D, y, opts, count) {
      const M = laMaterials(), cx = opts.cx || 0, cz = opts.cz !== undefined ? opts.cz : -D / 2, U = LA_U, tight = D < laM(4) || Wd < laM(4);
      const gap = Math.min(laM(6), (Wd - laM(3)) / Math.max(1, count));
      for (let i = 0; i < count; i++) {
        const ux = cx + (i - (count - 1) / 2) * gap, uz = tight ? cz : cz + (i % 2 ? -1 : 1) * Math.min(laM(1), D * 0.12), turn = i % 2 ? Math.PI : 0;
        laRoofPiece(parent, 'rtu', ux, y, uz, turn);
        if (tight) continue;
        // (the lines from its cut-out to the edge behind it: a gas pipe and a conduit, on a block every 1.5 m)
        const sd = turn ? -1 : 1, px = ux + sd * 0.76 * U, z0 = uz + sd * 0.7 * U, z1 = cz + sd * (D / 2 - laM(0.9)), l = Math.abs(z1 - z0);
        if (l > laM(1)) {
          laCyl(parent, laM(0.02), laM(0.02), l, M.roofDark, px, y + laM(0.14), (z0 + z1) / 2, 6, { rx: Math.PI / 2, shadow: false });
          laCyl(parent, laM(0.017), laM(0.017), l, M.roofGalv, px - sd * laM(0.12), y + laM(0.137), (z0 + z1) / 2, 6, { rx: Math.PI / 2, shadow: false });
          for (let s = laM(0.5); s < l; s += laM(1.5)) laRoofPiece(parent, 'sleeper', px - sd * laM(0.06), y, z0 + sd * s, Math.PI / 2);
        }
        if (opts.ducts !== false && i === 0 && gap > laM(4.5) && count > 1) laRoofPiece(parent, 'duct', ux + laM(2.5), y, uz, 0, 2);
      }
      if (opts.hatch) {
        const hx = cx - Wd * 0.36, hz = cz + D * 0.26;
        laRoofPiece(parent, 'hatch', hx, y, hz);
        for (let x = hx + laM(1); x < cx + (count - 1) / 2 * gap; x += laM(0.95)) laBox(parent, laM(0.9), 0.03, laM(0.75), M.roofSkin, x, y + 0.012, hz, { shadow: false });
      }
    }
