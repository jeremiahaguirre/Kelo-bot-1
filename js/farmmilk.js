// Kelo-bot-1 — js/farmmilk.js
// Loaded after farmsheds.js. The milk house (assets/models/farm/milkhouse.glb, tools/blender/farm/milkhouse.py): his door and the cows' two, what of it is drawn from where, its lamps,
// the milking robot with a cow in it, and his jobs there: pasteurizing and bottling, washing up, the look at the tank. Metres in the house's own frame, +z its front. The cows walk
// straight through, in at the front and out at the back, along x = 3; the wall and the rails keep him and them apart.
const FARM_MILK = {
  hw: 4, hd: 4, floor: 0.25, see: 30, ceil: 3.02, ridge: 4.75,
  man: { x: -1.2, hinge: -0.66, z: 3.99, swing: 2.55, near: 3.4 }, step: { x: -1.2, z: 5.4 }, out: { x: -1.2, z: 4.75 }, sill: { x: -1.2, z: 2.9 },
  ways: [[-1.2, 2.9], [-1.5, 1.4], [-1.5, -0.4], [-1.0, -1.4], [-0.5, 0.6]],
  cow: { x: 3, stand: 1.35, slide: 1.62, hw: 0.7, gate: 3.52, inZ: 2.67, outZ: -0.37, ms: 210 },   // (ms: seconds in the box: washed, cupped, milked, sprayed)
  arm: { x: 0.68, y: 0.1 }, lamp: { x: -1.5, y: 2.1, z: 0, lit: 19, day: 14, distance: 13, decay: 1.4 },
  windows: [['f', -2.85, 1, 1.2, 2.15], ['b', -2.1, 1.2, 1.75, 2.35], ['w', 0.1, 0.9, 1.3, 2.2], ['w', 2, 1.2, 1.3, 2.2], ['e', -1.8, 1.2, 1.6, 2.3], ['e', 1.8, 1.2, 1.6, 2.3]],
  vat: { at: [-2.635, -1.0], l: [-3.05, 0.945, -0.85], r: [-3.05, 0.945, -1.15], paddle: { file: 'items/milk-paddle.glb', metres: 0.78, foot: [-3.22, 0.5, -1.07], hand: [-2.985, 1.115, -1.07] } },
  fill: { stand: -2.86, z: 0.95, deck: 0.72, near: -3.305, far: -3.395, pitch: 0.1, row: 0.045, grip: 0.215, front: 0.1, lever: [-3.22, 1.11, 1.31], pull: 0.13, from: [0.32, 0.32], to: [1.78, 2.24], up: 0.256 },
  gauge: { at: [-2.25, -1.68], button: [-2.25, 1.06, -2.05], rest: [-2.4, 0.93, -2.07] }, screen: { at: [0.13, 0.65], touch: [0.553, 1.17, 0.8], rest: [0.553, 1.06, 0.5] },
  sink: { at: [-0.31, -2.05], bowl: [0.13, 0.76, -1.95], rim: [0.06, 0.815, -2.28] }, rail: { at: [-0.45, 3.36], y: 1.0, x: -0.45, z: 3.755 }, sweep: [[-2.1, 1.0], [-1.3, 1.0], [-0.5, 1.0]],
  days: { wash: 2, check: 3 }
};
const farmMilk = { t: 0, man: 0, k: 0, door: [0, 0], gate: [1, 0], arm: 0, lever: 0, cow: null, lens: [], tools: {}, p: {}, l: {}, h: {} };
const farmMilkAt = (x, z) => farmInAt('milkhouse', x, z), farmMilkV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('milkhouse', x, z); return o.set(q.x, farmBuildingMeshes.milkhouse.position.y + FARM_MILK.floor + y * FARM_U, q.z); };
function farmMilkMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.milkhouse, b = farmBuiltAt('milkhouse'); return Boolean(g && g.userData.glb && g.userData.doors && b && b.stage === 'done') && g; }
function farmMilkSolids() {
      const sc = farmMilkMade() && farmBarnSolidsHave('milkhouse'), L = sc && sc.userData.solids; if (!L) return null; const C = FARM_MILK.cow, put = ([x, z, hw, hd, wall]) => { const p = farmMilkAt(x, z); return { x: p.x, z: p.z, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, milk: true, low: !(wall || Math.abs(x) > 3.8 || Math.abs(z) > 3.8) }; };
      return [...L, [C.x, 3.93, C.hw, 0.07, 1], [C.x, -3.93, C.hw, 0.07, 1]].map(put);   // (the cows' doorways are not his)
    }
