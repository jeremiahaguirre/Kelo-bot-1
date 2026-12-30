// Kelo-bot-1 — js/meadowlife.js
// Loaded after siteterrain.js and realism.js. Life on the open meadows of the 2026 valley:
//   - wildflower patches and varied grass are painted into the ground's own colours (siteLandColour,
//     js/siteterrain.js: meadowGroundColour below), so they cost nothing and show from far away;
//   - shrubs and field rocks in seeded clusters, instanced per 240-unit cell and drawn only near the
//     camera (they are a few pixels further out);
//   - two fenced pastures (post and rail, a gate gap each) with a hedge of shrubs along part of them;
//   - two footpaths of trodden earth across the meadows.
// Never on his roads, the works sites, the runway field and its approach, the rail corridor, the farm
// sites, the forests or the island. Counts follow the graphics level; only High casts their shadows.

const MEADOW = {
  cell: 240,
  near: { high: 420, balanced: 330, fast: 270 },   // cells further than this from the camera are not drawn
  shrubs: { high: 520, balanced: 220, fast: 120 },
  rocks: { high: 300, balanced: 120, fast: 70 },
  pastures: [
    { id: 'west', minX: -125, maxX: -55, minZ: -165, maxZ: -108, gate: { side: 'north', at: -90, w: 4 } },
    { id: 'east', minX: 180, maxX: 300, minZ: -410, maxZ: -300, gate: { side: 'south', at: 245, w: 4 } }
  ],
  paths: [
    { id: 'west-walk', w: 2.0, pts: [[-92, -32], [-112, -70], [-126, -98], [-130, -112], [-176, -124], [-204, -150]] },
    { id: 'east-walk', w: 2.0, pts: [[310, -132], [304, -220], [262, -282], [245, -300], [240, -410]] }
  ]
};
const meadowLife = { cells: [], tick: 0, paths: null, la: null };
// How far past an LA-only road's verge each kind still reaches (its own half-width, units): it goes while LA is on
const MEADOW_LA_REACH = { meadowShrubs: 2.9, meadowRocks: 2.6 };
// Does a pasture's fence cross an LA-only road or its verge (Bridge Lane's turning loop runs through the west one)?
function meadowPastureCutByLa(P) {
      if (typeof laOnlyGroundAt !== 'function') return false;
      for (let x = P.minX; x <= P.maxX; x += 2) for (let z = P.minZ; z <= P.maxZ; z += 2) if (laOnlyGroundAt(x, z, 0)) return true;
      return false;
    }

// Free of everything that has its own ground (margin m)
function meadowFree(x, z, m = 4) {
      return !islandContains(x, z, -6 - m) && !inRectXZ(NORTH_PATCH, x, z, -4 - m) && !siteInBox(SITE.northYard, x, z, 10 + m)
        && !onRunwayReserve(x, z, 10 + m) && !(Math.abs(x - SITE.runway.centerX) < 160 && z < SITE.runway.maxZ)
        && !onReservedSite(x, z, 6 + m) && !onRailCorridor(x, z, 4 + m) && !SITE.farmSites.some(f => siteInBox(f, x, z, 34 + m))
        && !SITE.forests.some(f => siteInBox(f, x, z)) && !(typeof keloRoadAtLaOff === 'function' && keloRoadAtLaOff(x, z, 2 + m))
        && !siteInBox(SITE.quarry, x, z, 8) && z < SITE.lake.shoreZ - 4;
    }

// Wildflowers and lusher clover in patches 10-30 units across (called from siteLandColour on open
// meadow only, so the patches are part of the ground mesh and the Map tab alike)
const meadowFlowerCols = [new THREE.Color(0xd8c24a), new THREE.Color(0xe6e2d2), new THREE.Color(0xb07ab8), new THREE.Color(0xd08a3c)];
const meadowClover = new THREE.Color(0x3f6a25);
function meadowGroundColour(c, x, z) {
      const lush = Math.sin(x * 0.047 + 0.4) * Math.sin(z * 0.053 + 1.1) + 0.5 * Math.sin((x - z) * 0.021);
      if (lush > 0.75) c.lerp(meadowClover, Math.min(0.45, (lush - 0.75) * 0.9));
      const f = Math.sin(x * 0.071 + 1.3) * Math.sin(z * 0.083 - 0.7) * Math.sin((x + z) * 0.029 + 0.5);
      if (f < 0.32) return c;
      // (not near the island, whose own mesh has no flowers: the seam would show; nor by the yards and works sites)
      if (islandContains(x, z, -24) || inRectXZ(NORTH_PATCH, x, z, -14) || onReservedSite(x, z, 12)) return c;
      const k = Math.abs(Math.floor(x / 37) * 7 + Math.floor(z / 41) * 13) % meadowFlowerCols.length;
      return c.lerp(meadowFlowerCols[k], Math.min(0.42, (f - 0.32) * 1.6));
    }

