// Kelo-bot-1 — js/farmhay.js
// Loaded after farmpack.js. The hay shed (assets/models/farm/hayshed.glb, tools/blender/farm/hayshed.py): the stack of round bales by what the store holds, the opened one he forks from, what
// is in his way, the lamps, and his jobs: the probe in the bales, the bale list, hay by the fork. The bales weigh 450 kg: only the loader moves them. Metres in the shed's own frame, +z its front.
const FARM_HAY = {
  hw: 8, hd: 4, floor: 0.25, pad: [8.3, 4.3, 0.55], see: 24, bale: { r: 0.75, w: 1.2, kg: 450 }, cols: 9, x0: -7.0, z0: -3.1, step: 1.24, rows: 3, up: 1.29,
  open: [6.9, -2.98], solid: [[6.9, -2.98, 0.75, 0.62]], heap: [6.0, -1.0],
  probe: { hook: [7.89, 1.2, -1.3], at: [7.5, -1.3], stand: 0.76, y: 0.96, deep: 0.42, long: 0.62 }, fork: { hook: [7.89, 1.95, -1.0], at: [7.5, -1.0], work: [6.75, -1.3] }, board: { at: [7.55, -0.33], y: 1.33, x: 7.92, z: -0.35 },
  lamps: { x: 2, y: 4.3, z: 1.6, lit: 26, distance: 18, decay: 1.4 }, days: { probe: 7 }
};
const farmHay = { t: 0, k: 0, lens: [], l: {}, h: {}, sig: '', n: 0, solidsAt: '' };
const farmHayAt = (x, z) => farmInAt('hayshed', x, z), farmHayV = (x, y, z, o = new THREE.Vector3()) => { const q = farmInAt('hayshed', x, z); return o.set(q.x, farmBuildingMeshes.hayshed.position.y + FARM_HAY.floor + y * FARM_U, q.z); };
const farmHaySpot = (x, z, dx, dz) => ({ ...farmHayAt(x, z), face: Math.atan2(farmInFlip('hayshed') * dx, farmInFlip('hayshed') * dz) });
function farmHayMade() { const g = typeof farmBuildingMeshes !== 'undefined' && farmBuildingMeshes.hayshed, b = farmState().buildings.hayshed; return Boolean(g && g.userData.glb && b && b.stage === 'done') && g; }
function farmHayOpen() { return Boolean(farmHayMade()) && farmObstacleList.some(o => o.hay); }
// Where the bales lie: row after row from the back, in each a pyramid three high, every upper one on two that are there already: [x, y of its middle, z, row, column, level]
const farmHaySlots = (() => { const S = FARM_HAY, L = []; for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) for (let l = 0; l < 3 && c - l >= 0; l++) L.push([S.x0 + (c - l) * 1.5 + l * 0.75, S.bale.r + l * S.up, S.z0 + r * S.step, r, c - l, l]); return L; })();
// The lowest bales of each row: how many, from the west
function farmHayRows(n = farmHay.n) { const R = []; for (let i = 0; i < Math.min(n, farmHaySlots.length); i++) { const [, , , r, c, l] = farmHaySlots[i]; if (!l) R[r] = c + 1; } return R; }
function farmHaySolids() {
      const g = farmHayMade(), sc = g && farmGlbScene('hayshed'), L = sc && sc.userData.solids, S = FARM_HAY; if (!L) return null;
      const out = L.concat(S.solid); farmHayRows().forEach((k, r) => out.push([S.x0 - 0.75 + k * 0.75, S.z0 + r * S.step, k * 0.75, S.bale.w / 2 + 0.02]));
      return out.map(([x, z, hw, hd, wall]) => { const p = farmHayAt(x, z); return { x: p.x, z: p.z, hw: hw * FARM_U, hd: hd * FARM_U, farm: true, hay: true, low: !wall }; });
    }
function farmHayFloorAt(x, z) {
      const g = farmHayMade(); if (!g) return null; const S = FARM_HAY, p = farmInLocal('hayshed', { x, z }, farmHay.h), d = Math.max(Math.abs(p.x) - S.pad[0], Math.abs(p.z) - S.pad[1]); if (d >= S.pad[2]) return null;
      return g.position.y + S.floor * (d <= 0 ? 1 : 1 - d / S.pad[2]);
    }

