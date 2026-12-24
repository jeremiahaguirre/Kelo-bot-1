// Kelo-bot-1 — js/farmhouse.js
// Loaded after farmbarnwork.js. The farmhouse and its rooms (assets/models/farm/farmhouse.glb, farmhouse_in.glb, tools/blender/farm/farmhouse.py): the outside is drawn like
// any building; the rooms are fetched when somebody comes near and drawn only for a camera inside, or one before the open front door. Metres in the house's own frame, +z its front.

const FARM_HOUSE = {
  hw: 6.5, hd: 5, up: 0.2, ceil: 2.55,                     // (its floor over the slab: level with the porch)
  load: 70, seeOpen: 40, small: 45,              // metres from the walls: fetched at, drawn at through the open door, the porch's small things
  door: { x: -0.53, z: 4.9, swing: 1.5, speed: 2.4, at: 3, into: 4.4, leaf: 1.12 },   // hung on its west jamb, opens into the mudroom
  clock: { x: -3.67, y: 1.72, z: -0.565 },
  lamp: { colour: 0xffd9a0, intensity: 11, day: 9.5, distance: 13, decay: 1.5, up: 0.5 },
  rooms: [   // x0, x1, z0, z1, its lamp (the mudroom's light a little off its lamp, away from the open front door: half a metre from its leaf it glared there); in the order the rooms' file has them (farmhouse_in.py ROOMS: a piece's name ends in ~ and its room)
    ['bathroom', -6.4, -3.35, -5, -0.65, -4.85, -2.6], ['kitchen', -6.4, -1.65, -0.65, 5, -3.7, 2.45], ['mudroom', -1.65, 1.65, 2.25, 5, 0.3, 2.95], ['hall', -1.65, 1.65, -0.65, 2.25, 0, 0.8],
    ['desk', -2.35, 0.95, -5, -0.65, -0.7, -2.4], ['living', 1.65, 6.4, -0.65, 5, 4, 2.2], ['bedroom', 0.95, 6.4, -5, -0.65, 3.75, -2.2]],
  gaps: [[0, 1, -5.075, -0.65, -4.125, -0.65], [1, 3, -1.65, 0, -1.65, 1.6], [2, 3, -0.6, 2.25, 0.6, 2.25], [3, 4, -1.6, -0.65, 0.2, -0.65], [3, 5, 1.65, 0, 1.65, 1.6], [5, 6, 1.825, -0.65, 2.775, -0.65]]   // the openings between two of them: rooms, ends in plan
};
const farmHouse = { group: null, lamp: null, k: 0, day: 0, want: false, glow: [], t: 0, door: 0, pane: 0, hands: null, lens: [], glass: null, sig: '', lit: null, litRoom: -2, drawn: false, seen: -1, job: null };
const farmHouseSky = new THREE.Color(0xe4ecf2);   // (daylight off the walls)
const farmHouseAt = { a: { x: 0, z: 0 }, b: { x: 0, z: 0 }, c: { x: 0, z: 0 } };

// What is in his way in there: the parts' own bounds, as the models bring them; null until both files are in (then it is one closed box: js/farm.js farmBuildingObstacles)
function farmHouseSolids() {
      const g = farmBuildingMeshes.farmhouse, out = [], f = farmInFlip('farmhouse'); if (!g || !g.userData.glb) return null;
      for (const key of ['farmhouse', 'farmhouseIn']) {
        const sc = farmBarnSolidsHave(key), L = sc && sc.userData.solids; if (!L) return null;
        for (const [x, z, hw, hd, wall] of L) out.push({ x: g.position.x + f * x * FARM_U, z: g.position.z + f * z * FARM_U, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, house: true, low: !wall });
      }
      if (typeof FARM_LIFE !== 'undefined') { const G = FARM_LIFE.gloves; out.push({ x: g.position.x + f * (G.at[0] + 0.11) * FARM_U, z: g.position.z + f * G.at[1] * FARM_U, hw: (G.hw - 0.04) * FARM_U, hd: G.hd * FARM_U, farm: true, house: true, low: true }); }   // (his gloves' stand, as far as he may come to it: he stands 39 cm from its middle)
      return out;
    }
function farmHouseOpen() { const b = farmState().buildings.farmhouse; return Boolean(b && b.stage === 'done' && farmObstacleList.some(o => o.house)); }
// Its floor, or null outside its walls (js/farmmodels.js farmPorchFloorAt has the porch)
function farmHouseFloorAt(x, z) {
      const g = farmBuildingMeshes.farmhouse; if (!g || !g.userData.glb || (farmState().buildings.farmhouse || {}).stage !== 'done') return null;
      farmHouseAt.b.x = x; farmHouseAt.b.z = z; const p = farmInLocal('farmhouse', farmHouseAt.b, farmHouseAt.b);
      return Math.abs(p.x) < FARM_HOUSE.hw && Math.abs(p.z) <= FARM_HOUSE.hd ? g.position.y + FARM_PORCH.top : null;
    }
