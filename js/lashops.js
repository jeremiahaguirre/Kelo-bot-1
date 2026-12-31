// Kelo-bot-1 — js/lashops.js
// Shopping in LA: the shops' shared building kit, and how Kelo-1 buys something. Shops sell EXTRAS
// only (looks, gadgets, decor, souvenirs, beach gear, treats, vehicles): his workshop and farm supplies
// still come only from the owner, through the Post Office.
//
// A shop (W.shops[id]) = { id, name, place, frame (its group: front centre on the street side, +z out
// of the door, x across), entryIn (just inside the door, shop-local), counter { x, z, faceY },
// browse: [{ x, z, faceY, reach: { x, y, z }, items: [catalog ids] }], catalog: [...] }
// A catalog item = { id, name, price, kind: 'wear'|'thing'|'toy'|'decor'|'food'|'vehicle'|'rental', wear?, ... }
//
// Buying: he walks in, looks at a display or two (reaching out to it), picks something he can afford
// and hasn't got, carries it to the counter, pays from his balance (walletSpend), and walks out with it
// in his hands. It goes in his bag (state.la.bag) and comes home with him on the train (laUnpackBag,
// js/latrip.js), where it is put with his other things (laDeliverPurchase).

// --- The building kit ---------------------------------------------------------------------------------
// A shop shell: floor, side and back walls, a roof (hidden while he is inside), the front left to the
// shop's own facade code. Frame: origin at the middle of the front wall on the ground, the shop runs
// back to z = -D, x from -Wd/2 to Wd/2.
// What a plain outside wall really carries, so no side or back is a blank sheet: control joints about every 6 m, a
// rainwater pipe with its hopper and brackets, a louvred vent; and where the staff go in (service) a steel door 0.915 x
// 2.135 m in its frame with a lamp over it, the meter box and its conduit. o: { x, z the wall's middle at its outside face,
// ry the way it faces (0 is +z), len, h, y its foot, service }. Nothing stands out more than 0.2 units (12 cm), so it fits the gap
// between neighbours, and it is joined into the building's own mesh (the shared materials, and no shadows: next to no draw calls of its own)
function laWallDetail(W, parent, o) {
      const M = laMaterials(), U = LA_U, g = new THREE.Group(), H = o.h, L = o.len, y = o.y || 0;
      g.position.set(o.x, y, o.z); g.rotation.y = o.ry || 0; parent.add(g);
      const at = f => (f - 0.5) * L, n = Math.max(1, Math.round(L / (6 * U)));
      for (let k = 1; k < n; k++) laBox(g, 0.04, H - 0.6, 0.02, M.concreteDark, at(k / n), H / 2 + 0.25, 0.006, { shadow: false });
      if (H > 3 * U) laBox(g, L - 0.5, 0.04, 0.02, M.concreteDark, 0, 2.7 * U, 0.006, { shadow: false });
      const pipes = L > 24 * U ? [0.08, 0.92] : [0.92];
      pipes.forEach(f => {
        const x = at(f);
        laCyl(g, 0.05 * U, 0.05 * U, H - 0.75, M.steel, x, (H - 0.75) / 2 + 0.1, 0.1, 8, { shadow: false });
        laBox(g, 0.24 * U, 0.22 * U, 0.18, M.steel, x, H - 0.6, 0.1, { shadow: false });
        for (let b = 0.8 * U; b < H - 1; b += 1.8 * U) laBox(g, 0.15 * U, 0.04 * U, 0.1, M.steel, x, b, 0.06, { shadow: false });
      });
      const vent = (x, vy) => {
        laBox(g, 0.9 * U, 0.6 * U, 0.05, M.steel, x, vy, 0.03, { shadow: false }); laBox(g, 0.8 * U, 0.5 * U, 0.02, M.steel, x, vy, 0.056, { shadow: false });
        for (let k = 0; k < 5; k++) laBox(g, 0.8 * U, 0.05 * U, 0.03, M.steel, x, vy + (k - 2) * 0.1 * U, 0.075, { rx: 0.6, shadow: false });
      };
      vent(at(0.3), Math.min(H - 1.6, 3.2 * U)); if (L > 24 * U) vent(at(0.7), Math.min(H - 1.6, 3.2 * U));
      if (!o.service) return g;
      const dx = at(0.42), dw = 0.915 * U, dh = 2.135 * U, sill = LA_CURB;
      laBox(g, dw + 0.1 * U, dh + 0.05 * U, 0.06, M.steel, dx, sill + (dh + 0.05 * U) / 2, 0.03, { shadow: false });
      let leaf = W.backDoorMat;
      if (!leaf) { leaf = W.backDoorMat = new THREE.MeshStandardMaterial({ color: 0x6b747c, roughness: 0.55, metalness: 0.15 }); if (typeof finishMaterial === 'function') finishMaterial(leaf, 'painted'); }
      laBox(g, dw, dh, 0.04, leaf, dx, sill + dh / 2, 0.065, { shadow: false });
      laBox(g, 0.13 * U, 0.03 * U, 0.06, M.steel, dx + dw * 0.38, sill + 1.0 * U, 0.12, { shadow: false });
      laBox(g, dw + 0.4 * U, sill, 0.2, M.concreteDark, dx, sill / 2, 0.1, { shadow: false });
      const lamp = W.wallPackMat || (W.wallPackMat = laPolNightMat(W, { color: 0xfff3da, emissive: 0xffd9a0, on: 1.8, day: 0.05 }));
      laBox(g, 0.3 * U, 0.2 * U, 0.16, M.steel, dx, sill + 2.45 * U, 0.08, { shadow: false }); laBox(g, 0.24 * U, 0.05 * U, 0.12, lamp, dx, sill + 2.33 * U, 0.09, { shadow: false });
      const mx = dx + 1.6 * U;
      laBox(g, 0.5 * U, 0.7 * U, 0.18, M.steel, mx, 1.3 * U, 0.09, { shadow: false }); laCyl(g, 0.025 * U, 0.025 * U, H - 1.65 * U - 0.4, M.steel, mx, 1.65 * U + (H - 1.65 * U - 0.4) / 2, 0.06, 6, { shadow: false });
      return g;
    }

// What the shops, offices and stages stand on (js/floors.js). Boards run from the door inwards.
const LA_SHOP_FLOORS = {
  sunsetThreads: ['wideoak', { color: 0xa98560, turn: 90 }], brightByte: ['porcelain', { size: [0.8, 0.8], color: 0xc9ccce }], casaLuz: ['ceramic', { size: [0.33, 0.33], color: 0xa9603c, contrast: 0.6, tint: 0.12, rough: 0.5 }], starLane: ['terrazzo', {}],
  arcade: ['carpettile', { color: 0x2b2550 }], pacificSurf: ['wideoak', { color: 0xb08d66, turn: 90 }], iceCream: ['ceramic', { color: 0xf0ece4, check: 0xd58a9b }], beachGear: ['oakfloor', { color: 0x9c8567, turn: 90 }], bikeRental: ['shopfloor', { color: 0xa9aaa6 }],
  casting: ['carpettile', { color: 0x59616b }], costume: ['vinyl', { color: 0xc4bfb3 }], grip: ['shopfloor', {}], stage: ['shopfloor', { color: 0x5b5a5c, stains: 0.3 }], stage2: ['shopfloor', { color: 0x5b5a5c, stains: 0.3 }], officeTower: ['marble', { size: [1.2, 0.6], bond: 0.5 }]
};
function laShopShell(W, opts) {
      const M = laMaterials(), g = new THREE.Group();
      const { Wd, D, H = 6.4, wall = M.stucco, x, z, ry = 0, name } = opts;
      const [fk, fo] = LA_SHOP_FLOORS[opts.id] || ['shopfloor', {}], floor = laFloor(fk, { ...fo, turn: (fo.turn || 0) + Math.round(ry * 180 / Math.PI) }, x - Math.cos(ry) * Wd / 2, z + Math.sin(ry) * Wd / 2);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.name = 'la-shop-' + (opts.id || name);
      const F = LA_CURB + 0.05;
      laBox(g, Wd, F, D, floor, 0, F / 2, -D / 2, { shadow: false });
      const inMat = opts.inner || M.white, plain = opts.plain || wall;   // plain: the side and back walls outside
      if (opts.inner) inMat.userData.lookWeather = 'none (indoors)';   // (no rain streaks and splashed dirt on a room's own walls)
      // side and back walls (outside colour outside, a lighter lining in) + architectural base plinth & corner pilasters
      const trimMat = opts.trim || M.concreteDark;
      [-1, 1].forEach(sd => {
        laBox(g, 0.3, H, D, plain, sd * (Wd / 2 - 0.15), H / 2, -D / 2);
        laWallDetail(W, g, { x: sd * Wd / 2, z: -D / 2, ry: sd * Math.PI / 2, len: D, h: H });
        laBox(g, 0.08, 0.55, D + 0.06, trimMat, sd * (Wd / 2 + 0.01), 0.275, -D / 2, { shadow: false });
        laBox(g, 0.02, H - 0.4, D - 0.4, inMat, sd * (Wd / 2 - 0.31), H / 2, -D / 2, { shadow: false });
      });
      laBox(g, Wd, H, 0.3, plain, 0, H / 2, -D + 0.15);
      laWallDetail(W, g, { x: 0, z: -D, ry: Math.PI, len: Wd, h: H, service: true });
      laBox(g, Wd + 0.06, 0.55, 0.08, trimMat, 0, 0.275, -D - 0.01, { shadow: false });
      laBox(g, Wd - 0.6, H - 0.4, 0.02, inMat, 0, H / 2, -D + 0.31, { shadow: false });
      [[-1, 0], [1, 0], [-1, -D], [1, -D]].forEach(([sx, sz]) => {
        laBox(g, 0.42, H, 0.42, trimMat, sx * (Wd / 2 - 0.14), H / 2, sz + (sz === 0 ? -0.14 : 0.14), { shadow: false });
      });
      // the ceiling and the roof above it
      const roof = new THREE.Group();
      roof.userData.laKeep = true;
      roof.userData.laRoof = true;
      laBox(roof, Wd + 0.4, 0.35, D + 0.4, opts.roof || M.roof, 0, H + 0.18, -D / 2);
      laBox(roof, Wd + 0.56, 0.14, D + 0.56, opts.coping || M.concreteDark, 0, H + 0.38, -D / 2, { shadow: false });
      laBox(roof, Wd - 0.6, 0.05, D - 0.6, opts.ceiling || M.white, 0, H - 0.05, -D / 2, { shadow: false });
      g.add(roof);
      // light panels in the ceiling (glow all the time: shops are lit)
      const lit = laShopLampMat();
      for (let lx = -Wd / 2 + 3; lx < Wd / 2 - 2; lx += 4.5) for (let lz = -2.5; lz > -D + 2; lz -= 4.5) laBox(roof, 1.4, 0.06, 1.4, lit, lx, H - 0.1, lz, { shadow: false });
      // walkable floor proxy
      const fp = new THREE.Mesh(new THREE.BoxGeometry(Wd - 0.6, 0.1, D - 0.6), laMaterials().proxy);
      fp.position.set(0, F - 0.05, -D / 2);
      fp.userData.laKeep = true;
      g.add(fp);
      W.group.add(g);
      W.roofs = W.roofs || [];
      W.roofs.push({ roof, group: g, Wd, D, frontExtra: opts.frontExtra || null, shellH: H, lining: [floor, inMat].map(laCanonMaterial) });   // (lining: what the room itself is lined with, js/lafronts.js laFrRooms)
      return { g, roof, F, H, Wd, D };
    }
let laShopLamp = null;
function laShopLampMat() {
      return laShopLamp || (laShopLamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 1.3 }));
    }

// Shop-local to LA-local
function laShopToLocal(shop, x, z) {
      const g = shop.g || shop.frame, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
      return { x: g.position.x + x * c + z * s, z: g.position.z - x * s + z * c };
    }
function laShopYaw(shop, faceY) { return (shop.g || shop.frame).rotation.y + faceY; }

// A sign plane on a canvas (text, colours, font)
function laSignPlane(text, w, h, opts = {}) {
      const px = Math.max(256, Math.min(1024, Math.round(512 * w / Math.max(h, 0.1) / 4) * 4));
      const L = String(text).split('\n'), H = Math.round(px * h / w), size = L.length > 1 ? Math.min(H * 0.55 / L.length, (px - 60) / (Math.max(...L.map(q => q.length)) * 0.78)) : px * h / w * 0.6;
      const tex = laSignTexture(text, { bg: opts.bg === undefined ? '#111827' : opts.bg, fg: opts.fg || '#ffffff', w: px, h: Math.round(px * h / w), font: opts.font || `bold ${Math.round(size)}px ${opts.family || 'Inter, Arial, sans-serif'}` });
      const mat = opts.glow ? new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow, transparent: opts.bg === null, roughness: 0.4 })
        : new THREE.MeshStandardMaterial({ map: tex, transparent: opts.bg === null, roughness: 0.6 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.userData.laKeep = true;
      return m;
    }

// Shelves of realistic product displays (instanced body + accent/cap/label): along a run from (x0,z0) to (x1,z1)
function laProducts(parent, x0, z0, x1, z1, y0, rows, colors, size = [0.3, 0.36, 0.22], step = 0.42) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(len / step));
      const [sw, sh, sd] = size;
      const geo = new THREE.BoxGeometry(sw, sh, sd);
      const topGeo = new THREE.BoxGeometry(sw * 0.78, Math.max(0.04, sh * 0.16), sd * 0.78);
      const faceGeo = new THREE.BoxGeometry(sw * 0.72, sh * 0.42, 0.02);
      // (instanced per shelf run, each item its own colour + lid/label detail)
      const pts = [];
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * (i + 0.5) / n, y0 + r * 0.62, z0 + (z1 - z0) * (i + 0.5) / n, colors[(i + r * 3) % colors.length], (i + r) % 3]);
      const im = new THREE.InstancedMesh(geo, laProductMat(), pts.length);
      const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 });
      const topIm = new THREE.InstancedMesh(topGeo, capMat, pts.length);
      const faceMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.4 });
      const faceIm = new THREE.InstancedMesh(faceGeo, faceMat, pts.length);
      const m4 = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), e = new THREE.Euler();
      const yaw = Math.atan2(-(z1 - z0), x1 - x0);
      pts.forEach(([x, y, z, col, v], i) => {
        const sy = v === 0 ? 1.0 : (v === 1 ? 0.76 : 1.12);
        const sx = v === 2 ? 0.82 : 1.0;
        e.set(0, yaw + (v === 1 ? 0.08 : -0.05), 0);
        q.setFromEuler(e);
        s.set(sx, sy, 1);
        m4.compose(new THREE.Vector3(x, y + (sh * sy) / 2, z), q, s);
        im.setMatrixAt(i, m4);
        im.setColorAt(i, c.set(col));
        m4.compose(new THREE.Vector3(x, y + sh * sy + Math.max(0.02, sh * 0.08), z), q, new THREE.Vector3(sx, 1, 1));
        topIm.setMatrixAt(i, m4);
        m4.compose(new THREE.Vector3(x + Math.sin(yaw) * (sd * 0.5 + 0.01), y + sh * sy * 0.56, z + Math.cos(yaw) * (sd * 0.5 + 0.01)), q, new THREE.Vector3(sx, sy, 1));
        faceIm.setMatrixAt(i, m4);
      });
      [im, topIm, faceIm].forEach(mesh => { mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.laKeep = true; parent.add(mesh); });
    }
