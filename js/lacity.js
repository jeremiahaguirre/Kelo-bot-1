// Kelo-bot-1 — js/lacity.js
// LA's streets and blocks, laid out from sheet C-102 (see js/lamap.js for the sheet-to-world rule):
// the boulevards and avenues with sidewalks, crosswalks, palms and street lights; the beach promenade;
// the Hollywood Hills with the sign across the north; a massing for every lot that a detailed builder
// (js/la*.js) hasn't replaced. And the walking network Kelo-1 uses in LA (laNav*): sidewalk corners,
// crosswalks, and the doors of the places he goes, joined into a graph he finds his way on.

const LA_ROAD_HALF = 11.6;     // half a four-lane street: 2 lanes of 3.5 m each way + gutter (7.25 m = 11.6 units)
// the middles of the two lanes each way, from the street's centre line: the inner lane 1.75 m, the kerb lane
// 5.25 m (the white lane dashes are between them, at LA_ROAD_HALF / 2); traffic drives in the inner lane
const LA_LANE_INNER = 2.8;
const LA_WALK_W = 6.4;         // sidewalk width (4 m)
const LA_CURB = 0.15;          // sidewalk height

// Street centre lines in sheet px: horizontal (y, x0, x1) and vertical (x, y0, y1)
const LA_STREETS = {
  h: [
    { name: 'Vista Boulevard', y: 395, x0: 345, x1: 2000 },
    { name: 'Beachfront Boulevard', y: 845, x0: 345, x1: 1620 },
    { name: 'Ocean Avenue', y: 1205, x0: 345, x1: 1620 }
  ],
  v: [
    { name: 'Coast Street', x: 625, y0: 395, y1: 1493 },
    { name: 'Studio Way', x: 1230, y0: 300, y1: 1493 },
    { name: 'Station Street', x: 1620, y0: 300, y1: 1493 }
  ],
  // Sunset Boulevard comes down from the hills in the north-west to Coast Street
  diag: [{ name: 'Sunset Boulevard', a: [440, 0], b: [625, 395] }]
};

// Every lot (sheet px rectangle [x0, x1, y0, y1]), its massing height and colour until a detailed
// builder takes it over (W.done[key])
const LA_LOTS = [
  { key: 'sunsetThreads', r: [690, 885, 172, 265], h: 9, c: 0x7a2335, name: 'Sunset Threads' },
  { key: 'brightByte', r: [910, 1105, 172, 265], h: 10, c: 0x2b3440, name: 'Bright Byte' },
  { key: 'casaLuz', r: [1130, 1325, 172, 265], h: 8, c: 0xefe2cc, name: 'Casa Luz' },
  { key: 'starLane', r: [1350, 1570, 172, 265], h: 9, c: 0x31205a, name: 'Star Lane Souvenirs' },
  { key: 'pierShops', r: [345, 595, 500, 790], h: 6, c: 0xd9c19a, name: 'Amusement Pier hall' },
  { key: 'studioNorth', r: [655, 1205, 435, 820], h: 0, c: 0xb9b2c9, name: 'Studio lot' },
  { key: 'studioSouth', r: [655, 1205, 875, 1170], h: 0, c: 0xb9b2c9, name: 'Studio lot' },
  { key: 'towerA', r: [1262, 1392, 470, 560], h: 64, c: 0x8fa6ba, name: 'Tower A' },
  { key: 'towerB', r: [1495, 1585, 460, 555], h: 52, c: 0x7f97ab, name: 'Tower B' },
  { key: 'towerC', r: [1272, 1372, 712, 800], h: 44, c: 0x9db0c2, name: 'Tower C' },
  { key: 'towerD', r: [1505, 1582, 712, 800], h: 40, c: 0x8ea3b5, name: 'Tower D' },
  { key: 'officeTower', r: [1270, 1460, 885, 975], h: 48, c: 0xa7b5c2, name: 'Office/Retail Tower' },
  { key: 'bankNorth', r: [1495, 1585, 890, 985], h: 14, c: 0xd8cfc0, name: 'Bank' },
  { key: 'bankSouth', r: [1270, 1372, 1060, 1160], h: 14, c: 0xd8cfc0, name: 'Bank' },
  { key: 'cafe', r: [1495, 1577, 1080, 1160], h: 6, c: 0xc98f5a, name: 'Cafe' },
  { key: 'stationGarageN', r: [1655, 1722, 450, 800], h: 12, c: 0xb4b0a8, name: 'Station parking' },
  { key: 'beachShops', r: [500, 590, 900, 1150], h: 0, c: 0xe9d7b5, name: 'Beach shops' },
  { key: 'beachShopsS', r: [548, 595, 1240, 1410], h: 5, c: 0xe9d7b5, name: 'Beach shops' },
  { key: 'motors', r: [1262, 1590, 1238, 1440], h: 0, c: 0xdedede, name: 'Pacific Motors' },
  { key: 'park', r: [652, 1208, 1238, 1440], h: 0, c: 0x6f9a46, name: 'Oceanfront Park' }
];

function laLotLocal(lot) {
      const a = laSheet(lot.r[0], lot.r[2]), b = laSheet(lot.r[1], lot.r[3]);
      let x0 = a.x, x1 = b.x, z0 = a.z, z1 = b.z;
      // (the sheet's lots run a little into the sidewalks: they stop at the back of the sidewalk)
      const band = LA_ROAD_HALF + LA_WALK_W + 0.3;
      LA_STREETS.h.forEach(st => {
        const sz = laSheet(0, st.y).z, sa = laSheet(st.x0, 0).x, sb = laSheet(st.x1, 0).x;
        if (x1 < sa || x0 > sb) return;
        if (sz < z0 && sz + band > z0) z0 = sz + band;
        if (sz > z1 && sz - band < z1) z1 = sz - band;
      });
      LA_STREETS.v.forEach(st => {
        const sx = laSheet(st.x, 0).x, sa = laSheet(0, st.y0).z, sb = laSheet(0, st.y1).z;
        if (z1 < sa || z0 > sb) return;
        if (sx < x0 && sx + band > x0) x0 = sx + band;
        if (sx > x1 && sx - band < x1) x1 = sx - band;
      });
      return { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
    }
function laLot(key) { const l = LA_LOTS.find(x => x.key === key); return l ? laLotLocal(l) : null; }
let laCamBoxesCache = null;
function laCamBuildingBoxes() {
      if (laCamBoxesCache) return laCamBoxesCache;
      const out = [];
      LA_LOTS.forEach(l => {
        if (!l.h) return;
        const b = laLotLocal(l);
        if (!b || b.w <= 0 || b.d <= 0) return;
        out.push({ x: LA_ORIGIN.x + b.cx, z: LA_ORIGIN.z + b.cz, hw: b.w / 2, hd: b.d / 2, r: Math.hypot(b.w / 2, b.d / 2), roof: l.h, ground: 0 });
      });
      if (typeof laWorld !== 'undefined' && laWorld && laWorld.station && laWorld.station.hall) {
        const h = laWorld.station.hall, hw = (h.x1 - h.x0) / 2, hd = (h.z1 - h.z0) / 2;
        out.push({ x: LA_ORIGIN.x + (h.x0 + h.x1) / 2, z: LA_ORIGIN.z + (h.z0 + h.z1) / 2, hw, hd, r: Math.hypot(hw, hd), roof: LA_PLATFORM_Y + 7.5, ground: 0 });
      }
      laCamBoxesCache = out;
      return out;
    }

// --- Streets ----------------------------------------------------------------------------------------
// The streets on the map (LA-local): the horizontal ones (z, from a to b in x), the vertical ones (x, from a to b in z)
// and their crossings
function laStreetsPlan() {
      const hs = LA_STREETS.h.map(s => ({ ...s, z: laSheet(0, s.y).z, a: laSheet(s.x0, 0).x, b: laSheet(s.x1, 0).x }));
      const vs = LA_STREETS.v.map(s => ({ ...s, x: laSheet(s.x, 0).x, a: laSheet(0, s.y0).z, b: laSheet(0, s.y1).z }));
      const crossings = [];
      hs.forEach(h => vs.forEach(v => { if (v.x > h.a - 1 && v.x < h.b + 1 && h.z > v.a - 1 && h.z < v.b + 1) crossings.push({ x: v.x, z: h.z, arms: laCrossingArms(h, v) }); }));
      return { hs, vs, crossings };
    }
// On which sides of a crossing a road goes on (at a T only on three)
function laCrossingArms(h, v) {
      const H = LA_ROAD_HALF, diag = LA_STREETS.diag.some(d => { const e = laSheet(...d.b); return Math.hypot(e.x - v.x, e.z - h.z) < 1; });   // (Sunset Boulevard comes in from the north)
      return { w: h.a < v.x - H, e: h.b > v.x + H, n: v.a < h.z - H || diag, s: v.b > h.z + H, diag };
    }
// The pavements beside the streets: { h: [{ z, x0, x1 }], v: [{ x, z0, z1 }] }, cut only where a road really goes on, the corner laid to the kerb by
// the horizontal ones. (Where a street ended at another its pavement ran on over half of that one's road, and every corner was a square of bare soil)
function laWalkStrips({ hs, vs, crossings }) {
      const H = LA_ROAD_HALF, SW = LA_WALK_W, out = { h: [], v: [] };
      const cut = (s, at, arm, gap, put) => { let p = s.a; crossings.filter(c => (at === 'x' ? Math.abs(c.z - s.z) : Math.abs(c.x - s.x)) < 0.8 && c.arms[arm]).map(c => c[at]).sort((a, b) => a - b).forEach(q => { if (q - gap - p > 0.2) put(p, q - gap); p = q + gap; }); if (s.b - p > 0.2) put(p, s.b); };
      hs.forEach(s => [-1, 1].forEach(sd => { const ends = crossings.filter(c => Math.abs(c.z - s.z) < 0.8), W = ends.find(c => !c.arms.w), E = ends.find(c => !c.arms.e);
        cut({ ...s, a: W ? W.x - H - (W.arms[sd < 0 ? 'n' : 's'] ? 0 : SW) : s.a, b: E ? E.x + H + (E.arms[sd < 0 ? 'n' : 's'] ? 0 : SW) : s.b }, 'x', sd < 0 ? 'n' : 's', H, (x0, x1) => out.h.push({ z: s.z + sd * (H + SW / 2), x0, x1 })); }));
      vs.forEach(s => [-1, 1].forEach(sd => cut(s, 'z', sd < 0 ? 'w' : 'e', H + SW, (z0, z1) => out.v.push({ x: s.x + sd * (H + SW / 2), z0, z1 }))));
      return out;
    }
function* laBuildStreets(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-streets';
      const H = LA_ROAD_HALF, SW = LA_WALK_W, C = LA_CURB;
      const SP = laStreetsPlan(), hs = SP.hs, vs = SP.vs;
      W.streets = { hs, vs };
      // asphalt
      hs.forEach(s => laBox(g, s.b - s.a, 0.06, H * 2, M.asphalt, (s.a + s.b) / 2, 0.03, s.z, { shadow: false }));
      vs.forEach(s => laBox(g, H * 2, 0.06, s.b - s.a, M.asphalt, s.x, 0.031, (s.a + s.b) / 2, { shadow: false }));
      LA_STREETS.diag.forEach(d => {
        const a = laSheet(...d.a), b = laSheet(...d.b), l = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
        const n = 16;
        for (let i = 0; i < n; i++) {
          const k0 = i / n, k1 = (i + 1) / n;
          const x0 = a.x + (b.x - a.x) * k0, z0 = a.z + (b.z - a.z) * k0, x1 = a.x + (b.x - a.x) * k1, z1 = a.z + (b.z - a.z) * k1;
          const y0 = laGroundLocal(x0, z0), y1 = laGroundLocal(x1, z1), seg = Math.hypot(x1 - x0, z1 - z0, y1 - y0);
          const r = laBox(g, seg + 0.3, 0.06, H * 2, M.asphalt, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (z0 + z1) / 2, { shadow: false });
          r.rotation.order = 'YZX';
          r.rotation.set(0, yaw, Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0)));
        }
      });
      // centre lines (double yellow) and lane dashes, broken at the crossings
      const crossings = SP.crossings;
      W.streets.crossings = crossings;
      const nearX = (x, z) => crossings.some(c => Math.abs(c.x - x) < H + SW + 1 && Math.abs(c.z - z) < H + 0.5);
      const nearZ = (x, z) => crossings.some(c => Math.abs(c.z - z) < H + SW + 1 && Math.abs(c.x - x) < H + 0.5);
      for (const s of hs) {
        yield;
        for (let x = s.a + 1; x < s.b - 1; x += 3) {
          if (nearX(x, s.z)) continue;
          [-0.12, 0.12].forEach(o => laBox(g, 2.9, 0.012, 0.1, M.lineYellow, x + 1.5, 0.066, s.z + o, { shadow: false }));
          if ((x | 0) % 6 < 3) [-1, 1].forEach(sd => laBox(g, 1.6, 0.012, 0.1, M.paint, x + 1.5, 0.066, s.z + sd * H / 2, { shadow: false }));
        }
      }
      for (const s of vs) {
        yield;
        for (let z = s.a + 1; z < s.b - 1; z += 3) {
          if (nearZ(s.x, z)) continue;
          [-0.12, 0.12].forEach(o => laBox(g, 0.1, 0.012, 2.9, M.lineYellow, s.x + o, 0.066, z + 1.5, { shadow: false }));
          if ((z | 0) % 6 < 3) [-1, 1].forEach(sd => laBox(g, 0.1, 0.012, 1.6, M.paint, s.x + sd * H / 2, 0.066, z + 1.5, { shadow: false }));
        }
      }
      yield;
      // zebra crossings on all four sides of each crossing
      for (const c of crossings) {
        yield;
        [-1, 1].forEach(sd => {
          const ns = c.arms[sd < 0 ? 'n' : 's'], we = c.arms[sd < 0 ? 'w' : 'e'];   // (none to where no road goes on)
          for (let k = -H + 0.5; k < H - 0.3; k += 1.0) {
            if (ns) laBox(g, 0.55, 0.014, 2.0, M.paint, c.x + k + 0.25, c.arms.diag && sd < 0 ? 0.1 : 0.068, c.z + sd * (H + 1.3), { shadow: false });
            if (we) laBox(g, 2.0, 0.014, 0.55, M.paint, c.x + sd * (H + 1.3), 0.068, c.z + k + 0.25, { shadow: false });
          }
        });
      }
      yield;
      // sidewalks: a raised strip along both sides of each street, with a curb; cut at crossings
      const strips = laWalkStrips(SP);
      strips.h.forEach(q => laBox(g, q.x1 - q.x0, C, SW, M.sidewalk, (q.x0 + q.x1) / 2, C / 2, q.z));
      strips.v.forEach(q => laBox(g, SW, C, q.z1 - q.z0, M.sidewalk, q.x, C / 2, (q.z0 + q.z1) / 2));
      yield;
      // Hollywood Boulevard: the wide pedestrian Walk of Fame in front of the shops (stars in the paving)
      const hb = { a: laSheet(688, 266), b: laSheet(1572, 372) }; hs.forEach(h => { if (h.z > hb.a.z && h.z - H < hb.b.z) hb.b.z = h.z - H; });   // (to the kerb: it lay half a metre over the road)
      laBox(g, hb.b.x - hb.a.x, C, hb.b.z - hb.a.z, M.sidewalk, (hb.a.x + hb.b.x) / 2, C / 2, (hb.a.z + hb.b.z) / 2);
      const starTex = laStarTexture(), starMat = new THREE.MeshStandardMaterial({ map: starTex, roughness: 0.35, metalness: 0.2 });
      // (two rows of 0.9 m stars about 2 m apart, the whole length of the boulevard, as on the real Walk of Fame)
      const stars = new THREE.InstancedMesh(new THREE.PlaneGeometry(laM(0.9), laM(0.9)).rotateX(-Math.PI / 2), starMat, 420);
      const m4 = new THREE.Matrix4();
      let n = 0;
      [0.66, 0.84].forEach((row, ri) => { for (let x = hb.a.x + laM(1.2) + ri * laM(1.0); x < hb.b.x - laM(1) && n < 420; x += laM(2.0)) {
        if (Math.abs(x - laSheet(1230, 0).x) < H + 1) continue;
        m4.makeTranslation(x, C + 0.006, hb.a.z + (hb.b.z - hb.a.z) * row);
        stars.setMatrixAt(n++, m4);
      } });
      stars.count = n;
      stars.receiveShadow = true;
      g.add(stars);
      W.walkOfFame = { x0: hb.a.x, x1: hb.b.x, z0: hb.a.z, z1: hb.b.z };
      yield;
      laPavingDetail(W, g, hs, vs, hb, strips);
      yield;
      laPaveBlocks(W, g);
      yield;
      // the beach promenade (a boardwalk along the top of the sand) and the street back from the beach
      const pr = laPromenadePlan();
      laBox(g, pr.x1 - pr.x0, 0.2, pr.z1 - pr.z0, M.deck, (pr.x0 + pr.x1) / 2, laGroundLocal(pr.x1, 0) + 0.1, (pr.z0 + pr.z1) / 2);
      W.promenade = pr;
      yield;
      yield* laMergeStaticSteps(g);
      W.group.add(g);
    }

