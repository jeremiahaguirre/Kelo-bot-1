// Kelo-bot-1 — js/lapaving.js
// What lies on LA's streets, squares and lots (BUG-732): concrete gutters with their inlets, covers, repairs, tyre marks and oil
// where cars stop, stop lines, the studio's walks and its backlot street, dry planting in the medians. All real size, flat on the
// ground: every mark is one square of one painted picture (laGroundSheet), all of them one drawing. Nobody walks into any of it.

// Road paint: thermoplastic worn by tyres, chipped away here and there (one picture, 2.4 m of it)
let laPaintWorn = null;
function laRoadPaint(color) {
      if (!laPaintWorn) {
        const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), I = x.createImageData(N, N);
        const n = (u, v, m, s) => { u *= m; v *= m; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (p, q) => laLandHash((p % m) + 131 * s, q % m), f = a * a * (3 - 2 * a), k = b * b * (3 - 2 * b); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - k) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * k; };
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const u = i / N, v = j / N, chip = n(u, v, 64, 1) * 0.5 + n(u, v, 24, 2) * 0.3 + n(u, v, 6, 3) * 0.35, dirt = 0.86 + 0.14 * n(u, v, 10, 4) - 0.1 * n(u, v, 90, 5), k = (j * N + i) * 4;
          I.data[k] = 255 * dirt; I.data[k + 1] = 253 * dirt; I.data[k + 2] = 247 * dirt; I.data[k + 3] = 255 * Math.max(0, Math.min(1, (chip - 0.33) * 9));
        }
        x.putImageData(I, 0, 0);
        laPaintWorn = new THREE.CanvasTexture(c); laPaintWorn.wrapS = laPaintWorn.wrapT = THREE.RepeatWrapping; laPaintWorn.anisotropy = 8;
        if (typeof keloPictureTexture === 'function') keloPictureTexture(laPaintWorn);
      }
      const m = new THREE.MeshStandardMaterial({ color, map: laPaintWorn, alphaTest: 0.4, roughness: 0.86 });
      Object.assign(m.userData, { laTile: 2.4 * LA_U, finish: 'road paint', lookWear: true, lookWeather: 'none (road paint)' });
      return m;
    }

