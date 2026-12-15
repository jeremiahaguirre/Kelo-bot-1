// Kelo-bot-1 — js/railbridge.js
// Loaded after railway.js. The road bridge over the LA railway and the ends of its two platforms at z -94
// (Jeremiah, 2026-12-15: site A, "the bridge pass over pass road"; SITE.railBridge in js/sitedata.js). Like
// the railway it is there only while the LA expansion is on, and it replaces Helipad Lane's level crossing:
// with it on, the way from the north yard to the helipad is Bridge Lane, the bridge and the Helipad link.
//
// The bridge itself (deck, piers, railings, abutments) and the open span that carries the west ramp over
// Pass Road are real-size Blender models (tools/blender/buildings/rail_bridge.py, pass_road_span.py, CC0);
// their colliders are the models' footprints over the road (the parapets). A drawn deck stands in until the
// file is in. The ramps are retained fill between concrete walls, standing on the drawn ground, drawn here
// from the same numbers the game drives on: each falls evenly from the deck's road surface at its abutment
// to the ground at its foot (8 per cent or less, tests/rail-bridge.test.js). Their walls are colliders; the
// foot is the only way on.
//
// Two levels: over the open spans (the deck between its abutments, over the rail and the platform ends, and
// the span over Pass Road) a thing is either on the road on top or on the ground under it. Kelo-1 (and what
// he rides) is on top when he was last within 3 units of its surface there (railBridgeNoteBot, from the
// places that set his height); anything else is under it. Under a span the road surface and the parapets
// are not there, and the piers and abutment faces are (`overhead` / `under` colliders, obstacleProbe in
// js/scene.js). Elsewhere on the bridge and its ramps everything stands on the road surface
// (railBridgeSurfaceAt, read by getIslandGroundHeight in js/scene.js).
const RAIL_BRIDGE = SITE.railBridge;
const RAIL_BRIDGE_WALL_T = 0.8;          // the ramps' parapet walls: 0.5 m thick, as the bridge's
const RAIL_BRIDGE_WALL_H = 0.8 * 1.6;    // 0.8 m over the road, as the bridge's parapet
let railBridgeGroup = null, railBridgeObstacles = [], railBridgeRampCache = null, railBridgeBot = null;
const RAIL_BRIDGE_LAYER = 3;             // within this of a span's road surface is on top of it

// The open spans along the bridge's line, as [x0, x1] (game x, the bridge runs east-west): between the
// deck's abutments, and each span's opening between its abutment faces
function railBridgeOpenings() {
      const B = RAIL_BRIDGE, a = B.abutT || 4;
      return [[B.deck.x0 + a, B.deck.x1 - a], ...(B.spans || []).map(s => [s.o0, s.o1])];
    }
function railBridgeInOpening(x, z) {
      if (Math.abs(z - RAIL_BRIDGE.z) > RAIL_BRIDGE.w / 2) return false;
      return railBridgeOpenings().some(([a, b]) => x > a && x < b);
    }
// Where Kelo-1 stood last (his height set from the ground: js/scene.js, js/vehicles.js)
function railBridgeNoteBot(y) {
      if (typeof state !== 'undefined' && state.botPos) railBridgeBot = { x: state.botPos.x, z: state.botPos.z, y };
    }
// The height a thing at (x, z) comes from, for choosing a level: fromY if given, else Kelo-1's last height
// when (x, z) is by him and he has not jumped since; null for anything else (it is on the ground)
function railBridgeFromY(x, z, fromY) {
      if (typeof fromY === 'number') return fromY;
      const b = railBridgeBot, p = typeof state !== 'undefined' ? state.botPos : null;
      if (!b || !p || Math.hypot(x - p.x, z - p.z) > 12 || Math.hypot(p.x - b.x, p.z - b.z) > 4) return null;
      return b.y;
    }
// Is a thing at (x, z) on the bridge's road there (true), under an open span (false)? Off the spans: true.
function railBridgeOnTop(x, z, fromY) {
      if (!railBridgeInOpening(x, z)) return true;
      const s = railBridgeRawSurfaceAt(x, z), fy = railBridgeFromY(x, z, fromY);
      return s !== null && fy !== null && fy >= s - RAIL_BRIDGE_LAYER;
    }

