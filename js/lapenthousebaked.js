// Kelo-bot-1 — js/lapenthousebaked.js
// The LA penthouse's rooms with baked light (js/labaked.js): what each surface is made of. Each is a model of its own
// (assets/models/la-penthouse/<name>.glb, made by tools/blender/penthouse/bake.py ROOM=<name>; how: .claude/plans/la-realism.md): great is salon, dining, library, stair, kitchen.

// One list for Blender and the game (bake.py reads it out of this file: plain JSON between the marks). scan: its pictures in assets/textures/scans,
// wide: metres they fill; tint: colour over the picture, or the colour itself; whole: the picture is laid out piece by piece; night: it glows after dark
const LA_PH_LOOKS = /*looks*/ {
  "oak": { "scan": "oakboards", "blend": "oak", "wide": 1.83, "bump": 0.42, "weave": 0.16, "rough": 0.95, "shine": 0.22, "finish": "floor" },
  "plaster": { "scan": "plaster", "wide": 2.0, "weave": 0.35, "finish": "plaster" }, "plasterpot": { "scan": "plaster", "wide": 0.9, "tint": "#cfc6b6", "bump": 1.6, "finish": "plaster" },
  "walnut": { "scan": "walnut", "wide": 0.8, "shine": 0.14, "finish": "darkwood" }, "tread": { "scan": "oak", "wide": 1.83, "tint": "#fff4e2", "finish": "oak" }, "oakfront": { "scan": "oak", "wide": 1.83, "tint": "#e6d2b8", "finish": "oak" }, "cedar": { "scan": "oak", "wide": 1.4, "tint": "#e6cdb0", "shine": 0.12, "finish": "oak" },
  "linen": { "scan": "linen", "wide": 0.42, "tint": "#ece6da", "bump": 1.8, "weave": 1.6, "finish": "canvas" }, "cushion": { "scan": "linen", "wide": 0.42, "finish": "canvas" }, "bedlinen": { "scan": "linen", "wide": 0.16, "tint": "#faf6ee", "bump": 0.5, "weave": 1.0, "finish": "canvas" }, "curtain": { "scan": "linen", "wide": 0.27, "tint": "#f4eee4", "finish": "canvas" }, "sheer": { "scan": "linen", "wide": 0.27, "opacity": 0.5, "finish": "canvas" },
  "rustpillow": { "scan": "velvet", "wide": 0.28, "tint": "#b0602f", "finish": "canvas" }, "sagepillow": { "scan": "velvet", "wide": 0.28, "tint": "#8f9a72", "finish": "canvas" }, "linenpillow": { "scan": "boucle", "wide": 0.30, "tint": "#fff6e8", "finish": "wool" },
  "cognac": { "scan": "cognac", "wide": [0.21, 0.5], "shine": 0.5, "finish": "leather" }, "tobacco": { "scan": "cognac", "wide": [0.21, 0.5], "tint": "#bd957c", "shine": 0.4, "finish": "leather" }, "blackhide": { "scan": "cognac", "wide": [0.21, 0.5], "tint": "#2f3438", "finish": "leather" },
  "rug": { "scan": "boucle", "wide": 0.20, "tint": "#e6dccb", "bump": 1.4, "finish": "wool" }, "rugleaf": { "scan": "boucle", "wide": 0.20, "tint": "#ddd0b6", "bump": 1.4, "finish": "wool" }, "rugline": { "scan": "boucle", "wide": 0.16, "tint": "#8d7d64", "finish": "wool" },
  "boucle": { "scan": "boucle", "wide": 0.33, "finish": "wool" }, "sage": { "scan": "boucle", "wide": 0.30, "tint": "#666b45", "finish": "wool" }, "rustwool": { "scan": "boucle", "wide": 0.14, "tint": "#b86a40", "finish": "wool" }, "sagewool": { "scan": "boucle", "wide": 0.14, "tint": "#a0a785", "finish": "wool" },
  "towel": { "scan": "linen", "wide": 0.11, "tint": "#fdf8ef", "bump": 2.2, "weave": 1.5, "finish": "wool" }, "navywool": { "scan": "boucle", "wide": 0.12, "tint": "#36455f", "finish": "wool" }, "charcoal": { "scan": "linen", "wide": 0.22, "tint": "#4a4a4c", "finish": "canvas" }, "feltwool": { "scan": "boucle", "wide": 0.16, "tint": "#a3988a", "bump": 0.9, "finish": "wool" },
  "porcelain": { "tint": "#f6f4ee", "rough": 0.10, "metal": 0, "finish": "painted" }, "concrete": { "scan": "plaster", "wide": 1.5, "tint": "#b7b2a8", "bump": 1.3, "weave": 0.4, "finish": "plaster" }, "screed": { "scan": "plaster", "wide": 2.6, "tint": "#a5a29a", "bump": 0.8, "weave": 0.3, "finish": "plaster" }, "padlight": { "tint": "#8fe0a0", "rough": 0.4, "night": "#4dff88", "on": 1.0 },
  "mirror": { "tint": "#e9ecec", "rough": 0.0, "metal": 1, "finish": "steel" },
  "viola": { "scan": "viola", "wide": 3.6, "finish": "marble", "place": true }, "arabescato": { "scan": "arabescato", "wide": 2.6, "finish": "marble" },
  "piano": { "tint": "#0b0a0a", "rough": 0.07, "shine": 0.4, "finish": "painted" }, "black": { "tint": "#1d1e20", "rough": 0.42, "metal": 0.7, "finish": "steel" }, "bronze": { "tint": "#71502f", "rough": 0.36, "metal": 1, "finish": "brass" }, "brass": { "tint": "#c9a160", "rough": 0.24, "metal": 1, "finish": "brass" },
  "champagne": { "tint": "#b39a7a", "rough": 0.3, "metal": 1, "finish": "brass" }, "led": { "tint": "#fff8ee", "rough": 0.4, "night": "#ffd8ac", "on": 1.25, "double": true, "finish": "painted" },
  "steel": { "tint": "#b9bcbe", "rough": 0.32, "metal": 1, "finish": "steel" }, "castgold": { "tint": "#a9813f", "rough": 0.42, "metal": 1, "finish": "brass" }, "zinc": { "tint": "#878178", "rough": 0.5, "metal": 0.0, "finish": "painted" }, "spandrel": { "tint": "#3f4f4a", "rough": 0.35, "metal": 0.4, "finish": "painted" },
  "props": { "scan": "props", "whole": true, "double": true, "finish": "painted" }, "books": { "scan": "books", "whole": true, "shine": 0.3, "finish": "books" },
  "shade": { "scan": "linen", "wide": 0.27, "tint": "#fff3dd", "night": "#ffc27a", "on": 1.1, "finish": "canvas" }, "bulb": { "tint": "#fff1d8", "rough": 0.4, "night": "#ffd6a0", "on": 1.4 }, "opal": { "tint": "#fff6ea", "rough": 0.25, "night": "#ffe0b4", "on": 1.1 }, "striplight": { "tint": "#fff1d8", "rough": 0.5, "night": "#ffcf94", "on": 0.9 }, "downlight": { "tint": "#fff6ea", "rough": 0.4, "night": "#ffe2ba", "on": 1.3 },
  "paint": { "rough": 0.55, "colours": true }
} /*end*/;
// What one model's scene tells about its light (bake.py): { day, night: how bright the pictures' white is, round, box, eye, floors }
function laPhBakedNote(gltf) { const k = gltf.scene.userData && gltf.scene.userData.kelo; if (!k) return null; const m = typeof k === 'string' ? JSON.parse(k) : k; return m.floors ? m : null; }