// His way through the rooms. The farm's own squares are wider than a door: they found no way in here and gave him one straight line through the walls. In here a plan
// of the house by the decimetre, the same on both sites; from the yard by the spot before the porch steps. null: neither end is in the house or on its porch
const FARM_HOUSE_PLAN = { x0: -7, z0: -5.5, w: 14, d: 14.5, cell: 0.1, porch: 7.6, step: { x: 0, z: 8.4 }, ease: 0.11 };
const farmHousePlan = { sig: '', shut: null };
function farmHouseWay(from, to) {
      if (state.riding || !farmHouseOpen()) return null;
      const P = FARM_HOUSE_PLAN, S = FARM_HOUSE, a = farmInLocal('farmhouse', from, {}), b = farmInLocal('farmhouse', to, {}), at = q => farmInAt('farmhouse', q.x, q.z);
      const home = q => Math.abs(q.x) < S.hw + 0.2 && q.z > -S.hd && q.z < P.porch, ha = home(a), hb = home(b); if (!ha && !hb) return null;
      if (!ha) { const s = at(P.step); return [...(Math.hypot(a.x - P.step.x, a.z - P.step.z) < 0.4 ? [] : farmPathInside(from, s)), ...farmHouseSearch(P.step, b, s, to, at)]; }
      if (!hb) { const s = at(P.step), out = farmHouseSearch(a, P.step, from, s, at); return currentPathPartial ? out : [...out, ...farmPathInside(s, to)]; }
      return farmHouseSearch(a, b, from, to, at);
    }
function farmHouseSearch(a, b, from, to, at) {
      const P = FARM_HOUSE_PLAN, C = Math.round(P.w / P.cell), R = Math.round(P.d / P.cell), r = KELO_RADIUS / FARM_U, cx = i => P.x0 + (i % C + 0.5) * P.cell, cz = i => P.z0 + (((i / C) | 0) + 0.5) * P.cell;
      const cell = q => Math.max(0, Math.min(R - 1, Math.floor((q.z - P.z0) / P.cell))) * C + Math.max(0, Math.min(C - 1, Math.floor((q.x - P.x0) / P.cell))), sig = obstacleSignature(), H = farmHousePlan;
      if (H.sig !== sig) {   // (how near the nearest thing is, up to his radius and a little more: 2 shut, 1 close)
        H.sig = sig; H.shut = new Uint8Array(C * R); const far = r + P.ease, mid = at({ x: P.x0 + P.w / 2, z: P.z0 + P.d / 2 });
        for (const o of worldObstacles) {
          if (o.machines || Math.abs(o.x - mid.x) > 40 || Math.abs(o.z - mid.z) > 40) continue;
          const q = farmInLocal('farmhouse', o, {}), hw = (o.hw === undefined || o.rot ? Math.hypot(o.hw || 0, o.hd || 0) + (o.r || 0) : o.hw) / FARM_U + far, hd = (o.hw === undefined || o.rot ? Math.hypot(o.hw || 0, o.hd || 0) + (o.r || 0) : o.hd) / FARM_U + far;
          for (let k = Math.max(0, Math.floor((q.z - hd - P.z0) / P.cell)); k <= Math.min(R - 1, Math.floor((q.z + hd - P.z0) / P.cell)); k++) for (let c = Math.max(0, Math.floor((q.x - hw - P.x0) / P.cell)); c <= Math.min(C - 1, Math.floor((q.x + hw - P.x0) / P.cell)); c++) {
            const i = k * C + c; if (H.shut[i] === 2) continue; const w = at({ x: cx(i), z: cz(i) }), d = obstacleProbe(o, w.x, w.z).d / FARM_U; if (d < far) H.shut[i] = d < r + 0.01 ? 2 : 1;
          }
        }
      }
      // (the front door stands open by the time he is there: its leaf is in his way as it stands then)
      const start = cell(a), goal = cell(b), shut = H.shut.map((v, i) => (v === 2 || farmHouseLeafAt(cx(i), cz(i)) < r + 0.03 ? 1 : 0)), free = !pointBlocked(to.x, to.z, to); shut[start] = 0; if (free) shut[goal] = 0;
      // (stood against something: the squares round him he can step to are open)
      const off = []; for (let k = -3; k <= 3; k++) for (let c = -3; c <= 3; c++) { const i = start + k * C + c; if (i >= 0 && i < C * R && shut[i] === 0 && i !== start) { const w = at({ x: cx(i), z: cz(i) }); if (segmentClear(from.x, from.z, w.x, w.z, to)) off.push(i); } }
      const h = i => Math.hypot(cx(i) - b.x, cz(i) - b.z), near = pathNearestReached(shut, C, R, start, goal, off, h), end = near === null ? goal : near; currentPathPartial = near !== null;
      if (end === start) return [near === null ? { x: to.x, z: to.z } : { x: from.x, z: from.z }];
      const last = near === null ? to : at({ x: cx(end), z: cz(end) }), e = { x: cx(end), z: cz(end) }, out = new Set(off);
      const step = (i, from0) => (!shut[i] ? (H.shut[i] ? 2.5 : 1) : from0 === start && out.has(i) ? 2.5 : 0);
      let cells = farmGridSearch(C, R, start, end, P.cell, i => Math.hypot(cx(i) - e.x, cz(i) - e.z), step), lead = [];
      if (!cells) for (const i of off.sort((p, q) => h(p) - h(q))) { cells = farmGridSearch(C, R, i, end, P.cell, k => Math.hypot(cx(k) - e.x, cz(k) - e.z), step); if (cells) { lead = [at({ x: cx(i), z: cz(i) })]; break; } }
      if (!cells) { currentPathPartial = true; return [{ x: from.x, z: from.z }]; }
      return farmGridPull(from, last, [...lead, ...cells.map(i => at({ x: cx(i), z: cz(i) }))], (p, q) => segmentClear(p.x, p.z, q.x, q.z, to) && farmHouseLeafClear(farmInLocal('farmhouse', p, {}), farmInLocal('farmhouse', q, {}), r));
    }
