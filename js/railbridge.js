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
      if (!b || !p || Math.hypot(p.x - b.x, p.z - b.z) > 4) return null;
      if (Math.hypot(x - p.x, z - p.z) <= 12) return b.y;
      // (farther along the same open span he is on: his level too. Live 2026-12-21: a truck on the deck planned the
      // deck past 12 u ahead as the ground under it, its piers and the far abutment's face in the way)
      const B = RAIL_BRIDGE;
      if (Math.abs(p.z - B.z) > B.w / 2 || Math.abs(z - B.z) > B.w / 2) return null;
      const op = railBridgeOpenings().find(([a, c]) => p.x > a && p.x < c);
      return op && x > op[0] && x < op[1] ? b.y : null;
    }
// Is a thing at (x, z) on the bridge's road there (true), under an open span (false)? Off the spans: true.
function railBridgeOnTop(x, z, fromY) {
      if (!railBridgeInOpening(x, z)) return true;
      const s = railBridgeRawSurfaceAt(x, z), fy = railBridgeFromY(x, z, fromY);
      return s !== null && fy !== null && fy >= s - RAIL_BRIDGE_LAYER;
    }

// The level a collider of the open spans (`overhead` parapets, `under` piers and abutment faces) is judged at
// for a thing at (x, z): as railBridgeOnTop, except that beside the bridge (past its width, by an opening) a
// thing is on the ground. (Jeremiah, 2026-12-21: "he gets stuck at the bridge, he walks into the wall instead
// of going through underneath": the Pass Road span's north parapet with his clearance reaches past the
// bridge's width, where railBridgeOnTop says 'on top' (off the spans), so the walk grid's row just north of
// the span was shut from x 44 to 80 and the walk to the north yard stopped at the span.)
// Is he driving a motor vehicle (not the bike or the e-scooter, which go where he walks: the footpath rule,
// coordinator 2026-12-21)?
const RAIL_BRIDGE_FOOT_KINDS = ['bike', 'scooter'];
// (asked for a machine while he is still on foot: railBridgeForMotor(true) before, with what it gives back after)
let railBridgeAsMotor = false;
function railBridgeForMotor(on) { const was = railBridgeAsMotor; railBridgeAsMotor = on; return was; }
function railBridgeMotorRiding() {
      if (railBridgeAsMotor) return true;
      if (typeof state === 'undefined' || !state.riding) return false;
      const v = (state.vehicles || []).find(x => x.id === state.riding);
      return !(v && RAIL_BRIDGE_FOOT_KINDS.includes(v.kind));
    }
// Only for him on foot (or on the bike or e-scooter): what he drives keeps railBridgeOnTop as it was (coordinator, 2026-12-21: vehicles treat the
// ground beside the spans as before; their routes take the deck, tests/rail-bridge-walk.test.js).
function railBridgeColliderOnTop(x, z) {
      const B = RAIL_BRIDGE;
      // (a motor vehicle on the ground beside the span over Pass Road is under it too: that span's parapet shut the whole road
      // north of it, and no truck nor the airplane on its trailer got a way through, live 2026-12-23)
      if (railBridgeMotorRiding()) {
        const low = Math.abs(z - B.z) > B.w / 2 && (B.spans || []).some(s => x > s.o0 - 2 && x < s.o1 + 2) && !(railBridgeBot && railBridgeBot.y > RAIL_BRIDGE_LAYER && Math.hypot(state.botPos.x - railBridgeBot.x, state.botPos.z - railBridgeBot.z) < 12);
        return low ? false : railBridgeOnTop(x, z);
      }
      if (Math.abs(z - B.z) > B.w / 2 && railBridgeOpenings().some(([a, b]) => x > a - 2 && x < b + 2)) return false;
      if (railBridgePlan) return true;
      return railBridgeOnTop(x, z);
    }

