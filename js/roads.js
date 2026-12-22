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
  { id: 'north_apron', name: 'North Apron', kind: 'paved', w: 10.4, through: true, pts: [[50, -150], [84, -150]] },
  // Heavy machines (js/machinepark.js, js/driving.js): a lane from the Machine Park's west bays along the
  // south edge of the runway field's keep-off to the North Apron, and gravel turning pads where a
  // real-size machine had no room to turn: Yard Street's west end and two beside the Pass Road
  { id: 'park_lane', name: 'Park Lane', kind: 'gravel', w: 5.6, through: true, pts: [[10, -151], [16, -146.5], [46, -146.5], [51, -149.5]] },
  { id: 'yard_street_pad', name: 'Yard Street turning pad', kind: 'gravel', w: 10, through: true, pts: [[12, -106], [22, -106]] },
  // (2026-12-15: both pads moved to the roads' east side, the same size: on the west the north one ran 2 units
  // into the Workshop's north building and the south one lay inside the Workshop, over its wing wall and the
  // forklift rack)
  { id: 'pass_pad_north', name: 'Pass Road turning pad', kind: 'gravel', w: 9, through: true, pts: [[68, -58], [75, -58]] },
  { id: 'pass_pad_south', name: 'Pass foot turning pad', kind: 'gravel', w: 7, through: true, pts: [[68.5, -19], [75, -19]] },
  // Map 2026: the valley's roads to the new sites (js/sitedata.js SITE.roads)
  ...SITE.roads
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
      let best = Infinity;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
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
function keloRoadColour(c, x, z) {
      const r = keloRoadAt(x, z, 0.5);
      if (!r || r.elevated) return false;   // (the bridge and its ramps are drawn by js/railbridge.js)
      const edge = Math.min(1, Math.max(0, (r.w / 2 + 0.5 - roadCentreDistance(r, x, z)) / 0.9));
      if (edge <= 0) return false;
      const keep = c.clone();
      c.setHex(ROAD_COLOURS[r.kind] || ROAD_COLOURS.gravel);
      if (edge < 1) c.lerp(keep, 1 - edge);
      return true;
    }

// --- Paved road surfaces ----------------------------------------------------------------------------
// One mesh for every paved road (one draw call): gravel shoulders, the asphalt mat, white edge lines
// and a dashed yellow centre line, laid a few centimetres over the ground (getAnalyticalGroundHeight)
// along the centre line. Lines stop where another paved road crosses, so junctions read as junctions.
const ROAD_SURFACE = { shoulder: 0.8, step: 1.0, lift: { shoulder: 0.035, mat: 0.06, line: 0.08 }, edgeIn: 0.3, edgeW: 0.14, dash: [3, 3], centreW: 0.14 };
let roadSurfaceMesh = null;
function roadSamples(r, step) {
      const out = [];
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / step));
        for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n, s: (out.length ? out[out.length - 1].s : 0) + (out.length ? len / n : 0) });
      }
      // the sideways direction at each sample (averaged over its neighbours, so corners don't tear)
      out.forEach((p, i) => {
        const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        p.nx = -(b.z - a.z) / l; p.nz = (b.x - a.x) / l;
      });
      return out;
    }
