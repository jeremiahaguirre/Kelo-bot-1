// Kelo-bot-1 — js/lacity.js
// LA's streets and blocks, laid out from sheet C-102 (see js/lamap.js for the sheet-to-world rule):
// the boulevards and avenues with sidewalks, crosswalks, palms and street lights; the beach promenade;
// the Hollywood Hills with the sign across the north; a massing for every lot that a detailed builder
// (js/la*.js) hasn't replaced. And the walking network Kelo-1 uses in LA (laNav*): sidewalk corners,
// crosswalks, and the doors of the places he goes, joined into a graph he finds his way on.

const LA_ROAD_HALF = 11.6;     // half a four-lane street: 2 lanes of 3.5 m each way + gutter (7.25 m = 11.6 units)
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

// --- Streets ----------------------------------------------------------------------------------------
function laBuildStreets(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-streets';
      const H = LA_ROAD_HALF, SW = LA_WALK_W, C = LA_CURB;
      const hs = LA_STREETS.h.map(s => ({ ...s, z: laSheet(0, s.y).z, a: laSheet(s.x0, 0).x, b: laSheet(s.x1, 0).x }));
      const vs = LA_STREETS.v.map(s => ({ ...s, x: laSheet(s.x, 0).x, a: laSheet(0, s.y0).z, b: laSheet(0, s.y1).z }));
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
      const crossings = [];
      hs.forEach(h => vs.forEach(v => { if (v.x > h.a - 1 && v.x < h.b + 1 && h.z > v.a - 1 && h.z < v.b + 1) crossings.push({ x: v.x, z: h.z }); }));
      W.streets.crossings = crossings;
      const nearX = (x, z) => crossings.some(c => Math.abs(c.x - x) < H + SW + 1 && Math.abs(c.z - z) < H + 0.5);
      const nearZ = (x, z) => crossings.some(c => Math.abs(c.z - z) < H + SW + 1 && Math.abs(c.x - x) < H + 0.5);
      hs.forEach(s => {
        for (let x = s.a + 1; x < s.b - 1; x += 3) {
          if (nearX(x, s.z)) continue;
          [-0.12, 0.12].forEach(o => laBox(g, 2.9, 0.012, 0.1, M.yellow, x + 1.5, 0.066, s.z + o, { shadow: false }));
          if ((x | 0) % 6 < 3) [-1, 1].forEach(sd => laBox(g, 1.6, 0.012, 0.1, M.paint, x + 1.5, 0.066, s.z + sd * H / 2, { shadow: false }));
        }
      });
      vs.forEach(s => {
        for (let z = s.a + 1; z < s.b - 1; z += 3) {
          if (nearZ(s.x, z)) continue;
          [-0.12, 0.12].forEach(o => laBox(g, 0.1, 0.012, 2.9, M.yellow, s.x + o, 0.066, z + 1.5, { shadow: false }));
          if ((z | 0) % 6 < 3) [-1, 1].forEach(sd => laBox(g, 0.1, 0.012, 1.6, M.paint, s.x + sd * H / 2, 0.066, z + 1.5, { shadow: false }));
        }
      });
      // zebra crossings on all four sides of each crossing
      crossings.forEach(c => {
        [-1, 1].forEach(sd => {
          for (let k = -H + 0.5; k < H - 0.3; k += 1.0) {
            laBox(g, 0.55, 0.014, 2.0, M.paint, c.x + k + 0.25, 0.068, c.z + sd * (H + 1.3), { shadow: false });
            laBox(g, 2.0, 0.014, 0.55, M.paint, c.x + sd * (H + 1.3), 0.068, c.z + k + 0.25, { shadow: false });
          }
        });
      });
      // sidewalks: a raised strip along both sides of each street, with a curb; cut at crossings
      const walkH = (x0, x1, z) => { if (x1 - x0 > 0.2) laBox(g, x1 - x0, C, SW, M.sidewalk, (x0 + x1) / 2, C / 2, z); };
      const walkV = (z0, z1, x) => { if (z1 - z0 > 0.2) laBox(g, SW, C, z1 - z0, M.sidewalk, x, C / 2, (z0 + z1) / 2); };
      hs.forEach(s => [-1, 1].forEach(sd => {
        const z = s.z + sd * (H + SW / 2);
        const cuts = vs.filter(v => v.x > s.a && v.x < s.b && s.z > v.a - H && s.z < v.b + H).map(v => v.x).sort((a, b) => a - b);
        let x = s.a;
        cuts.forEach(cx => { walkH(x, cx - H - 2.3, z); x = cx + H + 2.3; });
        walkH(x, s.b, z);
      }));
      vs.forEach(s => [-1, 1].forEach(sd => {
        const x = s.x + sd * (H + SW / 2);
        const cuts = hs.filter(h => h.z > s.a && h.z < s.b && s.x > h.a - H && s.x < h.b + H).map(h => h.z).sort((a, b) => a - b);
        let z = s.a;
        cuts.forEach(cz => { walkV(z, cz - H - 2.3, x); z = cz + H + 2.3; });
        walkV(z, s.b, x);
      }));
      // Hollywood Boulevard: the wide pedestrian Walk of Fame in front of the shops (stars in the paving)
      const hb = { a: laSheet(688, 266), b: laSheet(1572, 372) };
      laBox(g, hb.b.x - hb.a.x, C, hb.b.z - hb.a.z, M.sidewalk, (hb.a.x + hb.b.x) / 2, C / 2, (hb.a.z + hb.b.z) / 2);
      const starTex = laStarTexture(), starMat = new THREE.MeshStandardMaterial({ map: starTex, roughness: 0.35, metalness: 0.2 });
      const stars = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), starMat, 80);
      const m4 = new THREE.Matrix4();
      let n = 0;
      for (let x = hb.a.x + 1.5; x < hb.b.x - 1 && n < 80; x += 2.4) {
        if (Math.abs(x - laSheet(1230, 0).x) < H + 1) continue;
        m4.makeTranslation(x, C + 0.006, hb.a.z + (hb.b.z - hb.a.z) * 0.72);
        stars.setMatrixAt(n++, m4);
      }
      stars.count = n;
      stars.receiveShadow = true;
      g.add(stars);
      W.walkOfFame = { x0: hb.a.x, x1: hb.b.x, z0: hb.a.z, z1: hb.b.z };
      // the beach promenade (a boardwalk along the top of the sand) and the street back from the beach
      const pr = { x0: laSheet(318, 0).x, x1: laSheet(345, 0).x, z0: laSheet(0, 380).z, z1: laSheet(0, 1450).z };
      laBox(g, pr.x1 - pr.x0, 0.2, pr.z1 - pr.z0, M.boardwalk, (pr.x0 + pr.x1) / 2, laGroundLocal(pr.x1, 0) + 0.1, (pr.z0 + pr.z1) / 2);
      W.promenade = pr;
      laMergeStatic(g);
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
      const clear = (x, z) => !W.streets.crossings.some(c => Math.abs(c.x - x) < H + SW + 2.5 && Math.abs(c.z - z) < H + SW + 2.5);
      hs.forEach(s => [-1, 1].forEach(sd => { for (let x = s.a + 4; x < s.b - 2; x += 9.5) { const z = s.z + sd * (H + 0.55); if (clear(x, z)) (Math.round(x / 9.5) % 3 === 1 ? lamps : spots).push({ x, z, r: sd > 0 ? 0 : Math.PI }); } }));
      vs.forEach(s => [-1, 1].forEach(sd => { for (let z = s.a + 4; z < s.b - 2; z += 9.5) { const x = s.x + sd * (H + 0.55); if (clear(x, z)) (Math.round(z / 9.5) % 3 === 1 ? lamps : spots).push({ x, z, r: sd > 0 ? -Math.PI / 2 : Math.PI / 2 }); } }));
      // the tall palms of Sunset Boulevard
      LA_STREETS.diag.forEach(d => {
        const a = laSheet(...d.a), b = laSheet(...d.b), l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
        for (let s = 6; s < l - 4; s += 8) [-1, 1].forEach(sd => spots.push({ x: a.x + (b.x - a.x) * s / l + nx * sd * (H + 1.2), z: a.z + (b.z - a.z) * s / l + nz * sd * (H + 1.2), tall: 1.35 }));
      });
      W.palmSpots = spots;
      laPalms(W, spots);
      laStreetLamps(W, lamps);
    }

