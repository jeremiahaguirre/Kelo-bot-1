// Kelo-bot-1 — js/railbridge.js
// Loaded after railway.js. The road bridge over the LA railway just north of the north platform (Jeremiah,
// 2026-12-15: "go with the bridge proposal at z -178"; SITE.railBridge in js/sitedata.js). Like the railway
// it is there only while the LA expansion is on, and it replaces Helipad Lane's level crossing: with it on,
// the way from the north yard to the helipad is Bridge Lane, the bridge and the Helipad link (SITE.roads).
//
// The bridge itself (deck, piers, railings, abutments) is a real-size Blender model
// (tools/blender/buildings/rail_bridge.py, assets/models/buildings/rail-bridge.glb, CC0); its colliders
// are the model's footprint over the road (the parapets). A drawn deck stands in until the file is in.
// The ramps are retained fill between concrete walls, standing on the drawn ground, drawn here from the
// same numbers the game drives on: each falls evenly from the deck's road surface at its abutment to the
// ground at its foot (8 per cent or less, tests/rail-bridge.test.js). Their walls are colliders; the foot
// is the only way on. Anything standing on the deck or a ramp is on its road surface (railBridgeSurfaceAt,
// read by getIslandGroundHeight in js/scene.js), so a vehicle climbs it, crosses and comes down.
const RAIL_BRIDGE = SITE.railBridge;
const RAIL_BRIDGE_WALL_T = 0.8;          // the ramps' parapet walls: 0.5 m thick, as the bridge's
const RAIL_BRIDGE_WALL_H = 0.8 * 1.6;    // 0.8 m over the road, as the bridge's parapet
let railBridgeGroup = null, railBridgeObstacles = [], railBridgeRampCache = null;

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
function railBridgeSurfaceAt(x, z) {
      if (typeof laExpansionOn !== 'function' || !laExpansionOn()) return null;
      const B = RAIL_BRIDGE;
      if (x < -90 || x > 290 || z > B.z + B.w || z < -260) return null;
      if (x >= B.deck.x0 && x <= B.deck.x1 && Math.abs(z - B.z) <= B.w / 2) return B.top;
      const on = railBridgeOnRamp(x, z);
      return on ? railBridgeRampY(on.r, on.d) : null;
    }

// The ramps drawn: the road on top, the walls down to the ground (0.3 into it) and their tops
function railBridgeRampMesh() {
      const pos = [], col = [], idx = [], c = new THREE.Color();
      const v = (x, y, z, hex) => { c.setHex(hex); pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
      const quad = (a, b, cc, d) => idx.push(a, b, cc, a, cc, d);
      const H = RAIL_BRIDGE.roadW / 2, T = RAIL_BRIDGE_WALL_T, WH = RAIL_BRIDGE_WALL_H;
      railBridgeRamps().forEach(r => {
        // samples every 2 units and at every corner, each with its sideways normal
        const smp = [];
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 2));
          for (let k = (i === 1 ? 0 : 1); k <= n; k++) smp.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n, d: r.s[i - 1] + l * k / n });
        }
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
        for (let i = 1; i < ring.length; i++) for (let j = 1; j < rows.length; j++) quad(ring[i - 1][j - 1], ring[i][j - 1], ring[i][j], ring[i - 1][j]);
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
// The ramps' walls as colliders: a thin box along each side of each stretch (the foot end stays open)
function railBridgeRampObstacles() {
      const out = [], off = RAIL_BRIDGE.roadW / 2 + RAIL_BRIDGE_WALL_T / 2;
      railBridgeRamps().forEach(r => {
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
          [-1, 1].forEach(sd => out.push(obstacleBox((ax + bx) / 2 - uz * off * sd, (az + bz) / 2 + ux * off * sd, l / 2 + 0.05, RAIL_BRIDGE_WALL_T / 2,
            { rot: Math.atan2(-uz, ux), railBridge: r.id, placeR: -Infinity })));
        }
      });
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
      if (typeof buildingPropModel === 'function') buildingPropModel(B.model.file, g, [{ x: B.model.x, y: B.top, z: B.z, ry: 0, fallback: [drawn] }]);
      const foot = typeof buildingPropObstacles === 'function' ? buildingPropObstacles(B.model.file, B.model.x, B.z, 0, { railBridge: 'deck', placeR: -Infinity }) : [];
      railBridgeObstacles = [...foot, ...railBridgeRampObstacles()];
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