// A walk that starts or ends up on the bridge is planned over its road: every open span at the road's level, however far ahead
// (BUG-318: the deck more than 12 u ahead of him on the ramp was planned as the ground under it, a pier and an abutment's face
// across it, and whenever he looked for his way again he turned round, down the ramp and never got there). railBridgePlan: such
// a search is going on.
let railBridgePlan = false;
function railBridgeUp(p) { return !!railBridgeGroup && railBridgeRawSurfaceAt(p.x, p.z) !== null && railBridgeOnTop(p.x, p.z); }
// The way from one place to the other over the bridge's road, or null: neither is up there, or there is none that way
function railBridgeWay(from, to) {
      if (railBridgePlan || !railBridgeGroup || railBridgeMotorRiding()) return null;
      const up = railBridgeUp(from);
      if (!up && (railBridgeRawSurfaceAt(to.x, to.z) === null || railBridgeInOpening(to.x, to.z))) return null;
      const keep = currentPathPartial;
      const way = (a, b, over) => { railBridgePlan = over; try { const path = findPath(a, b); return currentPathPartial ? null : path; } finally { railBridgePlan = false; } };
      let path = up ? way(from, to, true) : null;
      if (!path) {   // (by a ramp's foot, the likelier one first: down to the ground there, or up from it. By this one measure from wherever he
        // stands on the ground: looking again on his way he turned round for the other foot, to and fro for good)
        const feet = railBridgeRamps().map(({ pts }) => { const [[ax, az], [bx, bz]] = pts.slice(-2), l = Math.hypot(bx - ax, bz - az); return { x: bx + (bx - ax) / l * 1.5, z: bz + (bz - az) / l * 1.5 }; });   // (1.5 u past its end)
        const far = f => Math.hypot(f.x - from.x, f.z - from.z) + Math.hypot(f.x - to.x, f.z - to.z);
        for (const f of feet.sort((a, b) => far(a) - far(b))) {
          const a = way(from, f, up), b = a && way(f, to, !up);
          if (b) { path = [...a, ...b]; break; }
        }
      }
      currentPathPartial = path ? false : keep;
      return path;
    }

// Is a thing at (x, z) up on an open span's road (the bridge built)? Then only the bridge's own colliders are in its
// way, nothing on the ground under it (live 2026-12-21: the station platform under the deck, a ground collider,
// stopped a truck on the deck at (117.9, -94.3))
function railBridgeAboveGround(x, z) {
      return !!railBridgeGroup && railBridgeInOpening(x, z) && railBridgeColliderOnTop(x, z);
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

// The ramps' retaining walls, in real sizes (units): precast facing panels on a wall 0.35 m thick, a cast
// coping 0.15 m deep on top that overhangs the panels' face by 0.05 m, and a footing strip 0.15 m proud of
// the panels and 0.3 m over the ground at their foot. The footing's face is the wall's outside (the road's
// half width + RAIL_BRIDGE_WALL_T), so what is drawn ends where the walls' colliders do.
const RAIL_BRIDGE_WALL = { foot: 0.15 * 1.6, footH: 0.3 * 1.6, cope: 0.15 * 1.6, copeOver: 0.05 * 1.6 };
// The concrete, baked in Blender (tools/blender/buildings/bridge_concrete_textures.py, CC0): one tile is
// 3.0 m of wall, laid in world units along the wall and up from y 0, so the panels' joints are level and
// 1.5 m apart wherever the wall is. 'precast_panel' for the walls and the abutments, 'cast_concrete' for the
// coping, the footing, the deck, its fascia, the parapets and the piers.
const RAIL_BRIDGE_TEX_TILE = 3.0 * 1.6;
const railBridgeTexCache = {}, railBridgeMatCache = {};
function railBridgeConcreteMaterial(set, hex, opts = {}) {
      const key = set + '|' + hex + '|' + (opts.vertexColors ? 'v' : '');
      if (railBridgeMatCache[key]) return railBridgeMatCache[key];
      const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 1, metalness: 0, vertexColors: !!opts.vertexColors, side: opts.side || THREE.FrontSide });
      m.name = 'railBridge:' + set;
      // (Low graphics: the colour map only, so the joints still show)
      const rich = typeof graphics !== 'function' || graphics().normalDetail !== false;
      if (typeof THREE.TextureLoader === 'function') {
        const load = (kind, picture) => {
          const k = set + '_' + kind;
          if (!railBridgeTexCache[k]) {
            const t = new THREE.TextureLoader().load(`assets/textures/blender/${k}_1k.webp`, () => { m.needsUpdate = true; });
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.anisotropy = 4;
            if (picture && typeof keloPictureTexture === 'function') keloPictureTexture(t);
            else t.colorSpace = THREE.NoColorSpace;
            railBridgeTexCache[k] = t;
          }
          return railBridgeTexCache[k];
        };
        m.map = load('diff', true);
        if (rich) { m.normalMap = load('nor_gl', false); m.roughnessMap = load('rough', false); } else m.roughness = 0.9;
      } else m.roughness = 0.9;
      railBridgeMatCache[key] = m;
      return m;
    }

