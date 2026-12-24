// Kelo-bot-1 — js/farmcoop.js
// Loaded after farmhouselife.js. The chicken coop and what he does in it (assets/models/farm/coop.glb, tools/blender/farm/coop.py): its door, the hens' hatch, its lamp and the dust in the
// light, eggs one by one out of the nests into a wire basket, feed into the hanging feeder, the droppings board scraped clean. Metres in the coop's own frame, +z its front.
const FARM_COOP = {
  hw: 3, hd: 2, floor: 0.25, see: 26, day: 7,                              // floor: units over the ground; see: metres its inside is drawn from; days between two cleanings
  door: { x: -1.97, z: 1.98, swing: 1.6, near: 2.8 }, step: { x: -1.4, z: 3.7 }, sill: { x: -1.5, z: 1.25 }, mid: { x: -1.5, z: 0.1 },
  nest: { x: -2.64, z: -1.1, w: 0.33, y: [0.59, 0.99], stand: -1.975, at: [-0.58, 0.05] },
  feeder: { x: 0.55, z: 0.55, stand: -0.09 }, lamp: { x: 0, y: 1.85, z: 0.3 },
  board: { y: 0.515, from: -1.74, to: -1.28, stand: -0.5, at: [-1.2, 0.2, 1.6], handle: 0.86 }
};
const farmCoop = { door: 0, pop: 1, eggs: null, shown: -1, dust: null, taken: 0, scraping: 0, t: 0 };
const farmCoopV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('coop', x, z), g = farmBuildingMeshes.coop; return o.set(q.x, g.position.y + FARM_COOP.floor + y * FARM_U, q.z); };
function farmCoopMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.coop, b = farmState().buildings.coop; return Boolean(g && g.userData.glb && b && b.stage === 'done') && g; }
function farmCoopSolids() {
      const g = farmBuildingMeshes.coop, sc = farmBarnSolidsHave('coop'), L = sc && sc.userData.solids; if (!g || !g.userData.glb || !L) return null; const f = farmInFlip('coop');
      return L.map(([x, z, hw, hd, wall]) => ({ x: g.position.x + f * x * FARM_U, z: g.position.z + f * z * FARM_U, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, coop: true, low: !wall }));
    }
function farmCoopOpen() { return Boolean(farmCoopMade()) && farmObstacleList.some(o => o.coop); }
function farmCoopFloorAt(x, z) {
      const g = farmCoopMade(); if (!g) return null; const p = farmInLocal('coop', { x, z }, {});
      return Math.abs(p.x) < FARM_COOP.hw && Math.abs(p.z) <= FARM_COOP.hd ? g.position.y + FARM_COOP.floor : null;
    }
// In and out by its door: the farm's own squares are wider than that. null: neither end is in it
function farmCoopWay(from, to) {
      if (state.riding || !farmCoopOpen()) return null;
      const C = FARM_COOP, a = farmInLocal('coop', from, {}), b = farmInLocal('coop', to, {}), at = q => farmInAt('coop', q.x, q.z), home = q => Math.abs(q.x) < C.hw && Math.abs(q.z) < C.hd + 0.3, ha = home(a), hb = home(b); if (!ha && !hb) return null;
      currentPathPartial = false; const bend = q => (q.z > 0.9 && q.x < -0.9 ? [] : [at(C.mid)]);
      if (ha && hb) return [...(Math.hypot(a.x - b.x, a.z - b.z) < 0.9 ? [] : bend(b)), { x: to.x, z: to.z }];
      if (hb) { const s = at(C.step); return [...farmPathInside(from, s), at(C.sill), ...bend(b), { x: to.x, z: to.z }]; }
      const s = at(C.step); return [...bend(a), at(C.sill), s, ...farmPathInside(s, to)];
    }
