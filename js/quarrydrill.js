// Kelo-bot-1 — js/quarrydrill.js
// Loaded after quarrymachines.js. The quarry's crawler rock drill (BUG-589) and the way up to where it works (BUG-590).
//   - quarryBenchRoad: a real bench road cut into the hillside just outside the pit: from the level ground east of it round to the row of blast
//     holes behind the face, 25 % at the steepest, level across (js/quarry.js quarryDugAt asks for it).
//   - quarryFootWay: a walk that would go up or down a bench's sheer front goes by that road instead (js/scene.js findPathNow).
//   - quarryDrillModel: the drill (tools/blender/vehicles/rockdrill.py, assets/models/vehicles/rockdrill.glb), 4.8 t after an AirROC T35.
//   - quarryDrillRow: he walks to it where it is parked, takes its two levers, walks it up the road, stands its feed up, drills QUARRY_ROW holes,
//     7.3 m deep with two steels each, lays the feed back and walks it home. The drilling itself is QUARRY_DRILL_MIN game minutes, counted in the
//     shift's own work, so a reload goes on at the same hole. The holes stay (Q.holes) until the blast.

const QUARRY_ROAD = { wide: 9, grade: 0.25, from: -35 * Math.PI / 180, face: Math.PI / 4, past: 15, bank: 1.2, step: 2 };
const QUARRY_ROW = 4;                                    // holes in a row
const QUARRY_ROW_GAP = 4;                                // 2.5 m apart
// The drill in metres in its own frame (x ahead, z to its right): the same as in its script
const QD = { u: 1.6, feed: [1.65, 1.45, 0.18], low: -1.25, high: 4.22, steel: 0.4, rod: 3.66, top: 2.51, rack: 0.235, stand: [-2.08, -0.93], lever: [-1.56, 0.81, 0.2], grip: [-0.066, 0.235], arm: 0.42,
  tracks: [-1.22, 0.98, 1.085], box: [0.2, 2.1, 1.24] };
// Where it is parked: the open ground east of the pit, nose to the road, 50 m and more from every shot
const QD_PARK = { x: -178, z: -252, b: Math.PI };
const QD_PACE = 2.4, QD_TURN = 0.7;                     // units a second (1.5 m/s), radians a second

// --- The bench road ---------------------------------------------------------------------------------
// On the ring just outside the pit, by its angle a from north round to the west (the face is at 45 degrees). Its height is the ground's, cut down
// wherever that climbs more than the grade: { r0, r1, a0, a1, da, h: [] }
let quarryRoadKept = null;
function quarryBenchRoad(Q = state && state.quarry) {
      if (!Q || Q.stage < 5) return null;
      const reach = quarryShotReach(Q); if (quarryRoadKept && quarryRoadKept.reach === reach) return quarryRoadKept;
      const W = QUARRY_ROAD, r0 = reach, r1 = reach + W.wide, r = (r0 + r1) / 2, a0 = W.from, a1 = W.face + W.past / r, n = Math.ceil((a1 - a0) * r / W.step), da = (a1 - a0) / n, h = [];
      for (let i = 0; i <= n; i++) { const a = a0 + da * i; h.push(Math.min(...[r0, r, r1].map(q => quarryNaturalNoCut(QUARRY_MOUTH.x - Math.sin(a) * q, QUARRY_MOUTH.z - Math.cos(a) * q)))); }
      const up = W.grade * da * r; h[0] = Math.min(h[0], SITE.quarry.floorY + 0.2);   // (it begins on the pit's own floor)
      for (let i = 1; i <= n; i++) h[i] = Math.min(h[i], h[i - 1] + up);
      for (let i = n - 1; i >= 0; i--) h[i] = Math.min(h[i], h[i + 1] + up);
      return (quarryRoadKept = { reach, r0, r1, r, a0, a1, da, h });
    }
// How much lower than nature the ground is here with the road, `cut` without it: level across it, a bank up from its outer edge and its far end. The pit
// grows on past it: the road is left standing in it then, banked down on that side (dug away with the rest, it had no way up to the lowest bench)
function quarryRoadCut(Q, x, z, natural, cut = 0) {
      const R = quarryBenchRoad(Q); if (!R) return cut;
      const dx = QUARRY_MOUTH.x - x, dz = QUARRY_MOUTH.z - z, d = Math.hypot(dx, dz);
      if (d < R.r0 - 1.2 || d > R.r1 + 14) return cut;
      const a = Math.atan2(dx, dz), i = Math.max(0, Math.min(R.h.length - 1.0001, (a - R.a0) / R.da)), k = Math.floor(i), y = R.h[k] + (R.h[k + 1] - R.h[k]) * (i - k);
      // (and runs out as gently toward the open ground before it)
      const off = Math.hypot(Math.max(0, d - R.r1), Math.max(0, a - R.a1) * d) * QUARRY_ROAD.bank + Math.max(0, R.a0 - a) * d * QUARRY_ROAD.grade, at = natural - y;
      const least = Math.max(0, at - off), most = Math.max(0, at + off);
      if (quarryReach(Q) <= R.reach) return Math.max(cut, least);
      const w = d < R.r0 ? (d - R.r0 + 1.2) / 1.2 : 1, want = Math.max(least, Math.min(most, cut));
      return cut + (want - cut) * w;
    }
function quarryRoadPoint(R, a, r = R.r) { return { x: QUARRY_MOUTH.x - Math.sin(a) * r, z: QUARRY_MOUTH.z - Math.cos(a) * r }; }

// --- Not over a sheer front ---------------------------------------------------------------------------
const QUARRY_SHEER = 0.6;   // steeper than this (rise over run) nobody walks
function quarrySheer(a, b) {
      const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L), B = quarryGroundBox();
      let was = null;
      for (let i = 0; i <= n; i++) {
        const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
        if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) { was = null; continue; }
        const y = getAnalyticalGroundHeight(x, z);
        if (was !== null && Math.abs(y - was) > QUARRY_SHEER * L / n) return true;
        was = y;
      }
      return false;
    }
