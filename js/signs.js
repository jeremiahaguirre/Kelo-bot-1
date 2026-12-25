// Kelo-bot-1 — js/signs.js
// Loaded before machinemodels.js and scene.js. Every sign, section name and machine label of the game, and the words painted on
// floors (Jeremiah, 2026-12-22: "improve all the workshop sign and section words, some of them are floating some sink into their
// background"; BUG-235). One way to make them all:
//   makeSignMesh(text, { width, height, bg, fg, ... })   a sign on a wall, a beam, or hung from the ceiling
//   mmLabel(parent, text, w, h, x, y, z, { bg, fg, ry }) a small label on a machine or over a door
//   floorWords(parent, text, w, h, x, y, z, { fg, turn }) words painted on a floor
// A sign is a real board: a plate with its edge, the words 3 mm in front of the rim round them, and what carries it is part of it
// (nothing hangs in the air): `back` the distance to the wall behind the words (up to 5 cm the board fills it, further it stands on two
// steel arms), `rods` how far over its top edge the ceiling is (two steel rods, at both ends), `posts` how far under it the ground is.
// All words are drawn on shared sheets, so every sign is one picture with the others (one material: js/workshopbuilding.js
// wsMergeStatic makes one draw call of them), sharp from near (at least 200 dots a metre) and from far (mipmaps, anisotropy), lit by the
// room they are in, with a little light of their own so they can be read at night.
const SIGN = { sheet: 2048, rim: 0.03, proud: 0.005, board: 0.05, rod: 0.014, dots: 240, glow: 0.55, steel: '#8b929a' };
const SIGN_STYLE = { section: { bg: '#1e3a5f', fg: '#f8fafc' }, safety: { bg: '#facc15', fg: '#111827' } };   // one plain style for the whole Workshop: names of places / safety and doors
const signSheets = { board: [], paint: [] };
const signCells = new Map();
const signList = [];                     // every sign made: { mesh, text } (js tests and scripts/sign-check.cjs)
function signSheet(kind) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = SIGN.sheet;
      const ctx = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas);
      tex.anisotropy = 8;
      const mat = kind === 'paint'
        ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })
        : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: SIGN.glow });
      mat.name = kind === 'paint' ? 'floorPaint' : 'signs';
      Object.assign(mat.userData, { keepMap: true, shared: true, keepLook: true, finish: kind === 'paint' ? 'paint' : 'sign' });
      const s = { canvas, ctx, tex, mat, x: 0, y: 40, row: 0, colours: new Map() };   // (its top 40 dots: patches of plain colour)
      signSheets[kind].push(s);
      return s;
    }
