// Kelo-bot-1 — js/roads.js
// Loaded right after agent.js (map layout redesign, 2026-11). His roads and paths, as data: polylines
// with a width and a surface. They are drawn in the ground itself (the terrain's colours pick the
// gravel or path texture, js/scene.js), kept clear of trees, plantings and digs (offLimits,
// js/landscape.js), shown on the minimap and the Map tab (js/minimap.js), counted as roads by the
// trip planner (tripOnRoad, js/trips.js), and preferred by paths (findPath, js/scene.js).
//   - Main Street: the town's street between the north row (Museum, house, welding studio and work
//     bench, Storehouse, MAP_LAYOUT) and the backs of the shore row, out to the vehicle yard.
//   - Shore Promenade: the footpath past the cafe, NetNode and Post Office doors, the garden and the dock.
//   - Two lanes between them: Garden Lane (west of the garden) and NetNode Lane (between NetNode and the
//     Post Office); east of the Post Office the vehicle yard is open ground.
//   - Workshop Road: from the vehicle yard south of the helipad to the Workshop's lane and the plant.
//   - Haul road: from the plant's pad up the east road to the pass; the paved Pass Road on through the
//     cut to the north yard. It is the way pathPassRoute (js/scene.js) takes.
//   - North yard: Yard Street (the garage hall's doors, the big hangar's back), Hangar Lane between the
//     two buildings, North Apron (the hangar's door, the hall's back door, the runway field's taxiway).
//     Paved roads also get a real surface (buildRoadSurfaces3D): asphalt, gravel shoulders and lines.

const ROAD_CURB_H = 0.24;   // kerb height: 0.15 m at 1.6 units a metre (it was 0.13 units, 8 cm)
const MAIN_STREET = { z: -7.4, w: 4.4, x0: -34, x1: 14.8 };   // (it turns south into the yard short of the Disposal Pit)
// Real widths (1.6 units a metre): two-lane roads 6.5 m (10.4 units, two 3.25 m lanes), single lanes 3.5 m
// (5.6), turning pads as laid out
function shoreApronLine(x, z, r, zEnd) {
      const pts = [[x - r, zEnd]];
      for (let i = 0; i <= 26; i++) { const a = Math.PI * i / 26; pts.push([x - r * Math.cos(a), z + r * Math.sin(a)]); }
      pts.push([x + r, zEnd]);
      return pts;
    }
// The gravel on the new land south of the Workshop, all of what Jeremiah drew round in red on 2026-12-23 ("make the red line area
// all gravel"): from the hangar's concrete and the Workshop's front down to the water, its west and east ends ragged. It is one
// closed surface like a road (roadLayout), its rows north to south: `north` and `south` say where they begin and end, [x, z].
const SHORE_GROUND = {
  north: [[19.7, 12.7], [20.2, 9.6], [20.9, 6.6], [21.7, 2.4], [23, 0.9], [24, 0.25], [43.5, 0.25], [46, 1.2], [61, 1.2], [62.5, 3], [64, 5.2], [71.6, 5.2]],
  south: [[19.7, 12.7], [19.9, 15], [20.6, 17], [21.3, 18.3], [24.7, 21.9], [28, 24.5], [31.6, 26], [37.7, 27.6], [47.3, 29.4], [55, 30.7], [61.3, 30.1], [64.8, 28.7], [67.4, 25.4], [69.5, 21.1], [70.6, 16], [71.2, 10.9], [71.6, 5.2]],
  // (wheel ruts, where trucks go most: middle lines, one wheel 1.2 units either side)
  ruts: [[[61, 8], [54, 12], [45, 17.4], [35, 18], [28.4, 15.8], [25, 11], [24.2, 6]], [[24, 8], [23.9, 15], [24.1, 23]], [[63, 9], [62.4, 16], [56.5, 21.4], [48.5, 20.2], [43, 13], [37, 7]], [[34, 6.6], [43, 9.6], [52, 9], [60, 6.4]]],
  // (between the hangar's slab, x 42.8, and the Workshop's plinth it goes on up to the threshold, in rows of its own, its sides upright)
  notch: { x0: 42.78, x1: 45.6, z: -6.85, cols: 7 },
  cols: 59
};
const SHORE_GROUND_GRID = (() => {
      const G = SHORE_GROUND, W = G.north[0][0], E = G.north[G.north.length - 1][0], on = (L, x) => { let i = 1; while (i < L.length - 1 && x > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };
      const lines = []; for (let x = W; x < E - 1e-6; x += Math.max(0.1, Math.min(0.5, 0.1 + 0.16 * Math.min(x - W, E - x)))) lines.push(x); lines.push(E);
      const N = G.notch; lines.push(N.x0 - 0.004, N.x0, N.x1, N.x1 + 0.004); lines.sort((a, b) => a - b);
      const n = lines.length, m = G.cols + 1, X = new Float32Array(n * m), Z = new Float32Array(n * m);
      lines.forEach((x, i) => {
        // (by the water it goes on a little way under it: where the drawn line comes within a unit and a half of the shore)
        const a = on(G.north, x), s = on(G.south, x), w = siteShoreZ(x) + 0.7, k = siteSmooth((s - siteShoreZ(x) + 2.4) / 1.4), b = s + (w - s) * k;
        const side = 1 - siteSmooth(Math.min(x - W, E - x) / 5);
        for (let j = 0; j < m; j++) {
          const t = Math.max(0, (j - G.notch.cols) / (m - 1 - G.notch.cols)), up = j < G.notch.cols && x >= N.x0 && x <= N.x1 ? 1 - j / G.notch.cols : 0, z = a + (b - a) * t + (G.notch.z - a) * up, q = i * m + j;
          const rag = 0.42 * Math.sin(z * 1.35 + 0.6) + 0.3 * Math.sin(z * 3.1 + x) + 0.16 * Math.sin(z * 6.7);
          X[q] = x + side * rag * siteSmooth((z - 6) / 3); Z[q] = z + (1 - k) * t * side * 0.35 * Math.sin(x * 4.3);
        }
      });
      const line = [], at = (i, j) => line.push([X[i * m + j], Z[i * m + j]]);
      // (only the points where it bends: a straight run between two of them passes the ones left out by at most 0.02)
      const edge = (from, to, j) => {
        let a = from; const d = Math.sign(to - from); at(a, j);
        while (a !== to) {
          let b = a + d;
          for (let c = b + d; (to - c) * d >= 0; c += d) {
            const ax = X[a * m + j], az = Z[a * m + j], ex = X[c * m + j] - ax, ez = Z[c * m + j] - az, l = Math.hypot(ex, ez); let far = 0;
            for (let k = a + d; k !== c; k += d) far = Math.max(far, Math.abs((X[k * m + j] - ax) * ez - (Z[k * m + j] - az) * ex) / l);
            if (far > 0.02) break; b = c;
          }
          at(a = b, j);
        }
      };
      edge(0, n - 1, 0); edge(n - 1, 0, m - 1);
      return { n, m, x: X, z: Z, line };
    })();
// How far (x, z) is outside the gravel's edge (negative on it): worked out once on a half-unit grid, on the first question
const shoreGroundEdge = (() => {
      const P = SHORE_GROUND_GRID.line, D = 0.5, M = 5, xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs) - M, z0 = Math.min(...zs) - M, nx = Math.ceil((Math.max(...xs) + M - x0) / D) + 1, nz = Math.ceil((Math.max(...zs) + M - z0) / D) + 1;
      let g = null;
      const make = () => {
        g = new Float32Array(nx * nz);
        const S = new Float64Array(P.length * 5); P.forEach((a, i) => { const b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1]; S.set([a[0], a[1], ex, ez, 1 / (ex * ex + ez * ez || 1)], i * 5); });
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          const x = x0 + i * D, z = z0 + j * D; let d = Infinity, inside = false;
          for (let s = 0; s < S.length; s += 5) {
            const ax = S[s], az = S[s + 1], ex = S[s + 2], ez = S[s + 3], w = S[s + 4], u = x - ax, v = z - az, t = Math.max(0, Math.min(1, (u * ex + v * ez) * w)), dx = u - ex * t, dz = v - ez * t, q = dx * dx + dz * dz; if (q < d) d = q;
            if ((az > z) !== (az + ez > z) && u < ex * v / ez) inside = !inside;
          }
          g[j * nx + i] = Math.sqrt(d) * (inside ? -1 : 1);
        }
      };
      return (x, z) => {
        const u = (x - x0) / D, v = (z - z0) / D; if (!(u >= 0 && v >= 0 && u < nx - 1 && v < nz - 1)) return Infinity;
        if (!g) make();
        const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i;
        return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + nx] * (1 - a) + g[k + nx + 1] * a) * b;
      };
    })();
// What each corner of it is coloured: broad light and dark places, the ruts, and the wet band the lake keeps dark
let shoreGroundHues = null;
function shoreGroundHue() {
      if (shoreGroundHues) return shoreGroundHues;
      const { n, m, x, z } = SHORE_GROUND_GRID, out = shoreGroundHues = new Uint32Array(n * m), c = new THREE.Color(), wet = new THREE.Color(0x5b5348), rut = new THREE.Color(0x7d7363);
      const R = SHORE_GROUND.ruts.map(P => new THREE.CatmullRomCurve3(P.map(([a, b]) => new THREE.Vector3(a, 0, b))).getPoints(P.length * 7));
      for (let q = 0; q < n * m; q++) {
        const X = x[q], Z = z[q]; let deep = 0;
        for (const P of R) for (let i = 1; i < P.length; i++) {
          const a = P[i - 1], ex = P[i].x - a.x, ez = P[i].z - a.z, t = ((X - a.x) * ex + (Z - a.z) * ez) / (ex * ex + ez * ez || 1); if (t < 0 || t > 1) continue;
          const d = Math.hypot(X - a.x - ex * t, Z - a.z - ez * t); if (d > 2.6) continue;
          deep = Math.max(deep, Math.exp(-(((d - 1.2) / 0.42) ** 2)) * (0.65 + 0.35 * Math.sin(X * 0.7 + Z * 0.5)));
        }
        const broad = Math.sin(X * 0.21 + 1.3 * Math.sin(Z * 0.13)) * Math.sin(Z * 0.27 - 0.8 * Math.sin(X * 0.17)) + 0.5 * Math.sin(X * 0.57 - Z * 0.43);
        c.setHex(0x978c7a).multiplyScalar(1 + 0.045 * broad); c.lerp(rut, 0.55 * deep);
        c.lerp(wet, 0.8 * siteSmooth((Z - siteShoreZ(X) + 2.1 + 0.3 * Math.sin(X * 0.31) + 0.15 * Math.sin(X * 0.83)) / 2));
        out[q] = c.getHex();
      }
      return out;
    }
// The ways across it that stay free (nothing parks there): the turning circle for a pickup with a long trailer, a strip round in a
// U of 29 units, and the way round to the boat launch, so a truck comes to it facing north with the trailer straight behind
const SHORE_WAYS = [{ w: 14.6, pts: shoreApronLine(53.5, 11.8, 7.1, 7) }, { w: 5.6, pts: [[24, 7.2], [24, 20.6]] },
  { w: 5.6, pts: [[24, 7.2], [24.37, 10.2], [25.45, 12.8], [27.16, 15.04], [29.4, 16.75], [32, 17.83], [34.8, 18.2], [44, 18.2]] }];
