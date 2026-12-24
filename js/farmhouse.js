// Kelo-bot-1 — js/farmhouse.js
// Loaded after farmbarnwork.js. The farmhouse and its rooms (assets/models/farm/farmhouse.glb, farmhouse_in.glb, tools/blender/farm/farmhouse.py): the outside is drawn like
// any building; the rooms are fetched when somebody comes near and drawn only for a camera inside, or one before the open front door. Metres in the house's own frame, +z its front.

const FARM_HOUSE = {
  hw: 6.5, hd: 5, up: 0.2,                       // (its floor over the slab: level with the porch)
  load: 70, seeOpen: 40, small: 45,              // metres from the walls: fetched at, drawn at through the open door, the porch's small things
  door: { x: -0.53, z: 4.9, swing: 1.5, speed: 1.6, at: 2.6 },   // hung on its west jamb, opens into the mudroom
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
      const door = (g.userData.doors || {}).front; if (door) { door.children.forEach(o => { for (const k of ['piece', 'glb', 'shade', 'glass', 'boards']) delete o.userData[k]; }); farmJoin(door); door.traverse(o => { if (o.isMesh) { o.castShadow = o.material !== farmHouse.glass; o.userData.castLocked = true; } }); }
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
      const D = S.door, near = Boolean(him && H.group) && Math.abs(him.x) < 1.6 && Math.abs(him.z - S.hd) < D.at, step = D.speed / D.swing * dt, leaf = (shell.userData.doors || {}).front;
      H.door = Math.max(0, Math.min(1, H.door + (near ? step : -step)));
      if (leaf) { const a = H.door * D.swing, c = Math.cos(a), n = Math.sin(a), hx = D.x * FARM_U, hz = D.z * FARM_U; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); }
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