// How much of the daylight's picture shines at this hour, and its colour: white at noon, warm when the sun is low, blue as it goes. By day some of its lamps burn too
// (dimmed: the depth of the room is far from the glass)
// sun: what three panes with their thin metal film let through of it. tone: labaked.js
const LA_PH_LIGHT = { day: 1.5, night: 0.55, lamps: 0.75, sun: 0.5, tone: [0.66, 1.7, 0.42], evening: 0.3, white: [1.05, 1, 0.93], lamplight: [1.12, 1, 0.76] };
function laPhBakedHour(W, room) {
      const S = SKY_STATE, L = room.look, n = (L.after ? L.lamps + (L.after - L.lamps) * W.phU.phNight.value : Math.max(L.lamps, W.phU.phNight.value)) * L.night, d = L.day * (0.05 + 0.95 * Math.min(1, S.day)) * (1 - 0.92 * S.night), k = S.dusk * (1 - S.night);
      const w = L.white, e = W.phU.phNight.value; room.U.lbTone.value.z = L.tone[2] + (L.evening - L.tone[2]) * e; room.U.lbTint.value.set(...L.lamplight.map(q => 1 + (q - 1) * e)); laBakedLight(room, [d * w[0] * (1 + 0.10 * k), d * w[1] * (1 - 0.10 * k), d * w[2] * (1 - 0.28 * k)], [n, n, n], S.night > 0.98 ? 0 : L.sun);
    }