// The points of his way by the bench road, or null where he may go straight: on to the road and off it where no front lies between, the shortest so
let quarryWayKept = null;
function quarryFootWay(from, to) {
      if (typeof state === 'undefined' || state.riding || !state.quarry || state.quarry.stage < 5) return null;
      if (quarryDrill.held) return null;   // (at the drill's levers he goes where it goes: the way ahead of him across the last shot's notch counted as shut, and it left him behind)
      const B = quarryGroundBox();
      if (Math.max(from.x, to.x) < B.minX || Math.min(from.x, to.x) > B.maxX || Math.max(from.z, to.z) < B.minZ || Math.min(from.z, to.z) > B.maxZ) return null;
      const K = quarryWayKept, now = performance.now(), face = state.quarry.face;
      if (K && now - K.at < 4000 && K.face === face && Math.hypot(K.from.x - from.x, K.from.z - from.z) < 0.4 && K.to.x === to.x && K.to.z === to.z) return K.way;
      let way = null;
      if (quarrySheer(from, to)) {
        const R = quarryBenchRoad(), pts = [], on = [], off = [];
        for (let i = 0; i < R.h.length; i += 2) pts.push(quarryRoadPoint(R, R.a0 + R.da * i));
        const legs = p => pts.map((q, i) => ({ i, d: Math.hypot(q.x - p.x, q.z - p.z) })).sort((u, v) => u.d - v.d), arc = R.da * R.r * 2;
        for (const [p, list] of [[from, on], [to, off]]) for (const l of legs(p)) { if (!quarrySheer(p, pts[l.i])) list.push(l); if (list.length > 7) break; }
        let best = Infinity, pick = null;
        for (const u of on) for (const v of off) { const L = u.d + v.d + Math.abs(u.i - v.i) * arc; if (L < best) { best = L; pick = [u.i, v.i]; } }
        if (pick) { way = []; for (let i = pick[0], s = Math.sign(pick[1] - pick[0]) || 1; ; i += s) { way.push(pts[i]); if (i === pick[1]) break; } }
      }
      quarryWayKept = { at: now, face, from: { x: from.x, z: from.z }, to: { x: to.x, z: to.z }, way };
      return way;
    }

// --- The drill as it is drawn ------------------------------------------------------------------------
function quarryDrillModel() {
      const b = group(), U = QD.u, info = {}, Y = 0xf2b705, D = 0x23272d, S = 0x7b828b;
      const box = (to, c, w, h, d, x, y, z) => to.add(at(mesh(new THREE.BoxGeometry(w * U, h * U, d * U), c, { metalness: 0.3 }), x * U, y * U, z * U));
      const part = (key, x, y, z, to = b) => { const g = group(); g.position.set(x * U, y * U, z * U); g.userData.restPos = g.position.clone(); to.add(g); info[key] = g; return g; };
      [-1, 1].forEach(s => box(b, D, 2.8, 0.66, 0.31, -0.12, 0.36, s * 1.085));
      box(b, Y, 1.6, 0.55, 1.4, -0.54, 0.95, 0); box(b, D, 2.3, 0.22, 1.16, -0.25, 0.51, 0); box(b, Y, 1.1, 0.24, 0.18, 1.0, 1.2, 0.18); box(b, 0x3a4048, 0.36, 0.2, 0.6, -1.42, 0.86, -0.93);
      const feed = part('feed', ...QD.feed);
      box(feed, Y, 0.15, QD.high - QD.low, 0.22, 0.11, (QD.high + QD.low) / 2, 0);
      const hammer = part('hammer', 0, QD.top, 0, feed); box(hammer, Y, 0.23, 0.42, 0.21, QD.steel, 0.34, 0);
      for (const [n, z] of [['rod1', 0], ['rod2', QD.rack]]) { const r = part(n, 0, QD.top, z, feed); box(r, S, 0.045, QD.rod, 0.045, QD.steel, -QD.rod / 2, 0); }
      box(part('foot', 0, QD.low, 0, feed), D, 0.3, 0.2, 0.3, QD.steel - 0.03, -0.09, 0);
      [['lever_L', -1], ['lever_R', 1]].forEach(([n, s]) => box(part(n, QD.lever[0], QD.lever[1], QD.stand[1] + s * QD.lever[2]), 0x15171a, 0.03, 0.24, 0.03, -0.03, 0.12, 0));
      return miniature(b, info);
    }
if (typeof vglbWrapBuilder === 'function') quarryDrillModel = vglbWrapBuilder(quarryDrillModel, () => 'rockdrill.glb');
if (typeof ITEM_MODEL_RULES !== 'undefined') ITEM_MODEL_RULES.unshift([/rock drill|drill rig|jackleg|crawler drill|pneumatic drill/i, () => { const m = quarryDrillModel(); m.userData.fullSize = true; return m; }]);

const quarryDrill = { g: null, m: null, x: 0, z: 0, b: 0, lay: 1, held: false, job: null, obs: false, marks: [], dust: null, plume: null };
const _qdV = typeof THREE !== 'undefined' ? { a: new THREE.Vector3(), q: new THREE.Quaternion(), r: new THREE.Quaternion(), e: new THREE.Euler(), l: new THREE.Vector3(), rr: new THREE.Vector3(), up: new THREE.Vector3() } : null;
function quarryDrillAt(lx, lz, P = quarryDrill) { const c = Math.cos(P.b), s = Math.sin(P.b), U = QD.u; return { x: P.x + (lx * c + lz * s) * U, z: P.z + (lz * c - lx * s) * U }; }
function quarryDrillHeading(b = quarryDrill.b) { return b + Math.PI / 2; }   // (which way he faces at its levers)
// It exists from the day the plant is set up
function quarryDrillShow() {
      const Q = state.quarry, D = quarryDrill;
      if (!Q || Q.stage < 4 || typeof scene === 'undefined' || !scene || typeof group !== 'function') return null;
      if (!D.g) {
        D.g = new THREE.Group(); D.g.name = 'rock drill';
        D.m = quarryDrillModel(); D.m.scale.multiplyScalar(1 / (D.m.userData.mini || D.m).getWorldScale(new THREE.Vector3()).x); D.g.add(D.m); scene.add(D.g);
        const P = Q.drill && Number.isFinite(Q.drill.x) && Number.isFinite(Q.drill.z) && Number.isFinite(Q.drill.b) ? Q.drill : QD_PARK;
        Object.assign(D, { x: P.x, z: P.z, b: P.b, lay: P.up ? 0 : 1 });
        quarryDrillPose(); quarryDrillSolid(true);
      }
      return D;
    }
function quarryDrillKeep() { const D = quarryDrill; state.quarry.drill = { x: +D.x.toFixed(2), z: +D.z.toFixed(2), b: +D.b.toFixed(3), up: D.lay < 0.5 }; savePersistentBrainState(); }
// Standing by itself it is in everybody's way; while he works it, it is in his hands
function quarryDrillSolid(on) {
      const D = quarryDrill;
      if (Array.isArray(worldObstacles) && (on || D.obs)) {
        worldObstacles = worldObstacles.filter(o => !o.rockDrill); D.obs = on;
        if (on) { const p = quarryDrillAt(QD.box[0], 0); worldObstacles.push(obstacleBox(p.x, p.z, QD.box[1] * QD.u, QD.box[2] * QD.u, { rot: D.b, rockDrill: true, part: 'rock drill' })); }
        obstacleVersion++;
      }
      D.g.traverse(o => { if (!o.isMesh) return; if (on) delete o.userData.solidPass; else o.userData.solidPass = 'he works it'; });
    }
