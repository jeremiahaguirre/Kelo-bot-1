// Kelo-bot-1 — js/farmcoop.js
// Loaded after farmhouselife.js. The chicken coop and what he does in it (assets/models/farm/coop.glb, tools/blender/farm/coop.py): its door, the hens' hatch, its lamp and the dust in the
// light, eggs one by one out of the nests into a wire basket, feed into the hanging feeder, the droppings board scraped clean. Metres in the coop's own frame, +z its front.
const FARM_COOP = {
  hw: 3, hd: 2, floor: 0.25, see: 26, day: 7,                              // floor: units over the ground; see: metres its inside is drawn from; days between two cleanings
  door: { x: -1.97, z: 1.98, swing: 1.6, near: 2.8 }, beside: [-2.02, 2.46, 0.03, 0.46, 1],   // (beside: the open leaf, he cut round its end on his way out)
  step: { x: -1.4, z: 3.7 }, sill: { x: -1.5, z: 1.25 }, mid: { x: -1.5, z: 0.1 },
  nest: { x: -2.64, z: -1.1, w: 0.33, y: [0.59, 0.99], stand: -1.975, at: [-0.58, 0.05] },
  feeder: { x: 0.55, z: 0.55, stand: -0.22 }, lamp: { x: 0, y: 1.85, z: 0.3 },
  board: { y: 0.515, from: -1.74, to: -1.28, stand: -0.5, at: [-1.2, 0.2, 1.6], handle: 0.86 }
};
const farmCoop = { door: 0, pop: 1, eggs: null, shown: -1, dust: null, taken: 0, scraping: 0, t: 0 };
const farmCoopV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('coop', x, z), g = farmBuildingMeshes.coop; return o.set(q.x, g.position.y + FARM_COOP.floor + y * FARM_U, q.z); };
function farmCoopMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.coop, b = farmBuiltAt('coop'); return Boolean(g && g.userData.glb && b && b.stage === 'done') && g; }
function farmCoopSolids() {
      const g = farmBuildingMeshes.coop, sc = farmBarnSolidsHave('coop'), L = sc && sc.userData.solids; if (!g || !g.userData.glb || !L) return null; const f = farmInFlip('coop');
      return [...L, FARM_COOP.beside].map(([x, z, hw, hd, wall]) => ({ x: g.position.x + f * x * FARM_U, z: g.position.z + f * z * FARM_U, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, coop: true, low: !wall }));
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
      g.children.slice().forEach(o => { if (!o.isMesh) return; if (/^own\.pane/.test(o.material.name)) { farmPane(o.material, 0.25); o.castShadow = false; } if (/^own\.lens/.test(o.material.name)) g.userData.bulb = o.material; (/^fit__(?!ramp)/.test(o.userData.piece || '') ? inside : outside).add(o); });
      const dung = g.userData.dung; if (dung) inside.remove(dung); join(inside); join(outside); if (dung) inside.add(dung);
      inside.children.forEach(o => { o.castShadow = false; o.userData.fcamKeep = true; });   // (its room holds the camera; the nests went away from before him as he bent to them)
      for (const d of Object.values(g.userData.doors || {})) { d.userData.solidDoor = d.userData.fadeWhole = true; join(d); } g.userData.odd = inside.children.filter(o => o.isMesh && /^own\.(water|lens)/.test(o.material.name)); g.add(outside, inside); g.userData.inside = inside;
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
// (a colour of the file's own is linear, the game's are as on the screen: the eggs were red as tomatoes)
function farmOwnColour(m) { if (!m.userData.asOnScreen) { m.userData.asOnScreen = true; m.color.convertLinearToSRGB(); } return m; }
function farmLifeEgg() { const p = farmCoopPiece('egg'), m = p && p.children[0]; if (!m) return null; farmOwnColour(m.material); const g = m.geometry.clone(); g.applyMatrix4(m.matrix); return { geometry: g, material: m.material, scale: p.scale }; }
function farmCoopDirt() { const X = farm2State(); return Math.max(0, Math.min(1, (farmDayNow() - (X.coopDay === undefined ? farmDayNow() - 4 : X.coopDay)) / FARM_COOP.day)); }
// Its lamp on the timer, 0 to 1: from five while it is dark, and in the evening on till the hens are up (they go in at nine; it went out that very minute), then down slowly over a quarter of an hour
function farmCoopLight(h, dark) { return dark > 0.2 && h > 5 ? Math.max(0, Math.min(1, (21.75 - h) / 0.25)) : 0; }
function farmCoopFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || farmGroup.userData.near === false || !farmSite()) return; const g = farmCoopMade(), C = farmCoop, S = FARM_COOP; if (!g || !g.userData.inside) { if (C.eggs) C.eggs.visible = false; return; }
      if (farmFar('coop', C, C.door > 0 || (C.pop > 0 && C.pop < 1))) return;
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('coop', camera.position, {}), out = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)), show = out < S.see; C.t = now;
      farmCoopToolRest(show); farmInShow(g.userData.inside, show); farmInOdd(g.userData.odd, out); if (C.solid !== farmBarnSolidsHave('coop')) { C.solid = farmBarnSolidsHave('coop'); farmBuildingObstacles(); }
      const him = farmInLocal('coop', state.botPos, {}), D = S.door, near = (typeof fcamInFarmDoor === 'function' && fcamInFarmDoor('coop', -1.5, 2)) || Math.abs(him.x + 1.5) < 1.6 && Math.abs(him.z - 2) < D.near, swing = C.door = Math.max(0, Math.min(1, C.door + (near ? dt : -dt) * 2.4)), leaf = (g.userData.doors || {}).main, pop = g.userData.doors.pop;
      if (leaf) { const a = -farmLifeSmooth(swing) * D.swing, c = Math.cos(a), n = Math.sin(a), hx = D.x * FARM_U, hz = D.z * FARM_U, turned = leaf.rotation.y !== a; leaf.rotation.y = a; leaf.position.set(hx - (c * hx + n * hz), 0, hz - (-n * hx + c * hz)); if (turned && typeof solidLookAll === 'function') { leaf.updateMatrixWorld(); for (const o of leaf.children) if (solid.recs.has(o)) solidLookAll(o); } }
      C.pop = Math.max(0, Math.min(1, C.pop + (worldNow().isNight && (typeof hensHome !== 'function' || hensHome()) ? -dt : dt) / 4)); if (pop) pop.position.y = C.pop * 0.5 * FARM_U;   // (shut when it is dark, up with the light)
      const n = show ? Math.min(30, Math.max(0, Math.round(farm2State().flock.nestEggs || 0) - C.taken)) : 0; farmCoopEggs(g, n);
      const dung = g.userData.dung; if (dung) { const k = C.scraping ? 1 - C.scraping : farmCoopDirt(); dung.visible = k > 0.02; }
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, inside = out === 0 && camera.position.y < g.position.y + 2.7 * FARM_U, h = worldNow().hour, k = farmCoopLight(h, dark), lit = k > 0; if (g.userData.bulb) { g.userData.bulb.emissive.setHex(0xffe2b0); g.userData.bulb.emissiveIntensity = 2.2 * k; }
      const want = inside || (Math.abs(him.x) < S.hw && Math.abs(him.z) < S.hd); if (want && !farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * FARM_U, P.decay); scene.add(farmHouse.lamp); }
      const lamp = farmHouse.lamp; if (want) { if (lit) farmCoopV(S.lamp.x, S.lamp.y - 0.15, S.lamp.z, lamp.position); else farmCoopV(-0.35, 1.85, 1.3, lamp.position); lamp.color.setHex(lit ? 0xffd9a0 : 0xe4ecf2); lamp.intensity = lit ? 20 * k : 22 * (1 - dark); lamp.visible = lamp.intensity > 0.01; }   // (the house's own lamp, he is never in both; by day it is the window's light)
      if (inside && !C.dust) { const N = 90, P = new Float32Array(N * 3); C.dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), new THREE.PointsMaterial({ color: 0xfff2d8, size: 0.011, transparent: true, opacity: 0.45, depthWrite: false })); C.dust.name = 'farmCoop:dust'; C.dust.frustumCulled = false; C.dust.userData.solidPass = 'dust'; scene.add(C.dust); }
      if (C.dust) { C.dust.visible = inside; if (inside) { const a = C.dust.geometry.attributes.position, v = C.v || (C.v = new THREE.Vector3()), t = now / 1000; for (let i = 0; i < a.count; i++) { const f = i * 0.618034; farmCoopV(-1.6 + (f % 1) * 4 + 0.15 * Math.sin(t * 0.11 + i), 0.3 + ((f * 7.3 + t * 0.006) % 1) * 1.5, -0.9 + ((f * 3.7) % 1) * 2.6 + 0.12 * Math.cos(t * 0.13 + i * 2), v); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true; } }
    }