// --- The floors: oak boards of 0.6 x 0.1 m in herringbone, turned 45 degrees, each block one of 64 boards of the scan (tools/blender/bake/scans.py boards) ---
const LA_PH_FLOOR_ALL = { floor: [[0.1, 29.9, 0.1, 22], [24.1, 29.9, 22, 24.6]], library: [[14.2, 29.8, 0.3, 21.6], [10, 14.2, 0.3, 10.4], [10, 14.2, 16.4, 21.6], [24.25, 29.8, 21.6, 24.5]] };
const LA_PH_SHAFT = [18.525, 20.4375, 11.49625, 13.20875];
// Rectangles [x0, x1, z0, z1] without what lies in holes
function laPhRectsLess(all, holes) {
      const X = [...new Set([...all, ...holes].flatMap(r => [r[0], r[1]]))].sort((a, b) => a - b), Z = [...new Set([...all, ...holes].flatMap(r => [r[2], r[3]]))].sort((a, b) => a - b), out = [], inn = (r, x, z) => x > r[0] && x < r[1] && z > r[2] && z < r[3];
      for (let j = 0; j + 1 < Z.length; j++) for (let i = 0, open = null; i < X.length; i++) {
        const on = i + 1 < X.length && ((x, z) => all.some(r => inn(r, x, z)) && !holes.some(r => inn(r, x, z)))((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2);
        if (on && !open) open = [X[i], 0, Z[j], Z[j + 1]]; if (!on && open) { open[1] = X[i]; out.push(open); open = null; }
      }
      return out;
    }
// The boards over those rectangles, cut at their edges. lights: for each, where a place lies in the light picture ([a, b, c, d, e, f]: a x + b z + c, d x + e z + f), or null
function laPhBoards(rects, y, lights) {
      const L = 0.6, B = 0.1, N = 6, R = Math.SQRT1_2, pos = [], uv = [], li = [], idx = [];
      const cut = (P, ax, at, s) => { const out = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = (p[ax] - at) * s, b = (q[ax] - at) * s; if (a >= 0) out.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push(p.map((v, k) => v + (q[k] - v) * t)); } } return out; };
      rects.forEach(([x0, x1, z0, z1], at) => {
        const light = lights && lights[at];
        { const n = pos.length / 3; for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { pos.push(x, y - 0.004, z); uv.push(0.03 / 32, 0.12 / 32); if (light) li.push(light[0] * x + light[1] * z + light[2], 1 - (light[3] * x + light[4] * z + light[5])); else li.push(0, 0); } idx.push(n, n + 2, n + 1, n, n + 3, n + 2); }   // (one plain sheet under them: between two boards a point of what lies below shone through)
        const block = (a, b, along, seed) => {   // (a, b: its corner in the pattern; along: it lies along a)
          const w = along ? L : B, h = along ? B : L, cx = (a + w / 2 - b - h / 2) * R, cz = (a + w / 2 + b + h / 2) * R; if (cx < x0 - 0.35 || cx > x1 + 0.35 || cz < z0 - 0.35 || cz > z1 + 0.35) return;
          const s = Math.abs(Math.sin(seed * 12.9898) * 43758.5453), k = Math.floor((s % 1) * 64), turn = Math.floor(s * 7) % 2, u0 = (k % 16) / 16, v0 = Math.floor(k / 16) / 4;
          let P = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const pa = a + i * w, pb = b + j * h; let q = along ? j : i, r = along ? i : j; if (turn) { q = 1 - q; r = 1 - r; } return [(pa - pb) * R, (pa + pb) * R, u0 + (0.012 + q * 0.976) / 16, v0 + (0.003 + r * 0.994) / 4]; });
          P = cut(cut(cut(cut(P, 0, x0, 1), 0, x1, -1), 1, z0, 1), 1, z1, -1); if (P.length < 3) return;
          const n = pos.length / 3; for (const p of P) { pos.push(p[0], y, p[1]); uv.push(p[2] / 32, p[3] / 32); if (light) li.push(light[0] * p[0] + light[1] * p[1] + light[2], 1 - (light[3] * p[0] + light[4] * p[1] + light[5])); else li.push(0, 0); }
          for (let i = 1; i + 1 < P.length; i++) idx.push(n, n + i + 1, n + i);
        };
        const C = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [(x + z) * R, (z - x) * R]), a0 = Math.min(...C.map(c => c[0])), a1 = Math.max(...C.map(c => c[0])), b0 = Math.min(...C.map(c => c[1])), b1 = Math.max(...C.map(c => c[1]));
        for (let r = Math.floor(b0 / B) - 1; r <= b1 / B; r++) for (let m = Math.floor((a0 / B - r) / (2 * N)) - 1; (r + 2 * N * m) * B <= a1; m++) block((r + 2 * N * m) * B, r * B, true, r * 131 + m * 7 + 0.5);
        for (let c = Math.floor(a0 / B) - 1; c <= a1 / B; c++) for (let m = Math.floor((b0 / B - c) / (2 * N)) - 1; (c + 1 + 2 * N * m) * B <= b1; m++) block(c * B, (c + 1 + 2 * N * m) * B, false, c * 173 + m * 11 + 0.25);
      });
      const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(li, 2)); g.setIndex(idx); return g;
    }

