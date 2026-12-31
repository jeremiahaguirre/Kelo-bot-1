// Kelo-bot-1 — js/lafronts.js
// What the four Hollywood shop fronts (js/lahollywood.js) are made of and how they are lit after dark: real surfaces from
// js/surfaces.js at real size, hand-painted tiles, sign boards lit by gooseneck lamps, neon letters bent from tube, and the
// light those lamps throw on the wall. That light is one joined mesh a shop, not real lights: it costs one draw call by
// night and none by day. Metres come in through laM (js/lahollywood.js).

// A surface of js/surfaces.js for LA's joined meshes (laMergeStatic lays it out at real size: userData.laTile)
function laFrMat(W, key, color, extra = {}) {
      const all = W.frMats || (W.frMats = new Map()), id = key + '|' + color + '|' + JSON.stringify(extra);
      if (all.has(id)) return all.get(id);
      const m = new THREE.MeshStandardMaterial({ color, ...extra });
      if (typeof surfaceDress === 'function') { surfaceDress(m, key); m.userData.laTile = SURFACES[key].tile * LA_U; }
      m.userData.keepLook = true; m.userData.finish = m.userData.finish || key;
      all.set(id, m);
      return m;
    }
// One night material for every lamp of a kind (each lamp its own material was a draw call each)
function laFrGlow(W, opts) {
      const all = W.frMats || (W.frMats = new Map()), id = 'glow|' + JSON.stringify(opts);
      if (!all.has(id)) { const m = laPolNightMat(W, opts); m.userData.finish = 'lamp'; all.set(id, m); }   // (smooth glass: no plaster grain from js/lamap.js)
      return all.get(id);
    }

// Hand-painted glazed wall tiles, 15 cm square with 5 mm joints, two designs in turn (drawn here, our own pattern);
// the picture is 4 x 4 tiles = 0.6 m
const LA_FR_TILE = 0.15;
function laFrTiles(W) {
      if (W.frTiles) return W.frTiles;
      const S = 512, n = 4, q = S / n, c = document.createElement('canvas'); c.width = c.height = S;
      const x = c.getContext('2d'), disc = (px, py, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill(); };
      x.fillStyle = '#b9ad97'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const cx = (i + 0.5) * q, cy = (j + 0.5) * q, a = (i + j) % 2, k = 236 + ((i * 7 + j * 3) % 5) * 3;
        x.save(); x.beginPath(); x.rect(i * q + 2, j * q + 2, q - 4, q - 4); x.clip();
        x.fillStyle = `rgb(${k},${k - 8},${k - 28})`; x.fillRect(i * q, j * q, q, q);
        [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v]) => { disc((i + u) * q, (j + v) * q, q * 0.36, '#24508c'); disc((i + u) * q, (j + v) * q, q * 0.25, a ? '#d99a2b' : '#f1e9d6'); disc((i + u) * q, (j + v) * q, q * 0.13, '#24508c'); });
        x.translate(cx, cy);
        for (let p = 0; p < 8; p++) { x.rotate(Math.PI / 4); x.fillStyle = p % 2 ? '#2f7a6b' : a ? '#b5502c' : '#24508c'; x.beginPath(); x.ellipse(0, -q * 0.19, q * 0.055, q * 0.14, 0, 0, Math.PI * 2); x.fill(); }
        disc(0, 0, q * 0.07, '#d99a2b');
        x.restore();
      }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, bumpMap: t, bumpScale: 0.25, roughness: 0.24, metalness: 0 });
      m.userData.laTile = LA_FR_TILE * n * LA_U; m.userData.finish = 'glazed tile'; m.userData.lookWear = true;
      return W.frTiles = m;
    }

// --- Signs ---------------------------------------------------------------------------------------------------------
// A sign. lit 'board': a board lit from inside, warm; 'letters': only the letters shine, the board stays dark; 'lamps':
// the painted letters alone, laid over the light its lamps throw on the board (laFrPool), which laHwBays builds
function laFrSign(W, text, w, h, opts = {}) {
      if (opts.lit === 'lamps') {
        const m = laSignPlane(text, w, h, { ...opts, bg: null });
        m.renderOrder = 3; m.material.depthWrite = false; m.material.userData.finish = 'print';
        return m;
      }
      const m = laSignPlane(text, w, h, { ...opts, glow: 0.01 }), mat = m.material, letters = opts.lit === 'letters';
      if (letters) {
        const i = mat.map.image, k = laSignTexture(text, { bg: '#000000', fg: opts.fg, w: i.width, h: i.height, font: `bold ${Math.round(i.height * 0.6)}px ${opts.family || 'Inter, Arial, sans-serif'}` });
        mat.emissiveMap = k;
      } else mat.emissive.setHex(0xffdcae);
      mat.roughness = 0.6; mat.userData.finish = 'sign';
      W.nightMats = W.nightMats || [];
      W.nightMats.push({ mat, on: opts.on !== undefined ? opts.on : letters ? 1.1 : 0.3, day: letters ? LA_SIGN_DAY : 0, prop: 'emissiveIntensity' });
      return m;
    }