// The goods' shared material (white: each item's colour is its instance colour); made afresh for each LA build
let laProductMatCache = null;
function laProductMat() {
      if (!laProductMatCache || laProductMatCache.userData.disposed) {
        laProductMatCache = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
        laProductMatCache.addEventListener('dispose', () => { laProductMatCache.userData.disposed = true; });
      }
      return laProductMatCache;
    }

// A simple dress form / mannequin (torso on a stand), coloured clothes
function laMannequin(parent, x, z, ry, cloth, y = 0) {
      const g = new THREE.Group(), M = laMaterials();
      g.position.set(x, y, z); g.rotation.y = ry;
      const skin = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.5 });
      laCyl(g, 0.03, 0.03, 1.2, M.steel, 0, 0.6, 0, 6);
      laCyl(g, 0.18, 0.2, 0.04, M.steel, 0, 0.02, 0, 12);
      const body = laCyl(g, 0.2, 0.17, 0.8, cloth, 0, 1.5, 0, 12);
      body.scale.z = 0.7;
      laCyl(g, 0.24, 0.2, 0.75, cloth, 0, 0.95, 0, 12).scale.z = 0.75;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin);
      head.position.y = 2.05; head.castShadow = true; g.add(head);
      laCyl(g, 0.05, 0.05, 0.12, skin, 0, 1.93, 0, 8);
      parent.add(g);
      return g;
    }

// A shop counter with a till
// h: the cabinet's height (default 1.0); the worktop is at its base + h + 0.06, and the base stands LA_CURB + 0.05
// up in its parent, so a caller sets h for a real 0.9 m worktop over its own floor
function laCounter(parent, x, z, w, d, ry, mat, top, h = 1.0) {
      const g = new THREE.Group(), M = laMaterials(), dh = h - 1.0;
      g.position.set(x, LA_CURB + 0.05, z); g.rotation.y = ry;
      laBox(g, w, h, d, mat, 0, h / 2, 0);
      laBox(g, w + 0.1, 0.06, d + 0.1, top || M.white, 0, 1.03 + dh, 0);
      laBox(g, 0.36, 0.26, 0.3, M.dark, w / 2 - 0.4, 1.19 + dh, 0);
      const scr = laBox(g, 0.32, 0.22, 0.02, new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x38bdf8, emissiveIntensity: 0.5 }), w / 2 - 0.4, 1.45 + dh, 0.02, { rx: -0.3 });
      laBox(g, 0.38, 0.08, 0.36, M.dark, w / 2 - 0.85, 1.12 + dh, 0.15, { shadow: false });
      const posScr = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2 });
      laBox(g, 0.36, 0.26, 0.04, posScr, w / 2 - 0.85, 1.32 + dh, 0.08, { rx: -0.3, shadow: false });
      laBox(g, 0.14, 0.12, 0.18, M.steel, w / 2 - 1.35, 1.12 + dh, 0.25, { shadow: false });
      laBox(g, 0.1, 0.02, 0.1, posScr, w / 2 - 1.35, 1.19 + dh, 0.25, { shadow: false });
      parent.add(g);
      return g;
    }

// --- Shared visual polish helpers (laPol* prefix) -------------------------------------------------------
function laPolNightMat(W, opts = {}) {
      const mat = new THREE.MeshStandardMaterial({
        color: opts.color !== undefined ? opts.color : 0x1e293b,
        emissive: opts.emissive !== undefined ? opts.emissive : 0xffdf9e,
        emissiveIntensity: opts.day || 0,
        roughness: opts.roughness !== undefined ? opts.roughness : 0.4,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.1
      });
      if (W) {
        W.nightMats = W.nightMats || [];
        W.nightMats.push({ mat, on: opts.on !== undefined ? opts.on : 1.4, day: opts.day || 0, prop: 'emissiveIntensity' });
      }
      return mat;
    }

// Light words on a dark board, in the shade of their own wall, could not be read by day: there the words shine a little by day too
const LA_SIGN_DAY = 0.4;
function laSignDay(opts) {
      const day = opts.day !== undefined ? opts.day : 0.15, lum = c => { const q = new THREE.Color(c); return q.r * 0.3 + q.g * 0.59 + q.b * 0.11; };
      return day > 0 && lum(opts.bg || '#111827') < 0.3 && lum(opts.fg || '#ffffff') > 0.5 ? Math.max(day, LA_SIGN_DAY) : day;
    }
function laPolSignNight(W, text, w, h, opts = {}) {
      const day = laSignDay(opts);
      const m = laSignPlane(text, w, h, { ...opts, glow: Math.max(day, 0.001) });   // (dark by day it still has to light up at night: with no glow at all its film posters and stage names never did)
      if (W && m.material && m.material.emissive) {
        W.nightMats = W.nightMats || [];
        W.nightMats.push({ mat: m.material, on: opts.on !== undefined ? opts.on : 1.6, day, prop: 'emissiveIntensity' });
      }
      return m;
    }

function laPolRooftopUnits(parent, Wd, D, yTop, opts = {}) {
      const M = laMaterials();
      const hvacMat = opts.hvacMat || M.concrete;
      const grilleMat = M.dark;
      const cz = opts.cz !== undefined ? opts.cz : -D / 2;
      const cx = opts.cx || 0;
      const count = opts.count || (Wd > 16 ? 2 : 1);
      for (let i = 0; i < count; i++) {
        const ux = cx + (count === 1 ? 0 : (i - (count - 1) / 2) * Math.min(8, Wd * 0.35));
        const uz = cz + (i % 2 ? -1.4 : 1.4);
        const uw = opts.uw || 2.4, uh = opts.uh || 1.1, ud = opts.ud || 1.8;
        laBox(parent, uw, uh, ud, hvacMat, ux, yTop + uh / 2, uz);
        laBox(parent, uw * 0.72, 0.06, ud * 0.72, grilleMat, ux, yTop + uh + 0.03, uz, { shadow: false });
        laBox(parent, uw * 0.8, uh * 0.55, 0.06, grilleMat, ux, yTop + uh * 0.55, uz + ud / 2 + 0.02, { shadow: false });
        if (opts.ducts !== false) {
          laBox(parent, 0.45, 0.4, 2.2, M.steel, ux + uw * 0.25, yTop + 0.22, uz - ud / 2 - 1.0);
        }
      }
      if (opts.hatch) {
        laBox(parent, 1.3, 0.32, 1.3, M.concreteDark, cx - Wd * 0.28, yTop + 0.16, cz + D * 0.22);
        laBox(parent, 1.4, 0.08, 1.4, M.steel, cx - Wd * 0.28, yTop + 0.34, cz + D * 0.22);
      }
      if (opts.waterTank) {
        const tx = cx + Wd * 0.3, tz = cz - D * 0.22, ty = yTop;
        [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([dx, dz]) => {
          laBox(parent, 0.14, 1.8, 0.14, M.steel, tx + dx, ty + 0.9, tz + dz);
        });
        laBox(parent, 1.8, 0.12, 1.8, M.steel, tx, ty + 1.82, tz);
        laCyl(parent, 1.0, 1.0, 2.2, M.boardwalk, tx, ty + 2.95, tz, 14);
        [2.3, 3.0, 3.6].forEach(hy => laCyl(parent, 1.03, 1.03, 0.06, M.steel, tx, ty + hy, tz, 14, { shadow: false }));
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.75, 14), M.concreteDark);
        cone.position.set(tx, ty + 4.4, tz); cone.castShadow = true; parent.add(cone);
      }
    }

function laPolSconce(W, parent, x, y, z, ry = 0, opts = {}) {
      const M = laMaterials();
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.y = ry;
      laBox(g, 0.16, 0.28, 0.08, M.steel, 0, 0, 0.04, { shadow: false });
      const lamp = laPolNightMat(W, { color: 0xfff3d6, emissive: opts.emissive || 0xffcf7a, on: opts.on || 2.0, day: 0.1 });
      laBox(g, 0.18, 0.24, 0.14, lamp, 0, 0.02, 0.14, { shadow: false });
      parent.add(g);
      return g;
    }

// Realistic recessed architectural doorway with jambs, lintel, threshold, transom, kickplate, handle, and animated leaf(s)
function laPolDoor(W, parent, x, y, z, ry = 0, opts = {}) {
      const M = laMaterials();
      const w = opts.w || 2.4, h = opts.h || 3.0, d = opts.d || 0.34;
      const isDouble = opts.double !== undefined ? opts.double : w >= 1.8;
      const isSlide = !!opts.slide;
      const frameMat = opts.frameMat || M.steel;
      const kickMat = opts.kickMat || frameMat;
      const handleMat = opts.handleMat || new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.25, metalness: 0.85 });
      const glassMat = opts.glassMat || M.glass;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      // outer jambs, header, threshold
      const jt = 0.1;
      laBox(g, jt, h, d, frameMat, -w / 2 + jt / 2, h / 2, 0, { shadow: false });
      laBox(g, jt, h, d, frameMat, w / 2 - jt / 2, h / 2, 0, { shadow: false });
      laBox(g, w, jt, d + 0.04, frameMat, 0, h - jt / 2, 0, { shadow: false });
      laBox(g, w + 0.06, 0.04, d + 0.08, M.steel, 0, 0.02, 0, { shadow: false });
      const doorH = opts.transom === false ? h - jt : h * 0.82;
      if (opts.transom !== false) {
        laBox(g, w - jt * 2, 0.07, d * 0.7, frameMat, 0, doorH + 0.035, 0, { shadow: false });
        const trH = h - jt - (doorH + 0.07);
        if (trH > 0.08) {
          const tr = new THREE.Mesh(new THREE.PlaneGeometry(w - jt * 2, trH), glassMat);
          tr.position.set(0, doorH + 0.07 + trH / 2, 0);
          tr.userData.laKeep = true;
          g.add(tr);
        }
      }
      const innerW = w - jt * 2;
      const leafW = isDouble ? innerW / 2 - 0.015 : innerW - 0.02;
      const leafThickness = 0.06;
      const buildLeaf = (side) => {
        const pivot = new THREE.Group();
        pivot.userData.laKeep = pivot.userData.solidDoor = true;   // (solid while it is shut: js/solid.js)
        const hingeX = isDouble ? side * (innerW / 2) : -innerW / 2;
        pivot.position.set(hingeX, 0, 0);
        const dir = isDouble ? -side : 1; // leaf extends from hinge toward center
        const cx = dir * (leafW / 2);
        // stiles & rails
        const stile = 0.08;
        laBox(pivot, stile, doorH, leafThickness, frameMat, dir * stile / 2, doorH / 2, 0, { shadow: false });
        laBox(pivot, stile, doorH, leafThickness, frameMat, dir * (leafW - stile / 2), doorH / 2, 0, { shadow: false });
        laBox(pivot, leafW, stile, leafThickness, frameMat, cx, doorH - stile / 2, 0, { shadow: false });
        laBox(pivot, leafW, 0.24, leafThickness + 0.01, kickMat, cx, 0.12, 0, { shadow: false });
        if (opts.wood) {
          const woodPanel = opts.woodMat || new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 });
          laBox(pivot, leafW - stile * 2, doorH - 0.24 - stile, leafThickness * 0.7, woodPanel, cx, (doorH + 0.24 - stile) / 2, 0, { shadow: false });
        } else {
          const pane = new THREE.Mesh(new THREE.PlaneGeometry(leafW - stile * 2, doorH - 0.24 - stile), glassMat);
          pane.position.set(cx, (doorH + 0.24 - stile) / 2, 0);
          pane.userData.laKeep = true;
          pivot.add(pane);
        }
        // push/pull handle on both sides
        const hx = dir * (leafW - stile - 0.08);
        [-1, 1].forEach(hz => {
          laBox(pivot, 0.04, 0.48, 0.04, handleMat, hx, 1.15, hz * (leafThickness / 2 + 0.05), { shadow: false });
          laBox(pivot, 0.03, 0.03, 0.05, handleMat, hx, 1.35, hz * (leafThickness / 2 + 0.025), { shadow: false });
          laBox(pivot, 0.03, 0.03, 0.05, handleMat, hx, 0.95, hz * (leafThickness / 2 + 0.025), { shadow: false });
        });
        g.add(pivot);
        return { pivot, side, hingeX };
      };
      const leaves = isDouble ? [buildLeaf(-1), buildLeaf(1)] : [buildLeaf(1)];
      parent.add(g);
      let curOpen = 0;
      const setOpen = (t) => {
        curOpen = Math.max(0, Math.min(1, t));
        leaves.forEach(L => {
          if (isSlide) {
            L.pivot.position.x = L.hingeX + (isDouble ? L.side * leafW * 0.85 * curOpen : -leafW * 0.85 * curOpen);
          } else {
            // swing inward (-z) so Kelo never clips the door leaf
            const ang = (isDouble ? -L.side : 1) * (Math.PI * 0.46) * curOpen;
            L.pivot.rotation.y = ang;
          }
        });
      };
      const ctrl = { group: g, leaves, setOpen, getOpen: () => curOpen, w, leafW, slide: isSlide };
      (W.polDoors = W.polDoors || []).push(ctrl);
      return ctrl;
    }

// A door opens for him when his way leads through it (the sliding ones by themselves, as they do in a shop front; a leaf on hinges
// as he comes up to it), stays open while he is in it, and closes behind him. What laAnimateDoor opened by hand it leaves alone.
const LA_DOOR = { ahead: 2.4, ms: 380, lensMs: 1500 };
const _laDoorAt = new THREE.Vector3();
// In the door's own frame (z = 0 the leaves, + outside): does the way from `at` along `path` go through it within LA_DOOR.ahead?
function laDoorWanted(D, at, path, toDoor, more = 0) {
      const half = D.w / 2, a = toDoor(at.x, at.z);
      if (Math.abs(a.x) < half + 0.3 && a.z < 0.9 && a.z > (D.slide ? -0.9 : -D.leafW - 0.5)) return true;
      let x = a.x, z = a.z, left = LA_DOOR.ahead + more;   // (more: a surfboard's nose is so far ahead of him)
     
      for (const q of path || []) {
        const b = toDoor(q.x, q.z), bx = b.x, bz = b.z, L = Math.hypot(bx - x, bz - z);
        if ((z > 0) !== (bz > 0)) { const k = z / (z - bz); return k * L <= left && Math.abs(x + (bx - x) * k) < half; }
        if ((left -= L) <= 0) return false;
        x = bx; z = bz;
      }
      return false;
    }