// A sheet that has been to the graphics card gets only the piece that is new: the whole sheet again for one more word stopped the
// picture for 50 ms. Many at once (a building going up): the whole sheet, once
const signSent = { at: 0, n: 0, MOST: 4 };
function signSend(s, x, y, w, h) {
      const t = s.tex, R = typeof renderer !== 'undefined' && renderer, now = performance.now();
      if (now - signSent.at > 12) { signSent.at = now; signSent.n = 0; }
      const unseen = typeof shaderWarmFirst !== 'undefined' && shaderWarmFirst.hold;   // (before the first picture: the whole sheet, with the other pictures)
      if (!R || unseen || !R.properties || !R.copyTextureToTexture || !t.version || R.properties.get(t).__version !== t.version || ++signSent.n > signSent.MOST) { t.needsUpdate = true; return; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(s.canvas, x, y, w, h, 0, 0, w, h);
      try { R.copyTextureToTexture(new THREE.CanvasTexture(c), t, null, new THREE.Vector2(x, SIGN.sheet - y - h)); } catch (e) { t.needsUpdate = true; }
    }
// Room for w x h dots on a sheet (rows of cells, 4 dots apart so far-away mipmaps do not mix neighbours up close)
function signRoom(kind, w, h) {
      const pad = 8;
      for (const s of signSheets[kind]) {
        if (s.x + w + pad > SIGN.sheet && s.y + s.row + h + pad <= SIGN.sheet) { s.y += s.row; s.x = 0; s.row = 0; }
        if (s.x + w + pad <= SIGN.sheet && s.y + h + pad <= SIGN.sheet) { const at = { s, x: s.x + pad / 2, y: s.y + pad / 2 }; s.x += w + pad; s.row = Math.max(s.row, h + pad); return at; }
      }
      signSheet(kind);
      return signRoom(kind, w, h);
    }
// The words' own place on the sheet: { s, u0, v0, u1, v1, px } and a dot of the board's plain colour (bu, bv)
function signCell(kind, text, bg, fg, width, height, scale = 1) {
      const key = [kind, text, bg, fg, width.toFixed(3), height.toFixed(3), scale].join('|');
      const old = signCells.get(key);
      if (old) return old;
      // (no wider than a sheet, no finer than 640 dots a metre on the tiny ones)
      const dots = Math.min(Math.max(SIGN.dots * scale, 40 / height), 1024 / 1.6, (SIGN.sheet / 2 - 8) / width > SIGN.dots * 0.55 * scale ? (SIGN.sheet / 2 - 8) / width : (SIGN.sheet - 8) / width);
      const w = Math.max(8, Math.round(width * dots)), h = Math.max(8, Math.round(height * dots)), { s, x, y } = signRoom(kind, w, h), c = s.ctx;
      if (kind === 'board') { c.fillStyle = bg; c.fillRect(x - 4, y - 4, w + 8, h + 8); }
      c.fillStyle = fg;
      let px = Math.round(h * (kind === 'paint' ? 0.86 : 0.6));
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const font = n => `bold ${n}px Inter, Arial, sans-serif`;
      c.font = font(px);
      // (a long name is set smaller, never squeezed or cut off)
      const wide = (c.measureText && c.measureText(text) || {}).width || 0, room = w - Math.max(6, h * 0.3);
      if (wide > room) { px = Math.max(6, Math.floor(px * room / wide)); c.font = font(px); }
      c.fillText(text, x + w / 2, y + h / 2 + px * 0.05);
      signSend(s, x - 4, y - 4, w + 8, h + 8);
      const S = SIGN.sheet, cell = { s, u0: x / S, v0: 1 - (y + h) / S, u1: (x + w) / S, v1: 1 - y / S, bu: (x - 1) / S, bv: 1 - (y - 1) / S, dots };
      signCells.set(key, cell);
      return cell;
    }
// A small patch of one plain colour on the same sheet as the words (rims, rods and arms)
function signColour(s, hex) {
      if (!s.colours.has(hex)) { const i = Math.min(50, s.colours.size); s.ctx.fillStyle = hex; s.ctx.fillRect(i * 40, 0, 40, 40); signSend(s, i * 40, 0, 40, 40); s.colours.set(hex, [(i * 40 + 20) / SIGN.sheet, 1 - 20 / SIGN.sheet]); }
      return s.colours.get(hex);
    }

// Where a board is carried: near both ends. A list says how far at each place: [[x, length], ...], a number the same at both ends
function signEndsOf(w) { const X = w / 2, e = w > 0.7 ? Math.min(0.25, w * 0.12) : X * 0.4; return [-X + e, X - e]; }
function signEnds(L, ends) { return Array.isArray(L) ? L : L > 0 ? ends.map(x => [x, L]) : []; }
function signGeometry(cell, w, h, o) {
      const pos = [], nor = [], uv = [], idx = [];
      const quad = (P, n, T) => { const b = pos.length / 3; P.forEach((p, i) => { pos.push(...p); nor.push(...n); uv.push(...(T.length === 4 ? T[i] : T)); }); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      const flat = [cell.bu, cell.bv];
      const block = (x0, y0, z0, x1, y1, z1, t, front = true) => {
        quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], t); quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], t);
        quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], t); quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], t);
        quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], t); if (front) quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], t);
      };
      const X = w / 2, Y = h / 2, rim = o.rim, ix = X - rim, iy = Y - rim, lip = -o.proud, T = -o.thick;
      // The words' plate in front; round it the rim, a little lower (side by side, never one behind the other: nothing to flicker)
      const cu = (cell.u1 - cell.u0) * rim / w, cv = (cell.v1 - cell.v0) * rim / h, a = [cell.u0 + cu, cell.v0 + cv], b = [cell.u1 - cu, cell.v1 - cv];
      quad([[-ix, -iy, 0], [ix, -iy, 0], [ix, iy, 0], [-ix, iy, 0]], [0, 0, 1], [a, [b[0], a[1]], b, [a[0], b[1]]]);
      const edge = o.edge || flat;
      if (rim > 0) {
        quad([[-X, -Y, lip], [X, -Y, lip], [ix, -iy, lip], [-ix, -iy, lip]], [0, 0, 1], edge); quad([[ix, -iy, lip], [X, -Y, lip], [X, Y, lip], [ix, iy, lip]], [0, 0, 1], edge);
        quad([[-ix, iy, lip], [ix, iy, lip], [X, Y, lip], [-X, Y, lip]], [0, 0, 1], edge); quad([[-X, -Y, lip], [-ix, -iy, lip], [-ix, iy, lip], [-X, Y, lip]], [0, 0, 1], edge);
        quad([[-ix, -iy, lip], [-ix, -iy, 0], [-ix, iy, 0], [-ix, iy, lip]], [-1, 0, 0], flat); quad([[ix, -iy, 0], [ix, -iy, lip], [ix, iy, lip], [ix, iy, 0]], [1, 0, 0], flat);
        quad([[-ix, -iy, lip], [ix, -iy, lip], [ix, -iy, 0], [-ix, -iy, 0]], [0, -1, 0], flat); quad([[-ix, iy, 0], [ix, iy, 0], [ix, iy, lip], [-ix, iy, lip]], [0, 1, 0], flat);
      }
      block(-X, -Y, T, X, Y, rim > 0 ? lip : 0, rim > 0 ? edge : flat, false);
      const S = o.steel, ends = signEndsOf(w), r = SIGN.rod, m = (T + (rim > 0 ? lip : 0)) / 2;
      signEnds(o.arms, ends).forEach(([x, L]) => { block(x - 0.03, -0.03, T - L, x + 0.03, 0.03, T, S); if (h > 0.16) block(x - 0.06, -0.06, T - L, x + 0.06, 0.06, T - L + Math.min(0.012, L / 2), S); });
      signEnds(o.rods, ends).forEach(([x, L]) => { block(x - r, Y, m - r, x + r, Y + L, m + r, S); if (L > 0.05) block(x - 0.05, Y + L - 0.015, m - 0.05, x + 0.05, Y + L, m + 0.05, S); });
      if (o.posts > 0) ends.forEach(x => block(x - 0.04, -Y - o.posts, T - 0.08, x + 0.04, Y - 0.04, T, S));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    }
