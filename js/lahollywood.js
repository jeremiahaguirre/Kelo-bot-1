// Kelo-bot-1 — js/lahollywood.js
// Hollywood Boulevard's four flagship stores, built to the owner's sheets at real size (1.6 units per metre):
// A-101 (storefront elevations) for every facade feature, A-102 (floor plans) for the rooms, C-102 for where they
// stand (each fills its ~51 x 24 m lot on the hill side of the Walk of Fame). The A-101 design is repeated
// across the width at human size (doors ~2.4-2.7 m, display windows, storeys ~4-5 m), not stretched.
//   Sunset Threads   clothes: vintage art-deco boutique, maroon and gold, cream fabric awning, ornate frieze
//   Bright Byte      gadgets: two storeys of dark steel/composite panels, full-width glazing, blue neon sign
//   Casa Luz         decor: Spanish-colonial stucco, long terracotta tiled roof with a front gable, arched bays
//   Star Lane        souvenirs: Hollywood-deco neon marquee, coloured fins and a star, star-studded pilasters
// Made-up names only. Each is a real room he walks into (js/lashops.js does the buying).

// metres to world units
function laM(v) { return v * LA_U; }

// A front wall with openings: [{ x0, x1, y0, y1, glass: bool }] (shop frame, the wall's face at z = 0)
function laFrontWall(g, Wd, H, openings, mat, t = 0.3, glassMat = null) {
      // (openings in any order: sorted left to right, so a wall piece never spans an opening)
      openings = openings.slice().sort((a, b) => a.x0 - b.x0);
      const xs = [-Wd / 2, ...openings.flatMap(o => [o.x0, o.x1]), Wd / 2];
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i], b = xs[i + 1];
        if (b - a < 0.01) continue;
        const o = openings.find(op => Math.abs(op.x0 - a) < 1e-6 && Math.abs(op.x1 - b) < 1e-6);
        if (!o) { laBox(g, b - a, H, t, mat, (a + b) / 2, H / 2, -t / 2); continue; }
        if (o.y0 > 0.01) laBox(g, b - a, o.y0, t, mat, (a + b) / 2, o.y0 / 2, -t / 2);
        if (o.y1 < H) laBox(g, b - a, H - o.y1, t, mat, (a + b) / 2, (H + o.y1) / 2, -t / 2);
        if (o.glass) {
          const gl = new THREE.Mesh(new THREE.PlaneGeometry(b - a, o.y1 - o.y0), glassMat || laMaterials().glass);
          gl.position.set((a + b) / 2, (o.y0 + o.y1) / 2, -t / 2);
          gl.userData.laKeep = true;
          g.add(gl);
        }
      }
    }

// Clothes hanging on a rail (thin coloured slabs)
function laClothesRun(g, x0, z0, x1, z1, y, cols) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.18), yaw = Math.atan2(-(z1 - z0), x1 - x0);
      laBox(g, len, 0.04, 0.04, laMaterials().steel, (x0 + x1) / 2, y, (z0 + z1) / 2, { ry: yaw });
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        laBox(g, 0.05, 0.9, 0.5, cols[i % cols.length], x0 + (x1 - x0) * k, y - 0.5, z0 + (z1 - z0) * k, { ry: yaw + Math.PI / 2, shadow: false });
      }
    }
// A round clothes rack
function laRoundRack(g, x, z, cols) {
      const M = laMaterials();
      laCyl(g, 0.05, 0.05, 1.5, M.steel, x, 0.9, z, 8);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.03, 6, 24), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.55, z); g.add(ring);
      for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; laBox(g, 0.05, 0.85, 0.42, cols[i % cols.length], x + Math.cos(a) * 1.0, 1.1, z + Math.sin(a) * 1.0, { ry: -a, shadow: false }); }
    }
// A table with folded things on it
function laDisplayTable(g, x, z, w, d, top, cols, y = 0.85) {
      laBox(g, w, 0.08, d, top, x, y, z);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => laBox(g, 0.08, y, 0.08, top, x + a * (w / 2 - 0.1), y / 2, z + b * (d / 2 - 0.1)));
      for (let i = 0; i < 6; i++) laBox(g, w / 4, 0.12, d / 3.2, cols[i % cols.length], x - w / 2 + w / 8 + (i % 3) * w / 3.2, y + 0.1, z + (i < 3 ? -d / 4 : d / 4), { shadow: false });
    }


// --- Shared pieces at real size ------------------------------------------------------------------------
// A merchandise table (0.85 m high), with folded stacks of plain colours when given cols, at real size
function laTableM(g, x, z, w, d, top, cols, h = 0.85) {
      laBox(g, laM(w), laM(0.05), laM(d), top, x, laM(h), z);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => laBox(g, laM(0.06), laM(h), laM(0.06), top, x + a * laM(w / 2 - 0.08), laM(h / 2), z + b * laM(d / 2 - 0.08)));
      if (cols) for (let i = 0; i < 6; i++) laBox(g, laM(w / 4), laM(0.1), laM(d / 3.2), cols[i % cols.length], x - laM(w / 2) + laM(w / 8) + (i % 3) * laM(w / 3.2), laM(h + 0.08), z + (i < 3 ? -laM(d / 4) : laM(d / 4)), { shadow: false });
    }
// A counter 1.05 m high (a till on it), w x d metres, shop frame
function laCounterM(g, x, z, w, d, mat, top) {
      laBox(g, laM(w), laM(1.0), laM(d), mat, x, laM(0.5), z);
      laBox(g, laM(w + 0.06), laM(0.05), laM(d + 0.06), top, x, laM(1.03), z);
      laBox(g, laM(0.35), laM(0.25), laM(0.28), laMaterials().dark, x + laM(w / 2 - 0.4), laM(1.18), z);
    }
// A mannequin at human size (1.78 m)
function laMannequinM(g, x, z, ry, cloth, y = 0) { const m = laMannequin(g, x, z, ry, cloth, y); m.scale.setScalar(LA_U * 0.78); return m; }
// Wall shelving: a back panel and shelves with small coloured goods, along x at depth z, facing +z
function laShelfWallM(g, x0, x1, z, h, back, cols, rows = 4) {
      const w = x1 - x0, cx = (x0 + x1) / 2;
      laBox(g, w, laM(h), laM(0.1), back, cx, laM(h / 2), z);
      for (let r = 0; r < rows; r++) { const y = laM(0.45 + r * (h - 0.6) / rows); laBox(g, w, laM(0.03), laM(0.4), back, cx, y, z + laM(0.22)); laProducts(g, x0 + laM(0.2), z + laM(0.22), x1 - laM(0.2), z + laM(0.22), y + laM(0.02), 1, cols, [laM(0.22), laM(0.26), laM(0.18)], laM(0.32)); }
    }
// The bays of a long front: a centre entrance bay and window bays repeating out to both ends
function laBays(Wd, doorW, winW, pier, endPier) {
      const out = [{ kind: 'door', c: 0, w: doorW }];
      for (let x = doorW / 2 + pier + winW / 2; x + winW / 2 <= Wd / 2 - endPier + 1e-6; x += winW + pier) { out.push({ kind: 'win', c: x, w: winW }); out.push({ kind: 'win', c: -x, w: winW }); }
      return out.sort((a, b) => a.c - b.c);
    }
// The shell of a flagship on its lot, with its interior group; the front faces the boulevard (+z)
// (its street front has the shop's colours; the sides and the back are plain render or concrete, as such buildings are)
function laFlagshipShell(W, id, name, lot, H, wall, inner, floor, roof) {
      const Wd = lot.w - laM(0.5), D = lot.d - laM(0.5);
      // (light render, one for them all; LA's stucco photo is nearly black in the shade these walls stand in)
      const render = W.plainRender || (W.plainRender = new THREE.MeshStandardMaterial({ color: 0xdcd3c2, roughness: 0.88 }));
      const sh = laShopShell(W, { id, name, Wd, D, H, x: lot.cx, z: lot.z1, wall, plain: id === 'casaLuz' ? wall : render, inner, floor, roof });
      return { ...sh, Wd, D, inner: laInteriorGroup(sh.g, sh.F) };
    }
// The interior plan shared by the four (A-102's zones laid across the wide floor): a centre aisle from the door to a
// cross aisle at z = cross, fixtures either side; browse spots on the aisles reached along them
function laAisleSpot(x, z, faceY, reach, items, cross) { return { x, z, faceY, reach, items, via: [{ x: 0, z: cross }, { x, z: cross }] }; }

// --- Garments: real clothes on hangers and folded on tables ------------------------------------------------------
// (Jeremiah: "the clothing store just shows colors for clothing. He should be able to grab the clothing, try it on,
// and, if he buys it, put it on.") Real-size Blender models (tools/blender/items/models/hanger-tee.py,
// hanger-jacket.py, t-shirt.py): a youth L tee and jacket on 14 in hangers (the size that fits his torso), and a
// folded tee. Each hanging model has two named nodes, Hanger and Garment; its origin is the inside top of the hook,
// the point that rests on a rail. The racks hold many of them, drawn as a few instanced meshes (one per part); one
// taken off a rail is hidden there and a real copy goes into his hands.
// (the same stock holds a shop's other real goods: boards, wax; slots may carry rz to stand a board on its tail)
const LA_GARMENT_FILES = { tee: 'hanger-tee.glb', jacket: 'hanger-jacket.glb', folded: 't-shirt.glb', wetsuit: 'hanger-wetsuit.glb', surfboard: 'surfboard.glb', boogie: 'boogie-board.glb', wax: 'surf-wax.glb', skate: 'skateboard.glb', helmet: 'bike-helmet.glb', cruiser: 'beach-cruiser.glb',
  drone: 'camera-drone.glb', phones: 'headphones.glb', watch: 'smartwatch.glb', console: 'game-console.glb', speaker: 'bluetooth-speaker.glb',
  vase: 'ceramic-vase.glb', lantern: 'lantern.glb', planter: 'terracotta-planter.glb', throw: 'throw-blanket.glb', rug: 'rug.glb',
  globe: 'snow-globe.glb', magnet: 'star-magnet.glb', mug: 'mug.glb', clapper: 'clapperboard.glb', postcards: 'postcards.glb',
  seat: 'waiting-chair.glb', bin: 'trash-can.glb', cabinet: 'arcade-cabinet.glb',
  ball: 'beach-ball.glb', bucket: 'sand-bucket.glb', towel: 'beach-towel.glb', cooler: 'cooler.glb', umbrella: 'rolled-beach-umbrella.glb', umbrellaUp: 'beach-umbrella.glb', shades: 'mirror-sunglasses.glb', fedora: 'fedora.glb', scarf: 'scarf.glb', cap: 'ball-cap.glb', visor: 'sun-visor.glb' };
const LA_GARMENT_SIZE = { tee: { w: 0.6, h: 0.666 }, jacket: { w: 0.583, h: 0.766 }, folded: { w: 0.23, h: 0.03, d: 0.3 }, wetsuit: { w: 0.52, h: 1.384 }, surfboard: { w: 0.56, h: 0.23, d: 2.74 }, boogie: { w: 0.55, h: 0.055, d: 1.23 }, wax: { w: 0.09, h: 0.026, d: 0.09 }, skate: { w: 0.203, h: 0.142, d: 0.80 }, helmet: { w: 0.21, h: 0.15, d: 0.29 }, cruiser: { w: 0.671, h: 0.996, d: 1.67 },
  drone: { w: 0.192, h: 0.057, d: 0.212 }, phones: { w: 0.067, h: 0.194, d: 0.188 }, watch: { w: 0.244, h: 0.012, d: 0.042 }, console: { w: 0.072, h: 0.03, d: 0.16 }, speaker: { w: 0.072, h: 0.076, d: 0.2 },
  vase: { w: 0.164, h: 0.26, d: 0.16 }, lantern: { w: 0.15, h: 0.302, d: 0.15 }, planter: { w: 0.2, h: 0.194, d: 0.2 }, throw: { w: 0.45, h: 0.1, d: 0.32 }, rug: { w: 1.58, h: 0.012, d: 0.9 },
  globe: { w: 0.096, h: 0.108, d: 0.096 }, magnet: { w: 0.06, h: 0.007, d: 0.06 }, mug: { w: 0.122, h: 0.095, d: 0.082 }, clapper: { w: 0.206, h: 0.022, d: 0.179 }, postcards: { w: 0.194, h: 0.005, d: 0.156 },
  seat: { w: 0.532, h: 0.802, d: 0.53 }, bin: { w: 0.362, h: 0.65, d: 0.304 }, cabinet: { w: 0.7, h: 1.8, d: 0.86 },
  ball: { w: 0.4, h: 0.4, d: 0.4 }, bucket: { w: 0.18, h: 0.257, d: 0.176 }, towel: { w: 0.775, h: 0.16, d: 0.16 }, cooler: { w: 0.46, h: 0.321, d: 0.31 }, umbrella: { w: 0.138, h: 1.066, d: 0.107 }, umbrellaUp: { w: 1.802, h: 2.025, d: 1.802 }, shades: { w: 0.148, h: 0.052, d: 0.146 }, fedora: { w: 0.32, h: 0.125, d: 0.32 }, scarf: { w: 0.33, h: 0.04, d: 0.18 }, cap: { w: 0.255, h: 0.14, d: 0.181 }, visor: { w: 0.275, h: 0.04, d: 0.17 } };   // metres, as exported
const LA_BEACH_KINDS = ['ball', 'bucket', 'towel', 'cooler', 'umbrella', 'umbrellaUp', 'shades', 'fedora', 'scarf', 'cap', 'visor'];
// (the kinds that sit on what holds them, origin at their base: not hung from a hook)
const LA_STOCK_SITS = new Set(['folded', 'wax', 'skate', 'helmet', 'cruiser', 'drone', 'phones', 'watch', 'console', 'speaker', 'vase', 'lantern', 'planter', 'throw', 'rug', 'globe', 'magnet', 'mug', 'clapper', 'postcards', 'seat', 'bin', 'cabinet', ...LA_BEACH_KINDS]);
// (the shop decor and souvenirs: their sizes are w across x, d along z)
const LA_DECOR_KINDS = new Set(['vase', 'lantern', 'planter', 'throw', 'rug', 'globe', 'magnet', 'mug', 'clapper', 'postcards', 'seat', 'bin', 'cabinet', ...LA_BEACH_KINDS]);
const laGarmentGlbCache = new Map();
let laGarmentLoader = null;
function laGarmentGlb(kind) { const p = laFetchGarmentGlb(kind); return typeof laAfterBuild === 'function' ? laAfterBuild(p) : p; }
function laFetchGarmentGlb(kind) {
      const file = LA_GARMENT_FILES[kind];
      if (laGarmentGlbCache.has(file)) return laGarmentGlbCache.get(file);
      const pr = new Promise(resolve => {
        if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') return resolve(null);
        try { laGarmentLoader = laGarmentLoader || new THREE.GLTFLoader(); } catch (e) { return resolve(null); }
        if (!laGarmentLoader || typeof laGarmentLoader.load !== 'function') return resolve(null);
        laGarmentLoader.load('assets/models/items/' + file, gltf => resolve(gltf.scene), undefined, () => resolve(null));
      });
      laGarmentGlbCache.set(file, pr);
      return pr;
    }
// the parts of a loaded model as [{ geo (in its frame, game units), mat, part: 'Hanger'|'Garment'|'', node, pivot }]
// (a moving part, a wheel, crank or steering, keeps its node's name and pivot: its origin, game units)
const LA_MOVING_NODE = /^(FrontWheel|RearWheel|Crank|Steer|SeatPost|Stick)/;
function laGarmentParts(root) {
      const out = [], inv = new THREE.Matrix4();
      root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
      const sc = new THREE.Matrix4().makeScale(LA_U, LA_U, LA_U), m = new THREE.Matrix4();
      root.traverse(o => {
        if (!o.isMesh) return;
        let part = '', p = o; while (p && p !== root) { if (/^(Hanger|Garment)/.test(p.name)) { part = p.name.replace(/[^A-Za-z].*$/, ''); break; } p = p.parent; }
        let node = null, pivot = null; for (let q = o; q && q !== root; q = q.parent) if (LA_MOVING_NODE.test(q.name)) { node = q.name.match(LA_MOVING_NODE)[1]; pivot = new THREE.Vector3().setFromMatrixPosition(q.matrixWorld).applyMatrix4(inv).multiplyScalar(LA_U); break; }
        m.multiplyMatrices(sc, inv).multiply(o.matrixWorld);
        out.push({ geo: o.geometry.clone().applyMatrix4(m), mat: o.material, part, node, pivot });
      });
      return out;
    }