// Words printed on a curved awning (laHwAwning's own curve), a centimetre off the cloth, from t0 to t1 down it
function laFrAwningPrint(text, w, A, t0, t1, opts = {}) {
      const n = 8, ge = new THREE.PlaneGeometry(w, 1, 1, n), p = ge.attributes.position, K = Math.PI * 0.42;
      let len = 0, py = 0, pz = 0;
      for (let i = 0; i <= n; i++) {
        const a = (t0 + (t1 - t0) * i / n) * K, y = A.top - A.drop * (1 - Math.cos(a)) / (1 - Math.cos(K)), z = A.z + A.out * Math.sin(a) / Math.sin(K);
        if (i) len += Math.hypot(y - py, z - pz); py = y; pz = z;
        const ny = A.out * Math.cos(a) / Math.sin(K), nz = A.drop * Math.sin(a) / (1 - Math.cos(K)), l = Math.hypot(ny, nz) || 1, off = laM(0.035);
        [0, 1].forEach(k => p.setXYZ(i * 2 + k, p.getX(i * 2 + k), y + ny / l * off, z + nz / l * off));
      }
      ge.computeVertexNormals();
      const pw = 1024, ph = Math.max(64, Math.round(pw * len / w));
      const t = laSignTexture(text, { bg: null, fg: opts.fg, w: pw, h: ph, font: `bold ${Math.round(ph * (opts.size || 0.7))}px ${opts.family || 'Georgia, serif'}` });
      const m = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.92 }));
      m.renderOrder = 3; m.userData.laKeep = true; m.material.userData.finish = 'print'; m.receiveShadow = true;   // (over the lamps' light, renderOrder 2: the paint stays dark on the lit cloth)
      return m;
    }

// --- Neon ----------------------------------------------------------------------------------------------------------
// The letters as single strokes, cap height 1 (only those the two signs use): [width, stroke, stroke...]
const laFrArc = (cx, cy, rx, ry, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const LA_FR_LETTERS = {
  A: [0.74, [[0, 0], [0.37, 1], [0.74, 0]], [[0.13, 0.34], [0.61, 0.34]]],
  B: [0.62, [[0, 0], [0, 1], ...laFrArc(0.34, 0.76, 0.24, 0.24, 90, -90), [0, 0.52]], [[0.3, 0.52], ...laFrArc(0.36, 0.26, 0.26, 0.26, 90, -90), [0, 0]]],
  E: [0.52, [[0.52, 1], [0, 1], [0, 0], [0.52, 0]], [[0, 0.52], [0.44, 0.52]]],
  G: [0.8, [...laFrArc(0.4, 0.5, 0.4, 0.5, 42, 348, 20), [0.79, 0.46], [0.46, 0.46]]],
  H: [0.66, [[0, 0], [0, 1]], [[0.66, 0], [0.66, 1]], [[0, 0.52], [0.66, 0.52]]],
  I: [0.02, [[0.01, 0], [0.01, 1]]],
  L: [0.5, [[0, 1], [0, 0], [0.5, 0]]],
  N: [0.66, [[0, 0], [0, 1], [0.66, 0], [0.66, 1]]],
  R: [0.62, [[0, 0], [0, 1], ...laFrArc(0.35, 0.755, 0.245, 0.245, 90, -90), [0, 0.51]], [[0.32, 0.51], [0.62, 0]]],
  S: [0.62, [...laFrArc(0.31, 0.75, 0.28, 0.25, 35, 270, 12), ...laFrArc(0.31, 0.25, 0.31, 0.25, 90, -145, 12).slice(1)]],
  T: [0.66, [[0, 1], [0.66, 1]], [[0.33, 1], [0.33, 0]]],
  Y: [0.7, [[0, 1], [0.35, 0.48], [0.7, 1]], [[0.35, 0.48], [0.35, 0]]],
  '*': [0.95, Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.21 : 0.5; return [0.475 + Math.cos(a) * r, 0.5 + Math.sin(a) * r]; })]
};
// A profile ([across, out] points) swept along a flat line, corners mitred
function laFrSweep(pts, profile, closed, smooth) {
      const N = pts.length, pos = [], idx = [], K = profile.length;
      for (let i = 0; i < N; i++) {
        const a = pts[i ? i - 1 : closed ? N - 2 : 0], b = pts[i], c = pts[i < N - 1 ? i + 1 : closed ? 1 : N - 1];
        const u = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); return l ? [x / l, y / l] : null; };
        const d0 = u(a, b) || u(b, c), d1 = u(b, c) || d0; let nx = -(d0[1] + d1[1]), ny = d0[0] + d1[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        const k = Math.min(2, 1 / Math.max(0.2, -d1[1] * nx + d1[0] * ny));
        profile.forEach(([s, z]) => pos.push(b[0] + nx * s * k, b[1] + ny * s * k, z));
      }
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < K - 1; j++) { const p = i * K + j, q = p + K; idx.push(p, p + 1, q, p + 1, q + 1, q); }
      if (!closed) for (let j = 1; j < K - 1; j++) { idx.push(0, j + 1, j); const e = (N - 1) * K; idx.push(e, e + j, e + j + 1); }
      let g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      if (!smooth) g = g.toNonIndexed();
      g.computeVertexNormals();
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      return g;
    }