function onShoreWay(x, z, pad = 0) { return z > 7 - pad && SHORE_WAYS.some(r => roadWithin(r, x, z, r.w / 2 + pad)); }
const KELO_ROADS = [
  // Walk-only (Jeremiah, 2026-12-15: no vehicles in the home town): vehicles go round on the Town bypass
  { id: 'main_street', name: 'Main Street', kind: 'gravel', w: MAIN_STREET.w, walkOnly: true,
    pts: [[MAIN_STREET.x0, MAIN_STREET.z], [MAIN_STREET.x1, MAIN_STREET.z], [17.8, -3.6]] },
  // Town bypass (2026-12-15): single lane, 3.5 m, two-way, from the vehicle yard north between the Storehouse
  // and the hangar, west behind the north row and down to West Road outside town (TOWN_NO_VEHICLES)
  { id: 'town_bypass', name: 'Town bypass', kind: 'gravel', w: 5.6, through: true,
    pts: [[17.0, -5.6], [17.0, -28], [-40, -28], [-46, -8.14]] },
  { id: 'shore_promenade', name: 'Shore Promenade', kind: 'path', w: 2.4, pts: [[-24, 6.5], [19, 6.5]] },
  { id: 'garden_lane', name: 'Garden Lane', kind: 'path', w: 1.6, pts: [[-13.4, -5.2], [-13.4, 5.3]] },
  { id: 'netnode_lane', name: 'NetNode Lane', kind: 'path', w: 2.0, pts: [[4.65, -5.2], [4.65, 5.4]] },
  { id: 'workshop_road', name: 'Workshop Road', kind: 'gravel', w: 5.6, pts: [[31.2, 3.4], [33, 5.2], [56.5, 5.2], [65, 5.2]] },
  // The way over the range (pathPassRoute, js/scene.js). `through`: nothing parks on it (reparkOldVehicles).
  // (2026-12-15: on to (66, -32), where Pass Road's two lanes start clear of the Workshop's south-east corner)
  { id: 'haul_road', name: 'Haul road over the pass', kind: 'gravel', w: 5.6, through: true, pts: [[65, 5.2], [65.2, -8], [65.5, -26], [66, -32]] },
  // North yard (owner, 2026-11-12): a paved two-lane road through the pass cut, the street along the
  // garage hall's doors and the big hangar's back, the lane between the two buildings, and the north
  // apron past the hangar's door and the hall's back door to the runway field's taxiway
  // (2026-12-15: two 3.25 m lanes, 6.5 m (10.4 units) like the north yard's streets; it was 5.2 units, one
  // lane's width for two-way traffic. It starts at (66, -32), clear of the Workshop's south-east corner.)
  { id: 'pass_road', name: 'Pass Road', kind: 'paved', w: 10.4, through: true, pts: [[66, -32], [63.5, -44], [62, -62], [62, -106]] },
  { id: 'yard_street', name: 'Yard Street', kind: 'paved', w: 10.4, through: true, pts: [[18, -106], [106, -106]] },
  { id: 'hangar_lane', name: 'Hangar Lane', kind: 'paved', w: 10.4, through: true, pts: [[68, -106], [68, -150]] },
  { id: 'north_apron', name: 'North Apron', kind: 'paved', w: 10.4, through: true, pts: [[50, -150], [94, -150]] },   // (to behind the garage hall's bay 2: the big trucks line up there for its back door)
  // Heavy machines (js/machinepark.js, js/driving.js): a lane from the Machine Park's west bays along the
  // south edge of the runway field's keep-off to the North Apron, and gravel turning pads where a
  // real-size machine had no room to turn: Yard Street's west end and two beside the Pass Road
  { id: 'park_lane', name: 'Park Lane', kind: 'gravel', w: 5.6, through: true, pts: [[10, -151], [16, -147.2], [46, -147.2], [51, -149.5]] },
  { id: 'yard_street_pad', name: 'Yard Street turning pad', kind: 'gravel', w: 10, through: true, pts: [[12, -106], [22, -106]] },
  // (2026-12-15: both pads moved to the roads' east side, the same size: on the west the north one ran 2 units
  // into the Workshop's north building and the south one lay inside the Workshop, over its wing wall and the
  // forklift rack)
  { id: 'pass_pad_north', name: 'Pass Road turning pad', kind: 'gravel', w: 9, through: true, pts: [[68, -58], [75, -58]] },
  { id: 'pass_pad_south', name: 'Pass foot turning pad', kind: 'gravel', w: 7, through: true, pts: [[68.5, -19], [75, -19]] },
  // Map 2026: the valley's roads to the new sites (js/sitedata.js SITE.roads)
  ...SITE.roads,
  // (`area`: its shape is SHORE_GROUND_GRID, `pts` its edge, roadCentreDistance counts from that. Last: where another road crosses it, that one is the answer)
  { id: 'shore_ground', name: 'Shore gravel', kind: 'gravel', w: 5.6, area: true, pts: SHORE_GROUND_GRID.line }
];

// Is (x, z) in the town no vehicle drives or parks in (SITE.townNoVehicles; pad grows it)? `small`: a
// bike or an e-scooter. While the zone's smallVehicles flag is off (Jeremiah, 2026-12-15: "bikes can use
// footpaths") those may be on a town footpath (townFootpathAt) and count as vehicles everywhere else in town.
const TOWN_NO_VEHICLES = SITE.townNoVehicles;
function inTownNoVehicles(x, z, pad = 0, small = false) {
      const T = TOWN_NO_VEHICLES;
      const inside = x > T.minX - pad && x < T.maxX + pad && z > T.minZ - pad && z < T.maxZ + pad;
      if (!inside || !small || T.smallVehicles) return inside;
      return !townFootpathAt(x, z);
    }

// The footpath (walk-only street or path) at (x, z), or null: where bikes and the e-scooter may ride in town
function townFootpathAt(x, z) {
      for (const r of KELO_ROADS) {
        if (!r.walkOnly && r.kind !== 'path') continue;
        if (roadCentreDistance(r, x, z) < r.w / 2) return r;
      }
      return null;
    }

// Distance from (x, z) to a road's centre line
function roadCentreDistance(r, x, z) {
      if (r.area) return shoreGroundEdge(x, z) + r.w / 2;
      let best = Infinity;
      const P = r.pts;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], ax = a[0], az = a[1], bx = b[0], bz = b[1];
        const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < best) best = d;
      }
      return best;
    }

// Is (x, z) closer than `reach` to a road's centre line? The same as roadCentreDistance(r, x, z) < reach, but a point past
// the line's own box by that much is told at once (laying the roads anew asks this 100,000 times)
const roadLineBoxes = new WeakMap();
function roadWithin(r, x, z, reach) {
      let b = roadLineBoxes.get(r);
      if (!b || b.pts !== r.pts || b.n !== r.pts.length) {
        const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]);
        roadLineBoxes.set(r, b = { pts: r.pts, n: r.pts.length, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
      }
      if (x < b.x0 - reach || x > b.x1 + reach || z < b.z0 - reach || z > b.z1 + reach) return false;
      return roadCentreDistance(r, x, z) < reach;
    }

// Each road's box, for quick rejects
const KELO_ROAD_BOXES = KELO_ROADS.map(r => {
  const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]), h = r.w / 2;
  return { r, minX: Math.min(...xs) - h, maxX: Math.max(...xs) + h, minZ: Math.min(...zs) - h, maxZ: Math.max(...zs) + h };
});

// Is the road there now? (laOnly / laOff: only with the LA expansion on / off, js/railway.js laExpansionOn;
// the rail bridge and its lanes, and Helipad Lane's crossing of the rail, SITE.roads)
function keloRoadActive(r) {
      if (!r.laOnly && !r.laOff) return true;
      const on = typeof laExpansionOn === 'function' && laExpansionOn();
      return r.laOnly ? on : !on;
    }

// The road at (x, z) (pad widens every road), or null
function keloRoadAt(x, z, pad = 0) {
      for (const b of KELO_ROAD_BOXES) {
        if ((b.r.laOnly || b.r.laOff) && !keloRoadActive(b.r)) continue;
        if (x < b.minX - pad || x > b.maxX + pad || z < b.minZ - pad || z > b.maxZ + pad) continue;
        if (roadCentreDistance(b.r, x, z) < b.r.w / 2 + pad) return b.r;
      }
      return null;
    }

function onKeloRoad(x, z, pad = 0) {
      return Boolean(keloRoadAt(x, z, pad));
    }

// For things laid out once (the meadow's shrubs, rocks, trees, pastures and footpaths, js/meadowlife.js and
// js/siteterrain.js), which may be built before the save says whether the LA expansion is on, and stay when it
// is switched later: they are laid out round the roads as they are with it off (keloRoadAtLaOff: today's look),
// and whatever stands on an LA-only road (Bridge Lane, the bridge and its ramps, the Helipad link) or its verge
// (laOnlyGroundAt: KELO_LA_VERGE past the road's edge or the ramp's wall) is taken out while it is on.
const KELO_LA_VERGE = 2 * 1.6;
function keloRoadAtLaOff(x, z, pad = 0) {
      for (const b of KELO_ROAD_BOXES) {
        if (b.r.laOnly) continue;
        if (x < b.minX - pad || x > b.maxX + pad || z < b.minZ - pad || z > b.maxZ + pad) continue;
        if (roadCentreDistance(b.r, x, z) < b.r.w / 2 + pad) return b.r;
      }
      return null;
    }
function laOnlyGroundAt(x, z, pad = 0) {
      for (const b of KELO_ROAD_BOXES) {
        if (!b.r.laOnly) continue;
        const p = KELO_LA_VERGE + pad + (b.r.elevated ? 0.8 : 0);   // (the ramps' walls stand 0.8 units past the road)
        if (x < b.minX - p || x > b.maxX + p || z < b.minZ - p || z > b.maxZ + p) continue;
        if (roadCentreDistance(b.r, x, z) < b.r.w / 2 + p) return b.r;
      }
      return null;
    }

// Each road segment's box (for keeping grass tufts off them, js/realism.js)
function keloRoadRects() {
      const out = [];
      KELO_ROADS.forEach(r => {
        if (r.area) { const { n, m, x, z } = SHORE_GROUND_GRID; for (let i = 6; i < n; i += 6) { const a = (i - 6) * m, b = i * m; out.push({ minX: x[a], maxX: x[b], minZ: Math.max(z[a], z[b]), maxZ: Math.min(z[a + m - 1], z[b + m - 1]) }); } return; }
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], h = r.w / 2;
          out.push({ minX: Math.min(ax, bx) - h, maxX: Math.max(ax, bx) + h, minZ: Math.min(az, bz) - h, maxZ: Math.max(az, bz) + h });
        }
      });
      return out;
    }