// A bicycle chain's links: one outer and one inner pair of plates, 25.4 mm, side by side along u; the lower half of the picture is the side, the upper the top with its
// rollers. The model's uv runs round the chain in whole pairs (tools/blender/items/models/beach-cruiser.py); its offset moves it (js/lacoast.js laBikeSpinner)
function laChainTexture() {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d'); if (!c) return null;
      c.fillStyle = '#15161a'; c.fillRect(0, 0, 128, 64);
      const plate = (x, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, 48, r, 0, 7); c.arc(x + 64, 48, r, 0, 7); c.fill(); c.fillRect(x, 48 - r * 0.62, 64, r * 1.24); }, pin = x => { c.fillStyle = '#5b6068'; c.beginPath(); c.arc(x, 48, 5, 0, 7); c.fill(); };
      plate(32, '#8d939c', 11); plate(-32, '#c9ced6', 14); plate(96, '#c9ced6', 14); [32, 96].forEach(pin);
      c.fillStyle = '#c9ced6'; [[96, 32], [0, 32]].forEach(([x, w]) => { c.fillRect(x, 1, w, 6); c.fillRect(x, 25, w, 6); }); c.fillStyle = '#8d939c'; c.fillRect(32, 7, 64, 5); c.fillRect(32, 20, 64, 5); c.fillStyle = '#aab0b8'; [32, 96].forEach(x => c.fillRect(x - 8, 8, 16, 16));
      const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return t;
    }
// The material a part is drawn in: the cloth (and its rib) take each garment's own colour
function laGarmentMat(mat, color) {
      const m = mat.clone(); m.userData = { laNoShare: true };
      if (mat.name === 'chain') m.map = laChainTexture();
      if (/^(cloth|cotton|board|deck|shell|paint)/.test(mat.name)) m.color.setHex(color);
      else if (/^(rib|hem)/.test(mat.name)) m.color.setHex(color).multiplyScalar(0.8);
      return m;
    }
// A real one, for his hands: { group (named Hanger and Garment children), kind }, game units
function laGarmentModel(kind, color) {
      return laGarmentGlb(kind).then(root => {
        const g = new THREE.Group(); g.name = 'la-garment-' + kind;
        if (kind === 'surfboard') Object.assign(g.userData, { itemName: 'A surfboard', longKind: 'bar' });   // (upright, a palm on each face, as his own: js/longtools.js. It went across through his face)
        const parts = { Hanger: new THREE.Group(), Garment: new THREE.Group() };
        parts.Hanger.name = 'Hanger'; parts.Garment.name = 'Garment'; g.add(parts.Hanger, parts.Garment);
        if (root) laGarmentParts(root).forEach(p => { const me = new THREE.Mesh(p.geo, laGarmentMat(p.mat, color)); me.castShadow = true;
          if (p.node) {   // a moving part turns about its own pivot (a group of its name there)
            let pv = g.getObjectByName(p.node);
            if (!pv) { pv = new THREE.Group(); pv.name = p.node; pv.position.copy(p.pivot); (parts[p.part] || parts.Garment).add(pv); }
            me.geometry.translate(-p.pivot.x, -p.pivot.y, -p.pivot.z); pv.add(me);
          } else (parts[p.part] || parts.Garment).add(me); });
        else laGarmentFallback(kind, color).forEach(p => (parts[p.part] || parts.Garment).add(new THREE.Mesh(p.geo, p.mat)));
        g.scale.set(1.0001, 1, 1);   // (already life size: setCarriedObject leaves it as it is)
        g.traverse(o => { if (o.isMesh && typeof LA_LAYER !== 'undefined') o.layers.enable(LA_LAYER); });
        return g;
      });
    }
// (if the model cannot load: a plain flat garment and a hanger bar of the same size)
function laGarmentFallback(kind, color) {
      const S = LA_GARMENT_SIZE[kind], U = LA_U;
      const wx = kind === 'folded' || LA_DECOR_KINDS.has(kind);   // (w across x, d along z, as exported)
      if (LA_STOCK_SITS.has(kind)) return [{ geo: new THREE.BoxGeometry((wx ? S.w : S.d) * U, S.h * U, (wx ? S.d : S.w) * U).translate(0, S.h * U / 2, 0), mat: new THREE.MeshStandardMaterial({ color, roughness: 1 }), part: 'Garment' }];
      return [{ geo: new THREE.BoxGeometry(0.46 * U, (S.h - 0.11) * U, 0.02 * U).translate(0, -(S.h + 0.11) / 2 * U, 0), mat: new THREE.MeshStandardMaterial({ color, roughness: 1 }), part: 'Garment' },
        { geo: new THREE.BoxGeometry(0.356 * U, 0.02 * U, 0.012 * U).translate(0, -0.13 * U, 0), mat: new THREE.MeshStandardMaterial({ color: 0x8c6138, roughness: 0.5 }), part: 'Hanger' }];
    }
// The store's stock: slots [{ kind, id, color, x, y, z, ry, rack }] in the interior's frame (x, y, z: the hook's
// rest point for hanging ones, the bottom for folded ones). Drawn as instanced meshes once the models load.
function laGarmentStock(inner, slots) {
      const stock = { slots, group: new THREE.Group(), meshes: {}, ready: false };
      stock.group.name = 'la-garment-stock'; stock.group.userData.laKeep = true;
      inner.add(stock.group);
      slots.forEach((s, i) => { s.i = i; s.taken = false; });
      const kinds = [...new Set(slots.map(s => s.kind))];
      stock.loaded = Promise.all(kinds.map(kind => laGarmentGlb(kind).then(root => {
        const mine = slots.filter(s => s.kind === kind);
        const parts = root ? laGarmentParts(root) : laGarmentFallback(kind, 0xffffff);
        stock.meshes[kind] = parts.map(p => {
          const colored = !root || /^(cloth|cotton|rib|hem|board|deck|shell|paint)/.test(p.mat.name || '');
          const mat = root ? laGarmentMat(p.mat, 0xffffff) : p.mat;
          if (inner.userData.frRoom) laFrRoomLit(mat, inner.userData.frRoom);   // (its room's light, js/lafronts.js)
          const im = new THREE.InstancedMesh(p.geo, mat, mine.length);
          im.castShadow = false; im.receiveShadow = true; im.userData.laKeep = true; im.userData.node = p.node; im.userData.pivot = p.pivot;
          if (typeof LA_LAYER !== 'undefined') im.layers.enable(LA_LAYER);
          const c = new THREE.Color();
          mine.forEach((s, k) => { if (colored) { c.setHex(s.color); if (/^(rib|hem)/.test(p.mat.name || '')) c.multiplyScalar(0.8); im.setColorAt(k, c); } });
          stock.group.add(im);
          return im;
        });
        // (a rental board has its leash coiled on its tail, js/lasurfmark.js)
        if (root && mine.some(s => s.leash) && typeof laSurfCoilGeo === 'function') {
          const b = new THREE.Group(); b.userData = { itemName: 'A surfboard', longKind: 'bar' }; parts.forEach(p => b.add(new THREE.Mesh(p.geo, p.mat)));
          const geo = laSurfCoilGeo(b), mat = laSurfLeashMat(); if (inner.userData.frRoom) laFrRoomLit(mat, inner.userData.frRoom);
          if (geo) { const im = new THREE.InstancedMesh(geo, mat, mine.length); im.name = 'la-surf-leash-coils'; im.castShadow = false; im.receiveShadow = true; im.userData = { laKeep: true, only: 'leash' }; im.layers.enable(LA_LAYER); stock.group.add(im); stock.meshes[kind].push(im); }
        }
        mine.forEach((s, k) => { s.k = k; laGarmentSlotShow(stock, s, true); });
      }))).then(() => { stock.ready = true; return stock; });
      return stock;
    }
let _laGarmentNone = null;   // (the matrix of a thing not to be seen)
const laGarmentE = new THREE.Euler(), laGarmentM4 = new THREE.Matrix4(), laGarmentQ = new THREE.Quaternion(), laGarmentV = new THREE.Vector3(), laGarmentS = new THREE.Vector3();
function laGarmentSlotShow(stock, s, on) {
      const list = stock.meshes[s.kind]; if (!list) return;
      if (s.m) laGarmentM4.fromArray(s.m);
      else laGarmentM4.compose(laGarmentV.set(s.x, s.y, s.z), laGarmentQ.setFromEuler(laGarmentE.set(0, s.ry || 0, s.rz || 0, 'YXZ')), laGarmentS.set(1, 1, 1));
      if (!on) laGarmentM4.makeScale(0, 0, 0);
      list.forEach(im => { im.setMatrixAt(s.k, im.userData.only && !s[im.userData.only] ? _laGarmentNone || (_laGarmentNone = new THREE.Matrix4().makeScale(0, 0, 0)) : laGarmentM4); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
      s.taken = !on;
    }
// Take a slot's thing off its display into his hands: hidden there, a real copy lifted from exactly where it was
async function laStockTake(st, slot) {
      const obj = await laGarmentModel(slot.kind, slot.color), inner = st.group.parent;
      inner.updateMatrixWorld(true);
      const mw = new THREE.Matrix4().multiplyMatrices(inner.matrixWorld, slot.m ? new THREE.Matrix4().fromArray(slot.m) : new THREE.Matrix4().compose(new THREE.Vector3(slot.x, slot.y, slot.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, slot.ry || 0, slot.rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1)));
      obj.matrix.copy(mw); obj.matrix.decompose(obj.position, obj.quaternion, obj.scale); if (obj.scale.x === 1) obj.scale.x = 1.0001; obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj), from = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
      const p = obj.position.clone(), q = obj.quaternion.clone(), p0 = { ...indoorTrip.pos };
      // (a surfboard stands edge on to him, half a metre wide: no nearer than its rail lets him, and he takes it straight up as it stands)
      const wide = slot.kind === 'surfboard'; let near = null, reach = 0.55;
      if (wide) {   // (edge on: up to its rail; the flat of it to him: up to the rail on his left, which both his hands take. From 1.2 u, wherever it stood, it came 13 to 19 cm to them)
        obj.userData.roomAbove = true; const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), yaw = indoorTrip.rotY, ex = Math.abs(Math.sin(yaw)) * s.x + Math.abs(Math.cos(yaw)) * s.z, across = Math.abs(Math.cos(yaw)) * s.x + Math.abs(Math.sin(yaw)) * s.z;
        reach = 0.9; if (ex < across) { reach = 0.62; near = c.set(c.x - Math.cos(yaw) * across / 2, from.y, c.z + Math.sin(yaw) * across / 2); }
        reach += 0.4 * Math.max(0, keloLongFront().r - 0.37);
      }
      await laTake(obj, from, { want: reach, near, put: () => { laGarmentSlotShow(st, slot, false); if (slot.leash) laSurfLeashOn(obj); obj.userData.popOk = 'the very one off its display'; if (obj.parent === scene) { obj.position.copy(p); obj.quaternion.copy(q); if (!wide) keloHandoffAskew(obj); } } });
      await laStepBack(p0);
      return obj;
    }
// Back from a shelf to where he stood before he went up to it, his face to it all the way. (He turned round close to it, and what he
// had in his hands swept 18 cm through the shelf's goods, BUG-487)
async function laStepBack(p0) {
      if (Math.hypot(indoorTrip.pos.x - p0.x, indoorTrip.pos.z - p0.z) <= 0.1) return;
      const yaw = indoorTrip.rotY, face = () => yaw;
      indoorTrip.back = true; indoorTrip.faceFn = face;
      try { await tripWalk([p0], 1.4); } finally { if (indoorTrip.faceFn === face) { indoorTrip.faceFn = null; indoorTrip.back = false; } }
    }
// Put what he holds back on its slot: set down where the slot is, and the slot takes it as it was left (no jump)
function laStockReturn(st, slot) {
      const inner = st.group.parent;
      return new Promise(done => {
        if (typeof setCarriedObject !== 'function' || !carriedObject) { laGarmentSlotShow(st, slot, true); return done(); }
        inner.updateMatrixWorld(true);
        const to = inner.localToWorld(new THREE.Vector3(slot.x, slot.y, slot.z));
        if (slot.kind === 'surfboard' || slot.kind === 'boogie') to.y -= LA_GARMENT_SIZE[slot.kind].d / 2 * LA_U;
        else if (LA_GARMENT_SIZE[slot.kind] && !LA_STOCK_SITS.has(slot.kind)) to.y -= LA_GARMENT_SIZE[slot.kind].h * LA_U;
        const stands = (slot.kind === 'boogie' || slot.kind === 'surfboard') && !slot.m, held = carriedObject;
        setCarriedObject(null, 0, { to, parent: inner, placed: o => {
          o.updateMatrixWorld(true);
          if (!stands) slot.m = new THREE.Matrix4().copy(inner.matrixWorld).invert().multiply(o.matrixWorld).elements.slice();   // (not toArray() without a list: once is enough to make three.js's own, asked for every bone in every frame, slower for good)
          laGarmentSlotShow(st, slot, true);
          if (o.parent) o.parent.remove(o);
          o.traverse(c => { if (c.isMesh) { c.geometry.dispose(); if (c.material.dispose) c.material.dispose(); } });
          done();
        } });
        // (a bodyboard is held flat before him and stands on its tail in the shop: stood up again on its way down. It was left lying in the
        // plinth, its sold tag at his feet, and he went through the floor hanging it on, BUG-484)
        const D = stands && typeof keloHand !== 'undefined' ? keloHand.down : null;
        if (D && D.obj === held) {
          const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, slot.ry || 0, slot.rz || 0, 'YXZ'));
          D.qEnd = keloGroup.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(inner.getWorldQuaternion(new THREE.Quaternion())).multiply(turn);
          inner.localToWorld(D.to.set(slot.x, slot.y, slot.z)); D.to.y += held.userData.hoBottom * held.scale.y;
          if (D.stood) D.stood = { ...keloLongStood(held, keloLongShape(held), false, D.qEnd), x: 0, z: 0 }, D.to.copy(to);   // (a surfboard: back as it stood, edge on, not turned face on between its neighbours)
          else { D.contact = KELO_HANDOFF.contactDown; if (D.clip) D.clip = 'putDown'; }
        }
        setTimeout(done, 3000);
      });
    }
// The free slot of an item on a rack nearest a point (interior frame), and near its height: before one a step to the side low down (off the
// lowest shelf a ball came up through the one over it, BUG-487)
function laGarmentSlotFor(stock, id, near) {
      let best = null, bd = Infinity;
      stock.slots.forEach(s => { if (s.id !== id || s.taken || s.sold) return; const d = Math.hypot(s.x - near.x, s.z - near.z) + (near.y === undefined ? 0 : Math.abs(s.y - near.y)); if (d < bd) { bd = d; best = s; } });
      return best;
    }
// Hangers round a round rack (the ring at y, radius r, every garment hanging out from the ring; the one facing
// the aisle (+z) turned to face it, as shops face out the front one)
function laRoundRackSlots(x, z, r, y, list, n = 20) {
      const out = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + Math.PI / 2, it = list[i % list.length];
        const front = i === 0;
        out.push({ kind: it.kind, id: it.id, color: it.color, x: x + Math.cos(a) * r, y, z: z + Math.sin(a) * r, ry: front ? 0 : -a, rack: `${Math.round(x)},${Math.round(z)}` });
      }
      return out;
    }
// Hangers side by side along a wall rail, faces along the rail
function laRailSlots(x0, z0, x1, z1, y, list, gap) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / gap), yaw = Math.atan2(-(z1 - z0), x1 - x0), out = [];
      for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, it = list[Math.floor(i / 6) % list.length]; out.push({ kind: it.kind, id: it.id, color: it.color, x: x0 + (x1 - x0) * k, y, z: z0 + (z1 - z0) * k, ry: yaw + Math.PI / 2, rack: 'wall' }); }
      return out;
    }