// Its inside apart from its outside, each joined: one draw a material, the inside only for somebody near
function farmCoopDress(g) {
      const inside = new THREE.Group(), outside = new THREE.Group(); inside.name = 'farmCoop:inside'; outside.name = 'farmCoop:outside'; const join = q => { q.children.forEach(o => { for (const k of ['piece', 'glb', 'shade', 'boards']) delete o.userData[k]; }); farmJoin(q); };
      const sc = farmGlbScene('coop'); sc.children.forEach(n => { if (/^stock__/.test(n.name)) n.traverse(o => { if (!o.isMesh) return; const c = new THREE.Mesh(o.geometry.clone(), farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); c.position.multiplyScalar(FARM_U); c.scale.multiplyScalar(FARM_U); c.userData.solidPass = 'loose litter'; c.receiveShadow = true; if (n.name === 'stock__droppings') { c.userData.noMerge = true; g.userData.dung = c; c.userData.top = c.position.y; } inside.add(c); }); });
      g.children.slice().forEach(o => { if (!o.isMesh) return; if (/^own\.pane/.test(o.material.name)) { o.material.transparent = true; o.material.opacity = 0.25; o.castShadow = false; } if (/^own\.lens/.test(o.material.name)) g.userData.bulb = o.material; (/^fit__(?!ramp)/.test(o.userData.piece || '') ? inside : outside).add(o); });
      const dung = g.userData.dung; if (dung) inside.remove(dung); join(inside); join(outside); if (dung) inside.add(dung);
      inside.children.forEach(o => { o.castShadow = false; }); for (const d of Object.values(g.userData.doors || {})) { d.userData.solidDoor = d.userData.fadeWhole = true; join(d); } g.add(outside, inside); g.userData.inside = inside;
    }
// Eggs as they lie in the straw: up to thirty, three a nest
function farmCoopEggAt(i, o) { const N = FARM_COOP.nest, k = i % 10, m = Math.floor(i / 10); return farmCoopV(N.x + [0, 0.07, 0.03][m], N.y[k % 2] + 0.012, N.z + (Math.floor(k / 2) + 0.5) * N.w + [-0.05, 0, 0.06][m], o); }
function farmCoopEggs(g, n) {
      const C = farmCoop; if (!C.eggs || C.eggs.userData.of !== g) { if (C.eggs) { scene.remove(C.eggs); C.eggs.dispose(); } const e = farmLifeEgg(); if (!e) return; C.eggs = new THREE.InstancedMesh(e.geometry, e.material, 30); C.eggs.userData.of = g; C.eggs.userData.solidPass = 'eggs in the nests'; C.eggs.name = 'farmCoop:eggs'; const v = new THREE.Vector3(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler();
        for (let i = 0; i < 30; i++) C.eggs.setMatrixAt(i, M.compose(farmCoopEggAt(i, v), q.setFromEuler(E.set(1.35, i * 2.1, 0)), new THREE.Vector3().copy(e.scale))); C.eggs.frustumCulled = false; scene.add(C.eggs); C.shown = -1; }
      if (C.shown !== n) { C.shown = n; C.eggs.count = n; } C.eggs.visible = n > 0;
    }
function farmCoopPiece(name) {
      const sc = farmGlbScene('coop'), n = sc && sc.children.find(o => o.name === 'tool__' + name); if (!n) return null; const g = new THREE.Group(); g.name = 'farmCoop:' + name; g.userData.solidPass = 'in his hands'; g.userData.ownSize = true;
      n.traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); g.add(c); } }); g.scale.setScalar(FARM_U); return g;
    }
