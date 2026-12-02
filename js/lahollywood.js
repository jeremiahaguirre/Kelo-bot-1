// Kelo-bot-1 — js/lahollywood.js
// Hollywood Boulevard's four shops, from the owner's sheets A-101 (storefront elevations) and A-102
// (floor plans), on their lots along the north side of the Walk of Fame (C-102). Made-up names only.
//   Sunset Threads   clothes and looks: vintage art-deco boutique, maroon and gold trim, cream awning
//   Bright Byte      gadgets: dark steel and composite panels, big glazing, a blue neon sign
//   Casa Luz         decor: Spanish-colonial stucco, terracotta tiles, arches, wrought-iron grilles
//   Star Lane        souvenirs: Hollywood-deco neon marquee with a fan of coloured fins and a star
// Each is a real room he walks into (js/lashops.js does the buying): fixtures from the floor plan, a
// counter to pay at, and displays he reaches into.

const LA_SHOP_W = 28, LA_SHOP_D = 18.6;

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

// The side bays either side of a shop's front (sheet A-101: each storefront has bays beside its main front, so the
// boulevard reads as one continuous row): closed wings on the rest of the lot, in the shop's own materials, a lit
// display window, plinth, cornice and a small awning. Outside the shop (not enterable), behind the sidewalk.
function laShopWings(W, lot, Wd, D, o) {
      const ww = (lot.w - Wd) / 2 - 0.5;
      if (ww < 2.5) return;
      const g = new THREE.Group(); g.name = 'la-shop-wings';
      const H = o.h, Dw = Math.min(D - 2, lot.d - 1), z1 = lot.z1 - 0.3;
      const win = laWingWindowMat();
      [-1, 1].forEach(sd => {
        const cx = lot.cx + sd * (Wd / 2 + 0.25 + ww / 2);
        laBox(g, ww, H, Dw, o.wall, cx, H / 2, z1 - Dw / 2);
        laBox(g, ww + 0.1, 0.6, 0.25, o.trim, cx, 0.3, z1 + 0.1);
        laBox(g, ww - 1.6, 3.2, 0.08, win, cx, 2.5, z1 + 0.05, { shadow: false });
        [[ww - 1.2, 0.18, 0, 4.2], [ww - 1.2, 0.18, 0, 0.82]].forEach(([w, h, x, y]) => laBox(g, w, h, 0.2, o.trim, cx + x, y, z1 + 0.1));
        [-1, 1].forEach(e => laBox(g, 0.18, 3.6, 0.2, o.trim, cx + e * (ww / 2 - 0.6), 2.5, z1 + 0.1));
        laBox(g, ww + 0.3, 0.4, 0.6, o.trim, cx, H - 0.2, z1 + 0.15);
        if (o.awning) laBox(g, ww - 1.0, 0.08, 1.3, o.awning, cx, 4.7, z1 + 0.6, { rx: 0.32, shadow: false });
        if (o.extra) o.extra(g, cx, z1, ww, H);
      });
      laMergeStatic(g);
      W.group.add(g);
    }
// The wings' display glass: a warm lit shop window, glowing a little more after dark
let laWingWin = null;
function laWingWindowMat() {
      if (!laWingWin || laWingWin.userData.disposed) {
        laWingWin = new THREE.MeshStandardMaterial({ color: 0x66727e, roughness: 0.2, metalness: 0.2, emissive: 0xffe0b0, emissiveIntensity: 0.4 });
        laWingWin.addEventListener('dispose', () => { laWingWin.userData.disposed = true; });
      }
      return laWingWin;
    }