// How far a point of the house is from the front door's leaf, open
function farmHouseLeafAt(x, z) { const D = FARM_HOUSE.door, c = Math.cos(D.swing), n = -Math.sin(D.swing), t = Math.max(0, Math.min(D.leaf, (x - D.x) * c + (z - D.z) * n)); return Math.hypot(x - D.x - c * t, z - D.z - n * t); }
function farmHouseLeafClear(p, q, r) { for (let k = 1, n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.1); k <= n; k++) if (farmHouseLeafAt(p.x + (q.x - p.x) * k / n, p.z + (q.z - p.z) * k / n) < r) return false; return true; }
// The finished outside: the timber frame is behind its boards for good, so it goes; the sheathing and the roof throw the shadow; its panes are one material, dark until the rooms are drawn
function farmHouseDress(g) {
      if (!g.userData.glb) return;
      g.children.slice().forEach(o => { if (/^frame__/.test(o.userData.piece || '')) { g.remove(o); o.geometry.dispose(); } });
      if (!farmHouse.glass) { const m = farmHouse.glass = new THREE.MeshStandardMaterial({ color: 0x4c5860, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 1, emissive: 0xffd08a, emissiveIntensity: 0 }); m.name = 'farmHouse:glass'; m.userData.keepLook = true; m.emissiveMap = farmHouse.lit = new THREE.DataTexture(new Uint8Array(32), 8, 1); farmHouse.lit.needsUpdate = true; }   // (a dot of light for each room, the eighth for the panes upstairs)
      const small = new THREE.Group(); small.name = 'farmHouse:small'; small.userData.part = true;
      g.traverse(o => {
        if (!o.isMesh) return; const p = o.userData.piece || '';
        if (/^own\.glass/.test(o.material.name)) { o.material = farmHouse.glass; o.userData.glass = true; farmHousePanes(o); }
        if (/^own\.lens/.test(o.material.name)) { if (!farmHouse.lens.includes(o.material)) farmHouse.lens.push(o.material); o.material.emissive.setHex(0xffe2b0); }
        farmHouseTint(o);
      });
      g.children.slice().forEach(o => { if (o.isMesh && /^fit__(e_light|f_chairs)$/.test(o.userData.piece || '')) { delete o.userData.piece; delete o.userData.glb; small.add(o); } });
      // (all that is painted, one shape: the sheathing, the roof's deck, the posts and the trim. It alone throws the shadow; the clapboards would throw theirs on themselves)
      const paint = farmHouseTints.get('paint'), join = (q, cast) => { q.children.forEach(o => { for (const k of ['piece', 'glb', 'shade', 'glass', 'boards']) delete o.userData[k]; o.castShadow = false; }); farmJoin(q); q.children.forEach(o => { if (o.isMesh) { o.castShadow = cast && o.material === paint; o.userData.castLocked = true; } }); };
      const door = (g.userData.doors || {}).front, at = new THREE.Group(); if (door) { door.userData.solidDoor = door.userData.fadeWhole = true; join(door, true); }
      at.name = 'farmHouse:outside'; at.userData.part = true; g.children.slice().forEach(o => { if (o.isMesh) at.add(o); }); join(at, true); g.add(at);
      join(small, false); g.add(small); g.userData.small = small;
    }
// Which room is behind each pane: its place on the picture of the rooms' light, one dot a room
function farmHousePanes(o) {
      o.updateMatrix(); const P = o.geometry.attributes.position, v = new THREE.Vector3(), uv = new Float32Array(P.count * 2), k = FARM_U;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); uv[i * 2] = (farmHousePaneRoom(v.x / k, v.y / k, v.z / k) + 0.5) / 8; uv[i * 2 + 1] = 0.5; }
      o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
function farmHousePaneRoom(x, y, z) { if (y > 2.9) return 7; const c = (q, m) => Math.max(-m, Math.min(m, q)), i = FARM_HOUSE.rooms.indexOf(farmHouseRoom(c(x, 6.39), c(z, 4.99))); return i < 0 ? 7 : i; }
// At night only the windows of the room he is in are lit, and none while he sleeps
function farmHouseLit(room) {
      const T = farmHouse.lit; if (!T || farmHouse.litRoom === room) return; farmHouse.litRoom = room;
      for (let i = 0; i < 8; i++) T.image.data.fill(i === room ? 255 : 0, i * 4, i * 4 + 4); T.needsUpdate = true;
    }
