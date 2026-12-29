// Kelo-bot-1 — js/laboulevard.js
// The beach boulevards as sheet L-102 draws them: Beachfront Boulevard and Ocean Avenue divided by planted medians
// with palms. Real sizes at LA_U 1.6 units a metre: a raised median 1.19 m wide (1.9 units) down the centre line, on a
// 15 cm kerb like the sidewalks', grass and low shrubs on it, a palm every 12 m. It stops short of each crossing
// (the crossing's box, its zebras and a metre more), so the corners, the turns and the zebras stay open, and 2 units
// short of a street's end. Traffic keeps to its inner lane (LA_LANE_INNER 2.8 units from the centre line): the
// widest car (the pickup, 2.03 m) passes 0.14 m clear of the kerb.

const LA_MEDIAN = { half: 0.95, palmEvery: 19.2, shrubEvery: 3.2, streets: ['Beachfront Boulevard', 'Ocean Avenue'] };

// The medians' pieces, LA-local: [{ z, x0, x1 }] along each boulevard, between its crossings
function laMedianPlan(W) {
      const out = [], H = LA_ROAD_HALF, gap = H + LA_WALK_W + 1.0;
      const crossings = (W.streets && W.streets.crossings) || [];
      (W.streets ? W.streets.hs : []).forEach(s => {
        if (!LA_MEDIAN.streets.includes(s.name)) return;
        const cuts = crossings.filter(c => Math.abs(c.z - s.z) < 0.8 && c.x > s.a - 1 && c.x < s.b + 1).map(c => c.x).sort((p, q) => p - q);
        let x0 = s.a + 2;
        cuts.forEach(cx => { if (cx - gap - x0 > 4) out.push({ z: s.z, x0, x1: cx - gap }); x0 = Math.max(x0, cx + gap); });
        if (s.b - 2 - x0 > 4) out.push({ z: s.z, x0, x1: s.b - 2 });
      });
      return out;
    }

function* laBuildMedians(W) {
      const plan = laMedianPlan(W);
      if (!plan.length) return;
      const M = laMaterials(), g = new THREE.Group(), C = LA_CURB, w = LA_MEDIAN.half * 2;
      g.name = 'la-medians';
      const grass = new THREE.MeshStandardMaterial({ color: 0x5f8a3c, roughness: 0.95 }), shrub = new THREE.MeshStandardMaterial({ color: 0x3f6b2e, roughness: 0.9 });
      const palms = [];
      for (const p of plan) {
        yield;
        const l = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2;
        laBox(g, l, C, w, laFloor('concrete', { size: null, color: 0xaaa69d }), cx, C / 2, p.z);                          // the kerb
        laBox(g, l - 0.3, 0.04, w - 0.3, grass, cx, C + 0.02, p.z, { shadow: false });
        for (let x = p.x0 + 1.6; x < p.x1 - 1.0; x += LA_MEDIAN.shrubEvery) laBox(g, 0.9, 0.55, 0.9, shrub, x, C + 0.28, p.z);
        const n = Math.max(1, Math.floor(l / LA_MEDIAN.palmEvery));
        for (let i = 0; i < n; i++) palms.push({ x: p.x0 + (i + 0.5) * l / n, z: p.z });
      }
      yield* laMergeStaticSteps(g);
      yield;
      W.group.add(g);
      if (palms.length && typeof laPalms === 'function') laPalms(W, palms);
      W.medians = plan;
    }

// The bike path along the beach promenade (L-102, A-105): a two-way path 3 m wide (4.8 units) down the promenade's
// landward side, red-brown, a dashed yellow line between its two lanes, white edge lines and a bike painted on it
// every 25 m; the rest of the 7 m promenade (3.8 m, on the beach side) is for walking. W.bikePath: its edges and the middle of each lane (laneN: going north, -z).
function laBikePathPlan(pr) {
      const w = 4.8, x1 = pr.x1 - 0.3, x0 = x1 - w;
      return { x0, x1, z0: pr.z0 + 1.0, z1: pr.z1 - 1.0, mid: (x0 + x1) / 2, laneN: x0 + w * 0.75, laneS: x0 + w * 0.25 };   // (riding on the right: north in the east lane)
    }