// A gold star with a pink terrazzo square, for the Walk of Fame (no names on them)
function laStarTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#b86b77'; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#d4af37'; g.lineWidth = 6; g.strokeRect(5, 5, 118, 118);
      g.fillStyle = '#e8a0aa';
      g.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 22 : 52, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(64 + Math.cos(a) * r, 62 + Math.sin(a) * r); }
      g.closePath(); g.fill();
      g.strokeStyle = '#d4af37'; g.lineWidth = 3; g.stroke();
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = 4;
      return t;
    }

// --- Palms and street lights along the streets -------------------------------------------------------
function laBuildStreetTrees(W) {
      const spots = [], lamps = [];
      const H = LA_ROAD_HALF, SW = LA_WALK_W, C = LA_CURB;
      const { hs, vs } = W.streets;
      // (palms ~12 m apart, every third spot a street light, its arm out over the road; none in front of a Hollywood shop's centre bay, so its
      // sign is in sight from across the boulevard)
      // (nor before the studio's gate and the office tower's door: BUG-161)
      const ot = laLot('officeTower'), sn = laLot('studioNorth');
      const doors = [sn && { x: laSheet(965, 0).x, z: sn.z1 }, ot && { x: ot.cx, z: ot.z0 }].filter(Boolean);
      const sight = ['sunsetThreads', 'brightByte', 'casaLuz', 'starLane'].map(k => laLot(k)).filter(Boolean);
      const clear = (x, z) => !W.streets.crossings.some(c => Math.abs(c.x - x) < H + SW + 2.5 && Math.abs(c.z - z) < H + SW + 2.5) && !sight.some(l => Math.abs(x - l.cx) < laM(9) && z > l.z1 && z < l.z1 + laM(40)) && !doors.some(d => Math.abs(x - d.x) < (d.ew ? laM(12) : laM(5)) && Math.abs(z - d.z) < (d.ew ? laM(3) : laM(12)));
      // (every third by its place, west of the town's middle as well: a remainder below nothing is never 1, so the west half of every boulevard had no light)
      const step = laM(12), third = v => ((Math.round(v / step) % 3) + 3) % 3 === 1;
      hs.forEach(s => [-1, 1].forEach(sd => { for (let x = s.a + 6; x < s.b - 3; x += step) { const z = s.z + sd * (H + 0.9); if (clear(x, z)) if (third(x)) lamps.push({ x, z, r: sd * Math.PI / 2 }); else spots.push({ x, z, r: sd > 0 ? 0 : Math.PI }); } }));
      vs.forEach(s => [-1, 1].forEach(sd => { for (let z = s.a + 6; z < s.b - 3; z += step) { const x = s.x + sd * (H + 0.9); if (clear(x, z)) if (third(z)) lamps.push({ x, z, r: sd > 0 ? Math.PI : 0 }); else spots.push({ x, z, r: sd > 0 ? -Math.PI / 2 : Math.PI / 2 }); } }));
      // the tall palms of Sunset Boulevard, and its street lights between them, one side and the other in turn (it had none: nearly black at night)
      LA_STREETS.diag.forEach(d => {
        const a = laSheet(...d.a), b = laSheet(...d.b), l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
        for (let s = 8; s < l - 6; s += laM(10)) [-1, 1].forEach(sd => spots.push({ x: a.x + (b.x - a.x) * s / l + nx * sd * (H + 1.6), z: a.z + (b.z - a.z) * s / l + nz * sd * (H + 1.6), tall: 1.25 }));
        for (let s = 8 + laM(5), k = 0; s < l - 8; s += laM(20), k++) { const sd = k % 2 ? 1 : -1, x = a.x + (b.x - a.x) * s / l + nx * sd * (H + 0.9), z = a.z + (b.z - a.z) * s / l + nz * sd * (H + 0.9); if (clear(x, z)) lamps.push({ x, z, r: Math.atan2(nz * sd, -nx * sd) }); }
      });
      W.palmSpots = spots;
      W.lampSpots = lamps;
      laPalms(W, spots);
      laStreetLamps(W, lamps);
    }

// Palms at real size (15-22 m; Sunset Blvd's taller): a tapered trunk ringed with old leaf scars and a slight
// curve, a crown of ~20 long arching fronds with leaflets either side of the rib (green to yellow-green at the
// tips), and a skirt of brown dead fronds under it. Instanced: two draw calls for every palm in LA.
// A palm's trunk is fibrous: grey-brown, fine cracks running up it, faint leaf scars a hand apart that never close into a
// clean ring, darker old frond bases here and there. [colour, relief]; one picture is once round and 2.4 m up. (It was a
// striped canvas, bright as a screw's thread.)
const LA_PALM_BARK = 2.4;
let laPalmBark = null;   // (painted once, kept between visits)
function laPalmTrunkTexture() {
      if (!laPalmBark) laPalmBark = laPalmBarkPaint();
      return laPalmBark.map(q => { const t = new THREE.CanvasTexture(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 18 / LA_PALM_BARK); t.anisotropy = 4; return t; });   // (18 m: a palm's middle height)
    }
function laPalmBarkPaint() {
      const X = 192, Y = 384, mk = () => { const c = document.createElement('canvas'); c.width = X; c.height = Y; return c; }, c = mk(), h = mk(), cx = c.getContext('2d'), hx = h.getContext('2d'), A = cx.createImageData(X, Y), B = hx.createImageData(X, Y);
      const at = (i, j, m, n, s) => laLandHash((i % m) + 997 * s, j % n);
      const N = (x, y, m, n, s) => { x *= m; y *= n; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (at(i, j, m, n, s) * (1 - a) + at(i + 1, j, m, n, s) * a) * (1 - b) + (at(i, j + 1, m, n, s) * (1 - a) + at(i + 1, j + 1, m, n, s) * a) * b; };
      // Fibres run up the trunk, each strand from its own height on: with all of them beginning in the same rows they made a net
      const strand = (i, y, m, n, s) => { const p = y * n + at(i, 0, m, 1, s + 40) * n, j = Math.floor(p), v = p - j, b = v * v * (3 - 2 * v); return at(i, j, m, n, s) * (1 - b) + at(i, j + 1, m, n, s) * b; };
      const run = (x, y, m, n, s) => { x *= m; const i = Math.floor(x), u = x - i, a = u * u * (3 - 2 * u); return strand(i, y, m, n, s) * (1 - a) + strand(i + 1, y, m, n, s) * a; };
      for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
        const u = x / X, v = y / Y, k = (y * X + x) * 4, wu = u + 1 + (N(u, v, 4, 6, 8) - 0.5) * 0.02 + (N(u, v, 9, 21, 9) - 0.5) * 0.008, wv = v + 1 + (N(u, v, 3, 5, 10) - 0.5) * 0.05 + (N(u, v, 8, 14, 11) - 0.5) * 0.022;
        // (the scars: short arcs, each at its own height, the next always well round from the last, so no side is all scars or all fibres)
        const r = wv * 19, f = r - Math.floor(r), j = Math.floor(r) % 19, off = 0.5 + (at(j, 1, 19, 7, 12) - 0.5) * 0.5, a0 = (j * 0.381966) % 1 + (at(j, 2, 19, 7, 12) - 0.5) * 0.12, reach = Math.cos((u - a0) * 6.2832) * 0.5 + 0.5;
        const scar = Math.exp(-(((f - off) / 0.07) ** 2)) * Math.max(0, reach - 0.62) * 1.9 * N(u, v, 17, 9, 3), fibre = run(wu, wv, 46, 5, 4) * 0.55 + run(wu, wv, 100, 9, 5) * 0.45, crack = Math.max(0, run(wu, wv, 24, 4, 6) - 0.7) * 3 * N(u, v, 11, 13, 13) * 1.4, wide = N(u, v, 3, 4, 7);
        const l = 0.86 + (fibre - 0.5) * 0.56 - scar * 0.2 - crack * 0.3 + (wide - 0.5) * 0.12;
        A.data[k] = 160 * l + 4 * wide; A.data[k + 1] = 148 * l; A.data[k + 2] = 131 * l - 3 * wide; A.data[k + 3] = 255;
        B.data[k] = B.data[k + 1] = B.data[k + 2] = 255 * Math.max(0, Math.min(1, 0.62 + (fibre - 0.5) * 0.55 - scar * 0.35 - crack * 0.6)); B.data[k + 3] = 255;
      }
      cx.putImageData(A, 0, 0); hx.putImageData(B, 0, 0);
      return [c, h];
    }