// Seeded spots in clusters; y on the ground
function meadowSpots(seed, count, clusterR, perCluster, extraOk) {
      const rng = makeRng(seed), V = SITE.valley, out = [];
      for (let c = 0; c < count * 3 && out.length < count; c++) {
        const cx = V.minX + 30 + rng() * (V.maxX - V.minX - 60), cz = -760 + rng() * 750;
        const n = 1 + Math.floor(rng() * perCluster);
        for (let k = 0; k < n && out.length < count; k++) {
          const x = cx + (rng() - 0.5) * clusterR * 2, z = cz + (rng() - 0.5) * clusterR * 2;
          if (!meadowFree(x, z) || (extraOk && !extraOk(x, z))) continue;
          const y = getAnalyticalGroundHeight(x, z);
          if (y < 0.1 || y > 34) continue;
          out.push([x, y, z, rng(), rng(), rng()]);
        }
      }
      return out;
    }

// The shrubs (with the hedges) and the field rocks for a graphics level
function meadowShrubSpots(lvl, hedge = meadowHedgeSpots()) {
      return meadowSpots('kelo1-meadow-shrubs-2026', MEADOW.shrubs[lvl] - hedge.length, 10, 7).concat(hedge);
    }
function meadowRockSpots(lvl) {
      return meadowSpots('kelo1-meadow-rocks-2026', MEADOW.rocks[lvl], 14, 5, (x, z) => getAnalyticalGroundHeight(x, z) > 1.5);
    }
// Which of a kind's items stand on an LA-only road or its verge (they are left out while LA is on)
function meadowOnLaGround(name, it) {
      return it[6] === true || Boolean(typeof laOnlyGroundAt === 'function' && laOnlyGroundAt(it[0], it[2], MEADOW_LA_REACH[name] || 0));
    }

// One instanced mesh per cell for each kind
function meadowCellMeshes(name, geo, mat, items, place) {
      const C = MEADOW.cell, cells = new Map();
      items.forEach(it => { const key = Math.floor(it[0] / C) + ':' + Math.floor(it[2] / C); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(it); });
      const hi = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high';
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
      // (those on an LA-only road or its verge last, so the mesh's count leaves them out while LA is on)
      const laAt = it => meadowOnLaGround(name, it);
      cells.forEach((all, key) => {
        const keep = all.filter(it => !laAt(it)), list = keep.concat(all.filter(it => laAt(it)));
        const mesh = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((it, i) => { place(it, p, q, s, col); m.compose(p, q, s); mesh.setMatrixAt(i, m); mesh.setColorAt(i, col); });
        mesh.computeBoundingSphere();
        mesh.name = name;
        mesh.castShadow = hi; mesh.receiveShadow = true; mesh.userData.castLocked = true; mesh.userData.solidKept = true;   // (not drawn when the camera is far off, there all the same: js/solid.js)
        const [cx, cz] = key.split(':').map(Number);
        meadowLife.cells.push({ mesh, x0: cx * C, z0: cz * C, x1: cx * C + C, z1: cz * C + C, n: list.length, keep: keep.length });
        scene.add(mesh);
      });
    }

// Post-and-rail fences round the pastures (a gate gap each): posts and rails instanced per pasture, so
// each joins the near-camera cells; two rails on High, one below it
function meadowFenceRuns(P) {
      const runs = [];
      const sides = { north: [[P.minX, P.minZ], [P.maxX, P.minZ]], east: [[P.maxX, P.minZ], [P.maxX, P.maxZ]], south: [[P.maxX, P.maxZ], [P.minX, P.maxZ]], west: [[P.minX, P.maxZ], [P.minX, P.minZ]] };
      Object.entries(sides).forEach(([side, [a, b]]) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 3.2));
        for (let i = 0; i < n; i++) {
          const t0 = i / n, t1 = (i + 1) / n;
          const x0 = a[0] + (b[0] - a[0]) * t0, z0 = a[1] + (b[1] - a[1]) * t0, x1 = a[0] + (b[0] - a[0]) * t1, z1 = a[1] + (b[1] - a[1]) * t1;
          const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
          if (P.gate && P.gate.side === side && Math.abs((side === 'north' || side === 'south' ? mx : mz) - P.gate.at) < P.gate.w / 2) continue;
          if (typeof keloRoadAtLaOff === 'function' && keloRoadAtLaOff(mx, mz, 1)) continue;
          runs.push([x0, z0, x1, z1]);
        }
      });
      return runs;
    }
