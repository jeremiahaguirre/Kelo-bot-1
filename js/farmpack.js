// Kelo-bot-1 — js/farmpack.js
// Loaded after farmmilk.js. The packing shed with its walk-in cooler (assets/models/farm/packshed.glb, tools/blender/farm/packshed.py): the sliding door, the cooler's door, the barrel
// washer, the crates that stand there by what the store holds, what of it is drawn from where, and his jobs. Metres in the shed's own frame, +z its front.
const FARM_PACK = {
  hw: 5, hd: 4, floor: 0.25, see: 30, ceil: 3.3, ridge: 4.95, near: 4.2, slide: 2.65, cslide: 1.13, cool: [-4.62, -1.82, -3.68, 0.12], cdoor: -0.9,
  step: [0, 5.5], out: [0, 4.7], sill: [0, 2.9], ways: [[0, 2.9], [0, 0.4], [-0.9, -0.9], [-2.5, -0.9], [-2.62, -1.6], [-3.9, -1.6], [-0.6, -2.3], [1.4, -2.0], [3.6, -1.9], [3.6, 0.2], [-3.2, 1.0], [-1.0, 1.4]],
  windows: [['f', -3.3, 1.6, 1.25, 2.25], ['b', 1.1, 1.6, 1.9, 2.6], ['b', 3.4, 1.6, 1.9, 2.6], ['w', 2, 1.6, 1.75, 2.55], ['e', 1, 1.6, 1.75, 2.55]],
  lamp: { x: 0.8, y: 2.2, z: -0.4, lit: 24, day: 17, distance: 15, decay: 1.4 }, clamp: [-3.2, 2.1, -1.4], drum: { y: 1.0, z: -3.12, turn: 2.3 },
  crate: { w: 0.4, d: 0.3, h: 0.222, grip: 0.205, near: 0.145, kg: 15 }, pallets: [[-4.0, -3.05], [-2.62, -3.05]], solid: [[-4.0, -3.05, 0.6, 0.5], [-2.62, -3.05, 0.6, 0.5], [2.2, 1.2, 0.6, 0.5]], deck: 0.142,
  harvest: { at: [2.2, 0.34], from: [2.2, 0.586, 0.87] }, hopper: { at: [4.45, -2.43], over: [4.45, 1.0, -2.86] }, table: { at: [-0.55, -2.42], x: -0.67, y: 0.742, z: -2.91, pile: [-0.27, 0.582, -2.94], pick: [-0.3, 0.86, -2.79], drop: [-0.56, 0.98, -2.8] },
  scale: { at: [-1.1, -2.42], x: -1.14, y: 0.79 }, stack: { at: [-2.62, -2.19], y: 0.586, z: -2.72 }, old: { at: [-4.0, -2.19], y: 0.586, z: -2.72 },
  egg: { at: [-3.86, 1.55], basket: [-4.36, 0.762, 1.17], take: [-4.31, 0.96, 1.2], lamp: [-4.4, 0.98, 1.46], box: [-4.32, 0.762, 1.73], drop: [-4.29, 0.86, 1.65], rest: [-4.25, 0.81, 1.86], empty: [-4.36, 0.762, 0.93], full: [-4.32, 0.762, 2.06], lift: [-3.86, 1.98], shelf: { at: [-2.85, -0.57], y: 1.062, z: -0.14 }, tall: 0.07, stock: 18 }, days: { rotate: 4 }
};
const FARM_PACK_LOOK = { potato: 0xb0895a, carrot: 0xd6702a, squash: 0xd9ab66, bean: 0x7fae45, apple: 0xb5322c, cherry: 0x7d1424 };
const farmPack = { t: 0, door: 0, cool: 0, k: 0, spin: 0, turn: 0, taken: 0, lens: [], p: {}, l: {}, h: {}, bags: null };
const farmPackAt = (x, z) => farmInAt('packshed', x, z), farmPackV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('packshed', x, z); return o.set(q.x, farmBuildingMeshes.packshed.position.y + FARM_PACK.floor + y * FARM_U, q.z); };
const farmPackSpot = (x, z, dx, dz) => ({ ...farmPackAt(x, z), face: Math.atan2(farmInFlip('packshed') * dx, farmInFlip('packshed') * dz) });
function farmPackMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.packshed, b = farmBuiltAt('packshed'); return Boolean(g && g.userData.glb && g.userData.doors && b && b.stage === 'done') && g; }
function farmPackSolids() {
      const sc = farmPackMade() && farmBarnSolidsHave('packshed'), L = sc && sc.userData.solids; if (!L) return null;
      return [...L, ...FARM_PACK.solid].map(([x, z, hw, hd, wall]) => { const p = farmPackAt(x, z); return { x: p.x, z: p.z, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, pack: true, low: !wall }; });
    }
function farmPackOpen() { return Boolean(farmPackMade()) && farmObstacleList.some(o => o.pack); }
function farmPackIn(p, m = 0) { const q = farmInLocal('packshed', p, farmPack.p); return Math.abs(q.x) < FARM_PACK.hw + m && Math.abs(q.z) < FARM_PACK.hd + m; }
function farmPackCold(q, m = 0) { const C = FARM_PACK.cool; return q.x > C[0] - m && q.x < C[1] + m && q.z > C[2] - m && q.z < C[3] + m; }
function farmPackFloorAt(x, z) {
      const g = farmPackMade(); if (!g) return null; const S = FARM_PACK, p = farmInLocal('packshed', { x, z }, farmPack.p); if (Math.abs(p.x) >= S.hw || p.z < -S.hd || p.z > S.hd + 0.9) return null; if (p.z <= S.hd) return g.position.y + S.floor;
      return Math.abs(p.x) < 1.3 ? g.position.y + S.floor * (1 - (p.z - S.hd) / 0.9) : null;
    }