// Where he is going: the end of his way
function farmBoundFor() { return (typeof currentPath !== 'undefined' && currentPath[currentPath.length - 1]) || state.targetPos || state.botPos; }
function farmMilkOpen() { return Boolean(farmMilkMade()) && farmObstacleList.some(o => o.milk); }
function farmMilkIn(p, m = 0) { const q = farmInLocal('milkhouse', p, farmMilk.p); return Math.abs(q.x) < FARM_MILK.hw + m && Math.abs(q.z) < FARM_MILK.hd + m; }
function farmMilkFloorAt(x, z) {
      const g = farmMilkMade(); if (!g) return null; const S = FARM_MILK, p = farmInLocal('milkhouse', { x, z }, farmMilk.p), a = Math.abs(p.z); if (Math.abs(p.x) >= S.hw || a > S.hd + 0.9) return null; if (a <= S.hd) return g.position.y + S.floor;
      const on = Math.abs(p.x - S.cow.x) < 0.8 || (p.z > 0 && Math.abs(p.x - S.man.x) < 0.65); return on ? g.position.y + S.floor * (1 - (a - S.hd) / 0.9) : null;
    }
// In and out by his door, round what stands in there. null: neither end is in it
function farmMilkWay(from, to) {
      if (state.riding || !farmMilkOpen()) return null; const S = FARM_MILK, a = farmMilkIn(from), b = farmMilkIn(to); if (!a && !b) return null;
      currentPathPartial = false; const step = farmMilkAt(S.step.x, S.step.z), sill = farmMilkAt(S.sill.x, S.sill.z), out = farmMilkAt(S.out.x, S.out.z), W = S.ways.map(q => farmMilkAt(...q));
      // (asked again while he is in the doorway: straight on through it first, not slantwise past the jamb or back to the step)
      { const q = farmInLocal('milkhouse', from, farmMilk.p); if (b && Math.abs(q.x - S.man.x) < 0.5 && q.z > 3.2 && q.z < 5.2) return farmShedRound(sill, to, true, W); if (!b && Math.abs(q.x - S.man.x) < 0.5 && q.z > 3.2 && q.z < 5.2) return [out, step, ...farmPathInside(step, to)]; }
      if (!a) return [...farmPathInside(from, step), out, ...farmShedRound(sill, to, true, W)]; if (!b) return [...farmShedRound(from, sill, true, W), out, step, ...farmPathInside(step, to)];
      return farmShedRound(from, to, false, W);
    }
function farmMilkViewBox(p) {
      const g = p && !state.riding && farmMilkMade(); if (!g) return null; const S = FARM_MILK, q = farmInLocal('milkhouse', p, farmMilk.p), y0 = g.position.y + S.floor; if (Math.abs(q.x) > S.hw - 0.15 || Math.abs(q.z) > S.hd - 0.15 || p.y < y0 - 1 || p.y > y0 + 3 * FARM_U) return null;
      // (the milk room alone: the wall to the robot's room is on its east side)
      const a = farmMilkAt(-3.82, -3.82), b = farmMilkAt(0.58, 3.82), o = farmMilk.box, x0 = Math.min(a.x, b.x), z0 = Math.min(a.z, b.z); if (o && o.x0 === x0 && o.z0 === z0 && o.y0 === y0) return o;
      return farmMilk.box = { x0, x1: Math.max(a.x, b.x), z0, z1: Math.max(a.z, b.z), y0, y1: y0 + (S.ceil - 0.05) * FARM_U };
    }
// For js/roomsight.js, as the barn and the machine shed: from in there the outside is drawn only where a pane or an open door shows it
function farmMilkSight() {
      const g = farmMilkMade(); if (!g || !g.userData.panes) return null; const S = FARM_MILK, U = FARM_U, f = farmInFlip('milkhouse'), c = farmMilkAt(0, 0), y0 = g.position.y - 0.3 * U, y = v => g.position.y + S.floor + v * U, y1 = y(S.ridge), hw = S.hw * U, hd = S.hd * U, box = { x0: c.x - hw, x1: c.x + hw, z0: c.z - hd, z1: c.z + hd, y0, y1 };
      const wall = (axis, at, a, b) => ({ axis, at, a, b, y0, y1, holes: [] }), w = { b: wall('x', c.z - f * hd, box.x0, box.x1), f: wall('x', c.z + f * hd, box.x0, box.x1), w: wall('z', c.x - f * hw, box.z0, box.z1), e: wall('z', c.x + f * hw, box.z0, box.z1) };
      const hole = (side, at, wide, lo, hi, shut) => { const m = (side === 'b' || side === 'f' ? c.x : c.z) + f * at * U, h = [m - wide * U / 2, m + wide * U / 2, y(lo), y(hi)]; if (shut) h.shut = shut; w[side].holes.push(h); };
      for (const q of S.windows) hole(...q); hole('f', S.man.x, 1.12, -0.12, 2.12, () => farmMilk.man === 0); hole('f', S.man.x, 0.5, 1.25, 1.85); hole('f', S.cow.x, 1.4, -0.12, 2.22, () => farmMilk.door[0] === 0); hole('b', S.cow.x, 1.4, -0.12, 2.22, () => farmMilk.door[1] === 0);
      const q = { x: 0, z: 0 };
      return { box, walls: Object.values(w), ok: () => { if (farmBuildingMeshes.milkhouse !== g || !g.visible) return false; farmInLocal('milkhouse', camera.position, q); const h = (camera.position.y - g.position.y - S.floor) / U; return Math.abs(q.x) < S.hw - 0.15 && Math.abs(q.z) < S.hd - 0.15 && h > 0 && h < S.ceil; } };
    }