// A tube of radius r standing off the wall, seen from the front: the front two thirds of its circle
function laFrTube(r, off) { return [-120, -80, -40, 0, 40, 80, 120].map(d => { const a = d * Math.PI / 180; return [-Math.sin(a) * r, off + Math.cos(a) * r]; }); }
// Words in neon: shallow painted metal channels (stroke wide, deep), two glass tubes running along inside each.
// cap: the letters' height; all in world units. Centred on (x, y), its back on z. Returns its width.
function laFrNeonWords(parent, text, x, y, z, cap, channel, tube, o = {}) {
      const gap = (o.gap || 0.26) * cap, st = o.stroke || laM(0.2), dp = o.deep || laM(0.1), r = o.tube || laM(0.03);
      const list = text.split('').map(c => c === ' ' ? null : LA_FR_LETTERS[c]), width = list.reduce((t, l) => t + (l ? l[0] * cap : cap * 0.42) + gap, -gap);
      const side = st * 0.21, rim = laM(0.012), prof = [[st / 2, 0], [st / 2, dp], [st / 2 - rim, dp], [st / 2 - rim, dp * 0.35], [-st / 2 + rim, dp * 0.35], [-st / 2 + rim, dp], [-st / 2, dp], [-st / 2, 0]];
      let at = x - width / 2;
      list.forEach(l => {
        if (!l) { at += cap * 0.42 + gap; return; }
        l.slice(1).forEach((s, si) => {
          const pts = s.map(([u, v]) => [at + u * cap, y + (v - 0.5) * cap]), a = pts[0], b = pts[pts.length - 1], closed = pts.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
          const add = (g, m, dz) => { const k = new THREE.Mesh(g, m); k.position.z = z + dz; k.castShadow = false; parent.add(k); };
          // (the channel closes half a stroke past the glass at a free end)
          const past = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / l * st * 0.45, p[1] + (p[1] - q[1]) / l * st * 0.45]; };
          const cp = closed ? pts : [past(a, pts[1]), ...pts, past(b, pts[pts.length - 2])];
          add(laFrSweep(cp, prof, closed, false), channel, si * 0.004);   // (crossing strokes: never two faces in one plane)
          [-side, side].forEach(e => add(laFrSweep(pts, laFrTube(r, dp * 0.35 + r * 1.6).map(([q, w]) => [q + e, w]), closed, true), tube, si * 0.004));
        });
        // (the glow the tubes throw back on the board, letter by letter)
        if (o.halo) laFrPool(o.halo.front || parent, { x: at + l[0] * cap / 2, y, z: z + laM(0.006), w: l[0] * cap + cap * 1.5, h: cap * 2.1, color: o.halo.color, wall: o.halo.wall, power: o.halo.power });
        at += l[0] * cap + gap;
      });
      return width;
    }