// Every colour of a surface in one mesh, the colours in its corners: a surface is one draw. And a material nothing else in the world has: js/picturebatch.js joined the rooms with the
// yard round them and sent all their triangles, empty, while the house was shut
const farmHouseTints = new Map();
function farmHouseTintOf(mat) {   // the shared material, and the colour that goes in the corners; null: it stays as it is
      const own = /^own\.(clap|bead|art)/.exec(mat.name), key = own ? own[0].slice(0, 8) : mat.userData.surfaceKey; if (!own && !(key && SURFACES[key])) return null;
      let m = farmHouseTints.get(key);
      if (!m && own) { m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: farmHouseDrawn(own[1]), roughness: own[1] === 'bead' ? 0.55 : 0.78 }); m.name = 'farmHouse:' + own[1]; m.userData.keepLook = true; farmHouseTints.set(key, m); }
      if (!m) { m = surfaceDress(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true }), key); m.name = 'farmHouseTint:' + key; m.userData.keepLook = true; farmHouseTints.set(key, m); }
      const u = mat.userData.surfaceOwn; return { m, c: own ? mat.color.clone().convertLinearToSRGB() : u ? { r: u[0], g: u[1], b: u[2] } : mat.color };
    }
function farmHouseTint(o) {
      const T = farmHouseTintOf(o.material); if (!T) return; const n = o.geometry.attributes.position.count, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = T.c.r; A[i * 3 + 1] = T.c.g; A[i * 3 + 2] = T.c.b; }
      o.geometry.setAttribute('color', new THREE.BufferAttribute(A, 3)); o.material = T.m;
    }
// What is drawn on them: the shadow line of a clapboard under the one above it, the bead between two boards of a wall, his pictures. As lines of a picture they
// grow faint with distance; as edges a centimetre high they were thinner than a dot of the screen and broke into dashes (they are no two faces in one plane)
function farmHouseDrawn(what) {
      const c = document.createElement('canvas'), g = c.getContext('2d'), art = what === 'art';
      if (art) farmHouseArt(c, g); else {
        c.width = what === 'clap' ? 512 : 128; c.height = what === 'clap' ? 128 : 256; const W = c.width, H = c.height; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,84,74' : '255,255,255'},${0.02 + rnd() * 0.05})`; if (what === 'clap') g.fillRect(rnd() * W - 40, rnd() * H, 60 + rnd() * 220, 1 + rnd() * 2); else g.fillRect(rnd() * W, rnd() * H - 20, 1 + rnd() * 2, 40 + rnd() * 120); }
        const line = (a, b, col) => { g.fillStyle = col; if (what === 'clap') g.fillRect(0, a * H, W, (b - a) * H); else g.fillRect(a * W, 0, (b - a) * W, H); };
        if (what === 'clap') { for (let k = 0; k < 14; k++) line(k / 100, (k + 1) / 100, `rgba(40,38,34,${0.62 * Math.pow(1 - k / 14, 1.6)})`); line(0.955, 0.985, 'rgba(255,255,255,0.7)'); line(0.985, 1, 'rgba(60,56,50,0.4)'); }   // (the canvas's top is the board's top)
        else { line(0, 0.035, 'rgba(40,40,38,0.6)'); line(0.035, 0.07, 'rgba(255,255,255,0.55)'); line(0.07, 0.11, 'rgba(60,60,56,0.22)'); line(0.97, 1, 'rgba(40,40,38,0.3)'); }
      }
      const t = keloPictureTexture(new THREE.CanvasTexture(c)); t.flipY = false; t.anisotropy = 8; if (!art) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    }