// A strip of quads along the ramp, from profile point a to b (each { o: offset from the centre line, y: game
// height } at every sample), on its own vertices so its edges stay sharp. UVs in world units: along the
// wall (u) and up it (v) for a face that stands up, across it (v) for one that lies flat.
function railBridgeStrip(out, smp, a, b, flat, grime) {
      const base = out.pos.length / 3;
      smp.forEach((p, i) => {
        [a(p, i), b(p, i)].forEach(q => {
          const x = p.x + p.nx * q.o, z = p.z + p.nz * q.o;
          out.pos.push(x, q.y, z);
          out.uv.push(p.d / RAIL_BRIDGE_TEX_TILE, (flat ? q.o : q.y) / RAIL_BRIDGE_TEX_TILE);
          // light weathering: darker toward the ground (splash and soil) and in a band under the coping
          const k = grime ? grime(p, q) : 1;
          out.col.push(k, k, k * 0.985);
        });
      });
      for (let i = 1; i < smp.length; i++) {
        if (smp[i].skip) continue;
        const p0 = base + (i - 1) * 2, p1 = base + i * 2;
        out.idx.push(p0, p1, p1 + 1, p0, p1 + 1, p0 + 1);
      }
    }
function railBridgeGeometry(out) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
      geo.setIndex(out.idx);
      geo.computeVertexNormals();
      return geo;
    }