// The way round a pasture's fence, or through its gate (BUG-682: solid, it shut him out of whole stretches of the meadow: it lies beyond the squares his
// way is searched on, and round its 70 to 120 u he found no way by himself). The bends between from and to, or null where no rail is across the straight line.
// Pieces as they stand, so a road's gap is a gap; wide: how far from his middle line it must stay clear
const meadowWayKept = {};
function meadowWayPieces(P) {
      if (meadowLife.la && meadowPastureCutByLa(P)) return null;   // (no fence there while LA is on)
      if (meadowWayKept[P.id]) return meadowWayKept[P.id];
      const runs = meadowFenceRuns(P), gaps = [], n = runs.length;
      // (the middle of every gap, a gate or a road's, seen from both its sides)
      for (let i = 0; i < n; i++) { const a = runs[i], b = runs[(i + 1) % n], g = Math.hypot(b[0] - a[2], b[1] - a[3]); if (g > 2.4) { const x = (a[2] + b[0]) / 2, z = (a[3] + b[1]) / 2, l = Math.hypot(a[2] - a[0], a[3] - a[1]), nx = -(a[3] - a[1]) / l, nz = (a[2] - a[0]) / l; if (Math.abs((b[0] - a[2]) * nx + (b[1] - a[3]) * nz) < 0.2) gaps.push([x + nx * 3, z + nz * 3], [x - nx * 3, z - nz * 3]); } }
      return (meadowWayKept[P.id] = { runs, gaps });
    }
function meadowGapTo(a, b, r) {   // the least distance between the line a-b and a piece of fence, on the map
      const d = (px, pz, ax, az, bx, bz) => { const u = bx - ax, w = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * u + (pz - az) * w) / (u * u + w * w || 1))); return Math.hypot(px - ax - u * t, pz - az - w * t); }, s = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (s(a.x, a.z, b.x, b.z, r[0], r[1]) * s(a.x, a.z, b.x, b.z, r[2], r[3]) < 0 && s(r[0], r[1], r[2], r[3], a.x, a.z) * s(r[0], r[1], r[2], r[3], b.x, b.z) < 0) return 0;
      return Math.min(d(a.x, a.z, ...r), d(b.x, b.z, ...r), d(r[0], r[1], a.x, a.z, b.x, b.z), d(r[2], r[3], a.x, a.z, b.x, b.z));
    }