// The rooms with their own light, by the name of their model. inside: metres, the lens in there draws the room's own walls first (x, y, z from and to); up, roof: which parts hide with the
// upper floor and with the ceiling, the others with the main floor; light: what is different from LA_PH_LIGHT;
// hides: what cannot be seen from in there (measured lines over the void's edges; below: all rooms of the main floor but the great one): it is not drawn
const LA_PH_UPSTAIRS = ['master', 'gallery', 'dressing', 'bath', 'lounge', 'media', 'guest', 'guesttwo'];
const LA_PH_ROOMS = {
  great: { hides: ['bath', 'lounge', 'guest', 'guesttwo', 'family', 'spa', 'study', 'wine'], inside: [[-0.2, -0.5, 0], [18.4, 7.2, 22]], up: /^library$/, roof: /^ceiling$/ },
  master: { hides: ['hall', 'kitchen', 'below', 'bath', 'lounge', 'media', 'guest', 'guesttwo'], inside: [[10.02, 3.5, 16.47], [16.66, 7.2, 22]], up: /^library$/, roof: /^ceiling$/ },
  gallery: { hides: ['hall', 'kitchen', 'below'], inside: [[14.96, 3.5, 6.5], [30, 7.2, 15.45]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 2.5, after: 1.5 } },   // (far from the glass: its lamps are on by day, and the eye is used to it; after: how bright they are by night)
  hall: { hides: LA_PH_UPSTAIRS, inside: [[17.46, -0.5, 7], [29.8, 3.42, 16.47]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 2.4, after: 1.3 } },
  bar: { hides: LA_PH_UPSTAIRS, inside: [[14.96, -0.5, 0], [20.46, 3.42, 6.5]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 2.0, after: 1.2 } },
  family: { hides: LA_PH_UPSTAIRS, inside: [[20.46, -0.5, 0], [30, 3.42, 7]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.2, after: 0.9 } },
  spa: { hides: LA_PH_UPSTAIRS, inside: [[23.48, -0.5, 8.43], [30, 3.42, 15.45]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.2, after: 0.9 } },
  study: { hides: LA_PH_UPSTAIRS, inside: [[23.48, -0.5, 15.45], [30, 3.42, 24.8]], up: /^library$/, roof: /^ceiling$/ },
  drum: { hides: ['hall', 'kitchen', 'below', 'master', 'dressing', 'bath', 'lounge', 'media', 'guest', 'guesttwo', 'bar', 'family', 'spa', 'study', 'wine'], inside: [[16.7, 7.3, 4.8], [25.9, 11.2, 14.0]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.8, after: 1.2 } },
  wine: { hides: LA_PH_UPSTAIRS, inside: [[17.46, -0.5, 16.47], [23.48, 3.42, 22]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 2.2, after: 1.4 } },
  kitchen: { hides: LA_PH_UPSTAIRS, inside: [[15.82, -0.5, 16.47], [17.46, 3.42, 22]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.9, after: 1.1, day: 1.8 } },
  dressing: { hides: ['hall', 'kitchen', 'below', 'lounge', 'media', 'guest', 'guesttwo'], inside: [[16.66, 3.5, 15.45], [20.46, 7.2, 22]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.8, after: 1.0 } },
  bath: { hides: ['hall', 'kitchen', 'below', 'lounge', 'media', 'guest', 'guesttwo'], inside: [[20.46, 3.5, 15.45], [25.06, 7.2, 22]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.2, after: 0.8 } },
  lounge: { hides: ['hall', 'kitchen', 'below', 'master', 'dressing', 'bath', 'media', 'guest', 'guesttwo'], inside: [[25.06, 3.5, 15.45], [30, 7.2, 24.8]], up: /^library$/, roof: /^ceiling$/ },
  media: { hides: ['hall', 'kitchen', 'below', 'bath', 'lounge', 'guest', 'guesttwo'], inside: [[14.96, 3.5, 0], [20.46, 7.2, 6.5]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 2.8, after: 1.8, day: 1.9 } },
  guest: { hides: ['hall', 'kitchen', 'below', 'master', 'dressing', 'bath', 'lounge', 'media'], inside: [[20.46, 3.5, 0], [30, 7.2, 6.5]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.2, after: 0.9 } },
  guesttwo: { hides: ['hall', 'kitchen', 'below', 'master', 'dressing', 'bath', 'lounge', 'media'], inside: [[24.1, 3.5, 6.5], [30, 7.2, 13.86]], up: /^library$/, roof: /^ceiling$/, light: { lamps: 1.2, after: 0.9 } },
};
const laPhBakedKit = id => (LA_PH_KIT.rooms || {})[id];
// All of them, and what they share: the boards beyond them, the pictures' coming, who is drawn first
function* laPhBakedRooms(W, G, up, roof, nodes, floorY) {
      const mats = laPhMaterials(W), ids = Object.keys(LA_PH_ROOMS).filter(laPhBakedKit).reverse();   // (the great room last: its box goes round the bedroom's)
      W.phRooms = {}; if (!ids.length) return;
      const wp = (x, y, z) => { const q = laPhXZ(x, z); return [q.x + LA_ORIGIN.x, floorY + laM(y) + (LA_ORIGIN.y || 0), q.z + LA_ORIGIN.z]; };
      for (const id of ids) W.phRooms[id] = yield* laPhBakedOne(W, id, G, up, roof, nodes, floorY, wp);
      // (while the lens is in one of them, its own walls and floor are drawn first, then its things, then the rooms round it: what they hide of the town is not worked out; what one sees through keeps its place)
      const boxes = ids.map(id => LA_PH_ROOMS[id].inside.map(c => new THREE.Vector3(...wp(...c)))), all = [], sets = {}, groupsOf = id => sets[id] || (sets[id] = (() => { const L = [], n = new RegExp(`^la-ph-${id}-[a-z]+$`); G.traverse(o => { if (!o.isMesh && n.test(o.name)) L.push(o); }); G.children.forEach(o => { if (o.isMesh && o.name.startsWith(`la-ph-${id}-boards`)) L.push(o); }); return L; })()); let inside = null;
      W.ticks.push(() => {
        const c = camera.position, i = boxes.findIndex(([a, b]) => c.x > a.x && c.x < b.x && c.y > a.y && c.y < b.y && c.z > a.z && c.z < b.z), now = ids[i] || ''; if (now === inside) return; inside = now;
        if (!all.length) { const near = W.group.getObjectByName('la-ph-near'); if (near) near.traverse(o => { if (o.isMesh && !o.renderOrder && !o.material.transparent) all.push(o); }); }
        const no = (LA_PH_ROOMS[now] || {}).hides || [], show = (o, on) => { if (o.visible !== on) { o.visible = on; o.userData.solidKept = !on; } };   // (solidKept: in his way all the same)
        for (const id of ids) for (const g of groupsOf(id)) show(g, !no.includes(id));
        const low = W.phLate && W.phLate.parts.room; if (low) for (const o of low.children) show(o, !no.includes('below'));
        for (const o of all) o.renderOrder = !now ? 0 : !o.name.startsWith(`la-ph-${now}-`) ? -1 : /-(plaster|floor|library|curtain|walnut)$/.test(o.name) ? -3 : -2;
      });
      // (beyond them the same boards in the old light)
      for (const part of ['floor', 'library']) {
        const had = ids.flatMap(id => laPhBakedKit(id).note.floors.filter(f => LA_PH_ROOMS[id].up.test(f.part) === (part === 'library')).map(f => f.rect));
        laPhLay(laPhBoards(laPhRectsLess(LA_PH_FLOOR_ALL[part], [...had, LA_PH_SHAFT]), part === 'library' ? 3.8 : 0, null), mats.boards || (mats.boards = laPhWarm(W, laScanMat('boards', laPhLookOf(LA_PH_LOOKS.oak)))), 'la-ph-boards-' + part, part === 'library' ? up : G); yield;
      }
    }