// Set where it is, on the ground under its tracks; its feed plumb however it stands, or laid back along it
function quarryDrillPose() {
      const D = quarryDrill, T = QD.tracks, U = QD.u, H = (x, z) => { const p = quarryDrillAt(x, z); return getAnalyticalGroundHeight(p.x, p.z); };
      const fl = H(T[1], -T[2]), fr = H(T[1], T[2]), bl = H(T[0], -T[2]), br = H(T[0], T[2]), len = (T[1] - T[0]) * U, wide = 2 * T[2] * U, mid = (T[0] + T[1]) / 2 * U;
      const pitch = Math.atan2((fl + fr - bl - br) / 2, len), roll = Math.atan2((fl + bl - fr - br) / 2, wide);
      _qdV.e.set(roll, 0, pitch, 'XYZ'); _qdV.q.setFromEuler(_qdV.e);
      D.g.quaternion.setFromAxisAngle(_qdV.a.set(0, 1, 0), D.b).multiply(_qdV.q);
      D.g.position.set(D.x, (fl + fr + bl + br) / 4 - Math.sin(pitch) * mid, D.z);
      const u = D.m.userData, k = smoothstep(Math.max(0, Math.min(1, D.lay)));
      _qdV.q.invert(); _qdV.r.setFromAxisAngle(_qdV.a.set(0, 0, 1), k * Math.PI / 2);
      u.feed.quaternion.identity().slerp(_qdV.q, 1 - k).multiply(_qdV.r);
      D.g.updateMatrixWorld(true);
      // where the steel goes in when it is upright, and how far the feed's low end is over the ground there
      const p = u.feed.localToWorld(_qdV.a.set(QD.steel * U, QD.low * U, 0)); D.bit = { x: p.x, z: p.z, y: getAnalyticalGroundHeight(p.x, p.z), gap: p.y - getAnalyticalGroundHeight(p.x, p.z) };
    }
// One hole at t of its time (0 to 1): the steels, the hammer and the foot. gone: how deep the bit is, metres; blow: it is drilling
const QD_HOLE = [['move', 4.5], ['foot', 1.5], ['down1', 8], ['up', 2.5], ['swing', 1.5], ['down2', 8], ['pull2', 2.8], ['back', 1.5], ['fetch', 1.7], ['pull1', 2.8], ['lift', 1.5], ['rest', 1.2]];
const QD_HOLE_S = QD_HOLE.reduce((s, p) => s + p[1], 0);
function quarryHoleAt(t) {
      let s = Math.max(0, Math.min(0.99999, t)) * QD_HOLE_S, i = 0; while (s >= QD_HOLE[i][1]) s -= QD_HOLE[i++][1];
      const at = QD_HOLE[i][0], k = s / QD_HOLE[i][1], e = k * k * (3 - 2 * k), R = QD.rod, n = i;
      const on = name => QD_HOLE.findIndex(p => p[0] === name), done = name => (n > on(name) ? 1 : n === on(name) ? (/^down/.test(name) ? k : e) : 0);
      const deep = R * (done('down1') + done('down2') - done('pull2') - done('pull1'));
      return { at, k, deep, blow: at === 'down1' || at === 'down2', foot: done('foot') - done('lift'), most: R * (done('down1') + done('down2')),
        rod1: -deep, rod2: -R * (done('down2') - done('pull2')), rack: 1 - done('swing') + done('back'), hammer: -R * (done('down1') - done('up') + done('down2') - done('pull2') + done('fetch') - done('pull1')) };
    }
function quarryDrillSteels(h) {
      const u = quarryDrill.m.userData, U = QD.u, D = quarryDrill;
      u.rod1.position.y = (QD.top + h.rod1) * U; u.rod2.position.y = (QD.top + h.rod2) * U; u.rod2.position.z = QD.rack * U * h.rack;
      u.hammer.position.y = (QD.top + h.hammer) * U + (h.blow ? (Math.random() - 0.5) * 0.012 : 0);
      u.foot.position.y = QD.low * U - h.foot * Math.max(0, D.bit ? D.bit.gap - 0.19 * U : 0);
    }
const QD_IDLE = { rod1: 0, rod2: 0, rack: 1, hammer: 0, foot: 0, deep: 0, blow: false };

// --- The holes: drilled, with the grey meal round them, until the blast takes them -------------------------
function quarryHolesShow() {
      const D = quarryDrill, H = (state.quarry && state.quarry.holes) || [];
      if (!quarryHolesShow.m) {
        const pts = [[0.06, -0.3], [0.06, 0.13], [0.16, 0.16], [0.3, 0.09], [0.5, -0.03]].map(p => new THREE.Vector2(p[0], p[1]));
        quarryHolesShow.m = { heap: new THREE.LatheGeometry(pts, 20), pit: new THREE.CircleGeometry(0.062, 16).rotateX(-Math.PI / 2), meal: new THREE.MeshStandardMaterial({ color: 0x9d9b96, roughness: 1, side: THREE.DoubleSide }), dark: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }) };
      }
      const M = quarryHolesShow.m;
      while (D.marks.length > H.length) scene.remove(D.marks.pop());
      while (D.marks.length < H.length) {
        const g = new THREE.Group(), heap = new THREE.Mesh(M.heap, M.meal), pit = new THREE.Mesh(M.pit, M.dark); heap.receiveShadow = true; pit.position.y = 0.04; g.add(heap, pit); g.name = 'blast hole';
        g.children.forEach(o => { o.userData.solidPass = 'drill meal'; o.userData.plantLabel = 'Blast hole (7.3 m deep)'; }); scene.add(g); D.marks.push(g);
      }
      H.forEach((h, i) => { const k = Math.max(0.12, Math.min(1, h.d / (2 * QD.rod))); D.marks[i].position.set(h.x, getAnalyticalGroundHeight(h.x, h.z), h.z); D.marks[i].children[0].scale.set(1, k, 1);
        const y = (dx, dz) => getAnalyticalGroundHeight(h.x + dx, h.z + dz), n = _qdV.a.set((y(-0.4, 0) - y(0.4, 0)) / 0.8, 1, (y(0, -0.4) - y(0, 0.4)) / 0.8).normalize(); D.marks[i].quaternion.setFromUnitVectors(_qdV.up.set(0, 1, 0), n); });
    }