function meadowFenceWay(from, to, wide = 0.6) {
      const line = (P, m) => Math.max(from.x, to.x) > P.minX - m && Math.min(from.x, to.x) < P.maxX + m && Math.max(from.z, to.z) > P.minZ - m && Math.min(from.z, to.z) < P.maxZ + m;
      for (const P of MEADOW.pastures) {
        if (!line(P, 1)) continue;
        const K = meadowWayPieces(P); if (!K) continue;
        if (!K.runs.some(r => meadowGapTo(from, to, r) < 0.12)) continue;
        // (who stands nearer to a rail than that may go away from it)
        const o = wide + 1.2, near = q => K.runs.reduce((d, r) => Math.min(d, meadowGapTo(q, q, r)), wide), clear = (a, b) => { const w = Math.min(near(a), near(b)) - 0.02; return K.runs.every(r => meadowGapTo(a, b, r) > w); };
        const pts = [from, ...[[P.minX - o, P.minZ - o], [P.maxX + o, P.minZ - o], [P.maxX + o, P.maxZ + o], [P.minX - o, P.maxZ + o], ...K.gaps].map(([x, z]) => ({ x, z })), to], cost = pts.map((_, i) => (i ? Infinity : 0)), prev = pts.map(() => -1), done = pts.map(() => false);
        for (;;) {
          let i = -1; for (let k = 0; k < pts.length; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
          if (i < 0) break; done[i] = true;
          if (i === pts.length - 1) { const way = []; for (let k = prev[i]; k > 0; k = prev[k]) way.unshift(pts[k]); return way.length ? way : null; }
          for (let k = 1; k < pts.length; k++) if (!done[k]) { const c = cost[i] + Math.hypot(pts[k].x - pts[i].x, pts[k].z - pts[i].z); if (c < cost[k] && clear(pts[i], pts[k])) { cost[k] = c; prev[k] = i; } }
        }
      }
      return null;
    }
// The pastures' rails and the boulders as obstacles for whoever plans a way for a vehicle (js/driving.js drvMeadow): a side of the fence is one box as
// far as it goes without a gap, a boulder a round as wide as it is drawn. Told anew when LA comes or goes and when the boulders' real model is in.
// A stone lower than 0.25 u goes under what drives over it (js/vehiclesolid.js VS_LOW)
const meadowSolidKept = { key: null, list: [] };
function meadowSolids() {
      const cells = meadowLife.cells.filter(c => c.mesh && c.mesh.name === 'meadowRocks'), key = [meadowLife.la, meadowLife.cells.length, ...cells.map(c => c.mesh.geometry.uuid + ':' + c.mesh.count)].join();
      if (meadowSolidKept.key === key) return meadowSolidKept.list;
      const list = [];
      if (meadowLife.cells.some(c => c.pasture)) MEADOW.pastures.forEach(P => {
        const K = meadowWayPieces(P); if (!K) return;
        let a = null;
        const put = () => { if (a) list.push({ x: (a[0] + a[2]) / 2, z: (a[1] + a[3]) / 2, hw: Math.abs(a[2] - a[0]) / 2 + 0.12, hd: Math.abs(a[3] - a[1]) / 2 + 0.12, rot: 0, r: Math.hypot(a[2] - a[0], a[3] - a[1]) / 2 + 0.2, meadow: 'fence' }); };
        K.runs.forEach(r => { const on = a && Math.hypot(r[0] - a[2], r[1] - a[3]) < 0.01 && Math.abs((a[2] - a[0]) * (r[3] - r[1]) - (a[3] - a[1]) * (r[2] - r[0])) < 0.01; if (on) a = [a[0], a[1], r[2], r[3]]; else { put(); a = r.slice(); } });
        put();
      });
      const M = new THREE.Matrix4(), v = new THREE.Vector3();
      cells.forEach(({ mesh }) => {
        const g = mesh.geometry.attributes.position;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, M);
          const x = M.elements[12], z = M.elements[14]; let r = 0, top = -Infinity;
          for (let k = 0; k < g.count; k++) { v.fromBufferAttribute(g, k).applyMatrix4(M); r = Math.max(r, Math.hypot(v.x - x, v.z - z)); top = Math.max(top, v.y); }
          if (top - getAnalyticalGroundHeight(x, z) > 0.25) list.push({ x, z, r, meadow: 'rock' });
        }
      });
      Object.assign(meadowSolidKept, { key, list });
      return list;
    }
function buildMeadowFences3D() {
      const wood = new THREE.MeshStandardMaterial({ color: 0x8a6f52, roughness: 0.9 });
      // a real post-and-rail pasture fence: the top rail at 1.8 units (1.13 m), posts to about 1.25 m
      const postGeo = new THREE.BoxGeometry(0.16, 2.1, 0.16); postGeo.translate(0, 0.95, 0);
      const railGeo = new THREE.BoxGeometry(1, 0.1, 0.06);
      const hi = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'high', heights = hi ? [0.7, 1.25, 1.8] : [1.25, 1.8];
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), zAxis = new THREE.Vector3(0, 0, 1), tilt = new THREE.Quaternion();
      MEADOW.pastures.forEach(P => {
        const runs = meadowFenceRuns(P);
        if (!runs.length) return;
        const posts = new THREE.InstancedMesh(postGeo, wood, runs.length * 2), rails = new THREE.InstancedMesh(railGeo, wood, runs.length * heights.length);
        let np = 0, nr = 0;
        const postAt = (x, z) => { m.compose(p.set(x, getAnalyticalGroundHeight(x, z) - 0.15, z), q.identity(), s.set(1, 1, 1)); posts.setMatrixAt(np++, m); };
        runs.forEach(([x0, z0, x1, z1], i) => {
          postAt(x0, z0);
          // the far post where the next run doesn't start here (corners, gates, road gaps)
          const nx = runs[i + 1];
          if (!nx || Math.hypot(nx[0] - x1, nx[1] - z1) > 0.1) postAt(x1, z1);
          const y0 = getAnalyticalGroundHeight(x0, z0), y1 = getAnalyticalGroundHeight(x1, z1), len = Math.hypot(x1 - x0, z1 - z0);
          heights.forEach(h => {
            q.setFromAxisAngle(up, -Math.atan2(z1 - z0, x1 - x0)).multiply(tilt.setFromAxisAngle(zAxis, Math.atan2(y1 - y0, len)));
            m.compose(p.set((x0 + x1) / 2, (y0 + y1) / 2 + h, (z0 + z1) / 2), q, s.set(len, 1, 1));
            rails.setMatrixAt(nr++, m);
          });
        });
        posts.count = np; rails.count = nr;
        // (a pasture an LA-only road runs through has no fence while LA is on: nothing is kept in it, js/meadowlife.js
        // meadowLaSync; Jeremiah, 2026-12-15: "the fence, I'm not sure what it's for")
        const laCut = meadowPastureCutByLa(P);
        [posts, rails].forEach(o => {
          o.computeBoundingSphere(); o.name = 'meadowFences'; o.castShadow = hi; o.receiveShadow = true; o.userData.castLocked = true; o.userData.solidKept = true;
          meadowLife.cells.push({ mesh: o, x0: P.minX, z0: P.minZ, x1: P.maxX, z1: P.maxZ, n: o.count, keep: laCut ? 0 : o.count, pasture: P.id });
          scene.add(o);
        });
      });
      return meadowHedgeSpots();
    }
