// Kelo-bot-1 — js/farmhouse.js
// Loaded after farmbarnwork.js. The farmhouse and its rooms (assets/models/farm/farmhouse.glb, farmhouse_in.glb, tools/blender/farm/farmhouse.py): the outside is drawn like
// any building; the rooms are fetched when somebody comes near and drawn only for a camera inside, or one before the open front door. Metres in the house's own frame, +z its front.

const FARM_HOUSE = {
  hw: 6.5, hd: 5, up: 0.2,                       // (its floor over the slab: level with the porch)
  load: 70, seeOpen: 40, small: 45,              // metres from the walls: fetched at, drawn at through the open door, the porch's small things
  door: { x: -0.53, z: 4.9, swing: 1.5, speed: 2.4, at: 3, into: 4.4, leaf: 1.12 },   // hung on its west jamb, opens into the mudroom
  clock: { x: -3.67, y: 1.72, z: -0.565 },
  lamp: { colour: 0xffd9a0, intensity: 14, distance: 13, decay: 1.7, up: 0.5 },
  rooms: [   // x0, x1, z0, z1, its lamp
    ['kitchen', -6.4, -1.65, -0.65, 5, -3.7, 2.45], ['hall', -1.65, 1.65, -0.65, 2.25, 0, 0.8], ['mudroom', -1.65, 1.65, 2.25, 5, 0, 3.55], ['living', 1.65, 6.4, -0.65, 5, 4, 2.2],
    ['bathroom', -6.4, -3.35, -5, -0.65, -4.85, -2.6], ['desk', -2.35, 0.95, -5, -0.65, -0.7, -2.4], ['bedroom', 0.95, 6.4, -5, -0.65, 3.75, -2.2]]
};
const farmHouse = { group: null, lamp: null, k: 0, t: 0, door: 0, pane: 0, hands: null, lens: [], glass: null, sig: '', drawn: false };
const farmHouseAt = { a: { x: 0, z: 0 }, b: { x: 0, z: 0 } };

// What is in his way in there: the parts' own bounds, as the models bring them; null until both files are in (then it is one closed box: js/farm.js farmBuildingObstacles)
function farmHouseSolids() {
      const g = farmBuildingMeshes.farmhouse, out = [], f = farmInFlip('farmhouse'); if (!g || !g.userData.glb) return null;
      for (const key of ['farmhouse', 'farmhouseIn']) {
        const sc = farmBarnSolidsHave(key), L = sc && sc.userData.solids; if (!L) return null;
        for (const [x, z, hw, hd, wall] of L) out.push({ x: g.position.x + f * x * FARM_U, z: g.position.z + f * z * FARM_U, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, house: true, low: !wall });
      }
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
      if (!farmHouse.glass) { const m = farmHouse.glass = new THREE.MeshStandardMaterial({ color: 0x4c5860, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 1, emissive: 0xffd08a, emissiveIntensity: 0 }); m.name = 'farmHouse:glass'; m.userData.keepLook = true; }
      const small = new THREE.Group(); small.name = 'farmHouse:small'; small.userData.part = true;
      g.traverse(o => {
        if (!o.isMesh) return; const p = o.userData.piece || '';
        if (/^own\.glass/.test(o.material.name)) { o.material = farmHouse.glass; o.userData.glass = true; }
        if (/^own\.lens/.test(o.material.name)) { farmHouse.lens.push(o.material); o.material.emissive.setHex(0xffe2b0); }
        farmHouseTint(o);
        o.userData.shade = /^(walls__b_long|walls__d_gable|roof__a_deck|roof__f_chimney|fit__b_posts|fit__d_porchroof|door__front)$/.test(p) && !o.userData.glass;
      });
      g.children.slice().forEach(o => { if (o.isMesh && /^fit__(e_light|f_chairs)$/.test(o.userData.piece || '')) { delete o.userData.piece; delete o.userData.glb; small.add(o); } });
      // (joined here by who throws a shadow and who does not: joined together the clapboards would throw theirs too)
      const at = { true: new THREE.Group(), false: new THREE.Group() };
      g.children.slice().forEach(o => { if (o.isMesh) { const s = o.userData.shade; for (const k of ['piece', 'glb', 'shade', 'glass', 'boards']) delete o.userData[k]; at[s].add(o); } });
      const door = (g.userData.doors || {}).front; if (door) { door.userData.solidDoor = true; door.children.forEach(o => { for (const k of ['piece', 'glb', 'shade', 'glass', 'boards']) delete o.userData[k]; }); farmJoin(door); door.traverse(o => { if (o.isMesh) { o.castShadow = o.material !== farmHouse.glass; o.userData.castLocked = true; } }); }
      for (const s of ['true', 'false']) { at[s].name = 'farmHouse:' + (s === 'true' ? 'shade' : 'outside'); at[s].userData.part = true; farmJoin(at[s]); g.add(at[s]); at[s].traverse(o => { if (o.isMesh) { o.castShadow = s === 'true'; o.userData.castLocked = true; } }); }
      farmJoin(small); small.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.castLocked = true; } }); g.add(small); g.userData.small = small;
    }
// Every colour of a plain surface (paint, plastic, rubber) in one mesh, the colours in its corners: the rooms in half the draws
const farmHouseTints = new Map();
function farmHouseTint(o) {
      const key = o.material.userData.surfaceKey, S = key && SURFACES[key]; if (!S || !S.plain || S.metal) return;
      let m = farmHouseTints.get(key);
      if (!m) { m = surfaceDress(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true }), key); m.name = 'farmHouseTint:' + key; m.userData.keepLook = true; farmHouseTints.set(key, m); }
      const n = o.geometry.attributes.position.count, c = o.material.color, A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = c.r; A[i * 3 + 1] = c.g; A[i * 3 + 2] = c.b; }
      o.geometry.setAttribute('color', new THREE.BufferAttribute(A, 3)); o.material = m;
    }