if (typeof keloEveryFrame === 'function') { keloEveryFrame(farmCoopFrame); keloEveryFrame(() => { if (farmCoop.carry) farmCoop.carry(); }); }

// --- His work in it
const farmCoopSpot = (x, z, dx, dz) => { const f = farmInFlip('coop'); return { ...farmInAt('coop', x, z), face: Math.atan2(f * dx, f * dz) }; };
// One egg after another out of the straw, over, and into the basket on his other hand
async function farmCoopGather(eggs, ms) {
      const N = FARM_COOP.nest, C = farmCoop, lie = Math.min(30, eggs), basket = farmCoopPiece('basket'), one = farmLifeEgg(); if (!basket || !one) return null;
      const heap = new THREE.InstancedMesh(one.geometry, one.material, 30), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(); heap.count = 0; for (let i = 0; i < 30; i++) { const r = i < 18 ? 0.02 + 0.075 * Math.sqrt((i + 0.5) / 18) : 0.02 + 0.06 * Math.sqrt((i - 17.5) / 12), a = i * 2.4; heap.setMatrixAt(i, M.compose(new THREE.Vector3(Math.cos(a) * r, i < 18 ? 0.018 : 0.055, Math.sin(a) * r), q.setFromEuler(E.set(1.4, a, 0)), new THREE.Vector3(1, 1, 1))); } basket.add(heap);
      { const b = new THREE.Box3().setFromObject(basket), s = basket.scale.x; basket.userData.hangAt = [0, b.max.y / s - 0.01, 0]; basket.userData.hangLeft = true; }   // (it hung in the air between his palms, the one in the nest and the other at his knee)
      setCarriedObject(basket, 0, { inHand: true }); const egg = new THREE.Mesh(one.geometry, one.material); egg.scale.copy(one.scale); egg.userData.solidPass = 'in his hand'; scene.add(egg); egg.visible = false;
      const A = new THREE.Vector3(), B = new THREE.Vector3(), H = new THREE.Vector3(), P = new THREE.Vector3(), Lh = new THREE.Vector3(); let ok = true;
      try {
        if (typeof hensNested === 'function' && hensNested() && (await farm2StandAt(farmCoopSpot(-0.45, 0, -1, -0.15)))) for (const t = keloClock(); hensNested() && t() < 9000;) await keloNextFrame();   // (they hop out first: he does not reach under them)
        for (let s = 0; s < 2 && ok; s++) {
          if (!(await farm2StandAt(farmCoopSpot(N.stand, N.at[s], -1, 0)))) { ok = false; break; }
          const mine = []; for (let i = lie - 1; i >= 0; i--) if ((Math.floor((i % 10) / 2) < 3) === (s === 0)) mine.push(i); if (!mine.length) continue;
          const each = Math.max(1500, ms / Math.max(1, lie)); mine.sort((a, b) => (b % 2) - (a % 2)); let level = -1;   // (the upper holes first, then he bends to the lower)
          for (const i of mine) {
            if (i % 2 !== level) { level = i % 2; keloDoing(level ? 'workMid' : 'workLow'); await farmPause(500); }
            const c = keloClock(); let had = false;
            const hand = () => { const k = Math.min(1, c() / each), e = farmLifeSmooth; farmCoopEggAt(i, A); A.y += 0.05; basket.getWorldPosition(B); B.y += 0.22 * FARM_U; const f = k < 0.36 ? 1 - e(k / 0.36) : k < 0.5 ? 0 : e((k - 0.5) / 0.38); H.lerpVectors(A, B, f); H.y += Math.sin(Math.PI * f) * 0.1 * FARM_U; keloGroup.localToWorld(Lh.set(-0.2, KELO_SHOULDER.y - 0.22, 0.5)); return { l: Lh, r: H, own: true }; };
            setKeloReach(hand, each + 4000, { held: true }); const T = () => { const k = c() / each; egg.visible = k >= 0.46 && k < 0.9; if (egg.visible) { keloRightHand.localToWorld(P.set(0, -KELO_PALM, 0)); egg.position.copy(P); } if (k >= 0.46 && !had) { had = true; C.gone.add(i); farmCoopHide(i); } };
            try { while (c() < each) { await keloNextFrame(); T(); if (state.riding) { ok = false; break; } } } finally { clearKeloReach(hand); } heap.count = Math.min(30, heap.count + 1); if (!ok) break;
          }
        }
      } finally { keloDoing(null); scene.remove(egg); C.gone.clear(); }
      return ok ? basket : null;
    }