// In and out by the sliding door, round what stands in there. null: neither end is in it
function farmPackWay(from, to) {
      if (state.riding || !farmPackOpen()) return null; const S = FARM_PACK, a = farmPackIn(from), b = farmPackIn(to); if (!a && !b) return null;
      currentPathPartial = false; const step = farmPackAt(...S.step), sill = farmPackAt(...S.sill), out = farmPackAt(...S.out), W = S.ways.map(q => farmPackAt(...q)), q = farmInLocal('packshed', from, farmPack.h), mid = Math.abs(q.x) < 0.8 && q.z > 3.2 && q.z < 5.3;
      if (mid) return b ? farmShedRound(sill, to, true, W) : [out, step, ...farmPathInside(step, to)];
      if (!a) return [...farmPathInside(from, step), out, ...farmShedRound(sill, to, true, W)]; if (!b) return [...farmShedRound(from, sill, true, W), out, step, ...farmPathInside(step, to)]; return farmShedRound(from, to, false, W);
    }
// The follow camera's room: the hall, or the cooler with its panels round him
function farmPackViewBox(p) {
      const g = p && !state.riding && farmPackMade(); if (!g) return null; const S = FARM_PACK, q = farmInLocal('packshed', p, farmPack.p), y0 = g.position.y + S.floor; if (Math.abs(q.x) > S.hw - 0.15 || Math.abs(q.z) > S.hd - 0.15 || p.y < y0 - 1 || p.y > y0 + 3 * FARM_U) return null;
      const cold = farmPackCold(q), C = S.cool, a = cold ? farmPackAt(C[0], C[2]) : farmPackAt(-4.8, -3.8), b = cold ? farmPackAt(C[1], C[3]) : farmPackAt(4.8, 3.8), key = cold ? 'cold' : 'hall', x0 = Math.min(a.x, b.x), z0 = Math.min(a.z, b.z), L = farmPack.rooms || (farmPack.rooms = {}), o = L[key]; if (o && o.x0 === x0 && o.z0 === z0 && o.y0 === y0) return o;
      return L[key] = { x0, x1: Math.max(a.x, b.x), z0, z1: Math.max(a.z, b.z), y0, y1: y0 + ((cold ? 2.55 : S.ceil) - 0.05) * FARM_U };
    }
// For js/roomsight.js: from in there the outside is drawn only where a pane or the open door shows it
function farmPackSight() {
      const g = farmPackMade(); if (!g || !g.userData.panes) return null; const S = FARM_PACK, U = FARM_U, f = farmInFlip('packshed'), c = farmPackAt(0, 0), y0 = g.position.y - 0.3 * U, y = v => g.position.y + S.floor + v * U, y1 = y(S.ridge), hw = S.hw * U, hd = S.hd * U, box = { x0: c.x - hw, x1: c.x + hw, z0: c.z - hd, z1: c.z + hd, y0, y1 };
      const wall = (axis, at, a, b) => ({ axis, at, a, b, y0, y1, holes: [] }), w = { b: wall('x', c.z - f * hd, box.x0, box.x1), f: wall('x', c.z + f * hd, box.x0, box.x1), w: wall('z', c.x - f * hw, box.z0, box.z1), e: wall('z', c.x + f * hw, box.z0, box.z1) };
      const hole = (side, at, wide, lo, hi, shut) => { const m = (side === 'b' || side === 'f' ? c.x : c.z) + f * at * U, h = [m - wide * U / 2, m + wide * U / 2, y(lo), y(hi)]; if (shut) h.shut = shut; w[side].holes.push(h); };
      for (const q of S.windows) hole(...q); hole('f', 0, 2.4, -0.12, 2.42, () => farmPack.door === 0); const q = { x: 0, z: 0 };
      return { box, walls: Object.values(w), ok: () => { if (farmBuildingMeshes.packshed !== g || !g.visible) return false; farmInLocal('packshed', camera.position, q); const h = (camera.position.y - g.position.y - S.floor) / U; return Math.abs(q.x) < S.hw - 0.15 && Math.abs(q.z) < S.hd - 0.15 && h > 0 && h < S.ceil; } };
    }

// --- How it is drawn ----------------------------------------------------------------------------------------------------
function farmPackDress(g) {
      farmInSplit(g); const D = g.userData.doors, U = FARM_U; g.userData.moved = {}; for (const k of ['cool', 'drum']) if (D[k]) { D[k].userData.solidPass = 'moves out of the way'; g.userData.inner.push(D[k]); } if (D.slide) D.slide.userData.fadeWhole = true;
      const fit = new THREE.Group(); fit.name = 'farmPack:fit'; fit.userData.part = true; g.children.slice().forEach(o => { if (o.isMesh && /^fit__(?!shade)/.test(o.userData.piece || '')) fit.add(o); }); fit.children.forEach(o => { for (const k of ['piece', 'glb', 'tag']) delete o.userData[k]; }); farmJoin(fit); g.add(fit); g.userData.inner.push(fit);
      g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (/^own\.lens/.test(m.name)) { if (!farmPack.lens.includes(m)) farmPack.lens.push(m); m.emissive.setHex(0xfff2de); } if (/^own\.screen/.test(m.name)) { m.emissive.setHex(0x2f8fb8); m.emissiveIntensity = 0.55; } });
      if (typeof makeSignMesh === 'function') { const s = makeSignMesh('PACKING SHED', { bg: '#2e5d3a', fg: '#f8fafc', width: 1.9 * U, height: 0.34 * U }); s.position.set(0, FARM_PACK.floor + 3.08 * U, 4.04 * U); s.userData.sign = true; g.add(s); }
    }
function farmPackFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return; const g = farmPackMade(), C = farmPack, S = FARM_PACK, U = FARM_U; if (!g || !g.userData.moved) return;
      if (farmFar('packshed', C, C.of !== g || C.work || C.door > 0 || C.cool > 0)) return;
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('packshed', camera.position, C.l), H = farmInLocal('packshed', state.botPos, C.h), hx = H.x, hz = H.z, D = g.userData.doors, e = farmLifeSmooth, M = farmMilkSet; C.t = now; if (C.of !== g) { C.of = g; farmBuildingObstacles(); }
      const out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), inside = out === 0 && camera.position.y < g.position.y + (S.ceil + 0.2) * U, he = Math.abs(hx) < S.hw && Math.abs(hz) < S.hd, lz = L.z, lx = L.x;
      // (the big door for one who goes in or out, the cooler's for one who goes in there)
      const bound = farmPackIn(farmBoundFor()), near = (typeof fcamInFarmDoor === 'function' && fcamInFarmDoor('packshed', 0, S.hd)) || !state.riding && Math.abs(hx) < 3 && ((hz <= S.hd && hz > 1.2 && !bound) || (Math.abs(hx) < 1.2 && hz > 3 && hz < S.hd + 1.4) || (hz > S.hd && hz - S.hd < S.near && bound)); C.door = Math.max(0, Math.min(1, C.door + (near ? dt : -dt) / 1.3));
      const cold = farmPackCold(H, 0.1), to = farmInLocal('packshed', farmBoundFor(), C.p), cnear = (typeof fcamInFarmDoor === 'function' && fcamInFarmDoor('packshed', S.cool[1], S.cdoor)) || he && Math.abs(hz - S.cdoor) < 1.6 && Math.abs(hx - S.cool[1]) < 2.2 && (farmPackCold(to, 0.1) !== cold || Math.abs(hx - S.cool[1]) < 0.75); C.cool = Math.max(0, Math.min(1, C.cool + (cnear ? dt : -dt) / 0.9));
      M(D.slide, 0, 0, 0, e(C.door) * S.slide); if (D.cool && D.cool.userData.at !== C.cool) { D.cool.userData.at = C.cool; D.cool.position.z = -e(C.cool) * S.cslide * U; }
      C.turn = Math.max(0, Math.min(1, C.turn + (C.run ? dt : -dt) / 1.5)); if (C.turn > 0 && D.drum) { const a = C.spin = (C.spin + dt * C.turn * S.drum.turn) % (Math.PI * 2), y = (S.drum.y + 0.25 / 1.6) * U, z = S.drum.z * U, c = Math.cos(a), n = Math.sin(a); D.drum.rotation.x = a; D.drum.position.set(0, y - (c * y - n * z), z - (n * y + c * z)); }
      const show = C.drawn = inside || (out < S.see && lz > S.hd && C.door > 0); for (const q of g.userData.inner) farmInShow(q, show); for (const q of g.userData.small || []) farmInShow(q, out < S.see); farmPackCrates(show, he); farmPackBoxes(show, he);
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, on = he || inside || (show && dark > 0.25); C.k = Math.max(0, Math.min(1, C.k + (on ? dt : -dt) / 0.5)); for (const m of C.lens) m.emissiveIntensity = 1.1 * C.k; farmInGlass(g, show, dt, C.k * dark);
      if (on && show) { if (!farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * U, P.decay); scene.add(farmHouse.lamp); } const l = farmHouse.lamp, P = S.lamp, q = cold || (inside && farmPackCold(L)); farmPackV(q ? S.clamp[0] : P.x, q ? S.clamp[1] : P.y, q ? S.clamp[2] : P.z, l.position); l.color.setHex(0xfff4e4); l.intensity = C.k * (q ? 9 : P.lit * dark + P.day * (1 - dark)); l.distance = P.distance * U; l.decay = P.decay; l.visible = true; C.lampOn = true; }   // (the farm's one real light)
      else if (C.lampOn && farmHouse.lamp) { const P = FARM_HOUSE.lamp; C.lampOn = false; farmHouse.lamp.distance = P.distance * U; farmHouse.lamp.decay = P.decay; farmHouse.lamp.intensity = 0; farmHouse.lamp.visible = false; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmPackFrame);