// --- How it is drawn -------------------------------------------------------------------------------------------------------
function farmHayGeo(name) { const sc = farmGlbScene('hayshed'), n = sc && sc.children.find(o => o.name === 'tool__' + name), L = []; if (n) n.traverse(o => { if (o.isMesh) L.push({ geo: o.geometry.clone().applyMatrix4(o.matrixWorld), mat: farmGlbMat(o.material) }); }); return L; }
// Small things of several materials as one drawing: their colours in the points
let farmHaySmallMat = null;
function farmHayOne(L) {
      const geo = farmJoinGeos(L.map(({ geo, mat }) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new Float32Array(n * 3), k = mat.color; for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }));
      return new THREE.Mesh(geo, farmHaySmallMat || (farmHaySmallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.15 })));
    }
function farmHayPiece(name) { const g = new THREE.Group(), L = farmHayGeo(name); (L.length > 1 ? [farmHayOne(L)] : L.map(q => new THREE.Mesh(q.geo, q.mat))).forEach(m => { m.castShadow = true; g.add(m); }); g.name = 'farmHay:' + name; g.userData.solidPass = 'in his hands'; g.userData.ownSize = true; g.scale.setScalar(FARM_U); return g; }
function farmHayDress(g) {
      const near = new THREE.Group(); near.name = 'farmHay:near'; near.userData.part = true; g.children.slice().forEach(o => { if (o.isMesh && /^(fit__|frame__(plates|bolts))/.test(o.userData.piece || '')) near.add(o); }); { const small = near.children.filter(o => !/^own\.lens/.test(o.material.name)), one = farmHayOne(small.map(o => { o.updateMatrix(); return { geo: o.geometry.clone().applyMatrix4(o.matrix), mat: o.material }; })); one.receiveShadow = true; one.name = 'farmHay:small'; small.forEach(o => near.remove(o)); near.add(one); }
      near.children.forEach(o => { for (const k of ['piece', 'glb', 'tag']) delete o.userData[k]; o.castShadow = false; });
      g.children.forEach(o => { if (o.isMesh && /^(frame__(foot|pad)|roof__steel|walls__gable$)/.test(o.userData.piece || '')) { o.castShadow = false; o.userData.castLocked = true; } });   // (the sheets are thin: seen from the sun only the back of the under side throws the shadow, the upper side throws none)
      farmJoin(near); near.traverse(o => { if (o.isMesh && /^own\.lens/.test(o.material.name)) { if (!farmHay.lens.includes(o.material)) farmHay.lens.push(o.material); o.material.emissive.setHex(0xfff2de); } }); g.add(near); g.userData.near = near;
      if (typeof makeSignMesh === 'function') { const U = FARM_U, s = makeSignMesh('NO SMOKING', { bg: '#b3261e', fg: '#ffffff', width: 0.9 * U, height: 0.26 * U }); s.position.set(7.94 * U, FARM_HAY.floor + 1.9 * U, 4.02 * U); s.scale.multiplyScalar(0.7); s.userData.sign = true; near.add(s); }
    }
// Drawn anew only while nobody sees it: a bale does not come or go before one's eyes
const farmHaySeen = { f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere() };
function farmHayInView() { const Q = farmHaySeen; farmHayV(0, 2, 0, Q.s.center); Q.s.radius = 9 * FARM_U; if (camera.position.distanceTo(Q.s.center) > 140) return false; Q.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); return Q.f.setFromProjectionMatrix(Q.m).intersectsSphere(Q.s); }
function farmHayStack(g) {
      const C = farmHay, S = FARM_HAY, X = farm2State(), n = Math.min(farmHaySlots.length, Math.max(0, Math.round(X.hay.round))), some = n > 0 || (X.hay.loose || 0) > 5, sig = `${g.uuid}|${farmInFlip('hayshed')}|${n}|${some}`; if (sig === C.sig) return;
      if (C.sig && C.of === g && !C.work && farmHayInView()) return; if (C.work && C.of === g) return;
      if (!C.bales) { const L = farmHayGeo('round'); if (!L.length) return; C.bales = L.map(q => { const I = new THREE.InstancedMesh(q.geo, q.mat, farmHaySlots.length); I.name = 'farmHay:bales'; I.receiveShadow = I.castShadow = true; I.userData.solidPass = 'the stack: its own boxes, farmHaySolids'; return I; }); C.open = farmHayPiece('open'); C.open.userData.solidPass = 'its own box, farmHaySolids'; C.open.children.forEach(o => { o.castShadow = false; }); }
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(FARM_U, FARM_U, FARM_U), z = new THREE.Vector3(0, 0, 1), c = new THREE.Color(), box = new THREE.Box3();
      for (let i = 0; i < n; i++) { const [x, y, d] = farmHaySlots[i], h = Math.sin(i * 12.9898) * 43758.5453, u = h - Math.floor(h); farmHayV(x, y, d + (u - 0.5) * 0.05, v); box.expandByPoint(v); m.compose(v, q.setFromAxisAngle(z, u * Math.PI * 2), s); c.setScalar(0.9 + 0.14 * u); C.bales.forEach(I => { I.setMatrixAt(i, m); I.setColorAt(i, c); }); }
      C.bales.forEach(I => { I.count = n; I.visible = n > 0; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; if (n) { I.boundingSphere = box.clone().expandByScalar(1.4).getBoundingSphere(new THREE.Sphere()); I.boundingBox = box.clone().expandByScalar(1.4); } if (I.parent !== scene) scene.add(I); });
      farmHayV(S.open[0], S.bale.r, S.open[1], C.open.position); C.open.visible = some; if (C.open.parent !== scene) scene.add(C.open); C.n = n; C.sig = sig; C.of = g;
      const at = `${g.uuid}|${farmHayRows().join()}`; if (at !== C.solidsAt) { C.solidsAt = at; farmBuildingObstacles(); }
    }