// --- Lamps and their light -------------------------------------------------------------------------------------------
// The light a lamp throws on the wall: noted here, joined into one mesh by laFrPoolsDone. kind 'round' (all round the
// lamp), 'down' (from the top edge, widening) or 'up' (from the bottom edge). wall: the lit thing's own colour, so a dark wall stays dark.
function laFrPool(front, o) { (front.userData.frPools || (front.userData.frPools = [])).push(o); }
let laFrPoolTex = null;
function laFrPoolTexture() {
      if (laFrPoolTex) return laFrPoolTex;
      const S = 128, c = document.createElement('canvas'); c.width = S * 2; c.height = S;
      const x = c.getContext('2d'), im = x.createImageData(S * 2, S);
      for (let j = 0; j < S; j++) for (let i = 0; i < S * 2; i++) {
        const u = ((i % S) + 0.5) / S * 2 - 1, v = (j + 0.5) / S;
        let k;
        if (i < S) { const r = Math.hypot(u, v * 2 - 1); k = Math.max(0, 1 - r); k = k * k * (3 - 2 * k); }
        else { const w = 0.45 + 0.52 * v, e = Math.max(0, 1 - (u / w) ** 2); k = e * e * Math.min(1, v / 0.08) * (1 - v); }
        const p = (j * S * 2 + i) * 4; im.data[p] = im.data[p + 1] = im.data[p + 2] = Math.round(255 * k); im.data[p + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      laFrPoolTex = new THREE.CanvasTexture(c); laFrPoolTex.colorSpace = THREE.NoColorSpace;
      return laFrPoolTex;
    }
function laFrPoolsDone(W, front) {
      const L = front.userData.frPools || [];
      if (!L.length) return null;
      const pos = [], uv = [], col = [], idx = [], spill = [], c = new THREE.Color(), w = new THREE.Color();
      L.forEach(o => {
        const base = pos.length / 3, u0 = o.kind === 'down' || o.kind === 'up' ? 0.5 : 0, up = o.kind === 'up', a = o.w / 2, b = o.h / 2;
        c.set(o.color || 0xffc987); w.set(o.wall === undefined ? 0xffffff : o.wall); c.multiply(w).multiplyScalar(o.power || 1);
        if (o.room) spill.push(base, base + 4);
        if (o.kind === 'floor') {   // (flat on the pavement, its bright edge at the glass)
          [[-a, 0, 0.504, 1], [a, 0, 0.996, 1], [a, o.d, 0.996, 0], [-a, o.d, 0.504, 0]].forEach(([dx, dz, u, v]) => { pos.push(o.x + dx, o.y, o.z + dz); uv.push(u, v); col.push(c.r, c.g, c.b); });
          idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
          return;
        }
        if (o.curve) {   // (a strip that follows a curve: eight quads down it)
          for (let q = 0; q <= 8; q++) { const [y, z] = o.curve(q / 8); [-a, a].forEach((dx, e) => { pos.push(o.x + dx, y, z); uv.push(u0 + (e ? 0.496 : 0.004), 1 - q / 8); col.push(c.r, c.g, c.b); }); if (q) { const p = base + q * 2; idx.push(p - 2, p, p - 1, p - 1, p, p + 1); } }
          return;
        }
        [[-a, b, u0 + 0.004, 1], [a, b, u0 + 0.496, 1], [a, -b, u0 + 0.496, 0], [-a, -b, u0 + 0.004, 0]].forEach(([dx, dy, u, v]) => { pos.push(o.x + dx, o.y + dy, o.z); uv.push(u, up ? 1 - v : v); col.push(c.r, c.g, c.b); });
        idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      const map = laFrPoolTexture().clone(); map.needsUpdate = true;   // (its own copy: LA's disposal takes it along)
      const mat = new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const m = new THREE.Mesh(g, mat); m.name = 'la-front-light'; m.castShadow = m.receiveShadow = false; m.renderOrder = 2;
      m.userData.laKeep = true; m.userData.noShadow = true;
      front.add(m); front.userData.frPools = null;
      if (spill.length) (W.frSpills || (W.frSpills = [])).push({ room: L.find(o => o.room).room, attr: g.attributes.color, base: Float32Array.from(col), at: spill, level: 1 });
      // (by day it is not drawn at all; it starts drawn, so its shader is ready before the first evening)
      W.nightMats = W.nightMats || [];
      W.nightMats.push({ mat: { set night(v) { mat.opacity = v; mat.visible = v > 0.004; } }, on: 1, day: 0, prop: 'night' });
      return m;
    }
// A gooseneck sign lamp (12 in enamel shade, 0.55 m reach, est.): mounted at (x, y) on the wall face z, shining down on
// what is `below` under it. lit: { w, h, z, wall, power } the light on the sign or wall
function laFrGooseneck(W, front, x, y, z, mat, lit) {
      const V = (dy, dz) => new THREE.Vector3(x, y + laM(dy), z + laM(dz));
      const arm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0), V(0.09, 0.08), V(0.18, 0.26), V(0.17, 0.46), V(0.08, 0.55)]), 10, laM(0.014), 5), mat); front.add(arm);
      laCyl(front, laM(0.05), laM(0.05), laM(0.03), mat, x, y, z + laM(0.015), 8, { rx: Math.PI / 2 });
      laCyl(front, laM(0.04), laM(0.15), laM(0.14), mat, x, y + laM(0.05), z + laM(0.55), 12);
      laCyl(front, laM(0.125), laM(0.125), laM(0.012), laFrGlow(W, { color: 0xfff1d6, emissive: 0xffd08a, on: 1.5, day: 0.05 }), x, y - laM(0.022), z + laM(0.55), 12).castShadow = false;
      if (lit) laFrPool(front, { kind: 'down', x, y: y - lit.h / 2, z: lit.z, w: lit.w, h: lit.h, wall: lit.wall, power: lit.power || 1.6 });
    }
