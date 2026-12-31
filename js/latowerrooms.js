// Kelo-bot-1 — js/latowerrooms.js
// The rooms at the top of the downtown towers, built to the home world's standard (js/house.js is the bar):
// the Tower B penthouse and the Tower A Sky Lounge, both lift cores with a fire stair, the lobbies and the
// roof crowns. Everything here is modelled in metres inside a group scaled to LA units (LA_U per metre),
// so every size below is a real one. References for the sizes:
//   storeys 3.2 m floor to ceiling (a high-end residential floor; the IBC minimum ceiling is 2.29 m);
//   doors 0.9 x 2.1 m clear (IBC 1010.1.1: 0.81 m clear, 2.03 m high, minimum); a lift door 0.9 x 2.1 m;
//   guards and viewing rails 1.07 m (IBC 1015.3: 42 in); handrails 0.86-0.97 m (IBC 1014.2);
//   stairs: risers 0.175 m, treads 0.28 m (IBC 1011.5.2: risers 0.18 m max, treads 0.28 m min), flights
//   1.2 m wide (IBC 1011.2: 1.12 m min);
//   a sofa seat 0.45 m high, 0.95 m deep; a dining table 0.75 m; kitchen worktops 0.9 m, 0.6 m deep;
//   bar counters 1.07 m with 0.76 m stools; a king bed 1.93 x 2.03 m; a vanity 0.85 m; a toilet 0.4 m seat.
// Materials take the home world's finishes (js/materials.js finishMaterial: wood grain, plaster, marble,
// woven fabric, brushed steel, reflective glass) and, on big surfaces, texture laid out at real size (the
// LA merge's laTile box projection), so a floor shows boards, not one stretched grain.

// The shared materials for the tower rooms (one set per LA world)
function ltrKit(W) {
      if (W && W.ltrKit) return W.ltrKit;
      const fast = typeof graphicsLevel === 'string' && graphicsLevel === 'fast';
      const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
      const K = {
        oak: std(0xb9895a, { roughness: 0.62 }), walnut: std(0x5b3a24, { roughness: 0.55 }), floor: laFloor('wideoak', { color: 0x94683f }),
        plaster: std(0xefebe3, { roughness: 0.92 }), wallStone: std(0xd8d2c6, { roughness: 0.75 }), marble: std(0xf2f0ea, { roughness: 0.28 }),
        darkStone: std(0x34373c, { roughness: 0.3 }), lobbyFloor: laFloor('marble', { size: [1.2, 1.2] }), tile: laFloor('porcelain', { color: 0xd2cdc4 }),
        fabric: std(0x6f7580, { roughness: 0.95 }), fabricLight: std(0xe9e3d7, { roughness: 0.95 }), fabricBlue: std(0x2f4a6d, { roughness: 0.95 }),
        fabricRust: std(0xa8552e, { roughness: 0.95 }), linen: std(0xf6f3ec, { roughness: 0.92 }), leather: std(0x6e4226, { roughness: 0.48 }),
        rug: std(0xb8a586, { roughness: 1 }), rugDark: std(0x4b5563, { roughness: 1 }),
        steel: std(0xc5cad0, { roughness: 0.32, metalness: 0.85 }), black: std(0x1d2024, { roughness: 0.42, metalness: 0.45 }),
        chrome: std(0xe8eaee, { roughness: 0.12, metalness: 1 }), brass: std(0xc9a64a, { roughness: 0.28, metalness: 0.9 }),
        ceramic: std(0xfbfbfa, { roughness: 0.12 }), mirror: std(0xd6e2ea, { roughness: 0.03, metalness: 1 }),
        frame: std(0x2b3036, { roughness: 0.4, metalness: 0.7 }), doorSteel: std(0x8a929b, { roughness: 0.45, metalness: 0.55 }),
        glass: std(0x9fbccb, { roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.24, depthWrite: false }),
        frosted: std(0xf3f6f8, { roughness: 0.65, transparent: true, opacity: 0.82 }),
        bottleGreen: std(0x2f5d3a, { roughness: 0.1, transparent: true, opacity: 0.85 }), bottleAmber: std(0x9a5a1c, { roughness: 0.1, transparent: true, opacity: 0.85 }),
        bottleClear: std(0xd8e6ea, { roughness: 0.05, transparent: true, opacity: 0.6 }),
        leaf: std(0x3d7a36, { roughness: 0.8 }), trunk: std(0x5b4636, { roughness: 0.9 }), soil: std(0x3f2a1a, { roughness: 1 }), pot: std(0x8b847b, { roughness: 0.85 }),
        book: [0x7f1d1d, 0x1e3a8a, 0x065f46, 0x78350f, 0x374151, 0xb45309, 0x581c87].map(c => std(c, { roughness: 0.85 })),
        gravel: std(0x8d8a84, { roughness: 1 }), concrete: std(0xb7b2a8, { roughness: 0.9 })
      };
      // things that glow: lamp shades and bulbs, the screens, the exit signs (their night level: W.nightMats)
      K.shade = laPolNightMat(W, { color: 0xfde9bd, emissive: 0xffb357, on: 1.1, day: 0.04, roughness: 0.8 });
      K.shade.side = THREE.DoubleSide;
      K.bulb = laPolNightMat(W, { color: 0xfff6e2, emissive: 0xffd08a, on: 2.4, day: 0.1, roughness: 0.3 });
      K.downlight = laPolNightMat(W, { color: 0xfffaf0, emissive: 0xffe2b0, on: 2.2, day: 0.25, roughness: 0.3 });
      K.exit = laPolNightMat(W, { color: 0x0f5132, emissive: 0x22c55e, on: 1.8, day: 0.9, roughness: 0.4 });
      K.screen = laPolNightMat(W, { color: 0x0b1220, emissive: 0x3b82f6, on: 0.8, day: 0.5, roughness: 0.2 });
      // texture laid out at real size by the merge (laTile: world units per repeat)
      const tile = (m, metres) => { m.userData.laTile = metres * LA_U; };
      tile(K.plaster, 1.6); tile(K.wallStone, 1.4); tile(K.marble, 1.0);
      tile(K.gravel, 1.2); tile(K.concrete, 1.6); tile(K.rug, 1.0); tile(K.rugDark, 1.0); tile(K.darkStone, 1.0);
      if (!fast && typeof finishMaterial === 'function') {
        [[K.oak, 'wood'], [K.walnut, 'wood'], [K.plaster, 'plaster'], [K.wallStone, 'stone'], [K.marble, 'marble'],
          [K.darkStone, 'marble'], [K.fabric, 'nylon'], [K.fabricLight, 'nylon'],
          [K.fabricBlue, 'nylon'], [K.fabricRust, 'nylon'], [K.linen, 'nylon'], [K.rug, 'nylon'], [K.rugDark, 'nylon'], [K.steel, 'steel'],
          [K.black, 'painted'], [K.chrome, 'steel'], [K.brass, 'brass'], [K.frame, 'painted'], [K.doorSteel, 'painted'],
          [K.leaf, 'leaf'], [K.trunk, 'bark'], [K.soil, 'soil'], [K.pot, 'stone'], [K.gravel, 'gravel'], [K.concrete, 'stone']]
          .forEach(([m, key]) => finishMaterial(m, key));
        // (reflective glass keeps its see-through)
        [K.glass, K.mirror].forEach(m => { const o = m.opacity, t = m.transparent; finishMaterial(m, 'windowglass'); m.opacity = o; m.transparent = t; });
        K.mirror.metalness = 1; K.mirror.roughness = 0.03;
      }
      if (W) W.ltrKit = K;
      return K;
    }