function farmHayFrame(now) {
      if (typeof farmGroup === 'undefined' || !farmGroup || !camera || !farmSite()) return; const C = farmHay, S = FARM_HAY, U = FARM_U, g = farmHayMade(), on = Boolean(g && g.userData.near) && farmGroup.userData.near !== false;
      if (C.bales && !on) { C.bales.forEach(I => { I.visible = false; }); C.open.visible = false; C.hid = true; } if (!on) return; if (!C.hid && farmFar('hayshed', C, C.work || C.of !== g || (C.k > 0 && C.k < 1))) return; if (C.hid) { C.hid = false; C.bales.forEach(I => { I.visible = C.n > 0; }); C.sig = ''; }
      const dt = Math.min(0.1, Math.max(0, (now - (C.t || now)) / 1000)), L = farmInLocal('hayshed', camera.position, C.l), H = farmInLocal('hayshed', state.botPos, C.h), he = Math.abs(H.x) < S.hw && Math.abs(H.z) < S.hd + 1, far = Math.hypot(Math.max(0, Math.abs(L.x) - S.hw), Math.max(0, Math.abs(L.z) - S.hd)); C.t = now;
      if (!C.looked || now - C.looked > 400 || now < C.looked || C.of !== g || !C.sig) { C.looked = now; farmHayStack(g); } farmInShow(g.userData.near, far < S.see); const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0, lit = he && dark > 0.2; C.k = Math.max(0, Math.min(1, C.k + (lit ? dt : -dt) / 0.5)); for (const m of C.lens) m.emissiveIntensity = 1.2 * C.k;
      if (C.k > 0) { if (!farmHouse.lamp) { const P = FARM_HOUSE.lamp; farmHouse.lamp = new THREE.PointLight(P.colour, 0, P.distance * U, P.decay); scene.add(farmHouse.lamp); } const l = farmHouse.lamp, P = S.lamps; farmHayV(H.x < 0 ? -P.x : P.x, P.y, P.z, l.position); l.color.setHex(0xfff0d8); l.intensity = C.k * P.lit * dark; l.distance = P.distance * U; l.decay = P.decay; l.visible = true; C.lampOn = true; }
      else if (C.lampOn && farmHouse.lamp) { const P = FARM_HOUSE.lamp; C.lampOn = false; farmHouse.lamp.distance = P.distance * U; farmHouse.lamp.decay = P.decay; farmHouse.lamp.intensity = 0; farmHouse.lamp.visible = false; }
      if (!C.tools) { C.tools = {}; for (const k of ['fork', 'probe']) { const o = farmHayPiece(k); if (!o.children.length) { C.tools = null; return; } C.tools[k] = o; o.children.forEach(m => { m.castShadow = false; }); scene.add(o); } } if (C.toolsOf !== g) { C.toolsOf = g; for (const k in C.tools) farmHayHang(k); }
      for (const k in C.tools) if (C.out !== k) farmInShow(C.tools[k], far < S.see);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmHayFrame);