function laDoorsTick(W, dt) {
      const at = indoorTrip.active && indoorTrip.pos;
      const long = at && typeof carriedObject !== 'undefined' && carriedObject && typeof keloLongFlat === 'function' && keloLongFlat(carriedObject) ? 3.6 : 0;
      for (const D of W.polDoors) {
        if (!D.inv) { D.group.updateWorldMatrix(true, false); D.inv = D.group.matrixWorld.clone().invert(); D.at = new THREE.Vector3().setFromMatrixPosition(D.group.matrixWorld); D.to = (x, z) => _laDoorAt.set(x, D.at.y, z).applyMatrix4(D.inv); }
        const near = at && Math.abs(at.x - D.at.x) < 9 && Math.abs(at.z - D.at.z) < 9;
        if (!near && !D.auto) continue;
        const now = performance.now(), want = near && Math.abs(at.y - D.at.y) < 1.5 && laDoorWanted(D, at, indoorTrip.path, D.to, long), open = D.getOpen();
        if (want) { if (open < 1 && !D.hand) { D.auto = true; D.setOpen(open + dt * 1000 / LA_DOOR.ms); } D.since = now; continue; }
        if (!D.auto || D.hand) continue;
        // (once the lens that follows him is through as well)
        if (now - D.since < LA_DOOR.lensMs && typeof fcamViewOn === 'function' && fcamViewOn()) { const c = D.to(fcamView.p.x, fcamView.p.z); if (Math.abs(c.x) < D.w && Math.abs(c.z) < 8) continue; }
        D.setOpen(open - dt * 1000 / LA_DOOR.ms);
        if (D.getOpen() === 0) D.auto = false;
      }
    }
LA_BUILDERS.push(function laDoorTicks(W) { W.polDoors = W.polDoors || []; W.ticks.push((t, dt) => laDoorsTick(W, Math.min(0.1, dt))); });

// Realistic recessed architectural window with sill, frame, mullions, reflective glass & night-lit interior glow
function laPolWindow(W, parent, x, y, z, ry = 0, w = 2.6, h = 2.0, opts = {}) {
      const M = laMaterials();
      const frameMat = opts.frameMat || M.steel;
      const sillMat = opts.sillMat || M.concreteDark;
      const glassMat = opts.glassMat || M.glass;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      const ft = 0.09, fd = opts.depth || 0.2;
      // outer frame & projecting sill
      laBox(g, w + 0.18, 0.1, fd + 0.14, sillMat, 0, -h / 2 - 0.03, 0.04, { shadow: false });
      laBox(g, w + 0.12, 0.1, fd + 0.06, sillMat, 0, h / 2 + 0.04, 0.02, { shadow: false });
      laBox(g, ft, h, fd, frameMat, -w / 2 + ft / 2, 0, 0, { shadow: false });
      laBox(g, ft, h, fd, frameMat, w / 2 - ft / 2, 0, 0, { shadow: false });
      laBox(g, w, ft, fd, frameMat, 0, h / 2 - ft / 2, 0, { shadow: false });
      laBox(g, w, ft, fd, frameMat, 0, -h / 2 + ft / 2, 0, { shadow: false });
      // mullions
      const cols = opts.cols !== undefined ? opts.cols : (w >= 2.4 ? 2 : 1);
      for (let i = 1; i < cols; i++) laBox(g, 0.06, h - ft * 2, fd * 0.6, frameMat, -w / 2 + (w * i) / cols, 0, 0.01, { shadow: false });
      if (h >= 1.8 && opts.transom !== false) laBox(g, w - ft * 2, 0.06, fd * 0.6, frameMat, 0, h * 0.2, 0.01, { shadow: false });
      // recessed interior glow + reflective outer glass
      if (opts.litMat) laBox(g, w - ft * 2, h - ft * 2, 0.04, opts.litMat, 0, 0, -0.04, { shadow: false });
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - ft * 2, h - ft * 2), glassMat);
      gl.position.set(0, 0, 0.02);
      gl.userData.laKeep = true;
      g.add(gl);
      parent.add(g);
      return g;
    }

async function laAnimateDoor(shop, target, ms = 380) {
      const ctrl = shop && shop.doorCtrl;
      if (!ctrl) return;
      const start = ctrl.getOpen(), ran = keloClock();
      ctrl.auto = false; ctrl.hand = (ctrl.hand || 0) + 1;
      try {
        if (Math.abs(target - start) < 0.02) { ctrl.setOpen(target); return; }
        while (true) {
          const u = Math.min(1, ran() / ms);
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          ctrl.setOpen(start + (target - start) * ease);
          if (u >= 1) break;
          await laWait(16);
        }
      } finally { ctrl.hand--; }
    }

// The door closes behind him, once the lens that follows him is out too (it was shut in, and cut across to him after a
// while); at most a second and a half later
async function laDoorAfterLens(shop) {
      const t0 = performance.now(), d = shop.door;
      while (laRoomFollows(shop) && fcamViewOn() && performance.now() - t0 < 1500) {
        const p = fcamView.p, q = laShopToLocalInv(shop, { x: p.x - LA_ORIGIN.x, z: p.z - LA_ORIGIN.z });
        if (q.z > d.z + 0.7 || q.z < d.z - 8) break;
        await laWait(50);
      }
      await laAnimateDoor(shop, 0, 380);
    }

// --- Buying -------------------------------------------------------------------------------------------
// What he might buy here: affordable, not already his (wearables and things), and not more than one
// of each kind of vehicle he's allowed
function laShopChoices(shop) {
      const L = laState();
      const crowded = typeof keloInventoryCrowded === 'function' && keloInventoryCrowded();
      return shop.catalog.filter(it => {
        if (!walletCanAfford(it.price)) return false;
        if (it.kind === 'food' || it.kind === 'rental') return true;
        if (crowded) return false;
        // (the rule he follows at home, js/trips.js: one of each kind of vehicle, two once he has company)
        if (it.kind === 'vehicle' && typeof vehicleKindKey === 'function') {
          const key = vehicleKindKey(it.model || it.name);
          if (key && vehicleKindCount(key) + L.bag.filter(b => b.kind === 'vehicle' && vehicleKindKey(b.name) === key).length >= vehicleCapNow()) return false;
        }
        return !L.bought.some(b => b.id === it.id) && !L.bag.some(b => b.id === it.id);
      });
    }

// Buy one thing (a chosen id, or his own pick). Assumes he is at the shop's door.
// The till: its bell and the drawer sliding out as he pays, through the game's own audio (js/pastimes.js
// pastimeAudioCtx: null while muted, or before the first click lets a page make sound). Returns whether it sounded.
function laTillSound() {
      try {
        const ctx = pastimeAudioCtx();
        if (!ctx) return false;
        const at = ctx.currentTime + 0.02;
        const tone = (freq, from, dur, gain, type) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = type;
          o.frequency.setValueAtTime(freq, from);
          g.gain.setValueAtTime(0.0001, from);
          g.gain.exponentialRampToValueAtTime(gain, from + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, from + dur);
          o.connect(g); g.connect(typeof keloAudioOut === 'function' ? keloAudioOut(ctx) : ctx.destination);
          o.start(from); o.stop(from + dur + 0.05);
          o.onended = () => g.disconnect();
        };
        [[2093, 0.9, 0.05], [4186, 0.5, 0.02], [5650, 0.3, 0.01]].forEach(([f, d, g]) => tone(f, at, d, g, 'sine'));   // the bell and its partials
        tone(150, at + 0.05, 0.12, 0.05, 'triangle');   // the drawer
        return true;
      } catch (e) { return false; }
    }
// A point over the counter as far out as his arm goes from where he stands
function laInReach(at, far = 0.62) {
      const p = indoorTrip.pos, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz);
      return d > far ? new THREE.Vector3(p.x + dx / d * far, at.y, p.z + dz / d * far) : at.clone();
    }
// His right hand to a point (the card reader) while what he carries stays on his left arm, as he held it (it hung in the middle
// between his hands, 22 to 24 cm off both). Returns what lets go again
async function laReachCarrying(at) {
      // (turned to it first: reaching round behind him as he turned, his hand was far out to the side)
      for (let i = 0; i < 60 && Math.cos(keloGroup.rotation.y - indoorTrip.rotY) < 0.99; i++) await laWait(16);
      const o = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent === keloGroup ? carriedObject : null, u = o && o.userData;
      const both = o && !u.inFist && !u.hangAt && !u.armHold && typeof keloPalmLocal === 'function' && !(typeof keloLongKind === 'function' && keloLongKind(o)) && !(typeof softInOneHand === 'function' && softInOneHand(o));
      const keep = both ? keloPalmLocal(keloLeftHand, new THREE.Vector3()).clone() : null, home = both ? keloPalmLocal(keloRightHand, new THREE.Vector3()).clone() : null, l = new THREE.Vector3(), q = new THREE.Vector3(); let back = false;
      if (both) u.armHold = { p: o.position.clone(), q: o.quaternion.clone() };
      const fn = () => ({ l: keep ? keloGroup.localToWorld(l.copy(keep)) : null, r: back ? keloGroup.localToWorld(q.copy(home)) : at });
      if (typeof setKeloReach === 'function') setKeloReach(fn, 600000);
      return async () => {
        // (his right hand back to where it had it, before both hold it again. Let go of at once, his left hand went down as well, 11 to 15 cm off it)
        if (both) { back = true; await laWait(450); }
        if (typeof clearKeloReach === 'function') clearKeloReach(fn);
        if (both) delete u.armHold;
      };
    }
// Too big for his bag (over a metre: a surfboard, a rolled rug): paid, back on its stand with a sold tag on it, and the shop sends it on. It
// comes home as a parcel at the Post Office (js/latrip.js laUnpackBag). Returns the way he went, for the way out
function laTooBig(kind) { const s = LA_GARMENT_SIZE[kind]; return Boolean(s && Math.max(s.w, s.h, s.d || 0) > 1); }
async function laLeaveForPost(shop, { sl, b }, S) {
      const st = shop.stock, inner = st.group.parent, o = carriedObject, way = b.via ? b.via : laAisleWay(shop, b);
      state.speechBubble = 'It is too big for my bag. They will send it on to the Post Office.';
      await laWalkLocal([...way.map(v => S(v.x, v.z)), S(b.x, b.z)]);
      laFace(laShopYaw(shop, b.faceY));
      if (!o || carriedObject !== o) return way;
      const p0 = { ...indoorTrip.pos }, at = inner.localToWorld(new THREE.Vector3(sl.x, sl.y, sl.z));
      await laStepNear(at);
      // (leaning in to it, as he took it: with the squat of putting a thing down his knees went into the umbrellas' tub, BUG-487)
      const grip = at.clone(), long = sl.kind === 'surfboard' || sl.kind === 'rug'; if (sl.kind !== 'boogie') grip.y += LA_GARMENT_SIZE[sl.kind].h * LA_U * 0.45;
      const rise = !long && typeof garageBendTo === 'function' ? await garageBendTo(grip) : null;
      await laStockReturn(st, sl);
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      if (rise) await rise();
      sl.sold = true;
      // (the tag: a red card on the side he stands at, hung on by his right hand)
      const box = laSlotBox(sl), c = box.getCenter(new THREE.Vector3()), me = inner.worldToLocal(new THREE.Vector3(indoorTrip.pos.x, 0, indoorTrip.pos.z)), dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz) || 1, half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const out = Math.min(half.x / Math.max(1e-3, Math.abs(dx / d)), half.z / Math.max(1e-3, Math.abs(dz / d))) + 0.015, tag = laSignPlane('SOLD', 0.26, 0.13, { bg: '#b91c1c', fg: '#ffffff' });
      tag.position.set(c.x + dx / d * out, Math.min(1.45, Math.max(box.min.y + 0.1, box.max.y - 0.15)), c.z + dz / d * out); tag.rotation.y = Math.atan2(dx, dz); tag.name = 'sold tag'; tag.userData.popOk = 'the tag he hangs on it'; tag.layers.enable(LA_LAYER);
      const w = inner.localToWorld(tag.position.clone()), reach = () => ({ l: null, r: w }), up = typeof garageBendTo === 'function' ? await garageBendTo(w) : null;   // (leaning in over the plinth)
      if (typeof setKeloReach === 'function') setKeloReach(reach, 20000);
      await laWait(700);
      inner.add(tag);
      await laWait(400);
      if (typeof clearKeloReach === 'function') clearKeloReach(reach);
      if (up) await up();
      await laStepBack(p0);
      return way;
    }