// Fan palms: an instanced trunk (a slightly curved tapered column) and an instanced crown of fronds
function laPalms(W, spots) {
      const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 1, 7, 6).translate(0, 0.5, 0);
      const p = trunkGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.4) * 0.12); }
      trunkGeo.computeVertexNormals();
      const frond = new THREE.BufferGeometry();
      const verts = [], N = 11;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        // a long drooping leaf: base, two sides, a tip that hangs down
        const L = 2.6, w = 0.42, droop = -1.1;
        const pts = [[0, 0, 0], [L * 0.5, 0.25, -w], [L * 0.5, 0.25, w], [L, droop, 0]];
        const rot = ([x, y, z]) => [x * ca - z * sa, y, x * sa + z * ca];
        const [b0, s1, s2, tip] = pts.map(rot);
        verts.push(...b0, ...s1, ...tip, ...b0, ...tip, ...s2);
      }
      frond.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      frond.computeVertexNormals();
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.95 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f7d34, roughness: 0.8, side: THREE.DoubleSide });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length), crowns = new THREE.InstancedMesh(frond, leafMat, spots.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((sp, i) => {
        const h = (9.5 + ((i * 37) % 7) * 0.6) * (sp.tall || 1), y = laGroundLocal(sp.x, sp.z) + LA_CURB;
        q.setFromAxisAngle(up, i * 1.7);
        m4.compose(v.set(sp.x, y, sp.z), q, s.set(1, h, 1)); trunks.setMatrixAt(i, m4);
        m4.compose(v.set(sp.x + Math.sin(h * 1.4) * 0.12, y + h, sp.z), q, s.set(1, 1, 1)); crowns.setMatrixAt(i, m4);
      });
      trunks.castShadow = crowns.castShadow = true;
      trunks.receiveShadow = true;
      W.group.add(trunks, crowns);
    }