// A group in metres: placed at (x, y, z) in its parent's units, turned ry, scaled to LA units
function ltrIn(parent, x, z, ry = 0, y = 0) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = ry;
      g.scale.setScalar(LA_U);
      parent.add(g);
      return g;
    }
// A box / a cylinder in metres (laBox, laCyl). A box of a tiled material gets texture coordinates at real
// size here (the merge redoes them across a whole set; a set of one is left alone by it)
const ltrB = (g, w, h, d, m, x, y, z, o) => {
      const b = laBox(g, w, h, d, m, x, y, z, o);
      const tile = m && m.userData && m.userData.laTile;
      if (tile && typeof worldScaleUVs === 'function') worldScaleUVs(b.geometry, tile / LA_U);
      return b;
    };
const ltrC = (g, r0, r1, h, m, x, y, z, seg, o) => laCyl(g, r0, r1, h, m, x, y, z, seg || 12, o);

// --- Furniture (each faces +z, its origin on the floor in the middle of it) ---------------------------
// A sofa: plinth on legs, arms, seat and back cushions, two throw pillows (len 2.0-2.8 m, 0.95 m deep)
function ltrSofa(p, K, len = 2.4, fab = K.fabric, cushion = K.fabricLight) {
      const arm = 0.2, inner = len - 2 * arm, n = len > 2.3 ? 3 : 2, cw = inner / n;
      ltrB(p, len, 0.22, 0.92, fab, 0, 0.2, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ltrB(p, 0.05, 0.09, 0.05, K.walnut, sx * (len / 2 - 0.08), 0.045, sz * 0.38));
      [-1, 1].forEach(s => ltrB(p, arm, 0.36, 0.92, fab, s * (len / 2 - arm / 2), 0.49, 0));
      ltrB(p, inner, 0.42, 0.2, fab, 0, 0.52, -0.36);
      for (let i = 0; i < n; i++) {
        const x = -inner / 2 + cw * (i + 0.5);
        ltrB(p, cw - 0.02, 0.15, 0.66, cushion, x, 0.385, 0.08);
        ltrB(p, cw - 0.03, 0.44, 0.15, cushion, x, 0.66, -0.2, { rx: -0.14 });
      }
      [-1, 1].forEach(s => ltrB(p, 0.4, 0.36, 0.12, K.fabricRust, s * (inner / 2 - 0.3), 0.62, -0.06, { rz: s * 0.18, rx: -0.2 }));
    }
// An armchair: the same make, one seat
function ltrArmchair(p, K, fab = K.fabricBlue, cushion = K.fabricLight) {
      const w = 0.86;
      ltrB(p, w, 0.22, 0.86, fab, 0, 0.2, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ltrB(p, 0.04, 0.09, 0.04, K.walnut, sx * (w / 2 - 0.07), 0.045, sz * 0.35));
      [-1, 1].forEach(s => ltrB(p, 0.16, 0.34, 0.86, fab, s * (w / 2 - 0.08), 0.48, 0));
      ltrB(p, w - 0.32, 0.44, 0.18, fab, 0, 0.53, -0.34);
      ltrB(p, w - 0.34, 0.14, 0.62, cushion, 0, 0.38, 0.08);
      ltrB(p, w - 0.36, 0.42, 0.13, cushion, 0, 0.65, -0.2, { rx: -0.14 });
    }