// The room a thing on its slot takes, in the shop's frame
function laSlotBox(sl) {
      const s = LA_GARMENT_SIZE[sl.kind], U = LA_U, deco = LA_DECOR_KINDS.has(sl.kind), sits = LA_STOCK_SITS.has(sl.kind), long = sl.kind === 'surfboard' || sl.kind === 'boogie';
      const b = new THREE.Box3(new THREE.Vector3(-(deco ? s.w : s.d || s.w) / 2, sits || long ? 0 : -s.h, -(deco ? s.d : s.w) / 2), new THREE.Vector3((deco ? s.w : s.d || s.w) / 2, sits || long ? s.h : 0, (deco ? s.d : s.w) / 2));
      b.min.multiplyScalar(U); b.max.multiplyScalar(U);
      const m = sl.m ? new THREE.Matrix4().fromArray(sl.m) : new THREE.Matrix4().compose(new THREE.Vector3(sl.x, sl.y, sl.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sl.ry || 0, sl.rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
      return b.applyMatrix4(m);
    }
// (inside: he is in there already, at the end of its way in: js/lamotors.js laMotorsLounge)
async function laShopVisit(shopId, wantId = null, inside = false) {
      const W = laWorld, shop = W && W.shops && W.shops[shopId];
      if (!shop) return false;
      const S = (x, z, y) => { const p = laShopToLocal(shop, x, z); return { x: p.x, z: p.z, y: y !== undefined ? y : LA_CURB + 0.05 }; };
      laShowRoomOf(shop, true);
      if (shop.hanger) { if (shop.hanger.parent) shop.hanger.parent.remove(shop.hanger); shop.hanger = null; }   // (cleared away since)
      state.moodTitle = `In ${shop.name}`;
      // in through the door (open real door leaf if present, then close behind him)
      if (!inside) {
        await laWalkLocal([S(shop.door.x, shop.door.z + 1.2, LA_CURB)]);
        await laAnimateDoor(shop, 1, 340);
      }
      await laWalkLocal([S(shop.entryIn.x, shop.entryIn.z)]);
      if (!inside) laAnimateDoor(shop, 0, 380).catch(() => {});   // (closes behind him; a trip aborted meanwhile just leaves it)
      if (laCalledHome()) return laShopLeave(shop, S, [], null);
      // look at a display or two
      const picks = laShopChoices(shop);
      let item = wantId ? shop.catalog.find(c => c.id === wantId && walletCanAfford(c.price) && (c.kind !== 'vehicle' || picks.includes(c))) : null;
      if (!item && picks.length) item = picks[Math.floor(Math.random() * picks.length)];
      // a top at a store with fitting rooms: off the rack, tried on, then bought (worn out) or hung back
      if (item && item.wear && item.wear.slot === 'top' && shop.stock && shop.fitting) {
        const r = await laShopTryOn(shop, item, S);
        if (r) return laShopLeave(shop, S, r.back, r.bought);
        item = null;
      }
      const spots = shop.browse.slice().sort(() => Math.random() - 0.5);
      const look = item ? [shop.browse.find(b => b.items.includes(item.id)) || spots[0]] : spots.slice(0, 2);
      if (item && spots[0] !== look[0] && Math.random() < 0.6) look.unshift(spots[0]);
      // (the way back out retraces the last way in: every way in is clear of the fixtures)
      let back = [];
      // he looks round the shop for the job's time (js/jobtimes.js la.shop.browse), more displays before the one
      // he came for; each look is a real look (walk there, face it, reach for something), never a bar while he idles
      const t0 = Date.now(), queue = look.slice();
      let extra = 0, inHand = false, big = null;
      while (queue.length) {
        // (called home before he has what he came for in his hands: another time)
        if (!inHand && typeof laCalledHome === 'function' && laCalledHome()) { item = null; break; }
        const b = queue.shift();
        if (!queue.length && (typeof laJobLeft === 'function' ? laJobLeft('la.shop.browse', t0) : 0) > 0 && spots.length > 1 && extra < 40) {
          // still time: another display first (the one he wants, if any, stays last)
          const nb = spots[(extra++ + 1) % spots.length];
          if (nb && nb !== b) { queue.push(b); queue.unshift(nb); continue; }
        }
        if (!b) continue;
        back = b.via ? b.via : laAisleWay(shop, b);
        await laWalkLocal([...back.map(v => S(v.x, v.z)), S(b.x, b.z)]);
        laFace(laShopYaw(shop, b.faceY));
        const rp = laShopToLocal(shop, b.reach.x, b.reach.z), reach = new THREE.Vector3(rp.x + LA_ORIGIN.x, b.reach.y, rp.z + LA_ORIGIN.z);
        const fn = () => reach;
        if (typeof setKeloFocus === 'function') setKeloFocus(fn);
        // a proper look while the job has time left: a few seconds over the display before reaching
        await laWait(1200 + ((typeof laJobLeft === 'function' ? laJobLeft('la.shop.browse', t0) : 0) > 0 ? 3000 + Math.random() * 5000 : 0));
        if (typeof setKeloReach === 'function') setKeloReach(() => ({ l: null, r: reach }));
        await laWait(1100);
        if (typeof clearKeloReach === 'function') clearKeloReach();
        if (typeof clearKeloFocus === 'function') clearKeloFocus(fn);
        if (item && b.items.includes(item.id)) {
          // the thing comes off the display into his hands: the very one on show where the shop has real stock
          const sl = shop.stock && shop.stock.ready && typeof laGarmentSlotFor === 'function' ? laGarmentSlotFor(shop.stock, item.id, b.reach) : null;
          if (item.kind === 'vehicle' && !sl) await laWait(900);   // (it stays on its stand, he gets its keys at the desk: a toy of it, 44 cm long, was in his hands)
          else if (sl) { await laStockTake(shop.stock, sl); if (laTooBig(sl.kind)) big = { sl, b }; }
          else await laTake(laItemModel(item), reach, { back: true });
          state.speechBubble = `${item.name}. ${walletMoney(item.price)}… I can afford that.`;
          inHand = true;
          await laWait(900);
        }
      }
      let bought = null;
      if (item) {
        // to the counter, and pay
        const c = shop.counter;
        back = c.via ? c.via : laAisleWay(shop, c);
        await laWalkLocal([...back.map(v => S(v.x, v.z)), S(c.x, c.z)]);
        laFace(laShopYaw(shop, c.faceY));
        const posLocal = laShopToLocal(shop, c.x, c.z + (c.faceY === 0 ? 1.1 : -1.1));
        const posTarget = new THREE.Vector3(posLocal.x + LA_ORIGIN.x, LA_CURB + 1.15, posLocal.z + LA_ORIGIN.z);
        await laStepNear(posTarget, 0.62);   // (up to the counter: from where he stopped, 80 cm off, his hand was 35 cm short of the reader)
        const letGo = await laReachCarrying(laInReach(posTarget));
        // at the till for the job's time (js/jobtimes.js la.shop.pay): scanned, bagged, card on the reader
        const payT0 = Date.now();
        await laWait(650);
        state.speechBubble = 'Card, please… there.';
        for (let k = 0; k < 20 && (typeof laJobLeft === 'function' ? laJobLeft('la.shop.pay', payT0) : 0) > 0; k++) await laWait(Math.min(3000, Math.max(50, (typeof laJobLeft === 'function' ? laJobLeft('la.shop.pay', payT0) : 0))));
        await letGo();
        if (walletSpend(item.price, `${item.name} (${shop.name})`, 'la-shop')) {
          laTillSound();
          bought = { id: item.id, name: item.name, kind: item.kind, price: item.price, shop: shop.name, at: Date.now(), wear: item.wear || null, category: item.category || null };
          const L = laState();
          if (item.kind === 'food') laEatTreat(item);
          else if (item.kind !== 'rental') { L.bag.push(bought); L.bought.unshift(bought); if (L.bought.length > 120) L.bought.length = 120; }
          state.speechBubble = item.kind === 'food' ? `Thank you! ${item.name}.` : `Thank you! ${item.name} — it's coming home with me.`;
          if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'In LA', location: shop.name + ', Los Angeles', mood: '🛍️ Bought something',
            vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, at ${shop.name} in LA I bought ${item.name} for ${walletMoney(item.price)} with money I earned myself. ${item.kind === 'food' ? 'I enjoyed it right there.' : 'It\'s in my bag for the train home.'}` });
          if (item.kind === 'vehicle' && !carriedObject) await laTake(laItemModel({ name: 'A set of car keys', model: 'Car keys' }), posTarget, { served: true });   // (a skateboard comes off its wall into his hands: it was sold with car keys)
          await laWait(900);
          if (item.kind === 'food' && typeof setCarriedObject === 'function') setCarriedObject(null, 0, { stow: true });
          if (item.kind === 'wear') await laPutOn(bought);
          if (big) { bought.parcel = true; back = await laLeaveForPost(shop, big, S); }
        } else if (typeof setCarriedObject === 'function') setCarriedObject(null);
      } else {
        state.speechBubble = picks.length ? 'Just looking today.' : shop.catalog.some(c => walletCanAfford(c.price)) ? 'Nothing here I still need.' : `Nothing I can afford here right now (${walletMoney(walletBalance())}).`;
        await laWait(1000);
      }
      return laShopLeave(shop, S, back, bought);
    }
// Out again, his purchase in his hands (into his bag at the door), back along the aisle
async function laShopLeave(shop, S, back, bought) {
      if (laWorld && laWorld.places && laWorld.places[shop.id]) laLeaving(laWorld, shop.id);
      const hereL = laShopToLocalInv(shop, laHere());
      const out = back.length ? back.filter(v => !v.start).reverse() : [{ x: shop.entryIn.x, z: hereL.z }];
      await laWalkLocal([...out.map(v => S(v.x, v.z)), S(shop.entryIn.x, shop.entryIn.z)]);
      await laAnimateDoor(shop, 1, 320);
      await laWalkLocal([S(shop.door.x, shop.door.z + 1.2, LA_CURB)]);
      laDoorAfterLens(shop).catch(() => {});   // (closes behind him; a trip aborted meanwhile just leaves it)
      laShowRoomOf(shop, false);
      if (bought && bought.kind !== 'food' && typeof setCarriedObject === 'function' && carriedObject) { await laWait(300); setCarriedObject(null, 0, { pack: true }); await keloHandoffSettled(); }   // (into the pack on his back, out on the pavement)
      if (typeof renderAllUI === 'function') renderAllUI();
      return Boolean(bought);
    }

// --- Trying clothes on (a store with stock on racks and fitting rooms: Sunset Threads, js/lahollywood.js) --------------
// He takes the garment off its rack on its hanger, carries it into a fitting room, hangs it on the hook, puts it on
// (it goes from the hanger onto him), looks in the mirror, then either keeps it on and pays at the cash wrap (the
// empty hanger left on the counter), or takes it off, hangs it back on its hanger and takes it back to the rack.
// Returns { bought, back } (the way he came, for the way out), or null when there is none of it to take.
function laCurtainTo(booth, open, ms = 520) {
      const c = booth.curtain, a = c.scale.x, b = open ? 0.18 : 1, ran = keloClock();
      return (async () => { for (;;) { const u = Math.min(1, ran() / ms); c.scale.x = a + (b - a) * (u * u * (3 - 2 * u)); if (u >= 1) return; await laWait(16); } })();
    }
// He draws it himself: his right hand goes along with its edge as far as his arm does, what he carries stays in his left (it closed by itself behind him,
// and his left hand was 12 cm off the hanger as he drew it)
async function laDrawCurtain(booth, open) {
      const g = booth.curtain, at = new THREE.Vector3(), way = () => { g.parent.updateMatrixWorld(true); return at.copy(laInReach(g.parent.localToWorld(new THREE.Vector3(g.position.x + g.scale.x * laM(1.3) - laM(0.05), laM(1.2), g.position.z)))); };
      const letGo = await laReachCarrying(way()); await laWait(450);
      let on = true; const done = laCurtainTo(booth, open, 900).finally(() => { on = false; }); while (on) { way(); await laWait(16); }
      await done; await letGo();
    }
// Which booth: a free one whose way in from the cross aisle passes clear of the round racks
function laFittingBooth(shop) {
      const F = shop.fitting, racks = shop.racks || [];
      let best = null, bd = -1;
      F.booths.forEach(b => { if (b.busy) return; const d = racks.reduce((m, r) => Math.min(m, Math.abs(b.x - r.x) - r.r), Infinity); if (d > bd) { bd = d; best = b; } });
      return best;
    }
// The way from a rack's aisle spot into a booth (shop frame), and from the booth to the cross aisle
function laFittingWayIn(shop, spot, booth) {
      const F = shop.fitting;
      return [{ x: spot.x, z: F.cross }, { x: booth.x, z: F.cross }, { x: booth.x, z: booth.front + laM(0.9) }];
    }
// Where the cloth of a hanging garment is taken hold of: on top of either shoulder, in its own frame
function laGarmentShoulders(node) {
      if (node.userData.shoulders) return node.userData.shoulders;
      const P = [], box = new THREE.Box3(), inv = new THREE.Matrix4(), m = new THREE.Matrix4(), v = new THREE.Vector3(); node.updateWorldMatrix(true, true); inv.copy(node.matrixWorld).invert();
      node.traverse(o => { if (!o.isMesh) return; m.multiplyMatrices(inv, o.matrixWorld); const Q = o.geometry.attributes.position; for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(m); P.push(v.clone()); box.expandByPoint(v); } });
      if (!P.length) return [new THREE.Vector3(-0.3, -0.25, 0), new THREE.Vector3(0.3, -0.25, 0)];
      const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), a = s.x > s.z ? 'x' : 'z', w = s[a] / 2;
      return (node.userData.shoulders = [-1, 1].map(k => { let top = null; for (const p of P) if (Math.abs((p[a] - c[a]) * k - w * 0.6) < w * 0.15 && (!top || p.y > top.y)) top = p; top = (top || c).clone(); top.y -= 0.03; return top; }));
    }
// Smoothly over ms on his own clock: f(0 to 1)
async function laEase(ms, f) { const ran = keloClock(); for (;;) { const u = Math.min(1, ran() / ms); f(u * u * (3 - 2 * u)); if (u >= 1) return; await laWait(16); } }
// The top he has on, pulled down over him so far (0.12: gathered round his neck, 1: on), and its hem on either side before him, in the world
function laTopPull(k) {
      (laDressed.extra || []).forEach(([on, o]) => {
        if (on === keloBody) { const g = o.userData, y = g.neckY || (g.neckY = new THREE.Box3().setFromObject(o.children[0].geometry ? new THREE.Mesh(o.children[0].geometry) : o).max.y); o.scale.set(1 + 0.12 * (1 - k), k, 1 + 0.12 * (1 - k)); o.position.y = y * (1 - k); }
        else { const elbow = on === keloLeftElbow || on === keloRightElbow; o.visible = k > (elbow ? 0.55 : 0.2); if (!o.userData.cuff) o.scale.y = elbow ? Math.max(0.05, (k - 0.5) * 2) : k; }
      });
    }
function laTopHem(out) {
      const e = (laDressed.extra || []).find(([on]) => on === keloBody); if (!e || !e[1].children[0]) return null;
      const g = e[1].children[0].geometry; if (!g.boundingBox) g.computeBoundingBox();
      const B = g.boundingBox, m = e[1].children[0].scale; e[1].updateWorldMatrix(true, false);
      [-1, 1].forEach((k, i) => e[1].localToWorld(out[i].set(k * B.max.x * m.x * 0.62, B.min.y + 0.03, B.max.z * m.z * 0.8)));
      return out;
    }
// A garment between its hanger and his body, in his two fists all the way (on: from the hanger onto him; else back): slipped off the hanger, which stays
// on the hook, held out before him by its shoulders, a step back from the hook, gathered at his neck and pulled down over him by its hem. (It shrank to
// nothing before his chest and he stood bare for two seconds before he had it on)
const LA_HELD_OUT = { y: 0.4, z: 0.62 }, LA_GATHER = 0.12;
async function laGarmentMove(node, hangerParent, on, swap, step = null) {
      const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), home = node.userData.home || (node.userData.home = { p: node.position.clone(), q: node.quaternion.clone(), s: node.scale.clone() });
      const [sa, sb] = laGarmentShoulders(node), top = Math.max(sa.y, sb.y) + 0.05, H = { by: 'shoulders', l: V(), r: V(), al: V(), ar: V(), gl: 0.85, gr: 0.85 }, hem = [V(), V()], was = { l: V(), r: V(), k: 1 };
      const hands = () => {
        const right = V().set(Math.cos(keloGroup.rotation.y), 0, -Math.sin(keloGroup.rotation.y));
        let a, b;
        if (H.by === 'hem' && laTopHem(hem)) { [a, b] = [hem[0].clone(), hem[1].clone()]; H.al.copy(right); H.ar.copy(right); }
        else { node.updateWorldMatrix(true, false); a = node.localToWorld(sa.clone()); b = node.localToWorld(sb.clone()); H.al.copy(b).sub(a).normalize(); H.ar.copy(H.al); }
        if (V().copy(a).sub(b).dot(right) > 0) [a, b] = [b, a];
        if (was.k < 1) { a.lerpVectors(was.l, a, was.k); b.lerpVectors(was.r, b, was.k); }
        H.l.copy(a); H.r.copy(b); return H;
      };
      const over = by => { was.l.copy(H.l); was.r.copy(H.r); was.k = 0; H.by = by; };   // (his fists go over from the one hold to the other)
      const inHis = m => { const M = new THREE.Matrix4().copy(keloGroup.matrixWorld).invert().multiply(m), p = V(), q = Q(), s = V(); M.decompose(p, q, s); return { p, q, s }; };
      const hung = () => { hangerParent.updateWorldMatrix(true, false); keloGroup.updateMatrixWorld(true); return inHis(new THREE.Matrix4().copy(hangerParent.matrixWorld).multiply(new THREE.Matrix4().compose(home.p, home.q, home.s))); };
      const neck = () => { keloGroup.updateMatrixWorld(true); return keloGroup.worldToLocal(keloBody.localToWorld(V().set(0, 0.55, 0.36))); }, chest = () => { const n = neck(); return V().set(0, n.y - 0.55 + LA_HELD_OUT.y - top, LA_HELD_OUT.z); };
      // (before him it hangs square to him, whichever of its two sides he took it by; back to the hook the same way round: it turned right over in his hands)
      const square = q => { const f = V().set(0, 0, 1).applyQuaternion(q); return Q().setFromAxisAngle(V().set(0, 1, 0), f.z < 0 ? Math.PI : 0); };
      const lay = (A, B, e, dip = 0) => { node.position.lerpVectors(A.p, B.p, e); node.position.y -= dip * Math.sin(Math.PI * e); node.quaternion.copy(A.q).slerp(B.q, e); node.scale.lerpVectors(A.s, B.s, e); };
      const gathered = q => { const n = neck(), s = V().set(0.8, LA_GATHER, 1); return { p: V().set(0, n.y - top * LA_GATHER, n.z), q, s }; };
      if (typeof setKeloReach === 'function') { setKeloReach(hands, 120000, { held: true }); keloReach.walk = true; }
      try {
        if (on) {
          await laWait(600);
          const from = hung(); keloGroup.attach(node); const out = { p: chest(), q: (node.userData.square = square(from.q)), s: V().set(1, 1, 1) };
          await laEase(1000, e => lay(from, out, e, 0.16));
          if (step) await step();
          const g = gathered(out.q); await laEase(800, e => lay({ ...out }, g, e));
          swap(); laTopPull(LA_GATHER); node.visible = false; over('hem');
          await laEase(1300, e => { was.k = Math.min(1, e * 4); laTopPull(LA_GATHER + (1 - LA_GATHER) * e); });
          await laWait(250);
        } else {
          H.by = 'hem'; await laWait(700);
          await laEase(1200, e => laTopPull(1 - (1 - LA_GATHER) * e));
          const q = node.userData.square || square(hung().q), g = gathered(q), out = { p: chest(), q, s: V().set(1, 1, 1) };
          keloGroup.add(node); lay(g, g, 0); node.visible = true; swap(); over('shoulders');
          await laEase(900, e => { was.k = Math.min(1, e * 4); lay(g, out, e); });
          if (step) await step();
          const back = hung(), held = { p: node.position.clone(), q: node.quaternion.clone(), s: node.scale.clone() };
          await laEase(1000, e => lay(held, back, e, 0.16));
          hangerParent.attach(node); node.position.copy(home.p); node.quaternion.copy(home.q); node.scale.copy(home.s);
        }
      } finally {
        if (typeof clearKeloReach === 'function') { clearKeloReach(hands); keloReach.walk = false; }
        if (node.parent === keloGroup) { hangerParent.add(node); node.position.copy(home.p); node.quaternion.copy(home.q); node.scale.copy(home.s); if (on) node.visible = false; }   // (on him now, or called away in the middle of it)
      }
    }
async function laShopTryOn(shop, item, S) {
      const tryT0 = Date.now();
      const st = shop.stock, inner = st.group.parent, F = shop.fitting;
      if (!st.ready) await Promise.race([st.loaded, laWait(8000)]);
      const spot = shop.browse.find(b => b.items.includes(item.id));
      const slot = spot && st.ready ? laGarmentSlotFor(st, item.id, spot.reach) : null;
      const booth = slot ? laFittingBooth(shop) : null;
      if (!slot || !booth || typeof setCarriedObject !== 'function') return null;
      const W = (x, y, z) => { inner.updateMatrixWorld(true); return inner.localToWorld(new THREE.Vector3(x, y, z)); };
      const H = LA_GARMENT_SIZE[slot.kind].h * LA_U, yawOf = ry => laShopYaw(shop, ry);
      const focus = async (p, ms) => { const fn = () => p; if (typeof setKeloFocus === 'function') setKeloFocus(fn); await laWait(ms); if (typeof clearKeloFocus === 'function') clearKeloFocus(fn); };
      // to the rack, and a look at it
      const way = spot.via ? spot.via : laAisleWay(shop, spot);
      await laWalkLocal([...way.map(v => S(v.x, v.z)), S(spot.x, spot.z)]);
      laFace(yawOf(spot.faceY));
      const hook = W(slot.x, slot.y, slot.z);
      await focus(hook, 900);
      // (called away before he has it in his hands: another time)
      if (laCalledHome()) return { bought: null, back: way };
      // off the rail, on its hanger, into his hands
      const obj = await laStockTake(st, slot);
      state.speechBubble = `${item.name}, ${walletMoney(item.price)}. I'll try it on.`;
      await laWait(1300);
      // to a fitting room: the curtain drawn aside, in, and closed behind him
      booth.busy = true;
      try {
        state.moodTitle = `Trying on a ${item.wear.kind} at ${shop.name}`;
        await laWalkLocal(laFittingWayIn(shop, spot, booth).map(v => S(v.x, v.z)));
        laFace(yawOf(Math.PI));
        await laDrawCurtain(booth, true);
        await laWalkLocal([S(booth.x, booth.z)]);
        laFace(yawOf(0));
        await laDrawCurtain(booth, false);
        // the hanger on the hook (he faces the side wall)
        laFace(yawOf(-Math.PI / 2));
        await laWait(350);
        const hk = W(booth.hook.x, booth.hook.y, booth.hook.z), middle = [S(booth.x, booth.z)];
        const roomAt = { ...indoorTrip.pos };
        await laStepNear(hk);   // (up to it, his hands get there: the hanger was 22 to 30 cm off them)
        setCarriedObject(null, 0, { to: new THREE.Vector3(hk.x, hk.y - H, hk.z), parent: inner, placed: () => {} });
        await laWait(1000);
        // the garment off the hanger and onto him
        const gn = obj.getObjectByName('Garment');
        gn.userData.popOk = 'on him now';
        await laGarmentMove(gn, obj.getObjectByName('Hanger').parent, true, () => { laTrying = { shopId: shop.id, id: item.id, wear: item.wear }; laDressKelo(); },
          async () => { await laStepBack(roomAt); laFace(yawOf(Math.PI)); await laWait(700); });
        // in the mirror
        laFace(yawOf(Math.PI));
        state.speechBubble = 'Let me see…';
        await focus(W(booth.x, laM(1.2), booth.back), 1800);
        // a proper try-on (js/jobtimes.js la.shop.tryon): he turns this way and that in the mirror, checks the
        // fit at the shoulders and the back, until the job's time is used
        for (let k = 0; k < 40 && (typeof laJobLeft === 'function' ? laJobLeft('la.shop.tryon', tryT0) : 0) > 0; k++) {
          laFace(yawOf(Math.PI + (k % 3 - 1) * 0.45));
          if (k % 4 === 2) state.speechBubble = ['The shoulders sit right…', 'And from the side?', 'Hmm, the length…'][k % 3];
          await laWait(2500 + Math.random() * 2000);
        }
        laFace(yawOf(Math.PI));
        const like = walletCanAfford(item.price) && Math.random() < 0.7;
        state.speechBubble = like ? `I like it. I'll keep it on.` : `Not quite me. It goes back.`;
        await laWait(900);
        const toHook = async () => { laFace(yawOf(-Math.PI / 2)); await laWait(500); await laStepNear(hk); await laWait(300); };
        // off again before the mirror, and back on its hanger; then the hanger off the hook
        if (!like) await laGarmentMove(gn, obj.getObjectByName('Hanger').parent, false, () => { laTrying = null; laDressKelo(); }, toHook);
        else await toHook();
        if (typeof keloHandoffForget === 'function') keloHandoffForget(obj);
        setCarriedObject(obj, 0, { from: new THREE.Vector3(hk.x, hk.y + (typeof keloHandoffMeasure === 'function' ? keloHandoffMeasure(obj).hoBottom * obj.scale.y : -H), hk.z) });
        await laWait(1100);
        // out of the booth
        await laWalkLocal(middle);
        laFace(yawOf(0));
        await laDrawCurtain(booth, true);
        await laWalkLocal([S(booth.x, booth.front + laM(0.9))]);
        laCurtainTo(booth, false).catch(() => {});
        state.moodTitle = `In ${shop.name}`;
        if (like) {
          // to the cash wrap: pay, the empty hanger left on the counter, and keep it on
          const c = shop.counter, cv = c.via || laAisleWay(shop, c);
          await laWalkLocal([S(booth.x, F.cross), ...cv.map(v => S(v.x, v.z)), S(c.x, c.z)]);
          laFace(yawOf(c.faceY));
          const till = W(c.x, LA_CURB + 1.15, c.z + (c.faceY === 0 ? 1.1 : -1.1));
          { await laStepNear(till, 0.62); const letGo = await laReachCarrying(laInReach(till)); await focus(till, 650); await letGo(); }
          if (walletSpend(item.price, `${item.name} (${shop.name})`, 'la-shop')) {
            laTillSound();
            const bought = { id: item.id, name: item.name, kind: item.kind, price: item.price, shop: shop.name, at: Date.now(), wear: item.wear, category: item.category || null };
            const L = laState();
            L.bag.push(bought); L.bought.unshift(bought); if (L.bought.length > 120) L.bought.length = 120;
            laTrying = null;
            laWearNow(bought);
            // (it stays on the counter till he comes in another time: it was tidied away in his sight)
            setCarriedObject(null, 0, { to: W(c.x, laM(1.06), c.z + (c.faceY === 0 ? 0.9 : -0.9)), parent: inner, placed: o => { shop.hanger = o; } });
            state.speechBubble = `Thank you! I'm wearing it out.`;
            if (Array.isArray(state.diaryEntries)) state.diaryEntries.unshift({ time: 'In LA', location: shop.name + ', Los Angeles', mood: '🛍️ Bought something',
              vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, at ${shop.name} in LA I tried on ${item.name} in the fitting room, liked it and bought it for ${walletMoney(item.price)} with money I earned myself. I wore it out of the shop.` });
            await laWait(900);
            return { bought, back: cv };
          }
          // (could not pay after all: it comes off, back on its hanger, and back to the rack from here)
          state.speechBubble = `Oh, I can't pay for it after all.`;
          laTrying = null; laDressKelo();
          gn.visible = true; obj.getObjectByName('Hanger').parent.attach(gn);
          if (typeof keloHandoffForget === 'function') keloHandoffForget(obj);
          if (gn.userData.home) { gn.position.copy(gn.userData.home.p); gn.quaternion.copy(gn.userData.home.q); gn.scale.copy(gn.userData.home.s); }
          await laWalkLocal([...cv.slice().reverse().map(v => S(v.x, v.z)), S(spot.x, F.cross)]);
        } else await laWalkLocal([S(booth.x, F.cross), S(spot.x, F.cross)]);
        // back to the rack, the hanger on the rail where it came from
        await laWalkLocal([S(spot.x, spot.z)]);
        laFace(yawOf(spot.faceY));
        await laWait(250);
        await new Promise(done => {
          setCarriedObject(null, 0, { to: new THREE.Vector3(hook.x, hook.y - H, hook.z), parent: inner, placed: o => {
            // its rail slot takes it as it was left (no jump), and the copy in the world goes
            o.updateMatrixWorld(true);
            const m = new THREE.Matrix4().copy(inner.matrixWorld).invert().multiply(o.matrixWorld);
            slot.m = m.elements.slice(); laGarmentSlotShow(st, slot, true);
            if (o.parent) o.parent.remove(o);
            o.traverse(c => { if (c.isMesh) { c.geometry.dispose(); if (c.material.dispose) c.material.dispose(); } });
            done();
          } });
          setTimeout(done, 3000);
        });
        state.speechBubble = 'Back on the rack.';
        await laWait(600);
        return { bought: null, back: way };
      } finally {
        booth.busy = false;
        if (laTrying && laTrying.id === item.id) { laTrying = null; laDressKelo(); }
      }
    }

// From where he stands to a spot in the shop: back to the shop's middle aisle (the line through its door),
// along it, then straight across to the spot (the fixtures stand either side of the aisle)
function laAisleWay(shop, to) {
      const here = laShopToLocalInv(shop, laHere()), ax = (shop.aisleX !== undefined ? shop.aisleX : shop.entryIn.x);
      // (shops with fixtures across their depth have a cross aisle at crossZ to get round them)
      // (the first point depends on where he started: marked, so a way back out leaves it out and keeps to the aisle)
      if (shop.crossZ !== undefined) return [{ x: here.x, z: shop.crossZ, start: true }, { x: ax, z: shop.crossZ }, { x: ax, z: to.z }];
      return [{ x: ax, z: here.z, start: true }, { x: ax, z: to.z }];
    }
// A treat eaten on the spot (ice cream): fuller and happier
function laEatTreat(item) {
      state.fullness = Math.min(100, (state.fullness || 0) + (item.fill || 12));
      state.happiness = Math.min(100, (state.happiness || 0) + 5);
    }

// The roof of the building he is in is hidden so the camera sees him inside; back on as he leaves
// (off for the lens only: roof and front are as solid as before, js/solid.js)
// Off for the lens it still keeps the sun out: a copy that is not seen and only throws its shadow stands in for it (the sun
// lay in hard patches on the floor of a closed room, BUG-740)
function laShellShade(o) {
      if (o.userData.shade !== undefined || !o.parent || typeof o.updateWorldMatrix !== 'function') return o.userData.shade ? o.parent.getObjectByName(o.userData.shade) : null;
      const pos = [], P = new THREE.Vector3(), M = new THREE.Matrix4(), back = new THREE.Matrix4();
      o.updateWorldMatrix(true, true); back.copy(o.parent.matrixWorld).invert();
      o.traverse(q => {
        const m = q.isMesh && !q.isInstancedMesh && [].concat(q.material)[0], p = m && q.geometry.attributes.position;
        if (!p || (m.transparent && m.opacity < 0.9)) return;
        const x = q.geometry.index, n = x ? x.count : p.count; M.multiplyMatrices(back, q.matrixWorld);
        for (let k = 0; k < n; k++) { P.fromBufferAttribute(p, x ? x.getX(k) : k).applyMatrix4(M); pos.push(P.x, P.y, P.z); }
      });
      if (!pos.length) { o.userData.shade = ''; return null; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      s.name = o.userData.shade = 'la-shell-shade-' + o.id; s.castShadow = true; s.visible = false; s.raycast = () => {};
      Object.assign(s.userData, { laKeep: true, castLocked: true, solidPass: 'only a shadow', keloStandIn: true });
      if (typeof LA_LAYER !== 'undefined') s.layers.enable(LA_LAYER);
      o.parent.add(s); return s;
    }
function laShellShow(r, on) { for (const o of [r.roof, r.frontExtra]) if (o) { const s = on && !o.userData.shade ? null : laShellShade(o); if (s) s.visible = !on; o.visible = on; o.userData.solidKept = !on; } }
function laShowRoomOf(shop, inside) {
      const r = (laWorld.roofs || []).find(x => x.group === (shop.g || shop.frame));
      if (r) laShellShow(r, !inside);
      laWorld.inside = inside ? shop.id : null;
      // the follow view looks down into the room while he is in it, then hands back to the usual view
      laTrip.room = inside ? shop : null; shop.shellKept = false;
      if (!inside) { laTrip.camCur = null; if (typeof exploreSyncFromCamera === 'function' && typeof exploreCam !== 'undefined' && exploreCam.ready) try { exploreSyncFromCamera(); } catch (e) {} }
      if (typeof laInteriorLight === 'function') laInteriorLight(inside ? shop : null);
    }

// The room he is in, for the sun's shadow box (js/realism.js): its middle and how far its corners are from it. A shop is up to 90 units
// wide, the box round him 48 to 92: beyond it nothing throws a shadow, and the sun lay in slanted patches on the walls under a closed roof
function laShadowRoom() {
      const s = typeof laTrip !== 'undefined' && laTrip.phase === 'la' ? laTrip.room : null, g = s && (s.g || s.frame);
      if (!g || !(s.sunAt || (laWorld && laWorld.roofs || []).some(r => r.group === g && r.D))) return null;   // (sunAt: the room's own box, where its group is a whole lot: Pacific Motors)
      const R = s.sunBox || (s.sunBox = (() => { const b = s.sunAt || s.camBox || (s.camBox = new THREE.Box3().setFromObject(g)), c = b.getCenter(new THREE.Vector3()), v = b.getSize(new THREE.Vector3()); return { x: c.x, z: c.z, r: Math.min(90, Math.ceil((Math.hypot(v.x, v.z) / 2 + 4) / 6) * 6) }; })());
      return R;
    }

// Following him over his shoulder, the roof and the front are on again as soon as the lens is in the room with him, and stay
// on until the visit or the view ends; until then they are off as before, to look in at him
let laShellAt = 0;
function laRoomShellFrame() {
      const now = performance.now(), dt = Math.min(0.1, (now - laShellAt) / 1000);
      laShellAt = now;
      const s = laTrip.room;
      if (!s || !laRoomFollows(s)) return;
      const g = s.g || s.frame, rs = (laWorld.roofs || []).filter(x => x.group === g);
      if (!rs.length) return;
      const b = s.camBox || (s.camBox = new THREE.Box3().setFromObject(g)), m = 0.3;
      const kept = fcamLensInRoom(b.min.x + m, b.max.x - m, b.min.z + m, b.max.z - m, b.max.y, Boolean(s.shellKept));
      // (one lamp stands for all the ceiling's panels, in the middle of the room: with it in front of him his back, which is
      // what this view sees, was black. It is the panels over him and the lens that light that, so it is up there, eased)
      const L = laWorld.roomLight;
      if (kept && L && !s.ownLight && L.intensity > 0) {
        const p = fcamView.p, k = indoorTrip.pos, e = 1 - Math.exp(-2 * dt);
        const x = Math.max(b.min.x + 1, Math.min(b.max.x - 1, p.x + (p.x - k.x) * 0.3)) - LA_ORIGIN.x, z = Math.max(b.min.z + 1, Math.min(b.max.z - 1, p.z + (p.z - k.z) * 0.3)) - LA_ORIGIN.z;
        L.position.x += (x - L.position.x) * e; L.position.z += (z - L.position.z) * e;
      }
      if (kept === Boolean(s.shellKept)) return;
      s.shellKept = kept;
      if (!kept) laInteriorLight(s);
      rs.slice(0, 1).forEach(r => laShellShow(r, kept));
    }

// A model of something he bought (for his hands and, at home, the Storehouse): the game's own item
// models where it knows the thing, a small wrapped box otherwise
function laItemModel(item) {
      let m = null;
      try { if (typeof buildItemModel3D === 'function') m = buildItemModel3D(item.model || item.name, { label: false }); } catch (e) { m = null; }
      if (m) return m;
      m = new THREE.Group();
      const label = ((item.model || '') + ' ' + (item.name || '')).toLowerCase();
      const col = (item.wear && item.wear.color) || item.color || 0xd97706;
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.3 });
      const light = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.8 });
      if (/shirt|jacket|hoodie|tee|sweater|dress|coat|apparel/.test(label) || item.category === 'clothing') {
        // shopping bag + folded garment with collar
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.16), light); bag.castShadow = true; m.add(bag);
        const fold = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.18), mat); fold.position.y = 0.14; m.add(fold);
        [-0.08, 0.08].forEach(hx => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), dark); h.position.set(hx, 0.15, 0); m.add(h); });
      } else if (/glass|shade|sunglass|hat|cap|beanie/.test(label) || item.kind === 'wear') {
        if (/glass|shade/.test(label)) {
          [-0.08, 0.08].forEach(lx => { const lens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.03), dark); lens.position.set(lx, 0.04, 0.05); m.add(lens); });
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.03), gold); bridge.position.set(0, 0.07, 0.05); m.add(bridge);
        } else {
          const crown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat); m.add(crown);
          const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 14), mat); brim.position.y = 0.01; m.add(brim);
        }
      } else if (/laptop|phone|tablet|headphone|camera|speaker|byte|tech/.test(label)) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), dark); body.castShadow = true; m.add(body);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.8 }));
        scr.position.set(0, 0.11, -0.1); scr.rotation.x = -0.2; m.add(scr);
      } else if (/coffee|cup|tea|latte|drink|smoothie|cone|ice|gelato|snack|churro/.test(label) || item.kind === 'food') {
        if (/cone|ice|gelato/.test(label)) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.8 }));
          cone.rotation.x = Math.PI; cone.position.y = 0.04; m.add(cone);
          const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mat); scoop.position.y = 0.16; m.add(scoop);
        } else {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.2, 12), light); cup.position.y = 0.1; m.add(cup);
          const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.064, 0.08, 12), mat); sleeve.position.y = 0.09; m.add(sleeve);
          const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), dark); lid.position.y = 0.21; m.add(lid);
        }
      } else if (/surf|board|skate|wax/.test(label)) {
        const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 10), mat);
        board.scale.z = 0.22; board.rotation.z = 0.15; board.castShadow = true; m.add(board);
      } else if (/trophy|star|award|lamp|vase|souvenir/.test(label)) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 12), dark); base.position.y = 0.04; m.add(base);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.14, 10), gold); stem.position.y = 0.14; m.add(stem);
        const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), gold); top.position.y = 0.26; m.add(top);
      } else {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.22), mat);
        box.castShadow = true; m.add(box);
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.05, 0.23), gold);
        ribbon.position.y = 0.02; m.add(ribbon);
      }
      return m;
    }