function laPalmCrownGeometry() {
      const pos = [], col = [], green = new THREE.Color(0x465c33), tip = new THREE.Color(0x8c935c), dead = new THREE.Color(0x6b6253);
      const frond = (yaw, pitch, len, colA, colB, droop) => {
        const segs = 9, ca = Math.cos(yaw), sa = Math.sin(yaw);
        let prev = null;
        for (let k = 0; k <= segs; k++) {
          const t = k / segs, d = len * t, y = Math.sin(pitch) * d - droop * t * t * len;
          const r = Math.cos(pitch) * d, P = [r * ca, y, r * sa];
          if (prev) {
            // leaflets either side of the rib, longest mid-frond, hanging a little
            const w = laM(0.75) * Math.sin(Math.PI * Math.min(1, t * 1.15)) + laM(0.05), hang = laM(0.25) * t;
            const cc = colA.clone().lerp(colB, t);
            [-1, 1].forEach(sd => {
              const o = [-sa * sd * w, -hang, ca * sd * w];
              const a = prev, b = P, c2 = [b[0] + o[0], b[1] + o[1], b[2] + o[2]];
              pos.push(...a, ...b, ...c2); for (let q = 0; q < 3; q++) col.push(cc.r, cc.g, cc.b);
            });
          }
          prev = P;
        }
      };
      for (let i = 0; i < 20; i++) frond(i * 2.4 + (i % 3) * 0.2, 0.55 - (i % 4) * 0.12, laM(4.2 + (i % 5) * 0.25), green, tip, 0.55);
      for (let i = 0; i < 12; i++) frond(i * 0.52, -1.25, laM(2.2), dead, dead, 0.05);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    }