// The ramps drawn: the road on top, and each side a retaining wall from the footing (0.3 into the ground) to
// its coping. Not over a span: the span's model carries the road there, and its abutments close the fill's ends.
function railBridgeRampMesh() {
      const H = RAIL_BRIDGE.roadW / 2, T = RAIL_BRIDGE_WALL_T, WH = RAIL_BRIDGE_WALL_H, W = RAIL_BRIDGE_WALL;
      const OUT = H + T, FACE = OUT - W.foot, COPE = Math.min(OUT, FACE + W.copeOver);
      const road = { pos: [], uv: [], col: [], idx: [] }, wall = { pos: [], uv: [], col: [], idx: [] }, cast = { pos: [], uv: [], col: [], idx: [] };
      const ends = [];
      railBridgeRamps().forEach(r => {
        // samples every 2 units, at every corner and at each span's ends, each with its sideways normal
        const gaps = railBridgeRampGaps(r), ds = new Set();
        for (let i = 1; i < r.pts.length; i++) { const l = r.s[i] - r.s[i - 1], n = Math.max(1, Math.ceil(l / 2)); for (let k = 0; k <= n; k++) ds.add(r.s[i - 1] + l * k / n); }
        gaps.forEach(([a, b]) => { ds.add(a); ds.add(b); });
        const smp = [...ds].sort((a, b) => a - b).map(d => ({ ...railBridgeRampPoint(r, d), d }));
        const inGap = (a, b) => gaps.some(([g0, g1]) => a >= g0 - 1e-6 && b <= g1 + 1e-6);
        smp.forEach((p, i) => {
          const a = smp[Math.max(0, i - 1)], b = smp[Math.min(smp.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
          p.nx = -(b.z - a.z) / l; p.nz = (b.x - a.x) / l; p.y = railBridgeRampY(r, p.d);
          p.skip = i > 0 && inGap(smp[i - 1].d, p.d);
          p.g = {};
          [-1, 1].forEach(sd => { const o = sd * (FACE + W.foot / 2); p.g[sd] = getAnalyticalGroundHeight(p.x + p.nx * o, p.z + p.nz * o); });
        });
        // the road (asphalt between the walls' inner faces)
        const asph = (o) => (p) => ({ o, y: p.y + 0.012 });
        railBridgeStrip(road, smp, asph(-H), asph(H), true);
        [-1, 1].forEach(sd => {
          const s = o => sd * o, low = p => p.g[sd];
          const top = p => p.y + WH, under = p => p.y + WH - W.cope;
          const grime = (p, q) => {
            const up = q.y - low(p);
            return Math.min(1, 0.80 + 0.2 * Math.min(1, Math.max(0, up - W.footH) / 2.4)) * (q.y > under(p) - 0.5 ? 0.93 : 1);
          };
          // panels: the outer face from the footing's top to under the coping, the inner face from the road up
          // (both are faces that stand up; each strip runs bottom to top so the normals face out of the wall)
          const outer = [p => ({ o: s(FACE), y: Math.min(under(p), low(p) + W.footH) }), p => ({ o: s(FACE), y: under(p) })];
          const inner = [p => ({ o: s(H), y: under(p) }), p => ({ o: s(H), y: p.y })];
          if (sd > 0) { railBridgeStrip(wall, smp, outer[0], outer[1], false, grime); railBridgeStrip(wall, smp, inner[0], inner[1], false, grime); }
          else { railBridgeStrip(wall, smp, outer[1], outer[0], false, grime); railBridgeStrip(wall, smp, inner[1], inner[0], false, grime); }
          // the coping: its top, the overhang's face and underside, its inner face (flush with the panels there)
          const cp = [[p => ({ o: s(H), y: top(p) }), p => ({ o: s(COPE), y: top(p) }), true],
            [p => ({ o: s(COPE), y: top(p) }), p => ({ o: s(COPE), y: under(p) }), false],
            [p => ({ o: s(COPE), y: under(p) }), p => ({ o: s(FACE), y: under(p) }), true],
            [p => ({ o: s(H), y: under(p) }), p => ({ o: s(H), y: top(p) }), false]];
          // the footing strip: its top and its face, down 0.3 into the ground
          const ft = [[p => ({ o: s(FACE), y: low(p) + W.footH }), p => ({ o: s(OUT), y: low(p) + W.footH }), true],
            [p => ({ o: s(OUT), y: low(p) + W.footH }), p => ({ o: s(OUT), y: low(p) - 0.3 }), false]];
          [...cp, ...ft].forEach(([a, b, flat]) => sd > 0 ? railBridgeStrip(cast, smp, a, b, flat) : railBridgeStrip(cast, smp, b, a, flat));
          // the wall's section closed at the foot (its other ends meet an abutment's back, which closes them)
          const p = smp[smp.length - 1];
          if (!p.skip) ends.push({ p, sd, sec: [[H, p.y], [H, top(p)], [COPE, top(p)], [COPE, under(p)], [FACE, under(p)],
            [FACE, low(p) + W.footH], [OUT, low(p) + W.footH], [OUT, low(p) - 0.3], [H, Math.min(low(p), p.y) - 0.3]] });
        });
      });
      // the end caps: each wall's section as a flat polygon square to the wall
      ends.forEach(({ p, sd, sec }) => {
        const contour = sec.map(([o, y]) => new THREE.Vector2(o, y));
        const tris = THREE.ShapeUtils.triangulateShape(contour, []);
        const base = cast.pos.length / 3;
        sec.forEach(([o, y]) => { const x = p.x + p.nx * sd * o, z = p.z + p.nz * sd * o; cast.pos.push(x, y, z); cast.uv.push(o / RAIL_BRIDGE_TEX_TILE, y / RAIL_BRIDGE_TEX_TILE); cast.col.push(1, 1, 0.985); });
        tris.forEach(([a, b, c]) => cast.idx.push(base + a, base + b, base + c));
      });
      const g = new THREE.Group();
      g.name = 'railBridgeRamps';
      // (two-sided: three turns the normal to the side looked at, so every face is lit and solid either way)
      const meshes = [
        [road, floorMaterial('asphalt', { extra: { side: THREE.DoubleSide } }), 'road'],
        [wall, railBridgeConcreteMaterial('precast_panel', 0xf2f2f4, { vertexColors: true, side: THREE.DoubleSide }), 'walls'],
        [cast, railBridgeConcreteMaterial('cast_concrete', 0xe8e8ea, { vertexColors: true, side: THREE.DoubleSide }), 'coping']
      ];
      meshes.forEach(([data, mat, name]) => {
        const m = new THREE.Mesh(railBridgeGeometry(data), mat);
        m.name = 'railBridgeRamps:' + name;
        m.receiveShadow = true;
        // (one wall round all the ramps, 359 u wide: js/solid.js leaves out what is wider than any building, and both he and what he drives
        // went through these walls)
        m.userData.solidWide = name !== 'road';
        // (and too long for the lens's list, js/explore.js exploreArmLong: getting out of the tow truck beside it, seven seconds of the picture were its far side)
        if (name !== 'road') m.userData.lotWall = true;
        g.add(m);
      });
      return g;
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
// Each span drawn plainly until its model is in, so the road over it is never open (it takes a while: the models
// load one after another, js/buildingmodels.js): a deck and two parapets at the model's own bounds (its
// footprint, js/buildingfootprints.js: the length and the parapets' outer faces, in metres from its origin), on
// the ramp's grade through the model's origin. railBridgeStandIns: the stand-ins drawn now, by span id.
const railBridgeStandIns = {};
function railBridgeSpanStandIn(sp) {
      const B = RAIL_BRIDGE, U = SITE.unitsPerMetre, fp = typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[sp.model.file] : null;
      let hx = (sp.x1 - sp.x0) / 2, hz = B.w / 2, t = RAIL_BRIDGE_WALL_T;
      if (fp && fp.length) {
        hx = Math.max(...fp.map(b => Math.max(-b[0], b[2]))) * U;
        hz = Math.max(...fp.map(b => Math.max(-b[1], b[3]))) * U;
        const outer = fp.find(b => Math.abs(Math.max(-b[1], b[3]) * U - hz) < 1e-6);
        t = (outer[3] - outer[1]) * U;
      }
      const ym = railBridgeRawSurfaceAt(sp.model.x, B.z), y0 = railBridgeRawSurfaceAt(sp.model.x - hx, B.z) ?? ym, y1 = railBridgeRawSurfaceAt(sp.model.x + hx, B.z) ?? ym;
      return { id: sp.id, x: sp.model.x, y: ym, z: B.z, len: 2 * hx, w: 2 * hz, tilt: Math.atan2(y1 - y0, 2 * hx), depth: B.deckDepth, parapetT: t, parapetH: RAIL_BRIDGE_WALL_H };
    }
function railBridgeDrawnSpan(sp) {
      const S = railBridgeSpanStandIn(sp), g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xb5b0a8, roughness: 0.9 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(S.len, S.depth, S.w), mat);
      deck.position.set(0, -S.depth / 2, 0);
      g.add(deck);
      [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.BoxGeometry(S.len, S.parapetH, S.parapetT), mat); p.position.set(0, S.parapetH / 2, sd * (S.w / 2 - S.parapetT / 2)); g.add(p); });
      g.position.set(S.x, S.y, S.z);
      g.rotation.z = S.tilt;
      g.name = 'railBridgeDrawnSpan';
      g.userData.standIn = S;
      return g;
    }