// --- Home with him --------------------------------------------------------------------------------------
// Bought things become his like anything else he owns: wearables, gadgets, decor and souvenirs go in his
// belongings and to the Storehouse to be put away; a vehicle is parked at home. A note in his diary.
function laDeliverPurchase(it) {
      const name = String(it.name || '').slice(0, 80);
      if (!name) return;
      const cat = it.category || (typeof categorizeItem === 'function' ? categorizeItem(name, it.kind === 'toy' ? 'toy' : 'other') : 'other');
      if (it.kind === 'vehicle') {
        if (!state.toolInventory.includes(name)) state.toolInventory.unshift(name);
        if (typeof registerVehicle === 'function') registerVehicle(name);
      } else if (it.kind === 'toy' || cat === 'toy') {
        state.toys.unshift({ name, emoji: '🎁', from: 'LA' });
        state.unstoredItems.push(name);
      } else {
        state.belongings.unshift({ name, category: cat, emoji: it.kind === 'wear' ? '🕶️' : '🛍️', from: `${it.shop || 'a shop'} in LA` });
        state.unstoredItems.push(name);
      }
      if (it.kind === 'wear') { const L = laState(); L.wardrobe = L.wardrobe || []; if (!L.wardrobe.some(w => w.id === it.id)) L.wardrobe.push({ id: it.id, name, wear: it.wear }); }
    }