// --- His work in it ----------------------------------------------------------------------------------------------------------
// On its hook: the fork tines up, the probe tip down
function farmHayHung(k, p, q) { const S = FARM_HAY[k].hook, f = farmInFlip('hayshed'), up = k === 'fork'; farmHayV(S[0], S[1], S[2], p); q.setFromEuler(new THREE.Euler(up ? Math.PI / 2 : -Math.PI / 2, 0, up ? 0 : Math.PI)); if (!up) p.y -= 0.6 * FARM_U; q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f * Math.PI / 2)); return q; }
function farmHayHang(k) { const o = farmHay.tools[k]; farmHayHung(k, o.position, o.quaternion); o.updateMatrixWorld(true); }
const FARM_HAY_GRIP = { fork: [[0, 0.03, 0.75], [0, 0.03, 1.2]], probe: [[-0.09, 0, 0.62], [0.09, 0, 0.62]] };
// The tool from where it is to p, q; his hands on it all the way
function farmHayGrips(o, k, l, r) {
      const G = FARM_HAY_GRIP[k]; o.updateMatrixWorld(true); l.set(...G[0]).applyMatrix4(o.matrixWorld); r.set(...G[1]).applyMatrix4(o.matrixWorld); return { l, r };
    }
async function farmHayMove(k, p, q, ms) { const o = farmHay.tools[k], a = o.position.clone(), b = o.quaternion.clone(), l = new THREE.Vector3(), r = new THREE.Vector3(); return farmPackWork(ms, t => { const e = farmLifeSmooth(Math.min(1, t / ms)); o.position.lerpVectors(a, p, e); o.quaternion.slerpQuaternions(b, q, e); return farmHayGrips(o, k, l, r); }); }
// A place and a turn before him, as he stands: at (metres, his own frame), its long side turned by the angles given
function farmHayBefore(at, rot, p, q) { q.setFromAxisAngle(farmPackQ.up, keloGroup.rotation.y); p.set(...at).multiplyScalar(FARM_U).applyQuaternion(q).add(keloGroup.position); q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))); }
const FARM_HAY_CARRY = { fork: [[0.02, 0.62, 1.15], [0.12, Math.PI, 0]], probe: [[0, 0.78, 0.85], [0.35, Math.PI, 0]] };
function farmHayCarry(k) { const [at, rot] = FARM_HAY_CARRY[k], G = FARM_HAY_GRIP[k]; return farmShedCarry(farmHay.tools[k], at, rot, G[0], G[1]); }
async function farmHayTake(k) {
      const S = FARM_HAY[k], C = farmHay, p = new THREE.Vector3(), q = new THREE.Quaternion(), l = new THREE.Vector3(), r = new THREE.Vector3(); if (!(await farmShedStand(farmHaySpot(...S.at, 1, 0)))) return false; await farmUntil(() => C.tools, 6000); if (!C.tools) return false;
      if (!(await farmPackWork(600, () => farmHayGrips(C.tools[k], k, l, r)))) return false; C.out = k; const [at, rot] = FARM_HAY_CARRY[k]; farmHayBefore([at[0], at[1] + 0.25, 0.3 + (k === 'fork' ? 0.2 : 0.35)], k === 'fork' ? [1.2, Math.PI, 0] : [-1.0, Math.PI, 0], p, q); if (!(await farmHayMove(k, p, q, 900))) return false; farmHayCarry(k); return true;
    }
async function farmHayBack(k) {
      const C = farmHay, p = new THREE.Vector3(), q = new THREE.Quaternion(); if (!(await farmShedStand(farmHaySpot(...FARM_HAY[k].at, 1, 0)))) return false; clearKeloReach(); farmHayHung(k, p, q); if (!(await farmHayMove(k, p, q, 1100))) return false; C.out = null; return true;
    }
// The lowest bales of the last row whose ends he can reach, three of them well apart
function farmHayProbes() { const R = farmHayRows(), r = R.length - 1, k = R[r]; if (!k) return []; const c = [...new Set([k - 1, Math.floor((k - 1) / 2), 0])], S = FARM_HAY; return c.map(i => [S.x0 + i * 1.5, S.z0 + r * S.step + S.bale.w / 2]); }
async function farmHayProbe() {
      const S = FARM_HAY.probe, C = farmHay, p = new THREE.Vector3(), q = new THREE.Quaternion(), l = new THREE.Vector3(), r = new THREE.Vector3(), L = farmHayProbes(); if (!L.length) return true; farmSay('Going to check the hay', '🌾', 'Hay that went in damp heats up inside. A look with the probe before it can catch fire.');
      if (!(await farmGo(farmHayAt(4.8, 2.4), 240000))) return farmRouteWait('reaching the hay shed'); C.work = true;
      try {
        if (!(await farmHayTake('probe'))) return false; farmSay('Checking the hay with the probe', '🌡️', 'Two hands wide into the end of a bale, wait for the needle, then the next one.');
        for (const [x, z] of L) {
          if (!(await farmShedStand(farmHaySpot(x, z + S.stand, 0, -1)))) return false; clearKeloReach(); const f = farmInFlip('hayshed'), put = d => { farmHayV(x, S.y, z - d, p); q.setFromAxisAngle(farmPackQ.up, f < 0 ? Math.PI : 0); };
          put(-0.02); if (!(await farmHayMove('probe', p, q, 800))) return false; put(S.deep); if (!(await farmHayMove('probe', p, q, 1100)) || !(await farmPackWork(jobMinutesMs(0.4), () => farmHayGrips(C.tools.probe, 'probe', l, r)))) return false; put(-0.04); if (!(await farmHayMove('probe', p, q, 900))) return false; farmHayCarry('probe');
        }
        if (!(await farmHayBack('probe'))) return false; if (!(await farmHayList())) return false; (farm2State().hayWork || (farm2State().hayWork = {})).probe = Math.floor(farmDayNow()); farmDiary('Checked the hay for heat', '🌾', `I put the probe into ${L.length} bale${L.length > 1 ? 's' : ''} in the shed and wrote it on the list. Nothing was warm.`); return true;
      } finally { C.work = false; clearKeloReach(); if (C.out) { C.out = null; farmHayHang('probe'); } }
    }