// --- The crates that stand there: one a 15 kg in the store, as many as the two pallets hold, and the day's harvest by the door; one drawing for the crates, one for what is in them
function farmPackGeo(name) { const sc = farmGlbScene('packshed'), n = sc && sc.children.find(o => o.name === 'tool__' + name), L = []; if (n) n.traverse(o => { if (o.isMesh) L.push({ geo: o.geometry.clone().applyMatrix4(o.matrixWorld), mat: farmGlbMat(o.material) }); }); return L; }
// (the west pallet first, its back row first, from the floor up. In the middle of the other one's front two empty crates always stand: on them he sets his own down, its place stays free)
const farmPackSlots = (() => { const L = []; for (const p of [0, 1]) for (const r of [2, 1, 0]) for (let y = 0; y < (r ? 4 : p ? 2 : 3); y++) for (const c of [0, -1, 1]) if (r || !p || c) L.push([p, c * 0.405, -2.72 - r * 0.31, y]); return L; })(), farmPackOld = farmPackSlots.findIndex(q => !q[0] && !q[1] && q[2] === -2.72 && q[3] === 2);
function farmPackStock() { const K = Object.keys(FARM_PACK_LOOK).map(k => [k, Math.ceil(farm2StoreHas(k) / FARM_PACK.crate.kg)]).filter(q => q[1] > 0), sum = K.reduce((a, q) => a + q[1], 0), max = farmPackSlots.length, out = []; for (const [k, n] of K) { const m = sum > max ? Math.max(1, Math.floor(n * max / sum)) : n; for (let i = 0; i < m && out.length < max; i++) out.push(k); } return out; }
function farmPackHarvest() { const X = farm2State(), P = (X.plots || []).find(p => p.toPack); if (P) return [P.toPack.crop, P.toPack.kg]; const B = X.orchard && X.orchard.blocks || {}; for (const k in B) if (B[k].toPack) return [k, B[k].toPack.kg]; return null; }
function farmPackCrates(show, he) {
      const C = farmPack; if (!C.crates && show && farmGlbScene('packshed')) { const n = farmPackSlots.length + 14, a = farmPackGeo('crate')[0], b = farmPackGeo('heap')[0]; if (!a || !b) return; C.crates = [a, b].map((q, i) => { const I = new THREE.InstancedMesh(q.geo, i ? q.mat.clone() : q.mat, n); I.name = 'farmPack:' + (i ? 'heap' : 'crate'); I.frustumCulled = false; I.receiveShadow = true; I.castShadow = !i; I.userData.solidPass = 'on its pallet'; I.count = 0; scene.add(I); return I; }); C.sig = ''; }
      if (!C.crates) return; for (const I of C.crates) farmInShow(I, show && I.count > 0); if (C.work && C.sig) return; if (!show && !he && C.left) { C.left = null; C.taken = 0; C.sig = ''; }
      const H = farmPackHarvest(), S = farmPackStock(), sig = `${C.of && C.of.uuid}|${S.join()}|${H ? H[0] + Math.round(H[1]) : ''}|${C.taken}`; if (sig === C.sig || (he && C.sig && C.left)) return; C.sig = sig; farmPackDraw(S, H);
    }
// The cartons on the cooler's shelf by the dozens in the store, and the empty ones beside the egg bench's candler: one drawing. used: empty ones he has taken
function farmPackBoxes(show, he) {
      const C = farmPack, E = FARM_PACK.egg, U = FARM_U; if (!C.boxes && show) { const a = farmPackGeo('box')[0]; if (!a) return; const I = C.boxes = new THREE.InstancedMesh(a.geo, a.mat, E.stock + 3); I.name = 'farmPack:boxes'; I.frustumCulled = false; I.receiveShadow = true; I.userData.solidPass = 'cartons on their shelf'; scene.add(I); C.eggs = null; }
      const I = C.boxes; if (!I) return; farmInShow(I, show && I.count > 0); if (!show && !he && !C.work && C.box) { C.box.forEach(o => scene.remove(o)); C.box = null; C.used = 0; C.eggs = null; }
      const n = Math.min(E.stock, Math.floor(farm2StoreHas('eggs'))), e = Math.min(3, Math.floor(farmStock('cartons'))), sig = `${C.of && C.of.uuid}|${n}|${e}|${C.used || 0}`; if (sig === C.eggs || (C.eggs && (C.work || C.box) && sig.split('|')[3] === C.eggs.split('|')[3])) return;
      const keep = C.eggs && (C.work || C.box) ? C.eggs.split('|') : null, n1 = keep ? +keep[1] : n, e1 = keep ? +keep[2] : e; C.eggs = `${C.of && C.of.uuid}|${n1}|${e1}|${C.used || 0}`;
      const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), farmInFlip('packshed') < 0 ? Math.PI : 0), s = new THREE.Vector3(U, U, U), v = new THREE.Vector3(); let k = 0; const q1 = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(farmPackQ.up, -Math.PI / 2)), put = (x, y, z, w) => { m.compose(farmPackV(x, y, z, v), w || q, s); I.setMatrixAt(k++, m); };
      for (let i = 0; i < n1; i++) put(-4.3 + (i % 6) * 0.14, E.shelf.y + Math.floor(i / 6) * E.tall, -0.03); for (let i = 0; i < e1 - (C.used || 0); i++) put(E.empty[0], E.empty[1] + i * E.tall, E.empty[2], q1); I.count = k; I.instanceMatrix.needsUpdate = true;
    }