function laPhLay(geo, mat, name, to) { const U = LA_U, o = new THREE.Mesh(geo.applyMatrix4(new THREE.Matrix4().set(U, 0, 0, LA_PH_AT.x, 0, U, 0, 0, 0, 0, U, LA_PH_AT.z, 0, 0, 0, 1)), mat); o.name = name; o.receiveShadow = true; o.userData.laKeep = o.userData.fcamKeep = true; to.add(o); return o; }
// One of them in the game: every surface one drawing, each part where it hides with its floor. nodes: the moving parts (door leaves) by name
function* laPhBakedOne(W, id, G, up, roof, nodes, floorY, wp) {
      const { note, pieces } = laPhBakedKit(id), C = LA_PH_ROOMS[id], L_ = { ...LA_PH_LIGHT, ...C.light };
      const b = note.box;
      const room = laBakedRoom(W, { id, dir: LA_PH_KIT.dir, day: note.day, night: note.night, round: note.round, tone: L_.tone, look: L_, box: [wp(...b[0]), wp(...b[1])], eye: wp(...note.eye) });
      const U = LA_U, at = new THREE.Matrix4().set(U, 0, 0, LA_PH_AT.x, 0, U, 0, 0, 0, 0, U, LA_PH_AT.z, 0, 0, 0, 1), m = new THREE.Matrix4(), groups = {};
      const group = p => { if (!groups[p]) { const g = groups[p] = new THREE.Group(); g.name = `la-ph-${id}-${p}`; g.userData.laKeep = true; const h = (W.phHinges || []).find(q => q.n === p); (h ? h.g : C.up.test(p) ? up : C.roof.test(p) ? roof : G).add(g); if (h) g.position.set(-h.at.x, 0, -h.at.z); else if (/^door_/.test(p)) nodes[p] = g; } return groups[p]; };
      // (what has one even colour, metals too, is one drawing for each part, and so is all that glows: their colours, roughness and metal lie on their points)
      const even = new Map();
      for (const q of pieces) {
        const geo = q.geo.clone(); geo.applyMatrix4(m.multiplyMatrices(at, q.at)); geo.normalizeNormals();
        const set = LA_PH_EVEN.test(q.what) ? 'solid' : LA_PH_GLOWS.test(q.what) ? 'glow' : null;
        if (set) { const k = q.part + '|' + set; if (!even.has(k)) even.set(k, []); even.get(k).push([q.what, geo]); continue; }
        const o = new THREE.Mesh(geo, laPhLook(W, room, q.what)); o.name = `la-ph-${id}-${q.part}-${q.what}`; o.receiveShadow = q.what !== 'glass'; o.castShadow = LA_PH_GREAT_SHADOW.test(q.what) && !C.roof.test(q.part); o.userData.laKeep = true; o.userData.fcamKeep = LA_PH_LINING.test(q.what) || (id !== 'great' && LA_PH_BUILT.test(q.what)) || C.roof.test(q.part) || (C.up.test(q.part) && /^(walnut|books|props)$/.test(q.what)); group(q.part).add(o); yield;
      }
      for (const [k, list] of even) { const [part, set] = k.split('|'), o = new THREE.Mesh(laPhEven(list, set), laPhEvenMat(W, room, set)); o.name = `la-ph-${id}-${part}-${set}`; o.receiveShadow = set === 'solid'; o.userData.laKeep = o.userData.fcamKeep = true; group(part).add(o); yield; }
      for (const part of new Set(note.floors.map(f => f.part))) { const mine = note.floors.filter(f => f.part === part); laPhLay(laPhBoards(mine.map(f => f.rect), mine[0].y, mine.map(f => f.light)), laPhLook(W, room, 'oak'), `la-ph-${id}-boards-${part}`, C.up.test(part) ? up : G); yield; }
      for (const [w, on] of [['shade', LA_PH_LOOKS.shade.on], ['glow', 1]]) if (room.mats.has(w)) W.nightMats.push({ mat: room.mats.get(w), on, day: on * Math.min(1, L_.lamps) });
      // (after dark it throws no shadow: the moon's are not seen in it, and each was a drawing of its own)
      const cast = []; Object.values(groups).forEach(g => g.traverse(o => { if (o.castShadow) cast.push(o); })); let dark = false;
      W.ticks.push(() => { if (room.mixed && G.name === 'la-ph-near' && !G.visible) return; laPhBakedHour(W, room);   /* (from the street nobody sees it: its pictures are not mixed anew there) */ laBakedHim(room, typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos.y > floorY - 1); const n = SKY_STATE.night > 0.98; if (n !== dark) { dark = n; for (const o of cast) o.castShadow = !n; } }); laPhBakedHour(W, room);
      return room;
    }