// A low lounge chair (the Sky Lounge): a steel frame and a leather seat and back
function ltrLoungeChair(p, K) {
      [-1, 1].forEach(s => { ltrB(p, 0.03, 0.03, 0.78, K.black, s * 0.36, 0.06, 0); ltrB(p, 0.03, 0.4, 0.03, K.black, s * 0.36, 0.25, 0.34); ltrB(p, 0.03, 0.62, 0.03, K.black, s * 0.36, 0.33, -0.36, { rx: 0.25 }); });
      ltrB(p, 0.74, 0.12, 0.64, K.leather, 0, 0.4, 0.05);
      ltrB(p, 0.74, 0.55, 0.1, K.leather, 0, 0.68, -0.3, { rx: 0.25 });
    }
// A coffee table: a walnut top on a steel frame, books and a bowl on it
function ltrCoffeeTable(p, K, w = 1.2, d = 0.6) {
      ltrB(p, w, 0.04, d, K.walnut, 0, 0.4, 0);
      ltrB(p, w - 0.1, 0.02, d - 0.1, K.walnut, 0, 0.12, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ltrB(p, 0.03, 0.38, 0.03, K.black, sx * (w / 2 - 0.04), 0.19, sz * (d / 2 - 0.04)));
      ltrB(p, 0.3, 0.04, 0.22, K.book[1], -w / 4, 0.44, 0); ltrB(p, 0.26, 0.035, 0.2, K.book[4], -w / 4, 0.48, 0, { ry: 0.2 });
      ltrC(p, 0.14, 0.08, 0.08, K.ceramic, w / 4, 0.46, 0, 16);
    }
// A round side table on a stem
function ltrSideTable(p, K, h = 0.55) {
      ltrC(p, 0.25, 0.25, 0.03, K.walnut, 0, h, 0, 20);
      ltrC(p, 0.025, 0.025, h, K.black, 0, h / 2, 0, 8);
      ltrC(p, 0.18, 0.2, 0.02, K.black, 0, 0.01, 0, 16);
    }
// A floor lamp: a base, a pole and a shade that lights up after dark
function ltrFloorLamp(p, K, h = 1.6) {
      ltrC(p, 0.17, 0.19, 0.03, K.black, 0, 0.015, 0, 16);
      ltrC(p, 0.014, 0.014, h, K.brass, 0, h / 2, 0, 6);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.32, 18, 1, true), K.shade); s.position.set(0, h + 0.08, 0); p.add(s);
      ltrC(p, 0.04, 0.04, 0.06, K.bulb, 0, h - 0.02, 0, 8, { shadow: false });
    }
// A table lamp (a nightstand, a desk)
function ltrTableLamp(p, K, x, y, z) {
      ltrC(p, 0.07, 0.08, 0.03, K.brass, x, y + 0.015, z, 12);
      ltrC(p, 0.012, 0.012, 0.32, K.brass, x, y + 0.18, z, 6);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.2, 16, 1, true), K.shade); s.position.set(x, y + 0.4, z); p.add(s);
    }
// A rug with a border
function ltrRug(p, K, w, d, m = K.rug, border = K.rugDark) {
      ltrB(p, w, 0.012, d, border, 0, 0.006, 0, { shadow: false });
      ltrB(p, w - 0.24, 0.014, d - 0.24, m, 0, 0.008, 0, { shadow: false });
    }
// A potted plant (a fiddle-leaf fig, about h metres tall): the Blender one (js/naturemodels.js, 1.8 m), joined into the
// room's static mesh like everything else here. Its file is asked for as soon as LA's code is in; should it still be on
// its way when the room is built, the drawn stand-in is kept out of that mesh and gives way to it when it comes.
if (typeof natureLoad === 'function') natureLoad('fig');
function ltrPlantModel(p, K, h, parts) {
      if (!parts || !parts.get('fig_leaves')) return false;
      if (!K.figLeaf) { K.figLeaf = K.leaf.clone(); K.figLeaf.side = THREE.DoubleSide; K.figLeaf.roughness = 0.5; }
      const s = h / NATURE_MODELS.fig.metres;
      [['fig_leaves', K.figLeaf], ['fig_stems', K.trunk], ['fig_pot', K.pot], ['fig_soil', K.soil]].forEach(([n, mat]) => {
        const src = parts.get(n); if (!src) return;
        const m = new THREE.Mesh(src.clone().scale(s, s, s), mat);
        m.name = n; m.castShadow = n !== 'fig_soil'; m.receiveShadow = true;
        if (typeof LA_LAYER !== 'undefined') m.layers.enable(LA_LAYER);
        p.add(m);
      });
      return true;
    }
function ltrPlant(p, K, h = 1.5) {
      const rec = typeof natureFiles !== 'undefined' ? natureFiles.get('fig') : null;
      if (ltrPlantModel(p, K, h, rec && rec.parts)) return;
      const d = new THREE.Group(); d.userData.laKeep = true; p.add(d);
      ltrC(d, 0.24, 0.19, 0.46, K.pot, 0, 0.23, 0, 16);
      ltrC(d, 0.22, 0.22, 0.02, K.soil, 0, 0.45, 0, 14, { shadow: false });
      ltrC(d, 0.025, 0.035, h * 0.6, K.trunk, 0, 0.46 + h * 0.3, 0, 6);
      [[0, h * 0.95, 0, 0.36], [0.2, h * 0.75, 0.08, 0.28], [-0.18, h * 0.8, -0.1, 0.3], [0.05, h * 0.62, -0.18, 0.24], [-0.1, h * 1.08, 0.12, 0.22]]
        .forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), K.leaf); m.position.set(x, y, z); m.scale.set(1, 0.82, 1); m.castShadow = true; d.add(m); });
      if (typeof natureWhenLoaded === 'function') natureWhenLoaded('fig', parts => {
        const old = d.children.slice();
        if (ltrPlantModel(d, K, h, parts)) old.forEach(m => { d.remove(m); m.geometry.dispose(); });
      });
    }