// (the egg's own shape, baked to units)
function farmLifeEgg() { const p = farmCoopPiece('egg'), m = p && p.children[0]; if (!m) return null; const g = m.geometry.clone(); g.applyMatrix4(m.matrix); return { geometry: g, material: m.material, scale: p.scale }; }
function farmCoopDirt() { const X = farm2State(); return Math.max(0, Math.min(1, (farmDayNow() - (X.coopDay === undefined ? farmDayNow() - 4 : X.coopDay)) / FARM_COOP.day)); }
function farmCoopFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return; const g = farmCoopMade(), C = farmCoop, S = FARM_COOP; if (!g || !g.userData.inside) { if (C.eggs) C.eggs.visible = false; return; }
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('coop', camera.position, {}), out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), show = out < S.see; C.t = now;
      farmInShow(g.userData.inside, show); if (C.solid !== farmBarnSolidsHave('coop')) { C.solid = farmBarnSolidsHave('coop'); farmBuildingObstacles(); }
      const him = farmInLocal('coop', state.botPos, {}), D = S.door, near = Math.abs(him.x + 1.5) < 1.6 && Math.abs(him.z - 2) < D.near, swing = C.door = Math.max(0, Math.min(1, C.door + (near ? dt : -dt) * 2.4)), leaf = (g.userData.doors || {}).main, pop = g.userData.doors.pop;
      if (leaf) { const a = -farmLifeSmooth(swing) * D.swing, c = Math.cos(a), n = Math.sin(a), hx = D.x * FARM_U, hz = D.z * FARM_U, turned = leaf.rotation.y !== a; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); if (turned && typeof solidLookAll === 'function') { leaf.updateMatrixWorld(); for (const o of leaf.children) if (solid.recs.has(o)) solidLookAll(o); } }
      C.pop = Math.max(0, Math.min(1, C.pop + (worldNow().isNight && (typeof hensHome !== 'function' || hensHome()) ? -dt : dt) / 4)); if (pop) pop.position.y = C.pop * 0.5 * FARM_U;   // (shut when it is dark, up with the light)
      const n = show ? Math.min(30, Math.max(0, Math.round(farm2State().flock.nestEggs || 0) - C.taken)) : 0; farmCoopEggs(g, n);
      const dung = g.userData.dung; if (dung) { const k = C.scraping ? 1 - C.scraping : farmCoopDirt(); dung.visible = k > 0.02; }
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, inside = out === 0 && camera.position.y < g.position.y + 2.7 * FARM_U, h = worldNow().hour, lit = dark > 0.2 && h > 5 && h < 21; if (g.userData.bulb) { g.userData.bulb.emissive.setHex(0xffe2b0); g.userData.bulb.emissiveIntensity = lit ? 2.2 : 0; }
      const want = inside || (Math.abs(him.x) < S.hw && Math.abs(him.z) < S.hd); if (want && !farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); scene.add(farmHouse.lamp); }
      const lamp = farmHouse.lamp; if (want) { farmCoopV(S.lamp.x, S.lamp.y - 0.15, S.lamp.z, lamp.position); lamp.color.setHex(lit ? 0xffd9a0 : 0xe4ecf2); lamp.intensity = lit ? 11 : 10 * (1 - dark); lamp.visible = lamp.intensity > 0.01; }   // (the house's own lamp, he is never in both)
      if (inside && !C.dust) { const N = 90, P = new Float32Array(N * 3); C.dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), new THREE.PointsMaterial({ color: 0xfff2d8, size: 0.011, transparent: true, opacity: 0.45, depthWrite: false })); C.dust.name = 'farmCoop:dust'; C.dust.frustumCulled = false; C.dust.userData.solidPass = 'dust'; scene.add(C.dust); }
      if (C.dust) { C.dust.visible = inside; if (inside) { const a = C.dust.geometry.attributes.position, v = C.v || (C.v = new THREE.Vector3()), t = now / 1000; for (let i = 0; i < a.count; i++) { const f = i * 0.618034; farmCoopV(-1.6 + (f % 1) * 4 + 0.15 * Math.sin(t * 0.11 + i), 0.3 + ((f * 7.3 + t * 0.006) % 1) * 1.5, -0.9 + ((f * 3.7) % 1) * 2.6 + 0.12 * Math.cos(t * 0.13 + i * 2), v); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true; } }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmCoopFrame);