// --- The cows' way through -------------------------------------------------------------------------------------------
// May she go in now: the house stands there as a model, she is in the pen with nowhere to go, nobody else is in there or on the way, and she has not had her turn
function farmMilkMay(a, turn) {
      if (!farmMilkMade()) return false; const s = farm2V.sprites.get(a.id); if (!s) return false; if (s.area === 'milk') return !s.milkOut;
      if (s.milked === turn || s.area !== 'pen' || s.path.length > s.pi) return false; for (const o of farm2V.sprites.values()) if (o !== s && (o.area === 'milk' || o.milkWay)) return false; return true;
    }
function farmMilkTurnKey() { const w = worldNow(); return Math.floor(farmDayNow()) + (w.hour < 12 ? 'a' : 'b'); }
// Her way out: on through the box and the back door, round by the field road to the pen's east gate or straight on to the pasture. Still before the front door she turns back
function farmMilkOut(s, area) {
      const L = farmInLocal('milkhouse', s, farmMilk.p), A = farm2Areas(), pt = p => ({ x: p.x, z: p.z }); s.milkOut = false;
      if (L.z > FARM_MILK.hd + 1.4) return A.spokes.milk.filter(p => farmInLocal('milkhouse', p, farmMilk.h).z > L.z + 0.2).reverse().map(pt).concat(area === 'pen' ? [] : farm2RouteBetween('pen', area));
      s.milkWay = true; const way = L.z > 1.6 ? [farmMilkAt(FARM_MILK.cow.x, FARM_MILK.cow.stand)] : [], W = A.spokes.milkout;
      if (area === 'pasture') return way.concat(W.slice(0, 2).map(pt), A.spokes.pasture.slice(3).map(pt)); return way.concat(W.map(pt), area === 'pen' ? [] : farm2RouteBetween('pen', area));
    }
// A game closed while she stood in there: she is in the box again, not walking out through the wall
function farmMilkFound(s) { if (s.kind === 'hen' || !farmMilkMade() || !farmMilkIn(s)) return false; const q = farmMilkAt(FARM_MILK.cow.x, FARM_MILK.cow.stand); s.x = s.tx = q.x; s.z = s.tz = q.z; s.h = farmInFlip('milkhouse') * Math.PI / 2; s.area = 'milk'; return true; }
function farmMilkGround(s, x, z) { return s.area === 'milk' || s.milkWay ? farmMilkFloorAt(x, z) : null; }
// Doors, gates and arm by where she is; frame by frame
function farmMilkCow(dt) {
      const C = farmMilk, S = FARM_MILK.cow; let who = null, z = 99; if (typeof farm2V !== 'undefined') for (const s of farm2V.big || []) { if (s.area !== 'milk' && !s.milkWay) continue; const L = farmInLocal('milkhouse', s, farmMilk.h); if (s.milkWay && s.area !== 'milk' && (L.z < -FARM_MILK.hd - 1.6 || L.x > 5)) { s.milkWay = false; continue; } if (L.z < 8 && L.x > 0) { who = s; z = L.z; } }
      if (who !== C.cow) { C.cow = who; C.s = 0; } const there = who && who.area === 'milk' && !who.milkOut && Math.abs(z - S.stand) < 0.12 && who.path.length <= who.pi, T = S.ms;
      if (there) { C.s += dt; who.mode = 'stand'; who.t = 9; if (C.s > T) { who.milkOut = true; who.milked = farmMilkTurnKey(); farm2SendTo(who, farm2AreaKey(who.ref, farm2State().herdOut)); } } else if (!who) C.s = 0;
      const go = (v, on, k) => Math.max(0, Math.min(1, v + (on ? dt : -dt) / k));
      C.door[0] = go(C.door[0], who && z > S.inZ - 0.1 && z < 7.5, 2.2); C.door[1] = go(C.door[1], who && z < S.stand + 0.2 && (who.milkWay || C.s > T - 4), 2.2);
      C.gate[0] = go(C.gate[0], !(who && z < S.stand + 0.13), 1.6); C.gate[1] = go(C.gate[1], who && z < S.stand + 0.2 && (who.milkWay || C.s > T - 4), 1.6); C.arm = go(C.arm, there && C.s > 6 && C.s < T - 9, 3.5); C.z = z;
    }
// She waits before a door or a gate that is not open yet
function farmMilkHold(s) {
      if (farmMilk.cow !== s || (s.area !== 'milk' && !s.milkWay)) return false; const S = FARM_MILK.cow, C = farmMilk, z = C.z; if (s.area === 'milk' && !s.milkWay && z > 5.2 && z < 6 && C.door[0] < 0.98) return true; return Boolean(s.milkWay && z < S.stand + 0.13 && z > 0.6 && (C.gate[1] < 0.98 || C.door[1] < 0.98 || C.arm > 0.05));
    }