// The ground's colour on a road (the terrain material reads it to choose the gravel or path texture);
// the edges blend into the grass over the last half unit
const ROAD_COLOURS = { gravel: 0x8f8270, path: 0xa3927a, paved: 0x6f6b66 };
let roadApronGround = null;
function keloRoadColour(c, x, z) {
      const wide = keloRoadAt(x, z, 2.6), r = wide && (keloRoadAt(x, z, 0.5) || wide);   // (nothing within 2.6: nothing within 0.5)
      if (r && r.area) {   // (the shore's gravel has no kerb of its own: its gravel thins out into the grass over two units, raggedly)
        const d = roadCentreDistance(r, x, z) - r.w / 2 + 0.5 * Math.sin(x * 1.9 + z * 0.7) * Math.sin(z * 1.6 - x * 0.4);
        const on = 1 - Math.max(0, Math.min(1, (d - 0.5) / 1.8));
        if (on > 0) c.lerp(roadApronGround || (roadApronGround = new THREE.Color(ROAD_COLOURS.gravel)), on * on * (3 - 2 * on));
        return on > 0;
      }
      const out = !r || r.elevated ? Infinity : roadCentreDistance(r, x, z);
      if (out === Infinity || out >= r.w / 2 + 0.5) return false;   // (the bridge and its ramps are drawn by js/railbridge.js)
      const edge = Math.min(1, Math.max(0, (r.w / 2 + 0.5 - out) / 0.9));
      if (edge <= 0) return false;
      const keep = c.clone();
      c.setHex(ROAD_COLOURS[r.kind] || ROAD_COLOURS.gravel);
      if (edge < 1) c.lerp(keep, 1 - edge);
      return true;
    }

// --- Paved, gravel and stone road surfaces -----------------------------------------------------------
// One mesh for every road (one draw call a material). A road is ONE closed surface from edge to edge, a row of
// strips side by side that share their edges (shoulder, white line, lane, tyre track, centre line...), never sheets
// lying over one another: sheets a few millimetres apart flicker from afar and show through each other on a bend in
// the ground (BUG-236). It stands ROAD_SURFACE.lift over the ground, runs out flush at its edges, and has a skirt down
// into the ground all round, so no gap shows where the ground meets it. The drawn ground is kept under it at every
// level of detail (roadsCutGround below).
const ROAD_SURFACE = { shoulder: 0.8, verge: 0.65, border: 0.14, lift: { paved: 0.045, gravel: 0.024, path: 0.034, edge: 0.008, paint: 0.006 }, edgeIn: 0.3, edgeW: 0.14, dash: [3, 3], centreW: 0.14, colMax: 1.4, skirt: 0.6, under: 0.02 };
let roadSurfaceMesh = null;
function roadSamples(r, step) {
      const out = [];
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / step));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n, s: (out.length ? out[out.length - 1].s : 0) + (out.length ? len / n : 0), seg: i, v: k === n && i < r.pts.length - 1 });
      }
      // the sideways direction at each sample (averaged over its neighbours, so corners don't tear)
      out.forEach((p, i) => {
        const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        p.nx = -(b.z - a.z) / l; p.nz = (b.x - a.x) / l;
      });
      return out;
    }
// The point `o` sideways from sample i. On the inside of a bend the edge stops at the bend's middle line, where the other
// leg's begins (a mitre): the strips meet there instead of folding over each other. (Bends over 36 degrees; in a curve of small ones
// the few faces that fold back are turned up again where they are drawn.)
function roadPoint(smp, i, o) {
      const p = smp[i]; let x = p.x + p.nx * o, z = p.z + p.nz * o;
      if (!smp.bends) {
        smp.bends = [];
        smp.forEach((c, k) => { if (!c.v) return; const a = smp[k - 1], b = smp[k + 1], la = Math.hypot(c.x - a.x, c.z - a.z), lb = Math.hypot(b.x - c.x, b.z - c.z), t1 = [(c.x - a.x) / la, (c.z - a.z) / la], t2 = [(b.x - c.x) / lb, (b.z - c.z) / lb], tx = t1[0] + t2[0], tz = t1[1] + t2[1], l = Math.hypot(tx, tz); if (l > 0.2 && l < 1.9) smp.bends[c.seg] = { k, x: c.x, z: c.z, t1, t2, tb: [tx / l, tz / l], turn: Math.sign(t1[0] * t2[1] - t1[1] * t2[0]) }; });
      }
      // (the end of its own leg's bend, and the bend its leg began at)
      const slide = (B, t, side) => { if (!B || B.turn * o <= 0) return; const d = (x - B.x) * B.tb[0] + (z - B.z) * B.tb[1]; if (d * side > 0 || B.k === i) { const f = B.k === i ? 0 : d / (t[0] * B.tb[0] + t[1] * B.tb[1]); x -= t[0] * f; z -= t[1] * f; } };
      const E = smp.bends[p.seg];
      if (E && E.k === i) { if (E.turn * o > 0) { const q = 1 / Math.max(0.35, E.t1[0] * E.tb[0] + E.t1[1] * E.tb[1]); x = p.x + p.nx * o * q; z = p.z + p.nz * o * q; } return [x, z]; }
      slide(E, E && E.t1, 1); const A = smp.bends[p.seg - 1]; slide(A, A && A.t2, -1);
      return [x, z];
    }
const CURB_ROADS = new Set(['west_road', 'east_road', 'pass_road', 'yard_street', 'hangar_lane', 'north_apron']);
// Which road lies on top where two meet: paved over stone paths over gravel, then the later in the list
const ROAD_RANK = { gravel: 0, path: 1, paved: 2 };
function roadOver(a, b) { const d = ROAD_RANK[a.kind] - ROAD_RANK[b.kind]; return d ? d > 0 : a.area || b.area ? !a.area : KELO_ROADS.indexOf(a) > KELO_ROADS.indexOf(b); }

// Is (x, z) under road r's drawn surface, `inset` in from its edge? (As drawn: it stops square at its ends and cuts the
// outside of a bend, where roadWithin goes round.)
function roadCovers(r, x, z, inset = 0.05) {
      const h = r.w / 2 - inset; if (!roadWithin(r, x, z, h)) return false;
      if (r.area) return true;
      const P = r.pts, last = P.length - 1;
      for (let i = 1; i <= last; i++) {
        const ax = P[i - 1][0], az = P[i - 1][1], dx = P[i][0] - ax, dz = P[i][1] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
        if (t >= 0 && t <= 1 && Math.hypot(x - ax - dx * t, z - az - dz * t) < h) return true;
        // (the wedge outside a bend: past this leg's end, before the next one's beginning)
        if (i < last && t > 1 && (x - P[i][0]) * (P[i + 1][0] - P[i][0]) + (z - P[i][1]) * (P[i + 1][1] - P[i][1]) < 0 && Math.hypot(x - P[i][0], z - P[i][1]) < h * 0.9) return true;
      }
      return false;
    }
// The strips across a road, left to right: { a, b (offsets from the centre line), k (what it is) }, none wider than colMax
function roadColumns(r) {
      const S = ROAD_SURFACE, h = r.w / 2, half = [];
      if (r.kind === 'paved') {
        const c = h * 0.5, w = 0.22, t = 0.44, line = h - S.edgeIn;
        half.push([0, S.centreW / 2, 'centre'], [S.centreW / 2, c - t - w, 'mat'], [c - t - w, c - t + w, 'track'], [c - t + w, c + t - w, 'mat'], [c + t - w, c + t + w, 'track'], [c + t + w, line - S.edgeW, 'mat'], [line - S.edgeW, line, 'line'], [line, h, 'mat'], [h, h + S.shoulder, 'shoulder']);
      } else if (r.kind === 'gravel') half.push([0, h * 0.45, 'worn'], [h * 0.45, h, 'gravel'], [h, h + S.verge, 'verge']);
      else half.push([0, h, 'flags'], [h, h + S.border, 'border']);
      const cut = [];
      half.filter(q => q[1] - q[0] > 1e-6).forEach(([a, b, k]) => { const n = Math.ceil((b - a) / S.colMax - 1e-9); for (let i = 0; i < n; i++) cut.push({ a: a + (b - a) * i / n, b: a + (b - a) * (i + 1) / n, k }); });
      return [...cut.map(c => ({ a: -c.b, b: -c.a, k: c.k })).reverse(), ...cut];
    }
// Where a road ends at another road's end and goes off at an angle, both are drawn on to their outer corner (a wedge of bare
// ground stayed open between them)
function roadJoined(r) {
      const n = r.pts.length, pts = r.pts.map(p => p.slice()), dir = (P, e) => { const i = e ? P.length - 1 : 0, j = e ? i - 1 : 1, x = P[i][0] - P[j][0], z = P[i][1] - P[j][1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
      [0, 1].forEach(e => {
        const E = r.pts[e ? n - 1 : 0], d = dir(r.pts, e); let far = 0;
        for (const o of KELO_ROADS) {
          if (o === r || o.elevated || o.area || r.area || !keloRoadActive(o)) continue;
          [0, 1].forEach(f => { const F = o.pts[f ? o.pts.length - 1 : 0]; if (Math.hypot(F[0] - E[0], F[1] - E[1]) > 0.6) return; const q = dir(o.pts, f), c = -(d[0] * q[0] + d[1] * q[1]); if (c < -0.2 || c > 0.9999) return; far = Math.max(far, Math.min(r.w, o.w) / 2 * Math.min(1, Math.sqrt((1 - c) / (1 + c)))); });
        }
        if (far > 0.05) { pts[e ? n - 1 : 0] = [E[0] + d[0] * far, E[1] + d[1] * far]; }
      });
      return { ...r, pts };
    }
// The rows across a road: every 3 units (a dash's length) on even ground, closer where the ground bends (until its middle lies
// within 4 mm of the straight line between two rows) and where another road is near
function roadRows(r) {
      const S = ROAD_SURFACE, W = r.w / 2 + (r.kind === 'paved' ? S.shoulder : r.kind === 'gravel' ? S.verge : S.border), base = roadSamples(r, 3), G = getAnalyticalGroundHeight;
      const others = KELO_ROADS.filter(o => o.id !== r.id && !o.elevated && !o.area && keloRoadActive(o));   // (the shore's level gravel needs no closer rows)
      const mid = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, s: (a.s + b.s) / 2, seg: b.seg, v: false, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l, l }; };
      let rows = base;
      for (let pass = 0; pass < 5; pass++) {
        const out = [rows[0]], at = i => rows[i].h || (rows[i].h = [-W, -r.w / 4, 0, r.w / 4, W].map(o => { const [x, z] = roadPoint(rows, i, o); return [x, z, G(x, z)]; })); let split = 0;
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1], b = rows[i];
          if (!b.fine) {
            const m = mid(a, b); let more = m.l > 1.01 && others.some(o => roadWithin(o, m.x, m.z, (o.w + r.w) / 2 + 2.5));
            // (between the two rows as they are drawn, bends and all)
            if (m.l > 0.3) { const A = at(i - 1), B = at(i); m.h = A.map((p, k) => { const x = (p[0] + B[k][0]) / 2, z = (p[1] + B[k][1]) / 2, y = G(x, z); if (Math.abs(y - (p[2] + B[k][2]) / 2) > 0.006) more = true; return [x, z, y]; }); }
            if (more) { out.push(m); split++; } else b.fine = true;
          }
          out.push(b);
        }
        rows = out; if (!split) break;
      }
      return rows;
    }