// The closed cheeks at both ends of a curved awning (laHwAwning's curve)
function laFrAwningEnds(parent, cx, w, A, mat) {
      const K = Math.PI * 0.42, s = new THREE.Shape(); s.moveTo(A.z, A.top);
      for (let i = 1; i <= 8; i++) { const a = i / 8 * K; s.lineTo(A.z + A.out * Math.sin(a) / Math.sin(K), A.top - A.drop * (1 - Math.cos(a)) / (1 - Math.cos(K))); }
      s.lineTo(A.z, A.top - A.drop); s.closePath();
      [-1, 1].forEach(sd => { const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 1).rotateY(-Math.PI / 2), mat); m.position.x = cx + sd * w / 2; m.castShadow = true; parent.add(m); });
    }
// The gooseneck lamps' light on a curved awning: strips that follow the cloth, brightest under the lamps, fading downward
function laFrAwningLight(front, w, A, wall, lamps, step) {
      const K = Math.PI * 0.42, at = (t, k) => { const a = t * K; return k ? A.z + A.out * Math.sin(a) / Math.sin(K) : A.top - A.drop * (1 - Math.cos(a)) / (1 - Math.cos(K)); };
      for (let i = 0; i < lamps; i++) laFrPool(front, { kind: 'down', x: (i - (lamps - 1) / 2) * step, w: Math.min(step * 1.9, w), h: 1, y: 0, z: 0, wall, power: 0.95, curve: t => [at(t, 0) + laM(0.01), at(t, 1) + laM(0.025)] });
    }
// Chasing bulbs in a rail over the door (seven, two circuits): two meshes a shop. y: the rail's height; z: the wall face
function laFrDoorBulbs(W, front, y, z, rail) {
      if (typeof graphicsLevel === 'string' && graphicsLevel === 'fast') return;
      laBox(front, laM(4.5), laM(0.09), laM(0.06), rail, 0, y, z + laM(0.03), { shadow: false });
      const M = W.frBulbs || (W.frBulbs = [0xfef08a, 0xfde047].map(color => new THREE.MeshBasicMaterial({ color })));
      const sets = M.map((m, k) => {
        const im = new THREE.InstancedMesh(new THREE.SphereGeometry(laM(0.035), 8, 6), m, 4 - k), m4 = new THREE.Matrix4(); let n = 0;
        for (let i = -3; i <= 3; i++) if ((i + 3) % 2 === k) im.setMatrixAt(n++, m4.makeTranslation(i * laM(0.69), y, z + laM(0.08)));
        im.userData.laKeep = true; im.visible = false; front.add(im); return im;
      });
      W.ticks = W.ticks || [];
      W.ticks.push(t => {
        const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, phase = Math.floor(t * 3.5) % 2;
        sets.forEach((s, k) => { s.visible = dark > 0.2 && (k === phase || dark > 0.7); });
      });
    }
// A front's window panes (js/lahollywood.js laFrontWall, laArchHead) joined into one sheet a kind of glass: they stand in one
// line along the street, so nothing changes in what is seen through what; each was a draw call of its own before
function laFrJoinGlass(front) {
      const panes = front.children.filter(o => o.isMesh && o.userData.laKeep && o.material.transparent && o.material.depthWrite === false && !o.material.map && /^(Plane|Circle)Geometry$/.test(o.geometry.type));
      if (panes.length < 2) return null;
      const g = new THREE.Group(); g.name = 'la-front-glass'; g.userData.laKeep = true;
      panes.forEach(o => { o.userData.laKeep = false; o.castShadow = false; g.add(o); });
      laMergeStatic(g); front.add(g);
      return g;
    }