// --- How it is drawn ----------------------------------------------------------------------------------------------------
const farmMilkTmp = { f: new THREE.Vector3() };
function farmMilkDress(g) {
      farmInSplit(g); const D = g.userData.doors, U = FARM_U; g.userData.moved = {};
      // (what moves in there goes with the inside; the three doors stay)
      for (const k of ['gatein', 'gateout', 'arm', 'lever']) if (D[k]) { D[k].userData.solidPass = 'moves out of the way'; g.userData.inner.push(D[k]); } for (const k of ['man', 'cowin', 'cowout']) if (D[k]) D[k].userData.fadeWhole = true;
      if (g.userData.panes) { const m = g.userData.panes.m.clone(); m.name = 'farmMilk:pane'; m.userData.keepLook = true; g.userData.doorPane = m; D.man.traverse(o => { if (o.isMesh && o.material.name === 'own.glass') { o.material = m; o.userData.noShadow = o.userData.castLocked = true; } }); }
      // (farmInSplit has the fitted things under their own names still: all of them are inside)
      const fit = new THREE.Group(); fit.name = 'farmMilk:fit'; fit.userData.part = true; g.children.slice().forEach(o => { if (o.isMesh && /^fit__(?!shade)/.test(o.userData.piece || '')) fit.add(o); }); fit.children.forEach(o => { for (const k of ['piece', 'glb', 'tag']) delete o.userData[k]; }); farmJoin(fit); g.add(fit); g.userData.inner.push(fit);
      g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (/^own\.lens/.test(m.name)) { if (!farmMilk.lens.includes(m)) farmMilk.lens.push(m); m.emissive.setHex(0xfff2de); } if (/^own\.pane/.test(m.name)) { farmPane(m, 0.22); m.depthWrite = false; } if (/^own\.screen/.test(m.name)) { m.emissive.setHex(0x2f8fb8); m.emissiveIntensity = 0.55; } });
      if (typeof makeSignMesh === 'function') { const s = makeSignMesh('MILK HOUSE', { bg: '#2b4f7a', fg: '#f8fafc', width: 1.6 * U, height: 0.32 * U }); s.position.set(-1.2 * U, FARM_MILK.floor + 2.86 * U, 4.045 * U); s.userData.sign = true; g.add(s); }
    }
function farmMilkSet(o, a, hx, hz, dx = 0, dy = 0) {   // (a leaf turned by a about its hinge, or a thing pushed along)
      if (!o) return; const sig = a * 100 + dx * 10 + dy; if (o.userData.at === sig) return; const U = FARM_U, first = o.userData.at === undefined; o.userData.at = sig; const c = Math.cos(a), n = Math.sin(a); hx *= U; hz *= U; o.rotation.y = a; o.position.set(hx - (c * hx + n * hz) + dx * U, dy * U, hz - (-n * hx + c * hz));
      if (!first && typeof solidLookAll === 'function') { o.updateMatrixWorld(); for (const q of o.children) if (solid.recs.has(q)) solidLookAll(q); }
    }
function farmMilkFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return; const g = farmMilkMade(), C = farmMilk, S = FARM_MILK; if (!g || !g.userData.moved) return;
      if (farmFar('milkhouse', C, C.of !== g || C.man > 0 || C.arm > 0 || C.lever > 0 || C.door[0] > 0 || C.door[1] > 0 || (C.gate[0] > 0 && C.gate[0] < 1) || (C.gate[1] > 0 && C.gate[1] < 1))) return;
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('milkhouse', camera.position, C.l), H = farmInLocal('milkhouse', state.botPos, C.h), hx = H.x, hz = H.z, D = g.userData.doors; C.t = now;
      if (C.of !== g) { C.of = g; farmBuildingObstacles(); } const e = farmLifeSmooth, out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), inside = out === 0 && camera.position.y < g.position.y + (S.ceil + 0.2) * FARM_U, he = Math.abs(hx) < S.hw && Math.abs(hz) < S.hd;
      const lx = L.x, lz = L.z, M = S.man, near = (typeof fcamInFarmDoor === 'function' && fcamInFarmDoor('milkhouse', M.x, S.hd)) || Math.abs(hx - M.x) < 3.6 && hz > 1.6 && hz - S.hd < M.near && !state.riding && (hz < S.hd + 0.1 || (Math.abs(hx - M.x) < 0.9 && hz - S.hd < 1.3) || farmMilkIn(farmBoundFor()));   // (not for one who only walks by: the whole inside was drawn for him)
      C.man = Math.max(0, Math.min(1, C.man + (near ? dt : -dt) * 2.2)); farmMilkCow(dt * farmFastK()); const K = S.cow;
      farmMilkSet(D.man, e(C.man) * M.swing, M.hinge, M.z); farmMilkSet(D.cowin, 0, 0, 0, -e(C.door[0]) * K.slide); farmMilkSet(D.cowout, 0, 0, 0, -e(C.door[1]) * K.slide); farmMilkSet(D.gatein, e(C.gate[0]) * 1.5, K.gate, K.inZ); farmMilkSet(D.gateout, -e(C.gate[1]) * 1.52, K.gate, K.outZ); farmMilkSet(D.arm, 0, 0, 0, e(Math.min(1, C.arm * 1.5)) * S.arm.x, e(Math.max(0, C.arm * 3 - 2)) * S.arm.y); farmMilkSet(D.lever, 0, 0, 0, 0, -C.lever * S.fill.pull);
      const show = C.drawn = inside || (out < S.see && ((lz > S.hd && (C.man > 0 || C.door[0] > 0)) || (lz < -S.hd && C.door[1] > 0))); for (const q of g.userData.inner) farmInShow(q, show); for (const q of g.userData.small || []) farmInShow(q, out < S.see); farmMilkCrates(show, he); if (show && !C.squeegee && farmGlbScene('milkhouse')) { C.squeegee = farmMilkPiece('squeegee'); farmMilkRail(C.squeegee); } if (C.squeegee && !C.out) farmInShow(C.squeegee, show); if (show && !C.paddle) farmMilkPaddleLoad(); if (C.paddle) farmInShow(C.paddle, show);
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, on = he || inside || (show && dark > 0.25); C.k = Math.max(0, Math.min(1, C.k + (on ? dt : -dt) / 0.5)); for (const m of C.lens) m.emissiveIntensity = 1.1 * C.k; farmInGlass(g, show, dt, C.k * dark); { const P = g.userData.panes, q = g.userData.doorPane; if (P && q) { q.opacity = 1 - 0.72 * P.k; q.emissiveIntensity = P.m.emissiveIntensity; } }
      if (on && show) { if (!farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); scene.add(farmHouse.lamp); } const l = farmHouse.lamp, P = S.lamp, c = (he ? hx : lx) > 0.65 ? 2.0 : P.x; farmMilkV(c, P.y, Math.max(-2.4, Math.min(2.4, he ? hz : lz)), l.position); l.color.setHex(0xfff4e4); l.intensity = C.k * (P.lit * dark + P.day * (1 - dark)); l.distance = P.distance * FARM_U; l.decay = P.decay; l.visible = true; C.lampOn = true; }   // (one real light for all the farm's rooms, he is never in two)
      else if (C.lampOn && farmHouse.lamp) { const P = FARM_HOUSE.lamp; C.lampOn = false; farmHouse.lamp.distance = P.distance * FARM_U; farmHouse.lamp.decay = P.decay; farmHouse.lamp.intensity = 0; farmHouse.lamp.visible = false; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmMilkFrame);

// --- The two crates he fills, eight bottles each: one drawing for the crates, one for the bottles, one for the milk in them, one for the caps
const farmMilkM = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p: new THREE.Vector3(), o: new THREE.Vector3() };
function farmMilkGeo(name) { const sc = farmGlbScene('milkhouse'), n = sc && sc.children.find(o => o.name === 'tool__' + name), L = []; if (n) n.traverse(o => { if (o.isMesh) L.push({ geo: o.geometry.clone().applyMatrix4(o.matrixWorld), mat: farmGlbMat(o.material) }); }); return L; }
function farmMilkCrates(show, he) {
      const C = farmMilk; if (!C.crates && show && farmGlbScene('milkhouse')) {
        const X = C.crates = { at: [0, 1].map(() => ({ p: new THREE.Vector3(), rows: [0, 0], caps: [0, 0], spot: '' })) }; for (const [k, n] of [['crate', 2], ['bottle', 16], ['milk', 16], ['cap', 16]]) { const q = farmMilkGeo(k)[0]; if (!q) { C.crates = null; return; } const I = X[k] = new THREE.InstancedMesh(q.geo, q.mat, n); if (k === 'bottle') { q.mat.transparent = true; q.mat = q.mat.clone(); q.mat.opacity = 0.42; q.mat.depthWrite = false; } I.name = 'farmMilk:' + k; I.frustumCulled = false; I.receiveShadow = true; I.userData.solidPass = 'in his hands'; I.userData.ownSize = true; I.userData.castLocked = true; scene.add(I); }
        farmMilkFresh();
      }
      const X = C.crates; if (!X) return; if (X.of !== C.of) { X.of = C.of; farmMilkFresh(); } if (!show && !he && X.used && !C.work) farmMilkFresh(); for (const k of ['crate', 'bottle', 'milk', 'cap']) farmInShow(X[k], show);
    }
// (both empty again on the bench's near end, one on the other: only when nobody looks)
function farmMilkFresh() { const F = FARM_MILK.fill, X = farmMilk.crates; X.used = 0; X.at.forEach((c, i) => { farmMilkV(F.near - 0.02, F.deck + (1 - i) * F.up, F.from[i], c.p); c.rows = [0, 0]; c.caps = [0, 0]; }); farmMilkDraw(); }
function farmMilkDraw() {
      const X = farmMilk.crates, T = farmMilkM, F = FARM_MILK.fill, f = farmInFlip('milkhouse'), U = FARM_U; T.q.setFromAxisAngle(T.o.set(0, 1, 0), f < 0 ? Math.PI : 0); const put = (I, i, x, y, z, k = 1, on = 1) => I.setMatrixAt(i, T.m.compose(T.p.set(x, y, z), T.q, on ? T.s.set(U, U * k, U) : T.s.set(0, 0, 0)));
      X.at.forEach((c, i) => { put(X.crate, i, c.p.x, c.p.y, c.p.z); for (let r = 0; r < 2; r++) for (let j = 0; j < 4; j++) { const n = i * 8 + r * 4 + j, x = c.p.x + f * (r ? 1 : -1) * F.row * U, z = c.p.z + f * (j - 1.5) * F.pitch * U, y = c.p.y + 0.008 * U; put(X.bottle, n, x, y, z); put(X.milk, n, x, y, z, Math.max(0.02, c.rows[r]), c.rows[r] > 0.01); put(X.cap, n, x, y, z, 1, c.caps[r] > 0); } });
      for (const k of ['crate', 'bottle', 'milk', 'cap']) X[k].instanceMatrix.needsUpdate = true;
    }