function shoreGroundLayout(r) {
      const S = ROAD_SURFACE, { n, m, x, z } = SHORE_GROUND_GRID, g = new Float32Array(n * m), lift = new Float32Array(n * m), smp = [], off = Array.from({ length: m }, (_, j) => (j - (m - 1) / 2) * 0.5);
      for (let i = 0; i < n; i++) { smp.push({ x: x[i * m + (m >> 1)], z: z[i * m + (m >> 1)], s: 0, nx: 0, nz: 1 }); for (let j = 0; j < m; j++) { const q = i * m + j; g[q] = getAnalyticalGroundHeight(x[q], z[q]); lift[q] = i && j && i < n - 1 && j < m - 1 ? S.lift.gravel : S.lift.edge; } }
      return { r, smp, cols: off.slice(1).map((b, j) => ({ a: off[j], b, k: 'gravel' })), off, n, m, x, z, g, lift, hue: shoreGroundHue() };
    }
// A road laid out on the ground: its samples along (rows) and its strips' edges across (bounds), the ground's height at
// each crossing and how far over it the surface lies. Also what the ground under it is kept below.
function roadLayout(r) {
      if (r.area) return shoreGroundLayout(r);
      const S = ROAD_SURFACE, smp = roadRows(roadJoined(r)), cols = roadColumns(r), off = [cols[0].a, ...cols.map(c => c.b)];
      const n = smp.length, m = off.length, h = r.w / 2, x = new Float32Array(n * m), z = new Float32Array(n * m), g = new Float32Array(n * m), lift = new Float32Array(n * m);
      const meets = (x, z, kind) => KELO_ROADS.some(o => o.id !== r.id && (!kind || o.kind === kind) && !o.elevated && keloRoadActive(o) && roadWithin(o, x, z, o.w / 2 + 0.05));
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const q = i * m + j, o = off[j];
        [x[q], z[q]] = roadPoint(smp, i, o); g[q] = getAnalyticalGroundHeight(x[q], z[q]);
        // (out flush at the edges, and at an end that meets no other road: no step up or down)
        lift[q] = Math.abs(o) > h + 1e-6 || ((i === 0 || i === n - 1) && !meets(x[q], z[q])) ? S.lift.edge : S.lift[r.kind];
        // (asphalt that ends on gravel comes down to just over it: no step, and the gravel stays under it)
        if ((i === 0 || i === n - 1) && r.kind === 'paved' && lift[q] > S.lift.gravel && !meets(x[q], z[q], 'paved')) lift[q] = S.lift.gravel + 0.007;
      }
      return { r, smp, cols, off, n, m, x, z, g, lift };
    }
function buildRoadSurfaces3D() {
      if (roadSurfaceMesh || typeof THREE === 'undefined' || typeof scene === 'undefined') return roadSurfaceMesh;
      const steps = roadSurfaceSteps(); let r;
      do r = steps.next(); while (!r.done);
      return r.value;
    }