// The front is built: its glass joined, its lamps' light made
function laFrDone(W, front) { laFrJoinGlass(front); return laFrPoolsDone(W, front); }

// --- The rooms behind the glass -------------------------------------------------------------------------------------
// A shop is lit by its ceiling panels all day while it is open, and by a small night light at the back when it is shut. No
// real light: what stands in the room gets the light worked out from where it is (under the panels, on a wall, on the
// ceiling), added in its own shader as light that has gone round the room, so its colours and pictures show as they are.
// Real lights are few and dear; this costs a few sums on the pixels of the room and no draw call.
// a, b: the light's colour (two: it changes from one to the other along the room). power: how strong. hours: open from, to.
const LA_FR_ROOMS = {
  sunsetThreads: { a: 0xffcb94, power: 2.4, hours: [10, 22] }, brightByte: { a: 0xcfe3ff, power: 1.9, hours: [10, 22] },
  casaLuz: { a: 0xffc48a, power: 2.6, hours: [10, 22] }, starLane: { a: 0xff9ad0, b: 0x9ab8ff, power: 2.6, hours: [9, 23] },
  arcade: { a: 0xb48cff, b: 0x7fd8ff, power: 1.6, hours: [10, 24] }, pacificSurf: { a: 0xffdcb4, power: 2.4, hours: [7, 21] },
  iceCream: { a: 0xffe6d8, power: 2.4, hours: [10, 23] }, beachGear: { a: 0xffdcb4, power: 2.4, hours: [9, 21] }, bikeRental: { a: 0xe6eeff, power: 2.4, hours: [8, 20] }
};
const LA_FR_NIGHT = 0.42;   // the night light's strength beside the room's own
function laFrHour() { return typeof SKY_STATE !== 'undefined' && Number.isFinite(SKY_STATE.hour) ? SKY_STATE.hour : typeof worldNow === 'function' ? worldNow().hour : 12; }
// What else has opening hours: the casting office, the offices and the car dealer (up from his bed at a quarter past ten he went to a casting and filmed till eleven)
const LA_WORK_HOURS = { casting: [5, 21.5], officeTower: [5, 21.5], motors: [5, 21.5] };
function laHours(id) { return LA_FR_ROOMS[id] ? LA_FR_ROOMS[id].hours : LA_WORK_HOURS[id] || null; }
function laFrOpen(id, hour = laFrHour()) { const H = laHours(id); return !H || (hour >= H[0] && hour < H[1]); }
const laFrRoomUs = new Map(), laFrRoomOf = new WeakMap();   // (kept from trip to trip: LA's floors are, js/floors.js floorShared)
function laFrRoomU(id) {
      if (!laFrRoomUs.has(id)) {
        const R = LA_FR_ROOMS[id], c = h => new THREE.Color(h).multiplyScalar(R.power);
        laFrRoomUs.set(id, { kRoomAt: { value: new THREE.Vector4() }, kRoomSize: { value: new THREE.Vector4() }, kRoomA: { value: c(R.a) }, kRoomB: { value: c(R.b === undefined ? R.a : R.b) }, kRoomOn: { value: new THREE.Vector2(1, 0) }, kRoomBack: { value: new THREE.Vector2(1, 1) } });
      }
      return laFrRoomUs.get(id);
    }