function quarryHolesGone() { if (state.quarry) delete state.quarry.holes; quarryHolesShow(); }
// Grey dust at the hole while it blows (the plants' plume, js/plantmodels.js): drawn only then
function quarryDrillDust(on, now, dt) {
      const D = quarryDrill;
      if (!D.dust) {
        if (!on || typeof makePlantPlume !== 'function') return;
        D.dust = new THREE.Group(); D.dust.name = 'drill dust'; scene.add(D.dust);
        D.plume = makePlantPlume(D.dust, 0xb4b1ab, { count: 18, rise: 0.6, spread: 0.9, size: 1.25, life: 2.6, opacity: 0.95, label: 'Drilling dust' });
      }
      if (on) D.dust.position.set(D.bit.x, D.bit.y + 0.15, D.bit.z);
      D.plume.on = on; updatePlantPlume(D.plume, now / 1000, dt, typeof windShown !== 'undefined' && windShown ? windShown.s || 0 : 0.35);
      if (!on && D.plume.level < 0.02) { scene.remove(D.dust); D.dust = D.plume = null; }
    }

// --- At its levers ---------------------------------------------------------------------------------
function quarryDrillHands() {
      const u = quarryDrill.m.userData, U = QD.u, g = n => u[n].localToWorld((n === 'lever_L' ? _qdV.l : _qdV.rr).set(QD.grip[0] * U, QD.grip[1] * U, 0));
      return { l: g('lever_L'), r: g('lever_R') };
    }
// Where he stands to work it: an arm's length behind the levers, wherever the slope has them
function quarryDrillStand() { const h = quarryDrillHands(), a = quarryDrillHeading(), k = QD.arm * QD.u; return { x: (h.l.x + h.r.x) / 2 - Math.sin(a) * k, z: (h.l.z + h.r.z) / 2 - Math.cos(a) * k }; }
function quarryDrillTake() {
      const D = quarryDrill; quarryDrillStill(false); D.held = true; D.on = false; D.turn = 0; D.v = 0; quarryDrillSolid(false);
      setKeloReach(quarryDrillHands, 60 * 60000); keloReach.walk = true;
    }
function quarryDrillLeave() {
      const D = quarryDrill; D.held = false; D.job = null; clearKeloReach(quarryDrillHands); keloReach.walk = false;
      const u = D.m.userData; u.lever_L.rotation.z = u.lever_R.rotation.z = 0;
      state.targetPos = { x: state.botPos.x, z: state.botPos.z }; quarryDrillSolid(true); quarryDrillKeep();
    }
// Its job a step on: along a way, or at the holes. true while it goes (he walks behind it)
function quarryDrillGo(dt) {
      const D = quarryDrill, J = D.job, x0 = D.x, z0 = D.z, b0 = D.b; if (!J || J.done) return false;
      // (where it is goes into the save as it goes: kept only as he let go of it, a reload in the middle of the row put it back a hole, on top of him)
      if ((D.keepIn = (D.keepIn || 0) - dt) <= 0) { D.keepIn = 0.5; quarryDrillKeep(); }
      if (J.way) {
        // each track by itself: it turns toward the next point, going slower the more it has to turn, and stops on the last, turned as asked
        const last = J.i >= J.way.length - 1, p = J.way[J.i], dx = p.x - D.x, dz = p.z - D.z, L = Math.hypot(dx, dz), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
        if (!J.there && !last && L < 1.6) { J.i++; return true; }
        if (last && (L < 0.06 || (L < 0.8 && dx * Math.cos(D.b) - dz * Math.sin(D.b) < 0))) J.there = true;
        const err = wrap((J.there ? (Number.isFinite(J.b) ? J.b : D.b) : Math.atan2(-dz, dx)) - D.b);
        if (J.there && Math.abs(err) < 0.004) { J.done = true; D.v = D.turn = 0; return false; }
        const want = Math.max(-QD_TURN, Math.min(QD_TURN, err * 1.8)); D.turn += Math.max(-dt * 0.9, Math.min(dt * 0.9, want - D.turn));
        const pace = J.there ? 0 : Math.min(QD_PACE * Math.max(0, Math.cos(err)) ** 3 * (Math.abs(err) < 1 ? 1 : 0), last ? Math.sqrt(1.4 * L) + 0.05 : QD_PACE);
        D.v += Math.max(-dt * 2.4, Math.min(dt * 1.2, pace - D.v));
        D.b = wrap(D.b + D.turn * dt); D.x += Math.cos(D.b) * D.v * dt; D.z -= Math.sin(D.b) * D.v * dt;
      } else if (J.lay !== undefined) {
        const d = Math.sign(J.lay - D.lay) * dt / 5; D.lay = Math.abs(J.lay - D.lay) <= Math.abs(d) ? J.lay : D.lay + d; if (D.lay === J.lay) J.done = true;
      } else {
        // the row: `work.drill` is how long he has drilled of J.ms
        J.work.drill = Math.min(J.ms, (J.work.drill || 0) + dt * 1000);
        const one = J.ms / J.row.length, i = Math.min(J.row.length - 1, Math.floor(J.work.drill / one)), h = quarryHoleAt(J.work.drill >= J.ms ? 0.99999 : J.work.drill / one - i), P = J.row[i];
        if (J.at !== i) { J.at = i; J.from = { x: D.x, z: D.z, b: D.b }; }
        const k = h.at === 'move' ? smoothstep(h.k) : 1; D.x = J.from.x + (P.x - J.from.x) * k; D.z = J.from.z + (P.z - J.from.z) * k; D.b = J.from.b + Math.atan2(Math.sin(P.b - J.from.b), Math.cos(P.b - J.from.b)) * k;
        quarryDrillPose(); quarryDrillSteels(h); D.now = h;
        const H = state.quarry.holes || (state.quarry.holes = []);
        if (h.most > 0) { if (!H[i]) H[i] = { x: +D.bit.x.toFixed(2), z: +D.bit.z.toFixed(2), d: 0 }; if (h.most > H[i].d) { H[i].d = h.most; quarryHolesShow(); } }
        if (J.work.drill >= J.ms) { J.done = true; quarryDrillSteels(QD_IDLE); D.now = null; }
        const moved = Math.hypot(D.x - x0, D.z - z0) > 1e-6; quarryDrillLevers(moved ? 0.6 : 0, h.blow ? 0.5 : 0); return moved;
      }
      quarryDrillPose(); quarryDrillLevers(D.v / QD_PACE - D.turn, D.v / QD_PACE + D.turn);
      return D.x !== x0 || D.z !== z0 || D.b !== b0;
    }