// A pendant light hanging from the ceiling (ceil: the ceiling's height)
function ltrPendant(p, K, x, z, ceil, drop = 0.9) {
      ltrC(p, 0.006, 0.006, drop, K.black, x, ceil - drop / 2, z, 4, { shadow: false });
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 18, 1, true), K.shade); s.position.set(x, ceil - drop - 0.08, z); p.add(s);
      ltrC(p, 0.05, 0.05, 0.05, K.bulb, x, ceil - drop - 0.15, z, 8, { shadow: false });
    }
// A dining table for six with its chairs
function ltrDining(p, K, len = 2.2) {
      ltrB(p, len, 0.045, 1.0, K.oak, 0, 0.75, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ltrB(p, 0.07, 0.73, 0.07, K.oak, sx * (len / 2 - 0.12), 0.365, sz * 0.38));
      const chair = (x, z, ry) => {
        const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; p.add(c);
        ltrB(c, 0.45, 0.04, 0.45, K.oak, 0, 0.46, 0);
        ltrB(c, 0.44, 0.06, 0.42, K.fabricLight, 0, 0.5, 0.01);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ltrB(c, 0.035, 0.46, 0.035, K.oak, sx * 0.19, 0.23, sz * 0.19));
        [-1, 1].forEach(sx => ltrB(c, 0.035, 0.46, 0.035, K.oak, sx * 0.19, 0.69, -0.2));
        ltrB(c, 0.42, 0.18, 0.025, K.oak, 0, 0.82, -0.2);
      };
      [-1, 0, 1].forEach(k => { chair(k * 0.7, 0.78, Math.PI); chair(k * 0.7, -0.78, 0); });
    }
// A bar or kitchen stool: a padded seat on a chrome stem and foot ring
function ltrStool(p, K, x, z, h = 0.76) {
      ltrC(p, 0.2, 0.19, 0.07, K.leather, x, h, z, 18);
      ltrC(p, 0.025, 0.025, h - 0.03, K.chrome, x, (h - 0.03) / 2, z, 8);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.01, 6, 20), K.chrome); ring.rotation.x = Math.PI / 2; ring.position.set(x, h * 0.4, z); p.add(ring);
      ltrC(p, 0.21, 0.22, 0.02, K.chrome, x, 0.01, z, 18);
    }
// Base cabinets with doors and handles under a stone worktop (len along x, backs at z = -0.3)
function ltrBaseRun(p, K, len, opts = {}) {
      const top = opts.top || K.marble, n = Math.max(1, Math.round(len / 0.6)), dw = len / n;
      ltrB(p, len, 0.1, 0.52, K.black, 0, 0.05, -0.02);                     // the plinth, set back
      ltrB(p, len, 0.76, 0.58, K.walnut, 0, 0.48, 0);
      for (let i = 0; i < n; i++) {
        const x = -len / 2 + dw * (i + 0.5);
        ltrB(p, dw - 0.006, 0.74, 0.02, K.walnut, x, 0.48, 0.3);
        ltrB(p, 0.16, 0.012, 0.025, K.steel, x, 0.8, 0.325);
      }
      ltrB(p, len + 0.02, 0.04, 0.62, top, 0, 0.88, 0.01);
    }
// A kitchen along a wall: base run with a sink and a cooktop, an oven under it, tall fridge and pantry,
// wall cabinets above a stone splashback (len along x, its back on the wall at z = -0.3)
function ltrKitchen(p, K, len = 4.8) {
      const tall = 1.25, run = len - tall;
      const r = new THREE.Group(); r.position.x = -tall / 2; p.add(r);
      ltrBaseRun(r, K, run);
      // the sink (a dark stone bowl in the top) and a chrome mixer tap
      ltrB(r, 0.6, 0.005, 0.42, K.darkStone, -run / 4, 0.902, 0.02, { shadow: false });
      ltrC(r, 0.02, 0.022, 0.3, K.chrome, -run / 4, 1.05, -0.2, 8);
      ltrB(r, 0.025, 0.025, 0.22, K.chrome, -run / 4, 1.19, -0.1);
      // the cooktop (black glass, four rings) and the oven below it
      ltrB(r, 0.62, 0.008, 0.52, K.black, run / 4, 0.905, 0.01, { shadow: false });
      [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.13], [0.15, 0.13]].forEach(([dx, dz]) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.006, 4, 18), K.steel); ring.rotation.x = Math.PI / 2; ring.position.set(run / 4 + dx, 0.912, dz); r.add(ring); });
      ltrB(r, 0.6, 0.58, 0.03, K.black, run / 4, 0.48, 0.315);
      ltrB(r, 0.5, 0.025, 0.03, K.steel, run / 4, 0.72, 0.34);
      // splashback and wall cabinets
      ltrB(r, run, 0.6, 0.02, K.marble, 0, 1.2, -0.29);
      ltrB(r, run, 0.72, 0.34, K.walnut, 0, 1.88, -0.13);
      const n = Math.max(1, Math.round(run / 0.6));
      for (let i = 0; i < n; i++) ltrB(r, run / n - 0.006, 0.7, 0.02, K.walnut, -run / 2 + (run / n) * (i + 0.5), 1.88, 0.045);
      ltrB(r, run, 0.03, 0.3, K.downlight, 0, 1.5, -0.14, { shadow: false });   // under-cabinet light
      // an espresso machine on the worktop in the middle of the run, near its front edge; the cup under its spout is LA_CAFE_CUP's (js/ladowntown.js laKitchenCup)
      ltrB(r, 0.34, 0.38, 0.36, K.steel, 0, 1.09, 0.02); ltrB(r, 0.3, 0.12, 0.02, K.black, 0, 1.2, 0.205);
      ltrC(r, 0.02, 0.02, 0.06, K.chrome, 0, 1.03, 0.245, 8); ltrB(r, 0.04, 0.03, 0.08, K.chrome, 0, 1.07, 0.23);
      // tall units: the fridge (brushed steel, two doors) and a pantry
      const tx = len / 2 - tall / 2;
      ltrB(p, tall, 2.25, 0.62, K.walnut, tx, 1.125, 0);
      ltrB(p, 0.62, 1.95, 0.03, K.steel, tx - 0.3, 1.05, 0.32);
      ltrB(p, 0.6, 0.012, 0.035, K.black, tx - 0.3, 1.45, 0.335);
      [0.9, 1.6].forEach(y => ltrB(p, 0.025, 0.4, 0.03, K.chrome, tx - 0.06, y, 0.35));
      ltrB(p, 0.56, 2.15, 0.02, K.walnut, tx + 0.33, 1.1, 0.32);
      ltrB(p, 0.02, 0.35, 0.03, K.steel, tx + 0.1, 1.1, 0.34);
    }