// --- His work in it -------------------------------------------------------------------------------------------------------
const farmMilkSpot = (x, z, dx, dz) => ({ ...farmMilkAt(x, z), face: Math.atan2(farmInFlip('milkhouse') * dx, farmInFlip('milkhouse') * dz) });
function farmMilkChores(add) {
      if (!farmMilkOpen() || !farm2Adults('dairy').length) return; const X = farm2State(), T = X.milkWork || (X.milkWork = {}), D = FARM_MILK.days, day = Math.floor(farmDayNow()), due = (k, n) => { if (T[k] === undefined) T[k] = day - 1; return day - T[k] >= n; };
      if (due('wash', D.wash)) add(39, 'milk:wash', 'Wash down the milk house', farmMilkWash); if (due('check', D.check)) add(38, 'milk:check', 'Check the milk tank and the robot', farmMilkCheck);
    }
// A crate in his hands, a hand at either end of it; where the crate is his hands are
function farmMilkHands(c, l, r) { const F = FARM_MILK.fill, f = farmInFlip('milkhouse'), U = FARM_U, s = Math.cos(keloGroup.rotation.y - Math.atan2(-f, 0)) >= 0 ? 1 : -1; const x = c.p.x + f * F.front * U; l.set(x, c.p.y + F.grip * U, c.p.z + f * s * 0.2 * U); r.set(x, c.p.y + F.grip * U, c.p.z - f * s * 0.2 * U); return { l, r }; }
async function farmMilkMove(c, to, ms, lift = 0) { const a = c.p.clone(), l = new THREE.Vector3(), r = new THREE.Vector3(); return farmShedWork(ms, t => { const k = Math.min(1, t / ms), e = farmLifeSmooth(k); c.p.lerpVectors(a, to, e); c.p.y += Math.sin(Math.PI * k) * lift * FARM_U; farmMilkDraw(); return farmMilkHands(c, l, r); }); }
// From here along the bench with it before him, his face to it all the way
async function farmMilkCarry(c, z) {
      const F = FARM_MILK.fill, l = new THREE.Vector3(), r = new THREE.Vector3(), a = { ...state.botPos }, b = farmMilkAt(F.stand, z), y = c.p.y, d = Math.hypot(b.x - a.x, b.z - a.z), ms = Math.max(500, d / FARM_U / 0.55 * 1000), dx = c.p.x - a.x, dz = c.p.z - a.z;
      if (!segmentClear(a.x, a.z, b.x, b.z)) return false;
      return farmShedWork(ms, t => { const k = farmLifeSmooth(Math.min(1, t / ms)), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; state.botPos = { x, z }; state.targetPos = { x, z }; c.p.set(x + dx, y, z + dz); farmMilkDraw(); return farmMilkHands(c, l, r); });
    }