// The ramps' centre lines from their top ends, with the distance along each point, the length and the
// ground's height at the foot (the drawn ground, without the bridge)
function railBridgeRamps() {
      if (railBridgeRampCache) return railBridgeRampCache;
      const hw = RAIL_BRIDGE.w / 2;
      railBridgeRampCache = Object.entries(RAIL_BRIDGE.ramps).map(([id, pts]) => {
        const s = [0];
        for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const foot = pts[pts.length - 1], xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
        return { id, pts, s, L: s[s.length - 1], footY: getAnalyticalGroundHeight(foot[0], foot[1]),
          box: [Math.min(...xs) - hw, Math.min(...zs) - hw, Math.max(...xs) + hw, Math.max(...zs) + hw] };
      });
      return railBridgeRampCache;
    }
// A ramp's road surface at distance d from its top end
function railBridgeRampY(r, d) {
      const T = RAIL_BRIDGE.top;
      return T - (T - r.footY) * Math.min(1, Math.max(0, d / r.L));
    }
// Where (x, z) is on a ramp: { r, d (from the top), off (from the centre line) }, or null
function railBridgeOnRamp(x, z, pad = 0) {
      const hw = RAIL_BRIDGE.w / 2 + pad;
      for (const r of railBridgeRamps()) {
        if (x < r.box[0] - pad || z < r.box[1] - pad || x > r.box[2] + pad || z > r.box[3] + pad) continue;
        // (past the foot is the ground, past the top end the abutment: a line square across each end)
        const tAt = i => { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az; return ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); };
        if (tAt(r.pts.length - 1) > 1 || tAt(1) < 0) continue;
        let best = null;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
          const t = ((x - ax) * dx + (z - az) * dz) / l2;
          const tc = Math.max(0, Math.min(1, t)), off = Math.hypot(x - (ax + dx * tc), z - (az + dz * tc));
          if (off <= hw && (!best || off < best.off)) best = { r, d: r.s[i - 1] + Math.sqrt(l2) * tc, off };
        }
        if (best) return best;
      }
      return null;
    }
// The bridge's road surface (deck, abutments or a ramp) at (x, z), or null (off it, or the LA expansion off)
function railBridgeRawSurfaceAt(x, z) {
      if (typeof laExpansionOn !== 'function' || !laExpansionOn()) return null;
      const B = RAIL_BRIDGE;
      if (x < -100 || x > 300 || z > B.z + B.w || z < -175) return null;
      if (x >= B.deck.x0 && x <= B.deck.x1 && Math.abs(z - B.z) <= B.w / 2) return B.top;
      const on = railBridgeOnRamp(x, z);
      return on ? railBridgeRampY(on.r, on.d) : null;
    }
// ...as stood on: under an open span it is not there (fromY: the height the thing comes from, if known)
function railBridgeSurfaceAt(x, z, fromY) {
      const s = railBridgeRawSurfaceAt(x, z);
      if (s === null || !railBridgeInOpening(x, z)) return s;
      return railBridgeOnTop(x, z, fromY) ? s : null;
    }
// A ramp's centre line at distance d from its top end
function railBridgeRampPoint(r, d) {
      let i = 1;
      while (i < r.s.length - 1 && r.s[i] < d) i++;
      const t = Math.max(0, Math.min(1, (d - r.s[i - 1]) / ((r.s[i] - r.s[i - 1]) || 1)));
      return { x: r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * t, z: r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * t };
    }
// The stretches of a ramp carried by a span (no fill, no walls there), as [d0, d1] from its top end
function railBridgeRampGaps(r) {
      return (RAIL_BRIDGE.spans || []).filter(s => s.ramp === r.id).map(s => {
        const a = railBridgeOnRamp(s.x1, RAIL_BRIDGE.z), b = railBridgeOnRamp(s.x0, RAIL_BRIDGE.z);
        return [Math.min(a.d, b.d), Math.max(a.d, b.d)];
      });
    }