// Folded tees in piles on a table top (w x d metres, top at y), 3 x 2 piles of five
function laTableSlots(x, z, w, d, y, list) {
      const out = [], S = LA_GARMENT_SIZE.folded;
      for (let i = 0; i < 6; i++) {
        const px = x + laM(-w / 3 + (i % 3) * w / 3), pz = z + (i < 3 ? -1 : 1) * laM(d / 4), it = list[i % list.length];
        for (let k = 0; k < 5; k++) out.push({ kind: 'folded', id: it.id, color: it.color, x: px, y: y + k * laM(S.h), z: pz, ry: (k % 2 ? 0.04 : -0.03), rack: 'table' });
      }
      return out;
    }
// The frame of a round rack (no clothes: those are the stock): a base, a pole and the ring
function laRoundRackFrame(g, x, z, r, y) {
      const M = laMaterials();
      laCyl(g, laM(0.25), laM(0.28), laM(0.04), M.steel, x, laM(0.02), z, 16);
      laCyl(g, laM(0.03), laM(0.03), y, M.steel, x, y / 2, z, 8);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, laM(0.012), 6, 32), M.steel); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z); g.add(ring);
      [0, Math.PI / 2].forEach(a => laBox(g, 2 * r, laM(0.02), laM(0.02), M.steel, x, y - laM(0.01), z, { ry: a }));
    }

// Sunset Threads' tops (youth L, the size that fits him): wear slot 'top', on his body (js/lashops.js laDressKelo)
const ST_TOPS = [
  { id: 'st-tee-cream', name: 'Cream cotton tee', price: 22, kind: 'wear', category: 'clothing', wear: { slot: 'top', kind: 'tee', color: 0xefe3c8 }, model: 'T-shirt' },
  { id: 'st-tee-maroon', name: 'Maroon cotton tee', price: 22, kind: 'wear', category: 'clothing', wear: { slot: 'top', kind: 'tee', color: 0x7a2335 }, model: 'T-shirt' },
  { id: 'st-jacket-denim', name: 'Blue denim jacket', price: 64, kind: 'wear', category: 'clothing', wear: { slot: 'top', kind: 'jacket', color: 0x445e7a }, model: 'Denim jacket' },
  { id: 'st-tee-navy', name: 'Navy cotton tee', price: 22, kind: 'wear', category: 'clothing', wear: { slot: 'top', kind: 'tee', color: 0x24324a }, model: 'T-shirt' },
  { id: 'st-jacket-olive', name: 'Olive work jacket', price: 58, kind: 'wear', category: 'clothing', wear: { slot: 'top', kind: 'jacket', color: 0x4b5a35 }, model: 'Work jacket' },
  { id: 'st-jacket-tan', name: 'Tan canvas jacket', price: 58, kind: 'wear', category: 'clothing', wear: { slot: 'top', kind: 'jacket', color: 0xb08a5a }, model: 'Canvas jacket' }
];
// --- Facade pieces at real size (A-101), shared by the four fronts ------------------------------------------
// A curved fabric awning (w wide, from yTop on the wall, arching out `out` and down `drop`, metres in world units) with a
// scalloped valance hanging from its front edge; mat may be striped (stripe = a second material every other panel)
function laHwAwning(parent, cx, w, yTop, out, drop, mat, z0 = 0, stripe = null) {
      const n = stripe ? Math.max(2, Math.round(w / laM(0.6))) : 1, segs = 8;
      for (let k = 0; k < n; k++) {
        const ge = new THREE.PlaneGeometry(w / n, 1, 1, segs), p = ge.attributes.position;
        for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 0.5), a = t * Math.PI * 0.42; p.setXYZ(i, p.getX(i), yTop - drop * (1 - Math.cos(a)) / (1 - Math.cos(Math.PI * 0.42)), z0 + out * Math.sin(a) / Math.sin(Math.PI * 0.42)); }
        ge.computeVertexNormals();
        const m = new THREE.Mesh(ge, stripe && k % 2 ? stripe : mat); m.position.x = cx - w / 2 + (k + 0.5) * w / n; m.castShadow = true; parent.add(m);
      }
      // the valance: a strip with round scallops along its lower edge
      const vh = laM(0.32), sc = laM(0.38), sh = new THREE.Shape();
      sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, -vh * 0.45);
      const cnt = Math.max(2, Math.round(w / sc)), sw = w / cnt;
      for (let i = cnt - 1; i >= 0; i--) sh.absarc(-w / 2 + (i + 0.5) * sw, -vh * 0.45, sw / 2, 0, Math.PI, true);
      sh.lineTo(-w / 2, 0);
      const v = new THREE.Mesh(new THREE.ShapeGeometry(sh, 6), stripe || mat); v.position.set(cx, yTop - drop, z0 + out); v.castShadow = true; parent.add(v);
    }
// A carved scroll frieze in relief (A-101 Sunset Threads): pairs of raised C-scrolls facing a central fan shell, on a
// panel w x h centred at (cx, y), standing proud of z by about 6 cm
function laHwScroll(r, turns = 1.6, band = 0.32) {
      const sh = new THREE.Shape(), N = 40, pts = [];
      for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * Math.PI * 2, rr = r * (1 - 0.78 * t); pts.push([Math.cos(a) * rr, Math.sin(a) * rr, rr]); }
      sh.moveTo(pts[0][0], pts[0][1]);
      pts.forEach(([x, y]) => sh.lineTo(x, y));
      for (let i = N; i >= 0; i--) { const t = i / N, a = t * turns * Math.PI * 2, rr = r * (1 - 0.78 * t) * (1 - band); sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      return new THREE.ExtrudeGeometry(sh, { depth: laM(0.05), bevelEnabled: true, bevelThickness: laM(0.015), bevelSize: laM(0.012), bevelSegments: 1, curveSegments: 4 });
    }
function laHwScrollFrieze(parent, cx, w, y, h, z, mat) {
      const r = h * 0.36, step = r * 3.0, geo = laHwScroll(r);
      // the shell in the middle: a fan of ribs over a half disc
      const shell = new THREE.Group(); shell.position.set(cx, y - h * 0.32, z);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(h * 0.55, 20, 0, Math.PI), mat); shell.add(disc);
      for (let k = 0; k < 9; k++) { const a = (k + 0.5) / 9 * Math.PI, rib = laBox(shell, laM(0.06), h * 0.55, laM(0.06), mat, Math.cos(a) * h * 0.27, Math.sin(a) * h * 0.27, laM(0.03), { shadow: false }); rib.rotation.z = a - Math.PI / 2; }
      parent.add(shell);
      // scrolls marching out to both ends, curling toward the shell
      [-1, 1].forEach(sd => { for (let x = h * 0.75 + r; x < w / 2 - r * 0.9; x += step) { [1, -1].forEach(up => { const m = new THREE.Mesh(geo, mat); m.position.set(cx + sd * x, y + up * r * 0.42, z); m.scale.set(sd, up, 1); parent.add(m); }); laBox(parent, step * 0.55, laM(0.05), laM(0.05), mat, cx + sd * (x + step / 2), y, z + laM(0.025), { shadow: false }); } });
    }
// A wall lantern on a short bracket (housing, glass that glows at night, cap and finial), at (x, y) on the wall face z
function laHwLantern(W, parent, x, y, z, mat) {
      const glow = laFrGlow(W, { color: 0xfff3d6, emissive: 0xffc270, on: 1.35, day: 0.1 });
      laBox(parent, laM(0.08), laM(0.08), laM(0.32), mat, x, y + laM(0.25), z + laM(0.16), { shadow: false });
      laBox(parent, laM(0.26), laM(0.4), laM(0.26), glow, x, y, z + laM(0.36), { shadow: false });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => laBox(parent, laM(0.03), laM(0.42), laM(0.03), mat, x + a * laM(0.13), y, z + laM(0.36) + b * laM(0.13), { shadow: false }));
      laCyl(parent, laM(0.02), laM(0.2), laM(0.14), mat, x, y + laM(0.27), z + laM(0.36), 4);
      laCyl(parent, laM(0.03), laM(0.03), laM(0.12), mat, x, y + laM(0.4), z + laM(0.36), 6);
      laBox(parent, laM(0.18), laM(0.04), laM(0.18), mat, x, y - laM(0.22), z + laM(0.36), { shadow: false });
    }
// The long wings as a row of distinct storefronts (one flagship's departments): the wing's display windows (from the
// front wall) are taken two at a time; each pair gets its own fascia panel standing a little proud, rising to its own
// parapet height, with pilasters at both ends, a cornice, a sign board and (optionally) an awning over each window.
// wins: the wing windows ({ c, w }), all on one side (sd); xin/xout: the wing's inner and outer ends (|x|).
// o: { from, tops: [m...], walls: [mat...], trim, names: [..], signBg, signFg, family, awn: [mat...] | null, stripe, z }
function laHwBays(W, front, wins, xin, xout, sd, o) {
      const ws = wins.slice().sort((a, b) => Math.abs(a.c) - Math.abs(b.c)), groups = [];
      for (let i = 0; i < ws.length; i += 2) groups.push(ws.slice(i, i + 2));
      const edge = (w, outer) => Math.abs(w.c) + (outer ? 1 : -1) * w.w / 2;
      const z = o.z || 0, from = laM(o.from), out = [];
      groups.forEach((gr, k) => {
        const lo = k === 0 ? xin : (edge(groups[k - 1][groups[k - 1].length - 1], true) + edge(gr[0], false)) / 2;
        const hi = k === groups.length - 1 ? xout : (edge(gr[gr.length - 1], true) + edge(groups[k + 1][0], false)) / 2;
        const w = hi - lo, cx = sd * (lo + hi) / 2, top = laM(o.tops[k % o.tops.length]), wall = o.walls[k % o.walls.length];
        laBox(front, w - laM(0.1), top - from, laM(0.2), wall, cx, (top + from) / 2, z + laM(0.1));
        if (!o.noPil) [lo, hi].forEach(e => { if (e > xin + laM(0.05) || k === 0) laBox(front, laM(0.45), top + laM(0.15), laM(0.32), o.trim, sd * e, (top + laM(0.15)) / 2, z + laM(0.16)); });
        laBox(front, w + laM(0.2), laM(0.28), laM(0.45), o.trim, cx, top + laM(0.14), z + laM(0.2));
        laBox(front, w - laM(0.3), laM(0.12), laM(0.3), o.trim, cx, top - laM(0.5), z + laM(0.22), { shadow: false });
        const sw = Math.min(w - laM(1.4), laM(7)), sh = laM(0.85), sy = Math.min(top - laM(1.1), from + laM(1.05)), sg = laFrSign(W, o.names[k % o.names.length], sw, sh, { bg: o.signBg, fg: o.signFg, family: o.family || 'Georgia, serif', lit: o.lit || (o.lamps ? 'lamps' : 'board') });
        sg.position.set(cx, sy, z + laM(0.3)); front.add(sg);
        // the board stands 6 cm off the wall in a moulded frame; three gooseneck lamps over it, their light on board and wall
        const fr = o.frame || o.trim;
        laBox(front, sw, sh, laM(0.08), o.lamps ? laFrGlow(W, { color: o.signBg, emissive: 0xffd9a6, on: 0.16, day: 0, roughness: 0.6, metalness: 0 }) : fr, cx, sy, z + laM(0.245), { shadow: false });
        [-1, 1].forEach(e => { laBox(front, sw + laM(0.2), laM(0.1), laM(0.13), fr, cx, sy + e * (sh / 2 + laM(0.05)), z + laM(0.265)); laBox(front, laM(0.1), sh, laM(0.13), fr, cx + e * (sw / 2 + laM(0.05)), sy, z + laM(0.265), { shadow: false }); });
        if (o.lamps) for (let q = -1; q <= 1; q++) {
          const lx = cx + q * sw * 0.34, my = Math.min(sy + laM(0.68), top - laM(0.5)), mz = Math.abs(my - top + laM(0.5)) < laM(0.12) ? laM(0.37) : laM(0.2);
          laFrGooseneck(W, front, lx, my, z + mz, o.lamps, { w: sw * 0.62, h: laM(1.7), z: z + laM(0.292), wall: o.signBg, power: 1 });
        }
        if (o.awn) gr.forEach((b, j) => { const c = o.awn[(k + j) % o.awn.length], A = { top: laM(3.6), out: laM(1.1), drop: laM(0.6), z: z + laM(0.1) }; laHwAwning(front, b.c, b.w + laM(0.3), A.top, A.out, A.drop, c, A.z, o.stripe || null); laFrAwningEnds(front, b.c, b.w + laM(0.3), A, c); });
        out.push({ cx, w, top, lo, hi });
      });
      return out;
    }