function farmPackDraw(S = farmPackStock(), H = farmPackHarvest()) {
      const C = farmPack, P = FARM_PACK, U = FARM_U, m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), farmInFlip('packshed') < 0 ? Math.PI : 0), s = new THREE.Vector3(U, U, U), v = new THREE.Vector3(), c = new THREE.Color(); let n = 0; const none = new THREE.Matrix4().makeScale(0, 0, 0);
      const put = (x, y, z, k) => { farmPackV(x, y, z, v); m.compose(v, q, s); C.crates[0].setMatrixAt(n, m); C.crates[1].setMatrixAt(n, k ? m : none); C.crates[1].setColorAt(n, c.setHex(FARM_PACK_LOOK[k] || 0xb0895a)); n++; };
      for (const y of [0, 1]) put(P.pallets[1][0], P.deck + y * P.crate.h, -2.72, null); S.forEach((k, i) => { if (k === null) return; const [p, x, z, y] = farmPackSlots[i]; put(P.pallets[p][0] + x, P.deck + y * P.crate.h, z, k); });
      if (H) { const N = Math.min(18, Math.max(3, Math.ceil(H[1] / P.crate.kg))); for (let i = 0; i < N; i++) { if (i === 2 && C.taken) continue; const col = Math.floor(i / 3) % 3; put(2.2 + [0, -1, 1][col] * 0.405, P.deck + (i % 3) * P.crate.h, 0.87 + Math.floor(i / 9) * 0.31, H[0]); } }   // (in threes, the middle of the front first: he takes the uppermost there)
      for (const I of C.crates) { I.count = n; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }
    }

// --- His work in it -------------------------------------------------------------------------------------------------------
function farmPackPiece(name, crop) { const g = new THREE.Group(); farmPackGeo(name).forEach(q => { const mat = crop ? q.mat.clone() : q.mat; if (crop) mat.color.setHex(FARM_PACK_LOOK[crop] || 0xb0895a); const m = new THREE.Mesh(q.geo, mat); m.castShadow = true; g.add(m); }); g.name = 'farmPack:' + name; if (name === 'crate') g.userData.handBars = { x: 0.194, y: 0.205 }; g.userData.solidPass = 'in his hands'; g.userData.ownSize = true; g.scale.setScalar(FARM_U); return g; }
function farmPackCrate(crop, full) { const g = farmPackPiece('crate'), h = farmPackPiece(crop === 'bean' ? 'beanheap' : 'heap', crop); h.scale.setScalar(1); g.add(h); g.userData.fill = k => { h.visible = k > 0.02; h.position.y = -(1 - k) * 0.15; }; g.userData.fill(full); g.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), farmInFlip('packshed') < 0 ? Math.PI : 0); return g; }
function farmPackOver() {
      const C = farmPack, L = new THREE.Vector3(), R = new THREE.Vector3(), was = C.last && Date.now() - C.last.at < 400 ? { l: C.last.l.clone(), r: C.last.r.clone() } : null;
      return (t, h) => { const k = was ? farmLifeSmooth(Math.min(1, t / 450)) : 1; L.copy(h.l); R.copy(h.r); if (k < 1) { L.lerpVectors(was.l, h.l, k); R.lerpVectors(was.r, h.r, k); } C.last = { l: L, r: R, at: Date.now() }; return { l: L, r: R }; };
    }
// farmShedWork (js/farmsheds.js) with his hands on the thing as it moves, and he leans in to what lies a little beyond his arms; from one thing to the next they go over, not in one jump
async function farmPackWork(ms, hands, each) {
      const c = keloClock(), over = farmPackOver(), fn = () => { const t = c(); return over(t, hands(t)); };
      setKeloReach(fn, ms + 4000, { held: true }); try { while (c() < ms) { await keloNextFrame(); if (each) each(c()); if (state.riding) return false; } return true; } finally { clearKeloReach(fn); }
    }
// A hand at either end of a crate, wherever and however it is held
const farmPackT = { a: new THREE.Vector3(), b: new THREE.Vector3(), o: new THREE.Vector3() };
function farmPackHands(c, l, r) {   // (at the ends' near corners: his arms are 46 cm long)
      c.updateMatrixWorld(true); const g = FARM_PACK.crate, { a, b, o } = farmPackT, k = c.worldToLocal(o.copy(keloGroup.position)).z < 0 ? -g.near : g.near; if (c.userData.carton) { a.set(0, 0.04, 0.155); b.set(0, 0.04, -0.155); } else { a.set(0.205, g.grip, k); b.set(-0.205, g.grip, k); } a.applyMatrix4(c.matrixWorld); b.applyMatrix4(c.matrixWorld);
      const h = keloGroup.rotation.y, left = (a.x - b.x) * Math.cos(h) - (a.z - b.z) * Math.sin(h) > 0; l.copy(left ? a : b); r.copy(left ? b : a); return { l, r };
    }