const ROAD_STRIP_LOOK = {
  centre: ['asphalt', 0xe0b532], line: ['asphalt', 0xe8e6df], mat: ['asphalt', 0x62625f], track: ['asphalt', 0x585856], shoulder: ['gravel', 0x9a8f7c],
  worn: ['gravel', 0x958a78], gravel: ['gravel', 0x9b907e], verge: ['gravel', 0x857c6b], flags: ['flags', 0xb6a792], border: ['concrete', 0x8f8372]
};
// (road by road: js/railbridge.js lays them anew over frames, 83 ms in one)
function* roadSurfaceSteps() {
      const S = ROAD_SURFACE, pos = [], col = [], uv = [], nor = [], lifts = [], parts = { asphalt: [], gravel: [], concrete: [], flags: [], paint: [] }, c = new THREE.Color();
      const ground = (x, z) => getAnalyticalGroundHeight(x, z);
      const pushV = (x, z, y, lift, hex, n, vCoord) => {
        c.setHex(hex);
        pos.push(x, y + lift, z); lifts.push(lift); col.push(c.r, c.g, c.b); nor.push(n[0], n[1], n[2]);
        uv.push(x * 0.35, vCoord !== undefined ? vCoord : z * 0.35);
        return lifts.length - 1;
      };
      const all = KELO_ROADS.filter(r => !r.elevated && keloRoadActive(r)), paved = all.filter(r => r.kind === 'paved');
      const junctionRoads = all.filter(o => o.kind === 'paved' || o.id === 'main_street' || o.id === 'workshop_road');
      const boxOf = r => KELO_ROAD_BOXES[KELO_ROADS.indexOf(r)];
      const meets = (r, L) => { const b = boxOf(r); return L.filter(o => { const q = boxOf(o); return o !== r && q.minX < b.maxX + 3 && q.maxX > b.minX - 3 && q.minZ < b.maxZ + 3 && q.maxZ > b.minZ - 3; }); };
      const UP = [0, 1, 0];

      // (a layout kept from the ground's cut is good while the same roads are there)
      const laSame = roadLaidLa === (typeof laExpansionOn === 'function' && laExpansionOn());
      for (const r of all) {
        yield;
        const L = (!laSame ? null : roadLaid.get(r)) || roadLayout(r), smp = roadSamples(r, 1), { cols, n, m } = L, rows = L.smp, h = r.w / 2, near = meets(r, all), over = near.filter(o => roadOver(o, r)), nearPaved = meets(r, paved), nearJunction = meets(r, junctionRoads);
        yield;
        const inAnyJunction = (x, z, pad) => nearJunction.some(o => roadWithin(o, x, z, o.w / 2 + pad));
        // the ground's own slope at each crossing (the surface is lit as the ground it lies on, no facets between strips)
        const normal = q => {
          const i = Math.floor(q / m), j = q % m, i0 = Math.max(0, i - 1) * m + j, i1 = Math.min(n - 1, i + 1) * m + j, j0 = i * m + Math.max(0, j - 1), j1 = i * m + Math.min(m - 1, j + 1);
          const ax = L.x[i1] - L.x[i0], ay = L.g[i1] - L.g[i0], az = L.z[i1] - L.z[i0], bx = L.x[j1] - L.x[j0], by = L.g[j1] - L.g[j0], bz = L.z[j1] - L.z[j0];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
          const l = Math.hypot(nx, ny, nz); return l > 1e-9 ? [nx / l, ny / l, nz / l] : UP;
        };
        // a crossing under another road's surface (hidden) / where another road's lane or verge already is (no edge there)
        const hidden = new Uint8Array(n * m), lane = new Uint8Array(n * m), clear = new Uint8Array(n);
        for (let q = 0; q < n * m; q++) {
          if (q % 256 === 255) yield;
          if (over.length && over.some(o => roadCovers(o, L.x[q], L.z[q]))) hidden[q] = 1;
          if (near.length && near.some(o => ROAD_RANK[o.kind] >= ROAD_RANK[r.kind] && roadCovers(o, L.x[q], L.z[q]))) lane[q] = 1;
        }
        yield;
        for (let i = 0; i < n; i++) clear[i] = nearPaved.some(o => roadWithin(o, rows[i].x, rows[i].z, o.w / 2 + 0.4)) ? 0 : 1;
        const isClear = (i, sd) => clear[i] && !nearPaved.some(o => roadWithin(o, rows[i].x + rows[i].nx * sd * h, rows[i].z + rows[i].nz * sd * h, o.w / 2 + 0.4));
        const cellGone = (i, j) => { const a = (i - 1) * m + j, b = i * m + j, F = /^(shoulder|verge|border)$/.test(cols[j].k) ? lane : hidden; return F[a] && F[a + 1] && F[b] && F[b + 1]; };
        for (const [j, C] of cols.entries()) {
          yield;
          const sd = C.a + C.b < 0 ? -1 : 1, [part, base] = ROAD_STRIP_LOOK[C.k], idx = parts[part];
          let prev = -1, was = null;
          for (let i = 1; i < n; i++) {
            if (cellGone(i, j)) { prev = -1; continue; }
            let hex = base;
            if (C.k === 'track' && !(clear[i - 1] && clear[i])) hex = ROAD_STRIP_LOOK.mat[1];
            else if (C.k === 'line' && !(isClear(i - 1, sd) && isClear(i, sd))) hex = ROAD_STRIP_LOOK.mat[1];
            else if (C.k === 'centre' && !(clear[i - 1] && clear[i] && ((rows[i - 1].s + rows[i].s) / 2) % (S.dash[0] + S.dash[1]) < S.dash[0])) hex = ROAD_STRIP_LOOK.mat[1];
            const row = k => { const q = k * m + j, a = pushV(L.x[q], L.z[q], L.g[q], L.lift[q], L.hue ? L.hue[q] : hex, normal(q)); pushV(L.x[q + 1], L.z[q + 1], L.g[q + 1], L.lift[q + 1], L.hue ? L.hue[q + 1] : hex, normal(q + 1)); return a; };
            if (prev < 0 || was !== hex) prev = row(i - 1);
            const b = row(i);
            // (in a loop tighter than the road is wide the inside folds back: its faces still look up)
            const X = k => pos[k * 3], Z = k => pos[k * 3 + 2];
            for (const [A, B, C] of [[prev, prev + 1, b], [prev + 1, b + 1, b]]) if ((Z(B) - Z(A)) * (X(C) - X(A)) - (X(B) - X(A)) * (Z(C) - Z(A)) >= 0) idx.push(A, B, C); else idx.push(A, C, B);
            prev = b; was = hex;
            if (i % 128 === 0) yield;
          }
        }
        // The skirt: down into the ground along both sides and across the ends, so nothing of it hangs in the air
        const skirt = (q0, q1, hex, part) => {
          if (L.hue) hex = L.hue[q0];
          const dx = L.x[q1] - L.x[q0], dz = L.z[q1] - L.z[q0], l = Math.hypot(dx, dz) || 1, N = [-dz / l * 0.3, 0.95, dx / l * 0.3];
          const a = pushV(L.x[q0], L.z[q0], L.g[q0], L.lift[q0], hex, N), b = pushV(L.x[q1], L.z[q1], L.g[q1], L.lift[q1], hex, N);
          const d = pushV(L.x[q0], L.z[q0], L.g[q0], L.lift[q0] - S.skirt, hex, N), e = pushV(L.x[q1], L.z[q1], L.g[q1], L.lift[q1] - S.skirt, hex, N);
          parts[part].push(a, d, b, b, d, e);
        };
        const eK = ROAD_STRIP_LOOK[cols[0].k];
        for (let i = 1; i < n; i++) {
          if (!cellGone(i, 0)) skirt((i - 1) * m, i * m, eK[1], eK[0]);
          if (!cellGone(i, m - 2)) skirt(i * m + m - 1, (i - 1) * m + m - 1, eK[1], eK[0]);
        }
        for (let j = 0; j < m - 1; j++) {
          const k = ROAD_STRIP_LOOK[cols[j].k];
          if (!cellGone(1, j)) skirt(j + 1, j, k[0] === 'asphalt' ? ROAD_STRIP_LOOK.mat[1] : k[1], k[0]);
          if (!cellGone(n - 1, j)) skirt((n - 1) * m + j, (n - 1) * m + j + 1, k[0] === 'asphalt' ? ROAD_STRIP_LOOK.mat[1] : k[1], k[0]);
        }

        // Raised concrete curbs on town & yard paved streets: a real 0.15 m kerb (ROAD_CURB_H 0.24 units), closed all round
        if (CURB_ROADS.has(r.id)) {
          const idx = parts.concrete, top = S.lift.paved + ROAD_CURB_H;
          const curbClear = (x, z) => !inAnyJunction(x, z, 0.6);
          [-1, 1].forEach(sd => {
            const free = smp.map(p => curbClear(p.x + p.nx * sd * h, p.z + p.nz * sd * h) && curbClear(p.x, p.z));
            // (a run of kerb begins and ends flush with the road and rises over its first piece: a ramped end stone, no square stub)
            const topOf = k => free[k] && k > 0 && free[k - 1] && k < smp.length - 1 && free[k + 1] ? top : S.lift.paved;
            const face = (P, Q, out, tp, tq) => {   // an upright face between two points, seen from the side `out` points to
              const a = pushV(P.x, P.z, P.y, 0, 0x7d7971, out, P.y * 0.35), b = pushV(Q.x, Q.z, Q.y, 0, 0x7d7971, out, Q.y * 0.35), d = pushV(P.x, P.z, P.y, tp, 0x9b968d, out, (P.y + tp) * 0.35), e = pushV(Q.x, Q.z, Q.y, tq, 0x9b968d, out, (Q.y + tq) * 0.35);
              if (((Q.z - P.z) * -out[0] + (Q.x - P.x) * out[2]) > 0) idx.push(a, b, e, a, e, d); else idx.push(a, e, b, a, d, e);
            };
            const at = (k, o) => { const [x, z] = roadPoint(smp, k, o * sd); return { x, z, y: ground(x, z) }; };
            for (let i = 1; i < smp.length; i++) {
              if (!free[i - 1] || !free[i]) continue;
              const p = smp[i - 1], q = smp[i], A = at(i - 1, h + 0.02), B = at(i, h + 0.02), C = at(i - 1, h + 0.24), D = at(i, h + 0.24), N = [q.nx * sd, 0, q.nz * sd], t0 = topOf(i - 1), t1 = topOf(i);
              if (t0 < top && t1 < top) continue;   // (too short a run to be a kerb)
              const a = pushV(A.x, A.z, A.y, t0, 0xa29d94, UP), b = pushV(B.x, B.z, B.y, t1, 0xa29d94, UP), d = pushV(C.x, C.z, C.y, t0, 0xa29d94, UP), e = pushV(D.x, D.z, D.y, t1, 0xa29d94, UP);
              if (sd > 0) idx.push(a, d, b, d, e, b); else idx.push(a, b, d, d, b, e);
              face(A, B, [-N[0], 0, -N[2]], t0, t1); face(C, D, N, t0, t1);
              const tx = (q.x - p.x), tz = (q.z - p.z), l = Math.hypot(tx, tz) || 1;
              if (i === 1 || !free[i - 2]) face(A, C, [-tx / l, 0, -tz / l], t0, t0);
              if (i === smp.length - 1 || !free[i + 1]) face(B, D, [tx / l, 0, tz / l], t1, t1);
            }
          });
        }
        if (r.kind !== 'paved') continue;

        // Where the asphalt ends on gravel: a flush concrete beam across, as a real road has, so its edge stays a clean line
        [0, n - 1].forEach(i => {
          const p = rows[i], q = rows[i ? n - 2 : 1], l = Math.hypot(p.x - q.x, p.z - q.z) || 1, tx = (p.x - q.x) / l, tz = (p.z - q.z) / l, past = (o, d) => roadWithin(o, p.x + tx * d, p.z + tz * d, o.w / 2);
          if (nearPaved.some(o => past(o, 1.2)) || !near.some(o => o.kind === 'gravel' && past(o, 1.2))) return;
          const along = [-0.06, 0.42, 0.6], wide = Math.ceil(r.w / 0.7), first = lifts.length, w = h + 0.1;
          along.forEach((d, a) => { for (let j = 0; j <= wide; j++) { const o = -w + 2 * w * j / wide, x = p.x + tx * d - tz * o, z = p.z + tz * d + tx * o; pushV(x, z, ground(x, z), a === 2 || j === 0 || j === wide ? S.lift.edge : S.lift.gravel + 0.014 - a * 0.004, 0xa29d94, UP); } });
          for (let a = 0; a < 2; a++) for (let j = 0; j < wide; j++) { const A = first + a * (wide + 1) + j, B = A + wide + 1; parts.concrete.push(A, A + 1, B, A + 1, B + 1, B); }
        });

        // Crosswalks and stop bars at town & yard intersections: paint, drawn over the asphalt at any distance (its own
        // material, a stronger depth offset), in pieces short enough to lie on it
        const idx = parts.paint, lineLift = S.lift.paved + S.lift.paint;
        const paint = (cx, cz, ax, az, bx, bz, hex) => {   // a rectangle: half its length (ax, az) and half its width (bx, bz)
          const along = Math.ceil(Math.hypot(ax, az) * 2 / 0.7), wide = Math.ceil(Math.hypot(bx, bz) * 2 / 0.7), first = lifts.length;
          for (let i = 0; i <= along; i++) for (let j = 0; j <= wide; j++) { const u = i / along * 2 - 1, v = j / wide * 2 - 1, x = cx + ax * u + bx * v, z = cz + az * u + bz * v; pushV(x, z, ground(x, z), lineLift, hex, UP); }
          const up = az * bx - ax * bz > 0;
          for (let i = 0; i < along; i++) for (let j = 0; j < wide; j++) { const a = first + i * (wide + 1) + j, b = a + 1, d = a + wide + 1, e = d + 1; if (up) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
        };
        nearJunction.forEach(o => {
          const hits = [];
          let start = -1;
          smp.forEach((p, i) => {
            const hit = roadWithin(o, p.x, p.z, o.w / 2 + 0.6);
            if (hit && start < 0) start = i;
            if (!hit && start >= 0) { hits.push([start, i - 1]); start = -1; }
          });
          if (start >= 0) hits.push([start, smp.length - 1]);

          hits.forEach(([i0, i1]) => {
            const approaches = [];
            if (i0 >= 3) approaches.push({ idx: Math.max(1, i0 - 2), dir: -1 });
            if (i1 <= smp.length - 4) approaches.push({ idx: Math.min(smp.length - 2, i1 + 2), dir: 1 });
            approaches.forEach(ap => {
              const p = smp[ap.idx];
              if (inAnyJunction(p.x, p.z, 0.25)) return;
              // Tangent along road away from intersection
              const tx = p.nz * ap.dir, tz = -p.nx * ap.dir;
              const cwLen = 1.35, cwW = 0.36, cwStep = 0.78;
              const cx = p.x + tx * (cwLen * 0.5 + 0.2), cz = p.z + tz * (cwLen * 0.5 + 0.2);
              for (let off = -h + 0.55; off <= h - 0.55; off += cwStep) paint(cx + p.nx * off, cz + p.nz * off, tx * cwLen * 0.5, tz * cwLen * 0.5, p.nx * cwW * 0.5, p.nz * cwW * 0.5, 0xefede6);
              // Stop bar just behind the crosswalk
              paint(p.x + tx * (cwLen + 1.15), p.z + tz * (cwLen + 1.15), tx * 0.17, tz * 0.17, p.nx * (h - 0.35), p.nz * (h - 0.35), 0xe8e6df);
            });
          });
        });
      }

      yield;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const kinds = Object.keys(parts), order = [];
      kinds.forEach((k, i) => { geo.addGroup(order.length, parts[k].length, i); for (const v of parts[k]) order.push(v); });
      geo.setIndex(order);
      geo.computeBoundingSphere();
      geo.userData.roadLift = new Float32Array(lifts);
      const extra = { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
      const m = new THREE.Mesh(geo, kinds.map(k => floorMaterial(k === 'paint' ? 'asphalt' : k, { color: 0xffffff, extra: k === 'paint' ? { ...extra, polygonOffsetFactor: -4, polygonOffsetUnits: -8 } : extra, ...(k === 'concrete' ? { size: null } : null) })));
      m.name = 'roadSurfaces';
      m.renderOrder = -1;   // (first of all solid things: the ground hidden under the roads and the shore's gravel is then never shaded)
      m.receiveShadow = true;
      m.userData.castLocked = true;   // (flat on the ground: its shadow would only fall on itself)
      m.matrixAutoUpdate = false;
      if (typeof camera !== 'undefined') yield* roadSeenSteps(m);
      scene.add(m);
      roadSurfaceMesh = m; roadLaid.clear();
      roadSurfaceLa = typeof laExpansionOn === 'function' && laExpansionOn();
      return m;
    }

// --- What of it is drawn --------------------------------------------------------------------------------
// All the roads are one mesh, so all 55,000 triangles went to the graphics card in every picture, whatever was in view. The
// player's own view gets them in stretches instead: a companion with the same points and the same list of triangles (the very
// same buffers, so whatever moves a road moves both), of which only the stretches in view are drawn, in the order they have
// always had (sorted by place, two overlapping pieces changed places: a pixel or four a shade off). The mesh itself stays
// whole and as it was for everyone else: whoever asks where a road's top is, and every other camera.
// window.KELO_ROADS_WHOLE = true draws it the old way (for comparisons).
const ROAD_SEEN_PIECE = 120, ROAD_SEEN_GAP = 12, ROAD_SEEN_CUTS = 3;   // triangles in a piece (the list goes along each road, row by row); a gap of more pieces than this is worth a cut; so many cuts at most
// (made when the first roads are drawn: this file is also read where there is no three.js, for its road data)
let RoadSeenLayers = null;
function roadSeenLayers(S, own) {
      if (!RoadSeenLayers) RoadSeenLayers = class extends THREE.Layers {
        constructor(seen, from) { super(); this.seen = seen; this.own = from; this.mask = from.layers ? from.layers.mask : from.mask; }
        test(layers) {
          const R = this.seen, mine = R.ready && layers === camera.layers && !window.KELO_ROADS_WHOLE;
          if (this.own === R.mesh) return mine && (R.mesh.layers.mask & layers.mask) !== 0 && roadSeenLook(R);   // (the companion)
          return !mine && (this.mask & layers.mask) !== 0;
        }
      };
      return new RoadSeenLayers(S, own);
    }
function* roadSeenSteps(m) {
      const G = m.geometry, p = G.attributes.position, ix = G.index.array, cells = [], geo = new THREE.BufferGeometry(), v = new THREE.Vector3();
      for (const n in G.attributes) geo.setAttribute(n, G.attributes[n]);
      geo.setIndex(G.index);
      for (const g of G.groups) for (let i = g.start, end = g.start + g.count; i < end; i += ROAD_SEEN_PIECE * 3) {
        const c = { kind: g.materialIndex, start: i, count: Math.min(ROAD_SEEN_PIECE * 3, end - i), box: new THREE.Box3(), open: false, seen: 0 };
        for (let q = 0; q < c.count; q++) c.box.expandByPoint(v.fromBufferAttribute(p, ix[i + q]));
        c.box.min.y -= 4; c.box.max.y += 4;   // (a dig or a fill moves its points up or down until it is laid anew)
        cells.push(c);
        if (cells.length % 30 === 0) yield;
      }
      geo.boundingSphere = G.boundingSphere;
      const seen = new THREE.Mesh(geo, m.material), S = { mesh: m, seen, geo, cells, frustum: new THREE.Frustum(), pv: new THREE.Matrix4(), had: [], at: new Float64Array(16), gaps: [], look: 1, ready: true };
      seen.name = 'roadSurfacesInView'; seen.renderOrder = m.renderOrder; seen.receiveShadow = m.receiveShadow; seen.frustumCulled = false; seen.matrixAutoUpdate = false;
      seen.userData.castLocked = true; seen.userData.solidPass = 'the road mesh itself is the solid one';
      seen.raycast = () => {};
      seen.layers = roadSeenLayers(S, m); m.layers = roadSeenLayers(S, m.layers);
      G.addEventListener('dispose', () => geo.dispose());
      m.add(seen);
      return S;
    }
// Asked by the renderer as it comes to the companion: which stretches of its list are in view. One stretch for each kind of surface,
// as the whole mesh has, from the first piece in view to the last; cut further only at the few widest gaps, where that spares
// the graphics card a good deal (a draw costs the processor more than some hundred triangles cost the card)
function roadSeenLook(S) {
      if (typeof chunkShadowPhase !== 'undefined' && chunkShadowPhase) return false;   // (it casts no shadow)
      if (S.seen.material !== S.mesh.material) S.seen.material = S.mesh.material;   // (a plain field: made a getter on this one mesh, every mesh's material took the renderer longer to read, 1 to 2 ms a frame)
      const pv = S.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), a = pv.elements, b = S.at, G = S.geo.groups;
      let moved = false; for (let i = 0; i < 16; i++) if (a[i] !== b[i]) { moved = true; b[i] = a[i]; }
      if (!moved) return G.length > 0;   // (the next pass of the same picture, or the lens stands still)
      S.frustum.setFromProjectionMatrix(pv, camera.coordinateSystem, camera.reversedDepth);
      const C = S.cells, gaps = S.gaps; let last = -1;
      gaps.length = 0;
      for (let i = 0; i < C.length; i++) {
        const c = C[i]; c.open = false;
        if (!S.frustum.intersectsBox(c.box)) continue;
        if (last < 0 || C[last].kind !== c.kind) c.open = true;
        else if (i - last > ROAD_SEEN_GAP) gaps.push(i, i - last);
        last = i; c.seen = S.look;
      }
      for (let k = 0; k < ROAD_SEEN_CUTS && gaps.length; k++) {   // (the widest first)
        let w = 0; for (let i = 2; i < gaps.length; i += 2) if (gaps[i + 1] > gaps[w + 1]) w = i;
        C[gaps[w]].open = true; gaps.splice(w, 2);
      }
      let n = 0, g = null;
      for (let i = 0; i < C.length; i++) {
        const c = C[i]; if (c.seen !== S.look) continue;
        if (c.open) { g = S.had[n] || (S.had[n] = { start: 0, count: 0, materialIndex: 0 }); g.start = c.start; g.materialIndex = c.kind; G[n++] = g; }
        g.count = c.start + c.count - g.start;
      }
      G.length = n; S.look++;
      return n > 0;
    }

// --- The ground stays under the roads (BUG-236) --------------------------------------------------------
// The ground is drawn with cells of 0.6 (the island) to 24 units (a tile far away), a road with cells of 1: between its
// own points the ground's mesh came up through the road, up to 47 cm in the far level. So wherever ground heights are
// written into a drawn mesh (js/scene.js: the island, the valley's tiles at every level, the north yard, after a dig, a fill
// or a grading; js/quarry.js; js/farmland.js), roadsCutGround lowers its corners, as little as it takes, until the mesh lies
// ROAD_SURFACE.under below the road at every point of it. What he stands on (getAnalyticalGroundHeight) is not touched.
let roadLaidLa = null;
const roadLaid = new Map();                 // road -> its layout, from the ground's cut until the roads are drawn
let roadUnder = null;                       // { x, z, y, lift, cells } the points the ground stays below
const ROAD_UNDER_CELL = 24;
function roadUnderPut(U, x, z, g, lift, own = null) {
      const k = Math.floor(x / ROAD_UNDER_CELL) * 10007 + Math.floor(z / ROAD_UNDER_CELL); let l = U.cells.get(k);
      if (!l) U.cells.set(k, l = []);
      l.push(U.x.length); U.x.push(x); U.z.push(z); U.lift.push(lift); U.y.push(g + lift); U.own.push(own);
    }
function roadUnderRoad(U, r) {
      const L = roadLayout(r), { x, z, g, lift, n, m } = L; roadLaid.set(r, L); roadLaidLa = typeof laExpansionOn === 'function' && laExpansionOn();
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const q = i * m + j; roadUnderPut(U, x[q], z[q], g[q], lift[q], r);
        if (i + 1 === n || j + 1 === m) continue;
        // (inside a cell, on its two faces as drawn: every 0.75 units, and closer where the ground bends within it)
        const a = q + 1, b = q + m, e = b + 1, bend = Math.abs(g[q] + g[e] - g[a] - g[b]) / 4 + (i ? Math.abs(g[q - m] - 2 * g[q] + g[b]) / 8 : 0) + (j ? Math.abs(g[q - 1] - 2 * g[q] + g[a]) / 8 : 0), d = bend > 0.0025 ? 0.25 : bend > 0.0007 ? 0.5 : 1.01;
        const along = Math.max(1, Math.ceil(Math.hypot(x[b] - x[q], z[b] - z[q]) / d)), wide = Math.max(1, Math.ceil(Math.hypot(x[a] - x[q], z[a] - z[q]) / d));
        for (let t = 0; t < along; t++) for (let s = 0; s < wide; s++) {
          if (!s && !t) continue;
          const u = s / wide, v = t / along, W = u + v <= 1 ? [1 - u - v, u, v, 0] : [0, 1 - v, 1 - u, u + v - 1], mix = l => l[q] * W[0] + l[a] * W[1] + l[b] * W[2] + l[e] * W[3];
          roadUnderPut(U, mix(x), mix(z), mix(g), mix(lift) - Math.min(0.02, bend / 2), r);
        }
      }
    }