// A row of barrel tiles (half cylinders, 0.25 m across, 0.45 m long) along a line from a to b (shop frame), their
// lower ends hanging just over the edge toward +z; instanced, one draw call for the lot
function laHwTileRows(parent, rows, mat) {
      const n = rows.reduce((t, r) => t + Math.max(1, Math.floor(Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]) / laM(0.24))), 0);
      const geo = new THREE.CylinderGeometry(laM(0.13), laM(0.11), laM(0.45), 8, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
      const im = new THREE.InstancedMesh(geo, mat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
      let i = 0;
      rows.forEach(r => {
        // (laid left to right, so the half cylinders always arch upward)
        if (r.b[0] < r.a[0]) r = { ...r, a: r.b, b: r.a };
        const dx = r.b[0] - r.a[0], dy = r.b[1] - r.a[1], len = Math.hypot(dx, dy), k = Math.max(1, Math.floor(len / laM(0.24)));
        for (let j = 0; j < k; j++) { const t = (j + 0.5) / k; e.set(r.tilt || 0.18, 0, Math.atan2(dy, dx)); q.setFromEuler(e); m4.compose(v.set(r.a[0] + dx * t, r.a[1] + dy * t + laM(0.06), r.z), q, sc); im.setMatrixAt(i++, m4); }
      });
      im.count = i; im.castShadow = true; im.receiveShadow = true; im.userData.laKeep = true;
      parent.add(im);
      return im;
    }
// The painted arched sign band (A-101 Casa Luz): a filled half-ellipse band (cream with blue edges) carrying the name
// in curved letters; rx/ry the outer half-axes, t the band's thickness, all world units
function laHwArchSign(W, text, rx, ry, t) {
      const N = 40, pos = [], uv = [], idx = [], A0 = 0.1, A1 = Math.PI - 0.1;
      for (let i = 0; i <= N; i++) { const a = A0 + (A1 - A0) * i / N, c = Math.cos(a), sn = Math.sin(a); [[rx, ry], [rx - t, ry - t]].forEach(([ax, ay]) => { const x = c * ax, y = sn * ay; pos.push(x, y, 0); uv.push(0.5 + x / (2 * rx), y / ry); }); }
      for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(idx); ge.computeVertexNormals();
      const cw = 1024, ch = Math.round(cw * ry / (2 * rx)), c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const x = c.getContext('2d'), X = (u) => u * cw, Y = (v) => ch - v * ch, ell = (ax, ay) => { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = A0 + (A1 - A0) * i / 60, px = X(0.5 + Math.cos(a) * ax / (2 * rx)), py = Y(Math.sin(a) * ay / ry); i ? x.lineTo(px, py) : x.moveTo(px, py); } };
      x.fillStyle = '#2f4f7f'; x.fillRect(0, 0, cw, ch);
      x.lineWidth = ch * t / ry * 0.78; x.strokeStyle = '#f6efe2'; ell(rx - t / 2, ry - t / 2); x.stroke();
      // the letters along the middle of the band, upright to it
      const mx = rx - t / 2, my = ry - t / 2, fs = Math.round(ch * t / ry * 0.82);
      x.fillStyle = '#b5562e'; x.font = `bold ${fs}px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      const chars = text.split(''), span = 1.9, a0 = Math.PI / 2 + span / 2;
      chars.forEach((chr, i) => { const a = a0 - span * (i + 0.5) / chars.length, px = X(0.5 + Math.cos(a) * mx / (2 * rx)), py = Y(Math.sin(a) * my / ry); x.save(); x.translate(px, py); x.rotate(Math.PI / 2 - a); x.fillText(chr, 0, 0); x.restore(); });
      const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.05, side: THREE.DoubleSide });
      mat.emissive.setHex(0xffdcae); mat.userData.finish = 'sign';
      if (W) { W.nightMats = W.nightMats || []; W.nightMats.push({ mat, on: 0.5, day: 0, prop: 'emissiveIntensity' }); }
      const m = laSignBack(new THREE.Mesh(ge, mat)); m.userData.laKeep = true;
      return m;
    }

// --- Sunset Threads ---------------------------------------------------------------------------------------
// A-101: maroon facade, gold trim and vintage moulding, ornamental frieze under a dentil cornice and parapet; a long cream
// fabric awning carrying "SUNSET THREADS" / "— CLOTHES & APPAREL —"; display windows with two mannequins each either
// side of a gold-framed glazed double door; gooseneck lamps. A-102: window platforms, merchandise tables, round racks,
// wall racks, the cash-wrap L counter, fitting rooms + staff restroom (rear right), back stock room (rear left).
// Sunset Threads' floor (A-102) in the shop's frame (x across, z negative going in from the front wall), game units:
// the merchandise tables, the round racks at 1.35 m (in his reach), the wall rails, the six fitting booths (1.8 m wide,
// 2.2 m deep, a 1.3 m x 2.1 m doorway each, a hook at 1.3 m on the side wall), the cash wrap, the cross aisle
function laSunsetLayout(Wd, D) {
      const cross = -laM(9.5), RY = laM(1.35), RR = laM(0.7), tables = [], racks = [], rails = [];
      [-1, 1].forEach(sd => {
        for (let k = 0; k < 3; k++) tables.push({ x: sd * laM(6 + k * 6.5), z: -laM(5.2), w: laM(2.4), d: laM(1.2) });
        for (let k = 0; k < 3; k++) racks.push({ x: sd * laM(6.5 + k * 6.5), z: -laM(13.5), r: RR });
        rails.push({ x: sd * (Wd / 2 - laM(1.0)), z0: -laM(3), z1: -D + laM(3.5), y: laM(1.55) });
      });
      const fr = Wd / 2 - laM(2) - laM(6 * 1.8), zf = -D + laM(4.2), zb = -D + laM(2.0), booths = [];
      for (let k = 0; k < 6; k++) {
        const cx = fr + laM(k * 1.8 + 0.9), cz = -D + laM(3.1);
        booths.push({ k, x: cx, z: cz, front: zf, back: zb, door: laM(1.3), doorH: laM(2.1), hook: { x: cx - laM(0.85) + laM(0.05), y: laM(1.3), z: cz } });
      }
      // (hats and scarves, caps and glasses: a stand each side of the centre aisle, on the cross aisle)
      const stands = [-1, 1].map(sd => ({ x: sd * laM(2.3), z: -laM(11.0), w: laM(1.9), d: laM(0.7) }));
      const counters = [{ x: -laM(4.2), z: -laM(15.6), w: laM(4.2), d: laM(0.8) }, { x: -laM(6.7), z: -laM(14.6), w: laM(0.8), d: laM(2.6) }];
      return { cross, RY, RR, tables, stands, racks, rails, fr, zf, zb, booths, counters };
    }
// On the two stands: fedoras and folded scarves on the one, caps and glasses on the other, two rows each, fronts to the aisle
function laStandSlots(stands) {
      const out = [], y = laM(0.875);
      const row = (t, kind, id, color, x0, n, gap, ry, up = 0) => { for (let i = 0; i < n; i++) [1, -1].forEach(r => out.push({ kind, id, color, x: t.x + laM(x0 + i * gap), y: y + laM(up), z: t.z + r * laM(0.17), ry, rack: 'stand' })); };
      row(stands[0], 'fedora', 'st-fedora', 0xffffff, -0.75, 3, 0.36, 0); row(stands[0], 'scarf', 'st-scarf', 0xffffff, 0.33, 2, 0.42, 0);
      row(stands[1], 'cap', 'st-cap', 0x7a2335, -0.8, 4, 0.24, -Math.PI / 2, 0.024); row(stands[1], 'shades', 'st-shades', 0xc9a14a, 0.3, 3, 0.24, 0);
      return out;
    }
function* laBuildSunsetThreads(W, lot) {
      const M = laMaterials();
      const maroon = new THREE.MeshStandardMaterial({ color: 0x7a2334, roughness: 0.6 }), maroonDark = laFrMat(W, 'paintedwood', 0x5a1828);
      const gold = laFrMat(W, 'brass', 0xc9a14a), cream = laFrMat(W, 'canvas', 0xefe3c8, { side: THREE.DoubleSide });
      const H = laM(5.4), GF = laM(4.0), FH = laM(6.8), HH = laM(9.4), HW = laM(10);
      const S = laFlagshipShell(W, 'sunsetThreads', 'Sunset Threads', lot, H, maroon, new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.7 }));
      const { g, Wd, D, inner } = S;
      const front = new THREE.Group();
      yield;
      // the centre bay is A-101's storefront at real size (10 m, two display windows either side of the gold door, the
      // awning sign panel, the ornate frieze under a dentil cornice); the wings repeat its display bays, lower
      const hero = [{ kind: 'win', c: -laM(2.8), w: laM(3.2) }, { kind: 'door', c: 0, w: laM(2.4) }, { kind: 'win', c: laM(2.8), w: laM(3.2) }];
      const wing = [];
      for (let x = HW / 2 + laM(0.6) + laM(2.0); x + laM(2.0) <= Wd / 2 - laM(1.0); x += laM(4.6)) { wing.push({ kind: 'win', c: x, w: laM(4.0) }); wing.push({ kind: 'win', c: -x, w: laM(4.0) }); }
      const bays = hero.concat(wing);
      laFrontWall(front, Wd, FH, bays.map(b => b.kind === 'door' ? { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: 0, y1: laM(2.8) } : { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: laM(0.5), y1: laM(3.4), glass: true }), maroon);
      yield;
      // (the plinth stops either side of the door)
      [-1, 1].forEach(sd => laBox(front, Wd / 2 - laM(1.3), laM(0.5), laM(0.12), maroonDark, sd * (Wd / 4 + laM(0.65)), laM(0.25), laM(0.06)));
      bays.forEach(b => {
        const a = b.c - b.w / 2, c = b.c + b.w / 2, top = b.kind === 'door' ? laM(2.8) : laM(3.4);
        [a, c].forEach(x => laBox(front, laM(0.1), top - (b.kind === 'door' ? 0 : laM(0.5)), laM(0.1), gold, x, b.kind === 'door' ? top / 2 : (top + laM(0.5)) / 2, laM(0.05)));
        laBox(front, b.w, laM(0.1), laM(0.1), gold, b.c, top, laM(0.05));
        if (b.kind === 'win') { laBox(front, b.w, laM(0.1), laM(0.1), gold, b.c, laM(0.5), laM(0.05)); laBox(front, b.w, laM(0.06), laM(0.08), gold, b.c, laM(2.9), laM(0.03)); }
      });
      wing.forEach(b => [b.c - b.w / 2 - laM(0.3), b.c + b.w / 2 + laM(0.3)].forEach(x => { if (Math.abs(x) > Wd / 2 - laM(0.3) || Math.abs(x) < HW / 2) return; laBox(front, laM(0.5), GF, laM(0.25), maroonDark, x, GF / 2, laM(0.1)); laBox(front, laM(0.62), laM(0.2), laM(0.3), gold, x, GF, laM(0.12)); }));
      yield;
      // the glazed gold double door (real hinged leaves with transom, kickplate & brass handles)
      const doorCtrl = laPolDoor(W, front, 0, 0, -laM(0.22), 0, { w: laM(2.38), h: laM(2.78), double: true, frameMat: gold, kickMat: gold, glassMat: M.glass, transom: false });
      yield;
      // wings: a row of the store's department fronts (A-101's storefront bays repeated), each its own height, colour,
      // sign and scalloped awnings, so the street reads as a row of shops
      const stone = new THREE.MeshStandardMaterial({ color: 0xe6d4ae, roughness: 0.75 }), plum = new THREE.MeshStandardMaterial({ color: 0x6b2a48, roughness: 0.65 }), bottle = new THREE.MeshStandardMaterial({ color: 0x2f5c4c, roughness: 0.65 });
      const awnR = laFrMat(W, 'canvas', 0x8a2433, { side: THREE.DoubleSide }), awnC = cream, awnG = laFrMat(W, 'canvas', 0x2f5d50, { side: THREE.DoubleSide });
      [-1, 1].forEach(sd => laHwBays(W, front, wing.filter(b => Math.sign(b.c) === sd), HW / 2 + laM(0.35), Wd / 2, sd, {
        from: 3.75, tops: sd < 0 ? [7.4, 8.2, 7.0] : [7.9, 7.1, 8.4], walls: sd < 0 ? [maroon, stone, plum] : [bottle, maroon, stone], trim: gold,
        names: sd < 0 ? ['MENSWEAR', 'SHOES & BOOTS', 'HATS'] : ['WOMENSWEAR', 'DENIM', 'ACCESSORIES'], signBg: '#efe3c8', signFg: '#7a2335', lamps: gold, awn: sd < 0 ? [awnR, awnC, awnG] : [awnG, awnR, awnC]
      }));
      yield;
      // the centre bay rises above the wings: tall pilasters with capitals, the awning sign panel, the ornate frieze
      const hz = laM(0.3);
      laBox(front, HW, HH - FH, laM(0.3), maroon, 0, (HH + FH) / 2, hz - laM(0.15));
      [-1, 1].forEach(sd => { laBox(front, laM(0.7), HH, laM(0.5), maroonDark, sd * HW / 2, HH / 2, hz); laBox(front, laM(0.85), laM(0.25), laM(0.6), gold, sd * HW / 2, laM(3.75), hz); laBox(front, laM(0.85), laM(0.25), laM(0.6), gold, sd * HW / 2, HH - laM(0.9), hz); });
      yield;
      // the awning sign (A-101): a cream fabric awning curving out from under the frieze, its scalloped valance over the
      // windows; the shop's name and "CLOTHES & APPAREL" printed on its face, a small crest above
      const aW = HW - laM(0.8), A = { top: laM(6.75), out: laM(1.5), drop: laM(3.0), z: hz + laM(0.1) };
      laHwAwning(front, 0, aW, A.top, A.out, A.drop, cream, A.z);
      laFrAwningEnds(front, 0, aW, A, cream);
      laBox(front, aW + laM(0.1), laM(0.12), laM(0.2), gold, 0, A.top + laM(0.06), hz + laM(0.15));
      yield;
      // the name is printed on the cloth and follows its curve; four gooseneck lamps over it light the cloth after dark
      front.add(laFrAwningPrint('❦', laM(1.1), A, 0.31, 0.45, { fg: '#b08a3a' }));
      front.add(laFrAwningPrint('SUNSET THREADS', aW - laM(1.2), A, 0.44, 0.8, { fg: '#7a2335', size: 0.62 }));
      front.add(laFrAwningPrint('— CLOTHES & APPAREL —', laM(6.2), A, 0.79, 0.93, { fg: '#7a2335', size: 0.7 }));
      [-1.5, -0.5, 0.5, 1.5].forEach(k => laFrGooseneck(W, front, k * laM(2.2), laM(6.8), hz + laM(0.25), gold, null));
      laFrAwningLight(front, aW, A, 0xefe3c8, 4, laM(2.2));
      yield;
      // wall lanterns on the pilasters either side of the storefront, at the height drawn (about 3 m), and brass kickplates
      [-1, 1].forEach(sd => {
        laHwLantern(W, front, sd * HW / 2, laM(3.0), hz + laM(0.25), gold);
        laFrPool(front, { x: sd * HW / 2, y: laM(3.0), z: hz + laM(0.26), w: laM(0.7), h: laM(3.4), wall: 0x8f5a55, power: 0.55 });
        laFrPool(front, { x: sd * (HW / 2 + laM(0.9)), y: laM(3.0), z: laM(0.28), w: laM(1.8), h: laM(2.4), wall: 0x8a5850, power: 0.4 });
        laBox(front, laM(0.06), laM(0.25), laM(1.05), gold, sd * laM(1.15), laM(0.14), -laM(0.65), { shadow: false });
      });
      yield;
      // ornate frieze (scrolls round a centre shell) between gold mouldings, dentils, cornice, parapet
      laBox(front, HW - laM(1.4), laM(1.1), laM(0.08), cream, 0, laM(7.65), hz + laM(0.02));
      laHwScrollFrieze(front, 0, HW - laM(1.6), laM(7.65), laM(1.0), hz + laM(0.07), gold);
      [laM(7.05), laM(8.25)].forEach(y => laBox(front, HW - laM(1.2), laM(0.1), laM(0.16), gold, 0, y, hz + laM(0.02)));
      for (let x = -HW / 2 + laM(0.5); x <= HW / 2 - laM(0.5); x += laM(0.4)) laBox(front, laM(0.16), laM(0.16), laM(0.14), gold, x, laM(8.5), hz + laM(0.05), { shadow: false });
      laBox(front, HW + laM(0.9), laM(0.3), laM(0.7), gold, 0, laM(8.75), hz);
      laBox(front, HW + laM(0.7), laM(0.55), laM(0.4), maroonDark, 0, HH - laM(0.2), hz - laM(0.1));
      laFrDoorBulbs(W, front, laM(2.92), laM(0.04), gold);
      laFrSpill(front, 'sunsetThreads', bays, laM(0.15));
      laFrDone(W, front);
      g.add(front);
      laPolRooftopUnits(S.roof, Wd, D, H + 0.35, { count: 2, hatch: true, waterTank: true });
      yield;
      // Inside (A-102 laid across the floor): window platforms + mannequins behind every window; merchandise tables
      // front left and right; round racks; wall racks on both ends; cash wrap; fitting rooms; stock room
      const cl = [0x7a2335, 0xc9a14a, 0x1f2937, 0xe5d3b3, 0x445e7a, 0x8a3b4b, 0x2f5d50].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
      const cross = -laM(9.5);
      bays.filter(b => b.kind === 'win').forEach((b, i) => { laBox(inner, b.w - laM(0.4), laM(0.35), laM(1.3), maroonDark, b.c, laM(0.18), -laM(1.0)); laMannequinM(inner, b.c - laM(0.9), -laM(1.0), 0.3, cl[i % 7], laM(0.35)); laMannequinM(inner, b.c + laM(0.9), -laM(1.0), -0.3, cl[(i + 3) % 7], laM(0.35)); });
      yield;
      // the clothes are real garments (laGarmentStock): tees folded on the tables, a colour to each round rack (its
      // front one faced out to the aisle), the wall rails mixed; the racks at 1.35 m, in his reach
      const Lay = laSunsetLayout(Wd, D), { RY, RR } = Lay;
      const tops = ST_TOPS.map(t => ({ id: t.id, kind: t.wear.kind, color: t.wear.color }));
      const tees = tops.filter(t => t.kind === 'tee'), slots = [];
      Lay.tables.forEach((t, i) => { laTableM(inner, t.x, t.z, 2.4, 1.2, maroon, null); const k = i % 3; slots.push(...laTableSlots(t.x, t.z, 2.4, 1.2, laM(0.85 + 0.025), tees.slice(k).concat(tees.slice(0, k)))); });
      Lay.stands.forEach(t => laTableM(inner, t.x, t.z, 1.9, 0.7, maroon, null));
      slots.push(...laStandSlots(Lay.stands));
      const racks = Lay.racks.map((r, i) => {
        const it = tops[i];
        laRoundRackFrame(inner, r.x, r.z, RR, RY);
        slots.push(...laRoundRackSlots(r.x, r.z, RR, RY + laM(0.012), [it]));
        return { ...r, id: it.id };
      });
      yield;
      // wall racks on the end walls
      Lay.rails.forEach(rl => {
        const sd = Math.sign(rl.x);
        laBox(inner, laM(0.3), laM(2.4), D - laM(5), maroon, sd * (Wd / 2 - laM(0.5)), laM(1.2), -D / 2);
        laBox(inner, laM(0.03), laM(0.03), rl.z0 - rl.z1, laMaterials().steel, rl.x, rl.y, (rl.z0 + rl.z1) / 2);
        slots.push(...laRailSlots(rl.x, rl.z0, rl.x, rl.z1, rl.y + laM(0.015), sd < 0 ? tops : tops.slice().reverse(), laM(0.12)));
      });
      const stock = laGarmentStock(inner, slots);
      yield;
      // cash wrap (L) rear left of the centre aisle; fitting rooms (6) and a staff restroom rear right; stock room rear left
      Lay.counters.forEach(c => laCounterM(inner, c.x, c.z, c.w / LA_U, c.d / LA_U, maroon, gold));
      yield;
      // six booths 1.8 m wide and 2.2 m deep, each a real 1.3 m x 2.1 m doorway with a curtain that draws aside, a
      // mirror on its back wall and a hook on its side wall at 1.3 m
      const { fr, zf, zb } = Lay;
      laBox(inner, laM(6 * 1.8 + 0.2), laM(0.5), laM(0.12), maroonDark, fr + laM(6 * 0.9), laM(2.35), zf);
      for (let k = 0; k <= 6; k++) laBox(inner, laM(0.5), laM(2.1), laM(0.12), maroonDark, fr + laM(k * 1.8), laM(1.05), zf);
      laBox(inner, laM(6 * 1.8 + 0.2), laM(2.6), laM(0.12), maroonDark, fr + laM(6 * 0.9), laM(1.3), zb);
      for (let k = 0; k <= 6; k++) laBox(inner, laM(0.1), laM(2.6), laM(2.2), maroonDark, fr + laM(k * 1.8), laM(1.3), -D + laM(3.1));
      const mirror = new THREE.MeshStandardMaterial({ color: 0xdfe7ec, roughness: 0.04, metalness: 1.0 }), steel = laMaterials().steel;
      const booths = [];
      Lay.booths.forEach(B => {
        const k = B.k, cx = B.x, hook = B.hook;
        laBox(inner, laM(0.6), laM(1.6), laM(0.02), mirror, cx, laM(1.1), zb + laM(0.07), { shadow: false });
        laBox(inner, laM(0.66), laM(1.66), laM(0.015), gold, cx, laM(1.1), zb + laM(0.065), { shadow: false });
// (a brass coat hook on its plate, its arm 5 cm out of the wall: it was a grey peg nobody could see, and his hanger seemed to hang in the air)
        const peg = () => laBox(inner, laM(0.05), laM(0.015), laM(0.015), gold, hook.x - laM(0.025), hook.y - laM(0.008), hook.z, { shadow: false });
        if (typeof laItemGlb !== 'function') peg();   // (it comes when the shop is built and its walls are joined into one: put in then, not in a stand-in's place)
        else laItemGlb('coat-hook.glb').then(root => { if (!root) return peg(); const m = root.clone(true); m.name = 'booth-hook-' + k; m.scale.setScalar(LA_U); m.rotation.y = Math.PI / 2; m.position.set(hook.x, hook.y, hook.z); m.traverse(o => { if (o.isMesh) { o.material = gold; o.castShadow = true; o.layers.enable(LA_LAYER); } }); inner.add(m); });
        laBox(inner, laM(1.3), laM(0.02), laM(0.02), steel, cx, laM(2.08), zf + laM(0.1), { shadow: false });
        const cur = new THREE.Group(); cur.name = 'curtain-' + k; cur.userData.laKeep = true;
        cur.position.set(cx - laM(0.65), 0, zf + laM(0.1));
        laBox(cur, laM(1.3), laM(2.0), laM(0.03), typeof surfaceMaterial === 'function' ? surfaceMaterial('cotton', 0xc9a14a) : cl[1], laM(0.65), laM(1.05), 0, { shadow: false });
        inner.add(cur);
        booths.push({ ...B, curtain: cur });
      });
      const fs = laSignPlane('FITTING ROOMS', laM(3), laM(0.4), { bg: '#4a1220', fg: '#c9a14a' }); laSignBack(fs); fs.position.set(fr + laM(5.4), laM(3.0), -D + laM(4.3)); inner.add(fs);
      laBox(inner, laM(12), laM(3.0), laM(0.15), maroonDark, -Wd / 2 + laM(7), laM(1.5), -D + laM(4.5));
      const st = laSignPlane('STOCK', laM(1.6), laM(0.4), { bg: '#4a1220', fg: '#c9a14a' }); st.position.set(-Wd / 2 + laM(7), laM(2.6), -D + laM(4.6)); inner.add(st);
      return {
        id: 'sunsetThreads', name: 'Sunset Threads', g, doorCtrl, door: { x: 0, z: laM(0.5) }, entryIn: { x: 0, z: -laM(2.4) },
        counter: { x: -laM(4.2), z: -laM(14.4), faceY: Math.PI, via: [{ x: 0, z: cross }, { x: -laM(4.2), z: cross }] },
        browse: [
          laAisleSpot(-laM(6.5), -laM(11.6), Math.PI, { x: -laM(6.5), y: laM(1.2), z: -laM(13.0) }, [racks[0].id], cross),
          laAisleSpot(laM(6.5), -laM(11.6), Math.PI, { x: laM(6.5), y: laM(1.2), z: -laM(13.0) }, [racks[3].id], cross),
          ...racks.filter((r, i) => i % 3).map(r => laAisleSpot(r.x, -laM(11.6), Math.PI, { x: r.x, y: RY, z: r.z + r.r }, [r.id], cross)),
          ...[['st-fedora', -2.85], ['st-scarf', -1.75], ['st-cap', 1.85], ['st-shades', 2.85]].map(([id, x]) => laAisleSpot(laM(x), -laM(10.2), Math.PI, { x: laM(x), y: laM(0.95) + LA_CURB, z: -laM(10.83) }, [id], cross))
        ],
        catalog: [
          { id: 'st-fedora', name: 'Charcoal fedora with a maroon band', price: 48, kind: 'wear', category: 'clothing', wear: { slot: 'head', kind: 'fedora', color: 0x2b2b2b, band: 0x7a2335 }, model: 'Fedora hat' },
          { id: 'st-cap', name: 'Maroon ball cap', price: 24, kind: 'wear', category: 'clothing', wear: { slot: 'head', kind: 'cap', color: 0x7a2335 }, model: 'Baseball cap' },
          { id: 'st-shades', name: 'Gold-rim sunglasses', price: 35, kind: 'wear', category: 'clothing', wear: { slot: 'eyes', kind: 'sunglasses', color: 0xc9a14a, metal: 1 }, model: 'Sunglasses' },
          { id: 'st-scarf', name: 'Gold silk neck scarf', price: 30, kind: 'wear', category: 'clothing', wear: { slot: 'neck', kind: 'scarf', color: 0xc9a14a }, model: 'Silk scarf' },
          ...ST_TOPS
        ],
        stock, racks, rackY: RY,
        fitting: { booths, front: zf, cross }
      };
    }

// --- Bright Byte -------------------------------------------------------------------------------------------------
// A-101: two storeys of dark steel and composite aluminium panels; full-width industrial glazing on the upper floor with
// mullions and a transom; the blue neon "BRIGHT BYTE" on the band between the floors; a glass storefront with a central
// glass double door, display windows with tables and screens, a plain service door at the right end; minimal pendant
// down-lights and wall sconces. A-102: wall-mounted shelving, central demo tables, demo counter and repair desk,
// checkouts (front and rear), secured stock storage and a utility closet at the back.
// Bright Byte's demo tables carry the real devices (js/lahollywood.js laGarmentStock): the table by each browse spot
// holds what is sold there; the others a mix
const LA_BB_ID = { drone: 'bb-drone', console: 'bb-handheld', watch: 'bb-watch', speaker: 'bb-speaker', phones: 'bb-phones' };
const LA_BB_COL = { drone: 0x374151, console: 0xe5e7eb, watch: 0x111827, speaker: 0x2563eb, phones: 0x1f2937 };
function laBBTableGoods(sd, i, j, k) {
      if (sd < 0 && i === 0 && j === 0) return ['drone', 'drone', 'console'][k];
      if (sd > 0 && i === 0 && j === 1) return ['watch', 'speaker', 'watch'][k];
      if (sd > 0 && i === 1 && j === 1) return 'phones';
      return ['drone', 'console', 'watch', 'speaker', 'phones'][(i * 2 + j + k + (sd > 0 ? 1 : 0)) % 5];
    }
function* laBuildBrightByte(W, lot) {
      const M = laMaterials();
      const steel = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.45, metalness: 0.6 }), alu = laFrMat(W, 'aluminium', 0x9aa1aa);
      const panel = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.5, metalness: 0.5 });
      const glassDark = new THREE.MeshStandardMaterial({ color: 0x4a6a86, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.5, depthWrite: false });
      const H = laM(9.6), GF = laM(4.6);
      const S = laFlagshipShell(W, 'brightByte', 'Bright Byte', lot, H, steel, new THREE.MeshStandardMaterial({ color: 0xe8ebef, roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0xbfc4ca, roughness: 0.4 }));
      const { g, Wd, D, inner } = S;
      const front = new THREE.Group();
      yield;
      // ground floor: glass between aluminium mullions every ~4.5 m, the double door in the middle, a service door at the right end
      const bays = laBays(Wd - laM(3), laM(3.2), laM(4.2), laM(0.3), laM(0.4));
      const svcX = Wd / 2 - laM(1.6);
      const opens = bays.map(b => b.kind === 'door' ? { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: 0, y1: laM(2.7) } : { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: laM(0.3), y1: laM(4.0), glass: true });
      opens.push({ x0: svcX - laM(0.55), x1: svcX + laM(0.55), y0: 0, y1: laM(2.2) });
      yield;
      // the upper band of glazing all the way across
      laFrontWall(front, Wd, GF, opens, steel, 0.3, glassDark);
      laBox(front, Wd, laM(1.1), laM(0.3), panel, 0, GF + laM(0.55), -laM(0.15));
      laBox(front, Wd, H - GF - laM(1.1), laM(0.1), glassDark, 0, (H + GF + laM(1.1)) / 2, -laM(0.1), { shadow: false });
      for (let x = -Wd / 2 + laM(0.2); x <= Wd / 2; x += laM(4.0)) laBox(front, laM(0.14), H - GF - laM(1.1), laM(0.16), alu, x, (H + GF + laM(1.1)) / 2, laM(0.02));
      laBox(front, Wd, laM(0.14), laM(0.16), alu, 0, laM(7.6), laM(0.02));
      yield;
      // the dark composite panel band above the glazing (A-101), capped
      laBox(front, Wd, laM(1.2), laM(0.3), panel, 0, H + laM(0.6), -laM(0.15));
      for (let x = -Wd / 2 + laM(2.5); x < Wd / 2; x += laM(2.5)) laBox(front, laM(0.03), laM(1.2), laM(0.04), steel, x, H + laM(0.6), laM(0.01), { shadow: false });
      laBox(front, Wd + laM(0.2), laM(0.3), laM(0.4), steel, 0, H + laM(1.3), 0);
      yield;
      // composite panel joints on the ground-floor piers and the end walls
      [-Wd / 2 + laM(0.7), Wd / 2 - laM(0.7)].forEach(x => laBox(front, laM(1.4), GF, laM(0.06), panel, x, GF / 2, laM(0.02)));
      bays.forEach(b => [b.c - b.w / 2, b.c + b.w / 2].forEach(x => laBox(front, laM(0.12), laM(4.0), laM(0.14), alu, x, laM(2.0), laM(0.03))));
      yield;
      // the glass double door (real sliding leaves) and the plain service door
      const doorCtrl = laPolDoor(W, front, 0, 0, -laM(0.18), 0, { w: laM(2.6), h: laM(2.7), double: true, slide: true, frameMat: alu, glassMat: glassDark, transom: false });
      laBox(front, laM(1.0), laM(2.15), laM(0.06), steel, svcX, laM(1.08), -laM(0.05));
      yield;
      // the blue neon sign, sconces and the slim canopy with pendant down-lights + upper night glow
      // (the neon reads by day as well: bright tubes on a dark backing band, not only through the bloom pass)
      laBox(front, laM(19), laM(2.6), laM(0.08), new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.6 }), 0, GF + laM(1.9), laM(0.1));
      const tubeB = laFrGlow(W, { color: 0x9bdcff, emissive: 0x2aa8ff, on: 1.9, day: 0.55 });
      laFrNeonWords(front, 'BRIGHT BYTE', 0, GF + laM(1.9), laM(0.14), laM(1.6), laFrMat(W, 'paint', 0x2563eb), tubeB, { stroke: laM(0.28), tube: laM(0.04), halo: { front, color: 0x38a8ff, wall: 0x3c5578, power: 1.5 } });
      const upperGlow = laPolNightMat(W, { color: 0x1e3a5f, emissive: 0x38bdf8, on: 0.75, day: 0 });
      laBox(front, Wd - laM(2), laM(1.6), laM(0.04), upperGlow, 0, laM(6.6), -laM(0.25), { shadow: false });
      laBox(front, Wd - laM(2), laM(0.12), laM(1.2), steel, 0, laM(4.35), laM(0.6));
      for (let x = -Wd / 2 + laM(3); x <= Wd / 2 - laM(3); x += laM(4.5)) { laBox(front, laM(0.02), laM(0.4), laM(0.02), M.dark, x, laM(4.1), laM(0.9), { shadow: false }); laCyl(front, laM(0.16), laM(0.22), laM(0.18), steel, x, laM(3.85), laM(0.9), 10); laBox(front, laM(0.25), laM(0.03), laM(0.25), laShopLampMat(), x, laM(3.76), laM(0.9), { shadow: false }); }
      [-laM(2.4), laM(2.4)].forEach(x => laPolSconce(W, front, x, laM(3.4), laM(0.05), 0, { emissive: 0x7dd3fc, on: 1.8 }));
      yield;
      // slim up/down sconces on every pier along the front (aluminium, light slots top and bottom)
      const slot = laPolNightMat(W, { color: 0xe0f2fe, emissive: 0x7dd3fc, on: 2.4, day: 0.6 });
      bays.forEach(b => [b.c - b.w / 2 - laM(0.15)].forEach(x => { if (Math.abs(x) < laM(2)) return; laBox(front, laM(0.14), laM(0.7), laM(0.14), alu, x, laM(3.2), laM(0.12)); [laM(2.83), laM(3.57)].forEach(y => laBox(front, laM(0.1), laM(0.04), laM(0.1), slot, x, y, laM(0.12), { shadow: false })); laFrPool(front, { x, y: laM(3.2), z: laM(0.125), w: laM(0.5), h: laM(3.2), color: 0xa9dcff, wall: 0x6b7480, power: 0.9 }); }));
      yield;
      // wings: the store's departments as distinct bays above the glazing: fins, stepped parapets, lit signs
      const darkP = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.45, metalness: 0.55 }), blueP = new THREE.MeshStandardMaterial({ color: 0x23364d, roughness: 0.45, metalness: 0.5 });
      const BW = laM(19.6);   // (the name board's width: the department bays start beside it)
      [-1, 1].forEach(sd => laHwBays(W, front, bays.filter(b => b.kind === 'win' && Math.sign(b.c) === sd && Math.abs(b.c) > BW / 2), BW / 2, Wd / 2, sd, {
        from: 9.75, tops: sd < 0 ? [11.2, 12.0, 11.5] : [11.8, 11.0, 12.2], walls: [darkP, blueP, panel], trim: alu,
        names: sd < 0 ? ['PHONES', 'LAPTOPS', 'CAMERAS'] : ['AUDIO', 'GAMING', 'SMART HOME'], signBg: '#0b1220', signFg: '#7dd3fc', lit: 'letters', family: 'Arial Black, Arial, sans-serif', awn: null
      }));
      laFrDoorBulbs(W, front, laM(2.8), laM(0.06), alu);
      laFrSpill(front, 'brightByte', bays, laM(0.15));
      laFrDone(W, front);
      g.add(front);
      laPolRooftopUnits(S.roof, Wd, D, H + 0.35, { count: 3, hatch: true });
      yield;
      // Inside: a mezzanine-free double-height hall; wall shelving all round, the demo-table grid, counters and back rooms
      const dev = [0x111827, 0xe5e7eb, 0x2563eb, 0x9ca3af, 0x0ea5e9, 0x374151].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.3 }));
      const white = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.5 }), cross = -laM(10.5), goods = [];
      [-1, 1].forEach(sd => {
        // demo tables: 3 x 2 on each side of the centre aisle, devices and little screens on them
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = sd * laM(5 + i * 5.5), z = -laM(4.6 + j * 3.4); laTableM(inner, x, z, 2.6, 1.1, white, null, 0.9); for (let k = 0; k < 3; k++) { const kind = laBBTableGoods(sd, i, j, k); goods.push({ kind, id: LA_BB_ID[kind], color: LA_BB_COL[kind], x: x - laM(0.8) + k * laM(0.8), y: laM(0.925), z: z + laM(kind === 'phones' ? -0.3 : 0.3), ry: kind === 'watch' ? Math.PI / 2 : 0, rack: 'table' }); laBox(inner, laM(0.3), laM(0.2), laM(0.02), dev[0], x - laM(0.8) + k * laM(0.8), laM(1.06), z - laM(0.1), { rx: -0.3 }); } }
        // wall-mounted shelving on the end walls (lit), facing in
        const sx = sd * (Wd / 2 - laM(0.7));
        const sg = new THREE.Group(); sg.position.set(sx, 0, -D / 2); sg.rotation.y = -sd * Math.PI / 2; inner.add(sg);
        laShelfWallM(sg, -D / 2 + laM(2), D / 2 - laM(2.5), 0, 2.6, white, [0x111827, 0x2563eb, 0xe5e7eb, 0x0ea5e9]);
      });
      yield;
      // the back: repair desk and demo counter either side of the aisle, checkouts, secured stock room, utility closet
      laCounterM(inner, -laM(5.5), -laM(14.6), 5.0, 0.9, white, steel);
      laCounterM(inner, laM(5.5), -laM(14.6), 5.0, 0.9, white, steel);
      const rd = laSignPlane('REPAIR DESK', laM(2.4), laM(0.35), { bg: '#111827', fg: '#7dd3fc' }); laSignBack(rd); rd.position.set(laM(5.5), laM(2.6), -laM(15.2)); inner.add(rd);
      laCounterM(inner, Wd / 2 - laM(5), -laM(2.2), 3.0, 0.8, white, steel);
      laBox(inner, laM(14), laM(3.2), laM(0.15), steel, 0, laM(1.6), -D + laM(4.4));
      const stock = laGarmentStock(inner, goods);
      const ss = laSignPlane('STOCK STORAGE · SECURED', laM(4), laM(0.4), { bg: '#111827', fg: '#e5e7eb' }); ss.position.set(0, laM(2.7), -D + laM(4.5)); inner.add(ss);
      yield;
      // lit display screens on the back walls (seen through the glass from the street): a video wall either side
      const scr = [0x38bdf8, 0x22d3ee, 0xa78bfa, 0x60a5fa].map(c => new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: c, emissiveIntensity: 1.1, roughness: 0.3 }));
      [-1, 1].forEach(sd => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = sd * (laM(8.2) + i * laM(2.3)); if (Math.abs(x) > Wd / 2 - laM(2.2)) continue; laBox(inner, laM(2.1), laM(1.2), laM(0.08), M.dark, x, laM(2.0 + j * 1.35), -D + laM(0.5)); laBox(inner, laM(1.95), laM(1.08), laM(0.02), scr[(i + j) % 4], x, laM(2.0 + j * 1.35), -D + laM(0.55), { shadow: false }); } });
      [-1, 1].forEach(sd => { laBox(inner, laM(2.6), laM(1.5), laM(0.08), M.dark, sd * laM(3.6), laM(2.2), -D + laM(4.55)); laBox(inner, laM(2.45), laM(1.38), laM(0.02), scr[sd > 0 ? 1 : 2], sd * laM(3.6), laM(2.2), -D + laM(4.6), { shadow: false }); });
      return {
        id: 'brightByte', name: 'Bright Byte', g, doorCtrl, stock, door: { x: 0, z: laM(0.5) }, entryIn: { x: 0, z: -laM(2.4) },
        counter: { x: laM(5.5), z: -laM(13.4), faceY: Math.PI, via: [{ x: 0, z: cross }, { x: laM(5.5), z: cross }] },
        browse: [
          // (each before the long side of its table: from the end of it the console and the watch are 0.5 m in, and he lay with his chest on the edge, BUG-486)
          { x: -laM(4.2), z: -laM(3.55), faceY: Math.PI, via: [{ x: 0, z: -laM(3.55) }], reach: { x: -laM(4.2), y: laM(0.95) + LA_CURB, z: -laM(4.3) }, items: ['bb-handheld'] },
          { x: -laM(5.0), z: -laM(3.55), faceY: Math.PI, via: [{ x: 0, z: -laM(3.55) }], reach: { x: -laM(5.0), y: laM(0.95) + LA_CURB, z: -laM(4.3) }, items: ['bb-drone'] },
          { x: laM(4.2), z: -laM(6.95), faceY: Math.PI, via: [{ x: 0, z: -laM(6.95) }], reach: { x: laM(4.2), y: laM(0.95) + LA_CURB, z: -laM(7.7) }, items: ['bb-watch'] },
          { x: laM(5.0), z: -laM(6.95), faceY: Math.PI, via: [{ x: 0, z: -laM(6.95) }], reach: { x: laM(5.0), y: laM(0.95) + LA_CURB, z: -laM(7.7) }, items: ['bb-speaker'] },
          { x: laM(10.5), z: -laM(9.4), faceY: 0, via: [{ x: 0, z: cross }, { x: laM(10.5), z: cross }], reach: { x: laM(10.5), y: laM(0.95), z: -laM(8.0) }, items: ['bb-phones'] }
        ],
        catalog: [
          { id: 'bb-drone', name: 'Pocket camera drone', price: 129, kind: 'toy', model: 'Camera drone' },
          { id: 'bb-phones', name: 'Noise-cancelling headphones', price: 89, kind: 'wear', category: 'clothing', wear: { slot: 'ears', kind: 'headphones', color: 0x1f2937 }, model: 'Headphones' },
          { id: 'bb-watch', name: 'Smartwatch', price: 149, kind: 'thing', model: 'Smartwatch' },
          { id: 'bb-handheld', name: 'Retro handheld game console', price: 69, kind: 'toy', model: 'Handheld game console' },
          { id: 'bb-speaker', name: 'Little Bluetooth speaker', price: 45, kind: 'thing', model: 'Bluetooth speaker' }
        ]
      };
    }

// --- Casa Luz -------------------------------------------------------------------------------------------------------
// A-101: Spanish Colonial Revival — warm textured off-white stucco, a terracotta tiled roof with a front gable over the
// entrance and three round vents in it, barred windows with wrought-iron grilles above, the arched painted sign
// "CASA LUZ" / "HOME & DECOR" with tile medallions, arched display windows (lamps, vases, pottery) either side of an
// arched wooden door between slim columns, a terracotta tile base. A-102: furniture vignettes (living, dining,
// bedroom), display racks, rug/textile racks, POS checkout rear right, rear storage and loading exit.
function laArchHead(g, cx, spring, r, mat, glass) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + laM(0.22), 24, 1, 0, Math.PI), mat); ring.position.set(cx, spring, laM(0.04)); g.add(ring);
      if (glass) { const gl = new THREE.Mesh(new THREE.CircleGeometry(r, 24, 0, Math.PI), glass); gl.position.set(cx, spring, laM(0.02)); gl.userData.laKeep = true; g.add(gl); }
    }
function laTileTexture() {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#b5562e'; x.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { x.fillStyle = (r + k) % 3 ? '#a64a26' : '#c2653a'; x.beginPath(); x.ellipse(k * 16 + (r % 2) * 8, r * 16 + 12, 7, 9, 0, 0, Math.PI); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }
// Casa Luz's pottery tables carry the real vases, lanterns and planters (js/lahollywood.js laGarmentStock):
// each column of the table (three across) has one of each, so the column at the aisle edge is within his reach
const LA_CL_ID = { vase: 'cl-vase', lantern: 'cl-lantern', planter: 'cl-planter' };
function laCLTableGoods(c, r) { return ['vase', 'lantern', 'planter'][(c + r + 3) % 3]; }
function* laBuildCasaLuz(W, lot) {
      const M = laMaterials();
      const stucco = new THREE.MeshStandardMaterial({ color: 0xf1e7d6, roughness: 0.95 }), terra = laFrMat(W, 'terracotta', 0xb5562e), glazed = laFrTiles(W);
      const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.7 }), iron = laFrMat(W, 'castiron', 0x26262a);
      const H = laM(5.4), HH = laM(7.6), HW = laM(11), GH = laM(3.3);
      const S = laFlagshipShell(W, 'casaLuz', 'Casa Luz', lot, H, stucco, new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0xb5734a, roughness: 0.7 }));
      const { g, Wd, D, inner, roof } = S;
      const front = new THREE.Group();
      const tile = new THREE.MeshStandardMaterial({ color: 0xffffff, map: laTileTexture(), roughness: 0.85 });
      yield;
      // centre bay = A-101's front at real size (11 m): the arched wooden door between slim columns and two arched
      // display windows; the arched painted sign; three barred windows; the gable with three round vents
      const hero = [{ kind: 'win', c: -laM(3.2), w: laM(2.8) }, { kind: 'door', c: 0, w: laM(1.9) }, { kind: 'win', c: laM(3.2), w: laM(2.8) }];
      const wing = [];
      for (let x = HW / 2 + laM(1.0) + laM(1.6); x + laM(1.6) <= Wd / 2 - laM(1.2); x += laM(4.4)) { wing.push({ kind: 'win', c: x, w: laM(3.2) }); wing.push({ kind: 'win', c: -x, w: laM(3.2) }); }
      const bays = hero.concat(wing), spring = laM(2.4);
      laFrontWall(front, Wd, H, bays.map(b => b.kind === 'door' ? { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: 0, y1: laM(2.4) } : { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: laM(0.6), y1: spring, glass: true }), stucco);
      yield;
      // (the tile base stops either side of the door)
      [-1, 1].forEach(sd => { laBox(front, Wd / 2 - laM(1.05), laM(0.6), laM(0.1), glazed, sd * (Wd / 4 + laM(0.525)), laM(0.3), laM(0.05)); laBox(front, Wd / 2 - laM(1.05), laM(0.06), laM(0.16), terra, sd * (Wd / 4 + laM(0.525)), laM(0.63), laM(0.07), { shadow: false }); });
      bays.forEach(b => { if (b.kind === 'win') { laArchHead(front, b.c, spring, b.w / 2, terra, null); laFrFanlight(W, front, b.c, spring, b.w / 2); } });
      yield;
      // wings: tiled roofs sloping back from the front; along the front, the store's departments as a row of stucco
      // fronts with stepped parapets, each capped with a row of real barrel tiles
      const ochre = new THREE.MeshStandardMaterial({ color: 0xe9c99a, roughness: 0.95 }), rose = new THREE.MeshStandardMaterial({ color: 0xebcfc0, roughness: 0.95 });
      const tileRows = [];
      [-1, 1].forEach(sd => {
        const x0 = HW / 2, x1 = Wd / 2, w = x1 - x0, cx = sd * (x0 + x1) / 2;
        const bb = laHwBays(W, front, wing.filter(b => Math.sign(b.c) === sd), HW / 2 + laM(0.3), Wd / 2, sd, {
          from: 4.3, tops: sd < 0 ? [6.2, 6.9, 6.5] : [6.7, 6.1, 7.0], walls: [stucco, ochre, rose], trim: terra,
          names: sd < 0 ? ['LIGHTING', 'POTTERY', 'GARDEN'] : ['TEXTILES & RUGS', 'FURNITURE', 'KITCHEN & DINING'], signBg: '#f6efe2', signFg: '#a8481f', frame: glazed, lamps: iron, awn: null });
        bb.forEach(b => tileRows.push({ a: [b.cx - b.w / 2 - laM(0.1), b.top + laM(0.28)], b: [b.cx + b.w / 2 + laM(0.1), b.top + laM(0.28)], z: laM(0.3) }));
        const run = D - laM(0.3), rise = laM(1.8), p = new THREE.Mesh(new THREE.PlaneGeometry(w, Math.hypot(run, rise)), tile);
        p.material = tile; p.rotation.x = -Math.PI / 2 + Math.atan2(rise, run); p.position.set(cx, H + rise / 2 + laM(0.15), -run / 2); p.castShadow = true; roof.add(p);
      });
      tile.map.repeat.set(Wd / laM(2.2), D / laM(1.6));
      yield;
      // the centre bay, standing a little proud: its wall, the arched door with columns, the sign, the barred windows
      const hz = laM(0.4);
      laBox(front, HW, HH - H + laM(0.3), laM(0.4), stucco, 0, (HH + H - laM(0.3)) / 2, hz - laM(0.2));
      [-1, 1].forEach(sd => laBox(front, laM(0.25), H, laM(0.4), stucco, sd * HW / 2, H / 2, hz - laM(0.2)));
      laArchHead(front, 0, laM(2.4), laM(0.95), terra, null);
      const dr = new THREE.Mesh(new THREE.CircleGeometry(laM(0.95), 24, 0, Math.PI), wood); dr.position.set(0, laM(2.4), laM(0.01)); front.add(dr);
      const doorCtrl = laPolDoor(W, front, 0, 0, -laM(0.18), 0, { w: laM(1.88), h: laM(2.4), double: true, wood: true, woodMat: wood, frameMat: iron, transom: false });
      [-1, 1].forEach(sd => { laCyl(front, laM(0.13), laM(0.13), laM(2.4), stucco, sd * laM(1.25), laM(1.2), laM(0.22), 12); laBox(front, laM(0.34), laM(0.14), laM(0.34), stucco, sd * laM(1.25), laM(2.45), laM(0.22)); });
      yield;
      // the arched painted sign (A-101): a filled band, cream with blue edges, "CASA LUZ" in curved letters; "HOME & DECOR"
      // under it inside the arch; painted tile medallions at its two feet; lamps either side of the door
      const arch = laHwArchSign(W, 'CASA LUZ', laM(3.7), laM(1.75), laM(0.95)); arch.position.set(0, laM(3.72), hz + laM(0.04)); front.add(arch);
      const sub = laFrSign(W, 'HOME & DECOR', laM(2.9), laM(0.42), { bg: '#f6efe2', fg: '#2f4f7f', family: 'Georgia, serif' }); laSignBack(sub); sub.position.set(0, laM(4.08), hz + laM(0.06)); front.add(sub);
      laBox(front, laM(7.5), laM(0.1), laM(0.06), laFrMat(W, 'paint', 0x2f4f7f), 0, laM(3.75), hz + laM(0.04));
      [-1, 1].forEach(sd => {
        const md = new THREE.Mesh(new THREE.CircleGeometry(laM(0.26), 16), laFrMat(W, 'paint', 0x2f6f8f));
        md.position.set(sd * laM(3.25), laM(3.98), hz + laM(0.06)); front.add(md);
        laHwLantern(W, front, sd * laM(1.55), laM(2.0), laM(0.02), iron);
        laFrPool(front, { x: sd * laM(1.5), y: laM(2.05), z: laM(0.03), w: laM(1.5), h: laM(2.6), wall: 0xf1e7d6, power: 0.8 });
      });
      yield;
      // the three barred windows: a warm-lit pane behind a wrought-iron grille (frame, 5 bars, 3 rails, curled tops) that
      // stands 12 cm proud of the wall, so the ironwork reads against the light
      const barGlass = laPolNightMat(W, { color: 0xe3cfa6, emissive: 0xffd28a, on: 1.1, day: 0.45, roughness: 0.6, metalness: 0 });
      const curl = laHwScroll(laM(0.11), 1.3, 0.45);
      [-laM(3.0), 0, laM(3.0)].forEach(x => {
        laBox(front, laM(1.0), laM(1.3), laM(0.05), barGlass, x, laM(6.3), hz + laM(0.01));
        laBox(front, laM(1.2), laM(1.5), laM(0.04), M.dark, x, laM(6.3), hz - laM(0.01), { shadow: false });
        const gz = hz + laM(0.13);
        for (let k = 0; k < 5; k++) laBox(front, laM(0.06), laM(1.5), laM(0.06), iron, x - laM(0.4) + k * laM(0.2), laM(6.3), gz);
        [laM(5.58), laM(6.3), laM(7.02)].forEach(y => laBox(front, laM(1.24), laM(0.07), laM(0.07), iron, x, y, gz));
        [-1, 1].forEach(sd => { laBox(front, laM(0.07), laM(1.5), laM(0.07), iron, x + sd * laM(0.6), laM(6.3), gz); const cm = new THREE.Mesh(curl, iron); cm.position.set(x + sd * laM(0.22), laM(7.16), gz); cm.scale.set(sd, 1, 1); front.add(cm); });
        laBox(front, laM(0.04), laM(0.04), laM(0.14), iron, x, laM(5.58), hz + laM(0.07), { shadow: false });
        laBox(front, laM(1.35), laM(0.22), laM(0.32), terra, x, laM(5.48), hz + laM(0.16));
      });
      yield;
      // the gable with terracotta coping, three round vents, and its roof running back
      const gable = new THREE.Shape(); gable.moveTo(-HW / 2, 0); gable.lineTo(HW / 2, 0); gable.lineTo(0, GH); gable.closePath();
      const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: laM(0.4), bevelEnabled: false }), stucco); gm.position.set(0, HH, hz - laM(0.4)); gm.castShadow = true; front.add(gm);
      const slope = Math.atan2(GH, HW / 2), sl = Math.hypot(HW / 2, GH);
      [-1, 1].forEach(sd => {
        laBox(front, sl + laM(0.7), laM(0.28), laM(0.8), terra, sd * HW / 4, HH + GH / 2 + laM(0.12), hz, { rz: -sd * slope });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(sl + laM(0.4), D * 0.6), tile); p.rotation.order = 'YXZ'; p.rotation.x = -Math.PI / 2; p.rotation.y = 0; p.rotation.z = 0;
        p.geometry.rotateX(-Math.PI / 2); p.rotation.set(0, 0, -sd * slope); p.position.set(sd * HW / 4, HH + GH / 2 + laM(0.05), -D * 0.3 + hz); p.castShadow = true; roof.add(p);
      });
      [-1, 1].forEach(sd => tileRows.push({ a: [sd * (HW / 2 + laM(0.3)), HH + laM(0.18)], b: [0, HH + GH + laM(0.18)], z: hz + laM(0.42), tilt: 0.1 }));
      laHwTileRows(front, tileRows, terra);
      [[0, laM(2.2)], [-laM(0.5), laM(1.45)], [laM(0.5), laM(1.45)]].forEach(([x, y]) => { const v = new THREE.Mesh(new THREE.CircleGeometry(laM(0.22), 16), M.dark); v.position.set(x, HH + y, hz + laM(0.01)); front.add(v); const r = new THREE.Mesh(new THREE.RingGeometry(laM(0.22), laM(0.3), 16), terra); r.position.set(x, HH + y, hz + laM(0.015)); front.add(r); });
      yield;
      // two lamps on the sign's arch throw their light up the gable wall, one over each side of it
      [-1, 1].forEach(sd => { laBox(front, laM(0.22), laM(0.12), laM(0.2), iron, sd * laM(1.5), laM(5.42), hz + laM(0.12), { shadow: false }); laBox(front, laM(0.16), laM(0.02), laM(0.14), laFrGlow(W, { color: 0xfff1d6, emissive: 0xffd08a, on: 1.5, day: 0.05 }), sd * laM(1.5), laM(5.49), hz + laM(0.12), { shadow: false }); laFrPool(front, { kind: 'up', x: sd * laM(1.5), y: laM(7.6), z: hz + laM(0.012), w: laM(3.6), h: laM(4.4), wall: 0xf1e7d6, power: 0.5 }); });
      laFrDoorBulbs(W, front, laM(3.67), hz + laM(0.06), iron);
      laFrSpill(front, 'casaLuz', bays.filter(b => b.kind === 'win'), laM(0.15));
      laFrDone(W, front);
      g.add(front);
      laPolRooftopUnits(S.roof, Wd, D, H + 0.35, { count: 2, waterTank: true });
      yield;
      // Inside: vignettes along the front (behind the arched windows), racks and textile racks in the middle,
      // checkout rear right, rear storage
      const fab = [0xd9c7a7, 0x8a5a3a, 0x3f6e5a, 0xb5562e, 0x6b7a8f].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
      const cross = -laM(10.0), goods = [];
      bays.filter(b => b.kind === 'win').forEach((b, i) => {
        // a little room set: a rug, a sofa or a table with chairs, a lamp
        laBox(inner, laM(2.6), laM(0.02), laM(1.8), fab[i % 5], b.c, laM(0.01), -laM(2.4));
        if (i % 2) { laBox(inner, laM(1.9), laM(0.45), laM(0.8), fab[(i + 1) % 5], b.c, laM(0.25), -laM(2.9)); laBox(inner, laM(1.9), laM(0.5), laM(0.2), fab[(i + 1) % 5], b.c, laM(0.7), -laM(3.25)); }
        else { laTableM(inner, b.c, -laM(2.4), 1.2, 0.8, wood, null, 0.75); [-1, 1].forEach(sd => laBox(inner, laM(0.45), laM(0.9), laM(0.45), wood, b.c + sd * laM(0.9), laM(0.45), -laM(2.4))); }
        laCyl(inner, laM(0.03), laM(0.03), laM(1.5), iron, b.c + laM(1.1), laM(0.75), -laM(1.6), 6); laCyl(inner, laM(0.25), laM(0.15), laM(0.3), fab[0], b.c + laM(1.1), laM(1.55), -laM(1.6), 10);
      });
      [-1, 1].forEach(sd => {
        // the pottery tables (real vases, lanterns and planters on the tops, 0.825 m) and the linen shelves (folded throws)
        for (let k = 0; k < 3; k++) { const x = sd * laM(5.5 + k * 6); laTableM(inner, x, -laM(7.0), 2.2, 1.0, wood, null, 0.8); for (let c = -1; c <= 1; c++) for (let r = -1; r <= 1; r++) { const kind = laCLTableGoods(c, r); goods.push({ kind, id: LA_CL_ID[kind], color: 0xffffff, x: x + c * laM(0.85), y: laM(0.825), z: -laM(7.0) + r * laM(0.3), ry: (c + 2) * (r + 2) * 0.7, rack: 'table' }); } }
        for (let k = 0; k < 3; k++) { const x = sd * laM(5.5 + k * 6); laBox(inner, laM(2.4), laM(1.6), laM(0.5), wood, x, laM(0.8), -laM(13.0)); for (let r = 0; r < 4; r++) { laBox(inner, laM(2.2), laM(0.04), laM(0.5), wood, x, laM(0.3 + r * 0.35), -laM(12.7), { shadow: false }); for (let q = -1; q <= 1; q++) goods.push({ kind: 'throw', id: 'cl-throw', color: 0xffffff, x: x + q * laM(0.7), y: laM(0.32 + r * 0.35), z: -laM(12.7), ry: 0, rack: 'shelf' }); } }
      });
      yield;
      // the rug stack: woven rugs laid flat on a low plinth between the linen shelves
      laBox(inner, laM(1.7), laM(0.45), laM(1.0), wood, laM(8.5), laM(0.225), -laM(12.6));
      for (let r = 0; r < 4; r++) goods.push({ kind: 'rug', id: 'cl-rug', color: 0xffffff, x: laM(8.5), y: laM(0.45 + r * 0.012), z: -laM(12.6), ry: 0, rack: 'plinth' });
      const stock = laGarmentStock(inner, goods);
      laCounterM(inner, laM(9), -laM(16.2), 4.0, 0.9, wood, terra);
      laBox(inner, Wd - laM(1), laM(3.2), laM(0.15), stucco, 0, laM(1.6), -D + laM(4.0));
      const rs = laSignPlane('REAR STORAGE · LOADING', laM(4), laM(0.4), { bg: '#7a4a26', fg: '#f6efe2' }); rs.position.set(-laM(10), laM(2.6), -D + laM(4.1)); inner.add(rs);
      return {
        id: 'casaLuz', name: 'Casa Luz', g, doorCtrl, stock, door: { x: 0, z: laM(0.5) }, entryIn: { x: 0, z: -laM(2.4) },
        counter: { x: laM(9), z: -laM(15.0), faceY: Math.PI, via: [{ x: 0, z: cross }, { x: laM(9), z: cross }] },
        browse: [
          { x: -laM(3.3), z: -laM(7.0), faceY: -Math.PI / 2, via: [{ x: 0, z: -laM(7.0) }], reach: { x: -laM(4.4), y: laM(0.95), z: -laM(7.0) }, items: ['cl-vase', 'cl-lantern', 'cl-planter'] },
          laAisleSpot(laM(5.5), -laM(11.6), Math.PI, { x: laM(5.5), y: laM(0.9), z: -laM(12.6) }, ['cl-throw'], cross),
          laAisleSpot(laM(8.5), -laM(11.4), Math.PI, { x: laM(8.5), y: laM(0.5), z: -laM(12.3) }, ['cl-rug'], cross)
        ],
        catalog: [
          { id: 'cl-vase', name: 'Hand-painted tile vase', price: 38, kind: 'decor', model: 'Ceramic vase' },
          { id: 'cl-lantern', name: 'Wrought-iron lantern', price: 42, kind: 'decor', model: 'Lantern' },
          { id: 'cl-planter', name: 'Terracotta planter', price: 22, kind: 'decor', model: 'Terracotta pot' },
          { id: 'cl-throw', name: 'Hand-loomed throw blanket', price: 55, kind: 'decor', model: 'Blanket' },
          { id: 'cl-rug', name: 'Woven wool rug', price: 95, kind: 'decor', model: 'Rug' }
        ]
      };
    }

// --- Star Lane Souvenirs -----------------------------------------------------------------------------------------
// A-101: high-energy Hollywood deco: stepped coloured fins above the parapet with a big neon star, the neon marquee
// "STAR LANE" between stars on a blue panel, a white marquee board "SOUVENIRS" with bulbs, starry side panels and navy
// pilasters studded with white stars, a wide open entry with folding glass doors, T-shirts and souvenirs inside.
// A-102: glass memorabilia cases at the front, souvenir aisles, T-shirt walls, spinner racks, a 3-lane checkout,
// stock and staff rooms at the back.
function laStarShape(ro, ri) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? ri : ro, a = Math.PI / 2 + i * Math.PI / 5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; }
// Star Lane's souvenir shelves (js/lahollywood.js laGarmentStock): the left run holds the globes, magnets and mugs,
// the right the clapperboards and postcards, mixed along each shelf so each is within reach of the browse spot
const LA_SL_ID = { globe: 'sl-globe', magnet: 'sl-magnet', mug: 'sl-mug', clapper: 'sl-clapper', postcards: 'sl-postcards' };
const LA_SL_TEE = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xffffff, 0x111827, 0xf472b6];
function laSLShelfGoods(sd, r, q) { return sd < 0 ? ['globe', 'magnet', 'mug'][(q + r) % 3] : ['clapper', 'postcards'][(q + r) % 2]; }
function* laBuildStarLane(W, lot) {
      const M = laMaterials();
      const navy = new THREE.MeshStandardMaterial({ color: 0x23306b, roughness: 0.6 }), lilac = new THREE.MeshStandardMaterial({ color: 0xc9c3e6, roughness: 0.7 }), white = M.white;
      const starW = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.4 }), starG = new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0xf5a524, emissiveIntensity: 0.35, roughness: 0.4 });
      const H = laM(6.0), FH = laM(6.6), HH = laM(10.2), HW = laM(13);
      const S = laFlagshipShell(W, 'starLane', 'Star Lane Souvenirs', lot, H, navy, new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.5 }));
      const { g, Wd, D, inner } = S;
      const front = new THREE.Group();
      const star = sz => new THREE.ExtrudeGeometry(laStarShape(sz, sz * 0.42), { depth: laM(0.05), bevelEnabled: false });
      yield;
      // centre bay = A-101's front at real size: wide open entry (folding glass doors) between glazed display bays,
      // under the marquee; wings either side with glazed bays between star-studded navy pilasters
      const hero = [{ kind: 'win', c: -laM(4.6), w: laM(2.6) }, { kind: 'door', c: 0, w: laM(5.6) }, { kind: 'win', c: laM(4.6), w: laM(2.6) }];
      const wing = [];
      for (let x = HW / 2 + laM(0.9) + laM(2.2); x + laM(2.2) <= Wd / 2 - laM(1.0); x += laM(5.3)) { wing.push({ kind: 'win', c: x, w: laM(4.4) }); wing.push({ kind: 'win', c: -x, w: laM(4.4) }); }
      const bays = hero.concat(wing);
      laFrontWall(front, Wd, FH, bays.map(b => b.kind === 'door' ? { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: 0, y1: laM(3.2) } : { x0: b.c - b.w / 2, x1: b.c + b.w / 2, y0: laM(0.5), y1: laM(3.4), glass: true }), lilac);
      const pil = x => { laBox(front, laM(0.9), FH - laM(0.4), laM(0.25), navy, x, (FH - laM(0.4)) / 2, laM(0.1)); for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(star(laM(0.14)), starW); m.position.set(x, laM(0.5 + k * 0.82), laM(0.24)); front.add(m); } };
      [-1, 1].forEach(sd => { pil(sd * (HW / 2 + laM(0.45))); pil(sd * laM(3.25)); });
      yield;
      // real sliding glass double doors at the entry
      const doorCtrl = laPolDoor(W, front, 0, 0, -laM(0.2), 0, { w: laM(5.4), h: laM(3.15), double: true, slide: true, frameMat: navy, glassMat: M.glass, transom: false });
      yield;
      // wings: the store's departments as pastel deco fronts between the star-studded pilasters, each its own height and sign
      laBox(front, Wd + laM(0.2), laM(0.45), laM(0.4), navy, 0, FH, 0);
      const pink = new THREE.MeshStandardMaterial({ color: 0xf4c6dc, roughness: 0.7 }), mint = new THREE.MeshStandardMaterial({ color: 0xbfe8d6, roughness: 0.7 });
      yield;
      // (the star-studded pilasters stand between the storefronts, never through one)
      [-1, 1].forEach(sd => laHwBays(W, front, wing.filter(b => Math.sign(b.c) === sd), HW / 2 + laM(0.9), Wd / 2, sd, {
        from: 3.75, tops: sd < 0 ? [7.6, 8.3, 7.9] : [8.1, 7.5, 8.4], walls: [pink, mint, lilac], trim: navy, noPil: true,
        names: sd < 0 ? ['T-SHIRTS', 'POSTERS & PRINTS', 'STAR MAPS'] : ['MUGS & MAGNETS', 'HATS & CAPS', 'GIFTS'], signBg: '#23306b', signFg: '#f9a8d4', lit: 'letters', family: 'Arial Black, Arial, sans-serif', awn: null })
        .forEach(b => { if (b.hi < Wd / 2 - laM(0.5)) pil(sd * b.hi); }));
      // the centre bay above the entry: starry side panels, the marquee and the fins with the big star
      const hz = laM(0.35);
      laBox(front, HW, HH - FH + laM(0.4), laM(0.3), lilac, 0, (HH + FH - laM(0.4)) / 2, hz - laM(0.15));
      for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, x = sd * (laM(4.6) + ((i * 0.37) % 1) * laM(1.6)), y = laM(6.9 + ((i * 53) % 9) * 0.36); const m = new THREE.Mesh(star(laM(0.2 + (i % 3) * 0.07)), i % 2 ? starG : starW); m.position.set(x, y, hz + laM(0.02)); front.add(m); }
      yield;
      // marquee: "★ STAR LANE ★" in pink neon on a blue panel with a neon border and rounded ends, over the white
      // "SOUVENIRS" board edged with bulbs
      const panel = new THREE.MeshStandardMaterial({ color: 0x24318f, roughness: 0.5 });
      const neonPink = laFrGlow(W, { color: 0xf78cc4, emissive: 0xff3d9a, on: 1.7, day: 0.45 });
      laBox(front, laM(9.6), laM(1.9), laM(0.6), panel, 0, laM(6.45), hz + laM(0.4));
      yield;
      // the marquee's ends curl into deco scrolls (A-101), and a pink neon tube runs round the whole outline
      const vol = laHwScroll(laM(0.72), 1.25, 0.5);
      [-1, 1].forEach(sd => { laCyl(front, laM(0.95), laM(0.95), laM(0.6), panel, sd * laM(4.8), laM(6.45), hz + laM(0.4), 20, { rx: Math.PI / 2 }); const m = new THREE.Mesh(vol, neonPink); m.scale.set(-sd, 1, 1); m.position.set(sd * laM(4.9), laM(6.45), hz + laM(0.7)); front.add(m); });
      const ol = [], rw = laM(5.8), rh = laM(1.0);
      for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); ol.push(new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), 0.35) * rw, laM(6.45) + Math.sign(sn) * Math.pow(Math.abs(sn), 0.35) * rh, hz + laM(0.74))); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ol, true), 96, laM(0.045), 6, true), null);
      laFrNeonWords(front, '*STAR LANE*', 0, laM(6.45), hz + laM(0.7), laM(0.75), laFrMat(W, 'paint', 0xd6317f), neonPink, { stroke: laM(0.16), deep: laM(0.08), tube: laM(0.022), gap: 0.3, halo: { front, color: 0xff4aa8, wall: 0x5a62d0, power: 0.8 } });
      laFrPool(front, { x: 0, y: laM(8.6), z: hz + laM(0.135), w: laM(10.4), h: laM(6.4), color: 0xffb65a, wall: 0xd9cbe8, power: 0.55 });
      tube.material = neonPink; front.add(tube);
      laBox(front, laM(11.0), laM(1.6), laM(0.5), white, 0, laM(4.4), hz + laM(0.45));
      const sv = laFrSign(W, 'SOUVENIRS', laM(10.2), laM(1.4), { bg: '#ffffff', fg: '#e11d48', on: 0.85, family: 'Arial Black, Arial, sans-serif' }); sv.position.set(0, laM(4.4), hz + laM(0.71)); front.add(sv);
      const bulb = laPolNightMat(W, { color: 0xfff7d6, emissive: 0xffc860, on: 1.6, day: 0.35 });
      for (let x = -laM(5.3); x <= laM(5.3); x += laM(0.4)) [laM(3.65), laM(5.15)].forEach(y => laBox(front, laM(0.09), laM(0.09), laM(0.09), bulb, x, y, hz + laM(0.72), { shadow: false }));
      [-1, 1].forEach(sd => { for (let y = laM(3.75); y <= laM(5.1); y += laM(0.4)) laBox(front, laM(0.09), laM(0.09), laM(0.09), bulb, sd * laM(5.45), y, hz + laM(0.72), { shadow: false }); });
      yield;
      // the stepped deco fins (pastel) rising behind the marquee, and the big neon star in front of them
      // nine stepped fins as drawn (A-101: blue, pink, yellow, green either side of the tall lilac one), the centre fin about
      // 4.7 m above the marquee and each step 0.45 m lower, a neon edge on each
      const finCols = [0x93c5fd, 0xf9a8d4, 0xfde68a, 0x9fe3c1, 0xc4b5fd, 0x9fe3c1, 0xfde68a, 0xf9a8d4, 0x93c5fd], finY = laM(7.45);
      const finMats = finCols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
      [-4, -3, -2, -1, 0, 1, 2, 3, 4].forEach(k => { const h = laM(4.7 - Math.abs(k) * 0.45); laBox(front, laM(0.95), h, laM(0.45), finMats[k + 4], k * laM(1.0), finY + h / 2, hz - laM(0.1)); laBox(front, laM(0.07), h, laM(0.06), neonPink, k * laM(1.0) - laM(0.44), finY + h / 2, hz + laM(0.14), { shadow: false }); });
      const bigStarMat = laPolNightMat(W, { color: 0xffd34d, emissive: 0xffa80f, on: 1.3, day: 0.4 });
      const bigStar = new THREE.Mesh(new THREE.ExtrudeGeometry(laStarShape(laM(1.55), laM(0.66)), { depth: laM(0.25), bevelEnabled: false }), bigStarMat);
      bigStar.position.set(0, laM(8.9), hz + laM(0.55)); front.add(bigStar);
      const inStar = new THREE.Mesh(new THREE.ExtrudeGeometry(laStarShape(laM(0.95), laM(0.4)), { depth: laM(0.05), bevelEnabled: false }), neonPink); inStar.position.set(0, laM(8.9), hz + laM(0.82)); front.add(inStar);
      laFrDoorBulbs(W, front, laM(3.3), laM(0.05), navy);
      laFrSpill(front, 'starLane', bays, laM(0.15));
      laFrDone(W, front);
      g.add(front);
      laPolRooftopUnits(S.roof, Wd, D, H + 0.35, { count: 2, hatch: true });
      yield;
      // Inside: memorabilia cases at the front, souvenir aisles (gondolas) either side, T-shirt walls at both ends,
      // a 3-lane checkout at the back of the centre aisle, stock and staff rooms behind
      const cross = -laM(4.6), rear = -laM(14.5), goods = [];
      [-1, 1].forEach(sd => {
        laBox(inner, laM(2.2), laM(1.0), laM(0.8), white, sd * laM(5.5), laM(0.5), -laM(2.4)); laBox(inner, laM(2.2), laM(0.6), laM(0.8), M.glass, sd * laM(5.5), laM(1.3), -laM(2.4), { shadow: false });
        // gondolas: rows running front-to-back
        // (the face of the first gondola, on the centre aisle, has shelves of the real souvenirs; the rest boxed stock)
        for (let k = 0; k < 5; k++) { const x = sd * laM(5.2 + k * 3.6); laBox(inner, laM(0.9), laM(1.6), laM(7.0), white, x, laM(0.8), -laM(9.6));
          [-1, 1].forEach(f => { if (k === 0 && f === -sd) { const fx = x - sd * laM(0.6); for (let r = 0; r < 3; r++) { const y = laM(0.45 + r * 0.4); laBox(inner, laM(0.3), laM(0.03), laM(7.0), white, fx, y - laM(0.015), -laM(9.6), { shadow: false });
              for (let q = 0; q < 16; q++) { const kind = laSLShelfGoods(sd, r, q); goods.push({ kind, id: LA_SL_ID[kind], color: 0xffffff, x: fx, y, z: -laM(6.4) - q * laM(0.42), ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, rack: 'shelf' }); } } }
            else laProducts(inner, x + f * laM(0.5), -laM(6.4), x + f * laM(0.5), -laM(12.8), laM(0.5), 3, [0xfacc15, 0xef4444, 0x3b82f6, 0x22c55e, 0xf472b6, 0xffffff], [laM(0.16), laM(0.2), laM(0.16)], laM(0.24)); }); }
        // the T-shirt wall on the end wall
        const wx = sd * (Wd / 2 - laM(0.4));
        laBox(inner, laM(0.15), laM(3.2), D - laM(6), lilac, wx, laM(1.6), -D / 2 - laM(1));
        // the Star Lane tees hang flat on the wall from hooks, three rows
        for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) goods.push({ kind: 'tee', id: 'sl-tee', color: LA_SL_TEE[(r * 3 + k) % 7], x: wx - sd * laM(0.12), y: laM(1.1 + r * 0.85), z: -laM(3.5) - k * laM(1.05), ry: Math.PI / 2, rack: 'wall' });
      });
      const stock = laGarmentStock(inner, goods);
      for (let k = -1; k <= 1; k++) laCounterM(inner, k * laM(3.0), rear, 2.2, 0.8, white, navy);
      laBox(inner, Wd - laM(1), laM(3.2), laM(0.15), navy, 0, laM(1.6), -D + laM(4.0));
      const sr = laSignPlane('STOCK · STAFF', laM(3), laM(0.4), { bg: '#23306b', fg: '#ffffff' }); sr.position.set(laM(12), laM(2.6), -D + laM(4.1)); inner.add(sr);
      return {
        id: 'starLane', name: 'Star Lane Souvenirs', g, doorCtrl, stock, door: { x: 0, z: laM(0.5) }, entryIn: { x: 0, z: -laM(2.4) },
        counter: { x: 0, z: rear + laM(1.2), faceY: Math.PI },
        browse: [
          { x: -laM(3.4), z: -laM(8.0), faceY: -Math.PI / 2, via: [{ x: 0, z: cross }, { x: -laM(3.4), z: cross }], reach: { x: -laM(4.6), y: laM(1.2), z: -laM(8.0) }, items: ['sl-globe', 'sl-magnet', 'sl-mug'] },
          { x: laM(3.4), z: -laM(9.0), faceY: Math.PI / 2, via: [{ x: 0, z: cross }, { x: laM(3.4), z: cross }], reach: { x: laM(4.6), y: laM(1.2), z: -laM(9.0) }, items: ['sl-clapper', 'sl-postcards'] },
          { x: Wd / 2 - laM(1.6), z: -laM(5.6), faceY: Math.PI / 2, via: [{ x: 0, z: cross }, { x: Wd / 2 - laM(1.6), z: cross }], reach: { x: Wd / 2 - laM(0.5), y: laM(1.1), z: -laM(5.6) }, items: ['sl-tee'] }
        ],
        catalog: [
          { id: 'sl-globe', name: 'LA snow globe', price: 14, kind: 'decor', model: 'Snow globe' },
          { id: 'sl-magnet', name: 'Walk of Fame star magnet', price: 6, kind: 'thing', model: 'Fridge magnet' },
          { id: 'sl-mug', name: 'Palm tree mug', price: 12, kind: 'thing', model: 'Mug' },
          { id: 'sl-clapper', name: 'Mini clapperboard', price: 18, kind: 'toy', model: 'Clapperboard' },
          { id: 'sl-postcards', name: 'Set of LA postcards', price: 8, kind: 'thing', model: 'Postcards' },
          { id: 'sl-tee', name: 'Star Lane T-shirt', price: 22, kind: 'thing', category: 'clothing', model: 'T-shirt' }
        ]
      };
    }

// The Walk of Fame promenade in front of the shops: a row of planters, benches with bins, bike racks and a
// wayfinding sign about 6 m out from each front, all at real size; nothing within 7 m of a shop's door line, so the
// walk to every door (and the view of every centre bay) stays clear
function laHollywoodPromenade(W) {
      const M = laMaterials(), g = new THREE.Group(); g.name = 'la-promenade';
      const conc = new THREE.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 0.9 }), wood = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.8 });
      const metal = new THREE.MeshStandardMaterial({ color: 0x2f3b36, roughness: 0.55, metalness: 0.5 }), leaf = new THREE.MeshStandardMaterial({ color: 0x55703a, roughness: 0.9, flatShading: true });
      const y0 = LA_CURB;
      const planter = (x, z) => { laBox(g, laM(2.4), laM(0.7), laM(1.0), conc, x, y0 + laM(0.35), z); laBox(g, laM(2.2), laM(0.05), laM(0.8), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 }), x, y0 + laM(0.68), z, { shadow: false }); [-0.7, 0, 0.7].forEach((dx, k) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(laM(0.42 + (k % 2) * 0.1), 1), leaf); b.position.set(x + laM(dx), y0 + laM(0.95), z); b.scale.y = 0.8; b.castShadow = true; g.add(b); }); };
      const bench = (x, z, ry) => { const b = new THREE.Group(); b.position.set(x, y0, z); b.rotation.y = ry; for (let k = 0; k < 4; k++) laBox(b, laM(1.8), laM(0.04), laM(0.1), wood, 0, laM(0.45), -laM(0.18) + k * laM(0.12)); for (let k = 0; k < 3; k++) laBox(b, laM(1.8), laM(0.1), laM(0.03), wood, 0, laM(0.62 + k * 0.13), -laM(0.25), { rx: -0.15 }); [-0.75, 0.75].forEach(dx => { laBox(b, laM(0.06), laM(0.45), laM(0.45), metal, laM(dx), laM(0.22), 0); laBox(b, laM(0.06), laM(0.5), laM(0.05), metal, laM(dx), laM(0.7), -laM(0.25)); }); g.add(b); };
      const bin = (x, z) => { laCyl(g, laM(0.28), laM(0.25), laM(0.95), metal, x, y0 + laM(0.48), z, 12); laCyl(g, laM(0.3), laM(0.3), laM(0.06), metal, x, y0 + laM(0.98), z, 12); };
      const rack = (x, z) => { for (let k = 0; k < 5; k++) { const h = new THREE.Mesh(new THREE.TorusGeometry(laM(0.38), laM(0.025), 6, 12, Math.PI), metal); h.position.set(x + k * laM(0.8), y0 + laM(0.42), z); g.add(h); [-1, 1].forEach(sd => laCyl(g, laM(0.025), laM(0.025), laM(0.42), metal, x + k * laM(0.8) + sd * laM(0.38), y0 + laM(0.21), z, 6)); } };
      const sign = (x, z) => { laCyl(g, laM(0.05), laM(0.05), laM(2.6), metal, x, y0 + laM(1.3), z, 8); const pl = laSignPlane('WALK OF FAME  ·  HOLLYWOOD BLVD', laM(1.6), laM(0.45), { bg: '#1e293b', fg: '#fde68a' }); pl.position.set(x, y0 + laM(2.35), z + laM(0.06)); g.add(pl); laBox(g, laM(1.7), laM(0.55), laM(0.05), metal, x, y0 + laM(2.35), z); };
      const globeMat = laPolNightMat(W, { color: 0xfff8e6, emissive: 0xffe2a3, on: 2.2, day: 0.1 });
      const globeLamp = (x, z) => { laCyl(g, laM(0.06), laM(0.1), laM(3.4), metal, x, y0 + laM(1.7), z, 8); const gl = new THREE.Mesh(new THREE.SphereGeometry(laM(0.22), 10, 8), globeMat); gl.position.set(x, y0 + laM(3.55), z); g.add(gl); };
      ['sunsetThreads', 'brightByte', 'casaLuz', 'starLane'].forEach((key, li) => {
        const lot = laLot(key); if (!lot) return;
        const z = lot.z1 + laM(6.5), xs = [];
        for (let x = lot.x0 + laM(3); x <= lot.x1 - laM(3); x += laM(6.5)) if (Math.abs(x - lot.cx) > laM(7)) xs.push(x);
        xs.forEach((x, k) => { if (k % 3 === 1) { bench(x, z, 0); bin(x + laM(1.4), z + laM(0.2)); } else planter(x, z); if (k % 2 === 0) globeLamp(x + laM(2.6), z - laM(0.8)); });
        rack(lot.x1 - laM(9), lot.z1 + laM(2.2));
        if (li % 2 === 0) sign(lot.cx + laM(8.5), z + laM(1.6));
      });
      laMergeStatic(g);
      W.group.add(g);
    }

// Build all four on their lots, register them as shops and as places on the walking network
LA_BUILDERS.push(function* laHollywoodShops(W) {
      W.done = W.done || {};
      W.shops = W.shops || {};
      for (const [key, fn] of [['sunsetThreads', laBuildSunsetThreads], ['brightByte', laBuildBrightByte], ['casaLuz', laBuildCasaLuz], ['starLane', laBuildStarLane]]) {
        const lot = laLot(key);
        try {
          const shop = yield* fn(W, lot);
          yield;
          yield* laMergeStaticSteps(shop.g);   // (joined in steps of its own: the whole shop in one was the longest piece of the build)
          W.done[key] = true;
          W.shops[shop.id] = shop;
          const door = laShopToLocal(shop, shop.door.x, shop.door.z + 2.2);
          laPlace(W, shop.id, shop.name, { x: door.x, z: door.z, y: LA_CURB });
          laShopActivity(shop.id, 1.2);
        } catch (e) { console.warn('LA shop', key, e); }
        yield;
      }
      try { laHollywoodPromenade(W); } catch (e) { console.warn('LA promenade', e); }
    });