// --- Wearables: hats, glasses and the like on his head, from the LA shops -------------------------------------
// state.la.wardrobe [{ id, name, wear: { slot, kind, color } }], state.la.wearing { slot: id }
function laWearNow(it) {
      const L = laState();
      L.wardrobe = L.wardrobe || [];
      if (!L.wardrobe.some(w => w.id === it.id)) L.wardrobe.push({ id: it.id, name: it.name, wear: it.wear });
      L.wearing = L.wearing || {};
      if (it.wear) L.wearing[it.wear.slot] = it.id;
      laDressKelo();
    }
// What he has just bought and holds goes up to where it is worn, by his hands, and is on him from there (it was on his head
// at once, and in his hands still until the door)
async function laPutOn(it) {
      const held = typeof carriedObject !== 'undefined' ? carriedObject : null, slot = it.wear && it.wear.slot, up = { head: 0.5, eyes: 0.32, ears: 0.3, neck: 0 }[slot];
      if (!held || up === undefined || typeof keloHead === 'undefined' || !keloHead || typeof setCarriedObject !== 'function') return laWearNow(it);
      let on = false;
      const wear = () => { if (!on) { on = true; laWearNow(it); } };
      keloHead.updateMatrixWorld(true);
      await new Promise(done => {
        const to = keloHead.localToWorld(new THREE.Vector3(0, up, slot === 'eyes' ? 0.36 : 0.3));
        held.userData.popOk = 'on him now';
        setCarriedObject(null, 0, { to, placed: o => { if (o.parent) o.parent.remove(o); wear(); done(); } });
        setTimeout(done, 3000);
      });
      wear();
    }
let laDressed = { group: null, sig: '' }, laStageCostume = null;
function laSetStageCostume(wearList) {
      laStageCostume = Array.isArray(wearList) && wearList.length ? wearList : null;
      laDressKelo();
    }
// A top he has on in a fitting room, not paid for: { shopId, id, wear }. Shown only while he is in that shop, and
// never saved (a reload or a trip cut short leaves him in what he owns).
let laTrying = null;
function laUndress() {
      if (laDressed.group && laDressed.group.parent) laDressed.group.parent.remove(laDressed.group);
      (laDressed.extra || []).forEach(([, o]) => { if (o.parent) o.parent.remove(o); });
      laDressed = { group: null, sig: '', extra: [] };
    }
function laDressKelo() {
      if (typeof keloHead === 'undefined' || !keloHead) return;
      // (with the expansion off, nothing of it is on him)
      if (!laUnlocked()) { laUndress(); return; }
      const L = laState(), wearing = L.wearing || {}, ward = L.wardrobe || [];
      let list = laStageCostume
        ? laStageCostume.map((w, i) => ({ id: 'stage:' + (w.kind || i) + ':' + (w.color || ''), wear: w }))
        : Object.values(wearing).map(id => ward.find(w => w.id === id)).filter(Boolean);
      const trying = laTrying && typeof laWorld !== 'undefined' && laWorld && laWorld.inside === laTrying.shopId ? laTrying : null;
      if (trying && !laStageCostume) list = list.filter(w => !(w.wear && w.wear.slot === 'top')).concat([{ id: 'try:' + trying.id, wear: trying.wear }]);
      const body = typeof keloBody !== 'undefined' && keloBody ? keloBody : null;
      const skin = typeof keloEquippedSkinId === 'function' ? keloEquippedSkinId() : '';
      const sig = list.map(w => w.id).join('|') + '|' + keloHead.uuid + '|' + (body ? body.uuid : '') + '|' + skin;
      if (sig === laDressed.sig && laDressed.group && laDressed.group.parent === keloHead) return;
      laUndress();
      const g = new THREE.Group();
      g.name = 'la-wearables';
      const extra = [];
      list.forEach(w => {
        const wr = w.wear || {};
        if (wr.slot === 'top') { const t = laTopMeshes(wr); if (t) extra.push(...t); return; }
        const m = laWearableMesh(wr); if (m) g.add(m);
      });
      keloHead.add(g);
      extra.forEach(([parent, o]) => parent.add(o));
      laDressed = { group: g, sig, extra };
    }