farmCoop.gone = new Set();
function farmCoopHide(i) { const e = farmCoop.eggs; if (!e) return; e.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); e.instanceMatrix.needsUpdate = true; }
// The droppings board scraped to its rim, three places along it, and fresh straw to follow
// (its blade lies on the board and slides along it under the bars, nearly flat; it floated 7.5 cm over it, and was gone while he went to the next place)
const COOP_SCRAPE = { hook: [-0.35, 1.335, 1.83], stand: 1.12, blade: 0.075, long: 0.9, grip: 0.5, near: 0.60, slope: 0.105, y: 0.511 };   // (metres; slope: how the handle rises to him, so that it clears the bars)
function farmCoopToolPose(tool, tip, hand) { const d = farmCoop.toolD || (farmCoop.toolD = new THREE.Vector3()); d.subVectors(hand, tip).normalize(); tool.position.copy(tip).addScaledVector(d, COOP_SCRAPE.blade * FARM_U); tool.quaternion.setFromUnitVectors(farmCoopUp, d); return d; }
const farmCoopUp = new THREE.Vector3(0, 1, 0);
// It hangs from its hook by the door while nobody has it
function farmCoopToolRest(show) {
      const C = farmCoop, W = COOP_SCRAPE; if (!C.tool) { C.tool = show ? farmCoopPiece('scraper') : null; if (!C.tool) return; scene.add(C.tool); }
      if (C.toolHeld) return; C.tool.visible = show; if (show) { farmCoopV(W.hook[0], W.hook[1] - W.long + 0.02, W.hook[2], C.tool.position); C.tool.quaternion.setFromAxisAngle(farmCoopUp, Math.atan2(0, farmInFlip('coop'))); }
    }