function roadUnderPoints() {
      if (roadUnder) return roadUnder;
      const U = roadUnder = { x: [], z: [], y: [], lift: [], own: [], cells: new Map() };
      // (every road, also those only there with or without the LA expansion: a hair lower under bare ground is not seen)
      for (const r of KELO_ROADS) if (!r.elevated) roadUnderRoad(U, r);
      return U;
    }
// Anything else laid flat on the ground (his own roads, a footpath, a bay's paint): the drawn ground stays under it too, at every
// level and in tiles drawn later. `geo` its faces, `m4` where it stands (none: already in the world); the same `id` counts once.
const roadUnderIds = new Set();
function groundStaysUnder(id, geo, m4 = null) {
      if (!geo || !geo.attributes || !geo.attributes.position || roadUnderIds.has(id)) return false;
      roadUnderIds.add(id);
      const U = roadUnderPoints(), p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
      for (let i = 0; i < n; i += 3) {
        V.forEach((v, k) => { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k); if (m4) v.applyMatrix4(m4); });
        const [a, b, c] = V; if ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) < 1e-6) continue;
        const k = Math.min(12, Math.ceil(Math.max(Math.hypot(a.x - b.x, a.z - b.z), Math.hypot(b.x - c.x, b.z - c.z), Math.hypot(c.x - a.x, c.z - a.z)) / 0.5));
        for (let s = 0; s <= k; s++) for (let t = 0; t <= k - s; t++) {
          const u = s / k, v = t / k, w = 1 - u - v, x = a.x * u + b.x * v + c.x * w, z = a.z * u + b.z * v + c.z * w, g = getAnalyticalGroundHeight(x, z);
          roadUnderPut(U, x, z, g, a.y * u + b.y * v + c.y * w - g);
          if (x < box.minX) box.minX = x; if (x > box.maxX) box.maxX = x; if (z < box.minZ) box.minZ = z; if (z > box.maxZ) box.maxZ = z;
        }
      }
      if (box.maxX >= box.minX) roadsCutDrawn(box);
      return true;
    }
// Cut the ground meshes already drawn in this box (their edges' skirts follow)
function roadsCutDrawn(box) {
      const done = (g, W, H, G = null) => {
        const pos = g.attributes.position; if (!roadsCutGround(pos.array, W, H, box)) return;
        if (G) G.border.forEach((k, j) => pos.setY(G.n + j, pos.getY(k) - G.drop));
        pos.needsUpdate = true; g.computeVertexNormals();
      };
      if (typeof terrainGroundMesh !== 'undefined' && terrainGroundMesh) { const g = terrainGroundMesh.geometry; done(g, g.parameters.widthSegments + 1, g.parameters.heightSegments + 1); }
      if (typeof siteValleyMeshes === 'function') siteValleyMeshes().forEach(m => { const G = m.geometry.userData.siteGrid; if (G) done(m.geometry, G.W, G.H, G); });
      if (typeof northPatchMesh !== 'undefined') for (const m of [northPatchMesh, shorePatchMesh]) if (m) { const g = m.geometry, p = g.attributes.position; let W = 1; while (W < p.count && p.getZ(W) === p.getZ(0)) W++; done(g, W, p.count / W); }
      if (typeof siteValleyJob !== 'undefined' && siteValleyJob) siteValleyJob.redo = true;   // (a tile being made: once more)
    }