// The ramps drawn: the road on top, the walls down to the ground (0.3 into it) and their tops
function railBridgeRampMesh() {
      const pos = [], col = [], idx = [], c = new THREE.Color();
      const v = (x, y, z, hex) => { c.setHex(hex); pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
      const quad = (a, b, cc, d) => idx.push(a, b, cc, a, cc, d);
      const H = RAIL_BRIDGE.roadW / 2, T = RAIL_BRIDGE_WALL_T, WH = RAIL_BRIDGE_WALL_H;
      railBridgeRamps().forEach(r => {
        // samples every 2 units, at every corner and at each span's ends, each with its sideways normal
        const gaps = railBridgeRampGaps(r), ds = new Set();
        for (let i = 1; i < r.pts.length; i++) { const l = r.s[i] - r.s[i - 1], n = Math.max(1, Math.ceil(l / 2)); for (let k = 0; k <= n; k++) ds.add(r.s[i - 1] + l * k / n); }
        gaps.forEach(([a, b]) => { ds.add(a); ds.add(b); });
        const smp = [...ds].sort((a, b) => a - b).map(d => ({ ...railBridgeRampPoint(r, d), d }));
        smp.forEach((p, i) => {
          const a = smp[Math.max(0, i - 1)], b = smp[Math.min(smp.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
          p.nx = -(b.z - a.z) / l; p.nz = (b.x - a.x) / l; p.y = railBridgeRampY(r, p.d);
        });
        // [offset from the centre line, lift over the road (null: the ground under it), colour] across the ramp
        const rows = [
          [-H - T, null, 0x8f8a82], [-H - T, WH, 0xb5b0a8], [-H, WH, 0xb5b0a8], [-H, 0, 0xa8a39b], [-H, 0.012, 0x3a3d42],
          [H, 0.012, 0x3a3d42], [H, 0, 0xa8a39b], [H, WH, 0xb5b0a8], [H + T, WH, 0xb5b0a8], [H + T, null, 0x8f8a82]
        ];
        const ring = smp.map(p => rows.map(([o, lift, hex]) => {
          const x = p.x + p.nx * o, z = p.z + p.nz * o;
          return v(x, lift === null ? getAnalyticalGroundHeight(x, z) - 0.3 : p.y + lift, z, hex);
        }));
        // (the material is two-sided: the walls are seen from both sides)
        // (not over a span: the span's model carries the road there, and its abutments close the fill's ends)
        const inGap = (a, b) => gaps.some(([g0, g1]) => a >= g0 - 1e-6 && b <= g1 + 1e-6);
        for (let i = 1; i < ring.length; i++) {
          if (inGap(smp[i - 1].d, smp[i].d)) continue;
          for (let j = 1; j < rows.length; j++) quad(ring[i - 1][j - 1], ring[i][j - 1], ring[i][j], ring[i - 1][j]);
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
      m.name = 'railBridgeRamps';
      m.receiveShadow = true;
      return m;
    }
// The ramps' walls as colliders: a thin box along each side of each stretch (the foot end stays open, and
// none over a span), and across each fill's end where it meets a span (in the way of what is under it)
function railBridgeRampObstacles() {
      const out = [], off = RAIL_BRIDGE.roadW / 2 + RAIL_BRIDGE_WALL_T / 2;
      railBridgeRamps().forEach(r => {
        const gaps = railBridgeRampGaps(r);
        for (let i = 1; i < r.pts.length; i++) {
          // the stretch less the spans on it
          let parts = [[r.s[i - 1], r.s[i]]];
          gaps.forEach(([g0, g1]) => { parts = parts.flatMap(([a, b]) => (g1 <= a || g0 >= b) ? [[a, b]] : [[a, g0], [g1, b]].filter(([p, q]) => q - p > 1e-6)); });
          parts.forEach(([a, b]) => {
            const A = railBridgeRampPoint(r, a), Bp = railBridgeRampPoint(r, b), l = b - a, ux = (Bp.x - A.x) / l, uz = (Bp.z - A.z) / l;
            [-1, 1].forEach(sd => out.push(obstacleBox((A.x + Bp.x) / 2 - uz * off * sd, (A.z + Bp.z) / 2 + ux * off * sd, l / 2 + 0.05, RAIL_BRIDGE_WALL_T / 2,
              { rot: Math.atan2(-uz, ux), railBridge: r.id, placeR: -Infinity })));
          });
        }
      });
      return out;
    }
// The parapets of a model as colliders, cut where they cross an opening: there they are over the heads of
// what is under it (`overhead`: in the way only on top); the piers and the abutments' faces are in the way
// only under it (`under`)
function railBridgeModelObstacles(file, x, z, tag) {
      const ops = railBridgeOpenings(), out = [];
      (typeof buildingPropObstacles === 'function' ? buildingPropObstacles(file, x, z, 0, { railBridge: tag, placeR: -Infinity }) : []).forEach(o => {
        let cuts = [[o.x - o.hw, o.x + o.hw, false]];
        ops.forEach(([a, b]) => { cuts = cuts.flatMap(([p, q, over]) => over || b <= p || a >= q ? [[p, q, over]] : [[p, a, false], [Math.max(a, p), Math.min(b, q), true], [b, q, false]].filter(([m, n]) => n - m > 1e-6)); });
        const { x: _x, z: _z, hw: _hw, hd: _hd, r: _r, rot: _rot, ...ex } = o;
        cuts.forEach(([p, q, over]) => out.push(obstacleBox((p + q) / 2, o.z, (q - p) / 2, o.hd, over ? { ...ex, overhead: true } : ex)));
      });
      return out;
    }
function railBridgeUnderObstacles() {
      const B = RAIL_BRIDGE, hw = B.w / 2, out = [], ex = { railBridge: 'under', under: true, placeR: -Infinity };
      B.piers.forEach(px => out.push(obstacleBox(px, B.z, 0.6, 4.8, ex)));
      railBridgeOpenings().forEach(([a, b]) => { out.push(obstacleBox(a - 0.4, B.z, 0.4, hw, ex), obstacleBox(b + 0.4, B.z, 0.4, hw, ex)); });
      return out;
    }
// The deck drawn plainly until the model is in (and if it fails to load)
function railBridgeDrawnDeck() {
      const B = RAIL_BRIDGE, g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xb5b0a8, roughness: 0.9 });
      const L = B.deck.x1 - B.deck.x0, mid = (B.deck.x0 + B.deck.x1) / 2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(L, B.deckDepth, B.w), mat);
      deck.position.set(mid, B.top - B.deckDepth / 2, B.z);
      g.add(deck);
      [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.BoxGeometry(L, RAIL_BRIDGE_WALL_H, RAIL_BRIDGE_WALL_T), mat); p.position.set(mid, B.top + RAIL_BRIDGE_WALL_H / 2, B.z + sd * (B.w / 2 - RAIL_BRIDGE_WALL_T / 2)); g.add(p); });
      B.piers.forEach(px => { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, B.top - B.deckDepth, 9.6), mat); p.position.set(px, (B.top - B.deckDepth) / 2, B.z); g.add(p); });
      g.name = 'railBridgeDrawn';
      return g;
    }