const LA_FR_ROOM_HEAD = `uniform vec4 kRoomAt; uniform vec4 kRoomSize; uniform vec3 kRoomA; uniform vec3 kRoomB; uniform vec2 kRoomOn; uniform vec2 kRoomBack;
vec3 kRoomLight( vec3 toEye, vec3 nView ) {
	vec3 w = cameraPosition - ( vec4( toEye, 0.0 ) * viewMatrix ).xyz;
	vec2 d = w.xz - kRoomAt.xy, p = vec2( d.x * kRoomAt.z - d.y * kRoomAt.w, d.x * kRoomAt.w + d.y * kRoomAt.z );
	float wall = min( kRoomSize.x - abs( p.x ), kRoomSize.y + p.y ), h = ( w.y - kRoomSize.z ) * kRoomSize.w, ny = dot( nView, viewMatrix[ 1 ].xyz );
	if ( wall < 0.2 || p.y > 0.0 || h > 1.0 || h < -0.05 ) return vec3( 0.0 );
	h = max( h, 0.0 );
	vec2 q = abs( fract( ( p + vec2( kRoomSize.x - 3.0, 2.5 ) ) * 0.2222 ) - 0.5 ); // the panels stand 4.5 apart (js/lashops.js laShopShell): 0.5 under one, 0 between
	q *= q * ( 6.0 - 8.0 * q ); // (round, no creases)
	float pools = ( q.x + q.y - 0.5 ) * ( 0.16 + 0.48 * h );
	float up = 0.62 + 0.33 * min( wall * 0.25, 1.0 ) + pools, side = 0.34 + 0.4 * min( h * 1.5, 1.0 ) - max( h - 0.8, 0.0 ) + pools * 0.6, under = 0.16 + 0.18 * h;
	vec2 back = ( p + vec2( 0.0, kRoomSize.y * 0.75 ) ) * kRoomBack;
	float night = max( 1.0 - 0.3 * dot( back, back ), 0.0 );
	return mix( kRoomA, kRoomB, abs( fract( p.x * 0.03 ) * 2.0 - 1.0 ) ) * mix( side, ny > 0.0 ? up : under, abs( ny ) ) * ( kRoomOn.x + kRoomOn.y * night * night );
}`;
// Light a material by its room
function laFrRoomLit(mat, U) {
      if (!mat || !mat.isMeshStandardMaterial || laFrRoomOf.get(mat) === U) return mat;
      const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey, plain = prev === THREE.Material.prototype.onBeforeCompile;
      mat.onBeforeCompile = function (sh, r) {
        if (!plain) prev.call(this, sh, r);
        Object.assign(sh.uniforms, U);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LA_FR_ROOM_HEAD)
          .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n\tirradiance += kRoomLight( vViewPosition, normal );');
      };
      mat.customProgramCacheKey = () => (plain ? '' : key.call({ onBeforeCompile: prev })) + '|laFrRoom';
      laFrRoomOf.set(mat, U); mat.needsUpdate = true;
      return mat;
    }
// LA stands and is dressed (js/lamap.js laBuildWorldSteps): the rooms' things get their light. A material used outside its
// room as well gets a copy for the room, which follows it when its picture loads later.
function* laFrRooms(W) {
      const rooms = (W.roofs || []).map(r => ({ r, id: r.group.name.replace('la-shop-', '') })).filter(o => LA_FR_ROOMS[o.id]);
      if (!rooms.length) return;
      const uses = new Map(), box = new THREE.Box3();
      W.group.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material)) uses.set(o.material, (uses.get(o.material) || 0) + 1); });
      yield;
      W.frRooms = []; W.frCopies = [];
      const fields = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'envMap', 'roughness', 'metalness'];
      for (const { r, id } of rooms) {
        const U = laFrRoomU(id), g = r.group, y0 = LA_CURB + 0.05, list = [];
        U.kRoomAt.value.set(g.position.x + LA_ORIGIN.x, g.position.z + LA_ORIGIN.z, Math.cos(g.rotation.y), Math.sin(g.rotation.y));
        U.kRoomSize.value.set(r.Wd / 2, r.D, y0, 1 / (r.shellH - y0));   // (how far its night light reaches: not over all of a small shop)
        U.kRoomBack.value.set(1 / Math.min(13, r.Wd * 0.28), 1 / Math.min(9, r.D * 0.35));
        const lamps = laShopLampMat().clone(); lamps.userData = { ...laShopLampMat().userData, finish: 'lamp' }; lamps.emissive.lerp(new THREE.Color(LA_FR_ROOMS[id].a), 0.5);
        g.children.forEach(o => {
          if (o === r.roof) o.traverse(m => {   // (the ceiling, not the roof over it)
            if (!m.isMesh) return;
            if (m.material === laShopLampMat()) { m.material = lamps; return; }
            if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
            if (box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).min.y < r.shellH - 0.01) list.push(m);
          });
          else if (o.userData.laInterior) { o.userData.frRoom = U; o.traverse(m => { if (m.isMesh) list.push(m); }); }
          else if (o.isMesh && (r.lining || []).includes(o.material)) list.push(o);
        });
        const mine = new Map(), copies = new Map();
        list.forEach(m => mine.set(m.material, (mine.get(m.material) || 0) + 1));
        list.forEach(m => {
          const src = m.material;
          if (!src.isMeshStandardMaterial || (src.transparent && src.opacity < 0.85)) return;
          if (mine.get(src) === uses.get(src)) { laFrRoomLit(src, U); return; }
          if (!copies.has(src)) {
            const c = src.clone();
            if (!c.userData.floor) { c.userData = { ...src.userData }; c.onBeforeCompile = src.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(src, 'customProgramCacheKey')) c.customProgramCacheKey = src.customProgramCacheKey; }
            copies.set(src, laFrRoomLit(c, U)); W.frCopies.push({ src, c, v: src.version });
          }
          m.material = copies.get(src);
        });
        const on = laFrOpen(id) ? 1 : 0;
        W.frRooms.push({ id, U, lamps, on: -1, want: on });
        laFrRoomLevel(W, W.frRooms[W.frRooms.length - 1], on);
        yield;
      }
      let next = 0, was = 0;
      W.ticks.push(t => {
        if (t < next) return;
        const dt = Math.min(1, t - was); was = t; next = t + 0.1;
        for (const q of W.frRooms) {   // (somebody serves him: lit as long as he is in there)
          const want = laFrOpen(q.id) || (laTrip.room && laTrip.room.id === q.id) ? 1 : 0;
          if (q.on !== want) laFrRoomLevel(W, q, want > q.on ? Math.min(want, q.on + dt / 2) : Math.max(want, q.on - dt / 2));
        }
        for (const k of W.frCopies) if (k.v !== k.src.version) { k.v = k.src.version; fields.forEach(f => { k.c[f] = k.src[f]; }); k.c.color.copy(k.src.color); k.c.normalScale.copy(k.src.normalScale); k.c.needsUpdate = true; }
      });
    }