// In his right hand as he goes: its blade ahead of him, low
function farmCoopToolCarry(tip, hand) { const y = keloGroup.rotation.y, W = COOP_SCRAPE; keloRightHand.updateWorldMatrix(true, false); keloRightHand.localToWorld(hand.set(0, -KELO_PALM, 0)); tip.set(hand.x + Math.sin(y) * 0.30, hand.y - (W.grip + W.blade) * FARM_U * 0.93, hand.z + Math.cos(y) * 0.30); }
async function farmCoopClean() {
      const S = FARM_COOP.board, W = COOP_SCRAPE, X = farm2State(), C = farmCoop, tip = new THREE.Vector3(), l = new THREE.Vector3(), r = new THREE.Vector3(), t0 = new THREE.Vector3(), h0 = new THREE.Vector3(), t1 = new THREE.Vector3(); if (!farmCoopOpen()) return false;
      farmSay('Going to clean the hen house', '🐔', 'Somebody has to. The hens have never offered.'); const hookAt = farmCoopSpot(W.hook[0], W.stand, 0, 1); if (!(await farm2StandAt(hookAt))) return farmRouteWait('reaching the coop'); farmCoopToolRest(true); const tool = C.tool; if (!tool) return false;
      let mode = 'hook'; const carry = () => { if (mode === 'carry') { farmCoopToolCarry(tip, r); farmCoopToolPose(tool, tip, r); } };
      // off its hook, or back on it: his right hand on the handle, a hand's breadth up and out
      const hook = async up => { const c = keloClock(), ms = 1500, home = tool.position.clone(), q0 = tool.quaternion.clone(), from = new THREE.Vector3(), q = new THREE.Quaternion(); if (!up) { farmCoopV(W.hook[0], W.hook[1] - W.long + 0.02, W.hook[2], home); q0.setFromAxisAngle(farmCoopUp, Math.atan2(0, farmInFlip('coop'))); from.copy(tool.position); q.copy(tool.quaternion); }
        const at = k => { r.set(0, 0.55, 0).applyQuaternion(tool.quaternion).multiplyScalar(FARM_U).add(tool.position); return { l: null, r }; }; mode = 'hook'; setKeloReach(at, ms + 3000, { held: true }); try { while (c() < ms) { const k = c() / ms, e = farmLifeSmooth((k - 0.35) / 0.65);
          if (up) { farmCoopV(W.hook[0], W.hook[1] - W.long + 0.02 + 0.05 * Math.min(1, e * 3), W.hook[2] - 0.35 * e, tool.position); } else { tool.position.lerpVectors(from, home, farmLifeSmooth(k)); tool.position.y += 0.05 * FARM_U * Math.sin(Math.PI * farmLifeSmooth(k)); tool.quaternion.slerpQuaternions(q, q0, farmLifeSmooth(k)); } await keloNextFrame(); } } finally { clearKeloReach(at); } };
      C.toolHeld = true; C.carry = carry;
      try {
        await hook(true); mode = 'carry';
        for (let i = 0; i < 3; i++) {
          if (!(await farm2StandAt(farmCoopSpot(S.at[i], S.stand, 0, -1)))) return false; farmSay('Scraping the droppings board', '🐔', i ? 'It all goes on the field in spring.' : 'Under the roosts, where they sleep and do not aim.');
          farmCoopToolCarry(t0, h0); mode = 'work'; const c = keloClock(), ms = Math.max(5000, jobMinutesMs(1.2)), pull = () => { const t = c() / 1000, b = farmLifeSmooth(Math.min(1, t / 0.7)), k = (t / 1.7) % 1, z = S.from + (S.to - S.from) * (k < 0.7 ? farmLifeSmooth(k / 0.7) : 1 - farmLifeSmooth((k - 0.7) / 0.3)), x = S.at[i] - 0.5 + ((Math.floor(t / 1.7) % 5) + 0.5) * 0.2, lift = k < 0.7 ? 0 : 0.012 * Math.sin(Math.PI * (k - 0.7) / 0.3), y = W.y + lift;
            farmCoopV(x, y, z, tip); farmCoopV(S.at[i] + (x - S.at[i]) * 0.45, y + W.slope * (W.long + W.blade), z + S.handle + W.blade, t1); if (b < 1) { tip.lerpVectors(t0, tip, b); t1.lerpVectors(h0, t1, b); }
            const d = farmCoopToolPose(tool, tip, t1); r.copy(tool.position).addScaledVector(d, (W.long - 0.06) * FARM_U); l.copy(tool.position).addScaledVector(d, W.near * FARM_U); return { l, r }; };
          setKeloReach(pull, ms + 3000); try { while (c() < ms) { await keloNextFrame(); C.scraping = Math.max(0.01, (i + c() / ms) / 3); if (state.riding) return false; } } finally { clearKeloReach(pull); mode = 'carry'; }
        }
        if (await farm2StandAt(hookAt)) await hook(false);
        X.coopDay = farmDayNow(); farmDiary('Cleaned the hen house', '🐔', 'I scraped the droppings board under the roosts clean, from one end to the other.'); farmHouseChoreDone('coop:muck'); return true;
      } finally { C.carry = null; C.toolHeld = false; C.scraping = 0; }
    }