// Eight small pictures on one sheet, brushed in code: the barn at evening, a hen, the wheat, a cow; an apple branch, the calendar, a seed packet's sunflower, the lake
function farmHouseArt(c, g) {
      const Q = 256; c.width = Q * 4; c.height = Q * 2; let s = 11; const rnd = (a = 0, b = 1) => a + (b - a) * ((s = (s * 16807) % 2147483647) / 2147483647);
      const hue = (h, sa, l, a = 1) => `hsla(${h + rnd(-5, 5)},${sa + rnd(-6, 6)}%,${l + rnd(-5, 5)}%,${a})`, blob = (x, y, a, b, col, t = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); };
      const dabs = (n, x0, y0, x1, y1, w, h, H, sa, l, tilt = 0) => { for (let i = 0; i < n; i++) blob(rnd(x0, x1), rnd(y0, y1), rnd(w * 0.5, w), rnd(h * 0.5, h), hue(H, sa, l, 0.75), tilt + rnd(-0.25, 0.25)); }, poly = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
      const cell = (k, f) => { g.save(); g.translate((k % 4) * Q, (k >> 2) * Q); g.beginPath(); g.rect(0, 0, Q, Q); g.clip(); g.fillStyle = '#e9e0c9'; g.fillRect(0, 0, Q, Q); f(); g.restore(); };
      const sky = (h, sa, l0, l1, to) => { for (let y = 0; y < to; y += 5) dabs(9, 0, y, Q, y + 6, 34, 5, h, sa, l0 + (l1 - l0) * y / to); };
      cell(0, () => { sky(28, 60, 62, 82, 150); dabs(60, 0, 128, Q, 150, 40, 12, 140, 18, 38); dabs(240, 0, 156, Q, Q, 22, 6, 78, 38, 44); poly('#8e3a30', [92, 172], [92, 122], [118, 96], [166, 96], [190, 122], [190, 172]); poly('#5d3a34', [84, 126], [116, 90], [168, 90], [200, 126], [190, 124], [164, 98], [120, 98], [94, 124]); poly('#efe6d2', [128, 172], [128, 138], [156, 138], [156, 172]); poly('#7b3129', [132, 172], [132, 142], [152, 142], [152, 172]); dabs(30, 200, 118, 236, 160, 13, 13, 112, 28, 32); });
      cell(1, () => { dabs(200, 0, 0, Q, Q, 30, 14, 44, 34, 82); dabs(120, 0, 206, Q, Q, 26, 6, 84, 34, 48); blob(132, 142, 62, 46, '#a5552f', -0.15); blob(88, 100, 24, 38, '#b5653a', 0.5); blob(192, 112, 34, 20, '#5f3423', -1); dabs(90, 88, 116, 178, 176, 12, 5, 20, 52, 40, 0.3); blob(76, 74, 18, 17, '#b5653a'); poly('#c8372d', [64, 62], [66, 46], [74, 56], [80, 44], [86, 58], [92, 52], [90, 66]); poly('#dfa540', [60, 74], [42, 80], [60, 84]); blob(66, 92, 6, 10, '#c8372d'); blob(72, 72, 3, 3, '#1c1714'); g.strokeStyle = '#d29a3c'; g.lineWidth = 6; g.beginPath(); g.moveTo(122, 184); g.lineTo(120, 222); g.moveTo(148, 184); g.lineTo(152, 222); g.stroke(); });
      cell(2, () => { sky(205, 45, 66, 86, 118); dabs(16, 30, 26, 220, 60, 34, 10, 40, 20, 94); dabs(60, 0, 104, Q, 122, 40, 8, 200, 16, 56); for (let y = 122; y < Q; y += 6) for (let i = 0; i < 46; i++) blob(rnd(0, Q), y + rnd(-4, 6), 1 + (y - 120) / 60, 5 + (y - 120) / 9, hue(43, 62, 52 + rnd(-10, 12), 0.85), rnd(-0.3, 0.3)); poly('rgba(150,110,60,0.55)', [118, 122], [128, 122], [168, Q], [96, Q]); });
      cell(3, () => { sky(200, 34, 74, 88, 130); dabs(260, 0, 140, Q, Q, 24, 7, 96, 36, 44); blob(136, 136, 66, 36, '#f0eadb'); blob(62, 110, 24, 18, '#f0eadb', 0.5); blob(120, 122, 24, 18, '#2b2623'); blob(172, 142, 22, 18, '#2b2623'); blob(54, 104, 12, 12, '#2b2623'); blob(46, 122, 12, 9, '#dba59a', 0.4); blob(80, 96, 13, 6, '#2b2623', -0.4); g.fillStyle = '#ece5d5'; for (const x of [90, 108, 164, 184]) g.fillRect(x, 160, 11, 50); g.fillStyle = '#2b2623'; for (const x of [90, 108, 164, 184]) g.fillRect(x, 204, 11, 8); g.strokeStyle = '#ece5d5'; g.lineWidth = 4; g.beginPath(); g.moveTo(200, 124); g.quadraticCurveTo(218, 150, 208, 186); g.stroke(); });
      cell(4, () => { dabs(200, 0, 0, Q, Q, 30, 16, 48, 32, 86); g.strokeStyle = '#6a4a32'; g.lineCap = 'round'; for (const [w, ...p] of [[9, 10, 60, 120, 96, 240, 70], [5, 110, 90, 130, 140, 120, 176], [5, 170, 82, 190, 120, 196, 150]]) { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); } for (let i = 0; i < 30; i++) { const x = rnd(20, 236); blob(x, 78 + rnd(-34, 40), 17, 8, hue(100, 32, 38), rnd(-1.2, 1.2)); } for (const [x, y, r] of [[120, 186, 27], [196, 162, 25], [66, 118, 23]]) { blob(x, y, r, r * 0.95, '#b8342b'); blob(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.3, 'rgba(240,170,120,0.7)', -0.6); } });
      cell(5, () => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, Q, Q); sky(200, 30, 70, 85, 60); dabs(120, 0, 56, Q, 96, 24, 7, 90, 34, 46); g.fillStyle = '#f4efe2'; g.fillRect(0, 100, Q, Q); g.fillStyle = '#9c3b30'; g.fillRect(16, 108, 224, 14); g.strokeStyle = '#a49c8a'; g.lineWidth = 1.5; for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(16 + i * 32, 128); g.lineTo(16 + i * 32, 248); g.stroke(); } for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(16, 128 + i * 24); g.lineTo(240, 128 + i * 24); g.stroke(); } g.fillStyle = '#3c3a36'; g.font = '13px sans-serif'; for (let d = 1; d < 32; d++) g.fillText(String(d), 20 + ((d + 1) % 7) * 32, 142 + Math.floor((d + 1) / 7) * 24); g.strokeStyle = '#b8342b'; g.lineWidth = 2.5; for (const [x, y] of [[128, 164], [192, 212]]) { g.beginPath(); g.ellipse(x, y, 13, 10, 0, 0, 7); g.stroke(); } });
      cell(6, () => { dabs(160, 0, 0, Q, Q, 30, 16, 196, 26, 82); g.strokeStyle = '#5c7a3c'; g.lineWidth = 9; g.beginPath(); g.moveTo(130, Q); g.quadraticCurveTo(120, 190, 128, 110); g.stroke(); blob(88, 196, 36, 15, '#5f8240', 0.5); blob(172, 214, 36, 15, '#547638', -0.5); for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + r * 0.17; blob(128 + Math.cos(a) * (52 - r * 10), 94 + Math.sin(a) * (52 - r * 10), 26, 9, hue(43 + r * 4, 85, 52), a); } dabs(120, 100, 66, 156, 122, 7, 7, 26, 46, 24); });
      cell(7, () => { sky(208, 42, 62, 86, 110); poly('#8393a3', [0, 118], [46, 58], [84, 98], [130, 34], [180, 96], [212, 70], [Q, 116], [Q, 128], [0, 128]); poly('#eef0ee', [130, 34], [112, 60], [126, 56], [136, 66], [152, 60]); dabs(80, 0, 112, Q, 132, 12, 14, 135, 24, 30); for (let y = 134; y < 214; y += 5) dabs(14, 0, y, Q, y + 4, 40, 3, 206, 36, 58 + (y - 134) / 5); dabs(120, 0, 212, Q, Q, 24, 9, 88, 34, 42); });
      g.globalAlpha = 0.05; for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? '#fff' : '#403525'; g.fillRect(rnd(0, Q * 4), rnd(0, Q * 2), rnd(2, 12), 1); } g.globalAlpha = 1;
    }