function signKeep(m, text, cell, w, h, rim, make = null) {
      Object.assign(m.userData, { signText: text, signPx: cell.dots * w, signWords: { x0: -w / 2 + rim, x1: w / 2 - rim, y0: -h / 2 + rim, y1: h / 2 - rim, z: 0 } });
      signList.push({ mesh: m, text, cell, w, h, make, mounted: false });
      return m;
    }
// scale: how much bigger its parent draws it (the shops' own scale). own: a material of its own (a wall that fades), with the shared sheet.
// loose: a tag that comes and goes with ever new words (a thing pointed at): a small picture of its own, thrown away with it.
function makeSignMesh(text, { bg = SIGN_STYLE.section.bg, fg = SIGN_STYLE.section.fg, width = 2.4, height = 0.5, back = 0, rods = 0, posts = 0, thick = 0, scale = 1, own = false, loose = false, rim = Math.min(SIGN.rim, height * 0.1) } = {}) {
      if (loose) return signLoose(text, bg, fg, width, height);
      const cell = signCell('board', text, bg, fg, width, height, scale), t = thick || (back > 0 ? Math.min(back, SIGN.board) : SIGN.board * 0.6);
      const make = { rim, proud: SIGN.proud, thick: Math.max(t, SIGN.proud + 0.004), arms: back > t + 1e-4 ? back - t : 0, rods, posts, steel: signColour(cell.s, SIGN.steel), edge: rim > 0 ? signColour(cell.s, fg) : null };
      const geo = signGeometry(cell, width, height, make);
      let mat = cell.s.mat;
      if (own) { mat = mat.clone(); mat.userData = { ...cell.s.mat.userData, shared: false }; }
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = Boolean(rods || posts || back > 0.1); m.receiveShadow = true;
      return signKeep(m, text, cell, width, height, rim, make);
    }