// Street lights: a slim pole with an arm and a lamp that glows after dark (W.nightMats)
function laStreetLamps(W, spots) {
      const M = laMaterials();
      const pole = new THREE.CylinderGeometry(0.07, 0.1, 6.2, 8).translate(0, 3.1, 0);
      const arm = new THREE.BoxGeometry(1.6, 0.08, 0.08).translate(0.8, 6.1, 0);
      const head = new THREE.BoxGeometry(0.6, 0.12, 0.28).translate(1.55, 6.02, 0);
      const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd9a0, emissiveIntensity: 0 });
      W.nightMats = W.nightMats || [];
      W.nightMats.push({ mat: lampMat, on: 2.4 });
      const meshes = [new THREE.InstancedMesh(pole, M.steel, spots.length), new THREE.InstancedMesh(arm, M.steel, spots.length), new THREE.InstancedMesh(head, lampMat, spots.length)];
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((sp, i) => {
        q.setFromAxisAngle(up, sp.r);
        m4.compose(v.set(sp.x, LA_CURB + laGroundLocal(sp.x, sp.z), sp.z), q, s);
        meshes.forEach(m => m.setMatrixAt(i, m4));
      });
      meshes.forEach(m => { m.castShadow = true; W.group.add(m); });
    }

// --- The hills and the sign ------------------------------------------------------------------------------
function laBuildHills(W) {
      const g = new THREE.Group();
      g.name = 'la-hills';
      // scrub and a few trees on the slopes
      const bushGeo = new THREE.IcosahedronGeometry(1, 0), bushMat = new THREE.MeshStandardMaterial({ color: 0x6b7a3e, roughness: 1, flatShading: true });
      const n = 260, bushes = new THREE.InstancedMesh(bushGeo, bushMat, n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
      let k = 0;
      for (let i = 0; i < 2000 && k < n; i++) {
        const px = 380 + ((i * 7919) % 1600), py = 10 + ((i * 104729) % 150);
        if (py > LA_PLAN.hillsFoot - 10) continue;
        const p = laSheet(px, py), y = laGroundLocal(p.x, p.z), r = 0.6 + ((i * 31) % 10) / 10;
        q.setFromEuler(new THREE.Euler(0, i, 0));
        m4.compose(v.set(p.x, y + r * 0.3, p.z), q, s.set(r * 1.4, r, r * 1.2));
        bushes.setMatrixAt(k++, m4);
      }
      bushes.count = k;
      bushes.castShadow = true;
      g.add(bushes);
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
        // (the hyphen is a short, solid block at mid-height)
        if (ch === '-') x.fillRect(i * 256 + 48, 170, 160, 70); else x.fillText(ch, i * 256 + 128, 360, 250);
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
// One block letter as an extruded shape, from a small stroke font (no font files)
function laLetterMesh(ch, w, h, depth, mat) {
      // strokes on a 4 x 6 grid
      const S = {
        H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], O: [[0, 0, 4, 0], [0, 6, 4, 6], [0, 0, 0, 6], [4, 0, 4, 6]],
        L: [[0, 0, 0, 6], [0, 0, 4, 0]], Y: [[0, 6, 2, 3], [4, 6, 2, 3], [2, 3, 2, 0]], W: [[0, 6, 1, 0], [1, 0, 2, 3], [2, 3, 3, 0], [3, 0, 4, 6]],
        D: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]]
      }[ch] || [];
      const g = new THREE.Group(), sx = w / 4, sy = h / 6, t = Math.min(w, h) * 0.2;
      S.forEach(([x0, y0, x1, y1]) => {
        const ax = x0 * sx - w / 2, ay = y0 * sy, bx = x1 * sx - w / 2, by = y1 * sy, l = Math.hypot(bx - ax, by - ay);
        const m = new THREE.Mesh(new THREE.BoxGeometry(l + t, t, depth), mat);
        m.position.set((ax + bx) / 2, (ay + by) / 2, 0);
        m.rotation.z = Math.atan2(by - ay, bx - ax);
        m.castShadow = true;
        g.add(m);
      });
      return g;
    }