const farmPackQ = { t: new THREE.Quaternion(), y: new THREE.Quaternion(), v: new THREE.Vector3(), x: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0) };
// How it lies when tipped by `tip` about the shed's long side, square to the walls the way it is turned now (a thing he carried in facing north is turned half round: by its angles alone it was set down upside down)
function farmPackLie(c, tip, o = new THREE.Quaternion()) { const T = farmPackQ, v = T.v.set(1, 0, 0).applyQuaternion(c.quaternion), a = Math.round(Math.atan2(-v.z, v.x) / (Math.PI / 2)) * Math.PI / 2; return o.setFromAxisAngle(T.x, tip).multiply(T.y.setFromAxisAngle(T.up, a)); }
async function farmPackMove(c, to, ms, lift = 0.06, tip = 0) { const a = c.position.clone(), q0 = c.quaternion.clone(), q1 = farmPackLie(c, tip), l = new THREE.Vector3(), r = new THREE.Vector3(); return farmPackWork(ms, t => { const k = Math.min(1, t / ms), e = farmLifeSmooth(k); c.position.lerpVectors(a, to, e); c.position.y += Math.sin(Math.PI * k) * lift * FARM_U; c.quaternion.slerpQuaternions(q0, q1, e); return farmPackHands(c, l, r); }); }
// A piece in the palm nearer to p. Laid there once his arms have found their place for this frame: asked for while they are still being worked out the
// hand hung at his side, and the apple he had just picked was drawn in his shin
function farmPackPalm(p, o) { farmPackT.inPalm = o; (farmPackT.palmAt || (farmPackT.palmAt = new THREE.Vector3())).copy(p); }
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { const one = farmPackT.inPalm, p = farmPackT.palmAt; if (!one) return; farmPackT.inPalm = null; let d = 1e9; for (const h of [keloLeftHand, keloRightHand]) { if (!h) continue; h.updateWorldMatrix(true, false); const q = h.localToWorld(farmPackT.o.set(0, -KELO_PALM * 1.6, 0)), e = q.distanceToSquared(p); if (e < d) { d = e; one.position.copy(q); } } });
const farmPackHold = c => c.userData.carton ? farmShedCarry(c, [0, 0.8, 0.34], [0, Math.PI / 2, 0], [0, 0.04, 0.155], [0, 0.04, -0.155]) : farmShedCarry(c, [0, 0.8, 0.37], [0, 0, 0], [0.205, FARM_PACK.crate.grip, -FARM_PACK.crate.near], [-0.205, FARM_PACK.crate.grip, -FARM_PACK.crate.near]);
// From where it stands into his arms, before him; and down from there to a place
async function farmPackUp(c) { const p = new THREE.Vector3(0, 0.8 * FARM_U, (c.userData.carton ? 0.34 : 0.37) * FARM_U).applyAxisAngle(new THREE.Vector3(0, 1, 0), keloGroup.rotation.y).add(keloGroup.position); if (!(await farmPackMove(c, p, 900, 0.03))) return false; farmPackHold(c); return true; }
// Into the cooler and onto the stack with it
async function farmPackStow(c, at = FARM_PACK.stack) { if (!(await farmShedStand(farmPackSpot(...at.at, 0, -1)))) return false; clearKeloReach(); return farmPackMove(c, farmPackV(at.at[0], at.y, at.z), 1000, 0.05); }
async function farmPackJob(rec, key, ms, crop) {
      const S = FARM_PACK, C = farmPack, l = new THREE.Vector3(), r = new THREE.Vector3(), wash = crop === 'potato' || crop === 'carrot', T = S.table; let c = null, one = null, pile = null; await farmUntil(() => C.crates, 8000); if (!C.crates) { await farmTimedWork(rec, key, ms); return true; } C.work = true; if (C.left) { scene.remove(C.left); C.left = null; }
      try {
        // (the first crate off the harvest's pallet, to the washer's hopper or straight onto the table)
        if (!(await farmShedStand(farmPackSpot(...S.harvest.at, 0, 1)))) return false; const from = farmPackV(...S.harvest.from); C.taken = 1; c = farmPackCrate(crop, 1); c.position.copy(from); farmPackDraw(); scene.add(c); if (!(await farmPackWork(400, () => farmPackHands(c, l, r))) || !(await farmPackUp(c))) return false;
        if (wash) {
          farmSay('Washing the harvest', '🚿', 'Into the hopper, and the barrel rolls the soil off under the spray.'); C.run = true; if (!(await farmShedStand(farmPackSpot(...S.hopper.at, 0, -1)))) return false; clearKeloReach(); const over = farmPackV(...S.hopper.over), rest = farmPackV(S.hopper.over[0], 0.98, S.hopper.over[2] + 0.06), f = farmInFlip('packshed');
          if (!(await farmPackMove(c, rest, 500, 0)) || !(await farmPackMove(c, over, 700, 0, -f * 0.75))) return false; 
          if (!(await farmPackWork(2600, t => { c.userData.fill(Math.max(0, 1 - t / 2200)); farmPackLie(c, -f * (0.75 + 0.05 * Math.sin(t / 160)), c.quaternion); return farmPackHands(c, l, r); })) || !(await farmPackMove(c, rest, 700, 0, 0)) || !(await farmPackUp(c))) return false;
        }
        if (!(await farmShedStand(farmPackSpot(...T.at, 0, -1)))) return false; clearKeloReach(); if (!(await farmPackMove(c, farmPackV(T.x, T.y, T.z), 800))) return false;
        farmSay('Grading and packing', '📦', 'The good ones into the crate, the split and the green ones out for the cows.'); one = farmPackPiece('potato', crop); const k = { bean: 0.35, cherry: 0.35, squash: 2, apple: 1.1 }[crop] || 1; one.scale.multiplyScalar(k); scene.add(one); pile = farmPackPiece(crop === 'bean' ? 'beanheap' : 'heap', crop); pile.position.copy(farmPackV(...T.pile)); pile.scale.multiplyScalar(0.92); scene.add(pile); const py = pile.position.y, pick = farmPackV(...T.pick), drop = farmPackV(...T.drop), n0 = wash ? 0 : 0.55, q = new THREE.Vector3(), c0 = keloClock();
        // (each lies in the palm that is there, not where the palm is meant to be; one after the other with his right hand, the left on the crate's rim)
        const over = farmPackOver(), fn = () => { const t = c0(), u = (t / 2600) % 1, b = u < 0.15 ? 0 : u < 0.5 ? farmLifeSmooth((u - 0.15) / 0.35) : u < 0.65 ? 1 : 1 - farmLifeSmooth((u - 0.65) / 0.35); r.lerpVectors(pick, drop, b); r.y += Math.sin(Math.PI * b) * 0.06 * FARM_U; one.visible = u > 0.1 && u < 0.6; farmPackPalm(r, one); const w = Math.min(1, t / Math.max(4000, Math.min(ms * 0.9, 40000))); c.userData.fill(n0 + (1 - n0) * w); pile.position.y = py - Math.max(0, w - 0.4) * 0.13 * FARM_U; farmPackHands(c, l, q); return over(t, { l, r }); };
        setKeloReach(fn, 30 * 60000, { held: true }); try { await farmTimedWork(rec, key, ms); } finally { clearKeloReach(fn); } scene.remove(one); scene.remove(pile); one = pile = null; c.userData.fill(1); C.run = false;
        if (!(await farmPackMove(c, farmPackV(S.scale.x + 0.3, S.scale.y + 0.02, T.z), 500, 0.02)) || !(await farmShedStand(farmPackSpot(...S.scale.at, 0, -1))) || !(await farmPackMove(c, farmPackV(S.scale.x, S.scale.y, T.z), 500, 0.02)) || !(await farmPackWork(1200, () => farmPackHands(c, l, r))) || !(await farmPackUp(c))) return true;
        farmSay('Into the cooler', '❄️', 'Behind the older ones: what came in first goes out first.'); if (await farmPackStow(c)) { C.left = c; c = null; } return true;
      } finally { C.run = false; C.work = false; clearKeloReach(); for (const o of [one, pile, c]) if (o) scene.remove(o); C.taken = 0; C.sig = ''; }
    }