// Every other day: fresh water into the drinker's pan, fresh straw into the nests, and a scoop of grain out of the can under the window thrown on the litter
const farmCoopTendDue = () => { const X = farm2State(); return farmDayNow() - (X.coopTend === undefined ? farmDayNow() - 3 : X.coopTend) >= 2; };
const COOP_TEND = { drinker: [1.75, -0.34], can: [-1.93, 1.34], lid: [-2.6, 0.79, 1.55], hand: 0.05 };
// His hands from place to place (coop's metres) in ms: keys [[share, left or null, right or null]...]; each(k) every frame
async function farmCoopHands(ms, keys, each = null) {
      const c = keloClock(), L = new THREE.Vector3(), R = new THREE.Vector3(), A = new THREE.Vector3(), e = farmLifeSmooth, at = (j, o) => { const k = Math.min(1, c() / ms); let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= k) i++; const a = keys[i], b = keys[i + 1], f = e(Math.max(0, Math.min(1, (k - a[0]) / (b[0] - a[0] || 1)))); if (!a[j] || !b[j]) return null; farmCoopV(...a[j], o); return o.lerp(farmCoopV(...b[j], A), f); };
      const hand = () => ({ l: at(1, L), r: at(2, R) }); setKeloReach(hand, ms + 4000, { held: true });
      try { while (c() < ms) { await keloNextFrame(); if (each) each(Math.min(1, c() / ms), at); if (state.riding) return false; } } finally { clearKeloReach(hand); } return true;
    }