// A kitchen island with a stone top overhanging the stool side (+z) and three stools
function ltrIsland(p, K, len = 2.6) {
      ltrB(p, len, 0.1, 0.8, K.black, 0, 0.05, -0.05);
      ltrB(p, len, 0.78, 0.86, K.walnut, 0, 0.49, -0.05);
      ltrB(p, len + 0.06, 0.05, 1.12, K.marble, 0, 0.905, 0.07);
      const n = 3;
      for (let i = 0; i < n; i++) ltrStool(p, K, -len / 2 + (len / n) * (i + 0.5), 0.92, 0.66);
    }
// A bed: frame, mattress, a duvet folded back, four pillows, an upholstered headboard, a bench at its foot
function ltrBed(p, K, w = 1.93, len = 2.03) {
      ltrB(p, w + 0.1, 0.28, len + 0.1, K.walnut, 0, 0.2, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => ltrB(p, 0.07, 0.07, 0.07, K.black, sx * (w / 2 - 0.05), 0.035, sz * (len / 2 - 0.05)));
      ltrB(p, w - 0.04, 0.24, len - 0.04, K.linen, 0, 0.46, 0);
      const duv = len * 0.68;
      ltrB(p, w + 0.04, 0.08, duv, K.fabricLight, 0, 0.6, len / 2 - duv / 2 + 0.02);
      ltrB(p, w + 0.05, 0.09, 0.26, K.linen, 0, 0.62, len / 2 - duv + 0.1);
      ltrB(p, w + 0.06, 0.05, 0.5, K.fabricBlue, 0, 0.66, len / 2 - 0.35);           // a throw across the foot
      [-1, 1].forEach(s => { ltrB(p, w / 2 - 0.12, 0.16, 0.42, K.linen, s * (w / 4), 0.66, -len / 2 + 0.3, { rx: -0.35 }); ltrB(p, w / 2 - 0.2, 0.14, 0.36, K.fabricLight, s * (w / 4), 0.7, -len / 2 + 0.55); });
      ltrB(p, w + 0.24, 1.1, 0.12, K.fabric, 0, 0.75, -len / 2 - 0.08);
      ltrB(p, 1.4, 0.06, 0.42, K.walnut, 0, 0.46, len / 2 + 0.4);
      ltrB(p, 1.36, 0.08, 0.38, K.fabricBlue, 0, 0.51, len / 2 + 0.4);
      [-1, 1].forEach(s => ltrB(p, 0.05, 0.44, 0.38, K.walnut, s * 0.66, 0.22, len / 2 + 0.4));
    }
// A nightstand with a drawer and a lamp
function ltrNightstand(p, K) {
      ltrB(p, 0.5, 0.5, 0.42, K.walnut, 0, 0.25, 0);
      ltrB(p, 0.44, 0.012, 0.02, K.brass, 0, 0.38, 0.215);
      ltrTableLamp(p, K, 0.05, 0.5, -0.04);
    }
// A wardrobe: a carcass with doors and long handles (len along x, 0.62 deep, 2.4 high)
function ltrWardrobe(p, K, len = 3.0) {
      ltrB(p, len, 2.4, 0.6, K.walnut, 0, 1.2, 0);
      const n = Math.max(2, Math.round(len / 0.6));
      for (let i = 0; i < n; i++) {
        const x = -len / 2 + (len / n) * (i + 0.5);
        ltrB(p, len / n - 0.008, 2.36, 0.02, K.oak, x, 1.2, 0.305);
        ltrB(p, 0.02, 0.5, 0.03, K.brass, x + (i % 2 ? -1 : 1) * (len / n / 2 - 0.06), 1.15, 0.33);
      }
    }
// A desk with a monitor, a lamp, a chair
function ltrDesk(p, K) {
      ltrB(p, 1.6, 0.04, 0.75, K.oak, 0, 0.74, 0);
      [-1, 1].forEach(s => ltrB(p, 0.04, 0.72, 0.7, K.black, s * 0.76, 0.36, 0));
      ltrB(p, 0.6, 0.36, 0.03, K.black, 0, 1.0, -0.22); ltrB(p, 0.56, 0.32, 0.005, K.screen, 0, 1.0, -0.204, { shadow: false });
      ltrB(p, 0.06, 0.2, 0.06, K.black, 0, 0.84, -0.24); ltrB(p, 0.44, 0.02, 0.15, K.ceramic, 0, 0.77, 0.08);
      ltrTableLamp(p, K, 0.6, 0.76, -0.2);
      const c = new THREE.Group(); c.position.set(0, 0, 0.65); p.add(c);
      ltrC(c, 0.26, 0.26, 0.02, K.chrome, 0, 0.03, 0, 5);
      ltrC(c, 0.025, 0.025, 0.42, K.chrome, 0, 0.24, 0, 8);
      ltrB(c, 0.5, 0.08, 0.48, K.leather, 0, 0.48, 0);
      ltrB(c, 0.48, 0.5, 0.07, K.leather, 0, 0.8, 0.25, { rx: -0.1 });
    }