let roadTexCache = null;
function roadAsphaltTextures() {
      if (roadTexCache) return roadTexCache;
      const size = 256;
      let seed = 1337;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')]; };
      const [colC, colG] = mk();
      const [bmpC, bmpG] = mk();
      const [rghC, rghG] = mk();

      // Near-white base so vertex colours keep their hue while aggregate grain reads clearly
      colG.fillStyle = 'rgb(228,228,230)';
      colG.fillRect(0, 0, size, size);
      bmpG.fillStyle = 'rgb(128,128,128)';
      bmpG.fillRect(0, 0, size, size);
      rghG.fillStyle = 'rgb(232,232,232)';
      rghG.fillRect(0, 0, size, size);

      // Soft wrapped blotches for subtle asphalt variation
      for (let i = 0; i < 28; i++) {
        const x = rnd() * size, y = rnd() * size, r = 8 + rnd() * 20;
        const v = 205 + Math.floor(rnd() * 40), bv = 112 + Math.floor(rnd() * 32), rv = 212 + Math.floor(rnd() * 36);
        [-size, 0, size].forEach(ox => [-size, 0, size].forEach(oy => {
          const g = colG.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          g.addColorStop(0, `rgba(${v},${v},${v},0.32)`);
          g.addColorStop(1, `rgba(${v},${v},${v},0)`);
          colG.fillStyle = g;
          colG.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);

          const bg = bmpG.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.35)`);
          bg.addColorStop(1, `rgba(${bv},${bv},${bv},0)`);
          bmpG.fillStyle = bg;
          bmpG.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);

          const rg = rghG.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
          rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.3)`);
          rg.addColorStop(1, `rgba(${rv},${rv},${rv},0)`);
          rghG.fillStyle = rg;
          rghG.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
        }));
      }

      // Fine mineral aggregate grit
      for (let i = 0; i < 2200; i++) {
        const x = rnd() * size, y = rnd() * size, s = 0.7 + rnd() * 1.5;
        const v = 165 + Math.floor(rnd() * 90);
        colG.fillStyle = `rgb(${v},${v},${v})`;
        colG.fillRect(x, y, s, s);
        const bv = 70 + Math.floor(rnd() * 140);
        bmpG.fillStyle = `rgb(${bv},${bv},${bv})`;
        bmpG.fillRect(x, y, s, s);
        const rv = 195 + Math.floor(rnd() * 55);
        rghG.fillStyle = `rgb(${rv},${rv},${rv})`;
        rghG.fillRect(x, y, s, s);
      }

      const setup = (c, isColor) => {
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        if (!isColor) t.colorSpace = THREE.NoColorSpace;
        return t;
      };
      roadTexCache = { map: setup(colC, true), bumpMap: setup(bmpC, false), roughnessMap: setup(rghC, false) };
      return roadTexCache;
    }