// He writes on the bale list by the tools: a hand on the board, the other writing line by line
async function farmHayList(ms = 3500) {
      const B = FARM_HAY.board, l = new THREE.Vector3(), r = new THREE.Vector3(); if (!(await farmShedStand(farmHaySpot(...B.at, 1, 0)))) return false; clearKeloReach();
      return farmPackWork(ms, t => { const u = (t / 900) % 1, n = Math.floor(t / 900) % 5; farmHayV(B.x, B.y - 0.16, B.z - 0.17, l); farmHayV(B.x - 0.015, B.y - n * 0.022, B.z - 0.08 + 0.17 * u, r); return { l, r }; });
    }
// Hay by hand: the fork into the opened bale, a tuft on it, over onto the heap, again; the last forkful he takes along. true: done, the fork with its hay in his hands; false: called away
async function farmHayFork(ms) {
      const S = FARM_HAY, C = farmHay, p = new THREE.Vector3(), q = new THREE.Quaternion(), T = farmHayPiece('tuft'), heap = farmHayPiece('heap'); C.work = true; let ok = false;
      try {
        if (!(await farmHayTake('fork'))) return false; if (!(await farmShedStand(farmHaySpot(...S.fork.work, 0, -1)))) return false; clearKeloReach(); const o = C.tools.fork; T.scale.setScalar(1); T.position.set(0, 0.03, 0.12); T.visible = false; T.userData.solidPass = heap.userData.solidPass = 'loose hay'; o.add(T); heap.position.copy(farmHayV(S.heap[0], 0, S.heap[1])); heap.scale.setScalar(0.001); scene.add(heap);
        const n = Math.max(2, Math.min(8, Math.round(ms / 4200))), pose = (at, rot, t) => { farmHayBefore(at, rot, p, q); return farmHayMove('fork', p, q, t); };
        for (let i = 0; i < n; i++) {
          if (!(await pose([0.02, 0.8, 1.0], [0.05, Math.PI, 0], 900)) || !(await pose([0.02, 0.78, 1.3], [0.05, Math.PI, 0], 450))) return false; T.visible = true; if (!(await pose([0.02, 0.92, 1.05], [0.3, Math.PI, 0], 800))) return false;
          if (i === n - 1) break; if (!(await pose([0.62, 0.55, 0.9], [-0.1, Math.PI + 0.55, 0], 900))) return false; T.visible = false; heap.scale.setScalar(FARM_U * (0.45 + 0.55 * (i + 1) / n));
        }
        farmHayCarry('fork'); return ok = true;
      } finally { C.work = false; if (!ok) { clearKeloReach(); if (C.out) { C.out = null; farmHayHang('fork'); } } C.heap = heap; C.tuft = T; if (!ok) farmHayForkEnd(); }
    }
// At the pen: the hay off the fork; the fork is put away
function farmHayForkEnd() { const C = farmHay; clearKeloReach(); if (C.tuft) { C.tuft.removeFromParent(); C.tuft = null; } if (C.heap) { scene.remove(C.heap); C.heap = null; } if (C.tools && C.out === 'fork') { C.out = null; farmHayHang('fork'); } }
function farmHayChores(add) {
      if (!farmHayOpen() || !farmHayRows().length) return; const X = farm2State(), T = X.hayWork || (X.hayWork = {}), day = Math.floor(farmDayNow()); if (T.probe === undefined) T.probe = day - 5; if (day - T.probe >= FARM_HAY.days.probe) add(32, 'hay:probe', 'Check the hay for damp and heat', farmHayProbe);
    }