function* laBuildBikePath(W) {
      const pr = W.promenade;
      if (!pr) return;
      const B = laBikePathPlan(pr), g = new THREE.Group(), y = laGroundLocal(pr.x1, 0) + 0.2, l = B.z1 - B.z0, cz = (B.z0 + B.z1) / 2;
      g.name = 'la-bike-path';
      yield;
      // (red-coloured asphalt, js/surfaces.js: any red plaster became bricks half a metre long in laDressAllSteps)
      const red = typeof surfaceMaterial === 'function' ? surfaceMaterial('asphalt', 0x9b5648) : new THREE.MeshStandardMaterial({ color: 0x9b5648, roughness: 0.94 }), M = laMaterials();
      laBox(g, B.x1 - B.x0, 0.02, l, red, B.mid, y + 0.01, cz, { shadow: false });
      [B.x0 + 0.12, B.x1 - 0.12].forEach(x => laBox(g, 0.12, 0.012, l, M.paint, x, y + 0.026, cz, { shadow: false }));
      for (let z = B.z0 + 1; z < B.z1 - 2; z += 4.8) laBox(g, 0.12, 0.012, 2.4, M.yellow, B.mid, y + 0.026, z + 1.2, { shadow: false });
      yield;
      // the bike symbols, one in each lane facing its way
      const icon = (x, z, dir) => {
        [-0.55, 0.55].forEach(dz => { const r = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.44, 16).rotateX(-Math.PI / 2), M.paint); r.position.set(x, y + 0.03, z + dz * dir); g.add(r); });
        laBox(g, 0.1, 0.012, 1.2, M.paint, x, y + 0.03, z, { shadow: false });
      };
      for (let z = B.z0 + 10; z < B.z1 - 10; z += 40) { icon(B.laneN, z, -1); icon(B.laneS, z + 20, 1); }
      yield* laMergeStaticSteps(g);
      W.group.add(g);
      W.bikePath = B;
    }

// Beach parking at the south end (L-102): south of Ocean Avenue between the promenade and the south beach shops,
// sheet x 360-535, y 1250-1435 (45 x 48 m). Real sizes: stalls 2.7 x 5.5 m (4.32 x 8.8 units) at right angles to two
// 7.3 m (11.7 unit) aisles that run north-south from the entrance on Ocean Avenue, a turning loop across the south
// end, wheel stops, planted edges, lamp posts, a pay station and its sign. Some stalls have cars in them.
function laBeachParkingPlan() {
      const a = laSheet(360, 1250), b = laSheet(535, 1435), stallW = 4.32, stallD = 8.8, aisle = 11.7, edge = 2.4;
      const x0 = a.x + edge, rowsX = [];
      // across: stalls | aisle | stalls stalls | aisle | stalls
      let x = x0;
      rowsX.push({ x0: x, x1: x + stallD, face: 1 }); x += stallD;
      const aisle1 = { x0: x, x1: x + aisle }; x += aisle;
      rowsX.push({ x0: x, x1: x + stallD, face: -1 }); x += stallD;
      rowsX.push({ x0: x, x1: x + stallD, face: 1 }); x += stallD;
      const aisle2 = { x0: x, x1: x + aisle }; x += aisle;
      rowsX.push({ x0: x, x1: x + stallD, face: -1 }); x += stallD;
      const zTop = a.z + 3.0, loop = { z0: b.z - edge - aisle, z1: b.z - edge }, n = Math.floor((loop.z0 - zTop) / stallW);
      const stalls = [];
      rowsX.forEach((r, ri) => { for (let i = 0; i < n; i++) stalls.push({ x: (r.x0 + r.x1) / 2, z: zTop + (i + 0.5) * stallW, face: r.face, x0: r.x0, x1: r.x1, row: ri }); });
      return { a, b, x0, x1: x, zTop, stallW, stallD, aisles: [aisle1, aisle2], loop, stalls, entryX: (aisle1.x0 + aisle1.x1) / 2, exitX: (aisle2.x0 + aisle2.x1) / 2 };
    }