// A hedge of shrubs along the south side of each pasture (it goes with its pasture's fence while LA is on: the
// seventh entry)
function meadowHedgeSpots() {
      const rng = makeRng('kelo1-meadow-hedges');
      return MEADOW.pastures.flatMap(P => { const laCut = meadowPastureCutByLa(P), out = []; for (let x = P.minX + 3; x < P.maxX - 3; x += 2.2 + rng() * 2.6) { if (rng() < 0.25) { x += 4; continue; } const z = P.maxZ + 1.2 + rng() * 0.8; if (meadowFree(x, z, 0)) out.push([x, getAnalyticalGroundHeight(x, z), z, rng() * 0.8, rng(), rng(), laCut]); } return out; });
    }

// Footpaths: a ribbon of trodden earth just above the ground, broken where it meets a road (laOn: the LA-only
// roads too, with their verges; two meshes, one shown at a time, meadowLaSync)
function buildMeadowPaths3D(laOn = false) {
      const pos = [], col = [], idx = [], c = new THREE.Color(), dirt = new THREE.Color(0x9a8566), dark = new THREE.Color(0x7d6a50);
      MEADOW.paths.forEach(P => {
        let prev = -1;
        for (let k = 0; k < P.pts.length - 1; k++) {
          const [ax, az] = P.pts[k], [bx, bz] = P.pts[k + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 2));
          const nx = -(bz - az) / len, nz = (bx - ax) / len;
          for (let i = (k ? 1 : 0); i <= n; i++) {
            const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
            if ((typeof keloRoadAtLaOff === 'function' && keloRoadAtLaOff(x, z, 0.5)) || (laOn && typeof laOnlyGroundAt === 'function' && laOnlyGroundAt(x, z, P.w / 2)) || onReservedSite(x, z, 0) || islandContains(x, z, -2)) { prev = -1; continue; }
            const wob = 1 + 0.18 * Math.sin(x * 0.7 + z * 0.5), hw = P.w / 2 * wob;
            const base = pos.length / 3;
            [-1, 1].forEach(sd => {
              const px = x + nx * hw * sd, pz = z + nz * hw * sd;
              pos.push(px, getAnalyticalGroundHeight(px, pz) + 0.03, pz);
              c.copy(dirt).lerp(dark, 0.5 + 0.5 * Math.sin(px * 1.3 + pz * 0.9));
              col.push(c.r, c.g, c.b);
            });
            if (prev >= 0) idx.push(prev, base, prev + 1, prev + 1, base, base + 1);
            prev = base;
          }
        }
      });
      if (!idx.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.name = 'meadowPaths';
      if (typeof groundStaysUnder === 'function') groundStaysUnder('meadowPaths' + laOn, geo);   // (js/roads.js)
      m.receiveShadow = true; m.userData.castLocked = true; m.matrixAutoUpdate = false;
      return m;
    }