function farmPackChores(add) {
      if (!farmPackOpen() || farmPackStock().length <= farmPackOld) return; const X = farm2State(), T = X.packWork || (X.packWork = {}), day = Math.floor(farmDayNow()); if (T.rotate === undefined) T.rotate = day - 2; if (day - T.rotate >= FARM_PACK.days.rotate) add(33, 'pack:rotate', 'Turn the crates in the cooler', farmPackRotate);
    }
// The oldest forward: a crate from the west pallet onto the one by the door, from where the stand and the kitchen take theirs
async function farmPackRotate() {
      const S = FARM_PACK, C = farmPack, l = new THREE.Vector3(), r = new THREE.Vector3(); let c = null; farmSay('Going to turn the crates in the cooler', '❄️', 'The oldest go out first, so they have to stand in front.'); if (!(await farmShedStand(farmPackSpot(...S.old.at, 0, -1)))) return farmRouteWait('reaching the cooler'); await farmUntil(() => C.crates, 8000); C.work = true;
      try {
        const L = farmPackStock(), i = farmPackOld; if (i >= L.length || !C.crates) return true; if (C.left) { scene.remove(C.left); C.left = null; } farmSay('Turning the crates', '❄️', 'A look into every crate, the soft ones out.'); c = farmPackCrate(L[i], 1); c.position.copy(farmPackV(S.old.at[0], S.old.y, S.old.z));
        L[i] = null; farmPackDraw(L); scene.add(c); if (!(await farmPackWork(jobMinutesMs(0.5), () => farmPackHands(c, l, r))) || !(await farmPackUp(c)) || !(await farmPackStow(c))) return false; C.left = c; c = null;
        farm2State().packWork.rotate = Math.floor(farmDayNow()); farmDiary('Turned the crates in the cooler', '❄️', 'I went through the crates in the cooler and moved the oldest to the front.'); return true;
      } finally { C.work = false; clearKeloReach(); if (c) scene.remove(c); }
    }

// --- The eggs: from his basket one by one over the candler's light into a carton, its lid shut, the full ones stacked and onto the cooler's shelf -----------------------------------------
function farmPackCarton() {   // (an open one: the tray, its twelve eggs, the lid on its back edge)
      const g = new THREE.Group(), tray = farmPackPiece('carton'), lid = new THREE.Group(), top = farmPackPiece('lid'); tray.scale.setScalar(1); top.scale.setScalar(1); tray.rotation.y = Math.PI / 2; lid.position.set(-0.05, 0.035, 0); lid.add(top); g.add(tray); g.add(lid);
      const eggs = tray.children.find(m => /egg/.test(m.material.name)), n = eggs ? eggs.geometry.index.count / 12 : 0; g.scale.setScalar(FARM_U); g.rotation.y = farmInFlip('packshed') < 0 ? Math.PI : 0; g.name = 'farmPack:open'; Object.assign(g.userData, { solidPass: 'in his hands', ownSize: true, carton: true });
      g.userData.fill = k => { if (eggs) { eggs.geometry.setDrawRange(0, Math.round(k * 12) * n); eggs.visible = k > 0.04; } }; g.userData.lid = k => { lid.rotation.z = k * 1.75; }; g.userData.fill(0); g.userData.lid(0); return g;
    }