function farmHouseBuild(shell) {
      const H = farmHouse, sc = farmGlbLoad('farmhouseIn'); if (!sc) return;
      if (H.group && H.group.parent === farmGroup) return;
      const g = farmBuildingFromGlb('farmhouseIn', sc); g.name = 'farmInside:farmhouse'; g.position.copy(shell.position); g.rotation.copy(shell.rotation); delete g.userData.stages;
      g.traverse(o => { if (!o.isMesh) return; for (const k of ['piece', 'glb', 'boards', 'shade']) delete o.userData[k]; if (/^own\.lens/.test(o.material.name)) { H.lens.push(o.material); o.material.emissive.setHex(0xffe2b0); } farmHouseTint(o); });
      farmJoin(g);
      H.hands = {};
      for (const k of ['hour', 'minute']) { const n = sc.children.find(o => o.name === 'tool__' + k), q = H.hands[k] = new THREE.Group(), C = FARM_HOUSE.clock; q.name = 'farmHouse:' + k; if (n) n.traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); q.add(c); } }); q.scale.setScalar(FARM_U); q.position.set(C.x * FARM_U, 0.25 + (FARM_HOUSE.up + C.y) * FARM_U, C.z * FARM_U); g.add(q); }
      g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData.castLocked = o.userData.fcamKeep = true; } });
      g.visible = false; g.userData.solidKept = true; farmGroup.add(g); H.group = g;
    }
function farmHouseRoom(x, z) { return FARM_HOUSE.rooms.find(r => x >= r[1] && x < r[2] && z >= r[3] && z < r[4]) || null; }
function farmHouseFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return;
      const H = farmHouse, S = FARM_HOUSE, shell = farmBuildingMeshes.farmhouse, b = farmState().buildings.farmhouse;
      if (!shell || !shell.userData.glb || !b || b.stage !== 'done' || !shell.userData.joined) { if (H.group) { if (H.group.parent) H.group.parent.remove(H.group); H.group = null; } if (H.lamp) H.lamp.visible = false; return; }
      const dt = Math.min(0.1, Math.max(0, (now - (H.t || now)) / 1000)), L = farmInLocal('farmhouse', camera.position, farmHouseAt.a); H.t = now;
      const out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), y = (camera.position.y - shell.position.y) / FARM_U, inside = out === 0 && y < 2.9;
      if (out < S.load) farmHouseBuild(shell);
      const sig = [Boolean(farmBarnSolidsHave('farmhouse')), Boolean(farmBarnSolidsHave('farmhouseIn'))].join(); if (sig !== H.sig) { H.sig = sig; farmBuildingObstacles(); }
      const him = state.botPos ? farmInLocal('farmhouse', state.botPos, farmHouseAt.b) : null, heIn = Boolean(him) && Math.abs(him.x) < S.hw && Math.abs(him.z) < S.hd;
      // the front door: for him as he comes to it, from either side
      const D = S.door, near = Boolean(him && H.group) && Math.abs(him.x) < 1.6 && him.z - S.hd < D.at && S.hd - him.z < D.into, step = D.speed / D.swing * dt, leaf = (shell.userData.doors || {}).front;
      H.door = Math.max(0, Math.min(1, H.door + (near ? step : -step)));
      // (his own body is told of the swinging leaf at once: found on the round over everything, it was shut to him for seconds after it stood open)
      if (leaf) { const a = H.door * D.swing, c = Math.cos(a), n = Math.sin(a), hx = D.x * FARM_U, hz = D.z * FARM_U, turned = leaf.rotation.y !== a; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); if (turned && typeof solidLookAll === 'function') { leaf.updateMatrixWorld(); for (const o of leaf.children) if (solid.recs.has(o)) solidLookAll(o); } }
      const show = H.drawn = Boolean(H.group) && (inside || (H.door > 0 && out < S.seeOpen && L.z > S.hd));
      if (H.group) farmInShow(H.group, show); farmInShow(shell.userData.small, out < S.small);
      H.pane = Math.max(0, Math.min(1, H.pane + (show ? dt : -dt) / 0.35));
      // the lamps: while somebody is in there, by day too under a low light; his lit windows show from outside
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, on = Boolean(H.group) && (inside || heIn), P = S.lamp;
      H.k = Math.max(0, Math.min(1, H.k + (on ? dt : -dt) / P.up)); for (const m of H.lens) m.emissiveIntensity = 2 * H.k * Math.max(0.35, dark);
      H.glass.opacity = 1 - 0.86 * H.pane; H.glass.emissiveIntensity = 0.8 * H.k * dark * (1 - H.pane);
      if (!H.lamp && on) { H.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); H.lamp.visible = false; scene.add(H.lamp); }
      if (H.lamp) {
        H.lamp.visible = H.k > 0;
        const q = inside ? L : heIn ? him : null, R = q && farmHouseRoom(q.x, q.z); if (R) { const p = farmInAt('farmhouse', R[5], R[6]); H.lamp.position.set(p.x, shell.position.y + 0.25 + (S.up + 1.86) * FARM_U, p.z); }
        H.lamp.intensity = P.intensity * H.k * (0.6 + 0.4 * Math.min(1, dark * 1.4));
      }
      if (show && H.hands) { const w = worldNow(), h = w.hour + (w.minute || 0) / 60; H.hands.hour.rotation.z = -h / 12 * Math.PI * 2; H.hands.minute.rotation.z = -(h % 1) * Math.PI * 2; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmHouseFrame);