// --- His work in it
const farmCoopSpot = (x, z, dx, dz) => { const f = farmInFlip('coop'); return { ...farmInAt('coop', x, z), face: Math.atan2(f * dx, f * dz) }; };
// One egg after another out of the straw, over, and into the basket on his other hand
async function farmCoopGather(eggs, ms) {
      const N = FARM_COOP.nest, C = farmCoop, lie = Math.min(30, eggs), basket = farmCoopPiece('basket'), one = farmLifeEgg(); if (!basket || !one) return null;
      const heap = new THREE.InstancedMesh(one.geometry, one.material, 30), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(); heap.count = 0; for (let i = 0; i < 30; i++) { const r = i < 18 ? 0.02 + 0.075 * Math.sqrt((i + 0.5) / 18) : 0.02 + 0.06 * Math.sqrt((i - 17.5) / 12), a = i * 2.4; heap.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * r, i < 18 ? 0.018 : 0.055, Math.sin(a) * r), q.setFromEuler(E.set(1.4, a, 0)), new THREE.Vector3(1, 1, 1))); } basket.add(heap);
      setCarriedObject(basket, 0, { inHand: true }); const egg = new THREE.Mesh(one.geometry, one.material); egg.scale.copy(one.scale); egg.userData.solidPass = 'in his hand'; scene.add(egg); egg.visible = false;
      const A = new THREE.Vector3(), B = new THREE.Vector3(), H = new THREE.Vector3(), P = new THREE.Vector3(); let ok = true;
      try {
        if (typeof hensNested === 'function' && hensNested() && (await farm2StandAt(farmCoopSpot(-0.45, 0, -1, -0.15)))) for (const t = keloClock(); hensNested() && t() < 9000;) await keloNextFrame();   // (they hop out first: he does not reach under them)
        for (let s = 0; s < 2 && ok; s++) {
          if (!(await farm2StandAt(farmCoopSpot(N.stand, N.at[s], -1, 0)))) { ok = false; break; }
          const mine = []; for (let i = lie - 1; i >= 0; i--) if ((Math.floor((i % 10) / 2) < 3) === (s === 0)) mine.push(i); if (!mine.length) continue;
          const each = Math.max(1500, ms / Math.max(1, lie));
          for (const i of mine) {
            const c = keloClock(); let had = false;
            const hand = () => { const k = Math.min(1, c() / each), e = farmLifeSmooth; farmCoopEggAt(i, A); A.y += 0.05; basket.getWorldPosition(B); B.y += 0.22 * FARM_U; const f = k < 0.36 ? 1 - e(k / 0.36) : k < 0.5 ? 0 : e((k - 0.5) / 0.38); H.lerpVectors(A, B, f); H.y += Math.sin(Math.PI * f) * 0.1 * FARM_U; return { l: null, r: H }; };
            setKeloReach(hand, each + 4000); const T = () => { const k = c() / each; egg.visible = k >= 0.46 && k < 0.9; if (egg.visible) { keloRightHand.localToWorld(P.set(0, -KELO_PALM, 0)); egg.position.copy(P); } if (k >= 0.46 && !had) { had = true; C.gone.add(i); farmCoopHide(i); } };
            try { while (c() < each) { await keloNextFrame(); T(); if (state.riding) { ok = false; break; } } } finally { clearKeloReach(hand); } heap.count = Math.min(30, heap.count + 1); if (!ok) break;
          }
        }
      } finally { scene.remove(egg); C.gone.clear(); }
      return ok ? basket : null;
    }
farmCoop.gone = new Set();
function farmCoopHide(i) { const e = farmCoop.eggs; if (!e) return; e.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); e.instanceMatrix.needsUpdate = true; }
// The droppings board scraped to its rim, three places along it, and fresh straw to follow
async function farmCoopClean() {
      const S = FARM_COOP.board, X = farm2State(), C = farmCoop, blade = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); if (!farmCoopOpen()) return false;
      farmSay('Going to clean the hen house', '🐔', 'Somebody has to. The hens have never offered.'); const tool = farmCoopPiece('scraper'); if (!(await farm2StandAt(farmCoopSpot(S.at[0], S.stand, 0, -1)))) return farmRouteWait('reaching the coop'); if (!tool) return false; scene.add(tool);
      try {
        for (let i = 0; i < 3; i++) {
          if (i) tool.visible = false; if (i && !(await farm2StandAt(farmCoopSpot(S.at[i], S.stand, 0, -1)))) return false; tool.visible = true; farmSay('Scraping the droppings board', '🐔', i ? 'It all goes on the field in spring.' : 'Under the roosts, where they sleep and do not aim.');
          const c = keloClock(), ms = Math.max(5000, jobMinutesMs(1.2)), pull = () => { const t = c() / 1000, k = (t / 1.7) % 1, z = S.from + (S.to - S.from) * (k < 0.7 ? farmLifeSmooth(k / 0.7) : 1 - farmLifeSmooth((k - 0.7) / 0.3)), x = S.at[i] - 0.5 + ((Math.floor(t / 1.7) % 5) + 0.5) * 0.2, lift = k < 0.7 ? 0 : 0.02;
            farmCoopV(x, S.y + 0.075 + lift, z, blade); farmCoopV(S.at[i] + (x - S.at[i]) * 0.45, S.y + 0.075 + 0.02, z + S.handle, r); tool.position.copy(blade); d.subVectors(r, blade).normalize(); tool.quaternion.setFromUnitVectors(up, d); l.copy(blade).addScaledVector(d, 0.62 * FARM_U); return { l, r }; };
          setKeloReach(pull, ms + 3000); try { while (c() < ms) { await keloNextFrame(); C.scraping = Math.max(0.01, (i + c() / ms) / 3); if (state.riding) return false; } } finally { clearKeloReach(pull); }
        }
        X.coopDay = farmDayNow(); farmDiary('Cleaned the hen house', '🐔', 'I scraped the droppings board under the roosts clean, from one end to the other.'); farmHouseChoreDone('coop:muck'); return true;
      } finally { scene.remove(tool); C.scraping = 0; }
    }