async function farmMilkBottles(L) {
      const S = FARM_MILK, F = S.fill, C = farmMilk, l = new THREE.Vector3(), r = new THREE.Vector3(), a = farmMilkV(...S.vat.l), b = farmMilkV(...S.vat.r); if (!(await farmShedStand(farmMilkSpot(...S.vat.at, -1, 0)))) return false; C.work = true;
      try {
        // (his left hand on the vat's rim, with his right he stirs: he stood there 36 s with nothing in his hands)
        await farmUntil(() => C.paddle, 6000); const T = jobMinutesMs(1.2);
        const ok = await farmShedWork(T, t => { l.copy(a); if (!C.paddle) { r.copy(b); return { l, r }; } const k = farmLifeSmooth((t - 900) / 1200) * farmLifeSmooth((T - 900 - t) / 1200); farmMilkPaddle(t / 1000 * 2.1, k); r.copy(C.paddle.userData.hand); return { l, r }; }); if (C.paddle) farmMilkPaddle(0, 0); if (!ok) return false;
        await farmUntil(() => C.crates, 8000); if (!C.crates) return true; if (C.crates.used) farmMilkFresh(); farmSay('Filling the bottles', '🍼', 'Four at a time under the spouts, then the caps on, then the next row.');
        for (let i = 0; i < 2; i++) {
          const c = C.crates.at[i], P = (x, z, y = 0) => farmMilkV(x, F.deck + y, z); if (!(await farmShedStand(farmMilkSpot(F.stand, F.from[i], -1, 0)))) return false; C.crates.used = 1;
          if (!(await farmShedWork(500, () => farmMilkHands(c, l, r))) || !(await farmMilkMove(c, P(F.near + 0.0, F.from[i], 0.03 + (1 - i) * F.up), 500))) return false;
          // (clear of the spouts at that height: down on the bench line, then along it, and in under them)
          if (!(await farmMilkMove(c, P(F.near, F.from[i], 0.012), 500)) || !(await farmMilkCarry(c, F.z)) || !(await farmMilkMove(c, P(F.near, F.z), 250))) return false;
          for (const row of [0, 1]) {
            if (row && !(await farmMilkMove(c, P(F.far, F.z), 900))) return false; const lev = S.fill.lever, rest = new THREE.Vector3();
            const hand = k => { farmMilkHands(c, l, r); farmMilkV(lev[0], lev[1] - k * F.pull, lev[2], rest); C.lever = k; const f = farmInFlip('milkhouse'), left = Math.sin(keloGroup.rotation.y) * f < 0; (left ? l : r).copy(rest); return { l, r }; };
            if (!(await farmShedWork(7600, t => { const k = t < 900 ? 0 : t < 1500 ? farmLifeSmooth((t - 900) / 600) : t < 6300 ? 1 : 1 - farmLifeSmooth(Math.min(1, (t - 6300) / 500)); c.rows[row] = Math.max(c.rows[row], Math.max(0, Math.min(1, (t - 1500) / 4700))); farmMilkDraw(); return hand(k); }))) return false;
            if (!(await farmShedWork(1500, t => { const k = Math.sin(Math.PI * Math.min(1, t / 1300)); if (t > 650 && !c.caps[row]) { c.caps[row] = 1; farmMilkDraw(); } return hand(Math.max(0, k)); }))) return false; C.lever = 0;
          }
          if (!(await farmMilkMove(c, P(F.near, F.z), 700)) || !(await farmMilkMove(c, P(F.near, F.z, 0.012), 200)) || !(await farmMilkCarry(c, F.to[i])) || !(await farmMilkMove(c, P(F.near, F.to[i]), 300))) return false;
        }
        return true;
      } finally { C.work = false; C.lever = 0; clearKeloReach(); }
    }
function farmMilkPiece(name) { const g = new THREE.Group(); farmMilkGeo(name).forEach(q => { const m = new THREE.Mesh(q.geo, q.mat); m.castShadow = true; g.add(m); }); g.name = 'farmMilk:' + name; g.userData.solidPass = 'in his hands'; g.userData.ownSize = true; g.scale.setScalar(FARM_U); return g; }
// The stirrer stands in the pasteurizer's vat, leaning on its rim; a: how far round, k: how far from its rest. Its rod always passes through his hand
function farmMilkPaddle(a, k) {
      const C = farmMilk, o = C.paddle, P = FARM_MILK.vat.paddle, z = Math.sin(a) * 0.075 * k, y = (1 - Math.cos(a * 2)) * 0.028 * k; if (!o) return; const f = o.userData.foot || (o.userData.foot = new THREE.Vector3()), h = o.userData.hand || (o.userData.hand = new THREE.Vector3());
      farmMilkV(P.foot[0], P.foot[1] + y, P.foot[2] + z * 0.8, f); farmMilkV(P.hand[0], P.hand[1] + y, P.hand[2] + z, h); const long = Math.hypot(P.hand[0] - P.foot[0], P.hand[1] - P.foot[1]) * FARM_U; o.quaternion.setFromUnitVectors(FARM_MILK_UP, f.sub(h).negate().normalize()); o.position.copy(h).addScaledVector(f, -long);
    }
const FARM_MILK_UP = new THREE.Vector3(0, 1, 0);
function farmMilkPaddleLoad() {
      const C = farmMilk; if (C.paddle || C.paddleAsked || typeof THREE.GLTFLoader !== 'function') return; C.paddleAsked = true;
      loadRealModelFile(FARM_MILK.vat.paddle).then(m => { if (!m || C.paddle) return; C.paddleAsked = false; if (!farmMilkMade()) return; const g = new THREE.Group(); g.add(copyRealModel(m)); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(FARM_U); g.name = 'farmMilk:paddle'; g.userData.itemName = 'A milk stirrer'; g.userData.ownSize = true; g.userData.solidPass = 'in his hands'; g.visible = false; scene.add(g); C.paddle = g; farmMilkPaddle(0, 0); });
    }