// The bridge's models start loading as soon as LA is owned (they are not left until it is switched on)
function railBridgePreload() {
      if (typeof buildingModelFile !== 'function' || typeof THREE === 'undefined') return;
      [RAIL_BRIDGE.model.file, ...(RAIL_BRIDGE.spans || []).map(sp => sp.model.file)].forEach(f => buildingModelFile(f));
    }

// The models' concrete by material name (tools/blender/buildings/rail_bridge.py, pass_road_span.py)
function railBridgeModelMats() {
      return { bridge_concrete: railBridgeConcreteMaterial('cast_concrete', 0xe8e8ea), bridge_concrete_dark: railBridgeConcreteMaterial('cast_concrete', 0xb4b4b8),
        bridge_panel: railBridgeConcreteMaterial('precast_panel', 0xf2f2f4) };
    }
// ...laid on in real size: the models are in metres, one texture tile is 3.0 m (once per file: its copies share it)
function railBridgeModelUVs(file) {
      if (typeof buildingModelFile !== 'function' || typeof worldScaleUVs !== 'function') return;
      const names = Object.keys(railBridgeModelMats());
      buildingModelFile(file).then(t => t && t.traverse(o => { if (o.isMesh && o.material && names.includes(o.material.name)) worldScaleUVs(o.geometry, RAIL_BRIDGE_TEX_TILE / 1.6); }));
    }