// --- Massings for the lots no detailed builder has done yet -----------------------------------------------
function laBuildMassings(W) {
      const M = laMaterials(), g = new THREE.Group();
      g.name = 'la-massings';
      W.done = W.done || {};
      LA_LOTS.forEach(lot => {
        if (W.done[lot.key]) return;
        const L = laLotLocal(lot);
        // the lot's paving
        laBox(g, L.w, 0.1, L.d, lot.key === 'park' ? M.grass : M.concrete, L.cx, 0.05, L.cz, { shadow: false });
        if (!lot.h) return;
        const mat = new THREE.MeshStandardMaterial({ color: lot.c, roughness: 0.7, metalness: lot.h > 30 ? 0.3 : 0.05 });
        laBox(g, L.w - 1, lot.h, L.d - 1, mat, L.cx, lot.h / 2, L.cz);
        if (lot.h > 30) {
          // a glass band every floor on the towers
          const glass = laMaterials().glass;
          for (let y = 4; y < lot.h - 1; y += 3.4) laBox(g, L.w - 0.9, 1.6, L.d - 0.9, glass, L.cx, y, L.cz, { shadow: false });
        }
      });
      laMergeStatic(g);
      W.group.add(g);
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
      hs.forEach(s => [-1, 1].forEach(sd => {
        const z = s.z + sd * H, list = [add(s.a + 1, z)];
        corners.forEach(({ c, q }) => { if (Math.abs(c.z - s.z) < 0.5) { list.push(sd < 0 ? q.nw : q.sw, sd < 0 ? q.ne : q.se); } });
        list.push(add(s.b - 1, z));
        list.sort((a, b) => a.x - b.x);
        for (let i = 1; i < list.length; i++) link(list[i - 1], list[i]);
        sideLines.push({ axis: 'x', z, list });
      }));
      vs.forEach(s => [-1, 1].forEach(sd => {
        const x = s.x + sd * H, list = [add(x, s.a + 1), add(x, s.b - 1)];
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
function laNavPlace(W, id, door, via = []) {
      const N = W.nav;
      let best = null, bd = Infinity;
      W.navLines.forEach(L => {
        for (let i = 1; i < L.list.length; i++) {
          const a = L.list[i - 1], b = L.list[i];
          const ax = b.x - a.x, az = b.z - a.z, l2 = ax * ax + az * az || 1;
          const t = Math.max(0, Math.min(1, ((door.x - a.x) * ax + (door.z - a.z) * az) / l2));
          const x = a.x + ax * t, z = a.z + az * t, d = Math.hypot(door.x - x, door.z - z);
          if (d < bd) { bd = d; best = { L, i, x, z }; }
        }
      });
      const n = { id, x: door.x, z: door.z, y: door.y !== undefined ? door.y : LA_CURB };
      N.nodes.push(n); N.adj.set(n, []); N.byId.set(id, n);
      const link = (a, b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); N.adj.get(a).push({ n: b, d }); N.adj.get(b).push({ n: a, d }); };
      if (!best) return n;
      const a = best.L.list[best.i - 1], b = best.L.list[best.i];
      const m = { id: id + ':walk', x: best.x, z: best.z, y: LA_CURB };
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
function laNavPath(W, from, to) {
      const N = W.nav, dist = new Map(), prev = new Map(), open = new Set(N.nodes);
      N.nodes.forEach(n => dist.set(n, Infinity));
      dist.set(from, 0);
      while (open.size) {
        let u = null, ud = Infinity;
        open.forEach(n => { const d = dist.get(n); if (d < ud) { ud = d; u = n; } });
        if (!u || u === to) break;
        open.delete(u);
        N.adj.get(u).forEach(e => { if (!open.has(e.n)) return; const nd = ud + e.d; if (nd < dist.get(e.n)) { dist.set(e.n, nd); prev.set(e.n, u); } });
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

LA_BUILDERS.push(function laCityStreets(W) { laBuildStreets(W); laNavBuild(W); });
LA_BUILDERS.push(function laCityTrees(W) { laBuildStreetTrees(W); laBuildSignals(W); laBuildStreetFurniture(W); });

// Benches and litter bins along the sidewalks (instanced), and a bus shelter on each long street
function laBuildStreetFurniture(W) {
      const M = laMaterials(), H = LA_ROAD_HALF, SW = LA_WALK_W, { hs, vs } = W.streets, spots = [];
      const clear = (x, z) => !W.streets.crossings.some(c => Math.abs(c.x - x) < H + SW + 4 && Math.abs(c.z - z) < H + SW + 4);
      // (on the outer edge of the sidewalk, away from the line people walk)
      hs.forEach(s => [-1, 1].forEach(sd => { for (let x = s.a + 9; x < s.b - 4; x += 19) { const z = s.z + sd * (H + SW - 0.35); if (clear(x, z)) spots.push({ x, z, r: sd > 0 ? 0 : Math.PI }); } }));
      vs.forEach(s => [-1, 1].forEach(sd => { for (let z = s.a + 9; z < s.b - 4; z += 19) { const x = s.x + sd * (H + SW - 0.35); if (clear(x, z)) spots.push({ x, z, r: sd > 0 ? -Math.PI / 2 : Math.PI / 2 }); } }));
      const seat = new THREE.BoxGeometry(2.0, 0.08, 0.5).translate(0, 0.62, 0), back = new THREE.BoxGeometry(2.0, 0.5, 0.06).translate(0, 0.95, -0.22), legs = new THREE.BoxGeometry(1.8, 0.6, 0.4).translate(0, 0.3, 0);
      const bin = new THREE.CylinderGeometry(0.28, 0.24, 0.95, 10).translate(1.6, 0.48, 0);
      const wood = M.boardwalk, metal = new THREE.MeshStandardMaterial({ color: 0x2f3b36, roughness: 0.6, metalness: 0.4 });
      const parts = [[seat, wood], [back, wood], [legs, metal], [bin, metal]].map(([geo, mat]) => new THREE.InstancedMesh(geo, mat, spots.length));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
      spots.forEach((p, i) => { q.setFromAxisAngle(up, p.r); m4.compose(v.set(p.x, LA_CURB, p.z), q, sc); parts.forEach(m => m.setMatrixAt(i, m4)); });
      parts.forEach(m => { m.castShadow = true; m.receiveShadow = true; W.group.add(m); });
      // bus shelters (one per long street, mid-block)
      const g = new THREE.Group();
      hs.forEach(s => { const x = (s.a + s.b) / 2 + 7, z = s.z + H + SW - 0.6; laBox(g, 3.6, 0.1, 1.4, M.canopy, x, 2.7, z); laBox(g, 3.6, 2.4, 0.06, M.glass, x, 1.4, z + 0.68, { shadow: false }); [-1.7, 1.7].forEach(dx => laBox(g, 0.1, 2.6, 0.1, M.steel, x + dx, 1.4, z + 0.6)); laBox(g, 2.6, 0.08, 0.45, M.steel, x, LA_CURB + 0.55, z + 0.4); const sg = laSignPlane('BUS', 0.8, 0.4, { bg: '#1d4ed8' }); sg.position.set(x + 1.9, 2.4, z - 0.2); g.add(sg); });
      laMergeStatic(g);
      W.group.add(g);
    }

// Traffic signals on the corners of every crossing: a pole, a mast arm over the lanes, a signal head
// with its red and green lamps lit (decoration; the cars' own rule is one car in a crossing at a time)
function laBuildSignals(W) {
      const M = laMaterials(), cs = W.streets.crossings, n = cs.length * 4, H = LA_ROAD_HALF + LA_WALK_W - 0.6;
      const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 8).translate(0, 2.6, 0), M.steel, n);
      const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 3.6).translate(0, 5.0, 1.8), M.steel, n);
      const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 1.0, 0.35).translate(0, 4.5, 3.4), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 }), n);
      const red = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a2a, emissiveIntensity: 1.6 }), green = new THREE.MeshStandardMaterial({ color: 0x003000, emissive: 0x22ff66, emissiveIntensity: 1.6 });
      const lampR = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6).translate(-0.2, 4.8, 3.4), red, n), lampG = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6).translate(-0.2, 4.2, 3.4), green, n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
      let i = 0;
      cs.forEach(c => [[-1, -1, 0], [1, -1, -Math.PI / 2], [1, 1, Math.PI], [-1, 1, Math.PI / 2]].forEach(([sx, sz, r]) => {
        q.setFromAxisAngle(up, r);
        m4.compose(v.set(c.x + sx * H, LA_CURB, c.z + sz * H), q, sc);
        [pole, arm, head, lampR, lampG].forEach(m => m.setMatrixAt(i, m4));
        i++;
      }));
      [pole, arm, head, lampR, lampG].forEach(m => { m.castShadow = m !== lampR && m !== lampG; W.group.add(m); });
    }
LA_BUILDERS.push(function laCityHills(W) { laBuildHills(W); });