// A top on his body (a tee or a jacket), cut to his own shape: the body follows his torso (and the top of his pelvis)
// a little proud of it, up to his shoulders, open at the neck; sleeves on his upper arms (a jacket's down to the
// cuffs). Returns [[the part of him it goes on, the piece]], or null without his body.
function laTopMeshes(w) {
      if (typeof keloBody === 'undefined' || !keloBody || typeof keloSkinShape !== 'function') return null;
      const S = keloSkinShape(typeof keloEquippedSkinId === 'function' ? keloEquippedSkinId() : 'classic'), T = S.torso || {}, P = S.pelvis, A = S.arm || {};
      const jacket = w.kind === 'jacket', off = jacket ? 0.024 : 0.014, col = w.color || 0xdddddd;
      const cloth = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, side: THREE.DoubleSide });
      const rib = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.8), roughness: 1 });
      const body = new THREE.Group(); body.name = 'la-top';
      const y0 = jacket ? -0.03 : 0.02, sx = T.sx || 1, sz = T.sz || 1;
      if (T.kind === 'box' || !T.profile) {
        // a square chest: the cloth goes right over it, round at the edges as cloth is, with a hem, a neck and a jacket's front (a bare sharp box, shorter than his chest, let the Taxi's bonnet out at the top)
        const H = (T.h || 0.62) + off + 0.012, W = (T.w || 0.48) + 2 * off, D = (T.d || 0.4) + 2 * off, h = H - y0, at = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; body.add(m); return m; };
        // (rows up his sides, round over his shoulders and in to his neck; round the corners; a little fuller at the hem, which is shut round his waist)
        const pw = c => Math.sign(c) * Math.pow(Math.abs(c), 0.26), wrap = (grow, rows) => (u, v) => { const [d, y] = rows(v), t = u * Math.PI * 2; return [(W / 2 - d + grow) * pw(Math.sin(t)), y, (D / 2 - d + grow) * pw(Math.cos(t))]; };
        at(new THREE.Mesh(keloGrid(56, 14, wrap(0, v => { const j = Math.round(v * 14), a = Math.max(0, j - 7) / 6 * Math.PI / 2; return j < 8 ? [-0.006 * (1 - j / 7), y0 + (H - 0.05 - y0) * j / 7] : j < 14 ? [0.05 * (1 - Math.cos(a)), H - 0.05 + 0.05 * Math.sin(a)] : [D / 2 - 0.09, H]; }), true), cloth), 0, 0, 0);
        at(new THREE.Mesh(keloGrid(56, 5, wrap(0.006, v => [[D / 2 - 0.06, y0 - 0.001], [0.004, y0 - 0.004], [-0.002, y0 + 0.004], [-0.002, y0 + 0.016], [0.004, y0 + 0.022], [0.02, y0 + 0.02]][Math.round(v * 5)]), true), rib), 0, 0, 0);
        at(new THREE.Mesh(new THREE.TorusGeometry(0.105 + off, 0.012, 6, 24).rotateX(Math.PI / 2), rib), 0, H + 0.002, 0).scale.z = 0.95;
        if (jacket) {
          at(new THREE.Mesh(keloRoundedBox(0.055, h - 0.07, 0.012, 0.01, 0.003), rib), 0, y0 + h / 2 - 0.01, D / 2);
          for (let k = 0; k < 5; k++) laCyl(body, 0.012, 0.012, 0.014, new THREE.MeshStandardMaterial({ color: 0xc69c4d, metalness: 0.8, roughness: 0.35 }), 0, y0 + 0.07 + k * (h - 0.15) / 4, D / 2 + 0.008, 10, { rx: Math.PI / 2, shadow: false });
          [-1, 1].forEach(sd => laBox(body, 0.09, 0.05, 0.012, rib, sd * 0.075, H - 0.045, D / 2 + 0.004, { rz: sd * 0.5, shadow: false }));
        }
      } else {
        const top = T.profile[T.profile.length - 1][1], yTop = Math.min(0.6, top - 0.05);
        const cut = y => Math.max(keloProfileR(T.profile, Math.max(0.02, y)), P && P.profile ? keloProfileR(P.profile, y) * (P.sx || 1) / sx : 0) + off;
        // over what stands a little proud of his chest too (studs, shards, a seam): the widest of him in each 3 cm, up to 6 cm more; what he carries on his back or what goes under a top (`under`, js/skins.js) does not count
        const out = new Float32Array(26), v = new THREE.Vector3(), slot = y => Math.max(0, Math.min(25, Math.round((y - y0) / 0.03)));
        keloBody.children.forEach(c => { const Q = c.name === 'keloModel' && c.geometry.attributes.position; if (!Q) return; c.updateMatrix(); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(c.matrix); if (v.y < y0 - 0.01 || v.y > yTop || v.z < -0.1 || Math.abs(v.x) > 0.27 && v.y > 0.42) continue; const k = slot(v.y), more = Math.hypot(v.x / sx, v.z / sz) + 0.008 - cut(v.y); if (more < 0.06 && more > out[k]) out[k] = more; } });
        const lie = Array.from(out, (_, k) => { let m = 0; for (let j = -4; j <= 4; j++) m = Math.max(m, (out[k + j] || 0) * (1 - 0.09 * Math.abs(j))); return m; }), r = y => cut(y) + lie[slot(y)];   // (it hangs from the widest places, no rolls)
        const pts = [];
        for (let y = y0; y < yTop; y += 0.03) pts.push(new THREE.Vector2(r(y), y));
        pts.push(new THREE.Vector2(r(yTop), yTop), new THREE.Vector2(0.105 + off, top - 0.005), new THREE.Vector2(0.06, top));   // (closed round his neck)
        const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), cloth); m.scale.set(sx, 1, sz); body.add(m);
        const hem = new THREE.Mesh(new THREE.TorusGeometry(r(y0), 0.012, 6, 36).rotateX(Math.PI / 2), rib); hem.position.y = y0 + 0.01; hem.scale.set(sx, 1, sz); body.add(hem);
        const neck = new THREE.Mesh(new THREE.TorusGeometry(0.105 + off, 0.012, 6, 24).rotateX(Math.PI / 2), rib); neck.position.y = top - 0.01; neck.scale.set(sx, 1, sz); body.add(neck);
        if (jacket) {
          // down the front: a placket with buttons, and a turned-down collar
          const fz = y => r(y) * sz;
          for (let k = 0; k < 5; k++) { const y = 0.08 + k * 0.1; laCyl(body, 0.012, 0.012, 0.014, new THREE.MeshStandardMaterial({ color: 0xc69c4d, metalness: 0.8, roughness: 0.35 }), 0, y, fz(y), 10, { rx: Math.PI / 2, shadow: false }); }
          const flap = [], fa = y0 + 0.03, fb = yTop - 0.03; for (let k = 0; k <= 16; k++) flap.push(new THREE.Vector2(r(fa + (fb - fa) * k / 16) + 0.004, fa + (fb - fa) * k / 16)); flap.unshift(new THREE.Vector2(flap[0].x - 0.012, fa)); flap.push(new THREE.Vector2(flap[flap.length - 1].x - 0.012, fb));
          const strip = new THREE.Mesh(new THREE.LatheGeometry(flap, 2, -0.055, 0.11), rib); strip.scale.set(sx, 1, sz); body.add(strip);   // (it lies on the cloth, in at his waist too)
          [-1, 1].forEach(sd => laBox(body, 0.09, 0.05, 0.012, rib, sd * 0.08, top - 0.04, r(top - 0.06) * sz * 0.75, { rz: sd * 0.5, rx: -0.5, shadow: false }));
        }
      }
      const out = [[keloBody, body]];
      // Sleeves, closed at the shoulder in every pose (BUG-248): on the arm a ball of cloth round the joint and the sleeve below it, on the body a yoke that
      // runs from the chest into that ball. A tee's sleeve is short; a jacket's goes over a second ball at the elbow down to his hand, and his own arm is
      // not drawn inside it (js/skins.js skinUnder), so nothing of a skin sticks through
      const arms = [[typeof keloLeftArm !== 'undefined' ? keloLeftArm : null, typeof keloLeftElbow !== 'undefined' ? keloLeftElbow : null],
        [typeof keloRightArm !== 'undefined' ? keloRightArm : null, typeof keloRightElbow !== 'undefined' ? keloRightElbow : null]];
      const up = A.upper || [0.07, 0.058], fore = A.fore || [0.064, 0.05], most = jacket ? 0.105 : 0.15, thin = r => Math.min(r, most);
      const ball = Math.max(thin(A.shoulder || 0.088), thin(up[0])) + off, bend = Math.min(jacket ? 0.09 : most, Math.max(up[1], fore[0], A.elbow || 0.056)) + off, wrist = Math.min(0.074, Math.max(fore[1], 0.045)) + off;   // (slim enough at the wrist for a welding glove over it)
      body.userData.sleeves = jacket ? 'long' : 'short';
      const turned = (P, seg = 20) => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(Math.max(0, q[0]), q[1])), seg);
      const round = (r, to, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = to + (Math.PI / 2 - to) * i / n; return [r * Math.cos(t), r * Math.sin(t)]; });   // from angle `to` up over the top
      arms.forEach(([sh, el]) => {
        if (!sh) return;
        const s = Math.sign(sh.position.x) || 1, X = Math.abs(sh.position.x), Y = sh.position.y, d = 0.045, a = new THREE.Vector3(s * 0.13, Y - 0.042, 0), c = new THREE.Vector3(s * (X - d), Y, 0);
        const r1 = Math.sqrt(ball * ball - d * d) + 0.004, r0 = Math.max(r1, thin(A.shoulder || 0.088) + 0.012 + off), L = a.distanceTo(c), yoke = new THREE.Mesh(turned([[0, 0], [r0, 0], [r0 * 0.6 + r1 * 0.4, L * 0.5], [r1, L], [0, L]]), cloth);
        yoke.name = 'la-yoke'; yoke.position.copy(a); yoke.rotation.z = Math.atan2(a.x - c.x, c.y - a.y); body.add(yoke);
        const end = jacket ? -KELO_UPPER_ARM + 0.01 : -0.14, rEnd = jacket ? bend * 0.97 : Math.max(thin(up[0]) + off, ball * 0.97);
        const sl = new THREE.Mesh(turned([...(jacket ? [[0, end]] : [[rEnd - 0.012, end + 0.02], [rEnd - 0.01, end]]), [rEnd, end], [(ball + rEnd) / 2 + 0.002, end * 0.5], ...round(ball, -0.15)]), cloth); sl.name = 'la-sleeve';
        out.push([sh, sl]);
        if (jacket && el) {
          const low = -KELO_FOREARM + 0.018, fs = new THREE.Mesh(turned([[0, low + 0.004], [wrist - 0.004, low], [wrist, low + 0.01], [wrist + (bend - wrist) * 0.3, low * 0.5], [wrist + (bend - wrist) * 0.55, low * 0.25], ...round(bend, -0.15)]), cloth);
          fs.name = 'la-sleeve'; out.push([el, fs]);
          const cuff = new THREE.Mesh(new THREE.TorusGeometry(wrist, 0.01, 6, 20).rotateX(Math.PI / 2), rib); cuff.position.y = low + 0.012; cuff.userData.cuff = true; out.push([el, cuff]);
        }
      });
      out.forEach(([, o]) => o.traverse(c => { if (c.isMesh) { c.castShadow = true; if (typeof LA_LAYER !== 'undefined') c.layers.enable(LA_LAYER); } }));
      return out;
    }
// A scarf or a bandana of soft cotton in its own colour (tools/blender/items/models/neck-scarf.py): folded to a band as it lies on the shelf
// and hangs over his hands (js/softness.js), or round his neck, knotted in front (it was a stiff disc in his hands, BUG-740)
const LA_SCARF = { folded: 'neck-scarf.glb', worn: 'neck-scarf-worn.glb', size: [0.5, 0.013, 0.101], neck: { x: 0, y: -0.03, z: 0.1 } };
const laIsScarf = w => w.kind === 'scarf' || w.kind === 'bandana';
function laNeckScarf(w, folded) {
      const g = new THREE.Group(), S = LA_SCARF.size, U = LA_U, mat = typeof surfaceMaterial === 'function' ? surfaceMaterial('cotton', w.color || 0x222222) : new THREE.MeshStandardMaterial({ color: w.color || 0x222222, roughness: 0.95 });
      const dress = o => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.layers.enable(LA_LAYER); } };
      const box = folded ? laBox(g, S[0] * U, S[1] * U, S[2] * U, mat, 0, S[1] * U / 2, 0) : laCyl(g, 0.2, 0.22, 0.1, mat, 0, 0.02, 0, 16);
      dress(box);
      if (typeof laItemGlb === 'function') laItemGlb(LA_SCARF[folded ? 'folded' : 'worn']).then(root => {
        if (!root || box.parent !== g) return;
        const m = root.clone(true); m.scale.setScalar(U); m.updateMatrixWorld(true);
        m.traverse(o => { if (o.isMesh && typeof surfaceUVs === 'function') o.geometry = surfaceUVs(o.geometry, 'cotton', { x: 1, y: 1, z: 1 }, 1); dress(o); });
        g.remove(box); box.geometry.dispose(); g.add(m);
      });
      return g;
    }
// Simple, readable shapes sized to his head (head top about 0.62 above the neck joint, face +z)
function laWearableMesh(w) {
      const col = new THREE.MeshStandardMaterial({ color: w.color || 0x222222, roughness: 0.55, metalness: w.metal ? 0.6 : 0.05 });
      const g = new THREE.Group();
      if (w.kind === 'fedora' || w.kind === 'hat') {
        laCyl(g, 0.36, 0.36, 0.03, col, 0, 0.66, 0, 24);
        laCyl(g, 0.22, 0.25, 0.2, col, 0, 0.77, 0, 20);
        laCyl(g, 0.255, 0.255, 0.05, new THREE.MeshStandardMaterial({ color: w.band || 0x7a2335 }), 0, 0.69, 0, 20);
      } else if (w.kind === 'tophat') {
        laCyl(g, 0.36, 0.36, 0.03, col, 0, 0.66, 0, 24);
        laCyl(g, 0.22, 0.22, 0.34, col, 0, 0.84, 0, 20);
        laCyl(g, 0.228, 0.228, 0.06, new THREE.MeshStandardMaterial({ color: w.band || 0xe11d48 }), 0, 0.7, 0, 20);
      } else if (w.kind === 'cap') {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), col);
        dome.position.y = 0.6; g.add(dome);
        laBox(g, 0.34, 0.025, 0.22, col, 0, 0.6, 0.3);
      } else if (w.kind === 'sunvisor') {
        // (a cloth band round his head and a peak, as the one off the shelf)
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.075, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xfaf2e6, roughness: 0.9, side: THREE.DoubleSide }));
        band.position.y = 0.5; g.add(band);
        const peak = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), col);
        peak.scale.z = 0.95; peak.position.set(0, 0.475, 0.16); peak.rotation.x = 0.12; g.add(peak);
      } else if (w.kind === 'sunglasses') {
        const lens = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.1, metalness: 0.5 });
        [-1, 1].forEach(s => laBox(g, 0.13, 0.08, 0.02, lens, s * 0.09, 0.34, 0.31));
        laBox(g, 0.36, 0.02, 0.02, col, 0, 0.37, 0.31);
      } else if (w.kind === 'visor') {
        const vmat = new THREE.MeshStandardMaterial({ color: w.color || 0x38bdf8, emissive: w.color || 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.85 });
        laBox(g, 0.38, 0.1, 0.04, vmat, 0, 0.35, 0.31, { shadow: false });
      } else if (w.kind === 'bandana' || w.kind === 'scarf') {
        g.add(laNeckScarf(w, false));
      } else if (w.kind === 'bowtie') {
        laBox(g, 0.11, 0.07, 0.03, col, -0.07, 0.03, 0.22, { rz: 0.22 });
        laBox(g, 0.11, 0.07, 0.03, col, 0.07, 0.03, 0.22, { rz: -0.22 });
        laBox(g, 0.04, 0.05, 0.04, col, 0, 0.03, 0.23);
      } else if (w.kind === 'badge') {
        const bmat = new THREE.MeshStandardMaterial({ color: w.color || 0xfacc15, emissive: w.color || 0xfacc15, emissiveIntensity: 0.35, metalness: 0.8, roughness: 0.25 });
        laCyl(g, 0.055, 0.055, 0.02, bmat, 0.14, -0.1, 0.24, 6, { rx: Math.PI / 2, shadow: false });
      } else if (w.kind === 'blush') {
        const pmat = new THREE.MeshStandardMaterial({ color: w.color || 0xfb7185, roughness: 0.7, transparent: true, opacity: 0.85 });
        [-1, 1].forEach(s => laCyl(g, 0.045, 0.045, 0.012, pmat, s * 0.15, 0.24, 0.295, 10, { rx: Math.PI / 2, shadow: false }));
      } else if (w.kind === 'star') {
        const smat = new THREE.MeshStandardMaterial({ color: w.color || 0xfde047, emissive: w.color || 0xfde047, emissiveIntensity: 0.4, roughness: 0.3 });
        laBox(g, 0.06, 0.06, 0.015, smat, 0.16, 0.25, 0.295, { rz: Math.PI / 4, shadow: false });
      } else if (w.kind === 'headphones') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20, Math.PI), col);
        band.position.y = 0.32; g.add(band);
        [-1, 1].forEach(s => laCyl(g, 0.08, 0.08, 0.06, col, s * 0.3, 0.3, 0, 12, { rz: Math.PI / 2 }));
      } else return null;
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.layers.enable(LA_LAYER); } });
      return g;
    }