function railBridgeDropDrawn(g, drawn) {
      if (drawn.parent !== g) return;
      g.remove(drawn);
      drawn.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
function railBridgeBuild3D() {
      if (railBridgeGroup || typeof scene === 'undefined' || !scene || typeof THREE === 'undefined') return railBridgeGroup;
      const B = RAIL_BRIDGE, g = new THREE.Group();
      g.name = 'railBridge';
      const drawn = railBridgeDrawnDeck();
      g.add(drawn, railBridgeRampMesh());
      if (typeof buildingPropModel === 'function') {
        const mats = railBridgeModelMats();
        buildingPropModel(B.model.file, g, [{ x: B.model.x, y: B.top, z: B.z, ry: 0, fallback: [drawn] }], { mats });
        // each span's model: its origin on the ramp's road at its middle (the model carries the ramp's grade)
        (B.spans || []).forEach(sp => {
          const stand = railBridgeDrawnSpan(sp);
          g.add(stand);
          railBridgeStandIns[sp.id] = stand.userData.standIn;
          buildingPropModel(sp.model.file, g, [{ x: sp.model.x, y: railBridgeRawSurfaceAt(sp.model.x, B.z), z: B.z, ry: 0, fallback: [stand] }], { mats });
          // (swapped in place once the model is in, and dropped, not hidden, as the deck's is)
          if (typeof buildingModelFile === 'function') buildingModelFile(sp.model.file).then(t => { if (t) { railBridgeDropDrawn(g, stand); delete railBridgeStandIns[sp.id]; } });
        });
        [B.model.file, ...(B.spans || []).map(sp => sp.model.file)].forEach(railBridgeModelUVs);
        // Once the model is in, the drawn deck goes (hiding it is not enough: js/chunks.js merges a chunk's
        // meshes by their own visibility, so its piers stayed drawn in the merge, in the very planes of the
        // model's piers, and the two fought: the fine stripes on the pier faces)
        if (typeof buildingModelFile === 'function') buildingModelFile(B.model.file).then(t => { if (t) railBridgeDropDrawn(g, drawn); });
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
      Object.keys(railBridgeStandIns).forEach(k => delete railBridgeStandIns[k]);
      if (railBridgeGroup) { scene.remove(railBridgeGroup); railBridgeGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); railBridgeGroup = null; }
    }
// On or off with the railway (js/railway.js railSync): the bridge, its roads' surfaces and their paint, and the
// meadow things kept off them
function railBridgeSync(on, overFrames = false) {
      const steps = [
        () => { if (on) { railBridgePreload(); railBridgeBuild3D(); } else railBridgeRemove3D(); },
        () => { if (typeof refreshRoadSurfaces3D === 'function') return refreshRoadSurfaces3D(overFrames); },
        // (the meadow's shrubs, rocks, trees, pasture fence and footpath come off its lanes and ramps, or back)
        () => { if (typeof meadowLaSync === 'function') meadowLaSync(on); },
        () => { if (typeof siteMeadowTreesLaSync === 'function') siteMeadowTreesLaSync(on); }
      ];
      if (typeof siteRefreshValley === 'function' && typeof KELO_ROADS !== 'undefined') {
        KELO_ROADS.filter(r => r.laOnly || r.laOff).forEach(r => {
          const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]), h = r.w / 2 + 1;
          steps.push(() => (overFrames ? siteRefreshValleySteps : siteRefreshValley)({ minX: Math.min(...xs) - h, maxX: Math.max(...xs) + h, minZ: Math.min(...zs) - h, maxZ: Math.max(...zs) + h }));
        });
      }
      if (!overFrames) { steps.forEach(f => f()); return; }
      // (switched back meanwhile: the rest is left, the next sync does all of it for what is on then)
      // (a piece that comes in steps of its own: one of those a time)
      let part = null;
      const next = () => {
        if (laExpansionOn() !== on || !(steps.length || part)) return;
        try {
          // (its steps are small: as many as fit in 4 ms)
          if (part) { for (const t0 = performance.now(); part && performance.now() - t0 < 4;) if (part.next().done) part = null; } else { const more = steps.shift()(); if (more && typeof more.next === 'function') part = more; }
        } catch (e) { part = null; console.warn('rail bridge', e); }
        setTimeout(next, part ? 16 : 30);
      };
      next();
    }
// (a save that owns LA: its models are asked for as soon as the save is read, js/main.js, before the world's
// buildings queue theirs and 1.5 s before the railway is built)
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('DOMContentLoaded', () => { try { if (laExpansionOn()) railBridgePreload(); } catch (e) {} });