function quarryDrillLevers(l, r) { const u = quarryDrill.m.userData, to = v => -Math.max(-1, Math.min(1, v)) * 0.16; u.lever_L.rotation.z += (to(l) - u.lever_L.rotation.z) * 0.15; u.lever_R.rotation.z += (to(r) - u.lever_R.rotation.z) * 0.15; }
// His own step while he works it (js/motion.js keloLocomote asks): behind it, facing it, wherever it goes
function quarryDrillStep(m, p, dt) {
      const D = quarryDrill; if (!D.held || state.riding) return null;
      const S = quarryDrillStand(), x0 = p.x, z0 = p.z, dx = S.x - p.x, dz = S.z - p.z, L = Math.hypot(dx, dz);
      if (L > 3.2) { if (D.job) D.job.lost = true; return null; }   // (something else has taken him away)
      const go = Math.min(L, (1.2 + (D.v || 0) + Math.abs(D.turn || 0) * 3.8 + 1.4) * dt); if (L > 1e-6) { p.x += dx / L * go; p.z += dz / L * go; }
      const h = quarryDrillHeading(), err = Math.atan2(Math.sin(h - m.heading), Math.cos(h - m.heading)); m.heading = keloMotionWrap(m.heading + Math.max(-3 * dt, Math.min(3 * dt, err)));
      const mx = p.x - x0, mz = p.z - z0, moved = Math.hypot(mx, mz);
      m.desiredYaw = m.heading; m.yawError = 0; m.yawRate = D.turn || 0; m.speed = moved / Math.max(dt, 1e-4); m.acc = 0; m.pivot = false; m.back = mx * Math.sin(m.heading) + mz * Math.cos(m.heading) < -1e-5;
      m.lastX = p.x; m.lastZ = p.z; m.lastStep = [mx, mz]; state.botRotY = m.heading;
      return [moved > 1e-9 ? mx / moved : Math.sin(m.heading), moved > 1e-9 ? mz / moved : Math.cos(m.heading), moved];
    }
if (typeof keloEveryStep === 'function') keloEveryStep(dt => {
      const D = quarryDrill; if (!D.held) return;
      const S0 = quarryDrillStand(); if (!D.on) D.on = Math.hypot(S0.x - state.botPos.x, S0.z - state.botPos.z) < 0.06;   // (it goes nowhere before he is at its levers)
      const goes = D.on && quarryDrillGo(dt), S = quarryDrillStand(), off = Math.hypot(S.x - state.botPos.x, S.z - state.botPos.z);
      // (as long as it goes, or he is not quite at its levers, he walks: on toward a place always a little ahead of him)
      const walks = goes || off > 0.05, a = quarryDrillHeading();
      state.targetPos = walks ? { x: state.botPos.x + Math.sin(a) * 4, z: state.botPos.z + Math.cos(a) * 4 } : { x: state.botPos.x, z: state.botPos.z };
      if (!walks) state.botRotY = a;
    });
// What moves in no part, joined into few shapes: the meshes seen under `root`, in the frame of `to`. One shape a material, each with its plainer lists for
// further off (js/vehiclebudget.js) in userData.index; or, one: for far off, fewer shapes: concrete in its own surface,
// the paint, the steel, the near-black parts, the letters and the timber in one (quarryPlainMat)
const quarryFarKind = n => /^concrete/.test(n) ? 'concrete' : 'dark';
function quarryJoin(root, to, one = false) {
      const sets = new Map(), inv = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(), tint = new THREE.Color(), names = ['position', 'normal', 'uv', 'color'], out = new THREE.Group();
      to.updateMatrixWorld(true); inv.copy(to.matrixWorld).invert();
      root.traverseVisible(o => {
        if (!o.isMesh || o.layers.shadowOnly || (o.layers.mask & 1) === 0 || !o.material.visible) return;
        const m = o.material, far = one && quarryFarKind(m.name), A = one ? names.slice(0, far === 'dark' ? 2 : 3) : names.filter(n => o.geometry.attributes[n]), k = one ? far : [m.name || m.uuid, m.color ? m.color.getHex() : '', m.roughness, m.metalness, m.map ? m.map.uuid : '', m.transparent, m.vertexColors, A.join()].join('|');   // (each part has its own copy of a surface)
        if (!sets.has(k)) sets.set(k, { A, m, list: [] }); const S = sets.get(k); S.list.push(o); if (m.name === k) S.m = m;
      });
      for (const [kind, { A, m, list }] of sets) {
        const lists = (one ? [1] : [0, 1, 2, 3]).map(f => list.map(o => { const L = typeof vehicleLists !== 'undefined' && vehicleLists.get(o.geometry); return L ? (f ? L.far[f - 1] : L.near) : o.geometry.index; }));
        let n = 0; list.forEach(o => { n += o.geometry.attributes.position.count; }); const dark = one && kind === 'dark', tone = one && kind === 'concrete', base = [], Kind = n > 65535 ? Uint32Array : Uint16Array, g = new THREE.BufferGeometry(), all = dark ? [...A, 'color', 'shine'] : tone ? [...A, 'color'] : A, size = a => a === 'uv' ? 2 : a === 'color' && !dark && !tone ? list[0].geometry.attributes.color.itemSize : 3;
        const arr = Object.fromEntries(all.map(a => [a, new Float32Array(n * size(a))])); n = 0;
        for (const o of list) {
          const q = o.geometry.attributes, c = q.position.count; M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M);
          for (let i = 0; i < c; i++) {
            v.fromBufferAttribute(q.position, i).applyMatrix4(M).toArray(arr.position, (n + i) * 3); v.fromBufferAttribute(q.normal, i).applyMatrix3(nm).normalize().toArray(arr.normal, (n + i) * 3);
            if (dark) {
              const m = o.material, C = /^timber/.test(m.name) ? quarryJoin.wood : m.map && m.userData.surfaceOwn ? { r: m.userData.surfaceOwn[0], g: m.userData.surfaceOwn[1], b: m.userData.surfaceOwn[2] } : m.color;   // (surfaceOwn: its colour as it is, not made up for the darkness of its picture)
              (q.color && m.vertexColors ? tint.setRGB(q.color.getX(i), q.color.getY(i), q.color.getZ(i)) : tint.setRGB(C.r, C.g, C.b).convertLinearToSRGB()).toArray(arr.color, (n + i) * 3);   // (colours at corners are read as the screen's)
              (/^(steel|chrome|paint_)/.test(m.name) ? [m.roughness, m.metalness, 0] : [0.75, 0.05, 0]).forEach((x, j) => { arr.shine[(n + i) * 3 + j] = x; });
            }
            else for (const a of A) if (a !== 'position' && a !== 'normal' && q[a]) { const s = size(a); for (let j = 0; j < s; j++) arr[a][(n + i) * s + j] = q[a].getComponent(i, j); }
          }
          if (tone) for (let i = 0; i < c; i++) ['r', 'g', 'b'].forEach((k, j) => { arr.color[(n + i) * 3 + j] = o.material.color[k] / m.color[k]; });   // (its blocks are cast in more than one tone: how much of the first one's)
          base.push(n); n += c;
        }
        const index = lists.map(ls => { const count = (ix, j) => ix ? ix.count : list[j].geometry.attributes.position.count, I = new Kind(ls.reduce((a, ix, j) => a + count(ix, j), 0)); let k = 0; ls.forEach((ix, j) => { for (let i = 0, L = count(ix, j); i < L; i++) I[k++] = (ix ? ix.getX(i) : i) + base[j]; }); return new THREE.BufferAttribute(I, 1); });
        all.forEach(a => g.setAttribute(a, new THREE.BufferAttribute(arr[a], size(a)))); g.setIndex(index[0]);
        const mat = dark ? quarryPlainMat() : tone ? quarryJoinTone(m) : m;
        const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.castShadow = one || /paint_yellow|frame_dark/.test(m.name + list[0].name); mesh.name = list[0].name; Object.assign(mesh.userData, list[0].userData, { index }, dark ? { joinedParts: list.length } : null); out.add(mesh);
      }
      return out;
    }