const CURB_ROADS = new Set(['west_road', 'east_road', 'pass_road', 'yard_street', 'hangar_lane', 'north_apron']);
function buildRoadSurfaces3D() {
      if (roadSurfaceMesh || typeof THREE === 'undefined' || typeof scene === 'undefined') return roadSurfaceMesh;
      const S = ROAD_SURFACE, pos = [], col = [], uv = [], idx = [], c = new THREE.Color();
      const paved = KELO_ROADS.filter(r => r.kind === 'paved' && !r.elevated && keloRoadActive(r));
      const ground = (x, z) => getAnalyticalGroundHeight(x, z);
      const pushV = (x, y, z, hex, vCoord) => {
        c.setHex(hex);
        pos.push(x, y, z);
        col.push(c.r, c.g, c.b);
        uv.push(x * 0.35, vCoord !== undefined ? vCoord : z * 0.35);
      };
      // A strip between two offsets from the centre line (a, b), for samples where keep(p) is true
      const strip = (r, smp, a, b, lift, hex, keep) => {
        let prev = -1;
        smp.forEach((p, i) => {
          if (keep && !keep(p, i)) { prev = -1; return; }
          const base = pos.length / 3;
          [a, b].forEach(o => {
            const x = p.x + p.nx * o, z = p.z + p.nz * o;
            pushV(x, ground(x, z) + lift, z, hex);
          });
          if (prev >= 0) idx.push(prev, prev + 1, base, prev + 1, base + 1, base);
          prev = base;
        });
      };
      const addQuad = (x0, z0, x1, z1, x2, z2, x3, z3, lift, hex) => {
        const base = pos.length / 3;
        pushV(x0, ground(x0, z0) + lift, z0, hex);
        pushV(x1, ground(x1, z1) + lift, z1, hex);
        pushV(x2, ground(x2, z2) + lift, z2, hex);
        pushV(x3, ground(x3, z3) + lift, z3, hex);
        // Ensure upward (+Y) face winding regardless of approach direction
        const ny = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0);
        if (ny >= 0) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      };
      const inOther = (r, x, z, pad = 0) => paved.some(o => o !== r && roadWithin(o, x, z, o.w / 2 + pad));
      const junctionRoads = KELO_ROADS.filter(o => (o.kind === 'paved' && !o.elevated && keloRoadActive(o)) || o.id === 'main_street' || o.id === 'workshop_road');
      const inAnyJunction = (r, x, z, pad = 0) => junctionRoads.some(o => o !== r && roadWithin(o, x, z, o.w / 2 + pad));

      paved.forEach((r, ri) => {
        const smp = roadSamples(r, S.step), h = r.w / 2, mat = S.lift.mat + ri * 0.004;
        const lineLift = Math.max(S.lift.line, mat + 0.008);
        strip(r, smp, -h - S.shoulder, h + S.shoulder, S.lift.shoulder, 0x9a8f7c);
        strip(r, smp, -h, h, mat, 0x3b3c3f);
        const clear = p => !inOther(r, p.x, p.z, 0.4);

        // Subtle tyre wear bands in both lanes
        [-h * 0.5, h * 0.5].forEach(lc => {
          [-0.44, 0.44].forEach(tw => {
            strip(r, smp, lc + tw - 0.22, lc + tw + 0.22, mat + 0.002, 0x303135, clear);
          });
        });

        // White edge lines & dashed yellow centre line
        [-1, 1].forEach(sd => strip(r, smp, Math.min(sd * (h - S.edgeIn), sd * (h - S.edgeIn - S.edgeW)), Math.max(sd * (h - S.edgeIn), sd * (h - S.edgeIn - S.edgeW)), lineLift, 0xe8e6df, (p) => clear({ x: p.x + p.nx * sd * h, z: p.z + p.nz * sd * h }) && clear(p)));
        strip(r, smp, -S.centreW / 2, S.centreW / 2, lineLift, 0xe0b532, (p, i) => clear(p) && (p.s % (S.dash[0] + S.dash[1])) < S.dash[0]);

        // Raised concrete curbs on town & yard paved streets: a real 0.15 m kerb (ROAD_CURB_H 0.24 units)
        if (CURB_ROADS.has(r.id)) {
          const curbClear = p => !inAnyJunction(r, p.x, p.z, 0.6);
          [-1, 1].forEach(sd => {
            const inner = sd * (h + 0.02), outer = sd * (h + 0.24);
            const a = Math.min(inner, outer), b = Math.max(inner, outer);
            const curbSideClear = p => curbClear({ x: p.x + p.nx * sd * h, z: p.z + p.nz * sd * h }) && curbClear(p);
            strip(r, smp, a, b, mat + ROAD_CURB_H, 0xa29d94, curbSideClear);
            // Vertical curb face facing the road
            let prev = -1;
            smp.forEach(p => {
              if (!curbSideClear(p)) { prev = -1; return; }
              const base = pos.length / 3;
              const x = p.x + p.nx * inner, z = p.z + p.nz * inner, y = ground(x, z) + mat;
              pushV(x, y, z, 0x7d7971, y * 0.35);
              pushV(x, y + ROAD_CURB_H, z, 0x9b968d, (y + ROAD_CURB_H) * 0.35);
              if (prev >= 0) {
                if (sd > 0) idx.push(prev, base, base + 1, prev, base + 1, prev + 1);
                else idx.push(prev, prev + 1, base + 1, prev, base + 1, base);
              }
              prev = base;
            });
          });
        }

        // Crosswalks and stop bars at town & yard intersections
        junctionRoads.forEach(o => {
          if (o === r) return;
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
              if (inAnyJunction(r, p.x, p.z, 0.25)) return;
              // Tangent along road away from intersection
              const tx = p.nz * ap.dir, tz = -p.nx * ap.dir;
              const cwLen = 1.35, cwW = 0.36, cwStep = 0.78;
              const cx = p.x + tx * (cwLen * 0.5 + 0.2), cz = p.z + tz * (cwLen * 0.5 + 0.2);
              for (let off = -h + 0.55; off <= h - 0.55; off += cwStep) {
                const bx = cx + p.nx * off, bz = cz + p.nz * off;
                addQuad(
                  bx - p.nx * (cwW * 0.5) - tx * (cwLen * 0.5), bz - p.nz * (cwW * 0.5) - tz * (cwLen * 0.5),
                  bx + p.nx * (cwW * 0.5) - tx * (cwLen * 0.5), bz + p.nz * (cwW * 0.5) - tz * (cwLen * 0.5),
                  bx + p.nx * (cwW * 0.5) + tx * (cwLen * 0.5), bz + p.nz * (cwW * 0.5) + tz * (cwLen * 0.5),
                  bx - p.nx * (cwW * 0.5) + tx * (cwLen * 0.5), bz - p.nz * (cwW * 0.5) + tz * (cwLen * 0.5),
                  lineLift + 0.003, 0xefede6
                );
              }
              // Stop bar just behind the crosswalk
              const sx = p.x + tx * (cwLen + 1.15), sz = p.z + tz * (cwLen + 1.15);
              const sbT = 0.34, sbA = -h + 0.35, sbB = h - 0.35;
              addQuad(
                sx + p.nx * sbA - tx * (sbT * 0.5), sz + p.nz * sbA - tz * (sbT * 0.5),
                sx + p.nx * sbB - tx * (sbT * 0.5), sz + p.nz * sbB - tz * (sbT * 0.5),
                sx + p.nx * sbB + tx * (sbT * 0.5), sz + p.nz * sbB + tz * (sbT * 0.5),
                sx + p.nx * sbA + tx * (sbT * 0.5), sz + p.nz * sbA + tz * (sbT * 0.5),
                lineLift + 0.003, 0xe8e6df
              );
            });
          });
        });
      });

      // Seamless 3D compacted-gravel roads (Main Street, Workshop Road, Haul Road, etc.)
      KELO_ROADS.filter(r => r.kind === 'gravel').forEach((r, gi) => {
        const smp = roadSamples(r, S.step), h = r.w / 2, lift = 0.032 + gi * 0.001;
        strip(r, smp, -h - 0.65, h + 0.65, 0.018, 0x857c6b);
        strip(r, smp, -h, h, lift, 0x9b907e);
        strip(r, smp, -h * 0.45, h * 0.45, lift + 0.003, 0x8e8372);
      });

      // Seamless 3D stone-paver footpaths in town (Shore Promenade, Garden Lane, NetNode Lane)
      KELO_ROADS.filter(r => r.kind === 'path').forEach((r, pi) => {
        const smp = roadSamples(r, 0.75), h = r.w / 2, lift = 0.038 + pi * 0.001;
        strip(r, smp, -h - 0.14, h + 0.14, lift + 0.006, 0x8f8372);
        strip(r, smp, -h, h, lift, 0xb6a792);
      });

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const tex = roadAsphaltTextures();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.028,
        roughnessMap: tex.roughnessMap,
        roughness: 0.95,
        metalness: 0,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      }));
      m.name = 'roadSurfaces';
      m.receiveShadow = true;
      m.userData.castLocked = true;   // (flat on the ground: its shadow would only fall on itself)
      m.matrixAutoUpdate = false;
      scene.add(m);
      roadSurfaceMesh = m;
      roadSurfaceLa = typeof laExpansionOn === 'function' && laExpansionOn();
      return m;
    }
// The LA expansion came or went (js/railway.js railSync): its roads come or go with it
let roadSurfaceLa = null;
function refreshRoadSurfaces3D() {
      const on = typeof laExpansionOn === 'function' && laExpansionOn();
      if (!roadSurfaceMesh || roadSurfaceLa === on) return;
      scene.remove(roadSurfaceMesh);
      roadSurfaceMesh.geometry.dispose();
      roadSurfaceMesh = null;
      buildRoadSurfaces3D();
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
          const sd = r.id === 'shore_promenade' ? -1 : (sideFlip++ % 2 === 0 ? -1 : 1);
          const off = r.w / 2 + 0.75;
          const x = p.x + p.nx * sd * off, z = p.z + p.nz * sd * off;
          if (typeof SITE !== 'undefined' && SITE.lake && z > SITE.lake.shoreZ - 0.5) continue;
          if (KELO_ROADS.some(o => o !== r && roadCentreDistance(o, x, z) < o.w / 2 + 1.1)) continue;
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