// --- Sunset Threads -------------------------------------------------------------------------------------
function laBuildSunsetThreads(W, lot) {
      const M = laMaterials(), Wd = LA_SHOP_W, D = LA_SHOP_D, H = 9.6, GF = 5.6;
      const maroon = new THREE.MeshStandardMaterial({ color: 0x6e1f2e, roughness: 0.6 }), maroonDark = new THREE.MeshStandardMaterial({ color: 0x4a1220, roughness: 0.6 });
      const gold = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.35, metalness: 0.75 }), cream = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.8, side: THREE.DoubleSide });
      const sh = laShopShell(W, { id: 'sunsetThreads', name: 'Sunset Threads', Wd, D, H, x: lot.cx, z: lot.z1, wall: maroon, inner: new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.9 }), floor: new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.7 }) });
      const g = sh.g;
      // the front: two display windows and a recessed gold door
      const front = new THREE.Group();
      laFrontWall(front, Wd, H, [{ x0: -11.2, x1: -3.2, y0: 0.8, y1: 4.6, glass: true }, { x0: -1.4, x1: 1.4, y0: 0, y1: 4.4 }, { x0: 3.2, x1: 11.2, y0: 0.8, y1: 4.6, glass: true }], maroon);
      // plinth, pilasters with gold capitals, frames
      laBox(front, Wd, 0.7, 0.14, maroonDark, 0, 0.35, 0.05);
      [-13.6, -2.3, 2.3, 13.6].forEach(x => { laBox(front, 0.7, GF, 0.3, maroonDark, x, GF / 2, 0.12); laBox(front, 0.85, 0.3, 0.38, gold, x, GF + 0.05, 0.14); });
      [[-11.2, -3.2], [3.2, 11.2]].forEach(([a, b]) => { [[a, 0.8, b - a, 0.1], [a, 4.6, b - a, 0.1]].forEach(([x, y, w]) => laBox(front, w, 0.12, 0.12, gold, (a + b) / 2, y, 0.05)); [a, b].forEach(x => laBox(front, 0.12, 3.8, 0.12, gold, x, 2.7, 0.05)); });
      // the gold door frame (posts and a head) with the door standing open against the recess
      [-1.45, 1.45].forEach(x => laBox(front, 0.12, 4.6, 0.12, gold, x, 2.3, -0.9)); laBox(front, 3.0, 0.2, 0.12, gold, 0, 4.5, -0.9);
      laBox(front, 0.06, 4.3, 1.3, laMaterials().glass, 1.32, 2.15, -0.25, { shadow: false });
      // door recess sides and soffit
      [-1.45, 1.45].forEach(x => laBox(front, 0.1, 4.4, 0.9, maroonDark, x, 2.2, -0.45));
      // the awning: cream, sloping out over the ground floor, with a scalloped valance and the shop's name
      const aw = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 3, 2.1), cream);
      aw.position.set(0, GF - 0.45, 0.95); aw.rotation.x = -1.05; aw.castShadow = true; front.add(aw);
      const name = laSignPlane('SUNSET THREADS', 13, 1.0, { bg: '#efe3c8', fg: '#7a2335', family: 'Georgia, serif' });
      name.position.set(0, GF - 0.25, 1.2); name.rotation.x = -1.05 + Math.PI / 2 - Math.PI / 2; name.rotation.x = -0.5; front.add(name);
      const sub = laSignPlane('— CLOTHES & APPAREL —', 9, 0.45, { bg: '#efe3c8', fg: '#7a2335', family: 'Georgia, serif' });
      sub.position.set(0, GF - 1.05, 1.74); front.add(sub);
      laBox(front, Wd - 3, 0.42, 0.04, cream, 0, GF - 1.05, 1.72, { shadow: false });
      // frieze with ornament, gold cornice and the parapet
      const frieze = laSignPlane('❦  ❦  ❦  ❦  ❦  ❦  ❦', Wd - 4, 1.0, { bg: '#efe3c8', fg: '#b08a3a' });
      frieze.position.set(0, 7.8, 0.06); front.add(frieze);
      laBox(front, Wd - 3.6, 0.12, 0.16, gold, 0, 7.25, 0.06); laBox(front, Wd - 3.6, 0.12, 0.16, gold, 0, 8.35, 0.06);
      laBox(front, Wd + 0.4, 0.35, 0.6, gold, 0, H - 0.4, 0.1);
      laBox(front, Wd + 0.2, 0.5, 0.4, maroonDark, 0, H + 0.2, 0);
      // sconces
      [-12.4, 12.4].forEach(x => { laBox(front, 0.25, 0.5, 0.2, gold, x, 3.6, 0.35); laBox(front, 0.18, 0.3, 0.12, laShopLampMat(), x, 3.75, 0.45, { shadow: false }); });
      g.add(front);
      // Inside (A-102): window platforms with mannequins, merchandise tables, two round racks, wall racks,
      // the cash wrap, three fitting rooms (back right) and the back stock room (back left)
      const cl = [0x7a2335, 0xc9a14a, 0x1f2937, 0xe5d3b3, 0x445e7a, 0x8a3b4b].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
      const F = sh.F;
      const inner = laInteriorGroup(g, F);
      [-7.2, 7.2].forEach(x => { laBox(inner, 6.5, 0.4, 1.8, maroonDark, x, 0.2, -1.2); laMannequin(inner, x - 1.6, -1.3, 0.3, cl[0], 0.4); laMannequin(inner, x + 1.6, -1.3, -0.3, cl[1], 0.4); });
      laDisplayTable(inner, -5.2, -7.0, 2.6, 1.4, maroon, cl);
      laDisplayTable(inner, 5.2, -7.0, 2.6, 1.4, maroon, cl);
      laRoundRack(inner, -5.5, -10.6, cl);
      laRoundRack(inner, 5.5, -10.6, cl);
      [-1, 1].forEach(sd => { laBox(inner, 0.5, 3.2, 10, maroon, sd * (Wd / 2 - 0.65), 1.6, -9); laClothesRun(inner, sd * (Wd / 2 - 1.0), -4.5, sd * (Wd / 2 - 1.0), -13.5, 2.1, cl); });
      // cash wrap: an L-shaped maroon counter
      laCounter(inner, -2.6, -14.4, 3.6, 0.9, 0, maroon, gold);
      laBox(inner, 0.9, 1.0, 2.2, maroon, -4.85, 0.5, -13.9);
      // fitting rooms (back right) and the stock room (back left)
      laBox(inner, 0.15, 3.2, 4.6, maroonDark, 7.5, 1.6, -16.2);
      [8.9, 10.6, 12.3].forEach(x => { laBox(inner, 0.12, 3.2, 3.4, maroonDark, x + 0.85, 1.6, -16.8); const cur = laBox(inner, 1.5, 2.6, 0.04, cl[1], x, 1.4, -15.0); });
      laBox(inner, 10, 3.4, 0.15, maroonDark, -9, 1.7, -15.6);
      const st = laSignPlane('STOCK', 1.6, 0.4, { bg: '#4a1220', fg: '#c9a14a' }); st.position.set(-9, 2.9, -15.5); inner.add(st);
      laMergeStatic(g);
      laShopWings(W, lot, Wd, D, { h: H * 0.82, wall: maroon, trim: gold, awning: cream });
      return {
        id: 'sunsetThreads', name: 'Sunset Threads', g, door: { x: 0, z: 0.8 }, entryIn: { x: 0, z: -2.6 },
        counter: { x: -2.6, z: -12.9, faceY: Math.PI },
        browse: [
          { x: -2.6, z: -10.6, faceY: -Math.PI / 2, reach: { x: -4.4, y: 1.3, z: -10.6 }, items: ['st-fedora', 'st-scarf'] },
          { x: 2.6, z: -10.6, faceY: Math.PI / 2, reach: { x: 4.4, y: 1.3, z: -10.6 }, items: ['st-cap'] },
          { x: 2.6, z: -7.0, faceY: Math.PI / 2, reach: { x: 4.2, y: 1.0, z: -7.0 }, items: ['st-shades'] }
        ],
        catalog: [
          { id: 'st-fedora', name: 'Charcoal fedora with a maroon band', price: 48, kind: 'wear', category: 'clothing', wear: { slot: 'head', kind: 'fedora', color: 0x2b2b2b, band: 0x7a2335 }, model: 'Fedora hat' },
          { id: 'st-cap', name: 'Maroon ball cap', price: 24, kind: 'wear', category: 'clothing', wear: { slot: 'head', kind: 'cap', color: 0x7a2335 }, model: 'Baseball cap' },
          { id: 'st-shades', name: 'Gold-rim sunglasses', price: 35, kind: 'wear', category: 'clothing', wear: { slot: 'eyes', kind: 'sunglasses', color: 0xc9a14a, metal: 1 }, model: 'Sunglasses' },
          { id: 'st-scarf', name: 'Gold silk neck scarf', price: 30, kind: 'wear', category: 'clothing', wear: { slot: 'neck', kind: 'scarf', color: 0xc9a14a }, model: 'Silk scarf' }
        ]
      };
    }