function signLoose(text, bg, fg, width, height) {
      const c = document.createElement('canvas'), k = Math.min(360, 1024 / width); c.width = Math.round(width * k); c.height = Math.round(height * k);
      const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      let px = Math.round(c.height * 0.6); x.font = `bold ${px}px Inter, Arial, sans-serif`; const wide = (x.measureText(text) || {}).width || 0; if (wide > c.width - 16) x.font = `bold ${Math.floor(px * (c.width - 16) / wide)}px Inter, Arial, sans-serif`;
      x.fillText(text, c.width / 2, c.height / 2 + 1);
      const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
      return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: tex }));
    }
// Small printed labels and plates on machines, doors and columns: the same board, thinner. (x, y, z): the middle of its words
function mmLabel(parent, text, w, h, x, y, z, { bg = '#1f2937', fg = '#f8fafc', ry = 0, back = 0, rods = 0, thick = 0, rim = h >= 0.16 ? Math.min(0.018, h * 0.08) : 0 } = {}) {
      const cell = signCell('board', text, bg, fg, w, h), t = thick || (back > 0 ? Math.min(back, 0.04) : 0.012);
      const make = { rim, proud: rim ? 0.004 : 0, thick: Math.max(t, 0.008), arms: back > t + 1e-4 ? back - t : 0, rods, posts: 0, steel: signColour(cell.s, SIGN.steel), edge: rim ? signColour(cell.s, fg) : null };
      const m = new THREE.Mesh(signGeometry(cell, w, h, make), cell.s.mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      if (parent) parent.add(m);
      return signKeep(m, text, cell, w, h, rim, make);
    }
// Words painted on a floor whose top is at y: paint, not a plate (no box round them, the floor shows between the letters). They are read
// standing at their -z... +z side as turn (a turn about the upright) says.
const FLOOR_PAINT = 0.004;               // 2.5 mm over the floor
function floorWords(parent, text, w, h, x, y, z, { fg = '#a16207', turn = 0 } = {}) {
      const cell = signCell('paint', text, '', fg, w, h), g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
      uv.setXY(0, cell.u0, cell.v1); uv.setXY(1, cell.u1, cell.v1); uv.setXY(2, cell.u0, cell.v0); uv.setXY(3, cell.u1, cell.v0);
      g.computeBoundingBox();
      const m = new THREE.Mesh(g, cell.s.mat);
      m.position.set(x, y + FLOOR_PAINT, z);
      m.rotation.set(-Math.PI / 2, 0, turn);
      m.receiveShadow = true;
      if (parent) parent.add(m);
      return signKeep(m, text, cell, w, h, 0);
    }

// --- Mounting ----------------------------------------------------------------------------------------------
// Once a building stands (js/workshopbuilding.js wsMergeStatic, before its parts are joined; or called for any other group), each of its
// signs is hung on what is really there: if something covers its words it comes forward past it; then the wall behind carries it (the
// board as thick as the gap, or arms that reach it), or the ceiling (rods, each as long as it has to be). Painted words are laid on the
// highest paint or floor under them. So a sign put anywhere near a wall or under a deck hangs right, and tests/signs.test.js says if one does not.
const SIGN_REACH = { cover: 0.2, wall: 0.4, far: 1.2, up: 6 };
function signsUnder(root) { return signList.filter(s => { if (s.mounted) return false; for (let o = s.mesh.parent; o; o = o.parent) if (o === root) return true; return false; }); }
function signsMount(root) {
      const mine = signsUnder(root); if (!mine.length) return 0;
      let top = root; while (top.parent && top.parent !== scene && !top.parent.isScene) top = top.parent;
      top.updateMatrixWorld(true);
      const V = (x, y, z) => new THREE.Vector3(x, y, z), solids = [], signs = new Set(signList.map(s => s.mesh)), box = new THREE.Box3(), ray = new THREE.Raycaster(), a = V(0, 0, 0), dir = V(0, 0, 0), far = new THREE.Box3();
      ray.layers.enableAll();   // (nor does it matter which layer they are on)
      // (a deck or a roof made see-through for the view, Roofs: Off, still carries what hangs from it)
      const cut = new Set([...(typeof wsDeckMeshes !== 'undefined' ? wsDeckMeshes : []), ...(typeof wsDeck3Meshes !== 'undefined' ? wsDeck3Meshes : []), ...(typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : [])]);
      // (what a sign stands in is there for it, hidden just now or not: a floor not shown still carries its machines, and they their panels' words, which hung from the ceiling)
      const holds = new Set([top]); mine.forEach(q => { for (let o = q.mesh.parent; o && o !== top; o = o.parent) holds.add(o); });
      (function walk(o) { if (o.visible === false && !holds.has(o)) return; o.children.forEach(walk); if (!o.isMesh || o.userData.mlFar || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || signs.has(o) || !o.geometry || !o.geometry.attributes.position || (!cut.has(o) && o.material && o.material.transparent && o.material.opacity < 0.5)) return; solids.push([o, new THREE.Box3().setFromObject(o)]); })(top);
      // the first face met from p along d, within `reach`: its distance, or null (both sides of a face count)
      let near = solids; const reach = new THREE.Box3();
      const others = signList.filter(s => s.make && !s.mounted || s.root === top).map(s => s.mesh);
      const cast = (p, d, reach, more = null) => {
        far.makeEmpty().expandByPoint(p).expandByPoint(a.copy(p).addScaledVector(d, reach)).expandByScalar(0.002);
        let best = null; ray.set(p, d); ray.near = 0;
        for (const [o, b] of more ? [...near, ...more] : near) {
          if (!b.intersectsBox(far)) continue;
          const mats = Array.isArray(o.material) ? o.material : [o.material], was = mats.map(m => m.side); mats.forEach(m => { m.side = THREE.DoubleSide; });
          ray.far = best === null ? reach : best; const h = ray.intersectObject(o, false)[0]; mats.forEach((m, i) => { m.side = was[i]; });
          if (h && (best === null || h.distance < best)) best = h.distance;
        }
        return best;
      };
      for (const s of mine) {
        // (only what a ray of this sign can meet: the longest goes up to its ceiling)
        reach.setFromObject(s.mesh).expandByScalar(SIGN_REACH.up + 1); near = solids.filter(q => q[1].intersectsBox(reach));
        const m = s.mesh, k = m.getWorldScale(V(0, 0, 0)).x || 1, n = V(0, 0, 1).transformDirection(m.matrixWorld), at = (u, v, z = 0) => V(u * s.w / 2, v * s.h / 2, z).applyMatrix4(m.matrixWorld);
        s.mounted = true;
        if (!s.make) {   // painted words
          let up = null; for (let u = -0.98, du = 0.07 / Math.max(0.5, s.w / 2); u <= 0.98; u += du) for (const v of [-0.7, 0, 0.7]) { const p = at(u, v), d = cast(p.clone().addScaledVector(n, 0.05), n.clone().negate(), 0.2); if (d !== null && (up === null || 0.05 - d > up)) up = 0.05 - d; }
          if (up !== null) m.translateZ(up / k + FLOOR_PAINT);
          continue;
        }
        if (s.make.posts) continue;
        // how far in front of the words the first face lies (behind them: below 0), at three heights and seven places along
        const look = () => { const out = []; for (const u of [-0.94, -0.6, -0.3, 0, 0.3, 0.6, 0.94]) for (const v of [-0.75, 0, 0.75]) { const d = cast(at(u, v).addScaledVector(n, SIGN_REACH.cover * k), n.clone().negate(), (SIGN_REACH.cover + 0.02) * k); if (d !== null && d > 1e-4) out.push(SIGN_REACH.cover - d / k); } return out; };
        const cover = look().filter(d => d > -0.012 && d < SIGN_REACH.cover - 0.001);
        if (cover.length) { m.translateZ(Math.max(...cover) + 0.02); m.updateMatrixWorld(true); }
        const above = others.filter(o => o !== m && o.parent).map(o => [o, new THREE.Box3().setFromObject(o)]);   // (a sign right over it carries it)
        const ends = signEndsOf(s.w), O = { ...s.make, arms: 0, rods: 0 }, back = x => { const d = cast(at(x / (s.w / 2), 0, -0.0005), n.clone().negate(), SIGN_REACH.far * k); return d === null ? null : d / k + 0.0005; };
        const B = ends.map(back), mid = back(0), top3 = V(0, 1, 0).transformDirection(m.matrixWorld), U = ends.map(x => { const d = cast(at(x / (s.w / 2), 1, -0.007).addScaledVector(top3, 0.002), top3, SIGN_REACH.up, above); return d === null ? null : d / k + 0.002; });
        const wall = lim => B.every(b => b !== null && b <= lim), onWall = list => { const near = Math.min(...list.map(q => q[1])); O.thick = Math.max(0.008, Math.min(near, s.h > 0.16 ? SIGN.board : 0.03)); O.arms = list.map(([x, b]) => [x, b - O.thick]).filter(q => q[1] > 0.002); };
        if (wall(SIGN_REACH.wall)) onWall(ends.map((x, i) => [x, B[i]]));
        else if (mid !== null && mid <= 0.3) onWall([[0, mid]]);   // (one post behind its middle)
        else if (U.every(q => q !== null)) { O.rods = ends.map((x, i) => [x, U[i]]); O.thick = Math.max(O.thick, 0.04); }   // (a board the rods end in, not a plate they stick out of)
        else if (wall(SIGN_REACH.far)) onWall(ends.map((x, i) => [x, B[i]]));
        else { s.loose = true; continue; }   // (nothing to hang it on: the test names it)
        const old = m.geometry; m.geometry = signGeometry(s.cell, s.w, s.h, O); old.dispose(); s.make = O;
        if (O.rods || O.arms.length) m.castShadow = true;
      }
      // where each one is, for the test and the check, also after its building's parts have been joined
      top.updateMatrixWorld(true); mine.forEach(s => { s.root = top; s.host = s.mesh.parent; s.at = new THREE.Matrix4().copy(top.matrixWorld).invert().multiply(s.mesh.matrixWorld); });
      return mine.length;
    }
// Everything else that has signs (the shops, the museum, posts by the road, the racks): once it stands and its real models are in
function signsMountRest() {
      if (!signList.some(s => !s.mounted) || (typeof realModelQueue !== 'undefined' && (realModelQueue.length || realModelLoading))) return;
      const tops = new Set();
      signList.forEach(s => { if (s.mounted) return; let o = s.mesh; while (o.parent && !o.parent.isScene) o = o.parent; if (o.parent) tops.add(o === s.mesh ? o.parent : o); });
      // (one group a turn; a sign standing in the scene by itself keeps what it was made with)
      for (const t of tops) { if (t.isScene) { signList.forEach(s => { if (s.mesh.parent === t) s.mounted = true; }); continue; } signsMount(t); break; }
      for (let i = signList.length - 1; i >= 0; i--) { let o = signList[i].mesh; while (o.parent) o = o.parent; if (signList[i].gone = !o.isScene && !signList[i].at) signList.splice(i, 1); }   // (thrown away again)
    }
// (started with the world: js/scene.js initDiorama3D)
const signsRestTick = () => { try { signsMountRest(); } catch (e) { console.warn('signs', e); } };