// `m` with its tones at the corners. Its photo comes later (js/surfaces.js), to `m`: taken over from there as it changes
function quarryJoinTone(m) {
      const t = m.clone(); t.defines = { ...m.defines }; t.vertexColors = true; t.userData = { ...m.userData, toneOf: m }; return t;
    }
function quarryToneFresh(t) {
      const m = t.userData.toneOf; if (!m || (t.map === m.map && t.normalMap === m.normalMap && t.color.equals(m.color))) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'roughness']) t[k] = m[k]; t.color.copy(m.color); t.normalScale.copy(m.normalScale); t.needsUpdate = true;
    }
// One surface for everything plain in the quarry: the painted steel, the belts, the shot rock, the far drill. What tells them apart is at their corners:
// the colour, and `shine`: how rough, how much of a metal, how strong the relief. (Another surface in the picture costs 20 to 35 millionths of a second in
// every frame, one more shape of the same surface 3)
function quarryPlainMat() {
      const K = quarryPlainMat; if (K.m) return K.m;
      const m = K.m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, name: 'quarry plain' });
      if (typeof surfaceDress === 'function' && (typeof graphics !== 'function' || graphics().normalDetail)) { surfaceDress(m, 'paint'); Object.assign(m, { roughness: 1, metalness: 1, envMap: null }); }   // (the relief: js/surfaces.js)
      m.userData.lookWear = true;
      m.onBeforeCompile = shader => {
        shader.vertexShader = 'attribute vec3 shine;\nvarying vec3 vShine;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvShine = shine;');
        shader.fragmentShader = 'varying vec3 vShine;\n' + shader.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vShine.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vShine.y;')
          .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * vShine.z;'));
      };
      m.customProgramCacheKey = () => 'quarryPlain';
      return m;
    }
// The same shine at every corner of g
function quarryShine(g, rough, metal, relief = 0) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rough; a[i * 3 + 1] = metal; a[i * 3 + 2] = relief; } g.setAttribute('shine', new THREE.BufferAttribute(a, 3)); return g; }
// Parts of plain materials as one shape in that surface. They stay where they are in `to`
function quarryOnePaint(meshes, to) {
      const pos = [], nor = [], uv = [], col = [], shine = [], ix = [], inv = new THREE.Matrix4(), M = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), rich = typeof graphics !== 'function' || graphics().normalDetail;
      to.updateMatrixWorld(true); inv.copy(to.matrixWorld).invert();
      for (const o of meshes) {
        const q = o.geometry.attributes, n = q.position.count, base = pos.length / 3, c = o.material.color; M.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(M);
        const r = rich ? Math.round(o.material.roughness * 10) / 10 : o.material.roughness, e = rich ? Math.round(o.material.metalness * 5) / 5 : o.material.metalness;   // (as js/surfaces.js surfaceFlatMesh has them)
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(q.position, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(q.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); uv.push(q.uv.getX(i), q.uv.getY(i)); col.push(c.r, c.g, c.b); shine.push(r, e, 1); }   // (colours of both kinds are read as the screen's: js/lighting.js)
        const I = o.geometry.index; for (let i = 0, L = I ? I.count : n; i < L; i++) ix.push(base + (I ? I.getX(i) : i));
        o.geometry.dispose(); if (o.parent) o.parent.remove(o);
      }
      const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['shine', shine, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(ix);
      const m = new THREE.Mesh(g, quarryPlainMat()); m.castShadow = m.receiveShadow = true; return m;
    }
quarryJoin.wood = { r: 0.147, g: 0.082, b: 0.04 };   // (the timber: its own colour is made up for the darkness of its picture)
const QUARRY_LISTS = [52, 116, 265];   // units off: from here the plainer list, as js/vehiclebudget.js at 36, 16 and 7 dots a metre; from the first on one shape is enough
// Parked, the drill is drawn joined, 8 draws and not 30, and further off as one; at its levers it is itself again
function quarryDrillStill(on) {
      const D = quarryDrill, drop = o => { D.g.remove(o); o.traverse(q => { if (q.isMesh) q.geometry.dispose(); }); };
      if (!on) { if (!D.still) return; drop(D.still); drop(D.far); D.still = D.far = null; D.g.add(D.m); D.g.updateMatrixWorld(true); return; }
      if (D.still || !D.g || !D.m || !D.m.userData.glbModel) return;
      D.still = quarryJoin(D.m, D.g); D.far = quarryJoin(D.m, D.g, true); D.still.name = D.far.name = 'rock drill, parked'; D.g.remove(D.m); D.list = null; quarryDrillLists();   // (what does not show is out of the scene: hidden in it, the places of its 40 parts were worked out in every frame)
    }
function quarryFarOff(x, z, was, at = QUARRY_LISTS[0]) { const d = Math.hypot(camera.position.x - x, camera.position.z - z); return d > at + (was ? -3 : 3); }   // (a little play, so it does not flicker at the line)
function quarryDrillLists() { const D = quarryDrill, far = quarryFarOff(D.x, D.z, D.list); if (D.list !== far) { D.list = far; D.g.remove(far ? D.still : D.far); D.g.add(far ? D.far : D.still); } }
let quarryDrillLast = 0;
if (typeof keloEveryFrame === 'function') keloEveryFrame(now => {
      const D = quarryDrill, dt = Math.max(0, Math.min(0.1, (now - quarryDrillLast) / 1000)); quarryDrillLast = now;
      if (!D.g) { if (state && state.quarry && state.quarry.stage >= 4 && quarryDrillShow()) quarryHolesShow(); return; }
      if (D.held) quarryDrillStill(false); else if (!D.still) quarryDrillStill(true); else quarryDrillLists();
      const on = Boolean(D.held && D.now && D.now.blow); if (on || D.dust) quarryDrillDust(on, now, dt);
      if (on && typeof keloSoundLoop === 'function') keloSoundLoop('rockdrill', 'jackhammer', D.bit.x, D.bit.y + 1, D.bit.z);
    });