function laFrRoomLevel(W, q, on) {
      if (q.on === on) return;
      q.on = on; q.U.kRoomOn.value.set(on, (1 - on) * LA_FR_NIGHT); q.lamps.emissiveIntensity = 1.3 * (0.03 + 0.97 * on);
      if (W.frFan && q.id === 'casaLuz') W.frFan.emissiveIntensity = 0.04 + 0.5 * on;
      (W.frSpills || []).filter(s => s.room === q.id).forEach(s => {
        for (let i = 0; i < s.at.length; i += 2) for (let k = s.at[i] * 3; k < s.at[i + 1] * 3; k++) s.attr.array[k] = s.base[k] * on;
        s.attr.needsUpdate = true;
      });
    }
// The light that falls out of a shop's windows: a soft pool on the pavement before each (bays: { c, w }, z: the glass)
function laFrSpill(front, id, bays, z, o = {}) {
      const R = LA_FR_ROOMS[id];
      bays.forEach((b, i) => laFrPool(front, { kind: 'floor', room: id, x: b.c, y: LA_CURB + laM(0.02), z, w: b.w * 1.7, d: laM(o.d || 4.5), color: R.b !== undefined && i % 2 ? R.b : R.a, wall: 0x8f8a82, power: o.power || 1.1 }));
    }
// Casa Luz's fanlights: the arched heads of its windows, frosted panes between leads, lit from the room behind (r: the radius)
function laFrFanlight(W, front, cx, spring, r) {
      if (!W.frFan) {
        const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
        const x = c.getContext('2d'), h = S / 2, g = x.createRadialGradient(h, h, 0, h, h, h);
        g.addColorStop(0, '#fff3dc'); g.addColorStop(0.55, '#e6cfa6'); g.addColorStop(1, '#9d8258');
        x.fillStyle = g; x.fillRect(0, 0, S, S); x.strokeStyle = '#1a1410'; x.lineWidth = 4;
        for (let i = 0; i <= 8; i++) { const a = -Math.PI * i / 8; x.beginPath(); x.moveTo(h + Math.cos(a) * h * 0.32, h + Math.sin(a) * h * 0.32); x.lineTo(h + Math.cos(a) * h, h + Math.sin(a) * h); x.stroke(); }
        [0.32, 0.68, 0.985].forEach(k => { x.beginPath(); x.arc(h, h, h * k, Math.PI, 0); x.stroke(); });
        x.lineWidth = 8; x.beginPath(); x.moveTo(0, h - 3); x.lineTo(S, h - 3); x.stroke();
        const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (typeof keloPictureTexture === 'function') keloPictureTexture(t);
        W.frFan = new THREE.MeshStandardMaterial({ color: 0xb9b4a8, map: t, emissive: LA_FR_ROOMS.casaLuz.a, emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.35 });
        W.frFan.userData.finish = 'frosted glass';
      }
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32, 0, Math.PI), W.frFan); m.position.set(cx, spring, laM(0.012)); front.add(m);
    }