// A bookcase full of books (len along x, 0.38 deep)
function ltrBookcase(p, K, len = 2.4, h = 2.4) {
      ltrB(p, len, h, 0.03, K.walnut, 0, h / 2, -0.18);
      [-1, 1].forEach(s => ltrB(p, 0.04, h, 0.38, K.walnut, s * (len / 2 - 0.02), h / 2, 0));
      const shelves = Math.round(h / 0.4);
      for (let s = 0; s <= shelves; s++) {
        const y = 0.02 + s * (h - 0.04) / shelves;
        ltrB(p, len - 0.06, 0.03, 0.36, K.walnut, 0, y, 0);
        if (s === shelves) break;
        let x = -len / 2 + 0.07, k = s * 5;
        while (x < len / 2 - 0.12) {
          const bw = 0.03 + ((k * 7) % 5) * 0.008, bh = 0.22 + ((k * 5) % 4) * 0.03;
          if ((k + s) % 13 === 6) { x += 0.14; k++; continue; }
          ltrB(p, bw, bh, 0.22, K.book[k % K.book.length], x + bw / 2, y + 0.015 + bh / 2, 0.02, { shadow: false });
          x += bw + 0.004; k++;
        }
      }
    }
// The bathroom: a vanity with two basins and a mirror, a toilet, a walk-in shower, a freestanding tub,
// a towel rail (each its own call: they stand round the room)
function ltrVanity(p, K, len = 2.0) {
      ltrB(p, len, 0.5, 0.52, K.walnut, 0, 0.55, 0);
      ltrB(p, len - 0.02, 0.012, 0.02, K.brass, 0, 0.62, 0.265);
      ltrB(p, len + 0.02, 0.04, 0.55, K.marble, 0, 0.82, 0.01);
      [-1, 1].forEach(s => {
        const x = s * len / 4;
        ltrB(p, 0.46, 0.13, 0.36, K.ceramic, x, 0.9, 0.04);
        ltrB(p, 0.4, 0.01, 0.3, K.darkStone, x, 0.962, 0.04, { shadow: false });
        ltrC(p, 0.015, 0.015, 0.22, K.chrome, x, 0.95, -0.2, 8); ltrB(p, 0.02, 0.02, 0.14, K.chrome, x, 1.05, -0.14);
      });
      ltrB(p, len, 0.9, 0.025, K.mirror, 0, 1.55, -0.25);
      ltrB(p, len, 0.03, 0.06, K.downlight, 0, 2.03, -0.23, { shadow: false });
    }
function ltrToilet(p, K) {
      ltrB(p, 0.4, 0.38, 0.5, K.ceramic, 0, 0.19, 0.05);
      ltrC(p, 0.19, 0.17, 0.05, K.ceramic, 0, 0.405, 0.08, 18);
      ltrB(p, 0.42, 0.34, 0.16, K.ceramic, 0, 0.6, -0.24);
      ltrB(p, 0.06, 0.012, 0.03, K.chrome, 0.1, 0.78, -0.24);
    }
function ltrShower(p, K, w = 1.4, d = 1.2) {
      ltrB(p, w, 0.03, d, K.tile, 0, 0.015, 0, { shadow: false });
      ltrB(p, 0.012, 2.0, d * 0.8, K.glass, w / 2, 1.0, d * 0.1, { shadow: false });
      ltrB(p, 0.02, 2.0, 0.03, K.chrome, w / 2, 1.0, -d / 2 + 0.02);
      ltrC(p, 0.012, 0.012, 1.0, K.chrome, -w / 2 + 0.08, 1.6, 0, 6);
      ltrC(p, 0.11, 0.11, 0.015, K.chrome, -w / 2 + 0.2, 2.1, 0, 16);
      ltrB(p, 0.14, 0.012, 0.012, K.chrome, -w / 2 + 0.14, 2.1, 0);
      ltrB(p, 0.06, 0.14, 0.04, K.chrome, -w / 2 + 0.03, 1.1, 0);
    }
function ltrTub(p, K) {
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.58, 28), K.ceramic); outer.scale.set(1.7, 1, 0.82); outer.position.y = 0.29; outer.castShadow = true; p.add(outer);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.02, 24), K.glass); water.scale.set(1.7, 1, 0.82); water.position.y = 0.5; p.add(water);
      ltrC(p, 0.018, 0.018, 0.9, K.chrome, 0.95, 0.45, 0, 8); ltrB(p, 0.2, 0.02, 0.02, K.chrome, 0.86, 0.9, 0);
    }
function ltrTowelRail(p, K, x, z, ry = 0) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
      [-1, 1].forEach(s => ltrB(g, 0.02, 0.9, 0.02, K.chrome, s * 0.3, 1.1, 0.06));
      [0.8, 1.1, 1.4].forEach(y => ltrB(g, 0.62, 0.02, 0.02, K.chrome, 0, y, 0.06));
      ltrB(g, 0.5, 0.5, 0.03, K.fabricLight, 0, 1.18, 0.08);
    }