function farmCoopWad() {   // (an armful of straw: stalks lying every way)
      const n = 90, m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.004, 0.26), typeof surfaceMaterial === 'function' ? surfaceMaterial('straw', 0xdcb964) : new THREE.MeshStandardMaterial({ color: 0xdcb964 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.085 * Math.sqrt((i % 30 + 0.5) / 30); m.setMatrixAt(i, M.compose(p.set(((i * 0.618) % 1 - 0.5) * 0.16, r * Math.sin(a) * 0.8, r * Math.cos(a)), q.setFromEuler(E.set(Math.sin(i * 1.7) * 0.5, Math.PI / 2 + Math.sin(i * 2.9) * 0.6, 0)), one)); }
      const g = new THREE.Group(); g.name = 'farmCoop:straw'; m.castShadow = true; g.add(m); g.scale.setScalar(FARM_U); g.userData.solidPass = 'in his hands'; g.userData.ownSize = true; return g;
    }
async function farmCoopTend() {
      const S = FARM_COOP, X = farm2State(), P = HENS.drinker, W = COOP_TEND, v = new THREE.Vector3(), w = new THREE.Vector3(); if (!farmCoopOpen()) return false;
      farmSay('Going to see to the hens', '🐔', 'Fresh water, clean straw, a handful of grain.');
      // water: the can tipped over the pan's near edge
      const can = farm2InHands('Watering Can'); if (!(await farm2StandAt(farmCoopSpot(W.drinker[0], W.drinker[1], 0, 1)))) { setCarriedObject(null); return farmRouteWait('reaching the coop'); }
      const T = can.tilt; can.item.rotation.y = -Math.PI / 2;   // (its spout ahead of him, over the pan: across him it poured beside the drinker)
      can.obj.updateWorldMatrix(true, true); const box = new THREE.Box3(), inv = new THREE.Matrix4().copy(T.matrixWorld).invert(); can.item.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } });
      const spout = new THREE.Vector3(0, box.max.y * 0.74, box.max.z * 0.97), hold = new THREE.Vector3(0, box.max.y - 0.05, box.min.z + 0.11 * FARM_U), base = new THREE.Vector3(0, 0.02, box.min.z + 0.1 * FARM_U), along = new THREE.Vector3(), ms = Math.max(6000, jobMinutesMs(1)), c = keloClock(), L = new THREE.Vector3(), R = new THREE.Vector3(), floor = farmCoopV(0, HENS.drinker.lip - 0.02, 0).y; let pouring = false;
      farmSay('Filling the drinker', '💧', `Clean water for ${X.flock.n} hens.`); const src = () => { if (!pouring) return null; T.updateWorldMatrix(true, false); return { pos: v.copy(spout).applyMatrix4(T.matrixWorld), dir: new THREE.Vector3(0, -1, 0), speed: 0.5, spread: 0.06, rate: 40, floorY: floor, splash: true, stream: 0.016 }; };
      if (typeof pcWater !== 'undefined' && pcWater) pcWater.source = src; const reach = () => { T.updateWorldMatrix(true, false); return { l: L.copy(base).applyMatrix4(T.matrixWorld), r: R.copy(hold).applyMatrix4(T.matrixWorld), gr: 0.9, ar: along.set(0, 0, 1).transformDirection(T.matrixWorld), gl: 0.15 }; }; setKeloReach(reach, ms + 60000, { held: true }); keloDoing('workMid');   // (upright: bent over it his face was in the can)
      try {
        while (c() < ms && !state.riding) { const t = c(), a = farmLifeSmooth(Math.min(1, t / 1500)) * farmLifeSmooth(Math.min(1, (ms - t) / 1200)), rot = a * (0.5 + 0.22 * t / ms); T.rotation.x = rot; pouring = a > 0.9; can.obj.getWorldPosition(w); const over = farmCoopV(P.x, HENS.drinker.lip + 0.4, P.z - 0.15, v), s = Math.sin(rot), k = Math.cos(rot); T.position.y = a * (over.y - (spout.y * k - spout.z * s) - w.y); const f = farmInFlip('coop'), ahead = (over.z - w.z) * f; T.position.z = a * (ahead - (spout.y * s + spout.z * k)); T.position.x = a * (over.x - w.x) * f; await keloNextFrame(); }
      } finally { pouring = false; if (typeof pcWater !== 'undefined' && pcWater && pcWater.source === src) pcWater.source = null; clearKeloReach(reach); keloDoing(null); T.rotation.x = 0; T.position.set(0, 0, 0); setCarriedObject(null); }
      if (state.riding) return false;
      // straw: an armful before each half of the nests, pushed in hole by hole
      if (hensNested() && (await farm2StandAt(farmCoopSpot(-0.45, 0, -1, -0.15)))) for (const t = keloClock(); hensNested() && t() < 9000;) await keloNextFrame();
      const N = S.nest, wad = farmCoopWad(); scene.add(wad); wad.visible = false;
      try {
        for (let s = 0; s < 2; s++) {
          if (!(await farm2StandAt(farmCoopSpot(N.stand, N.at[s], -1, 0)))) return false; farmSay('Fresh straw in the nests', '🌾', 'Soft and clean, so the eggs stay whole.');
          for (const k of [9, 7, 5, 3, 1, 8, 6, 4, 2, 0]) { if ((Math.floor(k / 2) < 3) !== (s === 0)) continue; keloDoing(k % 2 ? 'workMid' : 'workLow'); const z = N.z + (Math.floor(k / 2) + 0.5) * N.w, y = N.y[k % 2] + 0.10, near = [N.stand - 0.40, k % 2 ? 0.92 : 0.60, N.at[s]], q = (p, d) => [p[0], p[1], p[2] + d];
            if (!(await farmCoopHands(2200, [[0, q(near, 0.08), q(near, -0.08)], [0.2, q(near, 0.08), q(near, -0.08)], [0.55, [N.x + 0.17, y, z + 0.07], [N.x + 0.17, y, z - 0.07]], [0.7, [N.x + 0.15, y - 0.03, z + 0.09], [N.x + 0.15, y - 0.03, z - 0.09]], [1, q(near, 0.08), q(near, -0.08)]], (f, at) => { wad.visible = f < 0.72; at(1, v); at(2, w); wad.position.lerpVectors(v, w, 0.5); wad.position.y -= 0.02; wad.rotation.y = Math.PI / 2; const k1 = f < 0.6 ? 1 : 1 - (f - 0.6) / 0.12 * 0.7; wad.scale.set(FARM_U, FARM_U * k1, FARM_U); }))) return false; wad.visible = false; }
        }
      } finally { keloDoing(null); scene.remove(wad); wad.children[0].geometry.dispose(); }
      // grain: the lid off with his left hand, a scoop with his right, and out over the litter
      const lid = ((farmCoopMade() || { userData: {} }).userData.doors || {}).lid, scoop = farmCoopPiece('scoop'), C = W.lid;
      if (lid && scoop && (await farm2StandAt(farmCoopSpot(W.can[0], W.can[1], -1, 0.2)))) {
        farmSay('A scoop of grain for the hens', '🌽', 'It keeps them scratching the litter over.'); const up = [C[0] + 0.16, C[1] + 0.22, C[2] + 0.08], rest = [W.can[0] - 0.36, 0.88, W.can[1] - 0.20], put = f => { const k = farmLifeSmooth(Math.min(1, f / 0.22)) * (1 - farmLifeSmooth(Math.max(0, (f - 0.78) / 0.22)));  lid.position.set((up[0] - C[0]) * k * FARM_U, (up[1] - C[1]) * k * FARM_U, (up[2] - C[2]) * k * FARM_U); };
        const lh = f => { const k = farmLifeSmooth(Math.min(1, f / 0.22)) * (1 - farmLifeSmooth(Math.max(0, (f - 0.78) / 0.22))); return [0, 1, 2].map(i => C[i] + (up[i] - C[i]) * k); }, keys = []; for (let i = 0; i <= 20; i++) { const f = i / 20, l = lh(f), r = f < 0.3 ? rest : f < 0.55 ? [C[0] + 0.10, 0.70, C[2] - 0.06] : rest; keys.push([f, l, r]); }
        scene.add(scoop); const hold1 = () => { keloRightHand.localToWorld(v.set(0, -KELO_PALM, 0)); scoop.position.copy(v); scoop.rotation.y = keloGroup.rotation.y; }; let has = true; (async () => { while (has) { hold1(); await keloNextFrame(); } })();   // (in his hand as he turns and walks too)
        try {
          let ok = await farmCoopHands(1400, [[0, null, rest], [0.4, rest, rest], [1, C, rest]], hold1, keloDoing('workMid')); if (ok) ok = await farmCoopHands(4200, keys, f => { put(f); hold1(); }); lid.position.set(0, 0, 0); keloDoing(null);
          if (ok && (await farm2StandAt(farmCoopSpot(-1.35, 0.9, 1, -0.5)))) { const from = [-1.05, 1.0, 0.75], out = [-0.85, 1.05, 0.55]; let on = false; const grain = () => on ? { pos: v.copy(scoop.position), dir: w.set(farmInFlip('coop') * 0.8, 0.1, -farmInFlip('coop') * 0.45), speed: 2.2, spread: 0.5, rate: 160, floorY: farmCoopV(0, 0.03, 0).y, splash: false } : null; if (typeof pcGrain !== 'undefined' && pcGrain) pcGrain.source = grain;
            try { for (let i = 0; i < 2 && ok; i++) ok = await farmCoopHands(1500, [[0, null, from], [0.35, null, from], [0.6, null, out], [1, null, from]], f => { hold1(); on = f > 0.4 && f < 0.62; }); } finally { on = false; if (typeof pcGrain !== 'undefined' && pcGrain && pcGrain.source === grain) pcGrain.source = null; } }
        } finally { has = false; keloDoing(null); scene.remove(scoop); lid.position.set(0, 0, 0); }
      }
      X.coopTend = farmDayNow(); return true;
    }