// (floor, walls and what is built into them: for the lens they are walls. Each is one shape, and with one shelf before the lens all of the library went like a ghost, its floor with it)
// (and in the smaller rooms what lies flat or is built in: under a mat that faded the floor has no light in its picture)
const LA_PH_BUILT = /^(arabescato|towel|tread|oakfront|cedar|concrete|screed|feltwool|mirror|crystal|navywool|charcoal|screen|screentwo|water)$/;
const LA_PH_LINING = /^(plaster|viola|art\d|rug|rugleaf|rugline|walnut|books)$/;
const LA_PH_EVEN = /^(paint|porcelain|black|bronze|brass|steel|champagne|castgold|spandrel)$/, LA_PH_GLOWS = /^(led|bulb|opal|striplight|downlight|padlight)$/;
// Several even surfaces as one shape: colour, and roughness and metal, on every point
function laPhEven(list, set) {
      const n = list.reduce((t, [, g]) => t + g.attributes.position.count, 0), c = list.reduce((t, [, g]) => t + g.index.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), L = new Float32Array(n * 2), C = new Float32Array(n * 3), R = new Float32Array(n * 2), I = new Uint32Array(c), v = new THREE.Color(); let at = 0, w = 0;
      for (const [what, g] of list) {
        const K = LA_PH_LOOKS[what], A = g.attributes; if (K.colours && A.color) laVertexColoursAsHere(g); if (set === 'glow') v.setStyle(K.night).multiplyScalar(K.on); else v.setStyle(K.tint || '#ffffff');
        for (let i = 0; i < A.position.count; i++) { const k = at + i; for (let a = 0; a < 3; a++) { P[k * 3 + a] = A.position.getComponent(i, a); N[k * 3 + a] = A.normal.getComponent(i, a); C[k * 3 + a] = K.colours && A.color ? A.color.getComponent(i, a) : a === 0 ? v.r : a === 1 ? v.g : v.b; } L[k * 2] = A.uv1.getX(i); L[k * 2 + 1] = A.uv1.getY(i); R[k * 2] = K.rough ?? 0.6; R[k * 2 + 1] = K.metal || 0; }
        for (let i = 0; i < g.index.count; i++) I[w++] = g.index.getX(i) + at; at += A.position.count; g.dispose();
      }
      const o = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', P, 3], ['normal', N, 3], ['uv1', L, 2], ['color', C, 3], ['lbRough', R, 2]]) o.setAttribute(k, new THREE.BufferAttribute(d, s)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
    }