// The ground itself moved in this box (a dig, a fill, the Workshop's pad, the railway's cut): the roads there lie on it again,
// at once with the corners they have, and a moment later laid anew over some frames, with rows as close as the new ground needs
let roadRelay = null;
function roadsGroundMoved(box) { const steps = roadsGroundMovedSteps(box); let r; do r = steps.next(); while (!r.done); return r.value ? r.value() : false; }
// (in small steps, js/quarry.js siteRefreshValleySteps: gives back what lays the drawn roads on it, or null)
function* roadsGroundMovedSteps(box) {
      if (!roadUnder) return null;
      const U = roadUnder, inBox = (x, z) => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ;
      const c0 = Math.floor(box.minX / ROAD_UNDER_CELL), c1 = Math.floor(box.maxX / ROAD_UNDER_CELL), r0 = Math.floor(box.minZ / ROAD_UNDER_CELL), r1 = Math.floor(box.maxZ / ROAD_UNDER_CELL), roads = new Set();
      let n = 0;
      for (let q = c0; q <= c1; q++) for (let r = r0; r <= r1; r++) for (const i of [...(U.cells.get(q * 10007 + r) || [])]) {
        if (U.y[i] > 1e8 || !inBox(U.x[i], U.z[i]) || roads.has(U.own[i])) continue;
        const y = getAnalyticalGroundHeight(U.x[i], U.z[i]) + U.lift[i];
        // (a road's points lie on its own faces, up to 1 cm off the bare ground between its corners)
        if (Math.abs(y - U.y[i]) > (U.own[i] ? 0.03 : 1e-3)) { if (U.own[i]) roads.add(U.own[i]); else U.y[i] = y; }
        if (++n % 64 === 0) yield;
      }
      if (!roads.size) return null;
      for (const r of roads) {
        for (let i = 0; i < U.y.length; i++) if (U.own[i] === r) U.y[i] = 1e9;   // (no longer asked)
        roadUnderRoad(U, r);
        yield;
      }
      // (the drawn roads: their new heights are worked out here, and put in when the ground is)
      const mesh = roadSurfaceMesh, G = mesh && mesh.geometry, L = G && G.userData.roadLift, ys = [];
      if (L) { const a = G.attributes.position.array; for (let i = 0; i < L.length; i++) if (inBox(a[i * 3], a[i * 3 + 2])) { ys.push(i, getAnalyticalGroundHeight(a[i * 3], a[i * 3 + 2]) + L[i]); if (ys.length % 128 === 0) yield; } }
      return () => {
        if (!L) return true;
        const now = roadSurfaceMesh && roadSurfaceMesh.geometry;
        if (now !== G) return true;   // (laid anew meanwhile, on the ground as it is)
        const p = G.attributes.position; for (let i = 0; i < ys.length; i += 2) p.array[ys[i] * 3 + 1] = ys[i + 1];
        p.needsUpdate = true;
        roadsRelayLater();
        return true;
      };
    }
function roadsRelayLater() {
      if (roadRelay) clearTimeout(roadRelay.timer);
      const job = roadRelay = { steps: null, timer: null }, next = () => { if (roadRelay !== job) return; if (!job.steps) job.steps = roadsRelaySteps(); let done = true; try { done = job.steps.next().done; } catch (e) { console.warn('roads', e); } if (done) roadRelay = null; else job.timer = setTimeout(next, 16); };
      job.timer = setTimeout(next, 700);
    }
function* roadsRelaySteps() { const old = roadSurfaceMesh; yield* roadSurfaceSteps(); if (old && old !== roadSurfaceMesh) { scene.remove(old); old.geometry.dispose(); } }
// Keep a drawn ground grid under the roads: `a` its xyz array, rows of W corners (its x lines) by H (its z lines), each cell split
// along its (q, r+1)-(q+1, r) diagonal as every ground mesh here is; `box` only there. Gives back how many corners it lowered.
function roadsCutGround(a, W, H, box = null) { const steps = roadsCutSteps(a, W, H, box); let r; do r = steps.next(); while (!r.done); return r.value; }
// (in small steps, for a tile made over frames: js/scene.js siteValleyTileSteps)
// (U: what the ground stays under, the home roads if not said: js/lamap.js gives LA's hill street)
function* roadsCutSteps(a, W, H, box = null, U = roadUnderPoints()) {
      const xs = new Float64Array(W), zs = new Float64Array(H);
      for (let q = 0; q < W; q++) xs[q] = a[q * 3];
      for (let r = 0; r < H; r++) zs[r] = a[r * W * 3 + 2];
      const x0 = Math.max(xs[0], box ? box.minX : -Infinity), x1 = Math.min(xs[W - 1], box ? box.maxX : Infinity), z0 = Math.max(zs[0], box ? box.minZ : -Infinity), z1 = Math.min(zs[H - 1], box ? box.maxZ : Infinity);
      if (!(x1 >= x0 && z1 >= z0)) return 0;
      const find = (l, v) => { let lo = 0, hi = l.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (l[m] <= v) lo = m; else hi = m - 1; } return lo; };
      const under = ROAD_SURFACE.under; let N = 0, most = 0, lq = 0, lr = 0;
      for (let cq = Math.floor(x0 / ROAD_UNDER_CELL); cq <= Math.floor(x1 / ROAD_UNDER_CELL); cq++) for (let cr = Math.floor(z0 / ROAD_UNDER_CELL); cr <= Math.floor(z1 / ROAD_UNDER_CELL); cr++) { const l = U.cells.get(cq * 10007 + cr); if (l) most += l.length; }
      if (!most) return 0;
      let at = new Uint32Array(most * 3), by = new Float64Array(most * 4);
      for (let cq = Math.floor(x0 / ROAD_UNDER_CELL); cq <= Math.floor(x1 / ROAD_UNDER_CELL); cq++) for (let cr = Math.floor(z0 / ROAD_UNDER_CELL); cr <= Math.floor(z1 / ROAD_UNDER_CELL); cr++) { const l = U.cells.get(cq * 10007 + cr); if (!l) continue; yield; for (const i of l) {
        // (a point just past the mesh's edge counts at the edge: the road goes on over it)
        if (U.y[i] > 1e8) continue;
        const x = Math.max(x0, Math.min(x1, U.x[i])), z = Math.max(z0, Math.min(z1, U.z[i])); if (Math.abs(x - U.x[i]) + Math.abs(z - U.z[i]) > 0.6) continue;
        if (!(xs[lq] <= x && (x < xs[lq + 1] || lq === W - 2))) lq = find(xs, x);
        if (!(zs[lr] <= z && (z < zs[lr + 1] || lr === H - 2))) lr = find(zs, z);
        const q = lq, r = lr, u = (x - xs[q]) / (xs[q + 1] - xs[q]), v = (z - zs[r]) / (zs[r + 1] - zs[r]), k = r * W + q;
        if (N === most) { most *= 2; const A = new Uint32Array(most * 3), B = new Float64Array(most * 4); A.set(at); B.set(by); at = A; by = B; }   // (a point put in between two steps)
        const a3 = N * 3, b4 = N++ * 4; by[b4 + 3] = U.y[i] - under;
        if (u + v <= 1) { at[a3] = k; at[a3 + 1] = k + 1; at[a3 + 2] = k + W; by[b4] = 1 - u - v; by[b4 + 1] = u; by[b4 + 2] = v; } else { at[a3] = k + W + 1; at[a3 + 1] = k + W; at[a3 + 2] = k + 1; by[b4] = u + v - 1; by[b4 + 1] = 1 - u; by[b4 + 2] = 1 - v; }
      } }
      const low = new Set();
      // (a point whose three corners have not moved since it was last looked at is as right as it was: from the second sweep on nearly all)
      const moved = new Int8Array(W * H).fill(-1);
      for (let sweep = 0; sweep < 40; sweep++) {
        let worst = 0;
        for (let i = 0; i < N; i++) {
          const k = i * 3;
          if (sweep && moved[at[k]] < sweep - 1 && moved[at[k + 1]] < sweep - 1 && moved[at[k + 2]] < sweep - 1) continue;
          const w = i * 4, A = at[k] * 3 + 1, B = at[k + 1] * 3 + 1, C = at[k + 2] * 3 + 1, wa = by[w], wb = by[w + 1], wc = by[w + 2], over = a[A] * wa + a[B] * wb + a[C] * wc - by[w + 3];
          if (over <= 5e-4) continue;
          if (over > worst) worst = over;
          const f = over / (wa * wa + wb * wb + wc * wc);
          a[A] -= wa * f; a[B] -= wb * f; a[C] -= wc * f; moved[at[k]] = moved[at[k + 1]] = moved[at[k + 2]] = sweep; low.add(at[k]); low.add(at[k + 1]); low.add(at[k + 2]);
        }
        if (worst <= 1e-3) break;
        if (sweep % 4 === 3) yield;
      }
      return low.size;
    }
// The LA expansion came or went (js/railway.js railSync): its roads come or go with it
let roadSurfaceLa = null;
// overFrames: gives back the steps to take, one a frame; the old surfaces stay until the new ones are whole
function refreshRoadSurfaces3D(overFrames = false) {
      const on = typeof laExpansionOn === 'function' && laExpansionOn();
      if (!roadSurfaceMesh || roadSurfaceLa === on) return null;
      if (roadRelay) { clearTimeout(roadRelay.timer); roadRelay = null; }
      const steps = roadsRelaySteps();
      if (overFrames) return steps;
      while (!steps.next().done);
      return null;
    }

// The top of the drawn road and path surfaces at (x, z) (asphalt, paint, curbs, gravel, pavers: they are
// laid 2-21 cm over the ground), or null where none is drawn. Read from the mesh's own triangles,
// bucketed on a 2-unit grid once, so feet stand on exactly what is seen (Blender rule 3) for a few
// array reads a call. Faces not seen from above (the curbs' fronts, any turned down) are not stood on.
const ROAD_TOP_CELL = 2;
let roadTopIndex = null;
function roadSurfaceTopAt(x, z) {
      const mesh = roadSurfaceMesh;
      if (!mesh || !mesh.geometry || !mesh.geometry.attributes || !mesh.geometry.index) return null;
      const geo = mesh.geometry;
      if (!roadTopIndex || roadTopIndex.geo !== geo) {
        const p = geo.attributes.position.array, ix = geo.index.array, cells = new Map(), tris = [];
        for (let i = 0; i < ix.length; i += 3) {
          const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
          const ax = p[a], az = p[a + 2], bx = p[b], bz = p[b + 2], cx = p[c], cz = p[c + 2];
          // (only faces drawn upward: the material is one-sided, so a face turned down is not seen from
          // above, and a vertical one is a curb's front)
          const up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
          if (up < 1e-6) continue;
          const t = tris.length;
          tris.push(a, b, c);
          const c0 = Math.floor(Math.min(ax, bx, cx) / ROAD_TOP_CELL), c1 = Math.floor(Math.max(ax, bx, cx) / ROAD_TOP_CELL);
          const r0 = Math.floor(Math.min(az, bz, cz) / ROAD_TOP_CELL), r1 = Math.floor(Math.max(az, bz, cz) / ROAD_TOP_CELL);
          for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
            const k = q * 100003 + r;
            let l = cells.get(k);
            if (!l) cells.set(k, l = []);
            l.push(t);
          }
        }
        roadTopIndex = { geo, cells, tris, p };
      }
      const I = roadTopIndex, l = I.cells.get(Math.floor(x / ROAD_TOP_CELL) * 100003 + Math.floor(z / ROAD_TOP_CELL));
      if (!l) return null;
      const p = I.p, my = mesh.position ? mesh.position.y : 0;
      let top = null;
      for (const t of l) {
        const a = I.tris[t], b = I.tris[t + 1], c = I.tris[t + 2];
        const ax = p[a], az = p[a + 2], bx = p[b], bz = p[b + 2], cx = p[c], cz = p[c + 2];
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
        if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
        const y = u * p[a + 1] + v * p[b + 1] + w * p[c + 1] + my;
        if (top === null || y > top) top = y;
      }
      return top;
    }