// A bar: a walnut front with a brass foot rail and a marble top at 1.07 m (len along x, the guests' side +z)
function ltrBar(p, K, len = 5.0) {
      ltrB(p, len, 1.02, 0.55, K.walnut, 0, 0.51, 0);
      ltrB(p, len + 0.1, 0.05, 0.75, K.marble, 0, 1.045, 0.08);
      ltrB(p, len, 0.03, 0.03, K.brass, 0, 0.22, 0.4);
      for (let x = -len / 2 + 0.3; x <= len / 2 - 0.3; x += 1.2) ltrB(p, 0.03, 0.2, 0.15, K.brass, x, 0.12, 0.33);
      ltrB(p, len - 0.2, 0.05, 0.4, K.walnut, 0, 0.85, -0.22);
      const n = Math.max(2, Math.round(len / 0.65));
      for (let i = 0; i < n; i++) ltrStool(p, K, -len / 2 + (len / n) * (i + 0.5), 0.85, 0.76);
    }
// The back bar on the wall behind it: lit shelves of bottles in front of a mirror
function ltrBackBar(p, K, len = 5.0) {
      ltrB(p, len, 0.9, 0.5, K.walnut, 0, 0.45, 0);
      ltrB(p, len, 0.04, 0.52, K.marble, 0, 0.92, 0);
      ltrB(p, len, 1.3, 0.02, K.mirror, 0, 1.75, -0.22);
      const bottles = [K.bottleGreen, K.bottleAmber, K.bottleClear];
      [1.25, 1.65, 2.05].forEach((y, row) => {
        ltrB(p, len, 0.03, 0.24, K.glass, 0, y, -0.1, { shadow: false });
        ltrB(p, len, 0.012, 0.04, K.downlight, 0, y - 0.03, -0.2, { shadow: false });
        for (let x = -len / 2 + 0.12, k = row * 3; x < len / 2 - 0.1; x += 0.13, k++) {
          if (k % 7 === 3) continue;
          const h = 0.24 + (k % 3) * 0.04;
          ltrC(p, 0.035, 0.035, h, bottles[k % 3], x, y + 0.015 + h / 2, -0.1, 8, { shadow: false });
        }
      });
      ltrB(p, len + 0.2, 0.08, 0.3, K.walnut, 0, 2.45, -0.08);
    }
// A viewing rail on the inside of the glass: posts every 1.5 m, a top rail at 1.07 m and a mid rail
function ltrViewRail(p, K, len) {
      const n = Math.max(1, Math.round(len / 1.5));
      for (let i = 0; i <= n; i++) ltrB(p, 0.04, 1.07, 0.04, K.steel, -len / 2 + (len / n) * i, 0.535, 0);
      ltrB(p, len, 0.05, 0.07, K.steel, 0, 1.07, 0);
      ltrB(p, len, 0.025, 0.025, K.steel, 0, 0.55, 0);
    }
// Coin-operated binoculars on a post, looking out (+z)
function ltrBinoculars(p, K) {
      ltrC(p, 0.16, 0.2, 0.06, K.black, 0, 0.03, 0, 14);
      ltrC(p, 0.06, 0.07, 1.05, K.steel, 0, 0.55, 0, 10);
      ltrB(p, 0.36, 0.2, 0.26, K.steel, 0, 1.17, 0);
      [-1, 1].forEach(s => ltrC(p, 0.06, 0.06, 0.26, K.black, s * 0.09, 1.2, 0.18, 12, { rx: Math.PI / 2 }));
      ltrB(p, 0.08, 0.1, 0.03, K.brass, 0.12, 1.08, -0.14);
    }
// A wall in metres along x (len), h high, 0.12 thick, with door openings ({ x, w }) 2.1 m high; each door
// gets a casing and a leaf standing open at 90 degrees into -z
function ltrWall(p, K, len, h, doors = [], m = K.plaster) {
      const t = 0.12, dh = 2.1, cuts = doors.slice().sort((a, b) => a.x - b.x);
      let x = -len / 2;
      cuts.forEach(d => {
        const a = d.x - d.w / 2, b = d.x + d.w / 2;
        if (a > x) ltrB(p, a - x, h, t, m, (x + a) / 2, h / 2, 0);
        ltrB(p, d.w, h - dh, t, m, d.x, dh + (h - dh) / 2, 0);
        [-1, 1].forEach(s => [-1, 1].forEach(f => ltrB(p, 0.07, dh + 0.07, 0.02, K.oak, d.x + s * (d.w / 2 + 0.035), (dh + 0.07) / 2, f * (t / 2 + 0.01))));
        [-1, 1].forEach(f => ltrB(p, d.w + 0.14, 0.07, 0.02, K.oak, d.x, dh + 0.035, f * (t / 2 + 0.01)));
        const hinge = d.hinge === 'right' ? 1 : -1;
        ltrB(p, 0.04, dh - 0.01, d.w - 0.02, K.oak, d.x + hinge * (d.w / 2 - 0.02), dh / 2, -(d.w / 2) - t / 2);
        ltrB(p, 0.03, 0.02, 0.12, K.brass, d.x + hinge * (d.w / 2 - 0.06), 1.0, -d.w + 0.06);
        x = b;
      });
      if (x < len / 2) ltrB(p, len / 2 - x, h, t, m, (x + len / 2) / 2, h / 2, 0);
    }
// An EXIT sign (lit green) at x, y, z in metres, facing +z
function ltrExitSign(W, p, K, x, y, z) {
      ltrB(p, 0.4, 0.18, 0.05, K.black, x, y, z);
      const s = laPolSignNight(W, 'EXIT', 0.36, 0.14, { bg: '#0f5132', fg: '#d1fae5', on: 1.8, day: 0.9, family: 'Arial Black, Arial, sans-serif' });
      s.position.set(x, y, z + 0.03); p.add(s);
    }