function laPhEvenMat(W, room, set) {
      if (room.mats.has(set)) return room.mats.get(set);
      const glow = set === 'glow', m = laBakedMat(W, room, set, { vertexColors: true, roughness: 0.5, finish: 'painted', ...(glow ? { emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0, side: THREE.DoubleSide } : {}) }), was = m.onBeforeCompile;
      m.onBeforeCompile = sh => {
        was(sh); sh.vertexShader = 'attribute vec2 lbRough; varying vec2 lbRM;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tlbRM = lbRough;'); sh.fragmentShader = 'varying vec2 lbRM;\n' + sh.fragmentShader;
        if (glow) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;').replace('#include <color_fragment>', 'diffuseColor.rgb = vec3( 0.0 );');
        else sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = lbRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = lbRM.y;');
      };
      m.customProgramCacheKey = () => 'baked-' + set; return m;
    }
const LA_PH_UNDER = /^(oak|tread|oakfront|towel|arabescato|porcelain|tobacco|rug|rugleaf|rugline|linen|bedlinen|cognac|blackhide)$/;   // (what he stands and sits on)
const LA_PH_GREAT_SHADOW = /^(walnut|linen|cognac|piano|tread|plaster|zinc|props|rustpillow)$/;
// The material for one surface of it
function laPhLook(W, room, what) {
      if (/^(glass|lava|screen|screentwo|water|crystal)$/.test(what)) return laPhMaterials(W)[what];
      if (/^art\d$/.test(what)) { const t = laPhMaterials(W)[what].map.clone(); t.repeat.setScalar(32); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return laBakedMat(W, room, what, { map: t, roughness: 0.75, finish: 'painting' }); }
      return laBakedMat(W, room, what, { ...laPhLookOf(LA_PH_LOOKS[what] || LA_PH_LOOKS.paint), under: LA_PH_UNDER.test(what), mirror: what === 'mirror' });
    }
function laPhLookOf(L) {
      const c = h => new THREE.Color().setStyle(h), o = { scan: L.scan, wide: L.whole ? 16 : L.scan === 'oakboards' ? 1 : L.wide, bump: L.bump, shine: L.shine, weave: L.weave, matt: /^(canvas|wool|plaster|books)$/.test(L.finish), finish: L.finish || 'painted', roughness: L.scan ? 1 : L.rough ?? 0.6, metalness: L.metal || 0 };
      if (L.tint) o.color = c(L.tint); if (L.night) { o.emissive = c(L.night); o.emissiveIntensity = 0; } if (L.colours) o.vertexColors = true; if (L.double) o.side = THREE.DoubleSide; if (L.opacity) { o.transparent = true; o.opacity = L.opacity; o.depthWrite = false; o.side = THREE.DoubleSide; o.forceSinglePass = true; }
      return o;
    }