// The marks, 4 by 4 squares in one picture: [square, width, length in metres]
const LA_MARKS = { cover: [0, 0.92, 0.92], grate: [1, 0.95, 0.6], skid: [2, 1.9, 7], drips: [3, 1.1, 3.4], patch: [4, 2.2, 3], turn: [5, 6, 6], valve: [6, 0.34, 0.34], stain: [7, 1.6, 1.6], trench: [8, 1.1, 9], wear: [9, 0.75, 1] };
let laGroundSheetPicture = null;   // (painted once, kept between visits)
function laGroundSheet() {
      const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 4; const x = c.getContext('2d'); let seed = 97; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const cell = (n, draw) => { x.save(); x.beginPath(); x.rect((n % 4) * S, (n >> 2) * S, S, S); x.clip(); x.translate((n % 4) * S, (n >> 2) * S); draw(); x.restore(); };
      const grit = (x0, y0, w, h, n, dark, light, a) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${r() < 0.5 ? dark : light},${a * r()})`; const s = 1 + r() * 2; x.fillRect(x0 + r() * w, y0 + r() * h, s, s); } };
      const soft = (cx, cy, rad, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.6})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); };
      cell(0, () => { // a cast-iron cover in its ring, set in a concrete collar
        x.fillStyle = 'rgba(118,114,106,1)'; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); grit(20, 20, 216, 216, 900, '70,68,64', '160,156,148', 0.5);
        x.fillStyle = '#26241f'; x.beginPath(); x.arc(128, 128, 101, 0, 7); x.fill(); x.fillStyle = '#57524a'; x.beginPath(); x.arc(128, 128, 97, 0, 7); x.fill(); x.fillStyle = '#2a2722'; x.beginPath(); x.arc(128, 128, 88, 0, 7); x.fill();
        x.save(); x.beginPath(); x.arc(128, 128, 85, 0, 7); x.clip(); x.fillStyle = '#4d4942'; x.fillRect(0, 0, S, S); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.fillStyle = (i + j) % 2 ? '#645e54' : '#3a362f'; x.fillRect(44 + i * 10.6, 44 + j * 10.6, 8.4, 8.4); } x.restore();
        [[-60, 0], [60, 0]].forEach(([a]) => { x.fillStyle = '#15130f'; x.fillRect(128 + a - 6, 122, 12, 12); }); });
      cell(1, () => { // a gully grate: bars across a dark box
        x.fillStyle = '#4b473f'; x.fillRect(4, 4, 248, 248); x.fillStyle = '#0c0b0a'; x.fillRect(16, 20, 224, 216); for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#5e584d' : '#554f45'; x.fillRect(18 + i * 17.6, 20, 8.5, 216); } x.fillStyle = '#5a5449'; x.fillRect(16, 120, 224, 14); grit(10, 200, 236, 40, 160, '96,78,52', '130,112,80', 0.8); });
      cell(2, () => { // braked here: two tyres' rubber, darkest where it stopped, gone where it began
        [40, 216].forEach((cx, k) => { for (let y = 0; y < S; y += 2) { const t = y / S, a = (0.42 + 0.1 * k) * Math.pow(1 - t, 0.8) * Math.min(1, y / 8); [-15, -7, 1, 9].forEach(o => { x.fillStyle = `rgba(14,13,13,${a * (0.65 + r() * 0.5)})`; x.fillRect(cx + o + 2 * Math.sin(y / 60 + k), y, 6.6, 2.4); }); } }); });
      cell(3, () => { for (let i = 0; i < 46; i++) { const t = r(); soft(128 + (r() - 0.5) * 70 * (0.6 + t), 26 + t * 204, 6 + r() * 22, '18,16,15', 0.1 + r() * 0.2); } });
      // A repair some years old: the same asphalt a shade darker, bleached and worn by the wheels, its saw cut sealed long ago; the
      // tar is thin, grey, gone here and there, and has crept a little to either side. (One flat dark sheet read as a hole by evening)
      const patch = (w0, e) => {
        const L = S - 2 * e, wob = k => [0, 1, 2, 3].map(q => 1.4 * Math.sin(k * 0.21 + q * 2 + e) + 0.8 * Math.sin(k * 0.53 + q));
        x.fillStyle = 'rgba(62,61,59,0.3)'; x.fillRect(e, e, L, L); for (let i = 0; i < 26; i++) soft(e + r() * L, e + r() * L, 20 + r() * 46, r() < 0.55 ? '122,119,112' : '48,47,46', 0.1 + r() * 0.1);
        grit(e, e, L, L, 4200, '40,40,40', '138,135,128', 0.34);
        for (let pass = 0; pass < 3; pass++) for (let q = 0; q < 4; q++) for (let k = 0; k < L; k += 3) { const w = wob(k)[q] + (r() - 0.5) * 1.6, gone = Math.sin(k * 0.07 + q * 1.9 + pass) + Math.sin(k * 0.19 + q * 4.1) > 0.75, a = pass === 2 ? 0.34 : 0.13, t = pass === 2 ? w0 * 0.55 : w0 * 1.5; if (gone) continue;
          x.fillStyle = `rgba(38,37,36,${a * (0.6 + 0.6 * r())})`; const at = [[e + k, e + w], [S - e + w, e + k], [S - e - k, S - e + w], [e + w, S - e - k]][q]; x.fillRect(at[0] - (q % 2 ? t / 2 : 1.6), at[1] - (q % 2 ? 1.6 : t / 2), q % 2 ? t : 3.4, q % 2 ? 3.4 : t); } };
      cell(4, () => patch(4, 8));
      cell(5, () => { [[232, 0.26], [150, 0.2]].forEach(([rad, a]) => { for (let i = 0; i < 200; i++) { const q = i / 199, w = q * Math.PI / 2; x.fillStyle = `rgba(15,14,14,${a * Math.sin(Math.PI * q) * (0.6 + r() * 0.5)})`; for (let o = 0; o < 9; o += 3) x.fillRect(Math.cos(w) * (rad + o), Math.sin(w) * (rad + o), 3, 3); } }); });
      cell(6, () => { x.fillStyle = '#7b766b'; x.fillRect(0, 0, S, S); x.fillStyle = '#2c2924'; x.fillRect(26, 26, 204, 204); x.fillStyle = '#5a554b'; x.fillRect(36, 36, 184, 184); for (let i = 0; i < 6; i++) { x.fillStyle = '#38342d'; x.fillRect(46, 50 + i * 28, 164, 10); } });
      cell(7, () => { for (let i = 0; i < 16; i++) soft(70 + r() * 116, 70 + r() * 116, 24 + r() * 40, '22,19,17', 0.12); });
      cell(8, () => patch(3, 12));
      cell(9, () => { for (let i = 0; i < S; i++) { x.fillStyle = `rgba(16,17,18,${0.17 * Math.pow(Math.sin(Math.PI * i / S), 1.4)})`; x.fillRect(i, 0, 1, S); } });
      return c;
    }
// All marks as one shape. list: [kind, x, y, z, turn, width factor = 1, length factor = 1] (LA-local; its length along z before turning)
function laMarksMesh(list) {
      const n = list.length, P = new Float32Array(n * 12), N = new Float32Array(n * 12), T = new Float32Array(n * 8), I = new Uint32Array(n * 6);
      list.forEach(([kind, x, y, z, a, kw = 1, kl = 1], i) => {
        const [sq, w, l] = LA_MARKS[kind], hw = w * kw * LA_U / 2, hl = l * kl * LA_U / 2, c = Math.cos(a), s = Math.sin(a), u0 = (sq % 4) / 4 + 0.004, v1 = 1 - (sq >> 2) / 4 - 0.004, d = 0.242;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => { const dx = p * hw, dz = q * hl, o = i * 4 + k; P.set([x + c * dx + s * dz, y, z - s * dx + c * dz], o * 3); N.set([0, 1, 0], o * 3); T.set([u0 + (p + 1) / 2 * d, v1 - (q + 1) / 2 * d], o * 2); });
        I.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
      const t = new THREE.CanvasTexture(laGroundSheetPicture || (laGroundSheetPicture = laGroundSheet())); t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
      const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      Object.assign(mat.userData, { finish: 'ground marks', lookWear: true, lookWeather: 'none (ground)', solidPass: 'marks on the ground' });
      const m = new THREE.Mesh(g, mat); m.name = 'la-ground-marks'; m.receiveShadow = true; m.userData.laKeep = true; m.userData.solidPass = 'marks on the ground'; m.raycast = () => {};
      return m;
    }

function* laBuildPaving(W) {
      const M = laMaterials(), g = new THREE.Group(), S = W.streets; if (!S) return;
      g.name = 'la-paving'; g.userData.solidPass = 'flat on the ground';
      const H = LA_ROAD_HALF, SW = LA_WALK_W, SP = laStreetsPlan(), strips = laWalkStrips(SP), marks = [], flat = { shadow: false }, put = (...m) => marks.push(m), h = (i, k) => laLandHash(i * 7 + 3, k * 13 + 1);
      const near = (list, k, v) => list.reduce((a, b) => (Math.abs(b[k] - v) < Math.abs(a[k] - v) ? b : a)), Y = 0.0635;
      // the gutter: a concrete pan 0.45 m wide at the foot of the kerb, its joints with the pavement's; an inlet by each corner
      const pan = laFloor('concrete', { size: [3, 3], color: 0x99948a, wear: 0.7, stains: 0.6 }), gw = laM(0.45);
      let id = 0;
      strips.h.forEach(q => { const s = near(SP.hs, 'z', q.z), sd = Math.sign(q.z - s.z), z = s.z + sd * (H - gw / 2); laBox(g, q.x1 - q.x0, 0.008, gw, pan, (q.x0 + q.x1) / 2, 0.063, z, flat); id++;
        if (q.x1 - q.x0 > 40) [q.x0 + 5.5, q.x1 - 5.5].forEach(x => put('grate', x, 0.069, z, 0, 1, 0.74)); });
      strips.v.forEach(q => { const s = near(SP.vs, 'x', q.x), sd = Math.sign(q.x - s.x), x = s.x + sd * (H - gw / 2); laBox(g, gw, 0.008, q.z1 - q.z0, pan, x, 0.063, (q.z0 + q.z1) / 2, flat); id++;
        if (q.z1 - q.z0 > 40) [q.z0 + 5.5, q.z1 - 5.5].forEach(z => put('grate', x, 0.069, z, Math.PI / 2, 1, 0.74)); });
      yield;
      // along each street: worn lanes, covers in the wheels' middle, repairs, an old trench, oil down the lanes' middles
      const street = (len, at, turn, seed) => {
        [-3, -1, 1, 3].forEach(k => [-1, 1].forEach(w => { const [x, z] = at(len / 2, k * H / 4 + w * laM(0.85)); put('wear', x, Y - 0.001, z, turn, 1, len / LA_U); }));
        for (let i = 0, s = 9; s < len - 8; i++, s += 21 + h(seed + i, 1) * 26) {
          const lane = [-3, -1, 1, 3][Math.floor(h(seed + i, 2) * 4)] * H / 4, k = h(seed + i, 3), [x, z] = at(s, lane);
          if (SP.crossings.some(c => Math.hypot(c.x - x, c.z - z) < H + 9)) continue;   // (the crossings have their own, below)
          if (k < 0.34) put('cover', x, Y + 0.002, z, h(i, 4) * 6);
          else if (k < 0.62) put('patch', x, Y, z, turn, 0.7 + h(i, 5) * 0.6, 0.6 + h(i, 6) * 1.2);
          else if (k < 0.72) put('trench', x, Y, z, turn + Math.PI / 2, 1, 0.9);
          else if (k < 0.86) { const [vx, vz] = at(s, lane * 0.6); put('valve', vx, Y + 0.002, vz, turn); }
          else put('stain', x, Y + 0.001, z, k * 40, 1 + k);
        }
      };
      SP.hs.forEach((s, i) => street(s.b - s.a, (a, o) => [s.a + a, s.z + o], Math.PI / 2, i * 50 + 5));
      SP.vs.forEach((s, i) => street(s.b - s.a, (a, o) => [s.x + o, s.a + a], 0, i * 50 + 305));
      yield;
      // at the crossings: a stop line for those who come up to it, the rubber and the drips of all who stood there, turning tyres
      const line = H - laM(0.6), at = H + 2.3 + laM(1.2);
      SP.crossings.forEach((c, n) => {
        [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]].forEach(([arm, ax, az], k) => {
          if (!c.arms[arm] || (c.arms.diag && arm === 'n')) return;
          const side = ax ? { x: 0, z: ax } : { x: -az, z: 0 };   // (driving on the right: whoever comes in has the kerb on this side)
          const spot = (out, o) => [c.x + ax * out + side.x * o, c.z + az * out + side.z * o], turn = ax ? Math.PI / 2 : 0;
          const [lx, lz] = spot(at, line / 2 + 0.25);
          laBox(g, ax ? laM(0.35) : line, 0.012, ax ? line : laM(0.35), M.paint, lx, 0.067, lz, flat);
          [H / 4, H * 3 / 4].forEach((o, q) => { const [x, z] = spot(at + laM(2.6), o); put('drips', x, Y + 0.001, z, turn); if (h(n * 4 + k, q) < 0.42) { const [u, v] = spot(at + laM(4.2), o); put('skid', u, Y + 0.0015, v, ax > 0 ? Math.PI / 2 : ax < 0 ? -Math.PI / 2 : az > 0 ? 0 : Math.PI, 1, 0.7 + h(n, k + q) * 0.7); } });
        });
        put('cover', c.x + 2.2, Y + 0.002, c.z - 3.1, n); for (let q = 0; q < 4; q++) if (h(n, q + 9) < 0.5) put('turn', c.x + Math.cos(q * Math.PI / 2 + 0.8) * 4.6, Y + 0.0012, c.z + Math.sin(q * Math.PI / 2 + 0.8) * 4.6, q * Math.PI / 2);
      });
      yield;
      laPaveStudio(W, g, M, put);
      yield;
      g.add(laMarksMesh(marks));
      yield* laMergeStaticSteps(g);
      W.group.add(g);
      yield;
      laPlantMedians(W);
    }
LA_BUILDERS.push(laBuildPaving);

// The studio lot (js/lastudio.js builds what stands on it): slabs to walk on from the gate to the two doors, the backlot's street
// with its pavements, crossings and centre line, a drain down each yard, marks where the trucks and cars stand
function laPaveStudio(W, g, M, put) {
      const N = laLot('studioNorth'), L = laLot('studioSouth'), gx = laSheet(965, 0).x, flat = { shadow: false }, y = 0.1, Y = 0.1045, h = (i, k) => laLandHash(i * 5 + 11, k * 17 + 2);
      const walk = laFloor('paving', { color: 0xb7b0a3, wear: 0.6 }), edge = laFloor('cast', { color: 0x9c978d }), swale = laFloor('concrete', { size: [3, 3], color: 0x99948a, wear: 0.7, stains: 0.6 });
      const slab = (x0, x1, z0, z1, mat = walk, up = 0.012) => laBox(g, x1 - x0, up, z1 - z0, mat, (x0 + x1) / 2, y + up / 2, (z0 + z1) / 2, flat);
      const st = W.studio || {}, box = q => (q && q.g ? new THREE.Box3().setFromObject(q.g) : null), of = box(st.offices), co = box(st.costume), o = W.group.position;
      // (the yard behind the gate: the drive stays asphalt, a walk of slabs with a kerb line on either side of it)
      const xa = of ? of.max.x - o.x + 0.3 : N.x0 + 95, xb = co ? co.min.x - o.x - 0.3 : N.x1 - 66, za = 3.5, zb = N.z1 - 0.6;
      if (xb - xa > 20) [[xa, gx - 5.4], [gx + 5.4, xb]].forEach(([a, b], i) => { if (b - a < 2) return; slab(a, b, za, zb); slab(i ? a - laM(0.15) : b, i ? a : b + laM(0.15), za, zb, edge, 0.016); });
      put('grate', gx, Y + 0.001, zb - 3.2, 0, 3.2, 0.5);
      const B = st.backlot;
      if (B) {
        const zs = Object.values(B.fronts).map(f => f.z), z0 = Math.min(...zs) + 1.0, z1 = Math.max(...zs) - 1.0, x0 = B.bl.x0 - 2, x1 = B.bl.x1 + 2, w = laM(2.6), cz = (z0 + z1) / 2, half = laM(4.2), road = laFloor('asphalt', { color: 0x6f6e6b });
        [[z0, z0 + w], [z1 - w, z1]].forEach(([a, b], i) => { slab(x0, x1, a, b); const k = i ? a : b; slab(x0, x1, k - (i ? laM(0.15) : 0), k + (i ? 0 : laM(0.15)), edge, 0.016); });
        slab(x0 - 14, x1 + 6, cz - half, cz + half, road, 0.022);   // (1.4 cm over the lot, the paint and the marks over it: from afar thinner layers tore each other)
        const over = [x0 + 30, x1 - 30];
        for (let x = x0 - 10; x < x1 + 4; x += laM(4)) if (!over.some(c => Math.abs(c - x) < laM(2.6))) laBox(g, laM(1.6), 0.012, laM(0.1), M.lineYellow, x, y + 0.028, cz, flat);
        over.forEach(cx => { for (let k = -half + 0.7; k < half - 0.4; k += laM(0.9)) laBox(g, laM(2.4), 0.012, laM(0.45), M.paint, cx, y + 0.028, cz + k, flat); });
        for (let i = 0; i < 9; i++) { const x = x0 + 8 + i * (x1 - x0 - 16) / 8, s = i % 2 ? 1 : -1; put(['patch', 'drips', 'cover', 'skid', 'stain'][i % 5], x, y + 0.027, cz + s * half * 0.45, Math.PI / 2, 1, 0.8 + h(i, 1) * 0.5); }
      }
      // the yards: shallow concrete drains, repairs, the ways the trucks turn
      [[N.x0 + 16, N.x1 - 3, N.z0 + 5.5], [L.x0 + 3, L.x1 - 3, L.z0 + 21]].forEach(([a, b, z], k) => { slab(a, b, z - laM(0.45), z + laM(0.45), swale, 0.006); for (let x = a + 12; x < b; x += 46) put('grate', x, Y + 0.004, z, 0); for (let i = 0; i < 12; i++) { const x = a + 6 + h(i, k) * (b - a - 12), q = i % 4; put(['patch', 'stain', 'turn', 'trench'][q], x, Y + 0.0005 * q, z + (k ? -1 : 1) * (4 + h(i, k + 3) * 8), h(i, k + 5) * (q === 0 || q === 3 ? 0 : 6), 1, 0.7 + h(i, 8) * 0.6); } });
      // before each stage: a walk between two white lines, the doors' ground hatched, tyres and drips where the trucks load
      [[690, 820], [843, 970], [995, 1120]].forEach(([p, q], i) => {
        const x0 = laSheet(p, 0).x, x1 = laSheet(q, 0).x, z = laSheet(0, 1000).z, cx = (x0 + x1) / 2 - 2;
        [z - laM(4.6), z - laM(6.4)].forEach(k => laBox(g, x1 - x0, 0.012, laM(0.1), M.paint, (x0 + x1) / 2, y + 0.006, k, flat));
        for (let k = -4; k <= 4; k++) laBox(g, laM(0.12), 0.012, laM(2.3), M.lineYellow, cx + k * laM(0.85), y + 0.006, z - laM(8.4), { shadow: false, ry: 0.7 });
        put('drips', cx - 1.2, Y, z - laM(11), 0); put('skid', cx, Y + 0.0006, z - laM(12), 0, 1, 1.1); put('turn', cx + 9 - i * 6, Y + 0.0003, z - laM(14), i * 1.4);
      });
      // the parking bays along the west wall: oil where the engines stand
      for (let i = 0; i < 9; i++) put('stain', N.x0 + 7.5 + h(i, 2) * 1.5, 0.1415, N.z0 + 6 + i * 13.2, i, 0.8);
    }

// The medians: crushed stone and dry-country plants, as southern California plants them (sage, buckwheat, tufts of oats; it was a
// lawn with green boxes)
function laPlantMedians(W) {
      if (!W.medians || typeof laScrubPlant !== 'function' || !LA_SCRUB_KIT.geo) return;
      const list = [], n = LA_MEDIAN.palmEvery; let i = 0;
      W.medians.forEach(p => { for (let x = p.x0 + 1.4; x < p.x1 - 1.2; x += 1.5 + laLandHash(i, 5) * 1.6, i++) {
        const l = p.x1 - p.x0, k = Math.max(1, Math.floor(l / n)), palm = Math.abs(((x - p.x0) / l * k) % 1 - 0.5) * l / k < 1.1; if (palm) continue;
        const t = laLandHash(i, 9), kind = t < 0.3 ? 'sage' : t < 0.58 ? 'buck' : 'grass';
        list.push({ kind, x, z: p.z + (laLandHash(i, 3) - 0.5) * 0.7, y: LA_CURB + 0.05, a: t * 40, s: kind === 'grass' ? 0.8 + t * 0.4 : 0.5 + laLandHash(i, 7) * 0.22 });
      } });
      laScrubPlant(W, W.group, list);
    }