function buildMeadowLife3D() {
      if (typeof scene === 'undefined' || !scene || typeof makeRng !== 'function') return;
      const lvl = typeof graphicsLevel !== 'undefined' && MEADOW.shrubs[graphicsLevel] ? graphicsLevel : 'balanced';
      const rough = typeof roughen === 'function' ? roughen : g => g;
      const hedge = buildMeadowFences3D() || [];
      meadowLife.paths = { off: buildMeadowPaths3D(false), on: buildMeadowPaths3D(true) };
      // Shrubs: low rounded bushes of three leafy lumps (two below High), clustered, some along the pasture hedges
      const lumps = [[0, 0.62, 0, 0.8], [0.62, 0.48, 0.25, 0.6], [-0.55, 0.5, -0.2, 0.62]].slice(0, lvl === 'high' ? 3 : 2).map(([x, y, z, r], i) => {
        const g = rough(new THREE.IcosahedronGeometry(r, 0), 0.12, 17 + i * 5); g.translate(x, y, z); return g;
      });
      const shrubGeo = typeof joinGeometries === 'function' ? joinGeometries(lumps) : lumps[0];
      const shrubMat = typeof naturalTreeMaterials === 'function' ? naturalTreeMaterials().leaves[1] : new THREE.MeshStandardMaterial({ color: 0x5d7d33, roughness: 0.9 });
      const shrubs = meadowShrubSpots(lvl, hedge);
      meadowCellMeshes('meadowShrubs', shrubGeo, shrubMat, shrubs, ([x, y, z, a, b, c], p, q, s, col) => {
        const k = 0.6 + a * 0.9;
        p.set(x, y - 0.15, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b * 6.28); s.set(k * (1 + c * 0.4), k * (0.6 + c * 0.3), k);
        col.setRGB(0.85 + a * 0.35, 0.95 + c * 0.25, 0.75 + b * 0.25);
      });
      // Field rocks: grey boulders half sunk, more on the foothills
      const rockGeo = rough(new THREE.DodecahedronGeometry(1, 0), 0.22, 29);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.95, metalness: 0 });
      const rocks = meadowRockSpots(lvl);
      meadowCellMeshes('meadowRocks', rockGeo, rockMat, rocks, ([x, y, z, a, b, c], p, q, s, col) => {
        const k = 0.35 + a * a * 1.4;
        p.set(x, y - k * 0.35, z); q.setFromEuler(new THREE.Euler(b * 0.6, b * 6.28, c * 0.5)); s.set(k * (1 + c * 0.5), k * (0.55 + a * 0.3), k);
        const g = 0.78 + c * 0.3; col.setRGB(g, g * 0.98, g * 0.94);
      });
      meadowLife.la = null;
      meadowLaSync(typeof laExpansionOn === 'function' && laExpansionOn());
      meadowLifeTick();
      const meadowTick = () => { try { meadowLifeTick(); } catch (e) {} };
      if (typeof perfEvery === 'function') perfEvery(300, meadowTick);
      else setInterval(meadowTick, 300);
    }

// The LA expansion on or off (js/railbridge.js railBridgeSync, and once built): nothing of the meadow stands on
// an LA-only road or its verge while it is on (each mesh's count leaves those out, a pasture it cuts loses its
// fence and hedge, the footpath stops at it); off, all of it is back as it was
function meadowLaSync(on) {
      on = Boolean(on);
      if (meadowLife.la === on) return;
      meadowLife.la = on;
      meadowLife.cells.forEach(c => {
        if (!c.mesh || c.n === undefined) return;
        const n = on ? c.keep : c.n;
        if (c.mesh.count === n) return;
        c.mesh.count = n;
        c.mesh.computeBoundingSphere();
        if (n) { if (!c.mesh.parent) scene.add(c.mesh); } else if (c.mesh.parent) { c.mesh.parent.remove(c.mesh); if (typeof solidGone === 'function') solidGone(c.mesh); }
      });
      const P = meadowLife.paths;
      if (P) {
        [P.off, P.on].forEach(m => { if (m && m.parent) m.parent.remove(m); });
        const m = on ? P.on : P.off;
        if (m) scene.add(m);
      }
    }

// Only the cells near the camera are drawn
function meadowLifeTick() {
      if (typeof camera === 'undefined' || !camera) return;
      const lvl = typeof graphicsLevel !== 'undefined' && MEADOW.near[graphicsLevel] ? graphicsLevel : 'balanced';
      const cx = camera.position.x, cz = camera.position.z, near = MEADOW.near[lvl] + Math.max(0, camera.position.y - 40) * 0.5;
      meadowLife.cells.forEach(c => { c.mesh.visible = Math.hypot(Math.max(0, c.x0 - cx, cx - c.x1), Math.max(0, c.z0 - cz, cz - c.z1)) < near; });
    }