// --- The core: the fire stair beside the lift ----------------------------------------------------------
// A stair enclosure (w x d metres outside, h high): walls round it, a steel fire door 0.9 x 2.1 m in the
// middle of its front (+z) with a vision panel, a push bar and a closer, an EXIT sign over it; with
// flights, two flights of 1.2 m inside rising to the next level (risers 0.175 m, treads 0.28 m) round a
// half landing, steel handrails at 0.9 m. Its origin is the middle of its front wall, on the floor.
function ltrStairCore(W, p, K, h, w = 2.8, d = 5.0, opts = {}) {
      const t = 0.2, dw = 0.9, dh = 2.1, wall = opts.wall || K.wallStone, dx = opts.doorX || 0;
      // walls
      const a = dx - dw / 2, b = dx + dw / 2;
      ltrB(p, a + w / 2, h, t, wall, (-w / 2 + a) / 2, h / 2, -t / 2);
      ltrB(p, w / 2 - b, h, t, wall, (b + w / 2) / 2, h / 2, -t / 2);
      ltrB(p, dw, h - dh, t, wall, dx, dh + (h - dh) / 2, -t / 2);
      if (opts.back !== false) ltrB(p, w, h, t, wall, 0, h / 2, -d + t / 2);
      [-1, 1].forEach(s => { if (!(opts.noSide && opts.noSide === s)) ltrB(p, t, h, d - 2 * t, wall, s * (w / 2 - t / 2), h / 2, -d / 2); });
      // the door: a frame, the leaf (closed), a vision panel, a push bar, a closer, the sign
      [-1, 1].forEach(s => ltrB(p, 0.06, dh + 0.06, t + 0.04, K.frame, dx + s * (dw / 2 + 0.03), (dh + 0.06) / 2, -t / 2));
      ltrB(p, dw + 0.12, 0.06, t + 0.04, K.frame, dx, dh + 0.03, -t / 2);
      if (opts.leaf !== false) {   // (false: the house's own model brings the leaf, js/lapenthouse.js)
        ltrB(p, dw - 0.01, dh - 0.01, 0.045, K.doorSteel, dx, dh / 2, 0.005);
        ltrB(p, 0.18, 0.6, 0.05, K.glass, dx - 0.2, 1.45, 0.01, { shadow: false });
        ltrB(p, 0.7, 0.04, 0.06, K.chrome, dx, 1.0, 0.06);
        [-1, 1].forEach(s => ltrB(p, 0.03, 0.06, 0.06, K.chrome, dx + s * 0.34, 1.0, 0.04));
        ltrB(p, 0.3, 0.06, 0.07, K.black, dx + 0.2, dh - 0.08, 0.05);
      }
      ltrExitSign(W, p, K, dx, dh + 0.25, 0.02);
      if (opts.flights === false) return;
      // two flights to the next level: up northwards on the west half, the half landing, up south on the east
      const iw = w - 2 * t, fw = (iw - 0.1) / 2, rise = 0.175, tread = 0.28, n = Math.max(2, Math.round(h / rise)), per = Math.ceil(n / 2);
      const r = h / n, z0 = -t - 1.2;                    // the floor landing inside the door is 1.2 m deep
      ltrB(p, iw, 0.02, 1.2, K.concrete, 0, 0.01, -t - 0.6, { shadow: false });
      for (let i = 0; i < per; i++) ltrB(p, fw, r * (i + 1), tread, K.concrete, -iw / 2 + fw / 2, r * (i + 1) / 2, z0 - tread * (i + 0.5));
      const zl = z0 - tread * per, land = Math.max(0.3, (d - t) + zl);   // (up to the back wall: 1.2 m at least stood out through it, in the penthouse's corridor as a bar in the air)
      ltrB(p, iw, 0.2, land, K.concrete, 0, r * per - 0.1, zl - land / 2);
      for (let i = 0; i < n - per; i++) ltrB(p, fw, 0.2, tread, K.concrete, iw / 2 - fw / 2, r * (per + i + 1) - 0.1, zl + tread * (i + 0.5));
      // handrails at 0.9 m above the nosings, on the walls and round the inside
      const run = tread * per, rise1 = r * per, ang = Math.atan2(rise1, run), len = Math.hypot(run, rise1);
      [[-iw / 2 + 0.05, 1], [-0.05, 1], [0.05, -1], [iw / 2 - 0.05, -1]].forEach(([x, dir]) => {
        const zc = dir > 0 ? z0 - run / 2 : zl + run / 2, yc = dir > 0 ? rise1 / 2 + 0.9 : rise1 + rise1 / 2 + 0.9;
        ltrB(p, 0.04, 0.04, len, K.steel, x, yc, zc, { rx: dir > 0 ? ang : -ang });
      });
    }

// --- Light that lights the room after dark -------------------------------------------------------------
// One warm point light per room, in the room from the start (so the count of lights never changes and no
// shader is rebuilt), off by day, coming up at dusk like the house's room light (js/house.js roomLight).
// On Low there is none: the lamps' glow and the room light while he is in (laInteriorLight) remain.
function ltrRoomLight(W, parent, x, y, z, power = 26, range = 16) {
      if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') return null;
      const L = new THREE.PointLight(0xffc98a, 0, range, 1.6);
      L.position.set(x, y, z);
      if (typeof LA_LAYER !== 'undefined') L.layers.enable(LA_LAYER);
      parent.add(L);
      let next = 0;
      W.ticks.push(t => {
        if (t < next) return;
        next = t + 1;
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
        L.intensity = dark > 0.15 ? power * Math.min(1, (dark - 0.15) / 0.35) : 0;
      });
      return L;
    }