// A shopping trip as an LA activity, for each shop
function laShopActivity(id, weight = 1) {
      if (LA_ACTIVITIES.some(a => a.key === 'shop:' + id)) return;
      LA_ACTIVITIES.push({
        key: 'shop:' + id, place: id,
        weight: W => (typeof laFrOpen === 'function' && !laFrOpen(id) ? 0 : W.shops && W.shops[id] && laShopChoices(W.shops[id]).length && !(typeof keloInventoryCrowded === 'function' && keloInventoryCrowded()) ? weight : weight * 0.25),
        async run(W) {
          const sit = id === 'motors' && LA_ACTIVITIES.find(a => a.key === 'motors:lounge');   // (what he wants there in one visit, without going out between)
          if (sit && laWantsToo(sit, W)) return laMotorsLounge(W, true);
          if (await laGoTo(id, W)) await laShopVisit(id);
        }
      });
    }

laOnReady(() => setTimeout(() => {
      // he wears what he chose in LA at home too
      try { if (state.la && state.la.wearing && Object.keys(state.la.wearing).length) laDressKelo(); } catch (e) {}
      const laDressTick = () => { try { if ((state.la && state.la.wearing && Object.keys(state.la.wearing).length) || laDressed.group) laDressKelo(); } catch (e) {} };
      if (typeof perfEvery === 'function') perfEvery(3000, laDressTick); else setInterval(laDressTick, 3000);
    }, 2000));

// One warm light that goes into whichever room he is in (rooms are lit from their ceilings): always in
// the LA world so the count of lights never changes (no shader rebuilds), off while he is outdoors
function laInteriorLight(shop) {
      const W = laWorld;
      if (!W) return;
      if (!W.roomLight) {
        W.roomLight = new THREE.PointLight(0xfff1dc, 0, 46, 1.1);
        W.roomLight.layers.enable(LA_LAYER);
        W.group.add(W.roomLight);
      }
      const L = W.roomLight;
      // (a room that carries its own light, like a lift cab, needs none from here)
      if (!shop || shop.ownLight) { laRoomWant = { power: 0, last: L.intensity }; return; }
      const r = (W.roofs || []).find(x => x.group === (shop.g || shop.frame));
      const D = r && r.D ? r.D : 14, H = shop.H || (r && r.H) || 6;
      // in the middle of the room, or where the room says (shop.lightAt: x and z in the room's own frame, y the
      // height in LA-local units); shop.lightPower its strength (0 for none)
      const at = shop.lightAt, c = laShopToLocal(shop, at ? at.x : 0, at ? at.z : -D / 2);
      // (half way up, so the walls get as much as the ceiling: close under it at three times the strength it burnt out the ceiling
      // and the upper walls, BUG-161)
      const w = laRoomWant = { x: c.x, y: at && at.y !== undefined ? at.y : Math.max(3.2, H * 0.6), z: c.z, last: L.intensity };
      // (a shop lit from inside already, js/lafronts.js laFrRooms, needs little more: enough to see him by)
      w.power = shop.lightPower !== undefined ? shop.lightPower : (W.frRooms || []).some(q => q.id === shop.id) ? 10 : 30;
      if (L.intensity < 0.3) L.position.set(w.x, w.y, w.z);
    }
LA_BUILDERS.push(function laRoomLight(W) { W.roomLight = new THREE.PointLight(0xfff1dc, 0, 46, 1.1); W.group.add(W.roomLight); });
// The station hall's fifteen ceiling lamps (js/lamap.js laHallInside) glow after dark, but nothing in the hall was lit by them
// (BUG-149). LA's one room light stands for them too whenever no room has it: up at the hall's ceiling, coming up with the
// dark, over him when he is in there, and down again with the distance, so it is never seen going on or off
const LA_HALL_LAMP = { power: 50, near: 45, far: 80, under: 1.6, deck: 0.7 };   // (deck: of its strength while he is up on the footbridge's deck, right under it)
let laHallLit = false;
// Where the room he goes into wants the light: it comes up there over a second, from the moment he goes for the door, and goes
// down as slowly when he leaves (BUG-178: it came on at once as he passed the door). Lit somewhere else, it goes down there
// first: it is never seen jumping. Whoever sets it by hand meanwhile (a shoot, js/lastudio.js) has it.
let laRoomWant = null;
function laRoomLightEase(L, dt) {
      const w = laRoomWant;
      if (!w) return false;
      if (Math.abs(L.intensity - w.last) > 1e-6) { laRoomWant = null; return false; }
      const e = 1 - Math.exp(-3.5 * dt), away = w.x === undefined ? 0 : Math.hypot(L.position.x - w.x, L.position.z - w.z), goal = away > 30 ? 0 : w.power;
      if (away > 30 && L.intensity < 0.3) L.position.set(w.x, w.y, w.z);
      else if (w.x !== undefined && away <= 30 && !(laTrip.room && laTrip.room.shellKept)) { L.position.x += (w.x - L.position.x) * e; L.position.y += (w.y - L.position.y) * e; L.position.z += (w.z - L.position.z) * e; }
      L.intensity += (goal - L.intensity) * e;
      if (Math.abs(goal - L.intensity) < 0.05) L.intensity = goal;
      w.last = L.intensity;
      if (goal === w.power && L.intensity === goal && (goal === 0 || Math.hypot(L.position.x - w.x, L.position.y - w.y, L.position.z - w.z) < 0.1 || (laTrip.room && laTrip.room.shellKept))) laRoomWant = null;
      return true;
    }
// Out of doors too, among the lamps of the places people go at night (BUG-161: their lamps glowed, but lit nothing): LA-local
// boxes, h the light's height. The light stands for the lamps nearest him and keeps to their box; no other light is made.
const LA_NIGHT_LAMP = { power: 13, near: 3, far: 26 };
function laNightPlaces(W) {
      if (W.nightPlaces) return W.nightPlaces;
      const P = W.nightPlaces = [], add = (key, h, y = 0) => { const l = typeof laLot === 'function' && laLot(key); if (l) P.push({ x0: l.x0, x1: l.x1, z0: l.z0, z1: l.z1, y: y + h }); return l; };
      const arc = add('pierShops', 9), shops = add('beachShops', 9);
      if (arc && shops) { P[1].x0 = arc.x0; const q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => laPierPt({ x: laSheet(165 + a * 110, 0).x, z: laSheet(0, 705 + b * 60).z })); P.push({ x0: Math.min(...q.map(p => p.x)), x1: Math.max(...q.map(p => p.x)), z0: Math.min(...q.map(p => p.z)), z1: Math.max(...q.map(p => p.z)), y: 10 }); }
      add('studioNorth', 10); add('studioSouth', 11); add('park', 9);
      const a = add('towerA', 10), d = add('towerD', 10); if (a && d) { a.x1 = d.x1; P.splice(-2, 2, { x0: a.x0, x1: d.x1, z0: a.z0, z1: d.z1, y: 10 }); }
      const o = add('officeTower', 10), c = add('cafe', 10); if (o && c) P.splice(-2, 2, { x0: o.x0, x1: c.x1, z0: o.z0, z1: c.z1, y: 10 });
      // (the boulevard's wide pavement before the four Hollywood shops: he walked the length of it nearly black, its lamps glowing beside him)
      const h1 = laLot('sunsetThreads'), h2 = laLot('starLane'); if (h1 && h2) P.push({ x0: h1.x0, x1: h2.x1, z0: h1.z1 + 1, z1: h1.z1 + 42, y: 9 });
      return P;
    }
function laHallLightFrame(t, dt) {
      if (typeof laTrip !== 'undefined' && laTrip.train && typeof laTrainLampBy === 'function') laTrip.train.cars.forEach(laTrainLampBy);   // (while it stands; on the way js/latrain.js laTrainPlace)
      const W = laWorld, L = W && W.roomLight, H = W && W.station && W.station.hall;
      if (!L || !H) return;
      if (laRoomLightEase(L, dt || 1 / 60)) { laHallLit = false; return; }
      const O = LA_ORIGIN, k = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos || camera.position;
      const away = p => Math.hypot(Math.max(H.x0 + O.x - p.x, 0, p.x - H.x1 - O.x), Math.max(H.z0 + O.z - p.z, 0, p.z - H.z1 - O.z)), d = Math.min(away(k), away(camera.position));
      let C = LA_HALL_LAMP, B = { x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1, y: LA_PLATFORM_Y + H.h - LA_HALL_LAMP.under }, off = d;
      if (off > 0 && typeof laSheet === 'function') {   // (not in the hall: the brighter of the hall and the nearest place out of doors)
        const px = k.x - O.x, pz = k.z - O.z; let best = null, bd = LA_NIGHT_LAMP.far;
        for (const p of laNightPlaces(W)) { const q = Math.hypot(Math.max(p.x0 - px, 0, px - p.x1), Math.max(p.z0 - pz, 0, pz - p.z1)); if (q < bd) { bd = q; best = p; } }
        const up = (c, q) => c.power * Math.max(0, Math.min(1, (c.far - q) / (c.far - c.near)));
        if (best && up(LA_NIGHT_LAMP, bd) > up(LA_HALL_LAMP, d)) { C = LA_NIGHT_LAMP; B = best; off = bd; }
      }
      const free = !laTrip.room && !laTrip.shot && off < C.far;
      // (a room took it, or it is far off: given back, dark unless the room has already set it)
      if (!free) { if (laHallLit) { laHallLit = false; if (!laTrip.room && !laTrip.shot) L.intensity = 0; } return; }
      const in3 = (v, a, b) => Math.max(a + 4, Math.min(b - 4, v)), y = B.y;
      // (up on the deck and the mezzanine it hung a hand over his hat and burnt floor, ceiling and him out: there it stays over the middle of the hall)
      const high = C === LA_HALL_LAMP ? Math.max(0, Math.min(1, (k.y - y + 8) / 4)) : 0, mix = (a, b) => a + (b - a) * high, x = mix(in3(k.x - O.x, B.x0, B.x1), (B.x0 + B.x1) / 2), z = mix(in3(k.z - O.z, B.z0, B.z1), (B.z0 + B.z1) / 2);
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, want = C.power * Math.max(0, Math.min(1, (dark - 0.1) / 0.4)) * Math.min(1, (C.far - off) / (C.far - C.near)) * (1 - high * (1 - LA_HALL_LAMP.deck));
      if (!laHallLit) { laHallLit = true; L.intensity = 0; L.position.set(x, y, z); }
      const e = 1 - Math.exp(-2 * (dt || 1 / 60));
      L.position.x += (x - L.position.x) * e; L.position.y += (y - L.position.y) * e; L.position.z += (z - L.position.z) * e;
      L.intensity += (want - L.intensity) * e;
    }

// A building's inside (fixtures, stock): kept out of the building's own merge, merged by itself after
// LA is built, and only drawn while the camera is near (or he is inside): far away it is just the shell
let laInteriorList = [];
function laInteriorGroup(parent, floorY) {
      const g = new THREE.Group();
      g.position.y = floorY;
      g.userData.laKeep = true;
      g.userData.laInterior = true;
      parent.add(g);
      laInteriorList.push(g);
      return g;
    }
function* laFinishInteriors(W) {
      // (called after all the buildings are built: their interiors are merged now, then shown by distance)
      W.interiors = laInteriorList.splice(0);
      // (under a roof: the sun never reaches in, so interiors cast no shadows; only the shop light lights them)
      for (const g of W.interiors) { g.traverse(o => { if (o.isMesh) o.castShadow = false; }); try { laMergeStatic(g); } catch (e) {} g.userData.wp = g.getWorldPosition(new THREE.Vector3()); yield; }
      // each roof (slab, ceiling, light panels) folded into a few meshes; it still hides as one when he goes in
      for (const r of (W.roofs || [])) if (r.roof && !r.roof.userData.laMerged) { r.roof.userData.laMerged = true; try { laMergeStatic(r.roof); } catch (e) {} yield; }
      if (typeof laLampPools === 'function') laLampPools(W);
      W.ticks.push(laRoomShellFrame);
      W.ticks.push(laHallLightFrame);
      let next = 0;
      W.ticks.push(t => {
        if (t < next) return;
        next = t + 0.4;
        const c = camera.position, k = indoorTrip.pos;
        W.interiors.forEach(g => {
          const p = g.userData.wp, dc = Math.hypot(p.x - c.x, p.z - c.z), dk = k ? Math.hypot(p.x - k.x, p.z - k.z) : 1e9;
          g.visible = dc < 70 || dk < 30; g.userData.solidKept = !g.visible;   // (still in his way: js/solid.js)
        });
      });
    }

// LA-local back into a shop's frame
function laShopToLocalInv(shop, p) {
      const g = shop.g || shop.frame, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), dx = p.x - g.position.x, dz = p.z - g.position.z;
      return { x: dx * c - dz * s, z: dx * s + dz * c };
    }