// --- Charging the holes -------------------------------------------------------------------------------
// He sets the bundle down in the middle of the row and takes one stick at a time to its hole: down on his knees, lowered in on its yellow firing
// wire, which runs on along the ground to the next. js/blasting.js blastRock calls it with the bundle in his hands. The group with the wires, or
// null when he could not get to one of them
async function quarryCharge(charge) {
      const H = (state.quarry.holes || []).filter(Boolean), out = new THREE.Group(), R = quarryBenchRoad(), wire = new THREE.MeshStandardMaterial({ color: 0xe8c21a, roughness: 0.6 });
      out.name = 'charged holes'; scene.add(out);
      const say = t => { state.moodTitle = t; renderAllUI(); }, give = o => { setCarriedObject(o); }, ground = (x, z) => getAnalyticalGroundHeight(x, z);
      const inward = p => { const d = Math.hypot(QUARRY_MOUTH.x - p.x, QUARRY_MOUTH.z - p.z) || 1; return { x: (QUARRY_MOUTH.x - p.x) / d, z: (QUARRY_MOUTH.z - p.z) / d }; };
      // (beside a place on the side of it away from the edge, a step off, turned to it)
      const beside = p => { const n = inward(p); return { x: p.x - n.x * BLAST_SET_AHEAD, z: p.z - n.z * BLAST_SET_AHEAD }; };
      const go = async p => {
        const s = beside(p); return choreStand(s.x, s.z, Math.atan2(p.x - s.x, p.z - s.z), 0.15);
      };
      const fail = () => { scene.remove(out); clearKeloReach(); keloDoing(null); if (!charge.parent) give(blastChargeModel()); return null; };
      // out of his hands and down where it belongs, the way he puts anything down (js/kelo-handoff.js)
      const put = async (o, to) => { let there = null; setCarriedObject(null, 0, { to, placed: q => { there = q; } }); await farmUntil(() => there, 5000); await keloHandoffSettled(); if (!there) { if (o.parent) o.parent.remove(o); there = o; } out.attach(there); return there; };
      say('Carrying the charge up to the holes');
      const mid = H.length > 1 ? { x: (H[(H.length >> 1) - 1].x + H[H.length >> 1].x) / 2, z: (H[(H.length >> 1) - 1].z + H[H.length >> 1].z) / 2 } : quarryRoadPoint(R, QUARRY_ROAD.face, R.r0 + 6.5);
      if (!(await go(mid))) return fail();
      charge.traverse(q => { q.userData.solidPass = 'his bundle'; });
      const bundle = await put(charge, new THREE.Vector3(mid.x, ground(mid.x, mid.z), mid.z)), sticks = bundle.children.slice(0, 6);
      const stickModel = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10), sticks[0].material); m.position.y = 0.16; g.add(m); g.userData.realSize = 0.2; m.userData.solidPass = 'in his hands'; return g; };
      sticks.slice(H.length).forEach(m => { m.visible = false; });
      let from = null;
      for (let i = 0; i < H.length; i++) {
        const h = H[i], y = ground(h.x, h.z);
        if (!(await go(mid))) return fail();
        say('Charging the holes');
        const stick = stickModel(); sticks[i].visible = false; if (i === H.length - 1) bundle.visible = false;
        setCarriedObject(stick, 0, { from: new THREE.Vector3(mid.x, ground(mid.x, mid.z) + 0.02, mid.z) }); await keloHandoffSettled();
        if (!(await go(h))) { setCarriedObject(null); return fail(); }
        // set in the hole's mouth, then down it on its wire, his hands on the wire
        const low = await put(stick, new THREE.Vector3(h.x, y + 0.05, h.z)), line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 5), wire), hold = new THREE.Vector3(h.x, y + 0.5, h.z); line.userData.solidPass = 'a wire';
        keloDoing('kneelOver'); await blastWait(1000); setKeloReach(() => hold, 20000); await blastWait(400); out.add(line); const y0 = low.position.y;
        await keloTween(1800, k => { low.position.y = y0 - 1.0 * k; line.position.set(h.x, (low.position.y + y + 0.75) / 2, h.z); line.scale.y = Math.max(0.01, y + 0.45 - low.position.y); });
        out.remove(low); out.remove(line); line.geometry.dispose(); clearKeloReach(); keloDoing(null);
        // its wire, up out of the hole and along the ground to the one before
        const pts = [], a = from || { x: h.x + (h.x - mid.x) * 0.1, z: h.z + (h.z - mid.z) * 0.1 }; pts.push(new THREE.Vector3(h.x, y - 0.15, h.z), new THREE.Vector3(h.x, y + 0.2, h.z));
        for (let k = 1; k <= 8; k++) { const x = h.x + (a.x - h.x) * k / 8 + Math.sin(k * 2.1) * 0.08 * (k < 8 ? 1 : 0), z = h.z + (a.z - h.z) * k / 8 + Math.cos(k * 1.7) * 0.08 * (k < 8 ? 1 : 0); pts.push(new THREE.Vector3(x, ground(x, z) + (k === 8 && from ? 0.2 : 0.03), z)); }
        const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 5), wire); w.userData.solidPass = 'a wire on the ground'; w.userData.plantLabel = 'Firing wire'; out.add(w);
        from = h; await blastWait(300);
      }
      return out;
    }

// The face whole again after a shot, the notch dug away with the rest of the bench: only between shifts and where nobody can see it, neither he nor the
// camera near it nor the camera looking that way (js/quarry.js: Q.notch is set as the shot goes off)
function quarryFaceSeen(face, far = 300) {
      if (typeof camera === 'undefined' || !camera || Math.min(Math.hypot(state.botPos.x - face.x, state.botPos.z - face.z), Math.hypot(camera.position.x - face.x, camera.position.z - face.z)) < far) return true;
      camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, x = face.x - camera.position.x, y = 8 - camera.position.y, z = face.z - camera.position.z;
      return -(x * m[8] + y * m[9] + z * m[10]) / (Math.hypot(x, y, z) * Math.hypot(m[8], m[9], m[10])) > 0.4;   // (within 66 degrees of where it looks: wider than any picture)
    }