// The rooms, joined by surface, room after room (each shape knows where every room begins in it), a piece at a time: all of them at once stood still for a tenth of a second as
// somebody came near. Colours and directions in bytes, 28 a corner instead of 44 (there are 350,000)
function* farmHouseSteps(shell, sc) {
      const H = farmHouse, g = new THREE.Group(), at = new Map(), n = FARM_HOUSE.rooms.length, M = new THREE.Matrix4(), U = new THREE.Matrix4().makeScale(FARM_U, FARM_U, FARM_U);
      g.name = 'farmInside:farmhouse'; g.position.copy(shell.position); g.rotation.copy(shell.rotation); g.userData.glb = true; g.userData.key = 'farmhouseIn'; g.visible = false; g.userData.solidKept = true;
      sc.updateMatrixWorld(true);
      sc.children.forEach(node => {
        if (!/^(walls|fit)__/.test(node.name)) return; const room = +(/~(\d)$/.exec(node.name) || [0, 0])[1];
        node.traverse(o => {
          if (!o.isMesh) return; const m = farmGlbMat(o.material), T = farmHouseTintOf(m), mat = T ? T.m : m; if (!at.has(mat)) at.set(mat, []); at.get(mat).push({ o, room, c: T && T.c });
          if (/^own\.lens/.test(m.name)) { if (!H.lens.includes(m)) H.lens.push(m); m.emissive.setHex(0xffe2b0); } if (/^own\.glow/.test(m.name)) { if (!H.glow.includes(m)) H.glow.push(m); m.emissive.setHex(0xffd49a); } if (/^own\.jar/.test(m.name)) m.forceSinglePass = true;
        });
      });
      yield;
      for (const [mat, parts] of at) {
        parts.sort((a, b) => a.room - b.room); const count = q => (q.o.geometry.index || q.o.geometry.attributes.position).count, all = parts.reduce((s, q) => s + count(q), 0), rooms = new Array(n + 1).fill(0), pos = new Float32Array(all * 3), uv = new Float32Array(all * 2), nor = new Int8Array(all * 4), col = parts[0].c ? new Uint8Array(all * 4) : null;
        let v = 0, fit = null; yield;
        for (const [i, q] of parts.entries()) {
          let e = (q.o.geometry.index ? q.o.geometry.toNonIndexed() : q.o.geometry.clone()).applyMatrix4(M.multiplyMatrices(U, q.o.matrixWorld)); if (typeof mmSurfaceUVs === 'function') e = mmSurfaceUVs(e, mat, g, i);
          const P = e.attributes.position, N = e.attributes.normal, T = e.attributes.uv; pos.set(P.array, v * 3); uv.set(T.array, v * 2);
          for (let k = 0; k < P.count; k++) for (let j = 0; j < 3; j++) nor[(v + k) * 4 + j] = Math.round(N.array[k * 3 + j] * 127);
          if (col) { const r = Math.round(q.c.r * 255), s = Math.round(q.c.g * 255), b = Math.round(q.c.b * 255); for (let k = v * 4, z = (v + P.count) * 4; k < z; k += 4) { col[k] = r; col[k + 1] = s; col[k + 2] = b; } }
          fit = e.userData.surfaceUV; v += P.count; rooms[q.room + 1] += P.count; yield;
        }
        for (let i = 1; i <= n; i++) rooms[i] += rooms[i - 1];
        const geo = new THREE.BufferGeometry(), bytes = a => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), 3, 0, true); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', bytes(nor)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) geo.setAttribute('color', bytes(col));
        geo.computeBoundingSphere(); geo.computeBoundingBox(); geo.userData.solidWhole = true; if (fit) geo.userData.surfaceUV = fit;   // (for him the whole of it stands there; and it is laid out: js/surfaces.js put a copy without that in its place, sent once more)
        const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; Object.assign(mesh.userData, { rooms, noShadow: true, castLocked: true, fcamKeep: true }); g.add(mesh); yield;
      }
      H.hands = {};
      for (const k of ['hour', 'minute']) { const h = sc.children.find(o => o.name === 'tool__' + k), q = H.hands[k] = new THREE.Group(), C = FARM_HOUSE.clock; q.name = 'farmHouse:' + k; if (h) h.traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); c.castShadow = false; c.receiveShadow = true; c.userData.castLocked = c.userData.fcamKeep = true; q.add(c); } }); q.scale.setScalar(FARM_U); q.position.set(C.x * FARM_U, 0.25 + (FARM_HOUSE.up + C.y) * FARM_U, C.z * FARM_U); g.add(q); }
      H.seen = -1; farmHouseSend(g, (1 << n) - 1);   // (all of it named by number: js/picturebatch.js leaves such a shape alone)
      if (typeof shaderWarmShapeOf === 'function' && !window.KELO_SHADER_WARM_OFF) g.children.forEach(o => { if (o.isMesh) shaderWarmShapeOf(o, true); });   // (to the graphics card a few a frame, not all 35 of them as the door opens)
      return g;
    }