// --- Valley street lights (instanced poles/bulbs, pools, cones, pooled PointLights) ------------------
// (Not the Shore Promenade: its landward edge is the shop fronts, whose awnings and canopies reach over
// it, so a street lamp there stood inside the Bean & Byte, NetNode and Post Office fronts. Its lamps are
// the town's acorn lampposts (js/scene.js), which take a pooled light from here: valleyTownLamps.)
const VALLEY_LIGHT_ROADS = new Set(['main_street', 'workshop_road', 'yard_street', 'pass_road']);
let valleyStreetLights = null;
// Lamps drawn elsewhere that share the pooled lights: { lx, lgy, lz, h, cfg } (light at lgy + h)
const valleyTownLamps = [];
// Where the vehicles drive out of the yard onto Workshop Road and Main Street (js/vehicles.js VEHICLE_YARD), a long truck's turn on from its edge
function lampInYardMouth(x, z) {
      const y = typeof VEHICLE_YARD !== 'undefined' ? VEHICLE_YARD : null;
      return Boolean(y) && x > y.minX - 1 && x < y.south.maxX + 14 && z > y.minZ && z < y.maxZ + 1;
    }
function valleyStreetLightsAddLamps(list) {
      (list || []).forEach(l => valleyTownLamps.push(l));
    }

function valleyMergeGeos(geos) {
      const parts = geos.map(g => (g.index ? g.toNonIndexed() : g));
      parts.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); });
      const out = new THREE.BufferGeometry();
      ['position', 'normal'].forEach(n => {
        const len = parts.reduce((s, g) => s + g.attributes[n].array.length, 0);
        const arr = new Float32Array(len);
        let o = 0;
        parts.forEach(g => { arr.set(g.attributes[n].array, o); o += g.attributes[n].array.length; });
        out.setAttribute(n, new THREE.BufferAttribute(arr, parts[0].attributes[n].itemSize));
      });
      parts.forEach(g => g.dispose());
      return out;
    }

function buildValleyStreetLights3D() {
      if (valleyStreetLights || typeof THREE === 'undefined' || typeof scene === 'undefined') return valleyStreetLights;
      const ground = (x, z) => (typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : getAnalyticalGroundHeight(x, z));
      const spots = [];
      const spacingFor = id => (id === 'main_street' || id === 'shore_promenade' ? 14 : id === 'workshop_road' ? 20 : 22);

      KELO_ROADS.forEach(r => {
        if (!VALLEY_LIGHT_ROADS.has(r.id)) return;
        const step = spacingFor(r.id);
        if (r.area) return;   // (its lamps are the road's it opens off)
        const smp = roadSamples(r, 2.0);
        if (!smp.length) return;
        const totalS = smp[smp.length - 1].s;
        let nextS = step * 0.4;
        let sideFlip = 0;
        for (let i = 0; i < smp.length; i++) {
          const p = smp[i];
          if (p.s < nextS || p.s > totalS - 2.5) continue;
          nextS = p.s + step;
          // Keep shore_promenade lamps on the landward (north) side away from the lake
          let sd = r.id === 'shore_promenade' ? -1 : (sideFlip++ % 2 === 0 ? -1 : 1);
          const off = r.w / 2 + 0.75;
          // (never where the vehicles come out of their yard: the lamp at (38.8, 1.7) stood 7 u before the dump truck's nose. It
          // stands across the road there)
          if (lampInYardMouth(p.x + p.nx * sd * off, p.z + p.nz * sd * off)) sd = -sd;
          const x = p.x + p.nx * sd * off, z = p.z + p.nz * sd * off;
          if (lampInYardMouth(x, z)) continue;
          if (typeof SITE !== 'undefined' && SITE.lake && z > SITE.lake.shoreZ - 0.5) continue;
          if (KELO_ROADS.some(o => o !== r && !o.area && roadCentreDistance(o, x, z) < o.w / 2 + 1.1)) continue;
          if (spots.some(sp => Math.hypot(sp.x - x, sp.z - z) < 9.5)) continue;
          // Inward direction toward road centre
          const dx = -p.nx * sd, dz = -p.nz * sd;
          const yaw = Math.atan2(-dz, dx);
          const gy = ground(x, z);
          const lx = x + dx * 1.08, lz = z + dz * 1.08;
          const lgy = ground(lx, lz);
          spots.push({ x, y: gy, z, yaw, lx, lgy, lz });
        }
      });

      if (!spots.length) return null;

      const group = new THREE.Group();
      group.name = 'valleyStreetLights';

      // Pole + collar + arm + hood merged into 1 instanced draw call
      const poleGeo = valleyMergeGeos([
        new THREE.CylinderGeometry(0.11, 0.14, 0.26, 8).translate(0, 0.13, 0),
        new THREE.CylinderGeometry(0.055, 0.08, 4.4, 8).translate(0, 2.2, 0),
        new THREE.BoxGeometry(1.15, 0.06, 0.06).translate(0.55, 4.35, 0),
        new THREE.BoxGeometry(0.46, 0.08, 0.24).translate(1.08, 4.34, 0)
      ]);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.48, metalness: 0.72 });
      const poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, spots.length);
      poleMesh.castShadow = true;
      poleMesh.receiveShadow = true;

      const bulbGeo = new THREE.BoxGeometry(0.36, 0.05, 0.18).translate(1.08, 4.28, 0);
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe8b8, emissive: 0xffc978, emissiveIntensity: 0, roughness: 0.3 });
      const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, spots.length);
      bulbMesh.userData.noShadow = true;

      // Ground light-pool decals
      const poolCv = document.createElement('canvas');
      poolCv.width = poolCv.height = 64;
      const pCtx = poolCv.getContext('2d');
      const pGrad = pCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      pGrad.addColorStop(0, 'rgba(255,205,125,1)');
      pGrad.addColorStop(0.35, 'rgba(255,188,105,0.48)');
      pGrad.addColorStop(0.75, 'rgba(255,175,90,0.1)');
      pGrad.addColorStop(1, 'rgba(255,165,80,0)');
      pCtx.fillStyle = pGrad;
      pCtx.fillRect(0, 0, 64, 64);
      const poolGeo = new THREE.PlaneGeometry(5.8, 5.8).rotateX(-Math.PI / 2);
      const poolMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(poolCv),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3
      });
      const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, spots.length);
      poolMesh.userData.noShadow = true;
      poolMesh.castShadow = poolMesh.receiveShadow = false;
      poolMesh.visible = false;

      // Subtle volumetric light cones
      const coneCv = document.createElement('canvas');
      coneCv.width = 16; coneCv.height = 64;
      const cCtx = coneCv.getContext('2d');
      const cGrad = cCtx.createLinearGradient(0, 0, 0, 64);
      cGrad.addColorStop(0, 'rgba(255,216,150,0.85)');
      cGrad.addColorStop(0.45, 'rgba(255,198,120,0.28)');
      cGrad.addColorStop(1, 'rgba(255,180,100,0)');
      cCtx.fillStyle = cGrad;
      cCtx.fillRect(0, 0, 16, 64);
      const coneGeo = new THREE.CylinderGeometry(0.16, 2.0, 4.15, 12, 1, true).translate(1.08, 2.18, 0);
      const coneMat = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(coneCv),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false
      });
      const coneMesh = new THREE.InstancedMesh(coneGeo, coneMat, spots.length);
      coneMesh.userData.noShadow = true;
      coneMesh.castShadow = coneMesh.receiveShadow = false;
      coneMesh.visible = false;

      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((sp, i) => {
        q.setFromAxisAngle(up, sp.yaw);
        m4.compose(v.set(sp.x, sp.y, sp.z), q, s);
        poleMesh.setMatrixAt(i, m4);
        bulbMesh.setMatrixAt(i, m4);
        coneMesh.setMatrixAt(i, m4);
        m4.compose(v.set(sp.lx, sp.lgy + 0.085, sp.lz), q, s);
        poolMesh.setMatrixAt(i, m4);
      });
      group.add(poleMesh, bulbMesh, poolMesh, coneMesh);

      // Pooled THREE.PointLights for the camera-nearest lamps
      const lampCfg = (typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps && KELO_LIGHTING.lamps.streetLamp)
        ? KELO_LIGHTING.lamps.streetLamp
        : { intensity: 5, distance: 6, decay: 1 };
      const poolLights = [];
      for (let i = 0; i < 6; i++) {
        const pl = new THREE.PointLight(0xffcf88, 0, lampCfg.distance, lampCfg.decay);
        pl.visible = false;
        group.add(pl);
        poolLights.push(pl);
      }

      scene.add(group);
      const ranked = spots.map((_, i) => ({ i, d2: 0 }));
      valleyStreetLights = { group, spots, ranked, bulbMat, poolMat, poolMesh, coneMat, coneMesh, poolLights, lampCfg };
      return valleyStreetLights;
    }

function updateValleyStreetLights() {
      if (!valleyStreetLights) return;
      const L = valleyStreetLights;
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      const glow = Math.max(0, Math.min(1, (dark - 0.15) / 0.55));

      L.bulbMat.emissiveIntensity = glow * 2.6;
      L.poolMat.opacity = glow * 0.28;
      L.poolMesh.visible = glow > 0.01;
      L.coneMat.opacity = glow * 0.09;
      L.coneMesh.visible = glow > 0.01;

      if (glow <= 0.01 || typeof camera === 'undefined' || !camera) {
        for (let i = 0; i < L.poolLights.length; i++) {
          L.poolLights[i].intensity = 0;
          L.poolLights[i].visible = false;
        }
        return;
      }

      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
      // The street lamps and the town's lampposts (valleyTownLamps) share the pool
      const nAll = L.spots.length + valleyTownLamps.length;
      const ranked = L.ranked;
      while (ranked.length < nAll) ranked.push({ i: 0, d2: 0 });
      ranked.length = nAll;
      for (let i = 0; i < nAll; i++) {
        const sp = i < L.spots.length ? L.spots[i] : valleyTownLamps[i - L.spots.length];
        const dx = sp.lx - cx, dy = (sp.lgy + (sp.h || 3.6)) - cy, dz = sp.lz - cz;
        ranked[i].i = i;
        ranked[i].d2 = dx * dx + dy * dy + dz * dz;
      }
      ranked.sort((a, b) => a.d2 - b.d2);

      for (let i = 0; i < L.poolLights.length; i++) {
        const pl = L.poolLights[i];
        if (i >= ranked.length) { pl.intensity = 0; continue; }
        const r = ranked[i];
        const fade = Math.max(0, 1 - Math.max(0, Math.sqrt(r.d2) - 55) / 30);
        const sp = r.i < L.spots.length ? L.spots[r.i] : valleyTownLamps[r.i - L.spots.length];
        const cfg = sp.cfg || L.lampCfg;
        pl.position.set(sp.lx, sp.lgy + (sp.h || 3.6), sp.lz);
        pl.distance = cfg.distance;
        // Stays visible at intensity 0 when far: flipping .visible changes the scene's light count, and
        // every lit material recompiles its shader (a hitch each time a lamp crossed the fade threshold).
        // They are hidden only in daylight, above, which changes the count once at dusk and dawn.
        pl.intensity = cfg.intensity * glow * fade;
        pl.visible = true;
      }
    }