function railBridgeBuild3D() {
      if (railBridgeGroup || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return railBridgeGroup;
      const B = RAIL_BRIDGE, g = new THREE.Group();
      g.name = 'railBridge';
      const drawn = railBridgeDrawnDeck();
      g.add(drawn, railBridgeRampMesh());
      if (typeof buildingPropModel === 'function') {
        buildingPropModel(B.model.file, g, [{ x: B.model.x, y: B.top, z: B.z, ry: 0, fallback: [drawn] }]);
        // each span's model: its origin on the ramp's road at its middle (the model carries the ramp's grade)
        (B.spans || []).forEach(sp => buildingPropModel(sp.model.file, g, [{ x: sp.model.x, y: railBridgeRawSurfaceAt(sp.model.x, B.z), z: B.z, ry: 0 }]));
      }
      railBridgeObstacles = [...railBridgeModelObstacles(B.model.file, B.model.x, B.z, 'deck'),
        ...(B.spans || []).flatMap(sp => railBridgeModelObstacles(sp.model.file, sp.model.x, B.z, sp.id)), ...railBridgeRampObstacles(), ...railBridgeUnderObstacles()];
      if (typeof addObstacle === 'function') addObstacle(railBridgeObstacles);
      scene.add(g);
      railBridgeGroup = g;
      return g;
    }
function railBridgeRemove3D() {
      if (railBridgeObstacles.length && typeof worldObstacles !== 'undefined') {
        worldObstacles = worldObstacles.filter(o => !railBridgeObstacles.includes(o));
        if (typeof obstacleVersion !== 'undefined') obstacleVersion++;
      }
      railBridgeObstacles = [];
      if (railBridgeGroup) { scene.remove(railBridgeGroup); railBridgeGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); railBridgeGroup = null; }
    }
// On or off with the railway (js/railway.js railSync): the bridge, its roads' surfaces and their paint
function railBridgeSync(on) {
      if (on) railBridgeBuild3D(); else railBridgeRemove3D();
      if (typeof refreshRoadSurfaces3D === 'function') refreshRoadSurfaces3D();
      if (typeof siteRefreshValley === 'function' && typeof KELO_ROADS !== 'undefined') {
        KELO_ROADS.filter(r => r.laOnly || r.laOff).forEach(r => {
          const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]), h = r.w / 2 + 1;
          siteRefreshValley({ minX: Math.min(...xs) - h, maxX: Math.max(...xs) + h, minZ: Math.min(...zs) - h, maxZ: Math.max(...zs) + h });
        });
      }
    }