function laPalms(W, spots) {
      if (W.plantLater) { spots.forEach((s, i) => W.plantLater.palms.push({ ...s, i })); return; }   // (all in one, js/laland.js laPlantAll; each as tall and as leaning as its own number makes it)
      // (a Mexican fan palm's trunk: 0.3 m thick under the crown, about 0.5 m at the ground)
      const trunkGeo = new THREE.CylinderGeometry(laM(0.15), laM(0.25), 1, 10, 12).translate(0, 0.5, 0);
      const p = trunkGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + y * y * laM(0.9)); }
      trunkGeo.computeVertexNormals();
      const [palmTex, palmRelief] = laPalmTrunkTexture(); if (typeof keloPictureTexture === 'function') keloPictureTexture(palmTex);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: palmTex, bumpMap: palmRelief, bumpScale: 1.1, roughness: 0.95 });
      // (a trunk right before the lens is seen through, as everything else that comes between: from a Kuber the palms of the middle strip went by 2 u off and filled the
      // picture. They are one mesh, so it is done where they are drawn: thinned out from 4.5 u in, all but gone at 2)
      trunkMat.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          { float near = length(vViewPosition); if (near < 4.5 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= smoothstep(1.8, 4.5, near)) discard; }`);
      };
      trunkMat.customProgramCacheKey = () => 'la-palm-near';
      const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
      // the fronds sway in the wind on the GPU like the home trees (realism.js foliageSwayShader, js/wind.js), on
      // every graphics level: more toward the tips (keloSway), the crown's heart still
      const crownGeo = laPalmCrownGeometry();
      if (typeof foliageSwayShader === 'function') {
        const cp = crownGeo.attributes.position, sw = new Float32Array(cp.count);
        let far = 0;
        for (let i = 0; i < cp.count; i++) far = Math.max(far, Math.hypot(cp.getX(i), cp.getZ(i)));
        for (let i = 0; i < cp.count; i++) sw[i] = Math.pow(Math.min(1, Math.hypot(cp.getX(i), cp.getZ(i)) / (far || 1)), 1.4) * 2.4;
        crownGeo.setAttribute('keloSway', new THREE.BufferAttribute(sw, 1));
        leafMat.onBeforeCompile = foliageSwayShader;
        leafMat.customProgramCacheKey = () => 'la-palm-sway';
      }
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length), crowns = new THREE.InstancedMesh(crownGeo, leafMat, spots.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
      const crownTransforms = [];
      spots.forEach((sp, at) => {
        const i = sp.i === undefined ? at : sp.i;
        const h = laM(15 + ((i * 37) % 8)) * (sp.tall || 1), y = laGroundLocal(sp.x, sp.z) + LA_CURB, lean = i * 1.7;
        q.setFromAxisAngle(up, lean);
        m4.compose(v.set(sp.x, y, sp.z), q, s.set(1, h, 1)); trunks.setMatrixAt(at, m4);
        trunks.setColorAt(at, tint.setHSL(0.09 + ((i * 13) % 5) * 0.006, 0.08, 0.85 + ((i * 19) % 7) * 0.025));
        // (the crown sits on the trunk's bent top)
        const bend = laM(0.9), tx = Math.cos(lean) * bend, tz = -Math.sin(lean) * bend;
        const cx = sp.x + tx, cy = y + h, cz = sp.z + tz, yaw = i * 0.9;
        q.setFromAxisAngle(up, yaw);
        m4.compose(v.set(cx, cy, cz), q, s.set(1, 1, 1)); crowns.setMatrixAt(at, m4);
        crowns.setColorAt(at, tint.setHSL(0.24 + ((i * 11) % 5) * 0.012, 0.12, 0.9 + ((i * 17) % 6) * 0.025));
        crownTransforms.push({ x: cx, y: cy, z: cz, yaw, phase: i * 0.7 });
      });
      trunks.castShadow = crowns.castShadow = true;
      trunks.receiveShadow = true;
      W.group.add(trunks, crowns);
      crowns.userData.fx = 'palm fronds (GPU sway)';
      // (drawn by distance: js/laland.js; the plain shapes come with the model, js/naturemodels.js natureLaPalms)
      if (W.ticks && typeof foliageSwayShader === 'function' && typeof laSpread === 'function') [trunks, crowns].forEach((im, k) => { im.name = k ? 'la-palm-crowns' : 'la-palm-trunks'; laSpread(W, W.group, im, { near: LA_SPREAD_NEAR.palm, keep: true }); });
      // (the old swing of the whole crown, only where the GPU sway is missing)
      if (W.ticks && typeof foliageSwayShader !== 'function' && !(typeof graphicsLevel === 'string' && graphicsLevel === 'fast')) {
        const qSway = new THREE.Quaternion(), euler = new THREE.Euler();
        W.ticks.push(t => {
          for (let i = 0; i < crownTransforms.length; i++) {
            const c = crownTransforms[i];
            euler.set(Math.sin(t * 0.7 + c.phase) * 0.022, c.yaw, Math.cos(t * 0.85 + c.phase) * 0.026);
            qSway.setFromEuler(euler);
            m4.compose(v.set(c.x, c.y, c.z), qSway, s.set(1, 1, 1));
            crowns.setMatrixAt(i, m4);
          }
          crowns.instanceMatrix.needsUpdate = true;
        });
      }
    }

// A lamp's light on the ground: a warm spot, bright in the middle
let laPoolTex = null;
function laPoolTexture() {
      if (laPoolTex) return laPoolTex;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      const ctx = cv.getContext('2d'), grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,212,138,1)');
      grad.addColorStop(0.35, 'rgba(255,194,112,0.46)');
      grad.addColorStop(0.75, 'rgba(255,178,94,0.1)');
      grad.addColorStop(1, 'rgba(255,165,80,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      laPoolTex = new THREE.CanvasTexture(cv);
      return laPoolTex;
    }
// The other lamps' light on the ground (string lights, bollards, the park's and the lot's lamps, wall lamps): builders put
// { x, y, z, size, k } in W.poolSpots (LA-local, k how bright), all drawn together after the last builder. No lights of
// their own: LA's one free light (js/lashops.js laHallLightFrame) lights the walls and people round him.
function laLampPools(W) {
      const list = W.poolSpots || [];
      if (!list.length) return null;
      const mat = new THREE.MeshBasicMaterial({ map: laPoolTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      W.nightMats = W.nightMats || []; W.nightMats.push({ mat, on: 0.3, day: 0, prop: 'opacity' });
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, list.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
      list.forEach((p, i) => { m.setMatrixAt(i, m4.makeScale(p.size, 1, p.size).setPosition(p.x, (p.y || 0) + 0.03, p.z)); m.setColorAt(i, c.setScalar(p.k === undefined ? 1 : p.k)); });
      m.castShadow = m.receiveShadow = false; m.userData.noShadow = true; m.name = 'la-lamp-pools';
      W.group.add(m);
      return m;
    }

// A square's lamp post: a 3.6 m steel post with a globe, its light on the ground (the globe's glass is the caller's night material)
function laGlobeLamp(W, g, mat, x, z, y = 0.1) {
      const h = laM(3.6), M = laMaterials();
      laCyl(g, 0.16, 0.2, 0.5, M.steel, x, y + 0.25, z, 10); laCyl(g, 0.07, 0.1, h, M.steel, x, y + h / 2, z, 8);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(laM(0.2), 12, 10), mat); gl.position.set(x, y + h + laM(0.16), z); g.add(gl);
      (W.poolSpots = W.poolSpots || []).push({ x, y, z, size: 15, k: 1 });
    }

// The bare ground of the blocks behind the pavements (round the arcade and its stalls, behind the beach shops and the bike
// rental, before the station): paved, level with the pavement (BUG-161: it was dug soil)
function laPaveBlocks(W, g) {
      const M = laMaterials(), C = LA_CURB, pr = laPromenadePlan(), shops = laLot('beachShops'), sn = laLot('studioNorth'), ss = laLot('studioSouth');
      const x0 = pr.x1 - 0.1, x1 = shops.x1 + 0.4, bx = laSheet(425, 0).x, bz0 = laSheet(0, 905).z - 2, bz1 = bz0 + 4 * 22.6 + 4;
      [[x0, x1, sn.z0 - 0.4, sn.z1 + 0.4], [x0, x1, ss.z0 - 0.4, bz0], [x0, x1, bz1, ss.z1 + 0.4], [bx + 28, x1, bz0, bz1], [275.9, 279.1, ss.z0 - 0.4, ss.z1 + 0.4]].forEach(([a, b, c, d], i) => {
        const h = i === 4 ? 0.11 : C;
        laBox(g, b - a, h, d - c, M.paving, (a + b) / 2, h / 2, (c + d) / 2, { shadow: false });
      });
    }

// The light of a street lamp on the ground: brightest under it, falling off as a lamp's does (the cube of the slant), gone at the rim
const LA_STREET_POOL = { size: 11, on: 0.42 };   // (11 x 1.4 x LA_U across, js/lacity.js laStreetLamps)
let laStreetPoolTex = null;
function laStreetPoolTexture() {
      if (laStreetPoolTex) return laStreetPoolTex;
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const ctx = cv.getContext('2d'), grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0; i <= 12; i++) { const r = i / 12, e = Math.pow(1 + 2.2 * r * r, -1.5) * (1 - r * r) * (1 - r * r); grad.addColorStop(r, `rgba(255,214,150,${e.toFixed(3)})`); }
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
      laStreetPoolTex = new THREE.CanvasTexture(cv);
      return laStreetPoolTex;
    }
// Street lights: a slim pole with an arm and a lamp that glows after dark (W.nightMats)
function laStreetLamps(W, spots) {
      if (!spots || !spots.length) return;
      const M = laMaterials();
      const pole = laMergeGeos([
        new THREE.CylinderGeometry(0.07, 0.1, 6.2, 8).translate(0, 3.1, 0),
        new THREE.CylinderGeometry(0.16, 0.2, 0.45, 8).translate(0, 0.22, 0)
      ]);
      const arm = new THREE.BoxGeometry(1.6, 0.08, 0.08).translate(0.8, 6.1, 0);
      const head = new THREE.BoxGeometry(0.6, 0.12, 0.28).translate(1.55, 6.02, 0);
      const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd9a0, emissiveIntensity: 0 });
      W.nightMats = W.nightMats || [];
      W.nightMats.push({ mat: lampMat, on: 2.4 });

      const poolTex = laPoolTexture();

      // (a lamp 8.5 m up lights the street 12 m round it, road and pavement: the old pool was half as wide, and lay under the pavement)
      const poolGeo = new THREE.PlaneGeometry(LA_STREET_POOL.size, LA_STREET_POOL.size).rotateX(-Math.PI / 2).translate(1.55, 0, 0);
      const poolMat = new THREE.MeshBasicMaterial({
        map: laStreetPoolTexture(), transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
      });
      const haloGeo = new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2).translate(1.55, 5.93, 0);
      const haloMat = new THREE.MeshBasicMaterial({
        map: poolTex, transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false
      });
      W.nightMats.push({ mat: poolMat, on: LA_STREET_POOL.on, day: 0, prop: 'opacity' });
      W.nightMats.push({ mat: haloMat, on: 0.42, day: 0, prop: 'opacity' });

      const meshes = [new THREE.InstancedMesh(pole, M.steel, spots.length), new THREE.InstancedMesh(arm, M.steel, spots.length), new THREE.InstancedMesh(head, lampMat, spots.length)];
      const pools = new THREE.InstancedMesh(poolGeo, poolMat, spots.length);
      const halos = new THREE.InstancedMesh(haloGeo, haloMat, spots.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      s.setScalar(LA_U * 1.4);
      spots.forEach((sp, i) => {
        const gy = laGroundLocal(sp.x, sp.z);
        q.setFromAxisAngle(up, sp.r);
        m4.compose(v.set(sp.x, LA_CURB + gy, sp.z), q, s);
        meshes.forEach(m => m.setMatrixAt(i, m4));
        halos.setMatrixAt(i, m4);
        m4.compose(v.set(sp.x, gy + LA_CURB + 0.03, sp.z), q, s);
        pools.setMatrixAt(i, m4);
      });
      meshes.forEach(m => { m.castShadow = true; W.group.add(m); });
      [pools, halos].forEach(m => { m.castShadow = m.receiveShadow = false; m.userData.noShadow = true; W.group.add(m); });
    }

// Paving detail at real size (instanced: one draw call each): sidewalk slab joints every 1.5 m with a kerb line,
// the Walk of Fame's paver grid, and on the asphalt darker tyre-worn bands in each lane and repair patches
function laPavingDetail(W, g, hs, vs, hb, strips) {
      const H = LA_ROAD_HALF, SW = LA_WALK_W, C = LA_CURB, J = [];
      const jointMat = new THREE.MeshStandardMaterial({ color: 0x7a746a, roughness: 1 });
      const slab = laM(1.5);
      // (on the pavements only: they were drawn across every road and its stripes)
      const kerb = laM(0.3) - SW / 2, near = (list, k, v) => list.reduce((a, b) => (Math.abs(b[k] - v) < Math.abs(a[k] - v) ? b : a));
      strips.h.forEach(q => { for (let x = q.x0 + slab; x < q.x1; x += slab) J.push({ x, z: q.z, sx: laM(0.022), sz: SW }); J.push({ x: (q.x0 + q.x1) / 2, z: q.z + Math.sign(q.z - near(hs, 'z', q.z).z) * kerb, sx: q.x1 - q.x0, sz: laM(0.022) }); });
      strips.v.forEach(q => { for (let z = q.z0 + slab; z < q.z1; z += slab) J.push({ x: q.x, z, sx: SW, sz: laM(0.022) }); J.push({ x: q.x + Math.sign(q.x - near(vs, 'x', q.x).x) * kerb, z: (q.z0 + q.z1) / 2, sx: laM(0.022), sz: q.z1 - q.z0 }); });
      for (let x = hb.a.x; x < hb.b.x; x += laM(2.0)) J.push({ x, z: (hb.a.z + hb.b.z) / 2, sx: laM(0.04), sz: hb.b.z - hb.a.z });
      for (let z = hb.a.z; z < hb.b.z; z += laM(2.0)) J.push({ x: (hb.a.x + hb.b.x) / 2, z, sx: hb.b.x - hb.a.x, sz: laM(0.04) });
      // (tyre wear, repairs, covers, gutters: js/lapaving.js)
      const put = (list, mat, y) => {
        if (!list.length) return;
        const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
        list.forEach((r, i) => { m4.compose(v.set(r.x, y, r.z), q, sc.set(r.sx, 1, r.sz)); m.setMatrixAt(i, m4); });
        m.receiveShadow = true; m.userData.laKeep = true; g.add(m);
      };
      put(J, jointMat, C + 0.004);
    }

// The joints of a paved area (x0..x1, z0..z1, its top at y): long thin strips both ways, step apart, one draw call
function laSlabJoints(g, x0, x1, z0, z1, y, step) {
      const list = [], w = laM(0.02);
      for (let x = x0 + step; x < x1; x += step) list.push([x, (z0 + z1) / 2, w, z1 - z0]);
      for (let z = z0 + step; z < z1; z += step) list.push([(x0 + x1) / 2, z, x1 - x0, w]);
      const mat = new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 1 });
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, list.length), m4 = new THREE.Matrix4();
      list.forEach(([x, z, sx, sz], i) => m.setMatrixAt(i, m4.makeScale(sx, 1, sz).setPosition(x, y + 0.004, z)));
      m.receiveShadow = true; m.userData.laKeep = true; m.name = 'la-slab-joints'; g.add(m);
      return m;
    }

// Several geometries into one (position, normal, colour; indices expanded)
function laMergeGeos(list) {
      const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
      parts.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); });
      const out = new THREE.BufferGeometry();
      ['position', 'normal', 'color'].forEach(n => {
        if (!parts.every(g => g.attributes[n])) return;
        const size = parts[0].attributes[n].itemSize, arr = new Float32Array(parts.reduce((t, g) => t + g.attributes[n].array.length, 0));
        let off = 0; parts.forEach(g => { arr.set(g.attributes[n].array, off); off += g.attributes[n].array.length; });
        out.setAttribute(n, new THREE.BufferAttribute(arr, size));
      });
      return out;
    }

// --- The hills and the sign ------------------------------------------------------------------------------
function laBuildHills(W) {
      const g = new THREE.Group();
      g.name = 'la-hills';
      // chaparral on the slopes: clumps of several soft lumps (sage, olive, dry brown, varied), 1-3 m across, and dry
      // grass tufts between them; instanced, so two draw calls for the whole hillside
      const clump = (lumps, cols) => {
        const parts = [];
        for (let k = 0; k < lumps; k++) {
          const ge = new THREE.IcosahedronGeometry(1, 1), c = new THREE.Color(cols[k % cols.length]), arr = [];
          const a = k * 2.4, r = k ? 0.55 + (k % 3) * 0.12 : 0, sc = k ? 0.55 + (k % 2) * 0.2 : 0.8;
          ge.scale(sc, sc * 0.7, sc); ge.translate(Math.cos(a) * r, sc * 0.45, Math.sin(a) * r);
          const pp = ge.attributes.position; for (let i = 0; i < pp.count; i++) { const n = Math.sin(pp.getX(i) * 5.1 + pp.getZ(i) * 3.7) * 0.06; pp.setXYZ(i, pp.getX(i) * (1 + n), pp.getY(i) * (1 - n), pp.getZ(i) * (1 + n)); const sh = 0.85 + 0.25 * ((i * 7) % 5) / 5; arr.push(c.r * sh, c.g * sh, c.b * sh); }
          ge.setAttribute('color', new THREE.Float32BufferAttribute(arr, 3)); ge.deleteAttribute('uv'); parts.push(ge);
        }
        return laMergeGeos(parts);
      };
      const shrubMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
      const shrubGeo = clump(5, [0x6f7d4c, 0x7f8a5e, 0x5b6a3a, 0x8e865a, 0x6a7448]);
      const tuftGeo = new THREE.ConeGeometry(0.6, 0.55, 9, 1, true).translate(0, 0.27, 0), tuftMat = new THREE.MeshStandardMaterial({ color: 0xa3986c, roughness: 1, side: THREE.DoubleSide });
      const n = 900, bushes = new THREE.InstancedMesh(shrubGeo, shrubMat, n), tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), tint = new THREE.Color();
      let k = 0, t = 0;
      for (let i = 0; i < 6000 && (k < n || t < n); i++) {
        const px = 380 + ((i * 7919) % 1620), py = 6 + ((i * 104729) % 154);
        if (py > LA_PLAN.hillsFoot - 6) continue;
        const p = laSheet(px + ((i * 13) % 7) / 7, py + ((i * 29) % 5) / 5), y = laGroundLocal(p.x, p.z);
        q.setFromEuler(new THREE.Euler(0, i, 0));
        if (i % 3 && k < n) { const r = laM(0.6 + ((i * 31) % 12) / 10); m4.compose(v.set(p.x, y - r * 0.15, p.z), q, s.set(r, r * (0.8 + (i % 4) * 0.1), r)); bushes.setMatrixAt(k, m4); bushes.setColorAt(k, tint.setHSL(0.17 + ((i * 11) % 7) / 100, 0.18, 0.62 + ((i * 17) % 9) / 40)); k++; }
        else if (t < n) { const r = laM(0.35 + ((i * 7) % 6) / 10); m4.compose(v.set(p.x, y - 0.05, p.z), q, s.set(r, r * 0.9, r)); tufts.setMatrixAt(t++, m4); }
      }
      bushes.count = k; tufts.count = t;
      bushes.castShadow = true;
      // (the kit's sage, buckwheat, oats and oaks in groups, js/laland.js; the plain clumps only where it did not come)
      if (typeof laScrubSpread === 'function' && LA_SCRUB_KIT.geo) {
        [shrubGeo, tuftGeo, shrubMat, tuftMat].forEach(o => o.dispose());
        const out = [], a = laSheet(380, 0), b = laSheet(2000, LA_PLAN.hillsFoot - 6), sb = laSheet(1040, 70), low = typeof graphicsLevel === 'string' && graphicsLevel === 'fast';
        const d0 = LA_STREETS.diag[0], p0 = laSheet(...d0.a), p1 = laSheet(...d0.b), dl = Math.hypot(p1.x - p0.x, p1.z - p0.z);
        // (off Sunset Boulevard, and low before the sign's letters)
        laScrubSpread([a.x, b.x, a.z - 90, b.z], low ? 2600 : 4600, 31, (x, z) => Math.abs((x - p0.x) * (p1.z - p0.z) - (z - p0.z) * (p1.x - p0.x)) / dl > LA_ROAD_HALF + 5 && !(Math.abs(x - sb.x) < 62 && z > sb.z - 6 && z < sb.z + 45), out);
        laScrubPlant(W, g, out);
      } else g.add(bushes, tufts);
      // The sign: big white letters standing on the hillside, facing the city (south). The word is one
      // setting (LA_SIGN_WORD) so it can be changed in one place.
      const word = LA_SIGN_WORD, letterH = 9.5, letterW = 6.4, gap = 1.1, total = word.length * letterW + (word.length - 1) * gap;
      const c0 = laSheet(1040, 70), frame = laMaterials().steel;
      const sign = new THREE.Group();
      for (let i = 0; i < word.length; i++) {
        const x = c0.x - total / 2 + letterW / 2 + i * (letterW + gap), z = c0.z + Math.sin(i * 0.9) * 0.8;
        const y = Math.max(laGroundLocal(x - letterW / 2, z), laGroundLocal(x + letterW / 2, z), laGroundLocal(x, z + 1)) + 0.6;
        const ch = word[i], lw = ch === '-' ? letterW * 0.6 : letterW;
        const L = laLetterPanel(ch, lw, letterH);
        L.position.set(x, y, z);
        L.rotation.x = -0.08;
        sign.add(L);
        // the scaffolding behind, down into the hillside
        [-0.3, 0.3].forEach(o => laBox(sign, 0.15, letterH * 0.95, 0.15, frame, x + o * letterW, y + letterH * 0.47, z - 0.8, { rx: 0.25 }));
        laBox(sign, letterW * 0.8, 0.12, 0.12, frame, x, y + letterH * 0.3, z - 0.6);
        if (ch !== '-') {
          laBox(sign, 0.7, 0.35, 0.45, frame, x, y - 0.15, z + 2.2, { rx: -0.45 });
        }
      }
      g.add(sign);
      W.nightMats = W.nightMats || [];
      laLetterMats.splice(0).forEach(mat => W.nightMats.push({ mat, on: 0.9 }));
      laLetterAtlas = null;
      laMergeStatic(g);
      W.group.add(g);
    }

// The hillside sign's word (one place to change it); its letters are floodlit after dark
const laLetterMats = [];
const LA_SIGN_WORD = 'KELO-HOLLYWOOD';   // the owner's choice
// A letter cut from a white panel: the system's bold font drawn on a canvas, alpha-cut, three layers deep
// The sign's letters share one texture (an atlas of the word's characters) and one material, so the
// whole word merges into a single mesh
let laLetterAtlas = null;
function laLetterAtlasFor(word) {
      if (laLetterAtlas && laLetterAtlas.word === word) return laLetterAtlas;
      const chars = Array.from(new Set(word.split(''))), n = chars.length;
      const c = document.createElement('canvas'); c.width = 256 * n; c.height = 384;
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.font = '900 360px Arial Black, Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      chars.forEach((ch, i) => {
        // (the hyphen is a dash across most of its narrower panel, as thick as the letters' strokes, at
        // half the capital height: on the 0.6-wide panel it reads about 3.0 x 1.2 units)
        if (ch === '-') x.fillRect(i * 256 + 28, 206, 200, 48); else x.fillText(ch, i * 256 + 128, 360, 250);
      });
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      const mat = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xfff8e8, emissiveMap: tex, emissiveIntensity: 0 });
      laLetterMats.push(mat);
      laLetterAtlas = { word, chars, n, mat };
      return laLetterAtlas;
    }
function laLetterPanel(ch, w, h, word = LA_SIGN_WORD) {
      const A = laLetterAtlasFor(word), cell = Math.max(0, A.chars.indexOf(ch));
      const g = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, (cell + uv.getX(i)) / A.n);
        const m = new THREE.Mesh(geo, A.mat); m.position.set(0, h / 2, -k * 0.12); m.castShadow = true; g.add(m);
      }
      return g;
    }

// --- Massings for the lots no detailed builder has done yet -----------------------------------------------
function laBuildMassings(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-massings';
      W.done = W.done || {};
      const litWin = laPolNightMat(W, { color: 0x5c7388, emissive: 0xffe4a8, on: 0.85, day: 0, roughness: 0.15, metalness: 0.3 });
      LA_LOTS.forEach((lot, lotIdx) => {
        if (W.done[lot.key]) return;
        const L = laLotLocal(lot);
        // the lot's paving
        laBox(g, L.w, 0.1, L.d, lot.key === 'park' ? M.grass : laFloor('paving', {}, L.x0, L.z0), L.cx, 0.05, L.cz, { shadow: false });
        if (!lot.h) return;
        const mat = new THREE.MeshStandardMaterial({ color: lot.c, roughness: 0.78, metalness: lot.h > 30 ? 0.3 : 0.05 });
        if (typeof finishMaterial === 'function') {   // (every level: the drawn finish; photo sets only Medium/High)
          finishMaterial(mat, lot.h > 30 ? 'cladding' : 'plaster', { seed: lotIdx + 1 });
        }
        mat.userData.laTile = 4;
        const bw = L.w - 1, bd = L.d - 1;
        laBox(g, bw, lot.h, bd, mat, L.cx, lot.h / 2, L.cz);
        // architectural base plinth, corner pilasters, mid belt course, cornice + rooftop HVAC
        laBox(g, bw + 0.35, 0.65, bd + 0.35, M.concreteDark, L.cx, 0.325, L.cz, { shadow: false });
        laBox(g, bw + 0.5, 0.32, bd + 0.5, M.concreteDark, L.cx, lot.h + 0.16, L.cz);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          laBox(g, 0.42, lot.h, 0.42, M.concreteDark, L.cx + sx * (bw / 2 - 0.1), lot.h / 2, L.cz + sz * (bd / 2 - 0.1), { shadow: false });
        });
        // real storeys (LA_U units a metre): a 4 m ground floor, 3.4 m floors above (3.6 m in the towers)
        const GF = laM(4.0), SH = laM(3.4), SHT = laM(3.6);
        if (lot.h >= GF + 1 && lot.h <= 30) {
          laBox(g, bw + 0.22, 0.22, bd + 0.22, M.concreteDark, L.cx, GF, L.cz, { shadow: false });
        }
        laPolRooftopUnits(g, bw, bd, lot.h + 0.32, { cx: L.cx, cz: L.cz, count: Math.max(1, Math.floor(Math.max(bw, bd) / 16)) });
        laMassingRoof(g, M, L, bw, bd, lot.h + 0.32);
        if (lot.h > 30) {
          // a glass band every floor on the towers + night glow + mullions + ground lobby door
          const glass = laMaterials().glass;
          for (let y = laM(4.6) + SHT / 2; y < lot.h - 1; y += SHT) {
            laBox(g, L.w - 0.96, laM(1.6), L.d - 0.96, litWin, L.cx, y, L.cz, { shadow: false });
            laBox(g, L.w - 0.88, laM(1.8), L.d - 0.88, glass, L.cx, y, L.cz, { shadow: false });
          }
          const nx = Math.max(2, Math.floor(bw / 5.5)), nz = Math.max(2, Math.floor(bd / 5.5));
          for (let i = 1; i < nx; i++) {
            const mx = L.cx - bw / 2 + (bw * i) / nx;
            [-1, 1].forEach(sd => laBox(g, 0.16, lot.h - 3.6, 0.14, M.steel, mx, (lot.h + 3.6) / 2, L.cz + sd * (bd / 2 + 0.06), { shadow: false }));
          }
          for (let i = 1; i < nz; i++) {
            const mz = L.cz - bd / 2 + (bd * i) / nz;
            [-1, 1].forEach(sd => laBox(g, 0.14, lot.h - 3.6, 0.16, M.steel, L.cx + sd * (bw / 2 + 0.06), (lot.h + 3.6) / 2, mz, { shadow: false }));
          }
          // the lobby's sliding doors: 3.6 m wide, leaves 2.46 m high under a glass transom (3 m overall)
          laPolDoor(W, g, L.x0 + 0.42, 0, L.cz, -Math.PI / 2, { w: laM(3.6), h: laM(3.0), double: true, slide: true, frameMat: M.steel });
          laBox(g, 2.0, 0.16, laM(3.6) + 1.4, M.steel, L.x0 - 0.35, laM(3.0) + 0.3, L.cz, { shadow: false });
        } else {
          // real recessed storefront windows, upper-story windows on street sides, and framed double door
          const bays = Math.max(3, Math.floor((bd - 4) / 5.5));
          const midBay = Math.floor(bays / 2);
          for (let i = 0; i < bays; i++) {
            const bz = L.z0 + 3 + i * ((bd - 6) / Math.max(1, bays - 1));
            if (i === midBay) {
              // a 1.8 m double door, leaves 2.2 m high under a transom (2.7 m overall)
              laPolDoor(W, g, L.x0 + 0.44, 0, bz, -Math.PI / 2, { w: laM(1.8), h: laM(2.7), double: true, frameMat: M.steel });
            } else {
              laPolWindow(W, g, L.x0 + 0.46, laM(1.5), bz, -Math.PI / 2, 3.4, laM(2.2), { frameMat: M.steel, sillMat: M.concreteDark, litMat: litWin });
              laPolWindow(W, g, L.x1 - 0.46, laM(1.5), bz, Math.PI / 2, 3.0, laM(2.0), { frameMat: M.steel, sillMat: M.concreteDark, litMat: litWin });
            }
            // upper floors: one window a storey, in the middle of it
            for (let fy = GF + SH / 2; fy + laM(0.75) < lot.h - 0.3; fy += SH) {
              laPolWindow(W, g, L.x0 + 0.46, fy, bz, -Math.PI / 2, 2.8, laM(1.5), { frameMat: M.steel, sillMat: M.concreteDark, litMat: litWin });
              laPolWindow(W, g, L.x1 - 0.46, fy, bz, Math.PI / 2, 2.8, laM(1.5), { frameMat: M.steel, sillMat: M.concreteDark, litMat: litWin });
            }
          }
          laBox(g, 1.6, 0.12, bd - 2, M.canopy, L.x0 - 0.25, Math.min(laM(3.0), lot.h - 0.4), L.cz, { rz: 0.25 });
          // the north and south faces were blank: framed windows (frames, mullions, sills) on every storey, ground
          // floor included, about 5 m apart
          const nxw = Math.max(1, Math.floor((bw - 4) / laM(5)));
          for (let i = 0; i < nxw; i++) {
            const wx = L.x0 + 2 + (i + 0.5) * ((bw - 4) / nxw);
            for (let fy = laM(1.5); fy + laM(0.75) < lot.h - 0.3; fy += fy < GF ? GF + SH / 2 - laM(1.5) : SH) {
              const h = fy < GF ? laM(2.0) : laM(1.5);
              laPolWindow(W, g, wx, fy, L.z1 - 0.46, 0, 2.8, h, { frameMat: M.steel, sillMat: M.concreteDark, litMat: litWin });
              laPolWindow(W, g, wx, fy, L.z0 + 0.46, Math.PI, 2.8, h, { frameMat: M.steel, sillMat: M.concreteDark, litMat: litWin });
            }
          }
        }
      });
      laMergeStatic(g);
      W.group.add(g);
    }

// A flat commercial roof, real size (the sheets show no roofs; the realism standard): a 0.9 m parapet round the edge
// with a stone coping, a 0.9 m roof hatch with its lid, two mushroom vents and a plumbing stack; skylights (a
// row of glazed 1.5 x 3 m lights on upstands) only on large single-storey shops and sheds
function laMassingRoof(g, M, L, bw, bd, top) {
      laFlatRoof(g, { x0: L.cx - bw / 2, x1: L.cx + bw / 2, z0: L.cz - bd / 2, z1: L.cz + bd / 2, y: top, up: 0.9, deck: top > 30 ? M.roofGravel : M.roofDeck });
      laRoofPiece(g, 'hatch', L.cx - bw / 2 + laM(2.5), top + 0.02, L.cz - bd / 2 + laM(2.5));
      if (top - 0.32 <= laM(6.5) && bw * bd >= laM(20) * laM(20)) {
        const n = Math.max(2, Math.floor((bw - laM(6)) / laM(5))), up = laM(0.3);
        for (let i = 0; i < n; i++) {
          const sx = L.cx - bw / 2 + laM(3) + (i + 0.5) * ((bw - laM(6)) / n);
          if (laRoofPiece(g, 'skylight', sx, top + 0.02, L.cz - laM(2))) { laRoofPiece(g, 'skylight', sx, top + 0.02, L.cz + laM(2)); continue; }
          laBox(g, laM(1.7), up, laM(3.2), M.concreteDark, sx, top + up / 2, L.cz, { shadow: false });
          laBox(g, laM(1.5), laM(0.05), laM(3.0), M.glass, sx, top + up + laM(0.025), L.cz, { shadow: false });
        }
      }
    }

// A paved ground drawn back to the kerb of every street it would lie over (the downtown plaza lay two metres over Studio Way, zebra ends and all, and the
// Kuber that waited there stood on paving)
function laToKerb(W, q) {
      const S = W.streets, H = LA_ROAD_HALF, over = (a, b, c, d) => a < d && b > c; if (!S) return q;
      (S.vs || []).forEach(s => { if (!over(q.z0, q.z1, s.a, s.b)) return; if (s.x < (q.x0 + q.x1) / 2 && s.x + H > q.x0) q.x0 = s.x + H; else if (s.x > (q.x0 + q.x1) / 2 && s.x - H < q.x1) q.x1 = s.x - H; });
      (S.hs || []).forEach(s => { if (!over(q.x0, q.x1, s.a, s.b)) return; if (s.z < (q.z0 + q.z1) / 2 && s.z + H > q.z0) q.z0 = s.z + H; else if (s.z > (q.z0 + q.z1) / 2 && s.z - H < q.z1) q.z1 = s.z - H; });
      return q;
    }
// --- The walking network ---------------------------------------------------------------------------------
// Nodes { id, x, z, y } in LA-local units; edges both ways. Sidewalk corners at every crossing, points
// along each sidewalk, crosswalks over the streets, and places (doors) joined to the nearest sidewalk.
function laNavBuild(W) {
      const N = { nodes: [], adj: new Map(), byId: new Map() };
      const add = (x, z, y = LA_CURB, id = null) => { const n = { id: id || 'n' + N.nodes.length, x, z, y }; N.nodes.push(n); N.adj.set(n, []); if (id) N.byId.set(id, n); return n; };
      const link = (a, b) => { if (a === b) return; const d = Math.hypot(a.x - b.x, a.z - b.z); N.adj.get(a).push({ n: b, d }); N.adj.get(b).push({ n: a, d }); };
      const H = LA_ROAD_HALF + LA_WALK_W / 2, { hs, vs } = W.streets;
      // corner nodes at each crossing (NE, NW, SE, SW) and the crosswalks between them
      const corners = new Map();
      W.streets.crossings.forEach(c => {
        const k = `${c.x.toFixed(1)},${c.z.toFixed(1)}`;
        const q = {};
        [[-1, -1, 'nw'], [1, -1, 'ne'], [-1, 1, 'sw'], [1, 1, 'se']].forEach(([sx, sz, nm]) => { q[nm] = add(c.x + sx * H, c.z + sz * H); });
        link(q.nw, q.ne); link(q.sw, q.se); link(q.nw, q.sw); link(q.ne, q.se);
        corners.set(k, { c, q });
      });
      // along each street side: the corners in order, joined
      const sideLines = [];
      // (a street's end node only where no crossing street's road is: there its corner nodes end it)
      const inRoadX = x => vs.some(v => Math.abs(x - v.x) < LA_ROAD_HALF + LA_WALK_W / 2 + 0.5);
      const inRoadZ = z => hs.some(h => Math.abs(z - h.z) < LA_ROAD_HALF + LA_WALK_W / 2 + 0.5);
      hs.forEach(s => [-1, 1].forEach(sd => {
        const z = s.z + sd * H, list = inRoadX(s.a + 1) ? [] : [add(s.a + 1, z)];
        corners.forEach(({ c, q }) => { if (Math.abs(c.z - s.z) < 0.5) { list.push(sd < 0 ? q.nw : q.sw, sd < 0 ? q.ne : q.se); } });
        if (!inRoadX(s.b - 1)) list.push(add(s.b - 1, z));
        list.sort((a, b) => a.x - b.x);
        for (let i = 1; i < list.length; i++) link(list[i - 1], list[i]);
        sideLines.push({ axis: 'x', z, list });
      }));
      vs.forEach(s => [-1, 1].forEach(sd => {
        const x = s.x + sd * H, list = [];
        if (!inRoadZ(s.a + 1)) list.push(add(x, s.a + 1));
        if (!inRoadZ(s.b - 1)) list.push(add(x, s.b - 1));
        corners.forEach(({ c, q }) => { if (Math.abs(c.x - s.x) < 0.5) { list.push(sd < 0 ? q.nw : q.ne, sd < 0 ? q.sw : q.se); } });
        list.sort((a, b) => a.z - b.z);
        for (let i = 1; i < list.length; i++) link(list[i - 1], list[i]);
        sideLines.push({ axis: 'z', x, list });
      }));
      W.nav = N;
      W.navLines = sideLines;
      return N;
    }

// An extra walking line (the beach promenade, a pier deck...): nodes along the points, joined in order;
// each end (and any point within `join` of an existing node) is joined to the nearest network node
function laNavAddLine(W, pts, join = 9) {
      const N = W.nav, list = [];
      const link = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); N.adj.get(a).push({ n: b, d }); N.adj.get(b).push({ n: a, d }); };
      const old = N.nodes.slice();
      pts.forEach((p, i) => { const n = { id: 'line' + N.nodes.length, x: p.x, z: p.z, y: p.y !== undefined ? p.y : LA_CURB }; N.nodes.push(n); N.adj.set(n, []); if (list.length) link(list[list.length - 1], n); list.push(n); });
      list.forEach((n, i) => {
        let best = null, bd = Infinity;
        old.forEach(o => { const d = Math.hypot(o.x - n.x, o.z - n.z); if (d < bd) { bd = d; best = o; } });
        if (best && (bd < join || ((i === 0 || i === list.length - 1) && bd < join * 2.5))) link(n, best);
      });
      W.navLines.push({ axis: 'free', list });
      return list;
    }

// A place's door joins the network: a node at the door, one on the nearest sidewalk line, and (if the
// sidewalk line has no node there) the line is split so the walk follows the sidewalk
// (joined to the nearest line at its door, or at the point given as at: a place whose way in starts somewhere other
// than beside its door, e.g. a pier stall reached across the walkway, not from the line behind it)
function laNavPlace(W, id, door, via = [], at = door) {
      const N = W.nav;
      let best = null, bd = Infinity;
      W.navLines.forEach(L => {
        for (let i = 1; i < L.list.length; i++) {
          const a = L.list[i - 1], b = L.list[i];
          const ax = b.x - a.x, az = b.z - a.z, l2 = ax * ax + az * az || 1;
          const t = Math.max(0, Math.min(1, ((at.x - a.x) * ax + (at.z - a.z) * az) / l2));
          const x = a.x + ax * t, z = a.z + az * t, d = Math.hypot(at.x - x, at.z - z);
          if (d < bd) { bd = d; best = { L, i, x, z, t }; }
        }
      });
      const n = { id, x: door.x, z: door.z, y: door.y !== undefined ? door.y : LA_CURB };
      N.nodes.push(n); N.adj.set(n, []); N.byId.set(id, n);
      const link = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); N.adj.get(a).push({ n: b, d }); N.adj.get(b).push({ n: a, d }); };
      if (!best) return n;
      const a = best.L.list[best.i - 1], b = best.L.list[best.i];
      // (at the line's own height there: a pier deck's, a ramp's, not always the sidewalk's)
      const m = { id: id + ':walk', x: best.x, z: best.z, y: a.y + (b.y - a.y) * best.t };
      N.nodes.push(m); N.adj.set(m, []);
      // split a-b at m
      N.adj.set(a, N.adj.get(a).filter(e => e.n !== b));
      N.adj.set(b, N.adj.get(b).filter(e => e.n !== a));
      link(a, m); link(m, b);
      best.L.list.splice(best.i, 0, m);
      let prev = m;
      via.forEach((p, k) => { const v = { id: `${id}:via${k}`, x: p.x, z: p.z, y: p.y !== undefined ? p.y : LA_CURB }; N.nodes.push(v); N.adj.set(v, []); link(prev, v); prev = v; });
      link(prev, n);
      return n;
    }

// The shortest walk between two nodes (Dijkstra; the graph is small)
// Where something solid held him up a while ago (js/lalife.js laTurnBack) he goes another way, when there is one
function laNavShut(a, b) {
      const L = typeof laLifeNow !== 'undefined' && laLifeNow.shutAt; if (!L || !L.length) return 0;
      const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1;
      return L.some(q => { const k = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l)); return Date.now() - q.t < LA_SHUT_MS && Math.hypot(a.x + dx * k - q.x, a.z + dz * k - q.z) < 2.5; }) ? 400 : 0;
    }
function laNavPath(W, from, to) {
      const N = W.nav, dist = new Map(), prev = new Map(), open = new Set(N.nodes);
      N.nodes.forEach(n => dist.set(n, Infinity));
      dist.set(from, 0);
      while (open.size) {
        let u = null, ud = Infinity;
        open.forEach(n => { const d = dist.get(n); if (d < ud) { ud = d; u = n; } });
        if (!u || u === to) break;
        open.delete(u);
        N.adj.get(u).forEach(e => { if (!open.has(e.n)) return; const nd = ud + e.d + laNavShut(u, e.n); if (nd < dist.get(e.n)) { dist.set(e.n, nd); prev.set(e.n, u); } });
      }
      if (from !== to && !prev.has(to)) return null;
      const out = [to];
      for (let n = to; prev.has(n); n = prev.get(n)) out.unshift(prev.get(n));
      return out;
    }
// The node nearest an LA-local point
function laNavNearest(W, x, z) {
      let best = null, bd = Infinity;
      W.nav.nodes.forEach(n => { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } });
      return best;
    }

// The same for him where he stands: on the sidewalk only a node of the street will do (the Kuber let him out before the pier, the nearest node was on the
// studio lot behind its wall, and he walked face-first into it)
function laNavFrom(W, x, z) {
      if (!W.walkMap && W.streets && typeof laWalkMapBuild === 'function') laWalkMapBuild(W);
      if (!W.walkMap || laWalkKind(W, x, z) !== 1) return laNavNearest(W, x, z);
      let best = null, bd = Infinity;
      W.nav.nodes.forEach(n => { const d = Math.hypot(n.x - x, n.z - z); if (d < bd && Math.abs((n.y !== undefined ? n.y : LA_CURB) - LA_CURB) < 0.06 && laWalkKind(W, n.x, n.z) === 1) { bd = d; best = n; } });
      return best || laNavNearest(W, x, z);
    }

// --- The walkable map: where he may set foot, and finding his own way over it -----------------------------
// No preset walking lines on the ground: a grid (LA_WALK_CELL units) of the city's public ground, marked by rules:
//   1 sidewalk (between the kerb and the building line, LA_WALK_KERB clear of each edge),
//   2 a crosswalk (the only road he may step on: the painted zebra across the street at each crossing, laBuildStreets:
//     LA_XWALK_OFF from the crossing's middle, LA_XWALK_HALF either side),
//   0 everything else: the roads, the lots and buildings (he goes in only by their doors, laNavPlace's way in), the
//     station hall, a palm's or street light's foot, the sea and the hills (not on the grid at all).
// laWalkRoute finds the way over it (A*, his own choice of side: a lane he prefers and a little randomness, so the
// way varies), then straightens it to the lines he would really walk where nothing is in the way. A crossing is
// always walked kerb to kerb, straight over, so he still waits for the walk signal there (js/latraffic.js).
// The doors, the pier, the promenade and the footbridge stay on the walking network (laNav*): the grid only takes
// over the part of a way that is on the ground of the streets.
const LA_WALK_CELL = 1.6;      // one metre
const LA_WALK_KERB = 0.4;       // kept clear of the kerb's edge and the building line
const LA_XWALK_OFF = LA_ROAD_HALF + 1.3;   // the zebra's middle line, from the crossing's middle
const LA_XWALK_HALF = 1.0;      // half the zebra's width
function laWalkMapBuild(W) {
      const { hs, vs, crossings } = W.streets, R = LA_ROAD_HALF, SW = LA_WALK_W, C = LA_WALK_CELL;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      hs.forEach(s => { x0 = Math.min(x0, s.a); x1 = Math.max(x1, s.b); z0 = Math.min(z0, s.z - R - SW); z1 = Math.max(z1, s.z + R + SW); });
      vs.forEach(s => { z0 = Math.min(z0, s.a); z1 = Math.max(z1, s.b); x0 = Math.min(x0, s.x - R - SW); x1 = Math.max(x1, s.x + R + SW); });
      x0 = Math.floor(x0 - 2); z0 = Math.floor(z0 - 2);
      const nx = Math.ceil((x1 + 2 - x0) / C), nz = Math.ceil((z1 + 2 - z0) / C), N = nx * nz;
      const g = new Uint8Array(N), lat = new Uint8Array(N);
      const M = { x0, z0, nx, nz, cell: C, g, lat, free: new Uint8Array(N), freeAt: -1, gs: new Float32Array(N), from: new Int32Array(N), seen: new Uint32Array(N), stamp: 0, heap: new Int32Array(N + 1), hf: new Float32Array(N + 1) };
      const each = (ax, az, bx, bz, fn) => {
        // (the cells whose middles are inside)
        const i0 = Math.max(0, Math.ceil((ax - x0) / C - 0.5)), i1 = Math.min(nx - 1, Math.floor((bx - x0) / C - 0.5));
        const k0 = Math.max(0, Math.ceil((az - z0) / C - 0.5)), k1 = Math.min(nz - 1, Math.floor((bz - z0) / C - 0.5));
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) fn(k * nx + i, x0 + (i + 0.5) * C, z0 + (k + 0.5) * C);
      };
      // sidewalks (lat: 0 at the kerb .. 255 at the building line)
      const inner = R + LA_WALK_KERB, outer = R + SW - LA_WALK_KERB;
      const side = (d, idx) => { const a = Math.abs(d); if (a >= inner && a <= outer) { g[idx] = 1; lat[idx] = Math.round((a - inner) / (outer - inner) * 255); } };
      hs.forEach(s => each(s.a, s.z - outer, s.b, s.z + outer, (idx, x, z) => side(z - s.z, idx)));
      vs.forEach(s => each(s.x - outer, s.a, s.x + outer, s.b, (idx, x, z) => side(x - s.x, idx)));
      // the roads (where a sidewalk of a crossing street ran over one)
      hs.forEach(s => each(s.a - SW, s.z - inner, s.b + SW, s.z + inner, idx => { g[idx] = 0; }));
      vs.forEach(s => each(s.x - inner, s.a - SW, s.x + inner, s.b + SW, idx => { g[idx] = 0; }));
      // (Sunset Boulevard's mouth is a road too: he stood waiting out on it)
      crossings.forEach(c => { if (c.arms && c.arms.diag) each(c.x - inner, c.z - R - SW - 2, c.x + inner, c.z - inner, idx => { g[idx] = 0; }); });
      // the crosswalks: over each street at each crossing, on the line of the sidewalks' middles
      crossings.forEach(c => {
        [-1, 1].forEach(sd => {
          const o = LA_XWALK_OFF;
          each(c.x - inner, c.z + sd * o - LA_XWALK_HALF, c.x + inner, c.z + sd * o + LA_XWALK_HALF, idx => { if (!g[idx]) g[idx] = 2; });
          each(c.x + sd * o - LA_XWALK_HALF, c.z - inner, c.x + sd * o + LA_XWALK_HALF, c.z + inner, idx => { if (!g[idx]) g[idx] = 2; });
        });
      });
      // buildings and lots (never through a wall: only by a door), the station hall, the palms' and lights' feet
      const block = (ax, az, bx, bz) => each(ax, az, bx, bz, idx => { g[idx] = 0; });
      LA_LOTS.forEach(l => { const b = laLotLocal(l); if (b && b.w > 0 && b.d > 0) block(b.x0, b.z0, b.x1, b.z1); });
      const hall = W.station && W.station.hall;
      if (hall) block(hall.x0 - 0.3, hall.z0 - 0.3, hall.x1 + 0.3, hall.z1 + 0.3);
      (W.walkBlocks || []).forEach(b => block(b.x0, b.z0, b.x1, b.z1));
      // (a post's foot, 0.5 round, and a cell's half either side: no line between cell middles can brush it)
      const pr = 0.5 + C / 2;
      [...(W.palmSpots || []), ...(W.lampSpots || []), ...(W.postSpots || [])].forEach(p => block(p.x - pr, p.z - pr, p.x + pr, p.z + pr));
      W.walkMap = M;
      return M;
    }
function laWalkCellAt(M, x, z) {
      const i = Math.floor((x - M.x0) / M.cell), k = Math.floor((z - M.z0) / M.cell);
      return i < 0 || k < 0 || i >= M.nx || k >= M.nz ? -1 : k * M.nx + i;
    }
// Is this square of the map free of what is drawn there (js/solid.js, the one index of solid things)? Asked when a way comes by
// it and kept; the map itself only knows the lots, the posts and the kerbs. Until the index has been round the town once: yes.
function laWalkFree(M, c) {
      if (typeof solidRoom !== 'function' || window.KELO_SOLID_OFF || !(laWorld && laWorld.solidFrom) || solid.pass < laWorld.solidFrom + 2) return true;
      if (M.freeAt !== laWorld.solidFrom) { M.freeAt = laWorld.solidFrom; M.free.fill(0); }
      if (!M.free[c]) { const x = LA_ORIGIN.x + M.x0 + (c % M.nx + 0.5) * M.cell, z = LA_ORIGIN.z + M.z0 + (((c / M.nx) | 0) + 0.5) * M.cell, R = SOLID.R + 0.08; M.asked = (M.asked || 0) + 1; M.free[c] = solidRoom(solidStill(x, z, LA_CURB, R + 0.05), x, z, LA_CURB, R).d < R - 1e-3 ? 2 : 1; }
      return M.free[c] === 1;
    }
function laWalkKind(W, x, z) {
      const M = W.walkMap, c = M ? laWalkCellAt(M, x, z) : -1;
      return c < 0 ? 0 : M.g[c];
    }
// The nearest cell he may stand on (within r cells), or -1
function laWalkNearestCell(M, x, z, r = 6, kind = 1) {
      const c0 = laWalkCellAt(M, x, z);
      if (c0 >= 0 && M.g[c0] === kind) return c0;
      const ci = Math.floor((x - M.x0) / M.cell), ck = Math.floor((z - M.z0) / M.cell);
      let best = -1, bd = Infinity;
      for (let k = ck - r; k <= ck + r; k++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || k < 0 || i >= M.nx || k >= M.nz) continue;
        const c = k * M.nx + i;
        if (M.g[c] !== kind) continue;
        const d = (i - ci) * (i - ci) + (k - ck) * (k - ck);
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    }
// Straight from a to b over cells he may walk on (kinds: which; a crossing's cells only within one run)
function laWalkClear(M, ax, az, bx, bz, kind) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (M.cell * 0.4));
      for (let s = 0; s <= n; s++) {
        const c = laWalkCellAt(M, ax + (bx - ax) * s / n, az + (bz - az) * s / n);
        if (c < 0 || (M.g[c] !== kind && !(kind === 2 && M.g[c] === 1)) || (kind === 1 && !laWalkFree(M, c))) return false;
      }
      return true;
    }
// A* from (ax, az) to (bx, bz) over the walkable cells. opts.lane: the part of the sidewalk he keeps to (0 the kerb
// .. 1 the building line), opts.rnd: () => 0..1 for his small choices. LA-local points at the sidewalk's height, or
// null when there is no way.
function* laWalkRouteGen(W, ax, az, bx, bz, opts = {}) {
      const M = W.walkMap;
      if (!M) return null;
      const s = laWalkNearestCell(M, ax, az), t = laWalkNearestCell(M, bx, bz);
      if (s < 0 || t < 0) return null;
      const rnd = opts.rnd || Math.random, lane = opts.lane !== undefined ? opts.lane : 0.2 + 0.6 * rnd();
      const seed = Math.floor(rnd() * 1e9) >>> 0;
      const { nx, g, lat, gs, from, seen, heap, hf } = M;
      const stamp = M.stamp = (M.stamp + 1) >>> 0 || 1;
      const tx = t % nx, tz = (t / nx) | 0, D = Math.SQRT2;
      const h = c => { const dx = Math.abs(c % nx - tx), dz = Math.abs(((c / nx) | 0) - tz); return (dx + dz + (D - 2) * Math.min(dx, dz)) * 2.0; };   // (greedy: fast, and still his own way)
      // his preferences: off his lane costs a little more, and each cell a little noise of its own for this walk
      const cost = c => g[c] === 2 ? 1.0 : 1 + 0.9 * Math.abs(lat[c] / 255 - lane) + 0.3 * (((Math.imul(c ^ seed, 2654435761) >>> 0) % 1000) / 1000);
      // (where he stood before something shut a while ago costs so much that he takes another street or the other side, when there is one)
      const shut = (typeof laLifeNow !== 'undefined' && laLifeNow.shutAt || []).filter(q => Date.now() - q.t < LA_SHUT_MS), held = (x, z) => shut.some(q => Math.hypot(x - q.x, z - q.z) < 3);
      const dear = c => (shut.length && held(M.x0 + (c % nx + 0.5) * M.cell, M.z0 + (((c / nx) | 0) + 0.5) * M.cell) ? 60 : 0);
      let hn = 0;
      const push = (c, f) => { let i = ++hn; while (i > 1 && hf[i >> 1] > f) { heap[i] = heap[i >> 1]; hf[i] = hf[i >> 1]; i >>= 1; } heap[i] = c; hf[i] = f; };
      const pop = () => { const top = heap[1], lc = heap[hn], lf = hf[hn--]; let i = 1; for (;;) { let j = i * 2; if (j > hn) break; if (j < hn && hf[j + 1] < hf[j]) j++; if (hf[j] >= lf) break; heap[i] = heap[j]; hf[i] = hf[j]; i = j; } heap[i] = lc; hf[i] = lf; return top; };
      seen[s] = stamp; gs[s] = 0; from[s] = -1; push(s, h(s));
      const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, D], [1, -1, D], [-1, 1, D], [-1, -1, D]];
      let found = false, guard = 0;
      while (hn && guard++ < 400000) {
        // (a long search is spread over frames: laWalkWayAsync)
        if ((guard & 2047) === 0) yield;
        const c = pop();
        if (c === t) { found = true; break; }
        const ci = c % nx, ck = (c / nx) | 0, gc = gs[c];
        for (let q = 0; q < 8; q++) {
          const ni = ci + N8[q][0], nk = ck + N8[q][1];
          if (ni < 0 || nk < 0 || ni >= nx || nk >= M.nz) continue;
          const n = nk * nx + ni;
          if (!g[n] || (n !== t && !laWalkFree(M, n))) continue;
          if (M.asked > 8) { M.asked = 0; yield; }   // (each a look at all that stands round it: forty were 10 ms and more)
          // no cutting a corner past a blocked cell, and on to a crosswalk or off it only straight (never diagonally)
          if (q >= 4 && (!g[ck * nx + ni] || !g[nk * nx + ci] || g[n] !== g[c])) continue;
          const ng = gc + N8[q][2] * cost(n) + dear(n);
          if (seen[n] === stamp && ng >= gs[n]) continue;
          seen[n] = stamp; gs[n] = ng; from[n] = c; push(n, ng + h(n));
        }
      }
      if (!found) return null;
      const cells = [];
      for (let c = t; c >= 0; c = from[c]) cells.push(c);
      cells.reverse();
      const pt = c => ({ x: M.x0 + (c % nx + 0.5) * M.cell, z: M.z0 + (((c / nx) | 0) + 0.5) * M.cell, y: LA_CURB, kind: g[c] });
      // straightened, run by run (a crossing is its own run: from the last sidewalk cell before it to the first after)
      const out = [pt(cells[0])];
      let i = 0;
      while (i < cells.length - 1) {
        const k = g[cells[i + 1]] === 2 || g[cells[i]] === 2 ? 2 : 1;
        if (k === 2) {
          let j = i + 1;
          while (j < cells.length - 1 && g[cells[j]] === 2) j++;
          out.push(pt(cells[j]));
          i = j;
          continue;
        }
        let j = i + 1;
        const a = pt(cells[i]);
        while (j + 1 < cells.length && g[cells[j + 1]] === 1) { const b = pt(cells[j + 1]); if (!laWalkClear(M, a.x, a.z, b.x, b.z, 1)) break; j++; }
        out.push(pt(cells[j]));
        i = j;
      }
      return laWalkOwnLine(M, out, lane, rnd).map(p => ({ x: p.x, z: p.z, y: p.y }));
    }
// Along a long straight piece of sidewalk he keeps to his side of it (lane) and drifts a little, as people do. Pulled straight from corner to corner he
// walked the very same line every time. Only over free cells, and only where every step between is free
function laWalkOwnLine(M, pts, lane, rnd) {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
        if (L > 18 && laWalkClear(M, a.x, a.z, b.x, b.z, 1)) {
          const ux = dx / L, uz = dz / L, n0 = out.length;
          for (let s = 7 + 4 * rnd(); s < L - 7; s += 13 + 12 * rnd()) {
            const want = Math.max(0, Math.min(1, lane + 0.3 * (rnd() - 0.5))) * 255;
            let best = null, bd = Infinity;
            for (const sg of [1, -1]) for (let o = 0; o < 6; o += 0.4) {
              const x = a.x + ux * s - uz * o * sg, z = a.z + uz * s + ux * o * sg, c = laWalkCellAt(M, x, z);
              if (c < 0 || M.g[c] !== 1 || !laWalkFree(M, c)) break;
              const d = Math.abs(M.lat[c] - want) + o; if (d < bd) { bd = d; best = { x, z, y: LA_CURB, kind: 1 }; }
            }
            const p = out[out.length - 1];
            if (best && laWalkClear(M, p.x, p.z, best.x, best.z, 1)) out.push(best);
          }
          while (out.length > n0 && !laWalkClear(M, out[out.length - 1].x, out[out.length - 1].z, b.x, b.z, 1)) out.pop();
        }
        out.push(b);
      }
      return out;
    }
// A whole way to a place: the walking network's way (doors, pier, footbridge...), with each stretch of it that is on
// the streets' ground found afresh over the walkable map from where he is
function laWalkRoute(W, ax, az, bx, bz, opts = {}) { return laWalkRun(laWalkRouteGen(W, ax, az, bx, bz, opts)); }
function laWalkRun(gen) { for (;;) { const r = gen.next(); if (r.done) return r.value; } }
// The same, a slice at a time (about 2000 cells), with a frame between: no stall when he sets off
async function laWalkRunAsync(gen) {
      for (;;) {
        const t0 = performance.now();
        let r = gen.next();
        while (!r.done && performance.now() - t0 < 4) r = gen.next();
        if (r.done) return r.value;
        await new Promise(res => setTimeout(res, 0));
      }
    }
function laWalkWay(W, here, path, opts = {}) { return laWalkRun(laWalkWayGen(W, here, path, opts)); }
function laWalkWayAsync(W, here, path, opts = {}) { return laWalkRunAsync(laWalkWayGen(W, here, path, opts)); }
// He stands off the pavements (a yard, a car park, behind a shop) and the first point of his way is not in plain view: to the nearest pavement his own body can come to
// first, or to the nearest point of the walking network (inside the studio's wall there is no pavement), and on from there. The way began with a straight line to that point, through whatever stood there: behind the car showroom he went to and fro along its back wall for good, its
// front door his goal (BUG-737, the rule in js/findaway.js). null: in plain view, on another level, or no pavement he can come to; as ever then
const LA_OFF_STREET = { FAR: 170, MOST: 600000 };   // (from the middle of the studio lot it is 93 u to the first point of the network)
function* laWalkOffStreet(W, here, path) {
      const to = path[0], y = here.y !== undefined ? here.y : LA_CURB, O = LA_ORIGIN, a = { x: here.x + O.x, z: here.z + O.z }, b = { x: to.x + O.x, z: to.z + O.z }, M = W.walkMap;
      if (!M || typeof wayBodyKnows !== 'function' || !wayBodyKnows() || !W.solidFrom || solid.pass < W.solidFrom + 2 || Math.abs(y - LA_CURB) > 0.4 || Math.abs((to.y !== undefined ? to.y : LA_CURB) - y) > 0.4) return null;
      const far = Math.hypot(b.x - a.x, b.z - a.z); if (far < 2 || solidClear(solidStill((a.x + b.x) / 2, (a.z + b.z) / 2, y, far / 2 + 1).filter(r => !solidDoor(r.o)), a, b, y)) return null;
      const paved = p => { const x = p.x - O.x, z = p.z - O.z; return laWalkKind(W, x, z) === 1 && laWalkFree(M, laWalkCellAt(M, x, z)); }, goal = path[path.length - 1];
      const near = W.nav && W.nav.nodes ? W.nav.nodes.filter(n => Math.abs((n.y !== undefined ? n.y : LA_CURB) - y) < 0.3 && Math.hypot(n.x - here.x, n.z - here.z) < LA_OFF_STREET.FAR) : []; let on = null;
      const stop = p => { if (paved(p)) return 1; const n = near.find(q => Math.hypot(q.x + O.x - p.x, q.z + O.z - p.z) < 0.5); if (!n) return 0; near.splice(near.indexOf(n), 1); on = laNavPath(W, n, goal); return on ? 1 : 0; };
      stop.far = LA_OFF_STREET.FAR; stop.most = LA_OFF_STREET.MOST;
      const r = yield* solidWayOutSteps(a, y, [], stop), way = r && !r.through && r.way;
      return way && way.length && (on || paved(way[way.length - 1])) ? { way: way.map(q => ({ x: q.x - O.x, z: q.z - O.z, y: LA_CURB })), path: on } : null;
    }
function* laWalkWayGen(W, here, path, opts = {}) {
      if (!W.walkMap && W.streets) laWalkMapBuild(W);
      const onGround = n => Math.abs((n.y !== undefined ? n.y : LA_CURB) - LA_CURB) < 0.06 && laWalkKind(W, n.x, n.z) === 1;
      const pts = [];
      let runStart = laWalkKind(W, here.x, here.z) === 1 ? { x: here.x, z: here.z } : null;
      if (!runStart && path.length) { const off = yield* laWalkOffStreet(W, here, path); if (off) { pts.push(...off.way); const e = off.way[off.way.length - 1]; if (off.path) path = off.path; else runStart = { x: e.x, z: e.z }; } }
      function* flush(endNode) {
        if (!runStart) return true;
        const r = yield* laWalkRouteGen(W, runStart.x, runStart.z, endNode.x, endNode.z, opts);
        // A missing sidewalk route invalidates the entire trip, including any earlier legs.
        if (!r) return false;
        r.shift(); r.pop(); r.forEach(p => pts.push(p));
        runStart = null;
        return true;
      }
      for (let i = 0; i < path.length; i++) {
        const n = path[i];
        if (W.walkMap && onGround(n)) {
          if (!runStart) { runStart = { x: n.x, z: n.z }; pts.push({ x: n.x, z: n.z, y: n.y }); if (!path[i + 1] || !onGround(path[i + 1])) { runStart = null; continue; } }
          const next = path[i + 1];
          if (next && onGround(next)) continue;
          if (!(yield* flush(n))) return [];
        } else runStart = null;
        pts.push({ x: n.x, z: n.z, y: n.y });
      }
      return pts;
    }

LA_BUILDERS.push(function* laCityStreets(W) { yield* laBuildStreets(W); yield; laNavBuild(W); });
LA_BUILDERS.push(function laCityTrees(W) { laBuildStreetTrees(W); laBuildSignals(W); laBuildStreetFurniture(W); });

// Benches and litter bins along the sidewalks (instanced), fire hydrants, and a bus shelter on each long street
function laBuildStreetFurniture(W) {
      const M = laMaterials(), H = LA_ROAD_HALF, SW = LA_WALK_W, { hs, vs } = W.streets, spots = [], hydrants = [];
      const clear = (x, z) => !W.streets.crossings.some(c => Math.abs(c.x - x) < H + SW + 4 && Math.abs(c.z - z) < H + SW + 4);
      const sight = ['sunsetThreads', 'brightByte', 'casaLuz', 'starLane'].map(k => laLot(k)).filter(Boolean);
      const clearSight = (x, z) => !sight.some(l => Math.abs(x - l.cx) < laM(8) && z > l.z1 && z < l.z1 + laM(35));
      // (none before a shop's door: a bench there stands 5 to the side of it. Bright Byte's had its litter bin right in the way in)
      const mo = laLot('motors'), cars = mo && { x: mo.x0 + 46, z: mo.z0 };
      const beside = (x, z) => { const l = sight.find(q => Math.abs(x - q.cx) < 5 && z > q.z1 && z < q.z1 + laM(35)), d = l ? l.cx : cars && Math.abs(x - cars.x) < 5 && Math.abs(z - cars.z) < 5 ? cars.x : null; return d === null ? x : d + (x < d ? -5 : 5); };
      // (on the outer edge of the sidewalk, away from the line people walk)
      hs.forEach(s => [-1, 1].forEach(sd => {
        for (let x = s.a + 9; x < s.b - 4; x += laM(24)) { const z = s.z + sd * (H + SW - 0.6), at = beside(x, z); if (clear(at, z)) spots.push({ x: at, z, r: sd > 0 ? 0 : Math.PI }); }
        for (let x = s.a + 18; x < s.b - 6; x += laM(46)) { const z = s.z + sd * (H + 0.95); if (clear(x, z) && clearSight(x, z)) hydrants.push({ x, z, r: sd > 0 ? 0 : Math.PI }); }
      }));
      vs.forEach(s => [-1, 1].forEach(sd => {
        for (let z = s.a + 9; z < s.b - 4; z += laM(24)) { const x = s.x + sd * (H + SW - 0.6); if (clear(x, z)) spots.push({ x, z, r: sd > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
        for (let z = s.a + 18; z < s.b - 6; z += laM(46)) { const x = s.x + sd * (H + 0.95); if (clear(x, z)) hydrants.push({ x, z, r: sd > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
      }));
      // (kept off by the walking map, as the palms' and lights' feet are: only the middles of its squares were looked at, and his line from one to
      // the next brushed a bench or its bin. m: his half width and half a square)
      const keep = (p, x0, z0, x1, z1) => { const m = 0.3 + LA_WALK_CELL / 2, c = Math.round(Math.cos(p.r)), s = Math.round(Math.sin(p.r)), xs = [x0 * c + z0 * s, x1 * c + z1 * s], zs = [z0 * c - x0 * s, z1 * c - x1 * s];
        (W.walkBlocks = W.walkBlocks || []).push({ x0: p.x + Math.min(...xs) - m, x1: p.x + Math.max(...xs) + m, z0: p.z + Math.min(...zs) - m, z1: p.z + Math.max(...zs) + m }); };
      spots.forEach(p => keep(p, -1.6, -0.4, 3.01, 0.4));
      (W.postSpots = W.postSpots || []).push(...hydrants);
      // real park-bench sizes: seat top 0.47 m, back to 0.9 m, armrests 0.64 m (benches were 0.66 m to the seat)
      const seat = new THREE.BoxGeometry(2.0, 0.08, 0.5).translate(0, 0.43, 0), back = new THREE.BoxGeometry(2.0, 0.4, 0.06).translate(0, 0.7, -0.22);
      const legs = laMergeGeos([
        new THREE.BoxGeometry(0.12, 0.39, 0.44).translate(-0.82, 0.195, 0),
        new THREE.BoxGeometry(0.12, 0.39, 0.44).translate(0.82, 0.195, 0),
        new THREE.BoxGeometry(0.08, 0.08, 0.46).translate(-0.82, 0.6, 0),
        new THREE.BoxGeometry(0.08, 0.08, 0.46).translate(0.82, 0.6, 0)
      ]);
      const bin = laMergeGeos([
        new THREE.CylinderGeometry(0.28, 0.24, 0.75, 10).translate(1.6, 0.375, 0),   // a litter bin about 1 m tall
        new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(1.6, 0.75, 0)
      ]);
      const wood = M.boardwalk, metal = new THREE.MeshStandardMaterial({ color: 0x2f3b36, roughness: 0.6, metalness: 0.4 });
      const parts = [[seat, wood], [back, wood], [legs, metal], [bin, metal]].map(([geo, mat]) => new THREE.InstancedMesh(geo, mat, spots.length));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(LA_U, LA_U, LA_U), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((p, i) => { q.setFromAxisAngle(up, p.r); m4.compose(v.set(p.x, LA_CURB, p.z), q, sc); parts.forEach(m => m.setMatrixAt(i, m4)); });
      parts.forEach(m => { m.castShadow = true; m.receiveShadow = true; W.group.add(m); });
      // fire hydrants (instanced: 1 draw call)
      if (hydrants.length) {
        const hydGeo = laMergeGeos([
          new THREE.CylinderGeometry(0.16, 0.19, 0.68, 10).translate(0, 0.34, 0),
          new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10).translate(0, 0.68, 0),
          new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.73, 0),
          new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8).rotateZ(Math.PI / 2).translate(0, 0.5, 0)
        ]);
        const hydMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.35 });
        const hydMesh = new THREE.InstancedMesh(hydGeo, hydMat, hydrants.length);
        hydrants.forEach((p, i) => { q.setFromAxisAngle(up, p.r); m4.compose(v.set(p.x, LA_CURB + laGroundLocal(p.x, p.z), p.z), q, sc); hydMesh.setMatrixAt(i, m4); });
        hydMesh.castShadow = true; hydMesh.receiveShadow = true;
        W.group.add(hydMesh);
      }
      // bus shelters (one per long street, mid-block, with lit ad panel + route pole)
      const g = new THREE.Group();
      const adGlow = laPolNightMat(W, { color: 0xe0f2fe, emissive: 0xbae6fd, on: 1.1, day: 0.1 });
      hs.forEach(s => {
        const x = (s.a + s.b) / 2 + 7, z = s.z + H + SW - 0.6;
        // real size: 2.3 m clear under the canopy (3.68 units over the sidewalk), a 0.45 m bench seat
        const canopyU = LA_CURB + 3.68;
        keep({ x, z, r: 0 }, -1.9, -0.65, 2.26, 0.75);
        laBox(g, 3.8, 0.12, 1.5, M.canopy, x, canopyU + 0.06, z);
        laBox(g, 3.6, canopyU - LA_CURB - 0.2, 0.06, M.glass, x, (canopyU + LA_CURB + 0.2) / 2, z + 0.68, { shadow: false });
        [-1.7, 1.7].forEach(dx => laBox(g, 0.1, canopyU - LA_CURB, 0.1, M.steel, x + dx, (canopyU + LA_CURB) / 2, z + 0.6));
        laBox(g, 2.6, 0.08, 0.45, M.steel, x, LA_CURB + 0.68, z + 0.4);
        // lit ad box on the side
        laBox(g, 0.2, 2.2, 1.35, M.steel, x - 1.75, 1.45, z + 0.05);
        laBox(g, 0.24, 1.7, 1.0, adGlow, x - 1.75, 1.45, z + 0.05, { shadow: false });
        // bus stop pole + flag
        laCyl(g, 0.05, 0.06, 3.3, M.steel, x + 2.2, 1.65, z - 0.2, 8);
        const sg = laSignPlane('BUS', 0.85, 0.45, { bg: '#1d4ed8' }); sg.position.set(x + 2.2, 2.95, z - 0.14); g.add(sg);
      });
      laMergeStatic(g);
      W.group.add(g);
    }

// Traffic signals on the corners of every crossing: a pole, a mast arm over the lanes, a signal head
// whose red and green lamps alternate cleanly between the N-S and E-W axes
function laBuildSignals(W) {
      const M = laMaterials(), cs = W.streets.crossings, n = cs.length * 4, H = LA_ROAD_HALF + LA_WALK_W - 0.6;
      if (!n) return;
      const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 8).translate(0, 2.6, 0), M.steel, n);
      const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 3.6).translate(0, 5.0, 1.8), M.steel, n);
      const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 1.0, 0.35).translate(0, 4.5, 3.4), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 }), n);
      const redNS = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a2a, emissiveIntensity: 0.05 });
      const greenNS = new THREE.MeshStandardMaterial({ color: 0x003000, emissive: 0x22ff66, emissiveIntensity: 1.6 });
      const redEW = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a2a, emissiveIntensity: 1.6 });
      const greenEW = new THREE.MeshStandardMaterial({ color: 0x003000, emissive: 0x22ff66, emissiveIntensity: 0.05 });
      const amberNS = new THREE.MeshStandardMaterial({ color: 0x402800, emissive: 0xffa500, emissiveIntensity: 0.05 });
      const amberEW = new THREE.MeshStandardMaterial({ color: 0x402800, emissive: 0xffa500, emissiveIntensity: 0.05 });
      const lampGeoR = new THREE.SphereGeometry(0.11, 8, 6).translate(-0.2, 4.8, 3.4);
      const lampGeoA = new THREE.SphereGeometry(0.11, 8, 6).translate(-0.2, 4.5, 3.4);
      const lampGeoG = new THREE.SphereGeometry(0.11, 8, 6).translate(-0.2, 4.2, 3.4);
      const half = n / 2;
      const lampR_NS = new THREE.InstancedMesh(lampGeoR, redNS, half);
      const lampG_NS = new THREE.InstancedMesh(lampGeoG, greenNS, half);
      const lampR_EW = new THREE.InstancedMesh(lampGeoR, redEW, half);
      const lampG_EW = new THREE.InstancedMesh(lampGeoG, greenEW, half);
      const lampA_NS = new THREE.InstancedMesh(lampGeoA, amberNS, half);
      const lampA_EW = new THREE.InstancedMesh(lampGeoA, amberEW, half);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(LA_U, LA_U, LA_U), up = new THREE.Vector3(0, 1, 0);
      let i = 0, iNS = 0, iEW = 0;
      cs.forEach(c => [[-1, -1, 0], [1, -1, -Math.PI / 2], [1, 1, Math.PI], [-1, 1, Math.PI / 2]].forEach(([sx, sz, r], k) => {
        q.setFromAxisAngle(up, r);
        m4.compose(v.set(c.x + sx * H, LA_CURB, c.z + sz * H), q, sc);
        pole.setMatrixAt(i, m4); arm.setMatrixAt(i, m4); head.setMatrixAt(i, m4);
        (W.postSpots = W.postSpots || []).push({ x: v.x, z: v.z });   // (laWalkMapBuild: his way round a corner brushed the pole)
        if (k % 2 === 0) { lampR_NS.setMatrixAt(iNS, m4); lampA_NS.setMatrixAt(iNS, m4); lampG_NS.setMatrixAt(iNS, m4); iNS++; }
        else { lampR_EW.setMatrixAt(iEW, m4); lampA_EW.setMatrixAt(iEW, m4); lampG_EW.setMatrixAt(iEW, m4); iEW++; }
        i++;
      }));
      [pole, arm, head].forEach(m => { m.castShadow = true; W.group.add(m); });
      [lampR_NS, lampA_NS, lampG_NS, lampR_EW, lampA_EW, lampG_EW].forEach(m => { m.castShadow = false; W.group.add(m); });
      // The cycle: each way 12 s green, 3 s amber (about the 3 s used for 50 km/h streets), then 2 s with both
      // red (a car turning through on the last of the amber clears the crossing) before the other way goes.
      // W.signalNs / W.signalEw: 'green' | 'amber' | 'red', read by the drivers and walkers (js/latraffic.js)
      const G = 12, A = 3, R = 2, cycle = 2 * (G + A + R);
      const lamp = (m, on) => { m.emissiveIntensity = on ? 1.6 : 0.05; };
      let lastNs = '', lastEw = '';
      W.signalNs = 'green'; W.signalEw = 'red';
      W.ticks.push(t => {
        const k = t % cycle;
        const ns = k < G ? 'green' : k < G + A ? 'amber' : 'red';
        const k2 = k - (G + A + R);
        const ew = k2 >= 0 && k2 < G ? 'green' : k2 >= G && k2 < G + A ? 'amber' : 'red';
        if (ns === lastNs && ew === lastEw) return;
        lastNs = ns; lastEw = ew;
        W.signalNs = ns; W.signalEw = ew;
        lamp(greenNS, ns === 'green'); lamp(amberNS, ns === 'amber'); lamp(redNS, ns === 'red');
        lamp(greenEW, ew === 'green'); lamp(amberEW, ew === 'amber'); lamp(redEW, ew === 'red');
      });
    }
LA_BUILDERS.push(function laCityHills(W) { laBuildHills(W); });