// The follow camera's room in it, up to the low side of its roof (js/followcam.js)
function farmCoopViewBox(p) {
      const g = p && typeof farmSite === 'function' && farmSite() && farmCoopMade(); if (!g) return null; const S = FARM_COOP, q = farmInLocal('coop', p, {}), y0 = g.position.y + S.floor; if (Math.abs(q.x) > S.hw - 0.05 || Math.abs(q.z) > S.hd - 0.05 || p.y < y0 - 1 || p.y > y0 + 2 * FARM_U) return null;
      const a = farmInAt('coop', -S.hw + 0.16, -S.hd + 0.16), b = farmInAt('coop', S.hw - 0.16, S.hd - 0.16); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y0, y1: y0 + 1.85 * FARM_U };
    }
// Under a roof the sun throws him no shadow and he seemed to hang over the floor: a soft dark patch under him and one under each boot, smaller as the boot is lifted. One draw.
const farmFeet = { mesh: null, v: null, m: null, over: 0 };
function farmFeetFloor(p) { let y = farmCoopFloorAt(p.x, p.z); farmFeet.over = y === null ? 0.02 : 0.066; if (y === null) y = farmHouseFloorAt(p.x, p.z); return y === null && typeof farmPumpFloorAt === 'function' ? farmPumpFloorAt(p.x, p.z) : y; }   // (over: the coop's litter lies 6 cm deep over its boards)
function farmFeetFrame() {
      const F = farmFeet, p = state.botPos, y = p && !state.riding && typeof farmGroup !== 'undefined' && farmGroup && farmGroup.userData.near !== false && farmSite() && keloGroup.visible && keloLeftFoot ? farmFeetFloor(p) : null, on = y !== null && Math.abs(keloGroup.position.y - y) < 1; if (F.mesh) F.mesh.visible = on; if (!on) return;
      if (!F.mesh) {
        const n = 32, px = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const d = Math.min(1, Math.hypot((i % n) + 0.5 - n / 2, Math.floor(i / n) + 0.5 - n / 2) / (n / 2)), a = 1 - d; px[i * 4 + 3] = 255 * a * a * (3 - 2 * a); }
        const map = new THREE.DataTexture(px, n, n); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; F.v = new THREE.Vector3(); F.m = new THREE.Matrix4();
        F.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: 0x0d0a08, transparent: true, opacity: 0.62, depthWrite: false }), 3); F.mesh.name = 'farm:hisShade'; F.mesh.frustumCulled = false; Object.assign(F.mesh.userData, { solidPass: 'a shadow', noShadow: true, castLocked: true, fcamKeep: true }); F.mesh.castShadow = false; scene.add(F.mesh);
      }
      const put = (i, x, z, w, l) => { const a = keloGroup.rotation.y, c = Math.cos(a), s = Math.sin(a); F.mesh.setMatrixAt(i, F.m.set(c * w, 0, s * l, x, 0, 1, 0, y + F.over + i * 0.002, -s * w, 0, c * l, z, 0, 0, 0, 1)); };
      let sx = 0, sz = 0, i = 1; const fx = Math.sin(keloGroup.rotation.y) * 0.1, fz = Math.cos(keloGroup.rotation.y) * 0.1;
      for (const f of [keloLeftFoot, keloRightFoot]) { f.getWorldPosition(F.v); const up = Math.max(0, 1 - Math.max(0, F.v.y - y - 0.16) / 0.5); put(i++, F.v.x + fx, F.v.z + fz, 0.46 * up, 0.78 * up); sx += F.v.x / 2; sz += F.v.z / 2; }
      put(0, sx, sz, 1.5, 1.3); F.mesh.instanceMatrix.needsUpdate = true;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmFeetFrame);