// --- Bright Byte ------------------------------------------------------------------------------------------
function laBuildBrightByte(W, lot) {
      const M = laMaterials(), Wd = LA_SHOP_W, D = LA_SHOP_D, H = 11, GF = 5.4;
      const steel = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.45, metalness: 0.6 }), alu = new THREE.MeshStandardMaterial({ color: 0x8b929b, roughness: 0.35, metalness: 0.8 });
      const sh = laShopShell(W, { id: 'brightByte', name: 'Bright Byte', Wd, D, H, x: lot.cx, z: lot.z1, wall: steel, inner: new THREE.MeshStandardMaterial({ color: 0xe8ebef, roughness: 0.6 }), floor: new THREE.MeshStandardMaterial({ color: 0xbfc4ca, roughness: 0.4 }) });
      const g = sh.g, front = new THREE.Group();
      const glassDark = new THREE.MeshStandardMaterial({ color: 0x4a6a86, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.5, depthWrite: false });
      laFrontWall(front, Wd, H, [{ x0: -12.4, x1: -2.6, y0: 0.5, y1: 4.6, glass: true }, { x0: -2.4, x1: 2.4, y0: 0, y1: 4.4 }, { x0: 2.6, x1: 12.4, y0: 0.5, y1: 4.6, glass: true }], steel, 0.3, glassDark);
      // upper glazing grid
      laBox(front, Wd - 4, 3.8, 0.06, glassDark, 0, 8.4, 0.08, { shadow: false });
      for (let x = -12; x <= 12.01; x += 6) laBox(front, 0.18, 3.9, 0.2, alu, x, 8.4, 0.12);
      [6.5, 10.3].forEach(y => laBox(front, Wd - 4, 0.18, 0.2, alu, 0, y, 0.12));
      // composite panel joints
      for (let x = -14; x <= 14.01; x += 3.5) if (Math.abs(x) > 2.6) laBox(front, 0.05, H, 0.05, alu, x, H / 2, 0.02, { shadow: false });
      // glass double doors
      [-1.15, 1.15].forEach(x => { laBox(front, 2.2, 4.3, 0.06, glassDark, x + Math.sign(x) * 2.0, 2.15, -0.45, { shadow: false }); laBox(front, 0.06, 1.2, 0.06, alu, x + Math.sign(x) * 2.9, 2.2, -0.35); });
      // the neon sign band
      laBox(front, Wd - 2, 1.3, 0.35, steel, 0, GF + 0.2, 0.2);
      const neon = laSignPlane('BRIGHT BYTE', 12, 1.1, { bg: null, fg: '#7dd3fc', glow: 2.6, family: 'Arial Black, Arial, sans-serif' });
      neon.position.set(0, GF + 0.2, 0.39); front.add(neon);
      // pendant lamps in the windows and wall lights by the door
      [-9, -5, 5, 9].forEach(x => { laCyl(front, 0.02, 0.02, 0.8, M.steel, x, 4.2, -0.8, 6); laCyl(front, 0.12, 0.3, 0.25, laShopLampMat(), x, 3.7, -0.8, 12); });
      [-3.1, 3.1].forEach(x => laBox(front, 0.18, 0.7, 0.18, laShopLampMat(), x, 3.2, 0.2, { shadow: false }));
      g.add(front);
      // Inside: wall shelving with lit screens, four demo tables, the desk counter and checkout at the front,
      // the repair desk and demo counter at the back, stock storage behind
      const F = sh.F, inner = laInteriorGroup(g, F);
      const shelf = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.5 }), scr = new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x4f9dff, emissiveIntensity: 0.9 });
      [-1, 1].forEach(sd => {
        laBox(inner, 0.6, 3.4, 11, shelf, sd * (Wd / 2 - 0.7), 1.7, -9.5);
        for (let z = -5; z > -14.5; z -= 1.3) [1.2, 2.2].forEach(y => laBox(inner, 0.06, 0.5, 0.8, scr, sd * (Wd / 2 - 1.02), y, z, { shadow: false }));
        laProducts(inner, sd * (Wd / 2 - 1.15), -4.6, sd * (Wd / 2 - 1.15), -14.4, 0.4, 1, [0x111827, 0xe5e7eb, 0x2563eb], [0.3, 0.22, 0.3], 0.55);
      });
      [[-4, -7], [4, -7], [-4, -11], [4, -11]].forEach(([x, z]) => {
        laBox(inner, 2.6, 0.1, 1.3, shelf, x, 0.95, z);
        laBox(inner, 1.8, 0.9, 0.9, M.white, x, 0.45, z);
        [-0.7, 0.2].forEach((o, i) => laBox(inner, i ? 0.5 : 0.7, 0.03, i ? 0.35 : 0.5, scr, x + o, 1.02, z, { shadow: false }));
        laBox(inner, 0.45, 0.32, 0.03, scr, x + 0.8, 1.2, z, { rx: -0.2, shadow: false });
      });
      laCounter(inner, 9.5, -2.6, 3.0, 0.9, 0, M.white, shelf);
      laBox(inner, 3.0, 1.0, 0.8, M.white, -9.5, 0.5, -2.6);
      laBox(inner, 6, 1.0, 1.0, steel, 0, 0.5, -14.0);
      laBox(inner, 6.1, 0.06, 1.1, shelf, 0, 1.03, -14.0);
      laBox(inner, Wd - 1.2, 3.6, 0.15, steel, 0, 1.8, -15.6);
      const rd = laSignPlane('REPAIR DESK · DEMO COUNTER', 5, 0.5, { bg: '#111827', fg: '#7dd3fc' }); rd.position.set(0, 3.0, -15.5); inner.add(rd);
      laMergeStatic(g);
      laShopWings(W, lot, Wd, D, { h: H * 0.7, wall: steel, trim: alu });
      return {
        id: 'brightByte', name: 'Bright Byte', g, door: { x: 0, z: 0.8 }, entryIn: { x: 0, z: -2.4 },
        counter: { x: 9.5, z: -4.0, faceY: Math.PI },
        browse: [
          { x: -1.8, z: -7.0, faceY: -Math.PI / 2, reach: { x: -3.4, y: 1.1, z: -7.0 }, items: ['bb-drone', 'bb-handheld'] },
          { x: 1.8, z: -11.0, faceY: Math.PI / 2, reach: { x: 3.4, y: 1.1, z: -11.0 }, items: ['bb-watch', 'bb-speaker'] },
          { x: 12.0, z: -9.0, faceY: Math.PI / 2, via: [{ x: 0, z: -9.0 }], reach: { x: 13.0, y: 1.9, z: -9.0 }, items: ['bb-phones'] }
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

// --- Casa Luz -----------------------------------------------------------------------------------------------
function laBuildCasaLuz(W, lot) {
      const M = laMaterials(), Wd = LA_SHOP_W, D = LA_SHOP_D, H = 7.6;
      const stucco = new THREE.MeshStandardMaterial({ color: 0xf1e7d6, roughness: 0.95 }), terra = new THREE.MeshStandardMaterial({ color: 0xb5562e, roughness: 0.8 });
      const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.7 }), iron = new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 0.5, metalness: 0.6 });
      const sh = laShopShell(W, { id: 'casaLuz', name: 'Casa Luz', Wd, D, H, x: lot.cx, z: lot.z1, wall: stucco, roof: terra, inner: new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.9 }), floor: new THREE.MeshStandardMaterial({ color: 0xb5734a, roughness: 0.7 }) });
      const g = sh.g, front = new THREE.Group();
      // the gable end facing the street, rising to a peak
      laFrontWall(front, Wd, H, [{ x0: -11.4, x1: -4.6, y0: 1.0, y1: 4.8, glass: true }, { x0: -1.6, x1: 1.6, y0: 0, y1: 4.9 }, { x0: 4.6, x1: 11.4, y0: 1.0, y1: 4.8, glass: true }], stucco);
      const gable = new THREE.Shape();
      gable.moveTo(-Wd / 2 - 0.4, 0); gable.lineTo(Wd / 2 + 0.4, 0); gable.lineTo(0, 4.4); gable.closePath();
      const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.3, bevelEnabled: false }), stucco);
      gm.position.set(0, H, -0.3); gm.castShadow = true; front.add(gm);
      // round vents in the gable, three upper windows with wrought-iron grilles
      [[-0.8, H + 2.2], [0.8, H + 2.2], [0, H + 3.0]].forEach(([x, y]) => laCyl(front, 0.28, 0.28, 0.1, iron, x, y, 0.05, 14, { rx: Math.PI / 2 }));
      [-7, 0, 7].forEach(x => { laBox(front, 2.0, 1.6, 0.1, M.glass, x, 6.4, 0.02, { shadow: false }); for (let k = -2; k <= 2; k++) laBox(front, 0.05, 1.7, 0.06, iron, x + k * 0.4, 6.4, 0.12); [5.7, 7.1].forEach(y => laBox(front, 2.1, 0.06, 0.06, iron, x, y, 0.12)); });
      // arches over the windows and the door (half-rings), columns, terracotta base band
      [[-8, 3.4], [0, 1.6], [8, 3.4]].forEach(([x, r]) => { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 6, 24, Math.PI), terra); a.position.set(x, x ? 4.8 : 4.9, 0.12); front.add(a); });
      [-1.6, 1.6].forEach(x => laCyl(front, 0.2, 0.24, 4.9, stucco, x * 1.15, 2.45, 0.25, 12));
      // (the tile base runs either side of the doorway)
      [[-Wd / 2, -1.6], [1.6, Wd / 2]].forEach(([a, b]) => laBox(front, b - a, 0.8, 0.12, terra, (a + b) / 2, 0.4, 0.06));
      // the arched wooden door
      // the wooden door stands open, swung in against the wall
      laBox(front, 0.12, 4.9, 3.1, wood, -1.7, 2.45, -1.75);
      laCyl(front, 0.06, 0.06, 0.3, iron, 1.0, 2.4, -0.2, 8, { rx: Math.PI / 2 });
      // the arched sign
      const sign = laSignPlane('CASA LUZ', 8, 1.2, { bg: '#f6efe2', fg: '#9a3412', family: 'Georgia, serif' });
      sign.position.set(0, 9.0, 0.08); front.add(sign);
      const sub = laSignPlane('HOME & DECOR', 4.2, 0.5, { bg: '#f6efe2', fg: '#7a4a26' }); sub.position.set(0, 8.2, 0.08); front.add(sub);
      g.add(front);
      // terracotta tiled roof over the shell (a low gable along the shop's depth)
      const roofG = W.roofs[W.roofs.length - 1].roof;
      [-1, 1].forEach(sd => { const r = laBox(roofG, Wd / 2 + 0.8, 0.3, D + 0.6, terra, sd * Wd / 4, H + 2.2, -D / 2, { rz: -sd * 0.31 }); });
      // Inside (A-102): furniture vignettes on rugs, a dining set, a bedroom, display and textile racks,
      // the checkout at the back right, rear storage
      const F = sh.F, inner = laInteriorGroup(g, F);
      const fab = [0xd6c3a3, 0x6b8fb3, 0x9a3412, 0x55704e].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
      const sofa = (x, z, ry, mat) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; laBox(s, 2.6, 0.5, 1.0, mat, 0, 0.35, 0); laBox(s, 2.6, 0.7, 0.25, mat, 0, 0.85, -0.4); [-1, 1].forEach(e => laBox(s, 0.25, 0.65, 1.0, mat, e * 1.3, 0.5, 0)); inner.add(s); };
      laBox(inner, 5, 0.02, 3.6, fab[1], -7.5, 0.01, -5.5, { shadow: false }); sofa(-7.5, -6.6, 0, fab[0]); laBox(inner, 1.4, 0.4, 0.8, wood, -7.5, 0.2, -5.2);
      laBox(inner, 5, 0.02, 3.6, fab[2], -7.5, 0.01, -11.0, { shadow: false }); sofa(-8.8, -11.0, Math.PI / 2, fab[3]); laBox(inner, 1.0, 0.45, 1.0, wood, -7.0, 0.22, -11.0);
      // dining set and a bedroom
      laBox(inner, 2.2, 0.08, 1.2, wood, 7.5, 0.95, -6.0); [[-0.7, -0.9], [0.7, -0.9], [-0.7, 0.9], [0.7, 0.9]].forEach(([a, b]) => { laBox(inner, 0.5, 0.5, 0.5, wood, 7.5 + a, 0.25, -6.0 + b); laBox(inner, 0.08, 0.9, 0.08, wood, 7.5, 0.45, -6.0); });
      laBox(inner, 2.4, 0.55, 3.0, M.white, 8.0, 0.35, -11.4); laBox(inner, 2.4, 0.5, 2.0, fab[1], 8.0, 0.62, -11.0); laBox(inner, 2.6, 1.2, 0.2, wood, 8.0, 0.7, -12.9);
      // display racks with vases, lanterns and textiles
      laBox(inner, 4.0, 1.8, 0.7, wood, -4.0, 0.9, -14.6); laProducts(inner, -5.7, -14.3, -2.3, -14.3, 1.0, 2, [0x2f6db0, 0xb5562e, 0xf1e7d6], [0.3, 0.42, 0.3], 0.5);
      laBox(inner, 0.7, 1.8, 3.6, wood, 12.9, 0.9, -8.5); laProducts(inner, 12.5, -7.0, 12.5, -10.0, 0.4, 2, [0x9a3412, 0xd6c3a3, 0x55704e], [0.25, 0.5, 0.35], 0.55);
      for (let i = 0; i < 4; i++) laBox(inner, 0.12, 2.0, 1.4, fab[i], 2.4 + i * 0.5, 1.0, -9.0, { shadow: false });
      laCounter(inner, 7.0, -15.0, 3.4, 1.0, 0, wood, terra);
      laBox(inner, Wd - 1.2, 3.4, 0.15, stucco, 0, 1.7, -16.4);
      laMergeStatic(g);
      laShopWings(W, lot, Wd, D, { h: H * 0.85, wall: stucco, trim: terra, awning: terra });
      return {
        id: 'casaLuz', name: 'Casa Luz', g, door: { x: 0, z: 0.8 }, entryIn: { x: 0, z: -2.4 },
        counter: { x: 7.0, z: -13.6, faceY: Math.PI },
        browse: [
          { x: -4.0, z: -12.8, faceY: Math.PI, reach: { x: -4.0, y: 1.5, z: -14.2 }, items: ['cl-vase', 'cl-lantern', 'cl-planter'] },
          { x: 1.2, z: -9.0, faceY: Math.PI / 2, reach: { x: 2.4, y: 1.2, z: -9.0 }, items: ['cl-throw', 'cl-rug'] }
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

// --- Star Lane Souvenirs ---------------------------------------------------------------------------------------
function laBuildStarLane(W, lot) {
      const M = laMaterials(), Wd = LA_SHOP_W, D = LA_SHOP_D, H = 8.4, GF = 5.0;
      const blue = new THREE.MeshStandardMaterial({ color: 0x23306b, roughness: 0.6 }), white = M.white;
      const sh = laShopShell(W, { id: 'starLane', name: 'Star Lane Souvenirs', Wd, D, H, x: lot.cx, z: lot.z1, wall: blue, inner: new THREE.MeshStandardMaterial({ color: 0xf2f2f6, roughness: 0.7 }), floor: new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.5 }) });
      const g = sh.g, front = new THREE.Group();
      laFrontWall(front, Wd, H, [{ x0: -12.2, x1: -4.6, y0: 0.6, y1: 4.4, glass: true }, { x0: -3.6, x1: 3.6, y0: 0, y1: 4.4 }, { x0: 4.6, x1: 12.2, y0: 0.6, y1: 4.4, glass: true }], blue);
      // gold stars on the blue
      const starM = new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0xf5a524, emissiveIntensity: 0.3, roughness: 0.4 });
      const starShape = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.36, a = Math.PI / 2 + i * Math.PI / 5; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: false });
      [[-13.2, 1.5], [-13.2, 3.5], [13.2, 1.5], [13.2, 3.5], [-12.5, 7.6], [12.5, 7.6], [-10, 8.2], [10, 8.2]].forEach(([x, y]) => { const s = new THREE.Mesh(starGeo, starM); s.position.set(x, y, 0.02); front.add(s); });
      // the marquee: a lit box over the entry with the shop's name, the white letter board below
      laBox(front, Wd - 3, 1.6, 1.6, blue, 0, GF + 1.6, 0.8);
      const n1 = laSignPlane('★ STAR LANE ★', 12, 1.3, { bg: '#1e1b4b', fg: '#f472b6', glow: 2.2, family: 'Arial Black, Arial, sans-serif' });
      n1.position.set(0, GF + 1.6, 1.62); front.add(n1);
      laBox(front, Wd - 5, 1.2, 0.4, white, 0, GF + 0.3, 1.0);
      const n2 = laSignPlane('SOUVENIRS', 9, 0.95, { bg: '#ffffff', fg: '#db2777', glow: 0.6, family: 'Arial Black, Arial, sans-serif' });
      n2.position.set(0, GF + 0.3, 1.22); front.add(n2);
      // marquee bulbs along its bottom edge
      const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffe08a, emissiveIntensity: 2 }), 40);
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < 40; i++) { m4.makeTranslation(-11.5 + i * 23 / 39, GF + 0.78, 1.64); bulbs.setMatrixAt(i, m4); }
      bulbs.userData.laKeep = true; front.add(bulbs);
      // the fan of coloured fins and the big star on top
      const finCols = [0x2dd4bf, 0xfacc15, 0xa78bfa, 0xf472b6, 0xfb923c, 0xa78bfa, 0xfacc15, 0x2dd4bf];
      finCols.forEach((c, i) => {
        const k = i - 3.5, h = 4.2 - Math.abs(k) * 0.55;
        laBox(front, 1.1, h, 0.4, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.5 }), k * 1.3, H + h / 2 - 0.4, 0.4);
      });
      const big = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.2, bevelEnabled: false }).scale(3.2, 3.2, 1), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.9 }));
      big.position.set(0, H + 4.6, 0.7); front.add(big);
      g.add(front);
      // Inside: T-shirt walls, souvenir aisles, glass memorabilia cases by the entry, a 3-lane checkout
      const F = sh.F, inner = laInteriorGroup(g, F);
      const tees = [0xef4444, 0x3b82f6, 0xf8fafc, 0xfacc15, 0x22c55e, 0x1f2937].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
      [-1, 1].forEach(sd => { for (let z = -4; z > -15; z -= 1.2) [1.4, 2.6].forEach((y, r) => laBox(inner, 0.06, 0.9, 0.8, tees[(Math.round(-z) + r + (sd > 0 ? 2 : 0)) % tees.length], sd * (Wd / 2 - 0.4), y, z, { shadow: false })); });
      const shelfM = new THREE.MeshStandardMaterial({ color: 0xd8b98a, roughness: 0.7 });
      [-8.5, -5.0, 5.0, 8.5].forEach(x => { laBox(inner, 1.0, 1.7, 6.5, shelfM, x, 0.85, -9.0); [-1, 1].forEach(sd => laProducts(inner, x + sd * 0.55, -6.0, x + sd * 0.55, -12.0, 0.45, 2, [0xef4444, 0x3b82f6, 0xfacc15, 0xf8fafc, 0xa78bfa], [0.2, 0.25, 0.2], 0.4)); });
      [-6.5, 6.5].forEach(x => { laBox(inner, 3.4, 0.8, 1.0, M.white, x, 0.4, -2.6); laBox(inner, 3.4, 0.7, 1.0, M.glass, x, 1.15, -2.6, { shadow: false }); laProducts(inner, x - 1.4, -2.6, x + 1.4, -2.6, 0.82, 1, [0xfacc15, 0xd4af37, 0xf8fafc], [0.18, 0.28, 0.18], 0.45); });
      [-3.6, 0, 3.6].forEach(x => laCounter(inner, x, -14.6, 2.6, 0.8, 0, blue, white));
      laBox(inner, Wd - 1.2, 3.4, 0.15, blue, 0, 1.7, -16.2);
      laMergeStatic(g);
      laShopWings(W, lot, Wd, D, { h: H * 0.85, wall: blue, trim: white, extra: (g2, cx, z1, ww, h) => { [-0.3, 0.3].forEach(f => { const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: false }), starM); st.position.set(cx + f * ww, h - 1.4, z1 + 0.12); g2.add(st); }); } });
      return {
        id: 'starLane', name: 'Star Lane Souvenirs', g, door: { x: 0, z: 0.8 }, entryIn: { x: 0, z: -2.6 }, crossZ: -4.5,
        counter: { x: 0, z: -13.2, faceY: Math.PI },
        browse: [
          { x: -6.75, z: -8.0, faceY: -Math.PI / 2, via: [{ x: 0, z: -4.5 }, { x: -6.75, z: -4.5 }], reach: { x: -8.0, y: 1.2, z: -8.0 }, items: ['sl-globe', 'sl-magnet', 'sl-mug'] },
          { x: 6.75, z: -9.0, faceY: Math.PI / 2, via: [{ x: 0, z: -4.5 }, { x: 6.75, z: -4.5 }], reach: { x: 8.0, y: 1.2, z: -9.0 }, items: ['sl-clapper', 'sl-postcards'] },
          { x: 11.8, z: -11.0, faceY: Math.PI / 2, via: [{ x: 0, z: -4.5 }, { x: 11.8, z: -4.5 }], reach: { x: 13.6, y: 2.0, z: -11.0 }, items: ['sl-tee'] }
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

// Build all four on their lots, register them as shops and as places on the walking network
LA_BUILDERS.push(function laHollywoodShops(W) {
      W.done = W.done || {};
      W.shops = W.shops || {};
      [['sunsetThreads', laBuildSunsetThreads], ['brightByte', laBuildBrightByte], ['casaLuz', laBuildCasaLuz], ['starLane', laBuildStarLane]].forEach(([key, fn]) => {
        const lot = laLot(key);
        try {
          const shop = fn(W, lot);
          W.done[key] = true;
          W.shops[shop.id] = shop;
          const door = laShopToLocal(shop, shop.door.x, shop.door.z + 2.2);
          laPlace(W, shop.id, shop.name, { x: door.x, z: door.z, y: LA_CURB });
          laShopActivity(shop.id, 1.2);
        } catch (e) { console.warn('LA shop', key, e); }
      });
    });