// true: packed (and the cartons in the cooler); false: called away; null: it cannot be done in here now
async function farmPackEggs(eggs, dozen, ms) {
      const S = FARM_PACK, E = S.egg, C = farmPack, U = FARM_U, e = farmLifeSmooth, basket = carriedObject; if (!farmPackOpen() || !basket || !/basket/.test(basket.name)) return null; const at = farmPackSpot(...E.at, -1, 0); if (!(await farmGo(at, 240000)) || !(await farm2StandAt(at)) || !(await farmStepIn(at))) return false;
      await farmFaceTo(at.face); await farmUntil(() => C.boxes, 8000); if (!C.boxes) return null;
      const N = Math.min(3, dozen), heap = basket.children.find(o => o.isInstancedMesh), h0 = heap ? heap.count : 0, l = new THREE.Vector3(), r = new THREE.Vector3(), q = new THREE.Vector3(), V = a => farmPackV(...a), take = V(E.take), lamp = V(E.lamp); let one = null, open = null, stack = null, done = false; const box = C.box = C.box || []; C.work = true;
      try {
        let down = false; setCarriedObject(null, 0, { to: V(E.basket), placed: () => { down = true; } }); await farmUntil(() => down, 4000); await keloHandoffSettled(); if (basket.parent !== scene) scene.attach(basket); box.push(basket);
        one = farmPackPiece('egg'); one.visible = false; scene.add(one);
        for (let i = 0; i < Math.max(1, N); i++) {
          const put = V(E.drop);
          if (N) {   // (an empty one from the pile over in front of him, and its lid up)
            C.used = (C.used || 0) + 1; open = farmPackCarton(); open.position.copy(V([E.empty[0], E.empty[1] + (Math.min(3, Math.floor(farmStock('cartons'))) - C.used) * E.tall, E.empty[2]])); scene.add(open);
            const from = open.position.clone(), to = V(E.box), y0 = open.rotation.y, near = new THREE.Vector3(), rest = V(E.rest), turn = t => { const k = e(Math.max(0, Math.min(1, (t - 450) / 1000))); open.position.lerpVectors(from, to, k); open.position.y += Math.sin(Math.PI * k) * 0.16 * U; open.rotation.y = y0 - Math.PI / 2 * (1 - k); open.updateMatrixWorld(true); return { l: rest, r: near.set(0, 0.04, -0.155).applyMatrix4(open.matrixWorld) }; };
            turn(0); if (!(await farmPackWork(1450, turn)) || !(await farmPackWork(500, t => { open.userData.lid(e(Math.min(1, t / 450))); return farmPackHands(open, l, r); }))) return false;
          }
          const each = Math.max(1, Math.round(ms / Math.max(1, N) / 2600)) * 2600; let n = -1;
          if (!(await farmPackWork(each, t => {
            const u = (t / 2600) % 1, go = (a, b, k) => r.lerpVectors(a, b, e(k)), lift = k => { r.y += Math.sin(Math.PI * k) * 0.05 * U; };
            if (u < 0.12) r.copy(take); else if (u < 0.32) { go(take, lamp, (u - 0.12) / 0.2); lift((u - 0.12) / 0.2); } else if (u < 0.52) r.copy(lamp); else if (u < 0.7) go(lamp, put, (u - 0.52) / 0.18); else if (u < 0.8) r.copy(put); else { go(put, take, (u - 0.8) / 0.2); lift((u - 0.8) / 0.2); }
            one.visible = u > 0.08 && u < 0.76; if (one.visible) farmPackPalm(r, one); const k = Math.min(1, (t + 2600 * 0.24) / each); if (k !== n) { n = k; if (open) open.userData.fill(Math.floor(k * 12) / 12); if (heap) heap.count = Math.max(0, Math.ceil(h0 * (1 - (i + (N ? k : 0)) / Math.max(1, N) * (N ? dozen * 12 / eggs : 0)))); }
            if (open) farmPackHands(open, l, q); else l.copy(V(E.basket)).setY(take.y); return { l, r };
          }))) return false; one.visible = false;
          if (!open) break; open.userData.fill(1); if (!(await farmPackWork(600, t => { open.userData.lid(1 - e(Math.min(1, t / 520))); return farmPackHands(open, l, r); }))) return false;
          if (!(await farmPackMove(open, V([E.full[0], E.full[1] + i * E.tall, E.full[2]]), 800, 0.1))) return false; if (!stack) stack = open; else stack.attach(open); open = null;
        }
        if (stack) {
          farmSay('Into the cooler', '❄️', 'Cartons on the shelf at one degree, the date on every lid.'); if (!(await farmShedStand(farmPackSpot(...E.lift, -1, 0))) || !(await farmPackWork(400, () => farmPackHands(stack, l, r))) || !(await farmPackUp(stack))) return false; const T = E.shelf;
          if (!(await farmShedStand(farmPackSpot(...T.at, 0, 1)))) return false; clearKeloReach(); if (!(await farmPackMove(stack, farmPackV(T.at[0], T.y, T.z), 1000, 0.05))) return false; box.push(stack); stack = null;
        }
        return done = true;
      } finally { C.work = false; clearKeloReach(); for (const o of [one, open, stack]) if (o) scene.remove(o); if (!done) { box.forEach(o => scene.remove(o)); C.box = null; C.used = 0; } }
    }