function* laBuildBeachParking(W) {
      const P = laBeachParkingPlan(), M = laMaterials(), g = new THREE.Group(), C = LA_CURB, y = laGroundLocal(P.entryX, P.a.z) + 0.02;
      g.name = 'la-beach-parking';
      const w = P.b.x - P.a.x, d = P.b.z - P.a.z, cx = (P.a.x + P.b.x) / 2, cz = (P.a.z + P.b.z) / 2;
      const shrub = new THREE.MeshStandardMaterial({ color: 0x3f6b2e, roughness: 0.9 });
      laBox(g, w, 0.06, d, M.asphalt, cx, y + 0.03, cz, { shadow: false });
      yield;
      // stall lines, wheel stops
      P.stalls.forEach(s => {
        laBox(g, P.stallD, 0.012, 0.1, M.paint, s.x, y + 0.066, s.z - P.stallW / 2, { shadow: false });
        laBox(g, 0.25, 0.12, 1.6, M.concrete, s.face > 0 ? s.x0 + 0.6 : s.x1 - 0.6, y + 0.12, s.z);
      });
      [...new Set(P.stalls.map(s => s.row))].forEach(ri => { const r = P.stalls.filter(s => s.row === ri), last = r[r.length - 1]; laBox(g, P.stallD, 0.012, 0.1, M.paint, last.x, y + 0.066, last.z + P.stallW / 2, { shadow: false }); });
      yield;
      // the aisles' arrows (in at the west aisle, out at the east one)
      P.aisles.forEach((al, i) => { const ax = (al.x0 + al.x1) / 2; for (let z = P.zTop + 8; z < P.loop.z0 - 4; z += 18) laBox(g, 0.5, 0.012, 2.4, M.paint, ax, y + 0.066, z, { shadow: false }); });
      yield;
      // planted edges east and west, low shrubs; lamp posts along the middle double row; the pay station and its sign
      [P.a.x + 1.0, P.b.x - 1.0].forEach(x => { laBox(g, 2.0, C, d - 2, M.concrete, x, y + C / 2, cz); for (let z = P.a.z + 3; z < P.b.z - 2; z += 3.4) laBox(g, 1.1, 0.6, 1.1, shrub, x, y + C + 0.3, z); });
      const midX = (P.aisles[0].x1 + P.aisles[1].x0) / 2;
      const lamps = [];
      for (let z = P.zTop + 10; z < P.loop.z0; z += 26) lamps.push({ x: midX, z, r: 0 }, { x: midX, z: z + 13, r: Math.PI });
      const ps = { x: P.entryX + 7.0, z: P.zTop - 1.0 };
      laBox(g, 0.6, 1.6, 0.4, M.steel, ps.x, y + 0.8, ps.z); laBox(g, 0.45, 0.35, 0.05, M.glass, ps.x, y + 1.35, ps.z + 0.23, { shadow: false });
      if (typeof laSignPlane === 'function') { const sg = laSignPlane('BEACH PARKING · PAY HERE', 4.0, 0.8, { bg: '#1e3a5f' }); laSignBack(sg, true); sg.position.set(ps.x, y + 4.2, ps.z); g.add(sg); laBox(g, 0.12, 4.2, 0.12, M.steel, ps.x - 2.1, y + 2.1, ps.z); laBox(g, 0.12, 4.2, 0.12, M.steel, ps.x + 2.1, y + 2.1, ps.z); }
      yield;
      // the driveway in from Ocean Avenue, across the sidewalk
      const oa = W.streets && W.streets.hs.find(s => s.name === 'Ocean Avenue');
      if (oa) { const z0 = oa.z + LA_ROAD_HALF, z1 = P.a.z; [P.entryX, P.exitX].forEach(x => laBox(g, 11.7, 0.03, z1 - z0, M.asphalt, x, C + 0.016, (z0 + z1) / 2, { shadow: false })); }
      yield* laMergeStaticSteps(g);
      W.group.add(g);
      yield;
      // cars in about two stalls in five, nose to the wheel stop
      const colors = [0xb91c1c, 0x1d4ed8, 0xf8fafc, 0x111827, 0x6b7280, 0xe5e7eb, 0x0f766e, 0xca8a04];
      for (const [i, s] of P.stalls.entries()) {
        if ((i * 7 + s.row * 3) % 5 > 1) continue;
        yield;
        const car = laCarModel(colors[i % colors.length], { pickup: i % 9 === 0 });
        car.position.set(s.x, y, s.z); car.rotation.y = s.face > 0 ? Math.PI : 0;
        W.group.add(car);
      }
      if (typeof laStreetLamps === 'function') laStreetLamps(W, lamps);
      W.beachParking = P;
    }

LA_BUILDERS.push(function* laBoulevardMedians(W) { yield* laBuildMedians(W); yield; yield* laBuildBikePath(W); yield; yield* laBuildBeachParking(W); });