let quarryFaceLooked = 0;
if (typeof keloEveryFrame === 'function') keloEveryFrame(now => {
      const Q = typeof state !== 'undefined' && state && state.quarry; if (!Q || Q.stage < 5 || Q.notch === 0 || Q.shiftWork || Q.crush || now - quarryFaceLooked < 4000) return;
      quarryFaceLooked = now; const face = quarryShotFace(Q); if (!quarryFaceSeen(face)) { quarryFaceWhole(face); Q.notch = 0; }
    });
function quarryFaceWhole(face, r = 10) {
      const n = Math.ceil(r / EARTH_CELL), cx = Math.floor(face.x / EARTH_CELL), cz = Math.floor(face.z / EARTH_CELL); let any = false;
      for (let gz = cz - n; gz <= cz + n; gz++) for (let gx = cx - n; gx <= cx + n; gx++) if (earthCell(gx, gz) && Math.hypot(gx - cx, gz - cz) <= n) { earthSet(gx, gz, 0); any = true; }
      if (!any) return;
      state.worldEdits = state.worldEdits.filter(e => e.type !== 'earth' || !Array.isArray(e.d) || e.d.some(Boolean));
      earthVersion++; earthDirty(face.x, face.z, r + 1); earthFlush(true); blastValleyRedraw(face, r);
    }

// --- The row ---------------------------------------------------------------------------------------
// The holes stand behind the crest in the middle of the road, 3 m from the edge; for each, where the drill stands so that its steel is over it
// (the notch of the last shot not closed yet, somebody was looking: it reaches 4.1 u over the road's edge, and the drill keeps its tracks clear of it)
function quarryNotchBy(Q) { const f = quarryShotFace(Q); return typeof earthDeltaAt === 'function' && earthDeltaAt(f.x, f.z) < -1 ? 2 : 0; }
function quarryRowPlan(Q) {
      const R = quarryBenchRoad(Q), r = R.r0 + 4.9 + quarryNotchBy(Q), out = [], U = QD.u, ox = (QD.feed[0] + QD.steel) * U, oz = QD.feed[2] * U;
      for (let i = 0; i < QUARRY_ROW; i++) {
        const a = QUARRY_ROAD.face + (i - (QUARRY_ROW - 1) / 2) * QUARRY_ROW_GAP / r, h = quarryRoadPoint(R, a, r), b = Math.atan2(-Math.sin(a), -Math.cos(a));   // (nose along the road, on toward the west)
        const c = Math.cos(b), s = Math.sin(b); out.push({ x: h.x - ox * c - oz * s, z: h.z + ox * s - oz * c, b, hole: h });
      }
      return out;
    }
// How far the holes there are behind the crest
function quarryRowEdge(Q) { const H = (Q.holes || []).filter(Boolean), r0 = quarryBenchRoad(Q).r0; return H.length ? Math.max(0, H.reduce((s, h) => s + Math.hypot(h.x - QUARRY_MOUTH.x, h.z - QUARRY_MOUTH.z), 0) / H.length - r0) : 0; }
// The drill's way between two places by the bench road: on to it at its foot, or straight on along it from where it stands
function quarryDrillWay(Q, to) {
      const R = quarryBenchRoad(Q), D = quarryDrill, ang = p => Math.atan2(QUARRY_MOUTH.x - p.x, QUARRY_MOUTH.z - p.z), on = p => { const d = Math.hypot(QUARRY_MOUTH.x - p.x, QUARRY_MOUTH.z - p.z), a = ang(p); return d > R.r0 - 1 && d < R.r1 + 2 && a > R.a0 && a < R.a1 + 0.1; };
      const r = R.r0 + 4.6 + quarryNotchBy(Q), a = on(D) ? ang(D) : R.a0, b = on(to) ? ang(to) : R.a0, s = Math.sign(b - a) || 1, da = 3 / r, out = [];
      for (let q = a + (on(D) ? s * da : 0); (b - q) * s > (on(to) ? da : -1e-9); q += s * da) out.push(quarryRoadPoint(R, q, r));
      out.push({ x: to.x, z: to.z }); return out;
    }
// A job of its, to the end: false when he was taken away from it
async function quarryDrillJob(job, ms = 400000) {
      const D = quarryDrill; D.job = job;
      for (const t0 = Date.now(); !job.done; await new Promise(r => setTimeout(r, 120))) if (job.lost || !D.held || Date.now() - t0 > ms) return false;
      return true;
    }
// He goes to it, takes it up to the row, drills, and puts it back. false: not done yet, the shift tries again later and goes on from there
async function quarryDrillRow(Q, work) {
      const D = quarryDrillShow(), ms = jobMinutesMs(QUARRY_DRILL_MIN), card = t => { state.moodTitle = t; renderAllUI(); };
      if (!D || !quarryBenchRoad(Q)) { const r = quarryShotReach(Q) * 0.7 + 3; return quarryWorkAt({ x: QUARRY_MOUTH.x - r, z: QUARRY_MOUTH.z - r }, ms, 'digging', 'Drilling the blast holes', work); }
      if ((work.drill || 0) >= ms && work.drillHome) return true;
      card('Walking to the rock drill');
      if (!(await farmGo(quarryDrillAt(QD.stand[0] - 0.65, QD.stand[1]), 300000))) return false;   // (a step behind its levers)
      state.microPose = 'normal'; quarryDrillTake();
      try {
        if ((work.drill || 0) < ms) {
          const row = quarryRowPlan(Q), i = Math.min(row.length - 1, Math.floor((work.drill || 0) / (ms / row.length))), P = row[i], to = i ? P : { x: P.x - Math.cos(P.b) * 0.8, z: P.z + Math.sin(P.b) * 0.8 };
          if (Math.hypot(D.x - to.x, D.z - to.z) > 1.2) {
            if (D.lay < 1 && !(await quarryDrillJob({ lay: 1 }))) return false;
            card('Walking the rock drill up to the bench');
            if (!(await quarryDrillJob({ way: quarryDrillWay(Q, to), i: 0, b: P.b }))) return false;
            quarryDrillKeep();
          }
          card('Standing the drill up over the first hole');
          if (!(await quarryDrillJob({ lay: 0 }))) return false;
          card('Drilling the blast holes');
          if (!(await quarryDrillJob({ row, ms, work }))) return false;
        }
        card('Putting the rock drill back');
        if (!(await quarryDrillJob({ lay: 1 }))) return false;
        if (!(await quarryDrillJob({ way: quarryDrillWay(Q, QD_PARK), i: 0, b: QD_PARK.b }))) return false;
        work.drillHome = true;
        return true;
      } finally { D.now = null; quarryDrillSteels(QD_IDLE); quarryDrillLeave(); }
    }