// The squeegee hangs on its rail; out of there while he has it
function farmMilkRail(tool) { farmMilkV(FARM_MILK.rail.x, 0.14, FARM_MILK.rail.z, tool.position); tool.rotation.set(0, 0, 0); tool.visible = true; if (tool.parent !== scene) scene.add(tool); }
async function farmMilkWash() {
      const S = FARM_MILK, l = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), head = new THREE.Vector3(), top = new THREE.Vector3(), d = new THREE.Vector3(); farmSay('Going to wash down the milk house', '🧽', 'Milk forgives nothing. Everything it touches gets washed.');
      if (!(await farmShedStand(farmMilkSpot(...S.sink.at, 1, 0)))) return farmRouteWait('reaching the milk house'); const brush = farmMilkPiece('hand'); scene.add(brush); const f = farmInFlip('milkhouse');
      try {
        farmSay('Scrubbing the sinks', '🧽', 'Hot water, dairy soap, and the brush into the corners.'); const rim = farmMilkV(...S.sink.rim), B = S.sink.bowl;
        // (its handle toward him, the head round and round along the bowl's near side)
        if (!(await farmShedWork(jobMinutesMs(1.2), t => { const a = t / 420; farmMilkV(B[0] - 0.085 + Math.cos(a) * 0.025, B[1] + 0.06 + Math.sin(a * 0.5) * 0.02, B[2] + Math.sin(a) * 0.06, brush.position); brush.rotation.set(-0.55, f < 0 ? Math.PI / 2 : -Math.PI / 2, 0, 'YXZ'); brush.updateMatrixWorld(true); r.set(0, 0.0, -0.03).applyMatrix4(brush.matrixWorld); return { l: rim, r }; }))) return false;
      } finally { scene.remove(brush); clearKeloReach(); }
      const Q = farmMilk.squeegee, R = S.rail; if (!Q || !(await farmShedStand(farmMilkSpot(...R.at, 0, 1)))) return farmRouteWait('reaching the milk house'); const hook = farmMilkV(R.x, R.y, R.z), carry = () => farmShedCarry(Q, [0.25, 0.1, 0.27], [0, Math.PI / 2, 0], null, [0, 0.86, 0]);
      try {
        if (!(await farmShedWork(900, () => ({ l: null, r: hook })))) return false; farmMilk.out = true;
        for (const [x, z] of S.sweep) {
          carry(); if (!(await farmShedStand(farmMilkSpot(x, z, 0, -1)))) return farmRouteWait('washing the milk house'); farmSay('Squeegeeing the floor', '🧽', 'Everything to the drain, corner to corner.');
          const hands = t => { const k = (t / 1700) % 1, e = k < 0.6 ? farmLifeSmooth(k / 0.6) : 1 - farmLifeSmooth((k - 0.6) / 0.4), side = -0.03 + ((Math.floor(t / 1700) % 3) - 1) * 0.1 * e, lift = k < 0.6 ? 0 : 0.04 * Math.sin((k - 0.6) / 0.4 * Math.PI), q = 0.45 + 0.3 * e, tz = 0.16 + 0.04 * e;
            farmMilkV(x - side, lift, z - q, head); farmMilkV(x, lift + Math.sqrt(1.21 - (q - tz) ** 2 - side * side), z - tz, top); d.subVectors(top, head).normalize(); Q.position.copy(head); Q.quaternion.setFromUnitVectors(up, d); r.copy(top); l.copy(head).addScaledVector(d, 0.93 * FARM_U); return { l, r }; };
          if (!(await farmShedWork(jobMinutesMs(0.7), hands))) return false;
        }
        carry(); if (!(await farmShedStand(farmMilkSpot(...R.at, 0, 1)))) return false; clearKeloReach(); farmMilkRail(Q); await farmShedWork(600, () => ({ l: null, r: hook }));
        farm2State().milkWork.wash = Math.floor(farmDayNow()); farmDiary('Washed down the milk house', '🧽', 'I scrubbed the sinks in the milk house and pushed the floor dry to the drain with the squeegee.'); return true;
      } finally { clearKeloReach(); farmMilk.out = false; farmMilkRail(Q); }
    }
async function farmMilkCheck() {
      const S = FARM_MILK, X = farm2State(), l = new THREE.Vector3(), r = new THREE.Vector3(); farmSay('Going to check the milk tank', '🌡️', 'Under four degrees, or it is not milk for long.'); if (!(await farmShedStand(farmMilkSpot(...S.gauge.at, 0, -1)))) return farmRouteWait('reaching the milk house');
      const at = (to, from) => { farmMilkV(...to, r); farmMilkV(...from, l); const y = r.y; return t => { r.y = y + (Math.sin(t / 700) > 0.6 ? 0 : 0.03 * FARM_U); return { l, r }; }; };
      farmSay('Reading the tank', '🌡️', `${Math.round(X.tankL || 0)} L at 3 °C, the stirrer turning.`); if (!(await farmShedWork(jobMinutesMs(0.5), at(S.gauge.button, S.gauge.rest)))) return false;
      if (!(await farmShedStand(farmMilkSpot(...S.screen.at, 1, 0)))) return farmRouteWait('reaching the robot\'s screen'); farmSay('Looking through the robot\'s list', '🐄', 'Who came, how much she gave, and who I have to go and look at.'); if (!(await farmShedWork(jobMinutesMs(0.7), at(S.screen.touch, S.screen.rest)))) return false;
      X.milkWork.check = Math.floor(farmDayNow()); farmDiary('Checked the milk tank and the robot', '🌡️', `The tank had ${Math.round(X.tankL || 0)} L in it at 3 °C, and the robot's list showed no cow late for her milking.`); return true;
    }