function farmHouseBuild(shell, ms = 2) {
      const H = farmHouse; if (H.group && H.group.parent === farmGroup) return;
      if (!H.job || H.job.shell !== shell) { const sc = farmGlbLoad('farmhouseIn'); if (!sc) return; H.job = { shell, steps: farmHouseSteps(shell, sc) }; }
      const t = performance.now(); let s; do s = H.job.steps.next(); while (!s.done && performance.now() - t < ms);
      if (s.done) { H.job = null; H.group = s.value; farmGroup.add(H.group); }
    }
// The rooms in sight from a place in the house, one bit each: its own, and what shows through the openings, each no wider than the one before leaves it
function farmHouseSee(x, z, room, from = -1, l = null, r = null, deep = 0) {
      let seen = 1 << room; if (deep > 4) return seen;
      FARM_HOUSE.gaps.forEach((G, i) => {
        if (i === from || (G[0] !== room && G[1] !== room)) return; const next = G[0] === room ? G[1] : G[0], dx = G[4] - G[2], dz = G[5] - G[3], m = 0.12 / Math.hypot(dx, dz);   // (12 cm to spare: he looks round a jamb with the picture's edge)
        let a = [G[2] - dx * m - x, G[3] - dz * m - z], b = [G[4] + dx * m - x, G[5] + dz * m - z]; const t = Math.max(0, Math.min(1, ((x - G[2]) * dx + (z - G[3]) * dz) / (dx * dx + dz * dz)));
        if (Math.hypot(G[2] + dx * t - x, G[3] + dz * t - z) < 0.4) { seen |= farmHouseSee(x, z, next, i, l, r, deep + 1); return; }   // (in the opening itself)
        const turn = (p, q) => p[0] * q[1] - p[1] * q[0]; if (turn(a, b) < 0) [a, b] = [b, a];
        if (l) { if (turn(l, a) < 0) a = l; if (turn(b, r) < 0) b = r; if (turn(a, b) <= 0 || a[0] * b[0] + a[1] * b[1] < 0 && turn(l, r) >= 0 && turn(a, r) < 0) return; }
        seen |= farmHouseSee(x, z, next, i, a, b, deep + 1);
      });
      return seen;
    }
// Only those are sent: of every surface the stretch from the first room in sight to the last
function farmHouseSend(g, seen) {
      if (farmHouse.seen === seen) return; farmHouse.seen = seen; const lo = Math.log2(seen & -seen), hi = 31 - Math.clz32(seen);
      for (const o of g.children) { const L = o.userData.rooms; if (!L) continue; o.geometry.setDrawRange(L[lo], L[hi + 1] - L[lo]); farmInShow(o, L[hi + 1] > L[lo]); }
    }
function farmHouseRoom(x, z) { return FARM_HOUSE.rooms.find(r => x >= r[1] && x < r[2] && z >= r[3] && z < r[4]) || null; }
// The room somebody is in as the box its walls, floor and ceiling make in the world (js/followcam.js fcamRoomAt), else null. Without it the lens stood in a wall or out in the yard, looking
// back through the house, as he sat down at the table or lay down in the bed. One and the same object for a room, as long as the house stands where it does
const farmHouseBoxes = { sig: '', list: [] };
function farmHouseViewBox(p) {
      if (!farmHouse.group || !p || typeof farmSite !== 'function' || !farmSite() || !farmBuildingMeshes.farmhouse) return null;
      const q = farmInLocal('farmhouse', p, farmHouseAt.c), R = farmHouseRoom(q.x, q.z); if (!R) return null;
      const y0 = farmBuildingMeshes.farmhouse.position.y + 0.25 + FARM_HOUSE.up * FARM_U, y1 = y0 + FARM_HOUSE.ceil * FARM_U; if (p.y < y0 - 1 || p.y > y1) return null;
      const r = farmBuildingRect('farmhouse'), B = farmHouseBoxes, sig = [r.x, r.z, y0, farmInFlip('farmhouse')].join(); if (B.sig !== sig) { B.sig = sig; B.list.length = 0; }
      const i = FARM_HOUSE.rooms.indexOf(R); if (B.list[i]) return B.list[i];
      const a = farmInAt('farmhouse', R[1], R[3]), b = farmInAt('farmhouse', R[2], R[4]); return B.list[i] = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y0, y1 };
    }
function farmHouseFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return;
      const H = farmHouse, S = FARM_HOUSE, shell = farmBuildingMeshes.farmhouse, b = farmState().buildings.farmhouse;
      if (!shell || !shell.userData.glb || !b || b.stage !== 'done' || !shell.userData.joined) { if (H.group) { if (H.group.parent) H.group.parent.remove(H.group); H.group = null; } if (H.lamp) H.lamp.visible = false; return; }
      const dt = Math.min(0.1, Math.max(0, (now - (H.t || now)) / 1000)), L = farmInLocal('farmhouse', camera.position, farmHouseAt.a); H.t = now;
      const out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), y = (camera.position.y - shell.position.y) / FARM_U, inside = out === 0 && y < 2.9;
      if (out < S.load) farmHouseBuild(shell, Math.max(2, dt * 100));   // (a tenth of a slow picture)
      const sig = [Boolean(farmBarnSolidsHave('farmhouse')), Boolean(farmBarnSolidsHave('farmhouseIn'))].join(); if (sig !== H.sig) { H.sig = sig; farmBuildingObstacles(); }
      const him = state.botPos ? farmInLocal('farmhouse', state.botPos, farmHouseAt.b) : null, heIn = Boolean(him) && Math.abs(him.x) < S.hw && Math.abs(him.z) < S.hd;
      // the front door: for him as he comes to it, from either side
      const D = S.door, near = Boolean(him && H.group) && Math.abs(him.x) < 1.6 && him.z - S.hd < D.at && S.hd - him.z < D.into, step = D.speed / D.swing * dt, leaf = (shell.userData.doors || {}).front;
      H.door = Math.max(0, Math.min(1, H.door + (near ? step : -step)));
      // (his own body is told of the swinging leaf at once: found on the round over everything, it was shut to him for seconds after it stood open)
      if (leaf) { const a = H.door * D.swing, c = Math.cos(a), n = Math.sin(a), hx = D.x * FARM_U, hz = D.z * FARM_U, turned = leaf.rotation.y !== a; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); if (turned && typeof solidLookAll === 'function') { leaf.updateMatrixWorld(); for (const o of leaf.children) if (solid.recs.has(o)) solidLookAll(o); } }
      const show = H.drawn = Boolean(H.group) && (inside || (H.door > 0 && out < S.seeOpen && L.z > S.hd));
      if (show) { const x = Math.max(-6.39, Math.min(6.39, L.x)), z = Math.max(-4.99, Math.min(4.99, L.z)), at = inside ? S.rooms.indexOf(farmHouseRoom(x, z)) : -1; farmHouseSend(H.group, at < 0 ? (1 << S.rooms.length) - 1 : farmHouseSee(x, z, at)); }   // (from the porch every window shows its room)
      if (H.group) farmInShow(H.group, show); farmInShow(shell.userData.small, out < S.small);
      H.pane = Math.max(0, Math.min(1, H.pane + (show ? dt : -dt) / 0.35));
      // the lamps: while somebody is in there and it is dark, out of doors or under low clouds; by day the light of its windows does. His lit windows show from outside
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, home = Boolean(H.group) && (inside || heIn), P = S.lamp; H.want = home && dark > (H.want ? 0.16 : 0.22);
      H.k = Math.max(0, Math.min(1, H.k + (H.want ? dt : -dt) / P.up)); H.day = Math.max(0, Math.min(1, H.day + (inside ? dt : -dt) / P.up)); for (const m of H.lens) m.emissiveIntensity = 1.5 * H.k; for (const m of H.glow) m.emissiveIntensity = 0.55 * H.k;
      farmHouseLit(heIn && !state.isSleeping ? S.rooms.indexOf(farmHouseRoom(him.x, him.z)) : -1);
      H.glass.opacity = 1 - 0.86 * H.pane; H.glass.emissiveIntensity = 0.8 * H.k * dark * (1 - H.pane);
      if (!H.lamp && home) { H.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); H.lamp.visible = false; scene.add(H.lamp); }
      if (H.lamp) {
        const day = P.day * H.day * (1 - dark) * (1 - H.k); H.lamp.visible = H.k > 0 || day > 0.01;
        const q = inside ? L : heIn ? him : null, R = q && farmHouseRoom(q.x, q.z); if (R) { const p = farmInAt('farmhouse', R[5], R[6]); H.lamp.position.set(p.x, shell.position.y + 0.25 + (S.up + 1.62) * FARM_U, p.z); }
        H.lamp.intensity = P.intensity * H.k + day; H.lamp.color.setHex(P.colour).lerp(farmHouseSky, day / (H.lamp.intensity || 1));
      }
      if (typeof farmHouseLifeFrame === 'function') farmHouseLifeFrame(now, dt, H, shell);
      if (show && H.hands) { const w = worldNow(), h = w.hour + (w.minute || 0) / 60; H.hands.hour.rotation.z = -h / 12 * Math.PI * 2; H.hands.minute.rotation.z = -(h % 1) * Math.PI * 2; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmHouseFrame);
